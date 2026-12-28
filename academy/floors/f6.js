/* F6 Boss：第一次部署与压测 */
(function(){
window.DG.floors.f6=function(root,DG){
const H=DG.hw;
function model(c,IN,OUT,g,m){
 const kv=H.kv(m),cap=Math.max(1,Math.floor((g.M*0.9-2*m.P)/((IN+OUT/2)*kv)));
 const run=Math.min(c,cap);
 const pTok=run/OUT*IN;                                   // 每步平均混进来的 prefill token（chunked prefill）
 const comp=2*m.P*(run+pTok)/(g.F*0.6);                   // 算力按 60% MFU
 const mem=(2*m.P+run*(IN+OUT/2)*kv)/(g.BW*0.8);          // 带宽按 80% MBU
 const tpot=Math.max(comp,mem)+0.002;                     // 加 2 ms 调度和 kernel 启动开销
 const queue=c>cap?(c-cap)/run*OUT*tpot:0;
 const ttft=3*Math.ceil(IN/Math.max(256,2048-run))*tpot+queue;   // 教学用的预填充延迟裕量，不能推导实测 p99
 const thr=run/tpot;
 return {cap,run,tpot,ttft,thr};
}
DG.page(root,{id:'f6',
enc:{title:'Boss 任务：给内部聊天助手上线一个 8B 模型',
 lead:'你拿到一台 1 × H100 80GB 的机器。产品要求：用户看到第一个字的时间 p99 不超过 2 秒，打字速度每个 token 不超过 40 毫秒。问题是：这张卡最多能同时服务多少个对话？分别用 vLLM 和 SGLang 部署、压测、给出结论。',
 html:`<div class="g3"><div class="card"><h3>模型</h3><p>Llama-3.1-8B-Instruct，BF16 权重约 16 GB。</p></div><div class="card"><h3>流量</h3><p>平均输入约 1500 token（含系统提示和历史），输出约 300 token。</p></div><div class="card"><h3>SLO</h3><p>p99 TTFT ≤ 2 s，TPOT ≤ 40 ms。交付物：推荐的并发上限和每秒 token 数。</p></div></div>
 <p class="note">这一层用到前五层的全部装备：请求旅程（F1）、两阶段（F2）、KV 显存（F3）、指标（F4）、屋顶线（F5）。</p>`},
why:{title:'上线检查单：七步走完不踩坑',
 lead:'第一次部署最容易出错的不是模型，而是环境、显存参数和压测方法。逐步点开。',
 html:`<div class="card" id="ck"></div>`,
 init(sec,DG){
  const S=[
   {t:'1. 确认显存账本',d:'权重约 16 GB，还要给 KV 和运行时留空间。这个模型用 BF16 缓存，每个 token 需要 128 KiB，一个 1,800 token 的对话约占 225 MiB。',i:'📒'},
   {t:'2. 启动服务',d:'vLLM 默认端口 8000，SGLang 默认 30000。先用默认参数，别一上来就调。',i:'🚀'},
   {t:'3. 读启动日志',d:'找到 KV Cache 能放下多少 token（vLLM 会打印 GPU KV cache size 和最大并发估算；SGLang 会打印 max_total_num_tokens）。结合上下文长度估算能同时驻留多少请求。',i:'📜'},
   {t:'4. 冒烟测试',d:'发一个 chat 请求，确认对话模板正确、能流式返回、停止词生效。',i:'💨'},
   {t:'5. 预热',d:'第一次请求会触发 CUDA Graph 捕获、kernel 编译等，压测前先发几十个请求预热。',i:'🔥'},
   {t:'6. 扫描并发',d:'用同样的数据分布，并发从 1 开始翻倍扫到 512，每档记录 TTFT、TPOT 的 p50/p99 和吞吐。',i:'📈'},
   {t:'7. 找拐点，定上限',d:'在 SLO 内吞吐最高的那一档就是推荐的并发上限。上限要配在网关或引擎参数里，不能只写在文档里。',i:'🎯'}
  ];
  DG.stepper(sec.querySelector('#ck'),S,(i)=>`<div class="ticks" style="display:flex;gap:6px;flex-wrap:wrap">${S.map((s,j)=>`<span style="font-size:${j===i?34:22}px;opacity:${j<=i?1:.35}" aria-hidden="true">${s.i}</span>`).join('')}</div>`);
 }},
fix:{title:'模拟压测台 · 先找候选并发，再用实测验收',
 lead:'每步按 60% 峰值算力、80% 峰值带宽中耗时较长的一项加 2 ms。首字等待按预填充步数 × 步时 × 3 加排队时间粗估，3 是演示用的裕量。用 2 秒和 40 ms 筛选候选并发。上线前还要预热、逐请求记录 TTFT 并计算真实 p99。',
 html:`<div class="g2"><div class="card"><div id="bSl"></div><div id="bStat"></div><div id="bVer"></div></div>
 <div class="card"><p class="small mute">输出吞吐（tok/s）</p><div id="bThr"></div><p class="small mute">TPOT（ms），黄线是 SLO</p><div id="bLat"></div></div></div><div id="bGoal"></div>`,
 init(sec,DG){
  const g=H.gpu.h100,m=H.model['8b'];
  const goal=DG.goal(sec.querySelector('#bGoal'),'f6','保持默认的输入 1500、输出 300，找到满足两项模拟门槛且吞吐至少达到图中最佳档位 95% 的并发。');
  const sl=DG.sliders(sec.querySelector('#bSl'),[{k:'c',l:'并发',min:1,max:512,v:8,log:1},{k:'i',l:'平均输入长度',min:256,max:8192,v:1500,log:1,step:50,u:' token'},{k:'o',l:'平均输出长度',min:50,max:2000,v:300,log:1,step:10,u:' token'}],upd);
  const cs=[1,2,4,8,16,24,32,48,64,96,128,160,192,256,320,384,512];
  function upd(){const v=sl.vals,r=model(v.c,v.i,v.o,g,m);
   const okT=r.ttft<=2,okP=r.tpot<=0.04;
   sec.querySelector('#bStat').innerHTML=DG.stats([['输出吞吐',Math.round(r.thr).toLocaleString()+' tok/s'],['TPOT',(r.tpot*1000).toFixed(1)+' ms'],['首字等待示意',DG.fmtT(r.ttft)],['KV 驻留量估计',r.cap]]);
   const all=cs.map(c=>model(c,v.i,v.o,g,m));const best=Math.max(0,...all.filter(x=>x.ttft<=2&&x.tpot<=0.04).map(x=>x.thr));
   sec.querySelector('#bVer').innerHTML=`<p class="${okT&&okP?'ok':'warn'}">${okT?'首字估计在范围内':'首字估计超限'}，${okP?'TPOT 达标':'TPOT 超标'}。${best?`图中通过筛选的档位，最高吞吐约 ${Math.round(best).toLocaleString()} tok/s。`:'图中没有档位同时满足两个模拟门槛。'}</p>`+(v.c>r.cap?`<p class="warn">并发 ${v.c} 超过 KV 容量 ${r.cap}，多出的请求在排队。</p>`:'');
   DG.chart(sec.querySelector('#bThr'),{xs:cs,xlog:1,h:200,series:[{n:'吞吐',c:'var(--c1)',ys:all.map(x=>x.thr)}],mark:v.c,yf:v=>Math.round(v).toLocaleString(),al:'吞吐随并发'});
   DG.chart(sec.querySelector('#bLat'),{xs:cs,xlog:1,h:200,series:[{n:'TPOT',c:'var(--warn)',ys:all.map(x=>x.tpot*1000)}],hl:[{y:40,t:'SLO 40 ms'}],mark:v.c,yf:v=>v.toFixed(0),al:'TPOT 随并发'});
   if(v.i===1500&&v.o===300&&okT&&okP&&best>0&&r.thr>=0.95*best)goal.hit();}
  upd();
 }},
city:{title:'同一件事，两条启动命令',
 lead:'下面是同一个部署在两家引擎里的写法。大部分参数一一对应，名字不同。',
 html:`<div class="g2"><div class="cmd"><pre>vllm serve meta-llama/Llama-3.1-8B-Instruct \\
  --port 8000 \\
  --gpu-memory-utilization 0.9 \\
  --max-model-len 8192 \\
  --max-num-seqs 128 \\
  --served-model-name chat-8b</pre></div><div class="cmd"><pre>python -m sglang.launch_server \\
  --model-path meta-llama/Llama-3.1-8B-Instruct \\
  --port 30000 \\
  --mem-fraction-static 0.88 \\
  --context-length 8192 \\
  --max-running-requests 128 \\
  --served-model-name chat-8b</pre></div></div>`,
 rows:[
  ['显存比例','<code>--gpu-memory-utilization</code>：整张卡给 vLLM 用的比例（权重 + KV + 激活），默认 0.9','<code>--mem-fraction-static</code>：权重 + KV 池占的比例，剩下留给激活和 CUDA Graph'],
  ['最大长度','<code>--max-model-len</code>','<code>--context-length</code>'],
  ['并发上限','<code>--max-num-seqs</code>','<code>--max-running-requests</code>'],
  ['启动日志里看容量','GPU KV cache size（token 数）和 Maximum concurrency','max_total_num_tokens'],
  ['默认端口','8000','30000']
 ],
 note:'两家对「显存比例」的定义不同，同样写 0.9 含义不完全一样。参数以你所用版本的 --help 为准。'},
trial:{title:'Boss 战：四道综合题',
 quiz:[
  {q:'启动日志显示 KV Cache 能放 400,000 个 token。平均每个对话占 1800 token，并发上限大约是多少？',opts:['约 22','约 220','约 2200','约 22000'],a:1,why:'400000 ÷ 1800 ≈ 222。超过它，新请求只能排队或触发抢占。',hint:'容量 ÷ 每个请求占的 token。'},
  {q:'压测发现并发 64 时 TPOT 35 ms，并发 96 时 TPOT 48 ms，吞吐只多了 10%。该推荐哪一档？',opts:['96，吞吐更高','64，它满足 40 ms 的 SLO','1，延迟最低','512'],a:1,why:'SLO 是硬约束，在约束内吞吐最高的就是答案。',hint:'goodput 只数达标的请求。'},
  {q:'压测时第一轮数字明显比后面几轮差，最可能的原因？',opts:['模型坏了','没有预热：CUDA Graph 捕获、编译、缓存都在第一轮发生','网络变好了','GPU 降频'],a:1,why:'压测前先预热，或丢掉第一轮的数据。',hint:'看检查单第 5 步。'},
  {q:'平均输入从 1500 涨到 6000 token，输出仍为 300。假设 KV 容量不变且不共享，平均驻留并发上限怎么变？',opts:['不变','约为原来的 27%，每个请求需要更多 KV','翻倍','取决于 temperature'],a:1,why:'按平均已生成一半输出估算，每个请求从 1650 增至 6150 token。能驻留的数量约变成原来的 1650 ÷ 6150 ≈ 27%。在压测台里把输入长度拖到 6000 试试。',hint:'回想 F3 的背包。'}
 ],
 lab:{p:'在一个终端启动服务，另开终端预热后再扫并发。把每档结果记到表里，画出你自己的曲线。',
  v:'vllm serve meta-llama/Llama-3.1-8B-Instruct --max-model-len 8192\n\nfor c in 1 4 16 32 64 128 256; do\n  vllm bench serve --model meta-llama/Llama-3.1-8B-Instruct \\\n    --dataset-name random --random-input-len 1500 --random-output-len 300 \\\n    --num-prompts $((c*8)) --max-concurrency $c \\\n    --percentile-metrics ttft,tpot --metric-percentiles 50,99\ndone',
  s:'python -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct \\\n  --context-length 8192\n\nfor c in 1 4 16 32 64 128 256; do\n  python -m sglang.bench_serving --backend sglang \\\n    --dataset-name random --random-input-len 1500 --random-output-len 300 \\\n    --num-prompts $((c*8)) --max-concurrency $c\ndone',
  note:'示例先做短测。要比较 p99，每档还应收集足够多的独立请求并重复测量。两家用同样的数据分布对比。如果手边只有更小的 GPU，换 Qwen2.5-1.5B 一样能看出曲线的形状。'}}
});
};
})();
