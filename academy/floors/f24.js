/* F24 大规模 EP：TBO、EPLB、DeepGEMM */
(function(){
window.DG.floors.f24=function(root,DG){
/* 两条资源：计算流和通信流。每个微批每层依次做 注意力 → dispatch → 专家 → combine */
function sched(c){const comm=(c.ta+c.te)*c.r/2,base=[['注意力',c.ta,0],['发',comm,1],['专家',c.te,0],['收',comm,1]];
 const mbs=c.tbo?2:1,sp=c.sp==null?0.5:c.sp,ef=c.tbo?[1.08,1.05]:[1,1],ops=[];
 for(let m=0;m<mbs;m++){const k=c.tbo?(m===0?sp:1-sp):1,list=[];for(let l=0;l<c.L;l++)base.forEach(([n,t,res])=>list.push({n,t:t*k*ef[res],res,m,l}));ops.push(list)}
 const idx=Array(mbs).fill(0),ready=Array(mbs).fill(0),free=[0,0],out=[];
 while(true){let best=-1,bs=Infinity;for(let m=0;m<mbs;m++){if(idx[m]>=ops[m].length)continue;const o=ops[m][idx[m]],s=Math.max(ready[m],free[o.res]);if(s<bs-1e-9){bs=s;best=m}}
  if(best<0)break;const o=ops[best][idx[best]];o.s=bs;o.f=bs+o.t;free[o.res]=o.f;ready[best]=o.f;idx[best]++;out.push(o)}
 return {ops:out,T:Math.max(...out.map(o=>o.f))};}
function gantt(res,scale,title){const W=640,X=v=>90+v/scale*(W-100),col=['var(--warn)','var(--c1)'];
 let s=`<svg class="diag" viewBox="0 0 ${W} 112" role="img" aria-label="${title}"><text x="4" y="14" font-size="12" fill="var(--muted)">${title}</text>`;
 ['计算流','通信流'].forEach((n,i)=>{s+=`<text x="4" y="${44+i*40}" font-size="12" fill="var(--ink)">${n}</text><rect x="90" y="${28+i*40}" width="${W-100}" height="26" fill="var(--tint)"/>`});
 res.ops.forEach(o=>{const x=X(o.s),w=Math.max(1,X(o.f)-X(o.s));s+=`<rect x="${x}" y="${28+o.res*40}" width="${w}" height="26" fill="${col[o.m]}" opacity="${o.res?0.55:0.95}" stroke="var(--surface)"/>${w>30?`<text x="${x+w/2}" y="${46+o.res*40}" font-size="11" text-anchor="middle" fill="var(--surface)">${o.n}</text>`:''}`});
 s+=`<line x1="${X(res.T)}" x2="${X(res.T)}" y1="22" y2="104" stroke="var(--c3)" stroke-dasharray="4 3"/><text x="${Math.min(X(res.T)+4,W-60)}" y="108" font-size="11" fill="var(--c3)">${res.T.toFixed(1)} ms</text></svg>`;return s}
DG.page(root,{id:'f24',
enc:{title:'扩到 4 台机器，本例约 38% 的时间在等通信',
 lead:'F19 和 F20 在一台机器内做专家并行，all-to-all 走 NVLink。规模再大（比如 DeepSeek-V3 跑在几十张卡上），专家分散到多台机器，大部分 token 要通过 InfiniBand 跨机发送，单卡网络带宽只有 NVLink 的十分之一左右。下面是 4 层 MoE 的时间线：计算的时候网卡闲着，通信的时候 GPU 闲着。',
 html:`<div class="card" id="e24"></div>`,
 init(sec,DG){const a=sched({ta:1,te:1.6,r:0.6,L:4,tbo:0});
  sec.querySelector('#e24').innerHTML=gantt(a,a.T,'不做重叠：4 层的时间线')+DG.stats([['计算时间',(4*2.6).toFixed(1)+' ms'],['通信时间',(4*2.6*0.6).toFixed(1)+' ms'],['GPU 空等的比例',Math.round(4*2.6*0.6/a.T*100)+'%']]);}},
why:{title:'通信为什么这么重，DeepEP 和 DeepGEMM 做了什么',
 lead:'每个 token 每层要被发给 8 个专家，再从 8 个专家收回结果。DeepSeek-V3 的隐藏维是 7168，dispatch 用 FP8 是 7 KB，combine 用 BF16 是 14 KB。一张卡每步处理 4096 个 token，按专家算，一层要发出约 235 MB、收回约 470 MB，而模型有 58 个 MoE 层。DeepSeek-V3 训练时就限制每个 token 最多去 4 台机器，跨机时每台机器只发一份，到了再用 NVLink 转发，能节省多少流量取决于专家分布、本地命中和通信实现。',
 html:`<div class="card" id="cc24"></div>`,
 init(sec,DG){const out=sec.querySelector('#cc24');
  const sl=DG.sliders(out,[{k:'T',l:'每张卡每步的 token 数',min:128,max:16384,v:4096,log:1,step:1},{k:'N',l:'EP 跨几台机器（每台 8 卡）',min:1,max:12,v:4,step:1},{k:'ib',l:'每张卡的 IB 带宽',min:25,max:100,v:50,step:5,u:' GB/s'}],upd);
  const box=document.createElement('div');out.appendChild(box);
  function upd(){const v=sl.vals,M=Math.min(4,v.N),bytes=v.T*8*(7168+14336),xb=v.T*M*(v.N-1)/v.N*(7168+14336),t=xb/(v.ib*1e9)+bytes/(400e9);
   box.innerHTML=DG.stats([['每层收发（按专家算）',DG.fmtB(bytes)],['其中要跨机的（按机器去重后）',DG.fmtB(xb)],['每层通信约',(t*1e3).toFixed(2)+' ms'],['58 层合计',(t*58*1e3).toFixed(0)+' ms']]);}
  upd();},
 rows:[['DeepEP 普通模式','prefill 这类大批量','高吞吐：先走 NVLink 聚合，再走 RDMA 跨机，会占用一部分 SM'],['DeepEP 低延迟模式','decode 这类小批量','纯 RDMA，延迟低，可以不占 SM，方便和计算重叠'],['DeepGEMM','专家的矩阵乘','FP8 分组 GEMM，细粒度缩放，JIT 编译，适合 MoE 的不规则形状'],['EPLB','专家负载均衡','按统计的热度复制热门专家、重排位置（F19）']],
 head:['组件','用在哪','做了什么']},
fix:{title:'双批重叠（TBO）沙盘',
 lead:'把一批拆成两个微批 A 和 B：A 在通信的时候，B 用 GPU 计算，反之亦然。拆分后每个 kernel 变小，效率会掉一点（这里按 5–8% 算）。拖动参数，比较上下两条时间线。',
 html:`<div class="card"><div class="seg" id="tb"></div><div id="tSl" style="margin-top:10px"></div></div><div class="card"><div id="tG"></div><div id="tSt"></div></div><div id="tGoal"></div>`,
 init(sec,DG){const st={tbo:'0'};
  const goal=DG.goal(sec.querySelector('#tGoal'),'f24','通信是计算的 0.6 倍时，用 TBO 把 4 层的耗时缩短到原来的 1/1.4 以下。');
  DG.seg(sec.querySelector('#tb'),[['0','不重叠'],['1','双批重叠 TBO']],st.tbo,v=>{st.tbo=v;upd()});
  const sl=DG.sliders(sec.querySelector('#tSl'),[{k:'r',l:'通信时间 ÷ 计算时间',min:0.1,max:1.5,v:0.6,step:0.05,f:v=>v.toFixed(2)},{k:'sp',l:'微批 A 分到的比例',min:0.1,max:0.5,v:0.25,step:0.05,f:v=>Math.round(v*100)+'%'}],upd);
  function upd(){const v=sl.vals,a=sched({ta:1,te:1.6,r:v.r,L:4,tbo:0}),b=sched({ta:1,te:1.6,r:v.r,L:4,tbo:st.tbo==='1',sp:v.sp}),sc=Math.max(a.T,b.T);
   sec.querySelector('#tG').innerHTML=gantt(a,sc,'不重叠')+gantt(b,sc,st.tbo==='1'?`TBO：A 占 ${Math.round(v.sp*100)}%（橙），B 占 ${Math.round(100-v.sp*100)}%（绿）`:'当前配置（未开 TBO）');
   const sp=a.T/b.T;sec.querySelector('#tSt').innerHTML=DG.stats([['加速比',sp.toFixed(2)+'×'],['4 层耗时',b.T.toFixed(1)+' ms']]);
   if(Math.abs(v.r-0.6)<0.01&&st.tbo==='1'&&sp>=1.4)goal.hit();}
  upd();},
 note:'两个微批要拆得均衡，否则大的那个一直在等。通信太少时重叠的收益小，通信远大于计算时，重叠也只能藏住和计算一样长的那部分。SGLang 按 token 数拆分并处理好注意力里的各种边界；它还有一个「单批重叠」的变种，把共享专家和通信重叠。'},
city:{title:'实战成绩单和两家的开关',
 lead:'LMSYS 在 2025 年 5 月公布：用 SGLang 在 96 张 H100（12 台机器）上部署 DeepSeek-V3，结合 PD 分离、大规模 EP、DeepEP、DeepGEMM、EPLB 和 TBO，prefill 每台机器约 52.3k 输入 token/s，decode 每台约 22.3k 输出 token/s，比同规模的纯张量并行快约 5 倍，折合每百万输出 token 约 0.20 美元。其中 TBO 让 prefill 吞吐提升了约 27–35%。vLLM 这边，llm-d 项目把类似的「宽 EP」方案带到了 vLLM 上。',
 rows:[
  ['双批重叠','DBO：<code>--enable-dbo</code>','TBO：<code>--enable-two-batch-overlap</code>'],
  ['DeepEP','<code>--enable-expert-parallel</code>，all-to-all 后端选 DeepEP','<code>--moe-a2a-backend deepep --deepep-mode auto</code>'],
  ['DeepGEMM','检测到可用时自动使用（以文档为准）','环境变量开启 JIT DeepGEMM（以文档为准）'],
  ['EPLB','<code>--enable-eplb</code>','<code>--enable-eplb</code>，可设冗余专家数'],
  ['和 PD 分离组合','通过 llm-d 等编排','<code>--disaggregation-mode</code> + 路由器（F21）']
 ],head:['','vLLM','SGLang'],
 note:'这些开关是这一年里改动最多的部分，名字和默认值请以当时的文档为准。大规模 EP 需要 InfiniBand 或 RoCE，以及 GPU 直连网卡（GPUDirect RDMA）。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'EP 从 1 台机器扩到 4 台后，all-to-all 为什么突然变成瓶颈？',opts:['专家变多了','大部分 token 要跨机走 InfiniBand，单卡带宽只有 NVLink 的十分之一左右','GPU 变慢了','batch 变小了'],a:1,why:'用第 2 幕的计算器把机器数从 1 拖到 4 试试。',hint:'第 2 幕。'},
  {q:'TBO 是怎么提速的？',opts:['减少通信量','把一批拆成两个微批，一个通信时另一个计算，让网卡和 GPU 同时忙','跳过一些层','压缩 KV'],a:1,why:'它不减少工作量，只是把等待藏起来。',hint:'第 3 幕的两条时间线。'},
  {q:'decode 阶段为什么常用 DeepEP 的低延迟模式？',opts:['更省显存','decode 的批小，延迟更重要；低延迟模式纯走 RDMA，还可以不占 SM，便于和计算重叠','它支持更多专家','没有区别'],a:1,why:'prefill 用普通模式追求吞吐，decode 用低延迟模式。',hint:'第 2 幕的表格。'},
  {q:'要不要在你们自己的 8 卡 MoE 服务上照搬 96 卡的整套方案？',opts:['一定要','先看规模：单机内 all-to-all 走 NVLink，通信不重；大规模 EP、DeepEP 跨机这些主要在多机时才值得','不要用 EP','只用 TBO'],a:1,why:'每个优化都有前提，F20 的单机方案和这一层的多机方案适用场景不同。',hint:'回想 F20。'}
 ],
 lab:{p:'读 LMSYS 关于 96 卡 H100 部署 DeepSeek 的博客和 SGLang 的复现脚本；如果有两台带 IB 的 8 卡机，可以试 EP16 + DeepEP，对比开关 TBO 的 prefill 吞吐。',
  v:'vllm serve deepseek-ai/DeepSeek-V3 --data-parallel-size 16 \\\n  --enable-expert-parallel --enable-eplb --enable-dbo\n# 多机需要按文档设置 data-parallel 的地址和 rank',
  s:'python -m sglang.launch_server --model-path deepseek-ai/DeepSeek-V3 \\\n  --tp 16 --dp 16 --enable-dp-attention \\\n  --moe-a2a-backend deepep --deepep-mode auto \\\n  --enable-two-batch-overlap --enable-eplb \\\n  --nnodes 2 --node-rank 0 --dist-init-addr <主节点>:5000',
  note:'多机参数以文档为准；DeepEP 对网卡、驱动和 NVSHMEM 有要求。'}}
});
};
})();
