/* Read the very same vectors that produced this slip. The display never
   feeds rounded values or a selected attention row back into the model. */
window.ReplyLens=(()=>{
 'use strict';
 const M=window.ReplyModel,W=M.weights,T=M.tokens;
 const range=n=>Array.from({length:n},(_,i)=>i);
 const f=(n,d=3)=>String(+n.toFixed(d)).replace('-','−');
 const percent=v=>v===0?'0%':v===1?'100%':v<.0001?'＜0.01%':v>.9999?'＞99.99%':f(v*100,2)+'%';
 const eq=s=>`<div class="rp-eq">${s}</div>`;
 const note=s=>`<p class="rp-foot">${s}</p>`;
 const vec=row=>'['+row.map(n=>f(n)).join(', ')+']';
 function choices(name,labels,active){
  return `<div class="rp-choices rp-choices-${name}">${labels.map((text,i)=>`<button type="button" data-rp="${name}" data-v="${i}" aria-pressed="${active===i}">${text}</button>`).join('')}</div>`
 }
 function pick(name,label,labels,active){
  return `<label class="rp-label"><span>${label}</span><select data-rp="${name}">${labels.map((text,i)=>`<option value="${i}" ${active===i?'selected':''}>${text}</option>`).join('')}</select></label>`
 }
 function scatter(data,label,j,max){
  return `<div class="rp-vector"><span>${label}</span><div class="rp-sticks" aria-hidden="true">
   ${data.map((v,i)=>`<i class="${j===i?'rp-current':''}"><b style="--rise:${Math.abs(v)/max*46}%;--bottom:${v<0?50+46*v/max:50}%;--bar:${v<0?'#b9693f':'#237568'}"></b></i>`).join('')}</div>
   <strong>${f(data[j])}</strong></div>`
 }
 function sumProducts(a,b,label){
  return `<details class="rp-sum"><summary>${label} · 展开 ${a.length} 项</summary>
   <div>${a.map((x,i)=>`<span>${i+1}.　${f(x)} × ${f(b[i])}</span>`).join('')}</div>
   ${eq('乘积加总 ≈ '+f(M.dot(a,b),5))}</details>`
 }
 function entering(row,layer,j,w,id){
  const {x,norm}=row,limit=Math.max(.000001,...[...x,...norm.value].map(Math.abs));
  return `<h3>为什么不能直接拿词表编号做乘法？</h3>
   <p>编号只是索引。${layer?'上一层已经让每一格读过它前面的内容。现在把上一层输出的 16 个数整行接过来。':'「'+T[id]+'」编号为 '+id+'。用它在嵌入表中找一行，得到训练时学到的 16 个数。编号较大没有“更重要”的含义。'}</p>
   <div class="rp-mathpaper">${pick('axis','沿一维追踪',range(16).map(n=>'第 '+(n+1)+' 维'),j)}
   ${layer?`<p class="rp-handoff">第 1 层输出的第 ${j+1} 维 = 第 2 层输入的第 ${j+1} 维 = ${f(x[j])}</p>`:''}
   ${scatter(x,layer?'前层输出':'嵌入表',j,limit)}${scatter(norm.value,'调尺度后',j,limit)}</div>
   ${note('长短表示大小，青色为正、茶色为负。两行共用刻度，右侧是选中维度的数。')}
   <h4>让每个位置用可比的尺度进入注意力</h4>
   <p>RMSNorm 先求 16 项平方的平均数，加一个防止除零的小数，再开根号。每项除以这个共同的尺度，最后乘上各自学到的增益。</p>
   ${eq('尺度 = √('+f(M.dot(x,x))+' ÷ 16 + 0.00001) ≈ '+f(norm.divisor)+'<br>第 '+(j+1)+' 维 → '+f(x[j])+' ÷ '+f(norm.divisor)+' × '+f(w.attn[j])+' ≈ '+f(norm.value[j]))}
   ${sumProducts(x,x,'平方和')}
   ${note('RMSNorm 没有减去均值。它处理一格向量的大小。接下来的 softmax 负责在多个位置间分配权重。注意力与小网络前各会做一次 RMSNorm。')}`
 }

 // A common translation adds the same angle to both vectors. Hold the
 // unrotated Q and K fixed. This is a coordinate experiment, not a new run.
 function rotation(s,q,k,p,t){
  const pair=s.pairAxis,offset=s.shift===1?3:0;
  const xy=row=>row.slice(pair*2,pair*2+2);
  const a=xy(q),b=xy(k);
  const limit=Math.max(.0001,Math.hypot(...a),Math.hypot(...b));
  const x=xy(M.rotate(q,p+offset)),y=xy(M.rotate(k,t+offset));
  const origA=xy(M.rotate(q,p)),origB=xy(M.rotate(k,t));
  const dot=M.dot(x,y),before=M.dot(origA,origB);
  function compass(title,A,B){
   function ray(v,color,label){
    const dx=v[0]*48/limit,dy=-v[1]*48/limit;
    const angle=Math.atan2(dy,dx),len=Math.hypot(dx,dy);
    return `<g transform="rotate(${angle*180/Math.PI})"><path d="M0 0H${len}" stroke="${color}" stroke-width="2.5" fill="none"/><path d="M${len} 0l-6-3v6Z" fill="${color}"/></g>
     <text x="${dx+10*Math.cos(angle)}" y="${dy+10*Math.sin(angle)+4}" font-size="12" font-weight="bold" text-anchor="middle" fill="${color}">${label}</text>`
   }
   return `<g><circle r="48" fill="#fffef5" stroke="#bea881" stroke-dasharray="3 3"/>
    <path d="M-53 0h106M0-53V53" stroke="#cfbfaa"/>
    ${ray(A,'#0c6354','Q')}${ray(B,'#a44524','K')}
    <text x="0" y="79" font-size="14" text-anchor="middle" fill="#443b33">${title}</text></g>`
  }
  return `<section class="rp-rotate">
   ${choices('pairAxis',['前两维 · 快','后两维 · 慢'],pair)}
   <svg viewBox="0 0 320 155" role="img" aria-label="查询和键在同一二维平面的旋转。所选分量对旋转后的点积为 ${f(dot,5)}。">
    <g transform="translate(75 65)">${offset?compass('位置 '+p+' 和 '+t,origA,origB):compass('未旋转',a,b)}</g>
    <g transform="translate(245 65)">${compass('位置 '+(p+offset)+' 和 '+(t+offset),x,y)}</g>
    <path d="M145 65h30l-6-6m6 6l-6 6" fill="none" stroke="#7d7761" stroke-width="2"/>
   </svg>
   ${choices('shift',['原位置','一起平移 3 格'],s.shift)}
   <div class="rp-eq" role="status">这一对分量的点积<br>${offset?'原位置 '+f(before,5)+' → 平移后 '+f(dot,5):'未旋转 '+f(M.dot(a,b),5)+' → 原位置 '+f(before,5)}<br>两格的位置差为 ${p-t}</div>
   ${note(offset?'两支箭头在原位置基础上一起转过相同角度。夹角保持不变，所以点积相同。这里只移动位置编号，没有插入新词。':'左边还没有加位置，右边分别按 '+p+' 和 '+t+' 号位置旋转。'+(p===t?'两支箭头转过相同角度。':'两个角度不同，点积可能改变。')+'再按「一起平移 3 格」试试。')}
  </section>`
 }

 function reading(rows,ids,s,p,w){
  const row=rows[p],h=s.head,H=row.attention[h],g=H.group,t=s.focus;
  const source=rows[t],Q=row.q[h],K=source.k[g],V=source.v[g],future=t>p;
  const positions=ids.map((id,j)=>(j+1)+' · '+T[id]),pickDim=s.part;
  const dot=M.dot(Q,K),score=dot/Math.sqrt(W.dim);
  const visible=H.weights,top=visible.indexOf(Math.max(...visible));
  return `<h3>这一行把目光投向了哪里？</h3>
   <p>用第 ${p+1} 格「${T[ids[p]]}」的查询 Q 去找各格的键 K。每个头分配自己的权重，再把值 V 按份额带回来。</p>
   ${choices('head',['头 1','头 2','头 3','头 4'],h)}
   <div class="rp-groups">${[0,1].map(n=>`<span class="${g===n?'rp-touched':''}">头 ${2*n+1} 和 ${2*n+2} 共用 KV ${n+1}</span>`).join('')}</div>
   <div class="rp-heat" aria-label="选择一个被看的位置">${ids.map((id,j)=>`<button type="button" data-rp="focus" data-v="${j}" aria-pressed="${j===t}" class="${j>p?'rp-blocked':''}" style="--wash:${j>p?0:visible[j].toFixed(5)}"><small>${j+1}</small>${T[id]}<b>${j>p?'遮住':percent(visible[j])}</b></button>`).join('')}</div>
   <div class="rp-part" role="status">${future?'第 '+(t+1)+' 格在未来，贡献为零。':('第 '+(t+1)+' 格的 V × '+percent(visible[t])+' ≈ '+vec(H.pieces[t]))}</div>
   ${note('最深的格子是这一头权重最大的位置。这里是第 '+(top+1)+' 格「'+T[ids[top]]+'」。切换头再看。一个头的权重不能单独说明整个模型为何选某个词。')}
   <div class="rp-mathpaper"><b>第 ${p+1} 格读第 ${t+1} 格「${T[ids[t]]}」</b>
    ${eq('Q = '+vec(Q)+'<br>K = '+vec(K)+'<br>分数 = Q · K ÷ √4 ≈ '+f(score,4))}
    ${future?'这一格处在未来。上面是事后用两个向量试算的值。实际前向根本没把它放入本行，等价于填入 −∞，权重为零。':
    `<p>将同一行可见的分数变成正数，再除以总和。为避免溢出，先从每项里减掉这行的最高分。</p>
    ${eq('权重 = exp('+f(score)+' − '+f(Math.max(...H.scores))+') ÷ '+f(H.scores.reduce((a,v)=>a+Math.exp(v-Math.max(...H.scores)),0))+' ≈ '+percent(visible[t])+'<br>V = '+vec(V)+'<br>这一格带回 '+vec(H.pieces[t]))}`}
    ${eq('汇总 '+(p+1)+' 格 → '+vec(H.out))}
    ${sumProducts(Q,K,'Q 与 K 的点积')}
    <details><summary>每一格贡献了多少？</summary>
     ${pick('part','查看 V 的分量',['第 1 维','第 2 维','第 3 维','第 4 维'],pickDim)}
     <ol>${H.pieces.map((a,j)=>`<li>${T[ids[j]]}　${percent(H.weights[j])} × ${f(rows[j].v[g][pickDim])} ≈ ${f(a[pickDim],5)}</li>`).join('')}</ol>
     ${eq('相加 ≈ '+f(H.out[pickDim],5))}
    </details>
   </div>
   <details><summary>Q、K、V 和位置从哪里来？</summary>
    <p>每个投影都是用一行 16 维的输入与一行训练好的权重做点积。四个查询头各有 4 维，两个键值头各有 4 维。每两个查询头读同一组 K、V，叫分组查询注意力 GQA。</p>
    ${sumProducts(row.norm.value,w.q[h*4],'当前查询旋转前的第 1 维')}
    ${sumProducts(source.norm.value,w.k[g*4],'选中键旋转前的第 1 维')}
    ${sumProducts(source.norm.value,w.v[g*4],'选中值的第 1 维')}
    <p>RoPE 按位置把 Q、K 的二维分量对各自旋转。两支向量一起转相同角度，点积不变。转角有差，点积就能反映相对距离。这里第 1 格的位置编号是 0。</p>
    ${eq('Q 原 '+vec(row.q0[h])+'<br>转 '+p+' 和 '+f(p/100)+' 弧度 → '+vec(Q)+'<br>K 原 '+vec(source.k0[g])+'<br>转 '+t+' 和 '+f(t/100)+' 弧度 → '+vec(K))}
    ${rotation(s,row.q0[h],source.k0[g],p,t)}
    ${note('前两维转位置编号那么多弧度，后两维只转它的百分之一。V 保持原方向。缓存存下旋转后的 K 和原 V。')}
   </details>`
 }
 function feed(row,j,w,unit){
  const {x,delta,joined,residual,pre,gate,up,gated,update,out}=row;
  const limit=Math.max(.000001,...[...x,...delta,...residual,...update,...out].map(Math.abs));
  return `<h3>它怎么保留原话，又加上新发现？</h3>
   <p>四个头各带回 4 个数。拼成 16 个数后，输出投影 W<sub>O</sub> 把它们混合起来，得到注意力增量。把增量加回原输入，叫残差连接。</p>
   <div class="rp-mathpaper">${pick('axis','选同一维看两次相加',range(16).map(n=>'第 '+(n+1)+' 维'),j)}
    ${scatter(x,'原输入',j,limit)}${scatter(delta,'＋注意力',j,limit)}${scatter(residual,'第一次和',j,limit)}
    ${scatter(update,'＋小网络',j,limit)}${scatter(out,'这层输出',j,limit)}
    ${eq(f(x[j])+' + ('+f(delta[j])+') ≈ '+f(residual[j])+'<br>'+f(residual[j])+' + ('+f(update[j])+') ≈ '+f(out[j]))}
    ${note('五行共用一个刻度。青柱向上，茶色柱向下，浅黄色底标出同一维。')}
    ${sumProducts(joined,w.mix[j],'四头拼接后乘输出投影')}
   </div>
   <h4>这格里的小网络又做了什么？</h4>
   <p>先对第一次相加的结果做 RMSNorm。接下来的前馈网络只处理这一格。它同时算出两组各 32 个数。一组经过 SiLU 当作门，逐项乘另一组，最后压回 16 维。这种门控方式叫 SwiGLU。</p>
   <div class="rp-mathpaper">
    ${pick('unit','观察一个门',range(32).map(n=>'第 '+(n+1)+' 项'),unit)}
    ${eq('门输入 g ≈ '+f(gate[unit])+'　另一支 u ≈ '+f(up[unit])+'<br>SiLU(g) = g ÷ (1 + exp(−g)) ≈ '+f(gate[unit]/(1+Math.exp(-gate[unit])))+'<br>相乘后 ≈ '+f(gated[unit],5))}
    ${sumProducts(pre.value,w.gate[unit],'门输入 g')}
    ${sumProducts(pre.value,w.up[unit],'另一支 u')}
    ${sumProducts(gated,w.down[j],'压回第 '+(j+1)+' 维')}
   </div>
   ${note('两道残差都加回未归一化的主分支。小网络只混合同一位置不同维度的信息，下一层注意力才能把它传到别的位置。')}`
 }
 function readout(r,s){
  const rank=r.logits.map((v,i)=>i).sort((a,b)=>r.logits[b]-r.logits[a]);
  const id=rank[s.rank],z=Math.max(...r.logits);
  return `<h3>回信为什么选出了「${T[r.pick]}」？</h3>
    <p>取最后一层最后位置的 16 个数，再做一次 RMSNorm。与词表里每一项对应的读出权重做点积，得到 14 个分数，叫 logits。点一行检查。</p>
    <div class="rp-logit-list"><div><span>词元</span><span>分数</span><span>概率</span></div><div aria-hidden="true"><span>词元</span><span>分数</span><span>概率</span></div>
    ${rank.map((k,i)=>`<button type="button" data-rp="rank" data-v="${i}" aria-pressed="${i===s.rank}" style="--prob:${r.probs[k]*100}%"><b>${T[k]}</b><span>${f(r.logits[k])}</span><span>${percent(r.probs[k])}</span></button>`).join('')}</div>
    <div class="rp-mathpaper"><b>候选「${T[id]}」</b>
    ${eq('分数 ≈ '+f(r.logits[id],5)+'<br>概率 = exp('+f(r.logits[id])+' − '+f(z)+') ÷ '+f(r.logits.reduce((a,v)=>a+Math.exp(v-z),0),5)+' ≈ '+percent(r.probs[id]))}
    ${sumProducts(r.final.value,W.lm[id],'最后位置 × 读出权重')}
    </div>
    <p>这里用贪心解码，直接取分数最高的一项。softmax 让我们读出概率，不会改变排名。高概率只能说明模型偏向这个答案。</p>
    ${note('注意力的 softmax 比较输入中的位置，输出的 softmax 比较词表里的候选。这里点选候选只为验算，生成结果不会被改写。')}`
 }
 function draw(runs,s){
  const n=s.at-1,r=runs[n],ids=r.cache.ids,layer=s.layer;
  const records=runs.slice(0,n+1).flatMap(x=>x.records);
  const rows=records.map(row=>row[layer]),p=s.query<0?ids.length-1:s.query;
  const w=W.layers[layer],row=rows[p];
  const tabs=['看输入','看注意力','看两次相加','看词表'];
  const view=()=>[()=>entering(row,layer,s.axis,w,ids[p]),()=>reading(rows,ids,s,p,w),
   ()=>feed(row,s.axis,w,s.unit),()=>readout(r,s)][s.tab]();
  return `<section class="rp-glass">
    <div class="rp-line"><b>第 ${s.at} 轮 · 输出「${T[r.pick]}」</b><button type="button" data-rp="back">回收据 ↑</button></div>
    ${choices('tab',tabs,s.tab)}
    ${s.tab!==3?`<div class="rp-windows">
     ${pick('layer','解码器',['第 1 层','第 2 层'],layer)}
     ${pick('query','查看哪一行',ids.map((id,j)=>(j+1)+' · '+T[id]),p)}
    </div>
    ${note(p===ids.length-1?'最后一行负责预测下一枚。试着改看第 4 行，比较被遮住的位置。':(p<r.keep?'这一行的中间值是前轮留下的教学记录。续写实际只复用 K、V。':'这是前面的一行。改变观察位置不会改变最后一行的输出。'))}`:note('读出始终使用第 2 层最后一行。')}
    ${view()}
    ${note('图里显示四舍五入的近似值，模型使用完整精度。')}
    <div class="rp-line"><button type="button" data-rp="back">‹ 回到生成</button>
    ${s.tab===2&&layer===0?'<button type="button" data-rp="handoff" class="rp-primary">把这 16 个数送进第 2 层 →</button>':s.tab===3?'<button type="button" data-rp="challenge">试着改订单 →</button>':`<button type="button" data-rp="tab" data-v="${s.tab+1}">下一站 · ${tabs[s.tab+1]} →</button>`}</div>
   </section>`
 }
 return {draw,choices,pick,f,percent}
})();
