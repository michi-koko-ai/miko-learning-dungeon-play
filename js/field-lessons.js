/* Each figure is redrawn from the learner's control settings. No narrated
   numbers drift away from a slider and no hosted inference is required. */
window.FieldLessons=(()=>{
 'use strict';
 const D=window.DiscoveryModels,M=window.Inference;
 const fmt=(x,n=2)=>Number.isFinite(x)?String(+x.toFixed(n)):'−∞';
 const pct=x=>fmt(x*100,1)+'%';
 const vec=(a,n=2)=>'['+a.map(x=>fmt(x,n)).join(', ')+']';
 const words=['小猫','追','毛球'];
 const options=(key,labels,value,title='')=>`<div class="dr-switch" role="group" aria-label="${title||labels.join('或')}">${labels.map((t,i)=>`<button type="button" data-dial="${key}" data-choice="${i}" aria-pressed="${value===i}">${t}</button>`).join('')}</div>`;
 const note=txt=>`<div class="dr-calc">${txt}</div>`;
 const equation=txt=>`<div class="dr-line">${txt}</div>`;
 const item=(name,val,tone='')=>`<span class="dr-tile ${tone}"><small>${name}</small><b>${val}</b></span>`;
 const row=(...xs)=>`<div class="dr-tiles">${xs.join('')}</div>`;
 const arrow='<span class="dr-arrow" aria-hidden="true">→</span>';
 const down='<span class="dr-down" aria-hidden="true">↓</span>';
 const bars=(names,values,max=1,formatter=pct,active=-1)=>`<div class="dr-bars">${names.map((name,i)=>`<div class="${i===active?'dr-hot':''}"><b>${name}</b><span><i style="--to:${Math.max(0,Math.min(100,values[i]*100/max))}%"></i></span><strong>${formatter(values[i])}</strong></div>`).join('')}</div>`;
 const strip=(labels,active)=>`<div class="dr-strip">${labels.map((x,i)=>`<span class="${i===active?'dr-picked':i<active?'dr-past':''}">${x}</span>`).join(arrow)}</div>`;
 const drawing=(title,svg,h=146,w=322)=>`<svg class="dr-plot" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}"><title>${title}</title>${svg}</svg>`;
 const txt=(x,y,s,color='#194c45',size=14,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-size="${size}" font-weight="650">${s}</text>`;
 const rect=(x,y,w,h,fill,r=6)=>`<rect x="${x}" y="${y}" rx="${r}" width="${w}" height="${h}" fill="${fill}"/>`;
 const curve=(d,c='#b65026',w=2)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const radio=(label,control)=>`<div class="dr-radio"><span>${label}</span>${control}</div>`;
 const moving=(s)=>`<g class="dr-appear">${s}</g>`;
 const chart=(body,reason,why,extra='')=>({body,reason,why,extra});
 const ask=(title,answers,correct,tips)=>({title,answers,correct,tips});
 const scene=(name,title,story,paint,quiz=null)=>({name,title,story,paint,quiz});
 function greedyOrder(count){
  const candidates=['好','香','凉','吃','！'];
  const outputTable=[[0,1,0,-1,0],[1,0,0,0,-1]];
  const stateByPrefix={'鲑鱼｜饭团':[1,2],'鲑鱼｜饭团｜好':[-3,1],'鲑鱼｜饭团｜好｜吃':[1,-4]};
  const prefix=['鲑鱼','饭团'],steps=[];
  for(let i=0;i<Math.min(count+1,3);i++){
   const state=stateByPrefix[prefix.join('｜')],scores=D.mul(state,outputTable);
   const picked=candidates[scores.indexOf(Math.max(...scores))];
   steps.push({prefix:[...prefix],state,scores,picked});
   if(i<count)prefix.push(picked);
  }
  return {candidates,outputTable,steps,prefix};
 }
 const lessonOne=[
  scene('点单','新订单来了，要重学一遍吗？','Michi 递来「鲑鱼饭团」。店主想要一句短评。Koko 问，碰上新订单，得先把模型再训练一遍吗？',s=>{
   const training=s.training===1;
   return chart(options('training',['接新单 · 推理','练习旧单 · 训练'],+training)+
    row(item(training?'练习文本':'输入','鲑鱼饭团'),arrow,item('模型参数',training?'计算梯度':'保持不动','pine'),arrow,item('预测下一枚','好','coral'))+
    (training?drawing('对照样本中的真实下一枚「香」，计算损失和梯度，沿梯度更新参数',curve('M265 1 V21 Q265 30 249 30 H176 Q161 30 161 18 V5 M154 13 L161 5 168 13')+txt(161,50,'目标「香」→ 算损失 → 更新参数','#983d1e'),58):note('看过前文 → 用现有参数打分 → 选出一枚')),
    training?'训练样本有目标。模型给「香」的概率越小，这个位置的负对数损失就越大。优化器据此调参数。':'通常一次推理只读取已学好的参数。模型根据这份输入算出下一枚的分数，应用选一枚接回去。',
    '这里比较普通的有监督微调或语言建模训练和常规生成。对话历史、检索结果、KV 缓存可以变，改变它们不等于更新模型权重。真实请求还要按模型的对话模板加上用户、助手和边界标记。')
  },ask('输出第一个词元时，哪一步必须做？',['给候选打分','把参数重学一遍'],0,['用已有参数就能给候选打分。','再训练需要目标和优化步骤。试试只接一张新订单。'])),
  scene('分词','四个字，一定响四声吗？','每收到一枚词元，店里的铃铛响一次。点「合一次」和「再合一次」，看看同一张纸能切成几块。',s=>{
   const n=s.merge||0,p=M.tokens(n);
   return chart(options('merge',['逐字','合一次','再合一次'],n)+row(...p.map(t=>item('ID '+t.id,t.word,'pine')))+
    drawing('输入有 '+p.length+' 枚词元',p.map((t,i)=>{
     const x=161+(i-(p.length-1)/2)*64;
     return moving(`<g transform="translate(${x} 28)">${curve('M-15 7 Q-10 3 -10 -6 A10 10 0 0 1 10 -6 Q10 3 15 7 Z M-3 11 Q0 17 3 11 M0 -16 V-21','#aa5421',2.6)}<circle r="4" cy="-4" fill="#eab444"/></g>`)
    }).join('')+txt(161,65,'正文 '+p.length+' 枚 · 铃响 '+p.length+' 次'),74),
    '词元是词表里的一块。先合「鲑＋鱼」，再合「饭＋团」。同样的四个字，在这套教学词表里从 4 块合到了 2 块。',
    '这里逐步揭开一张预先学好的合并表。真实 BPE 按训练好的优先级处理相邻符号，字节级分词甚至能把一个汉字拆到不同词元中。不能用字符数直接推算账单。')
  }),
  scene('查表','42 比 17 更重要吗？','两块木牌只写了编号。翻转它们的次序，看下面哪一行跟着牌子移动。',s=>{
   const order=s.order||0,p=M.tokens(2,!!order);
   return chart(options('order',['鲑鱼在前','饭团在前'],order)+
    row(...p.map((t,i)=>item('位置 '+(i+1),t.word+' · '+t.id)))+down+
    row(...p.map(t=>item('查第 '+t.id+' 行',t.id===17?'[1, 0.5, 0]':'[0, 1, 2]','pine')))+
    note('词元 ID → 查嵌入表 → 一行向量'),
    '编号只用来找行。换了次序，鲑鱼仍查第 17 行。模型接着还要利用位置和前文，才能区分两种顺序。',
    '这张教学嵌入表每行只有三个数。真实嵌入向量可以有数千维，各维通常没有单一可直译的含义。上下文如何混进来，第 2 层会逐步算。')
  }),
  scene('采样','相同输入为什么会有不同回答？','回到「鲑鱼｜饭团」。上一幕用三维向量练查表。这一幕换用二维玩具模型，直接给出读完前缀的末位置向量 [1, 2]。让三枚候选排成彩带，用一颗珠子决定选谁。',s=>{
   const t=s.temp??1,u=s.lot??1,T=[.5,1,2][t],U=[.15,.6,.95][u],g=D.generation(T,U);
   const candidates=['好','香','凉'];
   return chart(`<details class="dr-read-head"><summary>「好、香、凉」的 2、1、0 分从哪来？</summary><div class="dr-multiply"><div>${matrix([g.state])}<small>末位置向量</small></div><em>×</em><div>${matrix(g.table)}<small>三个候选列</small></div><em>＝</em><div>${matrix([g.logits])}<small>得分</small></div></div><p>每列给一个候选打分。例如「好」得 1×0 + 2×1 = 2。这次只允许选「好、香、凉」，彩带在这三枚之间分配概率。第 2 层会演示注意力如何用前文更新向量。</p></details>`+radio('温度 T',options('temp',['0.5','1','2'],t))+bars(candidates.map((c,i)=>c+' · '+g.logits[i]),g.probs,1,pct,g.picked)+
    drawing('累积概率彩带，珠子落在 '+g.token,g.ends.map((end,i)=>rect(8+(g.ends[i-1]||0)*306,16,g.probs[i]*306,14,['#267461','#e98e53','#8d72a4'][i],0)).join('')+
    moving(`<circle cx="${8+306*U}" cy="23" r="7" fill="#fff4bd" stroke="#653b22" stroke-width="2.5"/>`)+txt(161,52,'抽样值 '+U+' → 「'+g.token+'」'),60)+
    options('lot',['抽到 0.15','抽到 0.60','抽到 0.95'],u)+note('P(好) = exp(2 / '+T+') ÷ 三项指数之和 ≈ '+pct(g.probs[0])),
    '分数叫 logits。Softmax 把每项除以温度后取指数，再除以总和。抽样值固定在 0.60，试着把温度从 1 调到 2。',
    '三项的原始分数始终为 2、1、0。正温度不改变它们的排名，却能改变各段长度。按概率采样通常取 [0,1) 内的均匀随机数。贪心解码直接取最高分，这个例子会一直选「好」。')
  },ask('只调高正温度，谁会换位置？',['第一名换人','概率边界移动'],1,['所有分数同除一个正数，排序保持。','概率重新分配，固定的抽样点也可能落到另一段。'])),
  scene('回填','第一枚出来，谁把它接回去？','从原订单重新开始。这次多放入「吃、！」两张候选牌，每一轮都从同样的五张里选最高分。先看分数猜一枚，再点「生成一枚」。',s=>{
   const n=s.write||0,g=greedyOrder(n),current=g.steps.at(-1);
   const paths=g.steps.map(step=>step.prefix);
   if(n===3)paths.push(g.prefix);
   return chart(`<div class="dr-loop">${paths.map((parts,i)=>`<div><span>${i===3?'结束':'第 '+(i+1)+' 遍'}</span><div>${parts.map((t,j)=>`<b class="${j>=2?'warm':''}">${t}</b>`).join('')}</div><em>${i===3?'停':i===n?'→ ？':'→ '+g.steps[i].picked}</em></div>`).join('')}</div>`+
    equation('第 '+g.steps.length+' 遍 · 末向量 '+vec(current.state)+'<br>'+g.candidates.map((token,j)=>token+' '+fmt(current.scores[j])+' 分').join('　'))+
    options('write',[n?'从头看':'起点',n===3?'已生成三枚':'生成一枚'],n?1:0,'逐枚生成').replace('data-choice="1"','data-choice="'+Math.min(3,n+1)+'"'+(n===3?' disabled':''))+
    note('已生成 '+n+' / 3 枚　「'+g.prefix.slice(2).join('')+'」')+
    `<details class="dr-read-head"><summary>用同一张输出表复算每一遍</summary><div class="dr-multiply"><div>${matrix([current.state])}<small>末向量 [a, b]</small></div><em>×</em><div>${matrix(g.outputTable)}<small>好、香、凉、吃、！</small></div></div><p>五张牌依次得 b、a、0、−a、−b 分。下面列出已经看到的前缀和分数。</p>${g.steps.map(step=>`<p>${step.prefix.join('｜')} → ${vec(step.state)} → ${vec(step.scores)}</p>`).join('')}</details>`,
    '每添一枚，下一轮可读的前缀就长一枚。为方便手算，本例给每个前缀预设一个末向量。真实模型用已学好的参数从前缀算出末向量，各轮共用一张输出表。',
    '第一遍预填充读完整份提示。使用 KV 缓存时，之后每轮送入新选的词元，并读取前文留下的键和值。这个例子在三枚上限处停止。若还要选出结束符 EOS 才停，需要多算那一遍。')
  }),
  scene('新订单','换成一句长评，要等几轮？','一条新消息有 8 枚输入，输出上限改了。只算普通自回归生成，达到上限就停。',s=>{
   const mode=s.limit??1,n=[1,3,5][mode];
   return chart(options('limit',['回 1 枚','回 3 枚','回 5 枚'],mode)+row(item('读 8 枚','1 遍','pine'),arrow,item('再解码',(n-1)+' 遍','coral'),arrow,item('共跑',n+' 遍'))+
    strip(Array.from({length:n},(_,i)=>i?'续 '+i:'首枚'),0),
    '输入有八枚也能一起预填充。第一枚已经在这遍拿到，后面只缺 N − 1 遍。这个规律是下一站计时的基础。',
    '一遍和一遍的工作量可能差很多。把输入从 8 枚加长到 8,000 枚，遍数相同也不代表延迟一样。这里假定不分块、不用推测解码，也不额外预测 EOS。')
  },ask('输入改为 80 枚，输出 6 枚。预填充后还要解码几遍？',['5 遍','6 遍','80 遍'],0,['首枚已拿到，余 6 − 1 = 5 遍。','6 是包含预填充的总遍数。','80 是输入长度。读提示时各位置可以并行算。']))
 ];

 function heat(h,r,kind,c){
  const current=h.rows[r],readable=Number.isFinite(current.scores[c]);
  const display=(i,j)=>{
   const a=h.rows[i],blocked=!Number.isFinite(a.scores[j]);
   const value=blocked?'挡住':kind===0?fmt(a.scores[j]):pct(a.weights[j]);
   const label=words[i]+' 问 '+words[j]+'，'+value;
   return `<button type="button" data-cell="${3*i+j}" class="dr-square${blocked?' dr-closed':''}" aria-label="${label}" aria-pressed="${i===r&&j===c}" style="--p:${a.weights[j]}">${value}</button>`
  };
  const pair=`<div class="dr-track"><div><b>${words[r]} · Q</b>${vec(h.q[r])}</div><em>×</em><div><b>${words[c]} · K</b>${vec(h.k[c])}</div><em>→</em><div><b>点积</b>${fmt(current.raw[c])}</div></div>`;
  return `<div class="dr-heat" role="group" aria-label="点格子追踪，行是提问位置，列是被看的位置"><div><small>问 ＼ 看</small>${words.map((w,j)=>'<b class="'+(j===c?'dr-column':'')+'">'+w+'</b>').join('')}</div>${words.map((w,i)=>`<div class="${i===r?'current':''}"><button type="button" data-dial="row" data-choice="${i}" aria-pressed="${i===r}">${w}</button>${words.map((_,j)=>display(i,j)).join('')}</div>`).join('')}</div>`+
    `<div class="dr-cell-note"><div>第 ${r+1} 行问第 ${c+1} 列　·　点任意格子</div>${pair}<p>${readable?
      '缩放为 '+fmt(current.scores[c],3)+'，行内权重为 '+pct(current.weights[c])+'。<br>'+pct(current.weights[c])+' × V '+h.v[c]+' ≈ <strong>'+fmt(current.parts[c],3)+'</strong>，加给「'+words[r]+'」。':
      '分数缩放后被遮成 −∞。<br>权重 0 × V '+h.v[c]+' = <strong>0</strong>，这格没有贡献。'}</p></div>`
 }
 function stream(d,color,wide,pass=0){
  return `<path d="${d}" stroke="${color}" fill="none" stroke-width="${wide}" stroke-linecap="round"/><path d="${d}" pathLength="100" class="dr-signal" style="--wait:${pass*.58}s" stroke="#ffeb9b" stroke-width="${Math.min(3.3,wide*.8)}" stroke-opacity=".96" stroke-linecap="round" fill="none"/>`
 }
 function web(h,r){
  const result=h.rows[r],w=result.weights;
  const x=[54,161,268];
  return drawing('查询从「'+words[r]+'」发出，权重依次为 '+w.map(pct).join('、')+'。各值加权贡献依次为 '+result.parts.map(y=>fmt(y,3)).join('、')+'。总和 '+fmt(result.out,3),
   words.map((word,j)=>{
    const weight=w[j],warm=weight>.5,color=warm?'#aa431c':'#236551';
    const query='M161 31 C161 56 '+x[j]+' 40 '+x[j]+' 72';
    const value='M'+x[j]+' 152 C'+x[j]+' 180 161 164 161 197';
    return stream(query,color,1+8*weight)+stream(value,color,1+8*weight,1)+
     rect(x[j]-49,67,98,91,warm?'#fbe0b9':'#d9ebdb',10)+
     txt(x[j],87,word+' · V '+fmt(h.v[j]),color,14)+txt(x[j],109,pct(weight),color,16)+
     curve('M'+(x[j]-33)+' 118 h66',warm?'#c79b6c':'#97c0a6',1)+
     txt(x[j],133,'贡献',color,11)+txt(x[j],151,fmt(result.parts[j],3),color,15)
   }).join('')+rect(98,1,126,32,'#15483f',12)+txt(161,22,words[r]+' 的 Q','#fff8df',16)+
   rect(77,190,168,33,'#174f45',11)+txt(161,212,'读回 '+fmt(result.out,3),'#fff9de',16),226)
 }
 function vectorCircle(theta,c,label,r){
  const x=84+Math.cos(theta*Math.PI/180)*r,y=74-Math.sin(theta*Math.PI/180)*r;
  return curve('M84 74 L'+x+' '+y,c,4)+`<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`+txt(192,label==='Q'?31:57,label+' 转 '+theta+'°',c,15,'start')
 }
 function matrix(W){
  return `<span class="dr-mat" style="--cols:${W[0].length}">${W.flatMap(a=>a.map(v=>'<i>'+fmt(v)+'</i>')).join('')}</span>`
 }
 const lessonTwo=[
  scene('语境','同一个「花」，该怎么读懂它？','Michi 写下「花」。Koko 说，只看这个字，还不知道是枝头的樱花，还是花掉的零钱。先给它一段上文。',s=>{
   const j=s.sense||0;
   const nouns=['枝头','零钱'],phrases=['枝头开满了花','我有零钱花'];
   const colors=['#b45439','#387363'];
   return chart(options('sense',['说春天','说买点心'],j)+
    drawing('概念示意，一个相同的词表入口，在不同上下文里得到不同表示',
     rect(18,8,120,40,'#eee2c7')+txt(78,33,'「花」的起点')+rect(184,8,120,40,'#f7e1cf')+txt(244,33,'线索 · '+nouns[j])+
     curve('M78 48 Q78 83 151 86 M244 48 Q244 83 171 86',colors[j],3)+
     moving(rect(74,78,174,53,'#184c43',12)+txt(161,99,phrases[j],'#fffaf0')+txt(161,120,j?'花费 · 动作':'花朵 · 事物','#ffde96')),140)+
    note('起点相同，读过前文后的向量可以不同。'),
    '设「花」单独成词元，它的词表行相同。注意力让一个位置读取前文中有用的向量，再把读到的内容写回自己的表示。',
    '这是语义示意，没用真实模型测注意力。真实表示会同时受许多头和层影响。下一幕改用「小猫｜追｜毛球」的小模型，每一个数都能手算。')
  },ask('设词表里只有一枚「花」。读过上文，什么可以不同？',['它的词元编号','当前位置的向量'],1,['同一张表里，同一个词元仍用同一编号。','位置、前文和计算都能影响隐藏向量。'])),
  scene('投影','一行向量怎么同时提出问题和提供答案？','拿「毛球」这一行，送进三张不同的权重表。Q 决定它去找什么，K 决定它怎样被找到，V 决定它能送出什么。',s=>{
   const r=s.prow??2,key=['Q','K','V'][s.proj||0],W=D.projections[0][key],y=D.mul(D.X[r],W);
   const names={Q:'查询 Query',K:'键 Key',V:'值 Value'};
   return chart(options('prow',words,r)+options('proj',['看 Q','看 K','看 V'],s.proj||0)+
    `<div class="dr-multiply"><div>${matrix([D.X[r]])}<small>${words[r]} · X</small></div><em>×</em><div>${matrix(W)}<small>W<sub>${key}</sub></small></div><em>＝</em><div>${matrix([y])}<small>${key}</small></div></div>`+
    note(names[key]+' 的第一项<br>'+W.map((a,i)=>fmt(D.X[r][i])+' × '+(a[0]<0?'('+a[0]+')':a[0])).join(' + ')+' = <b>'+fmt(y[0])+'</b>'),
    '行向量乘矩阵，就是和每一列分别做点积。切换 Q、K、V，左边的输入保持原样，变的是中间的权重表。三个位置共用同一套表。',
    '这个微型头用三维输入，Q 和 K 各两维，V 一维。输入 X 和表是人为设定，省略偏置与归一化。真实模型在训练时学到这些表，推理时用它们计算每个位置的 Q、K、V。')
  }),
  scene('位置','换个座位，模型怎么知道？','一张纸上写着「小猫｜追｜毛球」。如果只拿到一个词袋，谁追谁就说不清了。把位置也放进匹配里。',s=>{
   const mode=s.pos||0;
   const [qi,ki]=[[2,1],[3,2],[3,1]][mode],r=D.rope(qi,ki);
   return chart(options('pos',['第 2 看 1','一起挪一格','第 3 看 1'],mode)+
    drawing('两支单位箭头的夹角为 '+(qi-ki)*30+' 度，点积 '+fmt(r.score,3),
     `<circle cx="84" cy="74" r="60" stroke="#d8c9af" stroke-width="1.5" fill="#fffcf1"/>`+
     curve('M17 74 H151 M84 9 V140','#d8c9af',1.2)+
     vectorCircle(30*qi,'#b95026','Q',60)+vectorCircle(30*ki,'#28715c','K',60)+
     txt(192,96,'相差 '+(qi-ki)*30+'°','#194c45',15,'start')+txt(192,122,'点积 '+fmt(r.score,3),'#194c45',15,'start'))+
    note('一起平移，夹角不变。单独移远，点积改变。'),
    'RoPE 把查询 Q 和键 K 的坐标成对旋转。这里两支箭头从同一方向出发，每格转 30°。相对距离通过点积进入匹配分数。',
    '真实模型有许多旋转频率，Q 和 K 的内容也不同，分数不会总随距离减小。注意力本身不会自动知道绝对位置。为便于核算，其余各幕只使用上一步的投影结果，不再额外旋转。')
  }),
  scene('点积','「毛球」和谁最合拍？','拿到 Q 后，逐一和每格 K 里对应的数相乘，再加总。请点三块牌子，看看 4 分是怎样得到的。',s=>{
   const h=D.head(),idx=s.key??1,raw=h.rows[2].raw;
   return chart(options('key',words,idx)+row(item('毛球 · Q',vec(h.q[2]),'pine'),item(words[idx]+' · K',vec(h.k[idx]),'coral'))+
    equation(h.q[2].map((d,j)=>d+' × '+h.k[idx][j]).join(' ＋ ')+' ＝ '+raw[idx])+
    bars(words,raw,4,x=>fmt(x)+' 分',idx),
    '点积衡量这对向量的匹配程度。「追」的键是 [0, 2]，跟 [1, 2] 点积得 4。这三个数可以超过 1，接下来还得把它们变成份额。',
    '点积同时受方向与长度影响。这里的分数来自一个刻意设计的头，不能把最大的那一项当成模型对句意的解释。')
  },ask('如果只把「追」的 K 改成 [0, 0]，它的新分数呢？',['仍然是 4','变成 0','变成 1'],1,['现在重新用新 K 逐项相乘。','1×0 + 2×0 = 0。','先做点积，尚未归一化。'])),
  scene('缩放','为什么还要除以根号？','如果差距太大，第二名几乎分不到内容。用同一行的 2、4、1 分比较一次。',s=>{
   const scale=s.scale!==1,h=D.head(0,{scale}),r=h.rows[2];
   return chart(options('scale',['除以 √2','保留原分'],scale?0:1)+
    row(...words.map((w,i)=>item(w,fmt(r.scores[i],3))))+down+
    bars(words,r.weights,1,pct,1)+note('「追」分到 '+pct(r.weights[1])+'　·　三项合计 100%'),
    '键向量有两个分量。除以 √2 是为了缓和差距，排名不会变。下一幕沿用你选的分数，算出每个百分比。',
    '在独立、零均值、单位方差的简化假设下，dₖ 项乘积求和后方差为 dₖ，典型波动约 √dₖ。除以它可控制尺度，减少 softmax 过度饱和。这并不保证真实向量彼此独立。')
  }),
  scene('归一化','三份内容怎样刚好加成一份？','固定最后一行。选一个位置，追踪它的分数怎样经过指数函数，变成总和为 1 的注意力权重。',s=>{
   const scale=s.scale!==1,h=D.head(0,{scale}).rows[2],j=s.norm??1,max=Math.max(...h.scores),ex=h.scores.map(v=>Math.exp(v-max)),sum=ex.reduce((a,b)=>a+b,0);
   return chart(options('scale',['除以 √2','保留原分'],scale?0:1)+options('norm',words,j)+
    row(...ex.map((x,i)=>item(words[i]+' · '+fmt(h.scores[i],2),fmt(x,3),i===j?'coral':'')))+
    equation('exp('+fmt(h.scores[j],3)+' − '+fmt(max,3)+') ≈ '+fmt(ex[j],3))+
    bars(words,h.weights,1,pct,j)+note('「'+words[j]+'」≈ '+fmt(ex[j],3)+' ÷ '+fmt(sum,3)+' ＝ '+pct(h.weights[j])),
    (scale?'沿用除以 √2 后的分数。':'这次不缩放，沿用原分。')+'每项减去本行最大值，再取指数，各自除以总和。这样能避免指数过大，和直接算 softmax 的结果相同。',
    '注意力在同一行的可见位置间分配份额。第 1 层输出时的 softmax 在词表候选间分配概率。公式相同，选项和用途不同。显示值四舍五入，计算使用完整精度。')
  }),

  scene('遮挡','把未来的词换掉，前一格会发现吗？','回到标准的 √2 缩放。让「追」提问，只把「毛球」的 V 从 1 改成 9。先保留遮挡，再试把它掀开。',s=>{
   const r=s.row??1,c=s.column??2,mask=!s.unmask,kind=s.kind??1,future=!!s.future;
   const a=D.head(0,{mask}),b=D.head(0,{mask,change:future?'future':'none'});
   const old=a.rows[r].out,now=b.rows[r].out;
   return chart(options('unmask',['因果 · 遮住未来','双向 · 全可见'],+!mask)+heat(b,r,kind,c)+
    options('kind',['缩放后分数','行内权重'],kind)+options('future',['毛球 V = 1','毛球 V = 9'],+future)+
    note('「'+words[r]+'」读回的数　'+fmt(old,3)+' → <b>'+fmt(now,3)+'</b><br>差值 '+fmt(now-old,3)+'　·　点左侧词元可以换行'),
    r===2?'「毛球」正在看自己。对第三行来说，第三格已经可见，开关遮挡都一样。把它的 V 从 1 改成 9，输出会增加约 '+fmt(8*b.rows[2].weights[2],3)+'。':mask?'对「'+words[r]+'」而言，第三格在未来。掩码把它的分数设成负无穷，取指数后权重为 0。改第三格的值不会影响这一行。':'掀开遮挡后，「'+words[r]+'」可以读到第三格。把第三格的值从 1 改成 9，输出会增加约 '+fmt(8*b.rows[r].weights[2],3)+'。拿这行预测后文会泄露未来信息。',
    '本图每行是一个查询，和参考视频用列摆放的方式互为转置。Q 和 K 各为 3×2，QKᵀ 是 3×3，行内归一化后乘 3×1 的 V，得到 3×1 的输出。这里只改投影后的 V，保持 Q、K 和其它 V 不变。真实替换一个词元一般会同时改变更多量。训练自回归模型时，整段可以并行计算，但每行仍受因果掩码限制。遮挡必须在行内归一化之前生效。')
  },ask('把未来位置的分数填成 0，再一起做 softmax，会完全挡住吗？',['会','不会'],1,['exp(0) 等于 1，仍占一份。','有限分数 0 的指数是 1。不可见格要排除或填成负无穷。'])),
  scene('取值','改地址，和改内容，有什么区别？','恢复原始 K、V。这次由最后一格「毛球」提问。只改「追」的键或值，看看连线和读数各变了什么。',s=>{
   const j=s.change||0,h=D.head(0,{change:['none','key','value'][j]}),p=h.rows[2];
   return chart(options('change',['原样','只改 K','只改 V'],j)+web(h,2)+
    equation('追的 K = '+vec(h.k[1])+'　V = '+h.v[1])+
    note(p.weights.map((a,i)=>fmt(a,3)+' × '+h.v[i]).join(' ＋ ')+'<br>加权和 ≈ <b>'+fmt(p.out,3)+'</b>'),
    ['每条线的粗细表示这行权重。把每个 V 乘上它的权重，再加起来，就是这个头送回的数。','只把 K 归零，匹配分数变了。三份权重会一起重新分配，V 仍是 2、4、1。','只把 V 从 4 改为 8，三条线全没动。输出增加了 4 × '+fmt(p.weights[1],3)+' ≈ '+fmt(4*p.weights[1],3)+'。'][j],
    'Q 和 K 决定这一头如何分配权重。V 提供加权求和的内容。这条结论指当前层、当前头、固定 Q 和 K 的一次计算。后续层接到不同结果时，注意力也可能改变。')
  }),
  scene('多头','两种读法，怎么写回同一行？','恢复两头原本的投影。A 和 B 各取一份内容，先让第二个头休息，再请它上场。',s=>{
   const j=s.second??1,both=!!j,z=D.combine(2,both);
   const a=D.head().rows[2],b=D.head(1).rows[2];
   const [da,db]=D.WO.map((line,k)=>line.map(component=>component*z.joined[k]));
   return chart(options('second',['头 B 清零','两头一起'],j)+
    row(item('头 A',fmt(a.out,3),'pine'),item('头 B',both?fmt(b.out,3):'0','coral'))+
    `<div class="dr-multiply"><div>${matrix([z.joined])}<small>拼接 · 1 × 2</small></div><em>×</em><div>${matrix(D.WO)}<small>输出投影 W<sub>O</sub> · 2 × 3</small></div></div>`+
    note('写回三维　<b>'+vec(z.delta)+'</b><br>第三项 = 0.5 × '+fmt(z.joined[0])+' − 0.5 × '+fmt(z.joined[1]))+
    `<details class="dr-read-head"><summary>把两个头的贡献分别加回去呢？</summary><p class="dr-by-head">A　${vec(da,3)}<br>＋ B　${vec(db,3)}<br>＝　${vec(z.delta,3)}</p><p>每个头的读数乘 W<sub>O</sub> 中对应的一行，再逐项相加。与先拼接再投影相同。</p></details><div class="dr-fine">A 关注份额　${a.weights.map(pct).join(' / ')}<br>B 关注份额　${b.weights.map(pct).join(' / ')}</div>`,
    '两头在同一批输入上并行工作。先拼起各自的输出，再乘一张输出投影表。这里的「清零」发生在拼接前，头 B 的原始权重仍可对照。',
    '维度核算：输入宽度 d，h 个头各输出 dᵥ 维，拼接后 h·dᵥ 维，Wₒ 有 h·dᵥ × d 个参数。标准等宽多头且无偏置时，Q、K、V、O 四次投影共约 4d² 个参数。共享键值头会改变计数。')
  },ask('两个头各返回一个数。要和原来的三维向量相加，先做什么？',['直接把两个数相加','拼成两维，再投影回三维'],1,['两数相加只剩一个数，和原来的形状对不上。','先拼接，保留两份信息。再乘 2 行 3 列的输出投影表。'])),
  scene('叠层','读到的结果，会把原来的字抹掉吗？','沿着「毛球」这一行往下走。先让注意力补信息，再让一个小网络处理这一格。',s=>{
   const z=D.combine(2,s.second!==0),i=s.block??1;
   const states=[D.X[2],z.delta,z.residual,z.next];
   const descriptions=['进入这一层时的原向量。','两头合并并投影后产生的增量。','原向量加上注意力增量。原信息还有一条直接通路。','逐位置小网络（MLP）算出另一份增量，再加回去，得到下一层的输入。'];
   return chart(options('second',['头 B 清零','两头一起'],+(s.second!==0))+options('block',['起点','注意力','相加','过 MLP'],i)+
    drawing('注意力的增量加回输入，再把 MLP 的增量加到刚才的结果上',
     curve('M45 31 H90 M175 31 H223 M238 31 H290 V92 H237 M206 92 H173 M90 92 H43','#4c7161',2.5)+
     curve('M51 31 V5 H224 V21 M274 92 V125 H56 V105','#b94f27',2)+
     rect(8,16,55,30,i===0?'#f8ce8a':'#f1e6d0')+txt(35,36,'输入')+
     rect(90,15,85,32,i===1?'#f8ce8a':'#d9e9df')+txt(132,36,'注意力')+
     rect(209,16,30,30,i===2?'#f8ce8a':'#e9dfca',15)+txt(224,37,'＋')+txt(284,60,'↓')+
     rect(88,76,86,32,i===3?'#f8ce8a':'#d9e9df')+txt(131,97,'MLP')+txt(199,96,'←')+
     rect(41,77,30,30,i===3?'#f8ce8a':'#e9dfca',15)+txt(56,97,'＋')+txt(26,97,'←')+txt(147,121,'原路加回','#a84c24',12),134)+
    note(descriptions[i]+'<br><b>'+vec(states[i],3)+'</b>'),
    '这种把原输入直接加回的结构叫残差连接。注意力可以跨位置读，小网络逐个位置处理。许多层之后，最后一格才经词表输出层得到候选分数。',
    '教学层省略归一化和偏置。把注意力相加后的三个数记作 a、b、c。小网络先算 u = max(0, a − c)，v = max(0, b + c)，再加回 [0.2v, 0.2u, 0.1v]。实际模型常有 RMSNorm 或 LayerNorm，以及更宽的门控网络。')
  }),

  scene('读出','从一行数字到下一个词，还差哪一步？','让「毛球」的最终向量给三枚候选打分。试着让头 B 休息，看一处改动怎样一路传到下一个词。',s=>{
   const both=s.second!==0,m=D.readout(both),words=['跑','滚','跳'];
   const stage=s.pass??3;
   const steps=[
    ['两头的输出',vec(m.joined),'先把两头读回的标量拼在一起。'],
    ['叠层后的向量',vec(m.next),'投影后加回原输入，再经上一幕的小网络。'],
    ['三个词表分数',vec(m.logits),'三个候选各有一列权重。向量跟每列做点积。'],
    ['选择最高分','「'+words[m.winner]+'」','这次采用贪心解码，选得分最高的一枚。']
   ];
   const guide=steps[stage];
   const track=steps.map(([name,result],i)=>{
    const y=i*44+2;
    return rect(4,y,314,36,i===stage?'#174e45':i<stage?'#d9e8d9':'#eee8d8',9)+
     txt(14,y+23,name,i===stage?'#ffedc5':'#244f43',13,'start')+
     txt(308,y+23,i<=stage?result:'？',i===stage?'#fffdf0':'#244f43',14,'end')+
     (i===3?'':curve('M161 '+(y+36)+' v7','#ae6c36',2.5))
   }).join('');
   return chart(options('second',['头 B 清零','两头一起'],+both)+
    drawing('从合并到选词。'+guide.join('，'),track,173)+
    options('pass',['拼接','叠层','打分','选词'],stage)+
    (stage===3?bars(words,m.probs,1,pct,m.winner):'')+note(guide[2]),
    '设末行是 [a, b, c]。三张候选牌的分数分别取 b、0.8 × c、0.25 × a。只关掉头 B，最高分从「跑」换成「滚」。这三条柱子是词表概率，前面的连线是对输入位置的注意力。',
    '沿用前面同一份三维输入和两头的投影表。教学输出矩阵的三列是 [0, 1, 0]、[0, 0, 0.8]、[0.25, 0, 0]。为了能手算，只读出三个候选并省掉最终归一化。真实模型一般从更大的词表读出，不能据这个干预推断某个头在真实模型中的唯一作用。')
  }),
  scene('再读','同一串、两串，谁来问谁？','雪团带来一封日文信。Koko 正在写中文译文。查询来自译文，而提供线索的地方可以不同。',s=>{
   const j=s.bank||0;
   return chart(options('bank',['自注意力','交叉注意力'],j)+
    drawing('查询来自译文，键值来自'+(j?'原文':'译文已写部分'),
     txt(23,19,'Q')+rect(52,1,218,31,'#d5e8df')+txt(161,22,'译文 · 小猫在追')+
     [57,161,265].map((x,i)=>curve('M161 33 Q161 62 '+x+' 80',j?'#ad5029':'#28735e',2.5)+
      rect(x-47,81,94,32,j?'#f8d5ad':'#d5e8df')+txt(x,102,(j?['猫が','毛糸玉を','追う']:['小猫','在','追'])[i])).join('')+
     txt(161,138,j?'K、V 来自已经读完的日文原文':'K、V 来自已写下的中文'),145)+
    note(j?'译文的 Q → 原文的 K、V':'译文的 Q → 译文的 K、V'),
    j?'编码器已经读完原文。解码器用自己的查询去取原文的内容，这叫交叉注意力。图中按短语分格。':'自注意力的查询、键、值来自同一序列。写译文这一侧通常还需要遮挡未来的译文。',
    '原始 Transformer 的解码器两种注意力都有。只有解码器的语言模型也可以把源文和指令一同放在提示里翻译，这种方案未必有独立交叉注意力层。是否因果和是否跨序列是两个问题。')
  }),
  scene('新线索','再写一枚，旧词要重新算吗？','回到「小猫｜追｜毛球」，把刚才选中的词元接在后面。固定模型、位置与前缀，旧三格的 K、V 能留下吗？',s=>{
   const use=s.reuse!==0,both=s.second!==0,chosen=['跑','滚','跳'][D.readout(both).winner];
   return chart(equation((both?'两头一起':'头 B 清零')+'　→　接回「'+chosen+'」')+options('reuse',['重算整个前缀','留下 KV'],+use)+
    `<div class="dr-cache">${['小猫','追','毛球',chosen].map((w,i)=>`<span class="${use&&i<3?'kept':''}"><strong>${w}</strong><b>K</b><b>V</b><small>${use&&i<3?'沿用':'计算'}</small></span>`).join('')}</div>`+
    row(item('本轮算 K、V',(use?'1':'4')+' 格','pine'),item('新 Q 可以看','4 格','coral')),
    '未来被遮住，追加一枚不会改变原位置已算好的 K、V。留下它们就能省掉旧格的投影。新查询依然要读允许访问的旧内容。',
    '在相同参数、位置、前缀与注意力规则下复用，逐层结果可保持一致。KV 缓存会占显存。每个头也可能只看局部窗口或共享键值。FlashAttention 则通过分块减少中间读写，可以和 KV 缓存同时用。')
  },ask('改写前缀「小猫｜追｜毛球」为「小猫｜抱｜毛球」。哪部分旧 KV 仍能保证逐层沿用？',['三格都能','第一和第三格','只有第一格'],2,['第二格已被改写。','第三格的字没换，但在深层可能已经读过第二格。','相同的连续前缀只有「小猫」。改动处及其后面的表示都可能改变。']))
 ];

 function meter(data){
  const colors={queue:'#acada1',setup:'#d4b48d',read:'#287563',other:'#cb662e',write:'#7f78a7'};
  const p=15+292*data.ttft/data.last,label=Math.max(70,Math.min(254,p));
  return drawing('第一枚 '+data.ttft+' 毫秒，最后一枚 '+data.last+' 毫秒',
   data.track.map(st=>rect(15+292*st.start/data.last,40,292*st.duration/data.last,26,colors[st.type],0)).join('')+
   curve('M'+p+' 70 V31 L'+label+' 25','#963c1a',2)+
   txt(label,17,'第一枚 '+data.ttft+' ms','#963c1a')+txt(14,88,'0 ms','#644932',13,'start')+
   txt(308,88,'末尾 '+data.last+' ms','#644932',13,'end'),98)+
   `<div class="dr-legend">${[['queue','排队'],['setup','准备'],['read','读信'],['other','报站'],['write','续写']].filter(([k])=>data.track.some(e=>e.type===k)).map(([k,text])=>`<span><i style="background:${colors[k]}"></i>${text}</span>`).join('')}</div>`
 }

 // In both diagrams time is measured on a fixed common scale. Account for
 // the closing announcement even though the first token is already visible.
 function shared(data,max){
  const x=t=>12+296*t/max,last=data.calls.at(-1),a=data.ttft;
  const timeline=[0,max/4,max/2,max*3/4,max].map((v,i)=>curve('M'+x(v)+' 39 V159','#e0d8c4',1)+txt(x(v),177,v,'#614d35',12,i===0?'start':i===4?'end':'middle')).join('');
  const chunks=data.track.map(o=>rect(x(o.start),49,x(o.end)-x(o.start),22,o.type==='read'?'#287563':o.type==='setup'?'#d1b890':'#e6ddca',0)).join('');
  const calls=[20,...data.calls],gap=data.otherGap;
  const marks=data.calls.map(t=>rect(x(t-20),107,x(t)-x(t-20),21,'#d97a43',2)+`<circle cx="${x(t)}" cy="118" fill="#974022" r="3.5"/>`).join('');
  const anchor=Math.min(247,Math.max(172,x(a)));
  const label=Math.max(69,Math.min(249,x(20)+296*gap/max/2));
  return drawing('Michi 首枚 '+a+' 毫秒，Koko 从第 20 毫秒开始，报站依次在 '+data.calls.join('、')+' 毫秒结束。',
   timeline+txt(12,23,'Michi · 读信','#1a5046',14,'start')+chunks+
   curve('M'+x(a)+' 77 V34 L'+anchor+' 28','#9a4021',2.3)+txt(anchor,21,'首枚 '+a+' ms','#963c1a',15)+
   txt(12,99,'Koko · 报站','#954023',14,'start')+rect(x(20),114,x(last)-x(20),7,'#efdfc9',2)+
   `<circle cx="${x(20)}" cy="118" fill="#fffaf1" stroke="#974022" stroke-width="2" r="3.5"/>`+marks+
   curve('M'+x(calls[0])+' 133 v6 H'+x(calls[1])+' v-6','#a34a23',1.5)+txt(label,155,'间隔 '+gap+' ms','#903f20',13)+
   txt(307,98,'单位 ms','#705637',12,'end')+
   `<g class="dr-cursor" transform="translate(12 0)"><path d="M0 40 V131" stroke="#133f3a" stroke-width="2.6"/><circle cx="0" cy="40" r="4" fill="#fff5bf" stroke="#133f3a" stroke-width="2"/></g>`,183)+
   `<div class="dr-clock" data-duration="${max}" data-calls="${data.calls.join(',')}" data-arrival="${a}">
     <div><button type="button" data-motion>慢放</button><input type="range" min="0" max="${last}" value="0" step="1" aria-label="拖动回看时间线，单位毫秒"><output>0 ms</output></div>
     <p>准备中　·　拖动圆点或点慢放</p></div>
    <div class="dr-fine">上次报站在 20 ms。此后依次在 ${data.calls.join('、')} ms 报完。</div>`
 }
 const lessonThree=[
  scene('首枚','光标闪了很久，是哪一步慢？','Koko 在等一句短评。先别改模型，分别加长输入和排队时间，盯住第一枚出现的红线。',s=>{
   const len=s.len??1,delay=s.queue||0,prompt=[128,1024,2048][len],queue=[0,100,300][delay];
   const data=D.schedule({prompt,queue,output:3});
   return chart(radio('输入词元',options('len',['128','1,024','2,048'],len))+radio('排队时间',options('queue',['0 ms','100 ms','300 ms'],delay))+meter(data)+
    note('第 1 枚　'+queue+' + 20 + '+prompt+' ÷ 4 = <b>'+data.ttft+' ms</b>'),
    'TTFT 是从发出请求到看到第一枚的时间。本例把网络时间设成 0，准备固定花 20 毫秒。预填充按每毫秒 4 枚处理输入，末位置给出第一枚。',
    '实际链路还可能包括排队、路由、网络、分词和采样。不同工具可能计到服务器生成、客户端首字节或第一枚可见词元，比较前要统一口径。')
  },ask('只把排队增加 100 ms，其他条件不变，谁会往后移？',['只有末尾','首枚和末尾都移'],1,['排队发生在预填充之前，第一枚也会晚。','整条时间线右移 100 ms，后续相邻词元间隔没变。'])),
  scene('间隔','三枚回信，为何只等两次续写？','输入固定 1,024 枚，准备和读信共花 276 ms。现在改输出长度，听听回信的节奏。',s=>{
   const idx=s.output??1,n=[1,3,6][idx],r=D.schedule({output:n});
   return chart(options('output',['写 1 枚','写 3 枚','写 6 枚'],idx)+meter(r)+
    `<div class="dr-pulses">${r.times.map((x,i)=>`<span style="--beat:${i}"><b>第 ${i+1} 枚</b>${x} ms</span>`).join('')}</div>`+
    note('末尾 = 276 + ('+n+' − 1) × 20 = <b>'+r.last+' ms</b>'),
    '预填充给了第一枚。第 2 枚开始才需要一轮轮解码。这里相邻两枚都隔 20 ms。增加输出长度不会使第一枚更早或更晚。',
    'ITL 是相邻两枚的时间差。若输出 N > 1，常用平均每枚输出时间 TPOT = (末枚时间 − 首枚时间) ÷ (N − 1)。只有一枚时没有可测间隔。平均值也可能掩盖一次很长的卡顿。')
  }),
  scene('复用','缓存省了时间，付出什么代价？','新查询要读取旧的键和值。一张卡存着 32 层、每层 8 个 KV 头、每头 128 维，每个数用 2 字节。',s=>{
   const j=s.klen??1,l=[512,1024,4096][j],k=s.kvheads??1,h=[1,8,32][k],n=D.kv(l,32,h,128,2)/1048576;
   return chart(radio('前缀长度',options('klen',['512','1,024','4,096'],j))+radio('KV 头数',options('kvheads',['1','8','32'],k))+
    bars(['键 K','值 V'],[n/2,n/2],1024,x=>fmt(x)+' MiB')+
    note('2 × '+l+' × 32 × '+h+' × 128 × 2 字节<br>合计 <b>'+n+' MiB</b>　·　每条序列'),
    '第一个 2 是键和值，最后的 2 是每个数占的字节。缓存跟着上下文长度增加。让多个查询头共用一组 K、V，可以减小它。',
    '1 MiB = 1,048,576 字节。这里恰好存下全长 K 和 V，不计分页碎片、元数据和量化比例。32 个查询头、8 个键值头是分组查询注意力 GQA 的一个例子。KV 头数通常由模型架构决定。')
  }),
  scene('插队','Michi 读长信时，Koko 会漏报站吗？','准备 20 ms 后读 1,024 枚，每毫秒读 4 枚。每读完一块，Koko 报站 20 ms。Michi 要在 350 ms 内拿到首枚，Koko 每两次报站相隔不能超过 100 ms。',s=>{
   const j=s.chunks??0,b=[1,2,4,8][j],r=D.schedule({blocks:b,output:1}),chunk=256/b;
   return chart(options('chunks',['整封','2 块','4 块','8 块'],j)+shared(r,480)+
    row(item('首枚 ≤ 350',r.ttft+' ms '+(r.ttft<=350?'✓':'超时'),r.ttft<=350?'pine':'coral'),item('间隔 ≤ 100',r.otherGap+' ms '+(r.otherGap<=100?'✓':'超时'),r.otherGap<=100?'pine':'coral'))+
    note('首枚　20 + 256 + '+(b-1)+' × 20 = '+r.ttft+'<br>报站间隔　'+chunk+' + 20 = '+r.otherGap+' ms'),
    '读一块，再花 20 ms 报一次站。把 256 ms 的读信时间切碎，Koko 能更早插进来。Michi 只等最后一块之前的报站。',
    '从 20 ms 时的上次报站算起。Michi 的首枚在 '+r.ttft+' ms 出现，最后一次报站在 '+r.calls.at(-1)+' ms 才结束，它占下方最后一个橙格。假设两种工作串行交替、分块等长且无切换开销。真实系统还要测并行度、显存压力和调度开销。')
  },ask('哪种分法同时守住两条时限？',['整封读','分 4 块','分 8 块'],1,['Michi 只等 276 ms，Koko 却要隔 276 ms。','首枚 336 ms，报站间隔 84 ms，两项都过。','间隔只有 52 ms，但首枚要等到 416 ms。'])),
  scene('新时限','换个班次，旧方案还灵吗？','新信只有 512 枚，共读 128 ms。准备 20 ms，每块后报站 20 ms。首枚限时收紧到 175 ms，两次报站仍不得相隔超过 100 ms。',s=>{
   const idx=s.plan??0,b=[1,2,4][idx],r=D.schedule({prompt:512,blocks:b,output:1});
   return chart(options('plan',['不分块','分 2 块','分 4 块'],idx)+shared(r,240)+
    note('读信共 128 ms　·　报站每次 20 ms<br>首枚 <b>'+r.ttft+' ms</b>　间隔 <b>'+r.otherGap+' ms</b>'),
    '比较同一张卡的两种等待时间。块数越多，报站越顺畅，但首枚之前要穿插的报站也越多。先满足约束，再选方案。',
    '这个小调度器把读信与报站交错。下一关会问，究竟哪种工作更受计算能力影响，哪种更容易卡在读写速度上。')
  },ask('Michi 和 Koko 都按时完成的最少块数是？',['1 块','4 块','2 块'],2,['128 + 20 = 148 ms，超过报站间隔限制。','首枚 20 + 128 + 60 = 208 ms，太迟。','首枚 168 ms，报站间隔 84 ms。只分两块就够了。']))
 ];
 return [lessonOne,lessonTwo,lessonThree]
})();
