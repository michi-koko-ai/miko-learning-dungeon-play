/* A transfer task per floor. "Why" is displayed even after a correct
   choice. No time limits, and no real requests or device benchmarks. */
window.Inquiry=(()=>{
 const field=[
  ['你见过「鲑鱼饭团」只有两枚。店员换了模型，价目牌还能直接写两枚吗？',
   '用新模型的分词器重跑','沿用原先两个词的边界',
   '编号和切分规则都跟分词器走。固定同一段文字，换词表、合并顺序或对话模板，记录两次输入 ID。只看屏幕上的字会漏掉差异。'],
  ['把「小猫追毛球」改成「小猫追蝴蝶」。同一模型在「追」处的状态应该变吗？',
   '不应变，未来仍被挡住','会变，末尾的键已更换',
   '假设分词边界相同且处于确定性推理模式。对比两个相同前缀的隐藏状态。如果拿掉因果掩码（Causal Mask），后面的词才有机会改变这一格。'],
  ['长请求拆成小块后，新客稍晚才见首字，老客却不再卡顿。应该查什么？',
   '同批对照首字延迟和最大间隔','只比较整批最后一枚到达时间',
   '每插入一次解码都占时间。对齐同一批到达记录，分开看首词元延迟 TTFT 和逐词元间隔 ITL。平均下来很快，也可能有一次很长的停顿。'],
  ['换一块峰值算力翻倍、显存带宽不变的卡。每轮原本算 2 ms、搬 5 ms，理想下界呢？',
   '仍是 5 ms，搬运限制','降至 2.5 ms，算力翻倍',
   '完全重叠时取较慢的一项。计算从 2 降到 1 ms 后，max(1, 5) 仍是 5 ms。保持批大小相同，再测实际读带宽和利用率。'],
  ['书架改成分页后，总空槽少了。相同长度、相同精度的一份 KV 本身也变小了吗？',
   '没变，省的是分配空隙','变小，每个键都少几位',
   '分页（Paging）改变放在哪里。量化（Quantization）改变每个数存几位。分别记录有效载荷、实际分配量和块表开销，才能辨别是哪一种收益。'],
  ['稳定时平均每秒完成 5 单。长期平均有 10 单在计算、30 单在排队。平均进门到出门多久？',
   '8 秒，队列也在系统里','2 秒，按在算的订单数',
   '在途数 L = 40，同一边界下的完成率 λ = 5 单/秒。由 L = λW 得 8 秒。只看灶台，得到的是另一个时间。队列持续增长时不能这样套。'],
  ['新客随时能补空位。如果每个新客都带很长的提示，老客的输出还会一样平稳吗？',
   '未必，预填充也要占卡','会，补位已经消除所有等待',
   '持续批处理（Continuous Batching）减少空位。把长提示的预填充插进来，老客仍可能多等一轮。保持到达顺序不变，对比分块前后的最大间隔。'],
  ['十人都用一份讲义，但每人开头先放不同的学号。只支持精确前缀缓存，怎么办？',
   '在语义允许时把讲义放前面','在保持顺序时只匹配中间正文',
   '前缀要求从第一个词元起一致。中间内容相同，上文不同，产生的 KV 也可能不同。先核对回答质量，再测实际命中词元数。'],
  ['模型从 16 位压到 4 位，权重降到约四分之一。上线前还欠哪个证据？',
   '同批任务的质量、延迟和峰值显存','依据四倍压缩给出四倍提速承诺',
   '变小的是权重净字节数。比例因子、解包、KV 和算子支持都会影响结果。固定硬件与题集，报告准确率和尾延迟，也要看不擅长的小类别。'],
  ['草稿一次猜四枚，只通过前两枚，第三枚被拒。忽略提前结束，该保留哪段？',
   '留前两枚，补一枚后重来','换第三枚，第四枚照常复用',
   '第四枚依赖已被否决的第三枚。标准投机解码（Speculative Decoding）在首次拒绝处纠正并丢弃后缀。计时还要算起草和核验本身。'],
  ['分析器显示 GPU 在等 CPU 反复提交同一串小算子。先做哪个对照？',
   '固定形状，比较捕获前后启动间隙','只替换显卡，对比峰值浮点性能',
   'CUDA Graphs 能把稳定的依赖图捕获后重放。固定形状和内核，预热后再量提交间隙及端到端时长。能否重放取决于地址、形状和控制流。'],
  ['两张卡分别收到 10 和 2 个词元。手上有热门专家副本，最好移几枚？',
   '移 4 枚，两边都是 6','移 6 枚，让第一张剩 4',
   '本例每枚同样贵，不计传输。把最忙的卡从 10 降到 6 才是目标。若移 6 枚，第二张要处理 8 枚。实测还要加入通信尾部。'],
  ['拆分能省 80 ms，交接 4 GB 缓存，实测链路为 50 GB/s。传输无法与计算重叠，忽略其他开销，还能省时间吗？',
   '交接刚好抵消节省的时间','还会省下 72 ms',
   '4 ÷ 50 秒就是 80 ms。无法重叠时净收益为零，协议开销只会更不利。再看两端独立扩缩容是否能让更多请求达标。'],
  ['命中的甲要算 30 ms。未命中的乙要算 160 ms 且不用排队。甲排多久时两边一样快？',
   '130 ms，抵消计算差价','160 ms，等于乙的全程',
   '相加后再比较。甲排队 q 毫秒时总用时为 q + 30。跨过 130 ms，命中也会输。线上还得估计队列随时间的变化。'],
  ['同一小时内各送达 1,000 封。甲每小时 2 美元，500 封合格。乙 3 美元，900 封合格。按合格单选谁？',
   '乙，每千封达标约 3.33 美元','甲，每千封达标只用 2 美元',
   '按相同一小时窗口，甲每千封达标需 4 美元。若放宽时限，让两台都合格，排序又会翻转。先写清质量门槛、时限和窗口。']
 ];
 const use=[
  '自动触发。进战斗时看能量条，听到铃声会加一点能量。攒到三点，掉心后就能吃鱼。',
  '答题前点「注目」，用两点能量排除一个错误选项。先在心里删一个，再看看折扇帮你删了谁。',
  '自动生效。能量上限提高两点，可以把能量留到下一场。上限不会替你充能。',
  '自动生效。点地面或跟着爪印走一段，双猫脚步会更快。随时可用「停下」打断带路。',
  '战败也能记住已经答对的题。下次进同一层只重练剩下的。想复习全部，点亮灯后可以重访。',
  '多一颗心，进入下一场就能看到。还是拿不准时，先翻开 Koko 的笔记。',
  '连续答对两次回复一点能量。连击会在答错时归零，已满的能量不能继续累积。',
  '有了第二层的折扇，下一次「注目」只花一点能量。认不准的选项留到最后再比。',
  '自动增加两点能量上限。适合把连击奖励存下来，留给后面的投机灯笼。',
  '在作答前花两点能量点「投机」。这题答对伤害翻倍，答错则挡一次。错题还要自己订正。',
  '首次答对自动造成双倍伤害。动手前先看题，连同「投机」还可以把两次加倍叠起来。',
  '体力上限自动加一。试着先独立推一遍路由分配，再用多出来的机会检查瓶颈。',
  '自动多存三点能量。相当于多带一次小鱼干所需的能量，掉心后再用。',
  '每场一次。点「改道」把这道题留到后面，先答另一道。它还会再回来。',
  '自动增加两颗心和两点能量上限。换一个首字时限，试试之前的配送方案还划不划算。'
 ];
 const titles=['切分的代价','藏住未来','让长短请求共处','瓶颈会换位置','页与字节','系统的边界','空位与停顿','相同的开头','压缩后再测','核验与纠错','消失的间隙','等最慢的一张卡','交接有代价','命中还是排队','合格才算送达'];
 function label(value){
  const rounded=Math.round(value*1e6)/1e6;
  const sign=Math.abs(value-rounded)>1e-8?'约 ':'';
  return sign+rounded.toLocaleString('en-US',{maximumFractionDigits:6})
 }
 // Exact counts should stay exact. Allow one half-step on regular sliders
 // and rounding to two significant digits on logarithmic ones.
 function judge(t,guess){
  const error=Math.abs(guess-t.ans),exact=error<1e-8;
  const margin=t.log?Math.max(Math.abs(t.ans)*.04,.5*10**(Math.floor(Math.log10(t.ans))-1)):t.step/2;
  return {exact,ok:exact||error<=margin+1e-8,near:error<=(t.abs??Math.abs(t.ans)*t.tol)+1e-8}
 }
 function dial(t,x){
  if(!t.log)return Number(x);
  const a=Math.log(t.min),b=Math.log(t.max);
  const v=Math.exp(a+(b-a)*Number(x)/400),p=10**(Math.floor(Math.log10(v))-1);
  return Math.max(t.min,Math.min(t.max,Math.round(v/p)*p))
 }
 // The first diagram on each floor asks for a specific comparison. The
 // same apparatus is freely explorable from the other rooms and the book.
 // [control, values, action labels, observation after the comparison]
 const comparisons=[
  ['merge',[1,2],['合并一次','再合并一次'],'四个字，两个编号'],
  ['mode',[1],['改成双向'],'双向时「追」能看到「毛球」'],
  ['choice',[2],['试试 4 块'],'首字慢些，停顿变短'],
  ['choice',[1,2],['算力翻倍','带宽翻倍'],'搬运仍然最耗时'],
  ['choice',[1,2],['送入第 8 格','再送一格'],'旧的键和值留在原处'],
  ['choice',[1],['模型已就绪'],'省下了 3 秒加载'],
  ['choice',[1],['逐轮补位'],'C 先接替 A 的座位'],
  ['choice',[1,2],['第二枚分叉','第四枚分叉'],'分叉前的前缀能复用'],
  ['choice',[2],['试试 1.4'],'1.4 正好在刻度上'],
  ['choice',[1],['试抽 0.3'],'候选相同，核验结果不同'],
  ['choice',[1],['提前准备'],'GPU 少空等 12 毫秒'],
  ['choice',[1],['复制专家甲'],'仍然是 12 个任务'],
  ['choice',[2],['试 50 GB/s'],'交接 60 毫秒，省 20 毫秒'],
  ['choice',[1,2],['甲等 130 ms','甲等 40 ms'],'等 130 毫秒时两边平手'],
  ['choice',[1,2],['增加排队','放慢续写'],'首枚和续写要分别验收']
 ];
 function compare(i,previous=[]){
  const [key,values,labels,summary]=comparisons[i];
  const seen=new Set(),ordered=i===0||i===4||i===13;
  const next=()=>values.find(v=>!seen.has(v));
  for(const value of previous)if(values.includes(value)&&(!ordered||value===next()))seen.add(value);
  return {
   key,summary,get next(){return next()},get label(){return labels[values.indexOf(next())]},
   get observed(){return [...seen]},
   get remaining(){return values.length-seen.size},
   observe(state){
    const v=state[key];
    if((i!==1||state.query===1)&&values.includes(v)&&(!ordered||v===next()))seen.add(v);
    return seen.size===values.length
   }
  }
 }
 return {field,use,titles,label,judge,dial,compare}
})();
