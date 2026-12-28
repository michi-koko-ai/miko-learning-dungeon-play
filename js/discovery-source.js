/* floor index + 1 → [official title, source URL, reading location and return experiment] */
window.DiscoverySource = [
  [
    ['3Blue1Brown · 从词元到嵌入，00:38 起','https://www.youtube.com/watch?v=eMlx5fFNoYc&t=38s','看 00:38–01:02。一个编号怎样换成向量？回到「查表」，调换「鲑鱼」和「饭团」，指出鲑鱼移到了哪一格，并检查它还查不查同一行。'],
    ['OpenAI Cookbook · 同一句话的几种切法','https://developers.openai.com/cookbook/examples/how_to_count_tokens_with_tiktoken','读第 5 节的日语生日祝词示例，对照两种编码的词元数与字节。回到「分词」，保持四个字不动，只换合并规则，再数一次。']
  ],
  [
    ['3Blue1Brown · 查询与键，06:36 起','https://www.youtube.com/watch?v=eMlx5fFNoYc&t=396s','看 06:36–08:20。Q 和 K 都从词向量投影出来，哪个负责提问？回到「点积」，固定「毛球」的 Q，逐一画出它与三个 K 的点积。'],
    ['3Blue1Brown · 遮住未来，11:05 起','https://www.youtube.com/watch?v=eMlx5fFNoYc&t=665s','看 11:05–12:26，把未来格在归一化前后各写一次。回到「追」那一行，在因果和双向之间切换，检查第三列。视频按列放查询，关卡按行放查询。'],
    ['3Blue1Brown · V 贡献了什么，13:47 起','https://www.youtube.com/watch?v=eMlx5fFNoYc&t=827s','看 13:47–15:30 的加权更新，再看 19:25–20:47 如何从一种关系走到多个头并行。回到「取值」，从同一行抄下权重，乘以各自的 V 再求和，和画面输出核对。']
  ],
  [
    ['How to Scale Your Model · 预填充与续写','https://jax-ml.github.io/scaling-book/inference/','读 “The Basics of Transformer Inference” 的两张生成图。缓存保留了什么？回到「间隔」里的「写 1 枚」，先画首枚所在的位置，再画生成三枚所需的两次后续解码。'],
    ['Sarathi-Serve · 一轮如何安排长短请求','https://www.usenix.org/system/files/osdi24-agrawal.pdf','看算法 3，找出已有解码和未读完的输入块各在什么时候排进本轮。回到四块预填充图，分别标出新信的首枚与老信相邻两枚的间隔。']
  ],
  [
    ['How to Scale Your Model · 屋顶线的转折','https://jax-ml.github.io/scaling-book/roofline/','读 “Where Does the Time Go?” 的运算与通信两条式子，再看 “Visualizing rooflines” 的彩色区域。在厨房分别加倍算力和带宽，指出是哪条线还卡着出餐时间。'],
    ['Stanford CS336 · 同一遍权重能服务几人','https://github.com/stanford-cs336/spring2025-lectures/blob/main/lecture_10.py','在 arithmetic_intensity_of_inference 中先找 MLP layers，再找 Attention layers。哪种数据能由同批的两人共用？回到灶台，在纸上把一次读权重的箭头连到两份订单，解释为何两人各自的历史 KV 还要分别读取。']
  ],
  [
    ['PagedAttention · 键值缓存怎样分页','https://arxiv.org/pdf/2309.06180','读 §4.2 开头逻辑块、物理块与块表的关系。回到书斋，把两人的第 5 枚各画进一块，分别报出新增有效字节与新增分配字节。'],
    ['GQA · 一组查询头共用哪些张量','https://arxiv.org/html/2305.13245v3','看图 2，颜色相同的一组查询头共用什么？回到书斋的 KV 账本，保持 32 个查询头，依次代入 8、32 个 KV 头，画出一枚新增词元各要存多少字节。']
  ],
  [
    ['John D. C. Little · 排队公式的原始证明','https://bpb-us-e1.wpmucdn.com/sites.mit.edu/dist/9/2055/files/2020/05/ContentServer.pdf','读印刷页 383 的式 (1)，再读 387 页讨论把队列本身作为系统的段落。回到转盘市，把边界先画在整家店、再只圈灶台。到达率相同，两次平均停留多久？'],
    ['Ollama · 看清每只秒表量了什么','https://docs.ollama.com/api/usage','对照响应字段 load_duration、eval_count、eval_duration 和文末 JSON。哪两个字段能算输出速率？回到冷、热及长队三种情况，找出同为 660 ms 却原因不同的两封。']
  ],
  [
    ['DeepLearning.AI × Predibase · 两种拼车方式','https://www.deeplearning.ai/courses/efficiently-serving-llms','在课程目录先选 Batching，再选 Continuous Batching。留心短请求何时退出、候补何时进来。回到月台的空座格，填入 C 的两个轮次，再检查 A 是否晚到。'],
    ['Orca · 看懂传统批次里的空格','https://www.usenix.org/system/files/osdi22-yu.pdf','对照第 3 节图 3 和图 4。传统排班里短请求结束后，谁占着那张椅子？在月台把 C 的就绪时刻推迟到 40 ms，重画空位并判断还能省几轮。']
  ],
  [
    ['LMSYS · 画一棵能复用的前缀树','https://lmsys.org/blog/2024-01-17-sglang/','看图 3 的共享前缀，再看图 4 的前几个树状态。同样的末尾为什么未必能共享？回到前缀殿，把第 2 枚换掉，圈出最长公共前缀。'],
    ['vLLM · 分叉与完整缓存块','https://docs.vllm.ai/en/stable/design/prefix_caching/','看设计页开头三块连续文本的示例，定位仅缓存完整块的说明。回到第 8 枚分叉的来信，先按两枚一块，再按四枚一块画框，数实际复用量。']
  ],
  [
    ['MIT HAN Lab · 低位权重也有轻重','https://hanlab.mit.edu/projects/awq','读 Abstract，找出作者用什么信号识别重要权重。为什么只看位宽预测不出任务正确率？回到山屋，把常见题与罕见料号各自计分，再改变两类的占比。'],
    ['DeepLearning.AI × Predibase · 量化的代价','https://www.deeplearning.ai/courses/efficiently-serving-llms','在课程目录选 Quantization。记录位宽改变的是哪部分存储。回到 80 亿权重的账本，把固定 4 GB 开销也算上，再解释为何整机显存比例与权重比例不同。']
  ],
  [
    ['Google Research · 为何猜错仍能按目标分布采样','https://research.google/blog/looking-back-at-speculative-decoding/','读 “Speculative sampling” 再读 “Speculative decoding”。回到「睡／玩」两选，给「睡」代入草稿 0.8、目标 0.4，检查有多少概率要改给「玩」。'],
    ['Leviathan 等 · 投机解码一轮的账','https://proceedings.mlr.press/v202/leviathan23a/leviathan23a.pdf','看算法 1 在首次拒绝和全部接受时各返回什么，再看 §3.3 如何计耗时。回到绳桥，分别令第一枚不合和三枚全合，核对推进量与每枚耗时。']
  ],
  [
    ['NVIDIA · 异步提交以后还能省什么','https://developer.nvidia.com/blog/cuda-graphs/','并排看 “Overlapping Kernel Launch and Execution” 与 “CUDA Graph Implementation” 的时间线。回到齿轮坊，先画最后一次提交和执行的端点，再把首次录图 18 μs 摊到四轮。'],
    ['PyTorch · 从一条真实时间线定位空档','https://pytorch.org/blog/accelerating-generative-ai-2/','看 Starting Point 的分析器图，再读 Step 1 关于固定 KV 缓存和编译的段落。回到两行 CPU/GPU 图，给一个空档写下开始、结束和要补采的事件，区分提交迟与数据未到。']
  ],
  [
    ['DeepSeek-V3 · 忙专家怎样多开一席','https://arxiv.org/html/2412.19437v2','先在摘要圈出总参数与每枚激活参数，再读 §3.4.1 如何按实际负载复制热门专家。回到八枚词元的三卡图，只换复制对象，预测最后一张卡的结束时间。']
  ],
  [
    ['DistServe · 交接究竟卡住哪一枚','https://www.usenix.org/system/files/osdi24-zhong-yinmin.pdf','读 §2.1 首枚与后续生成的定义，再看 §4.1、§4.2 的设备放置。回到月兔邮局，画出首枚先寄和等 KV 到位再寄的两个时刻，核对旅客分别在哪一段超时。']
  ],
  [
    ['Preble · 偏爱缓存何时要让步','https://arxiv.org/html/2407.00023v1','读 §4.2 的全局调度部分，找缓存复用与负载两种信息。回到东西渡口，把西岸队列从 180 枚减到 40 枚，中间哪些条件会让你的选择翻转？'],
    ['llm-d · 把可以多等的时间换成排队词元','https://llm-d.ai/blog/sticky-until-saturated-token-aware-routing','读 “Deriving τ from the Hardware” 的在途工作量与处理速率。回到渡口，把命中省掉的 80 枚换成毫秒，再解释换一台不同速度的机器后为何要重算。']
  ],
  [
    ['Stanford HELM · 同一批任务量多个指标','https://crfm.stanford.edu/2022/11/17/helm.html','读 “2. Multi-metric measurement”。回到花祭的逐封回执，找一封按时却答错的，再找一封答对却迟到的。数两者同时达标的封数，放进账单分母。'],
    ['MLCommons · 负载场景和验收条件','https://mlcommons.org/benchmarks/inference-datacenter/','读 “Scenarios & Metrics”，对照 Server 与 Offline。哪种测试要保留到达节奏与时延约束？回到基准测试，对照同一批到达记录的合格封数、每秒输出量、每千封达标成本。']
  ]
];
