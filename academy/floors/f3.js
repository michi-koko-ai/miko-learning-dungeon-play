/* F3 KV Cache */
(function(){
const MODELS={
 '8b':{n:'Llama-3-8B',w:16e9,L:32,var:{MHA:{kvh:32,hd:128},GQA:{kvh:8,hd:128},MQA:{kvh:1,hd:128}},def:'GQA'},
 '70b':{n:'Llama-3-70B',w:141e9,L:80,var:{MHA:{kvh:64,hd:128},GQA:{kvh:8,hd:128},MQA:{kvh:1,hd:128}},def:'GQA'},
 'ds':{n:'DeepSeek-V3（FP8 权重）',w:671e9,L:61,var:{'MHA（估算）':{per:(192+128)*128*61*2},MLA:{per:576*61*2}},def:'MLA'}
};
const GPUS={'1h100':{n:'1 × H100 80GB',m:80e9},'8h100':{n:'8 × H100',m:640e9},'8h200':{n:'8 × H200',m:1128e9}};
const per=(m,v)=>{const x=m.var[v];return x.per||2*m.L*x.kvh*x.hd*2};

window.DG.floors.f3=function(root,DG){
const {fmtB,esc}=DG;
DG.page(root,{id:'f3',
enc:{title:'不存东西的话，每生成一个字都要把前面全部重算一遍',
 lead:'注意力机制里，新 token 要和之前所有 token 打交道。最笨的做法是每一步都把整段历史重新过一遍模型。点「播放」，看两种做法每一步的计算量。',
 html:`<div class="seg" id="cacheSeg"></div>
 <div class="bars" id="bars" aria-hidden="true"></div>
 <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn primary" id="play3">播放 48 步生成</button></div>
 <div id="cnt"></div>`,
 init(sec,DG){
  let mode='off',tm=null;
  const P=16,S=48;
  DG.seg(sec.querySelector('#cacheSeg'),[['off','不缓存：每步重算全部历史'],['on','KV Cache：每步只算新 token']],mode,v=>{mode=v;run(true)});
  const bars=sec.querySelector('#bars'),cnt=sec.querySelector('#cnt');
  function run(instant){
   clearInterval(tm);bars.innerHTML='';let k=0,tot=0,tot2=0;
   const max=P+S;
   const tick=()=>{
    const n=P+k;const c=mode==='off'?n:(k===0?P:1);tot+=c;tot2+=(k===0?P:1);
    const i=document.createElement('i');i.style.height=(c/max*100)+'%';i.style.background=mode==='off'?'var(--acc)':'var(--z0)';bars.appendChild(i);
    k++;
    const all=Array.from({length:S},(_,j)=>P+j).reduce((a,b)=>a+b,0);
    cnt.innerHTML=DG.stats([['已生成',k+' 个 token'],['这一步算了',c+' 个 token'],['累计计算量',tot.toLocaleString()+' 份'],['如果用 KV Cache',tot2.toLocaleString()+' 份']]);
    if(k>=S){clearInterval(tm);cnt.innerHTML+=`<div class="insight">${mode==='off'?`不缓存时累计算了 ${all.toLocaleString()} 份，而 KV Cache 只要 ${(P+S-1).toLocaleString()} 份。序列越长差距越大：累计送入模型的位置数从<b>平方级</b>降至<b>线性级</b>。这里只统计位置数，完整注意力每步仍要读取越来越多的旧 K 和 V。`:`第 1 步算完 16 个 prompt token（就是 prefill），之后每步只算 1 个新 token，其余直接从显存里读。省掉的计算，换成了要一直占着的显存。`}</div>`}
   };
   if(instant||matchMedia('(prefers-reduced-motion:reduce)').matches){for(let j=0;j<S;j++)tick()}else tm=setInterval(tick,70);
  }
  sec.querySelector('#play3').addEventListener('click',()=>run(false));
  run(true);
 }},
why:{title:'历史 token 的 K、V 永远不变，所以可以存下来',
 lead:'每一层注意力里，每个 token 都会算出三个向量：Q（我在找什么）、K（我是什么）、V（我带着什么信息）。新 token 用自己的 Q 去和所有历史 token 的 K 打分，再按分数把历史 token 的 V 加权求和。因为是因果注意力，后来的 token 不会改变前面 token 的 K 和 V，所以算过一次就可以一直复用。',
 html:`<svg class="diag" id="attn" viewBox="0 0 760 300" role="img" aria-label="新 token 的 Q 和历史 token 的 K 打分，再加权求和 V"></svg>
 <div class="card" style="margin-top:16px"><h3>每个 token 的 KV 有多大</h3>
 <p style="font-size:18px"><code>KV 字节数 / token = 2 × 层数 × KV 头数 × 每头维度 × 每个数的字节数</code></p>
 <p>开头的 2 是 K 和 V 各一份。以 Llama-3-70B 为例：2 × 80 层 × 8 个 KV 头 × 128 维 × 2 字节（BF16）= <b>327,680 字节，320 KiB</b>。一个 8,192 词元的请求就要 <b>2.5 GiB</b>。70B 的 BF16 权重本身已超过单卡 80 GB，实际部署需考虑多卡或量化。</p>
 <p class="mute">GQA（多个 Q 头共享一组 K、V）、MQA（所有 Q 头共享一组）、MLA（DeepSeek 把 K、V 压成一个低维潜向量再缓存）这些模型结构的改动，本质上都是在压缩这个公式里的「KV 头数 × 每头维度」。</p></div>`,
 init(sec){
  const svg=sec.querySelector('#attn');
  const xs=[30,120,210,300,390];
  let s=`<defs><marker id="a3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--c3)"/></marker></defs>`;
  s+=`<text x="30" y="24" font-size="15" fill="var(--muted)">历史 token（已存在显存里）</text>`;
  xs.forEach((x,i)=>{s+=`<rect x="${x}" y="40" width="78" height="30" rx="6" fill="var(--line)"/><text x="${x+39}" y="60" font-size="13" text-anchor="middle">token ${i+1}</text>
   <rect x="${x}" y="80" width="36" height="28" rx="5" fill="var(--c4)"/><text x="${x+18}" y="99" font-size="13" text-anchor="middle" fill="var(--onc)">K</text>
   <rect x="${x+42}" y="80" width="36" height="28" rx="5" fill="var(--line2)"/><text x="${x+60}" y="99" font-size="13" text-anchor="middle" fill="var(--tint)">V</text>`});
  s+=`<rect x="22" y="30" width="460" height="88" rx="10" fill="none" stroke="var(--c1)" stroke-dasharray="5 5"/><text x="252" y="136" font-size="13" text-anchor="middle" fill="var(--c1)">KV Cache：直接读，不用重算</text>`;
  s+=`<rect x="560" y="40" width="120" height="30" rx="6" fill="var(--warn)"/><text x="620" y="60" font-size="13" text-anchor="middle" fill="var(--onc)">新 token</text>
   <rect x="560" y="80" width="36" height="28" rx="5" fill="var(--warn)"/><text x="578" y="99" font-size="13" text-anchor="middle" fill="var(--onc)">Q</text>
   <rect x="602" y="80" width="36" height="28" rx="5" fill="var(--c4)"/><text x="620" y="99" font-size="13" text-anchor="middle" fill="var(--onc)">K</text>
   <rect x="644" y="80" width="36" height="28" rx="5" fill="var(--line2)"/><text x="662" y="99" font-size="13" text-anchor="middle" fill="var(--tint)">V</text>
   <text x="620" y="136" font-size="13" text-anchor="middle" fill="var(--muted)">算完追加进缓存</text>`;
  xs.forEach(x=>{s+=`<path d="M578 112 Q${(x+18+578)/2} 200 ${x+18} 112" fill="none" stroke="var(--c3)" stroke-width="1.6" marker-end="url(#a3)" opacity=".8"/>`});
  s+=`<text x="300" y="214" font-size="14" fill="var(--c3)">① Q 和每个 K 做点积，得到注意力分数</text>`;
  s+=`<rect x="30" y="232" width="700" height="52" rx="10" fill="var(--tint)"/><text x="48" y="256" font-size="14">② softmax(分数) 作为权重，把所有 V 加权求和 → 新 token 这一层的输出</text><text x="48" y="276" font-size="13" fill="var(--muted)">每一步都要把全部历史的 K、V 从显存读一遍，这也是 decode 越往后越慢的原因</text>`;
  svg.innerHTML=s;
 }},
fix:{title:'背包：80 GB 显存，装权重还是装 KV',
 lead:'启动时，推理引擎先把权重装进显存，再留出一些给中间计算，剩下的全部切给 KV Cache。能同时服务多少请求，就看剩下的空间能装下多少个「上下文长度 × 每 token KV」。每一格代表总显存的 1%。',
 html:`<div class="g2"><div class="card">
  <p class="small mute">模型</p><div class="seg" id="mSeg3"></div>
  <p class="small mute" style="margin-top:10px">注意力结构</p><div class="seg" id="vSeg3"></div>
  <p class="small mute" style="margin-top:10px">显卡</p><div class="seg" id="gSeg3"></div>
  <div id="sl3" style="margin-top:8px"></div>
 </div><div class="card">
  <div class="legend" style="margin:0"><span><i class="dot" style="background:var(--muted);border:0"></i>预留给中间计算（10%）</span><span><i class="dot" style="background:var(--z1);border:0"></i>权重</span><span><i class="dot" style="background:var(--acc);border:0"></i>KV Cache</span></div>
  <div class="cells" id="cells3"></div>
  <div id="out3"></div>
 </div></div>
 <div id="goal3"></div>`,
 init(sec,DG){
  const st={m:'70b',v:'GQA',g:'8h100'};
  const g=DG.goal(sec.querySelector('#goal3'),'f3','在 8 张卡上跑 Llama-3-70B，让 32K 上下文的请求同时装下至少 50 个。想想你能换哪些东西，每种换法的代价是什么。');
  const vSeg=sec.querySelector('#vSeg3');
  const paintV=()=>DG.seg(vSeg,Object.keys(MODELS[st.m].var).map(k=>[k,k]),st.v,v=>{st.v=v;upd()});
  DG.seg(sec.querySelector('#mSeg3'),Object.entries(MODELS).map(([k,m])=>[k,m.n]),st.m,v=>{st.m=v;st.v=MODELS[v].def;paintV();upd()});
  DG.seg(sec.querySelector('#gSeg3'),Object.entries(GPUS).map(([k,x])=>[k,x.n]),st.g,v=>{st.g=v;upd()});
  paintV();
  const sl=DG.sliders(sec.querySelector('#sl3'),[{k:'ctx',l:'每个请求的上下文长度',min:1024,max:131072,v:32768,log:true,step:1024,u:' token'},{k:'n',l:'同时服务的请求数',min:1,max:1024,v:16,log:true}],upd);
  const cells=sec.querySelector('#cells3'),out=sec.querySelector('#out3');
  function upd(){
   const m=MODELS[st.m],G=GPUS[st.g],v=sl.vals;
   if(!m.var[st.v])st.v=m.def;
   const kv=per(m,st.v),req=kv*v.ctx,res=G.m*0.1,free=G.m*0.9-m.w;
   const need=req*v.n,maxN=free>0?Math.floor(free/req):0;
   const pct=x=>Math.round(x/G.m*100);
   const pr=10,pw=Math.min(100-pr,pct(m.w)),pk=free>0?Math.min(100-pr-pw,Math.ceil(need/G.m*100)):0;
   const over=free<=0||need>free;
   cells.innerHTML=Array.from({length:100},(_,i)=>`<i style="${i<pr?'background:var(--muted);border-color:var(--muted)':i<pr+pw?'background:var(--z1);border-color:var(--z1)':i<pr+pw+pk?`background:${over?'var(--warn)':'var(--acc)'};border-color:transparent`:''}"></i>`).join('');
   if(over){cells.classList.remove('shake');void cells.offsetWidth;cells.classList.add('shake')}
   out.innerHTML=DG.stats([['每 token KV',fmtB(kv)],['每个请求 KV',fmtB(req)],['最多同时服务',maxN.toLocaleString()+' 个'],['KV 能装的 token',free>0?Math.floor(free/kv).toLocaleString():'0']])+
    (free<=0?`<div class="warn">爆仓：权重 ${fmtB(m.w)} 已经超过可用的 ${fmtB(G.m*0.9)}，连一个请求都放不下。</div>`:over?`<div class="warn">爆仓：${v.n} 个请求需要 ${fmtB(need)} 的 KV，只剩 ${fmtB(free)}。最多 ${maxN} 个。</div>`:`<div class="ok">装得下：KV 用了 ${fmtB(need)}，还剩 ${fmtB(free-need)}。</div>`)+
    (st.v==='MQA'?'<p class="note">MQA 省显存最狠，但所有 Q 头共用一组 K、V，模型质量通常会掉；现在的主流模型大多用 GQA 或 MLA。这个开关只在训练时能选，部署时改不了。</p>':'')+
    (st.v==='MHA'||st.v==='MHA（估算）'?'<p class="note">这是假设模型没有用 GQA/MLA 时的样子，用来对比，真实的这个模型并不是这样。</p>':'');
   if(st.m==='70b'&&v.ctx>=32768&&maxN>=50&&free>0)g.hit();
  }
  upd();
 }},
city:{title:'两家都把 KV Cache 当头号资源，开机先量一遍显存',
 lead:'启动流程几乎一样：加载权重 → 用最大批跑一次假的前向，测出中间激活的峰值 → 用「总显存 × 比例 − 权重 − 激活峰值」算出 KV 能用多少 → 切成固定的格子。区别在比例怎么设，以及格子切多大。',
 html:`<div class="card"><h3>同一个 37 token 的请求，占几个格子</h3><div class="seg" id="blkSeg"></div><div id="blk" style="margin-top:12px"></div></div>`,
 init(sec,DG){
  const box=sec.querySelector('#blk');
  const show=k=>{const bs=k==='v'?16:1,n=37,blocks=Math.ceil(n/bs),slots=blocks*bs;
   box.innerHTML=`<div class="cells" style="grid-template-columns:repeat(16,minmax(0,1fr))">${Array.from({length:Math.max(48,slots)},(_,i)=>`<i style="${i<n?'background:var(--acc);border-color:transparent':i<slots?'background:var(--muted)':''}${bs>1&&i%16===0?';outline:2px solid var(--gold)':''}"></i>`).join('')}</div>
   <p style="margin-top:8px">${k==='v'?`vLLM 默认按 16 个 token 一块分配：37 个 token 占 ${blocks} 块共 ${slots} 格，最后一块空着 ${slots-n} 格。每个请求最多浪费 15 格，换来的是更简单、更快的块管理。`:'SGLang 的显存池默认按单个 token 分配（page size 为 1）：37 个 token 就占 37 格，没有块内浪费，方便它的前缀树按任意位置共享（F10）。用 FlashAttention 3 等后端时也可以设更大的 page size。'}</p>`};
  DG.seg(sec.querySelector('#blkSeg'),[['v','vLLM：16 token 一块'],['s','SGLang：1 token 一格']],'v',show);show('v');
 },
 rows:[
  ['留给 KV 的比例','<code>--gpu-memory-utilization</code>，默认 0.9：引擎最多用这张卡 90% 的显存，KV 拿权重和激活之外的全部','<code>--mem-fraction-static</code>：权重加 KV 一起占的比例，不设时按显卡大小自动选'],
  ['格子大小','块（block），默认 16 个 token，<code>--block-size</code> 可改','token 级显存池，<code>--page-size</code> 默认 1'],
  ['最大上下文','<code>--max-model-len</code>：太大会导致一个请求就吃掉大量 KV','<code>--context-length</code>'],
  ['KV 用低精度','<code>--kv-cache-dtype fp8</code>：KV 减半（F16 细讲）','<code>--kv-cache-dtype fp8_e5m2</code> 等'],
  ['启动日志里看什么','KV cache 能放多少 token、最多能撑多少个满长请求','KV Cache 分配了多少 token、最大并发请求数']
 ],
 note:'参数名和默认值以你所用版本的 <code>--help</code> 为准。'},
trial:{title:'五道情景题，全对就通关',
 quiz:[
  {q:'KV Cache 省掉的到底是什么？',opts:['模型权重的显存','每一步对所有历史 token 重新计算 K、V 的计算量','采样的时间','分词的时间'],a:1,why:'它用显存换计算：历史 token 的 K、V 算一次就存下，总计算从平方级降到线性。',hint:'回想第 1 幕的两种柱状图。'},
  {q:'如果 Llama-3-70B 不用 GQA，而是 64 个 KV 头的普通 MHA，每 token 的 KV 会变成多少倍？',opts:['2 倍','4 倍','8 倍','64 倍'],a:2,why:'KV 头数从 8 变成 64，公式里其他项不变，所以是 8 倍，约 2.5 MB/token。',hint:'看公式里哪一项变了。'},
  {q:'上下文长度从 8K 提到 32K，同样的显存大约能同时服务多少请求？',opts:['不变','约 1/2','约 1/4','约 1/16'],a:2,why:'每个请求的 KV 和上下文长度成正比，长度乘 4，能装的请求数就除以 4。',hint:'每个请求的 KV = 上下文长度 × 每 token KV。'},
  {q:'DeepSeek 的 MLA 为什么能让每 token 的 KV 小很多？',opts:['它只缓存一半的层','它把 K、V 压成一个低维潜向量来缓存，用的时候再投影回来','它不缓存 V','它把 KV 放到 CPU 内存'],a:1,why:'MLA 每层每 token 只缓存 512 维潜向量加 64 维位置编码，约 576 个数，比同规模的 MHA 小几十倍。',hint:'MLA 改的是模型结构本身。'},
  {q:'把 vLLM 的 --gpu-memory-utilization 从 0.9 调到 0.97，会怎样？',opts:['模型变快','KV 可用空间变多，能并发更多请求；但同卡上还有别的进程，或激活峰值估低时，容易爆显存','模型精度提升','没有任何影响'],a:1,why:'这个比例决定引擎最多用多少显存，多出的部分全给 KV。代价是安全余量变小。',hint:'多出来的显存给了谁？'}
 ],
 lab:{p:'启动时看日志里 KV Cache 一共能放多少 token。改一下最大上下文或显存比例，再看这个数怎么变。',
  v:'vllm serve meta-llama/Llama-3.1-8B-Instruct \\\n  --max-model-len 32768 \\\n  --gpu-memory-utilization 0.9\n# 日志里找 KV cache 的 token 数和最大并发',
  s:'python -m sglang.launch_server \\\n  --model-path meta-llama/Llama-3.1-8B-Instruct \\\n  --context-length 32768 \\\n  --mem-fraction-static 0.85\n# 日志里找 KV Cache 分配的 token 数',
  note:'参数以你的版本为准。'}}
});
};
})();
