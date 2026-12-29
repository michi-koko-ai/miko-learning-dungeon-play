/* A low-motion route map using the same rooms, activities, rewards and
 * progress as the 3D field. It is also the fallback for WebGL-free devices. */
window.Footpath=(()=>{
 const key='miko-pocket-map',no=()=>false;
 let quick=false;
 try{quick=localStorage.getItem(key)==='1'}catch{}
 // Allocate on the real canvas. A trial context can consume the last free
 // slot, and success there says nothing about a different canvas. None of
 // the scenes needs stencil. Prefer smooth edges but keep depth and animation
 // if a constrained driver cannot allocate a multisample buffer.
 function renderer({canvas=document.createElement('canvas'),alpha=false,powerPreference='default'}={}){
  for(const kind of ['webgl2','webgl']){
   for(const antialias of [true,false]){
    const options={alpha,depth:true,stencil:false,antialias,powerPreference};
    let context;
    try{context=canvas.getContext(kind,options)}catch{continue}
    if(!context)continue;
    if(context.isContextLost())return null;
    try{return new THREE.WebGLRenderer({canvas,context,...options})}
    catch(err){
     // Changing options after allocation cannot replace a canvas's context.
     context.getExtension('WEBGL_lose_context')?.loseContext();
     throw err
    }
   }
  }
  return null
 }
 function prefer(s){
  quick=s;
  try{localStorage.setItem(key,s?'1':'0')}catch{}
 }
 function tile(i){return 'background-position:'+i%5*25+'% '+Math.floor(i/5)*50+'%'}
 function still(el){
  el.classList.add('paper-cat');
  el.style.cssText=tile(+el.dataset.wear||0)
 }
 const pair=(i)=>`<div class="paper-duo" aria-label="Michi 和 Koko 试穿${Cats.WEAR[i].n}" role="img">
  <span class="paper-cat michi" style="${tile(i)}"></span>
  <span class="paper-cat koko" style="${tile(i)}"></span>
 </div>`;
 function dresser(el,i,change){
  const $=s=>el.querySelector(s);
  el.classList.add('paper-closet');
  const select=$('select'),stage=$('.veranda'),reel=$('.reel');
  $('.pause').hidden=$('.verbs').hidden=$('label').hidden=true;
  select.replaceChildren(...window.FLOORS.map((f,j)=>new Option((j+1)+' · '+f.n,j)));
  select.value=String(i);
  reel.textContent='插画试衣间 · 此设备未启用 3D';
  function show(index){
   const outfit=Cats.WEAR[index];
   stage.innerHTML=pair(index);
   $('.detail').innerHTML=`<b>${outfit.n}</b><div>Michi · ${outfit.michi}<br>Koko · ${outfit.koko}</div>`;
   if(index!==i)change(i=index)
  }
  select.onchange=()=>show(Number(select.value));show(i);
  $('.patHint').textContent='上方换装，点猫语听她们轮流回应';
  const choices=$('.nya-choices');
  choices.replaceChildren();
  const sounds={hello:'招呼',curious:'好奇',soft:'撒娇',retry:'安慰',success:'答对',find:'发现',touch:'轻唤',go:'出发',win:'通关'};
  for(const [name,label] of Object.entries(sounds)){
   const b=document.createElement('button');b.textContent=label;
   b.onclick=()=>{
    if(Sfx.muted){$('.nya-muted .sound').focus();return}
    Sfx.cancel();
    Sfx.duet('michi',name);
    for(const item of choices.children)item.setAttribute('aria-pressed',item===b);
    $('.nya-head small').textContent=label+' · Michi 和 Koko'
   };
   choices.append(b)
  }
 }
 function path(el,act,switchView,collectFish){
  let nodes=[],all=[],f;
  const shape=[[12,100],[31,18],[50,74],[69,0],[88,52]],ids=['s0','s1','trial','s2','foe'];
  const find=id=>all.find(n=>n.id===id);
  const api={
   ok:true,quick:true,
   _t:{get objs(){return all}},
   async load(fi,isDone,opts={}){
    f=FLOORS[fi];
    all=World._t.layout(fi).objs.map(o=>({...o,done:!!isDone(o.id)}));
    const names=['先猜','实验','机关',fi===14?'派送':'对照','点灯'];
    const pts=shape.map(([x,y])=>[x*10,y*4]);
    const d=pts.map(([x,y],i)=>{
     if(i===0)return 'M'+x+' '+y;
     const [a,b]=pts[i-1],mid=(a+x)/2;return 'C'+mid+' '+b+' '+mid+' '+y+' '+x+' '+y
    }).join('');
    const z=CHAPTERS[f.ch].art;
    el.innerHTML=`<div class="pocket-field"><img class="pocket-bg" alt="" src="img/${z}.webp">
      <div class="pocket-trail"><div class="pocket-stops"><svg viewBox="0 0 1000 400" preserveAspectRatio="none" fill="none" aria-hidden="true">
       <path d="${d}" stroke="#6b452995" stroke-width="27"/><path d="${d}" stroke="#ffefd4" stroke-width="21"/>
       <path d="${d}" stroke="#b9623e" stroke-width="5" stroke-dasharray="8 14"/></svg>
       ${ids.map((id,i)=>`<button data-place="${id}" style="left:${shape[i][0]}%;top:${shape[i][1]}%">
         <b>${i+1}</b><span>${names[i]}</span></button>`).join('')}
       </div>${pair(opts.outfit??fi)}
      </div>
      <div class="pocket-choices"><button data-place="post">读雪团来信</button><button data-place="shelf">书架</button><button data-place="quest">委托</button>
      ${all.some(o=>o.t==='fish')?'<button class="pocket-fish">捡小鱼</button>':''}
      ${!opts.paperOnly?'<button class="walk-again">3D 漫游</button>':'<span>插画路线</span>'}</div>
      ${f.gear.fx.speed?'<small class="paper-speed" hidden></small>':''}</div>`;
    nodes=[...el.querySelectorAll('button[data-place]')];
    for(const b of nodes){
     const o=find(b.dataset.place);
     b.onclick=()=>act(o);
     if(o?.done)api.mark(o.id)
    }
    const fishButton=el.querySelector('.pocket-fish');
    if(fishButton){
     const fish=all.filter(o=>o.t==='fish');
     function showFish(){
      const left=fish.filter(o=>!o.done).length;
      fishButton.disabled=!left;
      fishButton.textContent=left?'捡小鱼':'小鱼已拾齐';
      fishButton.setAttribute('aria-label',left?'捡小鱼，本层还有 '+left+' 条':'本层小鱼已拾齐')
     }
     fishButton.onclick=()=>{
      const next=fish.find(o=>!o.done);
      if(!next)return;
      collectFish(next);next.done=true;showFish()
     };
     showFish()
    }
    api.setSpeed(opts.speed||1);
    const back=el.querySelector('.walk-again');
    if(back)back.onclick=()=>switchView(false);
    el.hidden=false;return true
   },
   mark(id){
    const obj=find(id);
    if(!obj)return;
    obj.done=true;
    const b=nodes.find(e=>e.dataset.place===id);
    if(id==='post'&&b){
     b.classList.add('read-letter');
     b.textContent='再读来信 ✓';
     b.setAttribute('aria-label','再读雪团来信，'+window.Postcards[f.i].title+'，已盖邮戳')
    }else if(b&&b.querySelector('b')){
     b.classList.add('visited');b.querySelector('b').textContent='✓';
     b.setAttribute('aria-label',b.querySelector('span').textContent+'，已完成')
    }
   },
   setOutfit(i){
    const duo=el.querySelector('.paper-duo');
    if(duo)duo.outerHTML=pair(i)
   },
   guideTarget(id){
    for(const b of nodes)b.setAttribute('aria-current',b.dataset.place===id?'step':'false')
   },
   call(mood,which=0){Sfx.meow(which?'koko':'michi',mood,{level:.55})},
   goTo(id,fn){if(find(id))fn()},
   movingTo:()=>null,
   setSpeed(value){
    const note=el.querySelector('.paper-speed');
    if(note){
     note.hidden=value<=1;
     if(!note.hidden)note.textContent='纸上点选就能到站。'+f.gear.n+'让双猫在 3D 漫游时走快 '+Math.round((value-1)*100)+'%。'
    }
   },
   ringGuide:no,cancelRoute:no,start:no,stop:no,act:no,jump:no
  };
  return api
 }
 return {path,renderer,prefer,still,dresser,pair,get quick(){return quick}}
})();
