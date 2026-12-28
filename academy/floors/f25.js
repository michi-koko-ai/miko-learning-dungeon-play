/* F25 源码通读 */
(function(){
window.DG.floors.f25=function(root,DG){
const MAP=[
 ['调度与连续批处理（F7、F11）','vllm/v1/core/sched/scheduler.py','python/sglang/srt/managers/scheduler.py 和 schedule_policy.py'],
 ['分页 KV 与块管理（F8）','vllm/v1/core/kv_cache_manager.py、block_pool.py','python/sglang/srt/mem_cache/memory_pool.py'],
 ['前缀缓存（F10）','vllm/v1/core/kv_cache_utils.py（块哈希）','python/sglang/srt/mem_cache/radix_cache.py'],
 ['分块预填充（F9）','scheduler.py 里的 token 预算','schedule_policy.py 的 PrefillAdder'],
 ['结构化输出（F12）','vllm/v1/structured_output/','python/sglang/srt/constrained/'],
 ['注意力后端（F14）','vllm/v1/attention/backends/','python/sglang/srt/layers/attention/'],
 ['CUDA Graph（F15）','vllm/v1/worker/gpu_model_runner.py 的 capture_model','python/sglang/srt/model_executor/cuda_graph_runner.py'],
 ['量化（F16）','vllm/model_executor/layers/quantization/','python/sglang/srt/layers/quantization/'],
 ['投机解码（F17）','vllm/v1/spec_decode/','python/sglang/srt/speculative/'],
 ['MoE kernel（F19）','vllm/model_executor/layers/fused_moe/','python/sglang/srt/layers/moe/'],
 ['PD 分离（F21）','vllm/distributed/kv_transfer/','python/sglang/srt/disaggregation/'],
 ['多级 KV（F22）','KV connector 与 LMCache 集成、kv_offload 相关目录','python/sglang/srt/mem_cache/hiradix_cache.py'],
 ['路由（F23）','不在引擎内（production-stack、llm-d）','sgl-router（仓库里的独立 Rust 项目）']];
const TRACE=[
 {t:'1. HTTP 入口',v:'vllm/entrypoints/openai/api_server.py → serving_chat.py：OpenAI 兼容接口，套聊天模板',s:'srt/entrypoints/http_server.py → OpenAI 兼容的 serving 层'},
 {t:'2. 分词并送进引擎',v:'v1/engine/async_llm.py 的 AsyncLLM.generate()；输入处理器把文本变成 EngineCoreRequest',s:'srt/managers/tokenizer_manager.py：分词后打包成请求，经 ZMQ 发给调度进程'},
 {t:'3. 跨进程',v:'v1/engine/core_client.py 经 ZMQ 发给另一个进程里的 EngineCore',s:'调度器跑在独立进程里，每个 TP rank 一个'},
 {t:'4. 主循环',v:'v1/engine/core.py 的 step()：schedule() → execute_model() → update_from_output()，一直循环',s:'srt/managers/scheduler.py 的 event loop（普通版和 overlap 版）：收请求 → 选下一批 → 运行 → 处理结果'},
 {t:'5. 选这一批跑谁',v:'v1/core/sched/scheduler.py：在 token 预算内先排 running，再收 waiting；显存不够就抢占（F11）',s:'schedule_policy.py：PrefillAdder 按预算加 prefill，可按最长前缀匹配排序；显存不够就 retract'},
 {t:'6. 给 KV 找地方',v:'v1/core/kv_cache_manager.py：查前缀命中的块，再 allocate_slots 分配新块',s:'mem_cache/radix_cache.py 的 match_prefix；memory_pool.py 分配 token 槽位（页大小默认 1）'},
 {t:'7. 准备输入、跑模型',v:'v1/worker/gpu_model_runner.py：拼输入张量、块表，能用 CUDA Graph 就重放',s:'schedule_batch.py 把 ScheduleBatch 变成 ForwardBatch；model_executor/model_runner.py 跑 forward，cuda_graph_runner.py 负责重放'},
 {t:'8. 注意力',v:'v1/attention/backends/ 下按平台和模型选 FlashAttention、FlashInfer、FlashMLA 等',s:'srt/layers/attention/ 下的 flashinfer_backend.py、triton、FA3、FlashMLA 等'},
 {t:'9. 采样',v:'v1/sample/sampler.py；结构化输出的掩码来自 v1/structured_output/',s:'srt/layers/sampler.py；语法掩码来自 constrained/ 下的后端'},
 {t:'10. 吐回给用户',v:'v1/engine/output_processor.py：增量反分词，按请求推回 AsyncLLM 的流',s:'srt/managers/detokenizer_manager.py（独立进程）反分词，再交回 tokenizer_manager 流式返回'}];
const HUNT=[
 {q:'你想改「显存不够时先踢掉谁」的规则。',opts:{v:['v1/core/sched/scheduler.py','v1/sample/sampler.py','entrypoints/openai/api_server.py'],s:['managers/scheduler.py 与 schedule_batch.py 的 retract','layers/sampler.py','managers/detokenizer_manager.py']},a:[0,0]},
 {q:'前缀命中率很低，你想看缓存是怎么匹配的。',opts:{v:['v1/worker/gpu_model_runner.py','v1/core/kv_cache_manager.py 和 kv_cache_utils.py','v1/spec_decode/'],s:['mem_cache/radix_cache.py','layers/attention/flashinfer_backend.py','speculative/']},a:[1,0]},
 {q:'decode 时 GPU 空闲很多，你怀疑 CUDA Graph 没生效。',opts:{v:['v1/structured_output/','v1/worker/gpu_model_runner.py','v1/engine/output_processor.py'],s:['managers/tokenizer_manager.py','constrained/','model_executor/cuda_graph_runner.py']},a:[1,2]},
 {q:'你要给内部的新模型结构加一个注意力变体。',opts:{v:['v1/attention/backends/','v1/core/sched/','entrypoints/'],s:['mem_cache/','layers/attention/','disaggregation/']},a:[0,1]}];
DG.page(root,{id:'f25',
enc:{title:'所有概念，落到哪个文件',
 lead:'前 24 层讲的每个概念，在两个引擎里都对应具体的代码。选一个概念，看它在两边的位置。路径以 2025 年底的主干为准，两个项目都在快速重构，文件可能移动或改名，找不到时用仓库搜索类名。',
 html:`<div class="card"><label class="small mute" for="cpk">选一个概念</label><select id="cpk" class="btn" style="display:block;margin:8px 0 12px">${MAP.map((m,i)=>`<option value="${i}">${DG.esc(m[0])}</option>`).join('')}</select><div id="cpo"></div></div>`,
 init(sec,DG){const sel=sec.querySelector('#cpk'),o=sec.querySelector('#cpo');const p=()=>{const m=MAP[+sel.value||0];o.innerHTML=`<div class="g2"><div><p class="small mute">vLLM</p><p><code>${DG.esc(m[1])}</code></p></div><div><p class="small mute">SGLang</p><p><code>${DG.esc(m[2])}</code></p></div></div>`};sel.addEventListener('change',p);p();}},
why:{title:'两个引擎的进程结构',
 lead:'先看大的骨架，再读文件。两家都把「接请求、分词」和「调度、跑模型」放在不同进程里，用 ZMQ 通信，这样 Python 的分词和网络处理不会挡住 GPU。区别在于拆法。',
 html:`<div class="card"><div class="seg" id="ak"></div><div id="ad"></div></div>`,
 init(sec,DG){const box=(x,y,w,t,s,c)=>`<rect x="${x}" y="${y}" width="${w}" height="56" rx="10" fill="var(--tint)" stroke="${c}"/><text x="${x+w/2}" y="${y+24}" font-size="13" text-anchor="middle">${t}</text><text x="${x+w/2}" y="${y+43}" font-size="11" text-anchor="middle" fill="var(--muted)">${s}</text>`;
  const D={
   v:`<svg class="diag" viewBox="0 0 640 200" role="img" aria-label="vLLM V1 进程结构">${box(10,20,190,'API 服务进程','FastAPI、AsyncLLM','var(--c4)')}${box(10,110,190,'（同一进程内）','输入处理、OutputProcessor 反分词','var(--c4)')}${box(250,60,170,'EngineCore 进程','调度器 + KV 管理器，busy loop','var(--warn)')}${box(470,20,160,'Worker 0','GPUModelRunner','var(--c1)')}${box(470,110,160,'Worker 1…','每张卡一个进程','var(--c1)')}<path d="M200 70 L250 85 M200 140 L250 105 M420 80 L470 50 M420 100 L470 140" stroke="var(--muted)" stroke-width="2" fill="none"/><text x="225" y="196" font-size="12" fill="var(--muted)">ZMQ</text><text x="440" y="196" font-size="12" fill="var(--muted)">共享内存消息队列 / RPC</text></svg><p>调度集中在一个 EngineCore 里，它指挥多个 worker 进程。设计重点是把 CPU 上的事（分词、反分词、组装输出）全部挪出主循环。</p>`,
   s:`<svg class="diag" viewBox="0 0 640 200" role="img" aria-label="SGLang 进程结构">${box(10,20,190,'主进程','HTTP 服务 + TokenizerManager','var(--c4)')}${box(250,20,180,'Scheduler 进程 × TP','每个 rank 一个，内含 ModelRunner','var(--warn)')}${box(250,110,180,'DetokenizerManager','独立进程，反分词','var(--line2)')}${box(480,60,150,'GPU','每个调度进程直接驱动','var(--c1)')}<path d="M200 48 L250 48 M340 76 L340 110 M250 140 L200 70 M430 48 L480 80" stroke="var(--muted)" stroke-width="2" fill="none"/><text x="205" y="40" font-size="12" fill="var(--muted)">ZMQ</text></svg><p>每个 TP rank 都有自己的调度进程，模型直接在里面跑；反分词单独一个进程。overlap 调度器让 CPU 准备下一批时 GPU 还在算这一批（F15）。</p>`};
  const p=k=>sec.querySelector('#ad').innerHTML=D[k];DG.seg(sec.querySelector('#ak'),[['v','vLLM V1'],['s','SGLang']],'v',p);p('v');}},
fix:{title:'跟着一个请求走一遍，再来一次源码寻宝',
 lead:'先用步进器看一个请求在两个引擎里依次经过哪些文件，再做下面的寻宝：每个任务在两边各选一个该先打开的文件。',
 html:`<div class="card" id="trace"></div><div class="card" id="hunt"></div><div id="hGoal"></div>`,
 init(sec,DG){DG.stepper(sec.querySelector('#trace'),TRACE.map(x=>({t:x.t,x})),(i,s)=>`<h3>${s.t}</h3><div class="g2"><div><p class="small mute">vLLM</p><p>${s.x.v}</p></div><div><p class="small mute">SGLang</p><p>${s.x.s}</p></div></div>`);
  const goal=DG.goal(sec.querySelector('#hGoal'),'f25','四个寻宝任务，两边都选对。');
  const pick=HUNT.map(()=>[-1,-1]),h=sec.querySelector('#hunt');
  function draw(){h.innerHTML='<h3>源码寻宝</h3>'+HUNT.map((x,i)=>`<div style="margin:14px 0"><p><b>任务 ${i+1}</b>：${x.q}</p><div class="g2">${['v','s'].map((e,j)=>`<div><p class="small mute">${e==='v'?'vLLM':'SGLang'}</p>${x.opts[e].map((o,k)=>`<button type="button" class="btn${pick[i][j]===k?(k===x.a[j]?' primary':' danger'):''}" data-i="${i}" data-j="${j}" data-k="${k}" style="display:block;margin:4px 0;text-align:left"><code>${DG.esc(o)}</code>${pick[i][j]===k?(k===x.a[j]?' ✅':' ❌'):''}</button>`).join('')}</div>`).join('')}</div></div>`).join('');
   h.querySelectorAll('button[data-i]').forEach(b=>b.addEventListener('click',()=>{pick[+b.dataset.i][+b.dataset.j]=+b.dataset.k;draw();if(HUNT.every((x,i)=>pick[i][0]===x.a[0]&&pick[i][1]===x.a[1]))goal.hit()}))}
  draw();}},
city:{title:'两家的代码风格和读码工具',
 lead:'vLLM 是更大的社区项目，抽象层多，支持的硬件和模型最广，V1 重写后核心路径清晰了很多。SGLang 的核心代码更紧凑，调度器一个文件能看到大部分逻辑，很多新优化（RadixAttention、overlap 调度、DP 注意力）都先在这里出现。',
 rows:[
  ['先读的文档','仓库 docs 下的设计文档（V1 架构、调度、前缀缓存）','docs 下的后端说明和高级特性文档'],
  ['打开调试日志','<code>VLLM_LOGGING_LEVEL=DEBUG</code>','<code>--log-level debug</code>'],
  ['性能剖析','设置 <code>VLLM_TORCH_PROFILER_DIR</code> 后调用 profile 接口','设置 <code>SGLANG_TORCH_PROFILER_DIR</code>，调用 <code>/start_profile</code> 和 <code>/stop_profile</code>'],
  ['看 CPU 在忙什么','<code>py-spy dump</code> 或 <code>py-spy record</code> 对准 EngineCore 进程','同样用 py-spy，对准调度进程'],
  ['最小可读入口','<code>LLM</code> 离线接口，单进程模式便于打断点','<code>sglang.Engine</code> 离线接口']
 ],head:['','vLLM','SGLang'],
 note:'读源码的好办法：挑一个你关心的指标（比如 TTFT），在请求经过的每一步打时间戳，看时间花在哪。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'为什么两个引擎都把分词和调度放在不同进程？',opts:['为了安全','Python 有 GIL，分词、反分词和网络处理会挡住调度和 GPU 下发；分到别的进程就不会','为了省显存','为了支持多模型'],a:1,why:'这和 F15 讲的 CPU 开销是同一个问题。',hint:'第 2 幕。'},
  {q:'vLLM V1 里，一次 step 做的三件事是？',opts:['分词、推理、反分词','schedule、execute_model、update_from_output','加载、编译、运行','收请求、发请求、关连接'],a:1,why:'EngineCore 的主循环就是这三步。',hint:'第 3 幕第 4 步。'},
  {q:'在 SGLang 里想调查前缀命中，最该先看哪个文件？',opts:['http_server.py','mem_cache/radix_cache.py','detokenizer_manager.py','sampler.py'],a:1,why:'match_prefix、insert 和 evict 都在这里。',hint:'第 1 幕的对照表。'},
  {q:'你照着这一层的路径去找，发现文件不存在了。最好的做法？',opts:['认为功能被删了','在仓库里搜关键类名或函数名（如 Scheduler、match_prefix），并看最近的提交记录','换一个引擎','回退到旧版本'],a:1,why:'两个项目都在快速重构，概念比路径稳定。',hint:'第 1 幕的提醒。'}
 ],
 lab:{p:'用离线接口在单进程里跑一个请求，在调度器里打断点，看一个 batch 是怎么组出来的。',
  v:'git clone https://github.com/vllm-project/vllm && cd vllm\n# 先按当前版本的源码安装说明完成安装，再运行下行\nVLLM_ENABLE_V1_MULTIPROCESSING=0 python -c "from vllm import LLM; LLM(\'Qwen/Qwen2.5-0.5B-Instruct\').generate(\'hello\')"\n# 在 vllm/v1/core/sched/scheduler.py 的 schedule() 里打断点',
  s:'git clone https://github.com/sgl-project/sglang && cd sglang\n# 先按当前版本的源码安装说明完成安装，再运行下行\npython -c "import sglang as sgl; e=sgl.Engine(model_path=\'Qwen/Qwen2.5-0.5B-Instruct\'); print(e.generate(\'hello\'))"\n# 调度在子进程里，断点用 remote-pdb，或读 scheduler.py 的 get_next_batch_to_run',
  note:'克隆只下载源码。运行前请按对应版本的安装说明准备依赖和本地扩展，记录提交号。没有 GPU 也可只跟踪源码中的函数调用。'}}
});
};
})();
