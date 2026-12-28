/* F26 最终 Boss：为一个 Agent 平台设计推理层 */
(function(){
window.DG.floors.f26=function(root,DG){
/* 每个决策：[键, 标题, 关联楼层, 选项[[值, 名称, 分数(0–10), 点评]]] */
const DEC=[
 ['eng','推理引擎','F25',[['sg','SGLang',10,'前缀树、缓存感知路由和 PD 分离集成度高，很适合多轮 Agent。'],['vl','vLLM',10,'生态最广，配合 llm-d 或 Dynamo 做编排，同样可以满足需求。'],['mix','两个都上',7,'能按场景挑最优，但要维护两套部署、监控和升级流程。']]],
 ['pc','前缀缓存','F10',[['off','关闭',0,'6K 的系统提示词和工具说明每次都重算，TTFT 和成本都会很难看。'],['on','开启',10,'6K 共享前缀值得优先复用。实际收益取决于词元能否精确匹配，以及缓存是否仍在。']]],
 ['kv','KV 存在哪','F22',[['gpu','只用显存',2,'若每词元的 BF16 KV 占 327,680 字节，2000 个会话各存 24,000 词元，未去重约 15.73 TB。换成 FP8 约 7.86 TB。共享前缀可再节省空间。'],['cpu','显存 + CPU 内存',6,'增加本机容量。若各机独立存储，跨机复用仍需路由配合。'],['pool','显存 + CPU 内存 + 共享远端 KV 池',10,'可跨副本复用。先按精度和去重范围估容量，再测远端读取是否快于重算。']]],
 ['rt','路由','F23',[['rr','轮询',2,'同一会话的下一轮被发到别的副本，缓存被打散。'],['ll','最少排队',4,'负载均衡了，但不管缓存在哪，命中率低。'],['ca','缓存感知 + 负载阈值',10,'优先发给有前缀的副本，太忙时再退回最闲的。']]],
 ['so','工具调用的 JSON','F12',[['retry','不约束，解析失败就重试',3,'重试会增加尾延迟，多步任务还会累积失败风险。'],['xg','语法约束解码（XGrammar 等）',10,'对支持的 schema 约束输出格式。仍要处理截断、拒答和生成失败，执行前还要校验参数语义。']]],
 ['q','精度','F16',[['bf16','BF16 权重',5,'质量最稳，但每个副本要更多卡，KV 空间也更紧，成本高。'],['fp8','FP8 权重 + FP8 KV',10,'相对 BF16，FP8 权重和 KV 的数据载荷约减半。上线前要评测长上下文、工具调用准确率和实际吞吐。'],['w4','4-bit 权重',4,'最省，但工具调用的准确率可能下降，必须先用你的评测集验证。']]],
 ['sp','投机解码','F17',[['none','不用',5,'实现简单。先测现有 ITL 是否达标，再判断加草稿模型是否值得。'],['eagle','EAGLE-3 草稿头',9,'草稿接受率高且负载低时可能缩短 ITL。高负载要复测额外计算是否挤占吞吐。'],['ngram','n-gram（从上下文里抄）',7,'Agent 输出常复述上下文（文件内容、ID），零训练成本，但命中不稳定。']]],
 ['pd','PD 分离','F21',[['no','不分离，用分块预填充',5,'省去跨实例传输。调整分块大小，再测 24K 输入下两项延迟能否同时达标。'],['yes','分离，按负载调 xPyD',10,'两边可独立扩缩容，减少长预填充的干扰。要测 KV 交接和排队对首词元与后续间隔的影响。']]],
 ['par','Decode 实例的并行','F18',[['tp8','每副本 TP=8',4,'副本少，all-reduce 开销大，吞吐不划算。'],['tp4','TP=4，每台机器 2 个副本',9,'FP8 的 70B 在 4 张卡上有足够的 KV 空间，副本数也够做路由。'],['tp2','TP=2，每台机器 4 个副本',7,'副本多，但每个副本的 KV 空间紧，长会话容易被抢占。']]],
 ['sch','调度优先级','F11',[['fcfs','先来先服务',4,'夜里的批量任务会把白天的交互请求挤到后面。'],['prio','交互优先，批量任务用空闲',10,'交互请求保 SLO，批量任务吃掉低谷，GPU 利用率和体验都兼顾。']]],
 ['as','扩缩容看什么','F23',[['gpu','GPU 利用率',2,'单看 GPU 忙闲看不到排队和首词元延迟，可能误判容量。'],['q','队列长度、KV 使用率和 TTFT',10,'直接反映用户感受到的排队和压力。']]],
 ['mon','对外承诺和告警的指标','F4',[['avg','平均延迟',3,'平均值会掩盖少数很慢的请求，Agent 多步调用会把尾延迟放大。'],['p99','P99 TTFT、P99 ITL 和 goodput',10,'按尾延迟承诺，用 goodput 衡量真正可用的吞吐。']]]];
const MAX=DEC.reduce((sum,row)=>sum+Math.max(...row[3].map(option=>option[2])),0);
DG.page(root,{id:'f26',
enc:{title:'最终 Boss：给公司的 Agent 平台设计推理层',
 lead:'你被拉进一个新项目：公司内部要上线一个 Agent 平台，员工和自动化流程都在用它调用工具、读写文档、跑多步任务。主模型是一个 70B 级别的稠密模型，部署在若干台 8 卡 H100 上。你要把一路学过的东西组合成一套推理层方案。',
 html:`<div class="card">${DG.stats([['活跃会话','约 2000 个'],['平均上下文','24K token，其中 6K 是共享的系统提示词和工具说明'],['每轮输出','约 300 token，多为 JSON 工具调用'],['高峰请求速率','每秒 40 个'],['交互 SLO','P99 TTFT ≤ 1.5 s，P99 ITL ≤ 40 ms'],['另有','夜间批量评测任务，不急但量大']])}</div>`},
why:{title:'一个请求穿过整张地图',
 lead:'先把整条链路走一遍，每一步都是前面某一层的内容。',
 html:'<div class="card" id="mapStep"></div>',
 init(sec,DG){DG.stepper(sec.querySelector('#mapStep'),[
  {t:'网关与路由（F23）',d:'请求进来，路由器查哪个副本有这个会话的前缀，同时看各副本的队列，决定发给谁。'},
  {t:'调度（F7、F9、F11）',d:'副本的调度器把它放进连续批处理；交互请求优先，长上下文分块或交给 prefill 池。'},
  {t:'KV 管理（F3、F8、F10、F22）',d:'分页管理显存里的 KV，前缀命中的部分直接复用，被挤出的从 CPU 或远端池搬回来。'},
  {t:'Prefill 与 Decode（F2、F21）',d:'prefill 池算完长上下文，KV 传给 decode 池；decode 池大批量逐个生成。'},
  {t:'计算（F5、F14、F15、F16、F18）',d:'FP8 权重和 KV、高效的注意力 kernel、CUDA Graph，加上合适的张量并行，让每一步尽量贴近 Roofline。'},
  {t:'生成（F12、F17）',d:'语法约束保证工具调用是合法 JSON；投机解码在低负载时降低 ITL。'},
  {t:'度量与扩缩容（F4、F23）',d:'按 P99 TTFT、ITL 和 goodput 告警，按队列和 KV 使用率扩缩容。'}
 ],(i,s)=>`<h3>${s.t}</h3><p>${s.d}</p>`);}},
fix:{title:'方案构建器',
 lead:'为下面 12 个决策各选一项。每一项都有点评，最后合起来打分。得分 ≥ 90% 算通过最终 Boss。分数反映本例的教学偏好。实际是否达标，要靠流量回放、质量评测与成本核算验证。',
 html:`<div id="bd"></div><div class="g2"><div class="card"><div id="arch"></div></div><div class="card"><div id="score"></div></div></div><div id="fGoal"></div>`,
 init(sec,DG){const st={};DEC.forEach(d=>st[d[0]]=null);
  const goal=DG.goal(sec.querySelector('#fGoal'),'f26','12 个决策全部选完，总分 ≥ 90%。');
  const bd=sec.querySelector('#bd');
  bd.innerHTML=DEC.map(([k,t,fl,opts])=>`<div class="card"><p><b>${t}</b> <span class="small mute">（${fl}）</span></p><div class="seg" id="d_${k}"></div><p class="small" id="c_${k}"></p></div>`).join('');
  DEC.forEach(([k,t,fl,opts])=>DG.seg(sec.querySelector('#d_'+k),opts.map(o=>[o[0],o[1]]),null,v=>{st[k]=v;upd()}));
  function upd(){let sc=0,n=0;
   DEC.forEach(([k,t,fl,opts])=>{const o=opts.find(x=>x[0]===st[k]),c=sec.querySelector('#c_'+k);if(!o){c.textContent='';return}n++;sc+=o[2];c.innerHTML=`${o[2]>=9?'✅':o[2]>=6?'⚠️':'❌'} ${DG.esc(o[3])}`});
   const pct=sc/MAX*100;
   sec.querySelector('#score').innerHTML=DG.stats([['已选',n+' / '+DEC.length],['得分',sc+' / '+MAX],['百分比',pct.toFixed(1)+'%']])+DG.bars([['总分',pct,100,pct>=90?'var(--c1)':'var(--warn)',pct.toFixed(1)+'%']])+(n===DEC.length?`<p class="note">${pct>=90?'通过设计评审！接下来用高峰流量回放，核对延迟、质量和成本。':'还有几项需要补充论证，看看带 ❌ 和 ⚠️ 的点评。'}</p>`:'');
   const lab=k=>{const d=DEC.find(x=>x[0]===k),o=d[3].find(x=>x[0]===st[k]);return o?o[1]:'未选'};
   const pd=st.pd==='yes';
   sec.querySelector('#arch').innerHTML=`<svg class="diag" viewBox="0 0 320 300" role="img" aria-label="方案架构图">
    <rect x="20" y="10" width="280" height="44" rx="10" fill="var(--tint)" stroke="var(--c4)"/><text x="160" y="30" font-size="12" text-anchor="middle">网关 / 路由器</text><text x="160" y="46" font-size="11" text-anchor="middle" fill="var(--muted)">${DG.esc(lab('rt'))}</text>
    ${pd?`<rect x="20" y="80" width="130" height="64" rx="10" fill="var(--accent)" stroke="var(--warn)"/><text x="85" y="104" font-size="12" text-anchor="middle">Prefill 池</text><text x="85" y="122" font-size="11" text-anchor="middle" fill="var(--muted)">长上下文</text>
    <rect x="170" y="80" width="130" height="64" rx="10" fill="var(--tint)" stroke="var(--c1)"/><text x="235" y="104" font-size="12" text-anchor="middle">Decode 池</text><text x="235" y="122" font-size="11" text-anchor="middle" fill="var(--muted)">${DG.esc(lab('par'))}</text>`:`<rect x="20" y="80" width="280" height="64" rx="10" fill="var(--tint)" stroke="var(--c1)"/><text x="160" y="104" font-size="12" text-anchor="middle">混合实例（prefill + decode）</text><text x="160" y="122" font-size="11" text-anchor="middle" fill="var(--muted)">${DG.esc(lab('par'))}</text>`}
    <rect x="20" y="164" width="280" height="44" rx="10" fill="var(--tint)" stroke="var(--line2)"/><text x="160" y="184" font-size="12" text-anchor="middle">${DG.esc(lab('eng'))} · ${DG.esc(lab('q'))}</text><text x="160" y="200" font-size="11" text-anchor="middle" fill="var(--muted)">投机：${DG.esc(lab('sp'))}；JSON：${st.so==='xg'?'语法约束':st.so?'重试':'未选'}</text>
    <rect x="20" y="228" width="280" height="44" rx="10" fill="var(--tint)" stroke="var(--line)"/><text x="160" y="248" font-size="12" text-anchor="middle">KV：${DG.esc(lab('kv'))}</text><text x="160" y="264" font-size="11" text-anchor="middle" fill="var(--muted)">前缀缓存：${DG.esc(lab('pc'))}</text>
    <path d="M160 54 L160 80 M160 144 L160 164 M160 208 L160 228" stroke="var(--muted)" stroke-width="2"/>${pd?'<path d="M150 112 L170 112" stroke="var(--c4)" stroke-width="2" stroke-dasharray="4 3"/>':''}
    <text x="160" y="294" font-size="11" text-anchor="middle" fill="var(--muted)">扩缩容：${DG.esc(lab('as'))}</text></svg>`;
   if(n===DEC.length&&pct>=90)goal.hit();}
  upd();}},
city:{title:'两套参考栈',
 lead:'同样的设计，可以用两种生态拼出来。下面是一种常见的对应关系。',
 rows:[
  ['路由','llm-d 推理调度器或 Dynamo 的 KV 路由','sgl-router（cache_aware 策略）'],
  ['PD 分离','KV connector（NIXL）+ llm-d / Dynamo 编排','<code>--disaggregation-mode</code> + Mooncake 或 NIXL'],
  ['多级 KV','LMCache（CPU、磁盘、远端后端）','HiCache + Mooncake Store 或 3FS'],
  ['前缀缓存','块哈希前缀缓存（V1 默认开启）','RadixAttention（默认开启）'],
  ['结构化输出','XGrammar、Guidance 后端','XGrammar 后端（默认）'],
  ['投机解码','EAGLE-3、n-gram、MTP','EAGLE-3、n-gram、MTP'],
  ['监控','Prometheus 指标 + Grafana','Prometheus 指标 + Grafana']
 ],head:['','vLLM 生态','SGLang 生态'],
 note:'上线前一定要用自己的流量回放压测：会话长度分布、前缀共享程度、输出长度和峰谷比，决定了上面每个选项的真实收益。'},
trial:{title:'最终试炼',
 quiz:[
  {q:'本例有 6K 可复用的共享前缀，先试哪项能直接减少重复计算？',opts:['换 B200','打开前缀缓存，让共享的系统提示词和工具说明只算一次','上 4-bit','加大 batch'],a:1,why:'若缓存还在且前缀精确匹配，就能少做重复预填充。',hint:'第 3 幕的第二个决策。'},
  {q:'为什么投机解码在这个平台上要「按负载开关」？',opts:['它会出错','低负载时可能缩短 ITL，高负载时额外的草稿计算可能挤占资源','它不支持 JSON','它会占显存'],a:1,why:'回看 F17 的加速比随批大小变化。',hint:'第 3 幕投机解码的点评。'},
  {q:'老板问：「我们的平台能扛多少？」最好的回答方式是？',opts:['GPU 利用率 95%','在 P99 TTFT ≤ 1.5 s、P99 ITL ≤ 40 ms 的前提下，每秒能服务多少请求（goodput）','平均延迟 300 ms','每秒 10 万 token'],a:1,why:'吞吐要和 SLO 一起说才有意义（F4）。',hint:'最后一个决策。'},
  {q:'把这套方案搬到你自己的业务上，第一件事应该做什么？',opts:['直接照抄所有选项','先测清楚自己的流量特征：上下文和输出长度分布、前缀共享程度、交互与批量的比例、峰谷比','先买卡','先选引擎'],a:1,why:'每个优化的收益都取决于流量特征，这也是整座地下城反复出现的主题。',hint:'第 4 幕的提示。'}
 ],
 lab:{p:'用这份清单为你自己的业务写一页设计文档：流量特征（请求速率、上下文和输出长度、前缀共享、交互和批量比例）→ SLO → 模型和精度 → 每副本的卡数和并行 → 是否 PD 分离 → 缓存层级 → 路由 → 投机解码 → 监控和扩缩容 → 压测计划。',
  v:'# 用自己的流量回放压测（vLLM）\nvllm bench serve --model <你的模型> \\\n  --dataset-name custom --dataset-path <你的请求样本.jsonl> \\\n  --request-rate 40 --percentile-metrics ttft,tpot,itl --metric-percentiles 50,99',
  s:'# 用自己的流量回放压测（SGLang）\npython -m sglang.bench_serving --backend sglang \\\n  --dataset-name random --random-input-len 24000 --random-output-len 300 \\\n  --request-rate 40',
  note:'压测脚本的参数以各自版本为准；最好用真实请求样本，而不是随机数据。'}}
});
};
})();
