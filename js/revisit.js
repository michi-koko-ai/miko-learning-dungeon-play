// Optional transfer practice. Its score never changes a stair, item, XP or save.
window.Revisit=(()=>{
 'use strict';
 const deck=window.RevisitDeck,key='miko-shift-practice-v1';
 const status={new:'还没试',hint:'已取提示',miss:'再想一想',seen:'看过推导',solo:'独立算对',guided:'练习后算对'};
 let records=deck.read(),remember=false,blocked=false;
 const cell=(d,i)=>key+'-'+d+'-'+i;
 function each(fn){for(let d=0;d<2;d++)for(let i=0;i<15;i++)fn(d,i,cell(d,i))}
 function sync(){
  try{
   remember=localStorage.getItem(key)==='on';
   if(remember){
    const shared=deck.read();
    each((d,i,k)=>{shared[d][i]=localStorage.getItem(k)});
    const safe=deck.read(shared);
    each((d,i)=>{if(safe[d][i]!=='new')records[d][i]=safe[d][i]})
   }
  }catch{blocked=true;remember=false}
 }
 // Only the opt-in control may create the marker. Distinct cards in two
 // tabs never write each other's state, even if a storage event is delayed.
 function persist(day,i){
  if(!remember)return;
  try{
   if(localStorage.getItem(key)!=='on'){remember=false;return}
   localStorage.setItem(cell(day,i),records[day][i]);
   if(localStorage.getItem(key)!=='on')localStorage.removeItem(cell(day,i))
  }catch{blocked=true;remember=false}
 }
 function setStorage(on){
  try{
   if(on){
    sync();
    if(!remember){
     each((d,i,k)=>localStorage.setItem(k,records[d][i]));
     localStorage.setItem(key,'on')
    }
   }else{
    localStorage.removeItem(key);each((d,i,k)=>localStorage.removeItem(k))
   }
   remember=on
  }catch{blocked=true;remember=false}
 }
 let pending=false;
 window.addEventListener('storage',e=>{
  if(pending||e.key!==null&&e.key!==key&&!e.key.startsWith(key+'-'))return;
  pending=true;
  requestAnimationFrame(()=>{
   pending=false;sync();document.querySelector('.rv-page')?.dispatchEvent(new Event('rv-storage'))
  })
 });
 const numbers=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const n2=n=>String(n).padStart(2,'0');
 const segment=(n,kind='')=>`<span class="${kind}" style="flex:${n}">${n}</span>`;
 const ticket=(items,edit)=>`<div class="rv-slip">${items.map((t,j)=>`<span ${j===edit-1?'class="rv-mark"':''}><small>${j+1}</small><b>${t}</b></span>`).join('')}</div>`;
 function graph(d,done){
  switch(d.type){
   case 'flow':case 'tiles':
    return `<div class="rv-boxes ${d.type==='flow'?'rv-flow':''}">${d.items.map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>`;
   case 'mask':
    return `<p>第 ${d.row} 格在读谁？</p><div class="rv-mask">${d.keys.map((k,i)=>{
     const after=i+7>d.row;
     return `<div class="${done&&after?'rv-off':i===1?'rv-mark':''}"><small>${7+i} · ${k}</small><b>${d.weights[i]}</b><small>${done?(after?'已遮挡':'参与归一化'):i===1?'求权重':'候选'}</small></div>`
    }).join('')}</div>`;
   case 'heads':
    return `<div class="rv-heads">${numbers(d.groups,i=>`<div><div><b>Q${2*i+1}</b><b>Q${2*i+2}</b></div>↘　↙<strong>共享第 ${i+1} 组</strong><div><b>K × ${d.dim}</b><b>V × ${d.dim}</b></div></div>`)}</div><p>4 个查询头 · 2 组 KV · 每个 K 或 V 有 4 个数</p>`;
   case 'pages':
    return `<p>分配前 · 甲退回 3 页，另外有 ${d.free} 页空闲。</p><div class="rv-pages">${numbers(3,k=>`<div>${numbers(4,j=>`<i class="${k*4+j<d.used?'filled':''}">${k*4+j<d.used?'乙':'空'}</i>`)}</div>`)}</div><p>乙已经占 ${d.used} 格，即将再写 1 格。</p>`;
   case 'slip':return ticket(d.slip,d.edit);
   case 'proposal':
    return `<table><caption>同一张单 · 从最左边向右比</caption><tbody>${[['草稿',[...d.draft,'—']],['主笔',d.out]].map(([name,words])=>`<tr><th scope="row">${name}</th>${words.map((t,j)=>`<td class="${done&&j<3&&d.draft[j]!==d.out[j]?'rv-wrong':''}">${t}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
   case 'kernel':
    return `<p>每格标出微秒数。橘色为空档，青色为计算。</p><small>分开 · 四次启动</small><div class="rv-bar" style="width:${12000/Math.max(120,d.fused+10)}%">${numbers(4,()=>segment(10,'rv-wait')+segment(20))}</div><small>合并 · 一次启动</small><div class="rv-bar" style="width:${(d.fused+10)*100/Math.max(120,d.fused+10)}%">${segment(10,'rv-wait')+segment(d.fused)}</div>`;
   case 'parallel':{
    const [send,x,y,back]=d.costs;
    return `<div class="rv-fork"><span>分发<b>${send} ms</b></span><div><span>卡 A<b>${x} ms</b></span><span>卡 B<b>${y} ms</b></span></div><span>汇合<b>${back} ms</b></span></div>`
   }
   case 'queue':
    return `<p>从抵达到首枚 · 毫秒</p>`+d.values.map(([a,b],i)=>`<small>${i?'冷机':'热机'}　排队 ${a} ｜ 处理 ${b}</small><div class="rv-bar" style="width:${a+b}%">${segment(a,'rv-wait')+segment(b)}</div>`).join('');
   case 'bill':
    return `<table><caption>每条路线各试 100 份</caption><thead><tr><th scope="col">观测量</th><th scope="col">甲</th><th scope="col">乙</th></tr></thead><tbody>${[['总支出','1.80 元','2 元'],['按时',d.timely,82],['正确',90,94],['两项都没过',5,4]].map(([k,a,b])=>`<tr><th scope="row">${k}</th><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`
  }
 }
 const count=(day,val)=>records[day].filter(s=>val?s===val:deck.finished(s)).length;
 const total=day=>`独立 ${count(day,'solo')}　练习后 ${count(day,'guided')}　看推导 ${count(day,'seen')}`;
 function mount(root,{face,day=0,initial}){
  sync();
  const next=(d,after=-1)=>{
   for(let n=1;n<=15;n++){
    const k=(after+n)%15;
    if(!deck.finished(records[d][k]))return k
   }
   return -1
  };
  let i=initial??next(day),draft='',redo='',again=false;
  const $=s=>root.querySelector(s);
  const stage=()=>deck.make(day);
  function record(step){
   sync();
   records[day][i]=deck.decide(records[day][i],step);
   persist(day,i)
  }
  function setIndex(j,d=day){
   day=d;i=j;draft='';again=false;redo='';
   const hash='#revisit'+(day?'-b':'')+(i>=0?'-f'+(i+1):'-summary');
   try{history.replaceState(history.state,'',hash)}catch{}
   draw(true)
  }
  function memory(){
   const message=blocked?'此浏览器无法保存练习，当前页仍能使用。':remember?'已保存两班记录。取消勾选会移除本机的练习副本。':'练习尚未保存。刷新后会消失，可勾选留到明天。';
   return `<div class="rv-store"><label><input type="checkbox" id="rv-keep" ${remember?'checked':''} ${blocked?'disabled':''}> 在本机记住练习</label><small>${message} 与背包存档分开，不扣心、不发装备。</small></div>`
  }
  function summary(){
   const paired=records[0].filter((s,k)=>s==='solo'&&records[1][k]==='solo').length;
   const table=[0,1].map(d=>`<tr><th scope="row">${d?'隔天':'当晚'}</th><td>${count(d,'solo')}</td><td>${count(d,'guided')}</td><td>${count(d,'seen')}</td><td>${15-count(d)}</td></tr>`).join('');
   return `<div class="rv-result">
    <h2 tabindex="-1" id="rv-h">${count(day)===15?'最后一张单也交好了':'两次交班，哪些题还想再试？'}</h2>
    <div id="rv-memory">${memory()}</div>
    <p>${face('michi','happy')} 两晚都在没看提示时一次答对的题有 <b>${paired} / 15</b> 道。</p>
    <table><thead><tr><th>班次</th><th>独立</th><th>练习后</th><th>看推导</th><th>未完</th></tr></thead><tbody>${table}</tbody></table>
    <p>两晚的题目或数字有变化。挑一道需要提示的题，盖住推导再算一遍，向另一只猫解释原因。复算会保留最初的记录。</p>
    <div class="rv-ledger">${numbers(15,k=>`<div><a href="#lesson-f${k+1}">${n2(k+1)}　${stage().cards[k].title}</a>${[0,1].map(d=>`<button data-goto="${k}" data-day="${d}">${d?'隔天':'当晚'} · ${status[records[d][k]]}</button>`).join('')}</div>`)}</div>
    <a href="#night">接下来，带双猫核查一次工具回执 →</a></div>`
  }
  function question(){
   const card=stage().cards[i],was=again?(redo||'new'):records[day][i],done=deck.finished(was);
   const {title,term,ask,diagram,note,hint,math,why,unit,value,askMore}=card;
   const feedback=was==='miss'?'还差一步。对照单位，再算一次。':was==='guided'?'这次算出来啦。':was==='solo'?'第一遍就算对了。':'我们一起拆开看。';
   const nextIndex=next(day,i);
   return `<div class="rv-author">${face(day?'koko':'michi','thinking')}</div>
    <div class="rv-meta">${n2(i+1)} / 15　·　${term}</div>
    <h2 id="rv-h" tabindex="-1">${title}</h2>
    <p class="rv-ask">${ask}</p>
    <div class="rv-chart">${graph(diagram,done)}</div>
    <p class="rv-note">${note}</p>
    ${done?`<div class="rv-solution" tabindex="-1" id="rv-verdict">
     <div class="rv-verdict">${face('koko',was==='seen'?'thinking':'happy')}<b>${redo==='correct'?'复算正确。原记录不变。':redo==='show'?'本次查看推导。原记录为「'+status[was]+'」。':feedback}</b><strong>${value} ${unit}</strong></div>
     <p class="rv-math">${math}</p><p>${why}</p>
     <details><summary>再想一层　·　${askMore}</summary><p>${stage().further[i]}</p></details>
     <div class="rv-actions"><button class="rv-primary" id="rv-next">${nextIndex===-1?'对照两晚记录':'下一张 · '+n2(nextIndex+1)} →</button><button id="rv-redo">盖住再算</button><a href="#lesson-f${i+1}">回第 ${i+1} 层图解</a></div>
    </div>`:`<form id="rv-answer">
     <label for="rv-input">${again?'重新计算 · 保留最初记录':'你的估计'}</label>
     <div class="rv-actions"><div class="rv-number"><input id="rv-input" autocomplete="off" placeholder="填数字" inputmode="decimal" enterkeyhint="done" maxlength="16" aria-describedby="rv-unit rv-error"><span id="rv-unit">${unit}</span></div>
     <button class="rv-primary" type="submit">核对答案</button></div>
     <p id="rv-error" role="status">${was==='miss'?feedback:''}</p>
     <div class="rv-actions">
      <button type="button" id="rv-tip">给我一个提示</button>
      <button type="button" id="rv-show">看推导</button>
      <button type="button" id="rv-skip">稍后再做</button>
     </div>
     ${was!=='new'?`<div id="rv-help" tabindex="-1">${face('michi','thinking')}<span>${hint}</span></div>`:''}
    </form>`}
    <div class="rv-exit"><a href="#map">回地图</a><a href="#reply">让模型逐枚回信</a><button id="rv-report">看两晚记录</button></div>`
  }
  function draw(focus=false){
   const {slip,out}=stage(),result=i===-1;
   root.innerHTML=`<header class="rv-top"><h1>双猫交班本</h1><div>
   ${['当晚','隔天'].map((n,d)=>`<button data-swap="${d}" aria-pressed="${d===day}">${n} · ${count(d)}/15</button>`).join('')}</div></header>
   <div class="rv-pair">
   <aside>
    <div class="rv-picture"><small>${day?'隔天 · 新座位':'当晚 · 第一单'}</small></div>
    <div class="rv-aside">
     <strong>${slip[1]} 点${slip[3]}，${slip[5]} 点${slip[7]}。</strong>
     <p>给 Koko 回信。小模型刚写出「${out.slice(0,-1).join('')}」</p>
     <details><summary>展开原始订单 · ${slip.length} 格</summary>${ticket(slip)}<small>两张订单都参加过训练。硬件用时、费用和其他服务架构使用题设。</small></details>
     <div class="rv-route" aria-label="选择楼层">${numbers(15,k=>{
      const grade=records[day][k];
      return `<button type="button" data-goto="${k}" data-grade="${grade}" aria-current="${k===i?'step':'false'}" aria-label="第 ${k+1} 层，${stage().cards[k].title}，${status[grade]}">${n2(k+1)}<small>${grade==='solo'?'✓':grade==='guided'?'练':grade==='seen'?'读':grade==='new'?'':'·'}</small></button>`
     })}</div>
     <p class="rv-summary">${total(day)}</p>
     <small>每层可以单独做。先说理由，再填数字。用过提示或答错后算对，记为「练习后」。</small>
     ${result?'':'<div id="rv-memory">'+memory()+'</div>'}
    </div>
   </aside>
   <section class="rv-task">${result?summary():question()}</section></div>
   ${result?`<p class="rv-foot"><a href="#map">回地图</a>　<a href="#review">翻回想卡</a>　<a href="#reply">去夜班回信铺</a></p>`:''}`;
   if($('#rv-input'))$('#rv-input').value=draft;
   if(focus)$('#rv-h').focus({preventScroll:true});
   root.classList.toggle('rv-report',result)
  }
  function readDraft(){draft=$('#rv-input')?.value||''}
  function resetView(){
   if(matchMedia('(max-width:760px)').matches)$('.rv-task').scrollIntoView({block:'start',behavior:'instant'});
   else window.scrollTo({top:0,behavior:'instant'})
  }
  function feedback(step){
   readDraft();
   if(again){
    if(step==='wrong')redo='miss';
    else if(step==='hint')redo=redo==='miss'?'miss':'hint';
    else{again=false;redo=step}
   }else record(step);
   draw();
   const done=!again&&deck.finished(records[day][i]);
   const el=done?$('#rv-verdict'):$('#rv-help');
   if(step==='correct')window.Sfx?.meow('koko','find',{level:.46});
   if(step==='wrong'&&!done){
    window.Sfx?.meow('michi','retry',{level:.35});
    $('#rv-input').focus({preventScroll:true});$('#rv-input').select()
   }else el.focus({preventScroll:true});
   // Finish revealing the hint before a second touch can submit the correction.
   el.scrollIntoView({block:'nearest',behavior:'instant'})
  }
  root.addEventListener('rv-storage',()=>{
   const typing=document.activeElement===$('#rv-input');
   readDraft();draw();
   if(typing)$('#rv-input')?.focus({preventScroll:true})
  });
  root.onchange=e=>{
   if(e.target.id!=='rv-keep')return;
   setStorage(e.target.checked);
   $('#rv-memory').innerHTML=memory();
   $('#rv-keep').focus({preventScroll:true})
  };
  root.onsubmit=e=>{
   e.preventDefault();
   if(i<0||!again&&deck.finished(records[day][i]))return;
   const raw=$('#rv-input').value.normalize('NFKC').trim();
   if(!/^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\.[0-9]+)?$/.test(raw)){
    $('#rv-error').textContent='请填数字，单位写在右边。';$('#rv-input').focus();return
   }
   feedback(Number(raw.replaceAll(',',''))===stage().cards[i].value?'correct':'wrong')
  };
  root.onclick=e=>{
   const b=e.target.closest('button');
   if(!b||b.type==='submit'&&b.closest('form'))return;
   if(b.hasAttribute('data-swap')){
    const d=+b.dataset.swap;
    if(d===day)return;
    setIndex(i===-1?next(d):i,d)
   }else if(b.hasAttribute('data-goto'))setIndex(+b.dataset.goto,+(b.dataset.day??day));
   else if(b.id==='rv-report')setIndex(-1);
   else if(b.id==='rv-next')setIndex(next(day,i));
   else if(b.id==='rv-skip'){
    const j=next(day,i);setIndex(j===i?-1:j)
   }else if(b.id==='rv-redo'){
    again=true;draft='';redo='';draw(true)
   }else if(b.id==='rv-tip')return feedback('hint');
   else if(b.id==='rv-show')return feedback('show');
   else return;
   resetView()
  };
  draw();window.scrollTo({top:0,behavior:'instant'})
 }
 return {mount}
})();
