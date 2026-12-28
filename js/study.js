/* Shared by the field, course book, laboratories and the self-contained build. */
window.createStudy=({app,nav,gearPic,face,esc,F,TOPIC})=>{
 const L=window.LESSONS,H=window.RESEARCH,M=window.Inference;
 const $=(s,el=app)=>el.querySelector(s), $$=(s,el=app)=>[...el.querySelectorAll(s)];
 const fmt=x=>x==null?'—':Number(x.toFixed(2)).toLocaleString('en-US');
 const pad=n=>String(n).padStart(2,'0');
 const cue=()=>window.Sfx?.play('pop',.21,1.3);
 const a=(url,label,style='')=>`<a class="${style}" href="${esc(url)}">${esc(label)}</a>`;
 const btn=(key,val,label,active,extra='')=>`<button type="button" data-${key}="${val}" ${active==null?'':'aria-pressed="'+(!!active)+'"'} ${extra}>${label}</button>`;
 const row=(key,options,val)=>`<div class="ix-options">${options.map((s,i)=>btn(key,i,esc(s),i===val)).join('')}</div>`;
 const line=(cells,chosen=-1)=>`<div class="ix-flow">${cells.map((x,i)=>`<b class="${chosen===i?'ix-here':''}">${esc(x)}</b>`).join('')}</div>`;
 const bars=(data,unit='',max=Math.max(...data.map(x=>x[1]),.01))=>`<div class="ix-bars">${data.map(([name,x])=>`<div><span>${esc(name)}</span><i><em style="width:${Math.min(100,Math.max(0,x/max*100))}%"></em></i><b>${fmt(x)}${unit}</b></div>`).join('')}</div>`;
 const number=(label,value)=>`<span><small>${esc(label)}</small><b>${esc(value)}</b></span>`;
 const readout=(...nums)=>`<div class="ix-nums">${nums.map(pair=>number(...pair)).join('')}</div>`;
 const voice=(name,text)=>`<div class="ix-voice">${face(name)}<p>${esc(text)}</p></div>`;
 const outcome=(text)=>`<p class="ix-out" role="status">${esc(text)}</p>`;
 const arrow=`<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7"><path d="M3 10h14m-6-6 6 6-6 6"/></svg>`;
 const header=(tag,title,text,art,where)=>`<header class="ix-cover z${art}"><div><small>${esc(tag)}</small><h1>${esc(title)}</h1><p>${esc(text)}</p></div>${where||''}</header>`;
 const navs=(i=0)=>`<div class="ix-nav">${a('#journey-f'+(i+1),'请求全程')+a('#history-f'+(i+1),'技术年表')+a('#bench-f'+(i+1),'基准测试')+a('#book','课程手册')+a('#play-f'+(i+1),'回到迷宫')}</div>`;
 const shell=(i,body)=>{app.innerHTML=nav('book')+`<main class="ix ix-main">${navs(i)}${body}</main>`};
 const gridLink=(i,more=false)=>`<div class="ix-links">${a('#lens-f'+(i+1),'架构图解')+a('#lab-f'+(i+1),'做实验')+a('#history-f'+(i+1),'技术演进')+(more?a('#bench-f'+(i+1),'测一测'):'')}</div>`;
 const ext=([kind,title,url,note])=>`<li><span>${esc(kind)}</span><div><a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(title)} ↗</a><p>${esc(note)}</p></div></li>`;
 const sources=(items,details=false)=>{
  const seen=new Set(),list=items.filter(x=>!seen.has(x[2])&&seen.add(x[2]));
  const title=`参考资料 <small>References · ${list.length}</small>`,html=`<ul class="ix-sources">${list.map(ext).join('')}</ul>`;
  return details?`<details class="ix ix-ref"><summary>${title}</summary>${html}</details>`:`<section class="ix ix-ref"><h2>${title}</h2>${html}</section>`
 };
 const sourceOf=x=>[x.kind,x.paper,x.source,x.year+' · '+x.test];
 const courses=[
  [[1,2],'Stanford CME 295 · 2025 第一讲 Transformer 架构','https://www.youtube.com/watch?v=Ub3GoFaUcds','用同一个句子从分词走到注意力。'],
  [[1,2],'Stanford CME 295 · 2025 第一讲图解','https://cme295.stanford.edu/slides/fall25-cme295-lecture1.pdf','对比词、子词和位置，跟着箭头追踪每个向量。'],
  [[1,2,4,11],'Stanford CS336 · 从零搭建语言模型','https://cs336.stanford.edu/spring2025/','看作业 1 的分词器与作业 2 的性能分析。'],
  [[3,4,7,9,10,11,12,13,14],'Stanford CS336 · 推理优化讲义','https://github.com/stanford-cs336/lectures/blob/main/lecture_10.py','先分清工作负载，再找计算、带宽与调度的限制。'],
  [[3,4,5,6,7,8,9,10,11,12,13,14,15],'Stanford CS336 · YouTube 公开课','https://www.youtube.com/watch?v=JuoVZkPBiKk&list=PLoROMvodv4rMqXOcazWaTUHhq-yembLCV','在课程列表找第 10 讲 Inference。比较预填充和解码分别在等什么。'],
  [[3,5,7,8,14],'DeepLearning.AI · SGLang 高效推理','https://www.deeplearning.ai/courses/efficient-inference-with-sglang-text-and-image-generation','比较同一条请求里的缓存与跨请求的前缀复用。'],
  [[5,6,9,12,13,15],'DeepLearning.AI · 用 vLLM 做推理','https://www.deeplearning.ai/courses/fast-and-efficient-llm-inference-with-vllm','从显存占用到部署，核对负载、质量和延迟。'],
  [[15],'Andrew Ng · Agentic AI','https://www.deeplearning.ai/courses/agentic-ai','延伸到多步任务，练习评估与错误分析。']
 ];
 const refList=i=>[...L[i].sources,...courses.filter(x=>x[0].includes(i+1)).map(([,title,url,note])=>['课程',title,url,note]),...H.filter(x=>x.f===i+1).map(sourceOf)];
 const refs=(i,small=false)=>sources(refList(i),small);
 const nameLink=(i)=>a('#lens-f'+(i+1),pad(i+1)+'  '+TOPIC[i]);
 const dictionary=L.flatMap(d=>d.terms.map(([cn,en,def])=>[cn,en,def,d.floor]));
 const termCard=([cn,en,def,floor])=>`<details class="ix-term"><summary>${esc(cn)} <small>${esc(en)}</small></summary><p>${esc(def)}</p>${floor?a('#lens-f'+floor,'第 '+floor+' 层图解 →'):''}</details>`;
 function glossary(i){
  return `<div class="ix ix-dict"><details><summary>中英术语 <small>Glossary · 本层 ${L[i].terms.length} 条</small></summary>
   <input type="search" placeholder="搜全书，如 KV、分词、Head" aria-label="按中文或英文搜索全书术语" maxlength="64">
   <div class="ix-words" data-floor="${i}">${L[i].terms.map(termCard).join('')}</div></details></div>`
 }
 document.addEventListener('input',ev=>{
  const el=ev.target;if(!el.matches('.ix-dict input'))return;
  const words=el.nextElementSibling,q=el.value.trim().toLowerCase();
  const rows=q?dictionary.filter(r=>r.slice(0,2).join(' ').toLowerCase().includes(q)):L[+words.dataset.floor].terms;
  words.innerHTML=rows.map(termCard).join('')||'<p>没有匹配的词条，试试中文名或缩写。</p>'
 });
 function circuit(i,j,link=true){
  const rooms=L[i].rooms;
  return `<div class="ix-circuit n${rooms.length}" aria-label="本层架构图">${rooms.map(([cn,en],k)=>{
   const lab=`<em>${pad(k+1)}</em><b>${esc(cn)}</b><small>${esc(en)}</small>`;
   return (link?`<a href="#lens-f${i+1}-${k+1}" ${j===k?'aria-current="step"':''}>${lab}</a>`:btn('room',k,lab,j===k))+(k<rooms.length-1?arrow:'')
  }).join('')}</div>`
 }
 const runtime=[
  '角色和正文 → 词元编号','词元向量 → 上下文表示','提示词 → 首词元与续写','参数与算子 → 计算下界','历史位置 → 可复用的键值','客户端请求 → 服务响应','等待队列 → 在跑的批次','相同开头 → 复用的计算','浮点权重 → 低位表示','候选草稿 → 核验后的输出','CPU 工单 → GPU 时间线','专家选择 → 合并的表示','已读提示 → 异机续写','队列与前缀 → 目标副本','请求记录 → 达标成本'
 ];
 function entry(i){
  return `<div class="ix ix-entry"><div class="ix-entry-title">${gearPic(i)}<div><b>第 ${i+1} 层 · ${TOPIC[i]}</b><small>${esc(F[i].e)}</small></div></div>
   <p>${esc(L[i].problem)}</p>${circuit(i,-1)}
   <div class="ix-links">${a('#lens-f'+(i+1),'逐步拆解')+a('#journey-f'+(i+1),'看完整请求')}<button class="btn" data-explore>进入迷宫 ${arrow}</button></div></div>`
 }
 const design=[
 ['同一份文本，换分词表会怎样？','固定正文和消息模板，分别用目标模型的分词器编码，再还原。','按语言分组，比较每条词元数、编码用时与还原差异。规范化可能改变原串。'],
 ['遮住未来真的有效吗？','固定模型并关闭随机失活，只改后半段输入。在同一层比较前半段的表示。','因果模型前半段应在数值容差内一致。记录最大绝对误差，再测序列长度翻倍后的延迟。'],
 ['长输入会不会卡住输出？','固定到达时间和输入，比较整段与 2、4、8 块。','同报首词元延迟和最慢词元间隔。一次达标不代表高并发也达标。'],
 ['哪种资源限制速度？','固定精度和序列长度，只改变批大小。预热后采集运算量、搬运字节与耗时。','把实测带宽和计算利用率放在一起看。下界与实测的差距还可能来自启动或通信。'],
 ['按块分配省了多少？','固定长度分布和键值头数，仅改变每块可放的位置数。','记录有效字节、分配峰值、尾块浪费和输出速度。小块也会增加管理开销。'],
 ['第一次慢在哪？','对同一个已配置的服务，分开测冷启动与预热后的相同请求。','分别计加载、排队、首词元和末词元时间。不要把加载成本悄悄算进每次解码。'],
 ['随时补位一定更快吗？','先回放长短混合请求，再回放等长请求，分别开关逐轮补位。','固定座位数，记录空转比例、总完成时间和短请求的等待。'],
 ['相同前缀值得缓存吗？','依次重复讲义，比较冷缓存、热缓存和更改首词元三组。','记录命中位置数、首词元延迟与内存占用。命中比例和提速比例一般不同。'],
 ['压缩后还能准确抄写吗？','相同模型与校准集，比较三种位宽。另留一组长编号做盲测。','同报精确匹配率、峰值显存和吞吐。若质量不合格，不计为胜出。'],
 ['草稿要猜多长？','用原始解码作对照，分别在代码、对话任务上改变草稿长度和并发。','同报每轮接受的词元、核验开销和每秒确认的词元数。采样场景要检验分布。'],
 ['重放图能消掉空隙吗？','预热相同形状，分别记录普通执行和图重放的主机、设备时间线。','比较空隙和端到端时延，单列首次捕获开销，测动态形状的回退比例。'],
 ['复制热门专家有用吗？','保持专家选择不变，比较原布局和同权重副本布局。','记录最忙设备的词元数、跨卡字节、显存峰值和整层耗时，核对输出一致性。'],
 ['跨机交接划算吗？','固定总卡数和请求，比较合部署与分部署，扫描可用带宽。','记录缓存体积、可重叠的时间、两阶段排队以及达标吞吐量。'],
 ['什么时候应该放弃命中？','对同一批前缀流量逐步增加热门副本积压，比较轮询、最长前缀和负载感知。','同时观察命中率、首词元第 95 百分位和各副本队列，定位改派阈值。'],
 ['便宜的机器真的省钱吗？','固定任务、流量与质量门槛，比较同一时间窗口的两组请求日志。','逐条联合检查，除以实际窗口得到有效吞吐，再算每千条达标成本。']
 ];
 function protocol(i){
  const [q,plan,measure]=design[i];
  return `<section class="ix ix-plan"><small>实验设计 · Experiment</small><h3>${esc(q)}</h3><p>${esc(plan)}</p>
   <b>基准测试 · Benchmark</b><p>${esc(measure)}</p><div class="ix-links">${a('#bench-f'+(i+1),'练习读测试记录')+a('#history-f'+(i+1),'找相关论文')}</div></section>`
 }
 function exercise(i){
  return `<section class="ix ix-work"><h2>在这一层试一试</h2><div class="ix-run"></div></section>`
 }
 function mountExercise(root,i){
  const run=$('.ix-run',root);
  if(!run)return;
  if(i===2||i===13){window.Workshop.mount(run,i);return}
  const [title,buttons,,setup,why]=window.Workshop.examples[i];
  const pick=(j)=>{
   run.innerHTML=`<h3>${esc(title)}</h3><p>${esc(setup)}</p>${row('case',buttons,j)}<div class="sample-result">${window.Workshop.calculate(i,j)}</div><p>${esc(why)}</p>`;
   $$('[data-case]',run).forEach(b=>b.onclick=()=>{cue();pick(+b.dataset.case);$('[data-case="'+b.dataset.case+'"]',run).focus({preventScroll:true})})
  };
  pick(0)
 }
 // Small diagrams keep the example and the selected operation in view.
 const atoms=(cells,mark=-1)=>`<div class="ix-atoms">${cells.map((x,k)=>`<span class="${mark===k?'selected':''}">${esc(x)}</span>`).join('')}</div>`;
 // Use the tokenizer itself to draw all snapshots. A join redraws one
 // wider token while each unmerged character keeps its own tile.
 function mergeSteps(active){
  const stages=[0,1,2].map(n=>{
   const tiles=M.tokens(n,0).map(t=>`<span style="grid-column:span ${t.word.length}">${esc(t.word)}</span>`).join('');
   return `<b class="${n===active?'ix-here':''}" aria-label="${['起点','第一次合并','第二次合并'][n]}，${4-n} 枚">${tiles}</b>`
  });
  return `<div class="ix-flow ix-merges">${stages.join('')}</div>`
 }
 function tokenLab(k,s){
  const parts=M.tokens(k===2?2:s.merge,s.flip),txt=parts.map(x=>x.word).join('');
  if(k===0)return row('template',['只看正文','加角色标记'],s.template)+atoms(s.template?['〈用户〉',txt,'〈结束〉','〈助手〉']:[txt])+outcome(s.template?'标记也会占用上下文。具体标记由模型模板决定。':'这里看不到谁发了消息，也不知道下一句由谁回答。');
  if(k===1)return row('merge',['起点','合并一次','合并两次'],s.merge)+mergeSteps(s.merge)+atoms(parts.map(x=>x.word+' · '+x.id))+outcome('教学词表切出 '+parts.length+' 枚词元。'+['先合并相邻的「鲑」「鱼」，听听铃声。','还剩「饭」和「团」。再合并一次，听听哪两枚留下了。','「鲑鱼」和「饭团」各有一个编号，所以响两声。'][s.merge]);
  if(k===2)return row('flip',['原顺序','调换位置'],s.flip)+parts.map((x,j)=>line(['位置 '+(j+1),x.word,'ID '+x.id,x.id===17?'[0.2, 0.8]':'[0.9, −0.3]'],j+1)).join('')+outcome('同一编号仍取出同一行，位置信息随后参与注意力计算。');
  if(k===3){
   const t=[.5,1,2][s.temp];
   return row('temp',['温度 0.5','温度 1','温度 2'],s.temp)+bars(M.softmax([2,1,0],t).map((x,j)=>[['好 · 2','香 · 1','凉 · 0'][j],100*x]),'%',100)+outcome('先算 exp(分数 ÷ '+t+')，再除以三项之和。贪心仍选「好」。')
  }
  return row('gen',['首词元','续写一步','再写一步'],s.gen)+line(['鲑鱼／饭团','好','吃','！'].slice(0,2+s.gen),s.gen+1)+outcome(['读完输入，选出「好」。','把「好」送回模型，选出「吃」。','把「吃」送回模型，选出「！」。达到三枚上限，显示「好吃！」。'][s.gen])
 }
 function attLab(k,s){
  const q=s.query,mode=s.mode,head=s.head;
  const words=['小猫','追','毛球'],src=mode===2?['cat','chases','ball']:words;
  const read=(r,h)=>M.attention(r,h,mode);
  const x=read(q,head),x0=read(q,0),x1=read(q,1);
  const table=`<table class="ix-matrix"><caption>查询行 ↓　键列 →　未舍入时行和为 100%</caption>
   <thead><tr><th>Q ＼ K</th>${src.map(w=>'<th>'+w+'</th>').join('')}<th>输出</th></tr></thead>
   <tbody>${words.map((w,r)=>{
    const z=read(r,head);
    return `<tr class="${r===q?'chosen':''}"><th>${btn('query',r,w,r===q)}</th>${z.weights.map(p=>p?`<td style="background:rgba(61,140,112,${.08+.42*p})">${fmt(p*100)}%</td>`:'<td class="ix-ban">遮住</td>').join('')}<td>${fmt(z.out)}</td></tr>`
   }).join('')}</tbody></table>`;
  if(k===0){
   const flip=s.flip,order=flip?[...words].reverse():words,theta=flip?30:-30;
   return row('flip',['小猫追毛球','毛球追小猫'],flip)+atoms(order.map((w,i)=>w+' · '+(i+1)),flip?2:0)+
    `<svg class="ix-rotation" viewBox="0 0 320 106" role="img" aria-label="小猫相对追的位置旋转了 ${theta} 度"><circle cx="64" cy="53" r="45"/><path d="M15 53h98M64 5v96" stroke-dasharray="3 4"/><path class="ix-ray" d="M64 53h44l-8-5m8 5-8 5" transform="rotate(${-theta} 64 53)"/><text x="133" y="43">相对「追」的偏移</text><text x="133" y="73">${flip?'+1 格  ·  +30°':'−1 格  ·  −30°'}</text></svg>`+
    outcome('只演示旋转带来的相对角度。下一步使用另一组给定的向量。')
  }
  if(k===5)return line(['输入 X','归一化','多头注意力','加回 X'],2)+line(['结果 Y','归一化','前馈网络','加回 Y'],2)+row('heads',['1 个头','4 个头','8 个头'],s.heads)+atoms(Array([1,4,8][s.heads]).fill(512/[1,4,8][s.heads]+' 维'))+outcome('拼接后仍是 512 维。重复 N 层，再经最终归一化和输出层得到词表分数。');
  const opt=row('mode',['因果自注意力','双向自注意力','交叉注意力'],mode);
  const note=['只读自己和过去，适合逐个生成。','整句可见，用于双向编码。','译文发出查询，读取英文原句的键和值。这里假设完整原文可见。'][mode];
  const controls=opt+`<p>${note} 点行首换查询。${q===1&&mode!==2?'看「追」这一行，再切换因果和双向，对比「毛球」一列。':q===2&&mode!==2?'末行没有未来列。点「追」再比较两种自注意力。':''}</p>`+row('head',['观察头 A','观察头 B'],head);
  const calc=`<p>Q = [${x.q.join(', ')}]　·　键维度 dₖ = 2</p>`+src.map((w,j)=>line([w,'K ['+x.keys[j].join(', ')+']','V '+x.values[j]])).join('');
  if(k===1)return opt+`<p>${note}</p>`+row('query',words,q)+calc+outcome('教学投影取二维查询和键、一维值。Q 来自「'+words[q]+'」，K、V 来自「'+src.join('／')+'」。');
  const scores=x.scores.map(y=>isFinite(y)?fmt(y):'−∞');
  if(k===2)return controls+table+`<p>当前 Q = [${x.q.join(', ')}]。各列先算 Q · K ÷ √2。只有因果模式会遮住未来。</p>`+atoms(scores)+`<details><summary>逐项验算</summary>${x.keys.map(([u,v],j)=>`<p>${src[j]}　(${x.q[0]} × ${u} + ${x.q[1]} × ${v}) ÷ √2 → ${isFinite(x.scores[j])?scores[j]:fmt((x.q[0]*u+x.q[1]*v)/Math.sqrt(2))+"，遮住未来 → −∞"}</p>`).join('')}</details>`;
  if(k===3)return controls+table+outcome('Softmax(['+scores.join(', ')+']) × V → '+x.weights.map((p,j)=>+p.toFixed(4)+' × '+x.values[j]).join(' + ')+' ≈ '+fmt(x.out)+'。显示值经四舍五入。');
  return row('query',words,q)+row('multi',['单头','双头'],s.multi)+`<div class="ix-heads">${[x0,x1].slice(0,1+s.multi).map((z,j)=>`<div><b>头 ${j?'B':'A'}　Q [${z.q.join(', ')}]</b>${bars(z.weights.map((p,i)=>[src[i],100*p]),'%',100)}<b>加权和 ${fmt(z.out)}</b></div>`).join('')}</div>`+
   outcome((s.multi?'拼接 ['+fmt(x0.out)+', '+fmt(x1.out)+']，示例投影取 0.6 × A + 0.4 × B ≈ '+fmt(.6*x0.out+.4*x1.out):'单头输出 ['+fmt(x0.out)+']')+'。双头模式中每个头有各自的 Q、K、V 投影。若共用一套键和值，就是多查询注意力（MQA）。')
 }
 // Stage-specific probes use the same numbers as the story in each room.
 function probe(i,k,v){
  const choose=labels=>row('choice',labels,v);
  if(i===2&&k===0){
   const delay=[0,50,100][v];
   return choose(['立即接单','等 50 ms','等 100 ms'])+line(['预算 350 ms','排队 '+delay,'准备 20','可用 '+(330-delay)])+outcome(delay>74?'即使连续预填充 256 ms 也会超时。':'连续读取可行。穿插报站还需额外时间。')
  }
  if(i===2&&k===3){
   const n=[1,2,6][v];
   return choose(['生成 1 枚','生成 2 枚','生成 6 枚'])+line(['首枚 336 ms','再跑 '+(n-1)+' 轮','末枚 '+(336+20*(n-1))+' ms'])+outcome('固定分成 4 块。这里假设后续每轮独占 20 ms，没有排队或网络开销。')
  }
  if(i===3&&k===0||i===8&&k===0){
   const bits=[16,8,4][v],gb=(i===3?7:70)*bits/8,cap=i===3?16:48;
   return choose(['16 位','8 位','4 位'])+bars([['权重净额',gb],['预算',cap]],' GB')+outcome(gb>cap?'超出 '+(gb-cap)+' GB。':'剩余 '+(cap-gb)+' GB，还要留出缩放系数、激活和缓存空间。')
  }
  if(i===3&&k===2)return choose(['算一行','共用两行'])+line(['权重 [2, 3]','[4, 1]','8 + 3 = 11'],2)+(v?line(['相同权重','[1, 2]','2 + 6 = 8'],2):'')+outcome('一个理想批次里从显存读入一次权重，供 '+(v+1)+' 行输入复用。')
  if(i===4&&k<2){
   const n=7+v;
   return choose(['读到第 7 格','送入第 8 格','再送入一格'])+atoms(Array.from({length:n},(_,j)=>'KV '+(j+1)),n-1)+line(['Q '+n,'读 1–'+n,'预测位置 '+(n+1)])+outcome('高亮当前写入。之前的 '+(n-1)+' 组保持不变。')
  }
  if(i===5&&k===0)return choose(['首次加载','服务已就绪'])+bars([['加载',v?0:3],['排队',6],['服务',2]],' 秒',6)+outcome('请求共花 '+(v?8:11)+' 秒。多次测试要分别报告冷、热状态。')
  if(i===5&&k===1){
   const n=[60,300,600][v];
   return choose(['60 个请求','300 个请求','600 个请求'])+line(['60 秒窗口',n+' 次到达',n/60+' 次 / 秒'])+outcome('只有到达时刻，无法推算已经完成了多少。积压时尤其要同时记录两端。')
  }
  if(i===6&&k===0)return choose(['第 1 轮','第 2 轮结束','第 3 轮补位'])+line([['等 C、D','等 C、D','等 D'][v],['A、B 在跑','B 在跑','C、B 在跑'][v],v?'A 已离开':'尚无人离开'])+outcome(['需要记录每条请求的进度。','第一个座位刚空出来。','C 可以利用刚腾出的座位。'][v])
  if(i===7&&k===1){
   const n=[0,1,3][v];
   return choose(['前四枚相同','第二枚分叉','第四枚分叉'])+atoms(['须','知','正','文','甲'])+atoms(['须',v===1?'要':'知','正',v===2?'本':'文','乙'],v?n:4)+outcome('每格一枚词元。末尾的甲、乙代表各自的问题。高亮第一处分叉，按单枚匹配可复用 '+(v?n:4)+' 枚。后面再遇到相同字，前文也已不同。')
  }
  if(i===8&&k<3){
   const w=[.53,.71,1.4][v],q=Math.round(w/.2);
   return choose(['权重 0.53','权重 0.71','权重 1.4'])+line([fmt(w)+' ÷ 0.2','舍入为 '+q,'还原 '+fmt(q*.2)])+outcome('最大值固定为 1.4，刻度间距为 0.2。还原误差 '+fmt(Math.abs(w-q*.2))+'。')
  }
  if(i===8&&k===3)return choose(['答对 97 题','答对 99 题'])+line(['35 GB 权重','另加约 1.09 GB','质量 '+(v?99:97)+'%'])+outcome(v?'达到质量门槛。保留运行空间后再测时延。':'容量达标，质量不通过。请再校准或提高位宽。')
  if(i===9&&k===0)return choose(['只写两枚','猜到第三枚','把第四枚也猜完'])+atoms(['小猫','想','睡','了'].slice(0,2+v),1+v)+outcome('这台草稿模型按自回归方式起草。现在共猜了 '+(2+v)+' 枚，目标模型还没确认任何一枚。')
  if(i===9&&k===1)return choose(['核验「睡」','核验「玩」'])+bars([['草稿 q',v?.2:.8],['目标 p',v?.6:.4]],'',1)+outcome('接受率 min(1, p ÷ q) = '+(v?'1。':'0.5。')+'这里只看第三个位置，假设前两枚都通过。')
  if(i===9&&k===3)return choose(['第一枚就拒绝','第三枚被拒','全部接受'])+line(['草稿 4 枚','推进 '+[1,3,5][v]+' 枚','平均 '+fmt(24/[1,3,5][v])+' ms / 枚'])+outcome('设本轮耗时 24 ms。拒绝时加一枚校正结果，全过时多采样一枚。')
  if(i===10&&k===3)return choose(['普通执行','重放图','重放但需等待数据'])+line(['准备 4 ms','执行 32 ms','额外等待 '+[0,0,3][v]+' ms'])+outcome(v===2?'若后 3 步各有 1 ms 必须等待，总计 39 ms。':'总计 36 ms。缩短已经被遮住的准备时间不会改变完成时间。')
  if(i===11&&k===3)return choose(['无额外通信','通信 2 单位','通信 5 单位'])+bars([['原来',10],['均衡后',6+[0,2,5][v]]],'',11)+outcome(v===2?'多花 1 个单位。要核对通信是否和计算重叠。':'净省 '+(v?2:4)+' 个时间单位，假设额外通信与计算串行。')
  if(i===12&&k===1){
   const n=[5000,10000,25000][v],gb=n*120000/1e9;
   return choose(['5 千枚','1 万枚','2.5 万枚'])+line(['每枚 120 kB',fmt(n)+' 枚',gb+' GB'])+outcome('有效带宽 10 GB/s 时，交接至少需要 '+fmt(gb*100)+' ms。这里 kB、GB 都按十进制。')
  }
  if(i===13&&k===0)return choose(['1 个有缓存','2 个有缓存','4 个有缓存'])+atoms(Array.from({length:8},(_,j)=>j<2**v?'有':'空'))+outcome('均匀随机路由时，命中概率 '+(2**v/8*100)+'%。增加副本也要付出存储成本。')
  if(i===14&&k<3){
   const first=[240,310,240][v],last=[420,490,460][v];
   return choose(['正常','排队变长','续写变慢'])+line(['首枚 '+first+' ms','末枚 '+last+' ms','每枚 '+((last-first)/5)+' ms'])+outcome(['两项都达标。','首枚超过 300 ms，平均续写通过。','首枚通过，但平均续写超过 40 ms。'][v])
  }
 }

 function demo(i,k,s){
  if(i===0)return tokenLab(k,s);
  if(i===1)return attLab(k,s);
  const v=s.choice,detail=probe(i,k,v);
  if(detail)return detail;
  switch(i){
   case 2:{
    const n=[1,2,4,8][v],r=Workshop.schedule(n,false,false);
    return row('choice',['整段','2 块','4 块','8 块'],v)+`<div class="ix-strip"><i style="flex:20"></i>${Array.from({length:n},()=>`<b style="flex:${r.step}"></b><em style="flex:20"></em>`).join('')}</div><small>灰色是准备，绿色是读入，橙色是报站。最后一次报站在首词元之后。</small>`+bars([['首词元',r.ttft],['最长间隔',r.gap]],' ms',440)+outcome((r.gap<=90&&r.ttft<=350?'两项目标都达标。':r.gap>90?'报站仍会停顿。':'首词元已超时。')+' 20 + 256 + '+(n-1)+' × 20 = '+r.ttft+' ms。')
   }
   case 3:{
    const a=v===1?1:2,b=v===2?2.5:5;
    return row('choice',['原始','算力 × 2','带宽 × 2'],v)+bars([['计算',a],['搬运',b]],' ms',5)+outcome('完全重叠时，下界为两项较大值 '+Math.max(a,b)+' ms。若只能串行，两项理想时间合计 '+(a+b)+' ms。')
   }
   case 4:{
    if(k===3){
     const size=[8,4][v],seq=[7,9,17],cap=seq.reduce((n,x)=>n+Math.ceil(x/size)*size,0);
     return row('choice',['每块 8 格','每块 4 格'],v)+seq.map((n,j)=>`<div class="ix-pages"><b>${n} 格</b>${Array.from({length:Math.ceil(n/size)},(_,p)=>`<span>${Array.from({length:size},(_,h)=>`<i class="${p*size+h<n?'used':''}"></i>`).join('')}</span>`).join('')}</div>`).join('')+outcome('共占 '+cap+' 格，空 '+(cap-33)+' 格。每个边框表示一个物理块。')
    }
    const h=[8,32,1][v];
    return row('choice',['分组 GQA','多头 MHA','多查询 MQA'],v)+line(['32 个查询头',h+' 个键值头',16*h+' KiB / 位置'])+readout(['读前文','7 组'],['新增','1 组'],['8 个位置',fmt(128*h)+' KiB'])+outcome('每位置 2 × 32 层 × '+h+' 头 × 128 维 × 2 字节。这里忽略分配开销。')
   }
   case 5:{
    const wait=[6,2,0][v];
    return row('choice',['等 6 秒','等 2 秒','不排队'],v)+line(['5 单 / 秒','等待 '+wait+' 秒','计算 2 秒','返回'])+bars([['排队',wait*5],['计算中',10]],' 单',30)+outcome('稳定时平均在途 '+5*(wait+2)+' 单。仅算服务就绪后的请求。')
   }
   case 6:{
    if(k===3)return row('choice',['仍有引用','全部释放'],v)+line(['A 离开',v?'腾出 2 块':'腾出 1 块',v?'C 可入批':'C 等 1 块'])+outcome('逻辑上空出一个座位，还需检查物理缓存够不够。');
    return row('choice',['整批等待','逐轮补位'],v)+['座位 1','座位 2'].map((name,j)=>atoms([name,...(v?['AACCDD','BBBBBB']:['AA····CC','BBBBBBDD'])[j]])).join('')+outcome(v?'6 轮走完。C、D 接替先前的 A。':'8 轮走完。点号是空座，4 ÷ 16 = 25% 空转。')
   }
   case 7:{
    const n=[0,900,896][v];
    return row('choice',['编号在前','讲义在前','只复用整块'],v)+line(['10 × 1,000','命中 9 × '+n,'重算 '+fmt(10000-9*n)])+bars([['已复用',9*n],['要处理',10000-9*n]],' 枚',10000)+outcome(v===2?'每块 16 枚。900 ÷ 16 向下取整得到 56 个完整块。':'只统计输入位置，仍需为每个人生成自己的回答。')
   }
   case 9:{
    const pass=v===1;
    return row('choice',['抽到 0.7','抽到 0.3'],v)+line(['候选「睡」','接受率 0.5',pass?'接受':'拒绝'])+atoms(pass?['小猫','想','睡','待验「了」']:['小猫','想','玩','丢弃「了」'],2)+outcome(pass?'还要继续核验下一枚。':'从校正分布补「玩」，原草稿后缀作废。已确认 3 枚。')
   }
   case 10:{
    const idle=v?4:16;
    return row('choice',['串行','提前准备'],v)+['CPU','GPU'].map((n,j)=>`<div class="ix-time"><small>${n}</small>${[...(v?['XX·X·X···','·XXXXXXXX']:['X··X··X··X··','·XX·XX·XX·XX'])[j]].map(x=>`<i class="${x==='X'?'used':''}"></i>`).join('')}</div>`).join('')+outcome('每格 4 ms。绿色代表忙碌。GPU 空闲 '+idle+' ms，总时长 '+(32+idle)+' ms。')
   }
   case 11:return row('choice',['不复制','复制专家甲'],v)+bars([['卡 A',v?6:10],['卡 B',v?6:2]],' 个',10)+outcome(v?'卡 B 算 4 个甲和 2 个乙。甲的副本要占额外显存。':'卡 B 做完 2 个任务后，还得等卡 A 做完。');
   case 12:{
    const rate=[10,25,50][v],ms=3000/rate;
    return row('choice',['10 GB/s','25 GB/s','50 GB/s'],v)+line(['预填充','传 3 GB','解码'])+bars([['毛收益',80],['传输耗时',ms]],' ms',300)+outcome(ms>80?'多等 '+(ms-80)+' ms。':'净省 '+(80-ms)+' ms。')
   }
   case 13:{
    const q=[200,130,40][v];
    return row('choice',['甲等 200 ms','甲等 130 ms','甲等 40 ms'],v)+bars([['甲 · 命中',30+q],['乙 · 未命中',160]],' ms',230)+outcome(q>130?'派给乙。甲的队列吃掉了缓存收益。':q===130?'恰好打平。':'派给甲。30 ms 处理时间加上排队仍占优。')
   }
   case 14:return row('choice',['只看租金','按达标数核算'],v)+bars([['方案甲',v?4:2],['方案乙',v?10/3:3]],v?' 美元 / 千封':' 美元 / 时',4)+outcome(v?'乙每小时多花 1 美元，但多送 400 封达标信。':'还不知道哪套方案每封达标信成本更低。')
  }
 }
 const init=()=>({choice:0,merge:0,flip:0,gen:0,template:0,query:1,mode:0,head:0,heads:2,multi:1,temp:1});
 function roomBody(i,k,s){
  const [cn,en,what,why,eg]=L[i].rooms[k];
  return `<div class="ix-room">
   <small>房间 ${pad(k+1)} / ${pad(L[i].rooms.length)}　·　${esc(en)}</small>
   <h2 tabindex="-1">${esc(cn)}</h2><p>${esc(what)}</p><p><b>为什么这样做　</b>${esc(why)}</p>
   <div class="ix-example"><small>跟 Koko 算一次 · 教学示例</small><p>${esc(eg)}</p>
    <div class="ix-demo">${demo(i,k,s)}</div></div></div>`
 }
 function bindDemo(root,i,k,s,changed){
  const box=$('.ix-demo',root);
  box.onclick=ev=>{
   const b=ev.target.closest('button');if(!b)return;
   const key=Object.keys(b.dataset)[0],val=+b.dataset[key];if(!Object.hasOwn(s,key))return;
   s[key]=val;
   const idx=$$('button',box).indexOf(b);
   box.innerHTML=demo(i,k,s);const next=$$('button',box)[idx];next?.focus({preventScroll:true});
   if(i===0&&k===1)Sfx.count(box,$$('.ix-atoms span',box));else cue();
   changed?.(k,s)
  }
 }
 function stone(i,n,room){
  const k=room??[0,i===1?2:1,L[i].rooms.length-1][n];
  return `<div class="ix ix-stone" data-k="${k}">${circuit(i,k,false)}<div class="ix-active">${roomBody(i,k,init())}</div>${room==null?glossary(i)+gridLink(i):""}</div>`
 }
 function attachStone(el,i,changed,saved,onRoom){
  const host=$('.ix-stone',el);if(!host)return;
  const show=k=>{
   const s=init();Sfx.cancel();
   $$('.ix-circuit button',host).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.room===k));
   $('.ix-active',host).innerHTML=roomBody(i,k,s);
   bindDemo(host,i,k,s,changed);onRoom?.(k,s)
  };
  $$('.ix-circuit button',host).forEach(b=>b.onclick=()=>{cue();show(+b.dataset.room)});
  const k=+host.dataset.k,state=init(),controls=$('.ix-demo',host);
  if(saved){
   for(const key of Object.keys(state)){
    const v=saved[key];
    if(Number.isInteger(v)&&controls.querySelector('[data-'+key+'="'+v+'"]'))state[key]=v
   }
   $('.ix-active',host).innerHTML=roomBody(i,k,state)
  }
  bindDemo(host,i,k,state,changed)
 }
 function architecture(i,k,open=false){
  const step=(x,y,w,f,n,label,caption)=>`<a href="#lens-f${f}-${n}" aria-label="${label} · ${caption}" ${i===f-1&&k===n-1?'aria-current="step"':''}><rect x="${x}" y="${y}" width="${w}" height="39" rx="8"/><text x="${x+w/2}" y="${y+16}">${label}</text><text class="ix-dim" x="${x+w/2}" y="${y+30}">${caption}</text></a>`;
  const wire=(d,repeat=false)=>`<path class="ix-wire ${repeat?'ix-repeat':''}" d="${d}"/>`;
  return `<details class="ix-arch-card" ${open?'open':''}><summary>模型内部路线 · 点组件进入对应房间</summary>
  <svg class="ix-arch" viewBox="0 0 350 304" role="group" aria-label="自回归 Transformer 数据流，虚线表示复用和循环">
   <defs><marker id="ix-end" viewBox="0 0 8 8" markerWidth="5" markerHeight="5" refX="7" refY="4" orient="auto-start-reverse"><path fill="#ad6539" d="M0 0 L8 4 L0 8Z"/></marker></defs>
   <rect class="ix-bg" x="34" y="61" width="305" height="178" rx="12"/>
   <text x="177" y="78" class="ix-dim">解码器层 × N　·　Decoder block</text>
   ${step(41,6,115,1,2,'分词 → 编号','Token IDs')+step(203,6,126,1,3,'查表 → 向量','Embedding')}
   ${wire('M156 25H201')+wire('M266 45V56H92V88')}
   ${step(46,90,92,2,2,'投影','Q · K · V')+step(157,90,78,2,1,'旋转 Q、K','RoPE')+step(253,90,75,5,2,'键值缓存','KV cache')}
   ${wire('M138 110H155')+wire('M235 110H251')+wire('M124 90V83H291V88')+wire('M196 129V138H92V149')+wire('M291 129V144H118V149',true)}
   ${step(46,151,92,2,3,'打分与掩码','QKᵀ / √d')+step(157,151,78,2,4,'加权读值','Softmax · V')+step(253,151,75,2,5,'合并头','Concat')}
   ${wire('M138 171H155')+wire('M314 129V147H216V149',true)+wire('M235 171H251')+wire('M292 190V210H256')}
   ${step(59,194,195,2,6,'残差与前馈网络','Residual · FFN')+wire('M130 233V249')}
   ${step(44,251,137,1,4,'词表打分与采样','Logits · Sample')+step(206,251,123,1,5,'输出一个词元','Next token')+wire('M181 270H204')+wire('M268 290V300H16V50H182V28',true)}
   <text transform="translate(9,180) rotate(-90)" class="ix-dim">未结束，送回新编号</text>
  </svg><small>投影后，Q 与 K 按位置旋转，V 保持原样。缓存写入旋转后的 K 和原始 V。读取 K 参与打分，读取 V 做加权和。虚线表示复用历史和下一轮输入。图中省略归一化等细节。</small></details>`
 }

 function lens(i,k=0){
  const d=L[i];if(k<0||k>=d.rooms.length)k=0;
  const prev=k>0?a('#lens-f'+(i+1)+'-'+k,'← 上一步'):a('#journey-f'+(i+1),'← 请求全程');
  const next=k<d.rooms.length-1?a('#lens-f'+(i+1)+'-'+(k+2),'下一步 · '+d.rooms[k+1][0]+' →','btn'):a('#lab-f'+(i+1),'去做实验 →','btn');
  const s=init();
  shell(i,header('第 '+pad(i+1)+' 层　/　'+F[i].n,TOPIC[i],runtime[i],F[i].ch+1)+
   voice(i%2?'michi':'koko',d.problem)+circuit(i,k)+
   `<div class="ix-prevnext">${prev}${next}</div><div class="ix-split"><div>${roomBody(i,k,s)}
    <div class="ix-prevnext">${prev}${next}</div></div>
    <aside>${[0,1,2,4].includes(i)?architecture(i,k,i===1):''}${glossary(i)}${protocol(i)}<div class="ix-links">${a('#book-f'+(i+1),'读完整讲解')+a('#guide-f'+(i+1),'通关手记')}</div></aside></div>
    ${i>1?exercise(i):''}<div class="ix-links">${a('#play-f'+(i+1),'进入本层迷宫','btn')+a('#lab-f'+(i+1),'挑战守护')+a('#history-f'+(i+1),'研究时间线')}</div>${refs(i)}`);
  bindDemo(app,i,k,s);
  if(i>1)mountExercise(app,i)
 }

 const trip=[
  ['写信','Input','消息怎样变成一次生成任务？','训练（Training）用样本调整参数。推理（Inference）用已有参数计算输出。这里追踪一个只做生成的解码器模型，权重已加载，Michi 要它给饭团写一句广告。',['用户消息','套用对话模板','加入助手起始符'],[6]],
  ['分词','Tokenize','显卡能直接读汉字吗？','中央处理器（CPU）运行与模型配套的分词器，把文字和角色标记转成词元编号。一个字可能拆成几枚，多个字也可能合成一枚。',['鲑 · 鱼 · 饭 · 团','鲑鱼 · 饭团','17 · 42'],[1]],
  ['派单','Schedule','为什么 GPU 还没开始算？','路由器选择副本，调度器检查剩余的计算和缓存空间。等候影响第一枚词元何时到达。真实服务还可能在生成中途暂停请求。',['路由 Router','队列 Queue','批次 Batch'],[14,7]],
  ['读信','Prefill','模型怎么把前文串起来？','预填充（Prefill）把编号查成向量。每层把位置信息用于注意力，按因果约束读前文，再通过前馈网络。各层留下键和值，后续可重复用。',['嵌入 + 位置','注意力 ↘ 存 KV','前馈网络','重复 N 层'],[2,3,5,8]],
  ['首枚','Sample','最后一行向量如何变成字？','输出投影给词表中每种可能的后续打分，选择策略决定用最高分还是按概率抽样。通常预填充的最后一个位置就能产生第一枚词元。',['末位置表示','词表分数 Logits','选择「好」'],[1,9,12]],
  ['续写','Decode','为什么不能一次算完？','常规自回归解码（Autoregressive decoding）要等上一步选定输入。每一步把新键值追加到缓存，读取历史，预测下一枚。分离部署还可能先搬一次缓存。',['送回「好」','读旧 KV + 写新 KV','选「吃」','↺ 送回「吃」'],[4,10,11,13]],
  ['送达','Stream','模型写完和读者看到是一回事吗？','流式响应（Streaming）可以边生成边发回。客户端逐步还原文本，有时要合并几枚词元才显示一个字。遇到停止条件就结束并归还资源。',['词元流','解码成文本','检查结束条件','释放请求'],[15]]
 ];
 function journey(i=0){
  const s={stage:0,prompt:1,wait:0,reuse:0,amount:1};
  shell(i,header('双猫快递　/　Inference walkthrough','一封信，模型怎么回？','跟着 Michi 的请求走一遍。点亮一个站点，看数据在这里变成了什么。',1)+
    '<section class="ix-atlas"></section>'+architecture(-1,-1)+'<h2>沿途的 15 个问题</h2><p>按学习顺序探索。不同模型和服务会选用不同的优化。</p><div class="ix-floors">'+
    L.map((x,i)=>`<a href="#lens-f${i+1}">${gearPic(i)}<div><b>${pad(i+1)} · ${TOPIC[i]}</b><small>${esc(x.problem)}</small></div></a>`).join('')+
    '</div>'+sources([0,1,2,5,7,14].flatMap(i=>L[i].sources.slice(0,2))));
  const el=$('.ix-atlas');
  function show(){
   const n=[256,1024,4096][s.prompt],out=[1,6,64][s.amount],q=s.wait*200,j=s.stage;
   const t=M.trace(n,out,q,s.reuse),[,,question,body,path,related]=trip[j];
   const steps=[n+' 枚输入，含一段背景资料。','正文示例仅展示其中四个字。','等了 '+q+' ms。','复用 '+t.cached+' 枚，还要处理 '+(n-t.cached)+' 枚。','从提交到现在共 '+fmt(t.ttft)+' ms。',out===1?'只要第一枚，这次跳过解码循环。':'还需 '+(out-1)+' 次解码，共 '+t.decode+' ms。','最后一枚在第 '+fmt(t.end)+' ms 抵达。'];
   el.innerHTML=`<div class="ix-circuit ix-trip">${trip.map(([a,b],i)=>btn('stage',i,`<em>${pad(i+1)}</em><b>${a}</b><small>${b}</small>`,i===j)+(i===6?'':arrow)).join('')}</div>
    <div class="ix-split"><section class="ix-room"><small>第 ${j+1} 站 · ${trip[j][1]}</small><h2>${question}</h2><p>${body}</p>
     ${line(path)}${voice(j%2?'michi':'koko',steps[j])}
     <div class="ix-prevnext">${j?btn('stage',j-1,'← 上一站'):'<span></span>'}${j<6?btn('stage',j+1,'下一站 · '+trip[j+1][0]+' →',null,'class="btn"'):a('#bench-f'+(i+1),'回放 40 封信 →','btn')}</div>
     <div class="ix-links">${related.map(f=>nameLink(f-1)).join('')}</div></section>
    <aside class="ix-plan"><small>改一项，观察时间轴 · 教学模拟</small>
     输入词元数${row('prompt',['256','1,024','4,096'],s.prompt)}
     输出词元数${row('amount',['1','6','64'],s.amount)}
     ${row('wait',['无排队','排队 200 ms'],s.wait)}${row('reuse',['冷缓存','前缀命中 75%'],s.reuse)}
     ${readout(['首枚 TTFT',t.ttft+' ms'],['末枚 E2E',t.end+' ms'])}
     ${bars([['模板分词',20],['排队',q],['预填充',t.pre],['续写',t.decode]],' ms')}
     <details><summary>计算假设</summary><p>CPU 固定 20 毫秒。每毫秒读 4 枚未命中词元，含首枚选择。后续每枚 20 毫秒。忽略传输和网络，线性模型只用于拆账。</p></details></aside></div>`
  }
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const key=Object.keys(b.dataset)[0];s[key]=+b.dataset[key];cue();show();const target=$('[data-'+key+'="'+s[key]+'"]',el);target?.focus({preventScroll:true});if(key==='stage'&&$('.ix-room',el).getBoundingClientRect().top<0)$('.ix-room',el).scrollIntoView({block:'start',behavior:'instant'})};
  show()
 }
 const eras=['全部年份','至 2023','2024','2025','2026'],tracks=['所有方向','模型结构','显存与内核','服务与评测'];
 const pairs=[
  ['长上下文','DeepSeek-V2 · MLA','DeepSeek-V4 · 混合注意力','在每个位置存更小的表示，和减少每一步要读的历史条目，针对的是两个不同的成本。点击右边的技术，试着切换三种注意力层。'],
  ['注意力内核','FlashAttention-3','FlashAttention-4','同是精确注意力，硬件换代后，瓶颈从哪里转移到了哪里？比较同一硬件上的基线后再谈优化幅度。'],
  ['跨机服务','DistServe','Mooncake','前者把读信和续写拆开部署，后者围绕分布式键值缓存组织调度。把缓存传输时间与减少的排队时间放在一起。'],
  ['缓存复用','RadixAttention','DemandKV','一个找相同开头，另一个研究怎样只取部分历史。命中同一个前缀并不说明可以安全地跳过某些位置。'],
  ['评测规则','MLPerf · Llama 2','MLPerf Inference v6.1','读两版任务、质量与延迟约束。即使都写每秒词元数，负载、模型和允许的优化也可能已经变化。']
 ];
 // Results belong to different experiments. Do not plot unlike baselines on one scale.
 const results={
  '分页注意力':['同等延迟下的服务吞吐','2–4 倍','vLLM 对比 FasterTransformer、Orca 等系统。模型、序列长度和解码方法会改变收益，不能据此断言单请求能快同样倍数。'],
  'DistServe':['两项延迟同时达标的请求容量','最高 7.4 倍','相对论文所测的已有系统，要求超过 90% 请求同时满足首枚和续写时限。先找到对应模型和工作负载，再看基线分配了多少张卡。'],
  'DeepSeek-V2 · MLA':['键值缓存用量','减少 93.3%','论文比较 DeepSeek-V2 与 DeepSeek 67B。两者的架构也不同，无法把完整模型的吞吐差都归因于 MLA。'],
  'FlashAttention-3':['H100 · FP16 注意力计算','最高 740 TFLOP/s','作者按每秒万亿次浮点运算报告内核吞吐。先对齐矩阵形状、数值精度和因果设置，才能和另一个内核比较。'],
  Mooncake:['实际流量回放的有效请求容量','提高 59%–498%','在满足服务目标时，相对论文选取的基线，收益随流量与基线变化。这是离线回放范围，文章还单列了线上集群结果。'],
  'FlashAttention-4':['B200 · BF16 内核加速比','最高 1.3 倍','相对 cuDNN 9.13。此处指标是同一硬件上两个实现的比值。上一代示例用另一张卡和另一种精度，无法把两个数字直接相除。'],
  'SPEED-Bench':['两个测试集分别回答什么？','任务多样性与并发','语义多样的样本检验不同内容下的草稿表现。吞吐测试集在不同并发下测速度。只在一种语言、一个批大小下测，容易把局部最优当成通用设置。'],
  DemandKV:['4 张 H200 · 达标吞吐','1.23–3.39 倍','相对 SGLang-HiCache。作者另报五项基准的宏平均准确率与全量缓存相当。复核时要分别看单项结果、模型与上下文长度，宏平均不能保证每道题都一致。']
 };
 const evidence=x=>{
  const r=results[x.title];return !r?'':`<div class="ix-evidence"><small>原文报告 · 未在游戏中复测</small><b>${r[0]}　<strong>${r[1]}</strong></b><p>${r[2]}</p></div>`
 };

 function archiveLab(x){
  if(x.title!=='DeepSeek-V4 · 混合注意力')return '';
  return `<div class="ix-example"><small>换一种层，看每头能读到什么</small><div class="ix-select-read"></div></div>`
 }
 function readMode(m){
  const old=['不可见','四合一，再选 8 条','128 合一，读 4 条'][m];
  return row('memory',['局部 SWA','筛选 CSA','压缩 HCA'],m)+
   line(['早期 512 枚',old],1)+line(['最近 128 枚','全部保留'],1)+
   outcome('教学简化，假设早期段恰好分组完成。'+['只看最近的 128 枚。','早期段压成 128 条，假设只选 8 条。共读 136 条。','早期段压成 4 条，全部取回。共读 132 条。'][m]+'忽略窗口与分组重合、索引与边界处理。条数不等于速度。')
 }

 function timeline(floor){
  let era=0,track=0,at=floor?H.findLastIndex(x=>x.f===floor):H.length-1,compare=0;
  if(at<0)at=0;
  shell(floor?floor-1:0,header('研究年表　/　1961 — 2026','推理怎么走到今天？','沿着问题走。点年份或技术，查看限制、设计取舍与实验。按所引版本标年，同年不分先后。',4)+
   '<div class="ix-archive"></div><section class="ix-room ix-compare"></section>'+sources(H.map(sourceOf),true));
  const el=$('.ix-archive'),cmp=$('.ix-compare');
  function show(){
   const ids=H.map((x,i)=>i).filter(i=>(!era||(era===1?H[i].year<2024:H[i].year===2022+era))&&(!track||H[i].theme===track-1));
   if(!ids.includes(at))at=ids[0];
   const x=H[at],j=ids.indexOf(at);
   el.innerHTML=`<div class="ix-filters">${row('era',eras,era)}${row('track',tracks,track)}</div>`+
   (!x?'<p class="ix-out">本期尚未收录该方向，换一个年份或选择所有方向。</p>':
    `<div class="ix-chron"><div class="ix-rail" aria-label="历史节点">${ids.map(id=>btn('node',id,`<time>${H[id].year}</time><span>${esc(H[id].title)}</span>`,id===at)).join('')}</div>
     <article class="ix-room"><div class="ix-postcard z${F[x.f-1].ch+1}">${gearPic(x.f-1)}<div><small>${x.year}　·　${esc(x.kind)}</small><h2>${esc(x.title)}</h2></div></div>
     <div class="ix-prevnext">${j>0?btn('node',ids[j-1],'← 上一个'):'<span>起点</span>'}<small>${j+1} / ${ids.length}</small>${j<ids.length-1?btn('node',ids[j+1],'下一个 →'):'<span>最新收录</span>'}</div>
     <small>${tracks[x.theme+1]}　/　问题与解法</small>${line([x.from,x.to],1)}<p>${esc(x.why)}</p>${evidence(x)}${archiveLab(x)}
     <div class="ix-example"><small>如何验证 · Experiment</small><p>${esc(x.test)}</p></div>
     <div class="ix-links">${nameLink(x.f-1)+a('#lab-f'+x.f,'进实验室')}</div>
     <a target="_blank" rel="noopener noreferrer" href="${esc(x.source)}">原文 · ${esc(x.paper)} ↗</a></article></div>`);
   const focus=$('.ix-select-read',el);if(focus)focus.innerHTML=readMode(0);
   if(x){const rail=$('.ix-rail',el),hit=$('[aria-pressed=true]',rail);rail.scrollTop=hit.offsetTop-rail.clientHeight/2+hit.offsetHeight/2;rail.scrollLeft=hit.offsetLeft-rail.clientWidth/2+hit.offsetWidth/2}
  }
  function pair(){
   const [,old,now,tip]=pairs[compare];
   cmp.innerHTML=`<small>跨年对照 · 2024 → 2025 / 2026</small><h2>两年前怎么做，后来又改了什么？</h2>
    ${row('pair',pairs.map(x=>x[0]),compare)}
    <div class="ix-pair">${[old,now].map(t=>{const i=H.findIndex(x=>x.title===t),x=H[i];return btn('jump',i,`<small>${x.year} · ${esc(x.kind)}</small><b>${esc(t)} ↗</b>${line([x.from,x.to],1)}`)}).join('')}</div>
    ${voice('michi',tip)}<p>两项工作回答的问题相近，未必有直接继承关系。点选一项，回到年表读原文。</p>`
  }
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.memory!=null){cue();$('.ix-select-read',el).innerHTML=readMode(+d.memory);$('[data-memory="'+d.memory+'"]',el).focus({preventScroll:true});return}if(d.era!=null)era=+d.era;if(d.track!=null)track=+d.track;if(d.node!=null)at=+d.node;cue();show();const key=Object.keys(d)[0];$('[data-'+key+'="'+d[key]+'"]',el)?.focus({preventScroll:true})};
  cmp.onclick=e=>{const b=e.target.closest('button');if(!b)return;cue();if(b.dataset.pair!=null){compare=+b.dataset.pair;pair()}else{at=+b.dataset.jump;era=track=0;show();$('.ix-chron',el).scrollIntoView({block:'start'})}};
  show();pair()
 }


 const reading=[
  ['指标定义','NVIDIA · LLM Inference Metrics','https://docs.nvidia.com/nim/benchmarking/llm/latest/metrics.html','对照首词元、单词元和端到端延迟的测量口径。'],
  ['工具文档','vLLM · bench serve','https://docs.vllm.ai/en/stable/cli/bench/serve/','实际运行前核对安装版本、流式接口与数据集参数。'],
  ['论文','DistServe · OSDI 2024','https://www.usenix.org/conference/osdi24/presentation/zhong-yinmin','阅读论文中对延迟目标和有效吞吐的约定。'],
  ['评测','MLPerf Inference · Datacenter','https://mlcommons.org/benchmarks/inference-datacenter/','看清任务、场景、精度与合规条件，再比较成绩。'],
  ['论文','SPEED-Bench · ICML 2026','https://proceedings.mlr.press/v306/abramovich26a.html','检查推测解码在不同任务和并发下的收益。']
 ];
 function bench(i=14){
  let rate=2,policy=0,limit=1,pace=1,mode=1,metric=2,selected=8,logs=null,elapsed=0,price=2;
  shell(i,header('第 15 层　/　Benchmark','为什么第 9 封突然停了？','把整段读改成分块读。第 9 封会少等多久？接着查第 10 封的首枚，看看两项时限都过关的回信有没有变多。',5)+
   `<div class="ix-split"><aside><section class="ix-plan"><small>01　/　控制条件</small><div class="ix-control"></div>
    <details class="ix-import"><summary>用实测记录替换模拟</summary>
     <p>每行一条已完成的请求，逗号分隔，无标题。只填数字，数据在本页计算，离开即清除。记录须来自同一测试窗口，超时和失败另报。</p>
     <p>首词元耗时 ms，末词元耗时 ms，输出词元数，质量通过标记（1 或 0）。两个耗时都从发起请求开始。</p>
     <label>请求记录<textarea rows="4" maxlength="650000" placeholder="120,220,6,1&#10;180,300,7,0"></textarea></label>
     <label>整个测试窗口（秒）<input type="number" min="0.001" step="any" value="10" id="ix-duration"></label>
     <label>资源总价（美元 / 时）<input type="number" min="0" step="any" value="2" id="ix-price"></label>
     <button class="btn" data-load>计算这组记录</button><p role="status" class="ix-error"></p>
    </details></section></aside>
    <div class="ix-report"></div></div>
    <section class="ix-room"><small>03　/　从模拟走向实测</small><h2>搭一组别人也能复核的实验</h2>
    ${line(['固定模型和请求','预热与对照','扫到达率','验质量和时延','按达标数算成本'])}
    <p>先给相同的题和答案评分规则。记录模型版本、分词模板、权重精度、硬件、引擎、调度策略、输入输出长度分布。保留原始日志和超时错误。预热后每档至少重复三次，比较波动和稳定运行区间，单列冷启动。</p>
    <details><summary>用 vLLM 在已有测试服务上复现负载</summary><p>把 MODEL 换成服务模型标识。在你自己的本地流式测试服务上运行。随机词元只用于量速度。真实任务需要另跑代表性问题、设置质量门槛。</p>
    <pre tabindex="0">vllm bench serve --backend vllm --model MODEL
  --base-url http://127.0.0.1:8000
  --dataset-name random --random-input-len 1024
  --random-output-len 64 --num-prompts 1000
  --request-rate 4 --percentile-metrics ttft,tpot,itl,e2el
  --metric-percentiles 50,95,99
  --goodput ttft:350 tpot:25</pre>
    <p>将上面的各行用空格连成一行。末行设的是 350 / 25 毫秒两项时限，工具不会替你检查回答质量。只改请求到达率，按 1、2、4、8 逐档测，记录超时与失败数。工具的随机请求分布、缓存命中和分位数算法可能与教学模拟不同。想评估前缀复用，需要另构造真正相同的开头并固定回放顺序。</p></details>
    <details><summary>分母、分位数与测量边界</summary><p>首词元时间（Time to First Token, TTFT）从发出请求量到第一枚词元。端到端延迟（End-to-End Latency, E2E）这里量到末词元。每枚输出耗时（Time per Output Token, TPOT）=（末枚 − 首枚）÷（输出数 − 1）。单枚输出跳过这一目标。逐枚间隔（Inter-Token Latency, ITL）需要每枚时间戳，平均值无法揭示一次长停顿。</p>
    <p>按从小到大排列，P95 取第 ⌈0.95 × 样本数⌉ 项。40 条的 P99 恰好落在最大值上，不能据此判断稳定的尾延迟。总吞吐用全部输出词元除以窗口，达标吞吐（Goodput）用同时达到时延和质量目标的请求数除以窗口。这里只统计已完成的记录，评估生产流量时还要单报拒绝、超时和错误率。</p></details>
    <div class="ix-links">${nameLink(14)+a('#history-f15','看历代评测')+a('#express','夜行列车挑战')+a('#night','给智能体计时')}</div></section>${sources(reading)}`);
  const controls=$('.ix-control'),report=$('.ix-report');
  const modeNames=['串行','整段','分块'];
  const precise=x=>Number(x.toFixed(3)).toLocaleString('en-US',{maximumFractionDigits:3});
  function comparison(runs){
   const table=runs.map(({stats:t},i)=>`<tr class="${i===mode?'chosen':''}"><th scope="row">${btn('mode',i,modeNames[i],mode===i)}</th><td>${t.firstPass}</td><td>${t.perPass}</td><td>${t.pass} / ${t.n}</td><td>${t.maxGap}</td></tr>`).join('');
   const [,a,b]=runs.map(x=>x.stats.rows[selected]);
   return `<table class="ix-matrix"><caption>点左列换方案。前三个数按封计，最长间隔按毫秒计。</caption>
    <thead><tr><th>方案</th><th>首枚<br>通过</th><th>续写<br>通过</th><th>同时<br>达标</th><th>最长<br>间隔</th></tr></thead><tbody>${table}</tbody></table>
    <small>串行是单席基线。整段与分块各有两个座位，只改变每轮读入量。</small>
    <div class="ix-example"><b>只看第 ${selected+1} 封 · 整段 → 分块</b>
     <p>首枚 ${a.first} → ${b.first} ms<br>平均续写 ${fmt(a.per)} → ${fmt(b.per)} ms<br>最长间隔 ${Math.max(...a.gaps)} → ${Math.max(...b.gaps)} ms</p>
     ${btn('example',8,'看第 9 封的停顿')}${btn('example',9,'看第 10 封的首枚')}
     <small>示例会恢复每秒 4 封、全冷、整段读和 350 / 25 ms 时限。</small></div>`
  }
  function baseline(runs){
   if(!runs||!mode)return '';
   const [serial,whole,chunked]=runs.map(run=>run.stats),delta=chunked.pass-whole.pass;
   const effect=delta===0?'达标数不变':(delta>0?'多':'少')+Math.abs(delta)+' 封达标';
   return `<small>同一批信 · 串行基线 ${serial.pass} / ${serial.n} 封达标，双席分块较整段${effect}。</small>`
  }
  function breakdown(t){
   if(!t.perCount)return '';
   const counts=[0,0,0,0];
   // Split only requests with both measurements. Quality is applied afterwards.
   for(const x of t.rows)if(x.per!==null)counts[Number(x.firstOK)+2*Number(x.perOK)]++;
   const [none,firstOnly,perOnly,both]=counts;
   return `<details><summary>两项分别达标，能直接取较小的数吗？</summary>
    <p>只看 ${t.perCount} 封多词元回复，先核对时延。</p>
    ${readout(['只过首枚',firstOnly],['只过续写',perOnly],['两项都过',both],['两项都慢',none])}
    <p>把首枚与续写的达标数相加，两项都过的信就数了两次。减掉至少通过一项的信，得到 ${firstOnly+both} + ${perOnly+both} − ${t.perCount-none} = ${both} 封。再逐封检查质量。</p>
    </details>`
  }
  function timing(row){
   if(!row.gaps)return '<small>只有首末两次计时，无法还原每枚何时到达或最长停顿。</small>';
   const peak=Math.max(...row.gaps),j=row.gaps.indexOf(peak),step=row.steps[j];
   const causes=[];
   if(step?.wait)causes.push('等上一批解码 '+step.wait);
   if(step?.read)causes.push('给第 '+step.other+' 封读入 '+step.read*4+' 枚用 '+step.read);
   causes.push('本轮解码 20');
   const overlap=row.first-20-row.queue-row.pre;
   return `<div class="ix-example"><b>第 ${j+1} → ${j+2} 枚 · 最长间隔 ${peak} ms</b>
    <p>${row.stamps[j+1]} − ${row.stamps[j]} = ${peak} ms。${causes.join(' ms + ')} ms。</p>
    <details><summary>逐枚验算 · 时间从发出请求起算</summary>
     <p>共 ${fmt(row.input)} 枚输入，命中 ${fmt(row.cached)} 枚。${mode?'准备 20 + 排队 '+row.queue:'排队 '+row.queue+' + 准备 20'} + 预填充 ${row.pre}${overlap?' + 穿插解码 '+overlap:''} = ${row.first} ms。</p>
     <small>逐枚抵达时刻（毫秒）</small>${atoms(row.stamps,j+1)}
     <small>相邻间隔（毫秒）</small>${atoms(row.gaps,j)}
    </details></div>`
  }
  function show(){
   const r=[1,2,4,8][rate],tt=[150,350,800][limit],tp=[15,25,50][pace];
   const runs=logs?null:modeNames.map((_,i)=>{
    const data=M.replay(r,policy,i),seconds=M.duration(data);
    return {seconds,stats:M.summarize(data,seconds,2,tt,tp)}
   });
   const {seconds,stats:t}=logs?{seconds:elapsed,stats:M.summarize(logs,elapsed,price,tt,tp)}:runs[mode];
   const sel=t.rows[selected];
   const res=sel.pass?'达标。':[!sel.ok?'质量未通过。':'',!sel.firstOK?'首枚超时。':'',!sel.perOK?'续写平均间隔超时。':''].join('');
   controls.innerHTML=(logs?'<p>已导入 '+logs.length+' 条，'+precise(seconds)+' 秒。</p>'+btn('reset',0,'回到教学模拟'):
    `<h3>40 封信 · 教学模拟</h3>到达率（请求 / 秒）${row('rate',['1','2','4','8'],rate)}
     ${row('policy',['全冷','预热后复用 75%'],policy)}`)+
    `首词元上限（ms）${row('limit',['150','350','800'],limit)}平均续写上限（ms / 枚）${row('pace',['15','25','50'],pace)}`+
    (!logs&&tp<20?outcome('每轮解码至少 20 ms。把平均续写时限设成 15 ms，三种方案都无法达标。试试 25 或 50 ms。'):'')+
    (logs?'':comparison(runs)+`<details><summary>三种回放怎样计时？</summary>
     <p>每小时 2 美元。请求等间隔到达，全部通过质量检查。每 5 封的最后一封有 2,048 枚输入，其余 256 枚。第 1、5、9… 封输出 16 枚，其余 6 枚。预热组前 5 封仍冷，之后假设相同前缀均已缓存。</p>
     <p>每封准备 20 ms，每毫秒读 4 枚未命中词元，读完给出首枚。串行按到达顺序依次做准备、预填充和续写，写完一封才开始下一封。每枚续写都用 20 ms。</p>
     <p>双席共用一张卡。CPU 准备可与 GPU 工作重叠，按顺序入座，直到写完才让座。每轮先读一封新信，再让本轮开始时已在续写的信合批各写一枚，整批固定 20 ms。新信从下一轮起参加续写。</p>
     <p>整段模式一次读完，分块模式每轮最多读 256 枚。没有旧信时无需穿插解码。时间窗从首封发出到所有信写完，包含最后的收尾时间。这些是假设值，未测真实硬件。</p></details>`);
   const fields=logs?['首枚','平均续写']:['首枚','平均续写','最长间隔'];
   const measure=x=>metric===0?x.first:metric===1?x.per:Math.max(...x.gaps);
   const top=Math.max(1,...t.rows.map(measure)),start=Math.floor(selected/40)*40;
   const samples=t.rows.slice(start,start+40).map((x,j)=>{
    const value=measure(x),position=j+start,desc=value===null?'不适用':fmt(value)+' ms';
    const label='第 '+(position+1)+' 封，'+fields[metric]+' '+desc+'，'+(x.pass?'达标':'未达标');
    return btn('record',position,`<i style="height:${Math.max(6,value/top*100)}%"></i><small>${position+1}</small>`,selected===position,'class="'+(x.pass?'ok':'miss')+'" aria-label="'+label+'" title="'+label+'"')
   }).join('');
   report.innerHTML=`<section class="ix-room"><small>02　/　${logs?'输入记录':modeNames[mode]+'回放'} · 窗口 ${precise(seconds)} 秒</small>
    <h2 aria-live="polite">${t.pass} / ${t.n} 封同时达标</h2>
    ${baseline(runs)}
    <p>首枚通过 ${t.firstPass} 封。${t.perCount?'续写通过 '+t.perPass+' / '+t.perCount+' 封。':''}${t.n===t.perCount?'':(t.n-t.perCount)+' 封只输出一枚，跳过续写目标。'}时延合格共 ${t.timely} 封。${t.timely-t.pass?'其中 '+(t.timely-t.pass)+' 封质量未过关。':logs?'':'模拟中质量全通过。'}</p>
    ${logs?'<small>用记录的原始精度判定是否达标。显示值经过四舍五入，略微超时的记录也可能看起来恰好等于上限。</small>':''}
    ${breakdown(t)}
    ${readout(['达标请求 / 秒',fmt(t.good)],['输出词元 / 秒',fmt(t.through)],['每千封达标成本',t.cost==null?'无达标':precise(t.cost)+' 美元'])}
    <details><summary>查看分位数与成本计算</summary>
     ${bars([['首枚 P50',t.p50],['首枚 P95',t.p95],['首枚 P99',t.p99]],' ms')}
     <p>按请求算 TPOT P95　${t.per===null?'无多词元样本':fmt(t.per)+' ms / 枚'}${t.itl95===null?'':'<br>按全部间隔算 ITL P95　'+fmt(t.itl95)+' ms'}</p>
     <p>${t.pass} ÷ ${precise(seconds)} ≈ ${fmt(t.good)} 封/秒。${t.cost===null?'没有达标请求，无法计算有限单价。':'按小时计费，'+(logs?price:2)+' × '+precise(seconds)+' ÷ 3,600 ÷ '+t.pass+' × 1,000 ≈ '+precise(t.cost)+' 美元。'}</p></details>
    ${row('metric',fields,metric)}
    <small>柱高表示${fields[metric]}。绿色达标，橙色未达标，金色是选中的信。${logs&&metric===1?'单枚回答无续写，保留最短标记。':''}</small>
    <div class="ix-samples">${samples}</div>
    <div class="ix-prevnext">${selected?btn('record',selected-1,'← 上一条'):'<span></span>'}${t.n>40?'<label>跳至 <input type="number" id="ix-jump" min="1" max="'+t.n+'" value="'+(selected+1)+'"></label>':''}${selected<t.n-1?btn('record',selected+1,'下一条 →'):''}</div>
    ${outcome('第 '+(selected+1)+' 封　'+res+(logs?'':'排队 '+fmt(sel.queue)+' ms。'))}
    ${line(['首枚 '+fmt(sel.first)+' ms',sel.n+' 枚输出','末枚 '+fmt(sel.last)+' ms'])}
    <p>${sel.per===null?'只有一枚输出，不计算 TPOT。':'平均续写间隔 = ('+fmt(sel.last)+' − '+fmt(sel.first)+') ÷ '+(sel.n-1)+' ≈ '+fmt(sel.per)+' ms。'}</p>
    ${timing(sel)}</section>`
  }
  for(const el of [controls,report])el.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;const d=b.dataset;
   if(d.rate!=null)rate=+d.rate;if(d.policy!=null)policy=+d.policy;if(d.limit!=null)limit=+d.limit;if(d.pace!=null)pace=+d.pace;
   if(d.reset!=null){logs=null;selected=8;metric=2;$('.ix-error').textContent=''}
   if(d.mode!=null)mode=+d.mode;
   if(d.metric!=null)metric=+d.metric;
   if(d.example!=null){
    rate=2;policy=0;limit=pace=mode=1;selected=+d.example;metric=selected===8?2:0
   }
   if(d.record!=null)selected=+d.record;
   const key=Object.keys(d)[0];cue();show();$('[data-'+key+'="'+d[key]+'"]',el)?.focus({preventScroll:true})
  };
  report.onchange=e=>{if(e.target.id==='ix-jump'&&logs&&Number.isInteger(+e.target.value)&&+e.target.value>=1&&+e.target.value<=logs.length){selected=+e.target.value-1;show()}};
  $('[data-load]').onclick=()=>{
   const msg=$('.ix-error');
   try{
    const data=M.parseRows($('.ix-import textarea').value),time=$('#ix-duration').valueAsNumber,cost=$('#ix-price').valueAsNumber;
    if(!(time>=.001&&cost>=0&&Number.isFinite(time*1000)&&Number.isFinite(time*cost))||data.some(x=>x.last>time*1000))throw Error('总窗口需至少 0.001 秒且覆盖最慢请求。请填非负总价。');
    elapsed=time;price=cost;logs=data;selected=0;metric=0;msg.textContent='本次读取 '+data.length+' 条。';cue();show();report.scrollIntoView({block:'start'})
   }catch(err){msg.textContent=err.message}
  };
  show()
 }
 F.forEach((f,i)=>{if(!f.quiz.some(q=>q[0]===L[i].quiz[0]))f.quiz.push(L[i].quiz)});
 return {entry,stone,attachStone,architecture,refs,protocol,gridLink,circuit,glossary,navs,lens,journey,timeline,bench,courses,benchSources:reading}
};
