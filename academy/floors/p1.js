/* P1 神经网络与 softmax */
(function(){
window.DG.floors.p1=function(root,DG){
const W=['好','冷','热','晴','差','蓝'];
const LOG=[3.1,2.6,2.2,1.9,0.4,-1.2];
const sm=(z,T)=>{if(T<=0.001){const m=Math.max(...z);return z.map(v=>v===m?1:0)}const e=z.map(v=>Math.exp(v/T));const s=e.reduce((a,b)=>a+b,0);return e.map(v=>v/s)};
DG.page(root,{id:'p1',
enc:{title:'模型吐出来的不是字，是一串分数',
 lead:'你给模型输入「今天天气很」，它不会直接写出「好」。它给词表里每个候选 token 打一个分（logits），再用 softmax 把分数变成概率，最后按概率抽一个。改一改温度（temperature），看概率怎么变。',
 html:`<div class="g2"><div class="card"><h3>候选 token 的概率</h3><div id="pb"></div><div id="tsl" style="margin-top:8px"></div></div>
 <div class="card"><h3>抽 10 次看看</h3><p class="small mute">温度越高，越容易抽到低分的词；温度为 0 就是贪心解码（greedy），每次都选最高分。</p><button class="btn primary" type="button" id="draw">抽 10 次</button><p id="out" style="font-size:20px;letter-spacing:2px;margin-top:12px;min-height:1.6em"></p></div></div>`,
 init(sec,DG){
  const pb=sec.querySelector('#pb');let T=1;
  const paint=()=>{const p=sm(LOG,T);pb.innerHTML=DG.bars(W.map((w,i)=>['很'+w,p[i],1,i===0?'var(--c3)':'var(--c2)',(p[i]*100).toFixed(1)+'%']))};
  DG.sliders(sec.querySelector('#tsl'),[{k:'T',l:'温度',min:0,max:2,v:1,step:0.05,f:v=>v.toFixed(2)}],v=>{T=v.T;paint()});paint();
  sec.querySelector('#draw').addEventListener('click',()=>{const p=sm(LOG,T);let o='';for(let k=0;k<10;k++){let r=Math.random(),i=0;while(i<p.length-1&&r>p[i]){r-=p[i];i++}o+=W[i]}sec.querySelector('#out').textContent=o});
 }},
why:{title:'一层神经网络：乘矩阵、加偏置、过激活函数',
 lead:'多层感知机（MLP）就是一层层「矩阵乘 + 激活函数」叠起来。前向传播（Forward Pass）把输入一路算到 logits。推理（Inference）只做前向传播；训练（Training）还要算损失、做反向传播（Back-propagation）、更新权重。下面用一个只有 3 个输入、2 个隐藏单元的小网络一步步算。',
 html:`<div class="card" id="stp"></div>`,
 init(sec,DG){
  const x=[1,0.5,-1],W1=[[0.8,-0.4,0.2],[-0.3,0.9,0.5]],b1=[0.1,-0.2],W2=[[1.2,-0.7],[-0.5,1.1],[0.3,0.4]];
  const h0=W1.map((r,i)=>r.reduce((a,w,j)=>a+w*x[j],0)+b1[i]),h=h0.map(v=>Math.max(0,v)),z=W2.map(r=>r.reduce((a,w,j)=>a+w*h[j],0)),p=sm(z,1);
  const f=a=>'['+a.map(v=>v.toFixed(2)).join(', ')+']';
  const S=[
   {t:'1. 输入向量 x',d:'真实模型里，x 是一个 token 的嵌入向量（Embedding），长度几千。这里只用 3 个数。',v:'x = '+f(x)},
   {t:'2. 矩阵乘：h = W₁·x + b₁',d:'2×3 的权重矩阵乘 3 维输入。真实模型的这一步是几千乘几千的矩阵乘，占了推理绝大部分计算。',v:'W₁·x + b₁ = '+f(h0)},
   {t:'3. 激活函数 ReLU',d:'把负数变成 0。没有激活函数，多层矩阵乘就等于一层。现代大模型多用 SiLU / GELU。',v:'ReLU → '+f(h)},
   {t:'4. 输出层：z = W₂·h，得到 logits',d:'输出维度等于词表大小。真实模型的词表有十几万个 token，这一层叫 LM head。',v:'logits = '+f(z)},
   {t:'5. softmax 变成概率',d:'p_i = e^{z_i} ÷ Σe^{z_j}。所有概率加起来等于 1，然后由采样器（Sampler）抽一个。',v:'p = '+f(p)}
  ];
  DG.stepper(sec.querySelector('#stp'),S,(i,s)=>`<div class="stats">${S.map((q,k)=>`<div class="stat" style="${k===i?'outline:2px solid var(--gold)':'opacity:.55'}"><small>第 ${k+1} 步</small><b style="font-size:15px">${k<=i?DG.esc(q.v):'…'}</b></div>`).join('')}</div>`);
 },
 rows:[['要做的事','前向传播','前向传播 + 损失 + 反向传播 + 更新权重'],['每个 token 的计算量','约 2 × 参数量 FLOPs','约 6 × 参数量 FLOPs'],['要存的东西','权重 + KV 缓存','权重 + 梯度 + 优化器状态 + 激活值'],['关心的指标','延迟、吞吐、成本','收敛速度、最终损失']],
 head:['','推理（Inference）','训练（Training）'],
 note:'推理一个 token 的计算量约等于 2 × 参数量：每个参数做一次乘法和一次加法。P2 会用这个数估算 8B、70B 模型每个 token 的 FLOPs。'},
fix:{title:'梯度下降：沿着损失下降最快的方向挪一步',
 lead:'训练时，损失函数（Loss Function）衡量「输出离答案有多远」，梯度（Gradient）告诉你每个权重往哪边挪能让损失变小。推理不做这一步，但理解它，才知道权重是怎么来的、为什么推理时它是只读的。下面只有一个权重 w，目标是让 2w 接近 6。',
 html:`<div class="g2"><div class="card"><div id="gsl"></div><div id="gst"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn primary" type="button" id="gd">走一步梯度下降</button><button class="btn" type="button" id="gr">重来</button></div></div>
 <div class="card"><div id="gch"></div><div id="ggoal"></div></div></div>`,
 init(sec,DG){
  let w=0.5,steps=0,hist=[w];let lr=0.05;
  const L=w=>(2*w-6)**2,G=w=>4*(2*w-6);
  const gl=DG.goal(sec.querySelector('#ggoal'),'p1','用不超过 3 步梯度下降，把损失降到 0.01 以下。提示：学习率（Learning Rate）太小走不动，太大会冲过头。');
  const paint=()=>{
   sec.querySelector('#gst').innerHTML=DG.stats([['w',w.toFixed(3)],['损失 (2w−6)²',L(w)<1e4?L(w).toFixed(4):'发散了'],['梯度 dL/dw',G(w).toFixed(2)],['已走步数',steps]]);
   const xs=[];for(let v=-1;v<=7.01;v+=0.25)xs.push(+v.toFixed(2));
   DG.chart(sec.querySelector('#gch'),{xs,series:[{n:'损失曲线',c:'var(--c2)',ys:xs.map(L)}],mark:Math.max(-1,Math.min(7,w)),xl:'权重 w',yl:'损失',h:220,al:'损失随权重变化的曲线'});
   if(steps<=3&&L(w)<0.01)gl.hit();
  };
  DG.sliders(sec.querySelector('#gsl'),[{k:'lr',l:'学习率',min:0.01,max:0.3,v:0.05,step:0.005,f:v=>v.toFixed(3)}],v=>{lr=v.lr});
  sec.querySelector('#gd').addEventListener('click',()=>{w=w-lr*G(w);steps++;hist.push(w);paint()});
  sec.querySelector('#gr').addEventListener('click',()=>{w=0.5;steps=0;paint()});
  paint();
 },
 note:'这个小例子里，学习率 0.125 一步到位，超过 0.25 就会越跳越远。真实训练有几十亿个权重，同样的道理一次更新所有权重。'},
city:{title:'在 vLLM 和 SGLang 里，softmax 和采样在哪',
 lead:'模型前向传播算出 logits 以后，剩下的「温度、top-p、top-k、惩罚项、抽样」都在引擎的采样器里。你在 API 里传的采样参数，最后都落到这里。',
 rows:[['采样器代码','<code>vllm/v1/sample/</code> 目录下的 Sampler','<code>python/sglang/srt/layers/sampler.py</code>'],['温度、top-p、top-k','请求里的 <code>temperature</code>、<code>top_p</code>、<code>top_k</code>（SamplingParams）','请求的 <code>sampling_params</code> 里同名字段'],['贪心解码','<code>temperature=0</code>','<code>temperature=0</code>'],['看每个候选的概率','OpenAI 接口的 <code>logprobs</code>','原生 <code>/generate</code> 的 <code>return_logprob</code> 和 <code>top_logprobs_num</code>'],['约束输出格式','改写 logits，把不合法的 token 概率压成 0（F12）','同左，F12 详细讲']],
 note:'采样在 GPU 上做，和前向传播在同一个循环里。批里的每个请求可以有不同的温度和 top-p。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'把温度从 1 调到 0.2，会发生什么？',opts:['所有 token 概率一样','最高分的 token 概率变得更大，输出更确定','模型变快','词表变小'],a:1,why:'softmax 前先除以温度，温度越小，分数差距被放大，概率更集中。',hint:'回想第 1 幕的柱状图。'},
  {q:'推理时，模型做哪些计算？',opts:['前向传播、反向传播和权重更新','只做前向传播','只做反向传播','只做 softmax'],a:1,why:'推理只用训练好的权重算前向传播；反向传播和权重更新是训练的事。',hint:'看第 2 幕的表。'},
  {q:'一个 8B 参数的模型，生成 1 个 token 大约要多少 FLOPs？',opts:['约 80 亿','约 160 亿','约 8000 亿','约 8 万亿'],a:1,why:'每个参数一次乘一次加，约 2 × 80 亿 = 160 亿 FLOPs（不算注意力里随上下文增长的部分）。',hint:'2 × 参数量。'},
  {q:'学习率设得太大，梯度下降会怎样？',opts:['更快收敛到最优','越过最低点，来回跳甚至发散','完全不动','损失一定变成 0'],a:1,why:'步子太大会冲过谷底，在第 3 幕可以把学习率调到 0.3 试试。',hint:'在第 3 幕试一下。'}
 ],
 lab:{p:'用一个小模型看真实的 logprobs，对比温度 0 和温度 1 的输出。',
  v:'vllm serve Qwen/Qwen2.5-0.5B-Instruct\n\ncurl localhost:8000/v1/completions -H "Content-Type: application/json" -d \'{\n  "model": "Qwen/Qwen2.5-0.5B-Instruct",\n  "prompt": "The weather today is very",\n  "max_tokens": 1, "temperature": 0, "logprobs": 5\n}\'',
  s:'python -m sglang.launch_server --model-path Qwen/Qwen2.5-0.5B-Instruct\n\ncurl localhost:30000/generate -H "Content-Type: application/json" -d \'{\n  "text": "The weather today is very",\n  "sampling_params": {"max_new_tokens": 1, "temperature": 0},\n  "return_logprob": true, "top_logprobs_num": 5\n}\'',
  note:'0.5B 的小模型在 CPU 上也能跑得动（会慢一些）。参数名以你所用版本的文档为准。'}}
});
};
})();
