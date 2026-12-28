/* Portable, local-only copy of a player's main journey. Files never contain
 * API credentials, audio preferences, imported traces or other games' data.
 * Validate against the current curriculum before preview or restore. */
window.Passport=(()=>{
 const type='miko.dungeon.save',limit=1024*1024;
 const dict=a=>a&&typeof a==='object'&&!Array.isArray(a);
 const int=(v,low,hi,d=low)=>Number.isSafeInteger(v)&&v>=low&&v<=hi?v:d;
 const tags=['s0','s1','trial','s2','foe','insight','quest','predict','chronicle','picture','evidence','fish0','fish1','fish2','discover'];
 const slots=['version','q','hp','full','h','combo','shield','first','spec','routed','missed','right','opts','gone'];
 function fieldmark(raw){
  if(!dict(raw)||int(raw.stone,0,2,-1)<0)return null;
  const result={stone:raw.stone,pane:int(raw.pane,0,4,[0,2,3][raw.stone]),open:raw.open===true};
  if(int(raw.guess,0,1,-1)>=0)result.guess=raw.guess;
  if(int(raw.room,0,15,-1)>=0)result.room=raw.room;
  if(Array.isArray(raw.seen))result.seen=[...new Set(raw.seen.filter(v=>int(v,0,4,-1)>=0))];
  if(dict(raw.settings)){
   result.settings={};
   for(const key of ['choice','merge','flip','gen','template','query','mode','head','heads','multi','temp']){
    const v=int(raw.settings[key],0,8,-1);if(v>=0)result.settings[key]=v
   }
  }
  return result
 }
 function parseProgress(raw,F,notes=true){
  if(!dict(raw)||!dict(raw.done))throw Error('缺少地下城进度。');
  const s={done:{},battles:{},notes:{},keep:{},keepSig:{},recall:{},stamps:{},fieldwork:{},discovery:{},
   lead:raw.lead==='koko'?'koko':'michi',mail:int(raw.mail,0,2),outfit:-1,
   at:int(raw.at,0,8640000000000000),epoch:int(raw.epoch,0,8640000000000000)};
  if(window.BentoModel&&raw.bento?.v===1)s.bento=window.BentoModel.restore(raw.bento);
  let cap=10;
  for(const [i,f] of F.entries()){
   const lab=window.InferenceGuide?.restore(i,raw.discovery?.[f.id]);if(lab)s.discovery[f.id]=lab;
   const mark=fieldmark(raw.fieldwork?.[f.id]);if(mark)s.fieldwork[f.id]=mark;
   const keys=tags.concat(f.res.map((_,j)=>'r'+j));
   if(i===14)keys.push('express','dispatch');
   for(const tag of keys){
    const key=f.id+'.'+tag;
    if(raw.done[key]===1||raw.done[key]===true)s.done[key]=1
   }
   if(s.done[f.id+'.trial']){
    cap+=f.gear.fx.emax||0;
    if(raw.outfit===i)s.outfit=i
   }
   if(raw.stamps?.[f.id]===1)s.stamps[f.id]=1;
   const note=raw.notes?.[f.id];
   if(notes&&typeof note==='string'&&note.length)s.notes[f.id]=note.slice(0,2000);
   const valid=Encounter.resume(f,raw.battles?.[f.id]);
   if(valid)s.battles[f.id]=Object.fromEntries(slots.map(k=>[k,valid[k]]));
   const kept=Encounter.remembered(raw.keep?.[f.id],f.quiz.length);
   if(kept.length&&raw.keepSig?.[f.id]===Encounter.signature(f)){
    s.keep[f.id]=kept;s.keepSig[f.id]=raw.keepSig[f.id]
   }
   for(const q of f.quiz){
    const row=Recall.card(f,q,raw.recall);
    if(row)s.recall[Recall.id(f,q)]=row
   }
  }
  s.energy=int(raw.energy,0,cap,4);
  s.night=NightShift.restore(raw.night);
  return s
 }
 function encode(state,F,notes){
  const main=parseProgress(state,F,notes);
  return JSON.stringify({type,version:1,created:Date.now(),notes:!!notes,main,hanami:Agents.snapshot()})
 }
 function decode(text,F){
  if(typeof text!=='string'||text.length>limit)throw Error('请选择小于 1 MB 的地下城存档。');
  let data;
  try{data=JSON.parse(text)}catch{throw Error('读不懂这个文件，请选择原来的 JSON 存档。')}
  if(!dict(data)||data.type!==type)throw Error('这不是「AI 推理地下城」的存档。');
  if(data.version!==1)throw Error('存档版本不匹配，请先更新游戏。');
  if(!dict(data.hanami)||!Array.isArray(data.hanami.rows)||data.hanami.rows.length!==5||
   !dict(data.main)||!dict(data.main.recall)||!dict(data.main.stamps)||typeof data.notes!=='boolean')throw Error('存档不完整。');
  return {main:parseProgress(data.main,F,data.notes),hanami:Agents.validated(data.hanami),notes:data.notes,created:int(data.created,0,8640000000000000)}
 }
 const summary=(s,h,F)=>[
  ['灯',F.filter(f=>s.done[f.id+'.foe']).length],
  ['装备',F.filter(f=>s.done[f.id+'.trial']).length],
  ['研究印',F.filter(f=>s.done[f.id+'.discover']).length],
  ['邮戳',Object.keys(s.stamps).length],
  ['回想卡',Object.keys(s.recall).length],
  ['花印',[1,2,4,8,16].filter(v=>v&h.done).length],
  ['夜班手记',NightShift.count(s.night)],
  ['委托笔记',Object.values(s.notes).filter(Boolean).length]
 ];
 const panel=()=>`<details class="carry">
   <summary>保存进度，换个设备继续</summary>
   <p>把主线、图解实验、装备、回想卡、旅行册、智能体和夜班手记放进一个小文件，再到另一台设备的背包里导入。星火绘本和进阶课程单独存档。</p>
   <label><input type="checkbox" data-addnotes> 把我写的委托笔记也存进去</label>
   <div class="carry-actions"><button class="btn" data-take>下载存档</button>
    <button class="btn alt" data-open>导入存档</button><input hidden type="file" accept=".json,application/json" data-load></div>
   <small>文件只在本机读取。存档没有加密，留给自己保管。</small>
   <div class="carry-preview" role="status" aria-live="polite" tabindex="-1"></div>
  </details>`;
 function download(el,F,state,notes){
   const text=encode(state,F,notes);
   const a=document.createElement('a');
   a.download='Michi-Koko-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'.json';
   const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
   a.href=url;el.appendChild(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),60000)
 }
 // A second tab can hold old progress even if its page has never been edited.
 // Check the value read on entry again on every write, including on resume.
 const expected=new Map();
 let blocked=false,conflict=null;
 function read(key){
  const value=window.localStorage.getItem(key);
  expected.set(key,value);return value
 }
 function fresh(){
  if(blocked)return false;
  for(const [k,value] of expected)if(window.localStorage.getItem(k)!==value){
   blocked=true;conflict?.();return false
  }
  return true
 }
 function commit(changes){
  const written=[];
  const put=(k,v)=>v===null?window.localStorage.removeItem(k):window.localStorage.setItem(k,v);
  try{
   if(!fresh())return 'conflict';
   for(const [key,value] of changes){put(key,value);written.push([key,value])}
   for(const [key,value] of changes)expected.set(key,value);
   return 'saved'
  }catch{
   // A full disk during the second write should not split an imported save.
   for(const [key,value] of written)try{
    if(expected.has(key)&&window.localStorage.getItem(key)===value)put(key,expected.get(key))
   }catch{}
   return 'memory'
  }
 }
 function watch(F,current){
  conflict=()=>{
   if(document.querySelector('.changed-save'))return;
   const dialog=document.createElement('dialog');
   dialog.className='changed-save';
   dialog.setAttribute('aria-labelledby','changed-title');
   dialog.innerHTML=`<h2 id="changed-title">另一页更新了冒险记录</h2>
    <p>本页已暂停保存，以免覆盖新进度。想保留这页的玩法，可以先下载副本。</p>
    <label><input type="checkbox"> 副本里带上本页的委托笔记</label>
    <div class="carry-actions"><button class="btn alt">下载本页副本</button><button class="btn">载入新进度</button></div>`;
   document.body.append(dialog);
   dialog.oncancel=e=>e.preventDefault();
   const [copy,reload]=dialog.querySelectorAll('button');
   copy.onclick=()=>download(dialog,F,current(),dialog.querySelector('input').checked);
   reload.onclick=()=>location.reload();
   if(dialog.showModal)dialog.showModal();else dialog.open=true
  };
  const check=()=>{try{fresh()}catch{}};
  window.addEventListener('storage',e=>{if(e.key===null||expected.has(e.key))check()});
  window.addEventListener('pageshow',check)
 }
 function bind(el,{F,state,apply}){
  const $=q=>el.querySelector(q);
  const preview=$('.carry-preview'),file=$('[data-load]');
  let serial=0;
  $('[data-take]').onclick=()=>{
   return download(el,F,state,$('[data-addnotes]').checked)
  };
  $('[data-open]').onclick=()=>{serial++;preview.replaceChildren();file.value='';file.click()};
  file.onchange=async()=>{
   const f=file.files[0],current=++serial;
   if(!f)return;
   try{
    if(f.size>limit)throw Error('请选择小于 1 MB 的地下城存档。');
    let raw;try{raw=await f.text()}catch{throw Error('无法打开文件，请重选。')}
    if(!el.isConnected||current!==serial)return;
    const next=decode(raw,F);
    if(!next.notes)next.main.notes=state.notes;
    const old=summary(state,Agents.snapshot(),F),incoming=summary(next.main,next.hanami,F);
    preview.innerHTML=`<h3>导入前核对</h3>
     <table><thead><tr><th>进度</th><th>现在</th><th>导入后</th></tr></thead><tbody>${old.map(([key,n],i)=>`<tr><th>${key}</th><td>${n}</td><td>${incoming[i][1]}</td></tr>`).join('')}</tbody></table>
     <p>本机进度会被替换。${next.notes?'包括本机已有的委托笔记。':'这份存档不含笔记，本机笔记会保留。'}想保留原进度，可以先下载一份。</p>
     <div class="carry-actions"><button class="btn alt" data-cancel>取消</button><button class="btn" data-restore>确认替换</button></div>`;
    $('[data-cancel]').onclick=()=>{serial++;preview.textContent='已经取消，本机进度保持不变。';$('[data-open]').focus()};
    $('[data-restore]').onclick=()=>{
     if(!el.isConnected||current!==serial)return;
     serial++;apply(next)
    }
   }catch(e){if(current===serial)preview.textContent=e.message+' 本机进度保持不变。'}
   if(current===serial&&el.isConnected){preview.focus({preventScroll:true});preview.scrollIntoView({block:'nearest'})}
  }
 }
 return {encode,decode,parseProgress,panel,bind,read,commit,watch}
})();
