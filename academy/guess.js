/* 每层第 3 幕的「先猜」：猜得够准才算通关。
   每道题由种子生成参数，猜偏了可以换一组数字再猜。答案按页面里同样的理想模型估算，是教学近似。
   g(r) 返回 {q 题目, h 提示, u 单位, min, max, log 是否对数滑块, step, ans 答案, tol 容差（相对值，abs 为真时是绝对值）, abs, ex 揭晓后的解释} */
(function(){
const pick=(r,a)=>a[Math.floor(r()*a.length)];
const f1=x=>x>=100?Math.round(x).toLocaleString():x>=10?x.toFixed(1):x.toFixed(2);
const H100={F:989e12,BW:3.35e12};
window.GUESS={
p1:r=>{const d=pick(r,[0.5,1,2,3]);const ans=100/(1+Math.exp(-d));
 return {q:`只有两个候选词，logit 相差 ${d}，经过 softmax，分数高的那个词概率是多少？`,h:'softmax 只看差值：p = 1 / (1 + e^(−差值))。',u:'%',min:50,max:100,step:0.5,ans,tol:6,abs:1,
 ex:`实际约 ${ans.toFixed(1)}%。softmax 把分数变成概率。模型根据这些概率采样，或直接选分数最高的词。`}},
p2:r=>{const [nm,L,kvh]=pick(r,[['Llama-3-8B',32,8],['Llama-3-70B',80,8],['Qwen2.5-7B',28,4]]);const b=2*L*kvh*128*2;
 return {q:`${nm}（${L} 层、${kvh} 个 KV 头、头维度 128、FP16）每个 token 的 KV 要占多少 KiB？`,h:'2（K 和 V）× 层数 × KV 头数 × 头维度 × 2 字节。',u:'KiB',min:10,max:1000,log:1,ans:b/1024,tol:.25,
 ex:`实际 ${f1(b/1024)} KiB。这里 1 KiB 等于 1,024 字节。固定层数、头维度和精度后，KV 头数减半，缓存数据量也减半。`}},
p3:r=>{const gb=pick(r,[16,70,140]);const ms=gb*1e9/H100.BW*1e3;
 return {q:`把 ${gb} GB 的权重从 H100 显存完整读一遍（带宽约 3.35 TB/s），最快要多少毫秒？`,h:'时间 = 字节数 / 带宽。',u:'ms',min:1,max:200,log:1,ans:ms,tol:.25,
 ex:`约 ${f1(ms)} ms。这里给定单请求、每步都从显存读取这些权重。若合批的一次读取能服务多个请求，摊到每枚输出的字节数会下降。`}},
f1:r=>{const ttft=pick(r,[150,300,600]),tpot=pick(r,[15,25,40]),n=pick(r,[100,300,500]);const ans=ttft+(n-1)*tpot;
 return {q:`第一枚词元要等 ${ttft} ms，之后每枚间隔 ${tpot} ms。生成 ${n} 个 token 一共要多少毫秒？`,h:'第一枚已经算在首词元延迟里。之后还有 n−1 个间隔。',u:'ms',min:500,max:30000,log:1,ans,tol:.2,
 ex:`约 ${ans.toLocaleString()} ms。这组固定速率下，首枚之后共用 ${(n-1)*tpot} ms。实际的占比还会随排队、输入长度和输出长度变化。`}},
f2:r=>{const P=pick(r,[500,1000,2000,4000]);const dec=16e9/H100.BW,pre=Math.max(2*P*8e9/H100.F,dec);const ans=pre/dec;
 return {q:`8B 模型在 H100 上，一次 prefill ${P.toLocaleString()} 个 token 的用时，大约是 decode 一步的几倍？`,h:'decode 一步卡在读 16 GB 权重；prefill 卡在算力：2 × token 数 × 参数量 / 989 TFLOPS。',u:'倍',min:1,max:20,log:1,ans,tol:.3,
 ex:`约 ${f1(ans)} 倍，可它处理了 ${P.toLocaleString()} 个 token。平均到每个 token，prefill 比 decode 便宜几百倍：同一次读权重被几千个 token 共享。`}},
f3:r=>{const P=pick(r,[16,32,100]),S=pick(r,[48,64,100]);let a=0;for(let j=0;j<S;j++)a+=P+j;const c=P+S-1;
 return {q:`prompt 有 ${P} 个 token，要再生成 ${S} 个。如果什么都不存，每一步都把前面全部 token 重新过一遍模型，一共要算多少份 token？`,h:'第 k 步要算 P + k 份。',u:'份',min:200,max:20000,log:1,ans:a,tol:.25,
 ex:`一共 ${a.toLocaleString()} 份。把算过的 K 和 V 存下来，只要 ${c} 份：第一步算完 prompt，之后每步只算 1 个新 token。这就是 KV Cache（键值缓存），代价是这些 K、V 一直占着显存。`}},
f4:r=>{const c=pick(r,[8,32,64]),t=pick(r,[20,30,50]);const ans=c*1000/t;
 return {q:`${c} 个请求同时在 decode，每个请求每 ${t} ms 出一个 token。这台机器每秒总共出多少 token？`,h:'吞吐 = 并发数 × 每个请求每秒的 token 数。',u:'token/s',min:50,max:10000,log:1,ans,tol:.2,
 ex:`约 ${Math.round(ans).toLocaleString()} token/s。吞吐看总量，TPOT 看单个人的体验，两个指标要一起看。`}},
f5:r=>{const [nm,F,BW]=pick(r,[['A100',312e12,2.0e12],['H100',989e12,3.35e12],['B200',2250e12,8e12]]);const ans=F/BW;
 return {q:`${nm} 算力约 ${F/1e12} TFLOPS、带宽约 ${BW/1e12} TB/s。每批只读一遍 FP16 权重，忽略 KV 和其他开销。按峰值算，算力和带宽在多大的批量下打平？`,h:'decode 每个 token 每个参数算 2 次、读 2 字节，算术强度约等于批大小；拐点 = 算力 / 带宽。',u:'',min:10,max:1000,log:1,ans,tol:.25,
 ex:`约 ${Math.round(ans)}。批小于这个数时 GPU 算力闲着，在等数据，这就是 Roofline 的拐点。实际还要考虑 KV 读取和排队时间。`}},
f6:r=>{const ctx=pick(r,[4096,8192,16384]);const free=80e9*0.9-16e9,kv=2*32*8*128*2;const ans=Math.floor(free/(kv*ctx));
 return {q:`一张 80 GB 显卡、显存利用率 0.9，跑 Llama-3-8B（FP16 权重 16 GB，每 token KV 128 KiB）。每个请求上下文 ${ctx.toLocaleString()} 枚，剩余显存全给 KV，最多放下几个完整请求？`,h:'剩下 56 GB。按 1 GB 等于十亿字节、1 KiB 等于 1,024 字节计算，最后向下取整。',u:'个',min:5,max:300,log:1,ans,tol:.25,
 ex:`最多 ${ans} 个。真实部署还需预留工作区，设置并发上限时要一起检查上下文长度。`}},
f7:r=>{const L=pick(r,[[20,40,60,500],[100,120,800,90],[30,30,30,600,40,50,20,25]]);const ans=L.reduce((a,b)=>a+b,0)/(L.length*Math.max(...L))*100;
 return {q:`静态批里有 ${L.length} 个请求，输出长度分别是 ${L.join('、')} 个 token。每轮每个位置最多生成一枚，整批等到最长的请求跑完。实际用掉了多少比例的位置？`,h:'利用率 = 所有请求的 token 之和 / （请求数 × 最长长度）。',u:'%',min:0,max:100,step:0.5,ans,tol:8,abs:1,
 ex:`只有约 ${ans.toFixed(0)}%。这个比例表示批内位置利用率，不能当成 GPU 利用率。连续批处理（Continuous Batching）每一步都让跑完的请求离开、新请求补进来。`}},
f8:r=>{const L=pick(r,[200,500,900]);const ans=(1-L/2048)*100;
 return {q:`每个请求按最大长度 2048 预留 KV 显存，可请求平均只用到 ${L} 个 token。预留的显存浪费了多少？`,h:'浪费 = 1 − 实际长度 / 预留长度。',u:'%',min:0,max:100,step:0.5,ans,tol:8,abs:1,
 ex:`约 ${ans.toFixed(0)}%。若每块 16 枚且请求独占末块，块尾空 0 到 15 格。长度刚好 16 枚没有空格，17 枚会空 15 格。平均值和可接请求数取决于长度分布与剩余显存。`}},
f9:r=>{const P=pick(r,[8000,16000,32000]),c=pick(r,[20,30]);const ans=P/1000*c;
 return {q:`一个 ${P.toLocaleString()} token 的 prompt 进来，prefill 每 1000 个 token 约 ${c} ms。如果整段一次算完，正在 decode 的其他用户要多等多少毫秒？`,h:'不切块的话，这一步要等整段 prefill 算完。',u:'ms',min:50,max:2000,log:1,ans,tol:.2,
 ex:`约 ${Math.round(ans)} ms，其他人的出字会卡顿一下。分块预填充（Chunked Prefill）把长 prompt 切成小块，并穿插已有请求的解码。每个停顿究竟缩短多少，取决于块长、每轮预算以及设备速率。`}},
f10:r=>{const N=pick(r,[10,50,200]),S=pick(r,[2000,4000]),U=pick(r,[200,500]);const ans=(N-1)*S/(N*(S+U))*100;
 return {q:`${N} 个请求共用一段 ${S.toLocaleString()} token 的系统提示词，每个请求自己的内容 ${U} 个 token。假设请求依次到达，完整共享开头均可命中且不淘汰。与全冷相比，能少处理多少比例的输入词元？`,h:'共享前缀只在第一个请求时算一次。',u:'%',min:0,max:100,step:0.5,ans,tol:8,abs:1,
 ex:`约 ${ans.toFixed(0)}%。前缀缓存（vLLM 的块哈希、SGLang 的 RadixAttention）让重复的系统提示词和多轮历史只算一次。`}},
f11:r=>{const X=pick(r,[200000,400000]),L=pick(r,[2000,4000,8000]);const ans=X/L;
 return {q:`显存一共能放 ${X.toLocaleString()} 个 token 的 KV，每个请求最多占 ${L.toLocaleString()} 个位置。按这个上限给每条预留，忽略分页浪费和其他占用，最多能同时接几条？`,h:'容量 / 每个请求的最终长度。',u:'个',min:5,max:500,log:1,ans,tol:.2,
 ex:`约 ${Math.round(ans)} 个。这个准入上限用的是每条请求的最大占用。若只知道平均长度，同一批可能恰好全是长请求，需要另估峰值和抢占风险。`}},
f12:r=>{const T=pick(r,[60,120]),K=pick(r,[25,40,70]);const k=Math.min(K,T-10);const ans=k/T*100;
 return {q:`一段 JSON 输出共 ${T} 个 token，其中 ${k} 个由格式唯一决定（括号、键名、引号）。用压缩状态机一次跳过这些 token，能省掉多少 decode 步？`,h:'确定的 token 不用模型挑。',u:'%',min:0,max:100,step:0.5,ans,tol:8,abs:1,
 ex:`约 ${ans.toFixed(0)}%。结构化输出不只是保证格式合法，还能借格式跳步。代价是每一步要多算一次语法掩码，压在 CPU 上。`}},
f13:r=>{const n=pick(r,[5,10,20]),a=pick(r,[500,1000]);let tot=0;for(let k=1;k<=n;k++)tot+=k*a;const ans=tot/(n*a);
 return {q:`一个 Agent 对话跑 ${n} 轮，每轮新增 ${a} 个 token。不开前缀缓存时整段对话一共要 prefill 的 token，是开了以后的几倍？`,h:'不缓存：第 k 轮要算前面全部 k × a 个；缓存：每轮只算新的 a 个。',u:'倍',min:1,max:30,log:1,ans,tol:.2,
 ex:`约 ${f1(ans)} 倍。多轮 Agent 流量的 TTFT 主要靠前缀缓存和缓存感知路由压下来。`}},
f14:r=>{const N=pick(r,[4096,8192,16384]);const ans=N*N*2/1e6;
 return {q:`序列长 ${N.toLocaleString()}，普通注意力要把 N × N 的分数矩阵（FP16）写进显存。一个头就要多少 MB（百万字节）？`,h:'N × N × 2 字节。',u:'MB',min:5,max:2000,log:1,ans,tol:.2,
 ex:`约 ${Math.round(ans)} MB，而且要写一遍再读一遍。FlashAttention 分块在片上 SRAM 里算完，不把这个矩阵写回显存。`}},
f15:r=>{const K=pick(r,[300,600,1000]),us=pick(r,[4,8]),g=pick(r,[4,8]);const o=K*us/1000;const ans=o/(o+g)*100;
 return {q:`decode 一步要发 ${K} 个 kernel，每次发射开销约 ${us} 微秒，GPU 计算 ${g} ms。假设提交与计算完全串行，提交时间占整步的百分之几？`,h:'开销 = kernel 数 × 每次开销；占比 = 开销 / （开销 + 计算）。',u:'%',min:0,max:100,step:0.5,ans,tol:8,abs:1,
 ex:`约 ${ans.toFixed(0)}%。图重放能减少重复提交，首次捕获需要时间。异步执行时已有一部分提交与计算重叠，应先看时间线再估净收益。`}},
f16:r=>{const P=pick(r,[8,70,405]),b=pick(r,[16,8,4]);const ans=P*b/8;
 return {q:`${P}B 参数的模型，权重用 ${b} bit 存，要占多少 GB？`,h:'参数量 × 每个参数的字节数。',u:'GB',min:2,max:1000,log:1,ans,tol:.15,
 ex:`约 ${f1(ans)} GB。量化让模型放得下、decode 读得少；代价是精度可能下降，要用评测集验证。`}},
f17:r=>{const a=pick(r,[0.6,0.7,0.8]),k=pick(r,[3,4,5]);const ans=(1-Math.pow(a,k+1))/(1-a);
 return {q:`草稿模型一次猜 ${k} 个 token，假设前面的词元都通过时，下一枚通过的条件概率总是 ${a}，且还没到终止位置。大模型验证一次，平均能前进多少个 token？`,h:'期望 = (1 − a^(k+1)) / (1 − a)，最后总会多出 1 个大模型自己的 token。',u:'个',min:1,max:6,step:0.05,ans,tol:.15,
 ex:`约 ${ans.toFixed(2)} 个。投机解码让一次大模型前向产出不止 1 个 token；草稿被拒时算力白花，高并发时收益变小。`}},
f18:r=>{const P=pick(r,[70,180]),G=80;const need=P*2/(G*0.8);let tp=1;while(tp<need)tp*=2;
 return {q:`${P}B 模型 FP16 权重 ${P*2} GB，每张卡 ${G} GB，权重最多占每张卡的 80%。张量并行（TP）至少要几张卡？（假定权重均分，只能选 1、2、4、8 张）`,h:'先算至少几张，再往上取到 2 的幂。',u:'张',min:1,max:16,step:1,ans:tp,tol:0,abs:1,
 ex:`要 ${tp} 张：${f1(need)} 张往上取到 2 的幂。张量并行需要在同一层里交换结果，通信开销取决于切分方式和互连带宽。`}},
f19:r=>{const [nm,T,A]=pick(r,[['Mixtral 8x7B',47,13],['DeepSeek-V3',671,37],['Qwen3-235B-A22B',235,22]]);const ans=A/T*100;
 return {q:`${nm} 总参数约 ${T}B，每个 token 只激活约 ${A}B。每个 token 用到的参数占多少？`,h:'激活参数 / 总参数。',u:'%',min:0,max:50,step:0.5,ans,tol:.25,
 ex:`约 ${ans.toFixed(1)}%。MoE 算得少，可全部专家都要放进显存，还要把 token 发到专家所在的卡上，这就是专家并行的通信问题。`}},
f20:r=>{const [nm,P,b]=pick(r,[['DeepSeek-V3',671,8],['Qwen3-235B',235,16],['DeepSeek-V3',671,4]]);const ans=P*b/8;
 return {q:`${nm}（${P}B）用 ${b} bit 权重，要占多少 GB？（一台 8 卡机共 640 GB 显存）`,h:'参数量 × 字节数，再和 640 GB 比。',u:'GB',min:50,max:2000,log:1,ans,tol:.15,
 ex:`约 ${Math.round(ans)} GB，${ans<640*0.8?'放得进 8 卡机，还留得下 KV。':ans<640?'勉强放下，KV 几乎没地方了。':'一台 8 卡机放不下，要量化或多机。'}Boss 关就是在这些取舍里选并行、量化和投机解码。`}},
f21:r=>{const P=pick(r,[4096,8192,32768]),kv=pick(r,[70,128]),bw=pick(r,[25,50]);const ans=P*kv*1024/(bw*1e9)*1e3;
 return {q:`prefill 机器算完一个 ${P.toLocaleString()} token 的 prompt，每 token KV ${kv} KiB，要经 ${bw} GB/s 的网络传给 decode 机器。传完要多少毫秒？`,h:'KV 总字节 / 带宽。',u:'ms',min:1,max:1000,log:1,ans,tol:.2,
 ex:`约 ${f1(ans)} ms。PD 分离让 prefill 和 decode 不再互相拖累，代价就是这段 KV 传输，所以要配 RDMA 和 KV 连接器。`}},
f22:r=>{const P=pick(r,[8192,32768,131072]),bw=pick(r,[32,64]);const gb=P*128*1024/1e9;const ans=gb/bw*1e3;
 return {q:`一段 ${P.toLocaleString()} token 的前缀（每 token KV 128 KiB）存在 CPU 内存里，经 ${bw} GB/s 的 PCIe 搬回 GPU 要多少毫秒？`,h:'KV 字节 / PCIe 带宽。',u:'ms',min:5,max:2000,log:1,ans,tol:.2,
 ex:`约 ${Math.round(ans)} ms，通常比重新 prefill 这么长的前缀快得多。多级 KV 缓存（GPU、CPU、远端）用搬运换重算。`}},
f23:r=>{const R=pick(r,[4,8,16]);const ans=100/R;
 return {q:`只有上次处理会话的副本保留了前缀。下一轮在 ${R} 个副本中独立、均匀地随机选择，命中的概率是多少？`,h:'随机分发就是 1 / 副本数。',u:'%',min:0,max:100,step:0.5,ans,tol:5,abs:1,
 ex:`只有约 ${ans.toFixed(1)}%。缓存感知路由能提高复用机会，但遇到热点时还要权衡排队时间和重算代价。`}},
f24:r=>{const T=pick(r,[2048,4096,8192]),k=8,d=7168;const ans=T*k*d/1e6;
 return {q:`DeepSeek-V3 一步要分发 ${T.toLocaleString()} 个 token，每个 token 发给 ${k} 个专家，隐藏维度 ${d}，FP8 每个数 1 字节。每位专家各计一份，派发的数据共多少 MB（百万字节）？`,h:'token 数 × 专家数 × 隐藏维度 × 1 字节。',u:'MB',min:10,max:2000,log:1,ans,tol:.2,
 ex:`约 ${Math.round(ans)} MB，这是按专家算的单向数据量。同机专家可能共用一份跨机传输，回传的精度也可能更高。试试调整下方的机器数量。`}},
f25:r=>{const total=pick(r,[30,40,50]),cpu=pick(r,[4,8,12]);const ans=total-cpu/2;
 return {q:`在调度器和模型执行器前后打点。一轮共 ${total} ms，其中调度占 ${cpu} ms。两段串行，调度耗时减半，其他不变，一轮还要多少毫秒？`,h:'画一条时间线。只缩短属于调度器的那一段。',u:'ms',min:5,max:55,step:1,ans,tol:0,
 ex:`模型执行仍要 ${total-cpu} ms，调度改成 ${cpu/2} ms，合计 ${ans} ms。换成重叠执行，先查两段有没有同时运行。下面沿请求路线找出打点位置。`}},
f26:r=>{const N=pick(r,[100,500,2000]),C=pick(r,[16000,32000,64000]);const ans=N*C*128*1024/1e9;
 return {q:`你的 Agent 平台同时有 ${N} 个会话，每个会话上下文 ${C.toLocaleString()} token，模型每 token KV 128 KiB。全部 KV 一共要多少 GB？`,h:'会话数 × 上下文 × 每 token KV。',u:'GB',min:10,max:30000,log:1,ans,tol:.2,
 ex:`约 ${Math.round(ans).toLocaleString()} GB，比一张 80 GB 卡能放下的多。若会话间有相同开头，复用 KV 能省多少？`}},
s1:r=>{const [chip,bw]=pick(r,[['M1',68],['M2 Pro',200],['M3 Max',400]]),[m,gb]=pick(r,[['3B',1.7],['8B',4.5]]);const ans=bw/gb;
 return {q:`${chip}（内存带宽约 ${bw} GB/s）跑 4-bit 量化的 ${m} 模型（约 ${gb} GB），理想情况下每秒最多出多少 token？`,h:'decode 每个 token 读一遍权重：带宽 / 模型大小。',u:'token/s',min:5,max:500,log:1,ans,tol:.25,
 ex:`理想上限约 ${Math.round(ans)} token/s，表中把每步读取一次权重作为理想假设。实际还要量内存带宽利用率、算子、解量化和 KV 读取；同设备同请求的对照才能判定提速。`}},
s2:r=>{const k=pick(r,[4,10,16]),l=pick(r,[0.4,0.6,0.9]);const ans=Math.pow(k,l);
 return {q:`团队扩展系数 λ = ${l}。Agent 团队从 1 份扩到 ${k} 份，任务快几倍？`,h:'T(N) = W / N^λ，所以 k 倍的团队快 k^λ 倍。',u:'倍',min:1,max:16,log:1,ans,tol:.2,
 ex:`约 ${f1(ans)} 倍。前提是推理池跟得上：池子饱和时，加 Agent 可能只延长队列。总时长持平对应有效 λ 接近 0，变慢时才对应负数。`}},
s3:r=>{const C=pick(r,[20000,50000]),U=pick(r,[500,2000]);const ans=(C+U)/(0.1*C+U);
 return {q:`对话已有 ${C.toLocaleString()} token 存在缓存里（读缓存按输入价的 10% 算），这一轮新增 ${U} 个 token。如果这一轮换了模型，输入费用是不换的几倍？`,h:'不换：0.1 × C + U；换了：缓存作废，C + U 全价。',u:'倍',min:1,max:12,step:0.05,ans,tol:.15,
 ex:`约 ${f1(ans)} 倍。假定切换模型需重新计算整段，且两模型输入单价相同。是否值得切换，还要比较质量、排队和重算成本。`}}
};
})();
