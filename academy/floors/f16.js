/* F16 量化 */
(function(){
window.DG.floors.f16=function(root,DG){
const H=DG.hw;
const MOD={'8b':H.model['8b'],'70b':H.model['70b'],'405b':{n:'Llama-3.1-405B',P:405e9,L:126,kvh:8,hd:128}};
/* bits：每个权重的平均比特数（含缩放因子），cx：相对 BF16 的矩阵乘算力倍数 */
const WF={bf16:{n:'BF16',bits:16,cx:1,q:'基准'},fp8:{n:'FP8（W8A8）',bits:8.1,cx:2,q:'通常几乎无损'},int8:{n:'INT8（W8A8）',bits:8.1,cx:2,q:'通常损失很小，需要校准'},w4:{n:'INT4 权重（AWQ/GPTQ，W4A16）',bits:4.25,cx:1,q:'小模型、数学和代码任务上可能有明显损失'},nvfp4:{n:'NVFP4（W4A4，需 Blackwell）',bits:4.5,cx:4,q:'需要评测，依赖校准和硬件'}};
const KF={bf16:{n:'BF16',b:2},fp8:{n:'FP8',b:1}};
function calc(o){const m=MOD[o.m],g=H.gpu[o.g],w=WF[o.w];
 const W=m.P*w.bits/8,kvTok=H.kv(m)/2*KF[o.k].b,KV=o.n*o.c*kvTok,mem=W+KV,avail=g.M*0.9*o.tp;
 const cx=(o.w==='nvfp4'&&o.g!=='b200')?0:w.cx;
 const tpot=(W+KV)/(g.BW*0.8*o.tp)+0.002;
 const ttft=2*m.P*o.c/(g.F*Math.max(cx,1)*0.6*o.tp);
 return {W,KV,mem,avail,fits:mem<=avail,tpot,ttft,ok:cx>0}}
DG.page(root,{id:'f16',
enc:{title:'70B 模型，一张 80 GB 的卡装不下',
 lead:'Llama-3-70B 有 706 亿个参数。BF16 每个参数 2 字节，光权重就要 141 GB，还没算 KV Cache。选不同的精度，看需要几张卡。',
 html:`<div class="card"><div class="seg" id="eM"></div><div id="eBars"></div></div>`,
 init(sec,DG){let mk='70b';
  function upd(){const m=MOD[mk];sec.querySelector('#eBars').innerHTML=DG.bars(Object.entries(WF).map(([k,w])=>{const b=m.P*w.bits/8;return [w.n.split('（')[0],b,MOD[mk].P*2,b>72e9?'var(--warn)':'var(--c1)',DG.fmtB(b)+'，至少 '+Math.ceil(b/72e9)+' 卡']}))+'<p class="note">每张 H100 按 72 GB 可用（留 10% 给激活等），这里只算权重。</p>'}
  DG.seg(sec.querySelector('#eM'),Object.entries(MOD).map(([k,m])=>[k,m.n]),mk,v=>{mk=v;upd()});upd();}},
why:{title:'少用几个比特，省的不只是显存',
 lead:'量化就是用更少的比特表示数字。可以量化三样东西：<b>权重</b>（W）、<b>激活</b>（A，层与层之间流动的中间值）、<b>KV Cache</b>。它们带来的好处不一样。',
 html:`<div class="g3"><div class="card"><h3>只量化权重（如 W4A16）</h3><p>显存省一半以上；decode 读权重的字节少了，带宽受限的 decode 直接变快。计算时把权重解压回 16 位，prefill 不怎么变快。</p></div>
 <div class="card"><h3>权重和激活都量化（如 FP8 W8A8）</h3><p>H100 上受支持的 FP8 矩阵乘峰值算力约为 BF16 的两倍。实际预填充提速取决于内核和量化开销。</p></div>
 <div class="card"><h3>量化 KV Cache</h3><p>从 BF16 换到 FP8 后，每个 token 的 KV 载荷减半。若瓶颈在 KV 容量，就能容纳更多请求。实际速度还取决于反量化和内核支持。</p></div></div>`,
 rows:[['BF16','16','基准','基准'],['FP8 W8A8','8','约 2 倍（Hopper 起）','通常几乎无损'],['INT4 W4A16（AWQ、GPTQ）','约 4.25（含缩放）','不变','需要评测，小模型更敏感'],['NVFP4、MXFP4','约 4.5','Blackwell 上约 4 倍','需要评测'],['KV FP8','KV 8','—','通常影响小，长上下文要评测']],
 head:['格式','每个权重的比特','矩阵乘算力','精度风险']},
fix:{title:'量化计算器：在一张卡上放下 70B',
 lead:'选择模型、GPU、权重格式、KV 格式，再设定上下文和并发，看显存够不够、速度如何。速度按理想模型估算（decode 按 80% 带宽读完权重和 KV，prefill 按 60% 算力）。',
 html:`<div class="g2"><div class="card"><div class="seg" id="qM"></div><div class="seg" id="qG" style="margin-top:8px"></div><p class="small mute" style="margin-top:8px">权重格式</p><div class="seg" id="qW"></div><p class="small mute" style="margin-top:8px">KV Cache 格式</p><div class="seg" id="qK"></div><div id="qSl"></div></div>
 <div class="card"><div id="qMem"></div><div id="qStat"></div><div id="qNote"></div></div></div><div id="qGoal"></div>`,
 init(sec,DG){const o={m:'70b',g:'h100',w:'bf16',k:'bf16',tp:1};
  const goal=DG.goal(sec.querySelector('#qGoal'),'f16','在 1 张 H100 上放下 Llama-3-70B，同时服务 16 个 8K 上下文的请求，TPOT ≤ 30 ms。');
  const sl=DG.sliders(sec.querySelector('#qSl'),[{k:'c',l:'每个请求的上下文',min:1024,max:131072,v:8192,log:1,step:1,u:' token'},{k:'n',l:'并发请求数',min:1,max:256,v:16,log:1},{k:'tp',l:'GPU 数量（张量并行）',min:1,max:8,v:1}],upd);
  DG.seg(sec.querySelector('#qM'),Object.entries(MOD).map(([k,m])=>[k,m.n]),o.m,v=>{o.m=v;upd()});
  DG.seg(sec.querySelector('#qG'),[['h100','H100 80GB'],['h200','H200 141GB'],['b200','B200 180GB']],o.g,v=>{o.g=v;upd()});
  DG.seg(sec.querySelector('#qW'),Object.entries(WF).map(([k,w])=>[k,w.n.split('（')[0]]),o.w,v=>{o.w=v;upd()});
  DG.seg(sec.querySelector('#qK'),Object.entries(KF).map(([k,w])=>[k,w.n]),o.k,v=>{o.k=v;upd()});
  function upd(){const v=sl.vals,r=calc({...o,c:v.c,n:v.n,tp:v.tp});
   sec.querySelector('#qMem').innerHTML=DG.bars([['权重',r.W,Math.max(r.avail,r.mem),'var(--c4)',DG.fmtB(r.W)],['KV Cache',r.KV,Math.max(r.avail,r.mem),'var(--c2)',DG.fmtB(r.KV)],['可用显存',r.avail,Math.max(r.avail,r.mem),r.fits?'var(--c1)':'var(--warn)',DG.fmtB(r.avail)]]);
   sec.querySelector('#qStat').innerHTML=DG.stats([['装得下吗',r.fits?'装得下':'装不下'],['TPOT（估）',(r.tpot*1000).toFixed(1)+' ms'],['8K prompt 的 prefill（估）',DG.fmtT(r.ttft)],['精度风险',WF[o.w].q]]);
   sec.querySelector('#qNote').innerHTML=!r.ok?'<p class="warn">NVFP4 需要 Blackwell（B200 等）的 FP4 Tensor Core；在 Hopper 上要么不支持，要么只能走解压路径，享受不到算力提升。</p>':(r.fits?'':`<p class="warn">还差 ${DG.fmtB(r.mem-r.avail)}。可以降低权重或 KV 精度、减少并发或上下文，或者加卡。</p>`);
   if(o.m==='70b'&&o.g==='h100'&&v.tp===1&&v.n>=16&&v.c>=8192&&r.fits&&r.tpot<=0.03&&r.ok)goal.hit();}
  upd();}},
city:{title:'都能直接加载量化好的模型',
 lead:'实际使用时，大多数量化模型是离线做好的（用 LLM Compressor、NVIDIA ModelOpt、AutoAWQ 等工具），引擎读取模型配置里的量化信息自动选择 kernel。FP8 也可以在加载时在线量化。',
 rows:[
  ['指定量化方式','<code>--quantization fp8</code> 等；多数情况下从模型配置自动识别（compressed-tensors、awq、gptq、modelopt 等）','<code>--quantization fp8</code> 等，同样可从配置识别'],
  ['KV Cache 精度','<code>--kv-cache-dtype fp8</code>（可配合缩放因子）','<code>--kv-cache-dtype fp8_e4m3</code> 或 <code>fp8_e5m2</code>'],
  ['常用离线工具','LLM Compressor（vLLM 项目维护）','支持 ModelOpt、AWQ、GPTQ 等产出的模型'],
  ['4 比特权重 kernel','Marlin、Machete 等','Marlin 等'],
  ['FP4','Blackwell 上支持 NVFP4、MXFP4','同样支持，DeepSeek、gpt-oss 等模型有专门优化']
 ],
 note:'支持的格式和参数随版本更新很快，以文档为准。量化后一定要在你自己的任务上做评测。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'只把权重量化到 INT4（W4A16），哪个阶段受益最大？',opts:['prefill','decode：要读的权重字节少了 4 倍左右','采样','分词'],a:1,why:'decode 受带宽限制，读的字节越少越快；prefill 是算力受限，W4A16 计算时仍用 16 位，收益不大。',hint:'F5 屋顶线。'},
  {q:'把 KV Cache 从 BF16 改成 FP8，最直接的好处是？',opts:['模型更聪明','同样的 KV 预算能存约两倍的 token','prefill 更快','不需要 CUDA'],a:1,why:'每个 token 的 KV 字节减半，F3 的背包容量翻倍。',hint:'F3 的公式。'},
  {q:'把一个 7B 模型量化到 INT4 后，聊天看起来正常，但数学题正确率掉了很多。说明什么？',opts:['评测坏了','量化的精度损失和任务有关，小模型、推理密集型任务更敏感，要在自己的任务上评测','INT4 永远不能用','要换更大的 GPU'],a:1,why:'这就是这一层的副作用：省显存的代价是可能的精度下降，必须评测。',hint:'看副作用。'},
  {q:'在 H100 上用 NVFP4 格式的模型，能拿到 4 倍算力提升吗？',opts:['能','不能：FP4 Tensor Core 是 Blackwell 的特性，Hopper 上拿不到这个算力提升','只能拿到 8 倍','和 GPU 无关'],a:1,why:'量化格式要和硬件匹配，才能真正提速。',hint:'看计算器里的提示。'}
 ],
 lab:{p:'加载一个 FP8 模型，打开 FP8 KV Cache，对比显存容量和速度；再用 lm-eval 等工具在自己的任务上评测。',
  v:'vllm serve neuralmagic/Meta-Llama-3.1-70B-Instruct-FP8 --kv-cache-dtype fp8\n# 或在线量化：\nvllm serve meta-llama/Llama-3.1-8B-Instruct --quantization fp8',
  s:'python -m sglang.launch_server --model-path neuralmagic/Meta-Llama-3.1-70B-Instruct-FP8 \\\n  --kv-cache-dtype fp8_e4m3\n# 或在线量化：\npython -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct --quantization fp8',
  note:'模型名只是示例，换成你能下载到的量化模型即可。'}}
});
};
})();
