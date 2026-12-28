/* F11 调度与抢占 */
(function(){
window.DG.floors.f11=function(root,DG){
const H=DG.hw;
const REQ=[[12,10],[8,18],[16,6],[6,14],[10,12],[14,8],[8,16],[12,10],[10,14],[6,12]];
const COL=['var(--warn)','var(--c1)','var(--c4)','var(--line2)','var(--c2)','var(--c3)','var(--warn)','var(--c1)','var(--c2)','var(--warn)'];
/* 块大小 4，池子 24 块。ratio = 准入时为已运行请求的剩余输出预留的比例 */
function sim(ratio,pool){const BS=4,blk=n=>Math.ceil(n/BS);
 const st=REQ.map(([p,o],i)=>({i,p,o,gen:0,len:0,run:false,done:false,pre:0}));
 let wait=[...st],run=[],t=0,pre=0,waste=0,time=0;const trace=[];
 while(st.some(r=>!r.done)&&t<400){t++;
  const used=()=>run.reduce((a,r)=>a+blk(r.len),0);
  const resv=()=>Math.ceil(ratio*run.reduce((a,r)=>a+Math.max(0,blk(r.p+r.o)-blk(r.len)),0));
  const admitted=[];
  while(wait.length){const r=wait[0],need=blk(r.p+r.gen+1);if(pool-used()-need>=resv()){wait.shift();r.len=r.p+r.gen;r.run=true;run.push(r);admitted.push(r);if(r.gen)waste+=r.gen}else break}
  time+=1+admitted.reduce((a,r)=>a+r.len,0)/16;   // 一步 = 1 个时间单位，prefill 每 16 个 token 再加 1
  const ev=[];
  for(const r of [...run]){if(admitted.includes(r)||!r.run)continue;
   if(blk(r.len+1)>blk(r.len)&&used()+1>pool){const v=run.filter(x=>x!==r).pop()||r;run=run.filter(x=>x!==v);v.run=false;v.len=0;wait.unshift(v);pre++;ev.push(v.i);if(v===r)continue}
   r.len++;r.gen++;if(r.gen>=r.o){r.done=true;r.run=false;run=run.filter(x=>x!==r)}}
  trace.push({t,time,used:run.reduce((a,r)=>a+blk(r.len),0),n:run.length,ev,ids:run.map(r=>r.i)})}
 return {T:Math.round(time),steps:t,pre,waste,trace}}
function plot(r,pool){const W=660,Hh=200,n=r.trace.length,bw=(W-50)/Math.max(n,1);let s=`<svg class="diag" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="KV 块占用随时间变化">`;
 s+=`<line x1="40" x2="${W-10}" y1="${Hh-30-150}" y2="${Hh-30-150}" stroke="var(--c3)" stroke-dasharray="5 4"/><text x="${W-12}" y="${Hh-186}" font-size="12" text-anchor="end" fill="var(--c3)">池子上限 ${pool} 块</text>`;
 r.trace.forEach((tr,i)=>{const h=tr.used/pool*150;s+=`<rect x="${40+i*bw}" y="${Hh-30-h}" width="${Math.max(1,bw-.5)}" height="${h}" fill="var(--line2)"/>`;if(tr.ev.length)s+=`<text x="${40+i*bw}" y="${Hh-30-h-6}" font-size="14" fill="var(--warn)">✕</text>`});
 s+=`<text x="40" y="${Hh-8}" font-size="12" fill="var(--muted)">时间（步）→　共 ${r.steps} 步、${r.T} 个时间单位，✕ = 发生抢占</text></svg>`;return s}
DG.page(root,{id:'f11',
enc:{title:'显存满了，正在写字的请求还要新块',
 lead:'连续批让大家尽量多地挤进来，分页让 KV 按需增长。可这意味着：开始时每个人都装得下，写着写着，池子就满了。这时一个正在 decode 的请求需要一个新块。调度器该怎么办？',
 html:`<div class="g3"><div class="card"><h3>拒绝新请求？</h3><p>只能防止以后，不能解决眼下：已经在跑的请求还在长。</p></div><div class="card"><h3>让它等？</h3><p>它占着的块不放，别人也写不了，大家一起卡住。</p></div><div class="card"><h3>踢掉一个人</h3><p>选一个请求暂停，释放它的块，让其他人继续。这就是<b>抢占</b>（preemption）。</p></div></div>`},
why:{title:'被踢掉的 KV 怎么办：换出到 CPU，还是丢掉以后重算',
 lead:'换出（swap）要把 KV 经 PCIe 搬到 CPU 内存，恢复时再搬回来。重算（recompute）直接丢掉 KV，恢复时把「原 prompt + 已生成的内容」当作新 prompt 再 prefill 一遍。拖动看看两种代价。',
 html:`<div class="card"><div class="seg" id="swM"></div><div id="swSl"></div><div id="swChart"></div><div id="swStat"></div>
 <p class="note">单看搬运时间，换出常常更便宜（GQA 让每个 token 的 KV 很小）。但两家引擎今天都选择了重算：重算不占 PCIe 和 CPU 内存、实现简单，而且前缀缓存（F10）常常能让「重算」的前半段直接命中；被抢占的请求本来就少见，调好准入策略比优化抢占更划算。vLLM V1 已经去掉了 swap 模式。</p></div>`,
 init(sec,DG){
  const st={m:'8b'};
  const sl=DG.sliders(sec.querySelector('#swSl'),[{k:'n',l:'被抢占请求的上下文长度',min:256,max:65536,v:4096,log:1,u:' token'},{k:'bw',l:'PCIe 有效带宽',min:10,max:64,v:25,u:' GB/s'}],upd);
  DG.seg(sec.querySelector('#swM'),[['8b','Llama-3-8B（1 卡）'],['70b','Llama-3-70B（按 4 卡张量并行）']],st.m,v=>{st.m=v;upd()});
  function cost(n,bw){const m=H.model[st.m],g=H.gpu.h100,tp=st.m==='70b'?4:1;return {sw:2*n*H.kv(m)/(bw*1e9*tp),rc:2*m.P*n/(g.F*0.6*tp)}}
  function upd(){const v=sl.vals,xs=[256,512,1024,2048,4096,8192,16384,32768,65536];const c=cost(v.n,v.bw);
   DG.chart(sec.querySelector('#swChart'),{xs,xlog:1,ylog:1,series:[{n:'换出再换回',c:'var(--c2)',ys:xs.map(x=>cost(x,v.bw).sw*1000)},{n:'丢掉后重算',c:'var(--warn)',ys:xs.map(x=>cost(x,v.bw).rc*1000)}],mark:v.n,yf:v=>v>=1?v.toFixed(0):v.toFixed(2),xf:v=>v>=1024?(v/1024)+'K':v,xl:'上下文（token）',yl:'恢复代价（ms，对数）',al:'换出和重算的代价'});
   sec.querySelector('#swStat').innerHTML=DG.stats([['换出 + 换回',DG.fmtT(c.sw)],['重算 prefill',DG.fmtT(c.rc)],['KV 大小',DG.fmtB(v.n*H.kv(H.model[st.m]))],['单看时间更省的是',c.sw<c.rc?'换出':'重算']]);}
  upd();
 }},
fix:{title:'调度器的真正功夫：准入时就留余量',
 lead:'与其事后抢占，不如事前少接一点。准入新请求时，为已在运行的请求「将来还要长的部分」预留一些块。预留太少，频繁抢占，白算一堆；预留太多，批开不大，吞吐下降。这里 10 个请求，KV 池 24 块（每块 4 token）。每一步算 1 个时间单位，做 prefill 的那一步按 token 数额外加时间，被抢占的请求重新进来时要重算全部内容。',
 html:`<div class="card"><div id="adSl"></div><div id="adPlot"></div><div id="adStat"></div></div><div id="adGoal"></div>`,
 init(sec,DG){
  const goal=DG.goal(sec.querySelector('#adGoal'),'f11','找到一个预留比例，做到 0 次抢占，同时总耗时比最保守设置（预留 100%）至少少 10%。');
  const sl=DG.sliders(sec.querySelector('#adSl'),[{k:'r',l:'为运行中请求预留的比例',min:0,max:1,v:0,step:0.05,f:v=>Math.round(v*100)+'%'}],upd);
  const safe=sim(1,24);
  function upd(){const r=sim(sl.vals.r,24);
   sec.querySelector('#adPlot').innerHTML=plot(r,24);
   sec.querySelector('#adStat').innerHTML=DG.stats([['总耗时',r.T+' 单位'],['抢占次数',r.pre],['白算的 token',r.waste],['最保守（预留 100%）',safe.T+' 单位']]);
   if(r.pre===0&&r.T<=0.9*safe.T)goal.hit();}
  upd();
 }},
city:{title:'都用重算，策略细节不同',
 lead:'vLLM V1 在需要新块却没有空闲块时，从运行队列里挑优先级最低（默认是最晚进来）的请求抢占，丢掉 KV 放回等待队列最前面。SGLang 在 decode 前检查显存，不够就「撤回」（retract）一部分 decode 请求，同时把准入的保守系数调高，后面少接新请求，再慢慢降回去。',
 rows:[
  ['抢占方式','重算（V1 不再支持 swap）','撤回（retract）后重算，前缀常常还在基数树里'],
  ['挑谁','运行队列里优先级最低的（FCFS 下是最晚进来的）','按策略挑一部分 decode 请求撤回'],
  ['准入余量','按块是否够用准入；配合 <code>--max-num-seqs</code> 控制','<code>--schedule-conservativeness</code>，以及内部自适应的 new_token_ratio'],
  ['优先级','<code>--scheduling-policy priority</code>，请求里带 priority','<code>--schedule-policy</code> 选择排队顺序'],
  ['观测','<code>vllm:num_preemptions</code>','日志里的 retract 记录、<code>sglang:num_queue_reqs</code>'],
  ['源码','<code>vllm/v1/core/sched/scheduler.py</code> 的 _preempt_request','<code>python/sglang/srt/managers/scheduler.py</code>、<code>schedule_policy.py</code>']
 ],
 note:'参数和指标名以你所用版本为准。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'监控显示抢占次数持续很高，TPOT 抖动大。最先尝试什么？',opts:['加大并发上限','降低并发上限或提高准入保守程度，给运行中的请求留余量','关掉 KV Cache','换更快的 CPU'],a:1,why:'频繁抢占说明准入太激进，被抢占的请求还要重算，白白浪费算力。',hint:'看第 3 幕。'},
  {q:'为什么 vLLM V1 只保留重算，不再支持换出？',opts:['GPU 不支持 PCIe','重算更简单、不占 PCIe 和 CPU 内存，配合前缀缓存代价常常不大；在新架构里开销更低','换出会损坏数据','重算永远比换出快'],a:1,why:'换出不一定更慢，但它带来额外的复杂度和资源占用；V1 文档说明重算在 V1 架构下开销更低。',hint:'回想第 2 幕下方的说明。'},
  {q:'被重算的请求，最理想的情况是什么？',opts:['重新跑一遍全部','它的前缀还在前缀缓存里，大部分直接命中，只需重算尾巴','永远不能恢复','必须换到别的 GPU'],a:1,why:'被抢占时释放的块如果还没被别人覆盖，重新进来时就能命中缓存。',hint:'F10 的缓存在这里帮上忙。'},
  {q:'调度器每一步都要做准入、抢占、组批，而且是 Python 写的。这带来什么新问题？',opts:['没有问题','GPU 每步要等 CPU 把调度做完，小模型、高并发时尤其明显（F15）','显存变小','模型精度下降'],a:1,why:'这是这一层的副作用：CPU 开销开始显形，下一层用重叠调度、CUDA Graph 来解决。',hint:'看副作用。'}
 ],
 lab:{p:'把 KV 池故意调小，制造抢占，观察指标和日志。',
  v:'vllm serve meta-llama/Llama-3.1-8B-Instruct --gpu-memory-utilization 0.3 --max-num-seqs 256\nvllm bench serve --model meta-llama/Llama-3.1-8B-Instruct \\\n  --dataset-name random --random-input-len 1000 --random-output-len 1000 \\\n  --num-prompts 300 --max-concurrency 256\ncurl -s localhost:8000/metrics | grep preempt',
  s:'python -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct \\\n  --mem-fraction-static 0.35 --schedule-conservativeness 0.3\n# 再用 1.5 跑一次对比\npython -m sglang.bench_serving --backend sglang \\\n  --dataset-name random --random-input-len 1000 --random-output-len 1000 \\\n  --num-prompts 300 --max-concurrency 256',
  note:'看日志里的抢占或 retract 次数，以及吞吐、TPOT 的变化。'}}
});
};
})();
