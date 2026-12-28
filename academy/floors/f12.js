/* F12 结构化输出 */
(function(){
window.DG.floors.f12=function(root,DG){
const {esc}=DG;
const rng=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const GOOD='{"city": "北京", "temp": 3}';
const BAD=['{"city": "北京", "temp": 3','好的！这是结果：{"city": "北京", "temp": 3}','{"city": "北京", "temp": "三度"}','{city: "北京", temp: 3}','```json\n{"city": "北京", "temp": 3}\n```'];
function valid(s){try{const o=JSON.parse(s);return typeof o.city==='string'&&Number.isInteger(o.temp)}catch(e){return false}}
DG.page(root,{id:'f12',
enc:{title:'Agent 要一个 JSON，模型偶尔给你「好的！这是结果」',
 lead:'你让模型按 {"city": 字符串, "temp": 整数} 输出天气。大部分时候没问题，但流量一大，总有一些回答多了一句客套话、少了一个括号、把数字写成汉字。下游的解析器直接报错。点按钮生成 20 次。',
 html:`<div class="card"><button class="btn primary" type="button" id="gen20">让模型生成 20 次</button><div id="outs" style="margin-top:10px;font-family:'JetBrains Mono',monospace;font-size:13px"></div><div id="outStat"></div></div>`,
 init(sec,DG){let seed=1;
  sec.querySelector('#gen20').addEventListener('click',()=>{const r=rng(seed++);const o=[];for(let i=0;i<20;i++)o.push(r()<0.15?BAD[Math.floor(r()*BAD.length)]:GOOD);
   sec.querySelector('#outs').innerHTML=o.map(s=>`<div style="color:${valid(s)?'var(--c1)':'var(--warn)'}">${valid(s)?'✓':'✕'} ${esc(s.replace(/\n/g,' '))}</div>`).join('');
   const bad=o.filter(s=>!valid(s)).length;sec.querySelector('#outStat').innerHTML=DG.stats([['解析失败',bad+' / 20'],['重试的代价','整个请求重跑一遍'],['一个 10 步的 Agent 全部成功的概率',(Math.pow(1-bad/20,10)*100).toFixed(0)+'%']])});
 }},
why:{title:'采样器只看概率，不懂语法',
 lead:'模型每一步在 12.8 万个 token 上给出概率，采样器从里面挑一个（F1）。提示词能让「正确」的 token 概率更高，但不能让「错误」的 token 概率变成 0。只要概率不是 0，量一大就一定会被采到。',
 html:`<div class="card"><p>已生成：<code>{"city": "北京", "temp": </code>　下一个 token 的候选：</p><div id="cands"></div><div style="display:flex;gap:8px;margin-top:10px"><button class="btn" type="button" id="maskOn">加上语法掩码</button></div><p class="note" id="maskNote">不加约束时，「"」「三」这类 token 虽然概率低，仍可能被选中。</p></div>`,
 init(sec,DG){let on=false;const C=[['3',0.62,true],['-',0.05,true],['"',0.14,false],['三',0.09,false],['null',0.06,false],['\\n',0.04,false]];
  function paint(){const z=C.filter(c=>!on||c[2]).reduce((a,c)=>a+c[1],0);sec.querySelector('#cands').innerHTML=DG.bars(C.map(([t,p,ok])=>[esc(t),on&&!ok?0:p/z,1,ok?'var(--c1)':'var(--warn)',on&&!ok?'屏蔽':(p/z*100).toFixed(0)+'%']));
   sec.querySelector('#maskNote').textContent=on?'整数只能以数字或负号开头：其它 token 的 logit 被设成负无穷，概率变成 0，然后在剩下的里面重新归一化。':'不加约束时，「"」「三」这类 token 虽然概率低，仍可能被选中。'}
  sec.querySelector('#maskOn').addEventListener('click',e=>{on=!on;e.target.textContent=on?'去掉语法掩码':'加上语法掩码';paint()});paint();
 }},
fix:{title:'约束解码：每一步只允许语法上合法的 token',
 lead:'把 JSON Schema（或正则、EBNF 语法）编译成一个状态机。每一步根据当前状态算出一张掩码，把不合法的 token 屏蔽掉。难点是速度：词表有十几万个 token，每一步都逐个检查太慢。',
 html:`<div class="card" id="cdStep"></div>
 <div class="card" style="margin-top:14px"><h3>三种做法的代价</h3><div class="seg" id="cdM"></div><div id="cdSl"></div><div id="cdBars"></div><div id="cdStat"></div><p class="note" id="cdNote"></p></div><div id="cdGoal"></div>`,
 init(sec,DG){
  const steps=[
   {t:'状态：等待对象开始',d:'唯一合法的是 <code>{</code>。其实接下来的 <code>"city": "</code> 也是固定的，一个字都不能变。',a:'{',f:true},
   {t:'状态：字段名已确定',d:'Schema 规定第一个字段是 city，所以 <code>"city": "</code> 整段都是确定的。',a:'"city": "',f:true},
   {t:'状态：在字符串里',d:'允许几乎所有普通字符，不允许未转义的换行。这里模型自由选择：<code>北京</code>。',a:'北京',f:false},
   {t:'状态：字符串结束',d:'只能是 <code>"</code>，接着 <code>, "temp": </code> 又是固定的。',a:'", "temp": ',f:true},
   {t:'状态：整数',d:'只能是数字或负号。模型选 <code>3</code>。',a:'3',f:false},
   {t:'状态：对象结束',d:'只能是 <code>}</code>。生成完毕，保证能被解析。',a:'}',f:true}
  ];
  DG.stepper(sec.querySelector('#cdStep'),steps,(i)=>`<div style="font-family:'JetBrains Mono',monospace;font-size:16px;line-height:2">${steps.map((s,j)=>`<span style="padding:3px 4px;border-radius:5px;background:${j===i?'var(--warn)':j<i?(s.f?'var(--line2)':'var(--c1)'):'transparent'};color:${j<=i?'var(--onc)':'var(--muted)'}">${esc(s.a)}</span>`).join('')}</div><p class="small mute">深绿 = 语法唯一确定的部分（可以一次性跳过），亮绿 = 模型自由生成的部分</p>`);
  const st={m:'xg'};
  const goal=DG.goal(sec.querySelector('#cdGoal'),'f12','生成 20 个字段的 JSON，让「有约束」的总耗时不超过「无约束」的 1.1 倍。');
  const sl=DG.sliders(sec.querySelector('#cdSl'),[{k:'n',l:'JSON 字段数',min:1,max:50,v:20},{k:'t',l:'GPU 每步耗时（TPOT）',min:5,max:50,v:12,u:' ms'}],upd);
  DG.seg(sec.querySelector('#cdM'),[['naive','逐个检查整个词表'],['xg','预计算掩码（XGrammar）'],['jf','预计算 + 跳过确定部分']],st.m,v=>{st.m=v;upd()});
  function upd(){const v=sl.vals,tokPer=9,forced=0.45,steps=v.n*tokPer+2,tp=v.t/1000;
   const maskT={naive:0.025,xg:0.00004,jf:0.00004}[st.m];
   const overlap=st.m!=='naive';                       // 掩码计算和 GPU 前向重叠
   const nSteps=st.m==='jf'?Math.ceil(steps*(1-forced)):steps;
   const per=overlap?Math.max(tp,maskT)+0.00002:tp+maskT;
   const tot=nSteps*per,base=steps*tp;
   sec.querySelector('#cdBars').innerHTML=DG.bars([['无约束',base,Math.max(base,tot)*1.05,'var(--c2)',DG.fmtT(base)],['有约束',tot,Math.max(base,tot)*1.05,'var(--warn)',DG.fmtT(tot)]]);
   sec.querySelector('#cdStat').innerHTML=DG.stats([['decode 步数',nSteps],['每步掩码开销',DG.fmtT(maskT)],['和 GPU 重叠',overlap?'是':'否'],['相对无约束',(tot/base).toFixed(2)+' 倍']]);
   sec.querySelector('#cdNote').textContent={naive:'每一步在 CPU 上把十几万个 token 逐个拿去状态机里试，这里按每步 25 ms 示意。比 GPU 一步还慢，而且挡在前向后面。',xg:'XGrammar 把 token 分成两类：绝大多数 token 合不合法只看当前状态，可以提前算好掩码缓存起来；只有少数要看栈上下文的 token 才在运行时检查。论文报告每个 token 的掩码生成在几十微秒以内，还能和 GPU 前向并行。',jf:'在预计算掩码的基础上，遇到语法唯一确定的一段（比如字段名和冒号），直接把这一段一次性追加进去，省掉对应的 decode 步。SGLang 在 2024 年用压缩状态机和 jump-forward 提出了这个思路。注意：跳过的那段要按模型自己的分词方式重新切 token，否则可能和模型习惯的分词不一致。'}[st.m];
   if(v.n===20&&tot<=1.1*base)goal.hit();}
  upd();
 }},
city:{title:'两家默认都用 XGrammar，接口写法不同',
 lead:'结构化输出的后端是可插拔的。两家现在默认都用 XGrammar，也都支持 llguidance、outlines 等其它后端，并把掩码计算和 GPU 前向重叠起来，压低开销。',
 rows:[
  ['OpenAI 兼容写法','<code>response_format: {"type": "json_schema", ...}</code>','同左'],
  ['其它约束','正则、选项列表、语法（EBNF），请求里的结构化输出参数','<code>sampling_params</code> 里的 <code>json_schema</code>、<code>regex</code>、<code>ebnf</code>'],
  ['后端选择','启动参数选择后端（xgrammar、guidance、outlines），旧版本叫 <code>--guided-decoding-backend</code>','<code>--grammar-backend</code>：xgrammar、llguidance、outlines'],
  ['跳过确定部分','以掩码为主','最早提出压缩状态机和 jump-forward 解码'],
  ['推理模型','支持「先自由思考、再按格式输出」的 reasoning parser','同样支持 <code>--reasoning-parser</code>']
 ],
 note:'这一块的参数名变化较多，以你所用版本的文档为准。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'只靠提示词要求「请输出合法 JSON」，为什么在大流量下还是会出错？',opts:['模型太小','提示词只能提高正确 token 的概率，不能把错误 token 的概率变成 0','JSON 太复杂','GPU 有 bug'],a:1,why:'只要概率不是 0，量一大就会被采到。约束解码直接把不合法 token 的概率设为 0。',hint:'回想第 2 幕。'},
  {q:'XGrammar 快的主要原因是？',opts:['用了更大的 GPU','大部分 token 的合法性只取决于当前状态，可以预先算好掩码；运行时只检查少数依赖上下文的 token','不检查语法','只支持很小的词表'],a:1,why:'把大部分工作挪到编译期，运行时开销降到几十微秒，并且和 GPU 前向重叠。',hint:'第 3 幕第二种做法。'},
  {q:'jump-forward 能跳过哪一段？',opts:['模型自由生成的字段值','语法上只有唯一可能的那段，比如固定的字段名和标点','整个 JSON','prompt'],a:1,why:'唯一确定的部分不需要模型来「猜」，直接追加即可，省掉 decode 步。',hint:'看第 3 幕的深绿色部分。'},
  {q:'约束解码打开以后，还有什么开销？',opts:['完全没有','每一步多一次掩码计算，压在 CPU 上；如果没和 GPU 重叠，会拉长每一步','显存翻倍','必须换模型'],a:1,why:'这就是这一层的副作用，和 F11 的调度开销一起，引出 F15 的 CPU 开销问题。',hint:'看这一层的副作用。'}
 ],
 lab:{p:'用 OpenAI 兼容接口请求一个 JSON Schema，对比开关约束时的格式正确率和速度。',
  v:'curl localhost:8000/v1/chat/completions -H "Content-Type: application/json" -d \'{\n  "model": "meta-llama/Llama-3.1-8B-Instruct",\n  "messages": [{"role":"user","content":"北京今天天气怎么样？用 JSON 回答"}],\n  "response_format": {"type":"json_schema","json_schema":{"name":"w","schema":\n    {"type":"object","properties":{"city":{"type":"string"},"temp":{"type":"integer"}},\n     "required":["city","temp"]}}}\n}\'',
  s:'curl localhost:30000/generate -H "Content-Type: application/json" -d \'{\n  "text": "北京今天天气怎么样？用 JSON 回答：",\n  "sampling_params": {"max_new_tokens": 64,\n    "json_schema": "{\\"type\\":\\"object\\",\\"properties\\":{\\"city\\":{\\"type\\":\\"string\\"},\\"temp\\":{\\"type\\":\\"integer\\"}},\\"required\\":[\\"city\\",\\"temp\\"]}"}\n}\'',
  note:'SGLang 的 OpenAI 兼容接口同样支持 response_format。'}}
});
};
})();
