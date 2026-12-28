/* S1 支线：本地与边缘推理 */
(function(){
window.DG.floors.s1=function(root,DG){
const DEV={
 m1:{n:'M1 · 8 GB',M:8e9,BW:68e9,F:2.6e12,mac:1},
 m1p:{n:'M1 Pro · 16 GB',M:16e9,BW:200e9,F:5.2e12,mac:1},
 m1x:{n:'M1 Max · 32 GB',M:32e9,BW:400e9,F:10.4e12,mac:1},
 m3x:{n:'M3 Max · 64 GB',M:64e9,BW:400e9,F:16e12,mac:1},
 m4x:{n:'M4 Max · 128 GB',M:128e9,BW:546e9,F:18e12,mac:1},
 r49:{n:'RTX 4090 · 24 GB',M:24e9,BW:1008e9,F:165e12,mac:0},
 h100:{n:'H100 · 80 GB',M:80e9,BW:3350e9,F:989e12,mac:0}
};
const MOD={
 '1b':{n:'1B',P:1.2e9,kv:32768},'3b':{n:'3B',P:3.2e9,kv:114688},'8b':{n:'8B',P:8.0e9,kv:131072},
 '14b':{n:'14B',P:14.8e9,kv:196608},'32b':{n:'32B',P:32.8e9,kv:262144},'70b':{n:'70B',P:70.6e9,kv:327680}
};
const Q={f16:['FP16',16],q8:['Q8（8-bit）',8.5],q4:['Q4（4-bit）',4.8]};
const est=(d,m,q,ctx)=>{const w=m.P*Q[q][1]/8,kv=m.kv*ctx,use=d.mac?d.M*0.7:d.M*0.95,need=w+kv+0.4e9;
 const tps=d.BW*0.7/(w+kv),pre=d.F*0.4/(2*m.P);return {w,kv,use,need,fit:need<=use,tps,pre}};
DG.page(root,{id:'s1',
enc:{title:'在 8 GB 的 M1 MacBook 上跑 8B 模型，每秒只出两个字',
 lead:'没有 GPU 集群也能练推理：笔记本就是一台小推理服务器。可是你直接下载了 BF16 的 8B 模型，16 GB 的权重塞进 8 GB 内存，系统开始用硬盘交换（swap），每秒只出一两个 token，整台电脑也卡住了。',
 html:`<div class="card"><div id="e1"></div><p class="note">数字是按「每生成一个 token 要把全部权重读一遍」估算的，不是实测。</p></div>`,
 init(sec,DG){
  const a=est(DEV.m1,MOD['8b'],'f16',4096),b=est(DEV.m1,MOD['8b'],'q4',4096),c=est(DEV.m1,MOD['3b'],'q4',4096);
  sec.querySelector('#e1').innerHTML=DG.bars([['8B FP16',a.need,DEV.m1.M,'var(--warn)',DG.fmtB(a.w)+' 放不下'],['8B Q4',b.need,DEV.m1.M,'var(--c3)',DG.fmtB(b.w)+' 很挤'],['3B Q4',c.need,DEV.m1.M,'var(--c1)',DG.fmtB(c.w)+' 宽松']])+DG.stats([['内存总量','8 GB 统一内存'],['GPU 默认能用','约 70%'],['内存带宽','约 68 GB/s'],['8B Q4 估算','约 '+b.tps.toFixed(0)+' token/s']]);
 }},
why:{title:'本地推理的两笔账：放不放得下，读得多快',
 lead:'Apple 芯片用统一内存（Unified Memory），CPU 和 GPU 共用一块内存，默认 GPU 大约能用其中七成。decode 和 F5 讲的一样卡在带宽上：每出一个 token 要把全部权重读一遍，所以速度 ≈ 内存带宽 × 效率 ÷ 权重字节数。量化（Quantization）把每个参数从 16 bit 压到 4 bit，同时解决了两笔账。',
 rows:[['M1（8 GB）','约 68 GB/s','1B–3B（4-bit），8B 4-bit 勉强'],['M1 Pro（16 GB）','约 200 GB/s','8B 4-bit 流畅'],['M1 Max（32 GB）','约 400 GB/s','14B–32B 4-bit'],['M4 Max（128 GB）','约 546 GB/s','70B 4-bit'],['RTX 4090（24 GB）','约 1 TB/s','8B–14B，32B 4-bit 勉强'],['H100（80 GB）','约 3.35 TB/s','数据中心卡，作为对照']],
 head:['设备','内存带宽','适合的模型（估算）'],
 note:'小模型（SLM，Small Language Model）和边缘推理（Edge Inference）的核心也是这两笔账：手机、笔记本的内存和带宽都比数据中心小一两个数量级，所以要用更小的模型和更低的精度。带宽数字来自厂商公开规格，是理论峰值。'},
fix:{title:'本地实验台：选设备、模型和精度',
 lead:'调一调，看看哪个组合放得下、出字多快。Prefill 速度按算力粗估，只用来比较量级。',
 html:`<div class="card"><p class="small mute">设备</p><div class="seg" id="sd"></div><p class="small mute" style="margin-top:10px">模型大小</p><div class="seg" id="smd"></div><p class="small mute" style="margin-top:10px">精度</p><div class="seg" id="sq"></div><div id="sc" style="margin-top:10px"></div></div>
 <div class="card" style="margin-top:12px"><div id="so"></div><div id="sb"></div><div id="sg"></div></div>`,
 init(sec,DG){
  let d='m1',m='8b',q='f16',ctx=4096;
  const gl=DG.goal(sec.querySelector('#sg'),'s1','在 M1 · 8 GB 上，找一个至少 3B、放得下、而且每秒能出 20 个以上 token 的组合。提示：KV 缓存每一步也要读，上下文也算在账里。');
  const paint=()=>{
   const r=est(DEV[d],MOD[m],q,ctx);
   sec.querySelector('#so').innerHTML=DG.stats([['权重',DG.fmtB(r.w)],['KV 缓存',DG.fmtB(r.kv)],['可用内存',DG.fmtB(r.use)],['放得下吗',r.fit?'放得下':'放不下，会用 swap 或直接报错'],['decode 速度',r.fit?'约 '+r.tps.toFixed(r.tps<10?1:0)+' token/s':'远低于估算，可能卡死'],['prefill 速度','约 '+(r.pre>=1000?(r.pre/1000).toFixed(1)+'k':r.pre.toFixed(0))+' token/s']]);
   sec.querySelector('#sb').innerHTML=DG.bars([['内存占用',r.need,r.use,r.fit?'var(--c1)':'var(--warn)',(r.need/r.use*100).toFixed(0)+'%']]);
   if(d==='m1'&&MOD[m].P>=3e9&&r.fit&&r.tps>=20)gl.hit();
  };
  DG.seg(sec.querySelector('#sd'),Object.entries(DEV).map(([k,v])=>[k,v.n]),d,v=>{d=v;paint()});
  DG.seg(sec.querySelector('#smd'),Object.entries(MOD).map(([k,v])=>[k,v.n]),m,v=>{m=v;paint()});
  DG.seg(sec.querySelector('#sq'),Object.entries(Q).map(([k,v])=>[k,v[0]]),q,v=>{q=v;paint()});
  DG.sliders(sec.querySelector('#sc'),[{k:'x',l:'上下文长度',min:512,max:32768,v:4096,log:1,step:256,u:' token'}],v=>{ctx=v.x;paint()});
  paint();
 },
 note:'估算方法：权重 = 参数量 × 每参数位数 ÷ 8（Q4 按约 4.8 bit、Q8 按约 8.5 bit，含量化的额外开销）；KV 按 BF16 和同尺寸开源模型的形状估算；Mac 按 70% 内存可用，decode 效率按带宽的 70%。实际速度要用下面的命令自己测。'},
city:{title:'本地工具和 vLLM、SGLang 有什么不同',
 lead:'本地推理工具为单个用户、小内存设备优化；vLLM 和 SGLang 为很多用户同时访问的数据中心 GPU 优化。两边用的道理一样（量化、KV 缓存、带宽受限），取舍不同。',
 rows:[['主要场景','笔记本、台式机、手机，一个人用','数据中心 GPU，很多请求一起跑'],['常见工具','llama.cpp、MLX（mlx-lm）、Ollama','vLLM、SGLang'],['量化格式','GGUF 的 Q4_K_M、Q8_0 等；MLX 的 4-bit','AWQ、GPTQ、FP8 等（F16）'],['批处理','以单请求为主','连续批处理（F7），一次跑几十上百个请求'],['在 Mac 上','Metal 和统一内存，开箱即用','vLLM 有实验性的 CPU 后端；两者都主要面向 NVIDIA、AMD 等 GPU']],
 head:['','本地推理工具','vLLM / SGLang'],
 note:'帖子作者的做法是：先在 M1 MacBook 上跑小模型、做基准测试，建立「放不放得下、多快」的直觉，再回到服务端。'},
trial:{title:'四道情景题',
 html:`<p class="mute">在自己的 Mac 上测一下，和第 3 幕的估算对比。任选一个工具。</p><div class="cmd"><pre># Ollama：--verbose 会打印 eval rate（每秒 token 数）
ollama run llama3.2:3b --verbose

# MLX：会打印 tokens-per-sec
pip install mlx-lm
mlx_lm.generate --model mlx-community/Llama-3.2-3B-Instruct-4bit --prompt "讲一个关于 GPU 的笑话" --max-tokens 200

# llama.cpp：对一个 GGUF 文件跑标准基准
llama-bench -m ./Llama-3.2-3B-Instruct-Q4_K_M.gguf</pre></div>`,
 quiz:[
  {q:'在本地跑模型 decode，速度主要由什么决定？',opts:['CPU 核数','内存带宽和权重字节数','硬盘大小','屏幕分辨率'],a:1,why:'每出一个 token 都要把权重读一遍，带宽 ÷ 权重字节 ≈ 每秒 token 数。',hint:'回想 F5 的屋顶线。'},
  {q:'同一个 8B 模型，从 FP16 换成 4-bit 量化，decode 速度大约会怎样？',opts:['变慢','快 3 倍左右','不变','快 100 倍'],a:1,why:'权重字节从 16 bit 变成约 4.8 bit，读的数据少了 3 倍多。',hint:'在第 3 幕切换精度。'},
  {q:'模型比可用内存还大，会发生什么？',opts:['自动变小','开始用硬盘交换，速度暴跌甚至卡死','速度更快','没有影响'],a:1,why:'硬盘比内存慢几个数量级，每步都要换进换出。',hint:'第 1 幕。'},
  {q:'为什么 vLLM 的连续批处理在笔记本上用处不大？',opts:['笔记本不支持矩阵乘','本地通常只有一个用户，没有很多请求可以拼批','因为 Mac 没有内存','因为本地模型没有 KV 缓存'],a:1,why:'批处理的价值在于很多请求共享一次权重读取，单用户场景下这点收益很小。',hint:'看第 4 幕的表。'}
 ]}
});
};
})();
