/* Tiny, fully specified calculations for the first three expeditions. All
   numbers are examples. The unmodified heads match the existing field lens.
   Positions are already represented in X except in the separate RoPE demo. */
window.DiscoveryModels=(()=>{
 'use strict';
 const {softmax}=window.Inference;
 const dot=(a,b)=>a.reduce((s,v,j)=>s+v*b[j],0);
 const mul=(x,W)=>W[0].map((_,j)=>dot(x,W.map(row=>row[j])));
 const add=(a,b)=>a.map((v,i)=>v+b[i]);
 const X=[[1,0,0],[0,1,0],[.5,1,1]];
 const projections=[
  {Q:[[2,0],[0,2],[0,0]],K:[[2,0],[0,2],[0,-2]],V:[[2],[4],[-4]]},
  {Q:[[0,-2],[2,0],[0,0]],K:[[1,-1],[0,2],[-.5,-.5]],V:[[1],[4],[-1.5]]}
 ];
 const WO=[[1,0,.5],[0,1,-.5]];
 function head(index=0,{mask=true,scale=true,change='none'}={}){
  const W=projections[index];
  const q=X.map(x=>mul(x,W.Q)),k=X.map(x=>mul(x,W.K)),v=X.map(x=>mul(x,W.V)[0]);
  // Intervene on a single projected vector. Do not re-tokenize the sentence.
  if(change==='future')v[2]+=8;
  if(change==='value')v[1]+=4;
  if(change==='key')k[1]=[0,0];
  const rows=q.map((query,r)=>{
   const raw=k.map(key=>dot(query,key));
   const scores=raw.map((x,c)=>mask&&c>r?-Infinity:x/(scale?Math.sqrt(query.length):1));
   const weights=softmax(scores);
   const parts=weights.map((w,j)=>w*v[j]);
   return {raw,scores,weights,parts,out:parts.reduce((a,x)=>a+x,0)}
  });
  return {q,k,v,rows,W}
 }
 function combine(row=2,both=true){
  const left=head(0).rows[row].out,right=both?head(1).rows[row].out:0;
  const joined=[left,right],delta=mul(joined,WO),residual=add(X[row],delta);
  // Deliberately tiny two-unit ReLU feed-forward network, no layer norm.
  const hidden=mul(residual,[[1,0],[0,1],[-1,1]]).map(x=>Math.max(x,0));
  const update=mul(hidden,[[0,.2,0],[.2,0,.1]]);
  const next=add(residual,update);
  return {joined,delta,residual,hidden,update,next}
 }
 // Candidate columns are stored as a separate output matrix. Changing
 // just head B must propagate through the residual and MLP into the logits.
 const Wout=[[0,0,.25],[1,0,0],[0,.8,0]];
 function readout(both=true){
  const h=combine(2,both),logits=mul(h.next,Wout),probs=softmax(logits);
  return {...h,logits,probs,winner:logits.indexOf(Math.max(...logits))}
 }
 const rotate=(v,degrees)=>{
  const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return [c*v[0]-s*v[1],s*v[0]+c*v[1]]
 };
 function rope(qpos,kpos){
  const q=rotate([1,0],30*qpos),k=rotate([1,0],30*kpos);
  return {q,k,score:dot(q,k)}
 }
 function generation(temp=1,u=.5){
  if(!Number.isFinite(temp)||temp<=0||!Number.isFinite(u)||u<0||u>=1)throw Error('温度要大于零，抽样位置需在 [0, 1) 内。');
  const state=[1,2],table=[[0,1,0],[1,0,0]],logits=mul(state,table),probs=softmax(logits,temp);
  const ends=probs.map((_,i)=>probs.slice(0,i+1).reduce((a,x)=>a+x,0));
  const picked=ends.findIndex((x,i)=>u<x||i===ends.length-1);
  return {state,table,logits,probs,ends,picked,token:['好','香','凉'][picked]}
 }
 function schedule({prompt=1024,output=3,queue=0,blocks=1}={}){
  if(![prompt,output,queue,blocks].every(Number.isSafeInteger)||prompt<1||prompt>65536||
   output<1||output>512||queue<0||blocks<1||blocks>prompt||prompt%blocks)throw Error('检查排队、长度与分块数。');
  const track=[];
  let t=0;
  function step(type,duration){
   if(!duration)return;
   track.push({type,start:t,end:t+duration,duration});t+=duration
  }
  step('queue',queue);step('setup',20);
  const chunk=prompt/blocks/4;
  for(let j=0;j<blocks;j++){
   step('read',chunk);
   if(j!==blocks-1)step('other',20)
  }
  const ttft=t,times=[t];
  const calls=track.filter(st=>st.type==='other').map(st=>st.end).concat(ttft+20);
  for(let j=1;j<output;j++){step('write',20);times.push(t)}
  // Gap measured in the shared compute phase, not request setup. After the
  // final chunk the other user has the next 20 ms slot in the separate demo.
  return {track,ttft,times,last:t,otherGap:chunk+20,calls:output===1?calls:[]}
 }
 function kv(n,layers,heads,width,bytes){
  if(![n,layers,heads,width,bytes].every(x=>Number.isSafeInteger(x)&&x>0))throw Error('维度必须为正整数。');
  return 2*n*layers*heads*width*bytes
 }
 return {X,projections,WO,Wout,dot,mul,head,combine,readout,rope,generation,schedule,kv}
})();
