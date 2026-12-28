/* F1 一次请求的旅程 */
(function(){
window.DG.floors.f1=function(root,DG){
const {esc}=DG;
const COL=['var(--warn)','var(--c1)','var(--c4)','var(--line2)','var(--c2)','var(--c3)'];
function toyTok(t){
 const out=[];const re=/( ?[A-Za-z]+| ?\d{1,3}|[一-鿿]{1,2}|\s+|[^\sA-Za-z\d一-鿿])/gu;let m;
 while((m=re.exec(t)))out.push(m[0]);return out;
}
const hash=s=>{let h=7;for(const c of s)h=(h*31+c.codePointAt(0))%128000;return h};
const STAGES=[['client','客户端'],['api','API 服务'],['tok','分词器'],['sched','调度器'],['fwd','模型前向'],['samp','采样器'],['detok','反分词'],['out','流式返回']];
DG.page(root,{id:'f1',
enc:{title:'模型不认识「字」，只认识 token 编号',
 lead:'你发给模型的每句话，都会先被切成一串 token，每个 token 对应词表里的一个整数编号。模型读的、写的都是这些编号。在下面输入任意文字，看它被切成什么样。',
 html:`<div class="card"><label for="tokIn" class="small mute">输入文字</label>
 <textarea id="tokIn" rows="3" style="width:100%;font:16px/1.5 inherit;background:var(--tint);color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:10px;margin-top:6px">帮我用 Python 写一个 LRU cache，容量是 1024。</textarea>
 <div id="tokOut" class="nobi" style="margin-top:12px;line-height:2.2"></div><div id="tokStat"></div>
 <p class="note">这是一个示意用的玩具分词器。真实模型用 BPE 一类算法从语料里学出词表（Llama 3 约 12.8 万个 token），同一段中英文用不同词表切分，数量可能不同。估算费用时请用目标模型的分词器，并计入对话模板和特殊词元。</p></div>`,
 init(sec){
  const inp=sec.querySelector('#tokIn'),out=sec.querySelector('#tokOut'),stat=sec.querySelector('#tokStat');
  const upd=()=>{const t=toyTok(inp.value);out.innerHTML=t.map((x,i)=>`<span title="编号 ${hash(x)}" style="background:${COL[i%6]};color:var(--onc);border-radius:5px;padding:3px 4px;margin:0 2px;white-space:pre-wrap">${esc(x)}</span>`).join('');
   stat.innerHTML=DG.stats([['字符数',[...inp.value].length],['token 数',t.length],['前 4 个编号',t.slice(0,4).map(hash).join(', ')],['计费和上下文按','token 算']]);};
  inp.addEventListener('input',upd);upd();
 }},
why:{title:'一次请求要走完 8 站，中间那 3 站会循环几百次',
 lead:'以普通自回归解码为例，每个请求一次前向往后猜 1 个 token。猜出来的 token 接到输入末尾，再做下一次前向，直到遇到结束符或达到长度上限。这个循环叫<b>自回归生成</b>。点「下一步」跟着一个请求走一遍。',
 html:`<div class="card" id="journey"></div>`,
 init(sec,DG){
  const steps=[
   {t:'① 客户端发请求',d:'例如调用 OpenAI 兼容的 <code>/v1/chat/completions</code>，带上 messages、temperature、max_tokens 等参数。',k:'client'},
   {t:'② API 服务接收',d:'HTTP 服务解析请求，套上模型的对话模板（chat template），把多轮消息拼成一段文本。',k:'api'},
   {t:'③ 分词',d:'文本被切成 token 编号，例如 2000 个 token。这一步在 CPU 上做。',k:'tok'},
   {t:'④ 调度器排队',d:'请求进入等待队列。调度器决定这一步让哪些请求上 GPU、各算多少 token。F7 到 F11 全在讲它。',k:'sched'},
   {t:'⑤ 模型前向',d:'GPU 跑一遍所有层，输出词表上每个 token 的分数（logits），Llama 3 是 12.8 万个分数。',k:'fwd'},
   {t:'⑥ 采样',d:'按 temperature、top-p、top-k 等规则从分数里挑 1 个 token。',k:'samp'},
   {t:'↺ 回到调度器',d:'挑出的 token 接到序列末尾，请求回到调度器等下一步。没遇到结束符就一直循环。',k:'sched',loop:true},
   {t:'⑦ 反分词',d:'把新 token 编号转回文字。中文一个字可能被拆成几个字节级 token，所以要攒够才能输出完整字符。',k:'detok'},
   {t:'⑧ 流式返回',d:'通过 SSE 一段一段推给客户端，用户看到字一个个蹦出来。',k:'out'}
  ];
  DG.stepper(sec.querySelector('#journey'),steps,(i,s)=>{
   const W=760,bw=84,gap=(W-8*bw)/7;
   let g=`<svg class="diag" viewBox="0 0 ${W} 150" role="img" aria-label="请求经过的 8 个阶段">`;
   STAGES.forEach(([k,n],j)=>{const x=j*(bw+gap),on=k===s.k;
    g+=`<rect x="${x}" y="30" width="${bw}" height="56" rx="10" fill="${on?'var(--warn)':'var(--tint)'}" stroke="${on?'var(--c3)':'var(--line)'}" stroke-width="2"/><text x="${x+bw/2}" y="63" font-size="14" text-anchor="middle" ${on?'fill="var(--onc)" font-weight="700"':''}>${n}</text>`;
    if(j<7)g+=`<path d="M${x+bw+2} 58 H${x+bw+gap-2}" stroke="var(--muted)" stroke-width="2"/>`;});
   const xs=3*(bw+gap)+bw/2,xe=5*(bw+gap)+bw/2;
   g+=`<path d="M${xe} 88 Q${xe} 132 ${(xs+xe)/2} 132 Q${xs} 132 ${xs} 90" fill="none" stroke="${s.loop?'var(--c3)':'var(--muted)'}" stroke-width="${s.loop?3:2}" stroke-dasharray="6 4"/><text x="${(xs+xe)/2}" y="126" font-size="13" text-anchor="middle" fill="${s.loop?'var(--c3)':'var(--muted)'}">每生成 1 个 token 循环一次</text></svg>`;
   return g;
  });
 }},
fix:{title:'采样器：从 12.8 万个分数里挑一个',
 lead:'模型给每个候选 token 一个分数（logit），softmax 把分数变成概率。<b>temperature</b> 先把分数除以 T：T 小，分布变尖，几乎总选最高的；T 大，分布变平，更随机。<b>top-k</b> 只保留分数最高的 k 个，<b>top-p</b> 只保留累计概率达到 p 的最小集合。拖动参数，再点「采样一次」。',
 html:`<div class="g2"><div class="card"><p>上文：<b>今天天气真</b><span id="gen" style="color:var(--gold)"></span></p><div id="sampSl"></div>
 <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn primary" id="draw1" type="button">采样一次</button><button class="btn" id="draw20" type="button">连采 20 次看分布</button></div></div>
 <div class="card"><div id="probs"></div><div id="hist" class="note"></div></div></div><div id="goal1"></div>`,
 init(sec,DG){
  const C=[['好',3.2],['不错',2.6],['热',2.1],['冷',1.7],['棒',1.2],['差',0.4],['怪',-0.5]];
  const g=DG.goal(sec.querySelector('#goal1'),'f1','调参数，让「热」和「冷」都不可能被选中，同时至少还留 2 个候选。');
  const sl=DG.sliders(sec.querySelector('#sampSl'),[{k:'T',l:'temperature',min:0.05,max:2,v:1,step:0.05,f:v=>v.toFixed(2)},{k:'k',l:'top-k',min:1,max:7,v:7},{k:'p',l:'top-p',min:0.1,max:1,v:1,step:0.01,f:v=>v.toFixed(2)}],upd);
  let probs=[];
  function calc(){const v=sl.vals;const ex=C.map(([t,l])=>Math.exp(l/v.T));const z=ex.reduce((a,b)=>a+b,0);let p=ex.map(x=>x/z);
   const ord=p.map((x,i)=>[x,i]).sort((a,b)=>b[0]-a[0]);const keep=new Set();let cum=0;
   ord.forEach(([x,i],r)=>{if(r<v.k&&(cum<v.p||keep.size===0)){keep.add(i);cum+=x}});
   const z2=[...keep].reduce((a,i)=>a+p[i],0);return C.map((c,i)=>({t:c[0],raw:p[i],keep:keep.has(i),p:keep.has(i)?p[i]/z2:0}));}
  function upd(){probs=calc();
   sec.querySelector('#probs').innerHTML=DG.bars(probs.map(x=>[x.t,x.p,1,x.keep?'var(--acc)':'var(--muted)',x.keep?(x.p*100).toFixed(1)+'%':'被过滤']));
   const kept=probs.filter(x=>x.keep).map(x=>x.t);
   if(!kept.includes('热')&&!kept.includes('冷')&&kept.length>=2)g.hit();}
  const pick=()=>{let r=Math.random(),acc=0;for(const x of probs){acc+=x.p;if(r<=acc)return x.t}return probs.find(x=>x.keep).t};
  sec.querySelector('#draw1').addEventListener('click',()=>{sec.querySelector('#gen').textContent=pick()});
  sec.querySelector('#draw20').addEventListener('click',()=>{const c={};for(let i=0;i<20;i++){const t=pick();c[t]=(c[t]||0)+1}sec.querySelector('#hist').textContent='20 次结果：'+Object.entries(c).sort((a,b)=>b[1]-a[1]).map(([t,n])=>`${t} ×${n}`).join('，')});
  upd();
 }},
city:{title:'流程一样，进程怎么拆不一样',
 lead:'两家都把「分词、反分词」这些 CPU 活和「调度、跑模型」这些 GPU 活放进不同的进程，避免 Python 的 CPU 开销挡住 GPU。拆法略有不同。',
 html:`<div class="g2"><div class="card"><h3>vLLM V1</h3><p><b>API 服务进程</b>（可以开多个）：接 HTTP、套模板、分词、反分词、流式输出。</p><p><b>EngineCore 进程</b>：一个忙循环，每一步「调度 → 执行 → 处理输出」，通过 ZMQ 和 API 进程收发消息。多卡时 EngineCore 再驱动各 GPU 的 worker。</p></div>
 <div class="card"><h3>SGLang</h3><p><b>TokenizerManager</b>（主进程）：接 HTTP、分词。</p><p><b>Scheduler</b>（每个 GPU 或并行组一个进程）：调度、管理 KV、跑模型、采样。</p><p><b>DetokenizerManager</b>：单独的反分词进程，把结果送回 TokenizerManager 再流出去。</p></div></div>`,
 rows:[
  ['对外接口','OpenAI 兼容：<code>/v1/completions</code>、<code>/v1/chat/completions</code>；另有 <code>/tokenize</code>','OpenAI 兼容接口；另有原生 <code>/generate</code>，参数放在 <code>sampling_params</code> 里'],
  ['采样参数','temperature、top_p、top_k、min_p、max_tokens、stop、seed 等，对应 <code>SamplingParams</code>','temperature、top_p、top_k、min_p、max_new_tokens、stop 等'],
  ['默认端口','8000','30000'],
  ['源码入口','<code>vllm/entrypoints/openai/</code>、<code>vllm/v1/engine/</code>','<code>python/sglang/srt/entrypoints/</code>、<code>python/sglang/srt/managers/</code>']
 ],
 note:'参数名以你所用版本的文档为准。'},
trial:{title:'四道情景题，全对就通关',
 quiz:[
  {q:'同样意思的一段话，用中文和英文写，送进同一个模型。哪个说法最可靠？',opts:['token 数一定相同','token 数取决于这个模型的分词器和词表，可能差很多','中文永远更省 token','字数等于 token 数'],a:1,why:'token 数由分词器决定，不同语言、不同模型差别很大，成本和上下文长度都按 token 算。',hint:'回想第 1 幕：模型只认识词表里的编号。'},
  {q:'生成 500 个 token 的回答，模型一共要做大约多少次前向？',opts:['1 次','约 500 次（prompt 那一次加之后每个 token 一次）','约 2 次','取决于 temperature'],a:1,why:'自回归生成每次前向只产出 1 个 token，所以有多少输出 token 就要多少步。这也是 F2 的起点。',hint:'一次前向能产出几个 token？'},
  {q:'你想让 Agent 的工具调用参数稳定可复现，temperature 应该怎么设？',opts:['调到 2.0','设为 0 或很低（接近贪心），必要时再固定 seed','只调 top-k 到 100','temperature 不影响结果'],a:1,why:'低 temperature 让分布很尖，几乎总选最高分 token；要严格保证格式还需要 F12 的结构化输出。',hint:'T 越小分布越尖。'},
  {q:'中文流式输出偶尔出现半个乱码字符，最可能发生在哪一站？',opts:['调度器','模型前向','反分词：一个汉字被拆成多个字节级 token，还没攒齐就输出了','分词器'],a:2,why:'反分词需要等字节攒齐成完整的 UTF-8 字符再输出，两家都处理了这个问题，自己写客户端时也要注意。',hint:'哪一站把编号变回文字？'}
 ],
 lab:{p:'起一个小模型，用 curl 发一个流式请求，观察 token 一段段返回。vLLM 还可以用 /tokenize 看分词结果。',
  v:'vllm serve Qwen/Qwen2.5-0.5B-Instruct\n\ncurl localhost:8000/tokenize -H "Content-Type: application/json" \\\n  -d \'{"model":"Qwen/Qwen2.5-0.5B-Instruct","prompt":"今天天气真好"}\'\n\ncurl localhost:8000/v1/chat/completions -H "Content-Type: application/json" \\\n  -d \'{"model":"Qwen/Qwen2.5-0.5B-Instruct","stream":true,\n       "messages":[{"role":"user","content":"用一句话介绍 KV Cache"}]}\'',
  s:'python -m sglang.launch_server --model-path Qwen/Qwen2.5-0.5B-Instruct\n\ncurl localhost:30000/generate -H "Content-Type: application/json" \\\n  -d \'{"text":"今天天气真","sampling_params":\n       {"temperature":0.7,"max_new_tokens":16}}\'',
  note:'换几个 temperature 多发几次，对比结果的随机程度。'}}
});
};
})();
