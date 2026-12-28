/* Twelve counterfactuals. Each figure and its calculation share one scenario.
   The shell owns floor navigation and persistence. */
window.InferenceCases = (() => {
  'use strict';
  const ink = '#215447', mint = '#b9daca', sea = '#387c68', fire = '#b64d25', peach = '#f6c9b3';
  const gold = '#e8ba58', cream = '#fffaf0', paper = '#e8e4d5', dim = '#56675d';
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
  const num = x => Number(x.toFixed(2)).toLocaleString('en-US');
  function label(x,y,s,size=14,color=ink,anchor='start',weight=600) {
    return `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}">${esc(s)}</text>`;
  }
  function rect(x,y,w,h,fill,r=4,stroke='none') {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${r}" stroke="${stroke}"/>`;
  }
  function line(x,y,X,Y,color=ink,width=2,dash='') {
    return `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-dasharray="${dash}"/>`;
  }
  function dot(x,y,r,fill,stroke='none') {
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}"/>`;
  }
  function path(d,color,width=3) {
    return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  function panel(art, description, result, formula, explanation) {
    return {art,description,result,formula,explanation};
  }

  function kitchen(i) {
    const g = [4000,8000,4000][i], bw = [100,100,200][i];
    const math = 20000/g, read = 600/bw, end = Math.max(math,read);
    let art = label(12,21,'同时开工，从左往右读');
    [0,2,4,6].forEach(t=>{const x=65+t*35;art+=line(x,35,x,111,paper,1)+label(x,130,t+'',12,dim,'middle');});
    [[math,'计算',mint],[read,'搬运',gold]].forEach(([t,name,c],j)=>{
      const y=45+37*j;
      art+=label(12,y+15,name)+rect(65,y,35*t,18,c,8)+dot(65+35*t,y+9,4,ink)+label(65+35*t,y-3,num(t)+' ms',12,ink,'middle');
    });
    art+=line(65,111,280,111,ink,1)+label(304,130,'ms',12,dim,'end');
    return panel(art,`计算 ${math} ms，搬运 ${read} ms，共同从零开始。`,end+' ms',
      `计算 20 ÷ ${g.toLocaleString('en-US')} × 1,000 = ${math} ms。搬运 0.60 ÷ ${bw} × 1,000 = ${read} ms。`,
      `两项都完成才能交付，理想下界取较大值 ${end} ms。`+(math>read?'此时计算最慢。':'此时搬运最慢。'));
  }
  function library(i) {
    const counts=[[4,4],[5,4],[5,5]][i],bytes=counts.map(n=>Math.ceil(n/4)*512);
    let art=label(12,20,'每个框 4 格，每格 128 B');
    counts.forEach((n,j)=>{
      const y=39+j*40;art+=label(12,y+20,j?'乙':'甲');
      for(let b=0;b<2;b++){
        const x=42+b*119,needed=n>b*4,denied=i===2&&j===1&&b===1;
        art+=rect(x,y,110,26,needed?(denied?'#fff0e9':cream):'#f2f0e7',4,denied?fire:needed?ink:paper);
        for(let k=0;k<4;k++)art+=rect(x+5+k*26,y+4,22,18,4*b+k<n?(denied?peach:mint):'#eeeadd',3);
        if(denied)art+=line(x+4,y+24,x+106,y+2,fire,2);
      }
    });
    const total=bytes[0]+bytes[1];
    art+=label(12,132,'须分配 '+total.toLocaleString('en-US')+' B　/　预算 1,536 B',13,total>1536?fire:ink);
    return panel(art,`甲 ${counts[0]} 枚，乙 ${counts[1]} 枚，需 ${total} 字节。`,total<=1536?'能放下':'差 512 B',
      `每枚 2 层 × 2 份 K/V × 2 头 × 8 维 × 2 B = 128 B。每块 512 B。两人共需 ${total/512} 块。`,
      i===2?'各人的第 5 枚都要开新块。两枚内容只有 256 B，须额外分配 1,024 B。':i===1?'甲新开一块，乙仍占原来的一块。甲的第二块还空三格。':'两人的第一块都写满了，池子里只剩一块。');
  }
  function market(i) {
    const queue=[20,20,620][i],load=[600,0,0][i],first=queue+load+40,last=first+100;
    let art=label(12,20,'同一封信，从按下发送起计时');
    const steps=[['排队',queue,paper],['加载',load,peach],['读入',40,gold]];
    steps.forEach(([name,val,c],j)=>{
      art+=rect(12+j*94,33,85,41,c)+label(54+j*94,49,name,12,ink,'middle')+label(54+j*94,67,val+' ms',14,ink,'middle');
    });
    art+=line(29,99,276,99,sea,2);
    for(let j=0;j<5;j++)art+=dot(29+j*62,99,5,j?sea:fire);
    art+=label(12,122,'首枚 '+first+' ms',13,fire)+label(297,122,'末枚 '+last+' ms',13,ink,'end');
    return panel(art,`排队 ${queue}、加载 ${load}、读入 40 ms。五枚之间有四个间隔。`,first+' ms 到首枚',
      `${queue} + ${load} + 40 = ${first} ms。最后一枚在 ${first} + 4 × 25 = ${last} ms。`,
      i===2?'同样等到 660 ms，这一次耗在已经驻留的模型前面的队列里。':'5 枚输出只有 4 个间隔。本题每段 25 ms，加载费用只在冷请求里发生。');
  }
  function platform(i) {
    const lanes=i?['AAAA','BCC·']:['AAAA··','B···CC'];
    // C may occupy either released seat in the static case; fix the second seat for both pictures.
    const end=i?30:60;
    let art=label(12,20,'每列 10 ms，每格最多写一枚');
    lanes.forEach((s,j)=>{
      const y=38+j*35;art+=label(12,y+19,'座 '+(j+1));
      [...s].forEach((c,k)=>{const x=59+k*38;art+=rect(x,y,32,28,{A:mint,B:gold,C:peach,'·':paper}[c])+label(x+16,y+19,c,15,ink,'middle');});
    });
    art+=label(12,126,'A 长信　B 短信　C 在 10 ms 等候',13);
    return panel(art,`两张座位。第一行 ${lanes[0]}，第二行 ${lanes[1]}，点为空座。`,end+' ms 写完 C',
      i?'C 占 10–20、20–30 ms，进队到完成 20 ms。':'原班等 A 到 40 ms 才散。C 占 40–50、50–60 ms，进队到完成 50 ms。',
      'A 两次都要四轮，40 ms 写完。本例假定两座满、空都用 10 ms，且输入已处理好。');
  }
  function prefix(i) {
    const block=2,old=[11,22,31,44,53,62,71,82,99],next=old.slice(),changed=i?7:1;
    next[changed]=i?89:29;
    const reused=Math.floor(changed/block)*block,work=next.length-reused;
    let art=label(12,20,'每格半块，同一框内两枚才算整块');
    [old,next].forEach((a,j)=>{
      const y=37+j*40;art+=label(9,y+19,j?'新':'旧',13);
      for(let b=0;b<5;b++){
        const x=32+b*55; art+=rect(x,y,b===4?25:51,27,cream,3,paper);
        for(let k=0;k<2&&b*2+k<9;k++){
          const p=b*2+k,xx=x+2+k*24;
          art+=rect(xx,y+2,23,23,j&&p===changed?peach:j&&p<reused?mint:paper,2)+label(xx+11,y+18,a[p],13,ink,'middle');
        }
      }
    });
    art+=label(12,132,'绿格可复用　橙格是第一处分叉',13);
    return panel(art,`第 ${changed+1} 枚发生分叉。相同的完整前缀共 ${reused} 枚。`,work*2+' ms',
      `连续相同 ${changed} 枚，完整块为 ⌊${changed}/2⌋ = ${reused/2}。还要读 ${work} 枚 × 2 ms = ${work*2} ms。`,
      '分叉后的相同字看过不同的上文。最后不满的块也需要处理。这里仅计算读输入的时间。');
  }
  function cloud(i) {
    const bits=i?4:16,typical=i?96:94,rare=i?2:4;
    const weightsGB=8*bits/8,gb=weightsGB+4;
    let art=label(12,20,(i?'4 位压缩后':'16 位基线')+' · 同一份 100 题');
    art+=rect(12,34,154,75,cream,6,paper)+label(23,56,'常见站名',14)+label(23,87,typical+' / 96',23);
    art+=rect(175,34,124,75,i?peach:mint,6)+label(185,56,'罕见料号',14);
    for(let k=0;k<4;k++)art+=dot(190+24*k,78,8,k<rare?(i?fire:sea):cream,ink);
    art+=label(184,101,rare+' / 4',13)+label(12,131,'权重 '+weightsGB+' GB　＋　其他 4 GB',14);
    return panel(art,`共答对 ${typical+rare} 道，含罕见料号 ${rare} 道。总显存 ${gb} GB。`,gb+' GB · 料号 '+rare*25+'%',
      `80 亿 × ${bits} 位 ÷ 8 = ${weightsGB} GB。加固定开销共 ${gb} GB。总分 ${typical} + ${rare} = 98。`,
      i?'总分保持 98，料号只答对一半，低于 75% 门槛。四道题构成反例，不能直接估计线上准确率。':'16 位版答对全部四道罕见题，达到了料号门槛。');
  }
  function bridge(i) {
    const words=[['桥','下','雨'],['岸','边','风'],['桥','上','有']][i];
    // Each target prediction is conditioned on the draft prefix entering that slot.
    const next={'':'桥','桥':'上','桥下':'雨','岸':'边','岸边':'风','桥上':'有','桥上有':'风'};
    const targets=words.map((_,j)=>next[words.slice(0,j).join('')]);
    const mismatch=words.findIndex((word,j)=>word!==targets[j]);
    const keep=mismatch<0?words.length:mismatch;
    const prefix=words.slice(0,keep).join(''),sent=prefix+next[prefix],n=keep+1;
    let art=label(12,19,'同一封来信，只换三枚草稿');
    words.forEach((c,j)=>{
      const x=13+j*98,pass=j<keep,reject=j===keep;
      art+=rect(x,30,88,53,pass?mint:reject?peach:paper)+label(x+44,52,'草稿 '+c,16,ink,'middle');
      art+=label(x+44,73,'主笔 '+targets[j],14,ink,'middle');
      art+=label(x+44,100,pass?'收下':reject?'纠正':'前缀已变，弃用',13,pass?sea:reject?fire:dim,'middle');
    });
    art+=path('M16 111 L16 123 L48 123',sea,2)+label(56,130,'交给旅客　'+sent,16);
    return panel(art,`草稿「${words.join('')}」。主笔沿着草稿前缀依次首选「${targets.join('')}」。连续接受 ${keep} 枚，本轮发出「${sent}」。`,`11 ms 发 ${n} 枚`,
      `起草 3 × 1 + 核对 8 = 11 ms。主笔独写 ${n} 枚用 ${n*8} ms。`,
      i===2?'全过后，主笔还在本轮给出一枚额外词元。没有提前终止。':i===1?'第一格已分叉，三枚都得起草却只推进一枚，慢于主笔独写。':'在「桥下」后核对的「雨」，不能直接接到纠正后的「桥上」。本例是贪心规则。');
  }
  function gears(i) {
    const cpu=i?[[0,4]]:[[0,4],[4,8],[8,12]],gpu=i?[[4,5],[5,6],[6,7]]:[[4,5],[8,9],[12,13]];
    let art=label(12,20,'单次执行，对齐同一条微秒刻度');
    for(const t of [0,4,8,12]){
      const x=54+18*t;art+=line(x,33,x,109,paper,1)+label(x,129,t,12,dim,'middle');
    }
    [[cpu,'CPU',gold],[gpu,'GPU',mint]].forEach(([ranges,name,color],j)=>{
      const y=38+j*37;art+=label(12,y+18,name);
      ranges.forEach(([a,b],k)=>{const x=54+a*18,w=(b-a)*18;art+=rect(x,y,w-1,25,color,3,ink)+label(x+w/2,y+18,k+1,12,ink,'middle');});
    });
    art+=label(299,129,'μs',12,dim,'end');
    return panel(art,i?'CPU 一次提交，GPU 在第 4 到 7 微秒连续完成三个内核。':'CPU 分三次提交，GPU 在 4–5、8–9、12–13 微秒工作。',i?'7 μs / 轮':'13 μs / 轮',
      i?'图重放 4 + 3 × 1 = 7 μs。首次录图另花 18 μs。':'第三次提交在 12 μs 完成，最后一个内核再用 1 μs。',
      '运行 n 轮，普通提交要 13n μs，图需 18 + 7n μs。3 轮打平，4 轮才有净收益。');
  }
  function experts(i) {
    const workers=i===0?[['A',6],['B',2]]:i===1?[['A',6],['B',1],['B',1]]:[['A',3],['B',2],['A',3]];
    const peak=Math.max(...workers.map(w=>w[1])),end=.5*peak+.4;
    let art=label(12,20,'路由已定　6 枚给 A，2 枚给 B');
    art+=rect(12,53,53,37,cream,5,ink)+label(38,77,'8 枚',15,ink,'middle');
    workers.forEach(([e,n],j)=>{
      const y=38+j*30;art+=path(`M65 72 Q78 72 87 ${y+10} L103 ${y+10}`,e==='A'?sea:fire,2);
      art+=rect(104,y,90,22,e==='A'?mint:peach)+label(149,y+16,'卡 '+(j+1)+' · '+e,13,ink,'middle');
      for(let k=0;k<n;k++)art+=dot(208+k*14,y+11,5,e==='A'?sea:fire);
    });
    art+=label(12,137,'每点一枚，等最忙的卡交回结果',13);
    return panel(art,workers.map(([e,n],j)=>`卡 ${j+1} 的 ${e} 处理 ${n} 枚`).join('，')+'。',num(end)+' ms',
      `最忙的卡有 ${peak} 枚 × 0.5 ms。加分发和汇总 0.4 ms = ${num(end)} ms。`,
      i===1?'B 的工作分散了，A 还积着六枚。':i===2?'两张卡都放同一位 A 的权重，能分担 A 的词元，仍由原专家处理。':'并行的两张卡完成时间取较长者。每张卡内串行。');
  }
  function post(i) {
    const split=i>0,early=i!==2,ready=split?45:70,copy=split?20:0;
    const first=ready+(early?0:copy),last=ready+copy+12;
    let art=label(12,20,'读信 → 交接 → 续写，刻度为毫秒');
    const x=t=>18+2.8*t;
    const phases=split?[[0,5,paper],[5,45,mint],[45,65,gold],[65,77,peach]]:[[0,30,paper],[30,70,mint],[70,82,peach]];
    phases.forEach(([a,b,c])=>{art+=rect(x(a),62,x(b)-x(a)-1,14,c,2);});
    art+=line(x(first),42,x(first),62,fire,2)+dot(x(first),62,4,fire)+label(x(first)-2,37,'首 '+first,14,fire,'end');
    art+=line(x(last),76,x(last),95,sea,2)+label(x(last),113,'次 '+last,14,ink,'middle');
    art+=label(12,139,'灰 排队　绿 读入　金 搬 KV　橙 续写',13);
    return panel(art,`第一个词元在 ${first} ms，第二个在 ${last} ms。`,`${first} / ${last} ms`,
      split?`读完 5 + 40 = 45 ms。搬运 24 MB ÷ 1,200 MB/s = 20 ms。第二枚在 45 + 20 + 12 = 77 ms。`:'同组排队 30 + 读入 40 = 70 ms。第二枚在 70 + 12 = 82 ms。',
      `两枚间隔 ${last} − ${first} = ${last-first} ms。`+(i===1?'先发首枚，搬运落在下一枚之前。':i===2?'把首枚留到缓存到位再发，搬运计入首枚等待。':'两阶段在同一组，没有跨组交接。'));
  }
  function river(i) {
    const q=[180,90,40][i],west=(q+20)/2,east=55;
    let art=label(12,20,'待处理的词元数，按先来先服务');
    [['西岸',q,20,mint],['东岸',10,100,peach]].forEach(([n,a,b,c],j)=>{
      const y=35+44*j;art+=rect(12,y,51,29,c)+label(37,y+20,n,14,ink,'middle');
      art+=line(67,y+15,282,y+15,dim,1)+rect(75,y+2,88,25,cream,4,paper)+label(119,y+19,'在前 '+a,13,ink,'middle');
      art+=rect(173,y+2,97,25,c)+label(222,y+19,'新信 '+b,13,ink,'middle')+path(`M280 ${y+10} l7 5 -7 5`,sea,2);
    });
    art+=label(12,137,'西 '+west+' ms　·　东 55 ms',14);
    return panel(art,`西岸前面 ${q} 枚，新信还读 20。东岸前面 10 枚，新信读 100。`,
      west===east?'两岸打平':west<east?'选西岸':'选东岸',
      `西 (${q} + 20) ÷ 2 = ${west} ms。东 (10 + 100) ÷ 2 = 55 ms。`,
      '在两岸同速时，西岸可以比东岸多排 80 枚，正好抵消 80 枚缓存收益。一封长单也可能比三封短单耗时。');
  }
  function summit(i) {
    const [pass,lateOnly,wrongOnly,other,price]=i?[90,4,4,2,7]:[70,15,15,0,6];
    const counts=[pass,lateOnly,wrongOnly,other],colors=[sea,gold,peach,paper],names=['按时且对','超时但对','按时答错','超时答错'];
    let art=label(12,18,'100 封回执，每格一封');
    let n=0;
    counts.forEach((v,j)=>{
      for(let k=0;k<v;k++,n++)art+=rect(13+(n%10)*12,27+Math.floor(n/10)*11,10,9,colors[j],2);
      const y=30+j*25;art+=rect(149,y,13,13,colors[j],2)+label(168,y+12,names[j],13)+label(291,y+12,v+' 封',13,ink,'end');
    });
    return panel(art,`按时正确 ${pass} 封，超时正确 ${lateOnly} 封，按时错误 ${wrongOnly} 封，超时错误 ${other} 封。`,
      num(1000*price/pass)+' 元 / 千封',`${price} 元 ÷ ${pass} 封 × 1,000 ≈ ${num(1000*price/pass)} 元。合格量 ${pass} ÷ 60 ≈ ${num(pass/60)} 封/秒。`,
      '每笔资源费用都进入账单，分母只数同一封里同时按时且正确的回信。绿色格可以逐封数。');
  }
  const question=(ask,options,correct,feedback)=>({ask,options,correct,feedback});
  const card=(title,story,conditions,draw,controls,predict,transfer,source)=>({title,story,conditions,draw,controls,predict,transfer,source});
  const cards = [
    card('灶台在等米吗？','Michi 要把点餐助手的算力翻倍。这一轮会早出餐吗？',
      '搬 0.60 GB、算 20 GFLOP。原带宽 100 GB/s，算力 4,000 GFLOP/s。两项可完全重叠，无固定开销。',
      kitchen,['原样','只加倍算力','只加倍带宽'],
      question('只把算力翻倍，这一轮最快几毫秒？',['3 ms','6 ms','2.5 ms'],1,['3 ms 假设搬运也翻倍。再看显存传菜窗。','搬运仍需 6 ms。','2.5 ms 是升级后的计算时间，还要等米。']),
      question('改进复用后只搬 0.20 GB，恢复原设备。只升级一项，哪一种最快？',['加倍带宽，1 ms','加倍算力，2.5 ms','加倍带宽，2.5 ms'],1,['1 ms 仅算搬运，计算仍要 5 ms。','算力翻倍后取 max(2, 2.5) = 2.5 ms。','带宽翻倍时仍要等 5 ms 计算。']),
      ['How to Scale Your Model','https://jax-ml.github.io/scaling-book/roofline/','“Where Does the Time Go?” 的时间下界']),
    card('书架明明还有空位','两位旅客各存了 4 枚词元。Koko 面前剩一块空页，能让两人都续写一枚吗？',
      '每枚要存 2 层、K/V 两份、2 个 KV 头、每头 8 个数，每个数 2 B。每请求独占 4 枚一块，总预算 1,536 B。',
      library,['各 4 枚','甲续写 1 枚','两人各续写 1 枚'],
      question('两人同时从 4 增到 5，至少要新分配多少？',['256 B','512 B','1,024 B'],2,['这是新增的有效内容。两人此前恰好各写满一块。','一块只容得下一位请求的续写。','每人都要开一个 512 B 的块。']),
      question('甲已成功写入第 5 枚，乙停在第 4 枚。甲还能写几枚才需要另开一块？',['3 枚','0 枚','4 枚'],0,['第二块可装第 5 到 8 枚，还有三个空格。','书架的空块用完了，但分给甲的块里还有空格。','甲的第二块已经装了第 5 枚。']),
      ['PagedAttention','https://arxiv.org/pdf/2309.06180','§4.2 的逻辑块与物理块']),
    card('开摊第一封信','同一个日语助手第二次回信更快。Michi 想知道，是写字快了，还是客人少等了一段？',
      '已启动服务，单次返回 5 枚。首次排队 20 ms、装模型 600 ms、读输入 40 ms。首枚之后每个间隔 25 ms。',
      market,['首次，冷模型','模型已驻留','驻留，但排队 620 ms'],
      question('仅让模型驻留，其余时间相同。旅客何时看见第 5 枚？',['60 ms','185 ms','160 ms'],2,['60 ms 看到的是第一枚。','五枚输出之间有四个间隔。','20 + 40 + 4 × 25 = 160 ms。']),
      question('温模型仍排 20 ms、读 40 ms，这次返回 9 枚，间隔仍是 25 ms。整封要多久？',['260 ms','285 ms','225 ms'],0,['首枚 60 ms，加八个间隔 200 ms，共 260 ms。','九枚只有八段首枚后的间隔。','先单独记下首枚到达的时刻。']),
      ['Ollama API','https://docs.ollama.com/api/usage','“Usage” 的加载、输入和输出求值字段']),
    card('下一班何时发车？','A、B 先坐上两张解码椅。A 还写四枚，B 只写一枚。C 带着两个待写词元，10 ms 时到站。',
      '预填充均已完成。每轮 10 ms，每位在座者写一枚，最多两人。空座不缩短一轮。',
      platform,['原班整批离开','每轮可补位'],
      question('改为有空位就补，C 在哪个时刻写完？',['20 ms','30 ms','40 ms'],1,['20 ms 是 C 写完第一枚的时刻。','C 在 10 ms 入座，两轮后写完。','A 写到 40 ms，C 可以更早离开。']),
      question('如果 C 到 40 ms 才准备好，两种排班下它完成时间相差多少？',['20 ms','30 ms','0 ms'],2,['40 ms 时原班已经全部结束。','C 提早入座的那段机会已不存在。','两种方式都在 40 ms 开始处理 C，60 ms 完成。']),
      ['Orca','https://www.usenix.org/system/files/osdi22-yu.pdf','第 3 节图 3、图 4']),
    card('回声从哪一格断掉？','两只猫各改一枚词元，再问导览手册。Michi 改第 2 枚，Koko 改第 8 枚。',
      '缓存含同一份旧信的完整块。每块 2 枚，只认从开头连续相同的完整块。每枚未命中的输入用 2 ms。',
      prefix,['改第 2 枚','改第 8 枚'],
      question('Koko 改第 8 枚，9 枚新输入要重算多久？',['6 ms','4 ms','2 ms'],0,['前七枚相同，其中六枚凑齐完整块。剩三枚用 6 ms。','按单枚复用才会把前七枚全扣掉。','最后三枚都需要处理，包括分叉前未凑齐的一枚。']),
      question('重新按 4 枚一块建缓存，仍只改第 8 枚。九枚输入用时多少？',['4 ms','10 ms','6 ms'],1,['前七枚只凑齐一个四枚块。','命中 4 枚，余下 5 枚 × 2 ms = 10 ms。','请按新的四枚块重新分组。']),
      ['vLLM','https://docs.vllm.ai/en/stable/design/prefix_caching/','完整块示例与 “We only cache full blocks”']),
    card('罕见料号还认得吗？','山屋要用小模型辨认站名和罕见料号。Koko 定下要求，四道料号至少答对三道。',
      '80 亿权重，另有固定占用 4 GB。满分 100 道，含 96 道常见题。压成 4 位时总分 98，常见题全部答对。',
      cloud,['16 位权重','4 位权重'],
      question('换成 4 位后，料号还对几道？能上岗吗？',['对 4 道，能','对 3 道，能','对 2 道，还差一道'],2,['98% 是全部题的比例，先扣除常见题。','总共答对 98 道，扣除 96 道常见题再算。','98 − 96 = 2，道数门槛是 3。']),
      question('新柜台两类问题各一半，假设 4 位版的类内正确率不变。预计总准确率？',['98%','75%','50%'],1,['样本比例已经变了，不能沿用旧考卷总分。','(100% + 50%) ÷ 2 = 75%。','50% 是罕见类单独的正确率。']),
      ['MIT HAN Lab · AWQ','https://hanlab.mit.edu/projects/awq','Abstract 中的权重重要性与校准']),
    card('桥下的雨还能留吗？','同一封来信，Michi 先猜「桥、下、雨」。Koko 在「桥」后首选「上」，在草稿的「桥下」后首选「雨」。换一份草稿，能一次交出几枚？',
      '主笔始终贪心解码，同一前缀的首选固定。三枚依次起草，每枚 1 ms。整批核对 8 ms，主笔独写每枚 8 ms。忽略终止和长度截断。',
      bridge,['第 2 枚不合','第 1 枚不合','三枚全合'],
      question('若第一格就错，写到有一枚可以发，谁更快？',['主笔独写，8 ms','两者一样快','先起草，3 ms'],0,['起草后还要核对，11 ms 才发出一枚。','三枚草稿的开销已经付出。','3 ms 时目标模型还没有确认任何一枚。']),
      question('仍在第 2 枚纠正，这回起草每枚 3 ms。发同样两枚，比独写怎样？',['快 8 ms','慢 1 ms','快 1 ms'],1,['核对用时不能代替起草加核对的总和。','3 × 3 + 8 = 17 ms。独写两枚 16 ms。','先算草稿三枚的串行时间，再加一次核对。']),
      ['ICML · Speculative Decoding','https://proceedings.mlr.press/v202/leviathan23a/leviathan23a.pdf','算法 1 的校正与额外抽样。§3.3 的耗时']),
    card('刻一张图版要多久回本？','每封信要执行三个短内核。Michi 可以把三次提交录成一张图，每次重放只需提交一次。',
      'CPU 每次提交 4 μs，GPU 每个内核 1 μs。CPU 可提前提交，三个内核顺序执行。首次录图另花 18 μs，各轮之间串行。',
      gears,['逐次异步提交','重放一张图'],
      question('算上录图开销，运行到第几轮首次净省时间？',['第 1 轮','第 3 轮','第 4 轮'],2,['录图的 18 μs 仍需计入。','三轮所省 18 μs，刚好收回成本。','每轮省 6 μs，四轮共省 24 μs，足以抵消录图。']),
      question('图已录好。独立传输引擎需 8 μs，两项都完成才能交付。传输可在 0 μs 开始，或须等图执行完才开始。两种交付耗时？',['8 和 15 μs','15 和 15 μs','7 和 8 μs'],0,['可并行取 max(7, 8) = 8。有依赖取 7 + 8 = 15。','立刻可传时有独立传输引擎，可以与图重叠。','交付要求执行和传输都完成。']),
      ['NVIDIA · CUDA Graphs','https://developer.nvidia.com/blog/cuda-graphs/','比较重叠提交与 CUDA Graph Implementation 两段时间线']),
    card('给哪位专家开分店？','八枚词元已各自选好专家，六枚选 A、两枚选 B。Michi 又借到一张卡，只能放 A 或 B 的相同副本。',
      '单卡每枚 0.5 ms，同一专家的任务可均分。不同卡并行。分发和汇总另花 0.4 ms，不能重叠。',
      experts,['原来两卡','新卡复制 B','新卡复制 A'],
      question('复制较闲的 B 后，这八枚多久全部交回？',['1.9 ms','3.4 ms','2.4 ms'],1,['忙碌的 A 此时没有副本。','六枚仍在同一张 A 卡，6 × 0.5 + 0.4 = 3.4 ms。','平均分担的前提是同一专家有可用副本。']),
      question('夜间改为 A 接 2 枚、B 接 6 枚。要在 2 ms 内交齐，第三张卡放谁？',['复制 A','都可以','复制 B'],2,['A 已经最闲，B 仍有六枚。','只给冷专家复制不会缩短最长队列。','分成 2、3、3 枚，3 × 0.5 + 0.4 = 1.9 ms。']),
      ['DeepSeek-V3 技术报告','https://arxiv.org/html/2412.19437v2','§3.4.1 的冗余专家与按负载复制']),
    card('首枚先寄，还是等交接？','读来信和续写分给两组，读信组可先寄第一枚。Koko 手里只有两枚回执，想知道旅客在哪一段等。',
      '同组排 30 ms，分组排 5 ms。读输入都要 40 ms。分组需搬 24 MB，链路 1,200 MB/s。KV 就绪后第二枚需 12 ms。步骤串行。',
      post,['同组处理','分组，首枚先寄','分组，搬完再寄首枚'],
      question('分组并先寄首枚，首枚到次枚隔多久？',['12 ms','20 ms','32 ms'],2,['还会等待跨组 KV。','搬完还要等候并写第二枚。','20 ms 搬 KV，再花 12 ms 等候和续写。']),
      question('链路降到 600 MB/s。首枚限 75 ms、间隔限 35 ms。哪项超标？',['先寄超间隔，留到搬完寄超首枚','两种都只超首枚','两种都只超间隔'],0,['搬运用 40 ms。先寄时两枚在 45、97 ms。等搬完才寄时在 85、97 ms。','先寄的首枚仍在 45 ms。','等搬完再寄时，后两枚只隔 12 ms。']),
      ['DistServe','https://www.usenix.org/system/files/osdi24-zhong-yinmin.pdf','§2.1 的服务阶段与第 4 节的设备放置']),
    card('有缓存的渡口值得排队吗？','西岸只有一位旅客，东岸有三位。西岸已存新信前 80 枚，但排第一位的旅客手里有一摞长信。',
      '新信 100 枚。西岸在前共 180 枚、东岸共 10 枚。两岸各处理 2 枚/ms，先来先服务，处理完就出首枚。',
      river,['西岸在前 180 枚','西岸在前 90 枚','西岸在前 40 枚'],
      question('东岸不动，把西岸在前的任务降到多少枚，两边恰好打平？',['80 枚','90 枚','110 枚'],1,['80 枚是能省的计算，东岸自己还有十枚在前。','西岸 (90 + 20)/2，东岸 (10 + 100)/2，都要 55 ms。','110 是东岸的全部工作量，西岸还有新信的 20 枚。']),
      question('恢复原队列，只把东岸降到 1 枚/ms，哪边首枚更早？',['西岸 100 ms','东岸 55 ms','两边同为 100 ms'],0,['西岸仍需 100 ms，东岸变为 110 ms。','55 ms 用的是旧速率。','东岸还有排在新信前面的十枚。']),
      ['llm-d · Token-Aware Routing','https://llm-d.ai/blog/sticky-until-saturated-token-aware-routing','“Deriving τ from the Hardware” 的队列阈值']),
    card('花祭该买哪张账单？','两条邮路各用 60 秒回完相同的 100 封信。A 花 6 元，B 花 7 元。客人只买按时而且答对的信。',
      'A 有 70 封、B 有 90 封同时达标。本轮按时指首枚 ≤75 ms 且平均续写间隔 ≤35 ms。同一张答案表验收，两条路线都计全部费用。',
      summit,['A 路线 · 6 元','B 路线 · 7 元'],
      question('按每千封合格信付费，应签哪张单？',['A，60 元 / 千封','B，约 77.78 元 / 千封','A，约 70.59 元 / 千封'],1,['60 元除以的是全部完成数。','7 ÷ 90 × 1,000 ≈ 77.78，低于 A 的 85.71。','85 封仅满足其中一项，A 同时达标的只有 70 封。']),
      question('A 仍花 6 元，B 的成绩和成本不变。A 至少要几封合格才严格便宜？',['77 封','76 封','78 封'],2,['6 ÷ 77 × 1,000 约 77.92，仍比 B 贵。','6 ÷ 76 仍高于 7 ÷ 90。','6/n < 7/90，n > 77.14，最少 78 封。']),
      ['Stanford HELM','https://crfm.stanford.edu/2022/11/17/helm.html','“2. Multi-metric measurement”的多指标评估'])
  ];
  function figure(view,caption) {
    return `<figure class="case-figure"><figcaption class="case-figcap">${esc(caption)}</figcaption>
      <svg class="case-svg" viewBox="0 0 310 147" role="img" aria-label="${esc(view.description)}"><title>${esc(view.description)}</title>${view.art}</svg></figure>`;
  }
  function choices(q,kind) {
    return `<div class="case-question" role="group" aria-label="${esc(q.ask)}"><h4 class="case-question-title" tabindex="-1">${esc(q.ask)}</h4>
      <div class="case-choices">${q.options.map((name,j)=>`<button type="button" data-case-answer="${kind}" data-case-index="${j}" class="case-answer">${esc(name)}</button>`).join('')}</div>
      <p class="case-feedback" aria-live="polite" aria-atomic="true"></p></div>`;
  }
  function markAnswer(button,q) {
    const idx=Number(button.dataset.caseIndex),ok=idx===q.correct,group=button.closest('.case-question');
    const feedback=group.querySelector('.case-feedback');
    button.classList.add(ok?'case-correct':'case-retry');
    feedback.classList.toggle('case-missed',!ok);
    feedback.textContent=(ok?'答对了。':'再试一次。')+q.feedback[idx];
    if(ok)group.querySelectorAll('button').forEach(b=>{b.disabled=true;});
    return ok;
  }
  // A three-option choice needs at most three distinct attempts. Moving a
  // repeated choice to the end preserves the last explanation without an unbounded log.
  function remember(list, index) {
    const at=list.indexOf(index);
    if(at>=0)list.splice(at,1);
    list.push(index);
  }
  function validHistory(raw,count,stop=-1) {
    if(!Array.isArray(raw) || raw.length>count)return [];
    const result=[];
    for(const idx of raw){
      if(!Number.isInteger(idx) || idx<0 || idx>=count)return [];
      remember(result,idx);
      if(idx===stop)break;
    }
    return result;
  }
  function restore(initial,floor,c) {
    const raw=initial?.v===1 && initial.floor===floor ? initial : {};
    const predictions=validHistory(raw.predictions,c.predict.options.length,c.predict.correct);
    const unlocked=predictions.at(-1)===c.predict.correct;
    const modes=unlocked?validHistory(raw.modes,c.controls.length):[];
    if(unlocked && !modes.length)modes.push(0);
    const practiced=modes.some(i=>i!==0);
    const transfers=practiced?validHistory(raw.transfers,c.transfer.options.length,c.transfer.correct):[];
    return {v:1,floor,predictions,modes,transfers,referenceOpen:raw.referenceOpen===true};
  }
  function mount(root,floor,{onSolve,onChange,initial}={}) {
    if(!root || !Number.isInteger(floor) || floor<4 || floor>15)throw new RangeError('实习楼层为 4 至 15。');
    const c=cards[floor-4],base=c.draw(0),host=document.createElement('article');
    const state=restore(initial,floor,c);
    host.className='case-lab';
    host.innerHTML=`<header class="case-head"><h3 class="case-title">${esc(c.title)}</h3><p class="case-story">${esc(c.story)}</p>
      </header><p class="case-conditions">${esc(c.conditions)}</p>
      <div class="case-boards">${figure(base,'原始条件 · '+c.controls[0])}</div>
      <section class="case-prediction"><span class="case-step">先预测</span>${choices(c.predict,'predict')}</section>
      <section class="case-explore" hidden><span class="case-step">动手改条件</span>
      <div class="case-controls" role="group" aria-label="切换实验条件">${c.controls.map((s,j)=>`<button type="button" class="case-switch" data-case-mode="${j}" aria-pressed="${j===0}">${esc(s)}</button>`).join('')}</div>
      <div class="case-reading" aria-live="polite" aria-atomic="true"></div></section>
      <section class="case-transfer" hidden><span class="case-step">接一张新单</span>${choices(c.transfer,'transfer')}</section>
      <details class="case-source"><summary>核对原理与题设</summary><p>数值均为教学设定。可去原文读${esc(c.source[2])}。</p><a href="${esc(c.source[1])}" target="_blank" rel="noopener noreferrer">${esc(c.source[0])} ↗</a></details>`;
    root.replaceChildren(host);
    const boards=host.querySelector('.case-boards'),explore=host.querySelector('.case-explore'),transfer=host.querySelector('.case-transfer');
    const references=host.querySelector('.case-source');
    function save() {
      if(typeof onChange==='function')onChange({...state,predictions:[...state.predictions],modes:[...state.modes],transfers:[...state.transfers]});
    }
    function updateMode(i) {
      const now=c.draw(i);
      host.querySelectorAll('[data-case-mode]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.caseMode)===i?'true':'false'));
      boards.classList.toggle('case-pair',i!==0);
      boards.innerHTML=figure(base,'原始条件 · '+c.controls[0])+(i?figure(now,'改变之后 · '+c.controls[i]):'');
      host.querySelector('.case-reading').innerHTML=`<div class="case-result"><span>本次结果</span><strong>${esc(now.result)}</strong></div><p>${esc(now.formula)}</p><p>${esc(now.explanation)}</p>`;
      transfer.hidden=!state.modes.some(mode=>mode!==0);
    }
    function openExperiment() {
      explore.hidden=false;
      explore.insertBefore(boards,explore.querySelector('.case-reading'));
      updateMode(state.modes.at(-1));
    }
    function replay(kind,q,attempts) {
      for(const idx of attempts)markAnswer(host.querySelector(`[data-case-answer="${kind}"][data-case-index="${idx}"]`),q);
    }
    replay('predict',c.predict,state.predictions);
    if(state.predictions.at(-1)===c.predict.correct)openExperiment();
    replay('transfer',c.transfer,state.transfers);
    transfer.classList.toggle('case-solved',state.transfers.at(-1)===c.transfer.correct);
    references.open=state.referenceOpen;
    references.addEventListener('toggle',()=>{
      if(references.open===state.referenceOpen)return;
      state.referenceOpen=references.open;save();
    });
    host.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b || !host.contains(b) || b.disabled)return;
      if(b.dataset.caseMode!=null && !explore.hidden){
        const mode=Number(b.dataset.caseMode);
        remember(state.modes,mode);updateMode(mode);save();return;
      }
      const kind=b.dataset.caseAnswer;
      if(kind!=='predict' && kind!=='transfer')return;
      if(kind==='transfer' && transfer.hidden)return;
      const prediction=kind==='predict',q=prediction?c.predict:c.transfer;
      const ok=markAnswer(b,q);
      remember(prediction?state.predictions:state.transfers,Number(b.dataset.caseIndex));
      if(ok && prediction){state.modes=[0];openExperiment();}
      if(ok && !prediction)transfer.classList.add('case-solved');
      if(!window.Sfx?.muted)window.Sfx?.meow?.(ok?'michi':'koko',ok?'success':'retry',{level:.35});
      const feedback=b.closest('.case-question').querySelector('.case-feedback');
      if(ok){feedback.tabIndex=-1;feedback.focus({preventScroll:true});}
      // Native nearest scrolling also respects the enclosing dungeon sheet's scrollport.
      feedback.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
      save();
      if(ok && !prediction && typeof onSolve==='function')onSolve();
    });
  }
  const sources=Object.freeze(cards.map(c=>Object.freeze([...c.source])));
  const getTitle=floor=>Number.isInteger(floor)?cards[floor-4]?.title:undefined;
  return Object.freeze({mount,getTitle,sources});
})();
