/* F7 连续批处理 */
(function(){
window.DG.floors.f7=function(root,DG){
const COL=['var(--warn)','var(--c1)','var(--c4)','var(--line2)','var(--c2)','var(--c3)','var(--warn)','var(--c1)','var(--c4)','var(--c2)','var(--warn)','var(--c1)'];
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function lens(n,spread,seed){const r=rng(seed);return Array.from({length:n},()=>Math.max(2,Math.round(10*(1+spread*(r()*2-1)*(r()<0.3?2.5:1)))))}
/* 每个请求 = 1 步 prefill + L 步 decode。第 i 个请求在 i*gap 步时到达。 */
function simStatic(L,S,gap){const bars=[],arr=L.map((_,i)=>Math.round(i*gap));let t=0,i=0;
 while(i<L.length){t=Math.max(t,arr[i]);let k=i;while(k<L.length&&k-i<S&&arr[k]<=t)k++;
  const grp=L.slice(i,k),mx=Math.max(...grp);
  grp.forEach((l,j)=>{bars.push({slot:j,req:i+j,s:t,p:1,d:l,e:t+1+l,a:arr[i+j]});if(l<mx)bars.push({slot:j,idle:1,s:t+1+l,e:t+1+mx})});
  for(let j=grp.length;j<S;j++)bars.push({slot:j,idle:1,s:t,e:t+1+mx});t+=1+mx;i=k}
 return {bars,T:t}}
function simCont(L,S,gap){const bars=[],free=Array(S).fill(0),arr=L.map((_,i)=>Math.round(i*gap));
 L.forEach((l,i)=>{let j=0;for(let k=1;k<S;k++)if(free[k]<free[j])j=k;const s=Math.max(free[j],arr[i]);if(s>free[j])bars.push({slot:j,idle:1,s:free[j],e:s});bars.push({slot:j,req:i,s,p:1,d:l,e:s+1+l,a:arr[i]});free[j]=s+1+l});
 const T=Math.max(...free);free.forEach((f,j)=>{if(f<T)bars.push({slot:j,idle:1,s:f,e:T})});return {bars,T}}
function stats(r,L,S){const done=r.bars.filter(b=>!b.idle);const lat=done.reduce((a,b)=>a+b.e-b.a,0)/done.length;const busy=done.reduce((a,b)=>a+1+b.d,0);return {T:r.T,lat,util:busy/(S*r.T)}}
function gantt(r,S,T,title){const W=680,rowH=26,H=S*rowH+46,X=t=>48+t/T*(W-60);
 let s=`<svg class="diag" viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">`;
 for(let j=0;j<S;j++)s+=`<text x="40" y="${24+j*rowH+16}" font-size="12" text-anchor="end" fill="var(--muted)">槽 ${j+1}</text>`;
 r.bars.forEach(b=>{const y=24+b.slot*rowH;if(b.idle){s+=`<rect x="${X(b.s)}" y="${y+3}" width="${Math.max(0,X(b.e)-X(b.s))}" height="${rowH-6}" fill="url(#hatch)" stroke="var(--muted)"/>`;return}
  const c=COL[b.req%COL.length];s+=`<rect x="${X(b.s)}" y="${y+3}" width="${X(b.s+1)-X(b.s)}" height="${rowH-6}" fill="${c}"/><rect x="${X(b.s+1)}" y="${y+3}" width="${X(b.e)-X(b.s+1)}" height="${rowH-6}" fill="${c}" opacity=".55"/><text x="${X(b.s)+4}" y="${y+18}" font-size="12" fill="var(--onc)" font-weight="700">R${b.req+1}</text>`});
 s+=`<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="var(--muted)" stroke-width="2"/></pattern></defs>`;
 s+=`<text x="48" y="${H-6}" font-size="12" fill="var(--muted)">0</text><text x="${W-12}" y="${H-6}" font-size="12" text-anchor="end" fill="var(--muted)">${T} 步 →</text><text x="48" y="14" font-size="12" fill="var(--muted)">深色 = prefill，浅色 = decode，斜线 = 槽位空着</text></svg>`;
 return s}
DG.page(root,{id:'f7',
enc:{title:'静态批：短请求要陪长请求等到最后',
 lead:'最朴素的做法是攒够一批请求，一起跑，整批都结束才换下一批。可是同一批里，有人只要回答「好的」，有人要写 500 字。点「下一步」看看会发生什么。',
 html:`<div class="card" id="encStep"></div>`,
 init(sec,DG){
  const L=[3,12,5,8,4,10,2,6],S=4,r=simStatic(L,S,0);
  const steps=[{t:'第一批 R1 到 R4 一起开始',d:'4 个请求同时 prefill，然后一起 decode。',T:1},{t:'R1 第 4 步就写完了',d:'但它的槽位不能给别人用，只能空着等。',T:4},{t:'R3、R4 也陆续写完',d:'这时只有 R2 在写，其余 3 个槽位都空着。图里数的是座位时间，真实 GPU 开销还要测。',T:9},{t:'R2 终于写完，第二批才进场',d:'R5 到 R8 在队列里白等了 13 步。',T:13},{t:'全部结束',d:`总共 ${r.T} 步。斜线部分都是浪费。`,T:r.T}];
  DG.stepper(sec.querySelector('#encStep'),steps,(i,s)=>{const cut={bars:r.bars.filter(b=>b.s<s.T).map(b=>({...b,e:Math.min(b.e,s.T)})),T:r.T};return gantt(cut,S,r.T,'静态批的甘特图')});
 }},
why:{title:'浪费有多大，取决于输出长度差多少',
 lead:'静态批的完成时间由每批里最长的那个决定。输出长度越参差（真实流量通常很参差），空槽位越多。另外，新请求只能等下一批，排队时间也被拉长。',
 html:`<div class="card"><div id="wSl"></div><div id="wBars"></div><p class="note">每个请求在图里占 1 步预填充，随后再占若干解码步。图中步长相同，实际耗时会随输入长度和批大小变化。</p></div>`,
 init(sec,DG){
  const sl=DG.sliders(sec.querySelector('#wSl'),[{k:'s',l:'输出长度的差异',min:0,max:1,v:0.6,step:0.05,f:v=>Math.round(v*100)+'%'}],upd);
  function upd(){const L=lens(16,sl.vals.s,5);const a=stats(simStatic(L,4,2.5),L,4),b=stats(simCont(L,4,2.5),L,4);
   sec.querySelector('#wBars').innerHTML=DG.bars([['静态批 槽位利用率',a.util*100,100,'var(--warn)',(a.util*100).toFixed(0)+'%'],['连续批 槽位利用率',b.util*100,100,'var(--c1)',(b.util*100).toFixed(0)+'%']])+DG.stats([['静态批 总步数',a.T],['连续批 总步数',b.T],['静态批 平均完成时间',a.lat.toFixed(1)+' 步'],['连续批 平均完成时间',b.lat.toFixed(1)+' 步']]);}
  upd();
 }},
fix:{title:'连续批处理：每一步都重新排一次队',
 lead:'Orca（OSDI 2022）提出按「迭代」调度：每生成一步，调度器都检查一次，移出完成的请求，预算和 KV 空间允许时再补入新请求。这也叫 iteration-level scheduling。这里 12 个请求每隔 2 到 3 步到达一个。切换模式，比较两张甘特图。',
 html:`<div class="card"><div class="seg" id="mode"></div><div id="cSl"></div><div id="cG"></div><div id="cStat"></div></div><div id="cGoal"></div>
 <div class="note" style="margin-top:12px">新请求进来要先做 prefill，它和别人的 decode 挤在同一步里：长 prompt 会让这一步变慢，所有正在 decode 的请求都跟着卡一下。这个副作用留给 F9 解决。</div>`,
 init(sec,DG){
  const st={m:'cont'};
  const goal=DG.goal(sec.querySelector('#cGoal'),'f7','用 4 个槽位、差异 80% 以上，让连续批的平均完成时间（从到达到写完）不到静态批的 70%。');
  const sl=DG.sliders(sec.querySelector('#cSl'),[{k:'s',l:'槽位数（最大批）',min:2,max:8,v:4},{k:'d',l:'输出长度的差异',min:0,max:1,v:0.5,step:0.05,f:v=>Math.round(v*100)+'%'}],upd);
  DG.seg(sec.querySelector('#mode'),[['static','静态批'],['cont','连续批']],st.m,v=>{st.m=v;upd()});
  function upd(){const S=sl.vals.s,L=lens(12,sl.vals.d,9);const rs=simStatic(L,S,2.5),rc=simCont(L,S,2.5);const r=st.m==='static'?rs:rc;const T=Math.max(rs.T,rc.T);
   sec.querySelector('#cG').innerHTML=gantt(r,S,T,st.m==='static'?'静态批甘特图':'连续批甘特图');
   const a=stats(rs,L,S),b=stats(rc,L,S);
   sec.querySelector('#cStat').innerHTML=DG.stats([['总步数',`${b.T} vs ${a.T}`],['平均完成时间',`${b.lat.toFixed(1)} vs ${a.lat.toFixed(1)} 步`],['槽位利用率',`${(b.util*100).toFixed(0)}% vs ${(a.util*100).toFixed(0)}%`],['平均完成时间之比',(b.lat/a.lat*100).toFixed(0)+'%']])+'<p class="small mute">每格左边是连续批，右边是静态批。</p>';
   if(S===4&&sl.vals.d>=0.8&&b.lat/a.lat<0.7)goal.hit();}
  upd();
 }},
city:{title:'两家都是连续批，调度循环的写法不一样',
 lead:'vLLM 和 SGLang 都支持连续批处理，区别在于每一步怎么组批、怎么在 prefill 和 decode 之间分配预算。',
 html:`<div class="g2"><div class="card"><h3>vLLM V1</h3><p>每一步先给正在运行的请求分 token（decode 每个 1 个），剩下的 token 预算（<code>--max-num-batched-tokens</code>）分给等待中的请求做 prefill。prefill 和 decode 一视同仁，混在同一个批里。</p></div>
 <div class="card"><h3>SGLang</h3><p>每一步先看能不能组一个新的 prefill 批（extend）；能组就先跑 prefill，这一步 decode 暂停；否则跑 decode 批。打开 <code>--enable-mixed-chunk</code> 后可以把 prefill 块和 decode 混在一起。</p></div></div>`,
 rows:[
  ['同时运行上限','<code>--max-num-seqs</code>','<code>--max-running-requests</code>'],
  ['每步 token 预算','<code>--max-num-batched-tokens</code>','<code>--chunked-prefill-size</code>、<code>--max-prefill-tokens</code>'],
  ['排队策略','默认先来先服务；<code>--scheduling-policy priority</code> 支持优先级','<code>--schedule-policy</code>：fcfs、lpm（最长前缀优先）、dfs-weight 等'],
  ['新请求准入的保守程度','由 KV 块是否够用决定，不够就等','<code>--schedule-conservativeness</code>，调高更保守、更少抢占'],
  ['源码','<code>vllm/v1/core/sched/scheduler.py</code> 的 <code>schedule()</code>','<code>python/sglang/srt/managers/scheduler.py</code> 的 <code>event_loop_normal</code>、<code>get_next_batch_to_run</code>']
 ],
 note:'参数名以你所用版本的 --help 为准。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'连续批处理里，「迭代级调度」的「迭代」指什么？',opts:['一个完整请求','模型的一次前向（生成一步）','一个 epoch','一次 HTTP 请求'],a:1,why:'每次前向之后都重新决定批里有谁，有足够的词元预算和 KV 空间就能补位。',hint:'调度器多久检查一次？'},
  {q:'流量里大部分是短回答，偶尔有很长的回答。静态批会怎样？',opts:['一切正常','短请求被长请求拖住，GPU 很多槽位空转，排队也变长','显存不够','模型精度下降'],a:1,why:'这正是连续批处理要解决的问题，输出越参差，收益越大。',hint:'回想甘特图里的斜线。'},
  {q:'一个 8000 token 的 prompt 没有分块，整段和同一张卡上的 decode 请求混在一步里，可能发生什么？',opts:['毫无影响','这一步变慢，同批用户的下一个字也要等','直接报错','只有新请求变慢'],a:1,why:'新请求的 prefill 和别人的 decode 挤在同一步里。这个问题由 F9 分块预填充解决。',hint:'看第 3 幕下方的提示。'},
  {q:'把 --max-num-seqs（或 --max-running-requests）调得很大，一定更好吗？',opts:['一定更好','不一定：受 KV 显存限制，大批次可能推高 TPOT','一定更差','和性能无关'],a:1,why:'批大能提高吞吐，但受显存上限约束，延迟也会上升，要按 SLO 找拐点（F4、F6）。',hint:'回想 F6 的压测台。'}
 ],
 lab:{p:'用同一组 64 个请求，先将并发设为 1，再设为 64。比较总耗时，观察并发的影响。两次都可能启用连续批处理，若要单独比较调度策略，请用上方同槽位数模拟。',
  v:'vllm bench serve --model meta-llama/Llama-3.1-8B-Instruct \\\n  --dataset-name random --random-input-len 256 --random-output-len 512 \\\n  --random-range-ratio 0.9 --num-prompts 64 --max-concurrency 64',
  s:'python -m sglang.bench_serving --backend sglang \\\n  --dataset-name random --random-input-len 256 --random-output-len 512 \\\n  --random-range-ratio 0.1 --num-prompts 64 --max-concurrency 64',
  note:'两边的 random-range-ratio 含义不同（vLLM 是区间宽度，SGLang 是下限比例），以 --help 为准。目的都是让输出长度参差不齐。'}}
});
};
})();
