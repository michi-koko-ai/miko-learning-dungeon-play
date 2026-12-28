/* P3 GPU 入门 */
(function(){
window.DG.floors.p3=function(root,DG){
DG.page(root,{id:'p3',
enc:{title:'同样读 1 亿个数，换一种读法就慢了 8 倍',
 lead:'你在 H100 上写了两个 kernel，都把 1 亿个 float 加 1。第一个让相邻线程读相邻地址，第二个让每个线程隔 32 个数跳着读。算的东西完全一样，第二个却慢得多。原因不在算力，而在 GPU 怎样从显存搬数据。',
 html:`<div class="card"><div id="e1"></div><p class="note">数字是按带宽估算的教学近似：连续读接近满带宽，跨步读每次只用到搬来数据的一小部分。</p></div>`,
 init(sec,DG){
  const bytes=4e8*2,bw=3.35e12*0.9,t1=bytes/bw,t2=t1*8;
  sec.querySelector('#e1').innerHTML=DG.bars([['连续读',t1,t2,'var(--c1)',DG.fmtT(t1)],['跨步读',t2,t2,'var(--warn)',DG.fmtT(t2)]])+DG.stats([['数据量','1 亿个 float，读一遍写一遍'],['计算量','每个数加 1，可以忽略'],['瓶颈','显存带宽'],['差距来源','每次搬运的有效字节']]);
 }},
why:{title:'GPU 的三层结构：SM、线程束、显存层级',
 lead:'一张 H100 有 132 个流式多处理器（SM）。每个 SM 同时挂着很多线程束（Warp），每个线程束 32 个线程，按单指令多线程（SIMT）一起执行同一条指令。数据从远到近要经过显存（HBM）、L2 缓存、共享内存（Shared Memory）和寄存器（Register），越近越快、越小。',
 html:`<div class="card"><svg class="diag" viewBox="0 0 640 230" role="img" aria-label="GPU 存储层级示意图">
 <rect x="20" y="20" width="600" height="44" rx="8" fill="var(--tint)" stroke="var(--line2)"/><text x="320" y="47" font-size="14" text-anchor="middle">显存 HBM：80 GB，约 3.35 TB/s，延迟约几百个周期</text>
 <rect x="80" y="78" width="480" height="40" rx="8" fill="var(--accent)" stroke="var(--warn)"/><text x="320" y="103" font-size="14" text-anchor="middle">L2 缓存：约 50 MB，所有 SM 共享</text>
 ${[0,1,2].map(i=>`<g><rect x="${60+i*180}" y="132" width="160" height="86" rx="8" fill="var(--tint)" stroke="var(--c2)"/><text x="${140+i*180}" y="152" font-size="13" text-anchor="middle">SM ${i===2?'…×132':i+1}</text><rect x="${70+i*180}" y="160" width="140" height="22" rx="4" fill="var(--surface)" stroke="var(--c1)"/><text x="${140+i*180}" y="176" font-size="11" text-anchor="middle">共享内存 / L1 ≈ 228 KB</text><rect x="${70+i*180}" y="188" width="140" height="22" rx="4" fill="var(--surface)" stroke="var(--c3)"/><text x="${140+i*180}" y="204" font-size="11" text-anchor="middle">寄存器 256 KB · 最多 64 束</text></g>`).join('')}
 </svg></div>`,
 rows:[['寄存器','每个 SM 约 256 KB','约 1 个周期','每个线程私有'],['共享内存 / L1','每个 SM 最多约 228 KB','约几十个周期','同一个线程块共享，FlashAttention 靠它做分块'],['L2 缓存','约 50 MB','约两百个周期','全卡共享'],['显存 HBM','80 GB','约几百个周期','模型权重和 KV 缓存都在这里']],
 head:['层级','H100 上的大小','大约的延迟','用途'],
 note:'延迟是数量级上的近似，不同测法差别很大。要点只有一个：搬数据比算数据贵，GPU 的办法是让很多线程束轮流等数据（延迟隐藏），并把能复用的数据放在近处（分块 Tiling）。'},
fix:{title:'两个小游戏：合并访存和延迟隐藏',
 lead:'第一个游戏看一个线程束的 32 个线程怎样读显存：地址连续时，硬件把它们合并成很少几次 32 字节的事务（合并访存 Coalescing）。第二个游戏调每个线程用的寄存器数和每次访存之间的计算量，看 SM 能不能一直有活干。',
 html:`<div class="card"><h3>游戏 1：合并访存</h3><div class="seg" id="cp"></div><div id="cv" style="margin-top:10px"></div><div id="cs"></div></div>
 <div class="card" style="margin-top:12px"><h3>游戏 2：占用率和延迟隐藏</h3><div id="osl"></div><div id="ost"></div><div id="obar"></div><div id="ogoal"></div></div>`,
 init(sec,DG){
  const pat={c:['连续',i=>i],s2:['步长 2',i=>i*2],s8:['步长 8',i=>i*8],s32:['步长 32',i=>i*32],r:['随机',i=>(i*2654435761>>>0)%4096]};
  let cur='c';
  const paintC=()=>{
   const addr=Array.from({length:32},(_,i)=>pat[cur][1](i)*4);
   const sectors=[...new Set(addr.map(a=>Math.floor(a/32)))];
   const eff=128/(sectors.length*32);
   const maxA=Math.max(...addr)+4,span=Math.max(128,maxA);
   let s=`<svg class="diag" viewBox="0 0 640 140" role="img" aria-label="线程和内存事务的对应关系">`;
   addr.forEach((a,i)=>{const x=20+i*18.75;const mx=20+a/span*600;s+=`<rect x="${x}" y="10" width="14" height="22" rx="2" fill="var(--c2)"/><path d="M${x+7} 32 L${mx+2} 92" stroke="var(--c2)" stroke-width="1" opacity=".6"/>`});
   sectors.forEach(k=>{const x=20+k*32/span*600;s+=`<rect x="${x}" y="92" width="${Math.max(3,32/span*600)}" height="26" fill="var(--warn)" opacity=".55" stroke="var(--warn)"/>`});
   s+=`<text x="20" y="134" font-size="12" fill="var(--muted)">上：32 个线程　下：被搬来的 32 字节事务（红块）</text></svg>`;
   sec.querySelector('#cv').innerHTML=s;
   sec.querySelector('#cs').innerHTML=DG.stats([['需要的字节','128'],['事务次数',sectors.length],['实际搬运',sectors.length*32+' 字节'],['有效带宽占比',(eff*100).toFixed(0)+'%']]);
  };
  DG.seg(sec.querySelector('#cp'),Object.entries(pat).map(([k,v])=>[k,v[0]]),cur,v=>{cur=v;paintC()});paintC();
  const gl=DG.goal(sec.querySelector('#ogoal'),'p3','显存延迟不低于 500 个周期时，让 SM 的计算单元忙碌率达到 90% 以上。');
  const paintO=v=>{
   const maxW=Math.min(64,Math.floor(65536/(v.r*32)));
   const busy=Math.min(1,maxW*v.c/(v.c+v.l));
   sec.querySelector('#ost').innerHTML=DG.stats([['每个 SM 能挂的线程束',maxW+' / 64'],['占用率 Occupancy',(maxW/64*100).toFixed(0)+'%'],['计算单元忙碌率',(busy*100).toFixed(0)+'%'],['瓶颈',busy>=0.99?'算力':'在等数据']]);
   sec.querySelector('#obar').innerHTML=DG.bars([['忙碌率',busy,1,busy>=0.9?'var(--c1)':'var(--warn)',(busy*100).toFixed(0)+'%']]);
   if(busy>=0.9&&v.l>=500)gl.hit();
  };
  DG.sliders(sec.querySelector('#osl'),[{k:'r',l:'每个线程用的寄存器',min:32,max:255,v:128,step:8},{k:'c',l:'每次访存之间的计算周期',min:1,max:64,v:8},{k:'l',l:'显存延迟（周期）',min:200,max:800,v:600,step:50}],paintO);
  paintO({r:128,c:8,l:600});
 },
 note:'游戏 2 用的是最简单的模型：忙碌率 ≈ 线程束数 × 计算周期 ÷（计算周期 + 延迟），寄存器总量按每个 SM 65536 个 32 位寄存器算。真实 GPU 还受共享内存、线程块大小等限制，结果只用来建立直觉。'},
city:{title:'这些硬件知识在 vLLM 和 SGLang 里出现在哪',
 lead:'两个引擎自己很少手写 CUDA，大部分 kernel 来自 FlashAttention、FlashInfer、Triton 和厂商库。但每个优化都绕不开同两件事：少搬数据，让 SM 一直有活干。',
 rows:[['注意力 kernel','默认用 FlashAttention 一类后端，也能选 FlashInfer（F14）','大量用 FlashInfer 和 Triton kernel（F14）'],['减少 kernel 启动开销','CUDA Graph、torch.compile（F15）','CUDA Graph、重叠调度（F15）'],['少搬权重','量化让每个 token 读的字节变少（F16）','同左'],['看瓶颈','Nsight Systems、torch profiler','同左，另有 bench_one_batch'],['判断是算力受限还是带宽受限','F5 的屋顶线模型','同左']],
 note:'想系统补这一层，可以读帖子里推荐的 Before GPU Engineering（before-gpu-engineering.github.io）和 PMPP（Programming Massively Parallel Processors）。读完回到 F5 和 F14。'},
trial:{title:'四道情景题',
 html:`<p class="mute">不需要写 CUDA，用下面几行就能看到自己显卡的 SM 数和显存。</p><div class="cmd"><pre>nvidia-smi --query-gpu=name,memory.total,clocks.max.sm --format=csv
python -c "import torch; p=torch.cuda.get_device_properties(0); print(p.name, p.multi_processor_count, 'SMs', p.total_memory/1e9, 'GB')"</pre></div>`,
 quiz:[
  {q:'一个线程束（Warp）有多少个线程？',opts:['8','32','128','1024'],a:1,why:'NVIDIA GPU 上一个线程束是 32 个线程，按 SIMT 一起执行同一条指令。',hint:'第 2 幕开头。'},
  {q:'32 个线程读 32 个连续的 float，大约需要几次 32 字节的事务？',opts:['1 次','4 次','32 次','128 次'],a:1,why:'32 × 4 字节 = 128 字节 = 4 个 32 字节扇区，这就是合并访存。',hint:'在第 3 幕选「连续」。'},
  {q:'每个线程用的寄存器太多，会发生什么？',opts:['算得更快','每个 SM 能挂的线程束变少，等数据时没人顶上','显存变大','线程束变成 64 个线程'],a:1,why:'寄存器总量固定，每个线程占得多，能同时驻留的线程束就少，延迟藏不住。',hint:'在第 3 幕把寄存器拖到 255。'},
  {q:'FlashAttention 为什么快？',opts:['用了更多显存','把数据分块放进共享内存反复用，少读写显存','跳过了 softmax','降低了模型精度'],a:1,why:'它的核心就是分块（Tiling）加在线 softmax，减少对 HBM 的读写，F14 详细讲。',hint:'第 2 幕的表里，共享内存的用途。'}
 ]}
});
};
})();
