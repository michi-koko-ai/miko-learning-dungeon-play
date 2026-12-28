/* The painted panels borrow the postcard selected for this floor.
 * Doors, room bounds and collision cells stay entirely in World.
 * The three strips of cloth have separate, length-preserving folds. */
window.TravelGate=(()=>{
 'use strict';
 const dye=['#285950','#954027','#215c73','#834159','#37395b'];
 const stone=[0x445a54,0x624036,0x324e5e,0x653f50,0x33374b];
 const TAU=2*Math.PI;
 function curtainPrint(canvas,chapter){
  return canvas(384,208,g=>{
   g.fillStyle=dye[chapter];g.fillRect(0,0,384,208);
   g.strokeStyle='#fff0b864';g.lineWidth=1.3;
   for(let y=200;y>=123;y-=15)for(let x=(y%2)*18-36;x<=400;x+=36){
    for(const r of [18,13,8,3]){g.beginPath();g.arc(x,y,r,Math.PI,TAU);g.stroke()}
   }
   g.fillStyle='#ffe2a8';g.fillRect(0,190,384,4);g.fillRect(0,199,384,2);
   for(const cx of [64,192,320]){
    g.save();g.translate(cx,73);g.strokeStyle='#ffe5ad';g.lineWidth=4;
    g.beginPath();g.arc(0,0,45,0,TAU);g.stroke();g.fillStyle='#fff1cc';
    g.beginPath();g.ellipse(0,11,19,14,0,0,TAU);g.fill();
    for(const [x,y,a] of [[-24,-5,-.5],[-9,-19,-.23],[9,-19,.23],[24,-5,.5]]){
     g.beginPath();g.ellipse(x,y,6,9,a,0,TAU);g.fill()
    }
    g.restore();
    const shade=g.createLinearGradient(cx-64,0,cx+64,0);
    for(const [at,c] of [[0,'#15111d5e'],[.22,'#fff1cd1a'],[.57,'#11092216'],[.76,'#fffde61f'],[1,'#2c101633']])shade.addColorStop(at,c);
    g.fillStyle=shade;g.fillRect(cx-64,0,128,208)
   }
  })
 }
 function curtain(T,map,root,x,z,phase,animate){
  const mesh=new T.BufferGeometry(),idx=[],uv=[],cols=5,rows=9,panels=3;
  const count=(cols+1)*(rows+1)*panels,verts=new T.BufferAttribute(new Float32Array(count*3),3);
  for(let p=0,j=0;p<panels;p++)for(let i=0;i<=rows;i++)for(let k=0;k<=cols;k++,j++){
   uv.push((p+k/cols)/panels,1-i/rows);
   if(i<rows&&k<cols){const b=j+cols+1;idx.push(j,b,j+1,b,b+1,j+1)}
  }
  mesh.setIndex(idx);mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  verts.setUsage(T.DynamicDrawUsage);mesh.setAttribute('position',verts);
  const cloth=new T.Mesh(mesh,new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,alphaTest:.03}));
  cloth.name='noren';cloth.position.set(x,2.32,z+.06);root.add(cloth);
  const bend=[0,0,0],velocity=[0,0,0];
  // Integrate the vertical arc one segment at a time. The upper edge never
  // moves. Air wakes and contact propagate from the latch to the free hem.
  function deform(t){
   for(let p=0;p<panels;p++)for(let k=0;k<=cols;k++){
    const u=k/cols,at=.575*(p-1)+.554*(u-.5),ripple=.017*Math.sin(TAU*u+phase+p);
    let y=0,d=ripple;
    for(let i=0;i<=rows;i++){
     const v=i/rows;
     if(i){
      const a=.045+.075*Math.sin(t*1.7+p*.63+u*.31-1.9*v+phase)+
       .036*Math.sin(t*2.9+phase-u*3-v)+bend[p]*(.23+v*1.12);
      y-=.89/rows*Math.cos(a);d+=.89/rows*Math.sin(a)
     }
     const j=(p*(rows+1)+i)*(cols+1)+k;
     verts.setXYZ(j,at,y,d)
    }
   }
   verts.needsUpdate=true
  }
  deform(0);mesh.boundingSphere=new T.Sphere(new T.Vector3(0,-.38,0),1.46);
  let last=0;
  function tick(t,cats){
   if(!animate)return;
   const dt=Math.min(.05,Math.max(0,t-last));last=t;
   if(!dt||cats.every(c=>Math.abs(c.x-x)>12||Math.abs(c.z-z)>17))return;
   for(let p=0;p<panels;p++){
    let target=0;
    for(const c of cats){
     const dx=Math.abs(x+(p-1)*.575-c.x),dz=Math.abs(z-c.z);
     if(dx<.92&&dz<1.06){
      const push=1.18*(1-(dx/.92)**2)*(1-(dz/1.06)**2);
      target+=push*(Math.cos(c.yaw)>0?1:-1)
     }
    }
    // Bound the integration step so the hem also settles on slow devices.
    const n=Math.ceil(dt*120),h=dt/n;
    for(let j=0;j<n;j++){
     velocity[p]+=h*(92*(Math.max(-1.1,Math.min(1.1,target))-bend[p])-13*velocity[p]);
     bend[p]+=velocity[p]*h
    }
   }
   deform(t)
  }
  return {cloth,tick}
 }
 function artUV(fi){
  const x=(fi%2)/2,y=fi%4<2?.5:0;
  return [x+.004,y+.004,.492,.492]
 }
 function lattice(canvas,ch){
  return canvas(480,320,(g,w,h)=>{
   const wash=g.createRadialGradient(268,158,20,237,155,315);
   wash.addColorStop(0,'#fff4cb');wash.addColorStop(1,'#dba471');
   g.fillStyle=wash;g.fillRect(0,0,w,h);
   g.fillStyle='#fffbe2';g.beginPath();g.arc(317,123,80,0,TAU);g.fill();
   // The roof and slats sit in front. Bamboo is a silhouette on the paper.
   g.save();g.globalAlpha=.56;g.fillStyle=ch===3?'#954451':'#6c7250';
   g.strokeStyle='#646341';g.translate(26,310);g.rotate(.18);
   for(let b=0;b<4;b++){
    g.save();g.rotate((b-2)*.19);g.translate(b*21,0);
    for(let j=0;j<6;j++){
     g.fillRect(0,-(j+1)*65,6,63);
     g.fillRect(-2,-j*65-3,10,5);
     if((j+b)%2)continue;
     const s=j===0||b%2===1?1:-1;g.save();g.translate(4,-j*65);
     g.scale(s,1);g.lineWidth=2;
     g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(36,-40,99,-57);g.stroke();
     for(let k=1;k<6;k++){
      g.save();g.translate(16*k,-13*k+k*k*.72);g.rotate(k%2?-.8:.55);g.beginPath();
      g.moveTo(0,0);g.quadraticCurveTo(28,-15,62,-6);g.quadraticCurveTo(30,6,0,0);g.fill();g.restore()
     }
     g.restore()
    }
    g.restore()
   }
   g.restore();g.fillStyle='#6b4138b8';
   for(let k=0;k<8;k++)g.fillRect(30+60*k,0,5,h);
   for(let k=0;k<4;k++)g.fillRect(0,43+78*k,w,5)
  })
 }

 // Two wall panels share a single vertex-coloured timber and tiled frame.
 // This stays outside the reachable cells. It fades for the return corridor
 // as soon as either traveller reaches the other side of the entrance.
 function gallery(T,root,{x,z,chapter,fi,side,paper}){
  let mural;
  const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true});
  const parts=[],vertices=[],colors=[],indices=[];
  const board=new T.BoxGeometry(1,1,1);
  function plank(X,Y,Z,w,h,d,tone,tilt=0){
   const p=board.getAttribute('position'),n=board.getAttribute('normal');
   const c=new T.Color(tone),start=vertices.length/3;
   const co=Math.cos(tilt),si=Math.sin(tilt);
   for(let i=0;i<p.count;i++){
    const a=h*p.getY(i),b=d*p.getZ(i);
    vertices.push(X+w*p.getX(i),Y+co*a-si*b,Z+si*a+co*b);
    const light=.95+n.getY(i)*.22-n.getX(i)*.115;
    colors.push(c.r*light,c.g*light,c.b*light)
   }
   for(const k of board.index.array)indices.push(start+k)
  }
  for(const sign of [-1,1]){
   const cx=sign*3.78,w=3.62,h=2.15,y=1.52;
   const art=sign===side;
   const pane=new T.PlaneGeometry(w,h);
   if(art){
    const uv=pane.getAttribute('uv'),[u,v,a,b]=artUV(fi);
    for(let j=0;j<uv.count;j++)uv.setXY(j,u+a*uv.getX(j),v+b*uv.getY(j))
   }
   const panel=new T.Mesh(pane,new T.MeshBasicMaterial({map:paper,transparent:true}));
   if(art)mural=panel;
   panel.name=art?'postcard-'+(fi+1):'shoji';panel.position.set(x+cx,y,z);
   parts.push(panel);root.add(panel);
   for(const k of [-1,1]){
    const edge=cx+k*(w/2+.04);
    plank(edge,1.49,-.025,.153,2.42,.196,0x703e29);
    plank(edge-k*.095,y,.055,.04,h,.045,0xe0a958);
    plank(cx,y+k*h/2,.03,w+.29,.116,.159,0x7c462c);
    plank(cx,y+k*(h/2-.091),.026,w,.044,.05,0xe3b772);
    plank(edge,y+k*(h/2-.04),.089,.169,.138,.065,0xdca353)
   }
   plank(cx,.37,-.028,w+.46,.15,.38,0x6d4432);
   plank(cx,2.706,-.08,w+.45,.118,.52,0x563c2a);
   plank(cx,2.867,-.06,w+.52,.126,.752,stone[chapter],.31);
   plank(cx,3.012,-.4,w+.6,.113,.15,stone[chapter]);
   for(let j=-7;j<=7;j++){
    plank(cx+j*.281,2.937,-.04,.058,.075,.78,0x797975,.31);
    plank(cx+j*.281,2.784,.318,.058,.048,.048,0xe0c083)
   }
  }
  board.dispose();
  const geo=new T.BufferGeometry();geo.setIndex(indices);
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const wood=new T.Mesh(geo,material);wood.name='engawa';wood.position.set(x,0,z);
  root.add(wood);parts.push(wood);
  let alpha=1;
  function tick(dt,cats,reduced){
   const behind=cats.some(c=>c.z<z+.38&&c.z>z-7.2&&Math.abs(c.x-x)<7.25);
   const target=behind?0:1;
   if(alpha===target)return;
   alpha+=(target-alpha)*(reduced||!dt?1:1-Math.exp(-dt*18));
   if(Math.abs(target-alpha)<.016)alpha=target;
   for(const part of parts){
    part.material.opacity=alpha;part.visible=alpha>0;
    part.material.depthWrite=alpha===1
   }
  }
  return {parts,mural,tick}
 }
 return {curtainPrint,curtain,lattice,artUV,gallery}
})();
