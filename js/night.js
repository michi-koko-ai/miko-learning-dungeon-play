/* 花见故事的选修合课。每个时间戳都从同一次请求开始算。 */
window.NightShift=(()=>{
 const cases=[
  ['找首字','小桃看见的第一个字','邮局说 316 毫秒就写出了第一枚词元。小桃等了好一会儿，屏幕还是空的。她的回信去哪儿了？'],
  ['做对照','两种办法，谁省了多少？','西园的地点和日期都已核实。天气和余位可以分头查。让完整回信在 1,600 毫秒内抵达，再查明每一步的贡献。'],
  ['接新单','新规改变了查询顺序','这次，天气回执里才有今天开放的回廊编号。小桃要在 1,650 毫秒内看到完整草稿，含地点、时间、天气、余位和待确认状态。']
 ];
 const sources=[
  ['Andrew Ng · Agentic AI','https://www.deeplearning.ai/courses/agentic-ai','第 4 模块把时延和成本放在错误分析之后。试着给第 3 单写一条能查出漏项的验收规则。'],
  ['OpenAI · Function calling','https://developers.openai.com/api/docs/guides/function-calling','顺着调用和回执走一遍。是谁生成提议，谁执行，谁把结果放进下一次输入？'],
  ['OpenAI · Latency optimization','https://developers.openai.com/api/docs/guides/latency-optimization','找并行和流式输出两节。哪一步能让顾客早一点看到字，哪一步缩短了整个任务？'],
  ['vLLM · Automatic Prefix Caching','https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/','看限制条件。复用相同的前缀，为何不能直接省掉后面的每一枚输出？'],
  ['OpenAI · Prompt caching','https://developers.openai.com/api/docs/guides/prompt-caching','核对前缀相同、满足缓存条件和真正命中的区别。实测要记录命中数。'],
  ['Kim 等 · An LLM Compiler for Parallel Function Calling','https://arxiv.org/abs/2312.04511','把工具写成带依赖的图。查回廊必须等哪一步？论文里的加速比能否移到这里？'],
  ['OpenAI Agents SDK · Tracing','https://openai.github.io/openai-agents-python/tracing/','把一次任务和其中每段模型、工具调用分别映射到 trace 与 span。']
 ];
 const replies={
  16:'西园｜下午｜两点｜有雨｜。｜回廊｜还有｜两席｜，｜等｜你｜确认｜再｜决定｜吧｜。',
  8:'西园｜两点｜有雨｜，｜回廊｜两席｜待确认｜。',
  4:'西园｜两点｜有雨｜。'
 };
 // The program executes one proposed plan and returns both observations to
 // the model. Dependency resolution, when required, is deterministic.
 function run({parallel=false,hit=false,output=16,depends=false}={}){
  if(![4,8,16].includes(output))throw Error('选择一份已有的回信。');
  const first=Inference.forward(1024,24,40);
  const weather=360,seats=240;
  const steps=[['写计划',0,first.end],['查天气',first.end,first.end+weather]];
  if(depends&&parallel)return {first,steps,blocked:true,pass:false,visible:null,total:null};
  const after=first.end+(parallel?0:weather);
  steps.push(['查余位',after,after+seats]);
  const start=Math.max(after+seats,first.end+weather);
  const second=Inference.forward(1024+24+72,output,40,hit?1024:0);
  const visible=start+second.ttft,total=start+second.end;
  steps.push(['写回信',start,total]);
  const quality=output!==4,limit=depends?1650:1600;
  return {first,steps,second,start,visible,total,quality,blocked:false,limit,
   wait:start-first.end,pass:quality&&total<=limit,reply:replies[output]}
 }
 const buttons=[['先天气，后余位','两只猫同时查'],['重读全部','命中旧前缀'],['完整 · 16 枚','精简 · 8 枚','极短 · 4 枚']];
 const number=n=>n.toLocaleString('en-US');
 const ms=n=>number(n)+' ms';
 const text1=[['模型动笔','它先写给程序一份查询计划，第一枚词元还不能发给小桃。'],['程序收到计划','提议要等到写完。此时还没有天气和余位两份回执。'],['小桃看见首字','收到两份回执后，第二次推理才开始。现在才有可以展示给她的字。']];
 const answers=[[316,776,1716],[496,240,256]];
 const earned=(data,i)=>data?.done?.[i]===1;
 const count=data=>cases.filter((_,i)=>earned(data,i)).length;
 function restore(raw){
  const data=raw||{};
  let i=Number.isInteger(data.at)&&cases[data.at]?data.at:0;
  const complete=cases.map((_,j)=>+earned(data,j));
  const presets=[{}, {parallel:0,hit:0,reply:0},{parallel:1,hit:0,reply:0}];
  let seen=Number.isInteger(data.seen)?(data.seen&15)|1:1;
  const state=presets.map((s,k)=>{
   const row=data.choices?.[k]||{};
   if(k)for(const x of Object.keys(s))s[x]=(x==='reply'&&k===2?[0,1,2]:[0,1]).includes(row[x])?row[x]:s[x];
   if(k===1)s.reply=0;
   return s
  });
  return {at:i,seen,choices:state,done:complete,verified:!!complete[2]&&raw?.verified!==false}
 }
 function mount(root,{save,data,face,banner}){
  const $=s=>root.querySelector(s);
  let {at:i,seen,choices:state,done:complete,verified}=restore(data);
  let step=0,last=-1,result='',tone='';
  const selected=()=>state[i];
  const compute=()=>{
   const o=selected();
   return run({parallel:!!o.parallel,hit:!!o.hit,output:[16,8,4][o.reply||0],depends:i===2})
  };
  const persist=()=>save({at:i,choices:state,done:complete,seen,verified});
  const group=(label,key,n)=>`<fieldset class="shift-choice"><legend>${label}</legend><div>${buttons[n].map((s,j)=>`<button data-shift="${key}" data-value="${j}" aria-pressed="${selected()[key]===j}">${s}</button>`).join('')}</div></fieldset>`;
  function chart(r){
   const end=2016;
   const bars=r.steps.map(([label,a,b],k)=>{
    const selected=step===k,within=k===0?r.first.ttft:k===3?r.second.ttft:0;
    return `<button data-shift="step" data-value="${k}" aria-pressed="${selected}" aria-label="${label}，从 ${a} 到 ${b} 毫秒">
     <span>${label}</span><span class="shift-ruler"><i style="left:${100*a/end}%;width:${100*(b-a)/end}%" class="part${k}">
     ${within?`<i style="width:${100*within/(b-a)}%"></i>`:''}</i></span><b>${b-a}</b></button>`
   }).join('');
   return `<section class="shift-clock" aria-label="从请求到回信的时间线">
    <div class="shift-legend"><span>点选分段</span><span>0</span><span>2,016 ms</span><span>耗时</span></div>
    ${bars}
    ${r.blocked?'<p class="shift-stop">查座时没有回廊编号，程序拦下了第二项查询。还没有可用的回信。</p>':''}
    ${inspect(r)}
   </section>`
  }
  function inspect(r){
   const [label,a,b]=r.steps[step];
   const parallel=!!selected().parallel,hit=!!selected().hit;
   const lines=[
    '模型把 1,024 枚输入读完，才开始写 24 枚计划。计划里有两个查询，程序读完才动手。',
    i===2?'气象台回传「西园有雨，开放 7 号回廊」。查座必须带上这个编号。':'Michi 查到西园有雨。地点和时间都在信里，她不需要先等 Koko 查座。',
    i===2?'Koko 带着刚拿到的 7 号编号查座。回执写着还有两席。':parallel?'Koko 和 Michi 同时出发。240 毫秒后查到两席，先回来也要等天气回执。':'Koko 等天气回执到达才出发，240 毫秒后查到两席。两段等待依次累加。',
    '第二次输入有原文 1,024 枚、计划 24 枚和带标记的回执 72 枚。'+(hit?'命中原文，只新读 96 枚。':'这次要把 1,120 枚都读一遍。')+'草稿开始流式显示。'
   ];
   const pass=step===0?r.first:step===3?r.second:null;
   const target=step===0?'计划首枚':'回信首枚';
   return `<div class="shift-read" aria-live="polite">
    <b>${label}　${number(a)} → ${ms(b)}</b>
    <p>${lines[step]}</p>
    ${pass?`<div class="shift-parts"><span>排队 40</span><span>准备 20</span><span>预填充 ${pass.pre}</span><span>续写 ${pass.decode}</span></div>
     <p>${target}　${number(a)} + ${pass.ttft} = ${ms(a+pass.ttft)}</p>`:''}
   </div>`
  }
  function comparisons(){
   const ready=!!(seen&8)&&!!(seen&6);
   return `<div class="shift-comparison"><b>对照记录</b><small>只变一项，看看节省了多少。</small>
   <div class="shift-runs">${['原样','只并行','只命中','两项一起'].map((n,k)=>{
    const r=run({parallel:k%2===1,hit:k>1});
    return `<span>${n}<b>${seen&(1<<k)?ms(r.total):'还没试'}</b></span>`
   }).join('')}</div>
   ${ready?'':`<p>${seen&6?'接下来，试一试两项一起用。':'先单独试一次并行或命中，给两种方案留一份对照。'}</p>`}</div>`
  }
  function station(r){
   const title=['小桃什么时候第一次看到回信？','两项合用省了 496 ms。其中仅靠并行省了多少？','这份草稿能交给小桃吗？'][i];
   const selectable=!i||i===2||(seen&8)&&(seen&6);
   const opts=selectable?i===2?
    '<button class="btn" data-shift="submit" data-value="0">交给雪团核对</button>':
    `<div class="shift-opts">${answers[i].map((s,j)=>`<button data-shift="submit" data-value="${j}" aria-pressed="${last===j}">${ms(s)}</button>`).join('')}</div>`:'';
   return `<section class="shift-answer">
    ${selectable?`<h3>${title}</h3>${opts}`:''}
    ${result?`<div role="status" class="shift-reply ${tone}">${face(tone==='right'?'michi':'koko',tone==='right'?'happy':'thinking')}<p>${result}</p></div>`:''}
    ${complete[i]&&tone!=='miss'&&i<2?`<button class="btn" data-shift="tab" data-value="${i+1}">下一步 · ${cases[i+1][0]} →</button>`:''}
    ${complete.every(Boolean)&&i===2&&r.pass&&verified?`<div class="shift-letter">${banner(14)}
     <h3>夜班交接完成</h3>
     <p>早班接手前，先画清每次查询要等什么。少读一段旧输入，不漏一条新消息，再看整封信送了多久。</p>
     <a href="#bench">回到第十五层，自己设时限 →</a></div>`:complete[2]&&i===2&&!verified?'<p class="shift-after">上次的手记已保留。这是一次新尝试，改好后请再让雪团核对。</p>':''}
   </section>`
  }
  function why(){
   return `<aside class="shift-further">
    <details data-fold="ideas"><summary>怎么算出来的？</summary>
     <p>这里模拟一个只读的查信程序。和花见第三幕的条件查询不同，这封委托明确要求天气、余位两份回执。模型先提议一份计划，程序执行，再把两份结果交回模型。发出回信前不显示内部计划。这里没有额外的传输、审核和渲染耗时。</p>
     <p><b>首词元延迟 · Time to first token</b>　单次推理从发出请求到产出第一枚。每轮先排队 40 ms，准备 20 ms，再以每毫秒 4 枚的速度读新输入。第一枚来自这次预填充，余下每枚要 20 ms。</p>
     <p><b>关键路径 · Critical path</b>　两项查询各要 360 和 240 ms。顺序执行需 600 ms，独立并行只需等较慢的一项。若第二项缺参数，程序必须先等第一项，不能用错编号抢时间。</p>
     <p><b>前缀复用 · Prefix caching</b>　第二次输入开头与第一次逐枚相同。命中时假设只复用这 1,024 枚，不含输出与回执，命中检查的开销略去。它不会替你重新查座，也不会加快后面每一枚的生成。真实命中还受缓存容量、逐出和路由影响。</p>
     <p><b>端到端时延 · End-to-end latency</b>　计时从小桃按下请求到她看到最后一个字。首字则只等到第二次推理的第一枚。输入长度、草稿分词、速率均为教学设定，真实内容要按所用模型重新分词。预设缓存命中用于对照，不能保证线上每次命中。</p>
     <p><b>做一次复核</b>　给每封信一个编号。记两次推理的起止和首枚时刻、两个工具的起止、缓存命中长度、小桃看到首字与末字的时间，再核对草稿有没有漏项。固定一批信，随机交替跑两种方案，分别比较成功率、P95 延迟和每次成功成本。慢单、漏项和超时也要留在记录里。</p>
     <p>再想一想。当缓存被挤掉，精简稿还能达标吗？如果不能，怎样改变排队或服务承诺？</p>
    </details>
    <details data-fold="refs"><summary>追到原文 · ${sources.length} 份资料</summary><ol>${sources.map(([t,u,d])=>`<li><a target="_blank" rel="noopener noreferrer" href="${u}">${t} ↗</a><p>${d}</p></li>`).join('')}</ol></details>
    <div class="shift-links"><a href="#agents">回到花见来信</a><a href="#lens-f3">预填充与解码</a><a href="#lens-f8">前缀复用</a><a href="#bench">基准测试</a></div></aside>`
  }
  function draw(){
   const r=compute(),s=selected(),folds=[...root.querySelectorAll('details[open]')].map(el=>el.dataset.fold);
   if(step>=r.steps.length)step=1;
   const heard=i!==0||last>=0||complete[i];
   const config=i?group('查回执','parallel',0)+group('第二轮输入','hit',1)+(i===2?group('回信草稿','reply',2):''):'';
   root.innerHTML=`<header class="shift-head"><a href="#agents">← 花见来信</a><span>推理 × 智能体　/　选修</span></header>
    <div class="shift-heading"><h1>夜樱邮局</h1><small>值班手记　${count({done:complete})} / 3</small></div>
    <div class="shift-tabs" role="group" aria-label="夜班三步">${cases.map(([k],j)=>`<button data-shift="tab" data-value="${j}" aria-pressed="${j===i}">${complete[j]?'✓':j+1}　${k}</button>`).join('')}</div>
    <div class="shift-layout">
     <div class="shift-scene">
      ${banner(12+i)}
      <h2 tabindex="-1">${cases[i][1]}</h2><p>${cases[i][2]}</p>
      <p class="shift-caption">教学模拟 · 本页只写草稿，耗时以毫秒计</p>
      ${i?'':'<div class="shift-brief"><b>小桃的委托</b><p>「西园两点见。帮我查天气和回廊余位，写一封草稿给我看，先别预约。」</p><small>这次要查两项。模型先写一份查询计划，程序拿齐两张回执，再请模型写草稿。</small></div>'}
      ${config}
     </div>
     <div class="shift-result">
      ${i?`<div class="shift-totals" aria-live="polite">
       <span>可见首字<b>${r.blocked?'—':ms(r.visible)}</b></span><span>完整草稿<b>${r.blocked?'未生成':ms(r.total)}</b></span><span>${i===1?'时限':'检查'}<b>${i===1?'1,600 ms':r.blocked?'缺参数':!r.quality?'缺内容':r.total>r.limit?'超时':verified?'已核对':'待核对'}</b></span>
      </div>`:''}
      ${chart(r)}
      ${i===1?comparisons():i===2&&r.reply?`<div class="shift-draft"><b>准备交给小桃的草稿</b><p>${r.reply}</p><small>竖线只表示本例的词元边界。检查语义和时限，再决定是否交稿。</small></div>`:''}
      ${station(r)}
      ${!i&&heard?`<p class="shift-after">第一次推理和两项查询用了 ${ms(r.start)}。收到回执后，第二次推理等 ${ms(r.second.ttft)} 才写出第一枚。最后一枚在 ${ms(r.total)} 才到。</p>`:''}
     </div>
    </div>${why()}`;
   for(const fold of folds){const item=root.querySelector('[data-fold="'+fold+'"]');if(item)item.open=true}
  }
  function submit(j){
   const r=compute();
   last=j;
   const ok=[j===2,j===1,r.pass][i];
   if(!i){
    result=(ok?'对！':'再找一步。')+text1[j][0]+'。'+text1[j][1];
    step=j===2?3:0
   }else if(i===1){
    result=[
     '496 毫秒里有两种变化。只改并行这一项，再和原样比较一次。',
     '对！等待从 600 变为 360，省下 240 毫秒。另 256 毫秒来自少读 1,024 枚输入。这两个效果在本例相加，真实机器上还要测争用。',
     '256 毫秒是 1,024 枚除以每毫秒 4 枚。这一项来自命中前缀。再比较两次工具等待。'
    ][j];step=j===2?3:2
   }else{
    result=r.blocked?'缺了回廊编号。打开查天气这一段，看看查座依赖哪条回执。':
     !r.quality?'这份草稿漏掉了余位和确认状态。时间再短也不能交。':
     r.total>r.limit?'还要省下 '+number(r.total-r.limit)+' 毫秒。看第二次输入有多少重复，再试一份保留全部信息的短稿。':
     '到了！两张回执都对得上。精简稿少写 8 枚，省 160 毫秒。要是旧前缀没命中，再多读 1,024 枚又会超时。';
    step=r.blocked?1:3
   }
   tone=ok?'right':'miss';if(ok)complete[i]=1;
   if(i===2)verified=ok;
   window.Sfx?.meow(ok?'michi':'koko',ok?'success':'curious',{priority:true,level:.47})
  }
  root.onclick=e=>{
   const btn=e.target.closest('[data-shift]');if(!btn||!root.contains(btn))return;
   const key=btn.dataset.shift,v=+btn.dataset.value;
   if(key==='tab'){i=v;step=i?1:0;result=tone='';last=-1}
   else if(key==='step')step=v;
   else if(key==='submit')submit(v);
   else{
    if(i===2&&selected()[key]!==v)verified=false;
    selected()[key]=v;last=-1;tone=result='';
    if(i===1)seen|=1<<(selected().parallel+selected().hit*2);
    step=key==='parallel'?1:3;
    window.Sfx?.play('pop',.24)
   }
   persist();draw();
   const control=root.querySelector('[data-shift="'+key+'"][data-value="'+v+'"]');
   control?.focus({preventScroll:true});
   if(key==='tab'){
    $('.shift-scene h2').focus({preventScroll:true});
    root.scrollIntoView({block:'start',behavior:'instant'})
   }
   if(key==='submit')$('.shift-answer').scrollIntoView({block:'nearest',behavior:'instant'})
  };
  draw()
 }
 return Object.freeze({run,count,restore,mount,sources})
})();
