// One floor per entry. Rooms use [name, English, definition, mechanism, worked example].
window.LESSONS=[
  {
   "floor": 1,
   "problem": "Michi 写下「鲑鱼饭团」四个字，为什么只点亮两块砖？Koko 怎样把这串编号变成一句回答？",
   "rooms": [
    [
     "整理消息",
     "Chat template",
     "推理（Inference）是用已经学好的参数处理新输入。应用先把角色与内容按模型训练时约定的对话模板排成一串。",
     "同一句话来自用户还是助手，会改变后续预测。模板用角色标记和边界标出谁刚说完、该轮到谁。分词器还可能按配置统一文本形式或预切分，不能随意删除空格。",
     "用户发来「鲑鱼饭团」。为了看清合并过程，下面只数这四个字，暂时省略角色和边界标记。线上计费还要看实际发送的完整模板。"
    ],
    [
     "切成词元",
     "Tokenization",
     "词元（Token）是模型词表中的一个符号。分词器（Tokenizer）把文本切成符号，再查出各自的编号。一枚词元可以跨字，也可能只覆盖一个字的部分字节。",
     "给每个生词都留专属编号，词表会很大。字节对编码（Byte Pair Encoding，BPE）在训练分词器时反复合并高频相邻对。推理时只按已学好的优先级合并，不能拿当前一句话重学规则。",
     "这套教学规则先合并「鲑＋鱼」，再合并「饭＋团」。起点是四个字符，终点是两个子词。真正的字节级 BPE 从字节出发，具体切法取决于编码。"
    ],
    [
     "查词表",
     "Vocabulary lookup",
     "词表（Vocabulary）记录符号与编号的对应关系。词元编号（Token ID）只是查表地址。",
     "若把编号本身当大小使用，就会误以为 42 比 17 更重要。嵌入表（Embedding table）给每个编号分配一行学到的数字，模型使用这一行向量。",
     "在教学词表里，「鲑鱼」对应 17，「饭团」对应 42。查出两行向量，分别保留在位置 1 和 2。调换两块砖会改变顺序，却不会改变各自的编号。"
    ],
    [
     "预测下一个",
     "Next-token prediction",
     "每个词元的向量进入模型后，会结合前文反复更新，更新中的向量叫隐藏状态。输出层（Language Model Head）用末位置的隐藏状态给词表里的候选打分，得到未归一化分数（Logits）。",
     "归一化指数函数（Softmax）把分数转成和为 1 的概率。贪心解码取最高分，随机采样则按概率抽取。温度越高，分布通常越平，候选的排名不变。",
     "假设只考虑「好」「香」「凉」，分数为 2、1、0。温度为 1 时，三项取指数约为 7.39、2.72、1。「好」占 7.39 ÷ 11.11 ≈ 66.5%。把温度调到 2，看看第一名还占多少。"
    ],
    [
     "接回输入",
     "Autoregressive loop",
     "自回归生成（Autoregressive generation）每次基于已有前缀预测下一枚词元。反分词（Detokenization）把输出编号还原成可读文本。",
     "第二步需要知道第一步选了谁。后续每轮把新词元送回模型。前文的部分计算结果可以留给下一轮，第 5 层会拆开这份键值缓存。遇到终止标记或达到长度上限就停，流式返回可以边生成边显示。",
     "假设输出被切成「好／吃／！」，上限设为三枚。预填充给出「好」，续写两轮给出「吃」「！」。这里按上限停止，未额外生成结束符。"
    ]
   ],
   "terms": [
    [
     "推理",
     "Inference",
     "用固定的模型参数算输出。训练（Training）还要算误差并更新参数。"
    ],
    [
     "提示词",
     "Prompt",
     "模型接收的上下文，可能包括系统指令、历史和工具输出。"
    ],
    [
     "分词器",
     "Tokenizer",
     "配套的文本编码与解码规则。换了模型应核对所用版本。"
    ],
    [
     "词元",
     "Token",
     "模型处理的离散单位，不保证与一个汉字或单词对齐。"
    ],
    [
     "预切分",
     "Pre-tokenization",
     "先划出候选片段边界，后续合并通常不跨这些边界。"
    ],
    [
     "子词",
     "Subword",
     "可重复使用的词片段，可以组合表示罕见词。"
    ],
    [
     "字节对编码",
     "Byte Pair Encoding (BPE)",
     "训练时学习合并次序，编码时在可合并的相邻对中优先应用排位靠前的规则。"
    ],
    [
     "嵌入",
     "Embedding",
     "把编号映射到训练得到的向量，向量的维度由模型决定。"
    ],
    [
     "向量",
     "Vector",
     "有顺序的一列数。每个位置可用一列数表示，后续层会不断更新它。"
    ],
    [
     "归一化指数函数",
     "Softmax",
     "每个分数取指数，再除以所有候选指数之和。"
    ],
    [
     "温度",
     "Temperature",
     "采样前用正数 T 除分数。T 越小，最高分通常越占优势。"
    ],
    [
     "结束标记",
     "End of Sequence (EOS)",
     "一种特殊词元，选到它常表示可以停止生成。"
    ],
    [
     "上下文窗口",
     "Context window",
     "模型一次可处理的词元范围，通常要给输入和输出共同留空间。"
    ],
    [
     "自回归",
     "Autoregression",
     "把上一步选出的结果作为下一步的条件。"
    ]
   ],
   "sources": [
    [
     "中文",
     "从零到 SGLang · 大语言模型入门",
     "https://datawhalechina.github.io/zero-to-sglang/ch/part1/第1章_LLM入门.html",
     "先看词元和自回归生成。输入「鲑鱼饭团」和输出「好吃！」分别在哪一步变成编号？"
    ],
    [
     "论文",
     "Sennrich 等 · Neural Machine Translation of Rare Words with Subword Units",
     "https://aclanthology.org/P16-1162/",
     "罕见词为什么可以拆成子词。"
    ],
    [
     "教程",
     "Hugging Face · Normalization and pre-tokenization",
     "https://huggingface.co/learn/llm-course/chapter6/4",
     "先看规范化和切分边界。"
    ],
    [
     "教程",
     "Hugging Face · Byte-Pair Encoding tokenization",
     "https://huggingface.co/learn/llm-course/chapter6/5",
     "对比训练合并表与用合并表编码。"
    ],
    [
     "文档",
     "Hugging Face · Chat templates",
     "https://huggingface.co/docs/transformers/en/chat_templating",
     "角色标记如何改变实际输入。"
    ],
    [
     "文档",
     "Hugging Face · Generation strategies",
     "https://huggingface.co/docs/transformers/en/generation_strategies",
     "贪心解码与随机采样的区别。"
    ],
    [
     "代码",
     "OpenAI · tiktoken",
     "https://github.com/openai/tiktoken",
     "按模型选编码并验证真实的词元数。"
    ],
    [
     "视频",
     "Andrej Karpathy · Let’s build the GPT Tokenizer",
     "https://www.youtube.com/watch?v=zduSFxRajkE",
     "跟着实现字节级 BPE。"
    ],
    [
     "视频",
     "3Blue1Brown · Transformers, the tech behind LLMs",
     "https://www.youtube.com/watch?v=wjZofJX0v4M",
     "第 5 章，串起向量、层和输出分数。"
    ],
    [
     "实操",
     "OpenAI Cookbook · How to count tokens with Tiktoken",
     "https://developers.openai.com/cookbook/examples/how_to_count_tokens_with_tiktoken",
     "比较同一段文字在不同编码下的长度。消息模板会增加开销，文中的各模型示例有版本限制。"
    ]
   ],
   "quiz": [
    "正文、模型和分词器都相同，两个应用上报的输入词元数却差了 12。先比对什么？",
    [
     "套用模板后的输入编号",
     "抽取下一枚时的温度",
     "回复允许的最长词元数",
     "生成时采用的停止条件"
    ],
    "模板可能加入角色、历史和边界标记。温度和停止条件影响生成过程，解释不了这次输入计数的差异。"
   ]
  },
  {
   "floor": 2,
   "problem": "「小猫 追 毛球」和「毛球 追 小猫」用了同样的词。Michi 怎样分清谁追谁，写到一半又怎样避免偷看后文？",
   "rooms": [
    [
     "词元与位置",
     "Position",
     "位置指一个词元在序列中的顺序。嵌入表示它是谁，位置机制提供它在何处的信息。",
     "原始 Transformer 把位置编码加到嵌入上。另一种做法叫旋转位置编码（RoPE）。先把发出查询的向量叫 Q，被查询的向量叫 K。按位置旋转 Q、K 中成对的数字，它们的匹配分数就能反映相对位置。下一步再看 Q 和 K 是怎样算出来的。",
     "「小猫」从第 1 格换到第 3 格，编号不变。若每格旋转 30°，与第 2 格的相对角度就从 −30° 变为 +30°。这是单对维度的演示。"
    ],
    [
     "生成三组向量",
     "Query · Key · Value",
     "每个位置都有一行当前表示 X。投影就是用一张学到的数字表（矩阵）变换这一行。三张表分别生成查询 Q、键 K、值 V。",
     "Q 决定要匹配什么，K 提供匹配线索，V 带着待传递的信息。将匹配与内容分开，模型就能按一种特征找到位置，再取出另一种特征。自注意力三者来自同一序列，交叉注意力的 K、V 来自另一份表示。",
     "例如输入 [1, 2] 对上权重 [2, 3]，对应相乘再相加，得到一个数 1 × 2 + 2 × 3 = 8。换一组权重就得另一个数。下图直接给出各组变换后的 Q、K、V，试试切换查询。"
    ],
    [
     "打分与遮挡",
     "Scaled dot product · Mask",
     "点积把两个向量对应分量相乘再相加。每个查询都和可见的键比较，得到一行相关性分数。",
     "将点积除以键维度的平方根，避免维度增大时分数过度拉开。因果掩码在归一化前将未来列设为负无穷。已知的输入可以并行算，训练时也不能让某行借用要预测的答案。",
     "点头 A 的「追」这一行。它的 Q 是 [0, 2]，对「小猫」和「毛球」的点积恰好都是 0。因果模式遮住「毛球」，它的权重是 0。切到双向，看两格的权重是否相等。"
    ],
    [
     "分配权重",
     "Softmax · Weighted sum",
     "每行分数通过 Softmax 变成权重。先用每个权重乘对应位置的 V，再把这些向量相加。",
     "归一化让这一行的权重和为 1。用数值稳定的算法时可先减去行内最大值，概率不变。得到的仍是向量，注意力权重本身不是下一词元的概率，也不足以解释整个模型的决定。",
     "选头 A、因果模式和「毛球」。这里每个 V 只有一个数。加权和约为 0.1784 × 2 + 0.7337 × 4 + 0.0879 × 1 ≈ 3.38。试着换一行，看看谁的贡献变大。"
    ],
    [
     "合并多个头",
     "Multi-head attention",
     "一个头（Head）是一套投影、打分和加权汇总。单头只有一套分布，多头可以在不同投影空间并行得到多套分布。",
     "各个头独立归一化。将结果拼接后再乘输出矩阵 Wᴼ，混合来自各头的特征。每个头学什么由训练决定。分组查询注意力（GQA）把查询头分组，让组内各头共用同一套 K、V，减少缓存。",
     "这里让两套查询使用不同投影，产生两行权重。每头输出一个标量，拼起来是两维。试着关闭第二个头，看哪些信息随之消失。"
    ],
    [
     "回到模型层",
     "Residual · FFN · Output",
     "注意力混合各位置的信息，前馈网络（Feed-forward Network，FFN）对每个位置单独做非线性变换。残差连接把输入加回更新结果。",
     "常见预归一化解码器先归一化再做注意力，加回残差，再归一化、经过前馈网络并加回残差。重复多层后，输出层把末位置变成词表分数。原论文采用不同的归一化顺序。",
     "若隐藏维度为 512、8 个等宽查询头，每头 64 维。把 8 份拼成 512 维并做输出投影，才能和原来的 512 维相加。下一层继续处理这张表。"
    ]
   ],
   "terms": [
    [
     "变换器",
     "Transformer",
     "以注意力和逐位置网络为核心的架构。生成语言模型常只用解码器。"
    ],
    [
     "隐藏状态",
     "Hidden state",
     "某一层某个位置的向量表示。越过一层后它会被更新。"
    ],
    [
     "位置编码",
     "Positional encoding",
     "把序列顺序引入模型的一类方法。"
    ],
    [
     "旋转位置编码",
     "Rotary Position Embedding (RoPE)",
     "在多个二维子空间中按不同频率旋转 Q、K，比较时保留相对位置。"
    ],
    [
     "查询",
     "Query (Q)",
     "从当前位置投影出的匹配向量。"
    ],
    [
     "键",
     "Key (K)",
     "被查询比较的向量，内积影响分数。"
    ],
    [
     "值",
     "Value (V)",
     "根据注意力权重混合的内容。"
    ],
    [
     "投影",
     "Projection",
     "用训练得到的矩阵把一行数字转换到另一组坐标。"
    ],
    [
     "点积",
     "Dot product",
     "向量逐项相乘再相加，大小同时与方向和长度有关。"
    ],
    [
     "因果掩码",
     "Causal mask",
     "禁止某个位置读取之后的位置。"
    ],
    [
     "自注意力",
     "Self-attention",
     "Q、K、V 来自同一个序列，可以是双向或因果。"
    ],
    [
     "交叉注意力",
     "Cross-attention",
     "查询来自目标序列，键和值来自另一序列，例如翻译时的源句。"
    ],
    [
     "单头注意力",
     "Single-head attention",
     "用一组投影计算一套位置间的权重。"
    ],
    [
     "多头注意力",
     "Multi-head attention (MHA)",
     "多组投影并行读取，拼接后再混合。"
    ],
    [
     "分组查询注意力",
     "Grouped-query attention (GQA)",
     "例如，把 32 个查询头分成 8 组，每 4 个头共享一套键和值，缓存只需存 8 套。如果所有头合用一套，就成了多查询注意力（MQA）。"
    ],
    [
     "前馈网络",
     "Feed-forward Network (FFN)",
     "用相同的一套网络分别加工每个位置。"
    ],
    [
     "残差连接",
     "Residual connection",
     "保留原来表示，加上子层计算的更新。"
    ],
    [
     "归一化",
     "Normalization",
     "按特征统计量调整向量尺度，使各层数值更稳定。"
    ],
    [
     "参数",
     "Parameter",
     "训练得到的数字。若有 80 亿个参数，每个存两字节，权重净占 16 GB。"
    ],
    [
     "注意力头",
     "Attention head",
     "一次独立的匹配和读取。输出层 LM head 负责生成词表分数，二者功能不同。"
    ],
    [
     "键值缓存",
     "Key–Value Cache (KV cache)",
     "保留每层已有位置的键和值，供下一步查询读取。"
    ],
    [
     "归一化指数函数",
     "Softmax",
     "把分数变为非负权重。先取指数，再除以这一行指数的总和。"
    ]
   ],
   "sources": [
    [
     "中文",
     "Stanford CME 295 · Transformer 与大语言模型速查表",
     "https://github.com/afshinea/stanford-cme-295-transformers-large-language-models/tree/main/zh",
     "打开中文版 PDF，对照自注意力示意图。遮住下一格后，哪些查询还能用到那个键？"
    ],
    [
     "论文",
     "Vaswani 等 · Attention Is All You Need",
     "https://arxiv.org/html/1706.03762v7",
     "第 3 节，结构总览、打分、掩码、多头与位置编码。"
    ],
    [
     "视频",
     "3Blue1Brown · Attention in transformers, step-by-step",
     "https://www.youtube.com/watch?v=eMlx5fFNoYc",
     "第 6 章，跟着一个词看 Q、K、V 如何流动。"
    ],
    [
     "讲义",
     "3Blue1Brown · Attention",
     "https://www.3blue1brown.com/lessons/attention/",
     "配图讲义，逐步推演加权汇总。"
    ],
    [
     "视频",
     "3Blue1Brown · How might LLMs store facts",
     "https://www.youtube.com/watch?v=9-Jl0dxWQs8",
     "第 7 章，继续看前馈网络的作用。"
    ],
    [
     "视频",
     "Andrej Karpathy · Let’s build GPT",
     "https://www.youtube.com/watch?v=kCc8FmEb1nY",
     "动手实现因果注意力和生成循环。"
    ],
    [
     "代码",
     "Harvard NLP · The Annotated Transformer",
     "https://nlp.seas.harvard.edu/annotated-transformer/",
     "核对矩阵形状与交叉注意力。"
    ],
    [
     "论文",
     "Su 等 · RoFormer",
     "https://arxiv.org/abs/2104.09864",
     "旋转怎样把相对位置引入点积。"
    ],
    [
     "论文",
     "Ainslie 等 · GQA",
     "https://arxiv.org/abs/2305.13245",
     "比较不同的查询头与键值头数量。"
    ],
    [
     "文档",
     "Hugging Face · Llama",
     "https://huggingface.co/docs/transformers/en/model_doc/llama",
     "对照现代解码器的配置与头数。"
    ],
    [
     "视频",
     "Stanford CME 295 · 第 1 讲 Transformers，2026 秋",
     "https://www.youtube.com/watch?v=114i2Kz-LZA",
     "画出词元、嵌入、注意力三步。先猜注意力矩阵的行和列各是谁，再对照图示。"
    ]
   ],
   "quiz": [
    "翻译模型用中文译文去查德语原文。这一步交叉注意力的 Q、K、V 分别来自哪边？",
    [
     "中、德、德",
     "中、中、德",
     "德、中、中",
     "中、中、中"
    ],
    "中文侧发出查询。德语侧用键参与匹配，用值传回内容。三者都来自中文时，做的是译文自注意力。"
   ]
  },
  {
   "floor": 3,
   "problem": "Michi 要读完 1,024 个词元的长卷，Koko 还得继续报站。能在 350 毫秒内回出第一个词元，同时让报站间隔不超过 90 毫秒吗？",
   "rooms": [
    [
     "接收请求",
     "Request intake",
     "请求由客户端发出，包含要处理的提示词和生成设置。首词元延迟（TTFT）从发出请求一直计到收到第一个输出词元。",
     "中央处理器（CPU）通常先套用对话格式、分词，再把词元编号交给调度器。若此处排长队，即使图形处理器（GPU）算得很快，玩家也会等很久。",
     "按本关设定，准备花 20 毫秒，忽略网络和排队。首词元的 350 毫秒预算只剩 330 毫秒。"
    ],
    [
     "预填充",
     "Prefill",
     "模型先处理已知输入，把各层的键和值写进缓存。最后一个输入位置还会给出下一词元的候选分数。",
     "输入已经确定，许多位置能在同一层并行处理，但每个位置仍然只能看自己和前文。整卷连续占用显卡太久，Koko 就插不进来报站。",
     "每毫秒读 4 个词元，整卷要 1,024 ÷ 4 = 256 毫秒。若一口气读完，再让 Koko 用 20 毫秒报站，她要停顿 276 毫秒。"
    ],
    [
     "分块调度",
     "Chunked prefill",
     "调度器把长输入拆成小块，在块与块之间给正在生成的请求安排计算机会。",
     "后块要读取前块留下的键值缓存（KV cache），所以跨块仍能保留上下文。这里让两只猫轮流使用显卡，真实引擎也可以把预填充和解码放进同一批。",
     "拆成 4 块，每块 256 个词元，用 64 毫秒。每块后报站一次，最长间隔变成 64 + 20 = 84 毫秒。"
    ],
    [
     "采样与解码",
     "Sampling and decoding",
     "采样根据候选分数选出词元。首个词元来自预填充的结果，后续解码再把新词元接回输入，继续预测下一个。",
     "等最后一块读完就能给 Michi 回第一个词元，因此只算前三次穿插报站。块拆得越小，Koko 越少停顿，但 Michi 可能等得更久。",
     "首词元用时 20 + 256 + 3 × 20 = 336 毫秒，两项目标都达标。若改成 8 块，报站间隔降到 52 毫秒，首词元却要 416 毫秒。"
    ]
   ],
   "terms": [
    [
     "提示词",
     "Prompt",
     "模型本次接收的输入，可以包含系统指令、对话历史和当前问题。"
    ],
    [
     "中央处理器",
     "Central Processing Unit (CPU)",
     "常负责请求解析、分词、排队和下发运算，也可直接运行模型。"
    ],
    [
     "图形处理器",
     "Graphics Processing Unit (GPU)",
     "擅长并行处理许多相似的数值运算，常承担模型的矩阵乘法。"
    ],
    [
     "键值缓存",
     "Key–Value Cache (KV cache)",
     "各层保留已处理位置的键和值，让后续位置直接读取。"
    ],
    [
     "首词元延迟",
     "Time to First Token (TTFT)",
     "从客户端发出请求到拿到首个输出词元，包括排队、计算和传输。"
    ],
    [
     "词元间隔",
     "Inter-Token Latency (ITL)",
     "本关按每次发回一个词元计时，记录相邻两个词元抵达的时间差。查看最长间隔能发现偶发卡顿。"
    ],
    [
     "每输出词元耗时",
     "Time per Output Token (TPOT)",
     "本关用首词元之后的平均间隔。总时长减去 TTFT，再除以输出词元数减一。只输出一个时没有可平均的间隔。"
    ],
    [
     "输出吞吐量",
     "Output Token Throughput",
     "在同一测量时段内，把所有请求生成的词元相加再除以秒数。"
    ],
    [
     "有效吞吐量",
     "Goodput",
     "此处只把满足延迟目标的请求计入每秒完成量，需先声明达标条件。"
    ],
    [
     "预填充",
     "Prefill",
     "对提示词做前向计算，建立缓存，最后一个位置给出第一个输出词元的分数。"
    ],
    [
     "解码",
     "Decode",
     "逐步处理新词元，并把新产生的键和值接到缓存末尾。"
    ]
   ],
   "sources": [
    [
     "中文",
     "从零到 SGLang · 推理入门",
     "https://datawhalechina.github.io/zero-to-sglang/ch/part1/第2章_推理入门.html",
     "沿着第一个输出词元追踪一遍。哪一段把整份提示读完，哪一段只接收新词元？"
    ],
    [
     "论文",
     "Agrawal 等 · Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve",
     "https://www.usenix.org/conference/osdi24/presentation/agrawal",
     "从长输入造成的生成停顿入手，了解分块预填充如何给解码留出机会。"
    ],
    [
     "视频",
     "USENIX OSDI ’24 · Sarathi-Serve",
     "https://www.youtube.com/watch?v=S8rq3pYboZY",
     "论文作者讲解两种计算阶段如何共享一张显卡。"
    ],
    [
     "文档",
     "NVIDIA · LLM Inference Benchmarking: Fundamental Concepts",
     "https://developer.nvidia.com/blog/llm-benchmarking-fundamental-concepts/",
     "查看延迟示意图，核对首词元是否计入平均间隔。"
    ],
    [
     "文档",
     "vLLM · Optimization and Tuning",
     "https://docs.vllm.ai/en/stable/configuration/optimization/#chunked-prefill",
     "在 Chunked Prefill 一节看每轮词元预算怎样影响预填充与解码。"
    ],
    [
     "文档",
     "OpenAI · Latency optimization",
     "https://developers.openai.com/api/docs/guides/latency-optimization",
     "什么算用户看到的第一段文字？从点击发送开始，还要把检索和工具调用的耗时放在哪一段？"
    ]
   ],
   "quiz": [
    "四枚词元在第 300、320、340、460 毫秒抵达。只要求每个相邻间隔 ≤ 90 毫秒。该怎样验收？",
    [
     "未达标，最长间隔 120 毫秒",
     "达标，平均间隔约 53 毫秒",
     "未达标，首枚等待 300 毫秒",
     "达标，最短间隔 20 毫秒"
    ],
    "三个间隔是 20、20、120 毫秒。要求逐个达标，平均值会掩盖最后的停顿。首枚等待单独计时。"
   ]
  },
  {
   "floor": 4,
   "problem": "厨房每轮要搬 14 GB 权重，传菜窗和灶台只能升级一处。Michi 该选带宽翻倍，还是算力翻倍？",
   "rooms": [
    [
     "权重入显存",
     "Weight loading",
     "权重是训练后保留下来的数值。显存容量决定显卡同时能装下多少数据。",
     "运行时除了权重，还要给临时计算结果和键值缓存留空间。先算容量，才能判断模型能否按原精度完整放在一张卡上。",
     "70 亿个权重，每个占 2 字节，合计 140 亿字节，即 14 GB。一张容量为 16 GB 的卡，放完权重只剩 2 GB。"
    ],
    [
     "搬运权重",
     "Memory transfer",
     "显存带宽衡量每秒能在显存和计算单元之间传送多少字节。",
     "模型装进显存后，各层仍要把权重读到计算单元附近。单请求解码时，如果权重装不进更快的片上缓存，每一步就可能重新读一遍。",
     "假设每轮恰好读 14 GB，带宽为 2.8 TB/s，即 2,800 GB/s。只算搬运，至少要 14 ÷ 2,800 = 0.005 秒，也就是 5 毫秒。"
    ],
    [
     "矩阵乘加",
     "Matrix multiplication",
     "矩阵乘法用一组权重把输入向量变成输出向量。每个输出分量都要把多对数相乘，再把积相加。",
     "显卡能同时计算许多输出分量。多条请求一起计算时，读进来的同一组权重可以服务多个向量，每搬一字节就能做更多运算。",
     "只看一行权重 [2, 3]，输入 [4, 1] 得到 2 × 4 + 3 × 1 = 11。再来一行输入 [1, 2]，同一组权重算出 8。"
    ],
    [
     "定位瓶颈",
     "Roofline analysis",
     "屋顶线模型用算力和带宽分别估算速度上界。换成耗时，就要看哪项要求的最低时间更长。",
     "即使搬运与计算完全重叠，一轮也必须等较慢的一项结束。若两者无法充分重叠，实测还会更慢。",
     "设计算至少用 2 毫秒，搬运至少用 5 毫秒。只把算力翻倍，下界仍是 5 毫秒。只把带宽翻倍，下界降到 2.5 毫秒。"
    ]
   ],
   "terms": [
    [
     "模型权重",
     "Model weights",
     "训练学到的数值，推理时通常固定。稠密模型在每个位置会用到绝大多数权重。"
    ],
    [
     "显存容量",
     "Device memory capacity",
     "设备可存储的数据总量。GB 以十亿字节计，GiB 以 2³⁰ 字节计。"
    ],
    [
     "高带宽内存",
     "High Bandwidth Memory (HBM)",
     "通过宽接口向计算芯片持续供给数据，常见于数据中心加速卡。"
    ],
    [
     "显存带宽",
     "Memory bandwidth",
     "每秒可搬运的字节数。标称峰值只给出上限，实际还受访存方式影响。"
    ],
    [
     "浮点运算量",
     "Floating-point operations (FLOPs)",
     "一次计算需要执行的浮点运算次数。一次乘法加一次加法通常按两次计。"
    ],
    [
     "峰值算力",
     "Peak compute throughput",
     "理想条件下每秒最多完成的运算数。比较时要保持数值精度和运算类型一致。"
    ],
    [
     "算术强度",
     "Arithmetic intensity",
     "运算次数除以搬运字节数，单位为 FLOPs/字节。复用同一份权重通常能提高它。"
    ],
    [
     "带宽受限",
     "Memory-bandwidth bound",
     "数据供应限制速度。增加计算单元可能收效很小。"
    ],
    [
     "算力受限",
     "Compute bound",
     "计算单元完成运算需要的时间占主导。只提升带宽未必见效。"
    ]
   ],
   "sources": [
    [
     "中文",
     "从零到 SGLang · GPU 入门",
     "https://datawhalechina.github.io/zero-to-sglang/ch/part1/第3章_GPU入门.html",
     "追踪数据从显存到计算单元的路径。模型装得下，为什么仍有可能读不够快？"
    ],
    [
     "论文",
     "Williams 等 · Roofline: An Insightful Visual Performance Model for Floating-Point Programs and Multicore Architectures",
     "https://www2.eecs.berkeley.edu/Pubs/TechRpts/2008/EECS-2008-134.html",
     "查看屋顶线模型如何把算力与内存带宽放在同一张图中。"
    ],
    [
     "文档",
     "Google DeepMind · All About Rooflines",
     "https://jax-ml.github.io/scaling-book/roofline/",
     "跟着算术强度和矩阵乘法算例，推导耗时下界。"
    ],
    [
     "文档",
     "NVIDIA · H100 GPU",
     "https://www.nvidia.com/en-us/data-center/h100/",
     "规格表区分 H100 SXM 和 NVL。机关采用 SXM 的 3.35 TB/s，厨房例题的 2.8 TB/s 是另设的条件。"
    ],
    [
     "作业",
     "Stanford CS336 · Assignment 2, Systems",
     "https://github.com/stanford-cs336/assignment2-systems",
     "先读系统作业的基准测试要求。想比较两组算子，应该预热几轮、何时同步？"
    ]
   ],
   "quiz": [
    "算一轮至少要 8 毫秒，搬运至少要 5 毫秒，两者完全重叠。只把算力翻倍，新下界是多少？",
    [
     "5 毫秒",
     "4 毫秒",
     "9 毫秒",
     "8 毫秒"
    ],
    "计算缩短到 4 毫秒，仍要等搬运完成。9 毫秒对应两段串行，4 毫秒漏掉了新的带宽瓶颈。"
   ]
  },
  {
   "floor": 5,
   "problem": "书斋只剩零散空格。Michi 想让模型记住前文，Koko 想把 7、9、17 个位置的三份笔记都放进书架，怎样两者兼顾？",
   "rooms": [
    [
     "保留旧记录",
     "Caching under causal attention",
     "因果注意力让每个位置只读取自己和更早的位置。键（K）用于匹配，值（V）携带要取回的信息。",
     "在固定模型、固定位置规则和相同前缀下，追加词元不会改变旧位置能看见什么。因此旧位置每层算好的 K 和 V 可以保留。",
     "第一份笔记已有 7 个位置。追加第 8 个时，第 3 个位置仍只看第 1 至 3 个位置，所以它的 K 和 V 不用重算。"
    ],
    [
     "读写缓存",
     "KV cache update",
     "键值缓存（KV cache）按层保存各位置的 K 和 V。处理新位置时，每层只为新位置计算查询（Q）、键和值。",
     "新查询与可见的键匹配，再加权汇总对应的值。旧查询已经用完，后续匹配需要的是旧键和值。省掉重复计算后，完整注意力仍要读取越来越长的历史。",
     "处理第 8 个位置时，每层追加 1 组 K 和 V。新查询可用前 7 组加当前 1 组，共 8 组，结果用于预测第 9 个词元。"
    ],
    [
     "核算字节",
     "KV memory footprint",
     "一个位置的缓存大小，取决于层数、键值头数、每头维度，以及每个数占用的字节。",
     "分组查询注意力（GQA）让每组查询头共享一套键和值。32 个查询头若均分成 8 组，就只需 8 个键值头。计算存储量时要数实际保存的键值头，并分别计入 K 和 V 两份数据。",
     "设模型有 32 层，每层 8 个键值头，每头 128 维，每个数 2 字节。每个位置占 2 × 32 × 8 × 128 × 2 = 131,072 字节，即 128 KiB。"
    ],
    [
     "按块存放",
     "PagedAttention",
     "分页注意力让缓存以固定大小的块分散存放。块表记录每一段逻辑位置实际存在哪个物理块。",
     "写满一块才申请下一块，读取时按表找到对应数据，仍按原顺序计算注意力。小块能少留一些尾部空位，但需要管理更多表项。",
     "三份原始笔记分别长 7、9、17，每块 8 格，独占时需 1 + 2 + 3 = 6 块。48 格只用 33 格，空 15 格。改成每块 4 格共占 40 格，空 7 格。"
    ]
   ],
   "terms": [
    [
     "因果遮罩",
     "Causal mask",
     "让后文位置无法影响当前输出。注意力权重归一化之前先排除这些位置。"
    ],
    [
     "查询",
     "Query (Q)",
     "当前位置用来匹配可见键的向量。不同头可以发出不同查询。"
    ],
    [
     "键",
     "Key (K)",
     "每个可见位置提供的匹配向量，其与查询的相似度参与决定读取权重。"
    ],
    [
     "值",
     "Value (V)",
     "每个位置提供的内容向量。注意力输出是这些向量的加权和。"
    ],
    [
     "键值缓存",
     "Key–Value Cache (KV cache)",
     "按层保存已有位置的键和值，让下一步复用。占用通常随保留的上下文长度增长。"
    ],
    [
     "分组查询注意力",
     "Grouped-Query Attention (GQA)",
     "将多个查询头分成若干组，同一组共享键和值，减少存储和读取量。"
    ],
    [
     "每头维度",
     "Head dimension",
     "单个注意力头内向量的长度。本关假设键和值维度相同。"
    ],
    [
     "块表",
     "Block table",
     "记录请求的逻辑块编号与实际显存块之间的对应关系。"
    ],
    [
     "内部碎片",
     "Internal fragmentation",
     "已经分配、却还没用上的块内空间。独占末块剩下的空格无法直接装入别的请求。"
    ],
    [
     "多查询注意力",
     "Multi-query Attention (MQA)",
     "所有查询头共用一套键和值。分组查询注意力在它和普通多头之间折中。"
    ]
   ],
   "sources": [
    [
     "中文",
     "从零到 SGLang · KV Cache",
     "https://datawhalechina.github.io/zero-to-sglang/ch/part1/第4章_推理的核心数据结构入门.html",
     "顺着第 4 个位置的例子画出第 5 个位置。旧的键与值留在哪里，新增了多少？"
    ],
    [
     "文档",
     "Hugging Face · How caching works",
     "https://huggingface.co/docs/transformers/en/cache_explanation",
     "从因果遮罩推导为什么能保留旧键值，再看缓存更新的张量形状。"
    ],
    [
     "论文",
     "Ainslie 等 · GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints",
     "https://aclanthology.org/2023.emnlp-main.298/",
     "看论文第一幅图，比较多头、分组查询与多查询如何共享键值。"
    ],
    [
     "论文",
     "Kwon 等 · Efficient Memory Management for Large Language Model Serving with PagedAttention",
     "https://arxiv.org/pdf/2309.06180#page=6",
     "图 6 给出了块表如何把逻辑块映射到不连续的显存位置。"
    ],
    [
     "文档",
     "Google DeepMind · All About Transformer Inference",
     "https://jax-ml.github.io/scaling-book/inference/",
     "从单个输出词元的采样过程追踪各层缓存，比较计算和读写开销。"
    ],
    [
     "视频",
     "Stanford CME 295 · 第 5 讲 LLM Systems，2026 秋",
     "https://www.youtube.com/watch?v=25KIyaeI_Fg",
     "把 KV 缓存和 FlashAttention 画在同一张图上。分别省去了哪些重复计算或显存读写？"
    ]
   ],
   "quiz": [
    "分组查询模型有 32 个查询头、8 个键值头。误把 32 代入缓存公式，其余量都正确。估算值是实际值的多少？",
    [
     "4 倍",
     "2 倍",
     "1 倍",
     "四分之一"
    ],
    "4 个查询头共享一组键和值。存储按 8 组计，错算成 32 组就会估到实际值的 4 倍。K 和 V 都已计入两种算法。"
   ]
  },
  {
   "floor": 6,
   "problem": "狸猫掌柜每秒收到 5 单，做一单平均用 2 秒。Michi 看见灶上平均只有 10 单，Koko 却数到 40 张未交的取餐签，另外 30 单在哪儿？",
   "rooms": [
    [
     "装载模型",
     "Model loading",
     "推理引擎负责载入模型权重和分词器，准备计算资源，并安排请求执行。第一次载入模型的等待称为冷启动。",
     "若每次测试都从不同的初始状态开始，就难以区分加载和生成各用了多久。先记录一次冷启动，再让同一模型保持就绪，单独测持续服务。",
     "假设首次请求耗时 11 秒，其中 3 秒用于加载。若其他环节不变，模型就绪后相同请求需 8 秒。后面只看就绪后的服务。"
    ],
    [
     "发出请求",
     "API request",
     "应用程序接口（API）约定了请求和响应的格式。客户端指定模型并发送提示词，服务端处理后返回文本和计时信息。",
     "用相同的模型、提示词与输出上限，才能比较不同配置。若要测首词元延迟，客户端还应开启流式返回，记录第一个有效内容抵达的时间。",
     "向 Ollama 的 /api/generate 发出请求。若服务端 60 秒内共收到 300 次请求，到达率是 300 ÷ 60 = 5 个/秒。回答可能还没写完，另数完成量。"
    ],
    [
     "分段计时",
     "Latency breakdown",
     "一个请求从到达到完成的时间称为停留时间。这里把它分成排队等待和实际处理两段。",
     "要区分等待和计算，需要在服务端分别记录到达、开始执行和完成的时刻。引擎返回的生成计时只覆盖部分流程，不能代替用户的总等待。",
     "本店平均排队 6 秒、处理 2 秒，合计 8 秒。实测时，Ollama 的 eval_count × 10⁹ ÷ eval_duration 给出生成速率（枚/秒），因为时长用纳秒计。这个数无法告诉你排了多久。"
    ],
    [
     "清点在途",
     "Little’s law",
     "利特尔法则把长期平均在途数量、平均到达率和平均停留时间联系起来。稳定系统里，三者满足 L = λ × W。",
     "计时边界和计数边界要一致。算整家店就从取号算到交单，算队伍就只看等待时间。若队伍持续增长，不能把一次短测当作稳态。",
     "平均在途 5 × 8 = 40 单。其中等待 5 × 6 = 30 单，处理中 5 × 2 = 10 单。40 张签不能直接推出显卡同时在算 40 单。"
    ]
   ],
   "terms": [
    [
     "推理引擎",
     "Inference engine",
     "接收输入、组织模型计算并管理缓存和生成状态的软件。"
    ],
    [
     "冷启动",
     "Cold start",
     "服务尚未就绪时首次请求可能额外承担的模型载入、内存准备或编译时间。"
    ],
    [
     "应用程序接口",
     "Application Programming Interface (API)",
     "客户端与服务端约定的调用方式。接口相似的引擎也可能支持不同模型名和参数。"
    ],
    [
     "流式返回",
     "Streaming",
     "生成过程中分多次返回内容。一次网络传输可能包含多个词元。"
    ],
    [
     "到达率",
     "Arrival rate (λ)",
     "单位时间进入指定系统边界的请求数。计算时要先说明是否计入被拒绝的请求。"
    ],
    [
     "停留时间",
     "Time in system (W)",
     "请求在所选边界内停留的时长。按整条服务链路计时，通常包含等待和执行。"
    ],
    [
     "在途请求",
     "In-flight requests",
     "已进入系统且尚未完成的请求，既有正在等待的，也有正在计算的。"
    ],
    [
     "基准测试",
     "Benchmarking",
     "按固定工作负载反复测量，比较延迟、吞吐量和错误率。"
    ]
   ],
   "sources": [
    [
     "中文",
     "从零到 SGLang · 部署第一个服务",
     "https://datawhalechina.github.io/zero-to-sglang/ch/part0/Part0-部署你的第一个SGLang服务.html",
     "想跑 SGLang 时先核对 GPU 与版本要求。没有合适设备，也可以看示例请求，标出服务地址和模型名。"
    ],
    [
     "文档",
     "Ollama · Quickstart",
     "https://docs.ollama.com/quickstart",
     "从本地启动模型，再对照示例发出请求。"
    ],
    [
     "文档",
     "Ollama · Generate a response",
     "https://docs.ollama.com/api/generate",
     "核对请求字段和流式输出选项。"
    ],
    [
     "文档",
     "Ollama · Usage",
     "https://docs.ollama.com/api/usage",
     "区分模型加载、提示词处理和输出生成的计时字段，注意纳秒单位。"
    ],
    [
     "论文",
     "John D. C. Little · A Proof for the Queuing Formula: L = λW",
     "https://bpb-us-e1.wpmucdn.com/sites.mit.edu/dist/9/2055/files/2020/05/ContentServer.pdf",
     "MIT 保存的 1961 年原文。读印刷页 383 的式 (1)，再看 387 页如何把边界缩小到等候队列。"
    ],
    [
     "实操",
     "vLLM · Quickstart",
     "https://docs.vllm.ai/en/stable/getting_started/quickstart/",
     "对照离线批处理和在线服务两个示例。模型第一次加载的时间应该记在哪一段？"
    ]
   ],
   "quiz": [
    "每秒稳定接收 5 单。平均排队从 6 秒降到 2 秒，每单处理仍用 2 秒。平均在途量减少多少？",
    [
     "减少 20 单",
     "减少 10 单",
     "减少 30 单",
     "减少 40 单"
    ],
    "每单少等 4 秒，平均少了 5 × 4 = 20 单。处理中的 10 单保持不变，排队中的从 30 单降到 10 单。"
   ]
  },
  {
   "floor": 7,
   "problem": "列车只有两个座位，A、B、C、D 分别还要坐 2、6、2、2 站。Koko 想让最后一位也在第 6 轮结束时到达，Michi 该在哪几站换人？",
   "rooms": [
    [
     "排队入批",
     "Batch formation",
     "批处理把多个请求放进同一轮计算，让显卡用同一组模型权重处理多条输入。每条请求保留自己的上下文。",
     "一起算能分摊读取权重的开销，但每条回答长短不同。要看清空座的代价，先固定座位数和每轮推进量。",
     "设所有人都已做完预填充，缓存够用。每轮每人生成 1 个词元，A 和 B 先上车，C、D 依次在站台等。共需 2 + 6 + 2 + 2 = 12 个座位轮次。"
    ],
    [
     "静态批次",
     "Static batching",
     "静态批处理在一批请求结束前不接纳新成员。本例里，提早完成的人会留下暂时无法复用的座位。",
     "固定的名单容易安排计算，但一个长回答就会拖住一整批。此时还有人排队，空出来的座位却帮不上忙。",
     "第 2 轮 A 完成，等 B 在第 6 轮完成后 C、D 才能上车，直到第 8 轮才全员到达。共 16 个座位轮次，空了 4 个，占 25%。"
    ],
    [
     "逐轮补位",
     "Continuous batching",
     "连续批处理以一轮模型计算为调度边界。每轮结束后移出完成的请求，把可用名额让给新请求。",
     "调度器检查候选请求、每轮词元预算和剩余缓存，再决定能否补位。长请求保存已有状态继续走，新乘客不用等整批结束。",
     "第 2 轮后 A 换成 C，第 4 轮后 C 换成 D。B 占用第二个座位走完 6 轮，D 与 B 同时结束，12 个座位轮次全部用上。"
    ],
    [
     "回收缓存",
     "KV block reclamation",
     "每位乘客的键值缓存通过块表定位到显存。请求完成时，引擎可以释放它对这些块的引用。",
     "有座位不代表有足够的显存。独占且不再使用的块可交给新请求，其他活跃请求仍在共享的块必须保留。新输入还可能需要预填充。",
     "若 A 原来占 2 块，其中 1 块还被 B 引用，A 离开只腾出 1 块。若 C 至少要 2 块且没有其他余量，第 3 轮就不能按原计划上车。"
    ]
   ],
   "terms": [
    [
     "批处理",
     "Batching",
     "合并多条请求的一部分计算。模型参数可以共享，各请求的注意力上下文仍要隔离。"
    ],
    [
     "批大小",
     "Batch size",
     "此处指同一轮参加计算的请求数。它与本轮处理的词元总数是两个量。"
    ],
    [
     "迭代",
     "Iteration",
     "一次调度并执行模型计算的过程。本例每轮只做常规解码。"
    ],
    [
     "迭代级调度",
     "Iteration-level scheduling",
     "每轮结束都允许调整活跃名单，让已完成的请求及时退出。"
    ],
    [
     "词元预算",
     "Token budget",
     "一轮最多处理多少个词元。长输入可能需要拆到多轮才能完成预填充。"
    ],
    [
     "分页注意力",
     "PagedAttention",
     "通过块表访问分散存放的键值缓存，使显存块可以按需分配。"
    ],
    [
     "引用计数",
     "Reference count",
     "记录某块仍被多少使用者持有。计数归零后才能安全地重新分配给其他数据。"
    ],
    [
     "空转比例",
     "Idle slot fraction",
     "本关用空座轮次除以全部座位轮次，不能直接当作硬件空闲时间比例。"
    ]
   ],
   "sources": [
    [
     "中文",
     "从零到 SGLang · 连续批处理与调度",
     "https://datawhalechina.github.io/zero-to-sglang/ch/part2/第6章_ContinuousBatching与调度.html",
     "画出三个长短不一的请求。空出一个位置时，新请求能否立即加入，还得检查哪种资源？"
    ],
    [
     "论文",
     "Yu 等 · Orca: A Distributed Serving System for Transformer-Based Generative Models",
     "https://www.usenix.org/conference/osdi22/presentation/yu",
     "看迭代级调度怎样改变请求进入和退出一批计算的时机。"
    ],
    [
     "视频",
     "USENIX OSDI ’22 · Orca",
     "https://www.youtube.com/watch?v=Ob9PPLxETYU",
     "对照论文作者的讲解，理解长回答为何会拖住短回答。"
    ],
    [
     "文档",
     "vLLM 团队 · vLLM: Easy, Fast, and Cheap LLM Serving with PagedAttention",
     "https://vllm.ai/blog/2023-06-20-vllm",
     "对照分页动画，看显存块的分配、共享和回收。"
    ],
    [
     "论文",
     "Kwon 等 · Efficient Memory Management for Large Language Model Serving with PagedAttention",
     "https://arxiv.org/abs/2309.06180",
     "结合块表和共享示例，理解为什么空出一个请求名额并不足以接纳另一个请求。"
    ],
    [
     "讲义",
     "Stanford CS336 · 第 10 讲 Inference，2026 春",
     "https://cs336.stanford.edu/lectures/?trace=lecture_10",
     "在 Handling dynamic workloads 段落找出批内长度不同和请求陆续到达的影响。"
    ]
   ],
   "quiz": [
    "两座列车依次接 A、B、C、D，分别要 6、6、2、2 轮。忽略预填充。逐轮补位比静态批次少用几轮？",
    [
     "0 轮",
     "2 轮",
     "4 轮",
     "6 轮"
    ],
    "A、B 同时结束，之前没有空位可补。两种方案都要 6 + 2 = 8 轮。只看最长和最短的差距，无法判断收益。"
   ]
  },
  {
   "floor": 8,
   "problem": "十位乘客都带着同一份 900 词元的须知，各自的编号和提问合计 100 个词元。Michi 怎样安排车票内容，才能少读重复段落又不串错问题？",
   "rooms": [
    [
     "排列输入",
     "Prompt layout",
     "前缀是从第一个词元开始、按顺序连续相同的一段输入。前缀缓存保存这段输入在模型各层产生的键和值。",
     "后文的表示依赖前文，即使句子后来又相同，之前不同的内容也可能改变它的表示。只有在语义和权限允许时，才把不变的内容放在易变内容前面。",
     "若从第一个编号起就不同，十次都要处理 1,000 个词元，共 10,000 个。把相同须知放在前面，每份就有 900 个相同的起始词元。"
    ],
    [
     "查找前缀",
     "RadixAttention",
     "基数树把连续相同的一段词元压在同一条边上，到内容不同处再分出支路。SGLang 的 RadixAttention 利用它查找可复用的键值缓存。",
     "从树根沿词元编号往下匹配，遇到分歧就停。复用还要求模型和适配器等配置一致、缓存仍在，并且请求处于允许共享的范围。",
     "假设首次读完后缓存一直保留，后 9 位乘客都能沿着共同的 900 个词元找到树干，之后才各自分叉。"
    ],
    [
     "复用缓存",
     "Prefix cache reuse",
     "命中后，引擎直接使用旧键值，只为未命中的后缀执行新的预填充。",
     "每个人的问题仍要计算，也可以读取前文的键和值。回答还要继续解码，所以少处理的输入词元比例不能直接当作总耗时降幅。",
     "按单词元粒度复用，第一人算 1,000 个，后 9 人各算 100 个。总计 1,900 个，少了 8,100 个，省下 81% 的输入位置计算。"
    ],
    [
     "核对整块",
     "Full-block matching",
     "另一种实现用块来查找前缀。vLLM 给每个完整块建立索引，匹配时也要考虑此前所有块的内容。",
     "只复用完整块时，分叉前没凑满的那部分也要重算。还要区分共同开头和完整请求。若提示完全相同但只存了 KV，生成首枚还需要末位置的分数，vLLM 的常规路径会留出末位置重算，按块对齐时可能重算整个末块。",
     "改用每块 16 个词元，且第 901 个就分叉。900 个中只能完整复用 56 × 16 = 896 个。后 9 人各算 104 个，总计 1,936 个。"
    ]
   ],
   "terms": [
    [
     "系统提示词",
     "System prompt",
     "规定模型行为和上下文的输入部分。实际匹配取决于模板处理后的词元序列。"
    ],
    [
     "前缀缓存",
     "Prefix caching",
     "跨请求复用相同开头产生的键值，通常减少预填充计算。"
    ],
    [
     "最长公共前缀",
     "Longest common prefix (LCP)",
     "从开头逐个比较，直到第一次不同之前，两条序列连续一致的部分。"
    ],
    [
     "基数树",
     "Radix tree",
     "压缩共同路径的树结构。新请求可在已有边的中间分叉。"
    ],
    [
     "缓存命中",
     "Cache hit",
     "所需数据可从现有缓存取用。请求级命中率和词元级命中率的分母不同。"
    ],
    [
     "缓存淘汰",
     "Cache eviction",
     "空间不足时移除可回收数据，之后再次需要时可能必须重算。"
    ],
    [
     "最近最少使用",
     "Least Recently Used (LRU)",
     "优先淘汰较久未使用的候选项。仍在使用的块不能随意覆盖。"
    ],
    [
     "缓存隔离",
     "Cache isolation",
     "让不同信任范围内的请求各用自己的缓存。即使数据相同，也要遵守隔离策略。"
    ],
    [
     "基数树注意力",
     "RadixAttention",
     "将词元序列按共同前缀组织为树，复用路径上已计算的键值缓存。"
    ]
   ],
   "sources": [
    [
     "中文",
     "从零到 SGLang · RadixAttention 与前缀缓存",
     "https://datawhalechina.github.io/zero-to-sglang/ch/part2/第8章_RadixAttention与前缀缓存.html",
     "从同一段工具说明出发，改动开头或末尾的一个编号。画出两棵树，看看分叉从哪一格开始。"
    ],
    [
     "论文",
     "Zheng 等 · SGLang: Efficient Execution of Structured Language Model Programs",
     "https://arxiv.org/abs/2312.07104",
     "阅读 RadixAttention 部分，了解如何自动复用请求之间的键值。"
    ],
    [
     "文档",
     "LMSYS · Fast and Expressive LLM Inference with RadixAttention and SGLang",
     "https://www.lmsys.org/blog/2024-01-17-sglang/",
     "图 4 分九步演示基数树分叉、共享和缓存淘汰。"
    ],
    [
     "代码",
     "vLLM · KVCacheManager.get_computed_blocks",
     "https://github.com/vllm-project/vllm/blob/main/vllm/v1/core/kv_cache_manager.py",
     "检索 recompute the last token，核对完整命中后重算末位置与整块对齐的条件。"
    ],
    [
     "文档",
     "vLLM · Automatic Prefix Caching",
     "https://docs.vllm.ai/en/stable/design/prefix_caching/",
     "查看整块缓存、父块依赖、缓存隔离与回收机制。"
    ],
    [
     "文档",
     "OpenAI · Prompt caching",
     "https://developers.openai.com/api/docs/guides/prompt-caching#how-prefix-matching-works",
     "先看精确前缀匹配，再查模型对应的最短长度。用相同开头和不同尾部，请求一定会命中吗？"
    ],
    [
     "文档",
     "Anthropic · Prompt caching",
     "https://platform.claude.com/docs/en/build-with-claude/prompt-caching",
     "比较缓存断点、有效期与命中计数。不要把某一家服务的条件直接套到另一家。"
    ]
   ],
   "quiz": [
    "两份提示前 31 枚相同，第 32 枚不同，之后又相同。只复用从开头起连续的完整 16 枚块。第二份能跳过几枚？",
    [
     "16 枚",
     "31 枚",
     "32 枚",
     "15 枚"
    ],
    "首块 16 枚完全匹配。第二块只有前 15 枚相同，不能算整块，后面的块也有不同的前文。"
   ]
  },
  {
   "floor": 9,
   "problem": "云船只给权重留了 48 GB。Michi 能带走 700 亿参数的模型，还能让它准确抄出航标编号吗？",
   "rooms": [
    [
     "估算体积",
     "Weight Storage",
     "权重（Weight）是模型学到的数值。位宽（Bit Width）决定存一个数需要多少位。",
     "固定参数个数时，位宽越小，读入权重所需的字节越少。先算权重净体积，再算运行时还要留多少显存。",
     "按十进制算，700 亿 × 16 位 ÷ 8 = 140 GB。改成 8 位还要 70 GB，4 位只要 35 GB。"
    ],
    [
     "校准刻度",
     "Calibration",
     "量化（Quantization）把连续数值映射到有限的刻度。相邻刻度的间距叫缩放系数（Scale）。",
     "共用刻度的权重越多，极端值越容易把刻度拉得太开，挤掉小数之间的差异。分组能让每组单独选刻度，激活感知权重量化（AWQ）还会用校准输入找出影响大的通道并调整缩放。",
     "先试一种简单的对称刻度。若一组最大绝对值为 1.4，选用 −7 到 7 的整数格，间距就是 1.4 ÷ 7 = 0.2。"
    ],
    [
     "舍入打包",
     "Rounding and Packing",
     "舍入（Rounding）把权重映到最近的整数格。反量化（Dequantization）用格号和刻度恢复近似值。",
     "这里零点取 0，先除以间距，再舍入，超出范围就截到边界。两个 4 位格号可以装进一个字节，计算时还要读回本组的刻度。",
     "权重 0.53 ÷ 0.2 = 2.65，舍入得 3。恢复后是 3 × 0.2 = 0.60，绝对误差为 0.07。"
    ],
    [
     "验收质量",
     "Quality Evaluation",
     "验收要在相同题目、硬件和生成设置下，对比量化前后的任务质量、延迟与显存。",
     "低位格式能省空间，实际速度还取决于硬件和计算程序能否高效处理这种格式。用没参加校准的样本检测难题，才能发现重要细节的损失。",
     "若每 128 个权重另存一个 2 字节刻度，仅刻度就约 1.09 GB。假设 100 道航标题至少答对 99 道，压缩后只对 97 道，就算装得下也要换方案。"
    ]
   ],
   "terms": [
    [
     "仅权重量化",
     "Weight-Only Quantization",
     "降低权重位宽，激活值仍可用较高精度。W4A16 表示 4 位权重和 16 位激活。"
    ],
    [
     "低位整数",
     "4-bit Integer (INT4)",
     "4 位可以表示 16 种编码。示例的对称刻度只使用 15 个值，留一个编码不用。"
    ],
    [
     "半精度浮点数",
     "16-bit Floating Point (FP16)",
     "每个数占 2 字节，含符号、指数和尾数部分，常作量化对照。"
    ],
    [
     "缩放系数",
     "Scale",
     "将整数格号还原到原数值范围的乘数。较小间距减少舍入误差，也缩小可覆盖范围。"
    ],
    [
     "零点",
     "Zero Point",
     "实数 0 映射到的整数。线性反量化的近似值为（格号 − 零点）× 缩放系数。"
    ],
    [
     "分组大小",
     "Group Size",
     "共享一套量化参数的权重个数。组越小，每个权重分摊的元数据通常越多。"
    ],
    [
     "激活值",
     "Activation",
     "模型处理当前输入时产生的中间数值。同样的权重误差，乘上较大的输入激活时影响可能更大。"
    ],
    [
     "校准",
     "Calibration",
     "用代表性输入估计数值范围或通道重要性。评测应另留样本。"
    ],
    [
     "激活感知权重量化",
     "Activation-aware Weight Quantization (AWQ)",
     "利用输入激活统计来选择通道缩放，减小重要权重的量化误差。"
    ],
    [
     "训练后量化",
     "Post-Training Quantization (PTQ)",
     "在模型完成训练后压缩其数值表示。GPTQ 会利用近似二阶信息补偿逐步量化引起的误差。"
    ]
   ],
   "sources": [
    [
     "中文",
     "从零到 SGLang · 量化与低精度推理",
     "https://datawhalechina.github.io/zero-to-sglang/ch/part3/第2章_量化与低精度推理.html",
     "把位宽从 16 改为 4。先估算权重空间，再找额外的比例因子与精度代价。"
    ],
    [
     "文档",
     "ONNX · QuantizeLinear",
     "https://onnx.ai/onnx/operators/onnx__QuantizeLinear.html",
     "查看 Summary 中的缩放、零点、舍入、饱和范围和分组。"
    ],
    [
     "论文",
     "Lin 等 · AWQ: Activation-aware Weight Quantization for On-Device LLM Compression and Acceleration",
     "https://arxiv.org/abs/2306.00978",
     "2023 年预印本，后发表于 MLSys 2024。哪些通道更值得保护，校准用的输入又会怎样影响答案？"
    ],
    [
     "论文",
     "Frantar 等 · GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers",
     "https://arxiv.org/abs/2210.17323",
     "对照另一种训练后量化方法，理解逐步补偿误差。"
    ],
    [
     "视频",
     "MIT HAN Lab · EfficientML.ai Lecture 5 — Quantization (Part I)",
     "https://www.youtube.com/watch?v=Qg_3N8pdK9s",
     "从数值表示学起，再回来看为何需要缩放系数。"
    ],
    [
     "视频",
     "MIT 6.5940 · 第 6 讲 Quantization II，2026 秋",
     "https://www.youtube.com/watch?v=_sHTMuOQY5A",
     "接着第 5 讲，选一个低位表示方案，写下希望保留的质量指标。"
    ],
    [
     "研究",
     "Google Research · TurboQuant，2026",
     "https://research.google/blog/turboquant-redefining-ai-efficiency-with-extreme-compression/",
     "时间线把预印本放在 2025 年。这里讨论的是向量和缓存压缩，和本层压缩模型权重时的分母有什么不同？"
    ]
   ],
   "quiz": [
    "每组权重额外存一个 2 字节刻度，权重用 4 位。组大小从 128 减到 64，权重数能整除两者。哪项变化正确？",
    [
     "刻度字节翻倍，格号字节不变",
     "刻度字节减半，格号字节不变",
     "刻度字节不变，格号字节减半",
     "刻度字节翻倍，格号字节翻倍"
    ],
    "同样多的权重被分成两倍的组，刻度数量随之翻倍。每个格号仍占 4 位，总格号字节数不变。"
   ]
  },
  {
   "floor": 10,
   "problem": "Koko 先铺了四块桥板，Michi 验到第三块时发现它不稳。第四块能留吗，怎样换板才不改变答案的概率？",
   "rooms": [
    [
     "起草",
     "Draft Generation",
     "草稿模型（Draft Model）是能以较低成本提出候选词元的小模型。目标模型（Target Model）决定最终要遵循的输出概率。",
     "普通解码每次只写一个词元，长回复要反复调用目标模型。让小模型先逐个试写，把一串候选交给目标模型检查，才有机会减少昂贵的串行调用。",
     "设示例词表把「小猫／想／睡／了」切成 4 个词元。Koko 写「了」时已经假定前面是「小猫想睡」。"
    ],
    [
     "并行核验",
     "Parallel Verification",
     "核验（Verification）让目标模型只用每枚候选之前的前文，算出该候选在目标分布中的概率。",
     "候选已经写好，目标模型能一次处理多个位置。因果掩码（Causal Mask）确保每个预测只依赖它之前的内容。各位置可一起算，确认时仍按从左到右的顺序。",
     "第三个位置只用「小猫想」。假设这里只能选「睡」或「玩」，草稿概率分别是 0.8 和 0.2，目标概率则是 0.4 和 0.6。"
    ],
    [
     "拒绝校正",
     "Rejection Sampling",
     "拒绝采样（Rejection Sampling）能减少草稿中过于常见的答案，并把缺少的概率补给其他答案。",
     "对草稿抽出的词元，接受概率是 1 与「目标概率 ÷ 草稿概率」中较小的那个。首次拒绝时，对所有词元计算目标概率减去草稿概率，只留正数，再按比例重新抽一个。",
     "前两块已通过。「睡」的接受概率为 0.4 ÷ 0.8 = 0.5。若抽到 0.7 就拒绝，只有「玩」有正差，必补「玩」。最终「睡」占 0.8 × 0.5 = 0.4，「玩」占 0.2 + 0.8 × 0.5 = 0.6，正好恢复目标分布。"
    ],
    [
     "结算进度",
     "Commit and Advance",
     "提交（Commit）把核验通过的连续前缀和本轮新增的词元写入正式答案。",
     "出现拒绝后，后面的猜测依据已经改变，要一起丢掉。若全部通过，目标模型还能多给一个词元。忽略提前结束时，比较每轮总耗时与实际推进量才能判断收益。",
     "这一轮保留「小猫／想」，补「玩」，丢掉依赖「睡」的「了」，共走 3 步。若每轮都花 24 毫秒且平均推进 3 步，就是每词元 8 毫秒。"
    ]
   ],
   "terms": [
    [
     "投机解码",
     "Speculative Decoding",
     "先提出候选片段，再并行检查。收益来自减少顺序调用目标模型的次数。"
    ],
    [
     "草稿分布",
     "Draft Distribution (q)",
     "给定同一段前文，小模型为所有下一词元分配的概率。"
    ],
    [
     "目标分布",
     "Target Distribution (p)",
     "实际希望保留的下一词元概率，要按所选采样设置计算。"
    ],
    [
     "因果掩码",
     "Causal Mask",
     "让每个位置只能访问允许的历史信息，防止更晚的词元泄露到当前预测。"
    ],
    [
     "接受率",
     "Acceptance Rate",
     "日志里的总体接受率可用保留的草稿枚数除以全部提议枚数。机关用的是逐步条件概率，即前面都通过时，下一枚通过的机会。越靠后的候选还要先通过前面每一步。"
    ],
    [
     "校正分布",
     "Residual Distribution",
     "取每项 p − q 的正部，再除以正部总和。只有发生拒绝时才需要这一步。"
    ],
    [
     "归一化",
     "Normalization",
     "将非负数分别除以总和，使它们加起来等于 1，从而成为可抽样的概率。"
    ],
    [
     "前向计算",
     "Forward Pass",
     "输入经过模型各层得到预测结果的一次计算。核验多个位置的单次计算仍可能比普通一步更贵。"
    ]
   ],
   "sources": [
    [
     "中文",
     "从零到 SGLang · 投机解码",
     "https://datawhalechina.github.io/zero-to-sglang/ch/part2/第10章_投机解码.html",
     "找到 green 被拒绝的例子。沿着候选词元逐格检查，从哪一格起要重来？"
    ],
    [
     "论文",
     "Leviathan 等 · Fast Inference from Transformers via Speculative Decoding",
     "https://proceedings.mlr.press/v202/leviathan23a/leviathan23a.pdf",
     "第 2.3 节、算法 1 和附录 A.1 说明接受概率、拒绝校正和分布为何保持一致。"
    ],
    [
     "文档",
     "NVIDIA · An Introduction to Speculative Decoding for Reducing Latency in AI Inference",
     "https://developer.nvidia.com/blog/an-introduction-to-speculative-decoding-for-reducing-latency-in-ai-inference/",
     "从独立草稿模型读到轻量预测头，比较起草和核验开销。"
    ],
    [
     "代码",
     "vLLM · SpecDecodingProm",
     "https://docs.vllm.ai/en/stable/api/vllm/v1/spec_decode/metrics/",
     "比较总体接受率的分母（提议词元数）与平均推进量的分母（起草轮数）。"
    ],
    [
     "文档",
     "vLLM · How Speculative Decoding Boosts vLLM Performance by up to 2.8x",
     "https://vllm.ai/blog/spec-decode",
     "看不同负载下的性能实验，判断何时值得开启投机。"
    ],
    [
     "视频",
     "vLLM Office Hours #11 · Speculative Decoding in vLLM",
     "https://www.youtube.com/watch?v=eVJBFajJRIU",
     "对照小模型起草、重复片段查找和 EAGLE。哪一种更适合同一篇文档里的复制任务？"
    ],
    [
     "研究",
     "Google Research · Looking back at speculative decoding",
     "https://research.google/blog/looking-back-at-speculative-decoding/",
     "先猜能不能只保留两套模型预测相同的词元。再看文中如何用接受概率兼顾速度和输出分布。"
    ]
   ],
   "quiz": [
    "同一前缀下，草稿给「玩」的概率是 0.2，目标是 0.6。草稿已抽到「玩」，精确投机采样接受它的概率是多少？",
    [
     "100%",
     "20%",
     "60%",
     "约 33%"
    ],
    "接受概率取 1 和 0.6 ÷ 0.2 中较小者。0.2 是提出它的概率，0.6 是最终要保持的概率，两者都不同于提出后的接受概率。"
   ]
  },
  {
   "floor": 11,
   "problem": "Michi 发现齿轮每转 8 毫秒就停 4 毫秒。Koko 能把哪张工单提前写好，让四步推理更快结束？",
   "rooms": [
    [
     "拆解算子",
     "Operator Breakdown",
     "算子（Operator）描述要做的数学运算。内核（Kernel）是在图形处理器（GPU）上真正执行的程序。",
     "一个算子可以拆成多个内核，几个算子也能融合。先分清耗时来自发出任务、等数据还是执行计算，才能选对优化方法。",
     "一张工单需要中央处理器（CPU）准备 4 毫秒，随后 GPU 用 8 毫秒跑完其中的内核。若依次完成 4 张，总耗时为 4 × 12 = 48 毫秒。"
    ],
    [
     "追踪空隙",
     "Timeline Profiling",
     "性能分析器（Profiler）把 CPU 提交、数据复制、等待和 GPU 执行放到同一条时间轴上。",
     "看到空隙时，先检查下一步的输入是否已经准备好。若 GPU 一直在算注意力，可以另查显存搬运。分块注意力算法（FlashAttention）通过在片上分块处理减少中间数据读写。",
     "在 48 毫秒里，GPU 执行了 4 × 8 = 32 毫秒，占约 67%。假设剩下的 16 毫秒都在等 CPU 写工单。"
    ],
    [
     "重叠调度",
     "Overlap Scheduling",
     "重叠调度让 CPU 准备下一批任务时，GPU 还能处理当前批次。",
     "预先排队、分配空间等独立工作可以先做。若下一步需要刚生成的词元，就要在真正读取结果前等待对应计算结束，不能偷用尚未产出的值。",
     "假设准备工作全能提前。第 1 张从 0 到 4 毫秒准备，4 到 12 毫秒执行。第 2 张在 4 到 8 毫秒准备完，12 毫秒就能接上。"
    ],
    [
     "重放复测",
     "Graph Replay and Retest",
     "CUDA 图（CUDA Graphs）记录一组操作与依赖，之后一次提交即可重放。",
     "若时间线仍有大量短内核在等提交，重复形状适合尝试图重放。建图有成本，先预热，再按相同请求测量。已被重叠隐藏的时间不能重复扣掉。",
     "仅靠重叠，四步从 48 变成 4 + 4 × 8 = 36 毫秒。若重放只缩短第 2 到 4 张的准备时间，且原本都能提前完成，总耗时仍是 36 毫秒。"
    ]
   ],
   "terms": [
    [
     "中央处理器",
     "Central Processing Unit (CPU)",
     "这里负责排队、准备输入和向 GPU 提交工作。"
    ],
    [
     "图形处理器",
     "Graphics Processing Unit (GPU)",
     "擅长并行执行矩阵计算。时间线上设备有活动，并不保证所有计算单元都满载。"
    ],
    [
     "算子融合",
     "Operator Fusion",
     "把相邻运算放到同一程序中，可能省掉中间结果的写回和下次启动。"
    ],
    [
     "内核启动开销",
     "Kernel Launch Overhead",
     "把程序和参数交给 GPU 的成本。短内核特别多时，这部分可能占很大比例。"
    ],
    [
     "同步",
     "Synchronization",
     "确保使用某个结果前，生产它的工作已完成。等待过早会挡住其他原本能并行的工作。"
    ],
    [
     "高带宽内存",
     "High Bandwidth Memory (HBM)",
     "常用作加速卡的主显存。访问它与访问片上小容量存储的成本不同。"
    ],
    [
     "分块注意力",
     "FlashAttention",
     "分块读取查询、键和值，并在线更新归一化所需的统计量，避免在主显存保存完整的注意力分数矩阵。"
    ],
    [
     "图重放",
     "CUDA Graph Replay",
     "将已经实例化的操作图再次提交。工作形状变化较大时可能需要多份图或回退路径。"
    ],
    [
     "关键路径",
     "Critical Path",
     "决定任务最早何时完成的一串依赖。缩短其他能并行完成的工作，最终耗时可能保持不变。"
    ]
   ],
   "sources": [
    [
     "中文",
     "从零到 SGLang · 性能分析与时间线",
     "https://datawhalechina.github.io/zero-to-sglang/ch/part4/第2章_Profiling与Trace分析.html",
     "先分清 Benchmark、Profiling、Trace。看到时间线上的空隙时，还需要哪些证据才能归因给 CPU？"
    ],
    [
     "文档",
     "NVIDIA · Getting Started with CUDA Graphs",
     "https://developer.nvidia.com/blog/cuda-graphs/",
     "对照逐次同步、异步提交和图重放的时间线，区分启动与执行。"
    ],
    [
     "文档",
     "LMSYS · SGLang v0.4: Zero-Overhead Batch Scheduler, Cache-Aware Load Balancer, Faster Structured Outputs",
     "https://lmsys.org/blog/2024-12-04-sglang-v0-4/",
     "调度器部分展示如何把下一批的 CPU 准备与 GPU 执行重叠。"
    ],
    [
     "论文",
     "Dao 等 · FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness",
     "https://arxiv.org/abs/2205.14135",
     "查看分块与在线归一化怎样减少显存读写。"
    ],
    [
     "视频",
     "Stanford MLSys · FlashAttention — Tri Dao",
     "https://www.youtube.com/watch?v=gMOAud7hZg4",
     "听作者解释注意力矩阵的读写开销及分块方案。"
    ],
    [
     "实操",
     "PyTorch · Accelerating PyTorch with CUDA Graphs",
     "https://pytorch.org/blog/accelerating-pytorch-with-cuda-graphs/",
     "核对捕获与重放的约束。输入形状或内存地址变化，为什么可能需要另一张执行图？"
    ]
   ],
   "quiz": [
    "每步先准备 4 毫秒，再由 GPU 算 8 毫秒。后续步骤有 3 毫秒准备可提前，另 1 毫秒必须等上一步完成。四步最快多久？",
    [
     "39 毫秒",
     "36 毫秒",
     "40 毫秒",
     "48 毫秒"
    ],
    "第一步要 12 毫秒。之后每步还要 1 + 8 毫秒，共 12 + 3 × 9 = 39 毫秒。36 毫秒假设全部准备都能提前。"
   ]
  },
  {
   "floor": 12,
   "problem": "两张卡接到的专家任务分别有 10 份和 2 份。Koko 想帮忙分担，怎么保证每个词元还交给原来那位专家？",
   "rooms": [
    [
     "模型切分",
     "Model Partitioning",
     "混合专家模型（Mixture of Experts，MoE）在一层里准备多组可选的前馈网络，每组称为一位专家。",
     "模型太大时，可把同一层的矩阵切开，或把不同层分给不同设备。专家并行（EP）还有另一种分法，把完整的专家分别放到多张卡上。",
     "先看一层只有两位专家的模型。专家甲的权重放在卡 A，专家乙放在卡 B。一批有 12 个词元，每个只选一位专家。"
    ],
    [
     "专家路由",
     "Expert Routing",
     "路由器（Router）读取每个词元此刻的向量，算出各位专家的得分。前 k 名选择（Top-k）只激活其中几位。",
     "按词元选专家，模型能拥有很大的总容量，同时控制单个词元的计算量。不同输入偏好的专家可能相同，单靠卡的数量无法保证负载均衡。",
     "12 个词元中，10 个选甲，2 个选乙。若每个任务都需 1 个时间单位且每张卡串行计算，最快也要等忙的那张卡用完 10 个单位。"
    ],
    [
     "跨卡分发",
     "Token Dispatch",
     "分发（Dispatch）把词元的中间向量发到对应专家所在的卡。副本（Replica）保存同一位专家的相同权重。",
     "把热门专家复制到空闲卡，就能在不改变专家选择的前提下分担请求。副本占显存，跨卡传输也有成本。",
     "在卡 B 多放一份甲。原来选甲的 10 个任务中，6 个交给卡 A，4 个交给卡 B。卡 B 还要处理乙的 2 个任务。"
    ],
    [
     "合并结果",
     "Output Combination",
     "合并（Combine）把结果送回原词元的位置。每个词元若选了多位专家，通常还要按路由权重加权求和。",
     "整批进入下一层前要等相关结果到齐。负载均衡要比较最慢设备省下的时间和新增加的通信时间。",
     "两卡各算 6 个任务，计算阶段由 10 缩至 6。若不重叠的额外通信花 2 个单位，总计 8，净省 2。若额外通信花 5 个单位，反而更慢。"
    ]
   ],
   "terms": [
    [
     "混合专家",
     "Mixture of Experts (MoE)",
     "用路由器为输入挑选部分专家。总参数量影响存储，每词元激活量主要影响计算。"
    ],
    [
     "前馈网络",
     "Feed-Forward Network (FFN)",
     "逐位置变换向量的网络。许多混合专家模型把这一部分换成可选专家。"
    ],
    [
     "专家并行",
     "Expert Parallelism (EP)",
     "把不同专家放在不同设备上，送出输入向量并收回对应结果。"
    ],
    [
     "专家负载均衡",
     "Expert Parallel Load Balancing (EPLB)",
     "根据专家的实际负载调整物理放置或副本数，减少忙卡拖延全批的情况。"
    ],
    [
     "张量并行",
     "Tensor Parallelism (TP)",
     "把同一层的矩阵分片，不同设备各算一部分，再通信得到所需结果。"
    ],
    [
     "流水线并行",
     "Pipeline Parallelism (PP)",
     "把连续层分成多个阶段，各阶段处理不同批次时可以并行。"
    ],
    [
     "数据并行",
     "Data Parallelism (DP)",
     "在推理中各组设备独立接收不同请求。每组能运行模型，组内还可组合其他并行方式。"
    ],
    [
     "全互换通信",
     "All-to-All Communication",
     "一组设备各自把不同数据发给其他设备，常用于跨卡交换专家的输入和输出。"
    ],
    [
     "激活参数量",
     "Active Parameter Count",
     "处理一个词元时实际参与计算的参数数量。即使当前词元不使用某些专家，之后仍可能选中它们。"
    ]
   ],
   "sources": [
    [
     "中文",
     "从零到 SGLang · 多进程与张量并行",
     "https://datawhalechina.github.io/zero-to-sglang/ch/part2/第9章_多进程与张量并行.html",
     "对着同一层的切分图，标出每张卡负责的权重，以及必须通过通信交换的结果。"
    ],
    [
     "论文",
     "DeepSeek-AI · DeepSeek-V3 Technical Report",
     "https://arxiv.org/abs/2412.19437",
     "对照文中的总参数量和单个词元激活参数量，再读第 2 节的专家路由。"
    ],
    [
     "文档",
     "vLLM · Expert Parallel Deployment",
     "https://docs.vllm.ai/en/stable/serving/expert_parallel_deployment/",
     "查看专家负载均衡、冗余专家与显存开销。"
    ],
    [
     "文档",
     "vLLM · Parallelism and Scaling",
     "https://docs.vllm.ai/en/stable/serving/parallelism_scaling/",
     "比较按层切分与层内切分适合的设备配置。"
    ],
    [
     "视频",
     "vLLM Office Hours #29 · Scaling MoE with llm-d",
     "https://www.youtube.com/watch?v=0Ec2dBUbrjY",
     "一组专家分散到更多卡上时，哪些工作能并行，哪些词元需要跨设备传递？"
    ],
    [
     "图解",
     "Hugging Face · Mixture of Experts Explained",
     "https://huggingface.co/blog/moe",
     "先看负载均衡一节。如果每个词元都挑同一位专家，稀疏计算还会遇到什么瓶颈？"
    ]
   ],
   "quiz": [
    "某枚词元只选中专家甲。卡 B 上也有一份权重相同的甲。怎样利用副本又保留原来计算的含义？",
    [
     "只选一份甲，按原权重合并输出",
     "两份甲各算一次，直接相加输出",
     "改用空闲的乙，保持路由权重不变",
     "只选一份甲，把路由权重减半"
    ],
    "副本让同一个函数能在不同位置执行。重复相加会把甲的贡献算两次，减半则会少算，改用乙还会改变函数。"
   ]
  },
  {
   "floor": 13,
   "problem": "Michi 每读一卷长信，Koko 已经开始的回信就卡住。分两桌处理能省 80 毫秒，交接 3 GB 笔记还划算吗？",
   "rooms": [
    [
     "请求分流",
     "Request Dispatch",
     "预填充与解码分离（Prefill–Decode Disaggregation）把读完输入和逐步续写分给不同的实例。",
     "长提示的整段计算可能占住设备，让正在续写的请求等上一轮。分开调度后，两边各自排队，也要安排谁把已读的内容交给谁。",
     "在同一批流量下，假设其他开销相同，把两阶段分开能让这封信少等 80 毫秒。先把它记为交接前的最大收益。"
    ],
    [
     "预填充",
     "Prefill",
     "预填充把提示词送过模型，得到首个输出词元所需的预测结果，并记录各层的键值缓存（KV Cache）。",
     "后续解码还要访问原来每个位置的键和值。若只给下一桌送去首个词元，下一桌通常还得重读整段提示。",
     "假设模型有 30 层、每层 10 个键值头、每头 100 维、每个数 2 字节。含键和值，25,000 个输入词元共占 2 × 30 × 10 × 100 × 2 × 25,000 = 30 亿字节。"
    ],
    [
     "缓存交接",
     "KV Transfer",
     "缓存交接是把续写所需的键和值送到解码设备。有效带宽（Effective Bandwidth）是实测单位时间内真正送达的数据量。",
     "把缓存字节数除以有效带宽，就能估算搬运时间。另计排队、连接与同步开销。可与计算重叠的部分，只把实际阻塞下一步的时间计入延迟。",
     "按十进制算，这批缓存是 3 GB。有效带宽 10 GB/s 时要 300 毫秒，50 GB/s 时要 60 毫秒。若网络标的是 400 Gb/s，先除以 8 才是理论 50 GB/s。"
    ],
    [
     "解码回传",
     "Decode and Stream",
     "解码（Decode）从最新词元和已有缓存继续计算，不断追加新的键和值，并逐步发回结果。",
     "如果第一桌已经发出首词元，交接过慢仍会拖长首个和第二个词元之间的间隔。分别检查首词元延迟和续写间隔，避免只看到开头变快。",
     "忽略固定开销和重叠。快链路净省 80 − 60 = 20 毫秒，慢链路多花 300 − 80 = 220 毫秒。要有净收益，有效带宽必须高于 3 ÷ 0.08 = 37.5 GB/s。"
    ]
   ],
   "terms": [
    [
     "预填充与解码分离",
     "Prefill–Decode Disaggregation (PD)",
     "把两个阶段放到独立的计算资源池中，分别调整容量和并行策略。"
    ],
    [
     "键值缓存",
     "Key–Value Cache (KV Cache)",
     "保存各层此前位置的键和值，供后续注意力查询使用。"
    ],
    [
     "键值头",
     "Key–Value Head (KV Head)",
     "提供一组键和值的注意力头。多个查询头可共享同组键和值，估算缓存要数实际存储的键值头。"
    ],
    [
     "有效带宽",
     "Effective Bandwidth",
     "有用数据量除以实际传输时间。多路流量共享链路时，通常达不到标称线速。"
    ],
    [
     "远程直接内存访问",
     "Remote Direct Memory Access (RDMA)",
     "允许跨机器直接读写已安排好的内存区域，减少主机参与。链路拥塞仍会增加传输时间。"
    ],
    [
     "分块预填充",
     "Chunked Prefill",
     "把长提示拆成多段，穿插已有请求的解码任务。可以在同一实例内缓解长请求的干扰。"
    ],
    [
     "多级键值缓存",
     "Tiered KV Cache",
     "把暂时不用的缓存放在主存或更远的存储层。下次命中时要比较搬回和重算的时间。"
    ],
    [
     "首词元延迟",
     "Time to First Token (TTFT)",
     "从发出请求到收到第一个有效输出词元所用的时间。"
    ],
    [
     "词元间隔",
     "Inter-Token Latency (ITL)",
     "相邻输出之间的等待时间。流式接口若合并多个词元，看到的可能是两批输出之间的间隔。"
    ]
   ],
   "sources": [
    [
     "中文",
     "从零到 SGLang · 分离预填充和解码",
     "https://datawhalechina.github.io/zero-to-sglang/ch/part3/第5章_PrefillDecode分离.html",
     "假如 GPU 已经有空，请求却都在等 KV 传输，这时多加一块卡能帮上忙吗？"
    ],
    [
     "论文",
     "Zhong 等 · DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving",
     "https://www.usenix.org/conference/osdi24/presentation/zhong-yinmin",
     "看两个阶段为何互相干扰，跨设备交接又如何影响资源安排。"
    ],
    [
     "论文",
     "Qin 等 · Mooncake: Trading More Storage for Less Computation — A KVCache-centric Architecture for Serving LLM Chatbot",
     "https://www.usenix.org/conference/fast25/presentation/qin",
     "看多层存储怎样减少重复计算，以及何时需要传输缓存。"
    ],
    [
     "文档",
     "vLLM · Disaggregated Prefilling",
     "https://docs.vllm.ai/en/stable/features/disagg_prefill/",
     "查看预填充实例和解码实例的连接方式及适用限制。"
    ],
    [
     "视频",
     "USENIX OSDI ’24 · DistServe",
     "https://www.youtube.com/watch?v=WwJvecXOeUA",
     "跟着作者的架构图，追踪请求从读题到续写的移交。"
    ],
    [
     "视频",
     "USENIX FAST ’25 · Mooncake",
     "https://www.youtube.com/watch?v=-Lpx9QuCEsw",
     "先看多级存储放在哪里，再和 DistServe 对照。把一段旧上下文搬回来，比重新计算更快吗？"
    ]
   ],
   "quiz": [
    "3 GB 缓存经 25 GB/s 的链路传输，其中 50 毫秒能与计算重叠。拆分原本可省 80 毫秒，最终耗时怎样变？",
    [
     "缩短 10 毫秒",
     "增加 40 毫秒",
     "缩短 50 毫秒",
     "增加 70 毫秒"
    ],
    "传输共需 120 毫秒，其中只有 70 毫秒会增加等待。净省 80 − 70 = 10 毫秒。多花 40 毫秒对应完全不能重叠。"
   ]
  },
  {
   "floor": 14,
   "problem": "镜鲤记得 Koko 的上半段故事，可它的渡口排满了船。Michi 要去哪个渡口，才能更早听到下一句？",
   "rooms": [
    [
     "请求入口",
     "Request Gateway",
     "请求入口（Gateway）检查请求能交给哪些模型副本（Replica）。每份副本可以独立生成回答。",
     "相同模型的不同副本可能处理过不同对话，拥有不同缓存。先保留符合模型版本和访问范围要求的候选，再比较速度。",
     "有 8 个同规格副本。如果随机等概率选择，其中只有甲还保留可复用的前缀，命中机会为 1 ÷ 8 = 12.5%。"
    ],
    [
     "前缀匹配",
     "Prefix Matching",
     "前缀（Prefix）是从开头起连续一致的词元序列，匹配部分对应的键值缓存（KV Cache）有机会直接复用。",
     "在相同模型和缓存条件下，先前的词元会影响后续状态。中间换了一个词，后面即使字面相同也不能直接接着复用。路由器可用树形索引估计各处能命中的长度。",
     "假设前 900 个词元命中，只剩 100 个要读。假设甲从开始处理到给出首词元需 30 毫秒，没缓存的乙要 160 毫秒。"
    ],
    [
     "负载比较",
     "Load-Aware Scoring",
     "负载感知路由（Load-Aware Routing）把预计排队时间和本次计算时间一起纳入决策。",
     "缓存节省的是重复计算。若为了命中它必须多排更久的队，首个词元反而更晚。这里假定两边网络时间相同。",
     "甲需等 200 毫秒，总计 200 + 30 = 230 毫秒。乙不用排队，总计 160 毫秒。选乙，能早 70 毫秒看到开头。"
    ],
    [
     "派发反馈",
     "Dispatch and Feedback",
     "派发（Dispatch）将请求交给选中的副本。反馈（Feedback）用真实的队列、命中和首词元延迟更新下一次判断。",
     "队列会缩短，缓存也可能被淘汰。短时变化可改道，若所有副本持续排长队，还要给加载和预热新副本留时间。",
     "当甲只排 40 毫秒时，预计 40 + 30 = 70 毫秒。若乙仍空闲，甲最多能多等 130 毫秒才打平。"
    ]
   ],
   "terms": [
    [
     "模型副本",
     "Model Replica",
     "能独立服务一份请求的模型实例。副本可能由多张卡共同组成。"
    ],
    [
     "轮询派发",
     "Round Robin",
     "按固定顺序循环派发请求。能均分请求数量，不能保证每份请求的计算量相同。"
    ],
    [
     "缓存感知路由",
     "Cache-Aware Routing",
     "结合可复用缓存的位置和当前负载选副本。元数据过期会使估计失准。"
    ],
    [
     "前缀树",
     "Trie",
     "从树根开始共享相同的开头，在不同词元处分叉。压缩前缀树（Radix Tree）能把连续的单支路径合成一条边。"
    ],
    [
     "缓存淘汰",
     "Cache Eviction",
     "空间不够时回收旧缓存。先前命中的请求下一次可能需要重算。"
    ],
    [
     "会话亲和",
     "Session Affinity",
     "优先将同一会话送回原副本，便于复用。遇到热点时可能造成排队。"
    ],
    [
     "自动扩缩容",
     "Autoscaling",
     "根据负载指标增加或减少服务实例。监控排队和延迟比单看设备忙碌时间更贴近用户体验。"
    ],
    [
     "冷启动",
     "Cold Start",
     "新副本准备好接请求前，通常需要加载权重、分配缓存和预热计算程序。"
    ]
   ],
   "sources": [
    [
     "中文",
     "从零到 SGLang · 横向扩展",
     "https://datawhalechina.github.io/zero-to-sglang/ch/part3/第4章_横向扩展.html",
     "把请求发给一个副本，与把模型内部的词元发给专家，分别由谁决定？先区分这两种路由。"
    ],
    [
     "论文",
     "Preble · Efficient Distributed Prompt Scheduling for LLM Serving",
     "https://arxiv.org/abs/2407.00023",
     "查看全局调度怎样在提示词复用和多设备负载之间取舍。"
    ],
    [
     "文档",
     "LMSYS · SGLang v0.4: Zero-Overhead Batch Scheduler, Cache-Aware Load Balancer, Faster Structured Outputs",
     "https://lmsys.org/blog/2024-12-04-sglang-v0-4/",
     "缓存感知负载均衡部分解释如何用近似树预测各副本的前缀命中。"
    ],
    [
     "文档",
     "Kubernetes · Horizontal Pod Autoscaling",
     "https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/",
     "查阅自定义指标与扩缩容控制循环，理解扩容为何不会即时生效。"
    ],
    [
     "视频",
     "vLLM Office Hours #32 · Intelligent Inference Scheduling with vLLM and llm-d",
     "https://www.youtube.com/watch?v=gaoNMdsfOPg",
     "跟着推理网关为一条请求选副本。要判断哪台更快，除了缓存命中还需要什么信息？"
    ],
    [
     "实测",
     "llm-d · Sticky Until Saturated，2026 年 8 月",
     "https://llm-d.ai/blog/sticky-until-saturated-token-aware-routing",
     "先找出有缓存的副本何时饱和，再看如何用词元负载校准阈值。机器变了，原阈值还能沿用吗？"
    ]
   ],
   "quiz": [
    "甲命中后要算 30 毫秒。乙要排 50 毫秒、再算 160 毫秒。网络耗时相同。甲排多久时两者打平？",
    [
     "180 毫秒",
     "130 毫秒",
     "210 毫秒",
     "80 毫秒"
    ],
    "乙一共需 210 毫秒。减去甲的 30 毫秒计算，余下 180 毫秒可用于排队。130 毫秒是两队等待时间的差额。"
   ]
  },
  {
   "floor": 15,
   "problem": "两套设备一小时都能送 1,000 封回信，便宜的那套却总让客人等到关门。Koko 该按哪张账单付钱？",
   "rooms": [
    [
     "设定目标",
     "Service Level Objectives",
     "服务等级目标（Service Level Objective，SLO）把用户能接受的体验写成可检查的条件。",
     "一封信可能开头来得很快，后面却半天不动。先确定任务质量底线，再分别规定首词元延迟（TTFT）和首个之后的平均每词元耗时（TPOT）。",
     "本店自定目标为首词元在 300 毫秒内到达，之后平均每个词元不超过 40 毫秒。每封信都至少有两个输出词元。"
    ],
    [
     "回放流量",
     "Workload Replay",
     "流量回放（Workload Replay）按相同的到达节奏和输入、输出长度分布，把一批任务交给两套方案。",
     "每次等上一封写完才发下一封，会漏掉高峰排队。按预定时间发出请求，记录发送、首词元、末词元时刻和实际词元数，失败和超时也要保留。",
     "两套方案在一小时内各收到并完成同样的 1,000 个请求。对其中一封，发出记为 0 毫秒，首词元在 240 毫秒到达，第 6 个也是最后一个，在 420 毫秒到达。"
    ],
    [
     "判定达标",
     "Per-Request Compliance",
     "达标吞吐量（Goodput）是单位时间内同时满足指定条件的请求数。",
     "首个词元已经计入首词元延迟，剩下 n − 1 个词元才用于估算平均续写时间。逐条判断同一请求的各项条件，才能知道有多少封信都达标。",
     "这封信的首词元延迟为 240 毫秒，平均每词元耗时为 (420 − 240) ÷ (6 − 1) = 36 毫秒，两项都通过。若两套方案质量相同，甲每小时 500 封达标，乙有 900 封。"
    ],
    [
     "核算成本",
     "Cost per Qualified Request",
     "每千次达标请求成本（Cost per 1,000 Qualified Requests）是总费用除以达标数再乘 1,000。",
     "计算费用时要包括迟到请求占用的资源。只有按相同流量、质量、时间窗口和成本范围比较，才知道哪项优化真正省钱。",
     "只算租卡费，甲每小时 2 美元，折合 2 ÷ 500 × 1,000 = 4 美元。乙 3 美元，折合 3 ÷ 900 × 1,000 ≈ 3.33 美元。乙每千封达标回信少花约 0.67 美元。"
    ]
   ],
   "terms": [
    [
     "服务等级目标",
     "Service Level Objective (SLO)",
     "用测量口径、阈值和观察窗口描述服务目标。不同产品可以设不同阈值。"
    ],
    [
     "首词元延迟",
     "Time to First Token (TTFT)",
     "客户端从发出请求到收到首个有效输出词元的时间，可包括网络、排队和预填充。"
    ],
    [
     "平均每词元耗时",
     "Time per Output Token (TPOT)",
     "本关取首个之后的平均值。只有一个输出词元时没有续写间隔，应单独处理。"
    ],
    [
     "词元间隔",
     "Inter-Token Latency (ITL)",
     "观测相邻输出之间的间隔。一次传回多个词元时，流式数据块的间隔和逐词元平均用时可能不同。"
    ],
    [
     "端到端延迟",
     "End-to-End Latency (E2EL)",
     "从请求发出到回复完成的总时长。本关以收到末词元的时刻为终点。"
    ],
    [
     "达标吞吐量",
     "Goodput",
     "在测量窗口内，同时满足所设目标的完成请求数除以窗口时长。"
    ],
    [
     "第 99 百分位数",
     "99th Percentile (p99)",
     "把延迟从短到长排列，观察接近最慢 1% 的分界。单项分位数不能说明两项条件由哪些请求同时满足。"
    ],
    [
     "开放式负载",
     "Open-Loop Workload",
     "按预定到达过程发送请求，避免服务变慢时测试端也自动减速，掩盖排队。"
    ],
    [
     "基准测试",
     "Benchmark",
     "固定工作负载与评价方法，才有可比较的性能和质量数据。"
    ],
    [
     "每秒请求数",
     "Requests per second (RPS)",
     "每秒到达、完成、达标的请求数有不同含义，报告时注明统计口径。"
    ]
   ],
   "sources": [
    [
     "中文",
     "从零到 SGLang · 怎样做基准测试",
     "https://datawhalechina.github.io/zero-to-sglang/ch/part1/第5章_Benchmark入门.html",
     "把场景、模型、硬件和输入长度写进实验表。均值相同的两组服务，哪一组 P95 更长？"
    ],
    [
     "文档",
     "MLCommons · Llama 2 70B: An MLPerf Inference Benchmark for Large Language Models",
     "https://mlcommons.org/2024/03/mlperf-llama2-70b/",
     "对照在线场景的请求到达方式、首词元和后续延迟指标。游戏阈值为教学设定。"
    ],
    [
     "文档",
     "vLLM · Benchmark CLI",
     "https://docs.vllm.ai/en/stable/benchmarking/cli/",
     "查看指标定义，尤其是流式输出一次携带多个词元时 ITL 与 TPOT 的差异。"
    ],
    [
     "文档",
     "vLLM · bench serve",
     "https://docs.vllm.ai/en/stable/cli/bench/serve/",
     "查找 --goodput 选项，了解怎样同时设置多个以毫秒为单位的目标。"
    ],
    [
     "视频",
     "vLLM Office Hours #56 · GuideLLM v0.7",
     "https://www.youtube.com/watch?v=dQAByb7N5QQ",
     "用推理与智能体轨迹构造负载。如果把多轮工具调用压成一次短对话，哪些等待会消失？"
    ],
    [
     "实操",
     "NVIDIA · AIPerf，LLM 综合基准测试",
     "https://docs.nvidia.com/aiperf/latest/getting-started/ai-perf-comprehensive-llm-benchmarking",
     "对照请求数和并发数，找到原始记录。用同一批请求重算首词元的百分位。"
    ],
    [
     "研究",
     "Anthropic · Demystifying evals for AI agents",
     "https://www.anthropic.com/research/demystifying-evals-for-ai-agents",
     "进入雪团篇前，区分运行轨迹和任务结果。一次工具调用成功，凭什么判断整封信送对了地方？"
    ],
    [
     "视频",
     "Stanford CME 295 · 第 7 讲 LLM Evaluation，2026 秋",
     "https://www.youtube.com/watch?v=uoSynlTDyMs",
     "试着给雪团设计一个成功标准，再看规则评测、模型裁判与过度优化基准的风险。"
    ]
   ],
   "quiz": [
    "100 单都通过质量检查。90 单首枚准时，85 单续写准时，5 单两项都迟到。有几单能计入达标吞吐？",
    [
     "80 单",
     "85 单",
     "75 单",
     "90 单"
    ],
    "至少一项准时的有 95 单。把两项人数相加，重复计算了同时准时的订单，所以共有 90 + 85 − 95 = 80 单同时通过。"
   ]
  }
];
