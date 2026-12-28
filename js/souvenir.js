/* Optional, printable recall questions. The travel art, characters and
 * examples are local. The examples do not describe actual serving systems
 * operated by the destinations, and the postcard never reads player data. */
window.TravelPrint=(()=>{
 'use strict';
 const prompts=[
  ['词元','Token',
   '雪团写下「奈良小鹿」。只数字数，能知道模型会收到几枚词元吗？',
   '先看分词器。若这张示范词表能把「奈良」和「小鹿」各合成一块，就是两枚。若逐字切，就是四枚。真实模型还可能把一个字切成几枚。'],
  ['因果掩码','Causal mask',
   '读到「袖口绣着」时，后一格的「梅」还没生成。模型能先从那格看一眼答案吗？',
   '不能。因果注意力把未来位置的权重设为零。模型能根据前文猜「梅」，却不能读尚未生成的内容。把未来那格换成「菊」，前一位置的输出也不应变。'],
  ['首词元延迟','Time to first token',
   '清水寺的导览词要等 2 秒才出首枚词元。只让后续生成快一倍，能让首枚早到吗？',
   '不会。题里只改了首枚之后的生成时间。要缩短开头的等待，先看排队、输入处理和首词元计算各花了多久。'],
  ['带宽','Bandwidth',
   '替大阪烧摊写菜单的模型，每轮要从显存读 6 GB 权重。每秒最多读 3 GB，算力翻倍后 1 秒够吗？',
   '不能。假设数据都要经这条通道，光读就至少要 6 ÷ 3 = 2 秒。可以减少读取量或提高带宽。真实耗时还要看计算与读取能重叠多少。'],
  ['键值缓存','KV cache',
   'Michi 已读了 80 枚关于飞梅的词元。又读进 1 枚，旧的键和值全部命中，还要存多少枚的位置？',
   '普通全上下文注意力需要 81 个位置。复用前 80 个位置省掉了重算，新位置的键和值仍要加入缓存。滑动窗口等策略是另一种条件。'],
  ['模型加载','Model loading',
   '第一只陶狸等了 9 秒，第二只只等 2 秒。能断定第二次生成每枚词元都更快吗？',
   '不能。假如第一次多花了 7 秒加载模型，其余环节可能完全一样。对齐输入、输出和并发，再分别比较加载时间、首枚和续写速度。'],
  ['连续批处理','Continuous batching',
   '新干线上两份餐单同时开始。短单在第 2 轮结束，长单到第 8 轮。第三份最早哪轮能补位？',
   '若新单已就绪、每轮前可换人、显存与预算都够，连续批处理第 3 轮就能补位。固定批次要等第 8 轮结束，最早第 9 轮。'],
  ['前缀复用','Prefix caching',
   '两篇金阁导览只有开头的日期不同，后面一模一样。按块匹配前缀，能跳过日期复用后半篇吗？',
   '不能直接跳过。只有从头连续相同的完整缓存块才可能复用。后面的文字虽然相同，之前的语境变了，键和值也可能跟着变。'],
  ['量化','Quantization',
   '宇治茶的评分要按 0.2 一格存下。若按最近一格取整，0.53 会读成多少？误差多大？',
   '假设零点为 0 且没有越界。0.53 ÷ 0.2 = 2.65，取最近的格号 3，读回 0.60。绝对误差是 0.07。再试试更小的间距会怎样。'],
  ['投机解码','Speculative decoding',
   '赏樱草稿写了四枚词元。前两枚通过，第三枚被拒。第四枚单独看也很合适，能直接留下吗？',
   '不能。第四枚是在旧的第三枚后面猜的。保留已通过的两枚，按验证规则改写第三枚，后面要按新的上下文重新处理。'],
  ['计算重叠','Overlap',
   '画连鹤的两项独立工作各需 8 和 5 毫秒。资源充足且允许同时开始，理想情况下最少要多久？',
   '理想下限是 8 毫秒，短任务可以藏在长任务里。若第二项要用第一项的结果，两项必须串行，就需要 13 毫秒，另算调度开销。'],
  ['专家路由','Expert routing',
   '白狐把八枚词元分给两位专家，甲七枚，乙一枚。若每位每拍处理一枚，两位同时开工，四拍能收齐吗？',
   '不能。乙一拍就忙完了，但甲要七拍。平均数没有告诉你最忙的专家要花多久。若想把任务分得更均匀，还要看改派会不会影响质量、增加通信。'],
  ['缓存交接','KV transfer',
   '月兔分开读信和续写，省出 80 毫秒。交接 3 GB 缓存，带宽每秒 30 GB，传输和计算不能重叠。能更早回信吗？',
   '若传输完全不能重叠，交接要 3 ÷ 30 = 0.1 秒，也就是 100 毫秒。其他开销一样时，反而多等 20 毫秒。'],
  ['请求路由','Request routing',
   '富士山画铺的旧站命中缓存，少算 130 毫秒，却要多排队 160 毫秒。其他相同，该去哪站？',
   '去新站。旧站节省的计算抵不过多出的等待，预计慢 30 毫秒。若队列差降到 100 毫秒，选择就会反过来。'],
  ['合格请求成本','Cost per good request',
   '姬路城的两队导览各接 100 封信。甲花 8 元，合格 80 封。乙花 9 元，合格 100 封。谁每封更省？',
   '按同时准时且答对的信算。甲每封合格信花 8 ÷ 80 = 0.10 元，乙为 9 ÷ 100 = 0.09 元。乙的总价更高，每封合格信却更省。']
 ];

 const width=1080,height=1440;
 function asset(n){
  const img=new Image();
  img.src='img/'+n+'.webp';
  return img.decode().then(()=>img)
 }
 function lines(ctx,text,max){
  const runs=text.match(/[0-9a-zA-Z]+(?:[.,][0-9]+)*|./gu);
  const rows=[];
  let line='';
  for(const t of runs){
   if(line&&ctx.measureText(line+t).width>max&&!/^[」？、，。！：）]/.test(t)){
    const last=line.slice(-1);
    if('「（'.includes(last)){line=line.slice(0,-1);rows.push(line.trimEnd());line=last}
    else{rows.push(line.trimEnd());line=''}
   }
   line+=(line?t:t.trimStart())
  }
  if(line)rows.push(line);
  return rows
 }
 async function print(i){
  const [place,michi,koko]=await Promise.all(['letters-'+(1+Math.floor(i/4)),'michi-travel','koko-travel'].map(asset));
  const card=window.Postcards[i],floor=window.FLOORS[i];
  const [term,en,q]=prompts[i],num=String(i+1).padStart(2,'0');
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const c=canvas.getContext('2d',{alpha:false});
  c.imageSmoothingQuality='high';
  const pine='#194e40',ink='#432d23',seal='#ac4129',gold='#bd9259';
  const serif='Georgia, "Noto Serif CJK SC", "Songti SC", serif';
  const sans='"Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif';
  function text(a,x,y,size,color=ink,align='left',face=sans,weight=600,max=950){
   c.fillStyle=color;c.textAlign=align;c.font=weight+' '+size+'px '+face;
   c.fillText(a,x,y,max)
  }
  function rule(y,dash=[]){
   c.save();c.lineWidth=2;c.strokeStyle='#ceab78';c.setLineDash(dash);
   c.beginPath();c.moveTo(60,y);c.lineTo(1020,y);c.stroke();c.restore()
  }
  function shadow(x,y){
   c.save();c.translate(x,y);c.scale(1,.16);
   const g=c.createRadialGradient(0,0,0,0,0,171);
   g.addColorStop(0,'#632b186b');g.addColorStop(1,'#692f2200');c.fillStyle=g;
   c.fillRect(-180,-180,360,360);c.restore()
  }
  const paper=c.createLinearGradient(0,0,width,height);
  paper.addColorStop(0,'#fffaeb');paper.addColorStop(1,'#fff0d9');
  c.fillStyle=paper;c.fillRect(0,0,width,height);
  c.strokeStyle=gold;c.lineWidth=2;c.strokeRect(24,24,width-48,height-48);
  text(card.place,62,96,46,pine,'left',serif,700,580);
  text('旅 の 便 り   /   '+num+'  ·  15',1014,92,31,seal,'right',serif);
  c.save();c.beginPath();
  if(c.roundRect)c.roundRect(57,133,966,644,14);else c.rect(57,133,966,644);
  c.clip();
  const sw=place.width/2,sh=place.height/2;
  c.drawImage(place,sw*(i%2)+3,sh*(Math.floor(i/2)%2)+2,sw-6,sh-4,57,133,966,644);
  const mist=c.createLinearGradient(0,645,0,775);
  mist.addColorStop(0,'#fff4e000');mist.addColorStop(1,'#fff4e0ce');
  c.fillStyle=mist;c.fillRect(57,645,966,132);c.restore();
  c.save();c.translate(935,184);c.rotate(.16);
  c.strokeStyle=seal;c.fillStyle='#fff6e3ec';
  for(const r of [82,73]){
   c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.lineWidth=r===82?6:2;
   if(r===82)c.fill();c.stroke()
  }
  text('雪团邮局',0,-19,23,seal,'center',serif);
  text(num,0,39,58,seal,'center',serif,700);
  c.restore();
  shadow(348,886);shadow(724,886);
  for(const [j,img] of [michi,koko].entries()){
   const unit=img.width/5;
   c.save();c.shadowColor='#fff3ddbc';c.shadowBlur=9;
   c.drawImage(img,i%5*unit,Math.floor(i/5)*unit,unit,unit,j?497:89,505,494,494);
   c.restore()
  }
  text(card.title,540,972,51,ink,'center',serif,700,930);
  text(card.jp,540,1025,32,'#855231','center',serif,500);
  rule(1060,[11,10]);
  text(term+'  ·  '+en,66,1121,35,pine,'left',sans,700,945);
  c.font='500 41px '+sans;
  const parts=lines(c,q,903);
  if(parts.length>3)throw Error('Check souvenir text fit');
  for(const [j,line] of parts.entries())text(line,66,1192+j*58,41,ink,'left',sans,500,945);
  rule(1348);
  text('Michi  &  Koko',64,1393,34,pine,'left',serif,700);
  text('AI 推理地下城    /    '+floor.n,1015,1391,28,seal,'right',sans,500);
  return canvas.toDataURL('image/png')
 }

 function install(article,i){
  const [term,en,q,answer]=prompts[i];
  const card=document.createElement('details');
  card.className='travel-print';
  card.innerHTML=`<summary>和双猫留影，带走旅途小题</summary>
    <div class="travel-photo"><small role="status">双猫正在摆姿势…</small></div>
    <div class="travel-prompt"><b></b><p></p></div>
    <details class="travel-answer"><summary>想好了，看解法</summary><p></p></details>`;
  const $=selector=>card.querySelector(selector);
  $('.travel-prompt b').textContent=term+' · '+en;
  $('.travel-prompt p').textContent=q;
  $('.travel-answer p').textContent=answer;
  const area=$('.travel-photo');
  const slide=target=>{
   const scroller=card.closest('.sheet>div');
   if(!scroller||!card.open)return;
   const top=target.getBoundingClientRect().top-scroller.getBoundingClientRect().top;
   scroller.scrollTo({top:scroller.scrollTop+top-12,behavior:'instant'})
  };
  const answerBox=$('.travel-answer');
  answerBox.ontoggle=()=>{
   $('details summary').textContent=answerBox.open?'收起解法':'想好了，看解法';
   if(answerBox.open)slide($('.travel-prompt'))
  };
  let requested=false;
  card.ontoggle=async()=>{
   if(!card.open)return;
   slide(card);
   if(requested)return;
   requested=true;
   Sfx.play('pop',.32,1.14);
   try{
    const png=await print(i);
    if(!card.isConnected)return;
    const img=new Image();
    img.alt='Michi 和 Koko 穿着'+Cats.WEAR[i].n+'在'+Postcards[i].place+'留影';
    img.src=png;
    await img.decode();
    const link=document.createElement('a');
    link.className='save-photo';
    link.href=png;link.download='Michi-Koko-'+String(i+1).padStart(2,'0')+'.png';
    link.textContent='保存照片和题目 ↓';
    area.replaceChildren(img);
    card.append(link)
   }catch{
    area.classList.add('no-photo');
    area.textContent='这台设备暂时不能出图，还可以做小题。'
   }
  };
  article.querySelector('aside').before(card)
 }
 return {install,prompts}
})();
