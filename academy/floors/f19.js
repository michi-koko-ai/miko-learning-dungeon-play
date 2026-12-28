/* F19 MoE 与专家并行 */
(function(){
window.DG.floors.f19=function(root,DG){
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* 路由：每个 token 从 E 个专家里选 k 个，专家热度服从幂律（skew 越大越不均） */
function route(T,E,k,skew,seed){const r=rng(seed);const w=Array.from({length:E},(_,i)=>1/Math.pow(i+1,skew));const perm=Array.from({length:E},(_,i)=>i);
 for(let i=E-1;i>0;i--){const j=Math.floor(r()*(i+1));[perm[i],perm[j]]=[perm[j],perm[i]]}
 const pw=Array(E);perm.forEach((p,i)=>pw[p]=w[i]);const load=Array(E).fill(0);
 const S=pw.reduce((a,b)=>a+b,0);for(let t=0;t<T;t++){const ch=new Set();
 while(ch.size<k){let x=r()*S,e=0;while(x>pw[e]){x-=pw[e];e++}ch.add(Math.min(e,E-1))}ch.forEach(e=>load[e]++)}return load}
function place(load,G,eplb,red){const E=load.length,gl=Array(G).fill(0);
 if(!eplb){load.forEach((l,e)=>gl[Math.floor(e/(E/G))]+=l);return gl}
 const rep=load.map(()=>1);for(let i=0;i<red;i++){let j=0;for(let e=1;e<E;e++)if(load[e]/rep[e]>load[j]/rep[j])j=e;rep[j]++}
 const parts=[];load.forEach((l,e)=>{for(let q=0;q<rep[e];q++)parts.push(l/rep[e])});
 parts.sort((a,b)=>b-a).forEach(p=>{let j=0;for(let q=1;q<G;q++)if(gl[q]<gl[j])j=q;gl[j]+=p});return gl}
DG.page(root,{id:'f19',
enc:{title:'671B 参数，每个 token 只用 37B',
 lead:'DeepSeek-V3 前 3 层是稠密层，之后 58 个 MoE 层各有 256 个路由专家和 1 个共享专家。每个 token 会用共享专家，再选 8 个路由专家。37B 是单个 token 激活的参数量，完整模型约 671B 参数。点按钮看一批 token 怎么被分配到专家。',
 html:`<div class="card"><button class="btn primary" type="button" id="rt">路由一批 64 个 token</button><div id="heat" style="margin-top:12px"></div><div id="hStat"></div></div>`,
 init(sec,DG){let seed=1;function go(){const L=route(64,256,8,0.8,seed++);const mx=Math.max(...L);
   let s=`<svg class="diag" viewBox="0 0 644 170" role="img" aria-label="256 个专家的负载热力图">`;L.forEach((l,i)=>{const x=4+(i%32)*20,y=4+Math.floor(i/32)*20;s+=`<rect x="${x}" y="${y}" width="18" height="18" rx="3" fill="${l?'var(--warn)':'var(--tint)'}" fill-opacity="${l?(0.2+0.8*l/mx).toFixed(2):1}"/>`});
   sec.querySelector('#heat').innerHTML=s+'</svg><p class="small mute">每格一个专家，颜色越深，分到的 token 越多</p>';
   sec.querySelector('#hStat').innerHTML=DG.stats([['被选中的专家',L.filter(x=>x).length+' / 256'],['最忙的专家',mx+' 个 token'],['平均每个专家',(64*8/256).toFixed(1)+' 个'],['没被用到的专家',L.filter(x=>!x).length]]);}
  sec.querySelector('#rt').addEventListener('click',go);go();}},
why:{title:'用张量并行切专家，越切越碎',
 lead:'DeepSeek-V3 的每个路由专家是一个小 FFN（隐藏维 7168，中间维 2048）。如果用 TP=8 把每个专家切成 8 份，每份只剩 7168 × 256 的小矩阵，GPU 算不满；每层还要做 all-reduce。<b>专家并行</b>（EP）换一种思路：每张卡放一部分完整的专家，token 通过 all-to-all 通信被发到专家所在的卡上，算完再送回来。',
 html:`<div class="card"><svg class="diag" viewBox="0 0 640 200" role="img" aria-label="专家并行的 dispatch 和 combine">
 ${[0,1,2,3].map(i=>`<rect x="${20+i*155}" y="70" width="140" height="70" rx="10" fill="var(--tint)" stroke="var(--line)"/><text x="${90+i*155}" y="92" font-size="13" text-anchor="middle">GPU ${i}</text><text x="${90+i*155}" y="114" font-size="12" text-anchor="middle" fill="var(--c4)">专家 ${i*64}–${i*64+63}</text><text x="${90+i*155}" y="132" font-size="11" text-anchor="middle" fill="var(--muted)">+ 共享专家</text>`).join('')}
 <path d="M90 60 C 200 10, 400 10, 555 60" fill="none" stroke="var(--warn)" stroke-width="2"/><text x="320" y="24" font-size="12" text-anchor="middle" fill="var(--warn)">dispatch：把 token 发给它选中的专家</text>
 <path d="M555 150 C 400 196, 200 196, 90 150" fill="none" stroke="var(--c1)" stroke-width="2"/><text x="320" y="192" font-size="12" text-anchor="middle" fill="var(--c1)">combine：专家的输出送回来加权求和</text></svg>
 <p class="note">新问题有两个：一是 all-to-all 通信量大，而且每层两次；二是负载不均，某个专家特别热门时，它所在的卡最慢，所有卡都要等它。</p></div>`,
 rows:[['张量并行切专家','每个专家切成 N 份，矩阵很小','每层 all-reduce','天然均衡'],['专家并行','每张卡放完整的一部分专家','每层 2 次 all-to-all','热门专家导致不均']],
 head:['做法','每张卡上的专家','通信','负载']},
fix:{title:'专家并行沙盘：把负载摊平',
 lead:'设定 EP 的卡数、批大小和热度偏斜，看每张卡分到多少 token。最慢的卡决定这一层的耗时，所以看「最大 ÷ 平均」。打开 EPLB（专家负载均衡）后，系统按统计到的热度重新摆放专家，并给最热的专家多放几份副本（冗余专家），分摊流量。副本会占用额外显存，迁移也有代价。',
 html:`<div class="g2"><div class="card"><div id="eSl"></div><div class="seg" id="eplb" style="margin-top:8px"></div></div><div class="card"><div id="eBars"></div><div id="eStat"></div></div></div><div id="eGoal"></div>`,
 init(sec,DG){const st={b:'off'};
  const goal=DG.goal(sec.querySelector('#eGoal'),'f19','热度偏斜 ≥ 1.0、EP = 32 时，把「最大 ÷ 平均」压到 1.25 以下。');
  const sl=DG.sliders(sec.querySelector('#eSl'),[{k:'G',l:'EP 卡数',min:8,max:64,v:8,step:8},{k:'T',l:'每步 token 数（全局批）',min:64,max:8192,v:1024,log:1,step:1},{k:'s',l:'专家热度偏斜',min:0,max:1.5,v:0.8,step:0.05,f:v=>v.toFixed(2)},{k:'r',l:'冗余专家数（EPLB）',min:0,max:64,v:0,step:8}],upd);
  DG.seg(sec.querySelector('#eplb'),[['off','按编号均分专家'],['on','EPLB 重新摆放 + 冗余']],st.b,v=>{st.b=v;upd()});
  function upd(){const v=sl.vals,L=route(v.T,256,8,v.s,7),gl=place(L,v.G,st.b==='on',v.r),mean=gl.reduce((a,b)=>a+b,0)/v.G,mx=Math.max(...gl);
   const shown=gl.slice(0,16);sec.querySelector('#eBars').innerHTML=DG.bars(shown.map((l,i)=>[`GPU ${i}`,l,mx,l===mx?'var(--warn)':'var(--line2)',Math.round(l)]))+(v.G>16?`<p class="small mute">只显示前 16 张卡，共 ${v.G} 张</p>`:'');
   const a2a=v.T*8*7168*(1+2)/v.G;  // 每层 FP8 dispatch + BF16 combine，未扣除本地路由
   sec.querySelector('#eStat').innerHTML=DG.stats([['最大 ÷ 平均',(mx/mean).toFixed(2)],['每张卡平均 token×专家',Math.round(mean)],['每卡每层分发与汇总载荷约',DG.fmtB(a2a)],['每卡平均路由专家数',((256+(st.b==='on'?v.r:0))/v.G).toFixed(1)]]);
   if(v.s>=1&&v.G===32&&mx/mean<=1.25)goal.hit();}
  upd();}},
city:{title:'DP 注意力 + EP 专家：大 MoE 的标准阵型',
 lead:'DeepSeek 这类模型用 MLA 注意力，KV 只有一个「头」，用 TP 切注意力会让每张卡存一样的 KV，很浪费。所以通常注意力部分用<b>数据并行</b>（每张卡处理自己的一批请求），MoE 部分用<b>专家并行</b>，中间用 all-to-all 交换 token。SGLang 较早支持 DP attention，两家现在都支持这种组合，并都集成了 DeepEP 这类高效 all-to-all 库。',
 rows:[
  ['开启 EP','<code>--enable-expert-parallel</code>，与 TP/DP 配合','<code>--ep-size</code>，或随 TP/DP 自动推导'],
  ['DP 注意力','<code>--data-parallel-size</code> 配合 EP','<code>--enable-dp-attention</code>'],
  ['all-to-all 后端','DeepEP、pplx 等，可选','<code>--moe-a2a-backend deepep</code>'],
  ['负载均衡','<code>--enable-eplb</code>，可设冗余专家数','<code>--enable-eplb</code>、<code>--ep-num-redundant-experts</code>'],
  ['MoE kernel','fused MoE、DeepGEMM 等','fused MoE、DeepGEMM 等']
 ],
 note:'这一块的参数在近几个版本里变化很大，以你所用版本的文档为准。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'DeepSeek-V3 每个 token 激活 37B 参数。若权重全部常驻 GPU，整组设备需要为多少参数预留空间？',opts:['37B','全部 671B：每个专家都可能被选中，都要放在显存里','8B','只算共享专家'],a:1,why:'稀疏激活减少每步用到的参数，所有专家仍需存储。若卸载部分权重，还要计入传输时间。',hint:'第 1 幕的标题。'},
  {q:'专家并行相比用张量并行切专家，主要好处是？',opts:['不需要通信','每个专家完整地放在一张卡上，矩阵乘更大、效率更高；不用每层 all-reduce','负载天然均衡','显存更少'],a:1,why:'代价是 all-to-all 通信和负载不均。',hint:'第 2 幕的表格。'},
  {q:'EP 部署后，某张卡上的专家长期收到数倍于平均值的 token。优先试什么？',opts:['那张卡坏了','它上面有热门专家；用 EPLB 按热度重新摆放并复制热门专家','网络问题','换更大的卡'],a:1,why:'最慢的卡决定整层耗时，负载均衡是大规模 EP 的关键。',hint:'第 3 幕打开 EPLB。'},
  {q:'all-to-all 通信每层两次，跨机时很重。还有什么办法藏住它？',opts:['没有办法','把一批拆成两个微批，一个算的时候另一个通信（双批重叠，F24）','减少专家数','关掉 MoE'],a:1,why:'这是这一层的副作用，F24 讲 TBO、DeepEP 等实战技巧。',hint:'看副作用。'}
 ],
 lab:{p:'在 8 卡机上分别用纯 TP 和 DP 注意力 + EP 部署一个中等 MoE（如 Qwen3-30B-A3B），对比吞吐。',
  v:'vllm serve Qwen/Qwen3-30B-A3B --tensor-parallel-size 8\nvllm serve Qwen/Qwen3-30B-A3B --data-parallel-size 8 --enable-expert-parallel',
  s:'python -m sglang.launch_server --model-path Qwen/Qwen3-30B-A3B --tp-size 8\npython -m sglang.launch_server --model-path Qwen/Qwen3-30B-A3B --tp-size 8 \\\n  --enable-dp-attention --dp-size 8 --ep-size 8',
  note:'参数组合以文档为准；DeepEP 需要额外安装和合适的网络环境。'}}
});
};
})();
