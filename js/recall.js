/* Cards are independent of encounter damage, recovery and XP.
 * Keep only the last mistaken option and a coarse review schedule. A changed
 * prompt, correct answer or removed distractor cannot silently teach old text. */
window.Recall=(()=>{
 const day=86400000;
 const id=(f,q)=>f.id+'|'+q[0]+'|'+q[1][0];
 const card=(f,q,s)=>{
  const k=id(f,q),row=s?.[k];
  if(!row||!Number.isInteger(row.level)||row.level<0||row.level>3||
   !Number.isSafeInteger(row.due)||row.due<0||row.due>8640000000000000||
   !(row.miss===''||q[1].slice(1).includes(row.miss)))return null;
  return {miss:row.miss,level:row.level,due:row.due}
 };
 function record(f,q,choice,s,practice=false,now=Date.now()){
  if(!Number.isInteger(choice)||!q[1][choice])return;
  const old=card(f,q,s),k=id(f,q);
  if(choice!==0)return s[k]={miss:q[1][choice],level:0,due:0};
  // Correcting a just-seen question in battle does not count as recall.
  if(old&&(!practice||old.level===3||old.due>now))return old;
  if(!old&&!practice)return s[k]={miss:'',level:3,due:0};
  const level=(old?.level||0)+1;
  return s[k]={miss:old?.miss||'',level,due:level===3?0:now+(level===1?day:day*3)}
 }
 function list(floors,done,s,now=Date.now()){
  const due=[],fresh=[],later=[],past=[];
  for(const f of floors)for(const q of f.quiz){
   const row=card(f,q,s);
   if(!row&&!done(f))continue;
   const a={f,q,row};
   if(!row)fresh.push(a);
   else if(row.level===3)past.push(a);
   else if(row.due>now)later.push(a);
   else due.push(a)
  }
  due.sort((a,b)=>a.row.due-b.row.due);
  later.sort((a,b)=>a.row.due-b.row.due);
  return {due,fresh,later,past}
 }
 function invite(floors,done,s,face){
  const {due,fresh,later,past}=list(floors,done,s);
  if(!due.length&&!fresh.length&&!later.length&&!past.length)return '';
  return `<a class="recall-invite" href="#review">${face('koko','thinking')}<span><b>Koko 的回想卡</b>
    <small>${due.length?due.length+' 张可以复习了':fresh.length?'试试通关时没抽到的题':later.length?'卡片在休息，随时可以先练':'挑几张，再给双猫讲一次'}</small></span><strong>去翻卡　›</strong></a>`
 }
 // The question order is the floor's encounter deck plus its final lesson
 // challenge. Room numbers here are the same one-based numbers as the map.
 const rooms=[
  [4,2,5,5,1],[4,2,5,3,2],[2,1,4,3,4,4,4],
  [2,1,2,2,4],[1,2,2,3,3],[1,2,4,3,2,1,4],
  [2,3,4,4,3],[1,2,3,3,4],[1,1,2,4,1,1,2],
  [2,3,4,1,3],[1,2,3,4,3],[1,1,2,4,3,2,3],
  [1,3,3,4,3],[2,3,3,4,3],[1,2,2,2,4,4,3,3]
 ];
 function mount(el,{F,cleared,s,esc,shuffle,face,banner,save,go,Study}){
  let deck=[],at=0,score=0;
  const select=q=>el.querySelector(q);
  const stamp=x=>{const d=new Date(x);return (d.getMonth()+1)+' 月 '+d.getDate()+' 日 '+String(d.getHours()).padStart(2,'0')+'∶'+String(d.getMinutes()).padStart(2,'0')};
  const start=()=>{
   const {due,fresh,later,past}=list(F,cleared,s),ready=due.length+fresh.length;
   const free=later.concat(past);
   const round=Math.min(ready||free.length,3);
   const info=ready?(due.length?'先试到期的卡，有空位再加没抽到的题。':'这些题在守关时可能跳过了。想一想，试着用自己的话告诉 Koko。'):
    later.length?'今天的卡片已收好。下一张在 '+stamp(later[0].row.due)+' 可以复习。':
    past.length?'记过的卡片都收好了。还想试试哪道题？':'先去守关。答错的题会放进这里，点灯后还能试试这一层没抽到的题。';
   el.innerHTML=`<div class="recall-top"><a href="#bag">← 回背包</a><a href="#map">地下城地图</a></div>
    <div class="recall-heading">${face('koko','thinking')}<h1>Koko 的回想卡</h1></div>
    <section class="recall-shelf">
    <div class="recall-count"><span><b>${due.length}</b>待复习</span><span><b>${fresh.length}</b>没练过</span><span><b>${later.length}</b>休息中</span></div>
    <p>${info}</p>
    ${round?`<button class="btn" data-practice>${ready?'翻开':'随手练练 · '}${round} 张卡</button>`:`<a class="btn" href="#play-${go}">跟双猫去探险</a>`}
    <details><summary>卡片什么时候回来？</summary><p>翻卡答对后，隔一天再想，第二次答对再隔三天。第三次答对就收起来。提前练对不改日期，答错会回到待复习。复习不消耗体力，也不赚经验。</p><p>守关时一次就答对的卡会直接收好。旧版存档里没记下的答题记录将从头算，原来的灯和装备都保留。</p></details>
    </section>`;
   const b=select('[data-practice]');
   if(b)b.onclick=()=>{
    deck=(ready?due.concat(shuffle(fresh)):shuffle(free)).slice(0,3);
    at=score=0;turn()
   }
  };
  function turn(){
   const {f,q,row}=deck[at];
   const order=shuffle(q[1].map((_,i)=>i));
   el.innerHTML=`<div class="recall-top"><a href="#bag">← 回背包</a><span>回想卡　${at+1} / ${deck.length}</span></div>
    <section class="recall-card">${banner(f.i)}
    <div class="recall-question">
     <small>第 ${f.i+1} 层 · ${esc(f.n)}　/　${row?.miss?'再想一想':row?'温故':'试道新题'}</small>
     <h2 tabindex="-1">${esc(q[0])}</h2>
     <div class="recall-preview">${face('koko','thinking')}<p>先别看选项。你会怎么答？为什么？</p></div>
     <button class="btn" data-show>想好了，看选项</button>
     <div class="recall-picks" hidden>${order.map((i,k)=>`<button><span>${'ABCD'[k]}</span>${esc(q[1][i])}</button>`).join('')}</div>
     <div class="recall-feedback" tabindex="-1" role="status" hidden></div>
    </div></section>`;
   scrollTo({top:0,behavior:'instant'});select('h2').focus({preventScroll:true});
   const options=select('.recall-picks'),picks=[...options.querySelectorAll('button')];
   const show=select('[data-show]');
   show.onclick=()=>{
    select('.recall-preview').hidden=show.hidden=true;options.hidden=false;
    picks[0].focus({preventScroll:true});options.scrollIntoView({block:'nearest',behavior:'instant'})
   };
   let picked=false;
   picks.forEach((b,k)=>b.onclick=()=>{
    if(picked||options.hidden)return;picked=true;
    const choice=order[k],ok=choice===0;
    const next=record(f,q,choice,s,true);save();
    for(const p of picks)p.disabled=true;
    if(ok)score++;
    else b.className='is-miss';
    picks[order.indexOf(0)].className='is-yes';
    const feedback=select('.recall-feedback'),last=at+1===deck.length;
    const note=!ok?'卡片留在待复习，下次再想想。':next.level===3?'这张卡已收好。':
     '下次复习在 '+stamp(next.due)+'。';
    feedback.innerHTML=`<div class="recall-explain ${ok?'':'oops'}">
     <div>${face(ok?'michi':'koko',ok?'happy':'thinking')}<b>${ok?'答对了！':'再看看这一步。'}${esc(q[1][0])}</b></div>
     <p>${esc(q[2])}</p>
     ${ok&&row?.miss?`<p class="recall-old">你曾选过「${esc(row.miss)}」。现在你会怎么解释区别？</p>`:''}
     <small>${note}</small></div>
     <details class="recall-guide"><summary>在卡上回看图解</summary><div></div></details>
     <div class="recall-actions"><button class="btn" data-next>${last?'收起卡片':'下一张'}</button></div>`;
    const guide=select('.recall-guide');
    guide.ontoggle=()=>{
     if(!guide.open||!guide.isConnected)return;
     const panel=guide.querySelector('div');
     if(!panel.firstElementChild){
      const k=(rooms[f.i]?.[f.quiz.indexOf(q)]||1)-1;
      panel.innerHTML=Study.stone(f.i,0,k);Study.attachStone(panel,f.i)
     }
     guide.scrollIntoView({block:'start',behavior:'instant'})
    };
    feedback.hidden=false;feedback.focus({preventScroll:true});feedback.scrollIntoView({block:'nearest',behavior:'instant'});
    window.Sfx.meow(ok?'michi':'koko',ok?'success':'soft',{level:.49});
    select('[data-next]').onclick=()=>{
     if(!last){at++;return turn()}
     start();
     const scoreLine=document.createElement('p');scoreLine.className='recall-summary';
     scoreLine.textContent='这次答对 '+score+' / '+deck.length+' 张。'+(score===deck.length?'把你的解法讲给 Koko 听吧。':'没答对的卡已经留下了。');
     select('.recall-shelf').prepend(scoreLine);
     scrollTo({top:0,behavior:'instant'});scoreLine.tabIndex=-1;scoreLine.focus({preventScroll:true})
    }
   })
  }
  start()
 }
 return {id,record,list,card,invite,mount,rooms}
})();
