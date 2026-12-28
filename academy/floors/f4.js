/* F4 推理指标 */
(function(){
window.DG.floors.f4=function(root,DG){
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pct=(a,p)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(p/100*s.length))]};
DG.page(root,{id:'f4',
enc:{title:'两个团队都说自己的服务「更快」',
 lead:'A 团队说：我们吞吐 12,000 tok/s。B 团队说：我们 p99 首字延迟 300 ms。两句话说的根本不是同一件事。先看清一个流式请求身上有哪些时间点。',
 html:`<div class="card"><div id="tl"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn" id="tlNew" type="button">换一个请求</button></div><div id="tlStat"></div>
 <p class="note">用户感受到的是：多久看到第一个字（TTFT），之后字蹦出来顺不顺（ITL），整段多久写完（E2E）。老板关心的是：一张卡每秒能产出多少 token（吞吐）。</p></div>`,
 init(sec,DG){
  let seed=3;
  function draw(){const r=rng(seed++);const ttft=0.25+r()*0.9,n=24;const gaps=[];for(let i=0;i<n;i++)gaps.push(0.02+r()*0.02+(r()<0.08?0.12+r()*0.15:0));
   const e2e=ttft+gaps.reduce((a,b)=>a+b,0),W=700,X=t=>30+t/e2e*(W-60);
   let s=`<svg class="diag" viewBox="0 0 ${W} 130" role="img" aria-label="一个流式请求的时间线"><line x1="30" x2="${W-30}" y1="70" y2="70" stroke="var(--muted)" stroke-width="2"/><circle cx="30" cy="70" r="6" fill="var(--c4)"/><text x="30" y="98" font-size="12" text-anchor="middle">发出请求</text>`;
   s+=`<rect x="30" y="58" width="${X(ttft)-30}" height="24" fill="var(--warn)" opacity=".25"/><text x="${(30+X(ttft))/2}" y="50" font-size="13" text-anchor="middle" fill="var(--warn)">TTFT ${(ttft*1000).toFixed(0)} ms</text>`;
   let t=ttft;const big=[];for(let i=0;i<=n;i++){s+=`<line x1="${X(t)}" x2="${X(t)}" y1="60" y2="80" stroke="var(--c3)" stroke-width="2"/>`;if(i<n){if(gaps[i]>0.1)big.push([t,gaps[i]]);t+=gaps[i]}}
   big.slice(0,2).forEach(([a,g])=>{s+=`<text x="${X(a+g/2)}" y="112" font-size="12" text-anchor="middle" fill="var(--line2)">卡顿 ${(g*1000).toFixed(0)} ms</text>`});
   s+=`<text x="${W-30}" y="50" font-size="13" text-anchor="end">E2E ${e2e.toFixed(2)} s</text></svg>`;
   sec.querySelector('#tl').innerHTML=s;
   const itl=gaps;const tpot=(e2e-ttft)/n;
   sec.querySelector('#tlStat').innerHTML=DG.stats([['TTFT',(ttft*1000).toFixed(0)+' ms'],['平均 TPOT',(tpot*1000).toFixed(1)+' ms'],['最大 ITL',(Math.max(...itl)*1000).toFixed(0)+' ms'],['E2E',e2e.toFixed(2)+' s']]);}
  sec.querySelector('#tlNew').addEventListener('click',draw);draw();
 }},
why:{title:'一个数字骗人，一组数字才说得清',
 lead:'延迟和吞吐天然冲突：并发越大，吞吐越高，但每个人分到的 GPU 时间越少。而且平均值会把少数很慢的请求藏起来，所以服务要看分位数。',
 html:`<div class="g3">
 <div class="card"><h3>TTFT</h3><p>请求发出到第一个 token 返回。包含排队、prefill、网络。聊天、Agent 首步都看它。</p></div>
 <div class="card"><h3>ITL / TPOT</h3><p>按此处客户端口径，ITL 是相邻流式响应的间隔，一次响应可能包含多个 token。TPOT 是 (E2E − TTFT) ÷ (输出 token 数 − 1)，即首词元后平均每个词元的耗时。只输出一个时不定义。</p></div>
 <div class="card"><h3>E2E</h3><p>整段请求的耗时。离线批处理、Agent 中间步骤（用户看不到流式）主要看它。</p></div>
 <div class="card"><h3>吞吐</h3><p>每秒输出 token 数（或总 token 数、请求数）。结合设备运行费用可估算每百万 token 的成本。</p></div>
 <div class="card"><h3>Goodput</h3><p>只数「满足 SLO 的请求」的吞吐。例如要求 TTFT ≤ 1 s 且 TPOT ≤ 30 ms，不达标的请求不算数。</p></div>
 <div class="card"><h3>分位数</h3><p>p50 是中位数，p99 是最慢的 1%。用户量大时，每 100 个人里就有 1 个落在 p99。</p></div></div>
 <div class="card" style="margin-top:14px"><div class="seg" id="pctSeg"></div><div id="pctChart"></div><p class="note" id="pctNote"></p></div>`,
 init(sec,DG){
  const r=rng(11);const xs=[];for(let i=0;i<200;i++){let v=0.3+r()*0.4;if(r()<0.06)v+=1+r()*2.5;xs.push(v)}
  const mean=xs.reduce((a,b)=>a+b,0)/xs.length,P={mean:['平均',mean],p50:['p50',pct(xs,50)],p90:['p90',pct(xs,90)],p99:['p99',pct(xs,99)]};
  const bins=Array(20).fill(0);xs.forEach(v=>bins[Math.min(19,Math.floor(v/4*20))]++);
  function paint(k){const W=640,H=200,bw=(W-60)/20,mx=Math.max(...bins);
   let s=`<svg class="diag" viewBox="0 0 ${W} ${H}" role="img" aria-label="200 个请求的 TTFT 分布">`;
   bins.forEach((b,i)=>{s+=`<rect x="${40+i*bw}" y="${H-30-b/mx*140}" width="${bw-2}" height="${b/mx*140}" fill="var(--line2)"/>`});
   [0,1,2,3,4].forEach(v=>{s+=`<text x="${40+v/4*(W-60)}" y="${H-10}" font-size="12" text-anchor="middle" fill="var(--muted)">${v}s</text>`});
   const v=P[k][1],x=40+v/4*(W-60);s+=`<line x1="${x}" x2="${x}" y1="20" y2="${H-30}" stroke="var(--warn)" stroke-width="3"/><text x="${x+6}" y="30" font-size="13" fill="var(--warn)">${P[k][0]} = ${v.toFixed(2)} s</text></svg>`;
   sec.querySelector('#pctChart').innerHTML=s;
   sec.querySelector('#pctNote').innerHTML=`200 个请求的 TTFT。平均 ${mean.toFixed(2)} s 看着不错，但 p99 是 ${P.p99[1].toFixed(2)} s：拖尾的那几个请求被平均值藏住了。`;}
  DG.seg(sec.querySelector('#pctSeg'),[['mean','平均'],['p50','p50'],['p90','p90'],['p99','p99']],'mean',paint);paint('mean');
 }},
fix:{title:'Goodput 实验：并发开多大最划算',
 lead:'场景：H100 上跑 Llama-3-8B，每个请求约 1000 个输入 token、200 个输出 token。调整并发数和 SLO，看有多少请求达标。散点图里每个点是一个请求，绿框内才算 goodput。',
 html:`<div class="g2"><div class="card"><div id="gpSl"></div><div id="gpStat"></div></div><div class="card"><div id="gpScatter"></div></div></div>
 <div class="card" style="margin-top:14px"><p class="small mute">Goodput（每秒达标请求数）随并发的变化，竖线是你当前的并发</p><div id="gpCurve"></div><div id="gpNote"></div></div><div id="gpGoal"></div>`,
 init(sec,DG){
  const H=DG.hw,g=H.gpu.h100,m=H.model['8b'],IN=1000,OUT=200;
  const cap=Math.floor((g.M*0.9-2*m.P)/((IN+OUT/2)*H.kv(m)));
  const goal=DG.goal(sec.querySelector('#gpGoal'),'f4','保持 SLO 为 TTFT ≤ 1 s、TPOT ≤ 30 ms，把并发调到 goodput 达到最高值的 90% 以上。');
  function sim(c,sT,sP){
   const run=Math.min(c,cap),ctx=IN+OUT/2;
   const dec=H.step(m,g,run,run,ctx).t;const pre=2*m.P*IN/g.F+0.004;
   const prefShare=run/(OUT)*pre;               // 每个 decode 步摊到的 prefill 时间
   const tpot=dec+prefShare;
   const queue=c>cap?(c-cap)/run*(OUT*tpot):0;   // 超出 KV 容量的请求要排队
   const r=rng(7);const pts=[];
   for(let i=0;i<40;i++){const a=r(),b=r();const tt=pre+queue*(0.3+a*1.4)+(tpot*OUT/2)*0.05*run/16*(a*a*2)+0.05;pts.push([tt,tpot*(0.88+b*0.3)])}
   const okN=pts.filter(([a,b])=>a<=sT&&b<=sP/1000).length;
   const thr=run/(tpot*OUT+pre)*OUT;            // 输出 tok/s
   const rps=thr/OUT;
   return {pts,ok:okN/40,thr,good:rps*okN/40,tpot,queue,run};
  }
  const sl=DG.sliders(sec.querySelector('#gpSl'),[{k:'c',l:'并发请求数',min:1,max:1024,v:16,log:1,u:' 个'},{k:'t',l:'SLO：TTFT ≤',min:0.2,max:5,v:1,step:0.1,f:v=>v.toFixed(1),u:' s'},{k:'p',l:'SLO：TPOT ≤',min:10,max:100,v:30,u:' ms'}],upd);
  function upd(){const v=sl.vals,s=sim(v.c,v.t,v.p);
   const W=360,Hh=260,mxT=Math.max(v.t*1.6,...s.pts.map(p=>p[0]))*1.05,mxP=Math.max(v.p/1000*1.6,...s.pts.map(p=>p[1]))*1.05;
   const X=t=>40+t/mxT*(W-56),Y=p=>Hh-30-p/mxP*(Hh-50);
   let svg=`<svg class="diag" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="每个请求的 TTFT 和 TPOT 散点图"><rect x="40" y="${Y(v.p/1000)}" width="${X(v.t)-40}" height="${Hh-30-Y(v.p/1000)}" fill="var(--c1)" opacity=".18" stroke="var(--c1)"/>`;
   s.pts.forEach(([a,b])=>{const ok=a<=v.t&&b<=v.p/1000;svg+=`<circle cx="${X(a)}" cy="${Y(b)}" r="5" fill="${ok?'var(--c1)':'var(--warn)'}"/>`});
   svg+=`<text x="${W-16}" y="${Hh-8}" font-size="12" text-anchor="end" fill="var(--muted)">TTFT →（最大 ${mxT.toFixed(1)} s）</text><text x="44" y="14" font-size="12" fill="var(--muted)">↑ TPOT（最大 ${(mxP*1000).toFixed(0)} ms）</text></svg>`;
   sec.querySelector('#gpScatter').innerHTML=svg;
   sec.querySelector('#gpStat').innerHTML=DG.stats([['输出吞吐',Math.round(s.thr).toLocaleString()+' tok/s'],['TPOT',(s.tpot*1000).toFixed(1)+' ms'],['SLO 达标率',(s.ok*100).toFixed(0)+'%'],['Goodput',s.good.toFixed(1)+' 请求/s']]);
   const cs=[1,2,4,8,16,32,48,64,96,128,192,256,384,512,768,1024];const gs=cs.map(c=>sim(c,v.t,v.p).good);
   DG.chart(sec.querySelector('#gpCurve'),{xs:cs,xlog:1,series:[{n:'Goodput',c:'var(--c1)',ys:gs},{n:'吞吐 ÷ 200',c:'var(--line2)',dash:1,ys:cs.map(c=>sim(c,v.t,v.p).thr/OUT)}],mark:v.c,xl:'并发 →',yl:'请求/s',al:'goodput 随并发变化'});
   const best=Math.max(...gs);
   sec.querySelector('#gpNote').innerHTML=s.run<v.c?`<p class="warn">KV Cache 只装得下约 ${cap} 个请求，多出来的 ${v.c-s.run} 个在排队，TTFT 直线上涨。</p>`:`<p class="note">并发越大吞吐越高，但 TPOT 也在变大；超过某个点，达标的请求反而变少。</p>`;
   if(Math.abs(v.t-1)<0.051&&Math.abs(v.p-30)<0.6&&s.good>=0.9*best&&best>0)goal.hit();}
  upd();
 }},
city:{title:'两家的压测工具和监控指标',
 lead:'两家都自带压测脚本和 Prometheus 指标。名字不同，含义基本对得上。',
 rows:[
  ['压测工具','<code>vllm bench serve</code>，支持 <code>--goodput ttft:1000 tpot:30</code>（单位 ms）直接算 goodput','<code>python -m sglang.bench_serving</code>，输出 TTFT、ITL、E2E 的均值、中位数、p99'],
  ['首字延迟','<code>vllm:time_to_first_token_seconds</code>（直方图）','<code>sglang:time_to_first_token_seconds</code>'],
  ['token 间隔','<code>vllm:inter_token_latency_seconds</code>（旧版本叫 time_per_output_token）','<code>sglang:inter_token_latency_seconds</code>'],
  ['端到端','<code>vllm:e2e_request_latency_seconds</code>','<code>sglang:e2e_request_latency_seconds</code>'],
  ['排队','<code>vllm:num_requests_waiting</code>','<code>sglang:num_queue_reqs</code>'],
  ['缓存命中','<code>vllm:prefix_cache_hits</code> / <code>vllm:prefix_cache_queries</code>','<code>sglang:cache_hit_rate</code>'],
  ['开启方式','默认在 <code>/metrics</code>','启动时加 <code>--enable-metrics</code>']
 ],
 note:'指标名会随版本调整，接 Grafana 前先 curl 一下 /metrics 确认。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'一个面向用户的聊天产品，最该写进 SLO 的是哪组指标？',opts:['只看平均吞吐','p99 TTFT 和 p99 TPOT（或 ITL），再看在这个约束下的吞吐','只看 GPU 利用率','平均 E2E'],a:1,why:'用户体验由首字和打字速度决定，而且要看尾部；成本再用满足 SLO 时的吞吐（goodput）衡量。',hint:'用户看到的是什么？'},
  {q:'把并发从 64 调到 512，吞吐涨了 3 倍，但 goodput 掉了一半。最可能的原因？',opts:['压测工具坏了','每个请求分到的时间变少，TPOT 和排队让大量请求超出 SLO','模型变小了','网络变快了'],a:1,why:'吞吐只看总量，goodput 只数达标请求。并发太大时 TPOT 变大、KV 满了还要排队。',hint:'回想散点图里点的颜色。'},
  {q:'一个离线批量打标签的任务（没人盯着流式输出），最该优化什么？',opts:['TTFT','吞吐和每百万 token 成本','ITL 抖动','p99 TTFT'],a:1,why:'没人等第一个字，就该把批做大、榨干吞吐。',hint:'谁在等结果？'},
  {q:'平均 TTFT 400 ms，p99 TTFT 6 s。下一步该做什么？',opts:['宣布达标','找拖尾原因：排队、长 prompt 卡住别人、抢占等，再看 F9 和 F11','只加大并发','只换更快的 CPU'],a:1,why:'尾部常由排队、超长 prompt、抢占造成，后面几层就是专门解决这些的。',hint:'平均值会藏住什么？'}
 ],
 lab:{p:'对同一个服务跑两次压测：一次低并发、一次高并发，对比 TTFT、TPOT 和 goodput。',
  v:'vllm bench serve --model meta-llama/Llama-3.1-8B-Instruct \\\n  --dataset-name random --random-input-len 1000 --random-output-len 200 \\\n  --num-prompts 500 --max-concurrency 64 \\\n  --goodput ttft:1000 tpot:30\n\ncurl -s localhost:8000/metrics | grep -E "time_to_first|num_requests"',
  s:'python -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct --enable-metrics\n\npython -m sglang.bench_serving --backend sglang \\\n  --dataset-name random --random-input-len 1000 --random-output-len 200 \\\n  --num-prompts 500 --max-concurrency 64',
  note:'把 --max-concurrency 换成 8、64、256 各跑一次，画出你自己的 goodput 曲线。参数以 --help 为准。'}}
});
};
})();
