/* F13 Boss：Agent 多轮负载调优 */
(function(){
window.DG.floors.f13=function(root,DG){
/* 场景：1 × H100，Llama-3-8B。每个 Agent 会话 8 步，系统提示 + 工具说明 3000 token，每轮追加约 750 token 历史（含工具结果和模型输出），
   每步输出约 150 token 的 JSON。平均 prompt 约 5625 token。全部是教学用的估算模型。 */
function sim(o){
 const g={F:989e12,BW:3.35e12,M:80e9},P=8e9,kv=131072,OUT=150,ctx=5625,cap=Math.floor((g.M*0.9-2*P)/kv);
 const run=Math.min(o.conc,Math.floor(cap/(ctx+OUT)));
 let hit=o.cache==='on'?(o.ts==='end'?0.86:0.02):0;
 if(o.cache==='on'&&o.ts==='end'){hit*=Math.min(1,cap/(o.conc*ctx*1.6));if(o.pol==='lpm')hit=Math.min(0.9,hit+0.05)}
 const pTok=ctx*(1-hit),R=run/OUT*pTok,pre=Math.min(R,o.budget);
 const comp=x=>2*P*x/(g.F*0.6),mem=(2*P+run*ctx*kv)/(g.BW*0.8);
 const mask=o.so==='naive'?0.025:0;
 const tstep=Math.max(comp(run+pre),mem)+0.002+mask;
 const util=R/o.budget;
 let ttft=3*Math.ceil(pTok/o.budget)*tstep/Math.max(0.04,1-Math.min(util,0.96));
 if(o.conc>run)ttft+=(o.conc-run)/run*OUT*tstep;
 const itl=Math.max(comp(run+Math.min(o.budget,pTok)),mem)+0.002+mask;
 const thr=run/tstep*Math.min(1,o.budget/Math.max(R,1e-9));
 return {run,hit,pTok,util,tstep,ttft:Math.min(ttft,60),itl,thr,json:o.so==='none'?97:100,cap};
}
DG.page(root,{id:'f13',
enc:{title:'Boss 任务：Agent 平台的首字延迟炸了',
 lead:'内部 Agent 平台跑在 1 × H100 上，模型是 Llama-3-8B。每个会话 8 步：系统提示词加工具说明 3,000 token，每轮结束后历史增加约 750 token，含工具结果和模型输出的约 150 token JSON。首轮输入 3,000 token，8 轮平均为 5,625 token。下面是演示用的值班告警。',
 html:`<div class="card"><h3>值班告警</h3><div id="alarm"></div></div>
 <div class="g3" style="margin-top:12px"><div class="card"><h3>目标 SLO</h3><p>p99 TTFT ≤ 1.5 s<br>p99 ITL ≤ 60 ms<br>JSON 100% 可解析</p></div><div class="card"><h3>成本目标</h3><p>同一张卡，输出吞吐不低于 2,200 tok/s。</p></div><div class="card"><h3>你的装备</h3><p>F7 到 F12：连续批、分页、分块、前缀缓存、调度、结构化输出。</p></div></div>`,
 init(sec,DG){const r=sim({cache:'on',ts:'start',pol:'fcfs',so:'none',budget:8192,conc:96});
  sec.querySelector('#alarm').innerHTML=DG.stats([['首字等待示意',r.ttft.toFixed(2)+' s'],['长步出字间隔示意',(r.itl*1000).toFixed(0)+' ms'],['JSON 解析失败',(100-r.json)+'%'],['前缀缓存命中',(r.hit*100).toFixed(0)+'%'],['输出吞吐',Math.round(r.thr).toLocaleString()+' tok/s'],['排队请求',96-r.run]]);}},
why:{title:'先诊断，再动手：五条线索',
 lead:'调参之前，先把每个症状对应到前面学过的机制。逐条点开。',
 html:`<div class="card" id="dx"></div>`,
 init(sec,DG){
  const S=[
   {t:'线索 1：缓存命中只有 2%',d:'Agent 的每一步都是上一步加一段，命中率本该很高。翻看提示词模板，发现第一行写着「当前时间：……」，精确到秒。→ F10：前缀必须从第一个 token 起完全一样。',k:'F10'},
   {t:'线索 2：有 20 多个请求在排队',d:'并发上限 96，但 KV 只装得下约 70 个这么长的会话。→ F3、F6：并发上限要按 KV 容量和上下文长度算。',k:'F3'},
   {t:'线索 3：缓存挤不下',d:'并发越高，每个会话的前缀越容易被别人的块挤出去，命中率跟着掉。→ F10、F11：缓存也占同一个 KV 池。',k:'F11'},
   {t:'线索 4：ITL 偶尔跳到 80 ms 以上',d:'每步预填充预算 8192，一个没命中缓存的长 prompt 会把整个 prefill 塞进一步。→ F9：调小预算，或者先把命中率提上来。',k:'F9'},
   {t:'线索 5：3% 的 JSON 解析失败',d:'只靠提示词要求格式。→ F12：打开约束解码，并用 XGrammar 这类预计算掩码的后端，避免拖慢每一步。',k:'F12'}
  ];
  DG.stepper(sec.querySelector('#dx'),S,(i)=>`<div style="display:flex;gap:8px;flex-wrap:wrap">${S.map((s,j)=>`<span class="chip" style="opacity:${j<=i?1:.35}">${s.k}</span>`).join('')}</div>`);
 }},
fix:{title:'调参台：同时满足四个目标',
 lead:'每步按峰值算力的 60% 和带宽的 80% 估算。首字等待含排队裕量，出字间隔用混入长输入的单步耗时示意。命中率、格式成功率为情景假设，假定生成未截断。真实 p99 要从逐请求和逐词元的时延样本计算。',
 html:`<div class="g2"><div class="card">
 <p class="small mute">前缀缓存</p><div class="seg" id="kCache"></div>
 <p class="small mute" style="margin-top:8px">提示词里的时间戳</p><div class="seg" id="kTs"></div>
 <p class="small mute" style="margin-top:8px">排队策略</p><div class="seg" id="kPol"></div>
 <p class="small mute" style="margin-top:8px">结构化输出</p><div class="seg" id="kSo"></div>
 <div id="kSl"></div></div>
 <div class="card"><div id="kStat"></div><div id="kCheck"></div></div></div><div id="kGoal"></div>`,
 init(sec,DG){
  const o={cache:'on',ts:'start',pol:'fcfs',so:'none'};
  const goal=DG.goal(sec.querySelector('#kGoal'),'f13','让四个模拟值都达标。首字等待 ≤ 1.5 s，长步间隔 ≤ 60 ms，JSON 100%，吞吐 ≥ 2,200 tok/s。');
  const sl=DG.sliders(sec.querySelector('#kSl'),[{k:'budget',l:'每步预填充预算',min:512,max:16384,v:8192,log:1,step:256},{k:'conc',l:'并发上限',min:8,max:256,v:96,log:1}],upd);
  DG.seg(sec.querySelector('#kCache'),[['on','开'],['off','关']],o.cache,v=>{o.cache=v;upd()});
  DG.seg(sec.querySelector('#kTs'),[['start','放在最开头'],['end','挪到用户消息末尾']],o.ts,v=>{o.ts=v;upd()});
  DG.seg(sec.querySelector('#kPol'),[['fcfs','先来先服务'],['lpm','最长前缀优先（SGLang lpm）']],o.pol,v=>{o.pol=v;upd()});
  DG.seg(sec.querySelector('#kSo'),[['none','只靠提示词'],['naive','逐个检查词表'],['xg','XGrammar']],o.so,v=>{o.so=v;upd()});
  function upd(){const r=sim({...o,...sl.vals});
   sec.querySelector('#kStat').innerHTML=DG.stats([['缓存命中',(r.hit*100).toFixed(0)+'%'],['每个请求要 prefill',Math.round(r.pTok).toLocaleString()+' token'],['同时运行',r.run+' / KV 最多 '+Math.floor(r.cap/5775)],['平均 TPOT',(r.tstep*1000).toFixed(1)+' ms']]);
   const C=[['首字等待 ≤ 1.5 s',r.ttft<=1.5,r.ttft>=60?'超过 60 s':r.ttft.toFixed(2)+' s'],['长步间隔 ≤ 60 ms',r.itl<=0.06,(r.itl*1000).toFixed(0)+' ms'],['JSON 100%',r.json===100,r.json+'%'],['吞吐 ≥ 2,200 tok/s',r.thr>=2200,Math.round(r.thr).toLocaleString()+' tok/s']];
   sec.querySelector('#kCheck').innerHTML=C.map(([l,ok,v])=>`<p class="${ok?'ok':'warn'}" style="margin:6px 0">${ok?'✓':'✕'} ${l}：${v}</p>`).join('');
   if(C.every(c=>c[1]))goal.hit();}
  upd();
 }},
city:{title:'同一套方案，两份配置',
 lead:'调参台里的每个开关，在两家引擎里对应下面这些参数。提示词模板的改动（把时间戳挪到后面）和引擎无关，是最便宜、收益最大的一步。',
 rows:[
  ['前缀缓存','V1 默认开启','默认开启（基数树）'],
  ['排队策略','先来先服务，或按优先级','<code>--schedule-policy lpm</code>'],
  ['每步预算','<code>--max-num-batched-tokens</code>','<code>--chunked-prefill-size</code>，配合 <code>--enable-mixed-chunk</code>'],
  ['并发上限','<code>--max-num-seqs</code>','<code>--max-running-requests</code>'],
  ['结构化输出','请求里用 <code>response_format</code>，后端默认 XGrammar','同左，或 <code>sampling_params.json_schema</code>；<code>--grammar-backend xgrammar</code>'],
  ['验证','<code>vllm:prefix_cache_hits</code>、TTFT/ITL 直方图','<code>sglang:cache_hit_rate</code>、TTFT/ITL 直方图']
 ],
 html:`<div class="g2"><div class="cmd"><pre>vllm serve meta-llama/Llama-3.1-8B-Instruct \\
  --max-model-len 16384 \\
  --max-num-seqs 64 \\
  --max-num-batched-tokens 2048</pre></div><div class="cmd"><pre>python -m sglang.launch_server \\
  --model-path meta-llama/Llama-3.1-8B-Instruct \\
  --context-length 16384 \\
  --max-running-requests 64 \\
  --chunked-prefill-size 2048 --enable-mixed-chunk \\
  --schedule-policy lpm</pre></div></div>`,
 note:'这是一组合理的起点，不是标准答案。真实取值要用你自己的流量压测确定。'},
trial:{title:'Boss 战：四道综合题',
 quiz:[
  {q:'调参台里，哪一步单独做收益最大、成本最低？',opts:['换更大的 GPU','把时间戳从提示词开头挪到末尾，让前缀缓存重新命中','把并发调到 256','关掉前缀缓存'],a:1,why:'命中率从 2% 升上去，每个请求要 prefill 的 token 少了一大半，TTFT、ITL、吞吐全部改善。',hint:'先看线索 1。'},
  {q:'并发从 64 调到 128，吞吐反而下降，为什么？',opts:['GPU 过热','KV 装不下这么多长会话，请求排队；缓存被挤掉，命中率下降，prefill 变多','网络拥塞','JSON 变长'],a:1,why:'并发上限要按 KV 容量算，Agent 的长上下文让容量很快见顶。',hint:'线索 2 和 3。'},
  {q:'打开「逐个检查词表」的约束解码后 JSON 全对了，但吞吐掉了一半。该怎么办？',opts:['关掉约束','换成预计算掩码的后端（XGrammar），并让掩码计算和 GPU 前向重叠','加大并发','减小预算'],a:1,why:'约束本身不该贵，贵的是做法。',hint:'回想 F12 第 3 幕。'},
  {q:'所有 SLO 都达标了，下个月流量翻倍。单卡上还有什么杠杆？',opts:['单卡已经到头，只能加卡','还可以试 FP8 量化省显存、投机解码降 TPOT、CUDA Graph 减少 CPU 开销，这些在第三层（熔岩）','把输出改短','关掉监控'],a:1,why:'第二层解决的是「调度」问题，第三层解决「每一步本身怎么更快、更省」。之后多副本还要靠集群路由（F23）。',hint:'看地图上的下一层。'}
 ],
 lab:{p:'用多轮共享前缀的数据集复现这个场景：先用「时间戳放开头」的模板跑一遍，再挪到末尾跑一遍，对比命中率和 TTFT。',
  v:'vllm serve meta-llama/Llama-3.1-8B-Instruct --max-num-seqs 64 --max-num-batched-tokens 2048\n\nvllm bench serve --model meta-llama/Llama-3.1-8B-Instruct \\\n  --dataset-name prefix_repetition --num-prompts 800 --max-concurrency 64 \\\n  --goodput ttft:1500 tpot:60',
  s:'python -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct \\\n  --max-running-requests 64 --chunked-prefill-size 2048 --schedule-policy lpm\n\npython -m sglang.bench_serving --backend sglang \\\n  --dataset-name generated-shared-prefix --num-prompts 800 --max-concurrency 64',
  note:'内置数据集的名字和参数以 --help 为准；更真实的做法是回放你自己的 Agent 日志。'}}
});
};
})();
