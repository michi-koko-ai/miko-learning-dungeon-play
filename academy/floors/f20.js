/* F20 Boss：8 卡部署大 MoE */
(function(){
window.DG.floors.f20=function(root,DG){
const GP={h100:{n:'8 × H100 80GB',F:989e12,BW:3.35e12,M:80e9},h200:{n:'8 × H200 141GB',F:989e12,BW:4.8e12,M:141e9}};
const D=17e9,EX=654e9,ACT=37e9,LAY=61,HID=7168;
/* 教学用的粗略模型：decode 一步 = max(读权重和 KV, 计算) + 通信 + 固定开销 */
function sim(c){const g=GP[c.gpu],wb={bf16:2,fp8:1,w4:0.55}[c.w],kvb=LAY*576*(c.kv==='fp8'?1:2);
 const dp=c.lay==='dpep',ep=c.lay!=='tp';
 const wGPU=(dp?D:D/8)*wb+EX/8*wb, kvGPU=(dp?c.B/8:c.B)*c.ctx*kvb, mem=wGPU+kvGPU, cap=g.M*0.9;
 const tok=c.spec==='mtp'?2:1, touched=256*(1-Math.pow(1-8/256,c.B*tok));
 const imb=ep?(c.eplb?1.1:1.6):1, exEff=ep?0.8:0.45, bw=g.BW*0.7;
 const tW=((dp?D:D/8)*wb)/bw+(touched/256*EX/8*wb)/(bw*exEff)*imb, tKV=kvGPU/bw;
 const tC=2*ACT*c.B*tok/8/(g.F*(c.w==='bf16'?1:2)*0.35)*(ep?imb:1);
 const tN=!ep?LAY*2*(15e-6+c.B*tok*HID*2/400e9):LAY*2*(40e-6+c.B*tok*HID*1.5/400e9)+(dp?0:LAY*(15e-6+c.B*tok*HID*2/400e9));
 const step=Math.max(tW+tKV,tC)+tN+4e-3, tpot=c.spec==='mtp'?step/1.8:step;
 return {wGPU,kvGPU,mem,cap,fit:mem<=cap,tW,tKV,tC,tN,step,tpot,thr:c.B/tpot};}
DG.page(root,{id:'f20',
enc:{title:'Boss 任务书：一台 8 卡机，跑起 671B 的 MoE',
 lead:'客户要在一台 8 卡 H200 上自建 DeepSeek-V3 级别的 MoE 模型（671B 总参数，每个 token 激活 37B），给内部的批量摘要和问答服务用。你要把前面学过的显存估算、量化、并行和投机解码全部用上。',
 html:`<div class="card">${DG.stats([['机器','8 × H200 141GB，NVLink'],['平均上下文','8K token'],['服务目标','TPOT ≤ 60 ms'],['吞吐目标','≥ 15,000 输出 token/s']])}
 <p class="note">客户还有一条硬要求：输出质量要和官方 FP8 权重一致，<b>不接受 4-bit 权重</b>。KV cache 用 FP8 可以接受。</p></div>`},
why:{title:'三道墙',
 lead:'在动手调参前，先看清这台机器上有哪三道墙。每一道都对应前面某一层学过的内容。',
 html:`<div class="card" id="wallStep"></div>`,
 init(sec,DG){DG.stepper(sec.querySelector('#wallStep'),[
  {t:'第一道墙：放得下吗（F3、F16）',d:'671B 参数用 BF16 要 1342 GB，8 张 H200 一共 1128 GB，放不下。若按每个参数 1 字节估计，裸权重约 671 GB，均分后每张卡约 84 GB，另有量化元数据和高精度层，剩下的空间才能给 KV cache。如果换成 8 张 H100（共 640 GB），FP8 也放不下，只能用 4-bit，而客户不接受。'},
  {t:'第二道墙：KV 在张量并行下被复制（F19）',d:'这类模型用 MLA 注意力，KV 被压成一个 576 维的隐向量，每个 token 每层只要 576 个数。但它只有一个「头」，用 TP=8 切注意力时，每张卡都要存一整份 KV，等于复制了 8 次。改用 DP 注意力，每张卡只存自己那批请求的 KV。'},
  {t:'第三道墙：每一步都要把专家读一遍（F5）',d:'批大一点，256 个专家几乎都会被选中，每张卡每一步都要把自己那 80 多 GB 的专家权重从显存读一遍。这是一道内存带宽墙：批越大，这次读取被越多 token 分摊。所以要想办法把批做大（省 KV 显存、负载均衡），或者让每一步多产出 token（MTP 投机解码，F17）。'}
 ],(i,s)=>`<h3>${s.t}</h3><p>${s.d}</p>`);}},
fix:{title:'部署控制台',
 lead:'每个选项都对应一层学过的武器。下面的模型只是粗略估算：一步 decode 的耗时 = max（读权重和 KV，计算）+ 通信 + 固定开销。本例将权重近似分为 17B 公共部分和 654B 专家部分，按独立均匀路由估计触及的专家数，MTP 每轮平均生成 1.8 个 token。这些是教学假设，实际要测路由偏斜和接受率。',
 html:`<div class="g2"><div class="card">
  <p class="small mute">机器</p><div class="seg" id="kG"></div>
  <p class="small mute" style="margin-top:10px">权重精度</p><div class="seg" id="kW"></div>
  <p class="small mute" style="margin-top:10px">KV cache 精度</p><div class="seg" id="kK"></div>
  <p class="small mute" style="margin-top:10px">并行方式</p><div class="seg" id="kL"></div>
  <p class="small mute" style="margin-top:10px">专家负载均衡</p><div class="seg" id="kE"></div>
  <p class="small mute" style="margin-top:10px">投机解码</p><div class="seg" id="kS"></div>
  <div id="kSl" style="margin-top:10px"></div></div>
  <div class="card"><div id="kChk"></div><div id="kMem"></div><div id="kTime"></div></div></div>
  <div class="card"><div id="kChart"></div></div><div id="kGoal"></div>`,
 init(sec,DG){const st={gpu:'h200',w:'fp8',kv:'bf16',lay:'tp',eplb:0,spec:'none'};
  const goal=DG.goal(sec.querySelector('#kGoal'),'f20','在 8 × H200、上下文 8K、不用 4-bit 权重的前提下，让 TPOT ≤ 60 ms、吞吐 ≥ 15,000 token/s，并且显存放得下。');
  const S=(id,opts,k,cast)=>DG.seg(sec.querySelector(id),opts,String(st[k]),v=>{st[k]=cast?cast(v):v;upd()});
  S('#kG',[['h200','8 × H200'],['h100','8 × H100']],'gpu');
  S('#kW',[['bf16','BF16'],['fp8','FP8'],['w4','4-bit']],'w');
  S('#kK',[['bf16','BF16'],['fp8','FP8']],'kv');
  S('#kL',[['tp','纯 TP=8'],['tpep','注意力 TP + 专家 EP'],['dpep','DP 注意力 + 专家 EP']],'lay');
  S('#kE',[['0','关'],['1','EPLB 开']],'eplb',Number);
  S('#kS',[['none','不用'],['mtp','MTP（每步多猜 1 个）']],'spec');
  const sl=DG.sliders(sec.querySelector('#kSl'),[{k:'B',l:'并发请求数（整台机器）',min:16,max:1024,v:64,step:16},{k:'ctx',l:'平均上下文',min:2048,max:32768,v:8192,step:2048,u:' token'}],upd);
  function upd(){const c={...st,...sl.vals},r=sim(c),ms=v=>(v*1e3).toFixed(1)+' ms';
   const ok=[[r.fit,`显存：每卡 ${(r.mem/1e9).toFixed(0)} GB / 可用 ${(r.cap/1e9).toFixed(0)} GB`],[c.w!=='w4','质量：没有用 4-bit 权重'],[r.fit&&r.tpot<=0.06,`TPOT：${r.fit?ms(r.tpot):'放不下'}（目标 ≤ 60 ms）`],[r.fit&&r.thr>=15000,`吞吐：${r.fit?Math.round(r.thr).toLocaleString():'0'} token/s（目标 ≥ 15,000）`]];
   sec.querySelector('#kChk').innerHTML='<h3>检查</h3>'+ok.map(([o,t])=>`<p>${o?'✅':'❌'} ${t}</p>`).join('');
   sec.querySelector('#kMem').innerHTML='<p class="small mute" style="margin-top:12px">每张卡的显存</p>'+DG.bars([['权重',r.wGPU/1e9,GP[c.gpu].M/1e9,'var(--c4)',(r.wGPU/1e9).toFixed(0)+' GB'],['KV cache',r.kvGPU/1e9,GP[c.gpu].M/1e9,r.fit?'var(--line2)':'var(--warn)',(r.kvGPU/1e9).toFixed(0)+' GB']]);
   const mx=Math.max(r.tW+r.tKV,r.tC,r.tN,0.001);
   sec.querySelector('#kTime').innerHTML='<p class="small mute" style="margin-top:12px">一步 decode 的耗时拆解</p>'+DG.bars([['读权重',r.tW*1e3,mx*1e3,'var(--c4)',ms(r.tW)],['读 KV',r.tKV*1e3,mx*1e3,'var(--line2)',ms(r.tKV)],['计算',r.tC*1e3,mx*1e3,'var(--c1)',ms(r.tC)],['通信',r.tN*1e3,mx*1e3,'var(--warn)',ms(r.tN)]]);
   const xs=[];for(let b=16;b<=1024;b+=16)xs.push(b);
   const rs=xs.map(b=>sim({...c,B:b}));
   DG.chart(sec.querySelector('#kChart'),{xs,series:[{n:'TPOT（ms）',c:'var(--warn)',ys:rs.map(x=>x.fit?x.tpot*1e3:NaN)}],hl:[{y:60,t:'SLO 60 ms'}],mark:c.B,xl:'并发请求数（放不下的部分不画）',yl:'TPOT（ms）',ymin:0,al:'TPOT 随并发变化'});
   if(c.gpu==='h200'&&c.ctx>=8192&&ok.every(x=>x[0]))goal.hit();}
  upd();}},
city:{title:'通关配置：两家的启动命令',
 lead:'一种能过关的配置是：FP8 权重、FP8 KV、DP 注意力 + 专家并行、打开 EPLB、用模型自带的 MTP 层做投机解码，并发开到几百。下面是两家对应的写法。',
 rows:[
  ['DP 注意力 + EP','<code>--data-parallel-size 8 --enable-expert-parallel</code>','<code>--tp 8 --enable-dp-attention --dp 8</code>，EP 随之开启或用 <code>--ep-size 8</code>'],
  ['KV FP8','<code>--kv-cache-dtype fp8</code>','<code>--kv-cache-dtype fp8_e4m3</code>'],
  ['MTP','<code>--speculative-config</code> 里指定 MTP 方法和 1 个草稿 token','<code>--speculative-algorithm EAGLE</code>（DeepSeek 的 MTP 走这个入口），草稿 1 步'],
  ['EPLB','<code>--enable-eplb</code>','<code>--enable-eplb</code>'],
  ['all-to-all','可选 DeepEP 等后端','<code>--moe-a2a-backend deepep</code>']
 ],head:['','vLLM','SGLang'],
 note:'这一层的参数名在两家都更新得很快，上线前请用各自的 <code>--help</code> 和官方 DeepSeek 部署文档核对。'},
trial:{title:'Boss 复盘',
 quiz:[
  {q:'为什么 8 × H100 不能满足这个客户？',opts:['H100 算力不够','FP8 权重 671 GB 超过 8 张 H100 的 640 GB，只能上 4-bit，而客户不接受 4-bit','H100 没有 NVLink','H100 不支持 MoE'],a:1,why:'先算显存放不放得下，这是部署的第一步。',hint:'第一道墙。'},
  {q:'把纯 TP=8 换成 DP 注意力 + EP，为什么能开更大的并发？',opts:['DP 更快','MLA 的 KV 在 TP 下每张卡都存一整份；DP 注意力下每张卡只存自己那批请求的 KV，同样显存能放 8 倍请求','EP 减少了权重','DP 不需要 KV'],a:1,why:'这就是 DeepSeek 类模型普遍用 DP 注意力的原因。',hint:'第二道墙。'},
  {q:'不开 MTP、并发很小时，TPOT 主要花在哪？',opts:['计算','每步都要把每张卡上 80 多 GB 的专家权重读一遍','通信','采样'],a:1,why:'decode 是内存墙，大 MoE 更明显；只有大批量或投机解码才能摊薄。',hint:'看控制台的耗时拆解。'},
  {q:'关掉 EPLB 后，同样配置的 TPOT 变长了。为什么？',opts:['EPLB 本身能加速 kernel','热门专家所在的卡最慢，所有卡每层都要等它；EPLB 把负载摊平','EPLB 减少了通信','EPLB 压缩了权重'],a:1,why:'大规模 EP 的效率由最慢的卡决定。F24 会讲更大规模下的做法。',hint:'回到 F19 第 3 幕。'}
 ],
 lab:{p:'如果你有 8 × H200（或租一台），可以直接部署 DeepSeek-V3，用不同并发压测，对比纯 TP 和 DP 注意力 + EP。',
  v:'vllm serve deepseek-ai/DeepSeek-V3 \\\n  --data-parallel-size 8 --enable-expert-parallel \\\n  --kv-cache-dtype fp8 --enable-eplb \\\n  --speculative-config \'{"method":"deepseek_mtp","num_speculative_tokens":1}\'',
  s:'python -m sglang.launch_server --model-path deepseek-ai/DeepSeek-V3 \\\n  --tp 8 --enable-dp-attention --dp 8 \\\n  --kv-cache-dtype fp8_e4m3 --enable-eplb \\\n  --speculative-algorithm EAGLE --speculative-num-steps 1 \\\n  --speculative-eagle-topk 1 --speculative-num-draft-tokens 2 \\\n  --trust-remote-code',
  note:'数字是教学用的粗略估算，真实吞吐取决于版本、kernel、网络和请求分布。MTP 方法名和参数以你所用版本为准。'}}
});
};
})();
