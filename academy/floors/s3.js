/* S3 支线：模型路由，按任务挑模型（读 Claude Enterprise 模型路由文章后新增） */
(function(){
window.DG.floors.s3=function(root,DG){
/* 估算模型（示意，不是实测）：
   三档模型，输入单价比 1:3:5，输出单价是输入的 5 倍；缓存读取按输入单价的 10% 计（文章说约 5–10%）。
   每轮对话新增 2,000 token 输入、800 token 输出；同一模型上次的上下文走缓存，换了模型要整段重新算。
   各档模型在三类任务上的成功率是假设值，只用来比较量级。 */
const PI=[1,3,5],PO=5,CR=0.1,U=2000,O=800;
const NM=['小号模型','中号模型','大号模型'];
const Q=[[0.97,0.78,0.40],[0.98,0.93,0.70],[0.98,0.95,0.90]];
const POL={h:'全用小号模型',s:'全用中号模型',o:'全用大号模型',stick:'自动路由：首条任务消息定模型',re:'自动路由：每条消息重选'};
function dist(cls,acc){const d=[0,0,0];d[cls]+=acc;const m=1-acc;if(cls===1){d[0]+=m/2;d[2]+=m/2}else d[1]+=m;return d}
function chat(m,T){let c=0,ctx=0;for(let t=0;t<T;t++){const p=PI[m];c+=(t?ctx*CR*p:0)+U*p+O*p*PO;ctx+=U+O}return c/1e6}
function ev(pol,mix,acc,T){let cost=0,q=0,share=[0,0,0],sw=0;
 for(let k=0;k<3;k++){const w=mix[k];if(!w)continue;
  if(pol in{h:1,s:1,o:1}){const m={h:0,s:1,o:2}[pol];cost+=w*chat(m,T);q+=w*Q[m][k];share[m]+=w;continue}
  const d=dist(k,acc);
  for(let m=0;m<3;m++){q+=w*d[m]*Q[m][k];share[m]+=w*d[m]}
  if(pol==='stick'){for(let m=0;m<3;m++)cost+=w*d[m]*chat(m,T)}
  else{let c=0,ctx=0,pp=[0,0,0];
   for(let t=0;t<T;t++){for(let m=0;m<3;m++){const p=PI[m];c+=d[m]*(pp[m]*ctx*CR*p+(1-pp[m])*ctx*p+U*p+O*p*PO)}
    if(t)sw+=w*(1-d.reduce((a,x)=>a+x*x,0));pp=d.slice();ctx+=U+O}
   cost+=w*c/1e6}}
 return {cost,q,share,sw}}
const pct=v=>(100*v).toFixed(1)+'%';
DG.page(root,{id:'s3',
enc:{title:'全公司默认用最强的模型，账单翻了一倍，大半花在改错别字上',
 lead:'一家公司给全员开了最强的大号模型，想让大家都用上最好的。月底一看，费用比预期高很多，可按任务一拆：三成多的对话只是总结邮件、改语法，用小号模型就够了。反过来，另一家公司为了省钱让全员默认小号模型，结果做数据分析、写方案的人总拿到半对半错的答案。两头都不对：要按任务挑模型。这就是模型路由（Model Router）。',
 html:`<div class="card"><div id="e1"></div><p class="note">按第 3 幕的估算模型：简单任务 35%、日常任务 45%、复杂任务 20%，每个对话 10 轮。费用以「全用大号模型」为 100。数字是示意。</p></div>`,
 init(sec,DG){
  const mix=[0.35,0.45,0.2],T=10,b=ev('o',mix,1,T).cost;
  const rows=['h','s','o','stick'].map(p=>[p,ev(p,mix,0.85,T)]);
  sec.querySelector('#e1').innerHTML=DG.bars(rows.map(([p,r])=>[POL[p],100*r.cost/b,100,p==='o'?'var(--warn)':p==='stick'?'var(--c1)':'var(--c3)','费用 '+(100*r.cost/b).toFixed(0)+' · 成功率 '+pct(r.q)]));
 }},
why:{title:'副本路由和模型路由，是两件事',
 lead:'F23 讲的路由是「同一个模型有很多副本，请求发给哪个副本」，目标是负载均衡和缓存命中。模型路由往上一层：先决定「这条请求该用哪个模型」，再交给那个模型的集群去做副本路由。两层的难点不一样。',
 head:['问题','为什么难','常见做法'],
 rows:[
  ['不知道一条请求有多难','难度要从文本猜，而且判断本身也要花时间和钱','小分类器（BERT 类）、关键词和长度等规则、在偏好数据上训练的打分器'],
  ['选错的代价不对称','难题给了小号模型，答错；易题给了大号模型，只是多花钱','设一个阈值：拿不准就往大号模型偏，按业务调'],
  ['多轮对话里中途换模型','前缀缓存（Prefix Caching）是按模型分开存的，换模型就要把整段对话重新 prefill','首条有具体任务的消息定模型，之后一般不换（文章的做法）'],
  ['第一条消息常常只是打招呼','「你好」看不出任务难度','先放在中档模型上，等出现具体任务再定（文章的做法）'],
  ['路由本身的开销','每条请求多一次分类','用小号模型或 LoRA 分类器，延迟在几十毫秒量级；规则信号更快'],
  ['效果要能被看见','管理员要知道钱花在哪、值不值','按模型统计对话数、费用和变化（文章里的 Analytics 页）']
 ],
 note:'「首条任务消息定模型」「打招呼先放中档」「缓存读取约是标准输入价的 5–10%」来自 Claude Enterprise 模型路由文章（2026-12-14）。右列其余做法是业界常见方案的概括。'},
fix:{title:'模型路由模拟器：省钱、质量和缓存三者怎么平衡',
 lead:'调你们公司的任务构成、路由器的准确率和每个对话的轮数，看不同策略的费用和成功率。注意「每条消息重选」：每次换模型都要把整段上下文按全价重算，对话越长越贵。',
 html:`<div class="card"><p class="small mute">策略</p><div class="seg" id="pl"></div><div id="sl" style="margin-top:10px"></div></div>
 <div class="card" style="margin-top:12px"><div id="so"></div><div id="ch"></div><div id="sg"></div></div>`,
 init(sec,DG){
  let pl='o',sp=35,hd=20,acc=70,T=15;
  const gl=DG.goal(sec.querySelector('#sg'),'s3','任务构成保持 35% / 45% / 20%，每个对话 15 轮：成功率不低于 92.5%，费用不超过「全用大号模型」的 60%。提示：全用中号模型省钱但质量不够；路由器至少要多准？换模型的代价又有多大？');
  const xs=[1,2,3,5,8,12,20,30];
  const paint=()=>{
   const mix=[sp/100,Math.max(0,1-sp/100-hd/100),hd/100],a=acc/100,r=ev(pl,mix,a,T),b=ev('o',mix,1,T).cost;
   sec.querySelector('#so').innerHTML=DG.stats([
    ['费用（全用大号模型 = 100）',(100*r.cost/b).toFixed(0)],
    ['任务成功率',pct(r.q)+'（全用大号模型 '+pct(ev('o',mix,1,T).q)+'）'],
    ['日常任务占比',pct(mix[1])],
    ['对话落在小 / 中 / 大号模型',r.share.map(x=>(100*x).toFixed(0)+'%').join(' / ')],
    ['每个对话平均换模型次数',pl==='re'?r.sw.toFixed(1)+' 次（每次整段重算）':'0']]);
   DG.chart(sec.querySelector('#ch'),{xs,xlog:1,ylog:1,series:[
     {n:'全用大号模型',c:'var(--warn)',ys:xs.map(t=>ev('o',mix,a,t).cost)},
     {n:'全用中号模型',c:'var(--c3)',ys:xs.map(t=>ev('s',mix,a,t).cost)},
     {n:'首条定模型',c:'var(--c1)',ys:xs.map(t=>ev('stick',mix,a,t).cost)},
     {n:'每条重选',c:'var(--c2)',dash:1,ys:xs.map(t=>ev('re',mix,a,t).cost)}],
    mark:T,xl:'每个对话的轮数（对数）',yl:'每个对话的费用（示意单位，对数）',yf:v=>v>=10?v.toFixed(0):v.toFixed(2),al:'各策略每个对话的费用随轮数变化'});
   if(T===15&&sp===35&&hd===20&&r.q>=0.925&&r.cost<=0.6*b)gl.hit();
  };
  DG.seg(sec.querySelector('#pl'),Object.entries(POL),pl,v=>{pl=v;paint()});
  DG.sliders(sec.querySelector('#sl'),[
   {k:'sp',l:'简单任务占比（总结、提取、改语法）',min:0,max:80,v:sp,step:5,u:'%'},
   {k:'hd',l:'复杂任务占比（数据分析、规划）',min:0,max:60,v:hd,step:5,u:'%'},
   {k:'ac',l:'路由器准确率（选错时落到相邻档）',min:50,max:100,v:acc,step:1,u:'%'},
   {k:'t',l:'每个对话的轮数',min:1,max:30,v:T,step:1,u:' 轮'}],
   v=>{sp=Math.round(v.sp);hd=Math.min(Math.round(v.hd),100-sp);acc=Math.round(v.ac);T=Math.round(v.t);paint()});
  paint();
 },
 note:'估算假设：三档模型输入单价 1:3:5，输出单价是输入的 5 倍；缓存读取按输入价的 10%；每轮新增 2,000 token 输入、800 token 输出；各档模型在简单 / 日常 / 复杂任务上的成功率分别假设为 97/78/40%、98/93/70%、98/95/90%。选错的路由一律落到相邻一档。全部是示意数字，真实价格和质量请换成你们自己的。'},
city:{title:'在开源推理栈里做模型路由',
 lead:'vLLM 和 SGLang 引擎本身只负责「一个模型怎么跑得快」。模型路由做在引擎前面，常见的开源项目有两个，都和这两个引擎的社区有关。',
 head:['项目','怎么决定用哪个模型','放在哪里'],
 rows:[
  ['RouteLLM（LMSYS，2024）','用 Chatbot Arena 的人类偏好数据训练路由器：相似度加权排名、矩阵分解、BERT 分类器、因果 LLM 分类器四种。在强弱两个模型之间按阈值选','Python 框架，提供 OpenAI 兼容的服务'],
  ['vLLM Semantic Router（vLLM 项目）','从请求里抽信号：关键词、长度、语言、领域分类（ModernBERT + LoRA）、嵌入相似度、复杂度等，用布尔规则组合成决策，再从候选模型里选','作为 Envoy 的外部处理器（ExtProc），客户端照常发 OpenAI 格式请求'],
  ['自己的网关','规则 + 一个小分类器起步，按会话把选中的模型记下来','网关或 API 层；选中号模型后交给该模型集群的副本路由（F23）']
 ],
 note:'LMSYS 的博客报告：在 MT Bench 上，矩阵分解路由器只把 14% 的请求交给 GPT-4，就达到 GPT-4 95% 的效果（用了 LLM 评审增强数据）。vLLM Semantic Router 的论文报告领域分类中位延迟约 60 毫秒。这些是项目方自己的数字。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'用户的第一条消息是「你好」。按文章的做法，自动路由会怎么处理？',opts:['直接用最大的模型','先放在中档模型上，等出现具体任务再选模型','拒绝回答','每条消息都换一次模型'],a:1,why:'打招呼看不出任务难度，先放中档，等有具体任务再定。',hint:'第 2 幕第 4 行。'},
  {q:'为什么选定模型后，后面的对话一般不再换？',opts:['换模型要重新登录','每个模型的前缀缓存是分开的，换模型就要把整段对话按全价重新算','小号模型不支持多轮','法律要求'],a:1,why:'同一模型上缓存读取只要标准输入价的约 5–10%；换模型这部分全部作废。对话越长，代价越大。',hint:'看第 3 幕「每条重选」那条线。'},
  {q:'一家公司以前全员默认小号模型，开了自动路由后会怎样？',opts:['一定更便宜','费用可能略升，因为复杂任务被送到了更强的模型','质量一定下降','没有变化'],a:1,why:'文章说：以前默认用较小号模型的组织，开启后往往多花一点；路由的目的是把大号模型的钱花在最值得的任务上，不是单纯省钱。',hint:'文章「控制成本」一节。'},
  {q:'模型路由和 F23 的缓存感知路由是什么关系？',opts:['是同一件事','模型路由先选「用哪个模型」，缓存感知路由再在这个模型的多个副本里选「发给哪个副本」','缓存感知路由在前，模型路由在后','两者不能同时用'],a:1,why:'两层路由叠在一起：上层按任务选模型，下层按负载和缓存选副本。上层也要考虑缓存：同一会话别乱换模型。',hint:'第 2 幕的导语。'}
 ],
 lab:{p:'在一台机器上同时起一个小号模型和一个大号模型，写一个最简单的路由：按长度和关键词把请求分到两个模型，跑一组混合难度的题，记下准确率和两边各处理了多少请求；再换成每条都发给大号模型，对比 GPU 占用和准确率。',
  v:'vllm serve Qwen/Qwen2.5-1.5B-Instruct --port 8001\nvllm serve Qwen/Qwen2.5-7B-Instruct --port 8002\n\n# 进阶：用 vLLM Semantic Router 或 RouteLLM 替换自己写的规则',
  s:'python -m sglang.launch_server --model-path Qwen/Qwen2.5-1.5B-Instruct --port 8001\npython -m sglang.launch_server --model-path Qwen/Qwen2.5-7B-Instruct --port 8002\n\n# 进阶：用 RouteLLM 的 mf 路由器，按阈值在两个端口之间选',
  note:'两个模型要放得进显存；单卡放不下就分两张卡，或把大号模型换成量化版。模型名只是例子。'}}
});
};
})();
