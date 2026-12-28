/* Shared by the travel map, classroom deep links and the first field stone.
   The study route awards its own mark. It never solves a door or battle. */
window.InferenceGuide=(()=>{
 'use strict';
 const chapters=window.FieldLessons;
 const titles=['一张订单如何变成回答？','注意力究竟读走了什么？','谁在等第一个字？'];
 const skills=['分清一次调用和一枚输出','追踪每一份权重和内容','同时读懂首枚时间和续写间隔','判断先碰到哪种硬件上限','算清分页留白和占用','用时间线找到慢在哪一段','给新请求安排空位','判断旧前缀能复用到哪一格','检查压缩后遗漏的少数题','算出猜测何时值得','估算录图开销何时回本','从负载找出忙碌的专家','判断第一枚要不要先寄','比较排队和复用哪项更划算','用同时达标的请求核算成本'];
 const maximum={training:1,merge:2,order:1,temp:2,lot:2,write:3,limit:2,sense:1,pos:2,prow:2,proj:2,key:2,scale:1,norm:2,row:2,column:2,unmask:1,kind:1,future:1,change:2,second:1,pass:3,block:3,bank:1,reuse:1,len:2,queue:2,output:2,klen:2,kvheads:2,chunks:3,plan:2};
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
 function clockwork(host,signal){
  const tray=host.querySelector('.dr-clock');
  if(!tray)return;
  const slider=tray.querySelector('input'),toggle=tray.querySelector('button');
  const position=tray.querySelector('output'),message=tray.querySelector('p');
  const cursor=host.querySelector('.dr-cursor');
  const stamps=tray.dataset.calls.split(',').map(Number);
  const arrival=Number(tray.dataset.arrival),limit=Number(slider.max),axis=Number(tray.dataset.duration);
  let frame=null,origin=0,prior=0;
  const hidden=()=>{if(document.hidden)halt()};
  const halt=()=>{
   document.removeEventListener('visibilitychange',hidden);
   if(frame!==null)cancelAnimationFrame(frame);
   frame=null;
   toggle.textContent=+slider.value>=limit?'重播':+slider.value?'继续':'慢放'
  };
  function seek(t,ring=false){
   t=Math.max(0,Math.min(limit,Math.round(t)));
   const count=stamps.filter(v=>v<=t).length;
   const reached=t>=arrival;
   const ringing=count<stamps.length&&t>=stamps[count]-20;
   slider.value=String(t);
   position.value=t+' ms';
   const detail=t<20?'准备中':ringing?'Koko 正在报站':reached?'两份工作完成':'Michi 读第 '+(count+1)+' 块';
   const update=detail+'　·　'+(reached?'首枚已到':'首枚未到')+'　·　已报 '+count+' 次';
   if(message.textContent!==update)message.textContent=update;
   slider.setAttribute('aria-valuetext',t+' 毫秒，'+update);
   cursor.setAttribute('transform','translate('+(12+296*t/axis)+' 0)');
   if(ring&&count>prior)window.Sfx?.play('bell',.24,1+.015*count);
   prior=count
  }
  function animate(time){
   if(!tray.isConnected){halt();return}
   seek((time-origin)/15,true);
   if(+slider.value===limit){halt();return}
   frame=requestAnimationFrame(animate)
  }
  toggle.addEventListener('click',()=>{
   if(frame!==null){halt();return}
   if(+slider.value>=limit)seek(0);
   origin=performance.now()-15*(+slider.value);
   toggle.textContent='暂停';
   document.addEventListener('visibilitychange',hidden);
   frame=requestAnimationFrame(animate)
  });
  slider.addEventListener('input',()=>{halt();seek(+slider.value)});
  slider.addEventListener('pointerdown',halt);
  slider.addEventListener('change',halt);
  signal.addEventListener('abort',halt,{once:true});

 }
 const stamp=(i,earned)=>'<span class="dr-seal '+(earned?'dr-stamped':'')+'">'+(earned?'研究印 ✓':'第 '+(i+1)+' 层')+'</span>';
 const pad=n=>String(n).padStart(2,'0');
 function create({F,TOPIC,esc,face,nav,gearPic,Study,Trail,read,write,done,solve,readNote}){
  const story=window.DiscoveryStory.create({esc,face,readNote});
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
   story.enable(el);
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
   function nextStep(){
    const has=k=>done(f.id+'.'+k);
    if(!has('s0')){
     if(!has('predict'))return '第一块石碑还在等你做一次预测，再切换条件看结果。';
     if(!has('picture'))return '回第一块石碑点「动手验证」，按提示改条件，完成对照。';
     return '对照做完了。回第一块石碑点亮它。'
    }
    if(!has('s1'))return '去第二块石碑，动手做实验拿守护。';
    if(!has('trial'))return '去机关估个数，答对就能拿到'+f.gear.n+'。';
    if(!has('s2'))return '带着'+f.gear.n+'去第三块石碑试一份新委托。';
    return has('foe')?'灯已亮。可以重温实验，也可以继续前进。':'带着守护和'+f.gear.n+'去挑战'+f.fn+'。'
   }
   const finish=()=>{
    const fresh=!learned(i);
    if(fresh)solve(i);
    badge();
    end.innerHTML=`<div>${face('koko','happy')}<span><b>${fresh?'拿到研究印 · 经验 +5':'这枚研究印已收好'}</b>${esc(skills[i])}。${esc(nextStep())}</span></div>
      ${story.recall(f)}
     <nav>${floating?'<button class="btn" data-back data-resume>回石碑继续</button>':'<a class="btn" href="#play-'+f.id+'">回到'+esc(f.n)+'</a>'}${floating?'':i<14?'<a href="#lesson-f'+(i+2)+'">下一层图解 →</a>':'<a href="#night">接一班推理夜班 →</a>'}</nav>`;
    if(fresh){
     window.Sfx?.play('shine',.42);
     end.scrollIntoView({behavior:'instant',block:'nearest'})
    }
   };
   if(floating)el.addEventListener('click',e=>{if(e.target.closest('[data-back]'))back(!!e.target.closest('[data-resume]'))});
   if(!deck){
    window.InferenceCases.mount(mountPoint,i+1,{initial,onChange:state=>write(i,state),onSolve:finish});
    const header=mountPoint.querySelector('.case-head');
    if(header)header.insertAdjacentHTML('afterbegin','<div class="folio-place">'+Trail.banner(i)+'</div>');
    if(!floating&&[4,7].includes(i))mountPoint.insertAdjacentHTML('afterend',window.ReplyShop.link(i+1));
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
    const remaining=new Set(missing.map(([n])=>n)).size;
    mountPoint.querySelector('.dr-more').innerHTML=`<div class="dr-move"><button type="button" data-to="${j-1}" ${j===0?'disabled':''}>‹ 上一幕</button>${last&&!missing.length?'<button type="button" data-to="0">从头重看 ↺</button>':`<button type="button" class="dr-onward" data-to="${next}">${esc(label)} →</button>`}</div>
      <div class="dr-progress">${!remaining?'每一幕都完成了':last?'还有 '+remaining+' 幕可以补完':todoHere?'动手试试 · '+esc(todoHere[1]):'本幕完成'}${!last&&remaining?'　·　还剩 '+remaining+' 幕':''}</div>`;
    if(!missing.length&&!end.firstElementChild)finish()
   }
   let running;
   function graph(){
    running?.abort();
    const part=current().paint(s.dials);
    const art=mountPoint.querySelector('.dr-art');
    art.innerHTML=part.body;
    if(art.querySelector('.dr-clock')){
     running=new AbortController();
     clockwork(art,running.signal)
    }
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
    const receipt=!floating&&[4,12,2][i]===j;
    const shop=!floating&&((i===0&&j===0)||(i===1&&j===7));
    if(!s.visits.includes(j))s.visits.push(j);
    end.replaceChildren();
    mountPoint.innerHTML=`<div class="dr-steps">
     <button type="button" class="dr-picker" aria-expanded="false">${pad(j+1)} / ${pad(deck.length)}　${esc(step.name)}　⌄</button>
     <div class="dr-meter" aria-hidden="true">${deck.map((_,k)=>'<i class="'+(k===j?'here':s.visits.includes(k)?'read':'')+'"></i>').join('')}</div></div>
     <div class="dr-select" hidden>${deck.map((x,k)=>`<button type="button" data-to="${k}" aria-pressed="${j===k}">${pad(k+1)} ${esc(x.name)}</button>`).join('')}</div>
     <div class="dr-body">
      <div class="dr-tale">
       <h1 tabindex="-1">${esc(step.title)}</h1>
       <div class="dr-story">${story.button(i,j)}${face('michi')}<p>${esc(step.story)}</p></div>
       ${step.quiz?'<section class="dr-guess"></section>':''}
      </div>
      <div class="dr-paper">
       <div class="dr-cover">${story.button(i,j,true)}<p>先猜一猜，解开图中的线索</p></div>
       <div class="dr-art"></div>
      </div>
      <div class="dr-result"><div class="dr-reason" aria-live="polite"></div>
       <details class="dr-why"><summary>再深一层</summary><p></p></details>
       ${shop?'<a class="bt-invite" href="#onigiri-f'+(i+1)+'"><span class="bt-profile guest-2" aria-hidden="true"></span><span><b>饭团店开张 · 选修 →</b>自己训练一个小模型，看它能不能把饭团送对。</span></a>':''}
       ${receipt?window.ReplyShop.link(i+1):''}</div>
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
    if(b.hasAttribute('data-cell')){
     const cell=Number(b.dataset.cell);
     if(num(cell,8)){
      s.dials.row=Math.floor(cell/3);s.dials.column=cell%3;
      window.Sfx?.play('pop',.2,1+.04*cell);
      graph();store();
      mountPoint.querySelector('[data-cell="'+cell+'"]')?.focus({preventScroll:true})
     }
     return
    }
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
    const close=(resume=false)=>{
     page.w.removeEventListener('keydown',key,true);
     content.remove();page.w.classList.remove('dr-reading');
     panel.scrollTop=old;
     const target=resume?(done(f.id+'.predict')?page.ft.querySelector('.trail-skip:not([hidden])'):page.bd.querySelector('.trail-options button')):null;
     (target||b).focus({preventScroll:!target})
    };
    const key=e=>{if(content.querySelector('dialog[open]'))return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}};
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
