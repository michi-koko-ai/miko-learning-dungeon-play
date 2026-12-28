/* F2 Prefill 与 Decode */
(function(){
const GPU={F:989e12,BW:3.35e12,name:'H100 SXM'};
const RIDGE=GPU.F/GPU.BW;
const M={
 '8b':{name:'Llama-3-8B',P:8.0e9,L:32,kvh:8,hd:128},
 '70b':{name:'Llama-3-70B',P:70.6e9,L:80,kvh:8,hd:128}
};
const kvpt=m=>2*m.L*m.kvh*m.hd*2;

function phase(flops,bytes){const tC=flops/GPU.F,tM=bytes/GPU.BW,t=Math.max(tC,tM);return{tC,tM,t,c:tC/t,m:tM/t,bound:tC>=tM?'算力':'带宽'}}
function sim(m,N,O,B){
 const W=2*m.P,kv=kvpt(m);
 const pre=phase(2*m.P*N*B,W);
 const ctx=N+O/2;
 const dec=phase(2*m.P*B,W+B*ctx*kv);
 const ttft=pre.t,tpot=dec.t,e2e=ttft+Math.max(O-1,0)*tpot;
 return{pre,dec,ttft,tpot,e2e,thr:B*O/e2e,mem:W+B*(N+O)*kv,W,kvMem:B*(N+O)*kv};
}

window.DG.floors.f2=function(root,DG){
const {esc,fmtT,fmtB}=DG;
const lg=(v,a,b)=>Math.round(Math.exp(Math.log(a)+(Math.log(b)-Math.log(a))*v/1000));
const inv=(x,a,b)=>Math.round((Math.log(x)-Math.log(a))/(Math.log(b)-Math.log(a))*1000);

root.innerHTML=`
<section class="asec band" data-act="遭遇" data-sub=" 问题"><div class="wrap">
 <p class="alabel">第 1 幕 · 遭遇</p>
 <h2>首字等了一秒多，之后的字却一个接一个飞出来</h2>
 <div class="g2">
  <div>
   <p class="lead">你把一份 8000 token 的长文档丢给 Llama-3-70B，让它写总结。点「播放」，看用户实际感受到的节奏。</p>
   <div class="chatbox" id="chat"><div class="msg u">请把这份会议纪要总结成 5 条要点（附 8000 token 的原文）</div><div class="msg a" id="ans"><span class="mute">等待回答</span></div></div>
   <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn primary" id="play">播放</button></div>
  </div>
  <div>
   <div class="ticks" id="ticks" aria-hidden="true"></div>
   <p class="note">红色是等首字的时间（TTFT），每条绿线是一个新 token。</p>
   <div class="stats" style="grid-template-columns:repeat(2,minmax(0,1fr))">
    <div class="stat"><small>首字等待 TTFT</small><b id="sTtft">–</b></div>
    <div class="stat"><small>后续平均 TPOT</small><b id="sTpot">–</b></div>
    <div class="stat"><small>Prefill 平均每个 token</small><b id="sPer">–</b></div>
    <div class="stat"><small>Decode 每个 token</small><b id="sDec">–</b></div>
   </div>
   <div class="insight" id="hook" hidden></div>
  </div>
 </div>
 <p class="note">按单张 ${GPU.name}、理想 Roofline 估算，忽略排队、注意力计算和通信。70B 的 BF16 权重有 141 GB，一张 80 GB 卡其实放不下，这里只看量级，多卡部署在 F18。</p>
</div></section>

<section class="asec band" data-act="侦查" data-sub=" 为什么"><div class="wrap">
 <p class="alabel">第 2 幕 · 侦查</p>
 <h2>同样读一遍权重，prefill 算 8000 份，decode 只算 1 份</h2>
 <p class="lead">生成分成两段。<b>Prefill</b> 处理提示词并提供首个输出 token 的分数。本例整段计算，后面还会看到分块处理。<b>Decode</b> 之后每一步只处理刚生成的 1 个 token。这个稠密模型算例假定每步从显存读一次权重，忽略缓存层次差异。整段处理时，这些权重能被几千个位置复用。</p>
 <svg class="diag" id="phaseDiag" viewBox="0 0 760 270" role="img" aria-label="prefill 一次处理全部 token，decode 每步处理一个 token"></svg>
 <h3 style="margin-top:24px">算术强度：每读 1 字节，能做多少次计算</h3>
 <p>一个 token 过一遍模型大约要 <code>2 × 参数量</code> 次浮点运算，读权重要 <code>2 × 参数量</code> 字节（BF16）。所以一步里一起算 <i>n</i> 个 token，算术强度约等于 <b><i>n</i></b> FLOPs/字节。H100 每秒能算约 989 万亿次（BF16 稠密），每秒能读约 3.35 TB，两者相除约 <b>${Math.round(RIDGE)}</b>：强度低于它时 GPU 在等数据（memory-bound），高于它时才是在等计算（compute-bound）。</p>
 <div class="card" style="margin-top:12px">
  <div class="ctrl"><label for="iSl">这一步一起算的 token 数 <output id="iOut"></output></label><input type="range" id="iSl" min="0" max="1000" value="0"></div>
  <svg class="diag" id="roof" height="240" role="img" aria-label="Roofline 图"></svg>
  <p id="iTxt" style="margin-top:8px"></p>
 </div>
</div></section>

<section class="asec band" data-act="武器" data-sub=" 怎么解决"><div class="wrap">
 <p class="alabel">第 3 幕 · 武器</p>
 <h2>两只怪物，两种打法</h2>
 <p class="lead">拖动参数，看两段各自卡在哪。prefill 本来就把算力吃满了；decode 吃不饱，唯一的办法是让很多请求一起 decode，把一次读权重分摊给更多 token。这就是后面所有「批处理」技术的出发点。</p>
 <div class="g2" style="margin-top:12px">
  <div class="card">
   <h3>参数</h3>
   <div class="seg" id="mSeg"></div>
   <div class="ctrl"><label for="nSl">Prompt 长度 <output id="nOut"></output></label><input type="range" id="nSl" min="0" max="1000"></div>
   <div class="ctrl"><label for="oSl">输出长度 <output id="oOut"></output></label><input type="range" id="oSl" min="0" max="1000"></div>
   <div class="ctrl"><label for="bSl">同时处理的请求数（批大小） <output id="bOut"></output></label><input type="range" id="bSl" min="0" max="1000"></div>
   <p class="small mute" style="margin-top:8px">场景</p>
   <div class="seg" id="preset"></div>
  </div>
  <div class="card">
   <div class="g2">
    <div>
     <svg viewBox="0 0 120 110" width="100%" style="max-width:150px;display:block;margin:auto" aria-hidden="true"><ellipse cx="60" cy="102" rx="44" ry="6" fill="#0006"/><path d="M22 96 L26 40 Q60 6 94 40 L98 96Z" fill="var(--muted)"/><path d="M60 14 Q94 26 94 40 L98 96 H60Z" fill="var(--muted)"/><rect x="34" y="44" width="16" height="12" rx="3" fill="var(--warn)"/><rect x="70" y="44" width="16" height="12" rx="3" fill="var(--warn)"/><path d="M40 72 H80 V80 H40Z" fill="var(--accent)"/><path d="M14 60 L22 52 L26 70Z M106 60 L98 52 L94 70Z" fill="var(--muted)"/></svg>
     <h3 style="text-align:center">大块头 Prefill</h3>
     <div id="preM"></div>
    </div>
    <div>
     <svg viewBox="0 0 120 110" width="100%" style="max-width:150px;display:block;margin:auto" aria-hidden="true" id="slimes"></svg>
     <h3 style="text-align:center">小怪群 Decode</h3>
     <div id="decM"></div>
    </div>
   </div>
   <div class="tl" id="tl"></div>
   <p class="note" id="tlTxt"></p>
   <div class="stats">
    <div class="stat"><small>TTFT</small><b id="oTtft"></b></div>
    <div class="stat"><small>TPOT</small><b id="oTpot"></b></div>
    <div class="stat"><small>一个请求总时长</small><b id="oE2e"></b></div>
    <div class="stat"><small>输出吞吐</small><b id="oThr"></b></div>
   </div>
   <div id="memW"></div>
  </div>
 </div>
 <div class="insight" id="simTxt"></div>
 <div class="goal" id="goal"><span style="font-size:28px">★</span><div><b>挑战</b>：找一组参数，让 decode 的瓶颈从带宽变成算力。试过你就会发现，为什么现实里 decode 几乎永远是 memory-bound。</div></div>
</div></section>

<section class="asec band" data-act="双城记" data-sub=" vLLM vs SGLang"><div class="wrap">
 <p class="alabel">第 4 幕 · 双城记</p>
 <h2>同一个调度步，两家怎样把 prefill 和 decode 装进一批</h2>
 <p class="lead">场景：B、C、D 三个请求正在 decode，这时来了新请求 A，prompt 有 600 个 token。为了画得下，假设一步最多算 256 个 token（示意值，实际随配置变化）。</p>
 <div class="seg" id="citySeg" style="margin-top:10px"></div>
 <div class="card" style="margin-top:12px"><div id="steps"></div><p class="insight" id="cityTxt" style="margin-top:12px"></p></div>
 <div style="overflow-x:auto;margin-top:18px"><table>
  <thead><tr><th style="width:22%"></th><th>vLLM（V1 引擎）</th><th>SGLang</th></tr></thead>
  <tbody>
   <tr><td>代码里分不分两段</td><td>不分。每个请求只记「已经算了多少 token」，调度器每步给它分配这一步要算的 token 数：prefill 请求分到很多，decode 请求分到 1 个</td><td>分。调度器显式组 extend（即 prefill）批和 decode 批</td></tr>
   <tr><td>组批策略示例</td><td>先给正在跑的请求（多数是 decode）各分 token，剩下的预算给等待中的新请求做 prefill，超出预算就切块，下一步接着算</td><td>有新请求时优先跑 prefill 批，这一步 decode 暂停；长 prompt 按块切开；打开混合模式后，一步里可以同时有 prefill 块和 decode</td></tr>
   <tr><td>关键参数</td><td><code>--max-num-batched-tokens</code> 每步 token 预算<br><code>--max-num-seqs</code> 一批最多几个请求</td><td><code>--chunked-prefill-size</code> 每块大小<br><code>--max-running-requests</code><br><code>--enable-mixed-chunk</code> 混合模式</td></tr>
   <tr><td>源码入口</td><td><code>vllm/v1/core/sched/scheduler.py</code></td><td><code>python/sglang/srt/managers/scheduler.py</code></td></tr>
  </tbody></table></div>
 <p class="note">参数名以你所用版本的 <code>--help</code> 为准。延伸阅读：<a href="https://vllm.ai/blog/2025-09-05-anatomy-of-vllm">Inside vLLM: Anatomy of a High-Throughput LLM Inference System</a>，<a href="https://lmsys.org/blog/2024-12-04-sglang-v0-4">SGLang v0.4 调度器博客</a>。</p>
</div></section>

<section class="asec band" data-act="试炼" data-sub=" 通关"><div class="wrap">
 <p class="alabel">第 5 幕 · 试炼</p>
 <h2>四道情景题，全对就通关</h2>
 <div id="quiz"></div>
 <div id="clearBox"></div>
 <h3 style="margin-top:28px">动手实验：在真 GPU 上看到 TTFT 和 TPOT</h3>
 <p class="mute">有一张能跑 8B 模型的 GPU 时可以试。先起服务，再用长输入、短输出压测，看 TTFT 随输入长度变长，而 TPOT 基本不动。</p>
 <div class="g2">
  <div class="cmd"><pre>vllm serve meta-llama/Llama-3.1-8B-Instruct

vllm bench serve \\
  --model meta-llama/Llama-3.1-8B-Instruct \\
  --dataset-name random \\
  --random-input-len 8000 --random-output-len 200 \\
  --num-prompts 20</pre></div>
  <div class="cmd"><pre>python -m sglang.launch_server \\
  --model-path meta-llama/Llama-3.1-8B-Instruct

python -m sglang.bench_serving --backend sglang \\
  --dataset-name random \\
  --random-input-len 8000 --random-output-len 200 \\
  --num-prompts 20</pre></div>
 </div>
 <p class="note">把 <code>--random-input-len</code> 改成 500 再跑一次，对比两次的 TTFT 和 TPOT。命令参数以你的版本为准。</p>
</div></section>`;

/* ---- act 1 ---- */
{
 const m=M['70b'],N=8000,O=60;
 const r=sim(m,N,O,1);
 const per=r.ttft/N;
 const words='1. 下季度把推理成本降 30%，主要靠批处理和前缀缓存。2. Agent 平台先接入两家引擎做对比压测。3. 长文档场景单独设 SLO。4. 下周确认 GPU 采购数量。5. 负责人每周同步一次进度。'.match(/.{1,2}/g).slice(0,O);
 const ticks=root.querySelector('#ticks'),ans=root.querySelector('#ans'),btn=root.querySelector('#play');
 let timer=null;
 btn.addEventListener('click',()=>{
  clearTimeout(timer);ticks.innerHTML='';ans.innerHTML='<span class="mute">正在 prefill 8000 个 token</span> <span class="cursor"></span>';
  root.querySelector('#hook').hidden=true;
  const total=r.ttft+O*r.tpot;
  const w=document.createElement('div');w.className='wait';w.style.width='0%';ticks.appendChild(w);
  const t0=performance.now();
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let k=0;
  const step=()=>{
   const el=(performance.now()-t0)/1000;
   if(el<r.ttft&&!reduce){w.style.width=(el/total*100)+'%';timer=setTimeout(step,30);return}
   w.style.width=(r.ttft/total*100)+'%';
   if(k===0)ans.textContent='';
   const want=reduce?O:Math.min(O,Math.floor((el-r.ttft)/r.tpot)+1);
   while(k<want){ans.textContent+=words[k]||'';const i=document.createElement('i');i.style.left=((r.ttft+k*r.tpot)/total*100)+'%';ticks.appendChild(i);k++}
   if(k<O){timer=setTimeout(step,15);return}
   root.querySelector('#sTtft').textContent=fmtT(r.ttft);
   root.querySelector('#sTpot').textContent=fmtT(r.tpot);
   root.querySelector('#sPer').textContent=fmtT(per);
   root.querySelector('#sDec').textContent=fmtT(r.tpot);
   const h=root.querySelector('#hook');h.hidden=false;
   h.textContent=`怪事：prefill 平均每个 token 只花 ${fmtT(per)}，decode 每个 token 却要 ${fmtT(r.tpot)}，贵了约 ${Math.round(r.tpot/per)} 倍。同一个模型、同一张卡，为什么？`;
  };
  step();
 });
}

/* ---- act 2: phase diagram ---- */
{
 const svg=root.querySelector('#phaseDiag');
 const toks=n=>Array.from({length:n},(_,i)=>i);
 let s=`<rect x="0" y="0" width="370" height="270" rx="14" fill="var(--tint)"/><rect x="390" y="0" width="370" height="270" rx="14" fill="var(--tint)"/>
 <text x="20" y="34" font-size="20" font-weight="700">整段 Prefill 示意</text>
 <text x="410" y="34" font-size="20" font-weight="700">Decode：一步只算 1 个新 token</text>`;
 s+=toks(8).map(i=>`<rect class="pt" x="24" y="${56+i*24}" width="64" height="18" rx="4" fill="var(--warn)"/><text x="36" y="${70+i*24}" font-size="12" fill="var(--onc)">token ${i+1}</text>`).join('');
 s+=`<text x="24" y="262" font-size="13" fill="var(--muted)">…共 8000 个，一起进去</text>`;
 s+=`<path d="M96 140 H150" stroke="var(--ink)" stroke-width="2.5" marker-end="url(#a2)"/><defs><marker id="a2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--ink)"/></marker></defs>`;
 s+=`<rect x="158" y="70" width="110" height="140" rx="8" fill="var(--c4)"/><text x="213" y="134" font-size="15" text-anchor="middle" fill="var(--onc)" font-weight="700">权重</text><text x="213" y="156" font-size="12" text-anchor="middle" fill="var(--onc)">读 1 次</text>`;
 s+=`<path d="M276 140 H320" stroke="var(--ink)" stroke-width="2.5" marker-end="url(#a2)"/><text x="330" y="136" font-size="13">8000</text><text x="330" y="152" font-size="13">份结果</text>`;
 s+=toks(8).map(i=>`<rect class="dt" x="414" y="${56+i*24}" width="64" height="18" rx="4" fill="var(--line)"/><text x="426" y="${70+i*24}" font-size="12" fill="var(--ink)">第 ${i+1} 步</text>`).join('');
 s+=`<text x="414" y="262" font-size="13" fill="var(--muted)">…一步一个，排着队</text>`;
 s+=`<path d="M486 140 H540" stroke="var(--ink)" stroke-width="2.5" marker-end="url(#a2)"/><rect x="548" y="70" width="110" height="140" rx="8" fill="var(--c4)"/><text x="603" y="134" font-size="15" text-anchor="middle" fill="var(--onc)" font-weight="700">权重</text><text x="603" y="156" font-size="12" text-anchor="middle" fill="var(--onc)">每步都读 1 次</text>`;
 s+=`<path d="M666 140 H706" stroke="var(--ink)" stroke-width="2.5" marker-end="url(#a2)"/><text x="712" y="136" font-size="13">1 份</text><text x="712" y="152" font-size="13">结果</text>`;
 svg.innerHTML=s;
 const dts=[...svg.querySelectorAll('.dt')];let d=0;
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches)setInterval(()=>{dts.forEach((r,i)=>r.setAttribute('fill',i===d?'var(--c1)':'var(--line)'));d=(d+1)%dts.length},700);
}
/* roofline mini */
{
 const svg=root.querySelector('#roof'),sl=root.querySelector('#iSl');
 const A=1,Bx=16384;
 const draw=()=>{
  const W=svg.clientWidth||600,H=240,pl=54,pr=14,pt=14,pb=40;
  const n=lg(+sl.value,A,Bx);
  const X=v=>pl+(Math.log10(v)-0)/(Math.log10(Bx))*(W-pl-pr);
  const ymin=Math.log10(3),ymax=Math.log10(1500);
  const Y=v=>pt+(1-(Math.log10(v)-ymin)/(ymax-ymin))*(H-pt-pb);
  const perf=v=>Math.min(GPU.F,GPU.BW*v)/1e12;
  let p='';for(let i=0;i<=80;i++){const v=10**(i/80*Math.log10(Bx));p+=(i?'L':'M')+X(v).toFixed(1)+' '+Y(perf(v)).toFixed(1)}
  const ax=[1,10,100,1000,10000].map(v=>`<line x1="${X(v)}" x2="${X(v)}" y1="${pt}" y2="${H-pb}" stroke="var(--line)"/><text x="${X(v)}" y="${H-pb+18}" font-size="12" text-anchor="middle" fill="var(--muted)">${v}</text>`).join('');
  const ay=[10,100,989].map(v=>`<text x="${pl-6}" y="${Y(v)+4}" font-size="12" text-anchor="end" fill="var(--muted)">${v}</text>`).join('');
  const cx=X(n),cy=Y(perf(n)),cb=n>=RIDGE;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  svg.innerHTML=`${ax}${ay}<rect x="${pl}" y="${pt}" width="${X(RIDGE)-pl}" height="${H-pt-pb}" fill="var(--warn)" opacity=".08"/>
   <text x="${pl+8}" y="${pt+18}" font-size="13" fill="var(--warn)">带宽不够：GPU 在等数据</text>
   <text x="${W-pr-8}" y="${H-pb-10}" font-size="13" text-anchor="end" fill="var(--c1)">算力吃满</text>
   <line x1="${X(RIDGE)}" x2="${X(RIDGE)}" y1="${pt}" y2="${H-pb}" stroke="var(--c3)" stroke-dasharray="4 4"/>
   <text x="${X(RIDGE)+6}" y="${H-pb-30}" font-size="12" fill="var(--c3)">拐点 ≈ ${Math.round(RIDGE)}</text>
   <path d="${p}" fill="none" stroke="var(--ink)" stroke-width="3"/>
   <circle cx="${cx}" cy="${cy}" r="9" fill="${cb?'var(--c1)':'var(--warn)'}" stroke="var(--surface)" stroke-width="2"/>
   <text x="${pl}" y="${H-4}" font-size="12" fill="var(--muted)">算术强度（FLOPs/字节，约等于一起算的 token 数）</text>
   <text x="12" y="${pt+4}" font-size="12" fill="var(--muted)" transform="rotate(-90 12 ${pt+4})" text-anchor="end">TFLOPS</text>`;
  root.querySelector('#iOut').textContent=n;
  const u=perf(n)/(GPU.F/1e12)*100;
  root.querySelector('#iTxt').innerHTML=(n===1?'这是 <b>decode、批大小 1</b> 的位置。':n>=4000?'这是 <b>prefill 一个几千 token 的 prompt</b> 的位置。':'')+` 一起算 ${n} 个 token 时，GPU 最多发挥约 <b>${perf(n).toFixed(perf(n)<10?1:0)} TFLOPS</b>，是峰值的 ${u<1?u.toFixed(1):Math.round(u)}%，${cb?'已经是算力瓶颈。':'瓶颈在显存带宽。'}`;
 };
 sl.value=0;sl.addEventListener('input',draw);
 const ro=new ResizeObserver(draw);ro.observe(svg);draw();
}

/* ---- act 3: simulator ---- */
{
 const st={m:'70b',N:8000,O:200,B:1};
 const rng={N:[64,32768],O:[1,4096],B:[1,1024]};
 const sls={N:root.querySelector('#nSl'),O:root.querySelector('#oSl'),B:root.querySelector('#bSl')};
 const outs={N:root.querySelector('#nOut'),O:root.querySelector('#oOut'),B:root.querySelector('#bOut')};
 const segM=DG.seg(root.querySelector('#mSeg'),[['8b','Llama-3-8B'],['70b','Llama-3-70B']],st.m,v=>{st.m=v;upd()});
 const presets=[['chat','聊天：短问短答',{N:300,O:300,B:1}],['doc','长文档总结',{N:8000,O:200,B:1}],['busy','高峰期 64 人同时用',{N:1000,O:400,B:64}],['huge','1024 人',{N:500,O:200,B:1024}]];
 DG.seg(root.querySelector('#preset'),presets.map(p=>[p[0],p[1]]),'doc',v=>{Object.assign(st,presets.find(p=>p[0]===v)[2]);setSl();upd()});
 const setSl=()=>{for(const k in sls)sls[k].value=inv(st[k],rng[k][0],rng[k][1])};
 for(const k in sls)sls[k].addEventListener('input',()=>{st[k]=lg(+sls[k].value,rng[k][0],rng[k][1]);upd()});
 const meters=p=>`<div class="meter"><span>算力</span><span class="tr"><i style="width:${(p.c*100).toFixed(0)}%;background:var(--z0)"></i></span><span>${(p.c*100).toFixed(p.c<.01?1:0)}%</span></div>
  <div class="meter"><span>带宽</span><span class="tr"><i style="width:${(p.m*100).toFixed(0)}%;background:var(--z3)"></i></span><span>${(p.m*100).toFixed(p.m<.01?1:0)}%</span></div>
  <p style="text-align:center;margin-top:6px"><span class="tag" style="background:${p.bound==='算力'?'var(--z0)':'var(--z3)'}">瓶颈：${p.bound}</span></p>`;
 const goal=root.querySelector('#goal');
 if(DG.hasStar('f2'))goal.classList.add('done');
 function upd(){
  const m=M[st.m],r=sim(m,st.N,st.O,st.B);
  for(const k in outs)outs[k].textContent=st[k].toLocaleString();
  root.querySelector('#preM').innerHTML=meters(r.pre);
  root.querySelector('#decM').innerHTML=meters(r.dec);
  const n=Math.min(st.B,12);
  root.querySelector('#slimes').innerHTML=`<ellipse cx="60" cy="102" rx="50" ry="6" fill="#0006"/>`+Array.from({length:n},(_,i)=>{const x=18+(i%4)*28,y=40+Math.floor(i/4)*26;return `<path d="M${x-12} ${y+18} Q${x-12} ${y-8} ${x} ${y-8} Q${x+12} ${y-8} ${x+12} ${y+18}Z" fill="var(--line2)"/><circle cx="${x-4}" cy="${y+4}" r="2.4" fill="var(--tint)"/><circle cx="${x+4}" cy="${y+4}" r="2.4" fill="var(--tint)"/>`}).join('')+(st.B>12?`<text x="60" y="20" font-size="14" text-anchor="middle" fill="var(--ink)">×${st.B}</text>`:'');
  const dTot=Math.max(st.O-1,0)*r.tpot,pw=r.ttft/r.e2e*100;
  root.querySelector('#tl').innerHTML=`<i style="width:${pw}%;background:var(--muted)" title="prefill"></i><i style="width:${100-pw}%;background:var(--z3)" title="decode"></i>`;
  root.querySelector('#tlTxt').textContent=`时间线：prefill 占 ${pw.toFixed(pw<1?1:0)}%，decode 占 ${(100-pw).toFixed(pw>99?1:0)}%。`;
  root.querySelector('#oTtft').textContent=fmtT(r.ttft);
  root.querySelector('#oTpot').textContent=fmtT(r.tpot);
  root.querySelector('#oE2e').textContent=fmtT(r.e2e);
  root.querySelector('#oThr').textContent=Math.round(r.thr).toLocaleString()+' tok/s';
  const r2=sim(m,st.N,st.O,Math.min(st.B*2,4096));
  let t='';
  if(r.dec.bound==='带宽'){
   t=`decode 卡在带宽：每步要读 ${fmtB(r.W)} 权重和 ${fmtB(st.B*(st.N+st.O/2)*kvpt(m))} KV，算力只用了 ${(r.dec.c*100).toFixed(1)}%。把批从 ${st.B} 加到 ${st.B*2}，TPOT 只涨 ${((r2.tpot/r.tpot-1)*100).toFixed(0)}%，吞吐却变成 ${(r2.thr/r.thr).toFixed(2)} 倍。`;
   if(st.B>=64&&st.N+st.O>2000)t+=' 注意：批大了以后，读 KV 的量开始赶上甚至超过读权重，光加批也救不了，这正是长上下文 decode 难的原因（F3、F14 继续讲）。';
  }else{
   t=`decode 变成算力瓶颈了：一步要算 ${st.B} 个 token，读一次权重终于被摊薄。代价是每个请求的 TPOT 被拖长到 ${fmtT(r.tpot)}。`;
   goal.classList.add('done');DG.star('f2');
  }
  root.querySelector('#simTxt').textContent=t;
  const mw=root.querySelector('#memW');
  mw.innerHTML=r.mem>80e9?`<div class="warn">一张 80 GB 的卡装不下：权重 ${fmtB(r.W)} + KV ${fmtB(r.kvMem)}。这里先忽略显存，只看速度；KV 占多少显存是下一层 F3 的主题。</div>`:'';
 }
 setSl();upd();
}

/* ---- act 4 ---- */
{
 const C={A:'var(--warn)',B:'var(--c1)',C:'var(--c4)',D:'var(--line2)'};
 const plans={
  vllm:{t:'vLLM：每步先给 B、C、D 各 1 个 token，剩下的 253 个 token 给 A 的 prefill。B、C、D 每一步都在出字，A 在第 3 步末拿到首字。',
   s:[[['B',1],['C',1],['D',1],['A',253,'A 第 1 块']],[['B',1],['C',1],['D',1],['A',253,'A 第 2 块']],[['B',1],['C',1],['D',1],['A',94,'A 最后一块 → 首字']],[['A',1],['B',1],['C',1],['D',1]]]},
  sgl:{t:'SGLang 分批示例：有新请求就先跑 prefill 批，A 的 600 个 token 切成 256、256、88 三块，连跑 3 步。这 3 步里 B、C、D 一个字都不出，用户会看到一次停顿（ITL 尖刺）。A 的首字更早。',
   s:[[['A',256,'A 第 1 块']],[['A',256,'A 第 2 块']],[['A',88,'A 最后一块 → 首字']],[['A',1],['B',1],['C',1],['D',1]]]},
  mix:{t:'SGLang 打开 --enable-mixed-chunk：prefill 块和 decode 放进同一步，效果和 vLLM 的统一 token 预算接近，B、C、D 不再停顿。',
   s:[[['A',253,'A 第 1 块'],['B',1],['C',1],['D',1]],[['A',253,'A 第 2 块'],['B',1],['C',1],['D',1]],[['A',94,'A 最后一块 → 首字'],['B',1],['C',1],['D',1]],[['A',1],['B',1],['C',1],['D',1]]]}
 };
 const box=root.querySelector('#steps');
 const show=k=>{
  const p=plans[k];
  box.innerHTML=p.s.map((st,i)=>{
   const tot=st.reduce((a,x)=>a+x[1],0);
   const outs=['B','C','D'].map(r=>st.some(x=>x[0]===r)?`<span style="color:${C[r]}">${r} 出字</span>`:`<span class="mute">${r} 等待</span>`).join(' · ');
   return `<div style="margin:12px 0"><div class="small mute">第 ${i+1} 步 · 这一步算 ${tot} 个 token · ${outs}</div>
   <div style="display:flex;gap:3px;height:34px;margin-top:4px;background:var(--tint);border-radius:8px;overflow:hidden">${st.map(x=>`<i title="${x[0]}" style="display:flex;align-items:center;justify-content:center;font-style:normal;font-size:13px;color:var(--onc);font-weight:700;flex:${x[1]>1?x[1]:14} 1 0;background:${C[x[0]]};white-space:nowrap;overflow:hidden">${x[2]||x[0]}</i>`).join('')}${tot<256?`<i style="flex:${256-tot} 1 0"></i>`:''}</div></div>`;
  }).join('');
  root.querySelector('#cityTxt').textContent=p.t;
 };
 DG.seg(root.querySelector('#citySeg'),[['vllm','vLLM'],['sgl','SGLang 分批示例'],['mix','SGLang + 混合模式']],'vllm',show);
 show('vllm');
}

/* ---- act 5 ---- */
{
 const qs=[
  {q:'线上监控显示：TTFT 很高，但 TPOT 正常。最该先怀疑哪一段？',opts:['Decode 太慢','Prefill 太重，或者请求在排队等 prefill','采样参数 temperature 太高','输出太长'],a:1,why:'TTFT 由排队时间加 prefill 时间决定；TPOT 正常说明 decode 没问题。长 prompt、并发的 prefill 抢资源，都会推高 TTFT。',hint:'TTFT 衡量的是第一个字之前的那段。'},
  {q:'一个 8B 模型 decode 时，把批从 1 提到 32（上下文都很短）。单个请求的 TPOT 大约会怎样？',opts:['变成 32 倍','几乎不变，总吞吐接近 32 倍','变成 1/32','先变快再变慢'],a:1,why:'批小时 decode 卡在读权重，多 32 个 token 一起算几乎不增加读的量，所以每步耗时几乎不变，吞吐接近线性增长。',hint:'回想一下：decode 的瓶颈在哪，加批会不会多读权重？'},
  {q:'为什么 prefill 平均到每个 token 的耗时，比 decode 每个 token 小几百倍？',opts:['prefill 用了更快的 kernel','prefill 跳过了注意力计算','同一次读权重被 prompt 里几千个 token 共享，算术强度高','decode 要做采样'],a:2,why:'prefill 的算术强度约等于 prompt 长度，远超 H100 的拐点约 295，所以吃满算力；decode 只有约 1。',hint:'想想算术强度。'},
  {q:'下面关于 vLLM V1 调度的说法，哪个对？',opts:['一步里只能全是 prefill 或全是 decode','一步里可以同时有 prefill 块和 decode token，统一受每步 token 预算限制','它不支持长 prompt 切块','它让新请求的 prefill 优先，decode 暂停'],a:1,why:'V1 不区分两段，每个请求每步分到若干 token，长 prompt 超出预算就切块，和 decode 放在同一步里跑。',hint:'看第 4 幕 vLLM 那一栏。'}
 ];
 const cb=root.querySelector('#clearBox');
 const done=()=>{cb.innerHTML=`<div class="ok">这几道题是练习，答完了。${DG.isC('f2')?'':'通关要在第 3 幕先猜一次，猜得够准就算。'}下一层：F3 KV Cache。</div>`};
 DG.quiz(root.querySelector('#quiz'),qs,done);
 
}
};
})();
