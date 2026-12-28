/* S2 支线：Agent 团队的推理账单（读 Anthropic《Evidence from scaling agents》后新增） */
(function(){
window.DG.floors.s2=function(root,DG){
/* 估算模型（示意，不是实测）：
   70B 级 GQA 模型、FP8 KV，每 token 的 KV 约 160 KB；每个副本 4 张 H100，扣掉权重后约 200 GB 放 KV。
   每个副本的 decode 总吞吐 agg(b)=TMAX·b/(b+B0)，单个会话的速度 TMAX/(b+B0)，并发很小时约 S0。
   任务时间按文章脚注的「带准备期的幂律」：T(N)=t0+W/N^λ，再乘以推理变慢的倍数。 */
const KVT=163840,MEM=200e9,S0=80,TMAX=6000,B0=TMAX/S0,CTX=48000,SHARE=16000,T0=0.3,W=120,GPR=4;
const TASK={math:['数学证明（λ≈0.9）',0.9],ml:['机器学习（λ≈0.6）',0.6],sw:['软件构建（λ≈0.5）',0.5]};
function sim(N,lam,R,pc){
 const per=pc?(CTX-SHARE)*KVT:CTX*KVT,fixed=pc?SHARE*KVT:0;
 const capR=Math.max(1,Math.floor((MEM-fixed)/per)),cap=capR*R,c=Math.min(N,cap);
 const sq=TMAX/(c/R+B0),eff=sq*c/N,slow=S0/eff;
 const T=T0+W/Math.pow(N,lam)*slow,ideal=T0+W/Math.pow(N,lam);
 const tok=N*W/Math.pow(N,lam)*S0*3600;
 return {capR,cap,c,sq,eff,slow,T,ideal,gpuh:R*GPR*T,tok};
}
const lamEff=(N,lam,R,pc)=>{if(N<2)return NaN;const a=sim(N/2,lam,R,pc).T-T0,b=sim(N,lam,R,pc).T-T0;return Math.log2(a/b)};
const h=v=>v>=100?v.toFixed(0)+' 小时':v.toFixed(1)+' 小时';
DG.page(root,{id:'s2',
enc:{title:'Agent 团队从 10 个加到 100 个，结果反而更慢了',
 lead:'研究员读了 Anthropic 的报告：大团队「用一点算力换很多时间」。于是把一个软件构建任务的 Agent 团队从 10 个加到 100 个，期待快好几倍。可是团队背后的推理池只有 2 个副本（8 张 H100），100 个长会话的 KV 缓存放不下，Agent 只能轮流跑，每个 Agent 每秒分到的 token 少了一大半，任务反而比 30 个 Agent 时更慢。',
 html:`<div class="card"><div id="e1"></div><div id="e2"></div><p class="note">数字来自本层第 3 幕的估算模型，不是实测，只用来比较量级。</p></div>`,
 init(sec,DG){
  const r=[10,30,100].map(n=>[n,sim(n,0.5,2,0)]);
  const mx=Math.max(...r.map(x=>x[1].T));
  sec.querySelector('#e1').innerHTML=DG.bars(r.map(([n,x])=>[n+' 个 Agent',x.T,mx,n===100?'var(--warn)':n===30?'var(--c1)':'var(--c3)',h(x.T)]));
  const a=r[2][1];
  sec.querySelector('#e2').innerHTML=DG.stats([['推理池','2 个副本 · 8 张 H100'],['最多同时跑的会话','约 '+a.cap+' 个'],['100 个 Agent 时同时在跑',a.c+' 个，其余排队'],['每个 Agent 平均出字','约 '+a.eff.toFixed(0)+' token/s（理想约 '+S0+'）']]);
 }},
why:{title:'报告里的现象，落到推理层是什么问题',
 lead:'这篇报告讲的是 Agent 团队怎么干活，没有讲推理引擎。但每一个现象最后都变成推理集群上的负载：会话更多、更长、更突发，而且大量前缀是共享的。左列是报告里的数字，右边是它对推理层的含义。',
 head:['报告里的现象','对推理层意味着什么','相关楼层'],
 rows:[
  ['10 月同时在跑约 43,000 个 Agent，约四分之三在 10 人以上的团队里','并发会话数是第一容量指标，KV 缓存要按「同时活着的会话」规划','F3、F22'],
  ['一周以上工作量的输出 token 占比从 4% 涨到约 70%','会话又长又久，KV 放不进显存就要下沉到 CPU 内存或远端，不然只能重算','F11、F22'],
  ['同一团队共享任务说明、代码库上下文','前缀缓存（Prefix Caching）收益很大，前提是同一团队的请求落在同一批副本上','F10、F23'],
  ['大团队用约 1.14 倍的 token，换来约 10 倍快（到 95% 分数）','总 token 差不多，但峰值并发高很多、持续时间短：要的是弹性扩缩容（Autoscaling）和突发容量','F23'],
  ['10 月超过 99% 的消息有 Agent 参与；一个团队一天申请许可 61,435 次','流量是机器产生的，可能失控：需要准入控制（Admission Control）、限流（Rate Limiting）和按团队的配额（Quota）','F11、F23'],
  ['约三分之一的输出 token 用于互相检查','decode 预算要算上检查开销；看每个结果花多少 token（Goodput），不要只看请求量','F4'],
  ['一台显微镜时，从 8 个 Agent 加到 32 个只多约 20% 观察量','共享硬件饱和后，加人就没用了。推理池就是 Agent 团队的那台显微镜','F5、F7']
 ],
 note:'报告数字来自 Anthropic Institute 2026-12-15 的文章；右两列是我对推理层含义的推断，不是报告原文。'},
fix:{title:'推理账单模拟器：团队多大，推理池多大',
 lead:'选任务类型（决定团队扩展系数 λ），再调团队规模和推理池副本数，看任务多久出结果、推理池花多少 GPU 时间。蓝线是推理池无限大时的理想曲线，橙线是你这个推理池下的实际曲线。',
 html:`<div class="card"><p class="small mute">任务类型（λ 取报告里各领域的代表值）</p><div class="seg" id="tk"></div><p class="small mute" style="margin-top:10px">前缀缓存（同一团队共享 16K 的任务说明和上下文）</p><div class="seg" id="pc"></div><div id="sl" style="margin-top:10px"></div></div>
 <div class="card" style="margin-top:12px"><div id="so"></div><div id="ch"></div><div id="sg"></div></div>`,
 init(sec,DG){
  let tk='sw',pc='off',N=30,R=2;
  const gl=DG.goal(sec.querySelector('#sg'),'s2','软件构建任务（λ≈0.5）：18 小时内出结果，推理池总共不超过 260 GPU 小时。提示：推理池太小，加 Agent 会变慢；推理池太大，GPU 小时会超。');
  const xs=[1,2,3,5,8,12,20,30,50,80,120,200,300];
  const paint=()=>{
   const lam=TASK[tk][1],P=pc==='on',r=sim(N,lam,R,P),le=lamEff(N,lam,R,P);
   sec.querySelector('#so').innerHTML=DG.stats([
    ['出结果的时间',h(r.T)+'（理想 '+h(r.ideal)+'）'],
    ['推理池 GPU 时间','约 '+r.gpuh.toFixed(0)+' GPU 小时'],
    ['同时在跑 / 团队规模',r.c+' / '+N+(r.c<N?'（其余排队）':'')],
    ['每副本最多放下的会话','约 '+r.capR+' 个'],
    ['每个 Agent 平均出字','约 '+r.eff.toFixed(0)+' token/s'],
    ['有效扩展系数（和一半规模比）',isFinite(le)?le.toFixed(2)+'（任务本身 '+lam+'）':'—'],
    ['输出 token 总量','约 '+(r.tok/1e6).toFixed(0)+' M']]);
   DG.chart(sec.querySelector('#ch'),{xs,xlog:1,ylog:1,series:[
     {n:'推理池无限大',c:'var(--c2)',dash:1,ys:xs.map(n=>sim(n,lam,R,P).ideal)},
     {n:'你的推理池',c:'var(--warn)',ys:xs.map(n=>sim(n,lam,R,P).T)}],
    mark:N,hl:[{y:18,t:'18 小时',c:'var(--c3)'}],xl:'团队规模（个 Agent，对数）',yl:'出结果的时间（小时，对数）',yf:v=>v>=10?v.toFixed(0):v.toFixed(1),al:'出结果时间随团队规模变化'});
   if(tk==='sw'&&r.T<=18&&r.gpuh<=260)gl.hit();
  };
  DG.seg(sec.querySelector('#tk'),Object.entries(TASK).map(([k,v])=>[k,v[0]]),tk,v=>{tk=v;paint()});
  DG.seg(sec.querySelector('#pc'),[['off','关闭'],['on','开启']],pc,v=>{pc=v;paint()});
  DG.sliders(sec.querySelector('#sl'),[{k:'n',l:'团队规模',min:1,max:300,v:N,log:1,step:1,u:' 个 Agent'},{k:'r',l:'推理池副本数（每副本 4 张 H100）',min:1,max:32,v:R,step:1,u:' 个'}],v=>{N=Math.round(v.n);R=Math.round(v.r);paint()});
  paint();
 },
 note:'估算假设：70B 级 GQA 模型、FP8 权重和 KV，每 token 的 KV 约 160 KB；每个 Agent 的上下文 48K token，其中 16K 是团队共享前缀；每副本 4 张 H100，约 200 GB 放 KV；单会话低并发时约 80 token/s，副本满载约 6,000 token/s；任务准备期 0.3 小时，单个 Agent 做完要约 120 小时。λ 是报告里 14 个内部测试的区间代表值（数学证明约 0.87–0.90，机器学习 0.61–0.85，软件构建 0.38–0.69）。全部是示意数字。'},
city:{title:'在 vLLM 和 SGLang 里接住 Agent 团队的流量',
 lead:'Agent 团队的流量有三个特点：并发高、前缀大量共享、会话很长。引擎层面能调的旋钮前面的楼层都讲过，这里按 Agent 团队的需要重新排一遍。',
 head:['需要','vLLM','SGLang'],
 rows:[
  ['控制同时跑的会话数','<code>--max-num-seqs</code>','<code>--max-running-requests</code>'],
  ['团队共享前缀','前缀缓存，V1 默认开启（F10）','RadixAttention，默认开启（F10）'],
  ['同一团队落到同一批副本','外部路由：llm-d、AIBrix、Dynamo 等（F23）','sgl-router <code>--policy cache_aware</code>（F23）'],
  ['长会话的 KV 下沉','<code>--kv-transfer-config</code> 接 LMCache（F22）','HiCache：<code>--enable-hierarchical-cache</code>（F22）'],
  ['人在等的请求先跑','<code>--scheduling-policy priority</code>，请求里带 priority（F11）','<code>--schedule-policy</code> 选排队顺序；优先级支持以版本文档为准'],
  ['准入控制和按团队配额','引擎外做：网关（Gateway）或路由层限流','同左']
 ],
 note:'报告里有个例子很像推理层的准入控制：一个管中央数据库的 Agent 让别的团队先打招呼，再像空中交通管制一样错开请求，只把最大的请求交给人审批。推理平台也需要这样一层，只是通常做在网关和路由上，而不是交给一个 Agent。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'推理池固定 2 个副本，把 Agent 团队从 30 个加到 100 个，任务反而更慢。最主要的原因是？',opts:['模型变笨了','会话数超过 KV 缓存能放下的数量，Agent 只能轮流跑，每个分到的出字速度大降','网络带宽不够','前缀缓存命中率变高了'],a:1,why:'这就是报告里「一台显微镜」的情况：共享的硬件饱和后，加人不加产出，有效扩展系数会掉到 0 以下。',hint:'看第 3 幕的「同时在跑 / 团队规模」。'},
  {q:'报告说大团队用约 1.14 倍的 token 换来约 10 倍的速度。对推理平台最重要的启示是？',opts:['总 token 会涨 10 倍','总量变化不大，但峰值并发高很多、时间短，要能弹性扩容或预留突发容量','可以关掉前缀缓存','只需要更大的模型'],a:1,why:'账单按总 token 算差不多，但容量要按峰值并发准备。',hint:'回想 F23 的扩缩容。'},
  {q:'同一个团队的 100 个 Agent 共享 16K 的任务说明和代码上下文。最划算的做法是？',opts:['每个 Agent 换一份不同的系统提示词','开前缀缓存，并用缓存感知路由让这个团队落在同一批副本上','把上下文截短到 1K','每个请求都随机分发'],a:1,why:'共享前缀只存一份，既省 prefill 也省 KV 显存；随机分发会把缓存打散。',hint:'F10 和 F23。'},
  {q:'报告里一个 Agent 团队一天向别的 Agent 申请许可 61,435 次。推理层该怎么防这类流量？',opts:['不用管，GPU 越忙越好','在网关或路由层做准入控制、限流和按团队配额，并盯住每个结果花了多少 token','把所有 Agent 都关掉','只看请求数，请求多就扩容'],a:1,why:'机器产生的流量会自我放大，请求量和消息量会高估产出，要按有效产出（Goodput）来管。',hint:'第 2 幕最后两行。'}
 ],
 lab:{p:'用共享前缀的数据集，固定推理池，把并发从 25 调到 50、100、200，记下每个请求的 TPOT 和总吞吐，找到「加并发不再加吞吐」的拐点。这个拐点就是你推理池能撑住的团队规模。',
  v:'vllm serve meta-llama/Llama-3.1-8B-Instruct --max-num-seqs 256\n\nfor c in 25 50 100 200; do\n  vllm bench serve --model meta-llama/Llama-3.1-8B-Instruct \\\n    --dataset-name prefix_repetition --num-prompts 800 --max-concurrency $c\ndone',
  s:'python -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct --max-running-requests 256\n\nfor c in 25 50 100 200; do\n  python -m sglang.bench_serving --backend sglang \\\n    --dataset-name generated-shared-prefix --num-prompts 800 --max-concurrency $c\ndone',
  note:'数据集名称和参数以 --help 为准；更真实的做法是回放你自己的 Agent 团队日志。'}}
});
};
})();
