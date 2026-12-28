/* F22 多级 KV 缓存 */
(function(){
window.DG.floors.f22=function(root,DG){
const F=989e12,KV=131072,tokT=2*8e9/(F*0.6),attnT=L=>L*L*32*4096*4/(F*0.4)/2;
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* 会话访问服从幂律；GPU → CPU 内存 → SSD 三级 LRU，被挤出的下沉一级 */
function simulate(c){const r=rng(3),w=Array.from({length:c.N},(_,i)=>1/Math.pow(i+1,c.skew)),tot=w.reduce((a,b)=>a+b,0),cdf=[];let acc=0;w.forEach(x=>{acc+=x/tot;cdf.push(acc)});
 const sz=c.S*KV,cap=[Math.floor(56e9/sz),Math.floor(c.cpu*1e9/sz),Math.floor(c.ssd*1e9/sz)];
 const tiers=[new Map(),new Map(),new Map()],hit=[0,0,0,0];let t=0;const N=20000;
 const restore=[0,sz/25e9,sz/10e9,tokT*c.S+attnT(c.S)];
 function put(i,k){if(i>2)return;if(cap[i]<=0){put(i+1,k);return}tiers[i].set(k,1);if(tiers[i].size>cap[i]){const old=tiers[i].keys().next().value;tiers[i].delete(old);put(i+1,old)}}
 for(let n=0;n<N;n++){const u=r();let lo=0,hi=c.N-1;while(lo<hi){const m=(lo+hi)>>1;if(cdf[m]<u)lo=m+1;else hi=m}
  let tier=3;for(let i=0;i<3;i++)if(tiers[i].has(lo)){tier=i;tiers[i].delete(lo);break}
  if(n>2000){hit[tier]++;t+=Math.min(restore[tier],restore[3])+500*tokT+0.01}put(0,lo)}
 const M=N-2001;return {hit:hit.map(h=>h/M),ttft:t/M,cap,restore,sz}}
const MD={
 '8b':{n:'Llama-3-8B，1 卡',tok:2*8e9/(F*0.6),at:L=>L*L*32*4096*4/(F*0.4)/2,kv:131072,pcie:25e9},
 '70b':{n:'Llama-3-70B，TP4',tok:2*70.6e9/(4*F*0.6),at:L=>L*L*80*8192*4/(4*F*0.4)/2,kv:327680,pcie:100e9},
 'ds':{n:'DeepSeek-V3（MLA），8 卡',tok:2*37e9/(8*F*0.6),at:L=>L*L*61*128*192*4/(8*F*0.4)/2,kv:70272,pcie:25e9}};
DG.page(root,{id:'f22',
enc:{title:'1000 个 Agent 会话，GPU 只装得下 26 个',
 lead:'你的 Agent 平台有 1000 个活跃会话，每个会话的上下文（系统提示词、工具说明、历史）约 16K token。Llama-3-8B 每个 token 的 KV 是 128 KB，一个会话就是 2.1 GB。一张 H100 去掉权重后约 56 GB 能放 KV，也就是 26 个会话。F10 的前缀缓存再聪明，也只能在这 26 个里挑。',
 html:`<div class="card">${DG.stats([['活跃会话','1000 个'],['每个会话的 KV','2.1 GB'],['全部会话的 KV','约 2.1 TB'],['GPU 能放下','26 个会话']])}<div id="e22"></div></div>`,
 init(sec,DG){const s=simulate({N:1000,S:16000,skew:0.8,cpu:0,ssd:0});
  sec.querySelector('#e22').innerHTML=DG.bars([['GPU 命中',s.hit[0]*100,100,'var(--c1)',(s.hit[0]*100).toFixed(0)+'%'],['没命中，整段重算',s.hit[3]*100,100,'var(--warn)',(s.hit[3]*100).toFixed(0)+'%']])+`<p class="note">模拟 2 万次会话访问：大部分请求的前缀都已被挤出 GPU，只能重算 16K token，每次约 ${s.restore[3].toFixed(2)} 秒。平均 TTFT 约 ${s.ttft.toFixed(2)} 秒。</p>`;}},
why:{title:'搬回来，还是重算？',
 lead:'被挤出 GPU 的 KV 不一定要扔掉。CPU 内存通常比显存大好几倍（一台机器 1–2 TB），NVMe SSD 更大。问题是：从下一级把 KV 搬回 GPU，比重算更快吗？选一个模型，看三条曲线。',
 html:`<div class="card"><div class="seg" id="wm"></div><div id="wc"></div></div>`,
 init(sec,DG){const xs=[];for(let L=1000;L<=131072;L*=1.4)xs.push(Math.round(L));
  function p(k){const m=MD[k];DG.chart(sec.querySelector('#wc'),{xs,xlog:1,ylog:1,series:[{n:'重算',c:'var(--warn)',ys:xs.map(L=>m.tok*L+m.at(L))},{n:'从 SSD 读（10 GB/s）',c:'var(--c4)',ys:xs.map(L=>L*m.kv/10e9)},{n:'从 CPU 内存读（PCIe）',c:'var(--c1)',ys:xs.map(L=>L*m.kv/m.pcie)}],xl:'前缀长度（token，对数）',yl:'恢复这段 KV 要多久（秒，对数）',yf:v=>v<1?(v*1e3).toPrecision(2)+' ms':v.toPrecision(2)+' s',al:'恢复 KV 的三种方式对比'})}
  DG.seg(sec.querySelector('#wm'),Object.entries(MD).map(([k,m])=>[k,m.n]),'8b',p);p('8b');},
 note:'重算的代价随长度超线性增长（注意力是平方），搬运的代价是线性的，所以前缀越长，越值得搬。MLA 这类 KV 很小的模型，搬运尤其划算。多张卡可并行搬运各自分片，总带宽还受共享链路和存储吞吐限制。'},
fix:{title:'三级缓存沙盘',
 lead:'给这台机器配上 CPU 内存和 SSD 两级缓存。被挤出 GPU 的会话先下沉到 CPU，再下沉到 SSD；命中后比较搬回与重算的预计时间，取更快的一种。命中率按找到缓存的层级统计。每次另算 500 个新 token，暂不计存储排队和链路争用。',
 html:`<div class="g2"><div class="card"><div id="tSl"></div></div><div class="card"><div id="tBar"></div><div id="tSt"></div></div></div><div id="tGoal"></div>`,
 init(sec,DG){const goal=DG.goal(sec.querySelector('#tGoal'),'f22','1000 个会话、每个 16K token：把平均 TTFT 降到 0.16 秒以下。');
  const sl=DG.sliders(sec.querySelector('#tSl'),[{k:'cpu',l:'CPU 内存缓存',min:0,max:1024,v:0,step:64,u:' GB'},{k:'ssd',l:'SSD 缓存',min:0,max:8000,v:0,step:500,u:' GB'},{k:'N',l:'活跃会话数',min:100,max:3000,v:1000,step:100},{k:'S',l:'每个会话的上下文',min:2000,max:64000,v:16000,step:2000,u:' token'},{k:'skew',l:'访问热度偏斜',min:0.2,max:1.4,v:0.8,step:0.1,f:v=>v.toFixed(1)}],upd);
  function upd(){const v=sl.vals,s=simulate(v);
   sec.querySelector('#tBar').innerHTML=DG.bars([['GPU 命中',s.hit[0]*100,100,'var(--c1)',(s.hit[0]*100).toFixed(0)+'%'],['CPU 命中',s.hit[1]*100,100,'var(--line2)',(s.hit[1]*100).toFixed(0)+'%'],['SSD 命中',s.hit[2]*100,100,'var(--c4)',(s.hit[2]*100).toFixed(0)+'%'],['各级未命中',s.hit[3]*100,100,'var(--warn)',(s.hit[3]*100).toFixed(0)+'%']]);
   sec.querySelector('#tSt').innerHTML=DG.stats([['平均 TTFT',s.ttft.toFixed(3)+' s'],['各级能放的会话',s.cap.join(' / ')],['从 CPU 恢复',(s.restore[1]*1e3).toFixed(0)+' ms'],['从 SSD 恢复',(s.restore[2]*1e3).toFixed(0)+' ms'],['重算',(s.restore[3]*1e3).toFixed(0)+' ms']]);
   if(v.N===1000&&v.S===16000&&Math.abs(v.skew-0.8)<0.01&&s.ttft<=0.16)goal.hit();}
  upd();},
 note:'真实系统还要处理更多事：搬运要和计算重叠（预取），写回下一级要异步，多台机器之间还可以共享一个远端 KV 池（比如 Mooncake Store、3FS），让 PD 分离和多副本都能用上同一份缓存。'},
city:{title:'SGLang HiCache 与 vLLM + LMCache',
 lead:'SGLang 把多级缓存做进了 RadixAttention：树上的节点可以在 GPU、CPU 内存和外部存储之间移动，叫 HiCache。vLLM 的思路是开放 KV connector 接口，由 LMCache 这类外部库负责 CPU、磁盘和远端存储，同时引擎自身也在加入 CPU 卸载能力。',
 rows:[
  ['CPU 内存一级','LMCache 的 CPU 后端，或引擎自带的 KV 卸载选项（以版本文档为准）','<code>--enable-hierarchical-cache</code>，<code>--hicache-ratio</code> 或 <code>--hicache-size</code> 设大小'],
  ['磁盘与远端存储','LMCache 的本地磁盘、Redis、Mooncake 等后端','<code>--hicache-storage-backend</code>，可接 file、Mooncake、3FS 等'],
  ['与前缀缓存的关系','按块哈希查找，命中的块从外部加载','直接挂在 radix tree 上，节点记录自己在哪一级'],
  ['跨实例共享','LMCache 远端后端可被多个实例共享','存储后端可被多个实例共享，也服务于 PD 分离']
 ],head:['','vLLM','SGLang'],
 note:'参数名以当前文档为准。CPU 缓存要用锁页内存（pinned memory）才能跑满 PCIe 带宽。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'为什么前缀越长，越值得从 CPU 内存搬回来而不是重算？',opts:['长前缀更重要','重算的代价随长度超线性增长，搬运的代价是线性的','长前缀压缩率更高','CPU 更快'],a:1,why:'注意力的计算量和长度的平方成正比。',hint:'第 2 幕的三条曲线。'},
  {q:'DeepSeek-V3 这类 MLA 模型，多级缓存的收益通常更大还是更小？',opts:['更小','更大：每个 token 的 KV 很小，同样的内存能存更多会话，搬运也更快','没有区别','MLA 不能用多级缓存'],a:1,why:'KV 越小，搬运越划算。',hint:'第 2 幕切到 DeepSeek。'},
  {q:'加了 SSD 缓存后平均 TTFT 只降了一点，还是有很多请求在重算。最可能的原因？',opts:['SSD 太慢','SSD 容量不够放下所有会话，或者冷启动的会话本来就没有缓存','GPU 坏了','模型太大'],a:1,why:'先看命中分布里「重算」那一条剩多少，再决定加容量还是加速度。',hint:'第 3 幕调 SSD 大小。'},
  {q:'你在 K8s 上跑 8 个副本，每个都开了 HiCache。用户的多轮请求被轮询分到不同副本，命中率依然很低。下一步该做什么？',opts:['再加内存','让同一会话的请求尽量发到同一个副本（缓存感知路由），或者用共享的远端 KV 池','关掉缓存','减少副本'],a:1,why:'这就是这一层的副作用，F23 会讲路由。',hint:'看副作用。'}
 ],
 lab:{p:'用 30 个会话、每个 8K 的多轮对话压测，对比只用 GPU 缓存和加上 CPU 缓存时的 TTFT。',
  v:'pip install lmcache\nvllm serve meta-llama/Llama-3.1-8B-Instruct \\\n  --kv-transfer-config \'{"kv_connector":"LMCacheConnectorV1","kv_role":"kv_both"}\'\n# CPU 缓存大小用 LMCache 的环境变量或配置文件设置',
  s:'python -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct \\\n  --enable-hierarchical-cache --hicache-ratio 2',
  note:'LMCache 的配置项和 connector 名字随版本变化，以它的文档为准。'}}
});
};
})();
