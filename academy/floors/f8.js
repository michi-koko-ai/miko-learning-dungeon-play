/* F8 PagedAttention */
(function(){
window.DG.floors.f8=function(root,DG){
const COL={A:'var(--warn)',B:'var(--c1)',C:'var(--c4)',D:'var(--line2)',E:'var(--c2)'};
function grid(cells,cols,label){const n=cells.length,cw=Math.min(40,640/cols),rows=Math.ceil(n/cols),W=cols*cw+8,H=rows*cw+8;
 let s=`<svg class="diag" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">`;
 cells.forEach((c,i)=>{const x=4+(i%cols)*cw,y=4+Math.floor(i/cols)*cw;
  s+=`<rect x="${x+1}" y="${y+1}" width="${cw-2}" height="${cw-2}" rx="4" fill="${c?c.col:'var(--tint)'}" opacity="${c&&c.res?.35:1}" stroke="${c&&c.res?c.col:'var(--line)'}" ${c&&c.res?'stroke-dasharray="3 2"':''}/>`;
  if(c&&c.t)s+=`<text x="${x+cw/2}" y="${y+cw/2+4}" font-size="${cw>30?12:10}" text-anchor="middle" fill="var(--onc)" font-weight="700">${c.t}</text>`});
 return s+'</svg>'}
DG.page(root,{id:'f8',
enc:{title:'按最大长度预留：大部分 KV 显存在发呆',
 lead:'早期的推理系统在请求进来时，就按「最多可能生成多少」把 KV 显存一次性划成一整段连续空间。可是请求最后实际用了多少，事先谁也不知道。拖动下面的滑块。',
 html:`<div class="card"><div id="pSl"></div><div id="pBars"></div><div id="pStat"></div>
 <p class="note">vLLM 论文（SOSP 2023）测量了当时的系统：KV Cache 里真正存着有效数据的只有 20% 到 38%。</p></div>`,
 init(sec,DG){
  const sl=DG.sliders(sec.querySelector('#pSl'),[{k:'m',l:'每个请求预留的最大长度',min:512,max:32768,v:4096,log:1,step:1,u:' token'},{k:'a',l:'每个请求实际长度（相同，按预留上限截断）',min:100,max:8000,v:900,log:1,u:' token'}],upd);
  function upd(){const v=sl.vals,a=Math.min(v.a,v.m),u=a/v.m;const kv=131072,pool=56e9;const nRes=Math.floor(pool/(v.m*kv)),nPage=Math.floor(pool/(Math.ceil(a/16)*16*kv));
   sec.querySelector('#pBars').innerHTML=DG.bars([['真正用上',u*100,100,'var(--c1)',(u*100).toFixed(0)+'%'],['预留但空着',(1-u)*100,100,'var(--warn)',((1-u)*100).toFixed(0)+'%']]);
   sec.querySelector('#pStat').innerHTML=DG.stats([['56 GB KV 池，按最大长度预留',nRes+' 个请求'],['按每块 16 个分配（实用 '+a+' 个）',nPage.toLocaleString()+' 个请求'],['差距',(nPage/Math.max(1,nRes)).toFixed(1)+' 倍'],['模型','8B（每 token 128 KiB）']]);}
  upd();
 }},
why:{title:'三种浪费：预留、碎片、重复',
 lead:'连续分配的问题不止「预留太多」。点「下一步」看一个 28 格的显存池怎么被搞乱。',
 html:`<div class="card" id="fragStep"></div>`,
 init(sec,DG){
  const N=28,mk=(spec)=>{const c=Array(N).fill(null);spec.forEach(([k,st,len,used])=>{for(let i=0;i<len;i++)c[st+i]={col:COL[k],t:i===0?k:'',res:i>=used}});return c};
  const steps=[
   {t:'A、B、C 各要一段连续空间，池尾还有 4 格',d:'每个请求按最大长度 8 格预留，实际只用了 3、2、4 格。虚线格是<b>内部碎片</b>：预留了但没用。',c:mk([['A',0,8,3],['B',8,8,2],['C',16,8,4]])},
   {t:'B 写完了，释放它的 8 格',d:'池子中间空出一段。',c:mk([['A',0,8,3],['C',16,8,4]])},
   {t:'D 要 10 格，放不下',d:'中间空 8 格，末尾空 4 格，合计 12 格，却没有连续 10 格的空段，D 进不来。这是<b>外部碎片</b>。',c:mk([['A',0,8,3],['C',16,8,4]]),warn:true},
   {t:'E 想并行采样两个回答',d:'同一个 prompt 要生成两个候选（n=2），这个连续分配示例为两个候选各存一份 prompt 的 KV。这是<b>重复存储</b>。',c:mk([['A',0,8,3],['E',8,4,4],['E',12,4,4],['C',16,8,4]])}
  ];
  DG.stepper(sec.querySelector('#fragStep'),steps,(i,s)=>grid(s.c,14,'显存池示意')+(s.warn?'<p class="warn">D：需要 10 格连续空间，申请失败。</p>':''));
 }},
fix:{title:'像操作系统一样分页：块表把逻辑位置映射到物理块',
 lead:'PagedAttention 把 KV Cache 切成固定大小的块（此例每块 16 个 token）。每个请求有一张<b>块表</b>，记录「第几个逻辑块放在哪个物理块」。块不需要连续，用到时才分配，最多浪费最后一块里没填满的几个位置。注意力 kernel 按块表去读 KV。',
 html:`<div class="g2"><div class="card"><div id="pgBtns" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" type="button" data-a="A">A 生成 8 个 token</button><button class="btn primary" type="button" data-a="B">B 生成 8 个 token</button><button class="btn" type="button" data-a="fork">A 分叉成两个候选</button><button class="btn" type="button" data-a="freeB">B 结束</button><button class="btn" type="button" data-a="reset">重来</button></div>
 <div id="phys" style="margin-top:12px"></div><p class="small mute">物理块池：每格一个块（这里每块 16 个 token），数字是引用计数</p></div>
 <div class="card"><div id="tables"></div><div id="pgLog" class="note"></div></div></div>
 <div class="card" style="margin-top:14px"><h3>块大小怎么选</h3><div id="bsSl"></div><div id="bsStat"></div></div><div id="pgGoal"></div>`,
 init(sec,DG){
  const NB=24,BS=16;let S;
  const goal=DG.goal(sec.querySelector('#pgGoal'),'f8','让 A 分叉出两个候选，再让其中一个继续生成，看到「写时复制」发生。');
  function reset(){S={free:[...Array(NB).keys()].sort((a,b)=>((a*7)%NB)-((b*7)%NB)),ref:Array(NB).fill(0),own:Array(NB).fill(null),seq:{A:{len:20,tab:[]},B:{len:40,tab:[]}},log:'A 已有 20 个 token，B 已有 40 个 token。'};
   ['A','B'].forEach(k=>{const s=S.seq[k];while(s.tab.length*BS<s.len)alloc(k)});}
  function alloc(k){const p=S.free.shift();if(p==null){S.log='物理块用完了：要么等别人结束，要么抢占（F11）。';return false}S.ref[p]=1;S.own[p]=k[0];S.seq[k].tab.push(p);return true}
  function grow(k,n){const s=S.seq[k];if(!s)return;let cow=false;
   for(let i=0;i<n;i++){const bi=Math.floor(s.len/BS);if(bi>=s.tab.length){if(!alloc(k))return}
    else{const p=s.tab[bi];if(S.ref[p]>1){const q=S.free.shift();if(q==null){S.log='没有空闲块可以做写时复制。';return}S.ref[p]--;S.ref[q]=1;S.own[q]=k[0];s.tab[bi]=q;cow=true}}
    s.len++}
   S.log=cow?`${k} 要往一个共享的块里写新 token：先复制一份再写（写时复制，copy-on-write），只复制这一块，其它共享块不动。`:`${k} 现在有 ${s.len} 个 token，占 ${s.tab.length} 个块，最后一块里还空 ${s.tab.length*BS-s.len} 个位置。`;
   if(cow)goal.hit();}
  function act(a){if(a==='reset')reset();
   else if(a==='fork'){if(S.seq["A'"]){S.log='已经分叉过了。';}else{const t=[...S.seq.A.tab];t.forEach(p=>S.ref[p]++);S.seq["A'"]={len:S.seq.A.len,tab:t};S.log="A' 和 A 共用全部 KV 块，只是引用计数 +1，没有复制任何数据。接着点「A 生成」或下面的「A' 生成」。"}}
   else if(a==='freeB'){const s=S.seq.B;if(!s){S.log='B 已经结束了。'}else{s.tab.forEach(p=>{if(--S.ref[p]===0){S.own[p]=null;S.free.push(p)}});delete S.seq.B;S.log='B 的块回到空闲池。它们不连续也没关系，任何请求都能用。'}}
   else if(a==="A'")grow("A'",8);else grow(a,8);paint()}
  function paint(){const cells=S.ref.map((r,i)=>r?{col:COL[S.own[i]]||'var(--muted)',t:String(r)}:null);
   sec.querySelector('#phys').innerHTML=grid(cells,8,'物理块池');
   sec.querySelector('#tables').innerHTML='<h3>块表</h3>'+Object.entries(S.seq).map(([k,s])=>`<p><b style="color:${COL[k[0]]}">${k}</b>（${s.len} token）：逻辑块 0..${s.tab.length-1} → 物理块 [${s.tab.join(', ')}]</p>`).join('')+(S.seq["A'"]?`<button class="btn" type="button" data-a="A'">A' 生成 8 个 token</button>`:'');
   sec.querySelector('#pgLog').textContent=S.log;
   sec.querySelectorAll('#tables [data-a]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.a)));}
  sec.querySelectorAll('#pgBtns [data-a]').forEach(b=>b.addEventListener('click',()=>act(b.dataset.a)));
  reset();paint();
  const sl=DG.sliders(sec.querySelector('#bsSl'),[{k:'b',l:'块大小',min:1,max:256,v:16,log:1,u:' token'},{k:'n',l:'并发请求数',min:1,max:1024,v:256,log:1}],v=>bs());
  function bs(){const v=sl.vals,waste=v.n*(v.b-1)/2*131072;sec.querySelector('#bsStat').innerHTML=DG.stats([['余数均匀时平均浪费',((v.b-1)/2).toFixed(1)+' token'],['全部请求浪费（8B）',DG.fmtB(waste)],['块表长度（8K 上下文）',Math.ceil(8192/v.b)+' 项'],['取舍','块越小越省显存，块表越长']])}
  bs();
 }},
city:{title:'对比两种分页配置，每块 16 个或每页 1 个 token',
 lead:'两家都用分页的思路管理 KV，但粒度和数据结构不同。以 SGLang 页大小为 1 的配置为例，配合 FlashInfer 的 kernel，相当于以 token 为单位分配，基本没有内部碎片，前缀匹配也能精确到每个 token（F10）。',
 rows:[
  ['分配粒度','<code>--block-size</code>，此例为 16','<code>--page-size</code>，此例为 1'],
  ['核心数据结构','<code>KVCacheManager</code> + <code>BlockPool</code>，每个块带引用计数和哈希（用于前缀缓存）','<code>ReqToTokenPool</code>（请求 → token 位置）+ <code>TokenToKVPool</code>（位置 → KV 数据），外加基数树'],
  ['显存池大小','<code>--gpu-memory-utilization</code> 减去权重和激活剩下的部分，启动时打印 KV cache size','<code>--mem-fraction-static</code> 决定，启动时打印 max_total_num_tokens'],
  ['共享与复制','块引用计数，前缀缓存和并行采样共享块','基数树节点共享，引用计数保护正在使用的节点'],
  ['源码','<code>vllm/v1/core/kv_cache_manager.py</code>、<code>block_pool.py</code>','<code>python/sglang/srt/mem_cache/memory_pool.py</code>']
 ],
 note:'不同的注意力后端对块大小有要求，例如某些 MLA 或 FP8 kernel 需要更大的块。参数以 --help 为准。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'PagedAttention 主要借鉴了操作系统的哪个机制？',opts:['进程调度','虚拟内存分页：逻辑页通过页表映射到物理页','文件系统日志','中断处理'],a:1,why:'块表就是页表，KV 块就是物理页，按需分配、可以不连续。',hint:'块表像什么？'},
  {q:'块大小从 16 改成 256，最可能出现什么情况？',opts:['显存浪费变少','每个请求最后一块平均浪费更多位置，长尾请求多时显存利用率下降','吞吐一定翻倍','前缀缓存命中更精确'],a:1,why:'长度除以块大小的余数均匀时，平均浪费 (块大小 − 1) ÷ 2 个 token，块越大浪费越多，前缀匹配也越粗。',hint:'看第 3 幕下方的计算器。'},
  {q:'同一个 prompt 并行采样 4 个回答，分页后 prompt 的 KV 占多少份？',opts:['4 份','1 份，共享；只有各自新写的块才分开（写时复制）','0 份','8 份'],a:1,why:'引用计数让多个序列共享同一批块，写的时候才复制那一块。',hint:'回想分叉之后引用计数的变化。'},
  {q:'分页解决了碎片，但系统提示词在每个请求里还是被重新算一遍。下一层要解决什么？',opts:['量化','让不同请求共享相同前缀的 KV：前缀缓存（F10）','投机解码','张量并行'],a:1,why:'既然块能共享，那么内容相同的前缀块就可以跨请求复用，这就是前缀缓存。',hint:'看这一层的副作用。'}
 ],
 lab:{p:'看启动日志里 KV Cache 的容量，再改一下块大小或显存比例，看容量怎么变。',
  v:'vllm serve meta-llama/Llama-3.1-8B-Instruct --block-size 16 2>&1 | grep -i "kv cache"\nvllm serve meta-llama/Llama-3.1-8B-Instruct --gpu-memory-utilization 0.7 2>&1 | grep -i "kv cache"',
  s:'python -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct 2>&1 | grep -i max_total_num_tokens\npython -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct \\\n  --mem-fraction-static 0.7 2>&1 | grep -i max_total_num_tokens',
  note:'日志的措辞会随版本变化，grep 不到就直接看启动输出。'}}
});
};
})();
