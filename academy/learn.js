/* 每层的推荐课程、视频和资料（2026-12-23 整理；链接都核对过出处）。
   k：类型（课程 / 视频 / 文章 / 文档 / 论文 / 代码），n：标题，s：出处，u：链接，d：时长或篇幅，w：为什么推荐。
   学完的标记按链接记，同一个链接在几层出现，标一次就都算学完。 */
(function(){
const V=(n,s,u,d,w)=>({k:'视频',n,s,u,d,w}),C=(n,s,u,d,w)=>({k:'课程',n,s,u,d,w}),A=(n,s,u,d,w)=>({k:'文章',n,s,u,d,w}),
 D=(n,s,u,d,w)=>({k:'文档',n,s,u,d,w}),P=(n,s,u,d,w)=>({k:'论文',n,s,u,d,w}),G=(n,s,u,d,w)=>({k:'代码',n,s,u,d,w});
const CS336_10=C('CS336 第 10 讲：Inference','Stanford CS336（Percy Liang）','https://cs336.stanford.edu/spring2025-lectures/?trace=var/traces/lecture_10.json','一讲','斯坦福从零构建大模型课程的推理专讲：算术强度、KV、批处理、投机解码一次讲透。');
const EML_DEP=V('EfficientML.ai 第 13 讲：Efficient LLM Deployment','MIT 6.5940（Song Han）','https://youtu.be/sTz2tXG1T0c','约 80 分钟','MIT 高效机器学习课的大模型部署专讲，量化、KV 和推理引擎都覆盖。');
const ANATOMY=A('Inside vLLM: Anatomy of a High-Throughput LLM Inference System','vLLM 官方博客','https://vllm.ai/blog/anatomy-of-vllm','长文','vLLM V1 引擎的全景导读：一个请求从 API 到 GPU 再回来的每一步。');
const SGL_TALK=V('Efficient LLM Inference with SGLang','Lianmin Zheng（SGLang 作者），AMD Developer Central','https://www.youtube.com/watch?v=Ny4xxErgFgQ','演讲','SGLang 作者亲讲 RadixAttention、零开销调度和缓存感知路由。');
const SGL_V04=A('SGLang v0.4：零开销批调度、缓存感知负载均衡、更快的结构化输出','LMSYS 官方博客','https://lmsys.org/blog/2024-12-04-sglang-v0-4/','长文','调度器和 CPU、GPU 重叠，以及多副本缓存感知路由的来龙去脉。');
const NV_OPT=A('Mastering LLM Techniques: Inference Optimization','NVIDIA 技术博客','https://developer.nvidia.com/blog/mastering-llm-techniques-inference-optimization/','长文','把 prefill、decode、KV、批处理、并行、量化串成一张总图，适合入门复习。');
const DBX=A('LLM Inference Performance Engineering: Best Practices','Databricks 博客','https://www.databricks.com/blog/llm-inference-performance-engineering-best-practices','长文','从 TTFT、TPOT 到带宽受限的经典讲法，有大量实测图。');
const SB_INF=A('How to Scale Your Model 第 7 章：All About Transformer Inference','Google DeepMind（JAX 团队）','https://jax-ml.github.io/scaling-book/inference','长文','用算术强度推导 prefill 和 decode 的成本，带练习题。');
const SB_ROOF=A('How to Scale Your Model 第 1 章：All About Rooflines','Google DeepMind（JAX 团队）','https://jax-ml.github.io/scaling-book/roofline','长文','屋顶线模型最清楚的一篇，配练习题。');
const BRRR=A('Making Deep Learning Go Brrrr From First Principles','Horace He','https://horace.io/brrr_intro.html','中篇','把耗时拆成算力、带宽、开销三块，是 F5 和 F15 的共同地基。');
const USENIX_DIST=V('DistServe 论文报告（OSDI 2024）','USENIX OSDI 官方页，含演讲视频和幻灯片','https://www.usenix.org/conference/osdi24/presentation/zhong-yinmin','演讲 + 论文','PD 分离和 Goodput 的原始出处。');
const LMSYS_EP=A('在 96 张 H100 上用 PD 分离和大规模专家并行部署 DeepSeek','LMSYS 官方博客','https://lmsys.org/blog/2025-05-05-large-scale-ep/','长文','SGLang 团队的大规模 EP 实战：DeepEP、EPLB、TBO、DeepGEMM 全都用上。');
const GPUMODE=C('GPU MODE 讲座合集','GPU MODE 社区（YouTube 频道 @GPUMODE）','https://github.com/gpu-mode/lectures','100 多讲','社区维护的 GPU 编程讲座，列表里每讲都有视频链接和代码。');
const GPUMODE_N=(w)=>C('GPU MODE 讲座合集','GPU MODE 社区（YouTube 频道 @GPUMODE）','https://github.com/gpu-mode/lectures','100 多讲',w);
const SGL_AIE=V('Introduction to LLM Serving with SGLang','AI Engineer World\'s Fair 2025','https://www.ai.engineer/talks/Ahtaha9fEM0-introduction-llm-serving-sglang','演讲','SGLang 核心开发者讲服务端特性：前缀缓存、结构化输出、并行。');
const CMU=C('CMU 11-868 Large Language Model Systems','卡内基梅隆大学','https://llmsystem.github.io/llmsystem2026spring/','一学期','大模型系统课：GPU 编程、分布式训练、推理服务，讲义可下载。');
window.LEARN={
p1:[
 V('Neural Networks 系列（第 1 到 4 章）','3Blue1Brown 官方站','https://www.3blue1brown.com/?topic=neural-networks','每章约 20 分钟','动画讲神经网络、梯度下降和反向传播，几乎不用公式也能懂。'),
 V('The spelled-out intro to neural networks and backpropagation: building micrograd','Andrej Karpathy','https://youtu.be/VMj-3S1tku0','2 小时 25 分','从零手写一个自动求导引擎，前向、反向、损失全部跑一遍。'),
 C('Neural Networks: Zero to Hero','Andrej Karpathy','https://karpathy.ai/zero-to-hero.html','8 讲','整套课程目录，从 micrograd 一路到 GPT 和分词器。')],
p2:[
 V('Attention in transformers, step-by-step（Deep Learning 第 6 章）','3Blue1Brown','https://www.youtube.com/watch?v=eMlx5fFNoYc','约 26 分钟','把 Q、K、V 和多头注意力画出来，P2 形状透视的直觉来源。'),
 V('Let\'s build GPT: from scratch, in code, spelled out.','Andrej Karpathy','https://www.youtube.com/watch?v=kCc8FmEb1nY','1 小时 56 分','一行行写出一个小 GPT，Transformer 块、注意力、残差都亲手搭。'),
 A('The Illustrated Transformer','Jay Alammar','https://jalammar.github.io/illustrated-transformer/','中篇','最经典的 Transformer 图解。'),
 A('How to Scale Your Model 第 4 章：All the Transformer Math You Need to Know','Google DeepMind（JAX 团队）','https://jax-ml.github.io/scaling-book/transformers','长文','参数量、FLOPs、KV 大小怎么从形状算出来。')],
p3:[
 GPUMODE,
 C('CS336 第 5 讲：GPUs（幻灯片）','Stanford CS336（Tatsu Hashimoto）','https://github.com/stanford-cs336/spring2025-lectures/blob/main/nonexecutable/2025%20Lecture%205%20-%20GPUs.pdf','一讲','SM、显存层级、为什么要合并访存，课程官方幻灯片。'),
 A('Before GPU Engineering','开源教程','https://before-gpu-engineering.github.io/BEFORE-GPU-ENGINEERING/toc.html','多章','按「为什么」讲 GPU：带宽、线程束、占用率、延迟隐藏。'),
 A('How to Optimize a CUDA Matmul Kernel for cuBLAS-like Performance','Simon Boehm','https://siboehm.com/articles/22/CUDA-MMM','长文','一步步把矩阵乘法优化到接近 cuBLAS，最好的 CUDA 实战入门。')],
f1:[
 V('Let\'s build the GPT Tokenizer','Andrej Karpathy','https://youtu.be/zduSFxRajkE','2 小时 13 分','分词器怎么把文字变成 token，很多推理怪问题都从这里来。'),
 V('Transformers, the tech behind LLMs（Deep Learning 第 5 章）','3Blue1Brown 官方站','https://www.3blue1brown.com/lessons/gpt','约 27 分钟','模型如何一个 token 一个 token 地预测下一个词。'),
 ANATOMY],
f2:[CS336_10,NV_OPT,DBX],
f3:[
 A('Understanding and Coding the KV Cache in LLMs from Scratch','Sebastian Raschka','https://magazine.sebastianraschka.com/p/coding-the-kv-cache-in-llms','中篇','从零给一个小模型加上 KV 缓存，代码和图都有。'),
 SB_INF,
 V('EfficientML.ai 第 12 讲：Transformer and LLM','MIT 6.5940（Song Han）','https://youtu.be/EV6xb4xY708','约 80 分钟','讲 MHA、GQA、KV 缓存为什么吃显存。')],
f4:[
 A('LLM Inference Benchmarking: Fundamental Concepts','NVIDIA 技术博客','https://developer.nvidia.com/blog/llm-benchmarking-fundamental-concepts','长文','TTFT、ITL、TPS 各自怎么定义、怎么测，坑在哪里。'),
 DBX,USENIX_DIST],
f5:[SB_ROOF,BRRR,
 C('CS336 第 6 讲：Kernels, Triton','Stanford CS336（Tatsu Hashimoto）','https://cs336.stanford.edu/spring2025-lectures/?trace=var/traces/lecture_06.json','一讲','用 profiler 看算子卡在算力还是带宽，再写 Triton kernel。')],
f6:[
 D('vLLM Recipes','vLLM 官方','https://recipes.vllm.ai/','按模型查','每个热门模型的官方启动参数和硬件建议。'),
 D('SGLang 文档','SGLang 官方','https://sglang.io/docs','文档','安装、启动服务、压测命令都从这里开始。'),
 V('vLLM Office Hours（回放）','vLLM 社区','https://vllm.ai/office-hours','每两周一期','vLLM 维护者每两周一次的直播，回放里有大量部署问答。')],
f7:[
 A('How continuous batching enables 23x throughput in LLM inference','Anyscale 博客','https://anyscale.com/blog/continuous-batching-llm-inference','中篇','静态批和连续批处理的对比，图很直观。'),
 V('Orca 论文报告（OSDI 2022）','USENIX OSDI 官方页，含演讲视频','https://www.usenix.org/conference/osdi22/presentation/yu','演讲 + 论文','迭代级调度（连续批处理）的原始出处。'),
 CS336_10],
f8:[
 A('vLLM: Easy, Fast, and Cheap LLM Serving with PagedAttention','vLLM 官方博客','https://vllm.ai/blog/vllm','中篇','vLLM 发布时的博客，用动图讲分页 KV。'),
 P('Efficient Memory Management for Large Language Model Serving with PagedAttention','SOSP 2023（arXiv）','https://arxiv.org/abs/2309.06180','论文','PagedAttention 原论文。'),
 EML_DEP],
f9:[
 V('Sarathi-Serve 论文报告（OSDI 2024）','USENIX OSDI 官方页，含演讲视频','https://www.usenix.org/conference/osdi24/presentation/agrawal','演讲 + 论文','分块预填充（chunked prefill）的原始出处。'),
 ANATOMY,NV_OPT],
f10:[
 A('Fast and Expressive LLM Inference with RadixAttention and SGLang','LMSYS 官方博客','https://www.lmsys.org/blog/2024-01-17-sglang/','中篇','RadixAttention 前缀树的原始介绍。'),
 D('Automatic Prefix Caching（设计文档）','vLLM 官方文档','https://docs.vllm.ai/en/stable/design/prefix_caching/','设计文档','vLLM 按块哈希做前缀缓存的实现细节。'),
 SGL_TALK],
f11:[SGL_V04,ANATOMY,SGL_TALK],
f12:[
 A('Structured Decoding in vLLM: a gentle introduction','vLLM 官方博客','https://vllm.ai/blog/struct-decode-intro','中篇','结构化输出在引擎里怎么实现，后端怎么选。'),
 A('Achieving Efficient, Flexible, and Portable Structured Generation with XGrammar','MLC 团队博客','https://blog.mlc.ai/2024/11/22/achieving-efficient-flexible-portable-structured-generation-with-xgrammar','中篇','XGrammar 怎样把语法约束的开销压到几乎为零。'),
 A('Fast JSON Decoding for Local LLMs with Compressed Finite State Machine','LMSYS 官方博客','https://www.lmsys.org/blog/2024-02-05-compressed-fsm','中篇','SGLang 的压缩有限状态机，一次跳过多个确定 token。'),
 SGL_AIE],
f13:[SGL_V04,SGL_TALK,
 D('SGLang Model Gateway（原 sgl-router）','SGLang 官方文档','https://docs.sglang.io/docs/advanced_features/sgl_model_gateway','文档','缓存感知路由的配置项，多轮 Agent 流量调优会用到。'),
 D('Prompt caching','Anthropic 官方文档','https://platform.claude.com/docs/en/build-with-claude/prompt-caching','文档','从 API 使用者一侧看前缀缓存：缓存怎么命中、怎么计费。')],
f14:[
 P('FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness','NeurIPS 2022（arXiv）','https://arxiv.org/abs/2205.14135','论文','FlashAttention 原论文。'),
 A('FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision','PyTorch 官方博客','https://pytorch.org/blog/flashattention-3/','中篇','在 H100 上用异步和 FP8 再提速。'),
 P('FlashInfer: Efficient and Customizable Attention Engine for LLM Inference Serving','MLSys 2025（arXiv）','https://arxiv.org/abs/2501.01005','论文','vLLM 和 SGLang 都在用的注意力内核库。'),
 GPUMODE],
f15:[
 A('Accelerating Generative AI with PyTorch II: GPT, Fast','PyTorch 官方博客','https://pytorch.org/blog/accelerating-generative-ai-2/','中篇','torch.compile、CUDA Graph、量化、投机解码，一步步把 Llama 提速 10 倍。'),
 V('Building Machine Learning Systems for a Trillion Trillion Floating Point Operations','Horace He，Jane Street 技术讲座','https://janestreet.com/tech-talks/building-machine-learning-systems-for-a-trillion-trillion-floating-point-operations','演讲','torch.compile 作者讲开销、编译和为什么 GPU 会闲着。'),
 A('Introduction to torch.compile and How It Works with vLLM','vLLM 官方博客','https://vllm.ai/blog/torch-compile','中篇','vLLM 怎样用 torch.compile 和 CUDA Graph 压掉 CPU 开销。'),
 BRRR,SGL_V04],
f16:[
 A('A Visual Guide to Quantization','Maarten Grootendorst','https://newsletter.maartengrootendorst.com/p/a-visual-guide-to-quantization','长文','几十张图讲清 INT8、INT4、GPTQ、AWQ、GGUF。'),
 V('EfficientML.ai 第 5 讲：Quantization Part I','MIT 6.5940（Song Han）','https://www.youtube.com/watch?v=ymAzUz3qlIA','约 80 分钟','量化的数学基础。'),
 V('EfficientML.ai 第 6 讲：Quantization Part II','MIT 6.5940（Song Han）','https://youtu.be/wrcgWm_nUeE','约 80 分钟','训练后量化、量化感知训练和大模型量化。'),
 P('AWQ: Activation-aware Weight Quantization for LLM Compression and Acceleration','MLSys 2024（arXiv）','https://arxiv.org/abs/2306.00978','论文','最常用的 4-bit 权重量化方法之一。')],
f17:[
 A('An Introduction to Speculative Decoding for Reducing Latency in AI Inference','NVIDIA 技术博客','https://developer.nvidia.com/blog/an-introduction-to-speculative-decoding-for-reducing-latency-in-ai-inference/','中篇','草稿模型、EAGLE、MTP 一次讲清。'),
 A('How Speculative Decoding Boosts vLLM Performance by up to 2.8x','vLLM 官方博客','https://vllm.ai/blog/spec-decode','中篇','vLLM 里投机解码的实现和实测。'),
 P('Fast Inference from Transformers via Speculative Decoding','ICML 2023（arXiv）','https://arxiv.org/abs/2211.17192','论文','投机解码原论文，证明输出分布不变。'),
 GPUMODE_N('看第 22 讲：Hacker\'s Guide to Speculative Decoding in vLLM，vLLM 投机解码作者亲讲。')],
f18:[
 C('The Ultra-Scale Playbook','Hugging Face（nanotron 团队）','https://huggingface.co/spaces/nanotron/ultrascale-playbook','长篇交互教程','数据、张量、流水线、专家并行的交互式全景教程。'),
 C('CS336 第 8 讲：Parallelism','Stanford CS336（Percy Liang）','https://cs336.stanford.edu/spring2025-lectures/?trace=var/traces/lecture_08.json','一讲','并行方式和通信代价。'),
 D('Parallelism and Scaling','vLLM 官方文档','https://docs.vllm.ai/en/latest/serving/parallelism_scaling/','文档','vLLM 里张量并行、流水线并行、数据并行怎么配。')],
f19:[
 A('Mixture of Experts Explained','Hugging Face 博客','https://huggingface.co/blog/moe','长文','MoE 的历史、路由和训练推理难点。'),
 A('A Visual Guide to Mixture of Experts (MoE)','Maarten Grootendorst','https://newsletter.maartengrootendorst.com/p/a-visual-guide-to-mixture-of-experts','长文','用图讲专家、路由器和负载均衡。'),
 P('DeepSeek-V3 Technical Report','DeepSeek（arXiv）','https://arxiv.org/abs/2412.19437','论文','MLA、无辅助损失负载均衡和 MTP 的出处。'),
 C('Stanford CS25 V4：Demystifying Mixtral of Experts','Stanford CS25 Transformers United','https://web.stanford.edu/class/cs25/past/cs25-v4/','一讲','Mistral 研究员讲 Mixtral 的专家路由，课程页有视频链接。')],
f20:[
 D('DeepSeek-V3 部署食谱','vLLM Recipes','https://recipes.vllm.ai/deepseek-ai/DeepSeek-V3','按配置查','8 卡上部署大 MoE 的官方参数。'),
 LMSYS_EP,SGL_TALK],
f21:[USENIX_DIST,
 V('Mooncake 论文报告（FAST 2025）','USENIX FAST 官方页，含演讲视频','https://www.usenix.org/conference/fast25/presentation/qin','演讲 + 论文','Kimi 的以 KV 缓存为中心的 PD 分离架构。'),
 D('Disaggregated Prefilling','vLLM 官方文档','https://docs.vllm.ai/en/latest/features/disagg_prefill/','文档','vLLM 里 PD 分离和 KV 连接器怎么配。')],
f22:[
 A('SGLang HiCache: Fast Hierarchical KV Caching','LMSYS 官方博客','https://lmsys.org/blog/2025-09-10-sglang-hicache/','长文','GPU、CPU、远端存储三级 KV 缓存的设计。'),
 P('LMCache','arXiv','https://arxiv.org/pdf/2510.09665','论文','vLLM 生态里最常用的 KV 卸载和共享层。'),
 V('Mooncake 论文报告（FAST 2025）','USENIX FAST 官方页，含演讲视频','https://www.usenix.org/conference/fast25/presentation/qin','演讲 + 论文','用存储换计算：全局 KV 池。')],
f23:[
 A('Master KV cache aware routing with llm-d for efficient AI inference','Red Hat Developers','https://developers.redhat.com/articles/2025/10/07/master-kv-cache-aware-routing-llm-d-efficient-ai-inference','中篇','llm-d 的 KV 感知路由怎么打分、怎么部署。'),
 D('Gateway API Inference Extension','Kubernetes SIG','https://gateway-api-inference-extension.sigs.k8s.io/','文档','Kubernetes 官方的推理网关扩展，llm-d 等都基于它。'),
 D('AIBrix 架构文档','AIBrix 官方','https://aibrix.readthedocs.io/latest/designs/architecture.html','文档','控制面、数据面和各种路由策略。'),
 SGL_V04,
 V('llm-d 视频合集','llm-d 官方','https://llm-d.ai/videos','多个演讲','llm-d 团队在 KubeCon 等会议上的演讲和演示。')],
f24:[LMSYS_EP,
 G('DeepEP','DeepSeek（GitHub）','https://github.com/deepseek-ai/DeepEP','代码','专家并行的 all-to-all 通信库，README 里有原理图。'),
 P('DeepSeek-V3 Technical Report','DeepSeek（arXiv）','https://arxiv.org/abs/2412.19437','论文','大规模 EP 部署和负载均衡的设计初衷。'),
 GPUMODE_N('看第 17 讲（NCCL）和第 67 讲（NCCL 与 NVSHMEM），专家并行的通信底座。')],
f25:[ANATOMY,
 G('nano-vllm','GitHub 开源项目','https://github.com/GeeeekExplorer/nano-vllm','约 1200 行','极简的 vLLM 复刻，读完再读真 vLLM 会轻松很多。'),
 G('SGLang 学习资料','SGLang 官方（GitHub）','https://github.com/sgl-project/sgl-learning-materials','合集','SGLang 团队整理的讲座幻灯片、博客和代码导读。'),
 CMU],
f26:[
 A('Building effective agents','Anthropic','https://www.anthropic.com/research/building-effective-agents','中篇','常见 Agent 模式，正好对应推理层要接住的几种流量形状。'),
 CMU,EML_DEP,SGL_TALK],
s1:[
 G('llama.cpp','ggml-org（GitHub）','https://github.com/ggml-org/llama.cpp','代码','在笔记本上跑量化模型的事实标准。'),
 G('mlx-lm','Apple ml-explore（GitHub）','https://github.com/ml-explore/mlx-lm','代码','Apple 芯片上用 MLX 跑和微调大模型。'),
 D('Ollama 快速上手','Ollama 官方文档','https://docs.ollama.com/quickstart','文档','一条命令在本地跑模型。'),
 V('Explore large language models on Apple silicon with MLX（WWDC25）','Apple Developer','https://developer.apple.com/videos/play/wwdc2025/298/','约 20 分钟','Apple 官方讲在 Mac 上用 MLX 跑大模型、量化和 KV 缓存。')],
s2:[
 A('Evidence from scaling agents at Anthropic','The Anthropic Institute','https://www.anthropic.com/institute/scaling-agents','长文','S2 支线的原文：Agent 团队怎么扩展。'),
 SGL_TALK,
 P('LMCache','arXiv','https://arxiv.org/pdf/2510.09665','论文','团队共享前缀的 KV 怎么跨副本复用。')],
s3:[
 A('RouteLLM: An Open-Source Framework for Cost-Effective LLM Routing','LMSYS 官方博客','https://lmsys.org/blog/2024-07-01-routellm/','中篇','用偏好数据训练路由器，在强弱模型之间省钱。'),
 P('vLLM Semantic Router: Signal Driven Decision','arXiv','https://arxiv.org/abs/2603.04444','论文','vLLM 项目的语义路由器设计。'),
 A('Introducing a model router for Claude Enterprise','Claude 官方','https://claude.com/resources/articles/auto-model-router','短文','S3 支线的原文：首条任务消息定模型、守住缓存。')]
};
})();
