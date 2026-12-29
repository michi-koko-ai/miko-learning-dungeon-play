// Optional, recorded with the same 3D characters and game sound. No video is
// fetched or started until the player explicitly asks to watch the short.
window.CatCinema=(()=>{
 const source='media/duet.mp4';
 const clips=[
  [0,'挥爪','Michi 招手，Koko 也喵了一声。'],
  [93,'探查','Michi 戴着圆眼镜，凑近闻一闻。'],
  [164,'摇铃','小邮差 Koko 抬起爪子，叮铃！'],
  [232,'走跑','两位乘务员从小步走换成奔跑。'],
  [328,'吃鱼','双猫低下头，咬一口小鱼干。'],
  [395,'跳跃','前爪离地，后腿一蹬，尾巴跟着抬起。'],
  [459,'接星星','Michi 和 Koko 把星光传给对方。'],
  [567,'庆祝','通关啦！两只猫一前一后地欢呼。']
 ];
 function install(panel,still=false){
  if(!window.HTMLDialogElement||!document.createElement('video').canPlayType('video/mp4'))return;
  const launch=document.createElement('button');
  launch.type='button';launch.className='see-short';launch.setAttribute('aria-haspopup','dialog');
  launch.innerHTML='<span aria-hidden="true">▶</span> 看动作短片 · 22 秒';
  panel.querySelector(still?'.reel':'.patHint').append(launch);
  launch.onclick=()=>open(panel,launch,still)
 }
 function open(panel,launch,still){
  // Pausing the real-time scene frees the GPU on slow devices. A manually
  // paused or reduced-motion wardrobe must stay paused when the film closes.
  const play=panel.querySelector('.pause');
  const resume=!still&&play?.dataset.paused==='false';
  if(resume)play.click();
  Sfx.stop();
  const box=document.createElement('dialog');
  box.className='cat-cinema';box.setAttribute('aria-labelledby','film-title');
  box.innerHTML=`<header><h2 id="film-title">樱花廊下</h2>${Sfx.button('短片与游戏音效')}
    <button type="button" class="ib close-short" aria-label="关闭短片">×</button></header>
    <div class="film-body"><div class="film-player">
    <video playsinline disablepictureinpicture aria-label="Michi 和 Koko 的八个衣橱镜头"></video>
    <div class="film-controls"><button class="play-short">暂停</button>
    <input type="range" aria-label="短片进度（秒）" min="0" max="22.1" value="0" step="0.1">
    <output>0:00</output></div></div>
    <div class="film-chapters"><p>衣橱实录　·　点动作可以跳到那一幕</p>
    <div class="film-grid">${clips.map(([,title],k)=>`<button data-shot="${k}">${title}</button>`).join('')}</div>
    <p class="film-caption"></p></div></div>`;
  document.body.append(box);
  const $=selector=>box.querySelector(selector);
  const video=$('video'),toggle=$('.play-short'),slider=$('input'),buttons=Array.from(box.querySelectorAll('[data-shot]'));
  let current=-1,closed=false,url=null;
  const request=new AbortController();
  function enable(enabled){
   for(const b of [...buttons,toggle,slider])b.disabled=!enabled
  }
  function sound(){video.muted=Sfx.muted}
  function display(){
   const t=video.currentTime;
   const k=clips.reduce((x,[frame],j)=>t*30+.1>=frame?j:x,0);
   if(current!==k){
    current=k;
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===k)));
    $('.film-caption').textContent=clips[k][2]
   }
   toggle.textContent=video.ended?'重播':video.paused?'播放':'暂停';
   $('output').textContent='0:'+String(Math.floor(t)).padStart(2,'0');slider.value=t
  }
  function start(){
   if(closed||document.hidden||!video.src||video.error)return;
   sound();
   video.play().catch(e=>{
    if(closed||e.name==='AbortError')return;
    display();if(!video.error)$('.film-caption').textContent='点播放，继续看双猫的动作。'
   })
  }
  function pause(){video.pause()}
  function exit(){
   if(closed)return;
   closed=true;pause();request.abort();
   video.onerror=null;
   video.removeAttribute('src');video.load();
   // After a seek, WebKit can still have a range read in its media process
   // even after load() detaches the source. Let cancellation reach it first.
   // Retain only the old URL during that grace period, not the whole dialog.
   if(url)setTimeout(URL.revokeObjectURL.bind(URL),1500,url);
   document.removeEventListener('visibilitychange',pause);
   window.removeEventListener('pagehide',pause);
   window.removeEventListener('hashchange',exit);
   window.removeEventListener('click',sound);
   if(box.open)box.close();box.remove();
   if(resume&&play.isConnected&&play.dataset.paused==='true')play.click();
   if(launch.isConnected)launch.focus({preventScroll:true})
  }
  for(const e of ['timeupdate','play','pause','ended','seeked'])video.addEventListener(e,display);
  video.onerror=()=>{
   if(closed)return;
   $('.film-caption').textContent='这台设备暂时无法播放短片。关闭后还可以试衣、听猫语。';
   enable(false)
  };
  toggle.onclick=video.onclick=()=>video.paused?start():pause();
  slider.oninput=()=>{video.currentTime=Number(slider.value);display()};
  buttons.forEach((b,k)=>b.onclick=()=>{video.currentTime=clips[k][0]/30;display();start()});
  $('.close-short').onclick=exit;box.addEventListener('close',exit);
  box.onclick=e=>{
   if(e.target!==box)return;
   const r=box.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)exit()
  };
  window.addEventListener('hashchange',exit);
  window.addEventListener('pagehide',pause);
  document.addEventListener('visibilitychange',pause);
  window.addEventListener('click',sound);
  box.showModal();
  sound();enable(false);$('.film-caption').textContent='小猫们正在准备出场…';
  async function load(){
   // Even a static host that ignores Range can seek through a local blob.
   // The offline edition already has a seekable, embedded data URL.
   if(!source.startsWith('data:')){
    const res=await fetch(source,{signal:request.signal});
    if(!res.ok)throw Error('clip unavailable');
    const data=await res.blob();
    if(closed)return;
    url=URL.createObjectURL(data)
   }
   video.src=url||source;
   enable(true);display();start()
  }
  load().catch(()=>{if(!closed)video.onerror()})
 }
 return {install}
})();
