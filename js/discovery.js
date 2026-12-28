/* Shared by the travel map, classroom deep links and the first field stone.
   The study route awards its own mark. It never solves a door or battle. */
window.InferenceGuide=(()=>{
 'use strict';
 const chapters=window.FieldLessons;
 const titles=['一张订单如何变成回答？','注意力究竟读走了什么？','谁在等第一个字？'];
 const skills=['分清一次调用和一枚输出','追踪每一份权重和内容','同时读懂首枚时间和续写间隔','判断先碰到哪种硬件上限','算清分页留白和占用','用时间线找到慢在哪一段','给新请求安排空位','判断旧前缀能复用到哪一格','检查压缩后遗漏的少数题','算出猜测何时值得','估算录图开销何时回本','从负载找出忙碌的专家','判断第一枚要不要先寄','比较排队和复用哪项更划算','用同时达标的请求核算成本'];
 const maximum={training:1,merge:2,order:1,temp:2,lot:2,write:3,limit:2,sense:1,pos:2,prow:2,proj:2,key:2,scale:1,norm:2,row:2,unmask:1,kind:1,future:1,change:2,second:1,pass:3,block:3,bank:1,reuse:1,len:2,queue:2,output:2,klen:2,kvheads:2,chunks:3,plan:2};
 // Observe the intervention, not just a click on the forward button.
 const tasks=[
  [[1,'merge',2,'把四个字合成两块'],[4,'write',3,'让三枚回信都出现']],
  [[6,'future',1,'把毛球的 V 改成 9'],[6,'unmask',1,'掀开因果遮挡'],[7,'change',1,'只改键 K'],[7,'change',2,'只改值 V'],[10,'second',0,'在读出时关掉头 B']],
  [[0,'queue',1,'增加 100 ms 排队'],[3,'chunks',2,'把读信分成 4 块']]
 ];
 const title=i=>i<3?titles[i]:window.InferenceCases.getTitle(i+1);
 const num=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
 const validList=(arr,max)=>Array.isArray(arr)?[...new Set(arr.filter(x=>num(x,max)))]:[];
 function restore(i,raw){
  if(!raw||raw.v!==1||raw.floor!==i+1)return null;
  const info={v:1,floor:i+1};
  if(i>2){
   for(const k of ['predictions','modes','transfers'])info[k]=validList(raw[k],3);
   info.referenceOpen=raw.referenceOpen===true;
   return info
  }
  const deck=chapters[i];
  info.at=num(raw.at,deck.length-1)?raw.at:0;
  info.visits=validList(raw.visits,deck.length-1);
  info.collected=validList(raw.collected,tasks[i].length-1);
  info.dials={};info.answers={};
  for(const [key,max] of Object.entries(maximum))if(num(raw.dials?.[key],max))info.dials[key]=raw.dials[key];
  deck.forEach(({quiz},j)=>{if(quiz&&num(raw.answers?.[j],quiz.answers.length-1))info.answers[j]=raw.answers[j]});
  return info
 }
 const todo=(s,i)=>chapters[i].flatMap((step,j)=>{
  const result=[];
  if(step.quiz&&s.answers[j]!==step.quiz.correct)result.push([j,'回答「'+step.name+'」里的问题']);
  tasks[i].forEach(([at,,,label],k)=>{if(at===j&&!s.collected.includes(k))result.push([j,label])});
  if(!result.length&&!s.visits.includes(j))result.push([j,'看「'+step.name+'」这一幕']);
  return result
 });
 const stamp=(i,earned)=>'<span class="dr-seal '+(earned?'dr-stamped':'')+'">'+(earned?'研究印 ✓':'第 '+(i+1)+' 层')+'</span>';
 const pad=n=>String(n).padStart(2,'0');
 function create({F,TOPIC,esc,face,nav,gearPic,Study,Trail,read,write,done,solve}){
  const learned=i=>done(F[i].id+'.discover');
  const count=()=>F.filter(f=>learned(f.i)).length;
  const spotlight=f=>`<a class="dr-door" href="#lesson-${f.id}">${face('koko','thinking')}<span><small>${learned(f.i)?'研究印已收好 · 重新实验':read(f.i)?'回到上次的实验':'跟 Koko 做图解实验'}</small><b>${esc(title(f.i))}</b></span><strong aria-hidden="true">→</strong></a>`;
  const map=(i,open=false)=>`<details class="dr-map" ${open?'open':''}><summary>${count()} / 15 枚研究印　·　选一层学习</summary>
   ${window.CHAPTERS.map((ch,ci)=>`<section><h3>${esc(ch.lv)}　${esc(ch.n)}</h3><div>${F.filter(f=>f.ch===ci).map(f=>`<a href="#lesson-${f.id}" ${i===f.i?'aria-current="page"':''}><span>${pad(f.i+1)}　${esc(TOPIC[f.i])}${learned(f.i)?' ✓':''}</span>${esc(title(f.i))}</a>`).join('')}</div></section>`).join('')}</details>`;
  function sources(i){
   const list=window.DiscoverySource?.[i]||[];
   return `<section class="dr-reading-list"><h2>带着问题读原文</h2>${list.map(([name,url,why])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer"><strong>${esc(name)} ↗</strong><span>${esc(why)}</span></a>`).join('')}<div class="ix">${Study.refs(i,true)}</div></section>`
  }
  const speak=(who,mood)=>window.Sfx?.meow(who,mood,{level:.38});
  function mount(el,i,{at,back}={}){
   const f=F[i],deck=chapters[i],floating=typeof back==='function';
   const initial=restore(i,read(i));
   el.classList.add('dr-root');
   el.innerHTML=`<div class="dr-head">${floating?'<button class="dr-close" data-back>‹ 回到石碑</button>':'<a href="#play-'+f.id+'">‹ '+esc(f.n)+'</a>'}<span>${esc(TOPIC[i])}</span><span class="dr-rank">${stamp(i,learned(i))}</span></div>
    <div class="dr-mount"></div><div class="dr-earned" aria-live="polite"></div>`;
   const mountPoint=el.querySelector('.dr-mount'),end=el.querySelector('.dr-earned');
   const badge=()=>{
    el.querySelector('.dr-rank').innerHTML=stamp(i,true);
    const progress=el.closest('main')?.querySelector('.dr-map summary');
    if(progress)progress.textContent=count()+' / 15 枚研究印　·　选一层学习';
    const active=el.closest('main')?.querySelector('.dr-map [aria-current] span');
    if(active&&!active.textContent.endsWith('✓'))active.textContent+=' ✓';
   };
   const finish=()=>{
    const fresh=!learned(i);
    if(fresh)solve(i);
    badge();
    end.innerHTML=`<div>${face('koko','happy')}<span><b>${fresh?'拿到研究印 · 经验 +5':'这枚研究印已收好'}</b>${esc(skills[i])}。${done(f.id+'.trial')?'机关能力已启用。':'回到本层，解开机关就能获得'+esc(f.gear.n)+'。'}</span></div>
     <nav>${floating?'<button class="btn" data-back>回石碑继续</button>':'<a class="btn" href="#play-'+f.id+'">回到'+esc(f.n)+'</a>'}${floating?'':i<14?'<a href="#lesson-f'+(i+2)+'">下一层图解 →</a>':'<a href="#night">接一班推理夜班 →</a>'}</nav>`;
    if(fresh){
     window.Sfx?.play('shine',.42);
     end.scrollIntoView({behavior:'instant',block:'nearest'})
    }
   };
   if(floating)el.addEventListener('click',e=>{if(e.target.closest('[data-back]'))back()});
   if(!deck){
    window.InferenceCases.mount(mountPoint,i+1,{initial,onChange:state=>write(i,state),onSolve:finish});
    if(learned(i))finish();
    return
   }
   const s=initial||restore(i,{floor:i+1,v:1});
   if(num(at,deck.length-1))s.at=at;
   const store=()=>write(i,s);
   const clue=()=>todo(s,i);
   const current=()=>deck[s.at];
   const focus=(node,block='nearest')=>{
    if(!node)return;
    node.focus({preventScroll:true});
    node.scrollIntoView({behavior:'instant',block})
   };
   function actions(){
    const j=s.at,last=j===deck.length-1,missing=clue(),next=last?missing[0]?.[0]:j+1;
    const label=last?missing[0]?.[1]:'下一幕 · '+deck[next].name;
    const todoHere=missing.find(([n])=>n===j);
    mountPoint.querySelector('.dr-more').innerHTML=`<div class="dr-move"><button type="button" data-to="${j-1}" ${j===0?'disabled':''}>‹ 上一幕</button>${last&&!missing.length?'<button type="button" data-to="0">从头重看 ↺</button>':`<button type="button" class="dr-onward" data-to="${next}">${esc(label)} →</button>`}</div>
      <div class="dr-progress">${last?'':todoHere?'这一幕试试 · '+esc(todoHere[1]):'本幕可以自由试验'}${!last&&missing.length?'　·　还剩 '+missing.length+' 个任务':''}</div>`;
    if(last&&!missing.length)finish()
   }
   function graph(){
    const part=current().paint(s.dials);
    mountPoint.querySelector('.dr-art').innerHTML=part.body;
    mountPoint.querySelector('.dr-reason').innerHTML=`${face('koko','thinking')}<p>${esc(part.reason)}</p>`;
    mountPoint.querySelector('.dr-why p').textContent=part.why
   }
   function guesses(){
    const {quiz}=current(),answer=s.answers[s.at];
    if(!quiz)return;
    const pass=answer===quiz.correct;
    const field=mountPoint.querySelector('.dr-guess');
    field.innerHTML=`<h3>${esc(quiz.title)}</h3>
     <div class="dr-switch">${quiz.answers.map((a,k)=>`<button type="button" data-answer="${k}" aria-pressed="${answer===k}" ${pass?'disabled':''}>${esc(a)}</button>`).join('')}</div>
     <p role="status" tabindex="-1" class="${pass?'hit':'miss'}">${answer==null?'选一个试试，猜错不扣心。':(pass?'答对啦！':'再想想。')+esc(quiz.tips[answer])}</p>`;
    mountPoint.querySelector('.dr-body').classList.toggle('dr-await',answer==null);
   }

   function draw(moved=false){
    const j=s.at,step=current();
    if(!s.visits.includes(j))s.visits.push(j);
    end.replaceChildren();
    mountPoint.innerHTML=`<div class="dr-steps">
     <button type="button" class="dr-picker" aria-expanded="false">${pad(j+1)} / ${pad(deck.length)}　${esc(step.name)}　⌄</button>
     <div class="dr-meter" aria-hidden="true">${deck.map((_,k)=>'<i class="'+(k===j?'here':s.visits.includes(k)?'read':'')+'"></i>').join('')}</div></div>
     <div class="dr-select" hidden>${deck.map((x,k)=>`<button type="button" data-to="${k}" aria-pressed="${j===k}">${pad(k+1)} ${esc(x.name)}</button>`).join('')}</div>
     <div class="dr-body">
      <div class="dr-tale">
       <h1 tabindex="-1">${esc(step.title)}</h1>
       <div class="dr-story">${face('michi')}<p>${esc(step.story)}</p></div>
       ${step.quiz?'<section class="dr-guess"></section>':''}
      </div>
      <div class="dr-paper">
       <div class="dr-cover">${Trail.banner(i)}<p>先猜一猜，解开图中的线索</p></div>
       <div class="dr-art"></div>
      </div>
      <div class="dr-result"><div class="dr-reason" aria-live="polite"></div>
       <details class="dr-why"><summary>再深一层</summary><p></p></details></div>
     </div>
     <div class="dr-more"></div>`;
    graph();guesses();
    if(moved)focus(mountPoint.querySelector('h1'),'start');
    actions()
   }
   function go(to){
    if(!num(to,deck.length-1))return;
    if(to===s.at){
     mountPoint.querySelector('.dr-select').hidden=true;
     mountPoint.querySelector('.dr-picker').setAttribute('aria-expanded','false');
     const missing=clue()[0];
     const target=tasks[i].find(([, , ,label])=>label===missing?.[1]);
     focus(mountPoint.querySelector(target?'[data-dial="'+target[1]+'"][data-choice="'+target[2]+'"]':'.dr-guess button:not(:disabled)')||mountPoint.querySelector('h1'),'center');
     return
    }
    s.at=to;
    window.Sfx?.play('pop',.24);
    if(!floating){
     try{history.replaceState(null,'','#lesson-'+f.id+'-'+(to+1))}catch{}
    }
    draw(true);store()
   }
   mountPoint.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||!mountPoint.contains(b)||b.disabled)return;
    if(b.classList.contains('dr-picker')){
     const list=mountPoint.querySelector('.dr-select');
     list.hidden=!list.hidden;
     b.setAttribute('aria-expanded',String(!list.hidden));
     return
    }
    const {dial,choice,to,answer}=b.dataset;
    if(to!=null){go(+to);return}
    if(answer!=null){
     const q=current().quiz,was=s.answers[s.at];
     s.answers[s.at]=+answer;
     speak(+answer===q.correct?'michi':'koko',+answer===q.correct?'success':'retry');
     guesses();store();actions();
     const status=mountPoint.querySelector('.dr-guess p');
     if(was==null||q.correct===+answer)focus(status);
     else focus(mountPoint.querySelector('[data-answer="'+answer+'"]'));
     return
    }
    if(dial&&num(+choice,maximum[dial])){
     const k=+choice;
     s.dials[dial]=k;
     tasks[i].forEach(([j,key,val],t)=>{
      if(j===s.at&&key===dial&&val===k&&!s.collected.includes(t))s.collected.push(t)
     });
     if(dial==='write'||dial==='merge')window.Sfx?.play('bell',.32,1+.06*k);
     else window.Sfx?.play('pop',.23,1+.08*k);
     graph();store();actions();
     const next=mountPoint.querySelector('[data-dial="'+dial+'"][data-choice="'+k+'"]:not(:disabled)')||
      mountPoint.querySelector('[data-dial="'+dial+'"]:last-child:not(:disabled)')||mountPoint.querySelector('[data-dial="'+dial+'"]');
     next?.focus({preventScroll:true});
    }
   });
   draw()
  }
  function view(app,i,at){
   app.innerHTML=nav('book')+`<main class="dr-page"><div class="dr-stage"></div>
    <nav class="dr-after"><a href="#play-f${i+1}">回本层闯关</a><a href="#lens-f${i+1}">查架构图</a><a href="#lab-f${i+1}">进实验台</a></nav>
    ${map(i)}${sources(i)}</main>`;
   mount(app.querySelector('.dr-stage'),i,{at});
   scrollTo({top:0,behavior:'instant'})
  }
  function attach(page,host,f){
   const b=document.createElement('button');
   b.type='button';b.className='dr-inside';
   b.textContent='跟 Koko 逐步看图　→';
   host.append(b);
   b.onclick=()=>{
    const content=document.createElement('div');
    const panel=page.w.firstElementChild,old=panel.scrollTop;
    const oldParent=page.bd.parentNode;
    const close=()=>{
     page.w.removeEventListener('keydown',key,true);
     content.remove();page.w.classList.remove('dr-reading');
     panel.scrollTop=old;b.focus({preventScroll:true})
    };
    const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}};
    page.w.addEventListener('keydown',key,true);
    page.w.classList.add('dr-reading');
    oldParent.insertBefore(content,page.ft);
    mount(content,f.i,{back:close});panel.scrollTop=0;
    content.querySelector('[data-back]').focus({preventScroll:true});
    speak('koko','curious')
   }
  }
  return {view,map,count,spotlight,attach}
 }
 return {create,restore,skills,title,todo}
})();
