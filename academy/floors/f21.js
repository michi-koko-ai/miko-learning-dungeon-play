/* F21 PD 分离 */
(function(){
window.DG.floors.f21=function(root,DG){
const F=989e12,BW=3.35e12,P=8e9,KV=131072,W=16e9;
const tokT=2*P/(F*0.6), attnT=L=>L*L*32*4096*2*2/(F*0.4)/2;
function mixed(C,L,D){const comp=(C+D)*tokT+attnT(L)/(L/C),mem=(W+D*4000*KV+L/2*KV)/(BW*0.8);const step=Math.max(comp,mem)+2e-3;return {itl:step,ttft:Math.ceil(L/C)*step}}
function pd(c){const tp=c.L*tokT+attnT(c.L)+5e-3,rho=c.lam*tp/c.x,xfer=c.L*KV/(c.net*1e9);
 const ttft=rho>=1?Infinity:tp/(1-rho)+xfer*0.3, cap=(80e9*0.9-W)/((c.L+c.O)*KV);
 let b=1,itl=0;for(let i=0;i<80;i++){itl=Math.max((W+b*(c.L+c.O/2)*KV)/(BW*0.8),b*tokT)+2e-3;b=Math.min(c.lam*c.O*itl/c.y,cap*3)}
 return {tp,rho,xfer,ttft,itl,b,cap,ok:b<=cap};}
DG.page(root,{id:'f21',
enc:{title:'一个 32K 的长文档进来，两个 SLO 只能顾一个',
 lead:'一张 H100 跑 Llama-3-8B，正在给 32 个用户流式输出。这时进来一份 32K token 的长文档要总结。服务目标是：新请求 TTFT ≤ 1.7 秒，正在输出的用户 ITL ≤ 20 ms。F9 学过分块预填充，拖动分块大小，看能不能同时满足两个目标。',
 html:`<div class="card"><div id="mSl"></div><div id="mSt"></div><div id="mCh"></div></div>`,
 init(sec,DG){const xs=[64,96,128,192,256,384,512,768,1024,1536,2048,3072,4096];const rs=xs.map(c=>mixed(c,32000,32));
  const sl=DG.sliders(sec.querySelector('#mSl'),[{k:'C',l:'分块大小（每步最多多少个 prefill token）',min:64,max:4096,v:256,log:1,step:1}],upd);
  function upd(){const C=Math.round(sl.vals.C),r=mixed(C,32000,32);
   sec.querySelector('#mSt').innerHTML=DG.stats([['TTFT',r.ttft.toFixed(2)+' s'+(r.ttft<=1.7?' ✅':' ❌')],['ITL',(r.itl*1e3).toFixed(1)+' ms'+(r.itl<=0.02?' ✅':' ❌')]]);
   DG.chart(sec.querySelector('#mCh'),{xs,xlog:1,series:[{n:'TTFT ÷ 目标',c:'var(--warn)',ys:rs.map(r=>r.ttft/1.7*100)},{n:'ITL ÷ 目标',c:'var(--c1)',ys:rs.map(r=>r.itl/0.02*100)}],hl:[{y:100,t:'100% = 刚好达标'}],mark:C,ymin:0,ymax:300,xl:'分块大小（对数刻度）',yl:'占目标的百分比',yf:v=>Math.round(v)+'%',al:'TTFT 和 ITL 随分块大小变化'});}
  upd();},
 note:'块小，decode 用户顺畅，但长文档要排很多步；块大，长文档快，但每一步都卡住所有在输出的用户。两条线没有同时落在 100% 以下的区间。换成第 2 幕的 PD 分离，按同样的粗略模型估算，这个请求的 TTFT 约 1.6 秒，ITL 约 10 ms。'},
why:{title:'把 prefill 和 decode 分到两批机器上',
 lead:'长 prompt 的 prefill 常受算力限制，小批量 decode 常受显存带宽限制（F2）。它们可以混在同一批里执行，但会竞争资源。<b>PD 分离</b>让一批 GPU 只做 prefill，另一批只做 decode，算完的 KV cache 通过高速网络传过去。两边可以各自选并行方式和批大小，按各自的 SLO 调。',
 html:`<div class="card"><svg class="diag" viewBox="0 0 640 210" role="img" aria-label="PD 分离架构">
 <rect x="10" y="80" width="90" height="50" rx="10" fill="var(--tint)" stroke="var(--line)"/><text x="55" y="110" font-size="13" text-anchor="middle">路由器</text>
 ${[0,1].map(i=>`<rect x="150" y="${30+i*90}" width="170" height="60" rx="10" fill="var(--accent)" stroke="var(--warn)"/><text x="235" y="${56+i*90}" font-size="13" text-anchor="middle">Prefill 实例 ${i+1}</text><text x="235" y="${76+i*90}" font-size="11" text-anchor="middle" fill="var(--muted)">大块算整段 prompt</text>`).join('')}
 ${[0,1,2].map(i=>`<rect x="450" y="${10+i*66}" width="170" height="54" rx="10" fill="var(--tint)" stroke="var(--c1)"/><text x="535" y="${34+i*66}" font-size="13" text-anchor="middle">Decode 实例 ${i+1}</text><text x="535" y="${52+i*66}" font-size="11" text-anchor="middle" fill="var(--muted)">大批量逐个出 token</text>`).join('')}
 <path d="M100 105 L150 60 M100 105 L150 150" stroke="var(--muted)" stroke-width="2" fill="none"/>
 <path d="M320 60 L450 37 M320 60 L450 103 M320 150 L450 169" stroke="var(--c4)" stroke-width="2" stroke-dasharray="6 4" fill="none"/>
 <text x="385" y="205" font-size="12" text-anchor="middle" fill="var(--c4)">KV cache 经 RDMA / NVLink 传输</text></svg></div>
 <div class="card" id="pdStep"></div>`,
 init(sec,DG){DG.stepper(sec.querySelector('#pdStep'),[
  {t:'1. 路由器选一对实例',d:'请求进来，路由器挑一个 prefill 实例和一个 decode 实例。decode 端先预留好 KV 空间。'},
  {t:'2. Prefill 实例算整段 prompt',d:'这边没有 decode 用户要照顾，可以用大块甚至不分块，全速把 32K token 算完，同时产出第一个 token。'},
  {t:'3. KV 逐层传过去',d:'可以把已完成层的 KV 发往 decode 实例，同时计算下一层。这个 8B 模型的 8000 个 token 约有 1.05 GB 的 BF16 KV，有效带宽 50 GB/s 时传完约需 21 ms。'},
  {t:'4. Decode 实例接着生成',d:'KV 到齐后，请求加入 decode 实例的连续批处理。这边的批里全是 decode，每一步都很均匀，ITL 不再被长 prompt 打断。'},
  {t:'5. 新问题',d:'同机可用 GPU 互连，跨机可用 RDMA 等方式交接 KV。两组实例如何配比？多个副本怎样复用前缀？'}
 ],(i,s)=>`<h3>${s.t}</h3><p>${s.d}</p>`);},
 rows:[['Llama-3-8B，8K token','1.0 GB','21 ms'],['Llama-3-70B，8K token','2.6 GB','52 ms'],['DeepSeek-V3（MLA），8K token','0.56 GB','11 ms']],
 head:['模型和长度','KV 大小（BF16）','50 GB/s 传完']},
fix:{title:'xPyD 规划器：8 张卡怎么分',
 lead:'8 张 H100 各跑一个 8B 实例，分成 x 个 prefill 实例和 y 个 decode 实例（xPyD）。prefill 端看利用率和排队，decode 端看每个实例的批大小和 KV 是否放得下。本例假设 70% 的 KV 传输与计算重叠，交接后才发送首词元。若提前发送首词元，交接等待会影响第一至第二词元间隔。目标为 TTFT ≤ 1 秒且 ITL ≤ 25 ms。',
 html:`<div class="g2"><div class="card"><div id="xSl"></div></div><div class="card"><div id="xSt"></div><div id="xChk"></div></div></div><div class="card"><div id="xBar"></div></div><div id="xGoal"></div>`,
 init(sec,DG){const goal=DG.goal(sec.querySelector('#xGoal'),'f21','每秒 12 个请求、输入 8000、输出 400、网络 50 GB/s：找到同时满足 TTFT ≤ 1 s 和 ITL ≤ 25 ms 的 xPyD。');
  const sl=DG.sliders(sec.querySelector('#xSl'),[{k:'x',l:'Prefill 实例数 x（其余是 decode）',min:1,max:7,v:2,step:1},{k:'lam',l:'请求速率（每秒）',min:2,max:20,v:12,step:1},{k:'L',l:'平均输入长度',min:1000,max:16000,v:8000,step:500,u:' token'},{k:'O',l:'平均输出长度',min:100,max:2000,v:400,step:50,u:' token'},{k:'net',l:'网络带宽',min:10,max:400,v:50,step:10,u:' GB/s'}],upd);
  function upd(){const v=sl.vals,c={...v,y:8-v.x},r=pd(c);
   sec.querySelector('#xSt').innerHTML=DG.stats([['配置',`${v.x}P${8-v.x}D`],['Prefill 利用率',r.rho>=1?'超过 100%，排队无限增长':Math.round(r.rho*100)+'%'],['单次 prefill',(r.tp*1e3).toFixed(0)+' ms'],['KV 传输',(r.xfer*1e3).toFixed(0)+' ms（假设重叠 70%）'],['每个 decode 实例的批',r.ok?r.b.toFixed(0)+' 个请求':'超出 KV 容量'],['decode KV 容量',r.cap.toFixed(0)+' 个请求']]);
   const t1=isFinite(r.ttft)&&r.ttft<=1,t2=r.ok&&r.itl<=0.025;
   sec.querySelector('#xChk').innerHTML=`<p>${t1?'✅':'❌'} TTFT：${isFinite(r.ttft)?r.ttft.toFixed(2)+' s':'无限'}（目标 ≤ 1 s）</p><p>${t2?'✅':'❌'} ITL：${r.ok?(r.itl*1e3).toFixed(1)+' ms':'decode 端放不下，请求排队'}（目标 ≤ 25 ms）</p>`;
   const rows=[];for(let x=1;x<8;x++){const q=pd({...v,x,y:8-x});const okk=isFinite(q.ttft)&&q.ttft<=1&&q.ok&&q.itl<=0.025;rows.push([`${x}P${8-x}D`,okk?1:0.3,1,x===v.x?'var(--warn)':(okk?'var(--c1)':'var(--line)'),(isFinite(q.ttft)?q.ttft.toFixed(2)+' s':'∞')+' / '+(q.ok?(q.itl*1e3).toFixed(0)+' ms':'放不下')])}
   sec.querySelector('#xBar').innerHTML='<p class="small mute">所有比例一览（TTFT / ITL），绿色是两项都达标</p>'+DG.bars(rows);
   if(v.lam===12&&v.L===8000&&v.O===400&&v.net===50&&t1&&t2)goal.hit();}
  upd();},
 note:'输入越长、输出越短，越需要多给 prefill；反之多给 decode。真实系统里这个比例会随流量变化，所以有人做弹性 PD：根据负载在两种角色之间调实例。'},
city:{title:'两家怎么做 PD 分离',
 lead:'SGLang 把 PD 分离做进了引擎本身，配合它的路由器使用。vLLM 提供 KV connector 接口，引擎之间通过 NIXL、LMCache 等传 KV；生产级的编排（谁是 P、谁是 D、怎么路由）多由 llm-d、NVIDIA Dynamo 这类上层项目完成。',
 rows:[
  ['开启方式','<code>--kv-transfer-config</code> 指定 connector（如 NixlConnector）和角色','<code>--disaggregation-mode prefill</code> 或 <code>decode</code>'],
  ['KV 传输','NIXL、LMCache、P2P NCCL 等 connector','<code>--disaggregation-transfer-backend mooncake</code> 或 <code>nixl</code>'],
  ['路由','由上层（llm-d、Dynamo 或自写代理）负责','<code>sglang_router</code> 的 PD 模式，分别列出 P 和 D 实例'],
  ['成熟度','接口仍在快速演进','DeepSeek 大规模部署里已经在用（F24）']
 ],head:['','vLLM','SGLang'],
 note:'这一块的参数名两家都在变，以当前文档为准。PD 分离需要 RDMA（InfiniBand 或 RoCE）才能发挥效果，普通以太网上传 KV 可能比重算还慢。'},
trial:{title:'四道情景题',
 quiz:[
  {q:'为什么分块预填充不能根治「长 prompt 拖慢 decode」？',opts:['分块有 bug','它只是在 TTFT 和 ITL 之间做取舍，prefill 和 decode 仍在同一张卡上竞争资源','分块会丢 KV','分块只对短 prompt 有效'],a:1,why:'第 1 幕的两条曲线没有同时达标的区间。',hint:'看第 1 幕。'},
  {q:'交接后才发送首词元时，怎样减小 KV 传输对 TTFT 的影响？',opts:['KV 很小','逐层传输，让部分搬运与后续层计算重叠','不需要传 KV','decode 端会重算'],a:1,why:'能重叠多少要看网络有效带宽、分层计算耗时和传输实现。',hint:'第 2 幕第 3 步。'},
  {q:'你的业务是长输入、短输出的文档总结，xPyD 怎么倾斜？',opts:['多给 decode','多给 prefill','一样多','不用 PD'],a:1,why:'prefill 的工作量和输入长度成正比，decode 的工作量和输出长度成正比。',hint:'第 3 幕的提示。'},
  {q:'在只有普通 25 Gbps 以太网的集群上，盲目上 PD 分离可能会怎样？',opts:['更快','KV 传输太慢，TTFT 反而变差，还多了运维复杂度','没有区别','decode 变快'],a:1,why:'先算 KV 大小和网络带宽，再决定要不要分离。',hint:'第 3 幕把网络带宽拖到最低试试。'}
 ],
 lab:{p:'用两张卡在单机上体验 PD 分离：一张做 prefill，一张做 decode，再用长 prompt 压测，对比不分离时的 ITL。',
  v:'# prefill 端（GPU 0）\nCUDA_VISIBLE_DEVICES=0 vllm serve meta-llama/Llama-3.1-8B-Instruct --port 8100 \\\n  --kv-transfer-config \'{"kv_connector":"NixlConnector","kv_role":"kv_both"}\'\n# decode 端（GPU 1）同理，端口 8200；再起一个代理把请求先发 P 再发 D',
  s:'python -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct \\\n  --disaggregation-mode prefill --port 30000 --base-gpu-id 0\npython -m sglang.launch_server --model-path meta-llama/Llama-3.1-8B-Instruct \\\n  --disaggregation-mode decode --port 30001 --base-gpu-id 1\npython -m sglang_router.launch_router --pd-disaggregation \\\n  --prefill http://127.0.0.1:30000 --decode http://127.0.0.1:30001',
  note:'需要安装对应的传输库（Mooncake 或 NIXL）。单机实验能跑通流程，但看不出跨机网络的影响。'}}
});
};
})();
