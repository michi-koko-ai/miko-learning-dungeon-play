/* F10 前缀缓存 vs RadixAttention */
(function(){
window.DG.floors.f10=function(root,DG){
const {esc}=DG;
const SYS=['你是','电商','客服','助手','。','回答','要','简洁','，','不','编造','。'];
const SC={
 sys:{n:'共享系统提示词',reqs:[[...SYS,'退货','怎么','办','？'],[...SYS,'快递','到','哪','了','？'],[...SYS,'能','开','发票','吗','？'],[...SYS,'退货','运费','谁','出','？'],[...SYS,'优惠券','过期','了']]},
 chat:{n:'多轮对话',reqs:[[...SYS,'推荐','一款','耳机'],[...SYS,'推荐','一款','耳机','|答:','A款','降噪','好','|','续航','呢','？'],[...SYS,'推荐','一款','耳机','|答:','A款','降噪','好','|','续航','呢','？','|答:','30','小时','|','有','白色','吗'],[...SYS,'推荐','一款','耳机','|答:','A款','降噪','好','|','续航','呢','？','|答:','30','小时','|','有','白色','吗','|答:','有','|','下单']]},
 agent:{n:'Agent 工具循环',reqs:[['工具','说明','：','搜索','、','计算','、','下单','。','任务',':','比价'],['工具','说明','：','搜索','、','计算','、','下单','。','任务',':','比价','→','搜索','结果','A'],['工具','说明','：','搜索','、','计算','、','下单','。','任务',':','比价','→','搜索','结果','A','→','计算','差价'],['工具','说明','：','搜索','、','计算','、','下单','。','任务',':','退款','→','查','订单']]},
 rand:{n:'互不相同的请求',reqs:[['翻译','这','段','英文'],['写','一首','诗'],['总结','会议','纪要','要点'],['解释','什么','是','黑洞'],['给','我','讲','个','笑话']]}
};
function mkTree(){return {e:[],c:new Map(),id:0}}
function insert(root,toks){let node=root,i=0,hit=0;
 while(i<toks.length){const ch=node.c.get(toks[i]);if(!ch){node.c.set(toks[i],{e:toks.slice(i),c:new Map(),fresh:1});break}
  let j=0;while(j<ch.e.length&&i+j<toks.length&&ch.e[j]===toks[i+j])j++;
  hit+=j;if(j===ch.e.length){node=ch;i+=j;ch.hot=1;continue}
  const mid={e:ch.e.slice(0,j),c:new Map(),hot:1};const rest={e:ch.e.slice(j),c:ch.c,hot:0};mid.c.set(rest.e[0],rest);node.c.set(mid.e[0],mid);
  if(i+j<toks.length)mid.c.set(toks[i+j],{e:toks.slice(i+j),c:new Map(),fresh:1});break}
 return hit}
function drawTree(root){const nodes=[];let leaf=0;
 (function walk(n,d){const kids=[...n.c.values()];if(!kids.length){n.x=leaf++}else{kids.forEach(k=>walk(k,d+1));n.x=(kids[0].x+kids.at(-1).x)/2}n.d=d;nodes.push(n)})(root,0);
 const W=660,dx=Math.min(150,(W-40)/Math.max(1,leaf)),maxD=Math.max(...nodes.map(n=>n.d)),Hh=50+maxD*70,X=n=>20+dx/2+n.x*dx,Y=n=>24+n.d*70;
 let s=`<svg class="diag" viewBox="0 0 ${Math.max(W,40+leaf*dx)} ${Hh}" role="img" aria-label="基数树">`;
 nodes.forEach(n=>n.c.forEach(k=>{s+=`<path d="M${X(n)} ${Y(n)} L${X(k)} ${Y(k)}" stroke="var(--muted)" stroke-width="2"/>`;const lab=k.e.join('').replace(/\|/g,'');s+=`<text x="${(X(n)+X(k))/2+4}" y="${(Y(n)+Y(k))/2}" font-size="11" fill="${k.fresh?'var(--warn)':k.hot?'var(--c1)':'var(--muted)'}">${esc(lab.length>9?lab.slice(0,8)+'…':lab)}（${k.e.length}）</text>`}));
 nodes.forEach(n=>{s+=`<circle cx="${X(n)}" cy="${Y(n)}" r="${n.d?7:9}" fill="${n.d?(n.fresh?'var(--warn)':'var(--line2)'):'var(--c3)'}"/>`});
 return s+`<text x="10" y="${Hh-4}" font-size="11" fill="var(--muted)">边上的字是这段前缀，括号里是 token 数；橙色 = 刚插入，绿色 = 这次命中</text></svg>`}
function clearMarks(n){n.fresh=0;n.hot=0;n.c.forEach(clearMarks)}
DG.page(root,{id:'f10',
enc:{title:'每一轮对话，都把前面所有内容重新算一遍',
 lead:'一个客服机器人：系统提示词 2,000 token，用户每轮问 50 token，模型每轮答 200 token。不复用 KV 时，每轮都要把历史重新预填充。拖动轮数，比较只复用上轮输入，或连上轮回答的 KV 也能复用的情况。以下忽略模板、末词元和页面边界。',
 html:`<div class="card"><div id="tSl"></div><div id="tBars"></div><div id="tStat"></div></div>`,
 init(sec,DG){
  const sl=DG.sliders(sec.querySelector('#tSl'),[{k:'n',l:'对话轮数',min:1,max:20,v:8}],upd);
  function upd(){const n=sl.vals.n,per=i=>2000+(i-1)*250+50;let tot=0,news=0;const items=[];
   for(let i=1;i<=n;i++){tot+=per(i);news+=i===1?2050:50+200;}
   for(let i=Math.max(1,n-5);i<=n;i++)items.push([`第 ${i} 轮`,per(i),per(n),'var(--warn)',per(i).toLocaleString()]);
   sec.querySelector('#tBars').innerHTML='<p class="small mute">每轮要 prefill 的 token 数（最近 6 轮）</p>'+DG.bars(items);
   sec.querySelector('#tStat').innerHTML=DG.stats([['累计 prefill',tot.toLocaleString()+' token'],['只复用输入后需算',news.toLocaleString()+' token'],['输入输出均复用后需算',(2000+n*50).toLocaleString()+' token'],['理想节省比例',((1-(2000+n*50)/tot)*100).toFixed(0)+'%']]);}
  upd();
 }},
why:{title:'真实流量里，相同前缀到处都是',
 lead:'同一因果模型、适配器、位置设置和缓存域内，开头的词元和其他输入完全相同，就可复用仍然驻留的前缀 KV。缓存被淘汰后，下一次就要重算。',
 html:`<div class="g2">
 <div class="card"><h3>系统提示词</h3><p>同一个应用的所有请求共用一段几百到几千 token 的系统提示词。</p></div>
 <div class="card"><h3>多轮对话</h3><p>第 N 轮的请求 = 前 N−1 轮的全部内容 + 新问题。</p></div>
 <div class="card"><h3>Few-shot 示例</h3><p>评测和分类任务里，每个请求前面拼同一批示例。</p></div>
 <div class="card"><h3>Agent 与搜索</h3><p>工具说明固定不变；同一个任务里每一步都在上一步的上下文后面追加；树搜索、多次采样会从同一个节点分叉。</p></div></div>
 <p class="note">必须是<b>从开头起</b>一模一样才能复用。中间插入一个时间戳、把用户名放在系统提示词前面，会让本次请求在差异处停止匹配。原先的缓存还可能供其他请求复用。</p>`},
fix:{title:'两种实现：vLLM 的哈希链，SGLang 的基数树',
 lead:'vLLM 把每个<b>写满的块</b>算一个哈希，哈希里包含前一个块的哈希（所以是一条链），用哈希表查找。SGLang 把所有缓存的前缀组织成一棵<b>基数树</b>（radix tree），按 token 逐个往下匹配，最长的公共前缀直接复用。选一个场景，逐个发送请求。这里以 4 个词元一块和 1 个词元一页演示。命中差别来自这组粒度设置，不能据此断定哪种数据结构更好。',
 html:`<div class="card"><div class="seg" id="scSeg"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn primary" type="button" id="sendNext">发送下一个请求</button><button class="btn" type="button" id="scReset">清空缓存</button></div>
 <div id="reqView" style="margin-top:12px"></div><div id="treeView"></div><div id="hitStat"></div></div><div id="pcGoal"></div>`,
 init(sec,DG){
  let cur='sys',k=0,tree,hash,tot,hitR,hitV;
  const goal=DG.goal(sec.querySelector('#pcGoal'),'f10','在「多轮对话」或「Agent 工具循环」场景里发完全部请求，让基数树的累计命中率达到 60% 以上。');
  function reset(){tree=mkTree();hash=new Set();k=0;tot=0;hitR=0;hitV=0;sec.querySelector('#reqView').innerHTML='<p class="mute">缓存是空的。点「发送下一个请求」。</p>';paint()}
  function send(){const R=SC[cur].reqs;if(k>=R.length){DG.say('这个场景的请求发完了，换一个场景或清空缓存');return}
   const t=R[k++];clearMarks(tree);const hr=insert(tree,t);
   let hv=0,key='',miss=false;const blocks=[];for(let i=0;i+4<=t.length;i+=4){key+=JSON.stringify(t.slice(i,i+4));const h=hash.has(key);if(h&&!miss)hv+=4;else miss=true;blocks.push({tk:t.slice(i,i+4),hit:h&&!blocks.some(b=>!b.hit)});hash.add(key)}
   const tail=t.slice(Math.floor(t.length/4)*4);
   tot+=t.length;hitR+=hr;hitV+=hv;
   const tokHtml=t.map((x,i)=>`<span style="padding:2px 4px;margin:1px;border-radius:4px;display:inline-block;background:${i<hr?'var(--c1)':'var(--muted)'};color:${i<hr?'var(--onc)':'var(--ink)'}">${esc(x)}</span>`).join('');
   const blkHtml=blocks.map(b=>`<span style="display:inline-block;margin:2px;padding:2px 6px;border-radius:6px;border:2px solid ${b.hit?'var(--c1)':'var(--warn)'}">${esc(b.tk.join(''))}</span>`).join('')+(tail.length?`<span style="display:inline-block;margin:2px;padding:2px 6px;border-radius:6px;border:2px dashed var(--muted)" title="没写满的块不进缓存">${esc(tail.join(''))}</span>`:'');
   sec.querySelector('#reqView').innerHTML=`<p><b>请求 ${k}</b>（${t.length} token）</p><p class="small mute">SGLang 基数树：绿色 token 命中，共 ${hr} 个</p><div>${tokHtml}</div><p class="small mute" style="margin-top:8px">vLLM 哈希链：每 4 个一块，绿框命中、橙框未命中、虚线框没写满不缓存，共命中 ${hv} 个</p><div>${blkHtml}</div>`;
   paint();
   if((cur==='chat'||cur==='agent')&&k===R.length&&hitR/tot>=0.6)goal.hit();}
  function paint(){sec.querySelector('#treeView').innerHTML=drawTree(tree);
   sec.querySelector('#hitStat').innerHTML=DG.stats([['已发送 token',tot],['基数树命中',tot?(hitR/tot*100).toFixed(0)+'%':'—'],['哈希链命中（块=4）',tot?(hitV/tot*100).toFixed(0)+'%':'—'],['剩余请求',SC[cur].reqs.length-k]])}
  DG.seg(sec.querySelector('#scSeg'),Object.entries(SC).map(([k,v])=>[k,v.n]),cur,v=>{cur=v;reset()});
  sec.querySelector('#sendNext').addEventListener('click',send);sec.querySelector('#scReset').addEventListener('click',reset);
  reset();
 }},
city:{title:'同一个目标，两种数据结构',
 lead:'命中率在大多数场景里相近；差别在粒度、淘汰方式，以及调度器是否主动利用缓存。SGLang 的 lpm 调度策略会优先跑「命中前缀最长」的请求，进一步提高命中。',
 rows:[
  ['开关','<code>--enable-prefix-caching</code>，V1 默认开启','默认开启，<code>--disable-radix-cache</code> 关闭'],
  ['匹配粒度','整块匹配，块大小按后端与配置确定','按 token（页大小 1 时）'],
  ['查找方式','块哈希链 + 哈希表','基数树逐 token 匹配'],
  ['淘汰','引用计数为 0 的块进入空闲队列，按 LRU 被复用','按 LRU 淘汰没人引用的叶子节点'],
  ['调度配合','先来先服务（命中只影响需要算多少 token）','<code>--schedule-policy lpm</code> 优先最长前缀匹配'],
  ['多模态等特殊输入','哈希里加入图片等额外键','同样把额外信息编进树的键'],
  ['观测','<code>vllm:prefix_cache_hits</code>、<code>vllm:prefix_cache_queries</code>','<code>sglang:cache_hit_rate</code>，日志里的 #cached-token']
 ],
 note:'参数和指标名以你所用版本为准。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'你在系统提示词的最开头加了一行「当前时间：2026-12-14 10:31:07」。缓存会怎样？',opts:['不受影响','若时间戳每次都变，当前请求无法沿用旧时间戳之后的前缀','命中率提高','只影响最后一个 token'],a:1,why:'前缀必须从第一个 token 起完全相同。会变的内容要放到后面。',hint:'从哪里开始比较？'},
  {q:'假设按 16 个词元的整块复用，缓存仍在。两条请求恰好共享前 30 个词元，能复用多少？',opts:['30 个','16 个：只有写满的第一个块进缓存','0 个','32 个'],a:1,why:'没写满的块不缓存，所以按块对齐的长度才能命中。SGLang 页大小为 1 时可以命中全部 30 个。',hint:'没写满的块怎么处理？'},
  {q:'前缀缓存命中率 90%，TTFT 下降明显，但 TPOT 几乎没变。为什么？',opts:['缓存坏了','缓存省掉的是 prefill 的计算；decode 每一步仍要读全部 KV','TPOT 被量化了','网络问题'],a:1,why:'命中只减少需要 prefill 的 token 数，decode 的带宽开销不变。',hint:'F2 的两阶段。'},
  {q:'同一个服务部署了 8 个副本，各自独立缓存，请求随机分发。命中率比单副本低很多，原因是？',opts:['GPU 太多','同一个会话的后续请求被分到别的副本，那里没有它的前缀','模型不同','块大小不同'],a:1,why:'这就是集群路由（F23）要解决的：把同前缀的请求发到同一个副本。',hint:'看这一层的副作用。'}
 ],
 lab:{p:'构造多轮对话流量，对比开关前缀缓存的 TTFT。',
  v:'vllm serve meta-llama/Llama-3.1-8B-Instruct            # 默认开启\nvllm serve meta-llama/Llama-3.1-8B-Instruct --no-enable-prefix-caching\n\nvllm bench serve --model meta-llama/Llama-3.1-8B-Instruct \\\n  --dataset-name prefix_repetition --num-prompts 500\ncurl -s localhost:8000/metrics | grep prefix_cache',
  s:'python -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct\npython -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct --disable-radix-cache\n\npython -m sglang.bench_serving --backend sglang \\\n  --dataset-name generated-shared-prefix --num-prompts 500',
  note:'数据集名称和关闭开关的写法随版本变化，以 --help 为准。'}}
});
};
})();
