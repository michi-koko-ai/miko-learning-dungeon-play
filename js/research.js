// [floor, theme, short title, earlier design, mechanism, limitation/test, year, kind, URL, research note]
window.RESEARCH=(()=>{
 const e=window.EPISODES;
 const base=[
 [0,'子词分词','整词词表','学习子词合并','比较同一段罕见名字的切分和还原。词元更少也要检查表达效果。','ACL 论文'],
 [0,'Transformer','逐步传递状态','并行聚合上下文','固定层数和宽度，增大序列长度，数一数可见位置对。','NeurIPS 论文'],
 [2,'SARATHI','长提示独占计算','分块并穿插解码','测首词元和其他请求的间隔，避免只优化一个。','预印本'],
 [1,'屋顶线模型','只看峰值算力','同时考虑搬运','用字节数除以带宽，再和算量下界比较。','技术报告'],
 [1,'分页注意力','预留连续显存','逻辑块映射到物理块','记录空槽与块表成本，分页仍可能有尾块碎片。','SOSP 论文'],
 [2,'利特尔法则','只数到店请求','连接流量、在途量、时长','只用于稳定长期平均，同一个系统边界内核算。','期刊论文'],
 [2,'Orca','整批等待','每轮重新调度','让一长一短同批，比较空转和尾部等待。','OSDI 论文'],
 [1,'RadixAttention','重复计算共享开头','沿基数树复用前缀','改动开头一个编号再测命中率。','工程文章'],
 [1,'AWQ','统一压缩权重','利用激活信息校准','比较同一组题上的质量、权重占用和速度。','MLSys 论文'],
 [0,'投机解码','逐词元前向计算','草稿后并行核验','计入起草成本，对比每秒确认多少词元。','ICML 论文'],
 [1,'CUDA Graphs','逐个发射内核','捕获依赖图并重放','先预热，比较启动间隙和端到端时间。','工程文章'],
 [0,'DeepSeek-V3','每步运行全部稠密层','部分专家按需激活','比较激活参数与总参数，还要算通信和驻留显存。','技术报告'],
 [2,'DistServe','读与写争一张卡','独立分配两组资源','把缓存交接算进来，测达标吞吐量。','OSDI 论文'],
 [2,'Preble','平均分派请求','结合前缀与负载路由','把缓存最热的机器压满，检查何时改派。','预印本'],
 [2,'MLPerf · Llama 2','只看峰值词元速率','按服务场景测量','看质量门槛、首词元和续写时延能否一起满足。','基准说明']
 ];
 const items=base.map(([theme,title,from,to,test,kind],i)=>({f:i+1,year:+e[i].year,title,theme,from,to,test,kind,source:e[i].source,why:e[i].history,paper:e[i].event}));
 const add=(f,year,theme,title,from,to,why,test,kind,url,paper=title)=>{
  const source=url.startsWith('https')?url:'https://arxiv.org/abs/'+url;
  items.push({f,year,theme,title,from,to,why,test,kind,source,paper})
 };
 add(5,2019,1,'多查询注意力 · MQA','各头独立存 K、V','多个查询头共享一组','增量解码反复读历史。共享键和值可大幅减少需要搬运的缓存，查询头仍然不同。','固定查询头数，对比缓存大小与任务质量。','预印本','1911.02150','Fast Transformer Decoding · One Write-Head is All You Need');
 add(1,2020,0,'GPT-3','为每个任务更新权重','把示例写进上下文','少样本学习（Few-shot Learning）让模型在提示词中看到任务示范，再续写新样本的答案。这会增加输入长度。','同一份测试集分别给零个和三个示例，记录准确率及输入成本。','论文','2005.14165','Language Models are Few-Shot Learners');
 add(2,2021,0,'旋转位置编码 · RoPE','向嵌入加入位置信息','旋转查询和键','旋转角度随位置变化。比较两个向量时，它们的相对角度会进入点积。','保持两词间距，整体平移位置，检查这一对旋转带来的相对角度。','预印本','2104.09864','RoFormer');
 add(11,2022,1,'FlashAttention','中间矩阵反复写显存','分块与在线归一化','把注意力分块放进更快的片上存储，边遍历边维护行最大值、归一化分母与加权和，无需把整张分数表写回高带宽显存。','对比结果误差、显存读写和耗时，区别于跳过部分键的稀疏注意力。','NeurIPS 论文','2205.14135');
 add(5,2023,1,'分组查询注意力 · GQA','所有查询只共用一组','分组共享键值','在单组共享与完全独立之间选择组数，在缓存成本和模型能力之间找平衡。','32 个查询头改成 8 个键值头，核对每词元的缓存。','EMNLP 论文','2305.13245','GQA');
 add(11,2023,1,'FlashAttention-2','只减少显存搬运','进一步拆分线程工作','分块后仍可能有执行单元闲置。重新分配线程块和线程束的工作，减少不必要的非矩阵运算。','固定设备，分别测长序列和小批量。','预印本','2307.08691');
 add(3,2024,2,'Sarathi-Serve','先读完再继续写','按预算混排两阶段','把长提示切成接近等大的块，让正在解码的请求持续获得计算机会。块太小也会引入更多轮次。','固定输出长度，比较不同块大小的首词元与词元间隔。','OSDI 论文','https://www.usenix.org/conference/osdi24/presentation/agrawal');
 add(11,2024,1,'FlashAttention-3','同步等待计算和搬运','让不同操作交叠','针对 Hopper 架构，让不同线程束分工，尝试让矩阵乘、数据搬运与 Softmax 同时推进。','注明 GPU 代际、数据类型和序列长度后再比较。','预印本','2407.08608');
 add(13,2025,2,'Mooncake','读写拆分再逐次交接','跨机器管理缓存','把已有键值作为调度依据，利用主机内存、固态盘和网络做多级存放。2024 年已有预印本，这里按 FAST 会议版归档。','比较从远端读取与本地重算，记录首词元和高峰期达标请求数。','FAST 论文','https://www.usenix.org/conference/fast25/presentation/qin');
 add(11,2025,1,'FlashInfer','为固定形状写内核','组合注意力内核','用块稀疏格式表示多样的缓存布局，组合不同计算模板，再根据请求长度平衡工作。','混合长短请求，分析内核利用率及端到端时延。','MLSys 论文','2501.01005','FlashInfer · Efficient and Customizable Attention Engine for LLM Inference Serving');
 add(10,2025,0,'EAGLE-3','预测中间特征','融合多层特征猜词','草稿模型利用目标模型不同层的信息，转向直接预测词元。目标模型仍负责核验。','对代码与对话分别报告接受长度、起草开销和实际速度。','3 月预印本','2503.01840','EAGLE-3 · Scaling up Inference Acceleration of Large Language Models via Training-Time Test');
 add(9,2025,1,'TurboQuant','直接压缩原始坐标','先旋转再量化','先用随机旋转改变坐标分布，再以低位表示向量。论文同时考虑均方误差与内积失真，二者对注意力的影响不同。','对照 2025 年预印本与 2026 年 Google Research 的介绍。分别测缓存体积、注意力分数误差与长文任务正确率。','4 月预印本','2504.19874','TurboQuant · Online Vector Quantization with Near-optimal Distortion Rate');
 add(11,2026,1,'FlashAttention-4','沿用 Hopper 流水线','针对 Blackwell 重新分工','矩阵运算增长得比指数计算和共享内存带宽更快。作者调整流水线，并减少不必要的 Softmax 重缩放。','固定芯片、精度与形状，用同一基线测内核和首词元延迟。再加上排队时间，观察端到端收益怎样变化。','3 月 5 日预印本','2603.05451','FlashAttention-4 · Algorithm and Kernel Pipelining Co-Design for Asymmetric Hardware Scaling');
 add(10,2026,2,'SPEED-Bench','只测合成短输入','跨任务和并发测草稿','语言和任务会改变草稿的接受率。这个评测同时覆盖内容多样性与吞吐负载，检查在不同并发下最合适的草稿长度。','先固定草稿长度，分别测低并发与高并发。再按语言和任务分组，看看同一个长度还能不能排第一。','ICML 论文','https://proceedings.mlr.press/v306/abramovich26a.html','SPEED-Bench · A Unified and Diverse Benchmark for Speculative Decoding');
 add(15,2026,2,'MLPerf Inference v6.1','固定单步生成假设','在指定测试支持投机解码','MLCommons 说明，有两项基准的交互场景支持投机解码。一次核验可以确认多枚词元。两次送达之间可能仍要久等，平均速度与到达节奏要分开报告。','对照测试版本、任务、场景和质量门槛，跨代成绩不能直接归因于某项软件优化。','9 月基准说明','https://mlcommons.org/2026/09/mlperf-inference-v6.1-results/');
 add(5,2025,0,'DeepSeek-V3.2 · DSA','每层读取所有历史','挑选相关的键值','稀疏注意力（Sparse Attention）先筛候选位置，再对入选内容做注意力。长上下文里可以减少计算，也引入了筛选开销和漏选风险。','固定输入长度，改变入选位置数，对照全量注意力，记录筛选时间和远距离信息找回率。','技术报告','2512.02556','DeepSeek-V3.2 · Pushing the Frontier of Open Large Language Models');
 add(2,2026,0,'DeepSeek-V4 · 混合注意力','对原始历史做筛选','近处保留，远处压缩','NVIDIA 图 1 中，三类层都看最近 128 枚原始词元。滑动窗口（SWA）只看近处。压缩稀疏注意力（CSA）还会从每 4 枚压成一条的记录里挑选。高压缩注意力（HCA）额外读取每 128 枚压成一条的全部已完成记录。','用不同长度的检索任务，分别看压缩和筛选的耗时、缓存字节、远处细节能否找回。','工程文章','https://nvidia.github.io/TensorRT-LLM/blogs/tech_blog/blog26_DeepSeek_V4_on_NVIDIA_Blackwell_Model_Specific_and_Agentic_Workload_Optimizations_in_TensorRT-LLM.html','NVIDIA · DeepSeek-V4 on Blackwell，图 1');
 add(10,2026,0,'DFlash','草稿也要逐枚生成','并行起草一整块','块扩散（Block Diffusion）草稿模型读取目标模型的上下文特征，一次前向提出多枚候选，再由目标模型核验。省去部分串行起草步骤，代价是多猜的部分可能被丢弃。','固定目标模型和任务，对比逐枚与并行起草。计入起草和核验时间，除以最终确认的词元总数。把并发翻倍，还能省多少？','ICML 论文','https://proceedings.mlr.press/v306/chen26bv.html','DFlash · Block Diffusion for Flash Speculative Decoding');

 add(5,2026,1,'DemandKV','整段缓存搬回显卡','主机保留全量，按需取页','多轮对话的缓存可能超过显存。作者训练路由器选择部分位置，保留显卡热页并从主机取回缺页。稀疏读取改变了计算，任务质量需单独验证。','原文用 4 张 H200。保持同样的多轮任务，分别比较全量注意力和按需读取。五项的平均准确率相近，会不会掩盖其中一项的下降？','12 月 21 日预印本','2612.35756','DemandKV · Learned Sparse Attention with Tiered KV Caching for LLM Serving');
 add(2,2014,0,'翻译对齐 · Attention','整句挤入一个向量','每步回看相关位置','在循环网络翻译中，解码器为每个输出位置重新给源句各处打分，再读出加权上下文。这里是跨序列对齐，还没有 Transformer 的多头自注意力。','按源句长度分组，比较有无对齐机制时的翻译质量。','预印本','1409.0473','Bahdanau 等 · Neural Machine Translation by Jointly Learning to Align and Translate');
 add(2,2018,0,'BERT','只能读左边的词','双向利用上下文','理解句中缺失的词可以利用右侧线索。BERT 预训练时遮住部分输入，让编码器同时读取两侧，生成下一个词却不能偷看目标。','在注意力房间切换因果和双向，观察第二行能否读到第三列。','预印本','1810.04805','BERT · Pre-training of Deep Bidirectional Transformers');
 add(12,2019,1,'Megatron-LM','一层权重放不下','分割矩阵并行计算','这项训练工作把 Transformer 层内的矩阵按行或列分给多张卡。类似的张量并行也能用在推理，卡间的归并成为新开销。','固定输入长度与批量，分开记录矩阵计算、跨卡通信、首词元和解码时间。','预印本','1909.08053');
 add(12,2022,2,'DeepSpeed Inference','模型太大或延迟过高','并行执行与内存分层','同一套部署要面对两种问题。能放进多张显卡时，优化算子和并行方式。容量仍不够时，可以让主机内存等分担存储，但需考虑搬运。','固定总硬件成本，分别测单请求延迟和饱和吞吐，记录模型驻留位置。','预印本','2207.00032');
 add(9,2022,1,'GPTQ','直接逐项舍入','利用校准样本补偿误差','训练后量化会改变层的输出。GPTQ 在部分权重舍入后，用近似二阶信息调整尚未量化的权重，降低重构误差。','固定校准集与位宽，和直接舍入比较层输出误差、整体验证集表现和实际速度。','预印本','2210.17323');
 add(5,2024,0,'DeepSeek-V2 · MLA','逐头保存完整键值','缓存低维联合表示','多头潜在注意力（Multi-head Latent Attention）把键值信息联合压缩，单独处理旋转位置相关的部分。这是改变模型架构，不能把原模型的缓存直接截短。','固定序列长度，算每层每词元字节数，再在相同任务上比较质量和生成速度。','技术报告','2405.04434');

 return items.sort((a,b)=>a.year-b.year)
})();
