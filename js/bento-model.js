/* A trainable retrieval head. The sole learned tensor is Wq (3 × 3).
   One query, three complete order slips. Predict never receives a target.
   We deliberately use different *fixed* key encodings in the two runs. */
window.BentoModel=(()=>{
 'use strict';
 const guests=['Michi','Koko','雪团'],tastes=['梅子','鲑鱼','昆布'];
 const seats=[0,1,2],orders=[seats,[1,0,2],[2,1,0],[0,2,1],[1,2,0],[2,0,1]];
 // Index by guest. Each table is a permutation, so the correct food occurs
 // once. No assignment in the second list is used in gradient computation.
 const trainTables=[[0,1,2],[1,2,0],[2,0,1]],heldTables=[[0,2,1],[2,1,0],[1,0,2]];
 const zero=()=>seats.map(()=>[0,0,0]);
 const unit=n=>seats.map(i=>+(n===i));
 const rank=3,lr=9,limit=12;
 const slips=(line,food)=>line.map(guest=>({guest,taste:food[guest]}));
 function predict(W,q,cards,identity){
  // q is one-hot, so q × W selects a single row. Keys and values are
  // fixed one-hot vectors, not trainable embeddings.
  const query=W[q].slice(),keys=cards.map(({guest},i)=>unit(identity?guest:i));
  const values=cards.map(({taste})=>unit(taste));
  const scores=keys.map(k=>k.reduce((s,x,j)=>s+x*query[j],0)/Math.sqrt(rank));
  const peak=Math.max(...scores),ex=scores.map(s=>Math.exp(s-peak));
  const den=ex.reduce((s,n)=>s+n,0),weights=ex.map(e=>e/den);
  const probs=seats.map(t=>values.reduce((s,v,i)=>s+v[t]*weights[i],0));
  const top=probs.reduce((all,p,i)=>p===Math.max(...probs)?[...all,i]:all,[]);
  return {query,keys,values,scores,weights,probs,pick:top.length===1?top[0]:null}
 }
 function batch(W,identity=false){
  const grad=zero(),size=trainTables.length*rank;
  let loss=0,hits=0;
  for(const table of trainTables){
   const cards=slips(seats,table);
   for(const q of seats){
    const label=table[q],p=predict(W,q,cards,identity);
    hits+=+(p.pick===label);
    loss-=Math.log(p.probs[label])/size;
    p.weights.forEach((a,i)=>{
     const residual=a-Number(cards[i].taste===label);
     p.keys[i].forEach((k,j)=>grad[q][j]+=k*residual/(Math.sqrt(rank)*size))
    })
   }
  }
  return {loss,hits,grad}
 }
 function step(W,identity=false){
  const {grad}=batch(W,identity);
  return W.map((row,i)=>row.map((x,j)=>x-lr*grad[i][j]))
 }
 function learn(n,identity=false){
  if(!Number.isInteger(n)||n<0||n>limit)throw RangeError('无效轮数');
  let W=zero();
  for(let i=0;i<n;i++)W=step(W,identity);
  return W
 }
 function evaluate(W,identity){
  const byOrder=orders.map(order=>{
   let hits=0;
   for(const table of heldTables)for(const q of seats){
    const p=predict(W,q,slips(order,table),identity);
    hits+=+(p.pick===table[q])
   }
   return hits
  });
  return {byOrder,hits:byOrder.reduce((a,b)=>a+b,0),total:orders.length*heldTables.length*rank}
 }
 // A held-out assignment can still look exactly like a practice table when
 // the encoding drops the guest names. Count collisions using the actual
 // Q, K and V tensors at a fixed checkpoint, never the target or prediction.
 function overlap(W,identity){
  const view=(line,food,q)=>{
   const {query,keys,values}=predict(W,q,slips(line,food),identity);
   return JSON.stringify([query,keys,values])
  };
  const seen=new Map();
  for(const table of trainTables)for(const q of seats)seen.set(view(seats,table,q),table[q]);
  let same=0,conflicts=0;
  for(const line of orders)for(const table of heldTables)for(const q of seats){
   const key=view(line,table,q);
   if(!seen.has(key))continue;
   same++;conflicts+=+(seen.get(key)!==table[q])
  }
  return {same,conflicts}
 }
 function restore(raw){
  const valid=raw?.v===1&&Number.isInteger(raw.epoch)&&raw.epoch>=0&&raw.epoch<=limit;
  const integer=(n,max,initial)=>valid&&Number.isInteger(n)&&n>=0&&n<=max?n:initial;
  const epoch=valid?raw.epoch:0;
  const guess=epoch?integer(raw.guess,3,-1):-1,open=guess!==-1;
  return {v:1,epoch,guess,identity:open&&raw.identity===true,order:open?integer(raw.order,5,1):0,
   flavor:open?integer(raw.flavor,2,0):0,guest:integer(raw?.guest,2,1),tested:open&&raw.tested===true,sample:open&&raw.tested===true&&raw.sample===true}
 }
 return {guests,tastes,orders,seats,trainTables,heldTables,slips,predict,learn,step,batch,evaluate,overlap,restore,lr,limit,unit}
})();
