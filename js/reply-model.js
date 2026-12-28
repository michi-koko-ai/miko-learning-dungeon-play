/* A two-layer causal decoder. No answer table or external requests.
   Only K and V are read from the prefix. The detailed records are for
   the microscope and never become input to subsequent generation. */
window.ReplyModel=(()=>{
 'use strict';
 const W=window.ReplyWeights;
 const {tokens,width,heads,groups,dim,base,epsilon,layers}=W;
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const add=(a,b)=>a.map((v,i)=>v+b[i]);
 const linear=(x,M)=>M.map(row=>dot(row,x));
 const chunks=x=>Array.from({length:x.length/dim},(_,j)=>x.slice(dim*j,dim*(j+1)));
 const distance=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
 function normalize(x,gain){
  const divisor=Math.sqrt(dot(x,x)/x.length+epsilon);
  return {divisor,value:x.map((v,i)=>v*gain[i]/divisor)}
 }
 function rotate(x,position){
  const out=[];
  for(let j=0;j<dim;j+=2){
   const angle=position/Math.pow(base,j/dim),a=Math.cos(angle),b=Math.sin(angle);
   out.push(x[j]*a-x[j+1]*b,x[j]*b+x[j+1]*a)
  }
  return out
 }
 function softmax(a){
  const peak=Math.max(...a),e=a.map(v=>Math.exp(v-peak)),sum=e.reduce((s,v)=>s+v);
  return e.map(v=>v/sum)
 }
 function lookup(q,h,kv){
  const group=Math.floor(h/(heads/groups));
  const scores=kv.map(slot=>dot(q,slot.k[group])/Math.sqrt(dim));
  const weights=softmax(scores);
  const pieces=kv.map(({v},i)=>v[group].map(z=>weights[i]*z));
  return {group,scores,weights,pieces,out:pieces.reduce(add)}
 }
 function block(x,p,w,kv){
  const norm=normalize(x,w.attn),project=M=>chunks(linear(norm.value,M));
  const q0=project(w.q),k0=project(w.k),v=project(w.v);
  const q=q0.map(row=>rotate(row,p)),k=k0.map(row=>rotate(row,p));
  // Append BEFORE scoring so the causal prefix includes this very position.
  kv.push({k,v});
  const attention=q.map((row,i)=>lookup(row,i,kv));
  const joined=attention.flatMap(h=>h.out);
  const delta=linear(joined,w.mix),residual=add(x,delta);
  const pre=normalize(residual,w.ff);
  const gate=linear(pre.value,w.gate),up=linear(pre.value,w.up);
  const gated=gate.map((n,i)=>n/(1+Math.exp(-n))*up[i]);
  const update=linear(gated,w.down),out=add(residual,update);
  return {x,norm,q0,k0,q,k,v,attention,joined,delta,residual,pre,gate,up,gated,update,out}
 }
 function prompt(a,u,b,v,to){
  if(![1,2,3].includes(a)||![1,2,3].includes(b)||a===b||![a,b].includes(to)||
     ![5,6,7].includes(u)||![5,6,7].includes(v))throw RangeError('请检查顾客与口味');
  return [0,a,4,u,8,b,4,v,9,10,to,11]
 }
 function common(a,b){
  let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;return i
 }
 function compute(ids,cache,keep){
  if(!ids.length||ids.some(i=>!Number.isInteger(i)||!tokens[i]))throw RangeError('词元不在词表');
  if(!Number.isSafeInteger(keep)||keep<0||keep>=ids.length||keep>(cache?.ids.length||0))
   throw RangeError('至少要计算最后一行，才能取得新的输出分数');
  const kv=layers.map((_,l)=>keep?cache.kv[l].slice(0,keep):[]);
  const records=[];
  for(let p=keep;p<ids.length;p++){
   let x=W.embedding[ids[p]];
   const states=layers.map((layer,l)=>{
    const state=block(x,p,layer,kv[l]);
    x=state.out;
    return state
   });
   records.push(states)
  }
  const final=normalize(records.at(-1).at(-1).out,W.norm);
  const logits=linear(final.value,W.lm),probs=softmax(logits);
  const pick=logits.indexOf(Math.max(...logits));
  return {cache:{ids:ids.slice(),kv},keep,records,final,logits,probs,pick}
 }
 function forward(ids,cache,keep=cache?.ids.length||0){
  if(keep&&(!cache||common(ids,cache.ids)<keep))throw RangeError('旧缓存的前缀不匹配');
  return compute(ids,cache,keep)
 }
 function next(sequence,previous){
  // The caller may have edited an earlier order between presses. A matching
  // previous prediction is insufficient evidence that this is the same order.
  if(previous&&(sequence.length!==previous.start||common(sequence,previous.cache.ids)!==sequence.length))
   throw RangeError('订单已变，请重新读单');
  const ids=previous?[...previous.cache.ids,previous.pick]:sequence;
  if(previous?.pick===13)throw RangeError('模型已选出停止符');
  return {...forward(ids,previous?.cache),start:sequence.length}
 }
 function compare(input,edited,original){
  // One isolated fault injection. An invalid snapshot can NEVER become the
  // cache used by next(), and no answer is passed to the decoder.
  const keep=common(input,edited);
  const old=original||forward(input);
  if(keep>=input.length-1||old.cache.ids.length!==input.length||common(input,old.cache.ids)!==input.length)
   throw RangeError('请先改动提示中的一枚词元');
  const stale=compute(edited,old.cache,input.length-1);
  const safe=forward(edited,old.cache,keep),fresh=forward(edited);
  const changes=old.cache.kv.map((rows,l)=>rows.map(({k,v},p)=>{
   const now=fresh.cache.kv[l][p];
   return distance([...k.flat(),...v.flat()],[...now.k.flat(),...now.v.flat()])
  }));
  return {keep,stalePick:stale.pick,safePick:safe.pick,freshPick:fresh.pick,
   error:distance(fresh.logits,safe.logits),drift:distance(fresh.logits,old.logits),changes}
 }
 return {tokens,weights:W,prompt,forward,next,compare,normalize,linear,rotate,softmax,distance,dot}
})();
