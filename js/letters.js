/* Optional travel stories. Turning over a postcard adds exactly one
 * souvenir, independent of AI progress, equipment and the five lanterns. */
window.createLetters=({F,esc,face,nav,app,read,visited,stamp,sheet,play})=>{
 const cards=window.Postcards;
 const count=()=>F.filter((_,i)=>read(i)).length;
 const art=i=>`<span class="letter-art page-${1+Math.floor(i/4)}" style="background-position:${i%2?100:0}% ${i%4>1?100:0}%" role="img" aria-label="${i===15?'戴蓝色邮帽的雪团叼来一封信':esc(cards[i].alt)}"></span>`;
 const no=i=>String(i+1).padStart(2,'0');
 const albumMessage=()=>count()===15?'从奈良的清晨到姬路的屋脊，雪团的十五封信都送到了。Michi 一枚枚数邮戳，Koko 合好旅行册，雪团终于把空邮袋放下歇脚。':'每层的红邮筒里藏着一张明信片。错过邮筒也没关系，读完第一块石碑就能在这里收信。';
 const stampIcon=i=>`<span aria-hidden="true" class="travel-mark"><i>旅の便り</i><b>${no(i)}</b><i>雪団郵便</i></span>`;
 function invite(){
  return `<a class="mail-invite" href="#album">${art(15)}<span><small>寄り道　·　支线</small><b>雪团的旅行册</b><span>在每层入口找红邮筒。翻开信，看一段日本风物。</span></span><strong>${count()} / 15　›</strong></a>`
 }
 function tile(i){
  const a=cards[i],collected=read(i),open=collected||visited(i);
  const text=`<span class="print">${art(i)}${collected?stampIcon(i):''}</span>
    <span><small>${no(i)}　${esc(a.place)}</small><b>${esc(a.title)}</b>
    <span>${open?esc(a.question):'去第 '+(i+1)+' 层找雪团 →'}</span>
    <em>${collected?'再读一遍':open?'有一封来信':'还没到访'}</em></span>`;
  return open?`<button class="letter-item" data-letter="${i}">${text}</button>`:
   `<a class="letter-item later" href="#play-${F[i].id}">${text}</a>`
 }
 function album(){
  app.innerHTML=nav('bag')+`<main class="wrap page travel-book">
   <div class="travel-title">${art(15)}
    <div><div class="en">風景の便り　/　${count()} 张邮戳 · 共 15 张</div>
    <h1>雪团的旅行册</h1>
    <p>${albumMessage()}</p>
    <a href="#map">回到地下城地图</a></div></div>
   <div class="letters">${cards.map((_,i)=>tile(i)).join('')}</div>
  </main>`;
  for(const b of app.querySelectorAll('[data-letter]'))b.onclick=()=>open(+b.dataset.letter,true)
 }
 function open(i,inBook=false){
  const a=cards[i];
  if(!a)return;
  const turnBack=read(i);
  const box=sheet('雪团来信　·　'+no(i)+' / 15','',[[inBook?'放回旅行册':'回到迷宫']]);
  box.w.classList.add('postcard');
  const {bd,ft}=box;
  const flip=document.createElement('button');
  flip.className='btn';
  ft.querySelector('button').classList.add('alt');
  ft.append(flip);
  let back=turnBack;
  let looking=false,choice='';
  function observation(){
   const details=document.createElement('details'),look=a.look;
   details.className='letter-look';
   details.open=looking;
   const options=i%2?[look.other,look.correct]:[look.correct,look.other];
   details.innerHTML=`<summary>和双猫找细节</summary>
    <div class="letter-speaker">${face('michi','hello')}<p><b>Michi</b>${esc(look.ask)}</p></div>
    <div class="look-choices" role="group" aria-label="选择你发现的细节">${options.map(t=>`<button type="button">${esc(t)}</button>`).join('')}</div>
    <div class="look-reply" aria-live="polite" aria-atomic="true"></div>`;
   const reply=details.querySelector('.look-reply'),buttons=[...details.querySelectorAll('button')];
   function respond(){
    const found=choice===look.correct;
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.textContent===choice));
    if(!choice)return;
    reply.innerHTML=`<div class="letter-speaker">${face('koko',found?'happy':'thinking')}<p><b>Koko</b>${esc(found?look.koko:look.hint)}</p></div>`+
     (found?`<div class="letter-speaker">${face('michi','happy')}<p><b>Michi</b>${esc(look.michi)}</p></div>`:'')
   }
   details.ontoggle=()=>{if(details.isConnected)looking=details.open};
   for(const button of buttons)button.onclick=()=>{
    choice=button.textContent;respond();
    Sfx.meow('koko',choice===look.correct?'find':'soft',{level:.47})
   };
   respond();
   return details
  }
  function show(){
   const ref=(name,url)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)} ↗</a>`;
   const card=`<div class="print">${art(i)}${read(i)?stampIcon(i):''}</div>`;
   const tag=`<div class="post-tag"><b>${esc(a.place)}</b><span lang="ja">${esc(a.jp)}</span></div>`;
   bd.innerHTML=back?`<article class="letter-back">${card}${tag}<h2 tabindex="-1">${esc(a.title)}</h2>
    <p>${esc(a.story)}</p>
    <aside><b>到了那里</b>　${esc(a.visit)}</aside>
    <div class="letter-sources">${ref(a.source,a.url)}${ref(a.more,a.moreUrl)}</div>
    <small>已收进旅行册　·　${count()} / 15</small></article>`:
    `<article class="letter-front">${card}${tag}
     <h2 tabindex="-1">${esc(a.question)}</h2><p>${esc(a.clue)}</p></article>`;
   if(back){
    const article=bd.querySelector('.letter-back');
    article.querySelector('aside').before(observation());
    TravelPrint.install(article,i)
   }else bd.querySelector('.letter-front').append(observation());
   flip.textContent=back?'看正面':'翻面读信';
   box.w.firstChild.scrollTop=0;bd.querySelector('h2').focus({preventScroll:true})
  }
  flip.onclick=()=>{
   back=!back;
   if(back&&!read(i)){
    stamp(i);Sfx.play('shine',.43);Sfx.meow(i%2?'koko':'michi','find',{delay:.245,level:.52});
    if(inBook){
     const el=app.querySelector('[data-letter="'+i+'"]');
     el?.querySelector('.print').insertAdjacentHTML('beforeend',stampIcon(i));
     if(el)el.querySelector('em').textContent='再读一遍';
     app.querySelector('.travel-title .en').textContent='風景の便り　/　'+count()+' 张邮戳 · 共 15 张';
     app.querySelector('.travel-title p').textContent=albumMessage()
    }
   }else Sfx.play('pop',.35,1.23);
   show()
  };
  const print=()=>{bd.querySelector('.print')?.addEventListener('click',()=>flip.click())};
  show();print();
  flip.addEventListener('click',print);
  if(!inBook)play()
 }
 return {open,album,invite,count}
};
