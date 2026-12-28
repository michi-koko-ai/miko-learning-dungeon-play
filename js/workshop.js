/* 可复算的微型实验。每层用故事里的对象做决策，数字是题设，不是测得的硬件性能。 */
window.Workshop=(()=>{
// The atlas uses the default example. In the dungeon, rebuild its wording
// from the same input as the diagram whenever a learner moves a slider.
const templates=[
 ['把纸条切成词元',['按字数猜','按词表切'],['鲑 鱼 饭 团','鲑鱼 饭团'],
 '同一张「鲑鱼饭团」纸条有四个汉字。示范词表含「鲑鱼」「饭团」两个词。','分词器按示范词表切出两个编号。真实模型的词表不同，同一段文字可能切得更细。'],
 ['挡住未来的位置',['看第 1 格','看第 3 格','看第 5 格'],[1,3,5],
 '折扇挡住未来。选中一个位置，看看它能用哪些线索。','完整因果自注意力允许看到自己和更早的词元。每一行里，Q 只和允许位置的 K 计入权重，再用权重汇总 V。'],
 null,
 ['传菜窗还是灶台？',['保持原样','算力翻倍','带宽翻倍'],[0,1,2],
 x=>'每轮搬 '+x+' GB。原始带宽 2.8 TB/s，计算至少用 2 ms。只改其中一项，哪种升级更快？','取搬运和计算两项中较慢的一项作为理想下界。假设两者完全重叠，忽略其他访存和固定开销。'],
 ['把散页装进书架',['整排预留','每页 8 格','每页 4 格'],[32,8,4],
 x=>'三份笔记分别有 7、9、'+x+' 个词元。每份最多 32 格，末页不能和别人共用。','每份笔记分别按整页向上取整。更小的页能减少尾部空位，却需要更多页表项。每个词元自身的 KV 大小没变。'],
 ['门外排了几个人？',['不排队','等 2 秒','等 6 秒'],[0,2,6],
 x=>'店里稳定营业，平均每秒来 '+x+' 单，每单在灶上平均用 2 秒。调节平均等位时间。','平均在店订单数等于每秒到达数乘以平均停留秒数。等位的请求未必已占用 GPU 的 KV 空间。'],
 ['让短途旅客先下车',['等全批结束','每轮补位'],[0,1],
 x=>'两个座位，队伍里依次有 2、'+x+'、2、2 步的任务。每轮一步，忽略新客入场的预填充成本。',
 x=>{const jobs=[2,x,2,2],a=seats(jobs,false)[0].length,b=seats(jobs,true)[0].length;
  return '整批等待需 '+a+' 轮，逐轮补位需 '+b+' 轮。'+(a===b?'这次补位没有节省轮数。':'空位提前让给后面的旅客，少跑 '+(a-b)+' 轮。')+'现实中还要看显存和预填充预算。'}],
 ['给车票调换顺序',['编号放前','讲义放前','每次都淘汰'],[0,1,2],
 x=>'十位旅客依次到达，讲义相同，长 '+x+' 个词元。每人的编号和问题合计 100 个词元。假设编号首词元就不同，按词元精确复用。','只有讲义放在开头且保留缓存时，共同部分才只算一次。命中还要求模型及配置相同，并处在允许共享的范围内。'],
 ['行李秤能过关吗？',['16 位','8 位','4 位'],[16,8,4],
 x=>'云船只给权重留了 48 GB。'+(10*x)+' 亿个稠密参数，哪些位宽能装得下？','权重净字节数等于参数个数乘以位数再除以 8。真实部署还要给缩放系数、KV、临时张量留空间，并复测任务质量。'],
 ['哪块木板该换掉？',x=>['第一块松','第三块松',x+' 块都稳'],x=>[0,2,x],
 x=>'先铺 '+x+' 块草稿板。验到第一处错误时，保留之前的板子，再换上一块。全对则再添一块。'+(x<3?'只有两块，无法在第三块纠错。':''),'本例按一次核验推进的词元数计。首个拒绝之后的草稿全部作废。加速还要扣掉起草和核验成本。'],
 ['把两排工单叠起来',['轮流做','提前写下一单'],[0,1],
 x=>'一共做 4 步。每步 CPU 准备 '+x+' ms，GPU 运行 8 ms。假设准备工作不依赖前一步的输出。',
 x=>'提前准备时，第一步仍需 '+x+' + 8 ms。之后三步每步耗时取两者中较大值，共 '+x+' + 8 + 3 × '+Math.max(x,8)+' = '+(x+8+3*Math.max(x,8))+' ms。'+(x>8?'GPU 每步还要等 CPU '+(x-8)+' ms。':'后三次准备可以藏进 GPU 时间。')],
 ['给热门专家分流',['原分配','复制热门专家'],[0,1],
 x=>'两张卡各处理一位专家，分别收到 10 和 2 个词元。另一张卡有显存放副本，试着把 '+x+' 个热门任务移过去。','每个任务同样贵，按最忙的卡估算完成时间。移得太多，另一张卡就会成为瓶颈。专家副本占用额外显存，跨卡传输也可能抵消收益。'],
 ['这封信值得寄吗？',['同一实例','10 GB/s','50 GB/s'],[0,10,50],
 x=>'拆开预填充和解码，交接前可省 80 ms，需交接 '+x+' GB 的 KV。假设传输与计算不能重叠，带宽为有效吞吐。',
 x=>'传输时间要少于 80 ms 才能获益。分界点为 '+x+' GB ÷ 0.08 秒 = '+(x/.08)+' GB/s。'+(x===4?'在 50 GB/s 时刚好打平。':x>4?'两条链路都不够快。':'试试 50 GB/s 的链路。')],
 ['选择一条渡口',['甲 · 有缓存','乙 · 空闲'],[0,1],
 '命中后只算 30 ms，未命中要 160 ms。若命中的渡口排队很久，你还要去吗？','把预计排队和实际处理相加。热门队列变短后，最佳选择也会反过来。此处忽略网络差异。'],
 ['哪张账单更划算？',['甲 · 每小时 2 美元','乙 · 每小时 3 美元'],[0,1],
 x=>'两套方案一小时各送 1,000 封等长信，质量都合格。甲准时 '+x+' 封，乙准时 900 封。比较每千封准时回信的租金。',
 x=>'甲每小时收 2 美元，乙收 3 美元。甲准时交付 600 封时，每封成本就和乙相同。'+(x===600?'这次刚好打平。':(x>600?'甲':'乙')+'这次更划算。')+'真实服务还要控制任务质量、输入长度和负载。']
];
const rail=(name,n,m,unit='',tone='')=>`<div class="metric ${tone}"><span>${name}</span><div><i style="width:${100*n/m}%"></i></div><b>${+n.toFixed(2)} ${unit}</b></div>`;
const tiles=(v,visible,mark=-1)=>`<div class="tiles">${v.map((x,j)=>`<span class="${j===mark?'mark':j<visible?'visible':''}">${j<visible?x:'·'}</span>`).join('')}</div>`;
// A single measurement feeds the diagram, comparison and unlock. Buttons
// choose a policy or an input, never a hidden "right" position.
function seats(demand,continuous,count=2){
 const queue=demand.map((n,i)=>({n,letter:String.fromCharCode(65+i)}));
 const live=Array(count).fill(null),rows=live.map(()=>'');
 if(!Number.isInteger(count)||count<1||!demand.every(x=>Number.isInteger(x)&&x>0&&x<100))throw Error('invalid queue');
 while(queue.length||live.some(Boolean)){
  if(continuous||!live.some(Boolean))for(let i=0;i<count;i++)if(!live[i])live[i]=queue.shift()||null;
  for(let i=0;i<count;i++){
   rows[i]+=live[i]?.letter||'·';
   if(live[i]&&!--live[i].n)live[i]=null
  }
 }
 return rows
}
function ferry(queue,hit){
 const compute=hit?30:160,waiting=hit?queue:0;
 return {compute,waiting,total:waiting+compute,optimal:Math.min(queue+30,160)}
}
const knobs={
 3:['每轮搬多少 GB',7,28,7,14,'保持算量不变。带宽翻倍后，如果只搬 7 GB，谁在等谁？'],
 4:['第三本笔记的长度',8,32,1,17,'跨过整页边界时，多一个词元会发生什么？'],
 5:['每秒平均来几单',2,8,1,5,'假设系统仍然稳定，来客越多，需要的座位越多吗？'],
 6:['第二位需要几轮',2,10,1,6,'第二位也很快时，每轮补位还能省几轮？'],
 7:['十人共用的讲义长度',600,1000,10,900,'讲义缩短后，九次命中还能省下八千枚吗？'],
 8:['参数个数（十亿）',20,100,5,70,'模型缩小时，几种精度都能装得下？'],
 9:['草稿长度',2,6,1,4,'草稿越长，一次核验就一定走得越远吗？'],
 10:['CPU 准备一次的时间（ms）',1,14,1,4,'当准备比执行慢，队伍最后在等谁？'],
 11:['改派给另一张卡的词元数',1,8,1,4,'多移两个，为什么反而变慢？'],
 12:['交接 KV 的大小（GB）',1,6,.5,3,'带宽不变，哪一刻拆分刚好失去优势？'],
 14:['甲每小时准时送达数',400,1000,25,500,'甲的准时率足够高时，你会改选它吗？']
};
const scenario=(i,x=knobs[i]?.[4])=>templates[i]?.map(v=>typeof v==='function'?v(x):v)??null;
const examples=templates.map((_,i)=>scenario(i));
const unavailable=(i,j,x)=>i===9&&j===1&&x<3;
function measure(i,j,x=knobs[i]?.[4]){
 if(!Number.isInteger(j)||j<0||j>=examples[i][2].length)throw RangeError('unknown policy');
 const input=examples[i][2][j],test=knobs[i];
 if(test&&(!Number.isFinite(x)||x<test[1]||x>test[2]||!Number.isInteger((x-test[1])/test[3])))throw RangeError('outside lab');
 if(unavailable(i,j,x))throw RangeError('no third draft token');
 const output=(value,goal,unit,draw,note='')=>({value,goal,unit,draw,note,controlled:!test||test[4]===x});
 const bar=rail;
 switch(i){
 case 0:{
  const a=input.split(' '),n=a.length;
  return output(n,n===2,'块',tiles(a,a.length),n===2?'这张词表合并成两块，铃响两声。换分词器，结果也可能变。':'四个汉字。按字计数足够预测铃声吗？')
 }
 case 1:{
  const n=5;
  return output(input,input+1===4,'格',tiles(['小猫','追','毛球','到','门口'],input,input-1),
   '站在第 '+input+' 格，能用前 '+input+' 格预测第 '+(input+1)+' 格。要预测某格，不能提前读到它。')
 }
 case 3:{
  const compute=j===1?1:2,read=x/(j===2?5.6:2.8),t=Math.max(read,compute);
  return output(t,t<=3,'ms',bar('计算需时',compute,10,'ms')+bar('搬运需时',read,10,'ms','rust'),
   x+' GB ÷ '+(j===2?5.6:2.8)+' TB/s。即使两者完全重叠，至少也要等较慢的那项。')
 }
 case 4:{
  const books=[7,9,x],used=books.reduce((a,b)=>a+b),allocated=books.reduce((n,v)=>n+Math.ceil(v/input)*input,0);
  return output(allocated-used,allocated-used<10,'格',bar('实际内容',used,96,'格')+bar('已分配',allocated,96,'格','rust'),
   '留空 '+(allocated-used)+' 格。三本分别占 '+books.map(v=>Math.ceil(v/input)).join('、')+' 页，每页 '+input+' 格。')
 }
 case 5:{
  const n=x*(2+input);
  return output(n,n===40,'单',bar('灶上',2*x,64,'单')+bar('等位',input*x,64,'单','rust'),
   '从取号到端走，平均有 '+x+' × (2 + '+input+') = '+n+' 单。只看灶上会漏掉排队。')
 }
 case 6:{
  const rows=seats([2,x,2,2],!!input),rounds=rows[0].length;
  return output(rounds,rounds<=6,'轮','<div class="seating">'+rows.map(row=>tiles([...row].map(q=>q==='·'?'空':q),rounds)).join('')+'</div>',
   '每行一个座位，每列一轮。共空了 '+(2*rounds-x-6)+' 个座位轮次。这里忽略调度和入场开销。')
 }
 case 7:{
  const total=10*(x+100),saved=input===1?9*x:0;
  return output(saved,saved>=8000,'词元',bar('需处理',total-saved,11000,'词元')+bar('省下',saved,11000,'词元','rust'),
   '第一份仍要计算。只有相同开头还留在缓存时，后九份才能各省 '+x+' 个词元。输出仍要生成。')
 }
 case 8:{
  const n=x*input/8;
  return output(n,n<=48,'GB',bar('权重',n,200,'GB')+bar('预算',48,200,'GB','rust'),
   x+' × '+input+' ÷ 8 = '+n+' GB。'+(n>48?'超出 '+(n-48):'还余 '+(48-n))+' GB。尚未计入量化比例因子、工作区和缓存。')
 }
 case 9:{
  const accepted=j===2?x:input,n=accepted+1;
  return output(n,accepted===2&&accepted<x,'词元',tiles(Array.from({length:x+1},(_,k)=>k===accepted?(k===x?'添':'换'):String(k+1)),n,accepted),
   '连续接受 '+accepted+' 枚。'+(accepted<x?'遇到第一处错误，替换一枚，剩余草稿丢弃。':'都对，再送一枚。')+'忽略提前结束。')
 }
 case 10:{
  const first=x+8,rest=3*(input?Math.max(x,8):x+8),t=first+rest;
  return output(t,t<=40,'ms',bar('首步',first,88,'ms')+bar('后续三步',rest,88,'ms'),
   '第一步先准备再执行。后面每步'+(input?'重叠，取两者较慢的一项。':'串行，两段相加。')+'在有数据依赖时不能这样提前做。')
 }
 case 11:{
  const a=10-(input?x:0),b=12-a,n=Math.max(a,b);
  return output(n,n<=6,'词元',bar('卡 A',a,12,'个')+bar('卡 B',b,12,'个','rust'),
   '等最忙的卡完成。假设还有显存放副本，未计入传输和复制开销。')
 }
 case 12:{
  const cost=input?1000*x/input:0,benefit=(input?80:0)-cost;
  return output(benefit,benefit>0,'ms',bar('省下',input?80:0,600,'ms')+bar('交接',cost,600,'ms','rust'),
   !input?'留在原实例，没有交接。':benefit===0?'交接正好用去 80 ms，拆分和原来一样快。':benefit>0?'净省 '+benefit+' ms。交接 '+x+' GB 用了 '+cost+' ms。':'反而多等 '+(-benefit)+' ms。传输还不能与计算重叠。')
 }
 case 13:{
  const {compute,waiting,total,optimal}=ferry(200,j===0);
  return output(total,total===optimal,'ms',bar('排队',waiting,240,'ms')+bar('处理',compute,240,'ms','rust'))
 }
 case 14:{
  const price=input?3:2,ok=input?900:x,cost=price*1000/ok;
  return output(cost,cost<=3.5,'美元',bar('准时',ok,1000,'封')+bar('迟到',1000-ok,1000,'封','rust'),
   '每千封达标成本 '+price+' ÷ '+(ok/1000)+' ≈ '+(+cost.toFixed(2))+' 美元。')
 }
 }
}
const text=r=>Number(r.value.toFixed(3)).toLocaleString('zh-CN',{maximumFractionDigits:3})+' '+r.unit;
const metric=['切成','可见','首词元','下界','留空','在店','完成用时','省下','权重','一次推进','总计','最忙的卡','净节省','总计','每千封达标'];
const reading=(i,r)=>r.draw+'<b>'+metric[i]+'　'+text(r)+'</b><p>'+r.note+'</p>';
function calculate(i,j){return reading(i,measure(i,j))}
// Two observations, same two candidate actions. The queue is supplied
// by the environment; the player never gets a button to shorten it.
function bridges(root,change){
 const delays=[200,40],done=new Set();let round=0;
 root.innerHTML=`<h3>选渡口 · 两封急件</h3><p>甲有前缀缓存，处理需 30 ms。乙没有缓存但不用排队，处理需 160 ms。每次都选更快的渡口。</p>
 <div class="river"></div><div class="knobs"><button data-cross="a">甲 · 有缓存</button><button data-cross="b">乙 · 空闲</button></div>
 <div class="sample-result" aria-live="polite"></div>`;
 const status=root.querySelector('.sample-result'),row=root.querySelector('.river');
 const options=[...root.querySelectorAll('[data-cross]')];
 const show=()=>{
  row.innerHTML='<strong>第 '+(round+1)+' 封　甲等 '+delays[round]+' ms，乙等 0 ms</strong>';
  status.textContent='等候和处理两段加起来，谁先抵达？';
  options.forEach(b=>{b.disabled=false;b.setAttribute('aria-pressed','false')})
 };
 for(const b of options)b.onclick=()=>{
  options.forEach(o=>o.setAttribute('aria-pressed',String(o===b)));
  const q=delays[round],a=ferry(q,true),r=ferry(q,b.dataset.cross==='a'),won=r.total===r.optimal;
  if(won)done.add(round);
  status.innerHTML=rail('甲 · 命中',a.total,240,'ms')+rail('乙 · 未命中',160,240,'ms','rust')+
   '<b>'+(won?'选对了。':'再试一次。')+q+' + 30 = '+a.total+' ms</b><p>甲的排队时间要少于 130 ms 才更快。两次处理耗时相同，变化的是排队时间。</p>';
  window.Sfx?.play(won?'shine':'pop',.34);
  if(won){
   options.forEach(o=>o.disabled=true);
   const next=document.createElement('button');next.className='btn alt';
   next.textContent=round?'再看两次选择':'再送一封';
   next.onclick=()=>{round=round?0:1;if(!round)done.clear();show();options[0].focus({preventScroll:true})};
   status.append(next)
  }
  change({...r,goal:done.size===2,controlled:true})
 };
 show();change({goal:false})
}
function explore(root,i,change){
 const [title,buttons,,setup,why]=examples[i],dial=knobs[i];
 root.innerHTML=`<h3>${title}</h3><p class="setup">${setup}</p><div class="knobs">${buttons.map((x,j)=>`<button data-sample="${j}">${x}</button>`).join('')}</div>
 <div class="sample-result" aria-live="polite"></div>
 ${dial?`<details class="vary"><summary>换个条件再试</summary><p>${dial[5]}</p>
 <label>${dial[0]}　<output>${dial[4]}</output><input type="range" min="${dial[1]}" max="${dial[2]}" step="${dial[3]}" value="${dial[4]}"></label>
 <button class="btn alt" data-default>恢复题设</button></details>`:''}
 <details><summary>看原理</summary><p class="reason">${why}</p></details>`;
 const options=root.querySelectorAll('[data-sample]'),slider=root.querySelector('.vary input');
 const result=root.querySelector('.sample-result');
 let chosen=0;
 function choose(j){
  const x=slider?slider.valueAsNumber:undefined;
  const [,labels,,given,reason]=scenario(i,x);
  if(unavailable(i,j,x))j=2; // The shorter draft now ends before the rejection.
  chosen=j;
  root.querySelector('.setup').textContent=given;
  root.querySelector('.reason').textContent=reason;
  options.forEach((b,index)=>{
   b.textContent=labels[index];
   b.disabled=unavailable(i,index,x);
   b.setAttribute('aria-pressed',index===j)
  });
  const r=measure(i,j,x),before=measure(i,0,x);
  const baseline=j?'<small class="vs">和「'+labels[0]+'」比较　'+text(before)+' → '+text(r)+'</small>':'';
  result.innerHTML=(r.controlled?'':'<small class="vs">自选条件 · 挑战守护时请恢复题设</small>')+reading(i,r)+baseline;
  if(slider)root.querySelector('output').value=String(x);
  change(r)
 }
 options.forEach(b=>b.onclick=()=>{
  const j=+b.dataset.sample;choose(j);
  if(i===0)window.Sfx?.count(root,root.querySelectorAll('.tiles span'),j===1);
  else if(i===8)window.Sfx?.play(j?'bell':'thud',.55,j?1.14:.8);
  else window.Sfx?.play('pop',.31,1.04+j*.11)
 });
 if(slider){
  slider.oninput=()=>choose(chosen);
  root.querySelector('[data-default]').onclick=()=>{slider.value=dial[4];choose(chosen)}
 }
 choose(0)
}
function schedule(slices,cached,slow){
 // 一个新请求与持续输出的旧请求共享单个 GPU。每块之后给旧请求一个解码时间片。
 const cpu=slow?180:20,tokens=cached?256:1024,blocks=Math.min(slices,tokens/128);
 const prefill=tokens/4,slot=20,step=prefill/blocks;
 return {cpu,tokens,blocks,prefill,step,slot,ttft:cpu+prefill+(blocks-1)*slot,gap:step+slot}
}
function simulator(root,change){
 root.innerHTML=`<h3>别让 Koko 报站时停太久</h3>
 <p>Michi 要先读完 1,024 个输入词元，才能回第一个词元。这一步叫预填充（Prefill）。Koko 已在逐个词元地报站，这一步叫解码（Decode）。两人共用一张 GPU。</p>
 <div class="pipe"><b>CPU <small>分词、调度</small></b><span>›</span><b>GPU <small>预填充 · 写 KV</small></b><span>›</span><b>GPU <small>解码 · 读写 KV</small></b></div>
 <div class="knobs" aria-label="预填充分块">${[1,2,4,8].map((n,i)=>`<button data-blocks="${n}" aria-pressed="${!i}">${i?n+' 块':'整段读'}</button>`).join('')}</div>
 <label><input type="checkbox" name="hit"> 命中相同前缀 · 复用 768 个词元</label>
 <label><input type="checkbox" name="slow"> CPU 忙碌 · 准备多花 160 ms</label>
 <div class="sim-result" aria-live="polite"></div>
 <details><summary>为什么这样算？</summary><p>这是简化的单卡轮转实验，时间由题设给出。CPU 负责把文字切成编号并排队，GPU 做矩阵运算。预填充时写入键值缓存（KV Cache），解码时读取已有记录、追加新记录。新请求准备期间，旧请求可以继续生成。GPU 开始读长文时刚好报完一个词元。每读 4 个输入词元用 1 ms，每块后让旧请求解码 20 ms。新请求在最后一块末尾产生首词元，之后才轮到旧请求。每块最少 128 个词元。</p><p>首词元延迟（Time to First Token，TTFT）为准备时间、读入时间和中间等待之和。两次相邻报站之间的时间叫逐词元间隔（Inter-Token Latency，ITL）。本例每次报站返回一个词元，最长间隔为一块读入时间加 20 ms。真实系统还受网络、排队、不同批次和硬件影响。缓存只跳过已命中的那部分工作。</p></details>`;
 let slices=1;
 function draw(){
  const {cpu,tokens,blocks,prefill,step,slot,ttft,gap}=schedule(slices,root.querySelector('[name=hit]').checked,root.querySelector('[name=slow]').checked);
  const slow=root.querySelector('[name=slow]').checked;
  if(blocks<slices)slices=blocks;
  root.querySelectorAll('button').forEach(b=>{b.disabled=+b.dataset.blocks>tokens/128;b.setAttribute('aria-pressed',+b.dataset.blocks===slices)});
  change({ttft,gap});
  const unit=(kind,t,label)=>`<i class="${kind}" style="flex:${t}" title="${label} ${t} ms"></i>`;
  root.querySelector('.sim-result').innerHTML=`<div class="timestrip" aria-hidden="true">${unit('cpu',cpu,'准备')}${Array.from({length:blocks},()=>unit('pre',step,'读入')+unit('dec',slot,'报站')).join('')}</div>
  <div class="legendline"><span>准备 ${cpu} ms</span><span>读入 ${tokens} 个 · ${blocks} 块</span><span>报站 ${slot} ms / 次</span></div>
  ${rail('首词元延迟',ttft,600,'ms')}${rail('报站间隔',gap,600,'ms','rust')}
  <b>${gap<=90&&ttft<=350?(slow?'两边都达标。缓存帮忙抵消了准备时间。':'两边都达标。试试让 CPU 忙起来。'):gap>90?'报站停顿太久。试着把长卷拆小。':'首词元太慢。检查准备时间、缓存和分块数。'}</b>
  <p>${cpu} + ${prefill} + ${blocks-1} × ${slot} = ${ttft} ms。每块读 ${step} ms，报站最多隔 ${gap} ms。</p><p>虚线处收到首词元。最后一次报站在它之后。${tokens===256?'只剩 256 个词元要读，每块至少 128 个，所以最多分两块。':''}</p>`
 }
 root.querySelectorAll('button').forEach(b=>b.onclick=()=>{window.Sfx?.play('pop',.31,1.15);slices=+b.dataset.blocks;root.querySelectorAll('button').forEach(t=>t.setAttribute('aria-pressed',t===b));draw()});
 root.onchange=draw;draw()
}
function mount(root,i,change=()=>{}){
 if(i===2)return simulator(root,r=>change({...r,goal:r.gap<=90&&r.ttft<=350,controlled:true}));
 if(i===13)return bridges(root,change);
 explore(root,i,change)
}
return {mount,schedule,calculate,examples,measure,seats,ferry,knobs,scenario}
})();
