/* Small, reproducible teaching models. All times in ms, traffic windows in seconds. */
window.Inference=(()=>{
 const softmax=(xs,t=1)=>{
  const high=Math.max(...xs),exp=xs.map(x=>Math.exp((x-high)/t)),sum=exp.reduce((a,b)=>a+b,0);
  return exp.map(x=>x/sum)
 };
 const ids={'鲑':1,'鱼':2,'饭':3,'团':4,'鲑鱼':17,'饭团':42};
 function tokens(merges=2,reverse=false){
  let parts=[...(reverse?'饭团鲑鱼':'鲑鱼饭团')];
  for(const [a,b] of [['鲑','鱼'],['饭','团']].slice(0,merges)){
   const out=[];
   for(let i=0;i<parts.length;i++){
    if(parts[i]===a&&parts[i+1]===b){out.push(a+b);i++}else out.push(parts[i])
   }
   parts=out
  }
  return parts.map(word=>({word,id:ids[word]}))
 }
 // Two learned projections are replaced with small, explicit Q/K/V tables.
 // Single scalar values make the weighted sum and head concatenation visible.
 function attention(row,head=0,mode=0){
  const query=[[2,0],[0,2],[1,2]][row];
  const keys=mode===2?[[1,0],[1,2],[2,0]]:[[2,0],[0,2],[1,0]];
  const values=mode===2?[3,1,5]:[2,4,1];
  if(head){ keys[0]=[1,-1];keys[2]=[0,1];values[0]=1;values[2]=3 }
  const q=head?[query[1],-query[0]]:query;
  const scores=keys.map(([a,b],i)=>mode===0&&i>row?-Infinity:(a*q[0]+b*q[1])/Math.sqrt(2));
  const weights=softmax(scores),out=weights.reduce((z,a,i)=>z+a*values[i],0);
  return {q,keys,values,scores,weights,out}
 }
 function trace(n,output,queue,reuse){
  return forward(n,output,queue,reuse?Math.floor(n*.75):0)
 }
 // Keep the same teaching rates in the benchmark and the agent's two passes.
 // 'cached' is a measured count of reusable leading positions, not a hit rate.
 function forward(n,output,queue,cached=0){
  if(![n,output,cached].every(Number.isSafeInteger)||output<1||n<1||cached<0||cached>n||!Number.isFinite(queue)||queue<0)throw Error('检查输入长度、输出长度、命中前缀和排队时间。');
  const pre=(n-cached)/4;
  const ttft=queue+20+pre,decode=(output-1)*20;
  return {cached,pre,ttft,decode,end:ttft+decode}
 }
 const percentile=(a,q)=>a.length?[...a].sort((x,y)=>x-y)[Math.ceil(q*a.length)-1]:null;
 // Three policies see the same arrivals, lengths and cache state. All numbers
 // are illustrative. The original serial trace remains the two-argument API.
 function replay(rps,policy,mode=0){
  if(!Number.isFinite(rps)||rps<=0)throw Error('到达率须为有效正数。');
  const rows=Array.from({length:40},(_,i)=>{
   const start=i*1000/rps,input=i%5===4?2048:256,n=i%4===0?16:6;
   const {cached,pre}=trace(input,n,0,policy===1&&i>=5);
   return {start,input,n,cached,pre,ok:1,queue:0,first:0,last:0,stamps:[],steps:[]}
  });
  let time=0;
  if(mode===0){
   for(const row of rows){
    row.queue=Math.max(0,time-row.start);
    row.first=row.queue+20+row.pre;
    row.stamps=Array.from({length:row.n},(_,i)=>row.first+i*20);
    row.last=row.stamps.at(-1);
    time=row.start+row.last
   }
   return rows
  }
  // Two GPU seats share one decode batch. A request takes a seat for its
  // prefill and keeps it through the last output. CPU work can overlap GPU
  // execution. Admit one ready request at a time in order of arrival.
  let index=0,prefill=null,left=0,active=[];
  const chunk=mode===1?Infinity:256;
  while(index<rows.length||prefill||active.length){
   if(!prefill&&active.length<2&&index<rows.length){
    const next=rows[index],ready=next.start+20;
    if(!active.length)time=Math.max(time,ready);
    if(ready<=time){
     next.queue=time-ready;
     prefill=next;
     index++;
     left=next.input-next.cached
    }
   }
   const begin=time,part=Math.min(left,chunk),read=part/4;
   time+=read;
   left-=part;
   // The new stream's first token is visible as soon as the final chunk
   // ends. Only the older streams participate in this round's decode.
   let newcomer=null;
   if(prefill&&!left){
    newcomer=prefill;
    prefill=null;
    newcomer.first=time-newcomer.start;
    newcomer.stamps.push(newcomer.first)
   }
   if(active.length){
    time+=20;
    for(const row of active){
     const wait=begin-row.start-row.stamps.at(-1);
     row.steps.push({read,wait,other:read?index:null});
     row.last=time-row.start;
     row.stamps.push(row.last)
    }
    active=active.filter(row=>row.stamps.length<row.n)
   }
   if(newcomer)active.push(newcomer)
  }
  return rows
 }
 const duration=rows=>Math.max(...rows.map(row=>row.start+row.last))/1000;
 function parseRows(raw){
  const lines=raw.trim().split(/\r?\n/);
  if(!raw.trim()||lines.length>10000)throw Error('请粘贴 1 至 10,000 行数据。');
  return lines.map((line,i)=>{
   const parts=line.split(',').map(x=>x.trim()),[first,last,n,ok]=parts.map(Number);
   if(parts.length!==4||parts.some(s=>!s||!Number.isFinite(+s))||first<0||last<first||!Number.isSafeInteger(n)||n<1||![0,1].includes(ok)||(n===1&&last!==first))
    throw Error('第 '+(i+1)+' 行有误。填入首、末词元到达耗时，正整数输出量和 0 或 1。单词元的两项时间须相等。');
   return {first,last,n,ok}
  })
 }
 function summarize(rows,seconds,price,firstLimit,perLimit){
  const arr=rows.map(r=>{
   const per=r.n>1?(r.last-r.first)/(r.n-1):null;
   const firstOK=r.first<=firstLimit,perOK=per===null||per<=perLimit;
   const gaps=r.stamps?.slice(1).map((t,i)=>t-r.stamps[i]);
   return {...r,per,gaps,firstOK,perOK,pass:!!r.ok&&firstOK&&perOK}
  });
  const pass=arr.filter(x=>x.pass).length,n=arr.length;
  const firstPass=arr.filter(x=>x.firstOK).length;
  const perPass=arr.filter(x=>x.per!==null&&x.perOK).length;
  const timely=arr.filter(x=>x.firstOK&&x.perOK).length;
  const tt=arr.map(x=>x.first),tp=arr.map(x=>x.per).filter(x=>x!==null);
  const itls=arr.flatMap(x=>x.gaps||[]);
  return {rows:arr,pass,n,firstPass,perPass,perCount:tp.length,timely,
   p50:percentile(tt,.5),p95:percentile(tt,.95),p99:percentile(tt,.99),per:percentile(tp,.95),
   itl95:percentile(itls,.95),maxGap:itls.length?Math.max(...itls):null,
   good:pass/seconds,rps:n/seconds,through:arr.reduce((a,b)=>a+b.n,0)/seconds,cost:pass?price*seconds/3600*1000/pass:null}
 }
 return {tokens,attention,softmax,trace,forward,percentile,parseRows,summarize,replay,duration}
})();
