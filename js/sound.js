// Short, gesture-initiated effects. Keep the sound clock tied to the game
// clock for poses, and to the actual tile reveal for the token demonstration.
window.Sfx=(()=>{
 const key='miko-dungeon-sfx',Audio=window.AudioContext||window.webkitAudioContext;
 const pool=new Map(),voices=new Set();
 let enabled=true,ctx,master,lastStep=-1,foot=0,sequence;
 try{enabled=localStorage.getItem(key)!=='off'}catch{}
 function unlock(){
  if(!enabled||!Audio||document.hidden)return;
  try{
   if(!ctx||ctx.state==='closed'){
    ctx=new Audio();
    master=ctx.createGain();master.gain.value=.82;master.connect(ctx.destination)
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch{/* The visible cues still work if this browser blocks audio. */}
 }
 // Touchend is needed on iOS. Re-check on the next gesture after an interruption.
 for(const event of ['pointerdown','touchend','keydown','click'])addEventListener(event,unlock,{capture:true,passive:true});
 function sample(name){
  if(pool.has(name))return pool.get(name);
  const bytes=atob(window.MikoFoley[name]),clip=ctx.createBuffer(1,bytes.length/2,24000);
  const data=clip.getChannelData(0);
  for(let i=0;i<data.length;i++){
   const n=bytes.charCodeAt(2*i)|(bytes.charCodeAt(2*i+1)<<8);
   data[i]=(n>=32768?n-65536:n)/32768
  }
  pool.set(name,clip);return clip
 }
 function play(name,level=.55,rate=1,delay=0){
  if(!enabled||!ctx||!master||document.hidden||!window.MikoFoley?.[name])return;
  if(voices.size>=8){const first=Array.from(voices).find(v=>!speaking.has(v))||voices.values().next().value;first.stop();voices.delete(first)}
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  src.buffer=sample(name);src.playbackRate.value=rate;gain.gain.value=level;
  src.connect(gain);gain.connect(master);voices.add(src);
  src.onended=()=>{speaking.delete(src);voices.delete(src);src.disconnect();gain.disconnect()};
  const start=ctx.currentTime+delay;
  src.start(start);return {src,gain,start}
 }

 // Calls are performed takes. Only vary the pick, never transpose a cat into the other cat.
 const calls={
  hello:['','Soft'],touch:['Paw','Soft',''],curious:['Ask'],retry:['Try'],
  success:['Up','Find'],find:['Find'],go:['Go'],soft:['Soft'],win:['Win']
 };
 const picks=new Map(), speaking=new Map();
 let quietUntil=0;
 function soundOff(){
  for(const [source,line] of speaking){
   const now=ctx.currentTime;
   if(line.start>now)source.stop();
   else{
    const g=line.gain.gain;
    g.setValueAtTime(g.value,now);g.linearRampToValueAtTime(0,now+.025);
    source.stop(now+.026)
   }
  }
  speaking.clear();quietUntil=0
 }
 // Drive the jaw from the actual sample's level, with one smooth value per 20 ms.
 const envelopes=new WeakMap();
 function envelope(b){
  if(envelopes.has(b))return envelopes.get(b);
  const pcm=b.getChannelData(0),a=[0];
  for(let i=0;i<pcm.length;i+=480){
   let e=0;for(let j=i;j<Math.min(pcm.length,i+480);j++)e+=pcm[j]*pcm[j];
   a.push(Math.min(.68,Math.sqrt(e/480)*3.1))
  }
  a.push(0);
  const smoothed=a.map((v,i)=>((a[i-1]||0)+2*v+(a[i+1]||0))*.25);
  envelopes.set(b,smoothed);return smoothed
 }
 function jaw(cat){
  if(!ctx||!speaking.size)return null;
  for(const line of speaking.values()){
   if(line.actor!==cat)continue;
   const pos=(ctx.currentTime-line.start)*50;
   if(pos<0||pos>=line.shape.length-1)return null;
   const i=Math.floor(pos);
   return line.shape[i]+(line.shape[i+1]-line.shape[i])*(pos-i)
  }
  return null
 }
 function meow(who,mood,{actor,level=.63,delay=0,priority=false,reply=false,fixed=false}={}){
  if(!enabled||!ctx||!master||document.hidden||sequence||!calls[mood])return 0;
  if(who!=='michi'&&who!=='koko')return 0;
  const now=ctx.currentTime;
  if(priority)soundOff();
  if(!reply&&now+delay<quietUntil)return 0;
  const id=who+'-'+mood,index=fixed?0:picks.get(id)||0,variants=calls[mood];
  const name=who+variants[index%variants.length];
  if(!fixed)picks.set(id,index+1);
  const result=play(name,level,1,delay);
  if(!result)return 0;
  const {src,gain,start}=result;
  speaking.set(src,{actor,gain,start,shape:envelope(src.buffer)});
  const length=src.buffer.getChannelData(0).length/24000;
  quietUntil=start+length+.25;
  return length
 }
 function duet(first,mood,a,b,delay=0){
  const length=meow(first,mood,{actor:a,level:.66,delay,priority:true,fixed:true});
  if(!length)return 0;
  const offset=delay+length+.12;
  meow(first==='michi'?'koko':'michi',mood,{actor:b,level:.63,delay:offset,reply:true,fixed:true});
  return offset
 }

 function silence(){
  for(const v of voices)v.stop();
  voices.clear();speaking.clear();quietUntil=0;lastStep=-1
 }
 const speaker='<path d="M3 9h4l5-4v14l-5-4H3z"/>';
 function icon(){
  const waves=enabled?'<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5a9 9 0 0 1 0 14"/>':'<path d="m16 10 5 5m0-5-5 5"/>';
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">${speaker}${waves}</svg><span>${enabled?'音效':'静音'}</span>`
 }
 const tip=()=>enabled?'关闭音效':'开启音效';
 const button=(label='游戏音效')=>`<button type="button" class="sound" aria-label="${label}" aria-pressed="${enabled}" title="${tip()}">${icon()}</button>`;
 addEventListener('click',e=>{
  if(!e.target.closest?.('button.sound'))return;
  enabled=!enabled;
  try{localStorage.setItem(key,enabled?'on':'off')}catch{}
  document.querySelectorAll('button.sound').forEach(b=>{
   b.setAttribute('aria-pressed',enabled);b.title=tip();b.innerHTML=icon()
  });
  if(enabled){
   unlock();
   if(!sequence)play('bell',.44)
  }else silence();
  for(const t of document.querySelectorAll('.nya-bank'))t.dataset.muted=String(!enabled)
 });
 // Cue times are in animation seconds. An interrupted pose has no pending audio.
 const cues={
  wave:[[.286,'meow',.62]],ring:[[.33,'bell',.79]],
  jump:[[.107,'air',.66],[.68,'land',.35]],
  pounce:[[.163,'air',.79],[.593,'pop',.47],[1.12,'land',.23]],
  guard:[[.15,'thud',.48],[.18,'bell',.4,1.32]],hurt:[[.079,'thud',.72,.8]],
  eat:[[.426,'pop',.23,1.46],[.693,'pop',.22,1.29]],
  sniff:[[.29,'air',.32,1.45],[.61,'air',.27,1.29]],
  cheer:[[.48,'pad',.17],[1.123,'step',.17]],
  focus:[[.248,'pop',.23,1.55]]
 };
 function track(cat,dt){
  if(!dt||!enabled||!ctx||document.hidden)return;
  const k=cat.k,rate=k?.94:1.055;
  if(cat.a){
   if(cat.jumpingCall&&cat.a==='jump'&&cat.at>=.2&&cat.at-dt<.2){
    cat.jumpingCall=false;
    meow(cat.n,'success',{level:.48,actor:cat,fixed:true})
   }
   for(const [at,name,gain,speed=1] of cues[cat.a]||[]){
    if(cat.at+1e-8<at||cat.at-dt+1e-8>=at)continue;
    if(name==='meow'){if(!cat.audition)meow(cat.n,'touch',{actor:cat,level:gain})}
    else play(name,gain,speed*rate)
   }
   return
  }
  // Merge close contacts (diagonal pairs and the two cats walking together).
  if(cat.w<.12||ctx.currentTime-lastStep<.139||!cat.legs.some(l=>l._sole?.landed))return;
  lastStep=ctx.currentTime;
  play(['step','pad','tap'][foot++%3],(.124+.057*cat.r)*cat.w,rate*(1+.15*cat.r))
 }
 function cancel(){
  if(!sequence)return;
  clearTimeout(sequence.timer);
  for(const tile of sequence.tiles)tile.classList.remove('awaiting');
  sequence=null
 }
 function count(root,tiles,chime=true){
  cancel();
  soundOff();
  const run=sequence={tiles};
  for(const tile of tiles){tile.classList.remove('sounded');tile.classList.add('awaiting')}
  const bell=root.querySelector('.tokenBell');
  function beat(i){
   if(sequence!==run)return;
   if(!root.isConnected||root.closest?.('details:not([open])')||document.hidden){cancel();return}
   const tile=tiles[i];tile.classList.remove('awaiting');tile.classList.add('sounded');
   if(bell){bell.classList.remove('ding');void bell.offsetWidth;bell.classList.add('ding')}
   if(chime)play('bell',.76);else play('step',.31,1.24);
   if(ctx&&enabled)quietUntil=ctx.currentTime+(chime?.44:.20);
   if(i+1<tiles.length)run.timer=setTimeout(()=>beat(i+1),chime?545:310);
   else sequence=null
  }
  if(tiles.length)beat(0);else cancel()
 }
 const stop=()=>{cancel();silence()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 addEventListener('pagehide',stop);
 return {play,track,button,count,cancel,stop,meow,duet,jaw,soundOff,get muted(){return !enabled}}
})();
