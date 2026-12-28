/* 飯団屋. All state is local to this optional experiment. No experience,
   item or main-quest flags are granted by opening or replaying it. */
window.BentoShop=(()=>{
 'use strict';
 const B=window.BentoModel,{guests,tastes,seats}=B;
 const fmt=(x,d=3)=>String(+x.toFixed(d)),percent=x=>fmt(x*100,1)+'%';
 const vector=row=>'['+row.map(x=>fmt(x)).join(', ')+']';
 const refs=[
  ['Attention Is All You Need · 第 3.2.1 节','https://arxiv.org/pdf/1706.03762','把文中的 QKᵀ、√dₖ 与三张单上的点积、√3 对上，再看 A 如何乘上 V。'],
  ['Google 机器学习速成课 · 划分数据集','https://developers.google.com/machine-learning/crash-course/overfitting/dividing-datasets','练习单和新单有什么重复？如果用这 54 次结果反复挑规则，还能拿它们估计新店的表现吗？']
 ];
 const profile=i=>`<span aria-hidden="true" class="bt-profile guest-${i}"></span>`;
 const label=(i)=>`<span class="bt-tag">${profile(i)}${guests[i]}</span>`;
 function onigiri(t){
  const filling=[
   '<circle cx="36" cy="15" r="9" fill="#c23e35" stroke="#94352a" stroke-width="1.3"/><path d="M31 13q3-5 8-3" fill="none" stroke="#ffa398" stroke-width="2.2"/>',
   '<path d="M22 18l6-8 13-3 9 9-6 5-11-3-7 4z" fill="#f08c58" stroke="#b35a3c" stroke-width="1.4"/><path d="M26 14l14 2m-8-6 12 3" stroke="#ffd9ac" stroke-width="2"/>',
   '<g fill="none" stroke="#3e663e" stroke-width="4" stroke-linecap="round"><path d="M25 15q18-12 22 2M27 20q9-9 19-1M32 11q2 8 10 12"/><path d="M26 18l15-6" stroke="#789948" stroke-width="2"/></g>'
  ][t];
  return `<svg viewBox="0 0 72 62" role="img" aria-label="${tastes[t]}饭团" class="bt-rice"><ellipse cx="36" cy="56" rx="32" ry="5" fill="#7a4a2221"/><path d="M8 38L25 13Q36-1 47 13L64 38Q73 55 54 56H18Q-1 55 8 38Z" stroke="#b69462" fill="#fffdf4" stroke-width="1.6"/><path d="M10 41Q12 51 22 51H50Q61 51 62 41Q67 54 54 54H18Q5 54 10 41" fill="#efdcb2"/><g fill="none" stroke-linecap="round" stroke-width="2.4" stroke="#eed9ae">${[[15,37],[19,29],[23,39],[31,25],[48,27],[53,35],[56,43],[39,27],[20,46]].map(([x,y],i)=>`<path d="M${x} ${y}l${i%2?2:-2} 2"/>`).join('')}</g><path d="M25 33q11-3 22 0l1 23H24z" fill="#28473d"/><path d="M29 36v17m4-15v13" stroke="#55796c" stroke-width="2.3"/>${filling}</svg>`
 }
 function buttons(action,options,active,css=''){
  return `<div class="bt-row ${css}">${options.map((text,i)=>`<button type="button" data-bt="${action}" data-v="${i}" ${i===active?'aria-pressed="true"':active===null?'':'aria-pressed="false"'}>${text}</button>`).join('')}</div>`
 }
 function diagram(model,s){
  const order=B.orders[s.order],table=(s.sample?B.heldTables:B.trainTables)[s.flavor],cards=B.slips(order,table);
  const {weights,pick,probs,scores,query}=B.predict(model,s.guest,cards,s.identity);
  const ok=pick===table[s.guest],correct=seats.filter(q=>B.predict(model,q,cards,s.identity).pick===table[q]).length;
  const mark=weights.indexOf(Math.max(...weights));
  const color=pick===null?'tie':ok?'right':'miss';
  const focus=order.indexOf(s.guest),target=s.identity?s.guest:focus;
  const predicted=pick===null?'三份并列，先不出餐':guests[s.guest]+' 收到'+tastes[pick]+'饭团';
  const current=`<div class="bt-select"><span>替谁取餐？</span>${buttons('guest',guests,s.guest)}</div>
   <div class="bt-graph ${color}">
    <div class="bt-order">${label(s.guest)}<span>的查询 Q</span></div>
    <svg viewBox="0 0 330 49" class="bt-threads" preserveAspectRatio="none" aria-hidden="true">
    ${weights.map((a,i)=>`<path d="M165 0 C165 24 ${55+110*i} 17 ${55+110*i} 49" pathLength="100" stroke="${i===mark&&pick!==null?'#b65732':'#50816e'}" stroke-width="${1+8*a}" fill="none"/>`).join('')}</svg>
    <div class="bt-tickets">${cards.map(({guest,taste},j)=>`<div data-guest="${guest}" class="bt-slip ${pick===taste?'bt-winner':''}">
     <strong>${percent(weights[j])}</strong><small>K · ${s.identity?guests[guest]:'座位 '+(j+1)}</small>
     ${profile(guest)}<span>${guests[guest]}</span>${onigiri(taste)}<span>${tastes[taste]}</span>
     </div>`).join('')}</div>
    <div class="bt-verdict" role="status"><div><strong>${predicted}</strong><span>${pick===null?'先练一轮，看看哪条线会变粗。':(ok?'送对了。':'送错了。')+guests[s.guest]+' 点的是'+tastes[table[s.guest]]+'。'}</span></div>
     <b>${pick===null?'待取餐':'本桌 '+correct+' / 3'}</b></div>
   </div>`;
  const equation=`<details class="bt-derive">
    <summary>把学到的 9 个数摊开看</summary>
    <p>行代表来取餐的顾客，列对应${s.identity?'订单上的名字':'单子的位置'}。以 ${guests[s.guest]} 的名义提问，取高亮的这一行作为 Q。</p>
    <table><caption>查询投影矩阵 W<sub>Q</sub> · 第 ${s.epoch} 轮</caption>
     <thead><tr><th>W<sub>Q</sub></th>${seats.map(j=>'<th scope="col">'+(s.identity?guests[j]:'座 '+(j+1))+'</th>').join('')}</tr></thead>
     <tbody>${model.map((row,i)=>`<tr class="${i===s.guest?'bt-focus':''}"><th scope="row">${guests[i]}</th>${row.map((a,j)=>`<td class="${i===s.guest&&j===target?'bt-entry':''}">${fmt(a)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <p>沿着写有 ${guests[s.guest]} 名字的第 ${focus+1} 张订单看。键 K 只在第 ${target+1} 格写 1，其余为 0，所以点积只读到表中标出的那个数。</p>
    <div class="bt-math">Q = ${vector(query)}<br>K = ${vector(B.unit(target))}<br>Q · K ÷ √3 ≈ ${fmt(scores[focus])}</div>
    <p>三张单的匹配分数先取指数，再分别除以三项之和。这一步叫 softmax。每条线的粗细表示分到的权重。</p>
    <div class="bt-math">分数　${vector(scores)}<br>权重　${vector(weights)}</div>
    <p>值 V 记录口味。按梅子、鲑鱼、昆布的顺序，每单只有一种口味为 1。本桌三种各一份，${tastes[table[s.guest]]}只出现在第 ${focus+1} 张单。加权相加后，它分到 ${percent(probs[table[s.guest]])}。</p>
    <div class="bt-math">∑ 权重 × V　≈ ${vector(probs)}</div>
    <p>这个实验直接从三种口味中取最高分。普通语言模型还会把很多个头的结果写回向量，经过更多层，再投影到整个词表。</p>
   </details>`;
  return {current,equation,correct}
 }

 // In both cases the three V vectors are identical, in identical order.
 // Only a representation that preserves customer identity can tell them apart.
 function twin(models,identity=false){
  const W=models[+identity],{same,conflicts}=B.overlap(W,identity);
  const panels=[[B.orders[0],B.trainTables[0]],[B.orders[1],B.heldTables[2]]];
  const cards=panels.map(([order,foods],i)=>{
   const slips=B.slips(order,foods),{pick}=B.predict(W,0,slips,identity);
   return `<div class="bt-match">
     <b>${i?'盲测 · 两人换座又换口味':'练习 · 大家各坐原位'}</b>
     <div class="bt-match-list">${slips.map(({guest,taste},j)=>
      `<div class="${taste===pick?'bt-picked':''}">
       <span>${identity?guests[guest]:'座位 '+(j+1)}</span>${onigiri(taste)}<span>${tastes[taste]}</span>
      </div>`).join('')}</div>
     <p class="${pick!==foods[0]?'bt-miss':''}">Michi 拿到${tastes[pick]} · ${pick===foods[0]?'送对了':'她点的是'+tastes[foods[0]]}</p>
    </div>`
  });
  return `<div class="bt-match-pair">${cards.join('')}</div>
   <p>${identity?'第一张单现在写着 Koko，第二张才是 Michi 的。键 K 跟人走，模型也就改选了第二张单。':'两次都在问 Michi 的饭团。把名字藏起来，查询 Q、座位 K、口味 V 全都一样。答案却从梅子变成了鲑鱼。练再多轮，模型也分不清这两桌。'}</p>
   <p class="bt-tally">${identity?'以名字为键，54 次取餐中，与练习的 Q、K、V 全部相同的有 '+same+' 次。':'以座位为键，54 次取餐中有 '+same+' 次的 Q、K、V 与练习相同，其中 '+conflicts+' 次的正确答案变了。'}</p>`
 }

 function report(models,s){
  if(!s.tested)return '';
  const [seat,name]=models.map((w,i)=>B.evaluate(w,!!i));
  return `<section class="bt-report" tabindex="-1">
    <p class="bt-kicker">留出菜单 · 固定全部参数</p>
    <h2>练习都是 9 / 9，换桌后呢？</h2>
    <div class="bt-comparison">${[seat,name].map((m,i)=>`<div><strong>${i?'看名字':'看座位'}</strong><span><i style="width:${100*m.hits/m.total}%"></i></span><b>${m.hits} / ${m.total}</b></div>`).join('')}</div>
    <p>三套菜单都没拿来训练。每套换六种座次，每桌问三位顾客，共 3 × 6 × 3 = 54 次取餐。看座位的方法只在顾客还坐原位时碰巧正确。</p>
    <section class="bt-twins">
     <h3>桌上的饭团没变，为什么要换一份给 Michi？</h3>
     <p>Michi 和 Koko 既换座又互换了口味。试着只给模型看座位，再让它看单上的名字。</p>
     ${buttons('pair',['只看座位','看单上的名字'],0)}
     <div class="bt-replay" aria-live="polite">${twin(models)}</div>
    </section>
    <details><summary>按座次查每一组的错单</summary>
     <table><caption>每行 9 次取餐</caption><thead><tr><th>座次 · 从左到右</th><th>看座位</th><th>看名字</th></tr></thead><tbody>
     ${B.orders.map((order,i)=>`<tr><td><button type="button" data-bt="order" data-v="${i}">${order.map(j=>guests[j]).join(' · ')} ↗</button></td><td>${seat.byOrder[i]} / 9</td><td>${name.byOrder[i]} / 9</td></tr>`).join('')}
     </tbody></table>
     <p>点一行，回柜台用这组座次复现。新菜单按 Michi、Koko、雪团的顺序分别是${B.heldTables.map(xs=>'「'+xs.map(x=>tastes[x]).join('、')+'」').join('、')}。</p>
    </details>
    <div class="bt-takeaway">${profile(1)}<p>换成两位同名的顾客，名字还能唯一定位订单吗？</p></div>
    <details><summary>想好再核对</summary><p>同名会得到一样的键，查询无法靠它区分两人。可以改用每单唯一的取餐号，再专门用同名订单测试。这里只证明了这两种键在这组简化题上的差别。</p></details>
   </section>`
 }
 function trainer(s,stats){
  const open=s.guess>=0;
  let intro='';
  if(!s.epoch){
   intro=`<p class="bt-kicker">第一步　·　训练 Training</p><h2>给 ${guests[s.guest]} 送哪一份？</h2>
    <p>三位常客每天换口味，却总坐老位置。新来的小模型还没学过，9 个参数都是 0。它觉得三张订单一样合适。</p>
    <button type="button" data-bt="train" class="bt-primary">拿 9 张单练一轮 →</button>
    <p class="bt-help">练习时有答案。每轮用三套菜单，轮流给三位顾客取餐，再调整这 9 个数。</p>`
  }else if(!open){
   intro=`<p class="bt-kicker">第二步　·　先猜结果</p><h2>练习全对，换座还行吗？</h2>
    <p>开店前，我们给两个模型指定了不同的线索。一个用座位找单，一个用名字。Michi 一直坐左边，Koko 坐中间，雪团坐右边。两个模型都全对，连学到的 9 个数也一样。</p>
    <p>只看练习成绩，分得出哪种办法更可靠吗？现在让 Michi 和 Koko 换座，订单跟人走。</p>
    <p class="bt-question">若模型只看座位，三份里能送对几份？</p>
    ${buttons('guess',['0 份','1 份','2 份','3 份'],null,'bt-guesses')}
    <p class="bt-help">点一个猜想就换座。猜错不扣心。</p>`
  }else{
   intro=`<p class="bt-kicker">第三步　·　推理 Inference</p><h2>只换一种找单的办法</h2>
    <p class="bt-answer">${s.guess===1?'你猜对了！':'你猜了 '+s.guess+' 份。'}第一次换座时，只看座位会送对 1 份。只有雪团还在原位。</p>
    <p>两个模型的参数都已固定。切到用名字作键 K 的模型，粗线跟着谁走？</p>
    ${buttons('key',['看座位','看名字'],Number(s.identity),'bt-key')}
    <div class="bt-actions"><button type="button" data-bt="seat">再换座次</button><button type="button" data-bt="taste">再换口味</button></div>
    <button type="button" data-bt="test" class="bt-primary">${s.tested?'查看 54 次结果 ↓':'用留出的菜单测 54 次 →'}</button>`
  }
  return intro+`<div class="bt-metrics">
   <div><span>训练轮数</span><strong>${s.epoch}</strong></div>
   <div><span>练习答对</span><strong>${s.epoch?stats.hits+' / 9':'未作答'}</strong></div>
   <div><span>平均损失</span><strong>${fmt(stats.loss)}</strong></div>
  </div>
  ${s.epoch&&!open?`<div class="bt-actions"><button type="button" data-bt="train" ${s.epoch>=B.limit?'disabled':''}>${s.epoch>=B.limit?'已练 12 轮':'再练一轮'}</button><button type="button" data-bt="max" ${s.epoch>=B.limit?'disabled':''}>练到 12 轮</button></div><p class="bt-help bt-confidence">答对的份数一样，继续练习会让模型对原座次更有把握。看看正确订单的权重。</p>`:open?'<p class="bt-help bt-inference-hint">改变座次和口味只会重新计算输出。训练轮数与训练损失保持不变。</p>':''}
  <details class="bt-loss"><summary>这九个数怎么学出来？</summary>
   <p>模型每次拿到一位顾客的查询和三张完整的订单。每种口味只有一份。给正确口味的概率越小，损失 −ln p 越大。每轮把九次练习的损失取平均，再沿负梯度更新一次参数。</p>
   <p>开始时每种口味占 ⅓，损失约 1.099。练一轮后，原座位上正确口味约占 57.6%，损失降到 0.551。答对看谁排第一，损失还关心概率有多大。</p>
   <details><summary>手算第一次更新</summary>
    <p>以 Koko 为例，正确单总是第二张。Q 的三项初值都是 0。键在对应位置为 1，其余为 0。除以 √3 后做 softmax，三张各得 ⅓。</p>
    <div class="bt-math">梯度 = (预测 − 目标) ÷ (3√3)<br>Q 新 = Q 旧 − 9 × 梯度<br>≈ [−0.577, 1.155, −0.577]</div>
    <p>目标为 [0, 1, 0]。九例中有三例查 Koko，平均后占 ⅓。这里学习率设为 9，仅用于这个微型例子。新 Q 除以 √3 后，第二项比另外两项大 1，因此占 e ÷ (e + 2)。</p>
   </details>
   <p>练习菜单依次为${B.trainTables.map(xs=>'「'+xs.map(x=>tastes[x]).join('、')+'」').join('、')}，按 Michi、Koko、雪团排列。两个模型只在如何表示键上不同。练习时每人都坐在固定位置，所以它们学出的数完全相同。</p>
  </details>`
 }

 function mount(app,{nav,from=2,initial,store}){
  let s=B.restore(initial);
  // Rebuild once on reload from the training counter. Playing with inference
  // controls below never trains a model or passes labels to predict().
  let models=[B.learn(s.epoch),B.learn(s.epoch,true)],stats=B.batch(models[0]);
  const back=from===1?'#lesson-f1-1':'#lesson-f2-8';
  app.innerHTML=nav('book')+`<main class="bt-page">
   <div class="bt-nav"><a href="${back}">‹ 回第 ${from} 层图解</a><span>选修 · 不影响通关</span></div>
   <header><div><p class="bt-kicker">饭团店的一天　/　单头注意力</p>
    <h1>换个座位，还认得我吗？</h1>
    <p>亲手训练一个会取餐的小模型。它能看见三张订单，得从里面找到顾客点的饭团。</p>
    </div><div class="bt-shop" role="img" aria-label="Michi、Koko 和雪团守着三种口味的饭团"></div></header>
   <div class="bt-work"><div class="bt-lab"></div><div class="bt-board" tabindex="-1"></div></div>
   <div class="bt-results"></div>
   <div class="bt-exit"><a href="${from===1?'#lesson-f1-2':'#lesson-f2-9'}">继续图解 · ${from===1?'分词':'多头'} →</a><button type="button" data-bt="reset">重开本实验</button></div>
   ${window.ReplyShop.link(from,true)}
   <details class="bt-sources"><summary>这个小模型和语言模型有什么不同？</summary>
    <p>这里在浏览器里实际运行一次单头注意力检索，只有查询投影的 9 个数会学习。三张订单是已知资料，三个值直接表示三种口味。模型能访问所有订单，无须遮住未来的词。它不会生成自由文本。</p>
    ${refs.map(([label,url,q])=>`<p><a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a><br>${q}</p>`).join('')}
   </details>
  </main>`;
  const root=app.querySelector('.bt-page'),lab=root.querySelector('.bt-lab'),board=root.querySelector('.bt-board'),results=root.querySelector('.bt-results');
  const lookup=key=>root.querySelector('[data-bt="'+key+'"]');
  const scroll=el=>{el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',behavior:'instant'})};
  const animate=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  function update(source){
   const old={},expanded=Array.from(root.querySelectorAll('details')).map(d=>d.open);
   const action=source?.dataset.bt;
   const owner=source?.closest('.bt-report');
   if(animate&&['guess','seat','order'].includes(action))for(const tile of board.querySelectorAll('[data-guest]')){
    old[tile.dataset.guest]=tile.getBoundingClientRect().left
   }
   const {current,equation}=diagram(models[+s.identity],s);
   lab.innerHTML=trainer(s,stats);
   board.innerHTML=current+`<div class="bt-caption">${s.sample?'盲测新菜单':'练习菜单'} ${s.flavor+1}　·　上方是权重，下方是口味</div>`+equation;
   if(source===undefined||action==='test'||action==='reset')results.innerHTML=report(models,s);
   const details=root.querySelectorAll('details');
   // The sources block is stable, panels generated above may be replaced.
   if(source)for(const [i,d] of [...details].slice(0,3).entries())d.open=!!expanded[i];
   lookup('reset').disabled=!s.epoch;
   if(!source)return;
   if(action==='guess'||action==='order'){
    board.focus({preventScroll:true});
    if(innerWidth<=780)lookup('key').scrollIntoView({block:'start',behavior:'instant'})
   }else if(action==='test'){
    const outcome=root.querySelector('.bt-report');
    outcome.focus({preventScroll:true});
    outcome.scrollIntoView({block:'start',behavior:'instant'})
   }else if(action==='reset'){
    lookup('train').focus({preventScroll:true});root.scrollIntoView({block:'start',behavior:'instant'})
   }else if(action==='train'||action==='max'){
    const next=lookup('guess');
    if(next){scroll(next);if(innerWidth<=780)root.querySelector('.bt-question').scrollIntoView({block:'start',behavior:'instant'})}
   }else if(!owner){
    const target=source.dataset.v?root.querySelector('[data-bt="'+action+'"][data-v="'+source.dataset.v+'"]'):lookup(action);
    target?.focus({preventScroll:true})
   }
   for(const tile of board.querySelectorAll('[data-guest]')){
    const dx=old[tile.dataset.guest]-tile.getBoundingClientRect().left;
    if(dx&&tile.animate)tile.animate([{transform:'translateX('+dx+'px)'},{transform:'translateX('+(dx*.55)+'px) translateY('+(dx>0?-9:9)+'px)'},{transform:'none'}],{duration:460,easing:'cubic-bezier(.15,.7,.25,1)'})
   }
  }
  root.addEventListener('click',e=>{
   const b=e.target.closest('button[data-bt]');if(!b||b.disabled||!root.contains(b))return;
   const action=b.dataset.bt,k=+b.dataset.v;
   if(action==='pair'){
    const pair=b.closest('.bt-twins');
    pair.querySelectorAll('[data-bt="pair"]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
    pair.querySelector('.bt-replay').innerHTML=twin(models,!!k);
    return
   }
   if(action==='train'||action==='max'){
    if(s.guess>=0||s.epoch===B.limit)return;
    const steps=action==='train'?1:B.limit-s.epoch;
    for(let n=0;n<steps;n++)models=models.map((W,id)=>B.step(W,!!id));
    stats=B.batch(models[0]);s.epoch+=steps;
    window.Sfx?.play('bell',.36)
   }else if(action==='reset'){
    s=B.restore(null);models=[B.learn(0),B.learn(0,true)];stats=B.batch(models[0])
   }else if(action==='guest')s.guest=k;
   else if(action==='guess'&&s.epoch>0&&s.guess<0){
    s.guess=k;s.order=1;s.guest=1;
    window.Sfx?.meow(k===1?'michi':'koko',k===1?'success':'retry',{level:.4})
   }else if(s.guess>=0){
    if(action==='key')s.identity=!!k;
    else if(action==='seat')s.order=(s.order+1)%B.orders.length;
    else if(action==='taste')s.flavor=(s.flavor+1)%3;
    else if(action==='order'){s.order=k;s.sample=true;s.flavor=0}
    else if(action==='test'){s.tested=true;window.Sfx?.play('shine',.3)}
   }
   if(!['test','guess','train','max'].includes(action))window.Sfx?.play('pop',.25);
   store({...s});update(b)
  });
  update();scrollTo({top:0,behavior:'instant'})
 }
 return {mount,refs}
})();
