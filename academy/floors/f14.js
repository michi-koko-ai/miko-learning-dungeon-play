/* F14 注意力 Kernel */
(function(){
window.DG.floors.f14=function(root,DG){
DG.page(root,{id:'f14',
enc:{title:'一层注意力，中间结果比整个模型还大',
 lead:'教科书写法：先算 S = QKᵀ，再对每一行做 softmax 得到 P，最后算 O = PV。S 和 P 都是 N × N 的矩阵（N 是序列长度），要先写进显存、再读回来。拖动长度看看它们有多大。',
 html:`<div class="card"><div id="nSl"></div><div id="nStat"></div><p class="note">按 Llama-3-8B 的一层（32 个注意力头）、BF16 计算。长上下文的 prefill 中，单是这两个中间矩阵就能吃掉几十 GB 显存和大量带宽。</p></div>`,
 init(sec,DG){const sl=DG.sliders(sec.querySelector('#nSl'),[{k:'n',l:'序列长度 N',min:512,max:131072,v:8192,log:1,u:' token'}],upd);
  function upd(){const n=sl.vals.n,h=32,d=128,S=n*n*h*2,qkvo=4*n*d*h*2;sec.querySelector('#nStat').innerHTML=DG.stats([['S 矩阵（一层）',DG.fmtB(S)],['Q、K、V、O 合计',DG.fmtB(qkvo)],['S 是 QKVO 的',(S/qkvo).toFixed(0)+' 倍'],['N 翻倍，S 变成','4 倍']])}
  upd();}},
why:{title:'瓶颈不在算，在于来回搬',
 lead:'GPU 有两层存储：每个 SM 里有一小块很快的片上 SRAM（H100 每个 SM 约 228 KB，总共约 30 MB 左右），外面是容量大但慢得多的 HBM 显存（80 GB，3.35 TB/s）。教科书写法把 S、P 各在 HBM 里写一次、读一次，而 softmax 这一步几乎没什么计算量。',
 html:`<div class="card"><svg class="diag" viewBox="0 0 640 220" role="img" aria-label="GPU 存储层级">
 <polygon points="320,20 400,80 240,80" fill="var(--warn)"/><text x="320" y="70" font-size="13" text-anchor="middle" fill="var(--onc)" font-weight="700">寄存器</text>
 <polygon points="240,84 400,84 470,140 170,140" fill="var(--c3)"/><text x="320" y="118" font-size="13" text-anchor="middle" fill="var(--onc)" font-weight="700">片上 SRAM：几十 MB，极快</text>
 <polygon points="170,144 470,144 560,206 80,206" fill="var(--line2)"/><text x="320" y="180" font-size="13" text-anchor="middle">HBM 显存：80 GB，3.35 TB/s</text>
 <text x="590" y="60" font-size="12" text-anchor="end" fill="var(--muted)">越往上越快、越小</text></svg>
 <div class="g2"><div class="card"><h3>教科书写法</h3><p>① 读 Q、K → 写 S<br>② 读 S → softmax → 写 P<br>③ 读 P、V → 写 O<br>S、P 在 HBM 里走了 4 趟。</p></div><div class="card"><h3>FlashAttention</h3><p>把 Q、K、V 切成小块搬进 SRAM，在片上算完一块的 S、softmax、乘 V，直接累加到输出。S 和 P 从不写回 HBM。</p></div></div></div>`},
fix:{title:'分块 + 在线 softmax：边读边算，不存整行',
 lead:'难点是 softmax 需要整行的最大值和总和，而分块时一次只看得到一部分。FlashAttention 用<b>在线 softmax</b>：维护目前为止的最大值 m、指数和 l、加权累加 acc；来一块新数据，就用 e^(m旧−m新) 把旧的结果重新缩放，再加上新块。最后 acc ÷ l 和一次性算整行完全相等。',
 html:`<div class="card" id="osm"></div>
 <div class="card" style="margin-top:14px"><h3>显存读写量对比</h3><div id="ioSl"></div><div id="ioBars"></div><div id="ioStat"></div></div><div id="ioGoal"></div>
 <div class="g2" style="margin-top:14px"><div class="card"><h3>decode 时不一样</h3><p>decode 时每个请求只有 1 个 query，要和全部历史 KV 做注意力，瓶颈是读 KV（F5）。FlashDecoding 把长序列的 KV 切成多段并行读，再合并结果；FlashInfer 专门优化了分页 KV（任意页大小）、前缀共享和各种批形状。</p></div>
 <div class="card"><h3>MLA：从根上减少 KV</h3><p>DeepSeek 的多头潜在注意力（MLA）不存每个头的 K、V，而是每个 token 只存一个 512 维的压缩向量加 64 维的位置部分。DeepSeek-V3 每 token 的 KV 约 70 KB，若用普通多头注意力估算要大几十倍。代价是需要专门的 kernel（FlashMLA 等）。</p></div></div>`,
 init(sec,DG){
  const s=[2,1,4,3,0.5,5],v=[1,2,3,4,5,6],T=2;
  const steps=[];let m=-Infinity,l=0,acc=0;
  for(let i=0;i<s.length;i+=T){const bs=s.slice(i,i+T),bv=v.slice(i,i+T),mn=Math.max(m,...bs),sc=isFinite(m)?Math.exp(m-mn):0;
   const l2=l*sc+bs.reduce((a,x)=>a+Math.exp(x-mn),0),a2=acc*sc+bs.reduce((a,x,j)=>a+Math.exp(x-mn)*bv[j],0);
   steps.push({t:`读入第 ${i/T+1} 块：分数 [${bs.join(', ')}]`,d:`新最大值 m = ${mn}。旧的 l 和 acc 乘以 e^(${isFinite(m)?m:'−∞'} − ${mn}) = ${sc.toFixed(3)} 重新缩放，再加上这一块。现在 l = ${l2.toFixed(3)}，acc = ${a2.toFixed(3)}，当前输出 acc ÷ l = ${(a2/l2).toFixed(4)}。`,i,m:mn,l:l2,a:a2});m=mn;l=l2;acc=a2}
  const ex=s.map(x=>Math.exp(x-5)),z=ex.reduce((a,b)=>a+b,0),std=ex.reduce((a,e,j)=>a+e/z*v[j],0);
  steps.push({t:'和一次性计算比较',d:`一次性对整行做 softmax 再乘 V，结果是 ${std.toFixed(4)}；在线计算的结果是 ${(acc/l).toFixed(4)}。完全一样，但从来不需要把整行分数放在一起。`,i:6});
  DG.stepper(sec.querySelector('#osm'),steps,(k,st)=>`<div style="display:flex;gap:6px;flex-wrap:wrap">${s.map((x,j)=>`<div style="text-align:center;padding:6px 10px;border-radius:8px;border:2px solid ${j>=st.i&&j<st.i+T?'var(--warn)':j<st.i?'var(--line2)':'var(--line)'};background:${j<st.i+T&&st.i<6?'var(--tint)':'transparent'}"><div class="small mute">分数</div><b>${x}</b><div class="small mute">值 ${v[j]}</div></div>`).join('')}</div>`);
  const goal=DG.goal(sec.querySelector('#ioGoal'),'f14','找到一个序列长度，让 FlashAttention 的显存读写量比教科书写法少 10 倍以上。');
  const sl=DG.sliders(sec.querySelector('#ioSl'),[{k:'n',l:'序列长度',min:256,max:131072,v:4096,log:1}],upd);
  function upd(){const n=sl.vals.n,d=128,h=32,M=100000,B=2;               // M：SRAM 能放下的元素数（示意）
   const naive=(4*n*d+4*n*n)*h*B,flash=(4*n*d+n*n*d*d/M)*h*B,bw=3.35e12;
   sec.querySelector('#ioBars').innerHTML=DG.bars([['教科书写法',naive,naive,'var(--warn)',DG.fmtB(naive)],['FlashAttention',flash,naive,'var(--c1)',DG.fmtB(flash)]]);
   sec.querySelector('#ioStat').innerHTML=DG.stats([['少搬',(naive/flash).toFixed(1)+' 倍'],['教科书写法搬运耗时',DG.fmtT(naive/bw)],['FlashAttention 搬运耗时',DG.fmtT(flash/bw)],['每层、32 个头','BF16']]);
   if(naive/flash>=10)goal.hit();}
  upd();
 }},
city:{title:'可插拔的注意力后端',
 lead:'两家都把注意力做成可替换的「后端」，按 GPU 型号、模型结构（普通注意力还是 MLA）、KV 数据类型自动选择，也可以手动指定。SGLang 长期默认用 FlashInfer（它的作者团队有交集），vLLM 在很多 GPU 上默认用 FlashAttention。',
 rows:[
  ['指定方式','启动参数 <code>--attention-backend</code>（旧版用环境变量 <code>VLLM_ATTENTION_BACKEND</code>）','<code>--attention-backend</code>'],
  ['常见后端','FLASH_ATTN、FLASHINFER、TRITON_ATTN、FLASHMLA、CUTLASS_MLA 等','flashinfer、fa3、triton、flashmla、cutlass_mla、trtllm_mla 等'],
  ['分页 KV','按块表读，块大小受后端限制','FlashInfer 支持页大小 1'],
  ['MLA','FlashMLA、CUTLASS MLA 等专门后端','FlashMLA、CUTLASS MLA、TRT-LLM MLA 等'],
  ['源码','<code>vllm/v1/attention/backends/</code>','<code>python/sglang/srt/layers/attention/</code>']
 ],
 note:'后端名称和默认值随版本、GPU 变化很快，以启动日志里实际选中的后端为准。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'FlashAttention 让注意力变快的主要原因是？',opts:['减少了乘法次数','不再把 N×N 的中间矩阵写回显存，大幅减少 HBM 读写','用了更低的精度','跳过了 softmax'],a:1,why:'计算量没变，搬运量大幅下降。注意力的瓶颈在显存读写。',hint:'回想第 2 幕的存储层级。'},
  {q:'在线 softmax 每读入一块，为什么要把之前的结果乘以 e^(m旧 − m新)？',opts:['为了加速','最大值变了，之前按旧最大值算的指数要换成新基准才能相加','为了量化','这一步可以省略'],a:1,why:'softmax 减去最大值是为了数值稳定，基准变了就要重新缩放，结果和一次性计算完全一致。',hint:'看第 3 幕的分步演示。'},
  {q:'decode 阶段的注意力，主要瓶颈是什么？',opts:['N×N 矩阵太大','读取全部历史 KV 的显存带宽','softmax 的计算','采样'],a:1,why:'decode 只有 1 个 query，没有大中间矩阵，但要把所有历史 K、V 读一遍。',hint:'F2、F5。'},
  {q:'kernel 越来越快之后，小模型 decode 一步只要几毫秒。新的瓶颈可能在哪？',opts:['更大的显存','CPU 下发几百个 kernel 的开销和调度时间，GPU 在等 CPU','网络','磁盘'],a:1,why:'这一层的副作用：GPU 快到要等 CPU 了，下一层用 CUDA Graph 和重叠调度解决。',hint:'看副作用。'}
 ],
 lab:{p:'换不同的注意力后端跑同样的压测，对比 TTFT 和 TPOT；在启动日志里确认实际用的是哪个后端。',
  v:'vllm serve meta-llama/Llama-3.1-8B-Instruct --attention-backend FLASHINFER\nvllm serve meta-llama/Llama-3.1-8B-Instruct --attention-backend FLASH_ATTN',
  s:'python -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct --attention-backend flashinfer\npython -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct --attention-backend fa3',
  note:'如果你的 vLLM 版本还不支持 --attention-backend，用环境变量 VLLM_ATTENTION_BACKEND。fa3 需要 Hopper 架构 GPU。'}}
});
};
})();
