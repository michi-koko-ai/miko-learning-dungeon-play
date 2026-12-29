/* 可以走进去的地下城：石墙迷宫、双猫和各层守关角色。光照在建模时烘焙进顶点颜色，所以手机也跑得动。
   World.load(i, isDone) 建一层；World.goTo(id) 自动走过去；cb.near / cb.act 回调给 game.js。 */
{
const T=THREE,C=2,WALL=2.4,LOW=.5,V0=72/614;
T.ColorManagement.enabled=false;
const ZONES=[
 {fog:'#f6ead0',top:[.84,.86,.66],amb:[1.17,1.18,1.28],glow:[.24,.17,.09],earth:0,pool:'#a9d6cf',mote:'petal',tree:1},
 {fog:'#f3d9b4',top:[.92,.80,.62],amb:[1.12,1.04,1.04],glow:[.50,.33,.18],earth:1,pool:'#e9b878',mote:'fire',tree:.35},
 {fog:'#dcebe2',top:[.76,.85,.74],amb:[1.05,1.17,1.30],glow:[.28,.21,.13],earth:0,pool:'#86cfcb',mote:'drop',tree:.6},
 {fog:'#f8dcd6',top:[.92,.80,.72],amb:[1.20,1.11,1.26],glow:[.26,.16,.12],earth:0,pool:'#f3b9bd',mote:'petal',tree:1.2},
 {fog:'#c9a98f',top:[.80,.66,.58],amb:[1.0,.90,.98],glow:[.60,.40,.24],earth:1,pool:'#7d8fae',mote:'star',tree:.5}];
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* ---------- 迷宫布局：五间房一路向北，折返走廊相连，带死胡同 ---------- */
function layout(fi){
 const r=rng(fi*977+31),ri=(a,b)=>a+Math.floor(r()*(b-a+1)),P=7,W=19+P*2,rooms=[],hs=[5,5,5,5,6];
 const flip=fi%2,H=hs.reduce((a,b)=>a+b,0)+4*5+P*2+2,g=Array.from({length:H},()=>new Uint8Array(W));
 const lay={W,H,g,objs:[],lamps:[],decor:[],doors:[],rooms,block:new Set()};
 let z=H-P-1;
 hs.forEach((h,i)=>{const w=7,cx=P+(i===4?9:((i+flip)%2?ri(12,14):ri(4,6)));rooms.push({cx,z0:z-h+1,z1:z,x0:cx-3,x1:cx+3});
  for(let a=z-h+1;a<=z;a++)for(let b=cx-3;b<=cx+3;b++)g[a][b]=1;z-=h+5});
 let fish=0;
 for(let i=0;i<4;i++){const a=rooms[i],b=rooms[i+1],h=a.z0-2,dir=b.cx>a.cx?1:-1;
  g[a.z0-1][a.cx]=1;for(let x=a.cx;x!==b.cx+dir;x+=dir)g[h][x]=1;for(let q=h;q>b.z1;q--)g[q][b.cx]=1;
  lay.doors.push({x:a.cx,z:a.z0-1,k:'noren'});if(i===3)lay.doors.push({x:b.cx,z:b.z1+1,k:'torii'});
  const n=ri(2,3);let ex=a.cx;for(let k=1;k<=n;k++){ex=a.cx-dir*k;if(ex<P||ex>=W-P){ex+=dir;break}g[h][ex]=1}
  if(i<3&&ex!==a.cx)lay.objs.push({id:'fish'+(fish++),t:'fish',x:ex,z:h});
  lay.lamps.push({x:b.cx-dir*2,z:h,s:1})}
 const put=(id,t,room,dx,dz,o)=>{const R=rooms[room],x=R.cx+dx,zz=R.z0+dz;lay.objs.push({id,t,x,z:zz,...o});if(t!=='fish')lay.block.add(x+','+zz)};
 const s=()=>r()<.5?-1:1;let q=s();
 put('post','post',0,-q,1);put('s0','stele',0,2*q,1,{n:0});put('s1','stele',1,2*s(),1,{n:1});
 q=s();put('trial','trial',2,0,2);
 q=s();put('s2','stele',3,-2*q,1,{n:2});put('shelf','shelf',3,2*q,0);put('quest','quest',3,3*q,2);
 put('foe','foe',4,0,2);put('stairs','stairs',4,0,0);
 rooms.forEach((R,i)=>{const e=i===4?[-3,3]:[-3,3];
  [-1,1].forEach(d=>lay.lamps.push({x:R.cx+d*(i===4?2:1),z:R.z0,s:1.15}));
  e.forEach(d=>{const x=R.cx+d;if(!lay.block.has(x+','+R.z0)){lay.decor.push({t:r()<.6?'tree':'bush',x,z:R.z0});lay.block.add(x+','+R.z0)}});
  const d=r()<.5?-3:3;[0,1].forEach(k=>{const x=R.cx+d,zz=R.z1-k;if(!lay.block.has(x+','+zz)){lay.decor.push({t:'pool',x,z:zz});lay.block.add(x+','+zz)}});
  lay.decor.push({t:'jar',x:R.cx-d,z:R.z1});lay.block.add((R.cx-d)+','+R.z1)});
 lay.spawn={x:rooms[0].cx,z:rooms[0].z1-1};return lay}

/* ---------- 渲染 ---------- */
let R,scene,cam,canvas,cb={},lay,zone,root,cats=[],objs=[],anim=[],gates=[],pl,path=[],onArrive=null,keys={},raf=0,last=0,active=false,near=null,seen,speed=1,lead='michi',tex={},reduce=matchMedia('(prefers-reduced-motion:reduce)').matches,clock=0;
let prints,trailStart=0,trailSize=0;
let turnSign,guideCells,viewW=0,viewH=0,bellLeft=1,bellBelow=1,entryShift=0;
let generation=0,currentFloor=-1,routeId=null,focusId=null,beacon=null;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
motion.addEventListener?.('change',e=>{reduce=e.matches});
const loader=()=>new T.TextureLoader();
function load(n,o={}){if(tex[n])return tex[n];const t=loader().load('img/'+n+'.webp');t.anisotropy=4;if(o.r)t.wrapS=t.wrapT=T.RepeatWrapping;return tex[n]=t}
const waits={};
function ready(n){return waits[n]=waits[n]||new Promise(r=>{const t=tex[n]=loader().load('img/'+n+'.webp',r,undefined,r);t.anisotropy=4;setTimeout(r,8000)})}
const copy=n=>{const t=load(n).clone();if(t.image)t.needsUpdate=true;return t};
function cv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=4;return t}
function common(){
 tex.glow=cv(128,128,(g)=>{const d=g.createRadialGradient(64,64,2,64,64,64);d.addColorStop(0,'rgba(255,236,196,.8)');d.addColorStop(.35,'rgba(255,206,140,.26)');d.addColorStop(1,'rgba(255,190,120,0)');g.fillStyle=d;g.fillRect(0,0,128,128)});
 tex.shadow=cv(128,64,(g)=>{g.scale(1,.5);const d=g.createRadialGradient(64,64,4,64,64,62);d.addColorStop(0,'rgba(84,54,34,.5)');d.addColorStop(1,'rgba(84,54,34,0)');g.fillStyle=d;g.fillRect(0,0,128,128)});
 tex.top=cv(256,256,(g)=>{g.fillStyle='#f4f0e4';g.fillRect(0,0,256,256);const r=rng(5);for(let i=0;i<900;i++){const x=r()*256,y=r()*256,s=5+r()*11,v=196+r()*56|0;g.fillStyle=`rgba(${v},${v},${v-12},.55)`;for(const ox of[0,-256,256])for(const oy of[0,-256,256]){g.beginPath();g.ellipse(x+ox,y+oy,s,s*.6,r()*3,0,7);g.fill()}}});
 tex.top.wrapS=tex.top.wrapT=T.RepeatWrapping;
 tex.paw=cv(128,128,g=>{
  g.lineJoin='round';g.lineWidth=7;g.strokeStyle='#ffefac';g.fillStyle='#b65a21';
  for(const [x,y,a,b,r] of [[64,87,32,22,0],[22,57,11,14,-.45],[48,33,11,16,-.16],[80,33,11,16,.16],[106,57,11,14,.45]]){
   g.beginPath();g.ellipse(x,y,a,b,r,0,Math.PI*2);g.stroke();g.fill()
  }
 });
 tex.turn=cv(128,128,g=>{
  g.lineJoin='round';g.lineCap='round';
  g.beginPath();g.moveTo(18,76);g.lineTo(64,25);g.lineTo(110,76);g.lineTo(64,58);g.closePath();
  g.moveTo(39,95);g.lineTo(64,80);g.lineTo(89,95);
  g.lineWidth=20;g.strokeStyle='#fff7d0';g.stroke();
  g.lineWidth=11;g.strokeStyle='#175046';g.stroke();g.fillStyle='#ffd982';g.fill()
 });
 tex.petal=cv(32,32,g=>{g.fillStyle='#f7b9bd';g.beginPath();g.ellipse(16,16,12,7,.6,0,7);g.fill()});
 tex.drop=cv(32,32,g=>{g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(16,16,6,0,7);g.fill()});
 tex.mark=cv(96,112,g=>{g.fillStyle='#fffaf0';g.strokeStyle='#6b4a35';g.lineWidth=5;g.beginPath();g.roundRect(10,8,76,72,22);g.fill();g.stroke();g.beginPath();g.moveTo(38,79);g.lineTo(48,98);g.lineTo(58,79);g.fill();g.stroke();g.fillStyle='#fffaf0';g.fillRect(38,72,20,8);g.fillStyle='#c25a2c';g.beginPath();g.ellipse(48,54,13,11,0,0,7);g.fill();[[31,42],[42,31],[54,31],[65,42]].forEach(p=>{g.beginPath();g.ellipse(p[0],p[1],5,6.5,0,0,7);g.fill()})});
 tex.post=cv(96,112,g=>{
  g.fillStyle='#fff8de';g.strokeStyle='#983627';g.lineWidth=6;g.lineJoin='round';
  g.beginPath();g.roundRect(5,11,86,62,11);g.fill();g.stroke();
  g.beginPath();g.moveTo(9,19);g.lineTo(48,47);g.lineTo(87,19);g.stroke();
  g.fillStyle='#d74935';g.beginPath();g.arc(48,47,11,0,2*Math.PI);g.fill()
 });
 tex.ok=cv(96,112,g=>{g.fillStyle='#7e9b76';g.beginPath();g.arc(48,46,26,0,7);g.fill();g.strokeStyle='#fffaf0';g.lineWidth=8;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(36,47);g.lineTo(45,56);g.lineTo(61,37);g.stroke()});
 tex.water=cv(256,256,g=>{g.fillStyle='#fff';g.fillRect(0,0,256,256);const r=rng(3);g.lineWidth=3;for(let i=0;i<26;i++){g.strokeStyle=`rgba(120,170,180,${.10+r()*.16})`;g.beginPath();g.ellipse(r()*256,r()*256,18+r()*30,8+r()*12,r()*3,r()*3,3+r()*3);g.stroke()}const pad=(x,y,s,a)=>{g.fillStyle='rgba(60,90,90,.16)';g.beginPath();g.arc(x+5,y+7,s,a,a+5.7);g.lineTo(x+5,y+7);g.fill();g.fillStyle='#8fb48a';g.beginPath();g.arc(x,y,s,a,a+5.7);g.lineTo(x,y);g.fill();g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=2;for(let k=1;k<6;k++){g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a+k*.95)*s*.8,y+Math.sin(a+k*.95)*s*.8);g.stroke()}};pad(66,74,30,.4);pad(116,52,19,2.4);pad(196,196,26,4);for(let k=0;k<7;k++){g.fillStyle=k%2?'#ffd9dc':'#fff2ee';g.save();g.translate(70,66);g.rotate(k*.9);g.beginPath();g.ellipse(0,-9,5,10,0,0,7);g.fill();g.restore()}g.fillStyle='#f0c36a';g.beginPath();g.arc(70,66,4,0,7);g.fill()});
 tex.shelf=cv(256,320,g=>{g.fillStyle='#8a5b3c';g.fillRect(0,0,256,320);const r=rng(9),c=['#d98f6c','#e9c98f','#93ab88','#c97b7b','#f1e3c6','#8fb0b3','#b98a5e'];for(let s=0;s<3;s++){g.fillStyle='#5f3d29';g.fillRect(14,14+s*100,228,86);let x=18;while(x<226){const w=12+r()*16,h=54+r()*26;g.fillStyle=c[r()*7|0];g.fillRect(x,14+s*100+86-h,w,h);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x+3,14+s*100+96-h,w-6,5);x+=w+2}}});
 tex.board=cv(320,220,g=>{g.fillStyle='#9a6a47';g.fillRect(0,0,320,220);g.fillStyle='#c99a6b';g.fillRect(12,12,296,196);[[30,30,-.05],[120,24,.04],[214,34,-.03],[60,112,.05],[170,116,-.04]].forEach(p=>{g.save();g.translate(p[0]+36,p[1]+38);g.rotate(p[2]);g.fillStyle='#fffaf0';g.fillRect(-34,-36,68,72);g.fillStyle='#c25a2c';g.beginPath();g.arc(0,-30,5,0,7);g.fill();g.fillStyle='#cbb79b';for(let k=0;k<4;k++)g.fillRect(-24,-14+k*12,k===3?28:48,4);g.restore()})});
}
const stele=n=>cv(256,384,g=>{const im=tex.floor.image;g.fillStyle='#dcc9a4';g.fillRect(0,0,256,384);if(im&&im.width){g.globalAlpha=.8;g.drawImage(im,0,0,256,256,0,0,256,384);g.globalAlpha=1}g.fillStyle='rgba(120,84,54,.18)';g.fillRect(0,0,256,384);g.strokeStyle='#8a6243';g.lineWidth=7;g.strokeRect(22,22,212,340);g.fillStyle='#7b3f22';g.font='600 170px "LXGW WenKai Screen","Noto Serif SC",serif';g.textAlign='center';g.fillText('壱弐参'[n],128,250)});

/* 可变顶点网格 */
class Mesh{constructor(){this.p=[];this.u=[];this.c=[];this.i=[]}
 quad(a,b,c,d,uv,L,nx=1,ny=1){const s=this.p.length/3,lerp=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t];
  for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){const P=lerp(lerp(a,b,x/nx),lerp(d,c,x/nx),y/ny);this.p.push(...P);this.u.push(uv[0]+(uv[2]-uv[0])*x/nx,uv[1]+(uv[3]-uv[1])*y/ny);this.c.push(...L(P))}
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const k=s+y*(nx+1)+x;this.i.push(k,k+1,k+nx+2,k,k+nx+2,k+nx+1)}}
 build(map){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.i);return new T.Mesh(g,new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide}))}}

function build(fi,isDone,outfit=fi){
 lay=layout(fi);zone=ZONES[FLOORS[fi].ch];const {g,W,H}=lay,Z=zone,r=rng(fi+7);
 const fl=(x,z)=>z>=0&&z<H&&x>=0&&x<W&&g[z][x];
 const fog=new T.Color(Z.fog),fc=[fog.r,fog.g,fog.b];scene.background=fog;scene.fog=new T.Fog(fog,22,52);
 // 到地板的距离
 const D=Array.from({length:H},()=>new Int8Array(W).fill(99)),Q=[];for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(g[z][x]){D[z][x]=0;Q.push([x,z])}
 while(Q.length){const [x,z]=Q.shift();for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const X=x+a,Y=z+b;if(X>=0&&Y>=0&&X<W&&Y<H&&D[Y][X]>D[z][x]+1){D[Y][X]=D[z][x]+1;Q.push([X,Y])}}}
 const ht=(x,z)=>{if(fl(x,z))return 0;for(let b=1;b<=2;b++)for(let a=-1;a<=1;a++)if(fl(x+a,z-b)&&(a===0||b===1))return LOW;return WALL};
 const lamps=lay.lamps.filter(l=>fl(l.x,l.z)&&!fl(l.x,l.z-1)).map(l=>[l.x*C,1.6,l.z*C-C/2+.25,l.s]);lay.lampPos=lamps;
 const lit=(P,ao=1)=>{let G=0;for(const l of lamps){const dx=P[0]-l[0],dy=(P[1]-l[1])*.8,dz=P[2]-l[2],d=dx*dx+dy*dy+dz*dz;if(d<34)G+=l[3]*Math.pow(1-d/34,2)}G=Math.min(G,1.15);return Z.amb.map((a,k)=>(a*.86+Z.glow[k]*G)*ao)};
 const floorAO=P=>{let m=1;const x=Math.round(P[0]/C),z=Math.round(P[2]/C),ex=P[0]/C-x,ez=P[2]/C-z;for(const [a,b,w] of [[0,-1,.3],[-1,0,.2],[1,0,.2]])if(!fl(x+a,z+b)){const d=a?.5-a*ex:.5+ez;m*=1-w*Math.max(0,1-d/.55)}return m};
 const F=new Mesh,WL=new Mesh,TP=new Mesh;
 for(let z=0;z<H;z++)for(let x=0;x<W;x++){const X=x*C,Y=z*C,h=C/2;
  if(fl(x,z)){let room=lay.rooms.some(q=>x>=q.x0&&x<=q.x1&&z>=q.z0&&z<=q.z1),k=room?(r()*4|0):(Z.earth&&r()<.8?4+(r()*2|0):r()*4|0);if(!Z.earth&&!room&&r()<.35)k=4+(r()*2|0);
   const u=k%3/3,v=1-(k/3|0)/2,e=.004;F.quad([X-h,0,Y-h],[X+h,0,Y-h],[X+h,0,Y+h],[X-h,0,Y+h],[u+e,v-e,u+1/3-e,v-.5+e],P=>lit(P,floorAO(P)),4,4);continue}
  const y=ht(x,z),d=D[z][x];if(d>7)continue;
  const tc=P=>{const n=Math.min(1,Math.max(0,(d-1)/5+(((P[0]*13+P[2]*7)%5)-2)*.02)),L=lit(P);return Z.top.map((t,k)=>t*L[k]*(1-n)+fc[k]*n)};
  TP.quad([X-h,y,Y-h],[X+h,y,Y-h],[X+h,y,Y+h],[X-h,y,Y+h],[x*.6,z*.6,x*.6+.6,z*.6+.6],tc,2,2);
  const sides=[[0,1,[X-h,Y+h],[X+h,Y+h]],[0,-1,[X+h,Y-h],[X-h,Y-h]],[1,0,[X+h,Y+h],[X+h,Y-h]],[-1,0,[X-h,Y-h],[X-h,Y+h]]];
  for(const [a,b,p,q] of sides){const ny=ht(x+a,z+b);if(ny>=y)continue;const f=fl(x+a,z+b),u=((x+z)%2)*.5,top=1-V0,bv=(ny/WALL)*top;
   const L=P=>{const o=lit([P[0]+a*.3,P[1],P[2]+b*.3],(a?.86:1)*(.78+.22*Math.min(1,(P[1]-ny)/.7)));if(f)return[o[0],o[1]*.98,o[2]*.84];const n=Math.min(1,d/6);return o.map((v,k)=>v*Z.top[k]*(1-n)+fc[k]*n)};
   WL.quad([p[0],ny,p[1]],[q[0],ny,q[1]],[q[0],y,q[1]],[p[0],y,p[1]],[u,bv*(y<1?1:1),u+.5,y<1?.18:top],L,2,3);
   if(f){const o=.2,i=.42,rd=.26,U=[u,1-V0,u+.5,1],cl=P=>{const o=lit(P,b===-1?.9:1.03);return[o[0],o[1]*.98,o[2]*.8]};
    WL.quad([p[0]+a*o,y-.04,p[1]+b*o],[q[0]+a*o,y-.04,q[1]+b*o],[q[0]-a*.12,y+rd,q[1]-b*.12],[p[0]-a*.12,y+rd,p[1]-b*.12],U,cl,2,1);
    WL.quad([p[0]-a*.12,y+rd,p[1]-b*.12],[q[0]-a*.12,y+rd,q[1]-b*.12],[q[0]-a*i,y+.02,q[1]-b*i],[p[0]-a*i,y+.02,p[1]-b*i],[u,1,u+.5,1-V0],cl,2,1)}}}
 root.add(F.build(load('floor')),WL.build(load('wall')),TP.build(tex.top));

 const tint=(x,z,k=1)=>{const L=lit([x,.8,z]);return new T.Color(Math.min(1,L[0]*k),Math.min(1,L[1]*k),Math.min(1,L[2]*k))};
 const sprite=(map,w,h,x,y,z,o={})=>{const m=new T.Mesh(new T.PlaneGeometry(w,h).translate(0,h/2,0),new T.MeshBasicMaterial({map,transparent:true,alphaTest:o.at??.35,depthWrite:o.dw??true,side:T.DoubleSide,color:o.c||0xffffff,opacity:o.o??1,blending:o.add?T.AdditiveBlending:T.NormalBlending,fog:!o.add}));m.position.set(x,y,z);m.rotation.x=o.rx??-.42;root.add(m);return m};
 const shadow=(x,z,w)=>{const m=new T.Mesh(new T.PlaneGeometry(w,w*.55),new T.MeshBasicMaterial({map:tex.shadow,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(x,.03,z);m.renderOrder=1;root.add(m);return m};
 const box=(w,h,d,c,x,y,z,map)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color:c,map:map||null}));m.position.set(x,y,z);root.add(m);return m};
 const cyl=(a,b,h,c,x,y,z,n=20)=>{const m=new T.Mesh(new T.CylinderGeometry(a,b,h,n),new T.MeshLambertMaterial({color:c}));m.position.set(x,y,z);root.add(m);return m};
 const glow=(x,y,z,s,o=.8)=>{const m=new T.Sprite(new T.SpriteMaterial({map:tex.glow,transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending,fog:false}));m.position.set(x,y,z);m.scale.setScalar(s);root.add(m);return m};
 // 灯笼：装备图里的那盏
 const lt=copy('gear');lt.repeat.set(1/5,1/3);lt.offset.set(4/5,1/3);lt.needsUpdate=true;
 lamps.forEach((l,k)=>{sprite(lt,.95,.95,l[0],l[1]-.45,l[2]+.12,{rx:-.2});const s=glow(l[0],l[1]+.12,l[2]+.35,3,.62*Math.min(1.2,1/Z.amb[2]));if(!reduce)anim.push(t=>s.material.opacity=.5+.1*Math.sin(t*2.1+k*1.7)+.06*Math.sin(t*5.3+k))});
 // 装饰
 lay.decor.forEach((d,k)=>{const x=d.x*C,z=d.z*C;
  if(d.t==='tree'){sprite(load('tree1'),2.9,2.7,x,0,z+.35,{c:tint(x,z)});shadow(x,z+.5,2.8)}
  if(d.t==='bush'){sprite(load('bush'),2.6,2.45,x,0,z+.35,{c:tint(x,z)});shadow(x,z+.5,2.6)}
  if(d.t==='jar'){[[-.25,0,.36,.8],[.4,.3,.27,.55]].forEach(j=>{cyl(j[2]*.72,j[2]*.8,j[3],0xc98d63,x+j[0],j[3]/2,z+j[1]);cyl(j[2]*.55,j[2]*.6,.1,0xf1e3c6,x+j[0],j[3]+.04,z+j[1])});shadow(x,z+.2,1.6)}
  if(d.t==='pool'){const m=new T.Mesh(new T.PlaneGeometry(C-.24,C-.2),new T.MeshBasicMaterial({color:Z.pool,map:tex.water}));m.rotation.x=-Math.PI/2;m.position.set(x,.05,z);root.add(m);
   [[0,-1],[0,1],[-1,0],[1,0]].forEach(([a,b])=>{if(lay.decor.some(e=>e.t==='pool'&&e.x===d.x+a&&e.z===d.z+b)){const n=new T.Mesh(new T.PlaneGeometry(C-.24,.24),new T.MeshBasicMaterial({color:Z.pool}));n.rotation.x=-Math.PI/2;n.position.set(x,.049,z+b*C/2);root.add(n);return}box(a?.22:C+.1,.24,b?.22:C+.1,0xf6ead2,x+a*(C/2-.06),.1,z+b*(C/2-.06))});
   const s=[0,1,2].map(q=>{const e=new T.Mesh(new T.RingGeometry(.2,.235,28),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5}));e.rotation.x=-Math.PI/2;e.position.set(x+(q-1)*.45,.07+q*.001,z+(q%2-.5)*.7);root.add(e);return e});
   if(!reduce)anim.push(t=>s.forEach((e,q)=>{const p=(t*.35+q*.33+k*.2)%1;e.scale.setScalar(.5+p*2);e.material.opacity=.55*(1-p)}))}});
 // 迷宫外的树影
 for(let z=2;z<H-1;z++)for(let x=1;x<W-1;x++){const d=D[z][x];if(d<1||d>5||r()>.17*Z.tree)continue;if(ht(x,z)!==WALL)continue;let ok=true;for(let b=1;b<=4;b++)for(let a=-1;a<=1;a++)if(fl(x+a,z-b))ok=false;if(!ok||(d<2&&fl(x,z+1)))continue;
  const n=Math.min(.85,(d-1)/5),c=new T.Color(1,1,1);const m=sprite(load(r()<.62?'tree1':'bush'),3+r(),2.8+r()*.8,x*C+(r()-.5),WALL-.15,z*C+r()*.4,{c});m.material.opacity=1-n*.8;m.material.alphaTest=.1;m.material.depthWrite=false}
 // 门口的一对屏风。只将当前层的明信片留在显存里，离开时随场景释放。
 const chapter=FLOORS[fi].ch,gate=window.TravelGate;
 const room=lay.rooms[0],side=Math.sign(lay.objs.find(o=>o.id==='s0').x-room.cx);
 const paper=tex['shoji-'+chapter]??=gate.lattice(cv,chapter);
 const map=tex['noren-'+chapter]??=gate.curtainPrint(cv,chapter);
 const n='letters-'+(1+Math.floor(fi/4));
 const floorArt=gate.gallery(T,root,{fi,chapter,side,x:room.cx*C,z:room.z0*C-.91,paper});
 const print=loader().load('img/'+n+'.webp',image=>{
  if(floorArt.mural.parent===root)floorArt.mural.material.map=image;
  else image.dispose()
 });
 print.anisotropy=4;
 gates.push(dt=>floorArt.tick(dt,cats,reduce));
 lay.doors.forEach(d=>{const n0=root.children.length,x=d.x*C,z=d.z*C+C/2-.15;
  if(d.k==='noren'){
   [-1,1].forEach(s=>box(.18,2.5,.2,0x9a6440,x+s*.92,1.25,z));
   box(2.3,.2,.28,0x9a6440,x,2.35,z);
   const cloth=gate.curtain(T,map,root,x,z,d.x,true);
   anim.push(t=>{if(!reduce)cloth.tick(t,cats)})
  }
  else{const c=0xd4694a;[-1,1].forEach(s=>{cyl(.15,.18,3.1,c,x+s*1.15,1.55,z);cyl(.24,.26,.3,0x6b4a35,x+s*1.15,.15,z)});box(3.6,.24,.34,c,x,3.18,z);box(3.8,.12,.42,0x6b4a35,x,3.36,z);box(2.9,.17,.22,c,x,2.68,z);
   box(2.2,.09,.09,0xf0deb4,x,2.42,z+.1);for(let k=-2;k<=2;k++)if(k){const p=new T.Mesh(new T.PlaneGeometry(.16,.4),new T.MeshBasicMaterial({color:0xfffaf0,side:T.DoubleSide}));p.position.set(x+k*.42,2.18,z+.12);root.add(p);if(!reduce)anim.push(t=>p.rotation.z=.1*Math.sin(t*1.6+k))}}
  // Select the transparent shader before the first render. Either cat
  // passing under the lintel should be visible, including at fast travel.
  const ms=root.children.slice(n0).flatMap(m=>[].concat(m.material));
  ms.forEach(m=>m.transparent=true);
  const span=d.k==='noren'?2.4:3.35;
  let opacity=1;
  gates.push(dt=>{
   const crossing=cats.some(c=>c.z<z+1.6&&c.z>z-5&&Math.abs(c.x-x)<span);
   const to=crossing ? .2 : 1;
   if(opacity===to)return;
   opacity+=(to-opacity)*(reduce||!dt?1:1-Math.exp(-dt*12));
   if(Math.abs(opacity-to)<.02)opacity=to;
   ms.forEach(m=>m.opacity=opacity)
  })
 });
 // 物件
 objs=lay.objs.map(o=>{const x=o.x*C,z=o.z*C,q={...o,X:x,Z:z,done:isDone(o.id)};let top=2.1;
  if(o.t==='fish'){if(!q.done){q.m=sprite(load('fish'),.95,.64,x,.35,z,{});q.gl=glow(x,.6,z+.1,1.7,.5);shadow(x,z+.1,.9);if(!reduce)anim.push(t=>{q.m.position.y=.4+.12*Math.sin(t*2+o.x)})}return q}
  if(o.t==='stele'){const map=stele(o.n);box(1.35,.24,.8,0xdcc7a0,x,.12,z);const s=box(1.02,1.62,.3,0xffffff,x,1.0,z,map);s.material=[0,1,2,3].map(()=>new T.MeshLambertMaterial({color:0xcdb690})).concat([new T.MeshBasicMaterial({map,color:tint(x,z,1.08)}),new T.MeshLambertMaterial({color:0xcdb690})]);box(1.3,.16,.52,0x8798a8,x,1.88,z);shadow(x,z+.45,2);top=2.3}
  if(o.t==='trial'){cyl(1.02,1.12,.22,0xe5d3ae,x,.11,z,8);cyl(.78,.84,.2,0xf1e4c8,x,.3,z,8);cyl(.3,.4,.5,0xb9805a,x,.62,z,8);const gi=+FLOORS[fi].gear.i.slice(1)-1,t=copy('gear');t.repeat.set(1/5,1/3);t.offset.set(gi%5/5,1-(Math.floor(gi/5)+1)/3);
   q.m=sprite(t,1.3,1.3,x,1.0,z,{rx:-.3});q.m.material.color.set(q.done?0xffffff:0x8a7564);q.gl=glow(x,1.6,z-.1,3.2,q.done?.8:.3);if(!reduce)anim.push(k=>q.m.position.y=1.05+.09*Math.sin(k*1.8));shadow(x,z+.3,2.8);top=2.7}
  if(o.t==='shelf'){box(1.75,2.05,.55,0x8a5b3c,x,1.02,z-.55);const p=new T.Mesh(new T.PlaneGeometry(1.62,1.95),new T.MeshBasicMaterial({map:tex.shelf,color:tint(x,z,1.05)}));p.position.set(x,1.02,z-.27);root.add(p);shadow(x,z-.1,2.4);top=2.5}
  if(o.t==='quest'){[-1,1].forEach(s=>box(.12,1.7,.12,0x8a5b3c,x+s*.72,.85,z));const p=new T.Mesh(new T.BoxGeometry(1.6,1.05,.1),[0,1,2,3].map(()=>new T.MeshLambertMaterial({color:0x8a5b3c})).concat([new T.MeshBasicMaterial({map:tex.board,color:tint(x,z,1.05)}),new T.MeshLambertMaterial({color:0x8a5b3c})]));p.position.set(x,1.2,z);root.add(p);box(1.85,.12,.5,0x8798a8,x,1.82,z);shadow(x,z+.2,2);top=2.3}
  if(o.t==='post'){
   q.courier=Snowball.create();q.m=q.courier.root;
   const side=Math.sign(lay.rooms[0].cx-o.x);
   q.m.rotation.y=side*.227;q.m.position.set(x,.03,z);q.m.scale.setScalar(.964);root.add(q.m);
   q.sh=shadow(x,z+.14,2.1);top=2.68;
   let prior=0,watching=false;
   anim.push(t=>{
    const dt=cl(t-prior,0,.08);prior=t;
    if(reduce||Math.abs(pl.z-z)>13)return;
    const d=Math.hypot(pl.x-x,pl.z-z);
    if(!watching&&d<4.98){q.courier.act();watching=true}
    if(d>7)watching=false;
    const look=Math.atan2(pl.x-x,Math.max(.85,pl.z-z));
    q.courier.step(dt,look-q.m.rotation.y)
   })
  }
  if(o.t==='foe'){
   const boss=FLOORS[fi].boss,sc=boss?1.58:1.29;
   q.guard=Guardians.create(fi);
   q.m=q.guard.root;q.m.scale.setScalar(sc);q.m.position.set(x,.038,z);root.add(q.m);
   q.sh=shadow(x,z+.05,sc*2.13);q.gl=glow(x,1.12,z-.36,sc*3.7,.32);
   top=2.28*sc+.22;
   let previous=0,greeted=false;
   anim.push(t=>{
    const dt=Math.max(0,Math.min(.09,t-previous));previous=t;
    if(q.gone||Math.abs(pl.z-z)>17)return;
    const dx=pl.x-x,dz=pl.z-z;
    if(!greeted&&Math.hypot(dx,dz)<9.6){greeted=true;if(!reduce)q.guard.act('hello')}
    const yaw=cl(Math.atan2(dx,Math.max(1.8,dz)),-.69,.69);
    q.m.rotation.y+=(yaw-q.m.rotation.y)*(1-Math.exp(-4*dt));q.guard.step(dt)
   })
  }
  if(o.t==='stairs'){for(let k=0;k<5;k++)box(2.5-.2*k,.1,.34,[0xf1e4c8,0xdcc7a0,0xb9966f,0x8f6b4d,0x684a36][k],x,.06-.0*k,z+.62-k*.32);q.gl=glow(x,.5,z,3.4,.0);shadow(x,z,3);top=1.5}
  q.top=top;q.mk=sprite(q.done?tex.ok:o.t==='post'?tex.post:tex.mark,.62,.72,x,top,z+.1,{rx:-.5,at:.2});q.mk.material.depthTest=false;q.mk.renderOrder=5;q.mk.visible=o.t!=='stairs'&&!(o.t==='foe'&&q.done);if(!reduce)anim.push(t=>q.mk.position.y=top+.08*Math.sin(t*2.6+o.x));return q});
 // A soft ring marks one objective without changing the silhouette of the prop.
 beacon=new T.Group();
 for(const [r,w,color,opacity] of [[.95,.11,0xc16328,.72],[1.055,.07,0xfff5bc,.95]]){
  const m=new T.Mesh(new T.RingGeometry(r,r+w,48),new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.renderOrder=2;beacon.add(m)
 }
 beacon.visible=false;root.add(beacon);
 // One small, screen-sized marker for the next turn, clear of walls and the HUD.
 turnSign=new T.Sprite(new T.SpriteMaterial({map:tex.turn,transparent:true,depthTest:false,depthWrite:false,fog:false,sizeAttenuation:false}));
 turnSign.visible=false;turnSign.renderOrder=6;root.add(turnSign);
 // A single draw call for a short-lived hint, even along a long corridor.
 prints=new T.InstancedMesh(new T.PlaneGeometry(.72,.72),
  new T.MeshBasicMaterial({map:tex.paw,transparent:true,depthWrite:false}),120);
 prints.count=0;prints.visible=false;prints.frustumCulled=false;prints.renderOrder=3;root.add(prints)
 // 飘落物
 const N=reduce?0:90;if(N){const g2=new T.BufferGeometry(),p=new Float32Array(N*3),sd=[...Array(N)].map(()=>[r(),r(),r(),r()]);g2.setAttribute('position',new T.BufferAttribute(p,3));const fire=Z.mote==='fire'||Z.mote==='star';
  const pts=new T.Points(g2,new T.PointsMaterial({map:fire?tex.glow:Z.mote==='drop'?tex.drop:tex.petal,size:fire?.42:Z.mote==='drop'?.12:.24,transparent:true,depthWrite:false,opacity:fire?.9:.85,blending:fire?T.AdditiveBlending:T.NormalBlending}));pts.frustumCulled=false;root.add(pts);
  anim.push(t=>{for(let i=0;i<N;i++){const s=sd[i],up=fire||Z.mote==='drop';const y=((s[1]+(up?1:-1)*t*(.03+.03*s[3]))%1+1)%1;p[i*3]=pl.x+(s[0]-.5)*26+Math.sin(t*.6+s[2]*9)*1.1;p[i*3+1]=y*6;p[i*3+2]=pl.z+(s[2]-.55)*24}g2.attributes.position.needsUpdate=true})}
 // 猫
  cats=['michi','koko'].map((n,i)=>{
 const rig=new Cats.Cat(n,outfit,{mapLOD:true}),m=rig.root,sc=i?1.06:1.017;root.add(m);m.scale.setScalar(sc);
 const contacts=new T.InstancedMesh(new T.PlaneGeometry(.48,.56),
   new T.MeshBasicMaterial({map:tex.shadow,transparent:true,opacity:.83,depthWrite:false}),4);
 contacts.instanceMatrix.setUsage(T.DynamicDrawUsage);
 contacts.frustumCulled=false;contacts.renderOrder=2;root.add(contacts);
 return {rig,m,sc,n,contacts,sh:shadow(0,0,2.28),x:0,z:0,yaw:i?.65:.43,rest:0}
 });
if(lead==='koko')cats.reverse();
}
// Called behind a sheet or while restoring a stopped expedition. The logical
// party, route, shadows and coordinates stay intact when the wardrobe changes.
function setOutfit(outfit){
 if(!root||!Number.isInteger(outfit)||!FLOORS[outfit])return;
 for(const c of cats){
  const old=c.rig;
  if(old.fi===outfit)continue;
  const next=new Cats.Cat(c.n,outfit,{mapLOD:true}),m=next.root;
  m.position.copy(c.m.position);m.quaternion.copy(c.m.quaternion);m.scale.copy(c.m.scale);
  next.aim=old.aim;next.ph=old.ph;next.still=old.still;next.sit=old.sit;
  next.greeting=old.greeting;
  next.step(0);
  root.add(m);old.dispose();c.rig=next;c.m=m
 }
}
function hideFoe(q){q.gone=true;q.m.visible=q.sh.visible=q.gl.visible=q.mk.visible=false;const s=objs.find&&objs.find(o=>o.t==='stairs');if(s)openStairs(s)}
function openStairs(s){s.open=true;if(s.gl)s.gl.material.opacity=.95;if(s.mk)s.mk.visible=true}
const cell=v=>Math.round(v/C);
const walk=(x,z)=>lay.g[z]&&lay.g[z][x]&&!lay.block.has(x+','+z)&&!(objs.some(o=>o.t==='foe'&&!o.gone&&o.x===x&&o.z===z));
const cl=(x,a,b)=>x<a?a:x>b?b:x;
const free=(X,Z)=>{const r=.32;return[[r,0],[-r,0],[0,r*.6],[0,-r]].every(([a,b])=>walk(cell(X+a),cell(Z+b)))};
function bfs(sx,sz,ok){const K=(x,z)=>x+z*1000,prev=new Map([[K(sx,sz),null]]),q=[[sx,sz]];while(q.length){const [x,z]=q.shift();if(ok(x,z)){const p=[];let k=K(x,z);while(k!=null){p.push([k%1000,Math.floor(k/1000)]);k=prev.get(k)}return p.reverse()}for(const [a,b] of[[0,-1],[1,0],[-1,0],[0,1]]){const k=K(x+a,z+b);if(!prev.has(k)&&walk(x+a,z+b)){prev.set(k,K(x,z));q.push([x+a,z+b])}}}return null}
function reveal(){const x=cell(pl.x),z=cell(pl.z);let ch=false;for(let b=-4;b<=3;b++)for(let a=-4;a<=4;a++){const k=(x+a)+','+(z+b);if(a*a+b*b<20&&!seen.has(k)){seen.add(k);ch=true}}if(ch||reveal.c!==x+','+z){reveal.c=x+','+z;cb.map&&cb.map()}}
// Plan in world coordinates. A short quadratic arc rounds each turn entirely
// within the waypoint's own walkable tile, keeping both ends tangent to the path.
function plan(cells){
 const route=[],first=cells[0],x=first[0]*C,z=first[1]*C;
 if(cells.length>1&&Math.hypot(x-pl.x,z-pl.z)>.01){
  const dx=cells[1][0]*C-x,dz=cells[1][1]*C-z;
  const lateral=Math.abs(dx*(pl.z-z)-dz*(pl.x-x))/C;
  if(lateral>.25)route.push([x,z])
 }
 for(let i=1;i<cells.length;i++){
  const [x,z]=cells[i],a=cells[i-1],b=cells[i+1],X=x*C,Z=z*C;
  if(b&&a[0]!==b[0]&&a[1]!==b[1]){
   const arc=[];
   for(let k=0;k<=6;k++){
    const t=k/6,u=(1-t)**2,v=t*t;
    arc.push([X+.60*((a[0]-x)*u+(b[0]-x)*v),Z+.60*((a[1]-z)*u+(b[1]-z)*v)])
   }
   if(arc.every(([x,z])=>free(x,z))){route.push(...arc);continue}
  }
  route.push([X,Z])
 }
 return route
}
function routeTo(cells,id,f){
 path=plan(cells);routeId=path.length?id:null;onArrive=path.length?f:null;
 const partner=cats[1];
 if(partner){partner.pass=path.length?passingSpot(partner):null;partner.waypoint=partner.yieldTo=null}
 cb.routeChanged?.();
 if(!path.length)f?.()
}
function cancelRoute(){
 const wasMoving=path.length>0||routeId!=null;
 path=[];onArrive=null;routeId=null;
 if(cats[1])cats[1].pass=null;
 if(wasMoving)cb.routeChanged?.()
}
function finishArrival(){
 if(path.length||(!onArrive&&routeId==null))return;
 const f=onArrive;onArrive=null;routeId=null;
 cb.routeChanged?.();f?.()
}
function advance(ds){
 while(path.length&&ds>1e-7){
  const [x,z]=path[0],dx=x-pl.x,dz=z-pl.z,d=Math.hypot(dx,dz);
  const a=d>ds?ds/d:1,X=pl.x+dx*a,Z=pl.z+dz*a;
  if(!free(X,Z)){cancelRoute();return}
  pl.x=X;pl.z=Z;ds-=d;
  if(a===1)path.shift()
 }
}
function approachCells(o){
 const fromHere=test=>bfs(cell(pl.x),cell(pl.z),test);
 const dist=(x,z)=>Math.abs(x-o.x)+Math.abs(z-o.z);
 if(o.t==='trial'||o.t==='foe'){
  const facing=fromHere((x,z)=>z===o.z+(o.t==='foe'?2:1)&&Math.abs(x-o.x)===1);
  if(facing)return facing
 }
 return fromHere((x,z)=>o.t==='fish'?dist(x,z)===0:dist(x,z)===1&&z>=o.z)||fromHere((x,z)=>dist(x,z)<=1)
}
function indicate(id){
 if(!beacon)return;
 if(focusId===id&&beacon.visible)return;
 const o=objs.find(q=>q.id===id&&!q.gone&&(q.t!=='stairs'||q.open));
 guideCells=null;trailSize=0;focusId=o?.id??null;beacon.visible=!!o;
 if(o)beacon.position.set(o.X,.055,o.Z)
}
// Give the player a hint without moving either cat or changing their route.
function ringGuide(){
 if(!active||cb.busy()||!focusId||clock<(pl.nextRing||0))return false;
 const o=objs.find(q=>q.id===focusId&&!q.gone);
 if(!o)return false;
 const cells=bfs(cell(pl.x),cell(pl.z),(x,z)=>Math.abs(o.x-x)+Math.abs(o.z-z)===1);
 if(!cells)return false;
 const lead=cats[0].rig,still=!pl.go&&!path.length&&!lead.a&&lead.w<.2;
 if(still)lead.act('ring');else window.Sfx?.play('bell',.78);
 pl.nextRing=clock+.88;
 trailStart=clock+(still?.33:0);trailSize=0;
 const mark=new T.Object3D();
 cells.push([o.x,o.z]);
 for(let j=1;j<cells.length&&trailSize+2<=prints.instanceMatrix.count;j++){
  const [x,z]=cells[j-1],dx=cells[j][0]-x,dz=cells[j][1]-z;
  for(const side of [-1,1]){
   const t=side===1?.89:.4;
   if(j===cells.length-1&&side===1)break;
   mark.position.set(C*(x+t*dx)+side*.14*dz,.048,C*(z+t*dz)-side*.14*dx);
   mark.rotation.set(-Math.PI/2,0,Math.atan2(-dx,-dz));
   mark.updateMatrix();prints.setMatrixAt(trailSize++,mark.matrix)
  }
 }
 prints.instanceMatrix.needsUpdate=true;return true
}
function showGuide(){
 const age=clock-trailStart;
 if(age>=5.6)trailSize=0;
 prints.visible=trailSize>0&&age>=0;
 if(!prints.visible)return;
 prints.count=reduce?trailSize:Math.min(trailSize,1+Math.floor(age*14));
 prints.material.opacity=reduce?.96:.96*Math.min(1,(5.6-age)/.7)
}
function paintField(){
 // The context can already be invalid during the frame immediately
 // preceding webglcontextlost. Do not start new shader work in that gap.
 if(!R.getContext?.()?.isContextLost())R.render(scene,cam)
}
function tick(ts){
 if(!active)return;
 raf=requestAnimationFrame(tick);
 // Keep the field still behind a reading panel. Resume without a time jump.
 if(cb.busy()||R.getContext?.()?.isContextLost()){last=ts;return}
 const dt=Math.min(.1,Math.max(0,(ts-last)/1000));last=ts;
 if(dt>0)step(dt);
 if(active)paintField()
}
const signedAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const approach=(from,to,by)=>from+cl(to-from,-by,by);
const heading=(x,z)=>Math.atan2(x,z);
// Leave space for the leader's lifted tail and the following cat's face.
const strideGap=3.61;
function resetMotion(c){
 c.pace=0;c.rest=0;c.turnSpeed=0;c.yieldTo=c.waypoint=c.pass=null;c.look=0;c.wait=0
}
function settlePair(side){
 cats.forEach((c,i)=>{
  resetMotion(c);
  c.yaw=side*(i?-.466:.41);
  c.look=-.45*c.yaw
 })
}
// Turn the face into the bend, then the shoulders. Do not translate a cat
// through a standing 180° turn. At rest there's no automatic swivel to camera.
function steer(c,dt,bearing,look=bearing,resting=false){
 const err=signedAngle(bearing-c.yaw);
 c.rig.lookAhead=cl(signedAngle(look-c.yaw),-.74,.74);
 // A seated cat gathers its back paws before a first step or a turn.
 c.rig.rising=c.rig.sit>.025&&(!resting||Math.abs(err)>.07);
 if(c.rig.rising){
  c.turnSpeed=0;
  c.rig.aim=c.look=approach(c.look,cl(err,-.35,.35),dt*2.3);
  return 0
 }
 const rate=resting?3.4:7.8;
 const want=cl(err*(resting?6:15),-rate,rate);
 c.turnSpeed=approach(c.turnSpeed||0,want,dt*(resting?22:59));
 const turn=Math.sign(err)*Math.min(Math.abs(err),Math.max(0,c.turnSpeed*Math.sign(err))*dt);
 c.yaw+=turn;
 const target=cl(signedAngle(look-c.yaw)*.45,-.38,.38);
 c.look=(c.look||0)+(target-(c.look||0))*(1-Math.exp(-dt*14));
 c.rig.aim=c.look;
 return turn
}
function stride(c,dt,v,left,err){
 if(c.rig.rising){c.pace=0;return 0}
 // Brake before a short stop. The final few millimetres close exactly so
 // the arrival callback does not depend on a distance epsilon or frame rate.
 const brake=19;
 const limit=Math.min(v,Math.sqrt(2*brake*left),7.5*left+.14);
 const desired=limit*cl((.52-Math.abs(err))/.39,0,1);
 const old=c.pace||0;
 c.pace=approach(old,desired,dt*(desired<old?brake:13));
 if(Math.abs(err)>.43)return 0;
 return Math.min(left,(old+c.pace)*.5*dt)
}
const pawMark=new T.Object3D();
function pawShadows(c){
 if(!c.contacts)return;
 const ct=Math.cos(c.yaw),st=Math.sin(c.yaw);
 let count=0;
 for(const leg of c.rig.legs){
  const p=leg.foot.position;
  const contact=cl(1-(p.y-.115)/.21,0,1);
  if(contact<=0)continue;
  const sole=.021; // Local centre of the paw pad ahead of the leg joint.
  const x=p.x+Math.sin(leg.foot.rotation.y)*sole,z=p.z+Math.cos(leg.foot.rotation.y)*sole;
  pawMark.position.set(c.x+(ct*x+st*z)*c.sc,.039,c.z+(ct*z-st*x)*c.sc);
  pawMark.rotation.set(-Math.PI/2,0,-c.yaw-leg.foot.rotation.y);
  pawMark.scale.setScalar(c.sc*Math.sqrt(contact));
  pawMark.updateMatrix();c.contacts.setMatrixAt(count++,pawMark.matrix)
 }
 c.contacts.count=count;c.contacts.instanceMatrix.needsUpdate=true
}
function pose(c,dt,ox,oz,turn){
 const dx=c.x-ox,dz=c.z-oz,d=Math.hypot(dx,dz);
 c.rest=d>.00001?0:c.rest+dt;
 c.m.rotation.y=c.yaw;c.m.position.set(c.x,.018,c.z);
 c.rig.greeting=pl.greeting;
 c.rig.step(dt,d/c.sc,turn,{x:dx/c.sc,z:dz/c.sc,yaw:c.yaw});
 pawShadows(c);
 window.Sfx?.track(c.rig,dt);
 const height=cl(c.rig.lift||0,0,1.8),size=1-.24*height;
 c.sh.scale.set(size,1.33*size,1);c.sh.material.opacity=1-.32*height;
 c.sh.position.set(c.x,.034,c.z);c.sh.rotation.z=-c.yaw
}
// The path is already rounded. Sample a tangent for the paws and a more
// distant point for the gaze, with braking for high-curvature corners.
function probe(ahead,route=path){
 let x=pl.x,z=pl.z,left=ahead;
 for(const [X,Z] of route){
  const d=Math.hypot(X-x,Z-z);
  if(d>=left&&d>0)return {x:x+(X-x)*left/d,z:z+(Z-z)*left/d,dist:ahead};
  left-=d;x=X;z=Z
 }
 return {x,z,dist:ahead-left}
}
// If a new route doubles back, find a clear waiting place *before*
// reaching the partner. Sample only the first few metres and only once,
// when the player chooses a destination. A dogleg into a doorway can
// also clear a one-tile corridor without walking through its walls.
function passingSpot(c){
 const strip=[[pl.x,pl.z,0]];
 for(let d=.25;d<=7;d+=.25){
  const p=probe(d);strip.push([p.x,p.z,p.dist]);if(p.dist<d)break
 }
 const clearance=(x,z)=>{
  let gap=Infinity,station=0;
  for(const [X,Z,d] of strip){
   const r=(x-X)**2+(z-Z)**2;
   if(r<gap){gap=r;station=d}
  }
  return {gap:Math.sqrt(gap),station}
 };
 const start=clearance(c.x,c.z);
 if(start.gap>2.19||start.station===0)return null;
 const minGap=Math.min(2.21,Math.hypot(c.x-pl.x,c.z-pl.z))-.01;
 let choice=null,best=start.gap;
 function search(x,z,via,walked){
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8;
   for(let j=1;j<=17;j++){
    const d=.15*j,X=x+Math.sin(a)*d,Z=z+Math.cos(a)*d;
    if(!free(X,Z)||Math.hypot(X-pl.x,Z-pl.z)<minGap)break;
    const {gap,station}=clearance(X,Z);
    const score=Math.min(2.27,gap)-.127*(walked+d);
    if(score>best){
     best=score;
     choice={point:[X,Z],via,remaining:Math.max(station,start.station)+.92,age:0}
    }
    if(gap>=2.27)break
   }
  }
 }
 search(c.x,c.z,null,0);
 if(best<1.54){
  for(const [x,z,d] of strip){
   const length=Math.hypot(x-c.x,z-c.z);
   if(d<=start.station||length>2.58||length<.35)continue;
   let clear=true;
   for(let l=.075;l<length;l+=.075){
    if(!free(c.x+(x-c.x)*l/length,c.z+(z-c.z)*l/length)){clear=false;break}
   }
   if(clear)search(x,z,[x,z],length)
  }
 }
 return choice
}
// Centre-point collision alone lets a running cat bury its face in
// the wall. Look far enough ahead to ease the last stride to a stop.
function muzzleRoom(x,z,yaw){
 const dx=Math.sin(yaw),dz=Math.cos(yaw);
 const open=d=>walk(cell(x+dx*d),cell(z+dz*d));
 const margin=1.42;
 if(!open(margin))return 0;
 if(open(2.42))return Infinity;
 let lo=margin,hi=2.42;
 for(let j=0;j<7;j++){
  const d=(lo+hi)/2;
  if(open(d))lo=d;else hi=d
 }
 return lo-margin
}
function driveLeader(dt){
 const c=cats[0],ox=pl.x,oz=pl.z;
 const dx=(keys.r||0)-(keys.l||0),dz=(keys.d||0)-(keys.u||0);
 const manual=!!(dx||dz);
 if(manual)cancelRoute();
 let v=(keys.slow?1.43:3.7)*speed,left=Infinity,aim=c.yaw,look=aim;
 const guided=path.length>0,moving=manual||guided;
 if(moving)pl.greeting=false;
 if(manual){
  aim=look=heading(dx,dz);
  // Turn into the open axis at a wall, instead of strafing diagonally.
  const check=Math.max(.075,(c.pace||0)*dt+.035);
  if(dx&&dz&&(!free(ox+dx*check,oz+dz*check)||muzzleRoom(ox,oz,aim)<check)){
   if(free(ox+dx*check,oz)&&muzzleRoom(ox,oz,heading(dx,0))>check)aim=look=heading(dx,0);
   else if(free(ox,oz+dz*check))aim=look=heading(0,dz)
  }
 }else if(guided){
  const tip=probe(Math.max(.14,(c.pace||0)*dt)),future=probe(1.28);
  const start=path[0],sx=start[0]-ox,sz=start[1]-oz;
  const snap=path[1]&&Math.abs(signedAngle(heading(path[1][0]-start[0],path[1][1]-start[1])-heading(sx,sz)))>.55;
  if(snap){tip.x=start[0];tip.z=start[1]}
  aim=heading(tip.x-ox,tip.z-oz);look=heading(future.x-ox,future.z-oz);
  v=Math.min(v,5.1-2.32*cl(Math.abs(signedAngle(look-aim))/.88,0,1));
  left=snap?Math.hypot(sx,sz):probe(2).dist
 }else{
  v=0;
  if(pl.greeting)look=0;
  if(near&&c.rest>.24)aim=look=heading(near.X-c.x,near.Z-c.z)
 }
 // A single-file reversal needs a little room for a turn. Ease off
 // while the partner steps aside, without making them a hard obstacle.
 const other=cats[1],rx=other.x-ox,rz=other.z-oz;
 const front=rx*Math.sin(aim)+rz*Math.cos(aim),side=rx*Math.cos(aim)-rz*Math.sin(aim);
 if(guided&&other.pass){
  const wait=other.pass;
  wait.age+=dt;
  const d=Math.hypot(rx,rz),gap=Math.hypot(wait.point[0]-other.x,wait.point[1]-other.z);
  if(wait.age<2.42&&(wait.via||gap>.28))v=Math.min(v,Math.max(0,(d-2.56)*3.8))
 }else if(moving&&front>0&&front<2.5&&Math.abs(side)<1.2)v=Math.min(v,1.25+Math.max(0,front-1.5)*2.2);
 // Ease off on a tight bend until the second cat is back in frame.
 const gap=Math.hypot(rx,rz);
 if(gap>4.05)v=Math.min(v,Math.max(.89,(5.12-gap)*3.16));
 c.intent=moving?aim:null;
 if(manual&&front>-.15&&front<2.3&&Math.abs(side)<1.16){
  // Share a one-tile passage. The companion keeps to one edge and the
  // leader approaches along the opposite edge without walking sideways.
  const q=other.yieldTo?.point;
  const sideTarget=q?(q[0]-ox)*Math.cos(aim)-(q[1]-oz)*Math.sin(aim):side;
  const sign=sideTarget>=0?-1:1;
  const yaw=aim+sign*cl((1.21-Math.abs(side))*.96,.12,.62);
  if(free(ox+Math.sin(yaw)*.18,oz+Math.cos(yaw)*.18))aim=look=yaw
 }
 if(manual)left=muzzleRoom(ox,oz,aim);
 const turn=steer(c,dt,aim,look,!moving);
 const error=signedAngle(aim-c.yaw);
 if(guided&&front>0&&front<1.15&&Math.abs(side)<.98&&c.wait<.36){
  c.wait+=dt;v=0
 }else if(guided&&(front>1.2||Math.abs(side)>1.01||front<=0))c.wait=0;
 const ds=stride(c,dt,v,left,error);
 if(guided){
  if(left<1e-7)path.shift();else if(ds>0)advance(ds);
  if(!path.length)c.pace=0
 }else if(dt>0&&c.pace+ds>0){
  // A brief coast on key-up also lets the previous stride finish while
  // switching direction. Never backpedal to satisfy a new key press.
  const braking=manual&&Math.abs(error)>.43;
  const h=!manual||braking?c.yaw:aim;
  const d=manual&&!braking?ds:Math.min(braking?c.pace*dt:ds,muzzleRoom(ox,oz,h));
  let X=ox+Math.sin(h)*d,Z=oz+Math.cos(h)*d;
  const blocked=Math.hypot(X-other.x,Z-other.z)<Math.min(1.05,Math.hypot(rx,rz));
  c.wait=blocked?c.wait+dt:0;
  if(free(X,Z)&&(!blocked||c.wait>.32)){pl.x=X;pl.z=Z}
  else c.pace=0
 }
 c.x=pl.x;c.z=pl.z;
 if(other.pass)other.pass.remaining-=Math.hypot(c.x-ox,c.z-oz);
 pl.go=Math.hypot(pl.x-ox,pl.z-oz)>.00001;
 pose(c,dt,ox,oz,turn);
 return guided
}
function trailPoint(){
 const tr=pl.trail;
 if(pl.go){
  const a=tr[0],b=tr[1];
  if(b&&Math.hypot(a[0]-b[0],a[1]-b[1])<.092&&(pl.x-a[0])*(a[0]-b[0])+(pl.z-a[1])*(a[1]-b[1])>=0)tr[0]=[pl.x,pl.z];
  else tr.unshift([pl.x,pl.z]);
  reveal()
 }
 let left=strideGap;
 for(let j=1;j<tr.length;j++){
  const a=tr[j-1],b=tr[j],d=Math.hypot(a[0]-b[0],a[1]-b[1]);
  if(d>=left&&d>0){
   tr.length=Math.min(tr.length,j+3);
   return [a[0]+(b[0]-a[0])*left/d,a[1]+(b[1]-a[1])*left/d]
  }
  left-=d
 }
 return tr[tr.length-1]
}
// When the leader doubles back, turn towards a free spot beside the path
// and wait to be passed. Avoid pushing the second cat backwards every frame.
function makeRoom(c,goal){
 const leader=cats[0],bearing=leader.intent??leader.yaw,sx=Math.sin(bearing),sz=Math.cos(bearing);
 const x=c.x-pl.x,z=c.z-pl.z,front=x*sx+z*sz,side=x*sz-z*sx;
 if(c.pass){
  const p=c.pass;
  if(p.via&&Math.hypot(c.x-p.via[0],c.z-p.via[1])<.085)p.via=null;
  if(!path.length||p.remaining<0){
   c.pass=null;
   // The old trail now points the wrong way. Begin the follow path
   // at the new waiting spot, with no snap to the old centre line.
   pl.trail=[[pl.x,pl.z],[c.x,c.z]];
   return [c.x,c.z]
  }
  return p.via||p.point
 }
 if(c.yieldTo){
  const y=c.yieldTo;
  if(front<-.85&&Math.abs(signedAngle(y.yaw-bearing))<.83){
   // The leader has passed. Rebuild the trail from this spot, instead
   // of running backwards along the previous stride for a moment.
   pl.trail=[[pl.x,pl.z],[c.x,c.z]];
   c.yieldTo=null;return [c.x,c.z]
  }
  if(Math.abs(signedAngle(y.yaw-bearing))>=.83||front>strideGap+1.46||(!pl.go&&leader.intent===null&&leader.rest>.38))c.yieldTo=null;
  else return y.point
 }
 const reversing=!path.length&&Math.hypot(x,z)<strideGap+.64;
 if((leader.intent!==null||pl.go)&&front>0&&front<strideGap+.64&&(reversing||Math.abs(side)<1.14)){
  // A quick reversal can find the companion already clear of the new
  // line. Keep that spot instead of crossing back to the old trail.
  if(Math.abs(side)>=1.96){
   const point=[c.x,c.z];
   c.yieldTo={point,yaw:bearing};return point
  }
  let best=0,point=null;
  for(const sign of [side<0?-1:1,side<0?1:-1]){
   if(sign*side<-.02&&front<1.22)continue;
   for(let i=1;i<=14;i++){
    const offset=.15*i*sign;
    const X=c.x+sz*offset,Z=c.z-sx*offset;
    if(!free(X,Z))break;
    const gap=Math.abs(side+offset);
    const score=gap-(sign*side<0?.25:0);
    if(score>best&&gap>Math.abs(side)+.06){best=score;point=[X,Z]}
    if(gap>=1.98)break
   }
  }
  if(point){
   // Take a diagonal step and face along the aisle. This keeps
   // the waiting cat's nose clear of the wall in a narrow corridor.
   if(best<1.6){
    const X=point[0]+sx*1.01,Z=point[1]+sz*1.01;
    if(free(X,Z)&&muzzleRoom(X,Z,bearing)>.05)point=[X,Z]
   }
   c.yieldTo={point,yaw:bearing};return point
  }
 }
 // A tight hairpin can put the sampled point directly under the leader.
 if(Math.hypot(goal[0]-pl.x,goal[1]-pl.z)<2.18){
  // Let a waiting companion settle to one side when paths cross.
  const d=Math.hypot(x,z);
  if(d<2.15&&d>.0001&&!pl.go&&leader.intent===null){
   const X=pl.x+x/d*2.36,Z=pl.z+z/d*2.36;
   if(free(X,Z))return [X,Z]
  }
  return [c.x,c.z]
 }
 return goal
}
function drivePartner(dt){
 const c=cats[1],ox=c.x,oz=c.z;
 let [x,z]=makeRoom(c,trailPoint());
 if(c.waypoint){
  const p=c.waypoint;
  if(c.yieldTo||Math.hypot(ox-p[0],oz-p[1])<.15)c.waypoint=null;
  else [x,z]=p
 }
 let dx=x-ox,dz=z-oz,dist=Math.hypot(dx,dz);
 // If the leader is already around a bend, walk to the inside waypoint
 // first. An unreachable chord is not a reason to slide along the wall.
 if(!c.waypoint&&dist>.24){
  for(let s=.055;s<dist;s+=.065){
   if(free(ox+dx*s/dist,oz+dz*s/dist))continue;
   const p=bfs(cell(ox),cell(oz),(a,b)=>a===cell(x)&&b===cell(z));
   if(p?.length>1){
    const a=p[1],b=p[0],offset=(a[0]-b[0])*(oz-b[1]*C)-(a[1]-b[1])*(ox-b[0]*C);
    const target=Math.abs(offset)>.48?b:a;
    c.waypoint=[target[0]*C,target[1]*C];dx=target[0]*C-ox;dz=target[1]*C-oz;dist=Math.hypot(dx,dz)
   }
   break
  }
 }
 const chase=dist>(c.rest>.1?.07:.015);
 let aim=c.yaw;
 if(chase)aim=heading(dx,dz);
 else if(c.yieldTo)aim=c.yieldTo.yaw;
 else if(c.rest>.32&&!pl.go&&!c.pass&&!pl.greeting)aim=heading(pl.x-c.x,pl.z-c.z);
 const turn=steer(c,dt,aim,pl.greeting?0:aim,!chase&&!c.yieldTo);
 const max=keys.slow?2.3:3.7*speed+1.32;
 const ds=stride(c,dt,chase?max:0,dist,signedAngle(aim-c.yaw));
 if(chase&&ds>0){
  const X=c.x+dx*ds/dist,Z=c.z+dz*ds/dist;
  if(free(X,Z)&&Math.hypot(X-pl.x,Z-pl.z)>=Math.min(1.05,Math.hypot(ox-pl.x,oz-pl.z))){c.x=X;c.z=Z}
  else{
   c.pace=0;c.waypoint=null;c.yieldTo=null
  }
 }else if(!chase)c.pace=0;
 pose(c,dt,ox,oz,turn)
}
function step(dt){
 clock+=dt;
 const guided=driveLeader(dt);
 drivePartner(dt);
 if(!reduce||clock<.1)anim.forEach(f=>f(clock));
 gates.forEach(f=>f(dt));
 if(trailSize||prints?.visible)showGuide();
 if(beacon?.visible)beacon.scale.setScalar(reduce?1:1+.037*Math.sin(clock*3));
 for(const o of objs)if(o.t==='fish'&&!o.done&&Math.hypot(o.X-pl.x,o.Z-pl.z)<.9){o.done=true;if(o.m){o.m.visible=false;o.gl.visible=false}cb.fish(o)}
 let n=null,nd=3.1;for(const o of objs){if(o.t==='fish'||(o.t==='foe'&&o.gone)||(o.t==='stairs'&&!o.open))continue;const d=Math.hypot(o.X-pl.x,o.Z-pl.z)-(o.t==='foe'?1.6:0);if(d<nd){nd=d;n=o}}
 if(n!==near){near=n;cb.near(n)}
 place(dt);
 if(guided&&!path.length)finishArrival()
}
// Follow the walkable route instead of pointing through the next wall.
// During manual exploration, recompute the hint only on crossing a tile.
const signPoint=new T.Vector3(),signLast=new T.Vector3();
function showTurn(dt){
 if(!turnSign)return;
 const target=focusId&&objs.find(o=>o.id===focusId&&!o.gone);
 if(!target||!viewH){turnSign.visible=false;return}
 const p=signPoint.set(target.X,1,target.Z).project(cam);
 if(Math.abs(p.x)<.8&&p.y>-.37&&p.y<.56&&Math.hypot(target.X-pl.x,target.Z-pl.z)<9){
  turnSign.visible=false;return
 }
 let route=path;
 if(!routeId){
  const x=cell(pl.x),z=cell(pl.z);
  if(!guideCells||guideCells.x!==x||guideCells.z!==z){
   const cells=approachCells(target);
   guideCells={x,z,route:cells?plan(cells):[]}
  }
  route=guideCells.route
 }
 const guide=probe(3.8,route);
 if(guide.dist<1.2){turnSign.visible=false;return}
 const exit=lay.rooms.find(r=>target.z<r.z0&&pl.z>=r.z0*C+.7&&pl.z<(r.z1+.5)*C);
 let angle=0;
 if(exit){
  guide.x=exit.cx*C;guide.z=exit.z0*C-.96
 }else{
  const a=probe(Math.min(2.7,guide.dist-1),route),b=probe(4.9,route);
  angle=Math.atan2(a.x-b.x,a.z-b.z)
 }
 const smooth=turnSign.visible&&dt&&!reduce?1-Math.exp(-dt*14):1;
 const mat=turnSign.material;
 mat.rotation+=signedAngle(angle-mat.rotation)*smooth;
 p.set(guide.x,exit?3.25:3.18,guide.z).project(cam);
 if(smooth<1)p.lerp(signLast.copy(turnSign.position).project(cam),1-smooth);
 const extent=1-48/viewW;
 p.x=cl(p.x,-extent,extent);
 p.y=cl(p.y,-.18,Math.min(.67-.29*portraitWeight(cam.aspect),1-176/viewH));
 // The bell sits low on compact phones. Pass to its left if there
 // is no longer space to fit an arrow between it and the two cats.
 if(p.x>bellLeft&&p.y>bellBelow){
  const leftGap=(p.x-bellLeft)*viewW/2;
  if(bellBelow<.27&&leftGap<47)p.x=bellLeft;
  else p.y=bellBelow
 }
 avoidMarkerOverlap(p,extent);
 turnSign.position.copy(p).unproject(cam);
 turnSign.visible=true
}
// A turn arrow is also a button. When a cat moves under it, slide to
// the nearest clear spot outside the projected head and shoulders.
// Use stable landmarks to avoid a bob on every stride.
const signMask=new T.Vector3();
function avoidMarkerOverlap(p,extent){
 const high=Math.max(.38,1-176/viewH);
 for(let pass=0;pass<3;pass++){
  let touch=false;
  for(const c of cats)for(let i=1;i>=-1;i--){
   const d=i*.78*c.sc;
   const a=signMask.set(c.x+Math.sin(c.yaw)*d,(i===1?1.1:.76)*c.sc,c.z+Math.cos(c.yaw)*d);
   a.applyMatrix4(cam.matrixWorldInverse);
   const r=cl(viewH*cam.projectionMatrix.elements[5]*.43/-a.z+24,54,viewW*.23);
   a.applyMatrix4(cam.projectionMatrix);
   const x=(p.x-a.x)*viewW/2,y=(p.y-a.y)*viewH/2;
   const len=Math.hypot(x,y);
   if(len>=r-.1)continue;
   touch=true;
   const k=r/Math.max(.01,len);
   p.y=cl(a.y+2*y*k/viewH,-.19,high);
   const dy=(p.y-a.y)*viewH/2;
   const shift=Math.sqrt(Math.max(0,r*r-dy*dy))*2/viewW;
   const right=p.y>bellBelow?Math.min(extent,bellLeft):extent;
   const moveRight=(x>=0&&a.x+shift<=right)||a.x-shift< -extent;
   p.x=moveRight?Math.min(a.x+shift,right):a.x-shift
  }
  if(!touch)return
 }
}
const mapHead=new T.Vector3();
const portraitWeight=aspect=>cl((1.29-aspect)/.69,0,1)**2;
function place(dt){
 const portrait=portraitWeight(cam.aspect),k=1+.62*portrait;
 // Frame both silhouettes in portrait without turning the camera at corners.
 const offset=cl(cats[1].x-pl.x,-strideGap,strideGap);
 const tx=pl.x+offset*(.36+.18*portrait)+(pl.greeting&&offset>0?entryShift:0);
 // Reserve space for both bodies above the question panel. A wide
 // camera used to follow the leader alone, hiding the second cat.
 // On a tall phone the field is deeper, so leave more of the route
 // visible ahead. A short phone needs more room for the same panel.
 const spacing=cats[1].z-pl.z;
 const short=cl((755-viewH)/570,0,.39);
 const share=(1-portrait)*.98+portrait*(.38+short);
 const tz=pl.z-1.1+cl(spacing,0,5.3)*share+cl(-spacing/2,0,1)*(.54+short);
 const e=dt&&!reduce?1-Math.exp(-dt*6):1;
 pl.cx+=(tx-pl.cx)*e;pl.cz+=(tz-pl.cz)*e;
 cam.position.set(pl.cx,11*k,pl.cz+11.2*k);cam.lookAt(pl.cx,.6,pl.cz-.3);
 // Project the 1.34-unit furry head at shoulder depth into backing pixels.
 // Ignore ear flicks and bobbing. A dead band prevents toggles at the boundary.
 cam.updateMatrixWorld();
 for(const c of cats)if(c.rig.mapRanges){
  const depth=-mapHead.set(c.x,1.06,c.z).applyMatrix4(cam.matrixWorldInverse).z;
  const px=.67*c.sc*canvas.height*cam.projectionMatrix.elements[5]/depth;
  c.rig.setMapSmall(px<(c.rig.mapSmall?153:135))
 }
 showTurn(dt)
}
function size(){
 const b=canvas.parentElement.getBoundingClientRect();
 if(!b.width||!b.height)return;
 const ratio=R.getPixelRatio();
 const resized=canvas.width!==Math.floor(b.width*ratio)||canvas.height!==Math.floor(b.height*ratio);
 if(resized)R.setSize(b.width,b.height,false);
 cam.aspect=b.width/b.height;
 // Keep a full tail and a nose on screen without moving into the distance fog.
 const k=1+.62*portraitWeight(cam.aspect);
 // In landscape, leave a gap above the ears for the HUD.
 const small=cl((560-b.height)/180,0,1)*(1-portraitWeight(cam.aspect));
 cam.zoom=Math.min(1,cam.aspect*k/1.035)*(1-.175*small);
 cam.updateProjectionMatrix();viewW=b.width;viewH=b.height;
 const bell=canvas.parentElement.querySelector('.find-way')?.getBoundingClientRect();
 const bottom=bell?bell.bottom-b.top:0;
 bellLeft=bell?2*(bell.left-b.left-24)/viewW-1:1;
 bellBelow=1-2*(bottom+24)/viewH;
 // A short phone can put the bell over the first stone's paw marker.
 entryShift=cam.aspect<.72?cl((bottom+16-viewH*.5+viewW*.34)/40,0,1)*.79:0;
 turnSign?.scale.setScalar(2*cl(viewW*.1,34,42)/(viewH*cam.projectionMatrix.elements[5]));
 if(pl)place(0);
 // Resizing discards the previous framebuffer even when the clock is frozen
 // behind an open stone. Paint once without advancing either actor.
 if(resized&&active&&pl&&cb.busy())paintField()
}
function pick(ev){const b=canvas.getBoundingClientRect(),mx=ev.clientX-b.left,my=ev.clientY-b.top;let best=null,bd=1e9;
 if(turnSign?.visible){
  const p=signPoint.copy(turnSign.position).project(cam);
  if(Math.hypot((1+p.x)*b.width/2-mx,(1-p.y)*b.height/2-my)<24){
   const target=objs.find(o=>o.id===focusId&&!o.gone);
   if(target&&routeId!==target.id)World.goTo(target.id,()=>cb.act(target));
   return
  }
 }
 for(const o of objs){if(o.t==='fish'||(o.t==='foe'&&o.gone)||(o.t==='stairs'&&!o.open))continue;const p=World.project(o,o.top/2);const d=Math.hypot(p.x-mx,(p.y-my)*.8),lim=Math.max(38,b.height*(o.t==='foe'?.1:.06));if(d<lim&&d<bd){bd=d;best=o}}
 if(best)return World.goTo(best.id,()=>cb.act(best));
 const rc=new T.Raycaster();rc.setFromCamera(new T.Vector2(mx/b.width*2-1,1-my/b.height*2),cam);for(let c of cats){if(rc.intersectObject(c.m,true).length){if(!pl.go)c.rig.act("wave");return}}rc.setFromCamera(new T.Vector2(mx/b.width*2-1,1-my/b.height*2),cam);const q=rc.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());if(!q)return;const x=cell(q.x),z=cell(q.z);const p=bfs(cell(pl.x),cell(pl.z),(a,c)=>a===x&&c===z);if(p)routeTo(p,null,null)}

// Reopen an unfinished floor at the most recent consecutive story stop.
// Both cats land on ordinary walkable tiles; no device-specific coordinates are saved.
function startParty(){
 const find=id=>objs.find(q=>q.id===id);
 let last;
 if(!find('foe').done)for(const id of ['s0','s1','trial','s2']){
  const obj=find(id);if(!obj.done)break;
  last=obj
 }
 pl.x=lay.spawn.x*C;pl.z=lay.spawn.z*C;
 let side=Math.sign(find('s0').X-pl.x);
 if(last){
  const room=lay.rooms.find(r=>r.z0<=last.z&&last.z<=r.z1);
  // Stand diagonally in front of the prop. Straddle a central trial
  // and stand to the inside of a stone near the wall.
  side=last.x<room.cx?1:-1;
  pl.x=last.X+(last.t==='trial'?-side:side)*C;pl.z=last.Z+C
 }
 // Face inwards. The first stone sits just behind the pair on either side
 // of the path without moving the leader off the centre of the aisle.
 pl.greeting=true;
 cats.forEach((c,i)=>{
  c.x=c.px=pl.x+side*i*strideGap;c.z=c.pz=pl.z
 });
 settlePair(side);
 pl.trail=[[pl.x,pl.z],...Array.from({length:Math.ceil(strideGap/.07)+2},(_,i)=>[pl.x+side*(i+1)*.07,pl.z])]
}
const World=window.World={
 ok:false,
 init(cvs,c){canvas=cvs;cb=c;try{R=Footpath.renderer({canvas,powerPreference:'low-power'});if(!R)return false}catch(e){return false}
  R.outputColorSpace=T.LinearSRGBColorSpace;R.setPixelRatio(Math.min(devicePixelRatio||1,1.75));scene=new T.Scene();cam=new T.PerspectiveCamera(34,1,.5,90);scene.add(new T.HemisphereLight(0xfff6e6,0xd8b48a,2.1));const d=new T.DirectionalLight(0xffe9c8,1.5);d.position.set(-4,9,7);scene.add(d);common();
  let dn=null;
  canvas.addEventListener('pointerdown',e=>{
   if(active&&e.isPrimary&&e.button===0&&!cb.busy())dn={x:e.clientX,y:e.clientY,id:e.pointerId}
  });
  canvas.addEventListener('pointercancel',()=>dn=null);
  canvas.addEventListener('pointerup',e=>{
   if(!dn||dn.id!==e.pointerId)return;
   const tap=Math.hypot(e.clientX-dn.x,e.clientY-dn.y)<14;dn=null;
   if(active&&tap&&!cb.busy())pick(e)
  });
  const K={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ShiftLeft:'slow',ShiftRight:'slow'};
  addEventListener('keydown',e=>{
   if(!active||cb.busy()||e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey)return;
   if(e.target?.isContentEditable||e.target?.closest?.('input,textarea,select'))return;
   if(e.code==='Space'){
    if(e.target?.closest?.('a,button,summary,[role="button"]'))return;
    e.preventDefault();if(!e.repeat)World.jump();return
   }
   if(K[e.code]){keys[K[e.code]]=1;e.preventDefault()}else if((e.code==='KeyE'||(e.code==='Enter'&&e.target===document.body))&&near){e.preventDefault();cancelRoute();cb.act(near)}});
  addEventListener('keyup',e=>{if(K[e.code])keys[K[e.code]]=0});addEventListener('blur',()=>keys={});
  const ro=new ResizeObserver(size);ro.observe(canvas.parentElement);return World.ok=true},
 async load(fi,isDone,o={}){
  const ticket=++generation;
  active=false;cancelAnimationFrame(raf);keys={};cancelRoute();
  await Promise.all(['floor','wall','gear','tree1','bush','fish'].map(ready));
  await Cats.ready;
  if(ticket!==generation)return false;
  speed=o.speed||1;lead=o.lead||'michi';
  near=null;focusId=null;clock=0;trailSize=0;guideCells=null;
  const resume=o.resume&&fi===currentFloor&&pl&&cats[0]?.n===lead;
  if(resume){
   setOutfit(o.outfit??fi);
   pl.nextRing=pl.nextCall=0;
   pl.go=false;pl.nextJump=0;cats.forEach(resetMotion);beacon.visible=false;
   for(const obj of objs)if(!obj.done&&isDone(obj.id))World.mark(obj.id);
  }else{
   if(root){
    prints?.dispose();cats.forEach(c=>{c.contacts?.dispose();c.rig.dispose()});
    for(const o of objs){o.guard?.dispose();o.courier?.dispose()}
    scene.remove(root);
    const shared=new Set(Object.values(tex));
    root.traverse(m=>{m.geometry?.dispose();if(m.material)[].concat(m.material).forEach(k=>{
     if(k.map&&!shared.has(k.map))k.map.dispose();k.dispose()
    })})
   }
   currentFloor=fi;root=new T.Group;scene.add(root);anim=[];gates=[];seen=new Set;objs=[];
   pl={x:0,z:0,cx:0,cz:0,trail:[]};build(fi,isDone,o.outfit??fi);
   startParty();
   const f=objs.find(o=>o.t==='foe');if(f.done)hideFoe(f)
  }
  size();place(0);reveal.c='';reveal();return true
 },
 start(){
  if(active||!R)return;
  active=true;size();step(0);
  // A restored study sheet can pause the first animation frame indefinitely.
  // Paint the scene behind it before handing control to the reader.
  paintField();last=performance.now();raf=requestAnimationFrame(tick)
 },
 stop(){generation++;active=false;trailSize=0;cancelAnimationFrame(raf);keys={};cancelRoute()},
 cancelRoute,
 movingTo(){return routeId},
 guideTarget:indicate,ringGuide,
 finishRoute(){
  if(!active||cb.busy()||routeId===null||!path.length)return false;
  // Sample every traversed cell for discovery. Never award optional items in passing.
  while(path.length){
   advance(.10);
   pl.trail.unshift([pl.x,pl.z]);if(pl.trail.length>Math.ceil(strideGap/.1)+4)pl.trail.pop();
   reveal()
  }
  if(!routeId)return false;
  pl.go=false;pl.greeting=false;const back=trailPoint();
  cats[1].x=back[0];cats[1].z=back[1];cats[0].x=pl.x;cats[0].z=pl.z;
  // Arrive in the same inward-facing stance as a checkpoint. Keeping
  // the last corridor's heading can swing a plume across the other face.
  settlePair(Math.sign(back[0]-pl.x)||1);
  step(0);place(0);paintField();
  finishArrival();return true
 },
 goTo(id,f){const o=objs.find(q=>q.id===id);if(!o)return;const cells=approachCells(o);if(cells)routeTo(cells,id,f)},
 mark(id){const o=objs.find(q=>q.id===id);if(!o)return;o.done=true;if(o.t==='foe')return hideFoe(o);if(o.mk)o.mk.material.map=tex.ok;if(o.t==='trial'){o.m.material.color.set(0xffffff);o.gl.material.opacity=.8}},
 jump(){
  if(!active||cb.busy()||clock<(pl.nextJump||0))return false;
  pl.nextJump=clock+1.2+.305*Math.max(...cats.map(c=>c.rig.sit));
  cats[0].rig.jumpingCall=clock>=(pl.nextCall||0);
  if(cats[0].rig.jumpingCall)pl.nextCall=clock+4.5;
  cats.forEach((c,i)=>c.rig.act('jump',i*.13+.305*c.rig.sit));return true
 },
 setOutfit,
 setSpeed(s){speed=s},
 call(mood,slot=0){
  const actor=cats[slot]?.rig;if(actor)window.Sfx?.meow(actor.n,mood,{actor,level:.58})
 },
 act(n){cats.forEach((c,i)=>c.rig.act(n,i*.166))},
 project(o,y=1){const v=new T.Vector3(o.X,y,o.Z).project(cam),b=canvas.getBoundingClientRect();return{x:(v.x+1)/2*b.width,y:(1-v.y)/2*b.height}},
 minimap(c){if(!lay)return;const g=c.getContext('2d'),s=c.width/19,z0=Math.max(0,Math.min(lay.H-19,cell(pl.z)-10)),P=7;g.clearRect(0,0,c.width,c.height);
  for(let z=0;z<19;z++)for(let x=0;x<19;x++){const X=x+P,Z=z+z0;if(!seen.has(X+','+Z)||!lay.g[Z]||!lay.g[Z][X])continue;g.fillStyle='#ead6b0';g.fillRect(x*s,z*s,s+.5,s+.5)}
  objs.forEach(o=>{if(!seen.has(o.x+','+o.z)||(o.t==='fish'&&o.done)||(o.t==='foe'&&o.gone))return;const x=(o.x-P+.5)*s,z=(o.z-z0+.5)*s;g.fillStyle=o.t==='stairs'?(o.open?'#c98a2c':'#b9a283'):o.done?'#7e9b76':o.t==='foe'?'#b8452c':o.t==='post'?'#a23553':'#d9834f';g.beginPath();g.arc(x,z,s*.55,0,7);g.fill()});
  g.fillStyle='#4a382d';g.beginPath();g.arc((pl.x/C-P+.5)*s,(pl.z/C-z0+.5)*s,s*.62,0,7);g.fill();g.strokeStyle='#fffdf7';g.lineWidth=s*.28;g.stroke()},
 _t:{get attire(){return cats.map(c=>c.rig.fi)},get objs(){return objs},get pl(){return pl},step,render(){paintField()},layout,bfsAll(fi){lay=layout(fi);objs=[];return lay.objs.map(o=>[o.id,!!bfs(lay.spawn.x,lay.spawn.z,(x,z)=>Math.abs(x-o.x)+Math.abs(z-o.z)<=1)])}}
};
}
