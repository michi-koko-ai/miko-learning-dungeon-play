/* The story plates are static illustrations, independent of the live model.
   The caption offers one concrete action or one question, never a score. */
window.DiscoveryStory=(()=>{
 'use strict';
 const plates=[
  ['Michi 举起饭团订单，Koko 摸着下巴。','店门第一次打开。新订单来了，模型需要重学吗？'],
  ['樱花纸条被剪成了小段，柜台上悬着铜铃。','先逐字数，再把能合并的片段拼在一起。哪一步让铃声少了一次？'],
  ['Koko 从一排绘有鱼和饭团的小抽屉里取出卡片。','想象每个抽屉里放一行数。编号决定拉开哪个抽屉。'],
  ['两只猫看着一颗金珠沿彩色滑道滚动。','把概率当成一条分段的彩带。如果一段变窄，同一颗珠子还会落在里面吗？'],
  ['Michi 和 Koko 一颗接一颗地穿着彩珠。','第一枚接到末尾后，下一次打分能读到什么新信息？'],
  ['两只猫眯着眼睛咬下热饭团。','店里收工了。换一个词表，再用订单的字数估算成本，还靠谱吗？'],
  ['同一张石桌上，樱花和一枚金币落在两只猫面前。','「樱花」和「花钱」里的花，哪个线索能让你分辨？'],
  ['Koko 凝视一束穿过三棱镜的光。','拿同一行输入，分别算 Q、K 和 V。哪一步换了权重表？'],
  ['两只猫一起拨动黄铜星盘。','两支指针一起转，夹角会变吗？试着只移动其中一支。'],
  ['Michi 正要扑向一颗红毛球。','谁在问，谁被看？先找出提问位置的 Q，再去找各位置的 K。'],
  ['Koko 正用天平称量两颗宝石。','把每个分数都除以同一个正数，先预测排名，再预测份额。'],
  ['两只猫在池边点亮了三盏大小不同的灯。','如果三盏灯合起来只有一份光，各自会占多少？'],
  ['Michi 从蓝色门帘后探出脑袋，门帘另一侧藏着毛球。','帘子挡住了毛球。换掉帘子后的东西，帘子前的读数会变吗？'],
  ['红毛球牵出三道光，连向三盏灯。','线的粗细表示权重。每盏灯还带着自己的值。两者相乘才是贡献。'],
  ['两只猫透过不同颜色的放大镜看花。','两个头读同一行，各带回一份结果。怎样合回原来的宽度？'],
  ['Michi 看着光从一层玻璃碗落到下一层。','沿两条路走一遍。一条保留进入这一小段时的向量，另一条给它补充信息。'],
  ['Koko 从神社檐下的三块绘马上选了一块。','位置之间的权重已经算完了。现在选词，概率要在哪些候选之间分配？'],
  ['一只纸鹤从 Michi 的爪尖飞向桥上的 Koko。','译文正在提问。线索可以来自已经写下的译文，也可以来自读完的原文。'],
  ['两只猫把一颗闪亮的宝石收进木箱。','追加一枚词元后，箱子里哪些旧 K、V 还能用？'],
  ['Michi 在铃铛和沙漏前读一封长信。','从递出信算起，第一声铃响之前都等了什么？'],
  ['Koko 在晚霞中的月台上拉响铜铃。','三声铃之间有几个间隔？要把第一声之前的等待算进去吗？'],
  ['车站里的绿色晶石排在双猫身后。','假设每格都要留 K 和 V。信越长，箱子里需要留多少空间？'],
  ['Michi 折信，Koko 抬起爪子准备报站。','切得更碎，乘客能更频繁地听见报站。读完信的人会等得更短吗？'],
  ['双猫从红色电车的车窗探出头，远处是雪山和星空。','换一封更短的信，旧的分块方案还能满足两个人的时限吗？']
 ];
 const reflections=[
  ['两段话一样长。一段切成 6 枚，另一段切成 10 枚。只按输入词元计费，第二段会贵几成？','单价相同，且不计模板与缓存时，多花 (10 − 6) ÷ 6 ≈ 66.7%。先用实际分词器计数，字数不能代替账单。'],
  ['某个头分给「追」的份额是 25%。只把它的 V 从 4 改成 8，读回的数改变多少？','固定 Q、K 和掩码时，份额不变。增加 0.25 × (8 − 4) = 1。换掉输入词元可能同时改变 Q、K 和 V，结论就要重算。'],
  ['三枚输出在 250、270、310 ms 到达。有人说平均每枚等 103 ms，他漏掉了什么？','首枚单独等了 250 ms。后两次间隔为 20 和 40 ms，平均 30 ms。整段耗时除以三，分不出开头慢和中途停顿。'],
  ['某一步算术至少需 5 ms，搬运至少需 12 ms。如果只把算力翻倍，理想耗时下界是多少？','在能完全重叠的简化模型里，下界仍为 max(2.5, 12) = 12 ms。要缩短这条下界，需要减少搬运或提高带宽。'],
  ['每页容纳 16 枚词元，两个请求各有 17 枚，页不共享。要留几个槽位？','每个请求两页，总计 4 × 16 = 64 个槽位，实际用了 34 个。若不算页表，末页留下 30 个空位。'],
  ['启动一次需 800 ms，随后每个请求都要 100 ms。连续做 10 次且不卸载，平均要多久？','总计 800 + 10 × 100 = 1,800 ms，平均 180 ms。第一次要等 900 ms，单报平均值会藏起冷启动。'],
  ['有两个位置，甲还要 1 步，乙还要 5 步，丙在排队。用连续批处理，丙最早何时能进？','若丙已就绪、显存足够且允许每步换人，甲完成后的下一步就能进。实际系统还需为丙的预填充留出算力。'],
  ['缓存按 4 枚一块复用完整前缀。新信只改了第 7 枚，最多能稳妥复用几枚？','相同前缀只有前 6 枚，其中只有第一块完整，因此复用 4 枚。不能跳过变化的一块去复用后文。'],
  ['900 道常见题全对，100 道少见题只对 60 道。总分能替少见题把关吗？','总分 96%，少见题只有 60%。压缩前后要在同一批题上分组对照，再按场景决定能否接受。'],
  ['采用贪心核验，草稿是「桥、下、雨」，目标在「桥」后要「上」。能把「雨」接在「上」后吗？','此轮只能确定「桥、上」。之前的「雨」依据「桥、下」算出，要按新前缀继续核验，不能直接沿用。'],
  ['录图一次花 100 微秒，之后每次省 4 微秒。第几次开始净省时？','25 次刚好抵消录图成本，26 次才净省 4 微秒。条件是同一张图可反复使用，且没有额外重录成本。'],
  ['四张卡各处理一组任务，每张每毫秒做一份。负载从 4、4、4、4 变成 10、2、2、2，同步点会等多久？','忽略通信，耗时由最慢的卡决定，从 4 ms 变成 10 ms。平均工作量没变，完成时间却变成 2.5 倍。'],
  ['要送 240 MB 的缓存，链路为 12 GB/s。单算传输要多久？','按十进制单位，240 ÷ 12,000 秒 = 20 ms。排队、握手和复制会增加耗时，能否与计算重叠也要单独测。'],
  ['热副本排队 50 ms，命中后再算 5 ms。冷副本排队 5 ms，再算 35 ms。要首枚快选谁？','忽略其余差异，热副本共 55 ms，冷副本 40 ms。此次排队差额大于复用能省下的时间。'],
  ['两个方案各收 100 单。甲花 5 元有 50 单同时达标，乙花 8 元有 90 单达标。哪家每份合格回答更便宜？','甲每份 0.10 元，乙约 0.089 元。若成本包含处理失败请求的开销，应除以同时满足质量和时限的份数。']
 ];

 function create({esc,face,readNote}){
  const plate=index=>{
   const id='story-'+(Math.floor(index/6)+1),row=Math.floor(index%6/2),col=index%2;
   const src=window.mikoImg?.[id]||['img',id+'.webp'].join('/');
   return `<span class="folio-window"><img alt="${esc(plates[index][0])}" src="${src}" style="left:${-100*col}%;top:${-100*row}%" width="1200" height="1200" decoding="async" draggable="false"></span>`
  };
  const frame=(i,at)=>[0,6,19][i]+at;
  const button=(i,at,hero=false)=>{
   const index=frame(i,at);
   return `<button type="button" data-plate="${index}" class="folio-shot${hero?' folio-hero':''}" aria-haspopup="dialog" aria-label="看大图 · ${esc(plates[index][0])}">${plate(index)}<span class="folio-zoom" aria-hidden="true">＋</span></button>`
  };
  function enable(root){
   root.addEventListener('click',e=>{
    const open=e.target.closest('button[data-plate]');
    if(!open||!root.contains(open))return;
    const n=Number(open.dataset.plate);
    const dialog=document.createElement('dialog');
    dialog.className='folio-pop';
    dialog.setAttribute('aria-label','双猫分镜 · '+plates[n][0]);
    dialog.innerHTML=plate(n)+`<div><p>${esc(plates[n][1])}</p><button type="button" autofocus>回图解</button></div>`;
    root.append(dialog);
    const exit=()=>{dialog.close();dialog.remove();if(open.isConnected)open.focus({preventScroll:true})};
    dialog.querySelector('button').onclick=exit;
    dialog.addEventListener('click',ev=>{if(ev.target===dialog)exit()});
    dialog.addEventListener('keydown',ev=>{
     if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();exit()}
     if(ev.key==='Tab'){ev.preventDefault();ev.stopPropagation();dialog.querySelector('button').focus()}
    });
    dialog.addEventListener('cancel',ev=>{ev.preventDefault();exit()});
    dialog.showModal();
    window.Sfx?.play('pop',.18)
   })
  }
  function recall(f){
   const [q,a]=reflections[f.i];
   return `<details class="folio-retell"><summary>讲给 Michi 听　·　换道题试试</summary>
    <div>${face('michi','happy')}<p>${esc(q)}</p></div>
    <label>本层委托笔记（可选，和背包共用）<textarea data-note="${f.id}" maxlength="2000" rows="3" placeholder="我的猜想是……因为……">${esc(readNote?.(f.id)||'')}</textarea></label>
    <details><summary>听 Koko 怎么算</summary><p>${esc(a)}</p></details>
   </details>`
  }
  return {button,enable,recall}
 }
 return {create}
})();
