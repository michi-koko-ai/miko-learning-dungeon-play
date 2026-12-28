/* The dungeon keeps the same progression keys. Identifiers refer to visible
   rooms (one-based) and to named entries in the research timeline. */
window.createTrail=({F,Study,esc,face,gearPic,has,earn,gain,toast,micro,mountMicro,readField,writeField,discovery})=>{
 const M=window.Inference,H=window.RESEARCH;
 const $=(s,el)=>el.querySelector(s), $$=(s,el)=>[...el.querySelectorAll(s)];
 const click=()=>window.Sfx?.play('pop',.25,1.16);
 const stages=['让回信出现','把信送得动','同时接待更多人','让计算少等一会','守住每一份承诺'];
 // Keep field panels mounted while players switch between prediction and experiment.
 const path=[
  ['Michi 给小店写了第一张点单纸。训练好的语言模型能接着已有文字往下写，使用模型的这一步叫推理（Inference）。',
   '「鲑鱼饭团」有四个字，铃铛一定响四次吗？',['一定，按字响','先看怎么切'],1,
   '铃铛每收到一个词元（Token）才响一下。词元是模型词表里的一块文字。我们的玩具词表有「鲑鱼」和「饭团」，能切成两块。',
   '切出编号后，模型查表得到一列列数字，叫向量（Vector）。同一份正文加上说话人的标记，送入模型的编号也会变。', [2,3,5],
   '下一枚要接在刚写出的字后面。要回「好／吃／！」，读完点单纸先得到「好」，再跑两遍。','子词分词'],
  ['有了词元编号，模型还得分清谁在追谁。注意力（Attention）让当前位置从能看见的其他位置取回线索。',
   '小猫｜追｜毛球。模型刚读到「追」，能用「毛球」来猜下一个词吗？',['能，纸上已经有了','不能，要挡住后面'],1,
   '在因果自注意力（Causal self-attention）里，「追」只能看前两格。查询 Q 是我要找什么，键 K 是线索，值 V 是可以拿走的内容。',
   '一个头（Head）独立打分，把可见位置的分数变成总和为 1 的权重，再按权重取回 V。多个头分别做这件事，把结果拼起来。',[3,2,4],
   '自注意力的 Q、K、V 来自同一串。翻译时，译文发出 Q 去原文找 K、V，这种跨两串读取叫交叉注意力（Cross-attention）。','Transformer'],
  ['上一层用前文预测下一枚。现在两只猫共用一张显卡，Michi 要读长信，Koko 正一句句报站。',
   '把整封长信一口气读完，谁最容易被耽搁？',['正在报站的 Koko','还没来的乘客'],0,
   '读已知输入叫预填充（Prefill），它给出第一枚。把新词元送回模型继续生成叫解码（Decode）。预填充占满显卡时，别人的解码得等。',
   'CPU 是准备材料的中央处理器，GPU 是做大量运算的图形处理器。KV 是各层记下的键和值。把读信拆成几次，中间就能插入报站。',[3,3,4],
   '首枚延迟 TTFT 从发出请求起算。之后的平均每枚耗时 TPOT 可能掩盖一次很长的间隔 ITL。离线看总量，在线还要数有多少封按时送到。','Sarathi-Serve'],
  ['有时连一封短信都写得慢。模型学到的数字叫权重（Weights）。它们存放在显卡的内存里，每次写字都需要取用。',
   '灶台算一轮要 2 毫秒，传菜窗运货要 5 毫秒。两边能同时做，升级哪边最有用？',['让灶台快一倍','让传菜窗快一倍'],1,
   '显存容量决定能放多少，带宽（Bandwidth）决定每秒能搬多少。搬运和计算完全重叠时，较慢的那项决定理想下界。',
   '1 字节有 8 位，1 GB 是十亿字节。70 亿个参数每个占 2 字节，就是 14 GB。把多份请求放在一起算，可能让同一批权重服务多个人。',[4,2,3],
   '单人解码可能在等权重。把更多请求合起来后，计算也可能变成瓶颈。显存还要给每个人的上下文留空间。','屋顶线模型'],
  ['权重能共用，每位客人的对话笔记却不同。还记得第二层的折扇吗？旧位置看不到新写的字。',
   '在原来的七格后追加一格，旧七格的键和值要重算吗？',['复用前七格','从头全算'],0,
   '模型与前文不变时，旧位置的结果不受后来词元影响。键值缓存（KV cache）把各层已有的 K 和 V 留下来，只补上新位置的 K 和 V。',
   '每个位置的字节数等于 2 × 层数 × 键值头数 × 每头维度 × 每个数的字节数。开头的 2 代表 K 和 V。分组查询时，多个查询头能共用键值头。',[2,4,3],
   '笔记占用随长度和人数增长。分页能减少预留的空位，但不会让一格里的 K 和 V 变小。按键值头数算空间，别误用查询头数。','分页注意力'],
  ['权重、对话笔记都装好了。推理引擎（Inference engine）负责载入模型、接收请求、安排计算和分配缓存。',
   '灶上同时煮着 10 碗，掌柜却说有 40 单没送完。另 30 单可能在哪？',['已经全部送完','门外还在排队'],1,
   '在途量是已到达但未完成的请求数。平均停留时间包括等待和实际处理。稳定时，平均在途量等于每秒到达数乘以平均停留秒数。',
   '自己在电脑上试可用 Ollama 或 llama.cpp。多人服务常用 vLLM、SGLang。兼容的 API 接口可以复用调用代码，答案仍由具体模型决定。',[1,4,3],
   '先分开记录加载、排队和处理。预热后固定同一批请求，只改一个条件再测。记得为键值缓存和运行占用留空间。','利特尔法则'],
  ['门外的顾客开始着急了。把多条请求放进同一轮计算叫批处理（Batching）。一条短回复占两站，一条长回复占六站。',
   '短途乘客第 2 站就下车了。显存足够，怎样让下一位早点出发？',['第 3 站就补位','等整班到终点'],0,
   '静态批次要等整批跑完才换人。连续批处理（Continuous batching）每轮重新安排座位，短请求完成就能补人。请求一样长时，未必有空位可补。',
   '补位还需要可用的缓存块。分页注意力（PagedAttention）借用虚拟内存分页的思路，逻辑上相邻的格子可以放在不同的物理块里。',[2,3,4],
   '短单完成后换上 C，接着换上 D，B 一直坐到第 6 轮。若旧缓存还被引用，座位空出来也未必立刻有足够空间。','Orca'],
  ['第五层复用的是一段对话里的过去。现在十位旅客的车票都印着同一份须知，可以跨请求再用一次吗？',
   '编号各不相同，调换顺序不改变含义。哪种票面更容易复用？',['编号放最前','共同须知放最前'],1,
   '前缀（Prefix）从第一枚开始连续匹配。同一模型、配置与允许共享的范围内，完全相同的开头可以复用旧的 K 和 V，省掉部分预填充。',
   '基数树（Radix tree）把共同开头放在一条树干，遇到不同编号才分叉。分叉后再出现同样的字，上下文也不同。',[2,3,4],
   '若只认完整的 16 格块，31 格相同只能复用前 16 格。还没命中的长段可以用第三层的分块办法，少打扰别人的回复。','RadixAttention'],
  ['复用相同的开头省去了重复的预填充，可船上仍装不下全部权重。量化（Quantization）把高精度的数映射到较少的离散刻度。',
   '一份 16 位的权重改用 4 位存储，先忽略刻度表，体积剩多少？',['四分之一','一半'],0,
   '每个数占原来的 4 ÷ 16。刻度稀了，回读时可能有误差。用一批代表性样本先校准，再用另一批题检查质量。',
   'GPTQ 尝试让尚未舍入的权重补偿误差，AWQ 参考激活值保护重要通道。若每组存一个刻度，组越小，刻度表越大。',[3,1,4],
   '低位权重可能省搬运，但要看硬件支持。最容易抄错的长编号要逐字验证。GGUF 是 llama.cpp 等工具可读取的模型文件格式。','AWQ'],
  ['第一层一次写一枚。Koko 想先替 Michi 猜几枚，再让大模型并行核验。这叫推测解码（Speculative decoding）。',
   '第三块板被拒绝。第四块是根据前三块搭的，还能直接留下吗？',['保留第四块','丢掉后面的草稿'],1,
   '前两块保留，第三块用校正结果替换，后面的猜测失去依据。全通过时可以再多采一枚。并行核验有机会减少串行轮数。',
   '精确采样接受率取 1 和「目标概率 ÷ 草稿概率」中较小的值。拒绝时还要按目标减草稿的正差归一化采样。接受率低或起草太慢都会抵消收益。',[3,2,4],
   '把起草和核验的总时间除以确认的词元数。EAGLE 能用目标模型的内部特征起草，多词元预测（MTP）也可利用额外预测模块，仍需验证。','投机解码'],
  ['每一轮都要有人递工单。算子（Operator）是矩阵乘法这类运算，内核（Kernel）是显卡实际执行的程序。',
   '下一张工单不依赖当前结果，要等 GPU 干完才写吗？',['现在就写','等齿轮停转再写'],0,
   '重叠调度（Overlap scheduling）让 CPU 趁 GPU 忙着计算时准备下一步。只有互相独立的工作能提前。',
   '在时间线上找空隙。若反复提交相同形状的短操作，可以用 CUDA 图（CUDA Graphs）记录依赖再重放。若时间花在显存读写，FlashAttention 用分块减少搬运。',[2,3,4],
   '先量再改。每步 4 ms 准备里若只有 3 ms 能提前，第一步后每轮仍多等 1 ms。重放图也不能消除真正的数据依赖。','CUDA Graphs'],
  ['一张卡放不下，可以把同一层切开（张量并行 TP），按层接力（流水线并行 PP）。放得下但人多，可以复制模型（数据并行 DP）。',
   '12 份任务里 10 份选中专家甲。怎样减轻甲的负担又不换错专家？',['把几份改给乙','复制同样的甲'],1,
   '混合专家（MoE）模型让每个词元只用少数专家。在另一张卡放相同权重的甲，可以分担任务，保持原来的选择。',
   '实际用到的参数叫激活参数。没有被这一枚选中的专家也要存放。B 表示十亿，671B 权重按每个 8 位存放，净额约 671 GB。',[2,3,4],
   '两卡各处理 6 个任务时，先等最慢的那张，再加上不能重叠的通信。多卡反而更慢时，检查跨机互连和任务是否分得均匀。','DeepSeek-V3'],
  ['第三层让长信分段读。另一种方案是让两组设备分别负责预填充和解码，也叫 PD 分离（Prefill–Decode Disaggregation）。',
   '两张桌子可以少等 80 ms，但笔记要送 300 ms，值得拆开吗？',['先用同一张桌子','直接拆开'],0,
   '读信和续写可以各自扩容，但续写那桌需要读信生成的 KV。交接时间约等于缓存体积除以有效带宽。只有未被其他计算遮住的部分才增加总时长。',
   '每秒比特（Gb/s）除以 8 才是每秒字节（GB/s）。1 秒是 1,000 毫秒。短提示、小流量下，独立部署的收益可能抵不过搬运。',[3,2,4],
   '先比较交接与重算，再决定位置。旧会话若搬回比重算快，可以分层存在主机内存或磁盘，沿用第五层的笔记。','DistServe'],
  ['第八层的共同前缀只在部分副本上。路由器（Router）得决定让哪个模型副本接信。',
   '甲命中但要等 200 ms 再算 30 ms，乙不排队要算 160 ms。谁先回信？',['甲先回','乙先回'],1,
   '先加排队和处理时间。只追缓存命中会把热门副本挤满。只轮流派发又可能丢掉会话开头的复用机会。',
   '冷启动（Cold start）还要下载、载入和预热。要结合排队时长、首枚延迟、KV 占用等信号提前扩容。',[3,2,4],
   '缓存命中给甲省了 130 ms 计算。若乙也排队，甲多等的时间小于 130 ms 就仍然值得去。','Preble'],
  ['小店今晚接到最后一批订单。你替两只猫决定用哪套服务，先约定什么算送到，才知道钱花得值不值。',
   '两张卡都送出 1,000 封。只看租金就能挑出更划算的那张吗？',['还要数按时且合格的信','直接选租金低的'],0,
   '本店约定的服务等级目标（SLO）要求首枚、续写和质量同时过关。每秒合格请求数叫达标吞吐（Goodput）。每千封达标成本等于总费用除以达标数，再乘 1,000。',
   '把每封信分别打勾。若首枚通过 90 封，续写通过 85 封，至少通过一项的有 95 封，那么两项同时通过的是 90 + 85 − 95 封。',[3,2,4],
   '先定任务和时限，再回放相同流量。看输出质量、等待、每千封达标成本。每百万词元便宜，也可能有人收不到准时的回复。','MLPerf · Llama 2']
 ];


 const hint=(f,n)=>[path[f.i][1],'帮 Koko 做实验 · 赢守护',f.i===14?'接下最后一单':'回到现场 · '+path[f.i][8]][n];
 const journey=[
  ['分词','Tokenization','先把「鲑鱼饭团」切成「鲑鱼」「饭团」，再查出两个编号。这里先省去说话人的标记。'],
  ['读信','Prefill','把整张纸条一起送进模型。每个位置只读到自己这里，最后一个位置给出下一枚的候选。假设选中了「好」。'],
  ['接写','Decode','把「好」接在原文后面，模型再选「吃」。把「吃」接回去，接着选「！」。在本例的三枚上限停下。'],
  ['送达','Delivery','把输出编号还原成「好吃！」。可以边写边送，记下等第一枚和等下一枚分别用了多久。']
 ];
 const pin=[0,1,1,2,2,1,2,1,2,2,2,2,1,1,3];
 function routeBar(i){
  return `<div class="trail-track"><div aria-label="饭团订单的推理流程">${journey.map(([name],j)=>`<button aria-pressed="${pin[i]===j}">${name}</button>`).join('<span aria-hidden="true">→</span>')}</div>
   <small role="status">跟着一张点单纸走 · 点任意一步看例子</small></div>`
 }
 function bindTrack(el){
  const track=$('.trail-track',el),opts=$$('button',track);
  opts.forEach((b,j)=>b.onclick=()=>{
   click();opts.forEach(x=>x.setAttribute('aria-pressed',x===b));
   $('small',track).textContent=journey[j][1]+'　'+journey[j][2]
  })
 }
 function prepare(el,i){bindTrack(el);Study.attachStone(el,i)}
 // Nudge the learner to change a variable and inspect what it does, rather
 // than treating a visit to the diagram as evidence of understanding.
 const investigate=[
  '先合并「鲑鱼」，再合并「饭团」。还剩几枚词元？',
  '选中「追」，把因果换成双向。看哪一格原先被挡住了。',
  '把整段改成四块。首字和报站间隔往同一个方向变吗？',
  '分别把算力和带宽翻倍。哪次更快？瓶颈换了吗？',
  '送入第八格，再多送一格。旧的键和值要重算吗？',
  '比较第一次启动和服务就绪。哪段准备时间可以省掉？',
  '换成逐轮补位。哪位乘客先用上了刚空出的座位？',
  '让第二枚和第四枚分别出现分叉。哪次能复用更多？',
  '把权重从 0.53 调到 1.4，留意离散刻度和舍入误差。',
  '同一份草稿换一个随机数，还会作出同一个决定吗？',
  '让 CPU 提前准备。GPU 空等的时间去了哪里？',
  '复制热门专家，观察最忙的一张卡。总工作量怎样变？',
  '加快链路。交接 KV 何时不再抵消全部收益？',
  '调低甲的排队时间。先找平手点，再看谁更快。',
  '分别拖慢排队和续写。哪一项服务约定被打破了？'
 ];
 function wideView(el,i,n,changed,mark=null,onRoom){
  // The same interactive model as the full lesson, with no navigation away from the game.
  const k=path[i][6][n]-1;
  const room=Number.isInteger(mark?.room)&&window.LESSONS[i].rooms[mark.room]?mark.room:k;
  el.innerHTML=`<div class="trail-local"><small>点房间切换部件，改动图中条件看结果。</small>${Study.stone(i,n,room)}</div>
   <details class="macro"><summary>放回整条推理流程</summary>${routeBar(i)}
   <div class="ix trace-map">${Study.architecture(i,k)}</div></details>`;
  bindTrack(el);Study.attachStone(el,i,changed,mark?.settings,onRoom);
  const local=$('.trail-local',el);
  function point(){
   const tip=$('.ix-room .ix-example small',local);
   if(!tip||n!==0||!$('.ix-circuit [data-room="'+k+'"][aria-pressed=true]',local))return;
   tip.textContent=investigate[i];tip.className='working-question';
   // Keep the controls next to the task. Leave the full worked example
   // just below the live observation for readers who want the arithmetic.
   const card=tip.parentElement,example=$('p',card);
   card.classList.add('observe-card');
   if(i===0)card.classList.add('merge-card');
   card.append(example)
  }
  point();
  for(const b of $$('.ix-circuit button',local))if(+b.dataset.room===k)b.addEventListener('click',point);
  const map=$('.trace-map',el),rooms=$('.trail-local',el);
  const links=$$('svg a',map);
  for(const l of links){
   const [,floor,room]=l.getAttribute('href').match(/#lens-f(\d+)-(\d+)/);
   l.onclick=e=>{
    e.preventDefault();click();const page=+floor-1;
    links.forEach(x=>x.removeAttribute('aria-current'));l.setAttribute('aria-current','step');
    rooms.innerHTML=`<button class="trail-jump">回到本层路线</button><small>第 ${floor} 层　·　${esc(F[page].n)}</small>${Study.stone(page,0,+room-1)}${page===i?'':Study.refs(page,true)}`;
    Study.attachStone(rooms,page);$('.trail-jump',rooms).onclick=()=>{
     onRoom?.(k,{});wideView(el,i,n,changed,null,onRoom)
    };
    $('.macro',el).open=false;
    $('.ix-room h2',rooms).focus({preventScroll:true});rooms.scrollIntoView({block:'nearest'})
   }
  }
 }
 // The painting sets up the problem. The first stone still owns the prediction.
 const invitations=[
  ['饭团店的铃铛','Michi 写下「鲑鱼饭团」。如果 AI 每读一小块字，铃铛就响一下，你觉得会听到几声？','词元与自回归'],
  ['谁在追毛球？','Koko 把「小猫追毛球」写在三张纸上。读到「追」时，哪几张能帮模型猜下一个词？','Transformer 与注意力'],
  ['读长信，还是先报站？','Michi 正在读一大卷信。要是两只猫共用一张显卡，Koko 能不能按时报出下一站？','预填充与解码'],
  ['锅已经热了，菜呢？','大厨两毫秒炒一盘，传菜口五毫秒送一盘。加一口锅和拓宽窗口，哪种能让下一轮客人少等？','显卡、显存与带宽'],
  ['书读到第八页','Koko 要把整本书重读一遍才肯接着写。帮它挑出下一轮还用得上的笔记。','键值缓存'],
  ['第一位客人等了好久','狸猫排起长队。第一封回信特别慢，是开店准备花了时间，还是每个字都写得慢？','第一次部署'],
  ['饭团列车还有空座','有人只坐一站，有人要坐到底。中途空出的位子，怎样才能马上留给下一位？','连续批处理与分页注意力'],
  ['两条小船，共用一段水路','两封信开头完全一样。如果从中间一个字开始分岔，哪些计算还能沿用？','前缀复用与调度'],
  ['还差一点就能合上了','行囊装不下所有权重。把数字改用更少的刻度记，能轻多少？又会丢掉什么？','量化'],
  ['小狐狸先探路','让跑得快的小狐狸一口气试四块木板。第三块要是松了，后面的脚印还算数吗？','推测解码'],
  ['停转的齿轮','Koko 搬来了更快的齿轮，水车却还在等。找出是谁在等谁，再决定要换哪一件。','算子与处理器开销'],
  ['狐狸分身，向哪边走？','今天有八位专家值班。每枚词元只找两位帮忙，剩下的六位还占地方吗？','并行与混合专家'],
  ['月兔的急件','把读信和接写分派给河两岸，能各自快些。可是把一叠笔记送过河，又要多久？','预填充与解码分离'],
  ['鲤鱼认得上次的路','一条水路记得你，却排着长队。换条空路从头读，什么时候反而更快？','集群路由与伸缩'],
  ['点亮最后一盏灯','两队同时送信，一队报价低，一队很少迟到。急件和慢件都要送，怎样才算真的划算？','生产系统设计']
 ];
 function banner(i,loading='eager'){
  const group=1+Math.floor(i/3);
  const src=window.mikoImg?.['chapter-'+group]||['img','chapter-'+group+'.webp'].join('/');
  return `<img class="story-scene" loading="${loading}" src="${src}" alt="${esc(invitations[i][0])}" width="1254" height="403" style="object-position:50% ${[.7,50,99.3][i%3]}%">`
 }
 function entry(i){
  const f=F[i],group=Math.floor(i/3);
  return `<section class="ix mission">
   <div class="mission-head"><div><small>${esc(window.CHAPTERS[group].n)}　·　第 ${i+1} / 15 层</small><h1>${esc(f.n)}</h1></div>
    <div class="mission-reward">${gearPic(i)}<span>${has(f.id+'.trial')?'已装备':'本层装备'}<b>${esc(f.gear.n)}</b></span></div></div>
   ${banner(i)}
   <div class="mission-story"><div><h2>${esc(invitations[i][0])}</h2><p>${esc(invitations[i][1])}</p></div>
   <button class="btn" data-explore>跟双猫出发 <span aria-hidden="true">→</span></button></div>
   ${discovery?.().spotlight(f)||''}
   <div class="mission-track"><div><small>${stages[group]}　/　${esc(invitations[i][2])}</small><b lang="en">${esc(f.e)}</b></div>${routeBar(i)}</div>
   <details><summary>预习本层的互动图</summary>${Study.stone(i,0,0)}</details></section>`
 }
 const receipt=f=>`<div class="trail-ticket">${face('michi','happy')}<strong>${['预测','守护','时光印记','派送'].filter((_,j)=>has(f.id+'.'+['predict','insight','chronicle','dispatch'][j])).map(x=>'✦ '+x).join('　')}</strong><p>${esc(path[f.i][7])}</p>
  ${f.i<14?`<small>下一层　${esc(path[f.i+1][1])}</small>`:`<small>一路收集了 ${F.filter(x=>has(x.id+'.insight')).length} 枚守护。现在可以回到任意一层，用随身图重做实验。</small>`}</div>`;
 const recall=i=>`<details class="field-recall"><summary>想一想 · 看 Koko 的笔记</summary>${face('koko','thinking')}${[4,5,7].map(k=>'<p>'+esc(path[i][k])+'</p>').join('')}</details>`;
 function reward(f,k){
  const g=earn(f.id+'.'+k);if(g)toast(gain(g));return g
 }
 function predict(el,f,previous,onChoice){
  const i=f.i,p=path[i];
  el.innerHTML=`<div class="trail-call">${face('michi')}<span>${esc(p[0])}</span></div><h2>${esc(p[1])}</h2>
   <div class="trail-options">${p[2].map(x=>`<button aria-pressed="false">${esc(x)}</button>`).join('')}</div>
   <div class="trail-result" aria-live="polite">第一次猜就有经验，选错也能再试。</div>`;
  const options=$$('button',el);
  function display(k){
   const btn=options[k];
   options.forEach(x=>{x.setAttribute('aria-pressed',btn===x);x.classList.toggle('retry',btn===x&&k!==p[3])});
   $('.trail-result',el).innerHTML=`<b>${k===p[3]?'猜对了！':('再想一步。'+(i?'这里要选「'+esc(p[2][p[3]])+'」。':'这份词表里只响两声。'))}</b><p>${esc(p[4])}</p>
     <div class="trail-call">${face('koko',k===p[3]?'happy':'thinking')}<span>${esc(p[5])}</span></div>`;
  }
  if(options[previous])display(previous);
  options.forEach((btn,k)=>btn.onclick=()=>{
   display(k);click();reward(f,'predict');onChoice(k);
   window.Sfx?.meow('koko',k===p[3]?'success':'retry',{level:.54});
   $('.trail-result',el).scrollIntoView({block:'nearest',behavior:'instant'})
  })
 }
 // A short route through the archive. Related work can belong to an earlier or later floor.
 const linked=[
  ['Transformer','GPT-3'],['翻译对齐 · Attention','旋转位置编码 · RoPE','DeepSeek-V4 · 混合注意力'],
  ['Orca','SARATHI','DistServe'],['FlashAttention','FlashAttention-4'],['多查询注意力 · MQA','分组查询注意力 · GQA','DeepSeek-V2 · MLA','DemandKV'],
  ['Orca','Sarathi-Serve'],['SARATHI','Sarathi-Serve'],['分页注意力','Preble','Mooncake'],
  ['GPTQ','TurboQuant'],['EAGLE-3','DFlash','SPEED-Bench'],['FlashAttention','FlashAttention-3','FlashAttention-4'],
  ['Megatron-LM','DeepSpeed Inference'],['SARATHI','Mooncake'],['Orca','RadixAttention','Mooncake'],
  ['利特尔法则','SPEED-Bench','MLPerf Inference v6.1']
 ];
 function chronicle(el,f){
  const i=f.i,base=path[i][8],route=H.filter(x=>x.title===base||linked[i].includes(x.title));
  const origin=route.find(e=>e.title===base);
  const [q,yes,no,why]=Inquiry.field[i];
  const variants=Math.random()<.5?[yes,no]:[no,yes];
  const unlocked=()=>has(f.id+'.evidence');
  el.innerHTML=`<h3>${esc(Inquiry.titles[i])}</h3>
   <p class="note">${esc(base)} 已展开。点亮下方另一个年份，比较两项工作的目标。</p>
   <div class="trail-years"></div><article aria-live="polite"></article>
   <section class="cross-check" ${unlocked()?'':'hidden'}><small>换个场景 · 拿时光印记</small>
    <h3>${esc(q)}</h3>
    <div class="trail-options">${variants.map(x=>`<button aria-pressed="false">${esc(x)}</button>`).join('')}</div>
    <div class="response" role="status">${unlocked()?'已经完成，可以再练一次。':''}</div>
   </section>
   <details class="trail-all"><summary>探索全部 ${H.length} 个节点</summary><div class="trail-options"></div></details>`;
  const task=$('.cross-check',el);
  const answer=$$('button',task);
  answer.forEach((b,j)=>b.onclick=()=>{
   const ok=variants[j]===yes;
   answer.forEach(x=>{x.setAttribute('aria-pressed',x===b);x.classList.toggle('retry',x===b&&!ok)});
   if(ok){
    reward(f,'evidence');
    if(!has(f.id+'.chronicle'))earn(f.id+'.chronicle');
    answer.forEach(x=>x.disabled=true)
   }
   $('.response',task).innerHTML=`<b>${ok?'✦ 时光印记已收好':'这个推断还需再想一想'}</b><p>${esc(why)}</p>`;
   window.Sfx?.meow('koko',ok?'find':'retry',{level:.57});click()
  });
  const view=(e,detail)=>`<section class="time-card">
    <b>${e.year}　${esc(e.title)}</b>
    <div class="trail-change"><span>${esc(e.from)}</span><b>→</b><span>${esc(e.to)}</span></div>
    ${detail?`<p>${esc(e.why)}</p><p><b>怎样验证　</b>${esc(e.test)}</p>`:''}
    <a href="${esc(e.source)}" target="_blank" rel="noopener noreferrer">${esc(e.paper)}</a>
   </section>`;
  const show=(event,tapped)=>{
   const box=$('article',el),pair=event!==origin&&route.includes(event);
   $$('[data-event]',el).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.event===H.indexOf(event)));
   if(tapped)click();
   if(tapped&&pair)task.hidden=false;
   box.innerHTML=pair?
    [origin,event].sort((a,b)=>a.year-b.year).map(e=>view(e,e===event)).join(''):
    view(event,true)
  };
  for(const [set,root] of [[route,'.trail-years'],[H,'.trail-all .trail-options']]){
   const host=$(root,el);
   host.innerHTML=set.map(x=>`<button data-event="${H.indexOf(x)}" ${x===origin?'data-origin':''}><b>${x.year}</b><span>${esc(x.title)}</span></button>`).join('');
   $$('button',host).forEach((b,j)=>b.onclick=()=>{
    show(set[j],true);
    if(set===H){$('.trail-all',el).open=false;$('article',el).scrollIntoView({block:'nearest'})}
   })
  }
  show(origin,false)
 }
 const vendors=[['甲',2,[170,200,225,260,295,325,360,380,410,440]],['乙',3,[180,190,200,210,230,240,250,260,280,330]]];
 function quotes(limit){
  return vendors.map(([name,rent,times])=>{
   const good=times.filter(x=>x<=limit).length*100;
   return {name,rent,times,good,unit:rent*1000/good}
  })
 }
 function dispatch(el,f){
  el.innerHTML=`<h2>最后一单 · 给小店选一台机器</h2>
   <p>模拟重放同一千封信。质量和续写速度都合格，只改首枚时限。哪个方案每千封达标信花得更少？</p>
   <div class="trail-options"><button>急送 · 300 ms</button><button>慢递 · 450 ms</button></div>
   <div class="trail-quotes"></div><div role="status"></div>`;
  const solved=new Set(),modes=$$('button',el);
  function draw(limit){
   modes.forEach((b,j)=>b.setAttribute('aria-pressed',limit===[300,450][j]));
   const rows=quotes(limit),result=$('[role=status]',el);
   $('.trail-quotes',el).innerHTML=rows.map(x=>`<button>选${x.name} · $${x.rent}<span class="trace">${x.times.map(t=>`<i class="${t<=limit?'on':''}"></i>`).join('')}</span><small>${x.good} 封达标</small></button>`).join('');
   result.textContent='每格代表 100 封。分别试试急送和慢递，找到两种最优方案。';
   $$('.trail-quotes button',el).forEach((b,k)=>b.onclick=()=>{
    const best=rows[0].unit<rows[1].unit?0:1,ok=k===best;
    if(ok){
     solved.add(limit);
     const mode=modes[limit===300?0:1];
     if(!mode.classList.contains('delivered'))mode.textContent+=' ✓';
     mode.classList.add('delivered')
    }
    b.classList.toggle('retry',!ok);
    click();
    if(solved.size===2&&reward(f,'dispatch'))window.Sfx?.duet('koko','win');
    else window.Sfx?.meow('michi',ok?'success':'retry',{level:.54});
    result.innerHTML=`<b>${ok?'送达！':'再算一遍，别把迟到的也算进分母。'}</b><p>${rows.map(r=>r.name+' $'+r.rent+' ÷ '+r.good+' × 1,000 ≈ $'+r.unit.toFixed(2)).join('。')}。${limit===300?'多付一美元能多送 400 封达标信。':'都能达标，租金更低的甲胜出。'}</p>${solved.size===2?'✦ 派送完成！目标变了，最佳选择也变了。':ok?'再换一个时限试试。':''}`
   })
  }
  modes.forEach((b,j)=>b.onclick=()=>draw([300,450][j]));draw(300)
 }
 function benchmark(el,i){
  const host=document.createElement('details');
  host.className='trail-bench';
  host.innerHTML=`<summary>进阶 · 用同一批 40 封信做压测</summary>
   <p>每 5 封里有一封长信。模拟单机按到达顺序逐封处理。只改每秒来信数，看排队会怎样影响首枚等待。</p>
   <div class="trail-options">${[1,2,4,8].map(n=>'<button>'+n+' 封/秒</button>').join('')}</div>
   <div class="traffic" aria-live="polite"></div>
   <small>每格一封，绿色达标。首枚 ≤ 350 毫秒，之后平均每枚 ≤ 25 毫秒。P95 是排好序的第 38 封。模拟中全部通过质量检查，未开启合批，结果不代表实测。</small>`;
  const opts=$$('button',host);
  function setRate(k){
   opts.forEach((b,j)=>b.setAttribute('aria-pressed',k===j));
   const rate=[1,2,4,8][k],rows=i<7?[0]:[0,1];
   $('.traffic',host).innerHTML=rows.map(policy=>{
    const logs=M.replay(rate,policy),last=logs.at(-1),r=M.summarize(logs,(last.start+last.last)/1000,2,350,25);
    return `<b>${policy?'第六封起复用 75% 前缀':'从头读信'} · ${r.pass}/40 达标</b>
     <div class="trace">${r.rows.map(x=>`<i class="${x.pass?'on':''}"></i>`).join('')}</div>
     <p>首枚 P95　${Math.round(r.p95)} ms　·　达标吞吐 ${r.good.toFixed(2)} 封/秒</p>`
   }).join('')+`<p>${k<2?'间隔长，许多信到达时机器已经空闲。':k===3?'每 125 毫秒就来一封。仅写完 16 枚输出中的后 15 枚就要 300 毫秒，后面的信只好排队。再看每秒 4 封会怎样。':'每 250 毫秒来一封。读长信占住机器，连下一封短消息也要等。把到达率往回拨一档，比较达标数。'}</p>`
  }
  opts.forEach((b,j)=>b.onclick=()=>{click();setRate(j)});setRate(2);el.append(host)
 }
 function mount(page,f,n,inspect=false){
  const {bd,ft}=page,i=f.i,p=path[i],final=i===14;
  const saved=readField?.(f.id);
  const expected=!has(f.id+'.s0')?0:!has(f.id+'.s1')?1:has(f.id+'.trial')&&!has(f.id+'.s2')?2:-1;
  const active=!inspect&&n===expected;
  const mark=active&&saved?.stone===n?{...saved}:{stone:n,guess:saved?.guess};
  const taskPane=n===0&&has(f.id+'.predict')?1:[0,2,3][n];
  const initial=inspect?1:mark.open?mark.pane??taskPane:taskPane;
  function remember(next){
   if(active){Object.assign(mark,next);writeField?.(f.id,mark)}
  }
  const titles=['先猜','拆图','实验',final?'派送':'年表','词典'];
  bd.classList.add('field-live');
  bd.innerHTML=`<div class="field-tabs" role="group" aria-label="本层随身图">${titles.map((x,j)=>`<button data-tab="${j}">${x}</button>`).join('')}</div>
   ${titles.map(()=>'<section hidden></section>').join('')}${Study.refs(i,true)}`;
  // Keep the native close button beside the five tabs while reading an
  // experiment or a long reference list. Reuse the sheet's focus handler.
  const close=$('.hd .ib',page.w);
  close.setAttribute('aria-label','关上随身图，回到迷宫');
  $('.field-tabs',bd).append(close);
  const panes=[...bd.children].filter(c=>c.tagName==='SECTION'),tabs=$$('[data-tab]',bd);
  const finish=$('button.btn',ft);
  const note=document.createElement('small'),action=document.createElement('button');
  action.className='trail-skip';action.hidden=true;
  if(!inspect)ft.prepend(note);
  ft.prepend(action);
  let checkpoint=has(f.id+'.insight')?'earned':'play',selected=initial;
  const done=k=>has(f.id+'.'+k);
  const focusRoom=p[6][0]-1,comparison=Inquiry.compare(i,mark.seen);
  function changedRoom(room,settings){remember({room,settings:{...settings}})}
  function changed(room,settings){
   if(n===0&&room===focusRoom&&done('predict')&&!done('picture')&&comparison.observe(settings))reward(f,'picture');
   remember({room,settings:{...settings},seen:comparison.observed})
  }
  function focusOn(selector,j){
   if(selected!==j)visit(j);
   const spot=$(selector,panes[j]);
   if(!spot)return;
   if(selector==='.ix-atoms'||selector==='.ix-matrix'||selector==='.ix-out'){
    spot.scrollIntoView({block:'nearest',behavior:'instant'});
    return
   }
   spot.scrollIntoView({block:selector==='.ix-example'?'start':'center',behavior:'instant'});
   const b=spot.matches('button')?spot:$('button:not(:disabled):not([aria-pressed=true])',spot);
   b?.focus({preventScroll:true})
  }
  function update(j){
   selected=j;
   const ready=done('s'+n)||[
    done('predict')&&done('picture'),done('insight'),done(final?'dispatch':'evidence')
   ][n];
   if(finish)finish.hidden=!inspect&&!ready;
   action.hidden=ready;
   if(inspect){
    action.hidden=j!==2||checkpoint!=='ready';
    action.textContent='去拿守护';
    action.onclick=()=>focusOn('.testit',2);
    return
   }
   const suggest=(text,label,run)=>{
    note.textContent=text;action.textContent=label;action.onclick=run;
    action.disabled=false
   };
   for(const old of $$('.next-change',bd))old.classList.remove('next-change');
   if(ready){
    note.textContent=done('s'+n)?'这块石碑已点亮':['✦ '+comparison.summary,'✦ 守护到手',final?'✦ 两种派送完成':'✦ 时光印记到手'][n];
    return
   }
   if(n===0){
    if(!done('predict')){
     suggest('先选一个，不扣心','看看问题',()=>focusOn('.trail-options',0));
     if(!j){action.hidden=true;note.textContent='选错也没关系，稍后可以改主意。'}
    }else if(j!==1)suggest('带着猜想做对照','动手验证',()=>{visit(1);focusOn('.ix-example',1)});
    else{
     const here=panes[1];
     const local=$('.trail-local',here);
     const target=local&&!$('.trail-jump',local)&&$('.ix-circuit [data-room="'+focusRoom+'"][aria-pressed=true]',local);
     if(!target){
      suggest('回到刚才的问题','回到图解',()=>{
       remember({room:focusRoom,settings:{}});wideView(here,i,n,changed,mark,changedRoom);update(1);focusOn('.ix-example',1)
      });
      return
     }
     const row=i===1&&!$('.ix-demo [data-query="1"][aria-pressed=true]',local);
     const selector=row?'[data-query="1"]':'[data-'+comparison.key+'="'+comparison.next+'"]';
     const button=$('.ix-demo '+selector,local);
     if(!button){
      suggest('重新查看对照','回到图解',()=>{remember({room:focusRoom,settings:{}});wideView(here,i,n,changed,mark,changedRoom);update(1);focusOn('.ix-example',1)});
      return
     }
     button.classList.add('next-change');
     const hint=i===0?(comparison.next===1?'先合并「鲑鱼」，看还剩多少枚':'再合并「饭团」'):
      row?'选中句子中间那一行':comparison.remaining>1?'两个条件分别试一次':'留意变化的地方';
     suggest(hint,row?'看「追」这行':comparison.label,()=>{
      button.click();
      focusOn(i===0?'.ix-atoms':i===1?'.ix-matrix':'.ix-out',1)
     })
    }
   }else if(n===1){
    if(checkpoint==='ready')suggest('目标达成，再选一次','去拿守护',()=>focusOn('.testit',2));
    else suggest('完成目标再作判断','找到实验',()=>focusOn('.workbench .knobs',2))
   }else if(final){
    const pending=$('.dispatch .trail-options button:not(.delivered)',panes[3]);
    suggest('急送和慢递各试一次','查看订单',()=>{
     if(pending&&!pending.classList.contains('delivered'))pending.click();
     focusOn('.dispatch .trail-quotes',3)
    })
   }else if($('.cross-check',panes[3])?.hidden===false){
    suggest('把原理用在新场景','试试新问题',()=>focusOn('.cross-check',3))
   }else{
    suggest('对照两项工作','看另一个节点',()=>{
     if(selected!==3)visit(3);
     $('.trail-years button:not([data-origin])',panes[3])?.click();
     focusOn('article',3)
    })
   }
  }
  function visit(j){
   remember({pane:j,open:true});
   update(j);
   tabs.forEach((b,k)=>b.setAttribute('aria-pressed',k===j));
   panes.forEach((x,k)=>x.hidden=k!==j);
   const el=panes[j];page.w.firstChild.scrollTop=0;window.Sfx?.cancel();
   if(el.childElementCount)return;
   if(j===0){
    predict(el,f,mark.guess,k=>remember({guess:k}));
    discovery?.().attach(page,el,f)
   }
   if(j===1){
    wideView(el,i,n,changed,mark,changedRoom);update(j)
   }
   if(j===2){
    el.innerHTML=micro(f)+`<details><summary>为什么这样做？</summary><p>${esc(p[5])}</p><p>${esc(p[7])}</p></details>`+Study.protocol(i);
    mountMicro($('.micro',el),f,state=>{checkpoint=state;update(selected)});
    if([2,5,7,13,14].includes(i))benchmark(el,i)
   }
   if(j===3){
    el.innerHTML=`${final?'<div class="dispatch"></div>':''}<div class="trail-call">${face('koko')}<span>${esc(p[7])}</span></div><div class="archive"></div>`;
    if(final)dispatch($('.dispatch',el),f);
    chronicle($('.archive',el),f)
   }
   if(j===4){
    el.innerHTML=Study.glossary(i)+f.stele.map(s=>`<details><summary>${esc(s.t)}</summary><p>${esc(s.b)}</p>${s.code?`<pre>${esc(s.code)}</pre>`:''}</details>`).join('');
    if($('details',el))$('details',el).open=true
   }
  }
  tabs.forEach((b,j)=>b.onclick=()=>{visit(j);click()});visit(initial);
  if(initial===1&&mark.settings)requestAnimationFrame(()=>{
   if(selected!==1||!page.w.isConnected)return;
   const result=$('.ix-demo '+(i===0?'.ix-atoms':i===1?'.ix-matrix':'.ix-out'),panes[1]);
   result?.scrollIntoView({block:'center',behavior:'instant'})
  });
  // Closing a panel deliberately returns to the field. A browser refresh
  // while it is open restores its last tab with no synthetic clicks.
  page.w.addEventListener('click',e=>{
   if(e.target===page.w||e.target.closest('.field-tabs .ib'))remember({open:false})
  },true);
  page.w.addEventListener('keydown',e=>{if(e.key==='Escape')remember({open:false})});
  bd.addEventListener('click',()=>update(selected));
 }


 // The warmup uses smaller numbers and the same units as the gate.
 const examples=[
  ['第 1 遍读完提示，写「好」。','再写「吃」「！」需 2 遍，共 1 + 2 = 3 遍。',[40,200,400]],
  ['「小猫｜追｜毛球」依次能看到 1、2、3 格，共 6 对。','把两份三角形拼成 3 行 4 列，除以 2 得 6。换成 n 格就是 n × (n + 1) ÷ 2。',[1000,1000000,500500]],
  ['首枚等 0.4 秒。每多一枚再等 25 毫秒，也就是 0.025 秒。','3 枚之间只有 2 个间隔。0.4 + 2 × 0.025 = 0.45 秒。',[10.375,0.425,25]],
  ['10 亿个参数，每个 2 字节，读一遍共 2 GB。','带宽 20 GB/s，每秒最多读 20 ÷ 2 = 10 遍。',[239,14,1675]],
  ['1,000 枚，每枚 20,000 字节，共 2,000 万字节。','十进制下除以 10 亿，得到 0.02 GB。',[0.13,8,1.049]],
  ['每秒来 2 单，每单停留 3 秒。','稳定时平均有 3 秒的订单还在店里，2 × 3 = 6 单，排队也算。',[10,40,30]],
  ['两人同车，一人坐 1 站，一人坐 3 站。','一共 2 × 3 = 6 个座位站次，空着 2 个，空转率约 33%。',[50,25,75]],
  ['两人各读 8 格相同开头、2 格新问题，原本合计读 20 格。','只有第二人省掉 8 格。节省比例是 8 ÷ 20 = 40%。',[9,45,90]],
  ['10 亿个权重，各用 4 位，合计 40 亿位。','每 8 位组成 1 字节，所以要 5 亿字节，即 0.5 GB。',[70,35,140]],
  ['猜两枚，每次成功率为一半。第一枚能留的概率是 0.5，第二枚是 0.5 × 0.5。','再加上必得的那枚，平均推进 1 + 0.5 + 0.25 = 1.75 枚。猜四枚就继续乘两次。',[2.773,3.8,1.7]],
  ['等 2 毫秒，再算 6 毫秒，合计经过 8 毫秒。','忙碌时间除以总时间。6 ÷ 8 = 75%。',[33,66.7,90]],
  ['100 亿参数都装在卡上，每次只用 20 亿。','所用比例为 20 ÷ 100 = 20%。机器仍要放得下其他专家。',[5.5,37,95]],
  ['2 GB 的笔记，链路线速 80 Gbps。小写 b 是位，大写 B 是字节。','80 ÷ 8 = 10 GB/s。2 ÷ 10 = 0.2 秒，乘 1,000 得 200 毫秒。',[3276,6.55,65.5]],
  ['四个等概率渡口，只有一个有匹配的笔记。','命中概率为 1 ÷ 4 = 25%。若两个渡口都有，就变成 50%。',[25,12.5,80]],
  ['每秒写 1,000 枚，一小时共 360 万枚。','若租金 $1.80 每小时，写一百万枚花 1.8 ÷ 3.6 = $0.50。这个分母还没检查质量。',[0.139,2.5,1.39]]
 ];
 function warmup(i){
  const [start,end]=examples[i];
  return `<div class="trail-scale"><b>跟 Koko 试一小步</b><div>${esc(start)}</div>
  <details><summary>拆开算一遍</summary>${i===1?'<div class="trail-triangle" aria-label="第 1、2、3 行分别亮 1、2、3 格">'+[1,2,3].map(n=>'<span>'+['小猫','追','毛球'].map((x,j)=>`<i class="${j<n?'on':''}">${x}</i>`).join('')+'</span>').join('')+'</div>':''}${esc(end)}</details></div>`
 }
 function guesses(i){
  return `<div class="trail-options trail-choice">${examples[i][2].map(v=>`<button data-num="${v}" aria-pressed="false">${v} ${esc(F[i].trial.unit)}</button>`).join('')}</div>`
 }
 return {prepare,mount,hint,entry,banner,receipt,recall,warmup,guesses,quotes}
};
