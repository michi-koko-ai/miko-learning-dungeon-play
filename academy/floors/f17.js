/* F17 投机解码 */
(function(){
window.DG.floors.f17=function(root,DG){
const H=DG.hw,g=H.gpu.h100,m=H.model['70b'],TP=4;
const stepT=(tok,seqs)=>H.step(m,g,tok,seqs,2048).t/TP;
function speed(a,k,c,B){const E=a===1?k+1:(1-Math.pow(a,k+1))/(1-a);const rv=stepT(B*(k+1),B)/stepT(B,B);return {E,rv,s:E/(k*c+rv)}}
DG.page(root,{id:'f17',
enc:{title:'一次只出一个字，但多验证几个字几乎不要钱',
 lead:'F5 说过：小批量 decode 时 GPU 的算力大部分闲着，时间都花在读权重上。那么让大模型一次「检查」5 个 token，和一次生成 1 个 token，耗时差多少？这里是 70B 模型、4 卡、批大小 1 的估算。',
 html:`<div class="card"><div id="eSl"></div><div id="eBars"></div><p class="note">只要有人能便宜地「猜」出接下来几个 token，大模型就可以一步把它们全部验证掉。</p></div>`,
 init(sec,DG){const sl=DG.sliders(sec.querySelector('#eSl'),[{k:'n',l:'一次前向处理的 token 数',min:1,max:64,v:5}],upd);
  function upd(){const t1=stepT(1,1),tn=stepT(sl.vals.n,1);sec.querySelector('#eBars').innerHTML=DG.bars([['处理 1 个',t1*1000,tn*1000*1.1,'var(--c2)',(t1*1000).toFixed(2)+' ms'],[`处理 ${sl.vals.n} 个`,tn*1000,tn*1000*1.1,'var(--warn)',(tn*1000).toFixed(2)+' ms']])+DG.stats([['多花的时间',((tn/t1-1)*100).toFixed(1)+'%']])}upd();}},
why:{title:'先猜后验：小模型打草稿，大模型批改',
 lead:'一个较小的<b>草稿模型</b>先猜 k 个 token，<b>目标模型</b>一次算出各位置的分布。下图演示贪心解码，遇到首个不匹配的位置就改用目标模型的选择。随机采样时，要按两者的概率比决定接受与否，被拒后从修正分布采样，才能保持目标分布。',
 html:`<div class="card" id="sdStep"></div>`,
 init(sec,DG){const D=['天','气','很','好','，'],V=[1,1,1,0],steps=[
   {t:'已有文本「今」，草稿模型连猜 4 个',d:'草稿：天、气、很、好。草稿模型很小，4 步加起来也只相当于目标模型一步的一小部分时间。',k:0},
   {t:'目标模型一次前向，检查 4 个位置',d:'它同时算出每个位置上自己认为的分布。',k:1},
   {t:'逐个比对',d:'「天」「气」「很」都通过；第 4 个位置目标模型更想说「冷」，草稿的「好」被拒绝。',k:2},
   {t:'结果：一步得到 4 个 token',d:'接受 3 个草稿 + 目标模型在拒绝位置给出的 1 个（冷）。普通 decode 这一步只能得到 1 个。',k:3}];
  DG.stepper(sec.querySelector('#sdStep'),steps,(i,s)=>`<div style="font-size:20px;line-height:2.4">今${D.slice(0,4).map((x,j)=>`<span style="padding:4px 8px;margin:2px;border-radius:6px;border:2px ${s.k>=2?'solid':'dashed'} ${s.k>=2?(V[j]?'var(--c1)':'var(--warn)'):'var(--muted)'};${s.k>=2&&!V[j]?'text-decoration:line-through;':''}">${x}</span>`).join('')}${s.k>=3?'<span style="padding:4px 8px;margin:2px;border-radius:6px;background:var(--c3);color:var(--onc)">冷</span>':''}</div>${s.k===1?'<p class="small mute">目标模型：一次前向处理 4 个位置</p>':''}`);
 }},
fix:{title:'加速比计算器：猜多少个最划算',
 lead:'α 是每个草稿 token 被接受的概率，k 是一次猜几个，c 是草稿模型一步的耗时相对目标模型一步的比例。若每步条件接受率恒为 α，且全部通过时多生成一个词元，每轮期望得到 1 + α + … + α^k 个 token。越靠后，能通过前面所有检查的概率越低。批越大，GPU 闲置算力越少，验证就不再「免费」。',
 html:`<div class="card"><div id="sSl"></div><div id="sChart"></div><div id="sStat"></div><div id="sNote"></div></div><div id="sGoal"></div>
 <div class="card" style="margin-top:14px"><h3>草稿从哪来</h3><div id="meth"></div></div>`,
 init(sec,DG){
  const goal=DG.goal(sec.querySelector('#sGoal'),'f17','批大小 1、α = 0.8、c = 0.05 时，找到让加速比达到 2.5 倍以上的 k。然后把批大小拉到 128，看看还剩多少。');
  const sl=DG.sliders(sec.querySelector('#sSl'),[{k:'a',l:'接受率 α',min:0.3,max:0.95,v:0.8,step:0.01,f:v=>v.toFixed(2)},{k:'k',l:'每轮猜的 token 数 k',min:1,max:10,v:2},{k:'c',l:'草稿一步耗时 / 目标一步耗时 c',min:0,max:0.5,v:0.05,step:0.01,f:v=>v.toFixed(2)},{k:'B',l:'批大小',min:1,max:256,v:1,log:1}],upd);
  function upd(){const v=sl.vals,r=speed(v.a,v.k,v.c,v.B),ks=[1,2,3,4,5,6,7,8,9,10];
   DG.chart(sec.querySelector('#sChart'),{xs:ks,series:[{n:`批 ${v.B}`,c:'var(--c1)',ys:ks.map(k=>speed(v.a,k,v.c,v.B).s)},{n:'批 1',c:'var(--line2)',dash:1,ys:ks.map(k=>speed(v.a,k,v.c,1).s)}],mark:v.k,hl:[{y:1,t:'不加速',c:'var(--warn)'}],ymin:0,xticks:[1,2,4,6,8,10],yf:v=>v.toFixed(1)+'×',xl:'k',yl:'加速比',al:'加速比随 k 变化'});
   sec.querySelector('#sStat').innerHTML=DG.stats([['每轮期望 token',r.E.toFixed(2)],['验证一步的相对耗时',r.rv.toFixed(2)+' 倍'],['加速比',r.s.toFixed(2)+'×'],['最佳 k',ks.reduce((b,k)=>speed(v.a,k,v.c,v.B).s>speed(v.a,b,v.c,v.B).s?k:b,1)]]);
   sec.querySelector('#sNote').innerHTML=r.s<1?'<p class="warn">比不用还慢：批太大时 GPU 已经忙了，多验证的 token 要真金白银地算，被拒绝的草稿全是浪费。</p>':'';
   if(v.B===1&&Math.abs(v.a-0.8)<0.005&&Math.abs(v.c-0.05)<0.005&&r.s>=2.5)goal.hit();}
  upd();
  sec.querySelector('#meth').innerHTML=DG.tbl([
   ['独立草稿模型','同系列的小模型（如 1B 配 70B）','简单，但要多部署一个模型，c 偏大'],
   ['n-gram（prompt lookup）','从 prompt 里找相同的片段直接抄','零成本，适合摘要、代码修改这类大量复制输入的任务'],
   ['Medusa','在目标模型上加几个额外的预测头','不需要单独模型，接受率一般'],
   ['EAGLE / EAGLE-3','一个很小的草稿网络，读目标模型的隐藏状态来猜','接受率高，目前常用；需要为每个目标模型训练草稿头'],
   ['MTP（多 token 预测）','模型训练时就自带预测后续 token 的模块，如 DeepSeek-V3','开箱即用，接受率高']
  ],['做法','草稿从哪来','特点']);
 }},
city:{title:'两家都支持 EAGLE、n-gram、MTP',
 lead:'SGLang 的 EAGLE 实现支持树状草稿（每一步保留 top-k 个候选，组成一棵树一次验证），vLLM 同样支持 EAGLE 系列和树状验证的部分能力。两家都在持续优化高并发下的投机解码。',
 rows:[
  ['开启方式','<code>--speculative-config \'{"method": "eagle3", "model": "...", "num_speculative_tokens": 3}\'</code>','<code>--speculative-algorithm EAGLE3 --speculative-draft-model-path ...</code>'],
  ['草稿长度','<code>num_speculative_tokens</code>','<code>--speculative-num-steps</code>、<code>--speculative-num-draft-tokens</code>'],
  ['树状草稿','部分支持','<code>--speculative-eagle-topk</code> 控制每步分支数'],
  ['n-gram','<code>"method": "ngram"</code>','<code>--speculative-algorithm NGRAM</code>'],
  ['MTP（如 DeepSeek）','<code>"method": "mtp"</code> 等','<code>--speculative-algorithm EAGLE</code> 或 NEXTN，复用模型自带的 MTP 层'],
  ['观测','接受率和平均接受长度指标','日志中的 accept length']
 ],
 note:'参数名变化较多，以你所用版本的文档为准。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'投机解码会改变模型的输出分布吗？',opts:['会，质量下降','用标准的拒绝采样规则时不会，输出分布和只用目标模型完全一样','会，变得更随机','取决于 GPU'],a:1,why:'理论上，标准拒绝采样保持目标分布。实际是否加速取决于接受率、草稿开销和批量。',hint:'第 2 幕的描述。'},
  {q:'为什么批越大，投机解码的收益越小？',opts:['草稿模型变慢','大批量时 GPU 已经接近算力受限，验证多出来的 token 不再免费，被拒绝的部分是纯浪费','显存不够','网络问题'],a:1,why:'投机解码本质上是用闲置算力换延迟，算力不闲时就没什么可换的。',hint:'第 3 幕把批大小拉大。'},
  {q:'任务是「帮我改这段代码里的变量名」，输出大部分和输入一样。哪种草稿方式最省事？',opts:['独立大草稿模型','n-gram：直接从 prompt 里抄','不用投机解码','Medusa'],a:1,why:'输出大量复制输入时，n-gram 几乎零成本且接受率高。',hint:'看草稿方式表格。'},
  {q:'k 从 4 调到 10，接受率 α = 0.6。会怎样？',opts:['一定更快','大概率更慢：后面几个 token 几乎都会被拒绝，白白多算','没有影响','质量下降'],a:1,why:'期望接受长度被 α 限制，k 太大只会增加草稿和验证的开销。',hint:'在计算器里把 α 调到 0.6 试试。'}
 ],
 lab:{p:'在低并发下对比开关投机解码的 TPOT，并在日志里看平均接受长度。再把并发拉高，看收益怎么变。',
  v:'vllm serve meta-llama/Llama-3.1-8B-Instruct \\\n  --speculative-config \'{"method": "ngram", "num_speculative_tokens": 4, "prompt_lookup_max": 4}\'',
  s:'python -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct \\\n  --speculative-algorithm EAGLE3 \\\n  --speculative-draft-model-path <对应的 EAGLE3 草稿模型> \\\n  --speculative-num-steps 3 --speculative-eagle-topk 4 --speculative-num-draft-tokens 8',
  note:'EAGLE 草稿模型需要和目标模型配套，社区有为常见模型训练好的版本。'}}
});
};
})();
