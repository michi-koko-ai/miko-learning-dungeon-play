/* 雪团 · シマエナガ. A tiny long-tailed tit perches on the postbox.
 * Wing joints, bill, letter, satchel and cap follow the head and body. */
window.Snowball=(()=>{
 const {sin,cos,PI,exp,max,min}=Math;
 const sat=x=>max(0,min(1,x));
 const smooth=x=>(x=sat(x),x*x*(3-2*x));
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function create(){
  return Guardians.sculpture((rig,{frame,joint,oval,sweep,line,ring,pillow,flower,surface,V})=>{
   rig.root.name='雪团 · 旅の便り';
   const navy=0x303651,ink=0x271e35,cream=0xfff8e9,milk=0xfffdf7,sand=0xe7b79b;
   const red=0xd23e32,shadow=0x882231,rust=0xa74429,gold=0xfbb53a,trim=0xffce67;
   const sides=[-1,1];
   const post=joint(rig,'丸型ポスト');
   function barrel(node,y,h,lo,hi,col,shine=0){
    surface(node,32,3,true,(u,v)=>{
     const a=2*PI*u,r=lo*(1-v)+hi*v;
     return V(r*sin(a),y+h*v,r*cos(a))
    },col,shine)
   }
   const band=(p,y,r,w,col,shine=0)=>ring(p,[0,y,0],r,r,w,col,shine,[PI/2,0,0]);
   // Cast base, rolled rims and a separate letter slot.
   barrel(post,0,.162,.501,.481,navy,.4);
   band(post,.16,.441,.051,0x542b3b,.3);
   barrel(post,.16,1.053,.416,.433,red,.44);
   band(post,.229,.416,.027,shadow,.42);
   band(post,.83,.435,.015,shadow,.36);
   barrel(post,1.139,.117,.5,.48,red,.42);
   band(post,1.148,.474,.039,shadow,.4);
   oval(post,[0,1.257,0],[.492,.115,.492],0xe94a33,.62,null,26,9);
   pillow(post,[0,.955,.424],[.298,.128,.081],shadow,.37);
   pillow(post,[0,.964,.505],[.261,.064,.016],ink,-.6);
   pillow(post,[0,1.064,.478],[.314,.046,.096],0xe54d37,.47);
   for(const x of [-.264,.264])oval(post,[x,.956,.499],[.014,.014,.01],gold,1);
   for(const y of [.688,.59])pillow(post,[0,y,.433],[.164,.023,.017],cream,-.67);
   pillow(post,[0,.497,.435],[.024,.111,.014],cream,-.58);
   // The talons wrap around the curved crown. Ankle pivots stay put.
   for(const s of sides){
    line(post,[[s*.159,1.505,.046],[s*.156,1.394,.071],[s*.137,1.361,.143]],.023,ink);
    for(const x of [-.057,.005,.062]){
     sweep(post,[[s*.147,1.39,.1],[s*.142+x*.58,1.372,.17],[s*.139+x,1.352,.216]],
      [.018,.019,.008],0x422834,0,1,6,5)
    }
   }
   const body=joint(rig,'雪の綿毛',[0,1.484,0]);
   oval(body,[0,.228,-.02],[.427,.378,.46],cream,.07,null,23,15);
   oval(body,[0,.145,.118],[.35,.29,.338],0xffefde,.035);
   const tail=joint(body,'尾羽',[0,.235,-.288]);
   for(const s of sides){
    sweep(tail,[[s*.04,.04,0],[s*.071,.096,-.34],[s*.097,.18,-.834]],
     [.08,.103,.085,.065,.002],navy,.12,.44,10,10,[0,1,0]);
    line(tail,[[s*.083,.055,-.096],[s*.154,.121,-.44],[s*.151,.179,-.745]],.021,cream)
   }
   const wings=[],eyes=[];
   for(const s of sides){
    const w=joint(body,'翼 '+s,[s*.332,.315,.088]);wings.push(w.node);
    oval(w,[s*.03,-.043,-.067],[.101,.204,.229],sand,.22,[.42,0,0]);
    for(let i=0;i<4;i++){
     const y=.089-.055*i;
     sweep(w,[[s*.067,y,.02],[s*(.088+.006*i),y-.094,-.157],
      [s*.065,y-.145,-.367],[s*-.02,y-.178,-.61+.059*i]],
      [.014,.071,.056,.003],i===0?0x5d453e:i===1?navy:i===2?0x62546a:cream,.18,.67,10,11,[1,0,0])
    }
   }
   // Curved leather strap surrounds the breast, with a little red satchel.
   line(body,[[-.326,.422,.178],[-.121,.307,.417],[.176,.147,.414],[.377,.122,.213]],.03,rust,.28);
   const bag=joint(body,'郵便かばん',[.347,.089,.207]);
   pillow(bag,[0,0,0],[.121,.148,.133],0xad4028,.21);
   pillow(bag,[.012,.054,.063],[.129,.093,.117],0xdd663f,.35);
   pillow(bag,[0,.003,.178],[.029,.057,.023],rust,.27);
   oval(bag,[0,0,.2],[.027,.027,.014],gold,2);
   // The black eyes stay round as the head tilts. A ring of short tufts
   // follows the cheek silhouette, pale at the tips, warm in shadow.
   const head=joint(body,'小首',[0,.456,.178]);
   oval(head,[0,0,0],[.419,.344,.363],milk,.08,null,26,19);
   for(let i=0;i<57;i++){
    const a=i*2*PI/57,dx=sin(a),dy=cos(a);
    const ext=.036+.032*(.5+.5*sin(31*i)),cx=.39*dx,cy=.298*dy;
    sweep(head,[[cx*.86,cy*.86,.079],[cx,cy,.086],[cx+dx*ext,cy+dy*ext-.023,.046]],
     [.036,.044,.001],i%3?milk:cream,.04,.73,6,4)
   }
   for(const s of sides){
    const eye=joint(head,'瞳 '+s,[s*.159,.027,.328]);eyes.push(eye.node);
    oval(eye,[0,0,0],[.052,.057,.038],0x2b2130,.49);
    oval(eye,[-.012,.021,.034],[.013,.013,.007],0xfffaf6,-1);
    oval(eye,[.012,-.021,.03],[.007,.008,.009],0xdeb28a,-1);
    oval(head,[s*.237,-.052,.289],[.059,.029,.015],0xf6aea4,-.24,[0,s*.49,0]);
    for(let i=0;i<3;i++){
     line(head,[[s*(.216+.013*i),-.04,.314-i*.009],[s*(.204+.013*i),-.057,.321-i*.009]],.0036,0xffdac6)
    }
   }
   sweep(head,[[0,-.014,.33],[0,-.019,.382],[0,-.03,.464]],[.046,.049,.001],ink,.34,.61,11,9,[0,1,0]);
   const letter=joint(head,'一通の手紙',[0,-.035,.439]);
   pillow(letter,[.032,-.135,.01],[.216,.137,.012],0xffe9b9,-.22);
   line(letter,[[-.172,-.018,.025],[.031,-.159,.027]],.008,0xc58654);
   line(letter,[[.24,-.018,.025],[.034,-.159,.027]],.008,0xc58654);
   flower(letter,[.033,-.154,.034],.06,0xd13630);
   const hat=joint(head,'制帽',[.032,.284,-.03]),brim=frame(hat,[0,0,0],[-.052,0,-.11]);
   barrel(brim,-.026,.106,.282,.303,navy,.23);
   oval(brim,[0,.117,-.01],[.332,.118,.309],0x3f4571,.29,null,19,10);
   oval(brim,[0,.014,.214],[.265,.034,.184],0x202338,.41,[.137,0,0]);
   band(brim,.052,.303,.011,gold,1.53);
   flower(brim,[0,.123,.296],.084,trim);
   let at=0,beat=2.2,yaw=0,bodyYaw=0,follow=0;
   const curve=(a,b,t)=>smooth((t-a)/(b-a));
   function step(dt,look=0){
    const still=reduce.matches,d=Math.min(.1,max(0,dt));
    if(!still){at+=d;beat+=d}
    const t=still?0:at,z=still?2.2:beat;
    yaw=still?0:yaw+(max(-.55,min(.55,look))-yaw)*(1-exp(-d*6.5));
    bodyYaw=still?0:bodyYaw+(yaw-bodyYaw)*(1-exp(-d*4.8));
    const hello=curve(0,.27,z)*(1-curve(.83,1.42,z));
    const nod=curve(.02,.218,z)-curve(.217,.492,z);
    const blink=still?0:1-smooth(Math.abs((t+1.31)%3.93-2.58)/.113);
    const sway=sin(t*2.45)*.027;
    follow=still?0:follow+(nod-follow)*(1-exp(-d*11));
    body.node.rotation.set(-.027+.133*follow+sway,.42*bodyYaw,-.05*hello);
    head.node.rotation.set(-.133+.135*nod-.53*sway,yaw*.68,.092+.175*hello);
    eyes.forEach((e,i)=>{e.position.x=(i?1:-1)*.159+.018*(yaw-bodyYaw);e.scale.y=1-.953*blink});
    for(let i=0;i<2;i++){
     const s=i?1:-1;
     wings[i].rotation.set(.018+.152*hello,-s*.13*hello,s*(.088+sway+hello*(.61+.49*sin(z*16.8))))
    }
    tail.node.rotation.set(.152+.36*follow-sway*2,-bodyYaw*.46,0);
    hat.node.rotation.x=-.055+.081*follow;
    const flap=sin((z-.18)*12)*hello;
    letter.node.rotation.set(-.29-.39*nod+.079*flap,0,.19-.151*flap);
    bag.node.rotation.set(0,.585,-.269+.22*follow)
   }
   step(0);
   return {step,act(){if(beat>1.42)beat=0}}
  })
 }
 return {create}
})();
