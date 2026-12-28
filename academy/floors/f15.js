/* F15 CPU 开销 */
(function(){
window.DG.floors.f15=function(root,DG){
const H=DG.hw;
const MODELS={'1b':{n:'Llama-3.2-1B',P:1.2e9,L:16,kvh:8,hd:64},'8b':H.model['8b'],'70b':{...H.model['70b'],tp:4}};
function parts(mk,bs,mode,sched){const m=MODELS[mk],g=H.gpu.h100,tp=m.tp||1;
 const G=H.step(m,g,bs,bs,1024).t/tp/0.8;                  // GPU 计算，带宽 80%
 const nk=m.L*12+20,launch=mode==='eager'?nk*0.012e-3:0.05e-3;  // eager 下每个算子含 Python 分发约 12 µs；CUDA Graph 一次重放
 const post=0.25e-3+bs*0.002e-3;                            // 采样后处理、输出整理
 const S=sched*1e-3;
 let step,gpuBusy;
 if(mode==='overlap'){step=Math.max(S+post,G+launch);gpuBusy=G/step}
 else{step=S+Math.max(launch,G)+post;gpuBusy=G/step}
 return {G,launch,post,S,step,gpuBusy,nk}}
function gantt(p,mode){const W=660,X=t=>50+t/(p.step*4)*(W-60);let s=`<svg class="diag" viewBox="0 0 ${W} 110" role="img" aria-label="CPU 与 GPU 时间线"><text x="44" y="38" font-size="12" text-anchor="end" fill="var(--muted)">CPU</text><text x="44" y="78" font-size="12" text-anchor="end" fill="var(--muted)">GPU</text>`;
 for(let i=0;i<4;i++){const t0=i*p.step;
  if(mode==='overlap'){s+=`<rect x="${X(t0)}" y="24" width="${X(t0+p.S)-X(t0)}" height="20" fill="var(--c4)"/><rect x="${X(t0+p.S)}" y="24" width="${X(t0+p.S+p.post)-X(t0+p.S)}" height="20" fill="var(--line2)"/><rect x="${X(t0)}" y="64" width="${X(t0+p.G+p.launch)-X(t0)}" height="20" fill="var(--c1)"/>`}
  else{s+=`<rect x="${X(t0)}" y="24" width="${X(t0+p.S)-X(t0)}" height="20" fill="var(--c4)"/><rect x="${X(t0+p.S)}" y="24" width="${X(t0+p.S+p.launch)-X(t0+p.S)}" height="20" fill="var(--warn)"/><rect x="${X(t0+p.S)}" y="64" width="${X(t0+p.S+p.G)-X(t0+p.S)}" height="20" fill="var(--c1)"/><rect x="${X(t0+p.S+Math.max(p.launch,p.G))}" y="24" width="${X(t0+p.step)-X(t0+p.S+Math.max(p.launch,p.G))}" height="20" fill="var(--line2)"/>`}}
 return s+`<text x="50" y="104" font-size="12" fill="var(--muted)">黄 = 调度　红 = 逐个下发 kernel　紫 = 采样和输出处理　绿 = GPU 在算；空白处 GPU 在等</text></svg>`}
DG.page(root,{id:'f15',
enc:{title:'GPU 只忙了三分之一的时间，剩下都在等 CPU',
 lead:'用 H100 跑一个 1B 小模型，批里 32 个请求。profile 一看，GPU 时间线上到处是空隙：它在等 CPU。',
 html:`<div class="card"><div id="encG"></div><div id="encS"></div><p class="note">模型越小、kernel 越快，CPU 的固定开销占比越大。F14 把 kernel 变快了，这个问题反而更明显。</p></div>`,
 init(sec,DG){const p=parts('1b',32,'eager',1);sec.querySelector('#encG').innerHTML=gantt(p,'eager');sec.querySelector('#encS').innerHTML=DG.stats([['一步总耗时',DG.fmtT(p.step)],['其中 GPU 在算',DG.fmtT(p.G)],['GPU 忙碌比例',(p.gpuBusy*100).toFixed(0)+'%'],['每步下发 kernel 数','约 '+p.nk]]);}},
why:{title:'一步里 CPU 要做的四件事',
 lead:'每一步 decode，CPU 都要：① 调度（选谁进批、分配 KV 块，F11）；② 准备输入张量（块表、位置编码等）；③ 逐个下发几百个 CUDA kernel，加上 PyTorch 在 Python 里分发每个算子，每个都有几到十几微秒的固定开销；④ 采样后处理（结构化输出掩码、停止词检查，F12）和整理输出。这些大多是 Python 代码。',
 html:`<div class="card"><div class="seg" id="wM"></div><div id="wSl"></div><div id="wBars"></div></div>`,
 init(sec,DG){const st={m:'1b'};
  const sl=DG.sliders(sec.querySelector('#wSl'),[{k:'b',l:'批大小',min:1,max:256,v:32,log:1}],upd);
  DG.seg(sec.querySelector('#wM'),Object.entries(MODELS).map(([k,m])=>[k,m.n+(m.tp?'（4 卡）':'')]),st.m,v=>{st.m=v;upd()});
  function upd(){const p=parts(st.m,sl.vals.b,'eager',1),mx=p.step;
   sec.querySelector('#wBars').innerHTML=DG.bars([['调度和准备',p.S,mx,'var(--c4)',DG.fmtT(p.S)],['下发 kernel',p.launch,mx,'var(--warn)',DG.fmtT(p.launch)],['GPU 计算',p.G,mx,'var(--c1)',DG.fmtT(p.G)],['后处理',p.post,mx,'var(--line2)',DG.fmtT(p.post)]])+`<p class="note">GPU 忙碌比例 ${(p.gpuBusy*100).toFixed(0)}%。${p.gpuBusy<0.6?'CPU 是瓶颈。':'GPU 计算占大头，CPU 开销相对不明显。'}</p>`;}
  upd();}},
fix:{title:'三招：录下来重放、提前准备、让 CPU 和 GPU 并行',
 lead:'<b>CUDA Graph</b>：把一步里几百个 kernel 的下发顺序「录」成一张图，之后每步只要一次重放，下发开销几乎消失（要求输入形状固定，所以按几种批大小分别录）。<b>torch.compile</b>：把多个小算子融合成更少、更大的 kernel。<b>重叠调度</b>：GPU 算第 i 步的同时，CPU 已经在准备第 i+1 步。',
 html:`<div class="card"><div class="seg" id="fM"></div><div class="seg" id="fMode" style="margin-top:8px"></div><div id="fSl"></div><div id="fG"></div><div id="fS"></div></div><div id="fGoal"></div>`,
 init(sec,DG){const st={m:'1b',mode:'eager'};
  const goal=DG.goal(sec.querySelector('#fGoal'),'f15','用 1B 模型、批大小 32、调度耗时 1 ms，让 GPU 忙碌比例达到 80% 以上。');
  const sl=DG.sliders(sec.querySelector('#fSl'),[{k:'b',l:'批大小',min:1,max:256,v:32,log:1},{k:'s',l:'每步调度耗时（Python）',min:0.2,max:5,v:1,step:0.1,f:v=>v.toFixed(1),u:' ms'}],upd);
  DG.seg(sec.querySelector('#fM'),Object.entries(MODELS).map(([k,m])=>[k,m.n+(m.tp?'（4 卡）':'')]),st.m,v=>{st.m=v;upd()});
  DG.seg(sec.querySelector('#fMode'),[['eager','逐个下发（eager）'],['graph','CUDA Graph'],['overlap','CUDA Graph + 重叠调度']],st.mode,v=>{st.mode=v;upd()});
  function upd(){const v=sl.vals,p=parts(st.m,v.b,st.mode,v.s),e=parts(st.m,v.b,'eager',v.s);
   sec.querySelector('#fG').innerHTML=gantt(p,st.mode);
   sec.querySelector('#fS').innerHTML=DG.stats([['一步耗时',DG.fmtT(p.step)],['GPU 忙碌',(p.gpuBusy*100).toFixed(0)+'%'],['吞吐',Math.round(v.b/p.step).toLocaleString()+' tok/s'],['相对 eager',(e.step/p.step).toFixed(2)+' 倍']]);
   if(st.m==='1b'&&v.b===32&&Math.abs(v.s-1)<0.05&&p.gpuBusy>=0.8)goal.hit();}
  upd();}},
city:{title:'两家都默认开 CUDA Graph，重叠调度是近年的重点',
 lead:'SGLang 在 v0.4（2024 年 12 月）引入「零开销」重叠调度器，默认开启：CPU 在 GPU 跑当前批时就把下一批调度好。vLLM V1 从架构上把 API 服务、调度器、模型执行放进不同进程，并加入异步调度，同样让 CPU 工作和 GPU 计算重叠。',
 rows:[
  ['CUDA Graph','默认开启，结合 torch.compile 分段捕获；<code>--enforce-eager</code> 关闭','默认开启；<code>--cuda-graph-max-bs</code> 设最大捕获批，<code>--disable-cuda-graph</code> 关闭'],
  ['torch.compile','默认开启，编译级别可用 <code>-O</code> 或编译配置调整','<code>--enable-torch-compile</code> 开启（小批量时收益明显）'],
  ['重叠调度','<code>--async-scheduling</code> 异步调度','默认开启，<code>--disable-overlap-schedule</code> 关闭'],
  ['启动代价','首次启动要编译和捕获，启动变慢；有编译缓存','捕获 CUDA Graph 需要时间和少量显存']
 ],
 note:'参数名以你所用版本为准。开启 CUDA Graph 会占用一些显存，捕获的批越多占得越多。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'为什么小模型、小批量时 CPU 开销最显眼？',opts:['小模型精度低','GPU 一步只要几毫秒，CPU 的固定开销（调度、下发 kernel）占比变大','小模型 kernel 更多','显存更小'],a:1,why:'固定开销不随模型变小而变小，GPU 越快，占比越高。',hint:'第 2 幕切换不同模型试试。'},
  {q:'CUDA Graph 为什么要按几种批大小分别捕获？',opts:['为了省电','图里的张量形状是固定的，不同批大小需要不同的图；不在列表里的批会补齐到最近的一档','为了量化','为了多卡通信'],a:1,why:'这也是为什么有 --cuda-graph-max-bs 这类参数：超过最大捕获批就退回 eager。',hint:'录下来的东西能随便改形状吗？'},
  {q:'开启重叠调度后，下一步的调度在 GPU 还没算完时就开始了。会带来什么麻烦？',opts:['没有麻烦','调度器还不知道这一步刚生成的 token（比如是否遇到停止符），需要额外处理这种「晚一步」的信息','显存翻倍','模型输出变化'],a:1,why:'重叠调度要处理好依赖：下一步用到上一步的结果时，要在 GPU 上衔接，或者容忍多算一步再丢弃。',hint:'CPU 在提前做什么？'},
  {q:'CPU 开销压下去以后，decode 还是一步只出一个 token。下一层要解决什么？',opts:['分词','让一步能验证多个 token：投机解码（F17）','PD 分离','路由'],a:1,why:'每步只出一个 token 是自回归的根本限制，投机解码用小模型或额外的头先猜几个，大模型一步验证。',hint:'看副作用。'}
 ],
 lab:{p:'同一个小模型，分别在 eager、默认（CUDA Graph）、关闭重叠调度三种模式下压测，对比 TPOT。',
  v:'vllm serve meta-llama/Llama-3.2-1B-Instruct --enforce-eager\nvllm serve meta-llama/Llama-3.2-1B-Instruct\nvllm serve meta-llama/Llama-3.2-1B-Instruct --async-scheduling',
  s:'python -m sglang.launch_server --model-path meta-llama/Llama-3.2-1B-Instruct --disable-cuda-graph\npython -m sglang.launch_server --model-path meta-llama/Llama-3.2-1B-Instruct\npython -m sglang.launch_server --model-path meta-llama/Llama-3.2-1B-Instruct --disable-overlap-schedule',
  note:'用 bench_one_batch 或低并发的 bench serve 最容易看出差别。'}}
});
};
})();
