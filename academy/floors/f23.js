/* F23 集群路由 */
(function(){
window.DG.floors.f23=function(root,DG){
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* 每个副本一个 LRU 前缀缓存；命中只需 prefill 新的 500 token，没命中要算整段 8000 token */
function run(c){const r=rng(11),pick=rng(23),w=Array.from({length:c.M},(_,i)=>1/Math.pow(i+1,c.skew)),tot=w.reduce((a,b)=>a+b,0),cdf=[];let acc=0;w.forEach(x=>{acc+=x/tot;cdf.push(acc)});
 const caches=Array.from({length:c.R},()=>new Map()),busy=Array(c.R).fill(0),cnt=Array(c.R).fill(0);
 let now=0,hits=0,tt=0,n=0,rr=0;const lat=[],N=12000,HIT=0.03,MISS=0.26;
 for(let i=0;i<N;i++){now+=-Math.log(1-r())/c.lam;const u=r();let lo=0,hi=c.M-1;while(lo<hi){const m=(lo+hi)>>1;if(cdf[m]<u)lo=m+1;else hi=m}const s=lo;
  let k;const ld=j=>Math.max(0,busy[j]-now);
  if(c.pol==='rr')k=rr++%c.R;
  else if(c.pol==='ll'){k=0;for(let j=1;j<c.R;j++)if(ld(j)<ld(k))k=j}
  else if(c.pol==='p2c'){const a=Math.floor(pick()*c.R);let b=Math.floor(pick()*(c.R-1));if(b>=a)b++;k=ld(a)<=ld(b)?a:b}
  else if(c.pol==='sa'){k=(s*2654435761>>>0)%c.R}
  else{let best=-1;for(let j=0;j<c.R;j++)if(caches[j].has(s)&&(best<0||ld(j)<ld(best)))best=j;
   let m=0;for(let j=1;j<c.R;j++)if(ld(j)<ld(m))m=j;k=(best>=0&&ld(best)-ld(m)<=c.th)?best:m}
  const hit=caches[k].has(s);if(hit)caches[k].delete(s);caches[k].set(s,1);if(caches[k].size>c.cap)caches[k].delete(caches[k].keys().next().value);
  const start=Math.max(now,busy[k]);busy[k]=start+(hit?HIT:MISS);
  if(i>2000){n++;hits+=hit;cnt[k]++;const t=busy[k]-now;tt+=t;lat.push(t)}}
 lat.sort((a,b)=>a-b);const uni=new Set();caches.forEach(m=>m.forEach((_,key)=>uni.add(key)));
 return {hit:hits/n,ttft:tt/n,p99:lat[Math.floor(lat.length*0.99)],cnt,uni:uni.size};}
const PN={rr:'轮询',ll:'最少排队',p2c:'二选一',sa:'会话亲和',ca:'缓存感知'};
DG.page(root,{id:'f23',
enc:{title:'加了 8 台机器，缓存命中率却只有单机的水平',
 lead:'上一层给每台机器都配了前缀缓存。现在你有 8 个副本，前面放一个负载均衡器，用最常见的轮询把请求均匀分出去。1000 个会话，每个副本能缓存 50 个。8 台合起来能放 400 个会话，命中率应该很高才对。',
 html:`<div class="card"><div id="e23"></div></div>`,
 init(sec,DG){const a=run({pol:'rr',R:8,lam:30,M:1000,skew:1,cap:50,th:0}),b=run({pol:'ca',R:8,lam:30,M:1000,skew:1,cap:50,th:0.2});
  sec.querySelector('#e23').innerHTML=DG.stats([['8 个副本的缓存总容量','400 个会话'],['轮询下实际缓存的不同会话',a.uni+' 个'],['轮询的命中率',(a.hit*100).toFixed(0)+'%'],['同样的机器，缓存感知路由',(b.hit*100).toFixed(0)+'%']])+`<p class="note">轮询按固定顺序分配所有请求，同一会话的下一轮可能落在没有前缀的副本上。热门会话还可能在多个副本中重复存储，挤占缓存。</p>`;}},
why:{title:'让路由器知道「谁家有缓存」',
 lead:'缓存感知路由在路由器里为每个副本维护一份近似的前缀树（SGLang 的路由器就是这么做的），或者直接订阅各副本的 KV 事件（llm-d、Dynamo 的做法）。新请求来时，先找前缀匹配最长的副本；但如果那台已经排了很长的队，就退回负载最轻的副本，否则热门会话会把一台机器压垮。',
 html:`<div class="card"><svg class="diag" viewBox="0 0 640 200" role="img" aria-label="缓存感知路由的决策">
 <rect x="10" y="75" width="120" height="50" rx="10" fill="var(--tint)" stroke="var(--line)"/><text x="70" y="105" font-size="13" text-anchor="middle">新请求</text>
 <rect x="180" y="65" width="200" height="70" rx="10" fill="var(--accent)" stroke="var(--warn)"/><text x="280" y="92" font-size="13" text-anchor="middle">哪台的前缀最长？</text><text x="280" y="114" font-size="12" text-anchor="middle" fill="var(--muted)">那台的队列比最闲的多出多少？</text>
 <rect x="440" y="20" width="190" height="60" rx="10" fill="var(--tint)" stroke="var(--c1)"/><text x="535" y="46" font-size="13" text-anchor="middle">差距不大：发给有缓存的</text><text x="535" y="66" font-size="12" text-anchor="middle" fill="var(--muted)">省掉重算</text>
 <rect x="440" y="120" width="190" height="60" rx="10" fill="var(--tint)" stroke="var(--c4)"/><text x="535" y="146" font-size="13" text-anchor="middle">差距太大：发给最闲的</text><text x="535" y="166" font-size="12" text-anchor="middle" fill="var(--muted)">防止热点压垮一台</text>
 <path d="M130 100 L180 100 M380 90 L440 50 M380 110 L440 150" stroke="var(--muted)" stroke-width="2" fill="none"/></svg></div>`,
 rows:[['轮询','不看任何状态','缓存被打散，命中率低'],['最少排队','看各副本的队列长度','负载均衡，但不管缓存'],['二选一（Power of Two Choices）','随机挑两台，发给队列短的那台','几乎和最少排队一样均衡，但不用实时看全部副本的状态，适合副本很多的时候；同样不管缓存'],['会话亲和（Session Affinity），常用一致性哈希实现','同一会话固定发到同一台','缓存好，但热点会话压垮一台，扩缩容时缓存大面积失效'],['缓存感知 + 负载阈值','前缀匹配和队列一起看','需要路由器了解各副本的缓存']],
 head:['策略','看什么','问题']},
fix:{title:'路由沙盘',
 lead:'8 个副本，请求按泊松到达。选路由策略，缓存感知还要调「负载差距阈值」：有缓存的那台比最闲的多排了多少秒，就放弃缓存改发给最闲的。各策略回放同一组请求，派发时预登记缓存。这里用排队时间加预填充耗时估算 TTFT，命中按 30 ms，未命中按 260 ms。',
 html:`<div class="g2"><div class="card"><div class="seg" id="rP"></div><div id="rSl" style="margin-top:10px"></div></div><div class="card"><div id="rSt"></div><div id="rBar"></div></div></div><div id="rGoal"></div>`,
 init(sec,DG){const st={pol:'rr'};
  const goal=DG.goal(sec.querySelector('#rGoal'),'f23','8 个副本、每秒 30 个请求、偏斜 1.0：命中率 ≥ 70%，平均 TTFT ≤ 0.1 秒。');
  DG.seg(sec.querySelector('#rP'),Object.entries(PN),st.pol,v=>{st.pol=v;upd()});
  const sl=DG.sliders(sec.querySelector('#rSl'),[{k:'th',l:'负载差距阈值（只对缓存感知有效）',min:0.01,max:2,v:1,log:1,step:0.01,u:' s',f:v=>v.toFixed(2)},{k:'R',l:'副本数',min:2,max:16,v:8,step:1},{k:'lam',l:'请求速率（每秒）',min:5,max:60,v:30,step:5},{k:'skew',l:'会话热度偏斜',min:0.4,max:1.6,v:1,step:0.1,f:v=>v.toFixed(1)}],upd);
  function upd(){const v=sl.vals,x=run({pol:st.pol,R:v.R,lam:v.lam,M:1000,skew:v.skew,cap:50,th:v.th});
   sec.querySelector('#rSt').innerHTML=DG.stats([['命中率',(x.hit*100).toFixed(0)+'%'],['平均 TTFT',x.ttft.toFixed(3)+' s'],['P99 TTFT',x.p99.toFixed(2)+' s'],['缓存里的不同会话',x.uni]]);
   const mx=Math.max(...x.cnt);sec.querySelector('#rBar').innerHTML='<p class="small mute">每个副本处理的请求数</p>'+DG.bars(x.cnt.map((c,i)=>[`副本 ${i+1}`,c,mx,c===mx?'var(--warn)':'var(--line2)',c]));
   if(v.R===8&&v.lam===30&&Math.abs(v.skew-1)<0.01&&x.hit>=0.7&&x.ttft<=0.1)goal.hit();}
  upd();},
 note:'阈值太大，热门会话全挤到一台机器；阈值太小，又退化成最少排队，缓存被打散。好的值取决于命中和不命中的代价差，所以生产系统里这个阈值通常要按业务压测来定。'},
city:{title:'谁来当路由器，怎么扩缩容',
 lead:'路由不在推理引擎内部，而在它前面。SGLang 自带一个 Rust 写的路由器 sgl-router（也叫 SGLang Model Gateway），支持缓存感知、PD 分离和多种负载策略；官方测试里，缓存感知把命中率从约 20% 提到约 75%，吞吐接近翻倍。vLLM 方面，常见的是 vLLM production-stack 的路由器，或者 llm-d 的推理调度器（在 Kubernetes Gateway API 上按前缀、KV 使用和队列打分），NVIDIA Dynamo 也有自己的 KV 感知路由。vLLM 项目下还有 AIBrix：用 Envoy 做网关，路由策略包括随机、最少请求、二选一、前缀缓存感知、会话亲和、按 SLO、公平性（VTC）和 PD 分离，并通过 KV 事件同步建立全局的前缀索引。帖子作者就是从修 AIBrix 的 bug 开始学推理的。',
 rows:[
  ['路由器','production-stack 路由器、llm-d 调度器、Dynamo','<code>sglang_router</code>（<code>--policy cache_aware</code>）'],
  ['开源网关','AIBrix（vllm-project/aibrix）：Envoy 网关 + 多种路由策略 + 分布式 KV 缓存','sgl-router 自带缓存感知、二选一等策略'],
  ['缓存信息从哪来','订阅副本的 KV 事件，或按请求历史近似','路由器内维护每个副本的近似前缀树'],
  ['扩缩容看什么指标','队列长度、KV 使用率、TTFT（不要只看 GPU 利用率）','同左'],
  ['扩缩容的代价','新副本冷启动：加载权重、编译、CUDA Graph 捕获，可能要几分钟；新副本缓存是空的','同左']
 ],head:['','vLLM 生态','SGLang'],
 note:'GPU 利用率无法直接反映用户等待时间。结合排队、首词元延迟、KV 压力和抢占次数判断是否扩容。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'8 个副本、轮询分发，为什么命中率和单机差不多？',opts:['缓存太小','同一会话的请求被打散到不同副本，热门会话又在每台都存一份，有效缓存容量没有增加','路由器太慢','副本太多'],a:1,why:'第 1 幕的「不同会话」数说明了问题。',hint:'第 1 幕。'},
  {q:'像本例一样把会话哈希值对副本数取模，有什么风险？',opts:['没有风险','热门会话可能使单机过载，副本数变化时很多会话也会被重新映射','命中率低','不能用于 PD 分离'],a:1,why:'一致性哈希可以减少扩缩容时的重新映射，仍需留意热点。',hint:'第 2 幕的表格。'},
  {q:'用 GPU 利用率做 HPA 扩容指标，常见的结果是？',opts:['刚刚好','只看 GPU 忙闲可能误判，还应看排队、KV 占用和首词元延迟','永远不扩容','更省钱'],a:1,why:'回看 F5 的「nvidia-smi 100% 不等于算满」。',hint:'看第 4 幕的提示。'},
  {q:'你负责一个多租户推理网关，最先要接入哪类信号？',opts:['GPU 温度','每个副本的前缀缓存情况和队列长度','CPU 使用率','磁盘空间'],a:1,why:'这两个信号决定了路由的收益和风险。',hint:'第 3 幕的两个维度。'}
 ],
 lab:{p:'起两个副本加一个路由器，用多轮对话压测，对比轮询和缓存感知的命中率与 TTFT。',
  v:'# 起两个副本，然后用 vLLM production-stack 或 llm-d 的路由器\nvllm serve meta-llama/Llama-3.1-8B-Instruct --port 8001 --enable-prefix-caching\nvllm serve meta-llama/Llama-3.1-8B-Instruct --port 8002 --enable-prefix-caching',
  s:'python -m sglang_router.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct \\\n  --dp-size 2 --policy cache_aware\n# 或者单独起路由器：\npython -m sglang_router.launch_router --worker-urls http://w1:30000 http://w2:30000 --policy cache_aware',
  note:'压测用 SGLang 的 bench_serving 或 vLLM 的 benchmarks，选多轮对话数据集。'}}
});
};
})();
