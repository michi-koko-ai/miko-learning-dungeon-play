/* P2 Transformer 解剖 */
(function(){
window.DG.floors.p2=function(root,DG){
const M={
 l2:{n:'Llama-2-7B',P:6.7e9,L:32,d:4096,nh:32,kvh:32,hd:128,nat:'MHA'},
 l3:{n:'Llama-3-8B',P:8.0e9,L:32,d:4096,nh:32,kvh:8,hd:128,nat:'GQA'},
 q7:{n:'Qwen2.5-7B',P:7.6e9,L:28,d:3584,nh:28,kvh:4,hd:128,nat:'GQA'},
 l70:{n:'Llama-3-70B',P:70.6e9,L:80,d:8192,nh:64,kvh:8,hd:128,nat:'GQA'}
};
const WIN=4096;
const kvTok=(m,a,b)=>a==='MHA'?2*m.L*m.nh*m.hd*b:a==='GQA'?2*m.L*m.kvh*m.hd*b:a==='MQA'?2*m.L*m.hd*b:a==='MLA'?m.L*(512+64)*b:2*m.L*m.kvh*m.hd*b;
DG.page(root,{id:'p2',
enc:{title:'参数差不多，KV 缓存却差了 4 倍',
 lead:'Llama-2-7B 和 Llama-3-8B 都是 32 层、隐藏维度 4096。按两者的注意力头形状推算，8,192 个词元的 BF16 缓存分别占 4 GiB 和 1 GiB。这里仅比较理论用量，原版 Llama 2 的训练上下文只有 4,096 个词元。',
 html:`<div class="card"><div id="cmp"></div><p class="note">Llama-2-7B 用多头注意力（MHA），32 个查询头各有自己的 K 和 V；Llama-3-8B 用分组查询注意力（GQA），32 个查询头共享 8 组 K 和 V。</p></div>`,
 init(sec,DG){
  const a=kvTok(M.l2,'MHA',2),b=kvTok(M.l3,'GQA',2);
  sec.querySelector('#cmp').innerHTML=DG.bars([['Llama-2-7B',a*8192,a*8192,'var(--warn)',DG.fmtB(a*8192)],['Llama-3-8B',b*8192,a*8192,'var(--c1)',DG.fmtB(b*8192)]])+DG.stats([['每 token KV（2-7B）',DG.fmtB(a)],['每 token KV（3-8B）',DG.fmtB(b)],['上下文','8192 token'],['精度','BF16（2 字节）']]);
 }},
why:{title:'一个 Transformer 块里有什么',
 lead:'模型就是同一种块叠 L 层。每个块先做注意力（Attention），再做前馈网络（FFN），中间有层归一化（RMSNorm）和残差连接（Residual）。点「下一步」看一个 token 怎样走完一层。',
 html:`<div class="card" id="blk"></div>`,
 init(sec,DG){
  const B=[['嵌入','Embedding'],['归一化','RMSNorm'],['QKV 投影','QKV Proj'],['注意力','Attention'],['输出投影 + 残差','O Proj + Residual'],['归一化','RMSNorm'],['前馈网络','FFN'],['残差','Residual'],['LM head + softmax','LM Head']];
  const S=[
   {t:'嵌入：token id 查表变成向量',d:'词表 × 隐藏维度的大表。8B 模型的隐藏维度 d = 4096。'},
   {t:'RMSNorm：把向量缩放到稳定的范围',d:'计算量很小，但每层都有两次。'},
   {t:'QKV 投影：算出查询 Q、键 K、值 V',d:'三个矩阵乘。K 和 V 要写进 KV 缓存，以后每一步 decode 都要读。KV 头越少，缓存越小。'},
   {t:'注意力：Q 对自己和过去的 K 打分，经缩放和 softmax 后加权汇总 V',d:'这一步的计算量和读取量随上下文长度增长，是长上下文变慢的根源（F14 讲怎么加速）。'},
   {t:'输出投影 + 残差',d:'把注意力的结果投影回 d 维，加回原来的输入。残差让信息能直通深层。'},
   {t:'第二次 RMSNorm',d:'为前馈网络做准备。'},
   {t:'前馈网络 FFN（门控 + 上投影 + 下投影）',d:'参数量最大的部分，约占每层的 2/3。MoE 模型把这里换成很多个专家（F19）。'},
   {t:'残差：加回去，进入下一层',d:'同样的块重复 L 次：8B 是 32 层，70B 是 80 层。'},
   {t:'最后：LM head 输出 logits，softmax 得到概率，按策略选 token',d:'回到 P1 学的采样。生成下一个 token 时，再把它送回第一步。'}
  ];
  DG.stepper(sec.querySelector('#blk'),S,i=>`<svg class="diag" viewBox="0 0 640 120" role="img" aria-label="Transformer 块的流程">${B.map((b,k)=>{const x=8+k*70;return `<g><rect x="${x}" y="22" width="64" height="62" rx="8" fill="${k===i?'var(--accent)':'var(--tint)'}" stroke="${k===i?'var(--c3)':(k>=2&&k<=4?'var(--c2)':k===6?'var(--line2)':'var(--muted)')}" stroke-width="${k===i?3:1.5}"/><text x="${x+32}" y="50" font-size="11" text-anchor="middle">${b[0].length>5?b[0].slice(0,5):b[0]}</text><text x="${x+32}" y="68" font-size="9" text-anchor="middle" fill="var(--muted)">${b[1].length>11?b[1].slice(0,10)+'…':b[1]}</text></g>`}).join('')}<text x="148" y="104" font-size="11" fill="var(--c2)">注意力部分</text><text x="428" y="104" font-size="11" fill="var(--line2)">前馈部分</text><text x="80" y="14" font-size="11" fill="var(--muted)">第 2 到第 8 格重复 L 层</text></svg>`);
 },
 rows:[['多头 MHA','每个查询头一组 K/V','2·L·头数·头维度·字节','Llama-2-7B'],['多查询 MQA','所有头共享 1 组 K/V','2·L·1·头维度·字节','早期 PaLM、Falcon'],['分组查询 GQA','几个头共享一组 K/V','2·L·KV 头数·头维度·字节','Llama-3、Qwen2.5'],['多头潜在 MLA','K/V 压成一个低维潜在向量','约 L·(512+64)·字节','DeepSeek-V2/V3'],['滑动窗口 SWA','只看最近 W 个 token','同上，但 token 数封顶为 W','Mistral-7B、Gemma 的部分层']],
 head:['注意力变体','做法','每 token KV 字节','代表模型'],
 note:'每个 token 的计算量约 2 × 参数量（P1）。KV 缓存则是另一笔账：它不看参数量，只看层数、KV 头数、头维度、精度和上下文长度。'},
fix:{title:'形状透视镜：换注意力、换精度，看 KV 能不能放下',
 lead:'选一个模型，再假设它换成另一种注意力，看一张 80 GB 显卡（按 90% 可用）能同时放下多少个请求。权重按 BF16 计算。',
 html:`<div class="card"><p class="small mute">模型</p><div class="seg" id="sm"></div><p class="small mute" style="margin-top:10px">注意力</p><div class="seg" id="sa"></div><p class="small mute" style="margin-top:10px">KV 精度</p><div class="seg" id="sb"></div><div id="ss" style="margin-top:10px"></div></div>
 <div class="card" style="margin-top:12px"><div id="so"></div><div id="sbar"></div><div id="sgoal"></div></div>`,
 init(sec,DG){
  let mk='l3',at='MHA',by='2';
  const gl=DG.goal(sec.querySelector('#sgoal'),'p2','假设沿用 Llama-3-8B 的结构并扩展上下文，在一张 80 GB 卡上同时放下 32 个 16K 上下文的请求。只能改注意力方式和 KV 精度，找出至少一种组合。');
  let sv={c:32,x:16384};
  const paint=()=>{
   const m=M[mk],b=+by,w=m.P*2,cap=80e9*0.9,kt=kvTok(m,at,b),tok=at==='SWA'?Math.min(sv.x,WIN):sv.x;
   const per=kt*tok,tot=per*sv.c,left=cap-w,fit=left>0?Math.floor(left/per):0;
   sec.querySelector('#so').innerHTML=DG.stats([['权重显存',DG.fmtB(w)],['每 token KV',DG.fmtB(kt)],['每个请求的 KV',DG.fmtB(per)],['全部请求的 KV',DG.fmtB(tot)],['剩余给 KV 的显存',left>0?DG.fmtB(left):'权重都放不下'],['最多能放的请求',left>0?fit+' 个':'需要多卡（F18）'],['每 token 计算量','≈ '+(2*m.P/1e9).toFixed(0)+' GFLOPs'],['原生注意力',m.nat]]);
   sec.querySelector('#sbar').innerHTML=DG.bars([['权重',w,80e9,'var(--line2)',DG.fmtB(w)],['KV',tot,80e9,tot<=left?'var(--c1)':'var(--warn)',tot<=left?'放得下':'放不下']]);
   if(mk==='l3'&&sv.c>=32&&sv.x>=16384&&left>0&&tot<=left)gl.hit();
  };
  DG.seg(sec.querySelector('#sm'),Object.entries(M).map(([k,v])=>[k,v.n]),mk,v=>{mk=v;paint()});
  DG.seg(sec.querySelector('#sa'),[['MHA','多头 MHA'],['GQA','分组查询 GQA'],['MQA','多查询 MQA'],['MLA','多头潜在 MLA'],['SWA','滑动窗口 SWA']],at,v=>{at=v;paint()});
  DG.seg(sec.querySelector('#sb'),[['2','BF16'],['1','FP8']],by,v=>{by=v;paint()});
  DG.sliders(sec.querySelector('#ss'),[{k:'c',l:'并发请求数',min:1,max:256,v:32,log:1},{k:'x',l:'每个请求的上下文',min:1024,max:131072,v:16384,log:1,step:1024,u:' token'}],v=>{sv=v;paint()});
  paint();
 },
 note:'这里的「假设换成 MLA / MQA / SWA」是教学估算：真实模型换注意力要重新训练，质量也会变。MLA 按 DeepSeek 的 512 维潜在向量加 64 维位置编码估算；SWA 按窗口 4096 估算，没有计算混合层。'},
city:{title:'模型形状在两个引擎里怎么用',
 lead:'引擎启动时读模型的 config.json，按层数、KV 头数和头维度算出每个 token 的 KV 字节，再用剩下的显存决定 KV 缓存能放多少 token。',
 rows:[['读形状','<code>num_hidden_layers</code>、<code>num_key_value_heads</code>、<code>head_dim</code> 等字段','同左'],['启动日志','打印 GPU KV cache size（多少 token）','打印 max_total_num_tokens'],['控制显存比例','<code>--gpu-memory-utilization</code>','<code>--mem-fraction-static</code>'],['KV 用 FP8','<code>--kv-cache-dtype fp8</code>','<code>--kv-cache-dtype fp8_e5m2</code> 等'],['MLA 模型','支持 DeepSeek 系列的 MLA','支持 DeepSeek 系列的 MLA，有专门优化'],['滑动窗口模型','支持，较新版本会给窗口层少分配 KV','支持']],
 note:'参数名以你所用版本的 --help 为准。下一步去 F1 看一个请求怎样走过这些层，去 F3 看 KV 缓存为什么能省计算。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'Llama-3-8B 有 32 层、8 个 KV 头、头维度 128，BF16 下每个 token 的 KV 是多少？',opts:['32 KiB','128 KiB','512 KiB','16 MiB'],a:1,why:'2 × 32 × 8 × 128 × 2 字节 = 131,072 字节 = 128 KiB，约 131 KB。',hint:'2 · L · KV 头数 · 头维度 · 字节。'},
  {q:'把 MHA 换成 GQA（32 个查询头、8 组 KV），KV 缓存会怎样？',opts:['不变','变成 1/4','变成 4 倍','变成 1/32'],a:1,why:'KV 只跟 KV 头数有关，32 → 8 就是 1/4。',hint:'第 2 幕的表。'},
  {q:'一个 token 的前向传播里，参数量最多的是哪部分？',opts:['RMSNorm','前馈网络 FFN','softmax','嵌入层'],a:1,why:'FFN 约占每层参数的 2/3，这也是 MoE 要换掉的部分。',hint:'第 2 幕第 7 步。'},
  {q:'滑动窗口注意力（SWA）窗口为 4096，上下文从 8K 涨到 64K，每个请求的 KV 会怎样（只看窗口层）？',opts:['涨 8 倍','基本不变，封顶在 4096 个 token','变成 0','涨 64 倍'],a:1,why:'窗口层只保留最近 W 个 token 的 K 和 V。',hint:'在第 3 幕选 SWA，再把上下文调大。'}
 ],
 lab:{p:'不用 GPU，读一个模型的 config.json，手算每个 token 的 KV 字节，再启动引擎对照日志里的 KV 容量。',
  v:'python -c "\nfrom transformers import AutoConfig\nc = AutoConfig.from_pretrained(\'Qwen/Qwen2.5-7B-Instruct\')\nhd = c.hidden_size // c.num_attention_heads\nprint(2 * c.num_hidden_layers * c.num_key_value_heads * hd * 2, \'bytes/token\')\n"\n\nvllm serve Qwen/Qwen2.5-7B-Instruct   # 看日志里的 KV cache 大小',
  s:'python -m sglang.launch_server --model-path Qwen/Qwen2.5-7B-Instruct\n# 看日志里的 max_total_num_tokens',
  note:'手算的结果乘以日志里的 token 数，应该接近你给 KV 留的显存。'}}
});
};
})();
