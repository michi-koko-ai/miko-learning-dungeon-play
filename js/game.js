/* 地下城进度保存在当前浏览器。 */
{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const app=$('#app'),layer=$('#layer'),playEl=$('#play');
const F=window.FLOORS,CH=window.CHAPTERS,NUM=['一','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五'];
F.forEach((f,i)=>f.i=i);

/* ---------- 存档 ---------- */
const KEY='infer-dungeon-v1',blank=()=>({epoch:0,mail:0,done:{},energy:4,lead:'michi',outfit:-1,keep:{},keepSig:{},battles:{},notes:{},stamps:{},night:{},recall:{},fieldwork:{},discovery:{},bento:{},at:0});
const clean=o=>{const b=blank();if(!o||typeof o!=='object')return b;for(const k in b)if(typeof o[k]===typeof b[k]&&o[k]!==null&&!Array.isArray(o[k]))b[k]=o[k];if(b.lead!=='koko')b.lead='michi';return b};
let st=blank(),temporary=false;
try{st=clean(JSON.parse(Passport.read(KEY)))}catch(e){temporary=true}
function save(){st.at=Date.now();temporary=Passport.commit([[KEY,JSON.stringify(st)]])!=='saved'}
/* ---------- 数值 ---------- */
const has=k=>!!st.done[k],owned=()=>F.filter(f=>has(f.id+'.trial'));
const fx=(k)=>owned().reduce((a,f)=>f.gear.fx[k]===undefined?a:typeof f.gear.fx[k]==='number'&&k!=='speed'?a+f.gear.fx[k]:f.gear.fx[k],0);
const worth=k=>{const [f,t]=k.split('.'),fl=F.find(x=>x.id===f);if(!fl)return 0;return t==='foe'?(fl.boss?120:60):t==='trial'?25:t==='quest'||t==='express'?40:t[0]==='r'?15:t[0]==='s'?10:5};
const xp=()=>Object.keys(st.done).reduce((a,k)=>a+worth(k),0),need=l=>16*l*(l-1);
const level=(x=xp())=>{let l=1;while(l<15&&need(l+1)<=x)l++;return l};
const TITLES=['迷路的小猫','提灯学徒','见习冒险者','石板读者','迷宫行者','机关师','引擎学徒','引擎匠人','缓存猎人','量化剑士','并行术士','集群向导','推理大师','地下城主','万流之主'];
const title=l=>TITLES[Math.min(l,TITLES.length)-1];
const maxE=()=>10+fx('emax'),maxH=()=>3+fx('hp')+(st.lead==='koko'?1:0);
const nextFloor=()=>{const i=F.findIndex(f=>!has(f.id+'.foe'));return i<0?14:i};
const TOPIC=['词元','注意力','预填充与解码','显卡与显存','KV 缓存','第一次部署','连续批处理','前缀缓存','量化','推测解码','算子与 CPU','并行与 MoE','PD 分离','集群路由','生产设计'];
let picked=null; // 导览图上选中的楼层
const addE=n=>st.energy=Math.max(0,Math.min(maxE(),st.energy+n));
function earn(k,e=0){if(has(k))return null;const a=level();const before=st.energy;st.done[k]=1;addE(e);const b=level();if(b>a)st.energy=maxE();save();hud();return{xp:worth(k),e:b>a?0:st.energy-before,up:b>a?b:0}}
// Costumes affect visuals only. Gear earned at a trial keeps its own effect.
const pinned=()=>Number.isInteger(st.outfit)&&F[st.outfit]&&has(F[st.outfit].id+'.trial')?st.outfit:-1;
const attire=i=>pinned()<0?i:pinned();
function pinOptions(i,award=false){
 const f=F[i],open=has(f.id+'.trial'),pin=pinned();
 const active=pin>=0?'常穿 · '+Cats.WEAR[pin].n:'跟随楼层换装';
 const status=award?'解锁常穿 · '+Cats.WEAR[i].n:active;
 const guide=award?(pin===i?'出发后也会穿它。':pin>=0?'目前'+active+'。':'可把这套穿到其他楼层。'):
  open?'服装只改变外观，装备能力始终生效。':'试穿不影响闯关。解开第'+NUM[i]+'层机关，就能常穿这套。';
 return `<span><b>${esc(status)}</b><small>${esc(guide)}</small></span>${open||pin!==-1?`<button type="button" class="btn alt" data-pin="${pin===i||!open?-1:i}">${pin===i||!open?'随层换装':'常穿这套'}</button>`:''}`
}
function fitting(i,award=false){
 return `<div class="pin-controls" data-fitting="${i}" data-unlock="${award?1:0}" aria-live="polite">${pinOptions(i,award)}</div>`
}
function celebrate(f){
 const style=Cats.WEAR[f.i];
 return `<section class="unlock">
  <div class="skill-found">${gearPic(f.i)}<div><b>${esc(f.gear.n)} <span class="en">${esc(f.gear.e)}</span></b><p>${esc(f.gear.d)}</p></div></div>
  <p class="skill-hint"><b>能力已启用</b>　${esc(Inquiry.use[f.i])}${f.i===3?' 加速适用于 3D 步行。插画地图点一下就能到达。':''}</p>
  <div class="duo-fit">${['michi','koko'].map(n=>`<button data-cuddle="${n}" aria-label="和 ${n==='michi'?'Michi':'Koko'} 打招呼，${esc(style[n])}">${cat(n,'',f.i,'data-sit="no" data-fit="yes"')}<span>${n==='michi'?'Michi':'Koko'}</span></button>`).join('')}</div>
  ${fitting(f.i,true)}
 </section>`
}
document.addEventListener('click',e=>{
 const pet=e.target.closest('[data-cuddle]');
 if(pet){
  const rig=$('canvas',pet).cat;
  rig?.act('wave');Sfx.meow(pet.dataset.cuddle,'touch',{priority:true,actor:rig,delay:.14});
  return
 }
 const btn=e.target.closest('[data-pin]');
 if(!btn)return;
 const look=Number(btn.dataset.pin);
 if(!Number.isInteger(look)||(look!==-1&&(!F[look]||!has(F[look].id+'.trial'))))return;
 st.outfit=look;save();
 if(cur)rooms.setOutfit(attire(cur.i));
 const line=btn.closest('[data-fitting]');
 line.innerHTML=pinOptions(+line.dataset.fitting,line.dataset.unlock==='1');
 const next=$('button',line);
 if(next)next.focus({preventScroll:true});else $('.wardPicker select')?.focus({preventScroll:true});
 Sfx.play('shine',.32,1.1);
 toast(look<0?'出发时跟着楼层换装':'常穿'+Cats.WEAR[look].n+' · 已记入背包')
});
const gain=g=>g?`经验 +${g.xp}${g.e?`，能量 +${g.e}`:''}${g.up?`。升到 ${g.up} 级：${title(g.up)}，能量补满`:''}`:'';
let tt;function toast(s){if(!s)return;const t=$('#toast');t.textContent=s;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3000)}

/* ---------- 小部件 ---------- */
const gearPic=(n,c='')=>`<span class="g ${c}" style="background-position:${n%5*25}% ${Math.floor(n/5)*50}%" aria-hidden="true"></span>`;
const keeper=f=>`<span class="keeper" role="img" aria-label="${esc(f.fn)}" style="background-position:${f.i%5*25}% ${Math.floor(f.i/5)*50}%"></span>`;
const cat=(n,c='',w=0,o='')=>`<canvas class="cat paper-cat ${n} ${c}" style="background-position:${w%5*25}% ${Math.floor(w/5)*50}%" data-cat="${n}" data-wear="${w}" ${o} aria-hidden="true"></canvas>`;
const face=(n,mood='hello')=>`<span class="face illustration ${n} ${mood}" role="img" aria-label="${n==='koko'?'Koko':'Michi'}"></span>`;
const IC={back:'<path d="M15 5l-7 7 7 7"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>'};
const icon=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const hearts=(n,m)=>`<span class="hearts" role="img" aria-label="${n} 颗心，共 ${m} 颗">${Array.from({length:m},(_,i)=>`<svg class="${i<n?'':'no'}" viewBox="0 0 24 24"><path d="M12 20.5C5 15.5 2.5 12 2.5 8.300A4.800 4.800 0 0 1 12 6.800 4.800 4.800 0 0 1 21.500 8.300C21.500 12 19 15.500 12 20.500z"/></svg>`).join('')}</span>`;
const energy=()=>`<span>能量<span class="en-bar"><i style="width:${st.energy/maxE()*100}%"></i></span>${st.energy}/${maxE()}</span>`;
const fmt=v=>Number(v).toLocaleString('en-US',{maximumFractionDigits:6});
const kids=()=>ORDER;
const pips=f=>`<span class="pips" role="img" aria-label="完成 ${kids(f).filter(k=>has(f.id+'.'+k)).length} / 5">${kids(f).map(k=>`<i class="${has(f.id+'.'+k)?'on':''}"></i>`).join('')}</span>`;
function vis(v){if(!v)return'';let h='';
 if(v.f)h=`<ol class="flow">${v.f.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`;
 if(v.b){const m=Math.max(1e-12,...v.b.map(x=>x[1]));h=`<div class="bars">${v.b.map(x=>`<div class="bar"><span>${esc(x[0])}</span><div class="t"><i style="width:${x[1]/m*100}%"></i></div><b>${esc(x[2])}</b></div>`).join('')}</div>`}
 if(v.g)h=`<div class="grid">${v.g.map(([l,d])=>`<span>${esc(l)}</span><div class="cells">${[...d].map(c=>`<i class="c${c}"></i>`).join('')}</div>`).join('')}</div><div class="legend">${Object.entries(v.k).map(([k,n])=>`<span><i class="c${k}"></i>${esc(n)}</span>`).join('')}</div>`;
 return h+(v.note?`<p class="note">${esc(v.note)}</p>`:'')}
const steleHTML=(f,n,field=false)=>{const s=f.stele[n];return`<h2>${esc(s.t)}</h2>${n===0?intro(f):`<div class="metaphor">${face(n%2?'koko':'michi')}<span>${esc(s.m)}</span></div>`}<p class="txt">${esc(s.b)}</p>${vis(s.v)}${field?Study.stone(f.i,n):''}${n===1?`<details class="fieldwork"><summary>动手试试 · ${f.i===2?'让 Koko 继续报站':window.Workshop.examples[f.i][0]}</summary>${micro(f)}</details>`:''}${s.code?`<pre tabindex="0"><code>${esc(s.code)}</code></pre>`:''}${field?Study.refs(f.i,true):''}`};
const resHTML=f=>`<ul class="res">${f.res.map((r,n)=>`<li><div><div class="m">${r.star?'<span class="tag ok">先看这个</span> ':''}${esc(r.k)}，${esc(r.d)}</div><a href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.n)}</a><div class="m">${esc(r.s)}</div><div class="w">${esc(r.w)}</div></div><button class="chk" data-res="${f.id}.r${n}" aria-pressed="${has(f.id+'.r'+n)}">${has(f.id+'.r'+n)?'学过了':'标记学过'}</button></li>`).join('')}</ul>`;
const questHTML=f=>`<h2>委托：${esc(f.quest.t)}</h2><p class="txt">${esc(f.quest.d)}</p><label>记下你的发现（可以不写）<textarea data-note="${f.id}" maxlength="2000">${esc(st.notes[f.id]||'')}</textarea></label><button class="btn ${has(f.id+'.quest')?'alt':''}" data-quest="${f.id}" ${has(f.id+'.quest')?'disabled':''}>${has(f.id+'.quest')?'已经交过这份委托':'我做完了，交委托'}</button>`;
const lootHTML=f=>`<div class="loot">${gearPic(f.i)}<div><b>${esc(f.gear.n)} <span class="en">${esc(f.gear.e)}</span></b>${esc(f.gear.d)}<small class="gear-use">${esc(Inquiry.use[f.i])}</small></div></div>`;
document.addEventListener('click',e=>{
 const r=e.target.closest('[data-res]');if(r){const k=r.dataset.res;if(has(k)){delete st.done[k];save();hud()}else toast(gain(earn(k,2)));const on=has(k);r.setAttribute('aria-pressed',on);r.textContent=on?'学过了':'标记学过';if(on)rooms.ok&&cur&&cur.id===k.split('.')[0]&&rooms.mark('shelf')}
 const q=e.target.closest('[data-quest]');if(q){const id=q.dataset.quest;toast('委托完成。'+gain(earn(id+'.quest',2)));q.disabled=true;q.textContent='已经交过这份委托';if(cur&&cur.id===id&&rooms.ok)rooms.mark('quest')}});
document.addEventListener('input',e=>{const n=e.target.closest('[data-note]');if(n){st.notes[n.dataset.note]=n.value;save()}});

/* 机关：先猜，再揭晓，然后自己拨 */
function bellLesson(){
 return `<div class="warmup"><b>先听一个 3 枚词元的小例子。</b>第一遍读完点单纸，写出「好」，随后两遍分别写「吃」和「！」。每响一次，模型就完成一遍。下面请把输出换成 200 枚来估算。
 <div class="bellLesson"><button type="button" class="listen">${gearPic(0,'tokenBell')}<span>听铃声</span></button>
 <div class="tiles" aria-label="三个示例词元"><span>好</span><span>吃</span><span>！</span></div></div></div>`
}
function trial(el,f,after){const t=f.trial,lg=t.log,a=Math.log(t.min||1),b=Math.log(t.max);
 const val=x=>Inquiry.dial(t,x);
 el.innerHTML=`<h2>机关 · 先猜一猜</h2>${!f.i?bellLesson():Trail.warmup(f.i)}<p class="txt">${esc(t.q)}</p><details class="tip"><summary>给我一点提示</summary>${hints[f.i]}</details>${Trail.guesses(f.i)}<div class="guess"><output>?</output><input type="range" aria-label="你的猜测" ${lg?'min="0" max="400" step="1" value="60"':`min="${t.min}" max="${t.max}" step="${t.step}" value="${t.min+Math.round((t.max-t.min)*.15/t.step)*t.step}"`}></div><button class="btn go" disabled>点选估值，或拨动滑块</button><div class="out" aria-live="polite"></div>`;
 if(!f.i){
  const demo=$('.bellLesson',el),listen=$('.listen',demo);
  const ring=()=>{Sfx.count(demo,$$('.tiles span',demo));$('.listen span:last-child',demo).textContent='再听一次'};
  listen.onclick=ring;
  if(el.closest('.sheet'))ring()
 }
 const inp=$('.guess input',el),o=$('.guess output',el),options=$$('[data-num]',el);
 let chosen=null,attempts=0,settled=false,last=null;
 function show(g){
  o.textContent=(chosen==null?fmt(g):g.toLocaleString('en-US',{maximumFractionDigits:4}))+' '+t.unit;
  if(attempts)$('.out',el).textContent='';
  options.forEach(x=>x.setAttribute('aria-pressed',+x.dataset.num===chosen));
  const send=$('.go',el);send.disabled=settled||g===last;
  send.textContent=g===last?'换一个估值试试':attempts?'再试一次':'就猜这个'
 }
 inp.oninput=()=>{chosen=null;show(val(inp.value))};
 options.forEach(btn=>btn.onclick=()=>{
  chosen=+btn.dataset.num;inp.value=lg?Math.round(400*(Math.log(chosen)-a)/(b-a)):chosen;show(chosen)
 });
 $('.go',el).onclick=()=>{
  if(settled)return;
  const g=chosen??val(inp.value);
  if(g===last)return;
  const {ok,near,exact}=Inquiry.judge(t,g);
  if(!ok){
   last=g;attempts++;
   $('details.tip',el).open=true;
   for(const btn of options)if(+btn.dataset.num===g){btn.classList.add('retry');btn.setAttribute('aria-pressed','false')}
   const send=$('.go',el);send.disabled=true;send.textContent='换个估值试试';
   $('.out',el).innerHTML=`<div class="answer miss">${face('koko','thinking')}<b>${near?'很接近，':''}${fmt(g)} ${esc(t.unit)} ${g>t.ans?'偏大':'偏小'}</b>
    <p>${hints[f.i]}</p><details class="solve" ${attempts>1?'open':''}><summary>让 Koko 算给我看</summary>
    <p>${esc(t.why)}</p><p>${Inquiry.label(t.ans)} ${esc(t.unit)}。试着从上面选出最接近的数。</p></details>
    <button class="trail-jump pick-again">回去选一次</button></div>`;
   $('.pick-again',el).onclick=()=>{const pick=options.find(b=>!b.classList.contains('retry'))||inp;pick.scrollIntoView({block:'center',behavior:'instant'});pick.focus({preventScroll:true})};
   if(el.closest('.sheet'))$('.out',el).scrollIntoView({block:'nearest',behavior:'instant'});
   Sfx.meow('koko','retry',{level:.49});return
  }
  settled=true;
  options.forEach(x=>x.disabled=true);inp.disabled=true;$('.go',el).hidden=true;
  const first=!has(f.id+'.trial'),e=earn(f.id+'.trial',4);
  Sfx.cancel();
  Sfx.play('shine',.39);Sfx.meow(st.lead,'find',{delay:.19,priority:true});
  if(first)toast('机关能力已启用 · '+f.gear.n+' · '+gain(e));
  $('.out',el).innerHTML=`<div class="answer">${face('michi','happy')}<b>${exact?'正好！':('估值接近。计算结果为 ')}${Inquiry.label(t.ans)} ${esc(t.unit)}</b><p>${esc(t.why)}</p></div>${first?celebrate(f):''}<div class="engineer"><b>${esc(EP[f.i].tool)}</b><p>${esc(EP[f.i].trade)}</p>${has(f.id+'.insight')?'守护已激活 · 本层每场可挡一次攻击':`<button class="more-micro trail-jump">现场实验，给${esc(f.gear.n)}加守护 →</button>`}</div><h3>自己拨一拨</h3><div class="lab"></div>`;
  lab($('.lab',el),t.lab);const retryLab=$('.more-micro',el);
  if(retryLab)retryLab.onclick=()=>{retryLab.insertAdjacentHTML('afterend',micro(f));const root=retryLab.nextElementSibling;retryLab.remove();mountMicro(root,f);root.scrollIntoView({block:'nearest'})};
  after&&after();
  if(el.closest('.sheet'))$('.out',el).scrollIntoView({block:'start',behavior:'instant'})}}
function lab(el,L){const v={};el.innerHTML=L.s.map(([k,n,mn,mx,sp,d])=>{v[k]=d;return`<div class="slider"><label><span>${esc(n)}</span><output>${fmt(d)}</output></label><input type="range" data-k="${k}" aria-label="${esc(n)}" min="${mn}" max="${mx}" step="${sp}" value="${d}"></div>`}).join('')+'<div class="bars"></div>'+(L.note?`<p class="note">${esc(L.note)}</p>`:'');
 const bars=$('.bars',el),draw=()=>{const o=L.out(v);if(bars.children.length!==o.length)bars.innerHTML=o.map(()=>'<div class="bar"><span></span><div class="t"><i></i></div><b></b></div>').join('');o.forEach((x,i)=>{const r=bars.children[i];r.children[0].textContent=x[0];r.querySelector('i').style.width=Math.max(0,Math.min(100,x[1]/x[2]*100))+'%';r.children[2].textContent=x[3]})};
 el.oninput=e=>{const k=e.target.dataset.k;if(!k)return;v[k]=+e.target.value;e.target.parentElement.querySelector('output').textContent=fmt(v[k]);draw()};draw()}

/* ---------- 页面 ---------- */
/* 五座庭院。灯火只由守关胜利点亮，试穿、看攻略和预览均不改变进度。 */
const symbols={
 post:'<rect x="2" y="5" rx="3" width="20" height="14"/><path d="m3 6 9 8 9-8"/>',
 flower:'<path d="M12 6C6-1 3 8 7 10c-9 .2-5 10 1 6-3 8 6 9 6 2 6 5 11-3 4-6 8-5 0-11-4-5z"/><circle cx="12" cy="12" r="2"/>',
 paw:'<path fill="currentColor" stroke="none" d="M4 17c0-2 2-3 3-5q5-6 10 0c1 2 3 3 3 5 0 5-4 4-8 3s-8 3-8-3Z"/><g fill="currentColor" stroke="none"><ellipse cx="4" cy="9" rx="2.2" ry="3"/><ellipse cx="9" cy="5" rx="2.2" ry="3.1"/><ellipse cx="15" cy="5" rx="2.2" ry="3.1"/><ellipse cx="20" cy="9" rx="2.2" ry="3"/></g>',
 map:'<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',
 guide:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
 book:'<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',
 bag:'<path d="M9 6V4q3-3 6 0v2M4 20v-9a8 6 0 0 1 16 0v9q-8 2-16 0ZM8 20v-5h8v5M10 10h4"/>',
 wardrobe:'<path d="m8 3-6 4 2 5 3-1v10h10V11l3 1 2-5-6-4q-4 6-8 0Z"/>',
 light:'<path d="M12 1v3M8 4h8m-8 15h8m-4 0v4"/><rect x="5" y="5" width="14" height="13" rx="5" fill="currentColor" fill-opacity=".2"/><path d="M6 9h12M6 14h12M12 9v5"/>'
};
const sig=n=>`<svg class="signet" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${symbols[n]}</svg>`;
const cleared=f=>has(f.id+'.foe'), lightCount=()=>F.filter(cleared).length;
const nav=c=>`<nav class="nav path-nav" aria-label="主导航"><div class="wrap"><a class="wordmark" href="#home">${sig('paw')} MIKO</a>${[['map','地图'],['guide','攻略'],['book','手册'],['bag','背包'],['wardrobe','衣橱']].map(([h,n])=>`<a href="#${h}" ${c===h?'aria-current="page"':''}>${sig(h)}${n}</a>`).join('')}<span class="lv">${sig('light')} ${lightCount()} / 15</span>${Sfx.button()}</div></nav>`;
const note=()=>temporary?'浏览器暂时不能保存进度。关掉窗口前，请在背包里下载存档。':'进度保存在当前浏览器。换设备或网址前，可以在背包里下载存档。';
const arcs=[
 '一行字从哪里来？跟着铃声，看看模型怎样写出第一句话。',
 '灯油快用完了。算出显存还剩多少，才能让灯笼窟重新开张。',
 '水镜里挤满了等待回答的旅人。让他们拼车，试试能快多少。',
 '瀑布拦住了去路。找到最慢的一步，让队伍一起过桥。',
 '最后三盏灯散落在云端。把请求送去合适的机器，点亮回家的路。'
];
const trailTips=[
 '饭团店有一只铃铛。每读一枚词元就响一下，读完四个字一定会响四声吗？',
 '狸猫忘记了前半句话。找出哪些词该被注意到，领走注目折扇。',
 'Michi 在读长卷，Koko 的报站声却停了。要怎样让两边都赶上时间？',
 '厨房的锅都热了，菜却没送到。来算一算搬运的速度。',
 '书斋每天都把旧书重抄一次。哪些内容可以留到下一轮？',
 '摊位前越排越长。试着估算同时有多少人在等一份回答。',
 '短途旅客想提前下车。怎样让空位马上坐上下一位？',
 '客人们都念同一段开场白。从第一个不同的词元切开，看能省下多少次计算。',
 '云上的行囊装不下模型了。少用几位数字，重量能减多少？',
 '让小狐狸先猜几步，再一起核对。猜错一步，后面的还算吗？',
 '工匠盯着空转的齿轮。先测一测，究竟是谁在等谁？',
 '双尾狼召集了所有专家。每次回答，真的要每位都出手吗？',
 '邮差要送一整段记忆过河。算算这段路会花多少毫秒。',
 '八条水路只有一条还记得你。怎么选才不必重走上次的路？',
 '万流之龙要一份最后的报价。每写一百万个词元，要花多少钱？'
];
const chapterOf=f=>CH[f.ch];
function nextMessage(f){
 const k=objective(f);
 if(k==='s0')return has(f.id+'.predict')?'记得刚才的猜想吗？回到第一块石碑，改动图里的条件，看结果会不会跟着变。':trailTips[f.i];
 if(k==='s1')return '已经有了猜想。到实验台改一个条件，解释刚才看到的变化，就能拿到本层守护。';
 if(k==='trial')return 'Koko 在机关旁等你。用刚才的发现估个数，就能启用'+f.gear.n+'。';
 if(k==='s2')return f.i===14?'两种订单，两份时限。和月兔一起挑一条既送得及，又花得少的路线。':'机关能力已启用。到第三块石碑比一比两次研究，试着解一道没见过的问题。';
 if(k==='foe')return (st.battles[f.id]?'上次的回合还在。':'线索都齐了。')+'去找'+f.fn+'，答题点亮第'+NUM[f.i]+'盏灯。';
 return trailTips[f.i]
}
function howTo(f){
 const t=sheet('跟着爪印走',`<div class="first-steps">${Trail.banner(f.i)}
 <h2>喵，第一步就交给我们！</h2>
 <ol><li>${face('michi')}<span><b>点下方的爪印</b>双猫会带路，也能选「快速抵达」。</span></li>
 <li>${face('koko','thinking')}<span><b>先猜，再动手</b>猜错不扣心。动图解谜，实验拿守护，估个数开机关。</span></li>
 <li>${keeper(f)}<span><b>帮${esc(f.fn)}解惑</b>带着装备答题。错题会再来，改对后继续点灯。</span></li></ol>
 <small>顺路看看红邮筒。进度保存在这个浏览器里。</small></div>`,
 [['先看地图',()=>{location.hash='#map'},true],['出发去'+f.n,()=>{location.hash='#play-'+f.id}]]);
 Sfx.meow('michi','hello',{level:.5});
 t.w.classList.add('intro-steps')
}
function crossroads(){
 return `<nav class="crossroads" aria-label="选择旅程">
  <a href="#map" aria-current="page">${sig('light')}<span>推理主线<small>${lightCount()} / 15 盏灯</small></span></a>
  <a href="#agents">${sig('flower')}<span>AI 智能体<small>${Agents.progress()} / 5 花印</small></span></a>
  <a href="#album">${sig('post')}<span>雪团来信<small>${Letters.count()} / 15 邮戳</small></span></a>
 </nav>`
}
function camp(f,all){
 const started=F.some(x=>has(x.id+'.predict')||ORDER.some(id=>has(x.id+'.'+id)));
 const c=chapterOf(f);
 return `<section class="camp" aria-label="双猫的点灯之旅"><img class="backdrop" fetchpriority="high" src="img/homecoming.webp" alt="山门石阶上，Michi 抬爪碰向一枚发光的词元，Koko 低头看着它。">
 <div class="sparks" aria-hidden="true">${Array.from({length:13},(_,i)=>`<i style="--u:${(i*31)%99}%;--v:${(i*71)%86}%;--delay:-${i*.67}s"></i>`).join('')}</div>
 <div class="wrap camp-inner"><div class="camp-copy">
 <div class="edition">${sig('light')} 归灯之旅 <i></i> ${all?'十五盏灯已亮':c.n+' · 第'+NUM[f.i]+'层'}</div>
 <h1>AI 推理地下城</h1>
 <p>${all?'灯火从苔庭连到星灯殿。Michi 和 Koko 终于找到回家的路。':started?nextMessage(f):'AI 怎么写出一句「好吃！」？跟着 Michi 和 Koko，从一张饭团订单出发，点亮回家路上的十五盏灯。'}</p>
 <div class="camp-start"><a class="btn" href="#play-${f.id}">${sig('paw')}${all?'重访万流之顶':started?'继续 · '+f.n:'走进第一层'}</a>${started?`<a href="#guide-${f.id}">本层攻略</a>`:'<button class="how-to">怎么玩</button>'}<a href="${all?'#agents':'#lesson-'+f.id}">${all?'下一篇 · 智能体':st.discovery[f.id]?'继续图解':'动手图解'}</a></div></div>
 <a class="paws-link" href="#wardrobe-${f.id}">${sig('paw')} 和双猫玩</a>
 </div></section>`
}
function postLink(){
 const n=Agents.progress();
 return `<a class="post-link" href="#agents"><img src="img/post-office.webp" alt="雪团捎来盖有花印的信，来到双猫面前。" loading="lazy">
  <span><small>智能体 · AI Agent　/　花印 ${n} / 5</small>
  <b>雪团的花见来信</b><span>信里少了会面地点。要让模型自己去查，还缺哪几步？</span>
  <strong>${n===5?'再次出发':n?'继续办案':'拆开来信'}</strong></span></a>`
}
function mapView(){
 const n=nextFloor(),f=F[n],all=lightCount()===F.length;
 const c=(location.hash==='#map'&&picked!=null)?F[picked].ch:f.ch;
 app.innerHTML=nav('map')+camp(f,all)+`<main class="wrap journey" id="guide">${crossroads()}
 <div class="journey-heading"><h2>地下城地图</h2><span>每击败一位守关怪，点亮一盏灯</span></div>
 <div class="regions" role="group" aria-label="选择区域">${CH.map((a,i)=>`<button data-chapter="${i}"><img src="img/${a.art}.webp" alt=""><span>${a.n}<small>${i*3+1} – ${i*3+3} 层</small></span><b aria-label="已点亮 ${F.filter(x=>x.ch===i&&cleared(x)).length} 盏灯">${F.filter(x=>x.ch===i).map(x=>`<i class="${cleared(x)?'lit':''}"></i>`).join('')}</b></button>`).join('')}</div>
 <div id="regionBody" aria-live="polite"></div>
 <div class="map-tools">${Guide.map(n)}${Study.navs(n)}</div>
 <section class="basecamp"><fieldset class="lead"><legend>谁来带路？</legend>${[['michi','Michi','开战时能量 +1'],['koko','Koko','多一颗心']].map(x=>`<button data-lead="${x[0]}" aria-pressed="${st.lead===x[0]}">${face(x[0])}<span>${x[1]}<small>${x[2]}</small></span></button>`).join('')}</fieldset>
 <div class="extras">${historyLink(f)}<a href="#wardrobe-${f.id}">${sig('wardrobe')} 试穿旅装</a><a href="#revisit">双猫交班本 · 隔天练习</a><a class="web-only" href="starfall/index.html">星火绘本 · 独立星印</a><a class="web-only" href="academy/index.html">进阶实验 · 独立 32 课</a></div></section>
 ${postLink()}${Letters.invite()}<footer>${note()}</footer></main>`;
 function choose(i){
  $$('[data-chapter]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.chapter===i));
  $('#regionBody').innerHTML=`<p class="arc">${arcs[i]}</p><div class="destinations">${F.filter(x=>x.ch===i).map(x=>{
   const won=cleared(x),here=n===x.i&&!won,ready=here||won;
   return `<article class="destination ${here?'next':won?'won-floor':''}">
    <div class="arrival"><span>${String(x.i+1).padStart(2,'0')}　${x.boss?'首领':'关卡'}</span><small>${sig('light')}${won?'已点亮':here?'下一站':'未点亮'}</small></div>
    <div class="host">${keeper(x)}<div><h3>${x.n}</h3><p>${TOPIC[x.i]}</p>${pips(x)}</div></div>
    <p class="quest-line">${trailTips[x.i]}</p>
    <div class="prize">${gearPic(x.i)}<span>${has(x.id+'.trial')?'能力已启用':'机关奖励'} · ${x.gear.n}</span></div>
    <div class="room-acts"><a class="btn ${here?'':'alt'}" href="#play-${x.id}">${ready?(won?'重访':'进入本层'):'自由探索'}</a><a href="#guide-${x.id}">看攻略</a><a href="#lens-${x.id}">架构图</a></div></article>`}).join('')}</div>
    <p class="map-note">${all?'十五盏灯都亮了。还可以回去找遗漏的装备。':'主线从'+f.n+'继续。自由探索可以提前试玩其他楼层，跳过的灯仍要回来点亮。'}</p>`
 }
 const how=$('.how-to',app);if(how)how.onclick=()=>howTo(f);
 choose(c);$$('[data-chapter]').forEach(b=>b.onclick=()=>choose(+b.dataset.chapter));
 $$('[data-lead]').forEach(b=>b.onclick=()=>{st.lead=b.dataset.lead;Sfx.meow(st.lead,'hello',{priority:true});save();$$('[data-lead]').forEach(x=>x.setAttribute('aria-pressed',x===b));toast((st.lead==='michi'?'Michi':'Koko')+' 带路')})
}

function bookView(){const total=F.reduce((a,f)=>a+f.res.length,0),d=Object.keys(st.done).filter(k=>/\.r\d+$/.test(k)).length;
 app.innerHTML=nav('book')+`<main class="wrap page"><h1>课程手册</h1>${Guide.spotlight(F[picked??nextFloor()])}${Guide.map(picked??nextFloor())}${Study.navs(picked??nextFloor())}<p class="intro">15 层的讲解、机关、资源和委托都在这里，不用打怪也能看。原有书架共 ${total} 条，你学过 ${d} 条。各层另附论文、教程和讲解视频。</p><div class="trail-go"><a class="btn" href="#lab-${F[picked??nextFloor()].id}">动手实验</a>${historyLink(F[picked??nextFloor()])}${expressLink()}<a href="#agents">AI Agent · 雪团的花见来信</a><span>已获守护 ${F.filter(f=>has(f.id+'.insight')).length} / 15</span></div>${CH.map((c,ci)=>`<h2>${c.n} <span class="en">${c.lv}</span></h2><div class="bookgrid">${F.filter(f=>f.ch===ci).map(f=>`<a href="#book-${f.id}">${keeper(f)}<span><b>第${NUM[f.i]}层 ${esc(f.n)}</b><span class="en">${esc(f.e)}</span></span></a>`).join('')}</div>`).join('')}</main>`}
function lessonView(f){const p=F[f.i-1],n=F[f.i+1];
 app.innerHTML=nav('book')+`<main class="wrap page les"><div class="top">${keeper(f)}<div><p class="en">${CH[f.ch].n}，${CH[f.ch].lv}</p><h1>第${NUM[f.i]}层 ${esc(f.n)}</h1><p class="en">${esc(f.e)}</p></div></div><p class="intro">${esc(f.goal)}</p>${Guide.spotlight(f)}<div class="trail-go"><a class="btn" href="#play-${f.id}">进入迷宫</a>${labLink(f)}${historyLink(f)}</div>${Study.circuit(f.i,-1)}${Study.glossary(f.i)}<p class="note">手册可以随时查阅。实验和机关共用进度，石碑和守关挑战在迷宫里完成。</p><div class="lesson">${f.stele.map((_,k)=>`<section>${steleHTML(f,k)}</section>`).join('')}<section class="tr"></section><section><h2>书架：接着学</h2>${resHTML(f)}</section><section>${questHTML(f)}</section></div>${Study.protocol(f.i)}${Study.refs(f.i)}<div class="pager">${p?`<a class="btn alt" href="#book-${p.id}">上一层</a>`:'<span></span>'}<a class="btn" href="#play-${f.id}">${cleared(f)?'再玩一次':'带着问题进迷宫'}</a>${n?`<a class="btn alt" href="#book-${n.id}">下一层</a>`:''}</div></main>`;
 trial($('.tr'),f);mountMicro($('.micro'),f);
}
function bagView(){const x=xp(),l=level(x),a=need(l),b=need(l+1),own=owned().length;
 app.innerHTML=nav('bag')+`<main class="wrap page"><h1>背包</h1><div class="stat">${cat(st.lead,'',attire(nextFloor()))}<div><h2 style="margin:0">${l} 级 ${title(l)}</h2><div class="xp"><i style="width:${(x-a)/(b-a)*100}%"></i></div><p>${l===15?'已达到最高等级':'再得 '+(b-x)+' 点经验升级'}</p><div class="meters" style="font-size:16px;margin-top:6px"><span>${hearts(maxH(),maxH())}</span>${energy()}</div></div></div><div class="bag-style"><a href="#wardrobe-${F[attire(nextFloor())].id}">${sig('wardrobe')} ${pinned()<0?'跟随楼层换装':'常穿 · '+Cats.WEAR[pinned()].n}　去衣橱 →</a></div>${Recall.invite(F,cleared,st.recall,face)}${Letters.invite()}<h2>装备 <span class="en">${own} / 15 件，拿到就自动生效</span></h2><ul class="bag">${F.map(f=>{const h=has(f.id+'.trial');return`<li>${gearPic(f.i,h?'':'off')}<div><b>${esc(f.gear.n)}</b> <span class="en">${esc(f.gear.e)}</span><small>${h?esc(f.gear.d):`在第${NUM[f.i]}层打开机关得到`}</small><small>${labLink(f)}${has(f.id+'.insight')?h?' · 守护已激活':' · 拿到装备后激活守护':''}</small>${h?`<details><summary>怎么用</summary><p>${esc(Inquiry.use[f.i])}</p><a href="#wardrobe-${f.id}">试穿${esc(Cats.WEAR[f.i].n)} →</a></details>`:''}</div></li>`}).join('')}</ul><div class="trail-go">${has('f15.express')?sig('light')+' 夜邮纪念章 · 三封信已送达':''}${expressLink()}<a href="#agents">雪团的花印 ${Agents.progress()} / 5</a><a href="#night">夜班手记 ${NightShift.count(st.night)} / 3</a></div><h2>冒险存档</h2><p class="intro">${note()}</p>${Passport.panel()}<h2>重新开始</h2><p class="intro">清空等级、装备、常穿选择、战斗记录、学习记号、回想卡、邮戳、花印和夜班手记，从第一层重新走。</p><p style="margin-top:14px"><button class="btn alt" id="reset">清空进度</button></p></main>`;
 Passport.bind($('.carry'),{F,state:st,apply(next){
  next.main.at=next.main.epoch=Date.now();
  const status=Passport.commit([[KEY,JSON.stringify(next.main)],[Agents.storageKey,JSON.stringify(next.hanami)]]);
  if(status==='conflict')return;
  temporary=status!=='saved';Agents.adopt(next.hanami,!temporary);
  st=next.main;picked=null;returnFloor=null;entered.clear();
  bagView();scrollTo({top:0,behavior:'instant'});
  toast(temporary?'已读入，浏览器无法完整保存，请保管好原文件。':'已换好存档。回到地图就能继续走了。')
 }});
 $('#reset').onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='确定清空？再点一次';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='清空进度'}},4000);return}picked=null;returnFloor=null;st={...blank(),epoch:Date.now()};Agents.reset();entered.clear();save();toast('已经从头开始');bagView()}}

/* ---------- 在迷宫里 ---------- */
let rooms=window.World;
const pocket=Footpath.path($('#strip'),act,changePath,collectFish);
function collectFish(o){
 const reward=earn(cur.id+'.'+o.id,2);
 if(!reward)return;
 Sfx.play('shine',.43,1.23);rooms.call('soft',1);rooms.act('eat');
 toast('捡到一条小鱼。'+gain(reward))
}
// The device may evict a context long after WebGL passed the welcome check.
// Keep the current sheet/battle alive and never save this as a user preference.
let fieldLost=false,pendingStone=null;
function onFieldLost(event){
 event.preventDefault();fieldLost=true;
 if(!cur||rooms!==World||playEl.hidden)return;
 readyToWalk=false;rooms.stop();
 playView(cur,pendingStone,true);
 if(!wbusy)toast('3D 暂时中断，先跟着插画路线走。')
}
function onFieldRestored(){
 fieldLost=false;
 if(cur&&rooms===pocket&&!wbusy&&!Footpath.quick)toast('3D 已恢复，可以切回漫游了。')
}
function changePath(quick){
 if(!cur||wbusy)return;
 if(!quick&&fieldLost){toast('3D 画面还在恢复，先跟着爪印走吧。');return}
 const f=cur;
 readyToWalk=false;rooms.stop();returnFloor=f.id;Footpath.prefer(quick);playView(f)
}
$('.use-strip',playEl).onclick=()=>changePath(true);
let cur=null,nearO=null,seenIds=new Set(),wbusy=false;
const label=o=>({post:'看看雪团的来信',stele:`读第${NUM[o.n]}块石碑`,trial:o.done?'再拨一拨机关':'打开机关',shelf:'翻书架',quest:'看委托板',foe:`挑战${cur.fn}`,stairs:cur.i<14?'下到更深一层':'走出地下城'})[o.t];
const short=o=>({post:'雪团来信',stele:`第${NUM[o.n]}块石碑`,trial:'机关',shelf:'书架',quest:'委托板',foe:cur.fn,stairs:'楼梯'})[o.t];
const isDone=(id,f=cur)=>id==='post'?!!st.stamps[f.id]:id==='shelf'?f.res.some((_,n)=>has(f.id+'.r'+n)):id==='stairs'?false:has(f.id+'.'+id);
const ORDER=['s0','s1','trial','s2','foe'];
const objective=f=>cleared(f)?'stairs':ORDER.find(k=>!isDone(k,f));
const nextO=()=>rooms._t.objs.find(o=>o.id===objective(cur));
let readyToWalk=false,returnFloor=null;
const chime=document.createElement('button');
chime.className='find-way';chime.type='button';
chime.innerHTML=gearPic(0,'tokenBell')+'摇铃指路';
chime.title='点亮通往目标的爪印';
chime.onclick=()=>{
 if(!readyToWalk||!rooms.ringGuide())return;
 const bell=$('.tokenBell',chime);
 bell.classList.remove('ding');void bell.offsetWidth;bell.classList.add('ding')
};
$('.mini',playEl).append(chime);
function hud(){if(playEl.hidden||!cur)return;const l=level();
 $('#hud').innerHTML=`<button class="ib" id="out" aria-label="回到地图">${icon('back')}</button><div><b>第${NUM[cur.i]}层　${esc(cur.n)}</b><div class="meters"><span>${l} 级</span>${hearts(maxH(),maxH())}${energy()}</div></div>${Sfx.button()}<a class="help" href="#guide-${cur.id}" aria-label="本层攻略">?</a>`;$('#out').onclick=()=>location.hash='#map'}
function dock(){
 if(!cur||!readyToWalk||wbusy)return;
 const d=$('#dock'),n=nextO(),target=rooms.movingTo(),o=rooms._t.objs.find(x=>x.id===target);
 if(!n)return;
 const near=nearO&&!nearO.gone?nearO:null,step=ORDER.indexOf(n.id);
 const key=[cur.id,n.id,near?.id,near?.done,target,kids(cur).map(k=>isDone(k)?'1':'0').join('')].join(':');
 if(d.dataset.key===key)return;
 d.dataset.key=key; rooms.guideTarget(o?.id||n.id);
 const hint=step<0?'已点亮 · 可以下楼了':n.t==='foe'?'击败'+cur.fn+'，点亮这盏灯':n.t==='trial'?'打开机关，拿到'+cur.gear.n:Trail.hint(cur,n.n);
 const place=near?.id===n.id;
 const action=n.t==='foe'?'挑战'+cur.fn:n.t==='stairs'?(cur.i===14?'返回地图':'去下一层'):rooms===pocket?['先猜一猜','动手做实验','打开机关',cur.i===14?'派送最后一单':'看研究线索'][step]:place?label(n):'前往'+short(n);
 d.innerHTML=`<div class="compass"><div class="focusline"><span>${step<0?sig('light'):(step+1)+' / 5'}</span><b>${o?'带路中 · '+short(o):esc(hint)}</b><button class="ix-inspect">随身图</button></div>
 <div class="trail-pips" aria-hidden="true">${ORDER.map(k=>`<i class="${isDone(k)?'finished':k===n.id?'active':''}"></i>`).join('')}</div>
 <div class="moves"><button class="btn spring" aria-label="跳跃" title="跳跃 · 空格键">跳跃</button>${o?'<button class="btn alt halt">停下</button><button class="btn arrive">快速抵达</button>':
 `<button class="btn toward">${sig('paw')}${action}</button>${near&&!place?`<button class="btn alt nearby">${['quest','shelf','post'].includes(near.t)?'支线 · ':near.done?'再看 · ':''}${short(near)}</button>`:''}`}</div></div>`;
 $('.ix-inspect',d).onclick=()=>{
  if(wbusy)return;
  if(rooms.movingTo())rooms.cancelRoute();
  const page=sheet(cur.n+' · 随身图','',[['回到迷宫']]);Trail.mount(page,cur,step<=0?0:step<3?1:2,true)
 };
 $('.spring',d).onclick=()=>rooms.jump();
 if(o){$('.halt',d).onclick=()=>rooms.cancelRoute();$('.arrive',d).onclick=()=>{if(rooms.movingTo()===target)rooms.finishRoute()}}
 else{$('.toward',d).onclick=()=>{if(place||n.t==='stairs')act(n);else onward()};if(near&&!place)$('.nearby',d).onclick=()=>act(near)}
}

// History navigation can discard the whole layer without a close button
// or another keypress. Keep only the visible sheet's handler reachable.
const sheetKeys=new WeakMap();
addEventListener('keydown',e=>sheetKeys.get(layer.lastElementChild)?.(e));
function sheet(name,html,foot){const w=document.createElement('div');w.className='sheet';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-label',name);w.innerHTML=`<div tabindex="-1"><div class="hd"><span>${esc(name)}</span>${Sfx.button()}<button class="ib" aria-label="关上">${icon('x')}</button></div><div class="bd">${html}</div><div class="ft"></div></div>`;
 const back=document.activeElement;
 const close=()=>{
  Sfx.stop();w.remove();wbusy=false;dock();
  if(back?.isConnected)back.focus({preventScroll:true})
 };
 sheetKeys.set(w,e=>{
  if(e.key==='Escape')close();
  if(e.key!=='Tab')return;
  const a=$$('button:not(:disabled),a,input:not(:disabled),textarea,summary',w).filter(x=>x.offsetParent);
  if(!a.length)return;
  const i=a.indexOf(document.activeElement);
  if(e.shiftKey&&i<=0){e.preventDefault();a[a.length-1].focus()}
  else if(!e.shiftKey&&i===a.length-1){e.preventDefault();a[0].focus()}
 });
 w.onclick=e=>{if(e.target===w)close()};$('.ib',w).onclick=close;(foot||[]).forEach(([t,f,alt])=>{const b=document.createElement('button');b.className='btn '+(alt?'alt':'');b.textContent=t;b.onclick=()=>{close();f&&f()};$('.ft',w).append(b)});
 layer.append(w);wbusy=true;w.firstChild.focus({preventScroll:true});return{w,close,bd:$('.bd',w),ft:$('.ft',w)}}
function onward(){const n=nextO();if(n)rooms.goTo(n.id,()=>act(n))}
function act(o){if(wbusy||!cur)return;const f=cur;if(o.t!=="foe")rooms.act(o.t==="trial"?"sniff":"focus");
 if(o.t==='stele'){
  if(o.n===0&&!has(f.id+'.s0'))Sfx.meow('michi','curious',{level:.5});
  const next=objective(f)===o.id;
  const label=next?['去实验台','去解机关','去见'+f.fn][o.n]:'回到迷宫';
  const stone=sheet(`${f.n}　/　${['提出问题','动手实验',f.i===14?'最后一单':'研究线索'][o.n]}`,'',[[label,()=>{
   const g=earn(`${f.id}.s${o.n}`,2);
   rooms.mark(o.id);
   if(g){Sfx.play('shine',.43);toast(gain(g))}
   dock();
   if(next)onward()
  }]]);
  Trail.mount(stone,f,o.n)
 }
 if(o.t==='trial'){const s=sheet('机关 · '+f.gear.n,'');trial(s.bd,f,()=>{rooms.mark('trial');rooms.act('cheer');rooms.setSpeed(fx('speed')||1);hud();const b=document.createElement('button');b.className='btn';b.textContent=cleared(f)?'前往楼梯':'继续 · '+short(nextO());b.onclick=()=>{s.close();onward()};s.ft.append(b)})}
 if(o.t==='post'){Letters.open(f.i);return}
 if(o.t==='shelf'){seenIds.add('shelf');sheet('书架',`<h2>接着学</h2><p class="txt">学完一条就做个记号，每条经验 +15。不用现在全看完，手册里随时能找到。</p>${resHTML(f)}`,[['先放回去',null,1]])}
 if(o.t==='quest'){seenIds.add('quest');sheet('委托板',questHTML(f),[['离开委托板',null,1]])}
 if(o.t==='foe'&&!cleared(f)&&objective(f)!=='foe'){
  const step=ORDER.indexOf(objective(f));
  sheet(f.fn,`<h2>先把线索带回来</h2><p>第 ${step+1} 步，${esc(['试试图里的预测','完成一次实验','解开机关拿到装备',f.i===14?'试两种时限':'用证据解一道新题'][step])}。双猫会带你去最近还没完成的房间。</p>`,[['让双猫带路',onward],['自己找找',null,1]]);return
 }
 if(o.t==='foe'){wbusy=true;rooms.stop();battle(f,won=>{if(cur!==f)return;if(won){rooms.mark('foe');nearO=null}wbusy=false;rooms.start();hud();dock()})}
 if(o.t==='stairs')location.hash=f.i<14?'#play-'+F[f.i+1].id:'#map'}
async function playView(f,resumeStone=null,keepOverlay=false,paperOnly=false){
 cur=f;nearO=null;pendingStone=resumeStone;
 if(!keepOverlay){seenIds=new Set;wbusy=false}
 readyToWalk=false;$('#dock').removeAttribute('data-key');$('#dock').innerHTML='<div class="preparing">正在点起路灯…</div>';
 rooms=fieldLost||Footpath.quick||paperOnly?pocket:World;
 if(!rooms.ok){
  const canvas=$('#gl');
  if(rooms.init(canvas,{routeChanged:dock,busy:()=>wbusy,near:o=>{nearO=o;dock()},act,map:()=>World.minimap($('#mini')),fish:collectFish})){
   canvas.addEventListener('webglcontextlost',onFieldLost);
   canvas.addEventListener('webglcontextrestored',onFieldRestored)
  }else{
   // A constructor may have failed after acquiring a context. Retire
   // that canvas and its listeners, so a later visit gets a fresh one.
   canvas.replaceWith(canvas.cloneNode(false));
   paperOnly=true;rooms=pocket
  }
 }
 playEl.classList.toggle('quick',rooms===pocket);
 $('#strip').hidden=rooms!==pocket;
 if(rooms!==pocket)$('#strip').replaceChildren();
 app.innerHTML='';playEl.hidden=false;document.body.style.overflow='hidden';hud();const current=rooms;
 let ok;
 try{ok=await current.load(f.i,k=>isDone(k,f),{speed:fx('speed')||1,lead:st.lead,outfit:attire(f.i),resume:returnFloor===f.id,paperOnly})}
 catch(err){
  if(current===pocket)throw err;
  if(cur!==f||rooms!==current)return;
  console.warn('场景未能载入，改用插画路线图',err);current.stop();return playView(f,resumeStone,keepOverlay,true)
 }
 if(!ok||cur!==f||rooms!==current)return;
 pendingStone=null;readyToWalk=true;current.start();dock();if(!keepOverlay)current.call('hello');
 if(resumeStone!==null&&objective(f)==='s'+resumeStone){
  const stone=current._t.objs.find(o=>o.id==='s'+resumeStone);
  if(stone){act(stone);return}
 }
 if(!keepOverlay&&current!==pocket&&!has('f1.s0')&&f.i===0)toast('点地面走，点爪印让双猫带路')
}
function leave(){pendingStone=null;if(playEl.hidden)return;readyToWalk=false;returnFloor=cur?.id;rooms.stop();if(rooms===pocket)$('#strip').replaceChildren();playEl.hidden=true;document.body.style.overflow='';cur=null;nearO=null}

/* ---------- 战斗 ---------- */
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function battle(f,after){
 Sfx.stop();
 const c=CH[f.ch],N=f.quiz.length,keep=fx('keep')?Encounter.remembered(st.keep[f.id],N):[];
 const prev=Encounter.resume(f,st.battles[f.id]),q=prev?.q.slice()||Encounter.start(f,keep,shuffle);
 const full=prev?.full??q.length,mh=maxH(),cost=Math.max(1,2-(fx('cheap')||0)),bell=fx('start'),opening=bell+(st.lead==='michi'?1:0);
 let shield=prev?.shield??(has(f.id+'.trial')&&has(f.id+'.insight'));
 let hp=prev?.hp??full,h=Math.min(mh,prev?.h??mh),combo=prev?.combo??0,first=prev?.first??!!fx('first'),spec=prev?.spec??false,routed=prev?.routed??false;
 let won=false,locked=false,started=false,opts=[],gone=[],award;
 const missed=new Set(prev?.missed),right=new Set(prev?.right??keep),timers=new Set,reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function stash(){
  st.battles[f.id]={version:Encounter.signature(f),q:q.slice(),hp,full,h,combo,shield,first,spec,routed,
   missed:[...missed],right:[...right],opts:opts.slice(),gone:gone.slice()};
  save()
 }
 function settle(){
  if(hp>0&&h>0){
   opts=shuffle([0,1,2,3]);gone=[];stash();return
  }
  delete st.battles[f.id];
  if(hp<=0){
   won=true;delete st.keep[f.id];delete st.keepSig[f.id];award=earn(f.id+'.foe',3)
  }else if(fx('keep')){
   st.keep[f.id]=[...right];st.keepSig[f.id]=Encounter.signature(f)
  }
  save()
 }
 const w=document.createElement('div');w.className='battle duel';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-label','和'+f.fn+'战斗');
 const o2=st.lead==='michi'?'koko':'michi',hero=st.lead==='michi'?'Michi':'Koko';
 w.innerHTML=`<div class="arena"><img class="bg" src="img/${c.art}.webp" alt=""><div class="say"><div class="plate me"></div>${Sfx.button()}<div class="plate it"></div></div><div class="stage"><div class="cats">${cat(st.lead,'a',attire(f.i),'data-from="-190" data-sit="no"')}${cat(o2,'b',attire(f.i),'data-from="-190" data-wait=".14" data-sit="no"')}</div><div class="foe ${f.boss?'boss':''}">${keeper(f)}<canvas data-guardian="${f.i}" aria-hidden="true"></canvas></div></div></div><div class="ask"></div>`;
 $('#toast').classList.remove('on');layer.append(w);const lock=document.body.style.overflow;document.body.style.overflow='hidden';
 const foe=$('.foe',w),me=$('.cat.a',w),pal=$('.cat.b',w),ask=$('.ask',w);
 function clearActions(){for(const t of timers)clearTimeout(t);timers.clear();foe.classList.remove('hit','atk')}
 function later(fn,ms){
  if(reduce.matches||!w.isConnected)return;
  if(!ms){fn();return}
  const t=setTimeout(()=>{timers.delete(t);if(w.isConnected&&!reduce.matches)fn()},ms);timers.add(t)
 }
 const play=(el,k,ms=0)=>later(()=>el.cat?.act(k),ms);
 const opponent=$('canvas[data-guardian]',foe);
 const pop=k=>{
  if(!opponent.isConnected||opponent.dataset.pose==='lose')return;
  opponent.dataset.pose=k;
  opponent.cue?.(k);
  if(k==='lose')foe.classList.add('bowed')
 };
 function plates(){
  $('.me',w).innerHTML=`<b>${hero}</b><br>${hearts(h,mh)}<br>${energy()}`;
  $('.it',w).innerHTML=`<b>${esc(f.fn)}</b><div class="hp" role="img" aria-label="怪物还有 ${Math.max(0,hp)} 点体力">${Array.from({length:full},(_,i)=>`<i class="${i<hp?'':'no'}"></i>`).join('')}</div>`
 }
 function cleanup(){clearActions();removeEventListener('keydown',key);removeEventListener('hashchange',cleanup)}
 function close(){cleanup();Sfx.stop();document.body.style.overflow=lock;w.remove()}
 function quit(){if(!w.isConnected)return;close();after(won)}
 function key(e){
  if(!w.isConnected){cleanup();return}
  if(e.key==='Escape'){e.preventDefault();quit();return}
  if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&e.key>='1'&&e.key<='4'){const b=$$('.opt',w)[+e.key-1];if(b&&!b.disabled)b.click()}
  if(e.key==='Tab'){
   const a=$$('button:not(:disabled),summary',w).filter(el=>el.getClientRects().length);if(!a.length)return;const i=a.indexOf(document.activeElement);
   if(e.shiftKey&&i<=0){e.preventDefault();a[a.length-1].focus()}else if(!e.shiftKey&&i===a.length-1){e.preventDefault();a[0].focus()}
  }
 }
 addEventListener('keydown',key);addEventListener('hashchange',cleanup);
 const topFocus=()=>{w.scrollTop=0;$('h2',ask).focus({preventScroll:true})};
 function skills(){
  const s=$('.skills',ask);if(!s)return;
  const list=[['heal','吃小鱼干','回 1 颗心，能量 3',st.energy<3||h>=mh,`<img class="fish" src="img/fish.webp" alt="">`]];
  if(fx('focus'))list.push(['focus','注目','去掉一个错误选项，能量 '+cost,st.energy<cost||gone.length>=2,gearPic(1)]);
  if(fx('spec'))list.push(['spec',spec?'投机已开启':'投机','双倍伤害或挡一次，能量 2',st.energy<2||spec,gearPic(9)]);
  if(fx('route'))list.push(['route','改道',routed?'本场已用':'先答另一题，每场一次',routed||q.length<2,gearPic(13)]);
  s.innerHTML=list.map(([k,t,d,disabled,pic])=>`<button class="sk ${k==='spec'&&spec?'on':''}" data-sk="${k}" ${disabled||locked?'disabled':''}>${pic}<span>${t}<br><small>${d}</small></span></button>`).join('');
  $$('[data-sk]',s).forEach(b=>b.onclick=()=>{
   if(locked||b.disabled)return;
   const k=b.dataset.sk;
   Sfx.play(k==='heal'?'shine':k==='spec'?'bell':'pop',k==='heal'?.82:.45,1.22);
   if(k==='route'){routed=true;q.push(q.shift());turn();play(pal,'wave');return}
   play(me,k==='heal'?'eat':k==='spec'?'guard':'focus');play(pal,'wave',155);
   if(k==='heal'){addE(-3);h++}
   if(k==='focus'){addE(-cost);const x=shuffle(opts.map((v,i)=>i).filter(i=>opts[i]!==0&&!gone.includes(i)))[0];gone.push(x);const e=$$('.opt',ask)[x];e.disabled=true;e.classList.add('gone')}
   if(k==='spec'){addE(-2);spec=true}
   stash();plates();skills();$('.opt:not(:disabled)',ask)?.focus({preventScroll:true})
  })
 }
 function turn(order,eliminated=[]){
  clearActions();w.classList.remove('reviewing');locked=false;gone=eliminated.slice();const Q=f.quiz[q[0]];opts=order?.slice()||shuffle([0,1,2,3]);stash();
  ask.innerHTML=`<div class="duel-progress"><p class="duel-side">${missed.has(q[0])?'再试这道题':f.n+' · 还差 '+hp+' 点伤害'}${shield?'　守护生效中':''}${first?'　折纸金鱼 · 首击双倍':''}</p><button class="duel-pause" title="保留这一场的进度，稍后再回来">暂离</button></div><h2 tabindex="-1">${esc(Q[0])}</h2>${Trail.recall(f.i)}<div class="opts">${opts.map((o,i)=>`<button class="opt"><span aria-hidden="true">${i+1}</span>${esc(Q[1][o])}</button>`).join('')}</div><div class="skills" aria-label="技能"></div>`;
  $$('.opt',ask).forEach((b,i)=>{
   if(gone.includes(i)){b.disabled=true;b.classList.add('gone')}
   b.onclick=()=>pick(i)
  });
  $('.duel-pause',ask).onclick=()=>{quit();if(!won&&h>0)toast('这一场留在这里，回来可以接着答。')};
  skills();topFocus()
 }
 function pick(i){
  if(locked||!w.isConnected||gone.includes(i))return;locked=true;clearActions();
  $('.field-recall',ask).open=false;w.classList.add('reviewing');
  const n=q.shift(),Q=f.quiz[n],ok=opts[i]===0,bs=$$('.opt',ask);
  Recall.record(f,Q,opts[i],st.recall);
  bs.forEach((b,k)=>{b.disabled=true;if(opts[k]===0){b.classList.add('yes');b.firstChild.textContent='✓'}});let msg;
  if(ok){
   const strength=(spec?2:1)*(first?2:1),before=hp;
   first=false;combo++;right.add(n);
   hp=Encounter.hit(f,q,hp,strength,right,missed);
   const d=before-hp;
   msg=d>1?`命中，${d} 点伤害！`:'答对了！';
   if(strength>d)msg+=q.some(i=>missed.has(i))?' 再把错题弄懂就能点灯。':' 再答一道，检验一下。';
   if(fx('combo')&&combo%2===0){const before=st.energy;addE(1);msg+=st.energy>before?' 连击，能量 +1。':' 连击，能量已满。'}
   if(me.cat){const a=me.getBoundingClientRect(),b=foe.getBoundingClientRect(),width=Math.max(1,me.offsetWidth),left=(a.left+a.right-width)/2;me.cat.o.leap=Math.max(45,(b.left+b.width*.265-left)/width*640-550)}
   if(reduce.matches)Sfx.play('pop',.58);
   play(me,'pounce');play(pal,'focus',48);
   if(hp>0&&(combo===1||combo%3===0)){
    Sfx.meow(st.lead,'success',{actor:me.cat,delay:.24,level:.59})
   }
   later(()=>Sfx.play('air',.78),160);
   later(()=>{Sfx.play('pop',.58);pop('hit')},520)
  }else{
   bs[i].classList.add('bad');bs[i].firstChild.textContent='×';combo=0;missed.add(n);
   const safe=spec||shield;
   const impact=()=>Sfx.play(safe?'bell':'thud',.68,safe?1.23:.78);
   if(reduce.matches)impact();else later(impact,230);
   if(spec)msg='灯笼挡住了这次攻击，体力不变。';else if(shield){shield=false;msg=f.gear.n+'的守护挡住了这一次。错题还会再来。'}else{h--;msg=h?'掉了一颗心，这题会再来。':'先歇一歇，看看解法。'}
   Sfx.meow(o2,safe?'soft':'retry',{actor:pal.cat,delay:.34,level:.53});
   q.splice(Math.min(1,hp-1),0,n);pop('atk');play(me,safe?'guard':'hurt',230);play(pal,'guard',305)
  }
  spec=false;settle();
  if(won||h<=0)$('.duel-pause',ask).textContent='离开';
  $('.duel-side',ask).textContent=f.n+' · '+(hp<=0?'守关成功':h<=0?'该休息一下了':'还差 '+hp+' 点伤害')+(shield?'　守护生效中':'');
  const s=$('.skills',ask);
  s.innerHTML=`<div class="answer ${ok?'':'miss'}" role="status"><b>${msg}</b>${ok?'':`<span class="sr-only">正确答案是「${esc(Q[1][0])}」。</span>`}<p>${esc(Q[2])}</p></div><button class="btn nx">${hp<=0?'看看战果':h<=0?'复盘这场战斗':'下一题'}</button>`;
  plates();const nx=$('.nx',ask);nx.focus({preventScroll:true});nx.scrollIntoView({block:'nearest',behavior:'instant'});
  if(hp<=0){
   if(reduce.matches)pop('lose');else later(()=>pop('lose'),935);
   play(me,'cheer',1410);play(pal,'cheer',1170)
  }
  nx.onclick=()=>{if(nx.disabled||!w.isConnected)return;nx.disabled=true;clearActions();if(hp<=0)win();else if(h<=0)lose();else turn(opts)}
 }
 function review(){
  if(!missed.size)return '<p class="duel-side">这场全答对了！</p>';
  return `<details class="duel-review" ${won?'':'open'}><summary>再想一想 · ${missed.size} 道错题</summary><p><a href="#review">放进背包了，和 Koko 翻回想卡 →</a></p>${[...missed].map(n=>{const [q,a,why]=f.quiz[n];return `<details><summary>${esc(q)}</summary><b>${esc(a[0])}</b><p>${esc(why)}</p></details>`}).join('')}</details>`
 }
 function win(){
  Sfx.play('shine',.4);const g=award;plates();
  const all=F.every(x=>has(x.id+'.foe')),lit=F.filter(x=>has(x.id+'.foe')).length;
  const n=all?null:F[f.i+1]&&!has(F[f.i+1].id+'.foe')?F[f.i+1]:F[nextFloor()];
  const label=n?(n.i===f.i+1?'下到':'前往')+'第'+NUM[n.i]+'层 '+n.n:'回到地图';
  const news=n?`<p class="duel-next">${n.i<f.i?'还有灯没亮。':'下一站，'+esc(n.n)+'。'}${esc(n.goal)}</p>`:'<p class="duel-next">Michi 把最后一盏灯挂在门前。Koko 趴在灯下，等你讲完这一路的故事。</p>';
  pop('lose');
  const answer=Sfx.duet(st.lead,'win',me.cat,pal.cat,.17);
  play(me,'cheer');play(pal,'cheer',answer?Math.round((answer-.15)*1000):160);
  w.classList.add('finished');
  ask.innerHTML=`<div class="end"><div class="duel-lanterns" role="img" aria-label="已点亮 ${lit} 盏灯，共 15 盏">${F.map(x=>`<i class="${has(x.id+'.foe')?'lit':''} ${x===f&&g?'new-light':''}"></i>`).join('')}</div>
  <p class="duel-side">灯火 ${lit} / 15 · ${f.n}</p><h2 tabindex="-1">${all?'十五盏灯，照亮了回家的路':g?'点亮了第'+NUM[f.i]+'层的灯':'再次击败'+esc(f.fn)}</h2>
  <p>${g?gain(g):'这盏灯已经亮过了。'}</p>${Trail.receipt(f)}${news}
  ${all?'<div class="trail-go"><a class="btn" href="#agents">下一篇 · 帮雪团学会用工具</a></div>':''}
  <div class="btns"><button class="btn go">${label}</button><button class="btn alt st">留在这一层</button></div>
  ${f.i===14&&!all?'<div class="trail-go"><a href="#agents">选修 · 帮雪团学会用工具</a></div>':''}
  ${has(f.id+'.trial')?'':`<p class="note">还可以回到机关，领取${esc(f.gear.n)}。</p>`}${review()}${f.boss?`<div class="mailbonus">支线 · ${expressLink()}</div>`:''}</div>`;
  $('.go',ask).onclick=()=>{quit();location.hash=n?'#play-'+n.id:'#map'};
  $('.st',ask).onclick=()=>{quit();if(cur&&rooms.ok)toast('楼梯出现了')};topFocus()
 }
 function lose(){
  w.classList.add('finished');
  ask.innerHTML=`<div class="end">${face('koko','thinking')}<h2 tabindex="-1">Koko 在石碑旁给你留了个位置</h2><p>${fx('keep')?'KV 记忆围巾记住了 '+right.size+' 道已答对的题。':'点开错题，看一眼答案和原因。'}下次会回满体力。</p><div class="btns"><button class="btn go">再战一次</button><button class="btn alt st">回到迷宫</button></div>${review()}</div>`;
  $('.go',ask).onclick=()=>{close();battle(f,after)};$('.st',ask).onclick=quit;topFocus()
 }
 const lead=st.lead==='michi'?'Michi 领队，开战能量 +1':'Koko 领队，体力上限 +1';
 const tags=[prev?hero+' 继续领队':lead,shield?f.gear.n+' · 守护可挡一次攻击':'',bell&&!prev?'词元铃铛，开战能量 +'+bell:'',first?'折纸金鱼，首次命中双倍':'',spec?'这题已点亮投机灯笼':'',keep.length?'KV 记忆围巾，跳过 '+keep.length+' 题':'',fx('focus')?'注目折扇，排除错误选项':'',fx('spec')?'投机灯笼，挡错或加倍':''].filter(Boolean);
 plates();ask.innerHTML=`<div class="end"><p class="duel-side">${f.n} · ${f.boss?'首领':'守关怪'} ${esc(f.fn)}</p><h2 tabindex="-1">「${esc(f.fl)}」</h2>
 <p class="txt">${prev?'上次还剩 '+hp+' 点体力。可以接着答。':'答对一次打掉 1 点，打掉 '+full+' 点就能点灯。'}${shield?'守护能挡一次失误。':'答错掉一颗心。'}</p>
 <p class="duel-rule">${fx('spec')||fx('first')?'至少答对 '+Encounter.goal(f)+' 道不同的题。':''}错题会再出现，改对后才能点灯。</p>
 <div class="duel-gear">${bell?gearPic(0):''}<span>${tags.join('　·　')}</span></div>
 <div class="btns"><button class="btn go">${prev?'继续战斗':'开始战斗'}</button><button class="btn alt st">等一下再来</button></div>
 ${f.i===0&&!has(f.id+'.foe')?'<p class="note">点选答案或按数字键 1–4。错题会再出现，花 3 点能量吃小鱼干可回一颗心。</p>':''}</div>`;
 $('.go',ask).onclick=()=>{if(started)return;started=true;
  if(prev){turn(prev.opts,prev.gone);Sfx.meow(o2,'soft',{actor:pal.cat,level:.45});return}
  const before=st.energy;addE(opening);plates();turn();
  Sfx.meow(st.lead,'go',{actor:me.cat,delay:bell?.55:.08,level:.58});
  if(bell){
   Sfx.play('bell',.61);
   play(me,'ring')
  }
  if(opening){
   const note=document.createElement('span');note.className='duel-start';
   if(bell)note.innerHTML=gearPic(0,'tokenBell ding');
   note.append((bell?'铃铛响了 · ':'')+(st.energy===before?'能量已满':'能量 +'+(st.energy-before)));
   $('.me',w).append(note)
  }
 };
 $('.st',ask).onclick=quit;$('.go',ask).focus({preventScroll:true})
}


/* ---------- 路由 ---------- */
const Study=window.createStudy({app,nav,gearPic,face,esc,F,TOPIC});
// Study attaches each floor's final challenge. Validate saved battle queues after that.
st=Passport.parseProgress(st,F);
Passport.watch(F,()=>st);
const Letters=window.createLetters({
 F,esc,face,nav,app,sheet,
 read:i=>!!st.stamps[F[i].id],
 visited:i=>has(F[i].id+'.s0')||cleared(F[i]),
 stamp(i){
  st.stamps[F[i].id]=1;save();
  if(cur===F[i])rooms.mark('post')
 },
 play:()=>Sfx.play('pop',.35,1.1)
});
const entered=new Set();
let visited=false;
function paintbook(panel,start){
 const pause=$('.pause',panel), resume=pause?.dataset.paused==='false'&&!pause.hidden;
 if(resume)pause.click();
 const t=sheet('双猫旅装绘卷',`<section class="paintbook">
  <div class="painting"></div>
  <div class="painting-turn"><button type="button" data-turn="-1" aria-label="上一套">‹</button>
   <div aria-live="polite"></div><button type="button" data-turn="1" aria-label="下一套">›</button></div>
  <div class="painting-body"></div></section>`,[]);
 t.w.classList.add('folio');
 let i=start;
 const draw=()=>{
  const f=F[i],style=Cats.WEAR[i];
  $('.painting',t.bd).innerHTML=Footpath.pair(i);
  $('.painting-turn div',t.bd).innerHTML=`<small>${i+1} / ${F.length}　${esc(f.n)}</small><h2>${esc(style.n)}</h2>`;
  $('.painting-body',t.bd).innerHTML=`<div class="outfit-names">
   <button data-voice="michi"><b>Michi ${sig('paw')}</b>${esc(style.michi)}</button>
   <button data-voice="koko"><b>Koko ${sig('paw')}</b>${esc(style.koko)}</button></div>
   <div class="art-gear">${gearPic(i)}<div><b>${esc(f.gear.n)} · ${has(f.id+'.trial')?'已获得':'解开机关可获得'}</b>
   <p>${esc(Inquiry.use[i])}</p></div></div>`;
  t.ft.innerHTML=`<button class="btn alt" data-try>试穿这套</button><a class="btn" href="#play-${f.id}">去第${NUM[i]}层</a>`;
  $('[data-try]',t.ft).onclick=()=>{
   t.close();
   const sel=$('.wardPicker select',panel);
   sel.selectedIndex=i;sel.dispatchEvent(new Event('change',{bubbles:true}));
   $('.veranda',panel).scrollIntoView({block:'center'})
  };
  $('a',t.ft).onclick=t.close
 };
 const turn=d=>{i=(i+d+F.length)%F.length;Sfx.play('pop',.2);draw()};
 t.bd.onclick=e=>{
  const arrow=e.target.closest('[data-turn]'),voice=e.target.closest('[data-voice]');
  if(arrow)turn(+arrow.dataset.turn);
  if(voice)Sfx.meow(voice.dataset.voice,'touch',{priority:true,level:.6})
 };
 t.w.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}
 });
 if(resume){
  const observer=new MutationObserver(()=>{
   if(t.w.isConnected)return;
   observer.disconnect();
   if(panel.isConnected&&pause.dataset.paused==='true')pause.click()
  });
  observer.observe(layer,{childList:true})
 }
 draw()
}
let closeStudio=null;
function wardrobe(f){
 // Back/forward and deep links within the open studio should cost the
 // same as a change from the picker. Keep the canvas, pose and view.
 const menu=closeStudio&&$('.mikoWard .wardPicker select');
 if(menu){
  if(menu.selectedIndex!==f.i){
   menu.selectedIndex=f.i;menu.dispatchEvent(new Event('change'))
  }
  return
 }
 app.innerHTML=nav('wardrobe')+`<main class="wrap mikoWard"><div class="wardTop"><h1>双猫衣橱</h1><button class="folio-open" type="button">旅装绘卷</button><a class="btn" id="depart" href="#play-${f.id}">进入第${NUM[f.i]}层</a></div>
 <div class="wardPanel"><div class="wardPicker"><select aria-label="选择楼层"></select><button class="btn alt pause">暂停</button></div>
 <div class="reel"><div class="chooseCat" role="group" aria-label="选择猫咪"></div><div class="playtools"></div></div>
 <div class="veranda"><canvas role="img" aria-label="Michi 和 Koko 在樱花廊下。轻点挥爪，拖动转身，也可以用视角和动作按钮控制。"></canvas></div>
 <div class="verbs" role="group" aria-label="试试动作"></div>
 <div class="ward-angles">
  <label>视角<input type="range" min="-180" max="180" value="0" step="1"></label>
  <div class="ward-views" role="group" aria-label="快速转动视角">
   <button type="button" data-angle="0">正面</button><button type="button" data-angle="90">侧面</button><button type="button" data-angle="180">背面</button>
  </div>
 </div>
 <div class="detail" aria-live="polite"></div>${fitting(f.i)}
 <section class="nya-bank" aria-label="猫咪试音" data-muted="${Sfx.muted}">
  <div class="nya-head"><strong>听听猫语</strong><span lang="ja">にゃん</span><small aria-live="polite">双猫 · 轮流回应</small></div>
  <div class="nya-choices" role="group" aria-label="选择叫声"></div>
  <div class="nya-muted">${Sfx.button('开启猫咪试音')} 现在是静音，点喇叭开启游戏音效。</div></section>
 <small class="patHint">轻点猫咪听回应，左右拖动看全身</small></div></main>`;
 const update=i=>{picked=i;$('.mikoWard [data-fitting]').outerHTML=fitting(i);$('#depart').href='#play-'+F[i].id;$('#depart').textContent='进入第'+NUM[i]+'层';history.replaceState(null,'','#wardrobe-'+F[i].id)};
 const panel=$('.mikoWard');
 $('.folio-open',panel).onclick=()=>paintbook(panel,$('select',panel).selectedIndex);
 let live=false;
 try{
  const release=window.catStudio(panel,f.i,update);
  live=release!==false;closeStudio=release||null
 }catch(err){console.warn('试衣间改用插画模式',err)}
 if(!live)Footpath.dresser(panel,f.i,update);
 CatCinema.install(panel,!live)
}
// 闯关手记使用课程数据和当前存档，切换楼层或重玩时不写进度。
const hints=[
 '把生成过程想成接龙。一次只能接一个词元，先别把输入长度算进去。',
 '把每个位置能看到的词元数写成 1、2、3……，再把首尾配成对。',
 '第一个词元已经算进首字延迟。剩下的步数乘以每步时间，毫秒先换成秒。',
 '先用参数量和每个参数的字节数求权重大小，再看一秒能把这些权重搬几遍。',
 '把每个词元占的字节数乘以长度。这里 1 GB 等于十亿字节。',
 '想一想一个请求完成前，又有多少新请求进来。到达率乘平均停留时间就是平均并发量。',
 '最长的请求占满了多少步？把所有座位的总步数减去实际写字的步数，再除以总步数。',
 '先算完全不复用时的总长度。缓存命中时，公共开头只需要计算一次，问题仍需逐个处理。',
 '把参数个数乘以压缩后的位数，除以 8 得到字节数。只计算权重本身。',
 '先记下必得的一个词元。第 k 个草稿能保留，前 k 个就都得猜对。把四个概率逐个加上去。',
 '把 CPU 准备时间和 GPU 运算时间相加当作一轮。分子只取 GPU 真正在算的部分。',
 '用每个词元激活的参数量除以总参数量。没有激活的专家也可能占用显存。',
 '先算整段 KV 缓存的体积。网络带宽要从比特换成字节，最后再把秒换成毫秒。',
 '列出所有等可能的落点，再数一数其中几个保留了上轮缓存。',
 '把每秒吞吐量换成每小时吞吐量，再用一小时的租金除以这一小时能生成多少个百万词元。'
];
function fieldGuide(f){
 const i=f.i, id=f.id, done=k=>has(id+'.'+k), won=done('foe'), count=F.filter(x=>has(x.id+'.foe')).length;
 const steps=[
 ['s0','先猜一猜，再看图', Trail.hint(f,0)+' 在第一块石碑选一个答案，再去「拆图」亲手改一个条件。先猜错也能拿到预测经验。'],
 ['s1','到第二块石碑做实验', '先完成小目标，再根据变化选出解释。守护能帮你在本层的每场战斗中挡一次攻击。'],
 ['trial','拨动机关，拿到'+f.gear.n,'选一个数或拖动滑块，点「就猜这个」。偏大或偏小都可以看提示再试。解开机关后能力自动生效，首次还能补 4 点能量，最多补到上限。'],
 ['s2',i===14?'送出最后两单':'带线索去第三块石碑',i===14?'慢递和急送各试一次。看清首枚时限和成本，选择两次都满足条件的方案。':Trail.hint(f,2)+'。对照两项研究，看它们解决的问题有什么不同，再用这个思路答一道新题。'],
 ['foe','击败'+f.fn,'本层题库有 '+f.quiz.length+' 题。击退守关怪还要至少答对 '+Encounter.goal(f)+' 道不同的题，并订正这场的错题。掉心后可以花 3 点能量吃小鱼干。可以中途离开，下次接着答。']
 ];
 const next=won?-1:steps.findIndex(([key])=>!done(key)), dest=i===14?'#map':'#play-'+F[Math.min(i+1,14)].id;
 app.innerHTML=nav('guide')+`<main class="wrap field">
 <div class="trail-head"><h1>通关手记</h1><span>已过 ${count} / 15 层</span></div>
 <div class="trail-list" aria-label="选择攻略楼层">${F.map((x,j)=>`<a href="#guide-${x.id}" aria-label="第${j+1}层 ${x.n}" ${j===i?'aria-current="page"':''} class="${has(x.id+'.foe')?'cleared':''}">${j+1}</a>`).join('')}</div>
 <section class="trail-cover"><img src="img/${CH[f.ch].art}.webp" alt=""><div><small>${CH[f.ch].n}　/　第${NUM[i]}层</small><h2>${f.n}</h2><p>${esc(f.goal)}</p></div>${keeper(f)}</section>
 <div class="trail-go"><a class="btn" href="${won?dest:'#play-'+id}">${won?(i===14?'返回地图':'前往下一层'):'进入本层'}</a><a href="#book-${id}">读讲解</a>${labLink(f)}<a href="#wardrobe-${id}">试穿本层服装</a>${won?`<a href="#play-${id}">重玩</a>`:''}</div>
 <p class="trail-tips">点下方爪印，让双猫带路。也能点地面、按方向键，或切到路线图。走完下面五步就能点灯。红邮筒、书架和委托板随时可以回来看。</p>
 <ol class="trail-steps">${steps.map(([k,t,d],j)=>`<li class="${done(k)?'checked':j===next?'current':''}"><span>${done(k)?'✓':j+1}</span><div><h3>${esc(t)}${j===next?'<small>下一步</small>':''}</h3><p>${esc(d)}</p>
 ${k==='trial'?`<aside><b>${esc(f.trial.q)}</b><details><summary>给我一点提示</summary>${hints[i]}</details><details><summary>查看计算和答案</summary><strong>${Inquiry.label(f.trial.ans)} ${esc(f.trial.unit)}</strong><p>${esc(f.trial.why)}</p></details>${lootHTML(f)}</aside>`:''}
 ${k==='foe'?`<details><summary>战前练习 · ${f.quiz.length} 题</summary>${f.quiz.map(([q,a,why],n)=>`<details><summary>${n+1}. ${esc(q)}</summary><b>${esc(a[0])}</b><p>${esc(why)}</p></details>`).join('')}</details>`:''}</div></li>`).join('')}</ol>
 ${Study.gridLink(i,true)}${Study.refs(i,true)}<div class="trail-foot">${i?`<a href="#guide-f${i}">← 上一层手记</a>`:''}<a href="#play-${id}" class="btn">${won?'重玩本层':'去闯关'}</a>${i<14?`<a href="#guide-f${i+2}">下一层手记 →</a>`:''}</div></main>`;
}

/* 每个任务一个可操作的模型。地图、手册和战斗读取同一份进度。 */
const EP=window.EPISODES;
const deep=['f1','p2','f2','p3','f3','f6','f7','f10','f16','f17','f15','f19','f21','f23','f26'];
const goals=[
 '试用词表，找到这张纸条的实际词元数。',
 '指出预测第四个词元时，最后能看到的那个位置。',
 '让报站最长间隔 ≤ 90 ms，新请求首词元 ≤ 350 ms。',
 '把每轮的用时下界降到 3 ms 以内。',
 '让书斋的空位少于 10 格。',
 '让店里平均有 40 单。',
 '让所有旅客在 6 轮内到站。',
 '让十份讲义合起来少读八千个以上的词元。',
 '把权重装进 48 GB。',
 '走过两块正确的板，在第三块纠错。',
 '让四步在 40 ms 内跑完。',
 '把最忙的卡降到 6 个词元。',
 '让拆分后总时间比原来更短。',
 '连送两封信，两次都选最快的渡口。',
 '把每千封准时回信的成本降到 3.5 美元内。'
];

const Trail=window.createTrail({F,Study,esc,face,gearPic,has,earn,gain,toast,micro,mountMicro,
 discovery:()=>Guide,
 readField:id=>st.fieldwork[id],
 writeField(id,mark){
  if(JSON.stringify(st.fieldwork[id])===JSON.stringify(mark))return;
  st.fieldwork[id]={...mark};save()
 }});
const Guide=window.InferenceGuide.create({F,TOPIC,esc,face,nav,gearPic,Study,Trail,
 readNote:id=>st.notes[id],
 read:i=>st.discovery[F[i].id],write(i,mark){st.discovery[F[i].id]=mark;save()},
 done:has,solve:i=>earn(F[i].id+'.discover')
});
const labLink=f=>`<a href="#lab-${f.id}">${has(f.id+'.insight')?'重做实验':'动手实验'}</a>`;
const historyLink=f=>`<a href="#history-${f.id}">推理时间线</a>`;
const intro=f=>`<div class="metaphor story">${face(f.i%2?'koko':'michi')}<span>${esc(EP[f.i].story)}</span></div>`;
function micro(f){
 const e=EP[f.i];
 return `<div class="micro"><p class="mission">${sig('light')}<b>${esc(goals[f.i])}</b></p><div class="workbench"></div>
 <div class="lessoncheck"><div class="labstatus" role="status"></div><div class="testit" hidden><h3>${esc(e.question)}</h3>
 ${shuffle([0,1]).map(i=>`<button data-test="${i}">${esc(e.options[i])}</button>`).join('')}
 <div aria-live="polite" class="justification"></div></div></div></div>`
}
function equipNote(f){
 return has(f.id+'.trial')?'已激活守护。本层每场战斗都能挡住一次答错的攻击。':'打开本层机关，装备'+f.gear.n+'后，每场本层战斗可挡一次攻击。'
}
function mountMicro(el,f,progress){
 const details=el.closest('.fieldwork');
 if(details)details.ontoggle=()=>{if(details.open&&el.isConnected)details.scrollIntoView({block:'start',behavior:'instant'})};
 const i=f.i,e=EP[i],piece=$('.testit',el),msg=$('.labstatus',el),why=$('.justification',el);
 let passed=has(f.id+'.insight');
 const unlock=val=>{
  const ok=val.goal&&val.controlled;
  if(ok)passed=true;
  piece.hidden=!passed;
  if(progress)progress(has(f.id+'.insight')?'earned':passed?'ready':'play',piece);
  msg.textContent=has(f.id+'.insight')?'已获守护 · '+equipNote(f):passed?'目标达成。再帮双猫做个决定，给本层装备加上守护。':'完成上面的目标，解锁守护挑战。'
 };
 window.Workshop.mount($('.workbench',el),i,unlock);
 $$('[data-test]',el).forEach(b=>b.onclick=()=>{
  if(!passed)return;
  const ok=b.dataset.test==='0',g=ok?earn(f.id+'.insight'):null;
  Sfx.cancel();Sfx.play(ok?'shine':'thud',ok?.39:.32,ok?1:.86);
  Sfx.meow(ok?'michi':'koko',ok?'find':'retry',{delay:.16,level:ok?.64:.5,priority:true});
  b.classList.add(ok?'correct':'retry');
  why.innerHTML=`<b>${ok?'判断正确。':'再试一次。'}</b>${esc(e.reason)}`;
  if(ok){
   if(progress)progress('earned',piece);
   msg.textContent=(g?gain(g)+'。':'已获守护。')+equipNote(f);
   $$('[data-test]',el).forEach(x=>x.disabled=true);
   if(g&&cur===f&&rooms.ok)rooms.act('cheer')
  }
 })
}
function fieldLab(f){
 const e=EP[f.i], n=F[f.i+1];
 app.innerHTML=nav('book')+`<main class="wrap field study">
 <div class="trail-head"><a href="#play-${f.id}">← 回第${NUM[f.i]}层迷宫</a>${historyLink(f)}</div>
 <div class="labtitle">${gearPic(f.i)}<div><span>第${NUM[f.i]}层 · ${f.n}　/　${esc(f.gear.n)}</span><h1>${TOPIC[f.i]}</h1></div></div>
 ${intro(f)}${Study.circuit(f.i,-1)}${Study.glossary(f.i)}
 <section class="experiment">${micro(f)}</section>
 <section class="toolstory"><p class="eyebrow">工程现场</p><h2>${esc(e.problem)}</h2><h3>${esc(e.tool)}</h3><p>${esc(e.trade)}</p>
 <details><summary>${e.year} 年 · ${esc(e.event)}</summary><p>${esc(e.history)}</p><a href="${esc(e.source)}" target="_blank" rel="noopener">读原文 ↗</a></details>
 <div class="trail-go"><a href="#lesson-${f.id}">继续本层图解</a><a href="#book-${f.id}">本层手册</a><a href="#guide-${f.id}">过关手记</a>${[2,7,13,14].includes(f.i)?expressLink():''}<a class="web-only" href="academy/index.html#${deep[f.i]}">去进阶课程</a>${f.i===2?'<a class="web-only" href="academy/index.html#f9">分块调度实战</a>':''}</div></section>
 ${Study.protocol(f.i)}${Study.refs(f.i)}<div class="trail-foot"><a class="btn" href="#play-${f.id}">${has(f.id+'.trial')?'继续闯关':'去迷宫拿'+f.gear.n}</a>${n?`<a href="#lab-${n.id}">下个实验 · ${TOPIC[n.i]} →</a>`:'<a href="#home">回到山门</a>'}</div></main>`;
 mountMicro($('.micro'),f)
}
/* 夜行列车的三封急件。重用第三层的时序，加入第八层的命中与第十四层的排队。 */
const EXPRESS=[
 {title:'一封迟到的车票',story:'末班车还没到，山脚的站牌就灭了。Koko 在两个站台都留了一路报站声，Michi 得先把一卷 1,024 个词元的时刻表读完，发出第一张车票。',queue:40,slow:false,first:160,pause:90,letter:'往山顶的车还开吗？',why:'旧站有现成笔记，少读 768 个词元能省 192 ms，足够抵消这次排队。'},
 {title:'雨夜里的长队',story:'小狸猫挤在屋檐下躲雨。上一站的消息传开了，大家都跑去有缓存的旧站。新来的长卷一样长，等车的人却变多了。',queue:300,slow:false,first:350,pause:90,letter:'车在路上。靠窗的位置留给你了。',why:'旧站排队已经超过缓存能省下的时间。新站读四块，能把两次报站之间的等待压到 84 ms，首词元也来得及。'},
 {title:'最后一盏信号灯',story:'旧站散了队，CPU 却忙着补打车票。山顶的雾更浓了，Koko 要更频繁地报站。请让最后的回信也准时送到。',queue:40,slow:true,first:310,pause:60,letter:'到站啦！两只猫，一起回家。',why:'旧站只需再读 256 个词元。分成两块，首词元要等 180 + 40 + 64 + 20 = 304 ms，报站只隔 52 ms。'}
];
const expressLink=()=>`<a href="#express">${st.mail?'续寄第'+NUM[st.mail]+'封信':has('f15.express')?'重玩夜邮列车':'挑战夜邮列车'}</a>`;
function expressView(){
 const {schedule}=window.Workshop;
 let round=[1,2].includes(st.mail)?st.mail:0,stop=round===1?0:1,split=1;
 app.innerHTML=nav('book')+`<main class="wrap study field express"><div class="trail-head"><a href="#book">← 手册</a><a href="#play-${F[picked??nextFloor()].id}">继续闯关 →</a></div>
 <section class="trail-cover"><img src="img/zone3.webp" alt=""><div><small>联合任务　/　预填充、缓存与路由</small><h1>夜邮列车</h1><p>替 Michi 寄三封信，也让 Koko 的报站声不中断。</p></div>${keeper(F[6])}</section><div id="letters"></div>
 <details class="tip"><summary>怎么估算？</summary>两个站点各自都有一路旧请求在报站。CPU 准备、排队和 GPU 读入依次进行，准备和等位时可以正常报站。每块读完，旧请求用 20 ms 报一次站。首词元在最后一块读完时返回。按每毫秒读 4 个词元、每块至少 128 个词元模拟，忽略网络。<div class="trail-go"><a href="#lab-f3">分块</a><a href="#lab-f8">复用</a><a href="#lab-f14">路由</a></div></details></main>`;
 const area=$('#letters');
 function drawRound(){
  const x=EXPRESS[round];
  area.innerHTML=`<div class="passline" aria-label="已寄出 ${round} 封信">${EXPRESS.map((z,i)=>`<span class="${round>i?'sent':round===i?'now':''}">${round>i?'✓ 已寄出':'信件 '+(i+1)}</span>`).join('')}</div>
   <h2 tabindex="-1">${x.title}</h2><div class="metaphor">${face(round===1?'koko':'michi')}<span>${x.story}</span></div>
   <section class="micro experiment">
   <p class="mission">${sig('light')}<span>首词元 ≤ ${x.first} ms</span><span>报站间隔 ≤ ${x.pause} ms</span></p>
   <div class="workbench"><h3>从哪一站寄出？</h3><p>CPU 准备 ${x.slow?180:20} ms。${x.slow?'今天多花了 160 ms。':''}</p>
   <div class="knobs">${['旧站 · 复用 768 个','新站 · 无缓存'].map((a,i)=>`<button data-stop="${i}">${a}<small>排队 ${i?0:x.queue} ms　读 ${i?1024:256} 个</small></button>`).join('')}</div>
   <h3>长卷怎么读？</h3><div class="knobs">${[1,2,4,8].map(n=>`<button data-part="${n}">${n===1?'整段读':n+' 块'}</button>`).join('')}</div><div id="sendinfo"></div>
   <button class="btn send">寄出第${NUM[round]}封信</button><div class="verdict" aria-live="polite"></div></div></section>`;
  const choose=()=>{
   if(!stop&&split>2)split=1;
   $$('[data-stop]',area).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.stop===stop));
   $$('[data-part]',area).forEach(b=>{b.disabled=!stop&&+b.dataset.part>2;b.setAttribute('aria-pressed',+b.dataset.part===split)});
   const r=schedule(split,!stop,x.slow),q=stop?0:x.queue,first=q+r.ttft;
   $('#sendinfo').textContent=`每块读 ${r.tokens/split} 个词元，用 ${r.step} ms。${stop?'':'至少 128 个一块，最多两块。'}`;
   $('.verdict',area).innerHTML='';
   $('.send',area).onclick=()=>{
    const ok=first<=x.first&&r.gap<=x.pause;
    Sfx.play(ok?'shine':'thud',ok?.39:.32,ok?1.08:.87);
    Sfx.meow(ok?'michi':'koko',ok?'success':'retry',{delay:.14});
    const note=ok?x.why:first>x.first&&q>192?'旧站等得太久。省下的 192 ms 抵不过排队，去新站试试。':first>x.first&&!q&&x.queue===40?'整卷都要重读。去有缓存的旧站试试。':r.gap>x.pause?'报站停得太久。把长卷拆细，再试一次。':'分块太多，每两块中间都要等一次报站。试着少分几块。';
    const out=$('.verdict',area);
    out.innerHTML=`<div class="answer ${ok?'':'miss'}"><b>${ok?'回信到了　「'+x.letter+'」':'信还没发走，可以再试'}</b>
     <p>首词元 ${r.cpu} + ${q} + ${r.prefill} + ${r.blocks-1} × 20 = ${first} ms ${first<=x.first?'✓':'超时'}<br>报站间隔 ${r.step} + 20 = ${r.gap} ms ${r.gap<=x.pause?'✓':'超时'}</p><p>${note}</p></div>`;
    if(ok){
     st.mail=round===2?0:round+1;save();
     $$('button',area).forEach(b=>b.disabled=true);
     $('.send',area).hidden=true;
     $$('.passline span',area)[round].className='sent';
     $$('.passline span',area)[round].textContent='✓ 已寄出';
     $('.passline',area).setAttribute('aria-label','已寄出 '+(round+1)+' 封信');
     if(round===2){
      const g=earn('f15.express',2);
      out.insertAdjacentHTML('beforeend',`<div class="metaphor">${face('koko')}<span>三封信都送到了。${g?gain(g):'夜邮纪念章已在背包里。'}</span></div><div class="trail-go"><a class="btn" href="#bag">收好夜邮纪念章</a><a href="#play-${F[picked??nextFloor()].id}">回迷宫</a></div>`)
     }else{
      const next=document.createElement('button');next.className='btn';next.textContent='下一封 · '+EXPRESS[round+1].title;
      next.onclick=()=>{round++;drawRound();$('h2',area).focus({preventScroll:true});area.scrollIntoView({block:'start',behavior:'instant'})};out.append(next)
     }
    }
    out.scrollIntoView({block:'nearest',behavior:'instant'})
   }
  };
  $$('[data-stop]',area).forEach(b=>b.onclick=()=>{stop=+b.dataset.stop;choose()});
  $$('[data-part]',area).forEach(b=>b.onclick=()=>{split=+b.dataset.part;choose()});choose()
 }
 drawRound()
}


function route(){const h=location.hash.slice(1),m=h.match(/^(play|book|wardrobe|guide|lab)-(f\d+)$/),f=m&&F.find(x=>x.id===m[2]);
 if(CH.some(c=>c.id===h))return;
 const dressing=h==='wardrobe'||(f&&m[1]==='wardrobe');
 if(!dressing){closeStudio?.();closeStudio=null}
 Sfx.stop();clearTimeout(tt);$('#toast').classList.remove('on');layer.innerHTML='';leave();document.body.style.overflow='';if(f)picked=f.i;
 if(f)visited=true;
 const revisit=h.match(/^revisit(-b)?(?:-f([1-9]|1[0-5])|(-summary))?$/);
 if(revisit){
  app.innerHTML=nav('book')+'<main class="rv-page"></main>';
  Revisit.mount($('.rv-page'),{face,day:revisit[1]?1:0,initial:revisit[3]?-1:revisit[2]?+revisit[2]-1:undefined});return
 }
 const reply=h.match(/^reply(?:-f([12358])|-shop([12]))?$/);
 if(reply){
  const from=+(reply[1]||reply[2]||2);
  picked=from-1;visited=true;
  ReplyShop.mount(app,{nav,from,shop:!!reply[2]});return
 }
 const bento=h.match(/^onigiri(?:-f([12]))?$/);
 if(bento){
  const from=+(bento[1]||2);
  picked=from-1;visited=true;
  BentoShop.mount(app,{nav,from,initial:st.bento,store:next=>{st.bento=next;save()}});return
 }
 const discovery=h.match(/^lesson-f(\d+)(?:-(\d+))?$/);
 if(discovery&&F[+discovery[1]-1]){
  picked=+discovery[1]-1;visited=true;
  Guide.view(app,picked,discovery[2]?+discovery[2]-1:undefined);return
 }
 const shared=h.match(/^(journey|bench)-f(\d+)$/),origin=shared&&F[+shared[2]-1];
 const page=h.match(/^(lens|history)-f(\d+)(?:-(\d+))?$/),floor=page&&F[+page[2]-1];
 if(h==='album'){Letters.album();scrollTo({top:0,behavior:'instant'});return}
 if(h==='review'){
  app.innerHTML=nav('bag')+'<main class="recall-room"></main>';
  Recall.mount($('.recall-room'),{F,cleared,s:st.recall,esc,shuffle,face,Study,banner:Trail.banner,save,go:F[nextFloor()].id});
  scrollTo({top:0,behavior:'instant'});return
 }
 if(h==='night'){
  app.innerHTML=nav('book')+'<main class="shift" id="night-shift"></main>';
  NightShift.mount($('#night-shift'),{data:st.night,face,banner:Trail.banner,save:next=>{st.night=next;save()}});
  scrollTo({top:0,behavior:'instant'});return
 }
 if(h==='agents'){
  app.innerHTML=nav('map')+'<main id="post-office"></main>';Agents.mount($('#post-office'));
  scrollTo({top:0,behavior:'instant'});return
 }
 if(f&&m[1]==='play'){
  const mark=st.fieldwork[f.id],first=!entered.has(f.i);
  entered.add(f.i);
  if(!first||mark||has(f.id+'.s0')||has(f.id+'.predict')||returnFloor===f.id)
   return playView(f,first&&mark?.open?mark.stone:null);
  app.innerHTML=nav('map')+`<main class="ix ix-main depart">${Trail.entry(f.i)}${Study.refs(f.i,true)}</main>`;
  Trail.prepare(app,f.i);
  $('[data-explore]').onclick=()=>playView(f);
  scrollTo({top:0,behavior:'instant'});return
 }
 if(origin){
  picked=origin.i;
  if(shared[1]==='journey')Study.journey(picked);else Study.bench(picked)
 }else if(floor){
  picked=floor.i;
  if(page[1]==='lens')Study.lens(picked,+(page[3]||1)-1);else Study.timeline(picked+1)
 }else if(h==='journey')Study.journey();else if(h==='bench')Study.bench();else if(h==='express')expressView();else if(h==='history')Study.timeline();else if(f&&m[1]==='lab')fieldLab(f);else if(h==='guide'||(f&&m[1]==='guide'))fieldGuide(f||F[picked??nextFloor()]);else if(dressing)wardrobe(f||F[picked??nextFloor()]);else if(f)lessonView(f);else if(h==='book')bookView();else if(h==='bag')bagView();else mapView();scrollTo({top:0,behavior:'instant'});if(!f&&h==='map')$('#guide').scrollIntoView({behavior:'instant'});visited=true}
addEventListener('hashchange',route);route();
}
