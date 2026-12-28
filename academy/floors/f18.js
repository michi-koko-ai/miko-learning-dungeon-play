/* F18 张量 / 流水线 / 数据并行 */
(function(){
window.DG.floors.f18=function(root,DG){
const H=DG.hw,g=H.gpu.h100;
const MOD={'70b':{...H.model['70b'],hid:8192},'405b':{n:'Llama-3.1-405B',P:405e9,L:126,kvh:8,hd:128,hid:16384}};
/* 机内 NVLink 按 400 GB/s 有效，跨机按 45 GB/s；每次 all-reduce 另加 15 µs 固定延迟 */
function plan(o){const m=MOD[o.m],N=o.tp*o.pp*o.dp,W=m.P*2,kvTok=H.kv(m);
 const wPer=W/(o.tp*o.pp),avail=g.M*0.9,kvPer=Math.max(0,avail-wPer),cap=Math.floor(kvPer*o.tp*o.pp/(kvTok*o.ctx));
 const fits=wPer<avail*0.95&&cap>=1,B=fits?Math.min(o.B,cap):0,interNode=o.tp>8;
 const linkBW=interNode?45e9:400e9;
 if(!fits)return {N,wPer,fits,cap,B,ar:0,tpot:Infinity,thr:0,interNode};
 const ar=o.tp>1?2*m.L*((B*m.hid*2)*2*(o.tp-1)/o.tp/linkBW+15e-6):0;      // 每层 2 次 all-reduce
 const gpuT=Math.max(2*m.P*B/(g.F*o.tp*o.pp),(W+B*o.ctx*kvTok)/(g.BW*0.8*o.tp*o.pp))*o.pp; // 流水线：一个 token 依次穿过 pp 段
 const p2p=o.pp>1?(o.pp-1)*(B*m.hid*2/(o.pp*o.tp>8?45e9:400e9)+20e-6):0;
 const tpot=gpuT+ar+p2p+0.002;
 const thr=o.pp>1?B/tpot*o.pp*0.85:B/tpot;                // 流水线用多个微批填满，按 85% 效率
 return {N,wPer,fits,cap,B,ar,tpot,thr:thr*o.dp,interNode}}
function diagram(kind){const W=640,c=['var(--warn)','var(--c1)','var(--c4)','var(--line2)'];let s=`<svg class="diag" viewBox="0 0 ${W} 190" role="img" aria-label="${kind}">`;
 for(let i=0;i<4;i++){const x=20+i*155;s+=`<rect x="${x}" y="20" width="140" height="130" rx="10" fill="var(--tint)" stroke="var(--line)"/><text x="${x+70}" y="40" font-size="13" text-anchor="middle">GPU ${i}</text>`;
  if(kind==='tp'){for(let l=0;l<4;l++)s+=`<rect x="${x+15}" y="${52+l*23}" width="110" height="18" rx="3" fill="${c[i]}" opacity=".85"/><text x="${x+70}" y="${65+l*23}" font-size="11" text-anchor="middle" fill="var(--onc)">第 ${l+1} 层的 1/4</text>`}
  if(kind==='pp'){s+=`<rect x="${x+15}" y="60" width="110" height="70" rx="6" fill="${c[i]}" opacity=".85"/><text x="${x+70}" y="100" font-size="12" text-anchor="middle" fill="var(--onc)">第 ${i*20+1} 到 ${i*20+20} 层</text>`}
  if(kind==='dp'){s+=`<rect x="${x+15}" y="60" width="110" height="70" rx="6" fill="var(--line2)"/><text x="${x+70}" y="92" font-size="12" text-anchor="middle">完整模型</text><text x="${x+70}" y="110" font-size="11" text-anchor="middle" fill="var(--muted)">处理自己的请求</text>`}}
 const cap={tp:'每层切成 4 份，本例每层计两次 all-reduce，互连带宽很重要',pp:'按层切成 4 段，数据依次流过；通信少，但单个 token 要走完 4 段，有流水线气泡',dp:'4 份完整副本各自接请求；不通信，但每张卡都要放下整个模型'}[kind];
 return s+`<text x="20" y="178" font-size="12" fill="var(--muted)">${cap}</text></svg>`}
DG.page(root,{id:'f18',
enc:{title:'405B 的权重有 810 GB，一台 8 卡机都装不下',
 lead:'模型太大一张卡放不下，或者一张卡扛不住流量，就要把工作分给多张卡。分法有三种，代价各不相同。',
 html:`<div class="card"><div id="eB"></div><p class="note">按 BF16 计算，每张 H100 按 72 GB 可用。405B 至少要 12 张卡才放得下权重，还没算 KV Cache。</p></div>`,
 init(sec,DG){sec.querySelector('#eB').innerHTML=DG.bars([['Llama-3-8B',16e9,810e9,'var(--c1)','16 GB'],['Llama-3-70B',141e9,810e9,'var(--c4)','141 GB'],['Llama-3.1-405B',810e9,810e9,'var(--warn)','810 GB'],['8 × H100 总显存',640e9,810e9,'var(--c2)','640 GB']])}},
why:{title:'三种切法：切矩阵、切层、复制',
 lead:'切换下面三种方式，看模型怎么分布在 4 张 GPU 上。',
 html:`<div class="card"><div class="seg" id="dk"></div><div id="dd"></div></div>`,
 init(sec,DG){const p=k=>sec.querySelector('#dd').innerHTML=diagram(k);DG.seg(sec.querySelector('#dk'),[['tp','张量并行 TP'],['pp','流水线并行 PP'],['dp','数据并行 DP']],'tp',p);p('tp');}},
fix:{title:'阵法推演：同样 8 张卡，怎么分最好',
 lead:'设定 TP × PP × DP 的组合，看每张卡的显存、能开的批大小、通信开销、TPOT 和总吞吐。一台机器 8 张 H100，机内 NVLink；TP 超过 8 就要跨机，走慢得多的网络。数字来自简化估算。',
 html:`<div class="g2"><div class="card"><div class="seg" id="pM"></div><div id="pSl"></div></div><div class="card"><div id="pStat"></div><div id="pNote"></div></div></div><div id="pGoal"></div>`,
 init(sec,DG){const st={m:'70b'};
  const goal=DG.goal(sec.querySelector('#pGoal'),'f18','70B 模型、8 张卡、每副本批大小 64、上下文 4K：在 TPOT ≤ 30 ms 的前提下，让总吞吐至少比 TP=8 方案高 15%。');
  const sl=DG.sliders(sec.querySelector('#pSl'),[{k:'tp',l:'张量并行 TP',min:1,max:16,v:8},{k:'pp',l:'流水线并行 PP',min:1,max:8,v:1},{k:'dp',l:'数据并行 DP',min:1,max:8,v:1},{k:'B',l:'每个副本的批大小',min:1,max:256,v:64,log:1},{k:'ctx',l:'上下文长度',min:1024,max:32768,v:4096,log:1,step:1}],upd);
  DG.seg(sec.querySelector('#pM'),[['70b','Llama-3-70B'],['405b','Llama-3.1-405B']],st.m,v=>{st.m=v;upd()});
  function upd(){const v=sl.vals,r=plan({m:st.m,...v}),base=plan({m:st.m,tp:8,pp:1,dp:1,B:v.B,ctx:v.ctx});
   sec.querySelector('#pStat').innerHTML=DG.stats([['总 GPU 数',r.N],['每卡权重',DG.fmtB(r.wPer)],['KV 能装下的批',r.cap],['实际批',r.B],['每步 TP 通信',r.fits?DG.fmtT(r.ar):'—'],['TPOT（估）',r.fits?(r.tpot*1000).toFixed(1)+' ms':'—'],['总吞吐（估）',r.fits?Math.round(r.thr).toLocaleString()+' tok/s':'—'],['对比 TP=8',r.fits&&base.fits?(r.thr/base.thr).toFixed(2)+' 倍':'—']]);
   let n='';if(!r.fits)n+='<p class="warn">每张卡放不下：增加 TP 或 PP。</p>';if(r.interNode)n+='<p class="warn">TP 超过 8 要跨机，all-reduce 走机间网络，通信开销暴涨。跨机通常用 PP 或 DP。</p>';if(r.N>8)n+=`<p class="note">一共用了 ${r.N} 张卡（超过一台机器）。</p>`;if(r.fits&&r.B<v.B)n+=`<p class="note">KV 只够开 ${r.cap} 的批。</p>`;
   sec.querySelector('#pNote').innerHTML=n;
   if(st.m==='70b'&&r.N===8&&v.B===64&&v.ctx>=4096&&v.ctx<=4200&&r.fits&&r.B===64&&r.tpot<=0.03&&r.thr>=1.15*base.thr)goal.hit();}
  upd();}},
city:{title:'参数名几乎一样，多机启动方式不同',
 lead:'TP 放在机内（走 NVLink），PP 和 DP 跨机，是最常见的组合。DP 的多个副本前面需要一个负载均衡器；SGLang 的 router 和 vLLM 内置的 DP 负载均衡都能做（F23）。对 MoE 模型，两家还有专门的「注意力用 DP、专家用 EP」的方案（F19）。',
 rows:[
  ['张量并行','<code>--tensor-parallel-size</code>（<code>-tp</code>）','<code>--tp-size</code>'],
  ['流水线并行','<code>--pipeline-parallel-size</code>','<code>--pp-size</code>'],
  ['数据并行','<code>--data-parallel-size</code>，内置负载均衡','<code>--dp-size</code>，或多实例 + sgl-router'],
  ['多机','Ray 集群，或 <code>--data-parallel-address</code> 等参数的多节点模式','<code>--nnodes</code>、<code>--node-rank</code>、<code>--dist-init-addr</code>'],
  ['通信库','NCCL，自定义 all-reduce 优化小消息','NCCL，自定义 all-reduce']
 ],
 note:'参数以 --help 为准。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'为什么张量并行通常不跨机器？',opts:['不支持','每层都要 all-reduce，通信非常频繁，机间网络比 NVLink 慢一个数量级','会损失精度','显存不够'],a:1,why:'TP 的通信量和频率都高，只适合高带宽的机内互联。',hint:'第 3 幕把 TP 调到 16。'},
  {q:'70B 模型在 8 张卡上，TP=8 和 TP=4 × DP=2 比，后者通常？',opts:['TPOT 更低','总吞吐更高（每个副本通信更少、两个副本并行），但单请求 TPOT 略高','放不下','完全一样'],a:1,why:'TP 越大单请求越快，但通信占比越高；DP 用副本换吞吐。要按 SLO 取舍。',hint:'在推演里对比两组设置。'},
  {q:'流水线并行的主要缺点是？',opts:['显存浪费','单个 token 要依次穿过所有段，延迟变长；批不够时有流水线气泡','不能用 GPU','精度下降'],a:1,why:'PP 通信少，适合跨机，但对延迟不友好，需要多个微批才能填满。',hint:'看第 2 幕的 PP 图示。'},
  {q:'把一个 MoE 模型直接用 TP=8 切，会遇到什么问题？',opts:['没有问题','每个专家都被切成 8 份，矩阵太小算不满，通信又多','专家消失','路由失效'],a:1,why:'这是这一层的副作用，下一层用专家并行（EP）解决。',hint:'看副作用。'}
 ],
 lab:{p:'在一台 8 卡机上分别用 TP=8 和 TP=4 × DP=2 部署 70B，压测对比 TPOT 和吞吐。',
  v:'vllm serve meta-llama/Llama-3.1-70B-Instruct --tensor-parallel-size 8\nvllm serve meta-llama/Llama-3.1-70B-Instruct --tensor-parallel-size 4 --data-parallel-size 2',
  s:'python -m sglang.launch_server --model-path meta-llama/Llama-3.1-70B-Instruct --tp-size 8\npython -m sglang.launch_server --model-path meta-llama/Llama-3.1-70B-Instruct --tp-size 4 --dp-size 2',
  note:'用同一个压测命令（同样的并发和数据分布）对比，才有意义。'}}
});
};
})();
