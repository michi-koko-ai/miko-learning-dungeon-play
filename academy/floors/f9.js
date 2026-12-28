/* F9 分块预填充 */
(function(){
window.DG.floors.f9=function(root,DG){
const H=DG.hw,g=H.gpu.h100,m=H.model['8b'],kv=H.kv(m);
/* 一步耗时：算力按 60%、带宽按 80% 中更慢者，加 2 ms 固定开销 */
function stepT(pre,D,ctx){const c=2*m.P*(pre+D)/(g.F*0.6),b=(2*m.P+D*ctx*kv)/(g.BW*0.8);return Math.max(c,b)+0.002}
function run(L,chunk,D,ctx){const steps=[];let left=L;for(let i=0;i<4;i++)steps.push({t:stepT(0,D,ctx),p:0});
 while(left>0){const c=Math.min(chunk,left);steps.push({t:stepT(c,D,ctx),p:c});left-=c}
 const ttft=steps.filter(s=>s.p).reduce((a,s)=>a+s.t,0);for(let i=0;i<6;i++)steps.push({t:stepT(0,D+1,ctx),p:0});
 return {steps,ttft,maxItl:Math.max(...steps.map(s=>s.t))}}
function strip(r,mx,label){const W=660,Hh=150,n=r.steps.length,bw=(W-50)/n;let s=`<svg class="diag" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${label}">`;
 r.steps.forEach((st,i)=>{const h=Math.max(2,st.t/mx*(Hh-40));s+=`<rect x="${40+i*bw}" y="${Hh-24-h}" width="${Math.max(1,bw-1)}" height="${h}" fill="${st.p?'var(--warn)':'var(--c2)'}"/>`});
 s+=`<text x="36" y="20" font-size="12" text-anchor="end" fill="var(--muted)">${(mx*1000).toFixed(0)}ms</text><text x="40" y="${Hh-6}" font-size="12" fill="var(--muted)">每一根柱子是一步；橙色 = 这一步里有 prefill，青色 = 纯 decode</text></svg>`;return s}
DG.page(root,{id:'f9',
enc:{title:'一份长文让同批用户多等了多久？',
 lead:'64 个用户正在流畅地收字，每个 token 间隔约 14 毫秒。这时有人贴进来一份 16,000 token 的文档。这次调度没有分块，把整段 prefill 和大家的 decode 放进同一步。点按钮看看。',
 html:`<div class="card"><div class="chatbox" id="encChat" style="min-height:90px"></div><button class="btn primary" type="button" id="encGo">贴入一份 16,000 token 的文档</button><div id="encStrip" style="margin-top:12px"></div></div>`,
 init(sec,DG){
  const r=run(16000,1e9,64,2000);const box=sec.querySelector('#encChat');
  sec.querySelector('#encStrip').innerHTML=strip({steps:r.steps.slice(0,4).concat(Array(7).fill({t:stepT(0,64,2000),p:0}))},r.maxItl,'贴入之前的每步耗时');
  sec.querySelector('#encGo').addEventListener('click',()=>{sec.querySelector('#encStrip').innerHTML=strip(r,r.maxItl,'贴入之后的每步耗时');
   box.innerHTML=`<div class="msg"><b>用户甲</b>：正在看回答……字一直在蹦</div><div class="msg"><b>用户甲</b>：<span class="shake">怎么突然卡住了 ${(r.maxItl*1000).toFixed(0)} 毫秒？</span></div><p class="small mute">那一步里有 16,000 个 token 的 prefill，单这一步就要 ${(r.maxItl*1000).toFixed(0)} ms，64 个人的下一个字全部要等它。</p>`});
 }},
why:{title:'同一轮输入越多，原来的请求可能等得越久',
 lead:'演示用 2 × 参数量 × 本轮词元数估计计算量，再与带宽开销取较慢的一项，另加 2 毫秒。它忽略了长上下文的注意力计算和部分 KV 访问。整段长文挤进一轮，正在解码的请求也得等这一轮结束，出字间隔（ITL）就会拉长。',
 html:`<div class="card"><div id="wSl"></div><div id="wBars"></div></div>`,
 init(sec,DG){
  const sl=DG.sliders(sec.querySelector('#wSl'),[{k:'p',l:'这一步里的 prefill token 数',min:0,max:32000,v:16000,step:100}],upd);
  function upd(){const t=stepT(sl.vals.p,64,2000),t0=stepT(0,64,2000);sec.querySelector('#wBars').innerHTML=DG.bars([['纯 decode 一步',t0*1000,800,'var(--c2)',(t0*1000).toFixed(0)+' ms'],['混入 prefill 的一步',t*1000,800,'var(--warn)',(t*1000).toFixed(0)+' ms']])+DG.stats([['64 个用户这一步的 ITL',(t*1000).toFixed(0)+' ms'],['相当于正常的',(t/t0).toFixed(1)+' 倍']])}
  upd();
 }},
fix:{title:'把长 prefill 切成小块，每步只吃一块',
 lead:'分块预填充（chunked prefill，来自 Sarathi-Serve 等工作）给每一步设一个 token 预算。长 prompt 被切成若干块，在这个模拟器里，每步保留现有的 decode，再加一块 prefill。块越小，decode 越平稳；但长请求自己的首字要多等几步，块太小还会降低 GPU 效率。',
 html:`<div class="card"><div id="cSl"></div><div id="cStrip"></div><div id="cStat"></div></div><div id="cGoal"></div>`,
 init(sec,DG){
  const goal=DG.goal(sec.querySelector('#cGoal'),'f9','64 个用户在 decode 时，让他们的最大 ITL ≤ 40 ms，同时 16,000 token 那个请求的 TTFT ≤ 1 s。');
  const sl=DG.sliders(sec.querySelector('#cSl'),[{k:'c',l:'每步预填充上限（另加解码）',min:128,max:32768,v:16384,log:1,step:1,u:' token'},{k:'L',l:'长 prompt 长度',min:1000,max:64000,v:16000,step:500,u:' token'},{k:'D',l:'同时在 decode 的请求',min:1,max:256,v:64,log:1}],upd);
  function upd(){const v=sl.vals,r=run(v.L,v.c,v.D,2000),r0=run(v.L,1e9,v.D,2000);
   sec.querySelector('#cStrip').innerHTML=strip(r,Math.max(r0.maxItl,r.maxItl),'分块之后的每步耗时');
   const nC=Math.ceil(v.L/v.c);
   sec.querySelector('#cStat').innerHTML=DG.stats([['decode 用户的最大 ITL',(r.maxItl*1000).toFixed(0)+' ms'],['不分块时',(r0.maxItl*1000).toFixed(0)+' ms'],['长请求的 TTFT',DG.fmtT(r.ttft)],['不分块时 TTFT',DG.fmtT(r0.ttft)],['切成几块',nC],['块里 prefill 的效率',v.c<512?'偏低：块太小，矩阵乘喂不饱':'正常']]);
   if(v.D===64&&v.L===16000&&r.maxItl<=0.04&&r.ttft<=1)goal.hit();}
  upd();
 }},
city:{title:'对比两种引擎的分块设置',
 lead:'两家都支持分块预填充，但组批逻辑不同（见 F2 第 4 幕）：vLLM 每步先保证 decode，再用剩余预算做 prefill；SGLang 默认一步要么 prefill 要么 decode，长 prompt 按 <code>--chunked-prefill-size</code> 切块，打开 mixed chunk 才把块和 decode 混在一起。',
 rows:[
  ['开关','V1 支持时通常默认开启','<code>--chunked-prefill-size</code>，设为 -1 关闭；默认值按 GPU 显存大小自动选'],
  ['每步预算','<code>--max-num-batched-tokens</code>','<code>--chunked-prefill-size</code>（单个块）、<code>--max-prefill-tokens</code>（一个 prefill 批的上限）'],
  ['和 decode 混合','可在预算内混合','默认不混；<code>--enable-mixed-chunk</code> 开启'],
  ['长 prompt 控制','<code>--long-prefill-token-threshold</code>、<code>--max-num-partial-prefills</code> 限制同时处理的长 prompt','靠块大小控制'],
  ['调大预算的效果','可能改善 TTFT 和吞吐，也可能加大 ITL 抖动','同左']
 ],
 note:'预算的默认值随版本和硬件变化，以启动日志和 --help 为准。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'用户投诉「回答说着说着会突然卡一下」，监控显示 ITL 的 p99 很高、p50 正常。先查什么？',opts:['分词器','是否有长 prompt 的 prefill 混在 decode 步里，预算是否太大','网络带宽','模型权重'],a:1,why:'偶发的长步通常来自大块 prefill；把每步预算调小可以压低尾部 ITL。',hint:'回想第 1 幕。'},
  {q:'把每步预算从 8192 调到 512，可能的副作用是？',opts:['没有副作用','长 prompt 的 TTFT 变长，整体吞吐可能下降','显存溢出','模型输出变化'],a:1,why:'块变多，长请求要多走好几步才出首字；块太小矩阵乘效率也低。',hint:'看第 3 幕里 TTFT 怎么变。'},
  {q:'采用全上下文因果注意力时，后一个块的注意力计算需要什么？',opts:['什么都不需要','前面所有块已经写进 KV Cache 的 K 和 V','重新计算前面所有块','清空 KV Cache'],a:1,why:'每个块都要对前面的 token 做注意力，所以要读前面块的 KV，这也是块太小时额外的开销。',hint:'回想 F3。'},
  {q:'分块预填充之后，prefill 和 decode 还有什么根本矛盾？',opts:['没有了','它们仍挤在同一批 GPU 上，一个要算力、一个要带宽，只能折中；彻底分开要靠 PD 分离（F21）','它们用的模型不同','它们的 KV 格式不同'],a:1,why:'分块是在同一张卡上排期折中，PD 分离则把两种负载放到不同 GPU 上。',hint:'看这一层的副作用。'}
 ],
 lab:{p:'一边跑稳定的 decode 负载，一边间歇性发长 prompt，对比不同预算下 ITL 的 p99。',
  v:'vllm serve meta-llama/Llama-3.1-8B-Instruct --max-num-batched-tokens 512\n# 换成 8192 再跑一次\nvllm bench serve --model meta-llama/Llama-3.1-8B-Instruct \\\n  --dataset-name random --random-input-len 8000 --random-output-len 300 \\\n  --num-prompts 200 --max-concurrency 32 --percentile-metrics ttft,itl',
  s:'python -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct \\\n  --chunked-prefill-size 512 --enable-mixed-chunk\n# 换成 8192、去掉 --enable-mixed-chunk 各跑一次\npython -m sglang.bench_serving --backend sglang \\\n  --dataset-name random --random-input-len 8000 --random-output-len 300 \\\n  --num-prompts 200 --max-concurrency 32',
  note:'重点看 ITL 的 p99 和 TTFT 的 p50，两者此消彼长。'}}
});
};
})();
