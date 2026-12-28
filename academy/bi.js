/* 术语双语：中文术语后补英文原词，英文术语前补中文。每个文字块里每个术语只标一次。 */
(function(){
const T=[
 // 基础
 [['推理引擎'],['Inference Engine']],[['推理服务'],['Inference Serving']],[['推理'],['Inference']],
 [['大语言模型','大模型'],['LLM']],[['智能体'],['Agent']],[['工具调用','函数调用'],['Tool Calling']],
 [['词元'],['token','tokens']],[['分词器'],['Tokenizer']],[['反分词'],['Detokenization','detokenize']],[['分词'],['Tokenization','tokenize']],
 [['词表'],['Vocabulary']],[['对数几率'],['logits','logit']],[['自回归'],['Autoregressive']],[['贪心解码','贪心'],['Greedy']],
 [['采样'],['Sampling']],[['温度'],['Temperature']],[['嵌入'],['Embedding']],[['隐藏维'],['Hidden Size','hidden dim']],
 [['系统提示词'],['System Prompt']],[['提示词'],['Prompt','prompts']],[['上下文长度'],['Context Length']],[['上下文窗口'],['Context Window']],[['上下文'],['Context']],
 [['多轮对话','多轮'],['Multi-turn']],[['稠密模型'],['Dense Model']],
 // 两阶段与指标
 [['分块预填充'],['Chunked Prefill']],[['预填充'],['Prefill']],[['解码'],['Decode','decoding']],
 [['首 token 延迟','首字延迟'],['TTFT']],[['token 间延迟','出字间隔'],['ITL']],[['每 token 输出时间'],['TPOT']],[['端到端延迟'],['E2E Latency','E2E']],
 [['有效吞吐'],['Goodput']],[['吞吐量','吞吐'],['Throughput']],[['尾延迟'],['Tail Latency']],[['延迟'],['Latency']],
 [['服务等级目标'],['SLO','SLOs']],[['百分位'],['Percentile']],[['第 99 百分位'],['P99']],[['第 50 百分位'],['P50']],[['第 90 百分位'],['P90']],
 [['并发数','并发'],['Concurrency']],[['副本'],['Replica','replicas']],
 // 硬件与 Roofline
 [['屋顶线模型','屋顶线'],['Roofline']],[['算术强度'],['Arithmetic Intensity']],[['脊点'],['Ridge Point']],
 [['计算密集','算力瓶颈'],['Compute-bound']],[['访存密集','内存带宽密集','带宽瓶颈'],['Memory-bound']],
 [['模型算力利用率'],['MFU']],[['带宽利用率'],['MBU']],[['浮点运算次数','浮点运算'],['FLOPs','FLOPS']],
 [['高带宽显存'],['HBM']],[['显存'],['GPU Memory','VRAM']],[['内存带宽','显存带宽'],['Memory Bandwidth']],[['带宽'],['Bandwidth']],[['算力'],['Compute']],
 [['流式多处理器'],['SM','SMs']],[['矩阵乘'],['MatMul','GEMM']],[['分组矩阵乘'],['Grouped GEMM']],[['核函数','内核'],['Kernel','kernels']],[['算子'],['Operator']],
 [['远程直接内存访问'],['RDMA']],[['锁页内存'],['Pinned Memory']],
 // KV 与注意力
 [['KV 缓存'],[],1],[['键值缓存'],['KV Cache']],[['键值'],['KV']],
 [['多头潜在注意力'],['MLA']],[['分组查询注意力'],['GQA']],[['多头注意力'],['MHA','Multi-Head Attention']],[['因果注意力'],['Causal Attention']],[['自注意力'],['Self-Attention']],
 [['注意力头'],['Attention Head','heads']],[['注意力后端'],['Attention Backend']],[['注意力'],['Attention']],
 [['在线 softmax'],['Online Softmax']],[['归一化指数函数'],['softmax']],[['分块计算'],['Tiling']],
 // 批处理与显存
 [['连续批处理'],['Continuous Batching']],[['静态批处理','静态批'],['Static Batching']],[['迭代级调度'],['Iteration-level Scheduling']],[['批处理'],['Batching']],[['批大小'],['Batch Size']],[['微批'],['Micro-batch','micro-batches']],
 [['分页注意力'],['PagedAttention']],[['块表'],['Block Table']],[['分块大小'],['Chunk Size','chunk size']],[['块大小'],['Block Size']],[['页大小'],['Page Size']],[['写时复制'],['Copy-on-Write','CoW']],[['显存碎片','碎片'],['Fragmentation']],
 [['基数树注意力'],['RadixAttention']],[['前缀缓存'],['Prefix Caching','prefix cache']],[['基数树','前缀树'],['Radix Tree']],[['前缀'],['Prefix']],[['命中率'],['Hit Rate']],[['缓存命中','命中'],['Cache Hit']],
 [['最近最少使用'],['LRU']],[['驱逐'],['Eviction','evict']],[['缓存'],['Cache']],
 [['调度器'],['Scheduler']],[['调度'],['Scheduling']],[['抢占'],['Preemption','preempt']],[['重算'],['Recomputation','recompute']],[['换出'],['Swapping','swap']],
 // 结构化输出
 [['结构化输出'],['Structured Output']],[['约束解码'],['Constrained Decoding']],[['语法约束'],['Grammar Constraint']],[['语法'],['Grammar']],
 [['有限状态机'],['FSM']],[['跳跃解码','跳跃前进'],['Jump-forward']],[['掩码'],['Mask']],
 // 加速
 [['CUDA 图'],['CUDA Graph','CUDA Graphs']],[['重叠调度'],['Overlap Scheduling']],[['即时编译'],['JIT']],
 [['量化'],['Quantization']],[['反量化'],['Dequantization']],[['校准'],['Calibration']],[['细粒度缩放'],['Fine-grained Scaling']],[['权重'],['Weights']],[['激活值','激活'],['Activations']],[['精度'],['Precision']],
 [['16 位脑浮点'],['BF16']],[['16 位浮点'],['FP16']],[['8 位浮点'],['FP8']],[['4 位浮点'],['NVFP4','FP4']],[['8 位整数'],['INT8']],[['4 位整数'],['INT4']],[['4 位权重'],['4-bit','W4','W4A16']],
 [['投机解码'],['Speculative Decoding']],[['草稿模型'],['Draft Model']],[['草稿头'],['Draft Head']],[['草稿'],['Draft']],[['目标模型'],['Target Model']],[['接受率'],['Acceptance Rate']],[['验证'],['Verify','verification']],
 [['多 token 预测'],['MTP']],
 // 并行与 MoE
 [['张量并行'],['Tensor Parallelism','TP']],[['流水线并行'],['Pipeline Parallelism','PP']],[['数据并行'],['Data Parallelism','DP']],[['专家并行'],['Expert Parallelism','EP']],
 [['流水线气泡','气泡'],['Pipeline Bubble','bubble']],[['全规约'],['All-Reduce']],[['全交换通信','全交换'],['All-to-All']],[['通信'],['Communication']],
 [['混合专家'],['MoE','Mixture of Experts']],[['路由专家'],['Routed Experts','routed expert']],[['共享专家'],['Shared Expert']],[['冗余专家'],['Redundant Experts']],[['专家负载均衡'],['EPLB']],[['负载均衡'],['Load Balancing']],[['专家'],['Expert','experts']],
 [['门控'],['Gating']],[['分发'],['Dispatch']],[['汇总'],['Combine']],[['DP 注意力','数据并行注意力'],['DP Attention']],
 [['双批重叠'],['TBO','Two-Batch Overlap','DBO']],[['单批重叠'],['Single-Batch Overlap']],
 // 集群
 [['PD 分离'],['PD Disaggregation','Prefill-Decode Disaggregation']],[['多级 KV 缓存','多级缓存','分层缓存'],['Hierarchical KV Cache','Tiered KV Cache']],[['卸载'],['Offloading','offload']],[['预取'],['Prefetch']],
 [['缓存感知路由'],['Cache-aware Routing','cache_aware']],[['路由器'],['Router']],[['路由'],['Routing']],[['一致性哈希'],['Consistent Hashing']],[['弹性伸缩','扩缩容'],['Autoscaling']],[['冷启动'],['Cold Start']],[['网关'],['Gateway']],
 // 序章、支线、路由补充
 [['多层感知机'],['MLP']],[['前向传播'],['Forward Pass','forward pass']],[['反向传播'],['Back-propagation','Backprop','backprop']],[['损失函数'],['Loss Function']],
 [['梯度下降'],['Gradient Descent']],[['梯度'],['Gradient']],[['学习率'],['Learning Rate']],[['激活函数'],['Activation Function']],[['训练'],['Training']],
 [['残差连接','残差'],['Residual','Residual Connection']],[['层归一化'],['LayerNorm','RMSNorm']],[['前馈网络'],['FFN']],[['输出层'],['LM Head','LM head']],
 [['线程束'],['Warp','warps']],[['单指令多线程'],['SIMT']],[['占用率'],['Occupancy']],[['合并访存'],['Coalescing','Memory Coalescing']],[['延迟隐藏'],['Latency Hiding']],
 [['寄存器'],['Register','Registers']],[['共享内存'],['Shared Memory']],[['二级缓存'],['L2 Cache']],[['L2 缓存'],['L2 Cache'],1],
 [['滑动窗口注意力','滑动窗口'],['SWA','Sliding Window Attention']],[['会话亲和'],['Session Affinity']],[['二选一'],['Power of Two Choices','power-of-two']],
 [['统一内存'],['Unified Memory']],[['小语言模型'],['SLM','Small Language Model']],[['边缘推理'],['Edge Inference']],[['本地推理'],['Local Inference']],
 [['控制面'],['Control Plane']],[['数据面'],['Data Plane']],[['契约测试'],['Contract Test','contract tests']],[['故障注入'],['Fault Injection']],[['基准测试'],['Benchmark','benchmarks']],
 [['征求意见稿'],['RFC','RFCs']],[['入门级议题'],['good first issue']],
 [['团队扩展系数'],['Team Scaling Factor']],[['准备期'],['Setup Period']],[['幂律'],['Power Law']],[['准入控制'],['Admission Control']],[['限流'],['Rate Limiting']],
 [['配额'],['Quota']],[['沙箱'],['Sandbox']],[['隔离区'],['Compartment']],[['容量规划'],['Capacity Planning']],[['开放式问题'],['Open-ended Problem']],
 [['模型路由'],['Model Router','Model Routing']],[['副本路由'],['Replica Routing']],[['分类器'],['Classifier']],[['阈值'],['Threshold']],[['偏好数据'],['Preference Data']],
 [['矩阵分解'],['Matrix Factorization']],[['嵌入相似度'],['Embedding Similarity']],[['外部处理器'],['External Processor','ExtProc']],[['LLM 评审'],['LLM-as-a-Judge']],
 // 补充
 [['批次'],['Batch','batch','batches']],[['N 元语法'],['n-gram','N-gram']],[['每秒万亿次浮点运算'],['TFLOPS']],[['GPU 高速互联'],['NVLink']],
 [['前 k 采样'],['top-k']],[['核采样'],['top-p']],[['静态随机存储器'],['SRAM']],[['查询向量'],['query','Query']],[['张量核心'],['Tensor Core','Tensor Cores']],
 [['反分词器'],['Detokenizer']],[['逐算子执行模式'],['eager mode','eager']],[['JSON 模式约束'],['JSON Schema']],[['多查询注意力'],['MQA']],
 [['x 个预填充 + y 个解码实例'],['xPyD']],[['PCIe 总线'],['PCIe']],[['高速网络'],['InfiniBand','IB']],[['固态硬盘'],['SSD']],
 [['集合通信库'],['NCCL']],[['性能剖析'],['Profiling','profile','profiler']],[['服务层'],['Serving']],[['推理引擎核心'],['EngineCore']],
 [['工作进程'],['Worker']],[['采样器'],['Sampler']],[['模型执行器'],['Model Runner','runner']],[['重叠'],['Overlap']],
 [['撤回'],['Retract']],[['优先级'],['Priority']],[['调度策略'],['Scheduling Policy','schedule-policy','scheduling-policy']],[['等待队列','队列'],['Queue']],
 [['后端'],['Backend']],[['算子融合','融合'],['Kernel Fusion','fused']],[['张量'],['Tensor']],[['线性层'],['Linear Layer']],
 // 2026-12-23 改版新增
 [['图编译'],['torch.compile']],[['KV 连接器','连接器'],['KV Connector','connector']],
 [['扩展巴科斯范式'],['EBNF']],[['字节对编码'],['BPE']],[['低秩适配'],['LoRA']],[['先来先服务'],['FCFS']],[['少样本'],['Few-shot']],
 [['每秒词元数'],['TPS']],[['全局解释器锁'],['GIL']],[['水平自动伸缩'],['HPA']],
 [['虚拟 token 计数器'],['VTC']],[['算子融合'],['Kernel Fusion']],[['接受长度'],['Accept Length']],
 [['提示词查找'],['Prompt Lookup']],[['推理解析器'],['Reasoning Parser']],[['语义路由'],['Semantic Routing']]
];
const items=[];
T.forEach(([zh,en,both],i)=>{zh.forEach(s=>items.push({s,i,l:both?'b':'z'}));(en||[]).forEach(s=>items.push({s,i,l:'e',acr:/[A-Z].*[A-Z0-9]|^[A-Z0-9-]+$/.test(s)&&!/[a-z]{2}/.test(s)}))});
items.sort((a,b)=>b.s.length-a.s.length);
const MAP=new Map();items.forEach(it=>{const k=it.s.replace(/\s+/g,' ').toLowerCase();if(!MAP.has(k))MAP.set(k,it)});
const eR=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/ /g,'\\s*');
const RE=new RegExp(items.map(it=>/[A-Za-z]/.test(it.s[0])&&/[A-Za-z0-9]$/.test(it.s)?`(?<![A-Za-z0-9_])${eR(it.s)}(?![A-Za-z_]|\\.[a-z]${it.acr?'':'|[0-9]'})`:eR(it.s)).join('|'),'gi');
const ZH=i=>T[i][0][0],EN=i=>T[i][1][0];
const SKIP=new Set(['CODE','PRE','SCRIPT','STYLE','TEXTAREA','INPUT','SVG','svg','SELECT']);
const BLOCK=new Set(['P','LI','TD','TH','H1','H2','H3','H4','H5','H6','BUTTON','LABEL','OPTION','DIV','SECTION','ASIDE','HEADER','NAV','MAIN','FOOTER','DT','DD','DL','UL','OL','TABLE','TBODY','THEAD','TR','ARTICLE','SUMMARY','DETAILS','FIGCAPTION']);
function texts(el,out){for(const n of el.childNodes){if(n.nodeType===3)out.push(n);else if(n.nodeType===1){const t=n.tagName.toUpperCase();if(SKIP.has(t)||BLOCK.has(t)||(n.classList&&(n.classList.contains('nobi')||n.classList.contains('cmd'))))continue;texts(n,out)}}return out}
function unitLike(full,m){return /(^|[^A-Za-z0-9])\d[\d,.]*\s*[KMk]?\s*$/.test(full.slice(Math.max(0,m.p-12),m.p))||full[m.p+m.len]==='/'||inOpenParen(full.slice(Math.max(0,m.p-40),m.p))}
function inOpenParen(w){const c=r=>(w.match(r)||[]).length;return c(/（/g)>c(/）/g)||c(/\(/g)>c(/\)/g)}
function annotated(full,z,i){const rest=full.slice(z.p+z.len,z.p+z.len+60),m=rest.match(/^\s*[（(]([^）)]*)/);if(!m)return false;const c=m[1].toLowerCase();return T[i][1].some(e=>c.includes(e.toLowerCase()))}
function inParen(full,z){return /^\s*[（(]/.test(full.slice(z.p+z.len,z.p+z.len+4))}
function proc(el){
 if(el.closest&&el.closest('.nobi,.cmd,code,pre'))return;
 const ns=texts(el,[]);if(!ns.length)return;
 let full='';const offs=[];ns.forEach(n=>{offs.push(full.length);full+=n.data});
 if(!/[\u4e00-\u9fffA-Za-z]/.test(full))return;
 const hits={};RE.lastIndex=0;let m;
 while((m=RE.exec(full))){if(!m[0]){RE.lastIndex++;continue}const it=MAP.get(m[0].replace(/\s+/g,' ').toLowerCase());if(!it)continue;
  if(it.acr&&m[0]!==it.s)continue;
  const h=hits[it.i]||(hits[it.i]={z:[],e:[],b:0});if(it.l==='b')h.b=1;else h[it.l].push({p:m.index,len:m[0].length})}
 const ed=[];
 for(const i in hits){const h=hits[i];if(h.b||(h.z.length&&h.e.length)||!T[i][1].length)continue;
  if(h.z.length){const z=h.z.find(x=>!annotated(full,x,i));if(!z)continue;if(inParen(full,z)){const q=full.slice(z.p+z.len).search(/[（(]/);ed.push({p:z.p+z.len+q+1,s:`${EN(i)}；`,end:1})}else ed.push({p:z.p+z.len,s:`（${EN(i)}）`,end:1})}
  else{const e=h.e.find(x=>!unitLike(full,x));if(!e)continue;ed.push({p:e.p+e.len,s:'）',end:1},{p:e.p,s:ZH(i)+'（',end:0})}}
 ed.sort((a,b)=>b.p-a.p||a.end-b.end);
 for(const x of ed){let k=0;for(let j=0;j<ns.length;j++){if(x.end?offs[j]<x.p:offs[j]<=x.p)k=j}
  const n=ns[k],q=x.p-offs[k];n.data=n.data.slice(0,q)+x.s+n.data.slice(q)}
}
function svgLegend(svg){
 if(svg.closest('.nobi,#map')||(svg.parentNode&&svg.parentNode.closest&&svg.parentNode.closest('svg')))return;
 let full='';svg.querySelectorAll('text').forEach(t=>{full+=t.textContent+'\n'});
 const seen=[];RE.lastIndex=0;let m;
 while((m=RE.exec(full))){if(!m[0]){RE.lastIndex++;continue}const it=MAP.get(m[0].replace(/\s+/g,' ').toLowerCase());if(!it||(it.acr&&m[0]!==it.s))continue;
  if(T[it.i][1].length&&!seen.includes(it.i))seen.push(it.i)}
 let lg=svg.nextElementSibling;if(!(lg&&lg.classList&&lg.classList.contains('bi-lg')))lg=null;
 if(!seen.length){if(lg)lg.remove();return}
 const html='<b>图中术语</b>'+seen.map(i=>`<span>${ZH(i)} <i>${EN(i)}</i></span>`).join('');
 if(!lg){lg=document.createElement('div');lg.className='bi-lg nobi';svg.after(lg)}
 if(lg.innerHTML!==html)lg.innerHTML=html}
function apply(root){if(!root)return;const list=[];
 if(root.nodeType===1){const sv=root.closest&&root.closest('svg');if(sv)svgLegend(sv);else{if(root.tagName.toLowerCase()==='svg')svgLegend(root);root.querySelectorAll('svg').forEach(svgLegend)}}if(root.nodeType===1){if(BLOCK.has(root.tagName.toUpperCase()))list.push(root);root.querySelectorAll([...BLOCK].join(',').toLowerCase()).forEach(e=>list.push(e))}list.forEach(proc)}
let obs=null;
function blockOf(n){let e=n.nodeType===1?n:n.parentNode;while(e&&e.nodeType===1&&!BLOCK.has(e.tagName.toUpperCase()))e=e.parentNode;return e&&e.nodeType===1?e:null}
function watch(root){if(!window.MutationObserver||obs)return;
 obs=new window.MutationObserver(recs=>{obs.disconnect();const set=new Set();
  recs.forEach(r=>{if(r.type==='characterData'){const b=blockOf(r.target);b&&set.add(b)}else r.addedNodes.forEach(n=>{if(n.nodeType===1){set.add(n)}else{const b=blockOf(n);b&&set.add(b)}})});
  set.forEach(n=>{if(n.isConnected)apply(n)});
  obs.observe(root,{subtree:true,childList:true,characterData:true})});
 obs.observe(root,{subtree:true,childList:true,characterData:true})}
window.BI={apply,watch,proc,T,RE,MAP,BLOCK,SKIP,texts,unitLike,annotated};
})();
