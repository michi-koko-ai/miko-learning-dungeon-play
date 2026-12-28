/* F5 GPU 与 Roofline */
(function(){
window.DG.floors.f5=function(root,DG){
const H=DG.hw;
DG.page(root,{id:'f5',
enc:{title:'nvidia-smi 显示 100%，真实算力只用了不到 1%',
 lead:'假设你在 H100 SXM 上用 batch=1 跑 Llama-3-8B 的 decode。nvidia-smi 的 GPU-Util 一直是 100%，可是算一下，每秒真正做的乘加只有峰值的零点几个百分点。',
 html:`<div class="g2"><div class="card"><h3>nvidia-smi 看到的</h3><div id="smi"></div><p class="note">GPU-Util 的意思是：采样时间里「有没有 kernel 在跑」。只要一直有 kernel，哪怕每个 kernel 只用了一小块算力，它也显示 100%。</p></div>
 <div class="card"><h3>理想模型估算</h3><div id="real"></div><p class="note">这里假设每生成 1 个 token，从显存读取一遍 16 GB 权重，每个权重只参与 1 次乘加。时间几乎全花在搬数据上。</p></div></div>`,
 init(sec,DG){
  const g=H.gpu.h100,m=H.model['8b'];const s=H.step(m,g,1,1,1000);const fl=2*m.P/s.t;
  sec.querySelector('#smi').innerHTML=DG.bars([['GPU-Util',100,100,'var(--c1)','100%']]);
  sec.querySelector('#real').innerHTML=DG.bars([['算力利用',fl/g.F*100,100,'var(--warn)',(fl/g.F*100).toFixed(2)+'%'],['带宽利用',(2*m.P+1000*H.kv(m))/s.t/g.BW*100,100,'var(--c2)','≈100%']])+DG.stats([['每步耗时',DG.fmtT(s.t)],['估算算力',(fl/1e12).toFixed(1)+' TFLOPS'],['峰值算力','989 TFLOPS'],['瓶颈','显存带宽']]);
 }},
why:{title:'屋顶线：算得快不快，先看「每搬 1 字节做多少计算」',
 lead:'一个 kernel 的<b>算术强度</b> = 计算量（FLOPs）÷ 搬运的字节数。强度低于 GPU 的<b>屋脊点</b>（峰值算力 ÷ 显存带宽），卡在带宽上；高于屋脊点，才轮到算力成为瓶颈。',
 html:`<div class="card"><svg class="diag" viewBox="0 0 640 260" role="img" aria-label="屋顶线示意图">
 <line x1="60" y1="220" x2="620" y2="220" stroke="var(--muted)"/><line x1="60" y1="20" x2="60" y2="220" stroke="var(--muted)"/>
 <path d="M60 210 L330 60 L620 60" fill="none" stroke="var(--c3)" stroke-width="4"/>
 <line x1="330" y1="60" x2="330" y2="220" stroke="var(--c3)" stroke-dasharray="5 4"/><text x="330" y="238" font-size="12" text-anchor="middle" fill="var(--c3)">屋脊点 ≈ 295（H100）</text>
 <text x="180" y="118" font-size="13" fill="var(--c2)" transform="rotate(-29 180 118)">带宽受限区：斜率 = 显存带宽</text><text x="470" y="50" font-size="13" text-anchor="middle" fill="var(--warn)">算力受限区：峰值 989 TFLOPS</text>
 <circle cx="80" cy="199" r="7" fill="var(--c2)"/><text x="92" y="196" font-size="12">decode，batch=1（强度≈1）</text>
 <circle cx="200" cy="134" r="7" fill="var(--line2)"/><text x="212" y="152" font-size="12">decode，batch=64</text>
 <circle cx="520" cy="60" r="7" fill="var(--warn)"/><text x="520" y="82" font-size="12" text-anchor="middle">prefill 2000 token</text>
 <text x="610" y="214" font-size="12" text-anchor="end" fill="var(--muted)">算术强度（FLOPs/字节，对数）→</text><text x="66" y="16" font-size="12" fill="var(--muted)">可达算力 ↑</text></svg></div>`,
 rows:[['A100 80GB','312 TFLOPS','2.0 TB/s','≈ 156'],['H100 SXM','989 TFLOPS','3.35 TB/s','≈ 295'],['H200','989 TFLOPS','4.8 TB/s','≈ 206'],['B200','约 2250 TFLOPS','约 8 TB/s','≈ 281']],
 head:['GPU','BF16 稠密峰值','显存带宽','屋脊点（FLOPs/字节）'],
 note:'MFU（模型算力利用率）= 实际 FLOPs ÷ 峰值 FLOPs；MBU（模型带宽利用率）= 实际搬运字节 ÷ 峰值带宽。decode 看 MBU，prefill 看 MFU。表中数字是厂商公布的稠密峰值，实测通常只能到 60% 到 80%。'},
fix:{title:'透视镜：把 decode 推过屋脊需要多大的批',
 lead:'decode 一步里，权重只读一次，批里每个请求共享；但每个请求的 KV Cache 各读各的。批越大，权重摊得越薄，强度越高。可上下文一长，KV 的读取量跟着批一起涨，强度就上不去了。',
 html:`<div class="g2"><div class="card"><div class="seg" id="rGpu"></div><div class="seg" id="rModel" style="margin-top:8px"></div><div id="rSl"></div><div id="rStat"></div></div>
 <div class="card"><div id="rChart"></div><div id="rNote"></div></div></div><div id="rGoal"></div>`,
 init(sec,DG){
  const st={g:'h100',m:'8b'};
  const goal=DG.goal(sec.querySelector('#rGoal'),'f5','找到一组 GPU、模型、批大小和上下文，让 decode 越过屋脊（算力受限），同时显存还装得下。');
  const sl=DG.sliders(sec.querySelector('#rSl'),[{k:'b',l:'批大小（同时 decode 的请求数）',min:1,max:2048,v:1,log:1},{k:'c',l:'每个请求的上下文长度',min:128,max:131072,v:2048,log:1,u:' token'}],upd);
  DG.seg(sec.querySelector('#rGpu'),Object.entries(H.gpu).map(([k,g])=>[k,g.n]),st.g,v=>{st.g=v;upd()});
  DG.seg(sec.querySelector('#rModel'),Object.entries(H.model).map(([k,m])=>[k,m.n]),st.m,v=>{st.m=v;upd()});
  function upd(){const g=H.gpu[st.g],m=H.model[st.m],B=sl.vals.b,C=sl.vals.c,kv=H.kv(m),R=g.F/g.BW;
   const fl=2*m.P*B,by=2*m.P+B*C*kv,I=fl/by,perf=Math.min(g.F,I*g.BW),t=Math.max(fl/g.F,by/g.BW);
   const den=2*m.P-R*C*kv,Bs=den>0?2*m.P*R/den:Infinity,Cmax=2*m.P/(R*kv);
   const mem=2*m.P+B*C*kv,fits=mem<=g.M;
   const xs=[];for(let i=0;i<=40;i++)xs.push(Math.pow(10,i/10));
   DG.chart(sec.querySelector('#rChart'),{xs,xlog:1,ylog:1,ymin:1,ymax:g.F/1e12*1.6,series:[{n:'屋顶线',c:'var(--c3)',ys:xs.map(x=>Math.min(g.F,x*g.BW)/1e12)}],mark:Math.max(1,Math.min(1e4,I)),xf:v=>v>=1000?(v/1000)+'k':v.toFixed(0),yf:v=>v.toFixed(0),xl:'算术强度（FLOPs/字节）',yl:'TFLOPS',al:'屋顶线和当前工作点'});
   sec.querySelector('#rStat').innerHTML=DG.stats([['算术强度',I.toFixed(1)],['屋脊点',R.toFixed(0)],['MFU',(fl/t/g.F*100).toFixed(1)+'%'],['每步耗时',DG.fmtT(t)],['越过屋脊需要的批',isFinite(Bs)?Math.ceil(Bs).toLocaleString():'永远到不了'],['显存需求',DG.fmtB(mem)]]);
   let n=I>=R?`<p class="ok">越过屋脊了：现在瓶颈是算力。</p>`:`<p class="note">还在带宽受限区，强度 ${I.toFixed(1)} 低于屋脊 ${R.toFixed(0)}。</p>`;
   if(!isFinite(Bs))n+=`<p class="warn">上下文超过约 ${Math.floor(Cmax)} token 后，不管批开多大都越不过屋脊：每多一个请求，多做的计算和多读的 KV 字节同比例增长，强度的上限是 ${(2*m.P/(C*kv)).toFixed(0)}。</p>`;
   if(!fits)n+=`<p class="warn">显存装不下：需要 ${DG.fmtB(mem)}，${g.n} 只有 ${DG.fmtB(g.M)}。</p>`;
   sec.querySelector('#rNote').innerHTML=n;
   if(I>=R&&fits)goal.hit();}
  upd();
 }},
city:{title:'两家用什么手段把 GPU 喂饱',
 lead:'思路一样：尽量让更多请求同时 decode（大批），并用 CUDA Graph 等手段减少 kernel 之间的空隙。下面是相关的参数和观测工具。',
 rows:[
  ['最大批','<code>--max-num-seqs</code>（同时运行的请求数上限）','<code>--max-running-requests</code>'],
  ['单步 token 预算','<code>--max-num-batched-tokens</code>','<code>--chunked-prefill-size</code>、<code>--max-prefill-tokens</code>'],
  ['CUDA Graph','默认开启；<code>--enforce-eager</code> 关闭；捕获的批大小可配置','默认开启；<code>--cuda-graph-max-bs</code> 控制最大捕获批，<code>--disable-cuda-graph</code> 关闭'],
  ['Profiler','设置 <code>VLLM_TORCH_PROFILER_DIR</code> 后调用 <code>/start_profile</code>、<code>/stop_profile</code>','设置 <code>SGLANG_TORCH_PROFILER_DIR</code> 后调用 <code>/start_profile</code>、<code>/stop_profile</code>'],
  ['更底层','Nsight Systems（nsys）看 kernel 时间线','同左；SGLang 也提供 <code>sglang.bench_one_batch</code> 测单批延迟']
 ],
 note:'参数名以你所用版本的 --help 为准。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'nvidia-smi 一直显示 GPU-Util 100%，说明什么？',opts:['算力已经用满','采样时间里一直有 kernel 在跑，不代表算力用满','显存满了','温度太高'],a:1,why:'GPU-Util 只是「忙不忙」，要看 MFU、MBU 或 profiler 才知道用了多少算力和带宽。',hint:'回想第 1 幕两组仪表。'},
  {q:'H200 和 H100 算力一样，带宽高约 40%。单请求 decode 会快多少？',opts:['几乎不变','接近 40%，因为 decode 卡在带宽上','快 2 倍','变慢'],a:1,why:'带宽受限的工作负载，速度跟带宽成正比。',hint:'decode 在屋顶线的哪一段？'},
  {q:'为什么长上下文的 decode 很难靠加大批变成算力受限？',opts:['因为 CUDA 版本太旧','每个请求的 KV 读取量和它带来的计算同比例增长，强度有上限','因为采样太慢','因为分词慢'],a:1,why:'强度上限 ≈ 2P ÷ (上下文 × 每 token 的 KV 字节)，上下文越长上限越低。这也是 GQA、MLA、KV 量化有用的原因。',hint:'看第 3 幕的红色提示。'},
  {q:'prefill 一个 4000 token 的 prompt，最可能卡在哪？',opts:['显存带宽','算力','网络','CPU'],a:1,why:'一次前向处理几千个 token，权重被反复使用，强度远超屋脊点。',hint:'prefill 一次处理多少个 token？'}
 ],
 lab:{p:'抓一段 profile，看 decode 时 kernel 之间的空隙和每个 kernel 的耗时。',
  v:'VLLM_TORCH_PROFILER_DIR=/tmp/vllm_prof vllm serve meta-llama/Llama-3.1-8B-Instruct\n\ncurl -X POST localhost:8000/start_profile\n# 发几个请求\ncurl -X POST localhost:8000/stop_profile\n# 用 https://ui.perfetto.dev 打开 /tmp/vllm_prof 里的文件',
  s:'SGLANG_TORCH_PROFILER_DIR=/tmp/sgl_prof python -m sglang.launch_server \\\n  --model-path meta-llama/Llama-3.1-8B-Instruct\n\ncurl -X POST localhost:30000/start_profile\n# 发几个请求\ncurl -X POST localhost:30000/stop_profile\n\n# 也可以直接测单批延迟：\npython -m sglang.bench_one_batch --model-path meta-llama/Llama-3.1-8B-Instruct \\\n  --batch-size 1 8 64 --input-len 512 --output-len 64',
  note:'对比 batch=1 和 batch=64 时每步耗时，你会发现批大了 64 倍，每步时间远没有慢 64 倍。'}}
});
};
})();
