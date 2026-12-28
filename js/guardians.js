/* Miko Learning Dungeon • Little keepers of the fifteen gates
 * Everything is modelled in local coordinates. Each moving bone bakes its
 * trims, fur, embroidery and highlights into a single indexed mesh. */
(function(T){
'use strict';
if(!T)return;
const {sin,cos,pow,PI,sqrt,max,min}=Math,TAU=2*PI;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=v=>min(1,max(0,v));
const mix=(a,b,t)=>a+(b-a)*t;
const tint=(a,b,t)=>{
 const v=clamp(t);
 return ((mix(a>>16,b>>16,v)+.5|0)<<16)|((mix(a>>8&255,b>>8&255,v)+.5|0)<<8)|(mix(a&255,b&255,v)+.5|0);
};
const signs=[-1,1],ink=0x482237,cream=0xffebc5,milk=0xfff7de,gold=0xffbc4d,bronze=0xb46027;
const soft=0,satin=.45,candy=1,metal=2,flat=-1;
function varnish(){
 return new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,
 vertexShader:`
  attribute float finish;
  varying vec3 col, N;
  varying float shine;
  void main(){
   col=color;shine=finish;
   N=normalMatrix*normal;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
 fragmentShader:`
  varying vec3 col, N;
  varying float shine;
  void main(){
   vec3 n=normalize(N);
   if(n.z<0.) n=-n;
   vec3 light=normalize(vec3(-.48,.72,.68));
   float k=dot(n,light);
   // Broad, softly stepped light areas keep the small silhouettes legible.
   float warm=.53*smoothstep(-.47,.76,k)+.31*smoothstep(-.10,.12,k)+.16*smoothstep(.49,.7,k);
   float edge=pow(1.-min(n.z,1.),2.4);
   float rim=max(dot(n,vec3(.85,.48,-.2)),0.);
   float gloss=clamp(shine,0.,1.);
   float gold=max(shine-1.,0.);
   float spot=max(0.,dot(n,normalize(vec3(-.38,.52,.84))));
   vec3 c=col*mix(vec3(.69,.63,.75),vec3(1.045,1.025,1.),warm);
   c*=vec3(1.,.985,.963)+vec3(.01,.023,.033)*n.y;
   c+=col*(.045+gold*.17)*smoothstep(.53,.98,k);
   c+=vec3(1.,.91,.71)*rim*rim*(.19+.13*gloss);
   c+=vec3(1.,.89,.74)*(.054+.16*gloss)*pow(spot,10.);
   c+=vec3(1.,.98,.91)*gloss*.36*pow(spot,60.);
   c+=gold*(vec3(.35,.23,.12)*smoothstep(.81,1.,sin(6.*n.y+1.5*n.x))-.19*col*smoothstep(.16,.57,-n.y));
   c=mix(c,c*vec3(.47,.32,.4),edge*.99);
   c*=.78+.22*smoothstep(.0,.155,n.z);
   float felt=1.-clamp(abs(shine)*3.,0.,1.);
   c+=felt*(vec3(.024,.022,.053)*(1.-col)+vec3(.079,.062,.041)*(1.-n.z));
   c=mix(c,col,clamp(-shine,0.,1.));
   gl_FragColor=vec4(c,1.);
  }`});
}
function joint(parent,name,at=[0,0,0],move){
 const node=new T.Group();
 node.name=name;node.position.set(...at);
 const rig=parent.rig||parent;
 (parent.node||rig.root).add(node);
 const p={rig,node,move,xyz:[],rgb:[],fin:[],idx:[],mat:new T.Matrix4()};
 rig.bones.push(p);
 return p;
}
// A frame changes the modelling axes without adding another draw call.
function frame(p,at,rot=[0,0,0],scale=[1,1,1]){
 const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot));
 m.scale(V(...scale));m.setPosition(...at);
 return {...p,mat:p.mat.clone().multiply(m)};
}
function vertex(p,v,color,f){
 v.applyMatrix4(p.mat);
 p.xyz.push(v.x,v.y,v.z);
 const nap=f===soft?.012*sin(68*v.x+92*v.z)*cos(52*v.y-44*v.x):0;
 p.rgb.push((color>>16)/255+nap,((color>>8)&255)/255+nap,(color&255)/255+nap);
 p.fin.push(f);
}
function surface(p,n,h,loop,shape,color,f=soft){
 const stride=loop?n:n+1,start=p.fin.length;
 for(let j=0;j<=h;j++)for(let i=0;i<stride;i++){
  const u=i/n,v=j/h,x=shape(u,v);
  vertex(p,x,typeof color==='function'?color(u,v,x):color,f);
  if(j<h&&i<n){
   const a=start+j*stride+i,b=start+j*stride+(i+1)%stride;
   p.idx.push(a,b,a+stride,a+stride,b,b+stride);
  }
 }
}
function bake(p){
 const {node,xyz,rgb,fin,idx}=p;
 if(xyz.length){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('finish',new T.Float32BufferAttribute(fin,1));
  g.setIndex(idx);g.computeVertexNormals();
  const m=new T.Mesh(g,p.rig.mat);
  m.name=node.name+' • enamel';node.add(m);
 }
 p.xyz=p.rgb=p.fin=p.idx=p.mat=null;
 p.home=node.position.clone();p.rot=node.rotation.clone();p.scale=node.scale.clone();
}
function oval(p,c,r,color,f=soft,rot=null,n=14,h=10){
 const part=rot?frame(p,c,rot):p,org=rot?[0,0,0]:c;
 surface(part,n,h,true,(u,v)=>{
  const a=TAU*u,b=PI*(v-.5),w=max(.001,cos(b));
  return V(org[0]+r[0]*w*sin(a),org[1]+r[1]*sin(b),org[2]+r[2]*w*cos(a));
 },color,f);
}
const dot=(p,c,r,color,f=soft,n=r<.036?8:10)=>oval(p,c,[r,r,r],color,f,null,n,n>8?7:5);
const spot=(p,c,r,color=milk,turn=0)=>oval(p,c,[r[0],r[1],r[2]||.006],color,flat,[0,0,turn],10,6);
// A transported oval cross-section follows the spine of each tail, lock,
// cord and brush stroke. Width profiles also work with asymmetric sections.
function sweep(p,points,width,color,f=soft,depth=1,n=9,h=points.length*3,axis=[0,0,1]){
 const spine=new T.CatmullRomCurve3(points.map(a=>V(...a)));
 let z=V(...axis),x,center;
 const profile=typeof width==='function'?width:typeof width==='number'?()=>width:v=>{
  const t=v*(width.length-1),i=min(width.length-2,Math.floor(t));
  return mix(width[i],width[i+1],t-i);
 };
 surface(p,n,h,true,(u,v)=>{
  if(u===0){
   const d=spine.getTangent(v);
   center=spine.getPoint(v);
   x=d.clone().cross(z);
   if(x.lengthSq()<1e-5)x=d.clone().cross(Math.abs(d.x)<.8?V(1):V(0,1));
   x.normalize();z=x.clone().cross(d).normalize();
  }
  const r=max(.0003,profile(v,u));
  return center.clone().addScaledVector(x,sin(TAU*u)*r).addScaledVector(z,cos(TAU*u)*r*depth);
 },color,f);
}
function line(p,points,w,col,f=soft){
 const straight=points.length===2&&(typeof w==='number'||w.length===2);
 sweep(p,points,w,col,f,1,typeof w==='number'&&w<.016?5:6,straight?1:max(4,points.length*2-1));
}
function ring(p,c,rx,ry,r,color=gold,f=metal,rot=null){
 const part=frame(p,c,rot||[0,0,0]);
 surface(part,max(rx,ry)<.093?13:22,r<.02?5:7,true,(u,v)=>{
  const a=u*TAU,b=v*TAU,d=r*cos(b);
  return V((rx+d)*sin(a),(ry+d)*cos(a),r*sin(b));
 },color,f);
}
function sprout(p,c,length,width,angle,col=0x98bd41){
 const b=frame(p,c,[.05,0,angle]);
 sweep(b,[[0,0,0],[.02,length*.55,.05],[0,length,.01]],v=>width*pow(max(0,sin(PI*v)),.8),
  (u,v)=>tint(0x577b39,col,.4+.6*v),satin,.29,10,10);
 line(b,[[0,0,.006],[.016,length*.48,.05+width*.32],[0,length*.9,.037]],.008,0xf0e790);
}
function flower(p,c,r,col=0xff989c){
 for(let i=0;i<5;i++){
  const a=TAU*i/5;
  oval(p,[c[0]+sin(a)*r*.54,c[1]+cos(a)*r*.54,c[2]],[r*.35,r*.52,r*.21],col,satin,[0,0,-a],8,6);
 }
 dot(p,[c[0],c[1],c[2]+r*.17],r*.28,gold,metal);
}
function bell(p,r=1){
 const b=frame(p,[0,0,0],[0,0,0],[r,r,r]);
 ring(b,[0,.14,0],.045,.05,.019,bronze);
 oval(b,[0,0,0],[.144,.148,.144],(u,v)=>tint(0xc86323,0xffca53,v*1.65),metal,null,18,12);
 ring(b,[0,.018,0],.146,.146,.015,gold,metal,[PI/2,0,0]);
 ring(b,[0,.035,0],.14,.14,.008,0xffda7c,metal,[PI/2,0,0]);
 dot(b,[0,-.037,.137],.028,0x65331d,flat);
 line(b,[[0,-.042,.141],[0,-.102,.111],[0,-.151,.016]],.009,0x5c2819,flat);
 spot(b,[-.056,.071,.116],[.024,.014],milk,.24);
}
// The eyes are mounted on the head. A smiling arc replaces each open lid
// as it closes, so there is never a frame missing the facial expression.
function eyes(p,centers,r,opts={}){
 const {smile=false,iris=0xbb6451,turn=.34,pitch=0,slant=0,wink=false,gaze=0,lidInk=ink,gem=false}=opts;
 for(const s of signs){
  const isHappy=smile||wink&&s<0;
  const base=(m)=>isHappy?max(m.blink,1-m.notice):m.blink;
  const at=[s*centers[0],centers[1],centers[2]];
  const b=joint(p,'gem eye '+s,at,(g,m)=>{
   const close=base(m);
   g.visible=close<.83;
   g.scale.y*=max(.1,1-close)*(1.06+.081*m.hello-.092*m.wind);
   g.scale.x*=1.076+.041*m.hello;
   g.position.x+=r[0]*m.look;
   g.position.y+=r[1]*(.066*m.notice-.052*m.hit);
  });
  const closed=joint(p,'smiling eyelid '+s,at,(g,m)=>{
   g.visible=base(m)>=.83;
   g.rotation.z+=s*(.241*m.hit-.088*m.lost);
   g.scale.y*=m.lost>.79?-.733:1-.355*m.hit;
  });
  b.node.rotation.set(pitch,s*turn,s*slant,'YXZ');closed.node.rotation.copy(b.node.rotation);
  const [x,y,z]=r,eye=frame(b,[0,0,0],[0,0,0],[x,y,z]);
  if(gem){
   oval(eye,[0,0,0],[1.14,1.06,1],(u,v)=>tint(iris,ink,clamp((v-.42)*1.9)),satin,null,19,13);
   oval(eye,[gaze,.106,.792],[.297,.759,.298],0x302033,flat);
   sweep(eye,[[-1.14*s,.006,.25],[-.574*s,.837,.366],[.535*s,.936,.397],[1.399*s,1.124,.02]],
    [.02,.138,.159,.004],ink,soft,.806,8,10);
  }else{
   oval(eye,[0,0,0],[1,1,1],(u,v)=>tint(iris,ink,clamp((v-.17)*2.65)),satin,null,17,12);
   oval(eye,[gaze,.16,.69],[.62,.7,.35],0x34192d,soft);
  }
  spot(eye,[-.29+gaze,.43,1.01],[.32,.295,.058],0xfffdf4);
  spot(eye,[.38+gaze,-.34,.91],[.164,.16,.075],0xffedb7);
  spot(eye,[-.54+gaze,.09,.875],[.081,.077,.062],0xdff7ff);
  line(eye,[[-.51,-.55,.69],[-.05,-.79,.63],[.38,-.62,.67]],[.01,.085,.012],tint(iris,0xffca6a,.73),flat);
  const lid=frame(closed,[0,0,0],[0,0,0],[x,y,z]);
  sweep(lid,[[-1.07,-.26,.29],[-.52,.19,.67],[0,.31,.84],[.52,.19,.67],[1.07,-.26,.29]],
   [.035,.23,.28,.23,.035],lidInk,soft,1,8,12);
 }
 const drop=joint(p,'startled droplet',[centers[0]+r[0]*2.28,centers[1]+r[1]*1.88,centers[2]],(g,m)=>{
  g.visible=m.hit>.184;
  g.position.y-=m.hit*r[1]*1.353;
  g.rotation.z=-.326;
  g.scale.setScalar(r[0]*max(.002,m.hit));
 });
 sweep(drop,[[0,-.604,0],[0,-.232,0],[-.071,.397,0],[-.13,.958,0]],[.005,.364,.403,.312,.162,.002],0x80e0ff,candy);
 spot(drop,[-.161,.114,.352],[.106,.184,.04],milk,.228);
}
function mouth(p,at,w,h,{fang=false,cat=true,pitch=0}={}){
 const jaw=joint(p,'smile',at,(g,m)=>{
  g.scale.y*=max(.08,.91+.065*m.breath+.19*m.hello+.26*m.atk-.572*m.hit-.8*m.lost);
  g.scale.x*=1-.374*m.hit-.152*m.lost-.118*m.wind;
 });
 jaw.node.rotation.x=pitch;
 const b=frame(jaw,[0,0,0],[0,0,0],[w,h,w]);
 const curve=u=>cat?.14*sin(PI*Math.abs(u))-.06:.06*(1-u*u);
 const shape=(x,v)=>V(x,mix(curve(x),-sqrt(max(0,1-x*x)),v),-.095*x*x+.065*v);
 surface(b,18,5,false,(u,v)=>shape(2*u-1,v),(u,v)=>tint(0x582033,0xbf454f,v),flat);
 surface(b,16,4,false,(u,v)=>{
  const x=(2*u-1)*.88,k=sqrt(max(0,1-x*x));
  return V(x,mix(-.46-.12*x*x,-k,v),-.095*x*x+.087);
 },0xff9390,flat);
 line(b,[[-1,0,-.08],[-.72,-.74,-.01],[0,-1,.063],[.72,-.74,-.01],[1,0,-.08]],.052,0x612035,flat);
 line(b,[[-1.13,.06,-.11],[-.8,curve(.8),-.043],[-.47,curve(.47),0],[0,curve(0),.01],[.47,curve(.47),0],[.8,curve(.8),-.043],[1.13,.06,-.11]],.084,ink,flat);
 if(fang)for(const s of signs)sweep(b,[[s*.65,.015,.058],[s*.56,-.32,.083]],[.16,.01],milk,flat,.37,7,3);
}
function shine(p,c,r,tilt=0){
 spot(p,c,r,0xfff7eb,tilt);
 spot(p,[c[0]+r[0]*1.3,c[1]-r[1],c[2]],[r[0]*.24,r[1]*.34,.012]);
}
function slime(rig){
 const p=joint(rig,'peach jelly',[0,0,0],(g,m)=>{
  const j=.024*m.breath+.095*m.launch-.14*m.crouch-.13*m.hit-.373*m.lost;
  g.scale.set(1-j*.32,1+j,1-j*.32);
 });
 const foot=new T.CatmullRomCurve3([[.05,.02],[.86,.006],[1.11,.017],[1.18,.074],[1.152,.125],[1.045,.166],[.969,.21]].map(([x,y])=>V(x,y,0)));
 const wave=a=>cos(8*a+.31);
 function blob(u,v){
  const a=u*TAU;
  let y,r;
  if(v<=.28){
   const t=v/.28,b=foot.getPoint(t);
   y=b.y+(1-wave(a))*sin(PI*t)*.016;
   r=b.x+sin(PI*t)*(.126*wave(a)+.018*sin(5*a));
  }else{
   const t=(v-.28)/.72,b=mix(-.24,PI*.5,t)+.057*(1-cos(8*a+.26))*sin(PI*min(t*3.05,1))**2;
   r=cos(b);y=.47+1.095*sin(b);
   r*=1-.004*wave(a)*max(0,1-t*3);
  }
  return V(r*sin(a),y,.88*r*cos(a));
 }
 surface(p,96,50,true,blob,(u,v)=>{
  if(v<.28)return tint(0xff9c79,0xf45155,clamp((v-.18)*14));
  if(v<.365)return tint(0xffce99,0xff956b,clamp((v-.28)*12));
  return tint(0xed5154,0xffb180,(v-.34)*1.58+.061*cos(TAU*u));
 },.73);
 function skin(x,y){return .88*sqrt(max(0,1-((y-.47)/1.095)**2-x*x))}
 const head=joint(p,'jelly face',[0,.868,0],(g,m)=>{
  g.rotation.z=.012*m.sway-.041*m.hello+.044*m.hit;
 });
 eyes(head,[.346,.06,skin(.346,.928)+.011],[.106,.155,.043],{iris:0xc94f42,turn:.38,pitch:-.38});
 mouth(head,[0,-.014,skin(0,.854)+.017],.139,.2,{cat:true,pitch:-.225});
 for(const s of signs){
  const x=s*.554,y=.737;
  const b=frame(head,[x,y-.868,skin(x,y)+.013],[-.245,s*.567,0,'YXZ']);
  oval(b,[0,0,0],[.14,.08,.018],0xffb08f,-.8);
  for(let k=-1;k<=1;k++)line(b,[[k*.044-.012,-.023,.019],[k*.044+.012,.02,.019]],.006,0xf47769,flat);
  for(let i=0;i<3;i++){
   const x=s*(.475+.097*i),y=.521+.025*i;
   dot(p,[x,y,skin(x,y)],.027-i*.004,0xffb580,-.78);
  }
 }
 function gleam(x,y,w,h,tilt){
  const c=cos(tilt),s=sin(tilt);
  surface(p,18,4,true,(u,v)=>{
   const a=TAU*u,j=max(.002,v),dx=w*cos(a)*j,dy=h*sin(a)*j;
   const xx=x+c*dx-s*dy,yy=y+s*dx+c*dy;
   return V(xx,yy,skin(xx,yy)+.007);
  },0xfff6e5,flat);
 }
 gleam(-.082,1.439,.143,.041,-.033);
 gleam(.116,1.413,.037,.021,-.21);
 gleam(-.692,1.084,.045,.112,-.46);
 gleam(-.593,1.018,.021,.025,0);
 for(const s of signs){
  const horn=joint(p,'sugar coral '+s,[s*.56,1.29,-.024],(g,m)=>{
   g.rotation.z=s*(.09*m.breath-.25*m.atk-.18*m.hit-.27*m.lost)+.09*m.hello*m.sway;
  });
  const b=frame(horn,[0,0,0],[0,0,-s*.25],[s*(s<0?1:.76),s<0?1:.76,1]);
  const branches=[[[0,-.09,0],[.084,.32,.012],[.183,.6,0],[.35,.684,0]],[[.138,.44,0],[.028,.59,.029],[.014,.736,.015]],[[.093,.31,0],[.293,.383,.033],[.498,.402,.033]],[ [.125,.17,0],[-.045,.254,.032],[-.14,.37,.075]]];
  for(const [i,path] of branches.entries()){
   const c=path[path.length-1],r=i===0?.122:.094;
   sweep(b,path,i===0?[.16,.117,.081,.097]:[.085,.067,.079],(u,v)=>tint(0xe85745,0xff976e,v),candy);
   dot(b,c,r,0xff9069,candy);
   spot(b,[c[0]-.03,c[1]+.04,c[2]+r*.88],[.029,.019]);
  }
  const drop=joint(p,'bell cord '+s,[s*.696,1.179,.196],(g,m)=>{
   g.rotation.z=s*(.08+.052*m.sway+.25*m.launch-.32*m.crouch+.21*m.hit)+m.tilt;
   g.rotation.x=.11*m.breath-.24*m.atk;
  });
  line(drop,[[-s*.06,-.06,0],[s*.127,.076,.018],[s*.203,.046,.101],[s*.262,-.135,.151]],.041,0x9e3f25,satin);
  for(const i of [0,1,2,3])dot(drop,[s*(.206+i*.019),.014-i*.034,.118+i*.012],.044,i%2?0xca5d2d:0x87321f);
  ring(drop,[s*.21,.096,.08],.084,.07,.024,0x9c4127,satin,[0,.16,s*.54]);
  const bellBone=joint(drop,'suzu '+s,[s*.264,-.122,.156],(g,m)=>{g.rotation.z=.15*m.sway+s*(.26*m.atk-.42*m.hit+.23*m.launch)+.24*m.wave});
  bell(frame(bellBone,[0,-.172,0],[0,s*.18,s*.18]),1.14);
  const mote=joint(p,'jelly pearl '+s,[s*1.19,s>0?.43:1.31,.111],(g,m)=>{
   g.position.y+=.064*s*m.breath+.12*m.hit+.134*m.hop;g.scale.multiplyScalar(1-.78*m.lost);
  });
  dot(mote,[0,0,0],.081,0xff997b,candy);spot(mote,[-.035,.027,.066],[.022,.019]);
 }
}
function dancingHead(p,at,tilt=0){
 return joint(p,'head',at,(g,m)=>{
  g.rotation.set(-.079+.029*m.breath-.107*m.hello+.192*m.crouch+.126*m.atk-.171*m.hit+.201*m.lost,
   .085*m.sway-.11*m.hello+.18*m.wind-.15*m.atk,tilt+m.tilt+.055*m.wave);
  g.position.y+=.017*m.breath+.035*m.launch-.057*m.crouch-.066*m.lost;
  g.position.z+=.064*m.atk+.046*m.lost;
 });
}
function bouncingBody(rig){
 return joint(rig,'body',[0,.22,0],(g,m)=>{
  g.scale.y=1+.018*m.breath-.061*m.crouch+.028*m.launch-.085*m.lost;
  g.rotation.x=-.022*m.breath+.102*m.atk+.046*m.lost;
 });
}
function paw(p,c,r,col,pads=false){
 const a=frame(p,c,[0,0,0],[r,r,r]);
 oval(a,[0,0,0],[.96,.89,.81],col);
 for(let k=-1;k<=1;k++){
  const x=k*.55,y=.48-.16*k*k;
  oval(a,[x,y,.258],[.387,.52,.517],col,soft,[0,0,-.27*k],10,7);
  if(pads)oval(a,[x,y+.13,.742],[.208,.242,.085],0xf58e96,satin,[0,0,-.22*k],8,6);
 }
 if(pads)oval(a,[0,-.246,.764],[.473,.339,.123],0xe97987,satin);
}
function shoes(p,x,col,skip=false){
 for(const s of signs){
  const foot=joint(p,'hind paw '+s,[s*x,.012,.071],(g,m)=>{
   const lift=skip?.153*max(0,s*m.sway)*m.idle:0;
   g.rotation.set(-.084-2.27*lift+s*.63*(m.hop+.64*m.atk)+.24*m.hit-.22*m.lost,s*.19,s*.17);
   g.position.y+=lift+.13*max(0,s*m.hop)+.038*m.atk;
  });
  oval(foot,[0,-.031,.016],[.182,.181,.163],col);
  const b=frame(foot,[0,-.081,.168],[PI*.5,0,0]);
  paw(b,[0,0,0],.201,col,true);
 }
}
// Facial markings hug the head's hemisphere even at the tip of a cheek.
function patch(p,r,c,w,angle,col,relief=.013,tufts=0){
 const a=sin(angle),b=cos(angle);
 surface(p,tufts?42:26,6,true,(u,v)=>{
  const t=u*TAU,k=max(.001,v)*(1+tufts*sin(t*8+.6)*v**3);
  const x=cos(t)*w[0]*k,y=sin(t)*w[1]*k;
  const xx=c[0]+b*x-a*y,yy=c[1]+a*x+b*y;
  return V(xx,yy,r[2]*sqrt(max(0,1-(xx/r[0])**2-(yy/r[1])**2))+relief);
 },col);
}
function locks(p,at,s,col,size=1,depth=.13){
 const a=frame(p,at,[0,0,0],[s*size,size,size]);
 for(const [i,tip]of [[.325,.103],[.314,-.045],[.261,-.163],[.169,-.235]].entries()){
  const y=.076-i*.079;
  sweep(a,[[-.137,y,0],[.048,y-.019,.011],[.139,y-.054,-.012],[tip[0],tip[1],-.045]],v=>.155*pow(1-v,.744),col,
   soft,depth/.1,9,7);
  if(col===cream)continue;
  for(const k of [0,1]){
   const dx=.093+.026*k,dy=y-.018-.034*k;
   const z=.055-.017*k;
   sweep(a,[[dx-.056,dy+.013,z-.036],[dx,dy,z],[tip[0]-.039+.031*k,tip[1]-.032*k+.031,z-.058]],
    [.032,.024,.001],tint(col,milk,.046+.015*k),soft,.742,5,5);
  }
 }
}
function nose(p,c,r=.059){
 oval(p,c,[r*1.1,r*.72,r*.65],0x442329,satin);
 spot(p,[c[0]-r*.31,c[1]+r*.26,c[2]+r*.577],[r*.31,r*.132,r*.055],0xffd0a4);
}
function bandedTail(p,{light,dark,side=1}){
 const tail=joint(p,'ringed tail',[.247*side,.263,-.293],(g,m)=>{
  g.rotation.set(.08*m.sway+.1*m.hit,.12*m.breath-.15*m.wind+.32*m.atk,side*(.19*m.sway+.24*m.hello+.25*m.hit-.34*m.lost));
 });
 const a=frame(tail,[0,0,0],[0,0,0],[side,1,1]);
 const path=[[0,0,0],[.168,-.087,-.242],[.45,.042,-.426],[.646,.315,-.472],[.711,.591,-.432],[.63,.78,-.369]];
 sweep(a,path,(v,u)=>(.105*(1-v)+.236*pow(sin(PI*v),.41))*(1+.012*sin(23*v+9*u*TAU)),
  (u,v)=>tint(dark,light,.5-3.3*cos(v*PI*6+.31+.19*cos(TAU*u*4))),soft,1,20,56);
}
function scarf(p,c,col,second,flutter=false){
 const b=frame(p,c);
 ring(b,[0,0,0],.416,.374,.102,col,soft,[PI*.5+.069,0,0]);
 if(flutter){
  const trail=joint(p,'scarf ends',[c[0]-.371,c[1]+.04,c[2]-.125],(g,m)=>{
   g.rotation.x=.09*m.breath;g.rotation.z=-.096*m.sway-.236*m.atk+.2*m.lost;
  });
  for(const s of signs){
   const a=frame(trail,[0,0,0],[s*.32,s*.27,s*.209]);
   const path=[[0,0,0],[-.237,.024,.04],[-.49,.044,.025],[-.732,-.075,.017]];
   sweep(a,path,[.059,.162,.144,.012],col,soft,.35,9,14);
   sweep(a,[[0,-.03,.025],[-.223,-.065,.083],[-.477,-.048,.055],[-.692,-.082,.029]],[.015,.026,.021,.006],second,soft,1,6,12);
   sprout(frame(a,[-.22,0,.067],[0,0,.13],[.68,.68,.68]),[0,0,0],.21,.075,1.21,second);
  }
 }
 const front=frame(b,[0,-.069,.42]);
 for(const s of signs){
  const a=frame(front,[0,0,0],[0,0,0],[s,1,1]);
  sweep(a,[[0,0,.005],[.157,-.059,.039],[.229,-.19,.036]],[.045,.086,.009],col,soft,.37);
  line(a,[[.038,-.019,.043],[.119,-.038,.07],[.197,-.111,.061]],[.007,.012,.003],second);
  for(let i=0;i<3;i++){
   const x=i*.113+.1;
   oval(a,[x,.067+.03*i,.046-.039*i],[.032,.052,.015],second,soft,[0,.15*i,.65],8,6);
  }
 }
 oval(front,[0,0,.027],[.099,.081,.077],col,satin);
}
function mapScroll(p){
 const a=joint(p,'folded map',[0,.499,.578],(g,m)=>{
  g.rotation.set(-.097+.068*m.breath-.146*m.hello+.35*m.wind+.32*m.hit-.15*m.atk-.235*m.lost,
   .097*m.sway,-.121+.066*m.breath-.103*m.hello+.27*m.hit);
  g.position.y+=.038*m.sway+.044*m.hello+.038*m.atk-.139*m.lost;
  g.position.z+=.089*m.atk;
 });
 const X=.413,Y=.223,fold=x=>.097*Math.abs((x/X*2+2)%2-1);
 const map=(x,y,k=0)=>[x,y,.087+fold(x)+k];
 surface(a,12,3,false,(u,v)=>V(...map((u*2-1)*X,(v*2-1)*Y)),(u,v)=>tint(0xf5bf85,milk,.28+.35*v+.31*cos((u*4+.09)*PI)));
 for(const s of signs){
  line(a,Array.from({length:5},(_,i)=>map(X*(i/2-1),Y*s)),.008,0xbb7432);
  line(a,[map(s*X,-Y),map(s*X,Y)],.009,0xbb7432);
 }
 for(let i=-1;i<=1;i++)line(a,[map(i*X/2,-Y,.001),map(i*X/2,Y,.001)],.004,0xe4b772);
 // A dotted trail leads to a tiny shrine.
 for(let j=0;j<=11;j++){
  const t=j/11,x=mix(-.247,.171,t),y=-.144+.208*t+.052*sin(t*TAU*1.62);
  dot(a,map(x,y,.008),j===0?.023:.0084,0xc76943);
 }
 for(const s of signs)line(a,[map(.218+s*.038,.049,.012),map(.218+s*.033,.159,.011)],.009,0xc34835);
 line(a,[map(.148,.156,.012),map(.217,.15,.013),map(.282,.156,.012)],.011,0x994633);
 line(a,[map(.163,.122,.013),map(.274,.122,.013)],.006,0xc34835);
 for(const [x,y] of [[-.22,.126],[-.146,.078],[.131,-.089]]){
  sweep(a,[map(x,y-.064,.006),map(x,y+.024,.006)],[.045,.003],0x8eae71,soft,.31,6,3);
  dot(a,map(x,y-.06,.006),.011,0x94714b);
 }
 for(const s of signs){
  sweep(a,[[s*.359,.149,-.411],[s*.514,.014,-.214],[s*.439,-.04,.019]], [.161,.152,.127],0xc88848);
  const b=frame(a,[s*.414,-.009,.113],[.15,s*.12,s*1.51]);
  paw(b,[0,0,0],.139,0x75402c);
 }
}
function leafCap(p){
 const hat=joint(p,'leaf canopy',[0,.386,-.031],(g,m)=>{
  g.rotation.set(.04*m.sway,.05*m.sway,.042*m.sway+.07*m.atk-.15*m.hit);
 });
 surface(hat,64,14,true,(u,v)=>{
  const a=TAU*u,r=(.694+.018*cos(17*a)*v**6)*v;
  return V(r*sin(a),.235-.291*v*v+.022*sin(14*a)*v**7-.19*(1-cos(a))*v**3,r*.898*cos(a));
 },(u,v)=>tint(0x739633,0xd9ca51,.93-v*.6+.12*cos(u*TAU*13)));
 for(let k=0;k<18;k++){
  const a=TAU*k/18,x=sin(a),z=cos(a);
  const leaf=frame(hat,[0,0,0],[0,a,0]);
  if(k%2===0)line(leaf,[[0,.242,.042],[0,.208,.226],[0,.108-.04*(1-z),.424],[0,.021-.159*(1-z),.541]],
   [.016,.014,.01,.006],0xeee071);
  oval(hat,[x*.65,-.022-.16*(1-z),z*.573],[.13,.072,.112],k%2?0xbbc63e:0xaeba2a,soft,[.29,a,.02],10,6);
 }
 for(const s of signs)sprout(hat,[0,.207,0],s<0?.243:.308,s<0?.072:.092,s<0?.81:-.76);
 flower(hat,[-.297,.078,.416],.088,0xffd371);
}
function raccoonHead(head,mode){
 const chef=mode==='chef',fur=chef?0xda5d28:0xd59250,mask=chef?0xffebbf:0x6b3b2e;
 const r=[.627,.501,.529];
 oval(head,[0,0,0],r,(u,v)=>tint(chef?0xa33726:0x99542f,fur,.06+v*1.294),soft,null,30,20);
 for(const s of signs){
  const ear=joint(head,'round ear '+s,[s*.452,.333,-.081],(g,m)=>{
   g.rotation.z=s*(-.508+.12*m.breath-.39*m.hit-.21*m.atk-.5*m.lost)+m.wave*.21;
   g.rotation.y=s*.245;
  });
  oval(ear,[0,.074,0],[.195,.234,.123],chef?cream:0x79412c);
  oval(ear,[0,.081,.044],[.168,.188,.102],chef?0xd36b4c:0xd89c5c);
  oval(ear,[0,.079,.084],[.132,.142,.081],chef?0xac3925:0xffdfac);
  for(const k of [-1,0,1])sweep(ear,[[k*.041,.017,.148],[k*.072,.092-.034*k*k,.171]],[.041,.001],chef?cream:0xffedc5,soft,.67,7,4);
  locks(head,[s*.423,-.034,.09],s,fur,.926,.166);
  locks(head,[s*.401,-.083,.134],s,cream,.847,.151);
  if(!chef)patch(head,r,[s*.242,-.054],[.353,.32],s*-.592,cream,.016,.03);
  const mx=s*.293;
  patch(head,r,[mx,chef?-.056:-.014],chef?[.196,.095]:[.234,.148],s*-.62,(u,v)=>tint(chef?0xfff4d5:0x995433,mask,v),.031,.052);
  patch(head,r,[s*.323,-.127],[.08,.031],s*.234,chef?0xf59276:0xe9906a,.053);
  if(chef){
   patch(head,r,[s*.194,.184],[.078,.048],s*.236,cream,.019);
   patch(head,r,[s*.409,-.151],[.126,.049],s*.639,cream,.031,.043);
  }
 }
 oval(head,[0,-.175,.387],[.31,.229,.186],0xffe4af,soft,null,24,15);
 oval(head,[0,-.106,.499],[.226,.148,.101],0xffedc5);
 eyes(head,[.242,.018,.504],[.082,.091,.039],{turn:.372,lidInk:0x2f1823,smile:mode==='map',wink:mode==='shop',iris:0xbf7141});
 nose(head,[0,-.052,.597]);
 mouth(head,[0,-.139,.604],.11,.139,{pitch:.294});
}
function raccoon(rig,mode='map'){
 const map=mode==='map',chef=mode==='chef';
 const p=bouncingBody(rig),head=dancingHead(p,[0,1.199,.052],map?.143:-.096);
 if(map){
  const turn=head.move;
  head.move=(g,m)=>{
   turn(g,m);
   g.rotation.x+=.224*m.hello;
   g.rotation.y+=.192*m.wave;
  };
 }
 head.node.scale.set(1.053,1,1);
 const light=chef?0xffce8c:0xe5a15b,dark=chef?0xc6522c:0x784029;
 oval(p,[0,.352,0],[.523,.486,.424],chef?0xae4522:0xbd7439,soft,null,24,16);
 if(map)oval(p,[0,.377,.156],[.471,.511,.369],chef?cream:0xffdb99);
 bandedTail(p,{light,dark,side:chef||mode==='shop'?-1:1});
 shoes(p,.318,chef?0x7d3429:0x603128,map);
 raccoonHead(head,mode);
 if(chef)chefSuit(p,head);
 else if(!map)traderSuit(p,head,mode==='shop');
 if(map){
  leafCap(head);scarf(p,[0,.745,.106],0x55893c,0xffe294,true);mapScroll(p);
 }
}
function whiskers(p,r=.48,col=cream){
 for(const s of signs)for(const j of [0,1]){
  line(p,[[s*.217,-.12-j*.036,r-.067],[s*.352,-.131-j*.057,r-.027],[s*.494,-.129-j*.085,r-.061],[s*.63,-.147-j*.127,r-.117]],
   [.005,.007,.005,.001],col,-.63);
 }
}
function tuftedEars(p,coat,inside=0xf49894,fuzz=cream,{fox=false,spread=.44}={}){
 for(const s of signs){
  const ear=joint(p,'twitching ear '+s,[s*.381,.26,-.01],(g,m)=>{
   const flick=m.idle*pow(.5+.5*sin(m.t*3.1+s),10)*sin(m.t*16);
   g.rotation.set(.051-.04*m.breath+.161*m.hit,s*.299,s*(-spread+.088*m.breath-.233*m.hit-.149*m.atk-.54*m.lost+.158*flick));
  });
  const a=frame(ear,[0,0,0],[0,0,0],[1,fox?1.23:1,1]);
  sweep(a,[[0,-.115,0],[0,.081,0],[.018*s,.295,0],[.033*s,.492,-.027]],
   v=>.24*pow(max(0,1-v**1.61),.93),coat,soft,.655,16,14);
  sweep(a,[[0,-.054,.132],[0,.121,.146],[.02*s,.339,.061],[.028*s,.41,.016]],
   v=>.164*pow(max(0,1-v**1.11),.9),(u,v)=>tint(inside,0xfcc3a7,v),soft,.22,12,10);
  for(const i of [-1,0,1]){
   sweep(a,[[0,.014,.16],[i*.051,.134,.185],[i*.11,.214-i*i*.037,.153]],
    v=>.07*sqrt(1-v),fuzz,soft,.66,8,6);
  }
 }
}
function catFace(head,{coat,shade,fuzz=cream,iris,fox=false,glow=false,smile=false,whisker=true,spread}){
 const r=[.601,.479,.502];
 oval(head,[0,0,0],r,(u,v)=>tint(shade,coat,v*1.48),soft,null,30,20);
 tuftedEars(head,coat,glow?0xffabc6:0xe18a76,fuzz,{fox,spread});
 for(const s of signs){
  locks(head,[s*.411,-.048,.071],s,coat,.987,.17);
  if(fox)locks(head,[s*.385,-.124,.133],s,fuzz,.911,.155);
  if(!glow)patch(head,r,[s*(fox?.202:.075),-.193],[fox?.326:.207,fox?.186:.181],s*(fox?.197:.133),fuzz,.017,.038);
  patch(head,r,[s*.323,-.093],[.09,.038],s*.24,glow?0xf399bb:0xe88e82,.039);
  if(!glow)patch(head,r,[s*.202,.179],[.089,.031],s*.412,fox?fuzz:0xe6b768,.014);
 }
 if(!glow)oval(head,[0,-.155,.411],[.233,.173,.129],fuzz);
 const z=glow?.515:.55;
 nose(head,[0,-.063,z],.041);
 mouth(head,[0,-.121,z+.007],.095,.132,{fang:true,pitch:.36});
 eyes(head,[.223,.019,.454],[.093,.106,.043],{iris,turn:.368,slant:-.107,smile,gem:true});
 if(whisker)whiskers(head,.478,glow?0xffefdd:cream);
}
function tassel(p,c,r,col=gold){
 const a=frame(p,c,[0,0,0],[r,r,r]);
 dot(a,[0,.034,0],.037,col,satin);
 ring(a,[0,0,0],.035,.035,.011,bronze,metal,[PI/2,0,0]);
 sweep(a,[[0,0,0],[0,-.124,0],[0,-.177,0]],v=>.026+.044*sqrt(v),(u,v)=>tint(col,cream,.19+.13*sin(u*TAU*6)-.11*v),satin,1,24,7);
 oval(a,[0,-.177,0],[.071,.009,.071],col);
}
function curl(p,c,r,turn,col){
 const b=frame(p,c,[0,0,turn],[r,r,r]);
 sweep(b,[[0,-.55,0],[-.49,.116,0],[-.36,.761,-.12],[.27,.894,-.123],[.62,.43,-.049],[.38,.147,0],[.143,.239,0]],
  [.005,.176,.154,.132,.133,.084,.006],col,satin,.5,7,20);
}
function nekomata(rig){
 const fur=0x63568e,shade=0x3b315e,tip=0xffeac6;
 const p=bouncingBody(rig),head=dancingHead(p,[0,1.119,.038],.096);
 oval(p,[0,.347,0],[.492,.533,.424],fur);
 oval(p,[0,.341,.102],[.384,.502,.356],tip);
 catFace(head,{coat:fur,shade,fuzz:tip,iris:0xffc452});
 curl(head,[-.073,.255,.443],.109,.235,0xe6ae68);
 const knot=joint(head,'ear ribbons',[-.504,.181,.08],(g,m)=>{g.rotation.z=-.363+.12*m.breath+.35*m.atk-.28*m.hit});
 for(const s of signs){
  ring(knot,[s*.018-.051,.057,.02+s*.063],.1,.058,.019,gold,metal,[0,.12,s*.73]);
  line(knot,[[-.042,.036,s*.044],[-.123,-.147,s*.108],[-.175,-.264+s*.046,s*.112]],.011,bronze);
  tassel(knot,[-.175,-.264+s*.046,s*.112],.71,s<0?gold:0x99402a);
 }
 for(const s of signs){
  const tail=joint(p,'clock tail '+s,[.127,.268,-.227],(g,m)=>{
   g.rotation.set(-.1+.12*m.breath-.12*m.hit,.1*m.sway-.21*m.atk,s*.091*m.sway+.112*m.hello-.168*m.lost);
  });
  const a=frame(tail,[0,0,0],[0,0,0],s<0?[.825,1,.98]:[1.106,.68,.69]);
  const path=[[0,0,0],[.346,.129,-.146],[.721,.384,-.285],[1.043,.874,-.349],[.989,1.329,-.361],[.742,1.468,-.282],[.552,1.252,-.177]];
  sweep(a,path,v=>(.094+.07*v)*min(1,pow((1-v)*7.6,.35)),(u,v)=>tint(tint(shade,0x8f84b9,v),tip,(v-.823)*34+.43+.46*cos(TAU*u*5)),soft,.99,16,41);
  const leg=joint(p,'haunch '+s,[s*.288,.222,.016],(g,m)=>{
   g.rotation.x=-.19+.27*m.launch*s+.12*m.hit;
  });
  oval(leg,[s*.083,-.082,0],[.237,.315,.241],fur);
  const foot=frame(leg,[s*.133,-.28,.185],[PI/2-.23,s*.227,0]);
  paw(foot,[0,0,0],.166,tip,true);
  const limb=joint(p,'clock paw '+s,[s*.329,.589,.144],(g,m)=>{
   g.rotation.x=.044*m.breath+.09*m.hit+.081*m.lost-.056*m.atk;
  });
  if(s<0){
   sweep(limb,[[0,0,0],[-.081,-.089,.167],[-.016,-.245,.346]],v=>.142+.035*sin(v*PI),fur);
   paw(frame(limb,[-.016,-.253,.435],[0,-.162,2.78]),[0,0,0],.142,tip);
   curl(limb,[-.109,-.091,.356],.072,.31,0xffce84);
  }else{
   sweep(limb,[[0,0,0],[.061,-.066,.188],[-.068,.011,.319],[-.18,.061,.376]],v=>.136+.03*sin(v*PI),fur);
   paw(frame(limb,[-.223,.077,.465],[-.119,.093,2.948]),[0,0,0],.13,tip);
   curl(limb,[.025,-.072,.383],.071,-.2,0xffce84);
  }
 }
 ring(p,[0,.693,.063],.394,.384,.048,gold,metal,[PI*.5+.109,0,0]);
 tassel(p,[-.21,.688,.44],.85);
 const watch=joint(p,'pocket watch',[0,.67,.588],(g,m)=>{
  g.rotation.z=.068*m.breath+.16*m.hello-.064*m.atk-.128*m.hit;
  g.rotation.x=-.054-.084*m.atk-.1*m.lost;
 });
 ring(watch,[0,0,0],.101,.093,.024,gold);
 line(watch,[[0,-.022,-.168],[.042,.035,-.073],[0,.08,0]],.028,gold,metal);
 oval(watch,[0,-.113,0],[.072,.046,.064],gold,metal);
 const dial=frame(watch,[0,-.464,0]);
 oval(dial,[0,0,0],[.387,.387,.099],gold,metal,null,30,14);
 ring(dial,[0,0,.061],.346,.346,.037,gold);
 ring(dial,[0,0,.086],.32,.32,.012,bronze);
 oval(dial,[0,0,.082],[.32,.32,.033],cream,soft,null,27,12);
 for(let i=0;i<12;i++){
  const tick=frame(dial,[0,0,0],[0,0,i*PI/6]);
  line(tick,[[0,i%3?.24:.207,.113],[0,.294,.106]],i%3?.009:.013,0x62312a);
 }
 line(dial,[[-.153,.088,.128],[.043,-.025,.128]],[.006,.02,.009],0x502528);
 const hand=joint(watch,'minute hand',[0,-.464,.132],(g,m)=>{g.rotation.z=-.475-.381*m.t-.5*m.reel-.208*m.hit});
 line(hand,[[0,-.051,0],[0,.091,0],[0,.271,0]],[.009,.016,.004],0x49242c);
 dot(hand,[0,0,.008],.029,bronze,metal);
}
// Rounded corners on lacquer boxes, parcels, clock cases and train trim.
function pillow(p,c,r,col,f=soft,rot=null,round=.23){
 const b=frame(p,c,rot||[0,0,0]);
 const bend=t=>Math.sign(t)*pow(Math.abs(t)<1e-8?0:Math.abs(t),round);
 const small=max(...r)<.152;
 surface(b,small?12:16,small?6:8,true,(u,v)=>{
  const a=u*TAU,k=(v-.5)*PI,w=bend(cos(k));
  return V(r[0]*bend(sin(a))*w,r[1]*bend(sin(k)),r[2]*bend(cos(a))*w);
 },col,f);
}
function band(p,c,r,h,col,f=soft){
 const a=frame(p,c);
 surface(a,48,4,true,(u,v)=>{
  const t=u*TAU,k=1+.014*sin(v*PI);
  return V(r[0]*sin(t)*k,h*(v-.5),r[1]*cos(t)*k);
 },col,f);
}
// Use independent quads to keep inked checks sharp at every viewing angle.
function checks(p,shape,nx,ny,a,b){
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  surface(p,1,1,false,(u,v)=>shape((u+i)/nx,(v+j)/ny),(i+j)%2?a:b);
 }
}
function apron(p,{cloth,trim,bib=cream,checksOn=false}){
 oval(p,[0,.469,.016],[.56,.479,.484],bib);
 function shape(u,v,k=0){
  const a=(u-.5)*(2.591-.59*v),r=.657-.108*v+.023*sin(v*PI);
  return V((r+k)*sin(a),-.052+.674*v+.094*(1-cos(a)),(.979*r+k)*cos(a)+.016);
 }
 surface(p,26,10,false,(u,v)=>shape(u,v),cloth);
 for(const s of signs){
  const u=s<0?0:1;
  line(p,Array.from({length:8},(_,i)=>shape(u,i/7,.003).toArray()),.024,trim);
  line(p,[[s*.214,.578,.535],[s*.242,.791,.387],[s*.315,.908,.004]],.031,trim);
  dot(p,[s*.216,.59,.529],.032,gold,metal);
 }
 line(p,Array.from({length:17},(_,i)=>shape(i/16,0,.006).toArray()),.034,trim);
 ring(p,[0,.558,.048],.563,.517,.046,trim,soft,[PI/2,0,0]);
 const pocket=(u,v)=>shape(.289+.422*u,.182+.456*v,.025);
 if(checksOn)checks(p,pocket,7,3,cloth,trim);
 else surface(p,11,4,false,pocket,tint(cloth,trim,.22));
 for(const v of [0,1])line(p,Array.from({length:9},(_,i)=>pocket(i/8,v).toArray()),.014,trim);
 for(const u of [0,1])line(p,[pocket(u,0).toArray(),pocket(u,.54).toArray(),pocket(u,1).toArray()],.014,trim);
}
function bento(p,c,scale,col,edge){
 const b=frame(p,c,[0,-.148,0],[scale,scale,scale]);
 pillow(b,[0,-.036,0],[.24,.133,.202],col,satin);
 pillow(b,[0,.094,0],[.244,.011,.206],edge);
 pillow(b,[0,-.036,0],[.046,.137,.211],edge);
 if(scale>.8){
  for(const s of signs)oval(b,[s*.091,.1,.016],[.084,.031,.116],s<0?0xff7840:milk);
  dot(b,[.09,.125,.028],.029,0xef4634);
  // The back edge stays pinned to the lacquer box as its lid swings up.
  const hinge=joint(p,'bento lid',[c[0]+.0295,c[1]+.106,c[2]-.198],(g,m)=>{
   g.rotation.set(-1.178*m.hello-.32*m.atk,-.148,0,'YXZ');
  });
  const lid=frame(hinge,[0,.041,.2]);
  pillow(lid,[0,0,0],[.244,.044,.206],tint(col,milk,.17),satin);
  pillow(lid,[0,0,0],[.046,.046,.211],edge);
  line(lid,[[-.12,.032,0],[-.112,.101,0],[0,.121,0],[.112,.101,0],[.12,.032,0]],.022,edge);
 }else{
  pillow(b,[0,.139,0],[.244,.044,.206],tint(col,milk,.17),satin);
  line(b,[[-.12,.17,0],[-.112,.239,0],[0,.259,0],[.112,.239,0],[.12,.17,0]],.022,edge);
 }
}
function chefSuit(p,head){
 const teal=0x328881,red=0xec5d3b;
 const cap=joint(head,'chef cap',[0,.425,-.08],(g,m)=>{
  g.rotation.z=.111+.049*m.sway+.134*m.hit;
 });
 oval(cap,[0,.217,0],[.458,.214,.411],milk);
 for(let k=0;k<7;k++){
  const a=k*TAU/7;
  oval(cap,[.334*sin(a),.223,.304*cos(a)],[.216,.21+.044*cos(3*a),.182],0xfff0cd,soft,[0,a,.136]);
 }
 band(cap,[0,.033,0],[.394,.354],.205,red);
 checks(cap,(u,v)=>V(.428*sin(u*TAU),-.051+.173*v,.396*cos(u*TAU)),24,2,teal,red);
 whiskers(head,.481);
 apron(p,{cloth:teal,trim:red,bib:milk,checksOn:true});
 scarf(p,[0,.773,.14],red,teal);
 for(const s of signs){
  const arm=joint(p,'cook sleeve '+s,[s*.375,.616,.122],(g,m)=>{
   g.rotation.set(.039*m.breath-.352*m.wind+.196*m.atk,.05*m.sway-s*.265*m.atk,
    s>0?.051*m.breath+.12*m.hit-.109*m.lost+.053*m.hello:.079*m.sway-.563*m.wave+.427*m.atk-.507*m.wind+.413*m.lost);
  });
  const hand=frame(arm,[0,0,0],[0,0,0],[s,1,1]);
  sweep(hand,[[0,0,0],[.212,-.061,.073],[.372,-.076,.148]],[.164,.184,.215],milk);
  oval(hand,[.346,-.075,.139],[.213,.218,.045],cream,soft,[.047,1.146,0]);
  ring(hand,[.357,-.075,.141],.202,.207,.022,cream,soft,[.047,1.146,0]);
  sweep(hand,[[.28,-.074,.111],[.416,-.043,.206],[.541,.027,.268]],[.148,.136,.11],0x7d3429);
  if(s<0){
   const b=frame(hand,[.539,.067,.279],[-.09,-.205,-.297]);
   line(b,[[0,-.278,0],[0,.223,0],[0,.389,0]],[.037,.048,.055],0xd88b3e);
   sweep(b,[[0,.246,0],[0,.392,0],[0,.714,0],[0,.79,0]],
    [.044,.133,.169,.192,.2,.203,.143,.002],0xf4b657,satin,.229,16,20);
   for(const k of [-1,0,1])line(b,[[k*.047,.402,.029],[k*.068,.582,.042],[k*.079,.731,.042]],.006,0xda8f43);
   paw(frame(hand,[.577,.082,.339],[0,.243,-1.32]),[0,0,0],.138,0x743427);
  }else{
   paw(frame(hand,[.583,.021,.31],[1.493,.172,-.636]),[0,0,0],.148,0x733328);
   bento(hand,[.562,.304,.258],1,0x98c888,0x387969);
   bento(hand,[.397,.234,.614],.661,0xff734d,0xb9402c);
  }
 }
}
function facet(p,a,b,c,col,f=soft){
 const start=p.fin.length;
 vertex(p,V(...a),col,f);vertex(p,V(...b),col,f);vertex(p,V(...c),col,f);
 p.idx.push(start,start+1,start+2);
}
function sparkle(p,c,r,col=gold){
 const b=frame(p,c);
 for(let i=0;i<8;i++){
  const corner=k=>[cos(k*PI/4)*r*(k%2?.36:.78),sin(k*PI/4)*r*(k%2?.36:1),0];
  for(const s of signs)facet(b,[0,0,s*r*.27],corner(i),corner(i+1),col,satin);
 }
}
function origami(rig){
 const ivory=0xffefc7,shadow=0xd59c63,teal=0x387f76,celadon=0x8bbca0;
 const p=joint(rig,'folded body',[0,1.15,0],(g,m)=>{
  g.position.y+=.094*m.breath+.081*m.hello-.119*m.lost;
  g.rotation.set(.09*m.sway+.19*m.atk,.068*m.sway,.086*m.sway+.11*m.hello-.22*m.hit);
 });
 const head=joint(p,'ruff',[0,.112,.234],(g,m)=>{
  g.rotation.set(-.114-.151*m.hello+.086*m.atk+.328*m.lost,.056*m.breath,m.tilt*.87);
 });
 oval(head,[0,0,0],[.351,.304,.29],ivory,soft,null,22,15);
 for(let k=0;k<15;k++){
  const a=(k/14-.5)*PI*1.17;
  const b=frame(head,[0,0,0],[0,0,a]);
  sweep(b,[[0,-.128,.09],[-.01,-.243,.066],[-.039,-.39-.023*cos(4*a),.073]],[.103,.109,.003],ivory,soft,1.42,9,7);
 }
 eyes(head,[.131,.061,.268],[.056,.073,.031],{turn:.329,iris:0x94562b});
 mouth(head,[0,.01,.303],.065,.083,{pitch:.13});
 for(const s of signs){
  oval(head,[s*.202,-.019,.23],[.059,.034,.011],0xf49277,-.7,[0,s*.526,.1]);
  const leaf=joint(head,'folded antenna '+s,[s*.055,.268,.011],(g,m)=>{
   g.rotation.z=s*(-.499+.07*m.breath+.171*m.hit-.33*m.lost);
  });
  const a=frame(leaf,[0,0,0],[0,0,0],[s,1,1]);
  const root=[0,0,0],tip=[0,.542,-.016],mid=[0,.29,.084],d=[.111,.306,.014],e=[-.097,.253,.012];
  facet(a,root,mid,d,cream);facet(a,root,e,mid,milk);facet(a,mid,tip,d,teal);facet(a,mid,e,tip,celadon);
  line(a,[root,mid,tip],.009,shadow);
  for(const side of [d,e]){line(a,[root,side,tip],.006,shadow);line(a,[[0,.153,.053],side],.005,shadow)}
 }
 for(const s of signs){
  for(const high of [true,false]){
   const wing=joint(p,(high?'forewing ':'hindwing ')+s,[s*.127,-.019,high?.015:-.121],(g,m)=>{
    g.rotation.y=s*(.227+m.idle*(high?.312:.237)*sin(m.t*8.32+(high?0:-.613))+.69*m.wind-.3*m.atk+.91*m.lost);
    g.rotation.z=s*(.057*m.breath+.182*m.hello+.137*m.atk-.24*m.hit-.52*m.lost);
   });
   const w=frame(wing,[0,0,0],[0,0,0],[s,1,1]);
   const o=[0,0,.067],a=high?[.484,.447,.042]:[.581,-.064,.024],
    b=high?[1.061,.659,-.067]:[.753,-.406,-.031],c=high?[.986,.187,-.074]:[.723,-.809,-.089],
    d=high?[.829,-.259,-.027]:[.538,-1.036,-.031],e=high?[.246,-.106,.083]:[.141,-.611,.067],
    f=high?[.171,.037,.162]:[.124,-.202,.15],k=high?[.521,.186,.138]:[.462,-.462,.099],
    l=high?[.755,.36,.064]:[.564,-.694,.046],h=high?[.947,.034,-.003]:[.529,-.567,.069];
   const faces=high?[[o,a,f,milk],[a,k,f,0xffdf9f],[a,b,l,cream],[l,b,c,teal],[a,l,k,milk],[k,l,c,0xffe2a9],
    [f,k,c,ivory],[f,c,d,0xffdeb0],[e,f,d,milk],[o,f,e,0xe6b078]]:
    [[o,a,f,shadow],[a,b,k,cream],[f,a,k,milk],[k,b,c,teal],[k,c,l,celadon],[l,c,d,teal],[k,l,d,cream],[f,k,d,ivory],[f,d,e,0xffdeb0],[o,e,f,cream]];
   for(const [v1,v2,v3,col]of faces)facet(w,v1,v2,v3,col);
   for(const [a1,b1] of [[o,a],[a,b],[b,c],[c,d],[d,e],[e,o],[e,f],[a,f],[f,k],[k,high?c:d],[l,high?b:c]]){
    line(w,[a1,b1],.0066,0xad7944);
   }
   if(high){
    line(w,[k,l],.007,shadow);
    const pin=frame(w,[.764,.354,.081],[0,.041,.372]);
    sparkle(pin,[0,0,.019],.044,gold);
   }
  }
 }
 sweep(p,[[0,.095,.118],[0,-.217,.096],[0,-.623,-.073],[0,-.834,-.122]],[.139,.218,.142,.005],ivory,soft,.741,7,10);
 for(let i=0;i<3;i++){
  const b=frame(p,[0,-.173*i,.06-i*.051]);
  const tip=[0,-.535,.145];
  for(const s of signs){
   const a=[s*(.234-.028*i),-.185,.034],m=[0,-.212,.215];
   facet(b,[0,.034,.027],a,m,ivory);
   facet(b,[0,-.251,-.197],a,tip,cream);
   facet(b,[0,.034,.027],a,[0,-.251,-.197],cream);
   facet(b,m,a,tip,s===1?cream:milk);
   line(b,[a,tip],.008,shadow);
  }
 }
 const flecks=joint(p,'paper sparks',[0,0,0],(g,m)=>{g.rotation.z=-.094*m.breath+.214*m.hello;g.scale.setScalar(1+.084*m.breath-.611*m.lost)});
 for(const s of signs)for(let i=0;i<5;i++){
  const x=.74+i*.119,y=(s<0?.739:-.861)+.129*sin(i*.859+.15*s);
  const c=[s*x,y,.097+i*.026];
  if(i%2)sparkle(flecks,c,.073,0xffc73d);else dot(flecks,c,.022,0xffb755,satin);
 }
}
function goggles(head,shop){
 const b=frame(head,[0,.344,.285],[-.635,0,.016]);
 line(b,[[-.243,0,.087],[0,.016,.124],[.243,0,.087]],.035,0x874125);
 for(const s of signs){
  line(head,[[s*.173,.358,.365],[s*.493,.257,.251],[s*.578,.147,.084],[s*.571,.037,-.245],[s*.363,-.023,-.421],[0,-.04,-.491]],.053,0x6c3b24);
  const c=frame(b,[s*.175,0,.118],[0,s*.252,0]);
  oval(c,[0,0,0],[.172,.154,.093],0x874d24,metal);
  ring(c,[0,0,.069],.134,.121,.026,gold);
  oval(c,[0,0,.065],[.132,.122,.059],(u,v)=>tint(shop?0x7f7261:0xff9722,shop?0x97d8cb:0xffdc5f,v),candy);
  spot(c,[-.047,.047,.115],[.047,.018],milk,.426);
  if(!shop)for(const k of signs){
   line(c,[[.044*k,-.104,.081],[.043*k,0,.126],[.044*k,.106,.081]],.006,0xa75a1c);
   line(c,[[-.111,.039*k,.081],[0,.039*k,.126],[.111,.039*k,.081]],.006,0xb86321);
  }
  const tab=frame(head,[s*.517,.251,.256],[0,s*.911,s*-.338]);
  pillow(tab,[0,0,0],[.059,.07,.032],gold,metal);
  pillow(tab,[0,0,.019],[.039,.046,.023],0x884725);
 }
}
function key(p,c,r,turn=0){
 const b=frame(p,c,[0,0,turn],[r,r,r]);
 for(const i of [-1,0,1])ring(b,[.054*i,.092-.046*i*i,0],.045,.045,.014,gold);
 line(b,[[0,.036,0],[0,-.171,0]],.016,gold,metal);
 for(const y of [-.118,-.161])line(b,[[0,y,0],[.048,y,0]],.014,gold,metal);
}
function wheel(p){
 const stand=frame(p,[.864,.504,-.024],[0,.218,0]);
 const edge=0xb2522c,teal=0x398471;
 for(const s of signs)line(stand,[[s*.232,-.669,0],[s*.084,-.241,0],[0,.025,0]],.052,edge);
 pillow(stand,[0,-.663,0],[.363,.057,.142],edge,satin);
 for(const s of signs)dot(stand,[s*.242,-.641,.104],.065,gold,metal);
 oval(stand,[0,0,.003],[.549,.549,.107],0x98401e,satin,null,32,15);
 ring(stand,[0,0,.083],.501,.501,.041,edge,satin);
 ring(stand,[0,0,.119],.483,.483,.011,gold);
 sparkle(stand,[0,.584,.123],.09);
 sweep(stand,[[0,.583,.148],[0,.471,.15],[0,.396,.144]],[.032,.042,.007],gold,metal);
 const spin=joint(p,'prize dial',[.864,.504,-.024],(g,m)=>{
  g.rotation.set(0,.218,m.reel*.5+.481*m.hello+.119*m.sway+.072*m.hit);
 });
 const disk=frame(spin,[0,0,.112]);
 for(let k=0;k<12;k++){
  const b=frame(disk,[0,0,0],[0,0,TAU*k/12]);
  surface(b,5,1,false,(u,v)=>{
   const a=(u-.5)*TAU/12,r=.073+.394*v;
   return V(r*sin(a),r*cos(a),0);
  },k%2?teal:0xdb6235);
  const tag=frame(b,[0,.312,.016]);
  pillow(tag,[0,0,0],[.076,.126,.013],cream);
  dot(tag,[0,.081,.016],.012,gold,metal,7);
  line(b,[[.024,.073,.013],[.122,.453,.013]],.008,gold,metal);
 }
 dot(disk,[0,0,.029],.111,bronze,metal);
 dot(disk,[0,0,.076],.082,gold,metal);
 line(disk,[[0,0,.118],[-.097,-.118,.16]],.024,gold,metal);
 dot(disk,[-.097,-.118,.171],.045,edge);
 for(const s of signs)tassel(stand,[.332+s*.04,-.45,.051],.735,teal);
 // Use the crank pin as a target. Its radius and phase are shared with
 // the painted disc, including during a hit or an interrupted wind-up.
 const socket=V(),direction=V(),forward=V(1);
 const sleeve=joint(p,'crank sleeve',[.366,.634,.117],g=>{
  socket.set(-.097,-.118,.319).applyQuaternion(spin.node.quaternion).add(spin.node.position);
  direction.subVectors(socket,g.position);
  g.scale.x=direction.length()/.522;
  g.quaternion.setFromUnitVectors(forward,direction.normalize());
 });
 sweep(sleeve,[[0,0,0],[.137,-.038,0],[.283,-.034,0]],[.145,.16,.173],cream);
 oval(sleeve,[.276,-.036,0],[.031,.176,.176],0xffda9c);
 sweep(sleeve,[[.246,-.037,0],[.354,-.032,.016],[.497,0,0]],[.131,.123,.104],0xa66338);
 const grip=joint(p,'crank grip',[0,0,0],g=>{
  g.position.copy(socket);
  g.rotation.z=-1.834+.234*sin(spin.node.rotation.z);
 });
 // A blended rotation runs along an arc. Re-fit the grip after a crossfade.
 p.rig.fit=()=>{sleeve.move(sleeve.node);grip.move(grip.node)};
 paw(grip,[0,0,0],.124,0x713828);
}
function traderSuit(p,head,shop){
 const olive=0x758f39,teal=0x326968,leather=0x9e4a2c;
 goggles(head,shop);whiskers(head,.464);
 apron(p,{cloth:shop?olive:leather,trim:shop?0x326142:0x773620,bib:shop?cream:teal});
 if(shop){
  const cap=frame(head,[0,.366,-.114],[-.125,0,.143]);
  oval(cap,[0,0,0],[.532,.214,.433],0x236857);
  for(const s of signs)for(const i of signs){
   sprout(cap,[s*.214,.132,i*.163],.181,.042,s*.839+1.15*i,0xc8ce69);
  }
  for(const s of signs)oval(cap,[-.461,.016,s*.127],[.241,.074,.124],0x337d55,soft,[0,s*.46,.169]);
  scarf(p,[0,.773,.141],0xf16f42,0xffbd64);
  wheel(p);
  for(let i=-1;i<=1;i++){
   const x=.221*i;
   const b=frame(p,[x,.254,.642-.049*i*i],[.111,.281*i,-.08*i]);
   pillow(b,[0,.081,0],[.075,.147,.026],cream);
   pillow(b,[0,.146,.004],[.053,.105,.014],i===0?0xff9163:0x96bd87);
   pillow(b,[0,-.03,0],[.105,.115,.069],olive);
   line(b,[[-.071,.012,.063],[0,-.042,.075],[.071,.012,.063]],.006,0xe8d370);
  }
  ring(p,[-.474,.442,.379],.066,.044,.013,gold,metal,[0,-.812,0]);
  line(p,[[-.473,.438,.303],[-.475,.49,.351],[-.474,.442,.379]],.026,leather);
  for(let i=0;i<3;i++)key(p,[-.425-.05*i,.404-.011*i,.43-.051*i],.54,-.045-.226*i);
 }else{
  const badge=frame(p,[.031,.238,.667],[-.158,0,.255]);
  pillow(badge,[0,0,-.024],[.124,.079,.036],cream,soft);
  for(const s of signs)sprout(badge,[0,-.058,.013],.138,.033,s*.55,teal);
 }
 for(const s of signs){
  if(shop&&s>0)continue;
  const arm=joint(p,'trader paw '+s,[s*.366,.634,.117],(g,m)=>{
   const wave=s<0;
   g.rotation.set(-.15*m.wind+.17*m.atk,.09*m.breath+.144*m.hit,
    wave?.101*m.sway-.291*m.wave+.114*m.hit+.31*m.lost:.083*m.sway+.619*m.wind-.431*m.atk-.347*m.lost);
  });
  const a=frame(arm,[0,0,0],[0,0,0],[s,1,1]);
  const wave=s<0;
  sweep(a,[[0,0,0],[.181,-.032,.086],[.274,-.046,.182]],[.152,.178,.191],shop?cream:teal);
  oval(a,[.274,-.044,.18],[.197,.199,.043],cream,soft,[0,.756,0]);
  if(wave){
   sweep(a,[[.211,-.05,.127],[.343,.021,.243],[.532,.101,.309]],[.141,.136,.105],shop?0xb86c3b:0x763b27);
   paw(frame(a,[.553,.114,.339],[0,.137,-1.074]),[0,0,0],.149,0x76402b,!shop);
   if(shop)key(a,[.594,.26,.457],1.123,-.214);
  }else{
   sweep(a,[[.179,-.059,.151],[.26,-.106,.267],[.18,-.089,.356]],[.138,.132,.106],0x77422b);
   const h=joint(arm,'wooden mallet',[.184,-.05,.393],(g,m)=>{
    g.rotation.set(-.091+.108*m.wind+1.107*m.atk,.172-.691*m.atk,-.244+.264*m.wind-.458*m.atk);
   });
   line(h,[[0,-.254,0],[0,.308,0]],.039,0xd98942);
   const mallet=frame(h,[0,.324,0],[0,0,-PI/2]);
   const sparks=joint(h,'gold chips',[.08,.523,.018],(g,m)=>{
    g.visible=m.atk>.481;g.scale.setScalar(max(.001,(m.atk-.481)*1.92));
   });
   for(const k of signs)sparkle(sparks,[.093*k,.047*k,0],k>0?.061:.034);
   band(mallet,[0,0,0],[.118,.118],.382,0xe59746);
   for(const k of signs){
    oval(mallet,[0,.192*k,0],[.119,.019,.119],0xab532a);
    ring(mallet,[0,.141*k,0],.122,.122,.013,gold,metal,[PI/2,0,0]);
   }
   paw(frame(a,[.152,-.064,.411],[0,.153,-1.789]),[0,0,0],.146,0x713828);
  }
 }
}
function crescent(p,c,r,col=gold,angle=0){
 const a=frame(p,c,[0,0,angle],[r,r,r]);
 sweep(a,[[.283,.956,0],[-.485,.603,0],[-.712,-.068,0],[-.392,-.623,0],[.278,-.81,0],[.893,-.452,0]],
  [.002,.211,.301,.286,.161,.002],col,metal,.46,8,16);
}
function cap(p,c,r,col,emblem=false){
 const b=frame(p,c,[.067,0,.092],[r,r,r]);
 band(b,[0,.041,0],[.419,.352],.164,col);
 oval(b,[0,.131,-.049],[.468,.131,.414],col,satin);
 oval(b,[0,.007,.319],[.412,.037,.205],0x302c45,satin,[.107,0,0]);
 ring(b,[0,.053,0],.42,.356,.015,gold,metal,[PI/2,0,0]);
 for(const s of signs)dot(b,[s*.345,.043,.228],.035,gold,metal);
 if(emblem)crescent(b,[0,.142,.381],.105,gold,.309);
 else dot(b,[0,.111,.354],.061,gold,metal);
}
function rice(p,c,r){
 const a=frame(p,c,[0,0,0],[r,r,r]);
 sweep(a,[[0,-.062,0],[0,.05,0],[0,.174,0]],[.131,.174,.154,.086,.002],milk,soft,.547,16,12);
 pillow(a,[0,-.061,0],[.127,.03,.077],milk);
 pillow(a,[0,-.031,.076],[.061,.067,.021],0x382938);
}
function train(rig){
 const red=0xde4426,scarlet=0xff6335,teal=0x479c8e,navy=0x343761,brown=0x7c3628;
 const engine=joint(rig,'onigiri express',[0,0,0],(g,m)=>{
  g.rotation.y=-.146+.058*m.sway;g.rotation.x=.011*m.breath-.098*m.atk+.103*m.hit;
 });
 pillow(engine,[0,.38,0],[.477,.154,.968],brown);
 pillow(engine,[0,.452,-.079],[.495,.08,.922],teal);
 pillow(engine,[0,.421,.066],[.526,.03,1.023],gold,metal);
 for(const s of signs){
  for(const k of signs){
   const wheels=joint(engine,'wheel '+s+' '+k,[s*.437,.237,k*.634],(g,m)=>{
    g.rotation.x=.5*m.breath+3.3*m.hop+m.reel*.5;
   });
   const b=frame(wheels,[0,0,0],[0,s*PI/2,0]);
   oval(b,[0,0,0],[.222,.222,.053],0x54252a);
   ring(b,[0,0,0],.206,.206,.032,red,satin);
   for(let j=0;j<4;j++){
    const a=frame(b,[0,0,.028],[0,0,PI*j/4]);
    line(a,[[0,-.197,0],[0,.197,0]],.023,red,satin);
   }
   dot(b,[0,0,.054],.051,gold,metal);
  }
  const rod=joint(engine,'coupling rod '+s,[s*.538,.237,0],(g,m)=>{
   const a=.5*m.breath+3.3*m.hop+m.reel*.5;
   g.position.z+=.069*sin(a);g.position.y+=.069*cos(a);
  });
  pillow(rod,[0,0,0],[.018,.021,.635],0x94422b,satin);
  for(const k of signs)dot(rod,[0,0,k*.635],.031,gold,metal);
 }
 const cab=joint(engine,'cab',[0,.488,-.071],(g,m)=>{g.position.y+=.01*m.breath-.029*m.crouch});
 pillow(cab,[0,.157,0],[.491,.199,.543],red,satin);
 pillow(cab,[0,.349,0],[.516,.024,.56],gold,metal);
 for(const s of signs){
  const plaque=frame(cab,[s*.482,.119,0],[0,s*PI/2,0]);
  rice(plaque,[0,0,0],.83);
  for(const k of signs){
   const wheat=frame(plaque,[k*.213,-.049,.021],[0,0,-k*.387]);
   line(wheat,[[0,0,0],[0,.166,0]],.007,gold);
   for(let i=0;i<4;i++)oval(wheat,[(i%2-.5)*.043,.06+i*.033,0],[.017,.036,.008],gold,satin,[0,0,i%2?-.574:.574],8,5);
   const z=k<0?-.481:.284;
   const post=s*.467;
   line(cab,[[post,.326,z],[post,1.39,z]],.024,gold,metal);
   for(const y of [.393,1.291])dot(cab,[post,y,z],.039,red,satin);
  }
 }
 pillow(cab,[0,1.381,0],[.568,.052,.666],scarlet,satin);
 pillow(cab,[0,1.397,0],[.583,.041,.679],teal);
 pillow(cab,[0,1.466,0],[.574,.077,.672],red,satin,null,.42);
 // Boiler, lamp, whistle and the slats of the pilot.
 const boiler=frame(cab,[0,.2,.679]);
 pillow(boiler,[0,.018,0],[.366,.173,.284],red,satin);
 for(const s of signs)line(boiler,[[s*.274,-.012,.006],[s*.384,-.008,.018],[s*.389,-.007,.199],[s*.355,-.093,.241],[s*.326,-.117,.241]],.022,gold,metal);
 const lamp=frame(boiler,[0,.06,.215]);
 oval(lamp,[0,0,0],[.219,.219,.122],teal,satin);
 ring(lamp,[0,0,.083],.165,.165,.027,gold);
 oval(lamp,[0,0,.11],[.155,.155,.057],0xffdda0,candy);
 shine(lamp,[-.061,.071,.161],[.049,.018],.237);
 band(boiler,[.196,.245,-.016],[.091,.091],.185,teal);
 oval(boiler,[.196,.333,-.016],[.109,.048,.109],gold,metal);
 pillow(boiler,[0,-.178,.292],[.407,.036,.084],gold,metal);
 for(let j=-4;j<=4;j++)line(boiler,[[j*.079,-.192,.333],[j*.102,-.385,.489]],.024,teal,satin);
 pillow(boiler,[0,-.393,.485],[.446,.028,.027],teal);
 const steam=joint(cab,'steam',[.196,.569,.663],(g,m)=>{
  const phase=max(m.hello,m.atk);
  g.visible=phase>.146;
  g.position.x-=.143*phase;g.position.y+=.234*phase;g.position.z+=.268*phase;
  g.scale.setScalar(max(.001,phase));
 });
 for(let i=0;i<4;i++)dot(steam,[-i*.048,i*.061,i*.063],.042+i*.012,i%2?milk:0xffcc9e);
 const basket=frame(cab,[0,.148,-.794]);
 pillow(basket,[0,0,0],[.416,.151,.199],0xbc6e32);
 for(let k=0;k<4;k++){
  const y=k*.059-.07;
  pillow(basket,[0,y,0],[.426,.025,.206],k%2?0xe5a259:0xffce73);
 }
 for(const s of signs)for(let j=-2;j<=2;j++)line(basket,[[.421*s,-.106,.071*j],[.421*s,.127,.071*j]],.011,0xffdc83);
 for(let j=-1;j<=1;j++)rice(basket,[j*.231,.129,.017],.656);
 for(const k of signs)line(engine,[[-.426,.237,k*.634],[.426,.237,k*.634]],.04,brown);
 const driver=joint(cab,'engineer',[0,.414,.061],(g,m)=>{
  g.rotation.y=.207+.069*m.sway;g.position.y+=.018*m.breath-.053*m.lost;
 });
 driver.node.scale.setScalar(.62);
 oval(driver,[0,.11,0],[.476,.433,.442],navy);
 const head=dancingHead(driver,[0,.629,.015],-.035);
 catFace(head,{coat:0xffa341,shade:0xdd5c2a,fuzz:milk,iris:0xae5b32,spread:.649});
 cap(head,[0,.354,-.047],1.014,navy);
 scarf(driver,[0,.228,.064],0xef5435,gold);
 const tail=joint(driver,'calico tail',[-.211,.027,-.296],(g,m)=>{g.rotation.z=.221*m.sway-.33*m.hello});
 sweep(tail,[[0,0,0],[-.348,.125,-.052],[-.551,.479,-.068],[-.447,.723,-.194]],
  [.108,.127,.119,.115,.002],(u,v)=>v<.58?cream:v<.795?brown:0xff9840);
 for(const s of signs){
  const arm=joint(driver,'engineer paw '+s,[s*.287,.113,.193],(g,m)=>{
   if(s<0)g.rotation.set(-.817*m.hello,.085*m.sway,-.624*m.wave+.39*m.hello);
  });
  sweep(arm,[[0,0,0],[s*.09,.028,.163],[s*.016,.071,.388]],.113,milk);
  paw(frame(arm,[s*.012,.076,.419],[0,s*.211,s*2.16]),[0,0,0],.133,milk);
  line(driver,[[s*.295,-.118,.576],[s*.295,.117,.668]],.018,brown);
  dot(driver,[s*.295,.091,.659],.068,gold,metal);
 }
}
function bow(p,c,r,col,rim=gold){
 const b=frame(p,c,[0,0,0],[r,r,r]);
 for(const s of signs){
  const a=frame(b,[0,0,0],[0,0,0],[s,1,1]);
  sweep(a,[[0,0,0],[.157,.062,.017],[.26,.053,0],[.279,.023,0]],
   [.046,.09,.107,.04,.003],col,satin,.529,12,11);
  line(a,[[.061,.011,.041],[.157,.043,.073],[.244,.057,.039]],[.003,.012,.004],rim);
  sweep(a,[[.034,0,0],[.11,-.077,.011],[.194,-.204,.023]],[.035,.071,.016],col,satin,.412);
 }
 oval(b,[0,0,.029],[.091,.091,.084],rim,metal);
}
function driftingBody(rig,y){
 return joint(rig,'cloud heart',[0,y,0],(g,m)=>{
  g.rotation.set(.047*m.sway+.125*m.atk-.191*m.hit,.111*m.sway-.14*m.atk,.055*m.sway-.07*m.hit);
  g.position.y+=.074*m.breath+.085*m.hop-.054*m.lost;
 });
}
function echo(rig){
 const lavender=0xc6a9ff,lilac=0x8c6ed1,pink=0xffc6de,enamel=0x493563;
 const p=driftingBody(rig,1.122);
 const head=dancingHead(p,[0,.472,.084],.065);
 catFace(head,{coat:lavender,shade:lilac,fuzz:milk,iris:0xffaf43,glow:true,spread:.583});
 cap(head,[0,.443,-.04],1.038,enamel,true);
 crescent(frame(head,[0,.193,.476],[-.268,0,0]),[0,0,0],.081,milk,.823);
 const tail=joint(p,'mist tail',[0,-.082,0],(g,m)=>{
  g.rotation.z=.153*m.sway+.254*m.hello+.135*m.hit;
  g.rotation.y=.158*m.breath;
 });
 const path=[[0,.116,0],[-.049,-.217,.029],[.078,-.439,.023],[.294,-.492,.006],[.359,-.701,-.025],[.119,-.857,.077],[.146,-1.036,.152],[.245,-1.013,.18]];
 sweep(tail,path,[.298,.34,.233,.135,.117,.101,.047,.002],
  (u,v)=>tint(tint(lilac,pink,.37+.36*sin(TAU*u*2+v*12)),milk,v*.84),satin,1,21,36);
 crescent(tail,[-.094,-.286,.34],.092,milk,.697);
 // A short railway cape with a stitched double rail on its hem.
 const cloak=joint(p,'conductor cape',[0,.038,0],(g,m)=>{g.rotation.x=.216*m.atk+.069*m.breath-.098*m.hit});
 function fabric(u,v){
  const a=.278+u*(TAU-.556),r=.393+.413*v+.101*cos(8*a)*v*v;
  return V(r*sin(a),.118-.478*v+.068*sin(6*a)*v*v,(r*.84)*cos(a)-.133*v);
 }
 surface(cloak,72,15,false,fabric,(u,v)=>tint(enamel,0x765183,.463+.322*cos(TAU*u*8)));
 for(const v of [.663,.819,.991])line(cloak,Array.from({length:40},(_,i)=>fabric(i/39,v).toArray()),v>.9?.014:.008,gold,satin);
 for(let i=0;i<28;i++)line(cloak,[fabric(i/28,.632).toArray(),fabric(i/28,.835).toArray()],.007,0xffd78c);
 for(const s of signs){
  const arm=joint(p,'ticket paw '+s,[s*.258,-.051,.115],(g,m)=>{
   g.rotation.z=s<0?.223*m.wave+.22*m.atk-.121*m.wind+.321*m.lost:.14*m.sway+.297*m.atk;
   g.rotation.x=-.083*m.breath+.137*m.hit;
  });
  oval(arm,[s*.079,-.049,.087],[.141,.135,.128],lavender);
  const hand=s<0?[-.421,.086,.281]:[.041,-.159,.257];
  sweep(arm,[[0,0,0],[s*.139,-.078,.128],hand],[.112,.132,.1],lavender);
  if(s<0){
   const card=frame(arm,[-.558,.184,.316],[0,.139,.473]);
   pillow(card,[0,0,0],[.201,.109,.014],cream);
   for(const k of signs){
    line(card,[[-.183,k*.087,.018],[.183,k*.087,.018]],.006,bronze);
    line(card,[[k*.147,-.093,.018],[k*.147,.093,.018]],.006,bronze);
    for(let j=-1;j<=1;j++)dot(card,[k*.193,.056*j,.014],.014,0xa15f48);
   }
   crescent(card,[0,0,.026],.064,bronze,.35);
   sparkle(card,[.294,.084,0],.039);sparkle(card,[.246,.165,0],.033);
   paw(frame(arm,[-.446,.065,.379],[0,.01,.712]),[0,0,0],.108,lavender);
  }else paw(frame(arm,hand,[0,.01,2.791]),[0,0,0],.109,lavender);
 }
 bow(p,[0,.036,.463],.927,0xf27860);
 bell(frame(p,[0,-.031,.532]),.476);
 const mist=joint(p,'wisps',[0,0,0],(g,m)=>{g.rotation.z=.14*m.breath-.17*m.hit;g.rotation.y=.133*m.sway});
 for(const s of signs){
  const b=frame(mist,[s*.569,s*.284,-.237],[0,0,0],[s,1,1]);
  sweep(b,[[0,0,0],[.214,.012,0],[.323,.108,.015],[.214,.197,.049],[.164,.302,.063]], [.013,.051,.067,.04,.001],0xffdfed,satin);
 }
}
function bolt(p,c,r,turn,col=0xffce36){
 const b=frame(p,c,[0,0,turn],[r,r,r]);
 const a=[-.414,.003,.001],s=[.085,.143,.001],m=[-.03,.036,.004],
  n=[.014,-.043,.004],e=[-.061,-.11,.001],k=[.412,.125,.001];
 facet(b,a,s,m,col,-.69);facet(b,a,m,n,col,-.69);facet(b,m,n,k,col,-.69);facet(b,k,n,e,col,-.69);
}
function thunder(rig){
 const storm=0x554486,purple=0x392e65,light=0xaa8bcc,rose=0xcb306e;
 const p=driftingBody(rig,.779),head=dancingHead(p,[0,.321,.131],.085);
 oval(p,[0,-.051,0],[.784,.539,.533],purple,soft,null,22,14);
 for(let i=0;i<10;i++){
  const a=TAU*i/10,x=(.579+.024*cos(3*a))*sin(a),y=(.441-.037*sin(5.4*a))*cos(a);
  const fluffy=frame(p,[x,y-.061,0],[0,0,-a]);
  oval(fluffy,[0,0,0],[.31,.273,.437],(u,v)=>tint(storm,light,.132+.611*v+.059*cos(u*TAU)),soft,null,16,12);
  if(i>2&&i<9){
   const tuft=frame(fluffy,[0,.036,.397],[-.029,0,a+.148]);
   sweep(tuft,[[.083,-.098,-.059],[-.043,-.084,.027],[-.112,.007,.045],[-.054,.091,.046],[.041,.066,.084],[.016,.017,.09]],
    [.002,.104,.106,.084,.059,.035,.002],(u,v)=>tint(0x917aca,0xe7bcd9,.88*v),soft,.764,12,15);
   oval(fluffy,[.124,.158,.178],[.177,.164,.211],0x9079bc);
  }
 }
 oval(head,[0,0,0],[.603,.455,.476],(u,v)=>tint(purple,0x70519f,.292+.653*v),soft,null,25,16);
 tuftedEars(head,0x372c5b,0xe76c97,cream,{spread:.371});
 eyes(head,[.231,.017,.444],[.106,.123,.045],{iris:0xff4c9d,turn:.317,gem:true,slant:.126});
 nose(head,[0,-.052,.473],.031);
 mouth(head,[0,-.126,.481],.104,.133,{fang:true,pitch:.369});
 const fringe=joint(head,'storm crest',[0,.323,.341],(g,m)=>{g.rotation.z=.06*m.sway+.085*m.launch});
 for(const k of [-1,0,1]){
  const a=frame(fringe,[.267*k,.141-.105*k*k,-.071*k*k],[0,.24*k,k*.516]);
  oval(a,[0,0,0],[.204,.163,.156],0xa48cd7);
  sweep(a,[[.111,-.074,.022],[-.042,-.081,.095],[-.116,.014,.126],[-.049,.093,.118],[.048,.074,.136],[.035,.017,.179]],
   [.002,.088,.093,.071,.053,.031,.002],(u,v)=>tint(0x9d87cf,0xffdfd4,v),soft,.827,11,16);
 }
 for(const s of signs){
  const cheek=frame(head,[s*.434,-.11,.337],[0,s*.53,0],[s,1,1]);
  for(let k=0;k<3;k++)line(cheek,[[-.148+.031*k,-.021,.046-.007*k],[-.128+.031*k,.027,.049-.007*k]],.006,0xff789d,flat);
  bolt(cheek,[.115,.064,.023],.523,.23);
  bolt(cheek,[.158,-.006,.023],.371,.328);
  const arm=joint(p,'cloud mitten '+s,[s*.391,.003,.332],(g,m)=>{
   g.rotation.set(-.154+.083*m.sway+.27*m.atk-.3*m.wind,s*.351,s*(.223+.192*m.wave+.216*m.hello+.17*m.hit));
   g.position.y+=s*.059*m.sway+.108*m.atk-.098*m.lost;
  });
  oval(arm,[s*.078,0,.102],[.193,.181,.19],light);
  paw(arm,[s*.07,.026,.174],.156,cream,true);
 }
 bow(p,[0,-.166,.546],1.102,gold,bronze);
 for(let i=0;i<6;i++){
  const a=i*TAU/6;
  dot(p,[.105*sin(a),-.162+.105*cos(a),.634],.067,rose,candy);
 }
 dot(p,[0,-.162,.682],.078,0xee307c,candy);
 const pennant=joint(p,'thunder flags',[-.432,.103,-.217],(g,m)=>{g.rotation.z=.273+.097*m.sway-.209*m.hit});
 for(const k of [0,1]){
  const b=frame(pennant,[-.174*k,-.264*k,0],[0,0,k*.163]);
  line(b,[[0,.091,0],[0,.876,0]],.017,bronze);
  dot(b,[0,.894,0],.044,gold,metal);
  function silk(u,v){return V(-u*.484,.817-.194*v+.05*sin(7*u),.063*sin(6*u))}
  surface(b,16,4,false,silk,k?cream:rose);
  for(const j of [0,1])line(b,Array.from({length:12},(_,i)=>silk(i/11,j).toArray()),.009,gold);
  if(k)bolt(b,[-.189,.764,.076],.291,.956,0xee7a16);
  else curl(b,[-.173,.744,.076],.102,-.898,cream);
 }
}
function kumihimo(p,c,r,cord,col=0xce382b,rot=[PI/2,0,0]){
 const a=frame(p,c,rot);
 for(const s of signs){
  const path=[];
  for(let i=0;i<=100;i++){
   const u=i/100*TAU,x=cord*.47*s*cos(12*u);
   path.push([(r[0]+x)*sin(u),(r[1]+x)*cos(u),cord*.47*s*sin(12*u)]);
  }
  sweep(a,path,cord*.61,s===1?col:cream,satin,1,6,107);
 }
}
function kitsuneTail(p,pair,fur,branch=0){
 const tail=joint(p,'brush tail '+branch,[.124,.269,-.274],(g,m)=>{
  g.rotation.set(.069*m.sway+.072*m.atk,.086*m.breath-.33*m.wind+.133*m.atk,branch*(-.12+.078*m.sway)+.115*m.sway+.12*m.hello-.136*m.hit-.131*m.lost);
 });
 const path=pair?(branch>0?
  [[0,0,0],[.362,-.032,-.073],[.741,.159,-.184],[.928,.41,-.191],[1.144,.588,-.121],[1.339,.537,-.054]]:
  [[0,0,0],[.339,.266,-.149],[.608,.611,-.29],[.672,.981,-.318],[.774,1.245,-.271],[1.024,1.159,-.181]]):
  [[0,0,0],[.306,.026,-.226],[.658,.262,-.367],[.747,.661,-.393],[.692,.951,-.389],[.801,1.226,-.348],[1.036,1.298,-.266]];
 const tip=pair?.653:.625;
 sweep(tail,path,pair?[.092,.139,.203,.248,.251,.249,.206,.132,.062,.002]:[.114,.183,.243,.316,.341,.301,.289,.254,.178,.091,.004],
  (u,v)=>tint(tint(fur,0xf68038,.214*v),cream,(v-tip)*49+1.941*sin(TAU*u*5)),soft,1,25,42);
 if(pair){
  const k=branch>0?2:3;
  const c=path[k];
  flower(tail,[c[0],c[1],c[2]+.242],.085,cream);
  const t=path[5];
  const plaque=joint(tail,'ema '+branch,[t[0]-.114,t[1]+.018,t[2]],(g,m)=>{
   g.rotation.z=.116*m.breath+branch*.117+.269*m.atk+.186*m.hit;
  });
  ring(plaque,[0,-.087,0],.035,.091,.013,0xbe2d23,satin,[0,.341,0]);
  pillow(plaque,[0,-.213,.008],[.178,.102,.024],gold,satin);
  pillow(plaque,[0,-.214,.027],[.163,.087,.012],0xffd873);
  sparkle(plaque,[0,-.212,.049],.051,0xe58033);
 }else{
  for(const i of [0,1]){
   sweep(tail,[[.572,.315+i*.14,-.179],[.673,.361+i*.138,-.091],[.815,.404+i*.131,-.057],[.909,.497+i*.131,-.129]],
    [.002,.033,.046,.003],i?cream:0xfba265,soft,.51,9,14);
  }
 }
}
function fieldFox(rig){
 const fur=0xd86234,teal=0x278574,cocoa=0x923e26;
 const p=bouncingBody(rig),head=dancingHead(p,[0,.987,.316],-.092);
 oval(p,[0,.392,-.061],[.396,.422,.63],fur,soft,[-.299,0,0],22,14);
 oval(p,[0,.283,.038],[.358,.329,.557],cream,soft,[-.299,0,0]);
 catFace(head,{coat:fur,shade:cocoa,fuzz:cream,iris:0xe48934,fox:true,spread:.327});
 let grasp;
 for(const s of signs){
  const leg=joint(p,'fox hind leg '+s,[s*.224,.311,-.404],(g,m)=>{
   g.rotation.x=.029*m.breath+s*(.363*m.hop+.474*m.atk-.134*m.wind);
  });
  oval(leg,[0,-.016,0],[.187,.228,.178],fur);
  sweep(leg,[[0,0,0],[s*.089,-.188,-.067],[s*.117,-.364,-.154]],[.173,.123,.09],cream);
  paw(frame(leg,[s*.127,-.382,-.098],[PI*.5,s*.178,0]),[0,0,0],.126,cocoa);
  const fore=joint(p,'fox foreleg '+s,[s*.213,.521,.266],(g,m)=>{
   g.rotation.x=.069*m.sway+.276*m.hop*s-.177*m.atk;
   g.position.y+=.092*m.atk-.053*m.lost;
  });
  if(s>0)grasp=fore.node;
  const at=s>0?[.058,-.254,.442]:[-.115,-.517,.284];
  sweep(fore,[[0,0,0],[s*.093,-.171,.074],at],[.166,.129,.095],(u,v)=>v<.273?fur:cream);
  paw(frame(fore,at,[.483,s*.073,s*2.887]),[0,0,.056],.137,cocoa);
 }
 for(let k=-2;k<=2;k++){
  const lock=frame(p,[0,.546,.373],[0,0,.431*k]);
  sweep(lock,[[0,.051,-.062],[0,-.108,.119],[0,-.302,.124]],[.134,.128,.004],cream);
 }
 kitsuneTail(p,false,fur);
 const pin=joint(head,'plum knot',[-.512,.144,.138],(g,m)=>{g.rotation.z=-.28+.148*m.sway+.191*m.launch});
 flower(pin,[0,0,0],.129,0xb3432d);
 line(pin,[[0,-.054,0],[-.012,-.163,.019]],.021,teal);
 tassel(pin,[-.012,-.154,.018],1.169,teal);
 const followPaw=g=>g.position.set(.038,-.277,.497).applyQuaternion(grasp.quaternion).add(grasp.position);
 const rope=joint(p,'green lariat',[.224,.276,.759],(g,m)=>{
  followPaw(g);
  g.rotation.y=.092*m.sway+.31*m.wind-.417*m.atk;
  g.rotation.z=.077*m.breath-.362*m.atk+.239*m.hit;
  g.rotation.x=.183*m.hop+.292*m.atk;
 });
 p.rig.fit=()=>followPaw(rope.node);
 const path=[[0,0,0],[.178,.172,.005],[.384,.179,.016],[.379,-.048,.051],[.031,-.248,.087],[-.343,-.277,.022],[-.562,-.185,-.027],[-.576,-.31,-.096],[-.343,-.417,-.109],[.17,-.421,-.251],[.437,-.384,-.182],[.29,-.247,.074],[.072,-.222,.131],[-.124,-.334,.057],[-.097,-.443,.009],[.314,-.436,.011],[.474,-.294,.063],[.193,-.125,.13],[.078,-.018,.016]];
 sweep(rope,path,.021,(u,v)=>tint(0x175f52,teal,.667+.262*sin(u*TAU*3+v*TAU*29)),satin,1,9,145);
 tassel(frame(rope,[-.562,-.268,-.049],[0,0,-.956]),[0,0,0],.79,teal);
}
function haori(p,cloth,trim,accent){
 oval(p,[0,.743,0],[.49,.134,.45],cloth);
 // Sewn collar paths rise over the shoulders and cross on the chest.
 const wrap=(u,v,r=0)=>{
  const a=(u-.5)*TAU,k=.486+.098*(1-v)**3+.029*cos(6*a)*(1-v)-.029*sin(v*PI)+r;
  return V(k*sin(a),.087+v*.689-.042*cos(a*3)*(1-v),k*.918*cos(a));
 };
 surface(p,48,15,true,(u,v)=>wrap(u,v),cloth);
 for(const v of [.018,.958])line(p,Array.from({length:34},(_,i)=>wrap(i/33,v,.008).toArray()),.018,trim);
 for(const s of signs){
  for(const k of [0,1,2]){
   const a=.164+k*.046;
   line(p,Array.from({length:12},(_,i)=>wrap(.5+s*.134+a*.14*cos(i*PI/11),.031+.169*sin(i*PI/11)*a/.183,.006).toArray()),.007,cream);
  }
  const points=[[s*.288,.773,.257],[s*.172,.682,.433],[0,.56,.458],[-s*.178,.403,.436]];
  sweep(p,points,[.086,.064,.06,.052],accent,satin,.47);
  line(p,points.map(([x,y,z])=>[x+.056*s,y,z+.016]),.008,trim);
 }
}
function inari(rig){
 const red=0xe2391e,teal=0x166559;
 const p=bouncingBody(rig),head=dancingHead(p,[0,1.16,.066],.086);
 head.node.scale.x=1.053;
 oval(p,[0,.385,0],[.441,.507,.387],red);
 catFace(head,{coat:red,shade:0xb72a16,iris:0xff8c1e,fox:true,fuzz:cream,spread:.313});
 flower(head,[0,.209,.471],.074,0xffcf63);
 kumihimo(head,[0,.338,-.047],[.533,.423],.044,red,[1.519,0,0]);
 const knot=joint(head,'Inari bells',[.523,.241,.161],(g,m)=>{g.rotation.z=.07+.197*m.sway-.225*m.hit+.231*m.atk});
 bow(knot,[0,.066,0],.592,red,cream);
 for(const s of signs){
  bell(frame(knot,[s*.063,-.013+s*.028,.073]),.428);
  kitsuneTail(p,true,red,s);
  const leg=joint(p,'fox step '+s,[s*.217,.122,0],(g,m)=>{
   g.rotation.x=.079*m.breath+s*(.327*m.hop+.531*m.atk+.142*m.hit);
   g.position.y+=.077*max(0,-s*m.sway);
  });
  sweep(leg,[[0,0,0],[s*.055,-.113,0],[s*.114,-.187,.034]],[.127,.12,.094],red);
  paw(frame(leg,[s*.13,-.201,.074],[PI/2-.18,s*.283,0]),[0,0,0],.143,red);
 }
 haori(p,teal,cream,0x277364);
 kumihimo(p,[0,.413,0],[.497,.454],.038,red);
 bow(p,[.286,.399,.404],.675,red,cream);
 for(const s of signs){
  tassel(p,[.278+.047*s,.298,.437],.745,cream);
  flower(p,[s*.192,.227,.454],.078,cream);
  const arm=joint(p,'shrine sleeve '+s,[s*.336,.624,.127],(g,m)=>{
   g.rotation.z=s<0?.126*m.sway-.355*m.wave-.583*m.wind+.535*m.atk+.213*m.lost:.139*m.sway+.133*m.hit-.174*m.hello;
  });
  const b=frame(arm,[0,0,0],[0,0,0],[s,1,1]);
  const hand=s<0?[.239,.066,.367]:[-.134,.172,.396];
  const elbow=[.164,-.063,.165];
  sweep(b,[[0,0,0],elbow,hand],v=>.159+.047*v,teal);
  const cuff=frame(b,hand,[-.587,s<0?.308:-.752,.032]);
  oval(cuff,[0,0,0],[.207,.206,.023],cream);
  ring(cuff,[0,0,.014],.193,.192,.014,cream,soft);
  paw(frame(cuff,[0,0,.109],[-.11,.086,-.291]),[0,0,0],.122,red);
  if(s<0)key(cuff,[.01,.088,.175],1.138,-.284);
 }
}
function envelope(p,c,turn){
 const a=frame(p,c,[0,-.074,turn]);
 pillow(a,[0,0,0],[.207,.135,.019],milk);
 for(const s of signs){
  line(a,[[s*.194,-.121,.017],[0,.023,.026]],.006,0xe8b672);
  line(a,[[s*.194,.121,.017],[0,-.014,.026]],.006,0xc38150);
 }
 flower(a,[0,-.002,.031],.056,0xee6343);
}
function postmaster(rig){
 const fluff=0xfff1de,navy=0x413864,red=0xe95f3d;
 const p=bouncingBody(rig),head=dancingHead(p,[0,1.225,.073],.068);
 oval(p,[0,.438,0],[.517,.577,.434],fluff);
 oval(p,[0,.452,-.123],[.571,.524,.454],navy);
 oval(p,[0,.361,.054],[.498,.502,.421],fluff);
 dot(p,[0,.071,-.497],.186,fluff);
 for(const s of signs){
  const foot=joint(p,'rabbit hop '+s,[s*.258,.083,s>0?.186:-.029],(g,m)=>{
   g.position.y+=s>0?.019+.08*m.sway+.138*m.atk:.013;
   g.rotation.x=s>0?-.811-.29*m.sway-.261*m.hop:.113+.337*m.hop;
   g.rotation.z=s*(.322+.172*m.hop-.122*m.hit);
  });
  oval(foot,[0,0,0],[.221,.223,.246],fluff);
  const b=frame(foot,[s*.103,-.219,.192],[s>0?.978:1.516,s*.177,0],[1,1.221,1]);
  paw(b,[0,0,0],.171,fluff,true);
 }
 // Two scarf ends bend in opposite directions as the rabbit leaps.
 for(const s of signs){
  const silk=joint(p,'ribbon '+s,[-.24,.667,-.294],(g,m)=>{
   g.rotation.x=.174*m.sway+.137*m.hit;
   g.rotation.z=.119*m.breath+.293*m.atk-.203*m.wind;
  });
  const b=frame(silk,[0,s*.057,0],[0,-.031,s*.204]);
  const points=[[0,0,0],[-.328,-.041,.017],[-.654,.106,-.037],[-.858,.227,-.018],[-1.085,.11,.033]];
  sweep(b,points,[.096,.078,.098,.142,.086],red,satin,.263,10,22);
  for(const k of signs)line(b,points.map(([x,y,z],i)=>[x,y+k*[.086,.062,.08,.109,.057][i],z+.018]),.009,0xffc463);
  curl(b,[-.838,.183,.027],.077,.587,0xffbd66);
  const lapel=p;
  const collar=[[s*.337,.876,.174],[s*.291,.791,.339],[s*.084,.668,.467],[-s*.189,.495,.474],[-s*.476,.331,.17]];
  sweep(lapel,collar,[.101,.107,.104,.102,.093],red,satin,.307);
  for(const k of signs)line(lapel,collar.map(([x,y,z])=>[x,y+k*.081,z+.011]),.008,0xffc466);
 }
 bow(p,[.084,.569,.511],.972,red);
 for(const s of signs)tassel(p,[.081+s*.089,.426,.562],.841);
 const bag=frame(p,[-.427,.246,.244],[.069,-.297,-.194]);
 line(p,[[.273,.836,.225],[.068,.622,.446],[-.274,.432,.44],[-.498,.276,.289]],.037,0x814330);
 for(let i=0;i<7;i++){
  const r=.121+.009*i;
  ring(bag,[0,-.094+i*.038,0],r,r*.742,.024,i%2?0xe89b40:0xffc66e,satin,[PI/2,0,0]);
 }
 oval(bag,[0,.125,0],[.148,.016,.104],0x72381f);
 for(const s of signs)for(let i=-1;i<=1;i++)line(bag,[[s*.064*i,-.098,s*.088],[s*.089*i,.119,s*.11]],.009,0xde8f41);
 bow(bag,[0,.052,.136],.412,red);
 for(const s of signs){
  const arm=joint(p,'dispatch '+s,[s*.353,.726,.023],(g,m)=>{
   g.rotation.z=s*(.073*m.sway-.178*m.lost+.22*m.hello)+m.wave*.251-.126*m.hit;
   g.rotation.y=s*(-.137*m.atk+.096*m.wind);
  });
  const a=frame(arm,[0,0,0],[0,0,0],[s,1,1]);
  const high=s<0;
  const y=high?.145:.031;
  sweep(a,[[0,0,0],[.137,-.007,.097],[.311,y,.164]],[.173,.21,.242],fluff);
  const opening=frame(a,[.307,y,.164],[0,1.144,high?.564:.149,'ZXY']);
  oval(opening,[0,0,0],[.236,.236,.021],navy);
  ring(opening,[0,0,.002],.231,.231,.014,gold);
  sweep(a,[[.276,y,.14],[.408,y+.087,.201],[.507,y+.211,.274]], [.138,.107,.103],fluff);
  paw(frame(a,[.503,y+.209,.264],[.13,-.29,-.361]),[0,0,0],.113,fluff);
  envelope(a,[.603,y+.345,.244],-.167);
 }
 oval(head,[0,0,0],[.523,.456,.458],fluff,soft,null,28,19);
 for(const s of signs){
  oval(head,[s*.198,-.129,.176],[.331,.278,.295],fluff);
  for(let i=0;i<12;i++){
   const a=.214+i*.12;
   const x=.197+.316*cos(a),y=-.118-.277*sin(a);
   sweep(head,[[s*x*.891,y+.037,.194],[s*x,y,.215],[s*(x+.021+.021*sin(7*i)),y-.046,.183]],[.033,.027,.001],fluff,soft,.742,6,5);
  }
  oval(head,[s*.31,-.102,.46],[.07,.03,.015],0xffaaa4,-.646,[0,s*.364,.23]);
  const ear=joint(head,'hare ear '+s,[s*.225,.295,-.156],(g,m)=>{
   g.rotation.set(-.151+.114*m.breath+.254*m.atk+.179*m.hop-.17*m.hit,
    s*.175,-s*(.41+.052*m.breath+.18*m.hop+.18*m.atk+.412*m.lost)+m.wave*.146);
  });
  const path=[[0,0,0],[0,.33,0],[0,.623,-.023],[s*.018,.862,-.112]];
  sweep(ear,path,v=>(.087*(1-v)+.117*sqrt(max(0,sin(PI*v)))),fluff,soft,.559,16,16);
  sweep(ear,[[0,.119,.064],[0,.314,.102],[0,.554,.069],[0,.762,-.004]],v=>.1*pow(max(0,sin(PI*v)),.672),navy,satin,.216,14,16);
 }
 eyes(head,[.206,.032,.431],[.073,.083,.035],{iris:0xe08044,turn:.284});
 nose(head,[0,-.047,.466],.037);
 mouth(head,[0,-.106,.471],.083,.144,{pitch:.364});
 whiskers(head,.509,0xc6744a);
 cap(head,[0,.344,-.025],1.176,navy,true);
 for(let k=-1;k<2;k++){
  sweep(head,[[k*.057,.269,.374],[k*.059-.027,.217,.404],[k*.065-.046,.176,.428]],[.054,.053,.003],fluff);
 }
}
// Folded, gold-edged fins. The ribs and the scalloped edge use the same
// parameterisation as the fabric, so there are no floating lines.
function fin(p,n=1){
 const indigo=0x38396c;
 const shape=(u,v)=>{
  const x=.097*u+.694*v+(.051*cos(PI*u*3)+.068*(u-.5))*v*v;
  const y=(u-.5)*(.116+.413*sin(v*2.735))+.189*v*v+.054*sin(3*PI*u)*v**3;
  const z=.06*sin(PI*v)+.038*cos(PI*u*3)*sin(v*2.924)-.039*v*v;
  return V(x,y,z);
 };
 surface(p,14,16,false,shape,(u,v)=>tint(indigo,cream,clamp(5*(v-.755)+.32*cos(u*10*TAU))));
 for(const u of [0,.423,1]){
  const path=Array.from({length:10},(_,i)=>shape(u,i/9).toArray());
  sweep(p,path,[.016,.014,.01],gold,metal,1,6,17);
 }
 line(p,Array.from({length:19},(_,i)=>shape(i/18,1).toArray()),.011,gold,metal);
 if(n>1){
  line(p,Array.from({length:12},(_,j)=>shape(.423+.577*j/11,.392+.371*j/11).toArray()),.011,gold,metal);
  line(p,Array.from({length:11},(_,j)=>shape(.423-.423*j/10,.588+.226*j/10).toArray()),.01,gold,metal);
 }
}
function lantern(p){
 const a=joint(p,'paper lantern',[-.563,-.161,.453],(g,m)=>{
  g.rotation.z=.168*m.sway-.32*m.atk+.316*m.hit+.18*m.lost;
  g.rotation.x=-.049+.146*m.breath;
 });
 line(a,[[0,0,0],[0,-.103,0]],.009,bronze,satin);
 const suspension=frame(a,[0,-.104,0]);
 ring(suspension,[0,-.048,0],.042,.059,.011,bronze);
 oval(suspension,[0,-.214,0],[.116,.135,.116],(u,v)=>tint(0xffac32,milk,sin(v*PI)),satin);
 for(let j=-3;j<=3;j++){
  const d=.118*sqrt(1-(j*.223)**2);
  ring(suspension,[0,-.214+j*.03,0],d,d,.0041,0xdc872e,satin,[PI/2,0,0]);
 }
 for(const s of signs)oval(suspension,[0,-.214+s*.118,0],[.078,.027,.078],0x8f4029,satin);
 tassel(suspension,[0,-.374,0],.701,0xc43f24);
}
function carp(rig){
 const blue=0x303565,green=0x477d87,orange=0xd45329;
 const p=driftingBody(rig,.731);
 const spine=new T.CatmullRomCurve3([[-.316,.089,.329],[-.138,.059,.144],[.157,.026,-.167],[.444,.068,-.388],[.634,.108,-.448]].map(a=>V(...a)));
 function scales(angle,v,k=0){
  const c=spine.getPoint(v),d=spine.getTangent(v);
  const normal=d.clone().cross(V(0,1)).normalize(),up=normal.clone().cross(d);
  const w=.376-.301*v**1.52+.054*sin(v*PI);
  return c.addScaledVector(normal,sin(angle)*(w+k)).addScaledVector(up,cos(angle)*(w*1.026+k));
 }
 surface(p,40,34,true,(u,v)=>scales(u*TAU,v),
  (u,v)=>tint(tint(blue,green,v*.34),cream,clamp(-cos(TAU*u)*5-3.6)),satin);
 for(const s of signs){
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
   const row=.099+i*.14;
   surface(p,9,1,false,(t,v)=>{
    const angle=(.443+j*.429+(i%2)*.209+(t-.5)*.437)*s;
    return scales(angle,row+.075*sqrt(max(0,1-(2*t-1)**2))+(v-.5)*.016,.006);
   },0xe3b36a,satin);
  }
  const side=joint(p,'pectoral fin '+s,[-.174+s*.223,-.096,.13+s*.259],(g,m)=>{
   g.rotation.set(.623+.249*m.sway+.516*m.atk,.403*s-.137*m.sway,-s*(.56+.159*m.breath+.381*m.hit));
  });
  fin(frame(side,[0,0,0],[0,0,0],[s*.717,.85,.826]),2);
  const pelvic=joint(p,'pelvic fin '+s,[.209+s*.126,-.176,-.193+s*.122],(g,m)=>{
   g.rotation.set(.11*m.sway,.49*s,-.933-.183*m.sway+.18*m.hit);
  });
  fin(frame(pelvic,[0,0,0],[0,0,0],[.428,.588,.672]));
 }
 const dorsal=joint(p,'dorsal fin',[-.198,.394,.181],(g,m)=>{g.rotation.set(.137*m.sway,.775,.324+.093*m.breath)});
 fin(frame(dorsal,[0,0,0],[0,0,0],[.88,1.103,.714]),2);
 const tail=joint(p,'caudal fan',[.553,.115,-.432],(g,m)=>{
  g.rotation.set(.222*m.sway+.132*m.atk,.179+.381*m.sway+.37*m.wind-.261*m.atk,.101*m.breath-.208*m.hit+.125*m.hello);
 });
 oval(tail,[0,0,0],[.151,.156,.096],blue,satin);
 for(const s of signs){
  const b=frame(tail,[0,0,0],[0,.111,s>0?1.115:-.56],[s>0?1.108:.868,s*1.204,.945]);
  fin(b,2);
 }
 const head=joint(p,'carp head',[-.335,.095,.319],(g,m)=>{
  g.rotation.set(-.029+.059*m.breath+.144*m.atk+.322*m.lost,-.144+.111*m.sway,.117*m.hello+.182*m.hit);
 });
 const r=[.449,.414,.439];
 oval(head,[0,0,0],r,blue,satin,null,28,17);
 oval(head,[0,-.164,.082],[.437,.281,.381],cream,soft,null,24,15);
 for(const s of signs){
  patch(head,r,[s*.206,.088],[.147,.109],s*.421,cream,.019);
  patch(head,r,[s*.289,-.026],[.121,.061],s*.04,orange,.043);
  patch(head,r,[s*.107,.214],[.072,.029],s*.714,0xffb95b,.018);
  oval(head,[s*.159,-.139,.379],[.229,.156,.112],cream);
  const cheek=frame(head,[s*.446,.044,.047],[0,s*1.32,.226]);
  pillow(cheek,[0,0,0],[.114,.094,.022],orange);
  flower(cheek,[0,0,.03],.057,cream);
  const b=frame(head,[0,0,0],[0,0,0],[s,1,1]);
  line(b,[[.079,-.095,.499],[.219,-.113,.476],[.39,-.08,.421],[.542,-.111,.43],[.563,-.161,.453]],
   [.014,.016,.015,.012,.007],bronze,satin);
 }
 eyes(head,[.214,.064,.398],[.097,.101,.043],{iris:0xe89545,turn:.368,slant:.215,gem:true});
 oval(head,[0,.286,.323],[.064,.044,.022],cream,soft,[-.57,0,0]);
 mouth(head,[0,-.124,.514],.111,.117,{pitch:.177});
 const tongue=joint(head,'tongue',[0,-.161,.532],(g,m)=>{g.rotation.x=-.269-.144*m.sway;g.scale.y=.91+.276*m.hello+.138*m.atk-.841*m.lost});
 oval(tongue,[0,-.058,.003],[.069,.086,.036],0xfc847c,satin);
 line(tongue,[[0,-.026,.039],[0,-.074,.04]],.004,0xdc565e);
 oval(head,[0,-.088,.462],[.122,.048,.064],0xffeba9);
 for(const s of signs)dot(head,[s*.046,-.078,.521],.009,0xa45733);
 lantern(head);
}
function membrane(p){
 const tip=V(.374,.409,-.067),leading=V(.976,.461,-.226);
 const starts=[V(0,0,0),V(.081,-.206,-.116),V(.427,-.127,-.217),V(.734,.105,-.224),leading];
 for(let i=0;i<4;i++){
  function shape(u,v){
   const k=starts[i].clone().lerp(starts[i+1],u);
   k.y+=sin(PI*u)*[.023,.096,.118,.119][i];
   k.z+=sin(PI*u)*.048;
   const t=tip.clone().lerp(k,v);
   t.y+=sin(PI*v)*(.032+(i===3?.043*u:0));
   t.z-=sin(PI*v)*.067;
   return t;
  }
  surface(p,10,10,false,shape,(u,v)=>tint(0x1c6655,0x7faa64,.378*v+.195*sin(PI*u)),satin);
  line(p,Array.from({length:10},(_,j)=>shape(j/9,1).toArray()),.01,0xd9933c);
  const path=Array.from({length:8},(_,j)=>shape(0,j/7).toArray());
  sweep(p,path,i===0?[.051,.047,.044]:[.031,.021,.01],0xffc857,satin,1,7,13);
 }
 sweep(p,[tip.toArray(),[.578,.506,-.15],[.791,.502,-.181],leading.toArray()],[.042,.036,.027,.002],0xffc351,satin);
 dot(p,tip.toArray(),.064,0xf9b63b,satin);
 sweep(p,[tip.toArray(),[.322,.514,-.081]],[.042,.002],cream);
}
function leafScale(p,at,rot,size,color){
 const b=frame(p,at,rot,[size,size,size]);
 sweep(b,[[0,0,0],[.014,.166,.054],[0,.315,.024]],v=>.097*pow(max(0,sin(PI*v)),.733),color,satin,.582,10,10);
 line(b,[[0,.032,.037],[.009,.148,.113],[.003,.264,.065]],[.002,.009,.002],tint(color,milk,.44),satin);
}
function dragon(rig){
 const honey=0xffc755,amber=0xc68133,jade=0x277453,sage=0x669749,fuzz=0xffe9b8;
 const p=bouncingBody(rig),head=dancingHead(p,[0,1.171,.152],-.037);
 function torso(u,v,offset=0){
  const a=u*TAU;
  let y,r,z;
  if(v<.406){
   const b=v/.406*PI*.5;
   r=.412*max(.001,sin(b));
   y=.383-.462*cos(b);
   z=-.104+.032*sin(b);
  }else{
   const t=(v-.406)/.594;
   r=.235+.177*(1+cos(t*PI))*.5;
   y=.383+.708*t;
   z=-.072+.196*t;
  }
  return V((r+offset)*sin(a),y,z+(r*1.196+offset)*cos(a));
 }
 surface(p,34,30,true,(u,v)=>torso(u,v),(u,v)=>tint(0xdf8c29,honey,.242+.732*v),satin);
 const plate=(u,v,offset=.007)=>{
  const w=.151-.039*v;
  return torso((u*2-1)*w,.046+v*.873-.041*sin(PI*u)*sin(PI*v),offset);
 };
 surface(p,19,29,false,(u,v)=>plate(u,v),(u,v)=>tint(0xffcb78,fuzz,.82-.26*cos(v*12*PI)));
 for(let i=1;i<=5;i++){
  line(p,Array.from({length:13},(_,j)=>plate(j/12,i/6,.011).toArray()),[.003,.005,.002],0xe4a759);
 }
 const tail=joint(p,'curled tail',[.151,.252,-.247],(g,m)=>{
  g.rotation.set(.086*m.breath,.148*m.sway-.214*m.wind+.246*m.atk,.091*m.breath+.17*m.hit);
 });
 sweep(tail,[[0,0,0],[.209,.12,-.224],[.531,.204,-.273],[.794,.117,-.27],[.81,-.087,-.232],[.671,-.137,-.17],[.621,-.031,-.098],[.687,.009,-.052]],
  [.191,.177,.153,.119,.088,.063,.043,.004],(u,v)=>tint(0xde8e37,honey,.431+.367*cos(TAU*u)),soft,1,16,42);
 for(let i=0;i<4;i++)leafScale(tail,[.123+.133*i,.126+.061*i,-.291],[-.704,.2,-.77-i*.13],.953-.123*i,i%2?sage:jade);
 for(const s of signs){
  const wing=joint(p,'dragon wing '+s,[s*.21,.628,-.143],(g,m)=>{
   const flap=.14*m.breath+.154*sin(m.t*6.38)*m.idle;
   g.rotation.y=s*(.178+flap+.521*m.wind-.371*m.atk+.661*m.lost);
   g.rotation.z=s*(.15*m.sway+.229*m.hello-.194*m.hit-.612*m.lost);
  });
  membrane(frame(wing,[0,0,0],[0,0,0],[s,1,1]));
  const rear=joint(p,'hind talon '+s,[s*.249,.208,-.198],(g,m)=>{
   g.rotation.x=s*.36*m.hop+.184*m.atk;
  });
  oval(rear,[s*.068,.013,0],[.195,.233,.209],honey);
  sweep(rear,[[s*.066,.015,0],[s*.154,-.136,-.057],[s*.185,-.325,.032]],[.139,.107,.081],honey);
  const front=joint(p,'fore talon '+s,[s*.28,.419,.187],(g,m)=>{
   g.rotation.x=.021+.061*s*m.sway+.227*s*m.hop-.142*m.wind-.476*m.atk+.042*m.hit;
   g.position.y+=.18*m.hello*max(0,-s)+.14*m.atk;
  });
  oval(front,[0,-.064,0],[.149,.152,.13],honey);
  sweep(front,[[0,0,0],[s*.096,-.201,.025],[s*.096,-.41,.184],[s*.089,-.531,.224]],[.142,.123,.108,.089],honey);
  for(const [parent,at]of [[rear,[s*.19,-.322,.047]],[front,[s*.091,-.529,.244]]]){
   const claw=frame(parent,at,[0,s*.164,0]);
   oval(claw,[0,0,.061],[.122,.083,.172],honey);
   for(let i=-1;i<=1;i++)sweep(claw,[[i*.06,.005,.153],[i*.081,-.019,.206],[i*.087,-.052,.258-.022*i*i]],[.038,.032,.002],0x814326,satin,.81,8,6);
  }
  for(let i=0;i<3;i++)leafScale(front,[s*.067,-.041-i*.066,.063+i*.057],[.099,s*.546,-s*(1.809+.351*i)],.74,i===1?jade:sage);
  for(let i=0;i<4;i++)leafScale(p,[s*.165,.852-i*.086,.064],[-.256,.238*s,-s*(2.186+.036*i)],.885,i%2?jade:sage);
 }
 const r=[.434,.361,.397];
 oval(head,[0,0,0],r,(u,v)=>tint(0xd99845,honey,.083+v*1.31),soft,null,28,17);
 oval(head,[0,-.106,.278],[.319,.231,.214],fuzz);
 oval(head,[0,-.207,.34],[.179,.129,.119],fuzz);
 oval(head,[0,-.024,.341],[.228,.143,.174],0xffdb82);
 for(const s of signs){
  const side=frame(head,[0,0,0],[0,0,0],[s,1,1]);
  const horn=joint(head,'antler '+s,[s*.219,.258,-.107],(g,m)=>{g.rotation.z=.031*m.sway});
  const b=frame(horn,[0,0,0],[0,0,0],[s,1,1]);
  sweep(b,[[0,0,0],[.093,.124,-.126],[.215,.214,-.227],[.337,.311,-.331],[.378,.437,-.391]],[.085,.066,.053,.036,.002],amber,satin);
  sweep(b,[[.138,.156,-.161],[.122,.278,-.249],[.067,.347,-.287]],[.051,.034,.002],amber,satin);
  sweep(b,[[.251,.233,-.254],[.385,.248,-.348],[.474,.292,-.392]],[.046,.031,.002],amber,satin);
  for(const k of [0,1,2])leafScale(side,[.218,.193-k*.116,-.059],[-.568,.544,-.788-k*.42],1.12,k%2?sage:jade);
  for(const k of [0,1,2]){
   const fin=frame(side,[.306,.021-k*.058,-.117],[.008,.648,-1.236-k*.378]);
   sweep(fin,[[0,0,0],[.012,.161,.069],[.03,.409-k*.039,.007]],v=>.14*pow(1-v,.73),honey,soft,.61,10,10);
  }
  locks(head,[s*.259,-.081,.097],s,fuzz,.756,.119);
  patch(head,r,[s*.284,.146],[.064,.022],s*.261,cream,.021);
  oval(side,[.322,-.069,.299],[.067,.028,.013],0xfe9a58,-.67,[0,.42,.193]);
  oval(side,[.098,.007,.495],[.019,.01,.008],0x994d26);
 }
 eyes(head,[.233,.043,.354],[.081,.073,.037],{turn:.437,smile:true,iris:0xe98a15,gem:true});
 mouth(head,[0,-.113,.508],.125,.158,{cat:false,fang:true,pitch:.517});
 for(let j=0;j<3;j++){
  const a=[[-.994,1.43,.107],[.91,1.473,-.061],[.916,.374,.341]][j];
  const wisp=joint(p,'will-o-wisp '+j,a,(g,m)=>{
   const phase=TAU*j/3;
   g.position.y+=.076*sin(m.t*3.196+phase)*m.idle+.093*m.atk;
   g.rotation.y=.258*m.breath+.214*m.hit;
   g.rotation.z=.154*sin(m.t*4+phase)*m.idle;
   g.scale.setScalar(.823+.108*m.breath+.174*m.atk-.616*m.lost);
  });
  const b=frame(wisp,[0,0,0],[0,0,0],[j===1?-1:1,1,1]);
  const path=[[0,-.115,0],[-.009,.015,0],[-.038,.137,.018],[-.05,.216,.021],[.033,.354,-.014]];
  sweep(b,path,[.001,.096,.128,.122,.104,.073,.036,.002],(u,v)=>tint(0x5dcf9d,0xffdf5c,v),-.55,1,14,24);
  sweep(b,[[-.061,.006,.119],[-.023,-.035,.133],[.038,.016,.124],[.002,.112,.098],[-.064,.173,.074]], [.002,.042,.061,.042,.002],0xffed8a,-.61);
  sparkle(b,[.041,.037,.153],.047,milk);
 }
}
const builders=[
 slime,raccoon,nekomata,rig=>raccoon(rig,'chef'),origami,
 rig=>raccoon(rig,'shop'),train,echo,thunder,fieldFox,
 rig=>raccoon(rig,'smith'),inari,postmaster,carp,dragon
];
const timings={hello:1.38,atk:.68,hit:.57,lose:.9};
// Pace, spring, recovery and head cant. A wheel rolls, a paper moth
// floats, a small slime rebounds. All keep their original cue lengths.
const temperament=[
 [1.16,1.15,.78,.16],[.92,.78,.34,.10],[1.06,.95,.48,.17],
 [.83,.64,.29,.08],[1.18,.81,.49,.18],[1.04,.84,.39,.14],
 [.82,.08,0,.045],[.95,.73,.6,.17],[.87,.61,.32,.09],
 [1.12,1.02,.48,.145],[.78,.53,.19,.09],[1.07,.78,.38,.155],
 [1.15,1.09,.58,.14],[.89,.58,.35,.12],[.74,.66,.21,.08]
];
const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
function create(fi){
 const root=new T.Group(),anchor=new T.Group(),stage=new T.Group(),model=new T.Group();
 root.name='guardian '+(fi+1);root.add(anchor);anchor.add(stage);stage.add(model);
 const rig={root:model,mat:varnish(),bones:[]};
 const [pace,spring,rebound,cant]=temperament[fi];
 builders[fi](rig);
 for(const b of rig.bones)bake(b);
 let s=1,time=0,elapsed=0,action='',disposed=false;
 const soles=[],matrix=new T.Matrix4();
 let transition=null,lastLift=0;
 // Keep the lowest paw or wheel on the floor. The parent can place the
 // character under any transform without affecting this local calculation.
 function ground(lift){
  if(!soles.length)return;
  let floor=Infinity;
  for(const {path,points} of soles){
   matrix.identity();
   for(const bone of path){bone.updateMatrix();matrix.multiply(bone.matrix)}
   const a=matrix.elements;
   for(let i=0;i<points.length;i+=3){
    const y=a[1]*points[i]+a[5]*points[i+1]+a[9]*points[i+2]+a[13];
    if(y<floor)floor=y;
   }
  }
  stage.position.y+=lift/s-floor;
 }
 function step(dt=0){
  if(disposed)return;
  const still=reduced.matches;
  if(!still&&!(action==='lose'&&elapsed>=timings.lose))time+=dt;
  elapsed+=dt;
  if(action&&action!=='lose'&&elapsed>=timings[action])action='';
  const t=still?0:time,a=action?(still?1:clamp(elapsed/timings[action])):0;
  const pulse=(from,to)=>sin(PI*clamp((a-from)/(to-from)))**2;
  const hello=action==='hello'?(still?.74:pulse(0,1)):0;
  const wind=action==='atk'?(still?0:pulse(0,.46)):0;
  const atk=action==='atk'?(still?.75:pulse(.26,.95)):0;
  const hit=action==='hit'?(still?.7:pulse(0,.89)):0;
  const lost=action==='lose'?(still?1:1-cos(clamp(a*1.24)*PI*.5)**3):0;
  const flight=(from,to)=>{const u=clamp((a-from)/(to-from));return 4*u*(1-u)};
  const hop=action==='hello'&&!still?spring*(flight(.135,.48)+rebound*flight(.58,.86)):0;
  const launch=hop+spring*(.79*atk+.29*hit);
  const landing=action==='hello'&&!still?spring*(.6*pulse(.45,.61)+rebound*.49*pulse(.835,1)):0;
  const crouch=wind+landing+(action==='hello'&&!still?spring*.57*pulse(0,.16):0);
  const breath=sin(t*2.76*pace)*(1-lost),sway=sin(t*2.53*pace)*(1-lost);
  const tilt=.048*(still?0:sway)+hello*cant*cos(3*PI*a)-.13*hit+.19*lost;
  const eyelid=clamp(1-Math.abs((t+1.25)%(3.35+fi*.083)-2.91)/.122);
  const blink=max(lost,hit,still?0:1-(1-eyelid)**2);
  const notice=clamp(hello*2+atk+wind*1.43);
  const look=still?0:(.075*sin(2.53*t*pace+.53)*min(1,t)-.098*notice)*(1-lost)*(1-blink);
  const m={t,breath,sway,hello,wind,atk,hit,lost,hop,launch,crouch,tilt,blink,notice,look,
   reel:action==='atk'&&!still?TAU*(1-cos(PI*a)):0,
   wave:still?0:hello*sin(a*PI*7),idle:still?0:1-lost};
  const height=1-.084*crouch-.096*lost;
  stage.scale.set(1+.04*crouch,height,1+.04*crouch);
  stage.rotation.set(.085*atk-.12*hit+.052*lost,wind*.17-atk*.115+.07*hello,-tilt*.5);
  stage.position.set((-.23*atk+.193*hit+.05*wind)/s,0,(.33*atk-.14*hit)/s);
  for(const b of rig.bones){
   if(!b.move)continue;
   const g=b.node;
   g.position.copy(b.home);g.rotation.copy(b.rot);g.scale.copy(b.scale);g.visible=true;
   b.move(g,m);
  }
  const hover=fi===4||fi===7||fi===8||fi===13;
  let lift=.157*m.launch+(hover?.074*m.idle*(1-cos(3.14*m.t)):0);
  if(transition){
   const progress=still?1:clamp(elapsed/.128);
   const back=1-progress*progress*(3-2*progress);
   lift=mix(lift,transition.lift,back);
   for(const {node,at,q,scale,visible} of transition.pose){
    node.position.lerp(at,back);
    node.quaternion.slerp(q,back);
    node.scale.lerp(scale,back);
    if(back>.5)node.visible=visible;
   }
   if(progress>=1)transition=null;
   else rig.fit?.();
  }
  lastLift=lift;
  ground(lift);
 }
 function act(name){
  if(disposed||!Object.hasOwn(timings,name))return;
  // A correct answer can interrupt a wave, and the final hit can turn
  // directly into a bow. Blend from the pose the player actually saw.
  if(!reduced.matches&&action){
   const nodes=[stage,...rig.bones.filter(b=>b.move).map(b=>b.node)];
   transition={lift:lastLift,pose:nodes.map(node=>({
    node,at:node.position.clone(),q:node.quaternion.clone(),scale:node.scale.clone(),visible:node.visible
   }))};
  }else transition=null;
  action=name;elapsed=0;step(0);
 }
 function dispose(){
  if(disposed)return;
  disposed=true;root.removeFromParent();
  root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
  rig.mat.dispose();rig.bones.length=soles.length=0;transition=rig.fit=null;model.clear();root.clear();
 }
 // Measure the first posed frame, after hats, tails and paws are in place.
 step(0);
 const box=new T.Box3().setFromObject(model,true),size=box.getSize(V());
 s=min(2/size.y,2.65/max(size.x,size.z),fi===13?1.037:Infinity);
 anchor.scale.setScalar(s);
 model.position.set(-(box.min.x+box.max.x)*.5,-box.min.y,-(box.min.z+box.max.z)*.5);
 root.updateMatrixWorld(true);
 model.traverseVisible(mesh=>{
  if(!mesh.isMesh)return;
  const data=mesh.geometry.attributes.position.array,a=mesh.matrixWorld.elements;
  const points=[];
  for(let i=0;i<data.length;i+=3){
   if(a[1]*data[i]+a[5]*data[i+1]+a[9]*data[i+2]+a[13]<.492)points.push(data[i],data[i+1],data[i+2]);
  }
  if(!points.length)return;
  const path=[];
  for(let node=mesh.parent;node!==anchor;node=node.parent)path.unshift(node);
  soles.push({path,points:new Float32Array(points)});
 });
 step(0);
 return {root,step,act,dispose};
}
// A companion can share the baked parts and shader while owning its motion.
function sculpture(build){
 const root=new T.Group(),rig={root,mat:varnish(),bones:[]};
 const animate=build(rig,{frame,joint,oval,sweep,line,ring,pillow,flower,surface,V});
 for(const b of rig.bones)bake(b);
 let disposed=false;
 return {root,...animate,dispose(){
  if(disposed)return;
  disposed=true;root.removeFromParent();
  root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
  rig.mat.dispose();rig.bones.length=0;root.clear();
 }};
}
window.Guardians={create,sculpture};
})(window.THREE);
