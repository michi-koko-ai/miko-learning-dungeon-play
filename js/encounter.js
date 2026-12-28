/* Each encounter has its own queue. Answered questions and pending questions
 * partition the current quiz. The equipment may shorten a clear, never
 * erase a misconception. State contains only plain data for localStorage. */
window.Encounter=(()=>{
 const inside=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
 const unique=(a,max)=>Array.isArray(a)&&a.every(n=>inside(n,0,max-1))&&new Set(a).size===a.length;
 const signature=f=>JSON.stringify(f.quiz.map(([q,opts])=>[q,opts]));
 const goal=f=>Math.min(f.quiz.length,f.boss?4:3);
 function remembered(a,n){
  if(!Array.isArray(a))return [];
  const valid=[...new Set(a.filter(x=>inside(x,0,n-1)))];
  return valid.length===n?[]:valid
 }
 function start(f,keep,shuffle){
  const order=f.quiz.map((_,i)=>i).filter(n=>!keep.includes(n));
  if(f.id==='f1')return [...order.filter(n=>n<2),...shuffle(order.filter(n=>n>=2))];
  return shuffle(order)
 }
 function resume(f,s){
  if(!s||s.version!==signature(f))return null;
  const n=f.quiz.length;
  if(!unique(s.q,n)||!unique(s.right,n)||!unique(s.missed,n))return null;
  if(s.q.length+s.right.length!==n||!unique([...s.q,...s.right],n))return null;
  if(!inside(s.full,s.q.length,n)||!inside(s.hp,1,s.q.length)||!inside(s.h,1,20)||!inside(s.combo,0,s.right.length))return null;
  if(!unique(s.opts,4)||s.opts.length!==4||!unique(s.gone,4)||s.gone.length>2||s.gone.includes(s.opts.indexOf(0)))return null;
  if(![s.first,s.spec,s.shield,s.routed].every(b=>typeof b==='boolean'))return null;
  return s
 }
 // On hitting the floor, bring every unresolved question to the front.
 // This also works when damage from the first hit and the lantern stacks.
 function hit(f,q,hp,damage,right,missed){
  const retry=q.filter(n=>missed.has(n));
  const need=Math.max(goal(f)-right.size,retry.length,0);
  const left=Math.max(hp-damage,need);
  if(retry.length&&left<=retry.length)q.splice(0,q.length,...retry,...q.filter(n=>!missed.has(n)));
  return left
 }
 return {goal,signature,remembered,start,resume,hit}
})();
