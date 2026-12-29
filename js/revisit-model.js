/* Two versions of one counter shift. Actual model calls supply the slips and
 * decoding lengths. Hardware, precision and serving schedules are explicit
 * counterfactual examples, never measurements of the visitor's browser. */
window.RevisitDeck=(()=>{
 'use strict';
 const piles=[];
 function make(day){
  if(day!==0&&day!==1)throw Error('Unknown shift');
  if(piles[day])return piles[day];
  const M=window.ReplyModel,w=M.weights;
  const ids=day?M.prompt(2,7,1,6,2):M.prompt(1,5,2,6,2);
  const slip=ids.map(id=>M.tokens[id]),out=[],rows=[],dense=[];
  let prev;
  for(let i=0;i<8;i++){
   prev=M.next(ids,prev);
   rows.push(prev.records.length);dense.push(prev.cache.ids.length);
   out.push(M.tokens[prev.pick]);
   if(prev.pick===13)break
  }
  const sum=xs=>xs.reduce((a,b)=>a+b,0),first=slip[3],last=slip[7],flavor=out[0];
  const cards=[];
  const add=(title,term,ask,diagram,note,unit,value,hint,math,why,askMore)=>{
   cards.push({title,term,ask,diagram,note,unit,value,hint,math,why,askMore})
  };
  const tiles=(...items)=>({type:'tiles',items});
  const flow=(...items)=>({type:'flow',items});
  add('铃声比字数少','Tokenization',
   day?'给 Koko 的纸条上能看到几枚词元？句号印出来，停止符不印。':'从口味到结束，模型一共选了几枚词元？把结束信号也算在内。',
   tiles(['回信',out.slice(0,-1).join('')],['可整块使用',flavor+'、饭团'],['另占一枚','。'],['最后选出','〈停〉']),
   '本店用自己的小词表。口味和「饭团」各占一枚。','枚',out.length-day,
   '先用竖线分开词元。最后看题目数的是模型选择，还是顾客看见的文字。',
   out.join(' ｜ ')+(day?' → 印出前 3 枚':' → 一共 4 枚'),
   '用词表切分后才能数。停止符会结束生成，通常不会印给读者看。','如果把口味拆成两个单字，哪两个计数会一起增加？');
  const row=day?9:8,weights=day?[3,2,5]:[2,3,5],norm=sum(weights.slice(0,row-6));
  add('还没读到的句号','Causal attention',
   `只观察第 7 到 9 格。第 ${row} 格发出查询，第 8 格的「${last}」拿到百分之几的注意力？`,
   {type:'mask',row,keys:slip.slice(6,9),weights},
   '演示头只允许看这三格里不晚于自己的位置。数字已是 exp(分数)，无需再取指数。','%',100*weights[1]/norm,
   '先挡掉未来的位置。把剩余数字加起来，再用第 8 格的数字除以它。',
   `${weights[1]} ÷ (${weights.slice(0,row-6).join(' + ')}) × 100% = ${100*weights[1]/norm}%`,
   day?'现在句号和前面的词都可见，三项都进入分母。':'第 9 格在未来。即使它的原始分数很高，也拿不到权重。',
   '只改第 9 格的数，第 8 行会变吗？那第 9 行呢？');
  const counted=day?dense:rows;
  add('第一枚从哪里来','Prefill & decode',
   `读入 ${ids.length} 格订单，依次选出下方四枚。${day?'每轮丢掉缓存并重读全部已知词元':'保留每层的键和值（KV），只算新格子'}。每层四轮合计处理几格？`,
   flow(...out.map((t,j)=>['第 '+(j+1)+' 次选出',t])),
   '选出停止符时就结束，不再把它送回去。图里是每轮的输出。','格',sum(counted),
   '第一次读完订单就能选出口味。下一次的输入才包含刚选的那枚。',
   counted.join(' + ')+' = '+sum(counted)+' 格',
   '保留缓存共 15 格，从头重读共 54 格。每轮仍会读取前文的 K 和 V，不能把格数比当成实测速比。','如果只要预测第一枚，能省掉哪几轮？');
  const bandwidth=day?160:80,compute=day?3000:6000;
  const load=480/bandwidth,work=12000/compute;
  add('厨房先等谁','Roofline',
   `节日改用大模型。原带宽 80 GB/s，算力 3,000 GFLOP/s。只把${day?'带宽':'算力'}翻倍，搬运与计算完全重叠，理想下限是多少？`,
   tiles(['每轮搬运','0.48 GB'],['每轮计算','12 GFLOP'],['新带宽',bandwidth+' GB/s'],['新算力',compute.toLocaleString('en-US')+' GFLOP/s']),
   '两项同时开始，均能达到给定速率，无启动开销。1 秒 = 1,000 毫秒。','ms',Math.max(load,work),
   '各用工作量除以速率，秒换成毫秒。两项都结束才能离开。',
   `搬运 ${load} ms，计算 ${work} ms。取较大值 ${Math.max(load,work)} ms。`,
   day?'带宽翻倍后计算更慢，再加带宽不会降低这个下限。':'原本要等搬运 6 ms。只把计算从 4 ms 加速到 2 ms，还是得等。','如果这两个阶段必须串行，现在要多久？');
  const b=day?1:2,kLen=day?ids.length:sum(rows);
  const stride=w.layers.length*2*w.groups*w.dim*b;
  add('把小模型的记忆装箱','GQA · KV cache',
   `回到两层小模型。${day?'刚读完订单':'选出停止符时'}，每层已存 ${kLen} 格。所有层的 KV 共需几字节？`,
   {type:'heads',groups:w.groups,heads:w.heads,dim:w.dim},
   `每层每格各存一份 K 和 V。假设每个数 ${b} 字节，只算数值，不计量化比例、页表和对齐。`,'B',kLen*stride,
   '四个查询头两两共用 K 和 V。数不同的 KV 组，再乘层数、位置数与字节数。',
   `${kLen} 格 × 2 层 × 2（K、V）× 2 组 × 4 个数 × ${b} B = ${kLen*stride} B`,
   '每个查询头都有自己的问题，但不必各存一套键和值。这里估算的是指定存储精度下的张量。','如果改为每个查询头独占一组，字节数会怎样变？');
  const times=day?[0,90,141,167,211,244]:[15,75,111,140,185,216];
  const [arrive,,one,,three]=times;
  add('等餐和等下一口',day?'Time per output token':'Time to first token',
   day?'只统计顾客能看到的词元。第一枚到最后一枚之间，平均隔多少毫秒？':'从提交到第一枚出现在屏幕上，顾客等了多少毫秒？',
   flow(...['提交','开始读单',...out].map((name,j)=>[name,times[j]+' ms'])),
   '图中都是同一时钟的读数，停止信号不显示。','ms',day?(three-one)/2:one-arrive,
   day?'三枚可见输出，中间有几个间隔？':'排队发生在提交之后，也在顾客等待的时间里。',
   day?`(${three} − ${one}) ÷ 2 = ${(three-one)/2} ms`:`${one} − ${arrive} = ${one-arrive} ms`,
   day?'第一枚之前的排队和读单不算进来。最后一次内部停止信号也排除。':'从开始读单计时会漏掉前面的排队。服务器的工作时间和顾客的等待时间可以不同。','如果所有时间戳一起加 100 毫秒，你的答案会变吗？');
  const used=day?12:11,free=day?0:2,need=used%4===0?1:0;
  add('空了一个座位','Continuous batching',
   '甲结束并释放 3 页。乙要再写一格。先满足乙，有几整页可分给刚到的 Koko？',
   {type:'pages',used,free},
   '每页 4 格。各单独占自己的页，不能把乙页内的空格送给新客。','页',free+3-need,
   '先看乙的末页还有没有空格。只有满了才需要再取一页。',
   `原有 ${free} + 甲释放 3 − 乙新领 ${need} = ${free+3-need} 页`,
   `Koko 有 12 格，需要 3 页。${day?'有空座也得等，眼下只剩两页。':'页数足够，这一轮可以安排新客。'}`,'如果把页面切得更小，哪些空格能省下？页表要付出什么代价？');
  const edit=day?4:8;
  add('改了口味，还能借几格','Prefix caching',
   `把 Koko 的「${flavor}」换成梅子，仍占一格。只准复用开头连续相同的完整页，每页 4 格。能直接借几格？`,
   {type:'slip',slip,edit},
   '每行一页。高亮的是修改位置。模型、分词、位置和其他条件一致。','格',4*Math.floor((edit-1)/4),
   '先数修改前面没变的格子。再把不满一页的尾巴去掉。',
   `相同前缀 ${edit-1} 格 → ${Math.floor((edit-1)/4)} 整页 → 可借 ${4*Math.floor((edit-1)/4)} 格`,
   '改动之后，就算字面相同，深层状态也可能变。按格复用和整页复用又差一步。','若实现能复用部分页面，最多能保证多少格？');
  const bits=day?8:4,keep=w.count-4096,packed=4096*bits/8;
  add('压缩后的三张小票','Weight quantization',
   `假设从 ${w.count.toLocaleString('en-US')} 个参数里选 4,096 个压成 ${bits} 位。算上未压缩的参数和比例尺，文件里的数值占几字节？`,
   tiles(['压缩区','4,096 × '+bits+' 位'],['剩余参数',keep.toLocaleString('en-US')+' × 2 B'],['每组','64 个压缩参数'],['每组比例尺','2 B']),
   '8 位 = 1 字节。不存零点，不计其他元数据和对齐。','B',packed+keep*2+128,
   '分别算压缩区、保留区和组数。比例尺每组只付一次。',
   `${packed} + ${keep*2} + (4,096 ÷ 64) × 2 = ${packed+keep*2+128} B`,
   '位宽只描述压缩区，不能乘到所有参数上。这里没有测量压缩后的回答质量。','大小符合预算，怎样验证压缩后还会给对人、写对口味？');
  const draft=out.slice(0,3);
  if(!day)draft[1]=first;
  const bad=draft.findIndex((x,j)=>x!==out[j]);
  add('雪团写了三枚草稿','Greedy speculative decoding',
   '主笔按最高分贪心选词。只收连续吻合的开头，首个分歧由主笔补一枚后停下。若全对，主笔再送一枚。一次核验共确定几枚？',
   {type:'proposal',draft,out},
   '含主笔补写的那一枚，也计停止符。主笔行给出了正确前缀下的路径。','枚',(bad<0?draft.length:bad)+1,
   '从左比到第一次不同就停。不要在断点后继续捡相同的字。',
   bad<0?'草稿收下 3 枚，主笔再给 1 枚停止符，共 4 枚。':'第 1 枚吻合，第 2 枚由主笔改为「饭团」，共 2 枚。',
   '被拒的那一枚改变了后文条件，所以原草稿后面的字不能直接交付。这里不讨论随机采样的校正算法。','如果只猜中一枚却多花了起草时间，怎样判断值不值得？');
  const fused=day?125:93;
  add('把四次启动合成一次','Kernel fusion',
   '每次启动前有 10 微秒空档。旧方案的四个算子各算 20 微秒。两个方案串行执行各自的工作，选较快的一种，需要多少微秒？',
   {type:'kernel',fused},
   '同一轮只运行一个方案。小方格是启动空档，长条是计算，彼此没有重叠。','μs',Math.min(120,fused+10),
   '两边都加上自己的启动空档。合并后计算本身可能更慢。',
   `四次 4 × (10 + 20) = 120，合并 10 + ${fused} = ${10+fused} μs。`,
   day?'省下的三个空档抵不掉新增计算，保留四次反而更快。':'省了三次启动，计算多出 13 微秒，净省 17 微秒。','如果空档被另一条工作流填满，可以照搬这笔节省吗？');
  const costs=day?[1,10,2,2]:[2,4,7,3];
  add('两位专家等彼此','MoE · Expert parallelism',
   '换成一台有两位专家的大模型服务。先分发，两张卡各做一批工作，同时开工。两边都结束才汇合。总共需要几毫秒？',
   {type:'parallel',costs},
   '通信与计算不重叠。这是另一种架构，回信铺的小模型没有专家路由。','ms',costs[0]+Math.max(costs[1],costs[2])+costs[3],
   '两张卡可以同时算，取慢的那张。去程和回程仍要分别加。',
   `${costs[0]} + max(${costs[1]}, ${costs[2]}) + ${costs[3]} = ${costs[0]+Math.max(costs[1],costs[2])+costs[3]} ms`,
   day?'分发再快，也要等忙的那张卡算完。':'把两位专家的用时相加，相当于让它们轮流工作。','只让本来就快的那张卡提速一倍，整轮会快吗？');
  const speed=day?192:96,transfer=768/speed;
  add('第一枚已经发出了','Disaggregated serving',
   '读单机刚发出第一枚。续写机必须等整批缓存到齐，再算第二枚。两枚之间最短要等多久？',
   flow(['打包','2 ms'],['传送 1,000 单',speed+' MB/s'],['续写','3 ms']),
   '这次每个数用 2 B。每单 12 格，每格跨两层共 64 B。无排队，三段依次完成。1 MB = 1,000,000 B。','ms',5+transfer,
   '先把 1,000 份缓存换成 MB。带宽按秒给出，最后转成毫秒。',
   `共 0.768 MB。传输需 ${transfer} ms。间隔为 2 + ${transfer} + 3 = ${5+transfer} ms。`,
   '第一枚已经出现。搬缓存的时间挤在两枚之间，会影响读起来是否流畅。','如果把打包和传送流水化，哪些数字需要重新测量？');
  const wait=day?46:80,read=day?16:12,cold=day?30:35;
  const warmTime=wait+read,coldTime=cold+49;
  add('近路在排队','Cache-aware routing',
   '只追求这份订单的最早首枚。左条是排队，右条含读单和选词。选更合适的机器，最少要等多少毫秒？',
   {type:'queue',values:[[wait,read],[cold,49]]},
   '前缀命中已算进热机的读单时间。网络耗时相同且忽略，排队时间已知。','ms',Math.min(warmTime,coldTime),
   '同一行两段相加，再比两行。图中没有并行发送。',
   `热机 ${wait} + ${read} = ${warmTime}，冷机 ${cold} + 49 = ${coldTime} ms。`,
   day?'这次队短，前缀命中的收益大于额外等待。':'这次热机在排队，复用省下的时间抵不掉额外等待。','冷机不变，热机要排队多少毫秒，两台才一样快？');
  const timely=day?65:80,joint=timely+90-100+5;
  add('给庙会的最后一张账单','Cost per good response',
   '两条路线各重放 100 张同样的订单。只有同一张单既按时又答对才算合格。选每千份合格回信成本更低的路线，它的成本是多少？',
   {type:'bill',timely},
   '两项都没过的订单同时超时又答错。总支出包括失败请求。表中钱数为虚构的结算单位。','元',Math.min(1800/joint,25),
   '不能把超时和答错的那部分扣两次。合格数 = 按时 + 正确 − 总数 + 两项都没过。',
   `甲有 ${timely} + 90 − 100 + 5 = ${joint} 份合格，1.80 ÷ ${joint} × 1,000 = ${1800/joint} 元。乙有 82 + 94 − 100 + 4 = 80 份，2 ÷ 80 × 1,000 = 25 元。`,
   day?'订单总价低的甲反而更贵。分母里只有 60 份同时过关。':'甲乙的合格份数不同，按相同规模折算后甲更便宜。',
   '如果只知道两个单项通过率，不知道它们是否出现在同一张订单上，还能确定哪条路线更省吗？');
  const further=[
   '两个计数都会多一。纸上仍然比模型选出的少一枚，因为停止符不上纸。',
   '第 8 行看不到第 9 格，因此不变。第 9 行包含这格，变动会重新分配这一行的权重。',
   '第一轮读单已经给出首枚。只取首枚就能省掉后面三轮续写。',
   day?'搬运 3 ms 加计算 4 ms，串行共 7 ms。':'搬运 6 ms 加计算 2 ms，串行共 8 ms。',
   day?'2 组变 4 组，其余量不变。384 B 加倍至 768 B。':'2 组变 4 组，其余量不变。960 B 加倍至 1,920 B。',
   '所有事件同移，时间差不变。比较多台机器时，还需要知道它们的钟是否对齐。',
   '页更小，末页最多浪费的格数会减少，但页表项可能更多。乙的末页眼下最多只空一格，实际节省还取决于页大小。',
   day?'第 4 格是首次改动，因此只能保证前 3 格。':'第 8 格是首次改动，因此只能保证前 7 格。',
   '用同一批留出订单比较压缩前后选的收件人、口味和分数。还要换一批新组合复查，避免只在训练单上过关。',
   '两边用同一批订单和同一主笔规则。把草稿、校验和回退都计入总时间，再按实际交付数比较。先确认结果一致。',
   '不能直接扣掉所有空档。画出并行时间线，看哪些等待真的挡住了最后一个结果。',
   '不会。慢卡仍决定两个分支何时都完成。要看分发和汇合是否也有变化。',
   '要测第一块的等待、打包和网络的重叠、最后一块到达的时刻，以及续写最早何时能开始。',
   day?'冷机 79 ms。热机处理 16 ms，排队到 63 ms 时两边打平。':'冷机 84 ms。热机处理 12 ms，排队从 80 降到 72 ms 才打平。',
   day?'这次可以。甲最多合格 65 份，最好也要约 27.69 元。乙至少合格 82 + 94 − 100 = 76 份，最差约 26.32 元。即使不知道确切交集，乙仍便宜。':'当晚无法确定。甲的合格数可能是 70 至 80，乙是 76 至 82。若甲 70、乙 82，乙便宜。若甲 80、乙 76，甲便宜。需要逐单对齐。'
  ];
  return piles[day]={cards,slip,out,further}
 }
 // Keep one result per floor. Revealing a derivation or using a hint counts
 // as assisted even when the player visits another floor and returns.
 const legal=['new','hint','miss','seen','solo','guided'];
 const finished=v=>['seen','solo','guided'].includes(v);
 function decide(was,step){
  if(finished(was))return was;
  if(step==='correct')return was==='new'?'solo':'guided';
  if(step==='show')return 'seen';
  if(step==='wrong')return 'miss';
  return was==='new'?'hint':was
 }
 function read(input){
  return [0,1].map(d=>Array.from({length:15},(_,i)=>{
   const v=input?.[d]?.[i];return legal.includes(v)?v:'new'
  }))
 }
 return {make,read,decide,finished}
})();
