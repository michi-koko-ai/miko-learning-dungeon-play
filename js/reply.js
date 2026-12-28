/* A live language-model experiment. Local, fully reproducible, no network.
   Only the current choices and number of turns survive a tab reload. */
window.ReplyShop=(()=>{
 'use strict';
 const M=window.ReplyModel,T=M.tokens;
 const {choices,pick,f,percent}=window.ReplyLens;
 const lessons={1:5,2:13,3:3,5:0,8:0};
 const refs=[
  ['Hugging Face · How caching works','https://huggingface.co/docs/transformers/cache_explanation','在缓存示意图中找出每层留下的 K、V。下一枚查询还能看见几格？'],
  ['GQA · Ainslie 等','https://arxiv.org/abs/2305.13245','对照论文图 2。四个查询头拆成两组时，实际存几份键和值？'],
  ['RMSNorm · Zhang 与 Sennrich','https://arxiv.org/abs/1910.07467','与 LayerNorm 并排看。哪一步没有再减均值？'],
  ['RoFormer · Su 等','https://arxiv.org/abs/2104.09864','找第 3 节的二维旋转。为什么查询和键一起转，仍能反映相对位置？'],
  ['GLU Variants · Shazeer','https://arxiv.org/abs/2002.05202','对照 SwiGLU 的公式。两个输入投影中，哪一支经过了激活函数？'],
  ['Meta · Llama 3 的参考实现','https://github.com/meta-llama/llama3/blob/main/llama/model.py','搜 apply_rotary_emb、cache_k 和 FeedForward。试着沿调用次序把一层串起来。'],
  ['vLLM · Automatic Prefix Caching','https://docs.vllm.ai/en/latest/design/prefix_caching/','找父块与完整块的说明。七格共同前缀，在每块四格的实现里能直接借几格？']
 ];
 const key='miko-reply-lab-v1';
 const pairs=[[1,2],[2,1],[1,3],[3,1],[2,3],[3,2]];
 const defaults=()=>({pair:0,left:0,right:1,who:1,at:0,guess:-1,show:'run',tab:1,axis:0,layer:0,head:1,unit:0,pairAxis:0,shift:0,query:-1,focus:7,part:0,rank:0,check:false,mode:0,vote:-1,difference:19});
 function restore(){
  const s=defaults();
  try{
   const x=JSON.parse(sessionStorage.getItem(key));
   if(!x||x.v!==1)return s;
   for(const [k,cap]of Object.entries({pair:5,left:2,right:2,who:1,guess:2,tab:3,axis:15,layer:1,head:3,unit:31,pairAxis:1,shift:1,part:3,rank:13,mode:1,vote:2,difference:23}))
    if(Number.isInteger(x[k])&&x[k]>=0&&x[k]<=cap)s[k]=x[k];
   if(s.guess>=0&&Number.isInteger(x.at)&&x.at>=1&&x.at<=4){
    s.at=x.at;s.show=['lens','edit'].includes(x.show)?x.show:'run';s.check=!!x.check;
    for(const k of ['query','focus'])if(Number.isInteger(x[k])&&x[k]>=0&&x[k]<11+s.at)s[k]=x[k]
   }
  }catch{}
  return s
 }
 const prompt=s=>M.prompt(pairs[s.pair][0],s.left+5,pairs[s.pair][1],s.right+5,pairs[s.pair][s.who]);
 function link(floor,shop=false){
  return `<a class="rp-invite" href="#reply-${shop?'shop':'f'}${floor}"><span class="rp-stamp" aria-hidden="true"></span><span>
    <b>夜班回信铺 · 选修 →</b>${floor===8?'改一格订单，算出能借几格缓存。':'让一个两层小模型逐枚写出回信。'}</span></a>`
 }
 const chip=(id,i,cls='')=>`<span class="rp-chip ${cls}"><small>${i+1}</small>${T[id]}</span>`;
 const button=(act,label,css='',v=0)=>`<button type="button" class="${css}" data-rp="${act}" data-v="${v}">${label}</button>`;
 const floorLink=n=>'#lesson-f'+n+(lessons[n]?'-'+lessons[n]:'');
 const profiles=[0,1,2].map(i=>`<span class="bt-profile guest-${i}" aria-hidden="true"></span>`);
 function launch(s,ids){
  const [a,b]=pairs[s.pair];
  return `<div class="rp-work">
   <section class="rp-setup">
    <h2>今晚，谁的饭团先出炉？</h2>
    <p>选好两份口味，再指定要给谁回单。可以点同一种。</p>
    <div class="rp-diners">${[a,b].map((id,i)=>`<div><b>${profiles[id-1]}${T[id]}</b>
     ${choices(i?'right':'left',T.slice(5,8),s[i?'right':'left'])}</div>`).join('')}</div>
    <div class="rp-line"><strong>给谁回单</strong>${choices('who',[T[a],T[b]],s.who)}</div>
    <details><summary>换客人或换座位</summary>
     ${pick('pair','从左到右',pairs.map(p=>T[p[0]]+' 和 '+T[p[1]]),s.pair)}
    </details>
   </section>
   <section class="rp-ticket">
    <div class="rp-line"><b>交给模型的 12 枚词元</b><span class="rp-tag">订单</span></div>
    <div class="rp-strip">${ids.map((id,i)=>chip(id,i,[3,7,10].includes(i)?'rp-fresh':'')).join('')}</div>
    <p class="rp-foot">每格是一枚词元。这里用固定的小词表。「〈始〉」表示开头，标点也各占一格。</p>
    <div class="rp-question">
     <h3>读完这张单，第一次前向计算能直接选出几枚回信？</h3>
     ${choices('guess',['0 枚','1 枚','一整句'],-1)}
     <p class="rp-foot">点一下就开机，猜错不扣心。</p>
    </div>
   </section>
  </div>`
 }
 function accounting(runs,check){
  const dense=runs.map(r=>r.cache.ids.length),cached=runs.map(r=>r.records.length);
  const sum=a=>a.reduce((x,y)=>x+y,0),stored=dense.at(-1);
  let output='';
  // Run the control experiment only on demand. These extra computations
  // are excluded from the counts of each alternative generation strategy.
  if(check){
   const deltas=runs.map(r=>M.distance(r.logits,M.forward(r.cache.ids).logits));
   output=`<div class="rp-check" role="status">${runs.length} 轮共 ${runs.length*T.length} 个分数，最大绝对差为 ${Math.max(...deltas)}。两条路径在这里逐项一致。<br>验证时另跑了全量计算。下表把两种生成方案分开计数。</div>`
  }
  return `<section class="rp-bill">
    <h3>每一层为几格计算了新状态？</h3>
    <div class="rp-account">${[cached,dense].map((values,i)=>`<div>
     <div class="rp-line"><b>${i?'从头算':'有缓存'}</b><span>${values.length===1?'':values.join(' + ')+'　'}<b>${sum(values)} 格</b></span></div>
     <div class="rp-bars">${values.map((n,j)=>`<i style="width:${100*n/sum(dense)}%" title="第 ${j+1} 轮 · ${n} 格"></i>`).join('')}</div>
    </div>`).join('')}</div>
    <p>${runs.length===1?'第一轮都读 12 格，还没省下计算。':'旧格的 K 和 V 已经存好。新格仍要和前面的键匹配，也要读它们的值。'}计算行数只统计新状态，不能直接换算成加速倍数。</p>
    ${check?output:button('verify','重算整段，逐项核对分数','rp-quiet')}
    <details><summary>看看代价 · 存下了多少数？</summary>
     <p>每个位置每层都有 K、V 两类向量。每类有 2 个头，每头 4 个数。两层合计每格 2 × 2 × 4 × 2 = 32 个数。</p>
     <strong>${stored} 格 × 32 = ${stored*32} 个数</strong>
     <p>若按每个数 2 字节存储，内容本身需要 ${stored*64} 字节。这里用 JavaScript 数值运算，还保留教学图解，不用这个估算代替浏览器实测内存。</p>
     <p>此处统计的是普通生成需要的 KV。查看图解时保留的 Q、分数和中间向量另算。</p>
    </details>
   </section>`
 }
 function generate(s,runs){
  const r=runs.at(-1),n=runs.length,ids=r.cache.ids;
  const emitted=runs.map(x=>x.pick),last=T[emitted.at(-1)],stop=r.pick===13;
  const received=T[ids[10]],flavorSlot=s.who?8:4;
  const follow=n===1?((s.guess===1?'猜对了！':'第一轮就能选出一枚。')+'模型在最后的「：」位置算出下一枚的分数。'):
   ('刚才选的「'+T[ids.at(-1)]+'」这轮才成为输入。');
  return `<div class="rp-line rp-caption"><b>回给 ${received} · 第 ${n} 轮</b>
   ${button('menu','改订单')}</div>
   <div class="rp-work">
    <section class="rp-ticket rp-running">
     <div class="rp-line"><h2>${n===1?'读单 · Prefill':'续写 · Decode'}</h2>
      <span class="rp-tag">新算 ${r.records.length} 格</span></div>
     <div class="rp-strip">${ids.map((id,i)=>chip(id,i,i<r.keep?'rp-old':'rp-fresh')).join('')}</div>
     <p class="rp-foot">${r.keep?'米色 '+r.keep+' 格借用旧键值，青色 1 格新算。':'这 12 格都写进了两层键值缓存（KV cache）。'}</p>
     <div class="rp-spout" aria-hidden="true">↓</div>
     <div class="rp-paper" aria-live="polite"><small>${stop?'已出单':'逐枚出单'}</small>
      <div>${emitted.map((id,i)=>`<strong class="${i===n-1?'rp-arrive':''}">${T[id]}</strong>`).join('')}</div>
     </div>
     <p class="rp-answer">${follow}${stop?'模型选出了停止符。它是本次生成的最后一枚，无须再送回去。':n===1?'第 '+flavorSlot+' 格的「'+last+'」来自订单。回信的「'+last+'」要等下一轮才写进第 13 格。':'刚选的「'+last+'」要等下一轮才写进第 '+(ids.length+1)+' 格。'}</p>
     <div class="rp-controls">${n>1?button('prev','上一步'):''}
      ${stop?button('challenge','换一道口味，试试缓存 →','rp-primary'):button('next','送回「'+last+'」，再写一枚 →','rp-primary')}
     </div>
    </section>
    <div class="rp-results">
     <section class="rp-slip">
      <div class="rp-line"><b>这一轮选了「${last}」</b><strong>${percent(r.probs[r.pick])}</strong></div>
      <p>${stop?'给 '+received+' 的回信是「'+emitted.slice(0,-1).map(i=>T[i]).join('')+'」':'两层计算后，用最后一格给 14 个候选打分。取分数最高的一枚。'}</p>
      <div class="rp-controls">${button('inspect','拆开两层看计算','rp-quiet',0)}${button('inspect','看全部分数','',3)}</div>
     </section>
     ${accounting(runs,s.check)}
     ${stop?'':button('challenge','直接试试改单 →','rp-nudge')}
    </div>
   </div>`
 }
 function edits(s,order,first){
  const edited=order.slice(),at=(s.who^s.mode)?7:3;
  edited[at]=5+(order[at]-5+1)%3;
  const target=T[order[10]],who=T[order[at-2]],open=s.vote!==-1;
  const r=open?M.compare(order,edited,first):null;
  const take=r&&`<section class="rp-evidence">
    <h3>${s.vote===1?'正好！':s.vote===0?'从头算也安全，但省得更少。':'第 '+(at+1)+' 格已经换了。'}能完整借用前 ${at} 格。</h3>
    <div class="rp-triplet">
     ${[['沿用旧的 11 格',r.stalePick],['只借前 '+at+' 格',r.safePick],['全部重算',r.freshPick]].map(([title,id],j)=>`<div><small>${title}</small><strong>${T[id]}</strong><span>${j?'与全算一致':s.mode?'碰巧同词':'错单'}</span></div>`).join('')}
    </div>
    <p>${s.mode?'改的是另一位顾客的口味，得分最高的词没变。逐项对照旧单和新单，14 个分数的最大差却有 '+f(r.drift,5)+'。':'强行借旧单前 11 格，只重算末尾标点，模型读到的还是旧口味。'}</p>
    <p>只借开头 ${at} 格，从第 ${at+1} 格算起，与全量重算的 14 个分数最大差为 ${r.error}。</p>
    <h4>改动是在哪一层传开的？</h4>
    <div class="rp-changes">${r.changes.map((row,l)=>`<div><strong>第 ${l+1} 层</strong>
     <div>${row.map((v,i)=>`<button type="button" data-rp="difference" data-v="${l*12+i}" class="${v?'rp-changed':''}" aria-pressed="${s.difference===l*12+i}"><small>${i+1}</small>${T[edited[i]]}<b>${v?'变':'同'}</b></button>`).join('')}</div></div>`).join('')}</div>
    <p class="rp-foot rp-difference" role="status">${difference(r,s.difference)}</p>
    <p>第一层做键和值时，每格刚查完自己的嵌入。只换一个同位置词元，其他格在这一层的 K、V 没有变。等它们读过前文，第二层的输入就可能变。这里从第 ${at+1} 格开始，每格的第二层 KV 都有分量改变。</p>
    <details><summary>服务器也一定能借到 ${at} 格吗？</summary>
     <p>这家店一格一格保存。假如服务器只借完整的四格块，${at} 格连续前缀只能借 ${Math.floor(at/4)*4} 格，余下 ${at%4} 格也要重算。还要核对模型版本、位置、注意力规则等是否一致，并且旧块仍在。</p>
    </details>
    ${button('scenario',s.mode?'改回取餐人的口味':'试试只改另一位的口味 →','rp-primary',1-s.mode)}
   </section>`;
  return `<div class="rp-line rp-caption"><b>改单挑战 · 给 ${target} 回单</b>${button('back','回收据')}</div>
   <section class="rp-edit">
    <h2>只改一格，后面的旧计算还能用吗？</h2>
    ${choices('scenario',['改取餐人的口味','改另一位的口味'],s.mode)}
    <p>${who} 把${T[order[at]]}改成${T[edited[at]]}。只有第 ${at+1} 格变了，其余文字和位置都一样。现在要重新算出第一枚。</p>
    <div class="rp-strip">${edited.map((id,j)=>chip(id,j,at===j?'rp-changed':open&&j<at?'rp-fresh':'')).join('')}</div>
    <h3>从开头起，最多能安全复用几格的两层 KV？</h3>
    ${choices('vote',['0 格',at+' 格','11 格'],s.vote)}
    ${open?take:'<p class="rp-foot">先选一个数字，让模型分别按三种办法出单。</p>'}
   </section>`
 }
 function difference(result,i){
  const l=Math.floor(i/12),p=i%12,value=result.changes[l][p];
  return '第 '+(l+1)+' 层 · 第 '+(p+1)+' 格，K 和 V 的 16 个数中，最大绝对差为 '+(value&&value<.00001?value.toExponential(3):f(value,5))+'。点任一格检查。'
 }
 function mount(app,{nav,from=2,shop=false}){
  const back=shop?'#onigiri-f'+from:floorLink(from),place=shop?'饭团店':'第 '+from+' 层图解';
  let s=restore(),runs=[],ids=prompt(s);
  const run=()=>runs.push(M.next(ids,runs.at(-1)));
  for(let j=0;j<s.at;j++)run();
  app.innerHTML=nav('book')+`<main class="rp-page">
    <div class="rp-nav rp-line"><a href="${back}">‹ 回${place}</a><span>选修 · 不占闯关进度</span></div>
    <header class="rp-header"><div><span>夜班回信铺　/　因果语言模型</span>
     <h1>一张订单，怎么变成一封回信？</h1>
     <p>两只猫带你看一次真实的小模型推理。所有计算都在你的设备上完成。</p></div>
     <img src="img/reply.webp" alt="Michi 按住订单，Koko 在夜晚的饭团铺接过刚出炉的饭团">
    </header>
    <section class="rp-stage" tabindex="-1"></section>
    <details class="rp-origin"><summary>这个模型学过什么？</summary>
     <p>我们从零训练了一个两层解码器。三位客人任选两位排好，共 6 种座次。两人各有 3 种口味，回单给其中一位，共 6 × 3 × 3 × 2 = 108 张订单。模型训练时见过全部订单。这里检验的是计算过程，没有测试它能否处理陌生句子。</p>
     <p>固定词表里有 14 项。训练时给定正确的前文，学习依次预测口味、饭团、句号、停止符。每步比较下一枚分布和正确目标。推理时只给原订单，模型每轮把自己的选择接回去。停止符一出来就结束。</p>
     <p>5,136 个参数包括 224 个嵌入数、两层各 2,336 个数、16 个最终归一化增益和 224 个读出权重。每层有 4 个查询头和 2 个键值头。真实模型的分词、维度、层数、位置处理和采样策略可能不同。</p>
     <p>这里用 JavaScript 逐位置求值，方便拆开每一步。实际服务预填充时通常会并行处理这些位置。关卡里的数字只代表这个小模型。</p>
     <a href="#onigiri">去饭团店，亲手调整另一个模型的 9 个参数 →</a>
    </details>
    <details class="rp-origin"><summary>对着论文和代码再算一遍</summary>
     ${refs.map(([name,url,ask])=>`<p><a href="${url}" target="_blank" rel="noopener noreferrer">${name} ↗</a><br>${ask}</p>`).join('')}
    </details>
    <footer class="rp-line"><a href="${back}">回到${place} →</a>${button('reset','重开本实验')}</footer>
   </main>`;
  const root=app.querySelector('.rp-page'),stage=root.querySelector('.rp-stage');
  function paint(action,origin){
   const details=[...stage.querySelectorAll('details')].map(x=>x.open);
   const pos=origin?.getBoundingClientRect().top;
   const selector=origin?'[data-rp="'+action+'"]'+(origin.dataset.v===undefined?'':'[data-v="'+origin.dataset.v+'"]'):'';
   stage.innerHTML=!s.at?launch(s,ids):s.show==='lens'?ReplyLens.draw(runs,s):s.show==='edit'?edits(s,ids,runs[0]):generate(s,runs);
   if(!action)return;
   const el=selector&&stage.querySelector(selector);
   const stay=el&&['left','right','pair','who','focus','part','unit','axis','head','layer','query','rank','difference','vote','shift','pairAxis'].includes(action);
   if(stay){
    [...stage.querySelectorAll('details')].forEach((d,i)=>{if(details[i])d.open=true});
    el.focus({preventScroll:true});
    window.scrollBy({top:el.getBoundingClientRect().top-pos,behavior:'instant'});
    if(action==='focus')stage.querySelector('.rp-part').scrollIntoView({block:'nearest',behavior:'instant'});
    if(action==='vote')stage.querySelector('.rp-evidence h3').scrollIntoView({block:'nearest',behavior:'instant'})
   }else{
    const anchor=action==='verify'?stage.querySelector('.rp-check'):stage;
    anchor.tabIndex=-1;anchor.focus({preventScroll:true});anchor.scrollIntoView({block:action==='verify'?'nearest':'start',behavior:'instant'})
   }
   try{sessionStorage.setItem(key,JSON.stringify({...s,v:1}))}catch{}
  }
  function update(el){
   const act=el.dataset.rp,v=el.tagName==='SELECT'?+el.value:+el.dataset.v;
   if(['who','left','right','pair'].includes(act)){s[act]=v;ids=prompt(s)}
   else if(act==='guess'){
    s.guess=v;run();s.at=runs.length;
    window.Sfx?.meow(v===1?'michi':'koko',v===1?'success':'retry',{level:.33})
   }else if(act==='next'&&runs.at(-1)?.pick!==13){
    run();s.at=runs.length;s.query=-1;s.focus=s.who?7:3;
    if(runs.at(-1).pick===13)window.Sfx?.meow('koko','success',{level:.45});
    else window.Sfx?.play('bell',.32)
   }else if(act==='prev'&&s.at>1){
    runs.pop();s.at=runs.length;s.query=-1;s.focus=s.who?7:3
   }else if(act==='verify')s.check=true;
   else if(act==='inspect'){
    s.show='lens';s.tab=v;s.layer=0;s.focus=s.who?7:3;s.query=-1;s.rank=0
   }else if(act==='handoff'){
    s.layer=1;s.tab=0
   }else if(act==='challenge'){
    s.show='edit';s.vote=-1;s.mode=0
   }else if(act==='scenario'){s.mode=v;s.vote=-1}
   else if(act==='vote'){
    s.vote=v;s.difference=12+((s.who^s.mode)?7:3);
    window.Sfx?.play(v===1?'shine':'pop',.28)
   }else if(act==='back')s.show='run';
   else if(act==='reset'||act==='menu'){
    const {pair,left,right,who}=s;
    s=defaults();if(act==='menu')Object.assign(s,{pair,left,right,who});
    runs=[];ids=prompt(s)
   }else if(['axis','unit','layer','head','query','focus','part','tab','rank','difference','shift','pairAxis'].includes(act))s[act]=v;
   else return;
   paint(act,el)
  }
  root.addEventListener('click',e=>{const el=e.target.closest('button[data-rp]');if(el&&root.contains(el))update(el)});
  root.addEventListener('change',e=>{if(e.target.matches('select[data-rp]'))update(e.target)});
  paint();window.scrollTo({top:0,behavior:'instant'})
 }
 return {mount,link,refs}
})();
