/* Four-paw locomotion in cat-local coordinates. +Z is forward, +Y up.
   Call stepCatMotion.call(cat, dt, distance, deltaYaw, optionalWorldMotion).
   World motion is {x: dx/scale, z: dz/scale, yaw: yawAfterTurn}.
   Without it, the preview assumes forward travel on a treadmill. */
window.stepCatMotion=(()=>{
 const {PI:pi,cos,sin,min,max,abs,sqrt,hypot,exp}=Math,tau=2*pi;
 const clamp=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,u)=>a+(b-a)*u;
 const smooth=u=>(u=clamp(u),u*u*(3-2*u));
 const ease=(a,b,t)=>smooth((t-a)/(b-a));
 const pulse=(a,b,c,d,t)=>ease(a,b,t)-ease(c,d,t);
 const arc=(a,b,t)=>{const u=clamp((t-a)/(b-a));return 4*u*(1-u)};
 const damp=(x,y,s,dt)=>mix(x,y,1-exp(-s*dt));
 const wrap=x=>x-Math.floor(x);
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 const duration={jump:1.03,pounce:1.28,hurt:.81,cheer:1.43,ring:1.27,wave:1.67,sniff:1.24,guard:1.02,eat:1.43,focus:1.2};
 // One smooth peak. The eyelid spends less time closing than opening.
 function softPeak(t,down,up){
   if(t<=0||t>=down+up)return 0;
   return .5-.5*cos(pi*(t<down?t/down:1+(t-down)/up))
 }
 const eyeGaps=[124,85,151,105,94,144,113,166,96];
 function closeLids(c,dt){
   const actor=c.k?1:0;
   if(c._eyeClock===undefined){c._eyeClock=0;c._blinkIndex=0;c.blink=(actor?29:88)/24}
   // Track a turn with open eyes. Delay only an impending blink, never
   // interrupt one already in progress or block it on a long curve.
   if(c._eyeClock<=c.blink&&c._eyeClock+dt>c.blink&&abs(c.turn)>.16){
    const delay=min(.081,.42-(c._blinkDelay||0));
    c.blink+=delay;c._blinkDelay=(c._blinkDelay||0)+delay
   }
   c._eyeClock+=dt;
   const j=c._blinkIndex,slow=(j+2*actor)%6===0;
   const t=c._eyeClock-c.blink;
   const down=slow?.121:actor?.096:.089,up=slow?.224:actor?.168:.159;
   if(t<0)return 0;
   if(t>=down+up){
    c.blink+=(eyeGaps[(j*5+actor*2)%9]+(j*17%19))/24;
    c._blinkIndex++;c._blinkDelay=0;return 0
   }
   return softPeak(t,down,up)
 }
 function action(c,t,k){
   const a=c.a;
   let bend=0,y=0,nod=0,roll=0,paw=0,reach=0,tuck=0,duck=0,shut=0,back=0,ox=0,mouth=0,ears=0,head=0;
   let tap=0,swing=0,spring=0,foreY=0,hindY=0,foreZ=0,hindZ=0,forePitch=0,hindPitch=0;
   let balance=0,swipe=0,palm=0,gaze=0,stretch=0,fan=0;
   if(a==='jump'){
    // Forepaws leave the ground first. The hind paws give the final push.
    // Miko Works jump sheet: gather, rear extension, reaching forefeet,
    // recovering hind legs, then a soft landing. Avoid a one-frame rise
    // by beginning to uncurl before the feet finish pushing.
    const lean=pulse(0,.137,.14,.301,t),up=arc(.228,.708,t),land=pulse(.575,.765,.766,1.016,t);
    const height=k?.411:.467;
    bend=(k?.197:.178)*lean+(k?.151:.136)*land; y=height*up;
    nod=.104*lean-.14*pulse(.155,.323,.341,.506,t)+.168*pulse(.371,.568,.648,.89,t);
    back=-.079*lean+.037*land;duck=.205*lean+.070*land;
    spring=pulse(.014,.166,.76,1.01,t);
    const probe=pulse(.185,.365,.418,.676,t),push=pulse(.225,.369,.409,.576,t);
    const gather=pulse(.406,.557,.597,.75,t);
    foreY=height*arc(.186,.68,t)+.104*probe-.063*pulse(.387,.539,.582,.677,t);
    hindY=.95*height*arc(.232,.75,t)+.136*gather;
    foreZ=(k?.284:.307)*probe+.097*pulse(.278,.511,.539,.677,t);
    hindZ=-(k?.269:.294)*push+(k?.188:.21)*gather;
    forePitch=-.18*probe+.24*pulse(.39,.52,.569,.673,t);
    hindPitch=.77*push+.425*gather;
    stretch=.44*probe;fan=.91*pulse(.137,.352,.581,.953,t);
    head=-.087*up;shut=softPeak(t-.646,.083,.156);
    ears=.23*lean+.52*land;mouth=.39*pulse(.197,.31,.42,.593,t);
   }else if(a==='pounce'){
    // Crouch, push from the back feet, catch the target on the front
    // pads, then push back. A planted paw never translates with the lunge.
    const load=pulse(0,.168,.184,.273,t),out=arc(.235,.621,t),brace=pulse(.554,.66,.681,.765,t);
    const home=arc(.744,1.124,t),land=pulse(1.06,1.148,1.16,1.274,t);
    bend=.192*load+.138*brace+.107*land;y=(k?.267:.302)*out+.158*home;
    nod=.161*load-.168*pulse(.186,.296,.355,.49,t)+.127*brace-.081*home+.068*land;
    reach=pulse(.226,.382,.444,.593,t);
    tuck=.47*home;duck=.213*load+.122*brace;back=-.109*load+.063*brace;
    stretch=.92*pulse(.224,.352,.554,.73,t);fan=.88*pulse(.078,.269,.58,1.145,t);
    foreY=.035*arc(.205,.593,t)-(k?.267:.302)*out*ease(.46,.593,t);
    hindY=.075*arc(.465,.68,t);hindZ=.142*pulse(.457,.586,.61,.68,t);
    ox=(c.o.leap??215)*(ease(.239,.593,t)-ease(.746,1.124,t));
    mouth=.71*pulse(.295,.456,.514,.627,t);ears=.3*load+.64*reach+.32*home;
    shut=.67*softPeak(t-.50,.073,.123);
   }else if(a==='cheer'){
    for(const [start,h,sign] of [[0,.309,-1],[.657,.194,1]]){
     const u=(t-start)/(k?1.053:1),air=arc(.147,.468,u);
     const gather=pulse(0,.118,.127,.162,u),land=pulse(.424,.498,.509,.604,u);
     y+=air*h*(k?.92:1);bend+=.128*gather+.085*land;nod-=.112*air;
     roll+=sign*air*(k?.069:.108);tuck+=(k?.57:.74)*air;shut+=pulse(.133,.219,.388,.486,u);
     foreY+=.052*arc(.118,.415,u);hindY+=.037*arc(.28,.482,u);
     fan+=.42*air;
     mouth+=.87*pulse(.145,.231,.346,.478,u);ears+=.25*land
    }
   }else if(a==='guard'||a==='hurt'){
    const guard=a==='guard',u=guard?pulse(0,.186,.53,.93,t):pulse(0,.124,.226,.741,t);
    nod=(guard?.119:-.143)*u;roll=(guard?-.059:.146)*u;duck=(guard?.175:.062)*u;
    bend=(guard?.165:.13)*u;back=-(guard?.087:.1)*u;ears=.84*u;
    fan=.69*u;
    if(guard){
     shut=.39*u;stretch=.55*u;gaze=(k?-.083:.093)*u;
     roll+=(k?.14:-.06)*u
    }else{
     // The shock travels through the shoulders. Recover from a planted
     // stance rather than dragging every paw back to the start.
     ox=-31*arc(.006,.236,t);y=.071*arc(0,.245,t);
     shut=u;mouth=.47*pulse(0,.092,.191,.388,t);
     gaze=(k?-.128:.136)*u;roll*=k?-1:1
    }
   }else if(a==='ring'){
    // Gather on three paws. A soft inward tap sets the pendant swinging
    // independently of the scarf, followed by a small listening head tilt.
    balance=pulse(0,.181,.501,.869,t);
    paw=pulse(.064,.289,.373,.758,t);
    tap=pulse(.184,.33,.338,.527,t);
    palm=.73*paw;swipe=.081*pulse(.081,.184,.197,.299,t);
    const u=max(0,t-.33);
    swing=1.14*sin(22*u)*exp(-3.9*u)*(1-ease(.71,.91,u));
    roll=-.104*paw+(k?.207:.15)*pulse(.393,.71,.836,1.23,t);
    gaze=-.117*paw+.075*pulse(.444,.673,.83,1.18,t);
    nod=.107*paw;head=.073*paw;ears=-.29*pulse(.314,.482,.68,1.16,t);
    shut=.56*softPeak(t-.317,.078,.143)
   }else if(a==='wave'){
    // Michi answers with two quick sweeps. Koko raises one paw,
    // unfolds it once and lets the ear on that side listen a little longer.
    const u=k?t*.957:t;
    paw=pulse(.085,.367,1.196,1.541,u);
    balance=pulse(.002,.182,1.303,1.564,u);
    swipe=k?.175*pulse(.333,.727,.782,1.164,u):
      .142*pulse(.306,.465,.479,.685,u)+.122*pulse(.695,.877,.886,1.13,u);
    palm=paw*(k?1.141:1.276)+swipe;
    roll=(k?.137:-.152)*pulse(.188,.463,1.059,1.47,u);
    gaze=(k?.064:-.091)*pulse(.174,.467,.744,1.174,u);
    shut=(k?.77:.98)*pulse(.42,.544,.843,1.006,u);
    mouth=.49*pulse(.272,.367,.616,.764,t);
    ears=-.23*pulse(.193,.314,.743,1.32,u)
   }else if(a==='sniff'||a==='eat'||a==='focus'){
    const u=pulse(0,.35,.756,1.162,t);
    const sniff=a==='sniff',eat=a==='eat',inquire=a==='focus';
    const sniffing=.85*softPeak(t-.221,.116,.133)+softPeak(t-.509,.115,.157);
    const nibble=softPeak(t-.321,.105,.108)+.88*softPeak(t-.576,.117,.107);
    duck=(sniff?.332:eat?.437:.069)*u+(sniff?.062*sniffing:eat?.042*nibble:0);
    head=(inquire?.057:.192)*u;nod=(inquire?.061:.198)*u;bend=(inquire?.047:.11)*u;back=.052*u;
    shut=eat?(k?.86:.68)*u:0;roll=inquire?(k?-.189:.169)*u:.035*u*sin(t*7);
    gaze=(k?-1:1)*(inquire?.176*u:sniff?.163*u*cos((t-.308)*8.3):0);
    mouth=eat?.79*nibble:0;ears=inquire?-.28*u:.105*u;
    fan=(sniff?.34:eat?.42:0)*u
   }
   return {tap,swing,spring,foreY,hindY,foreZ,hindZ,forePitch,hindPitch,bend,y,nod,roll,paw,reach,tuck,duck,shut,back,ox,mouth,ears,head,balance,swipe,palm,gaze,stretch,fan};
 }
 // Paw positions are retained in the previous frame's local space. A planted
 // foot follows the inverse body motion, including rotation about the root.
 function place(l,ph,g){
   const {front:f,s}=l;
   const baseX=s*(f?.229:.257);
   const baseZ=(f?.536:-.536)+(g.move?g.bound*(f?.188:-.127):0);
   const p=l._sole??(l._sole={x:baseX,z:baseZ,h:0,rx:0,ry:0,phase:ph,moving:false,swing:false});
   const {dt,dx,dz,dYaw,cT,sT,stride,stance,sweep,run,move,pivot,bound,brake}=g;
   p.landed=false;
   const prev=p.phase,wrapped=ph<prev-.5,step=max(0,ph-prev+(wrapped?1:0));p.phase=ph;
   if(move&&dt>0){
    const half=stride*stance*.5,coef=half/sweep;
    const yaw=clamp(dYaw*coef,-.374,.374),cy=cos(yaw),sy=sin(yaw);
    const tx=baseX+clamp(baseX*(cy-1)+baseZ*sy+dx*coef,-.219,.219);
    const tz=baseZ+clamp(baseZ*(cy-1)-baseX*sy+dz*coef,-.37,.37);
    // The first stride starts underneath the body, not half a stride in
    // front. A turn or change of speed can run out of reach in the same
    // way. Pick the paw up a little early instead of dragging it at a
    // clamped position. A slower gait must not cut a swing short.
    const nextX=p.x*cT-p.z*sT-dx,nextZ=p.x*sT+p.z*cT-dz;
    const leave=abs(nextX-baseX)>.224||abs(nextZ-baseZ)>.397;
    const swinging=p.swing?!wrapped:(ph>=stance||leave);
    if(swinging&&!p.swing){
      p.swing=true;
      p.off=leave?min(stance,max(0,ph-step)):stance;
      p.fromX=p.x;p.fromZ=p.z;p.fromY=p.h;p.fromPitch=p.rx;p.fromYaw=p.ry;
      // A first step may begin partway through a swing. Shorten that
      // step rather than teleporting to the end of a full stride.
      p.start=p.moving?0:clamp((ph-step-p.off)/(1-p.off));
      p.amplitude=p.moving?1:clamp((1-p.start)*1.45);
      p.progress=0;
      p.tx=mix(p.fromX,tx,p.amplitude);p.tz=mix(p.fromZ,tz,p.amplitude);p.yaw=mix(p.fromYaw,yaw,p.amplitude)
    }
    if(swinging){
      // The destination may change in a turn. Do not teleport a paw in flight.
      const u=clamp((ph-p.off)/(1-p.off));
      const a=p.progress=max(p.progress,clamp((u-p.start)/max(.001,1-p.start)));
      const k=smooth(a),h=p.amplitude*sin(pi*a)**1.5;
      p.tx=damp(p.tx,mix(p.fromX,tx,p.amplitude),21,dt);
      p.tz=damp(p.tz,mix(p.fromZ,tz,p.amplitude),21,dt);
      p.yaw=damp(p.yaw,mix(p.fromYaw,yaw,p.amplitude),21,dt);
      p.x=mix(p.fromX,p.tx,k)+s*(.029-.017*pivot)*h;
      // Recover the hind foot under the belly. The fore wrist folds
      // behind the elbow before the foreleg opens out toward its plant.
      const gather=(f?-.152:.213)*bound*sin(pi*a)*h;
      // Just before fore contact the wrist is already opening. The hind
      // toes trail behind the pelvis immediately after the push. Both
      // sweeps return to their predicted planted point at zero velocity.
      const open=f?.32*pulse(.43,.77,.87,1,a):-.26*pulse(0,.11,.22,.51,a);
      p.z=mix(p.fromZ,p.tz,k)-.024*sin(tau*a)*h+gather+open*bound*p.amplitude;
      p.h=mix(p.fromY,0,k)+(mix(.126,.201,run)+(f?.059:.102)*bound)*(1-.31*pivot)*(f?1:.88)*h;
      p.rx=mix(p.fromPitch,0,k)+.422*h*(1.25-1.67*a);
      p.ry=mix(p.fromYaw,p.yaw,k)
    }else{
      let fraction=1;
      if(p.swing){
        p.x=p.tx;p.z=p.tz;p.ry=p.yaw;p.h=p.rx=0;p.swing=false;p.landed=true;
        fraction=step?clamp(ph/step):0
      }
      const ct=fraction===1?cT:cos(dYaw*fraction),st=fraction===1?sT:sin(dYaw*fraction);
      const x=p.x*ct-p.z*st-dx*fraction,z=p.x*st+p.z*ct-dz*fraction;
      p.x=baseX+clamp(x-baseX,-.224,.224);
      p.z=baseZ+clamp(z-baseZ,-.397,.397);
      p.ry=clamp(p.ry-dYaw*fraction,-.64,.64);
      p.h*=exp(-dt*24);p.rx*=exp(-dt*24)
    }
    p.moving=true;p.settle=0
   }else if(dt>0){
    if(p.moving){
      p.moving=false;p.swing=false;
      p.settle=p.h>.01?0:brake>.18?(f?-.187:-.028)-(s>0?.068:0):(s>0)===(!!f)?-.148:-.018;
      p.fromX=p.x;p.fromZ=p.z;p.fromY=p.h;p.fromPitch=p.rx;p.fromYaw=p.ry;
      p.arc=min(.06,.24*hypot(baseX-p.x,baseZ-p.z))*clamp(1-7*p.h)
    }
    if(p.settle<.17){
      p.settle+=dt;
      const u=clamp(p.settle/.17),k=smooth(u);
      p.x=mix(p.fromX,baseX,k);p.z=mix(p.fromZ,baseZ,k);
      p.h=p.fromY*(1-k)+p.arc*sin(pi*u)**2;
      p.rx=p.fromPitch*(1-k);p.ry=p.fromYaw*(1-k)
    }
   }
   return p
 }
 const UP=new THREE.Vector3(0,1,0),d=new THREE.Vector3;
 function link(mesh,a,b,width){
   d.copy(b).sub(a);
   mesh.position.copy(a).lerp(b,.5);
   mesh.scale.set(width,d.length()*.5+.068,width);
   mesh.quaternion.setFromUnitVectors(UP,d.normalize())
 }
 // On a slow phone a frame can straddle both a paw plant and a turn.
 // Integrate the contacts along the same path, but skin the mesh only
 // once. Keep the first impact audible at the display frame boundary.
 function step(dt,dist=0,turn=0,delta=null){
   const ticks=min(10,Math.ceil(max(dt*60,abs(turn)/.14,abs(dist)/.13)-1e-8));
   if(ticks<2)return pose.call(this,dt,dist,turn,delta,true);
   for(const l of this.legs)l._touch=false;
   const part=delta&&{x:delta.x/ticks,z:delta.z/ticks,yaw:0};
   for(let n=1;n<=ticks;n++){
    if(part)part.yaw=delta.yaw-turn*(1-n/ticks);
    pose.call(this,dt/ticks,dist/ticks,turn/ticks,part,n===ticks);
    for(const l of this.legs)l._touch||=l._sole.landed
   }
   for(const l of this.legs)l._sole.landed=l._touch
 }
 // The hind feet tuck one at a time. Each lift has zero horizontal
 // velocity at the two contacts. Reversing the phase unrolls the sit.
 function hindStep(k,side,phase){
   const start=(side<0)===k ? .054 : .453;
   const t=clamp((phase-start)/.368);
   return {reach:smooth(t),lift:4*t*(1-t)}
 }
 function pose(dt,dist,turn,delta,draw){
   const vector=THREE.Vector3;
   const quiet=!!reduced?.matches,k=this.k;
   this.t+=dt;
   if(this.pending&&(this.delay-=dt)<=0)this.act(this.pending);
   const t=this.t,v=dt>0?dist/dt:0,move=dt>0&&(v>.024||abs(turn)/dt>.15);
   this.still=move||this.a||this.pending||this.rising?0:this.still+dt;
   const greet=!move&&!this.rising&&this.sit===1&&['wave','ring','focus'].includes(this.a||this.pending);
   const sitting=greet||this.o.sit!==false&&this.still>(this.o.sitAfter??(k?3.62:5.4));
   const standTime=move?.239:(this.rising||this.pending) ? .29 : .348;
   this.sit=clamp(this.sit+dt*(sitting?1/(k?.557:.525):-1/standTime));
   this.w=damp(this.w,move?1:0,move?16:12,dt);
   this.r=damp(this.r,ease(1.86,3.17,v),6,dt);
   // Compare travel with its recent history. The forequarters catch
   // a sudden stop, while switching to a steady slow walk stays soft.
   const prior=this._paceHistory??v;
   const loading=ease(.18,1.53,prior-v);
   this._paceHistory=damp(prior,v,7.2,dt);
   this.brakeLoad=damp(this.brakeLoad||0,loading,loading>(this.brakeLoad||0)?22:13,dt);
   this.turn=damp(this.turn,dt>0?clamp(turn/(dt*5.8),-1,1):0,13,dt);
   const w=this.w,r=this.r,s=smooth(this.sit);
   const left=hindStep(k,-1,this.sit),right=hindStep(k,1,this.sit);
   const yaw=delta?.yaw??this.root.rotation.y,dx=delta?cos(yaw)*delta.x-sin(yaw)*delta.z:0,dz=delta?sin(yaw)*delta.x+cos(yaw)*delta.z:dist;
   // Pure pivots trace a shorter path than a stride. Alternate supports
   // instead of cycling through a full walk for each radian of turn.
   const sweep=move?abs(dist)+.858*abs(turn)+.63*abs(dx):0;
   const pivot=this._pivot=damp(this._pivot||0,move?clamp(.858*abs(turn)/sweep):0,35,dt);
   // At speed, move both right legs forward in phase to change from
   // diagonal trot to hind push, extension, fore support, then gathering.
   const boundTarget=ease(2.91,3.55,v)*(1-ease(.15,.75,abs(this.turn)));
   const oldBound=this._bound||0,change=min(dt*2.19,sweep*.39);
   const bound=this._bound=move?oldBound+clamp(boundTarget-oldBound,-change,change):damp(oldBound,0,13,dt);
   const stride=mix(mix(1.035,1.522,r),2.188,bound)*(1+.034*pivot)*(k?1.038:1),stance=mix(mix(mix(.633,.441,r),.316,bound),.554,pivot);
   this.ph=wrap(this.ph+sweep/stride);
   const gait={dt,dx,dz,dYaw:turn,cT:cos(turn),sT:sin(turn),sweep,stride,stance,run:r,move,pivot,bound,brake:this.brakeLoad};
   const b=this.at+=dt;
   if(b>=(duration[this.a]||0))this.a='';
   const a=action(this,b,k);
   if(this._lastMotion!==this.a||b<this._lastActionTime){
     this._fadeFrom=this._pose;this._fadeAge=0;
     this._interrupt=this._lastActionTime<duration[this._lastMotion]-.082;
     if(this._interrupt)for(const l of this.legs){
      l._beforeCut=l.foot.position.clone();l._oldAngles=l.foot.rotation.clone()
     }
     this._lastMotion=this.a
   }
   this._lastActionTime=b;
   if(this._fadeFrom){
    const fade=ease(0,this._interrupt?.171:.082,this._fadeAge+=dt);
    for(const key in a)a[key]=mix(this._fadeFrom[key],a[key],fade);
    if(fade>=1)this._fadeFrom=null
   }
   this._pose=a;
   const strength=quiet?.34:1;
   const lift=a.y*(quiet?.19:1),reach=a.reach*strength,tuck=a.tuck*strength,paw=a.paw*(1-w);
   const balance=a.balance*(1-w);
   this.lift=lift;this.ox=a.ox*(quiet?.22:1);this.paw=paw;this.gaitRun=r;this.gaitBound=bound;
   const strideWeight=w*(1-a.spring)*(1-.79*pivot);
   const stretch=(a.stretch+.84*r*strideWeight)*strength;
   this._advance=damp(this._advance||0,clamp(v*.059,0,.319),14,dt);
   // Restart the landing stride on a real fore support. Rephasing is
   // hidden while swing, shoulder roll and gallop are fully replaced.
   const foreOffset=mix(mix(.754,.50,r),.54,bound);
   const fresh=this.a==='jump'&&b>=.68&&b-dt<.68&&move;
   if(fresh)this.ph=wrap(.022-foreOffset+(b-.68)/dt*sweep/stride);
   const p=tau*(this.ph-stance*.5),roll=-sin(p+1.51)*strideWeight,lean=this.turn;
   // A cat's head stays much steadier than its shoulders. Idle is still.
   const gallop=tau*(this.ph-.169);
   const chase=bound*strideWeight*strength;
   // Read the most recent forefoot heights, including release from a jump.
   // Extend the wrists in flight and save most compression for contact.
   const foreHeight=min(this.legs[1].foot.position.y,this.legs[3].foot.position.y);
   const foreSupport=1-ease(.117,.29,foreHeight);
   const catchWeight=this.brakeLoad*(.31+.69*foreSupport)*(1-a.spring)*(1-s)*strength;
   // The hind paws plant around phase zero. The pelvis travels under
   // the ribs before that contact and extends during the push toward
   // the forefeet half a cycle later. The shoulder girdle stays free.
   const flex=cos(tau*(this.ph-.905));
   const tuckBack=(.042+.20*flex)*chase+.086*catchWeight+
      .11*(a.hindZ-a.foreZ)*strength;
   const arch=(.027+.091*flex)*chase+.065*catchWeight+
      .096*(a.hindZ-a.foreZ)*strength;
   this.spineTravel=tuckBack;this.spineArch=arch;
   this.flexTrunk?.(tuckBack,arch);
   const bob=-mix(cos(2*p)*mix(.019,.049,r),.072*cos(2*gallop),bound)*strideWeight*strength;
   const sway=(roll*mix(.026,.015,r)+.035*(left.lift-right.lift))*strength;
   const pitch=a.nod*strength-.366*s+mix(.029*sin(2*p-.22),-.136*cos(gallop),bound)*strideWeight*strength+.151*catchWeight;
   this.body.position.set(sway+.106*balance,.724+lift+bob-.159*s-a.bend*strength-.088*catchWeight,
     a.back*strength-.103*s-.039*abs(balance)+.058*catchWeight);
   this.body.rotation.set(pitch,.029*roll*strength,-sway*.84-.068*lean-.076*balance);
   const neck=new vector(0,.344,.551).applyQuaternion(this.body.quaternion).add(this.body.position);
   // In the v10 chase the nose leads the chest with a low, level gaze.
   // Lower only while bounding, not when turning or landing from a jump.
   this.head.position.set(neck.x*.59,
     neck.y+.272-bob*.69-a.duck+.053*s+.164*pitch*bound-.066*stretch-.176*chase,
     neck.z+.22*a.duck+.079+.055*w+.049*reach+.112*s+.044*stretch+.177*chase);
   const welcome=this.greeting&&!this.a?(k?.247:.214):0;
   this._chin=dt?damp(this._chin||0,welcome,13,dt):welcome;
   const intent=clamp(this.lookAhead??this.aim??0,-.74,.74);
   this._eyeAim=damp(this._eyeAim||0,intent,46,dt);
   const neckTarget=clamp((this.aim||0)+.201*lean+a.gaze*strength,-.56,.56);
   this._neckAim=dt?damp(this._neckAim??0,neckTarget,14,dt):neckTarget;
   this.eyeLead=clamp(this._eyeAim-this._neckAim,-.65,.65)*8.2*strength;
   this.head.rotation.set(-.193-this._chin+.56*a.duck+a.head+.144*pitch+.073*stretch+.121*chase+.017*strideWeight*sin(2*p-.63)*strength,
    this._neckAim,a.roll*strength+.019*strideWeight*sin(p-.67)*strength);
   const blink=closeLids(this,dt);
   this.lid=clamp(1-(1-blink)*(1-clamp(a.shut)));this.mouth=clamp(a.mouth);
   if(this.mask?.uniforms?.closed)this.mask.uniforms.closed.value=this.lid;
   this.ears?.forEach((e,i)=>{
    // Listen with one ear. The shell rotates about the buried root.
    const earT=(t+(k?.731:.197)+i*2.113)%(i?6.48:5.91),side=i*2-1;
    const flick=quiet?0:softPeak(earT,.105,.252)-.14*softPeak(earT-.35,.089,.172);
    const fold=e.fold=damp(e.fold||0,a.ears,24,dt);
    e.rotation.z=side*(-.047-.18*fold-.114*flick)+.022*lean;
    e.rotation.y=side*(.052+.19*flick+.056*fold)-.059*lean+.29*(this._eyeAim-this._neckAim)*strength;
    e.rotation.x=-.054*w-.234*fold+.062*flick-.038*reach
   });
   if(this.pack){
    this.pack.rotation.x=-.126*lift+.024*strideWeight*sin(2*p-.78)*strength;
    this.pack.rotation.z=.06*lean+.044*strideWeight*sin(p-.47)*strength
   }
   // Follow the lift from the base through the tip instead of whipping
   // the full tail forward when a fast stride changes to a leap.
   // Keep the same side when rising out of the greeting. Changing it
   // halfway through a sit would sweep the plume through the hind legs.
   if(this.greeting)this._tailSide=Math.sign(this.root.rotation.y)||null;
   this._tailSide??=k?-1:1;
   let curl=a.fan*strength,turnWave=lean,relax=(1-w)*(1-s),settle=s;
   this.tail?.forEach((joint,i)=>{
    curl=joint._curl=damp(joint._curl||0,curl,35,dt);
    turnWave=joint._turn=damp(joint._turn||0,turnWave,k?34:46,dt);
    const tip=i/10;
    // The long outer hairs come to rest after the body stops.
    relax=joint._relax=damp(joint._relax??relax,relax,i===0?(k?7:9):(k?41:51),dt);
    const rest=relax*(1-curl);
    // A lowered tail balances the reaching paws. At rest the tip curls
    // around the seated cat's flank and stops, without a permanent wave.
    settle=joint._seat=damp(joint._seat??settle,settle,i?57:21,dt);
    // Michi curls her pale tip back towards the ears. Koko holds her
    // heavier brush level behind the hips before lifting just its end.
    // Both curves relax into the shared counterbalance during a sprint.
    const arch=k?.135+.097*tip:.021+.329*tip;
    const flick=k?.109-.249*tip*tip:.119-.539*tip*tip;
    const x=i===0?-1.066-(k?.455:.101)*rest-.527*w-.513*curl*(1-.81*w)+.062*a.bend:
      .085+.026*tip+arch*rest-.034*curl+.041*strideWeight*sin(2*p-.31*i)*strength;
    const z=turnWave*(i===0?.172:.051)+this._tailSide*rest*(i===0?(k?.522:.674):flick)+
      (i===0?.112:.043)*sin(p-.27*i)*strideWeight*strength;
    const seatTurn=this._tailSide*(i===0?1.092:.171-.036*tip);
    joint.rotation.x=mix(x,i===0?-pi/2-pitch+.006:0,settle);
    joint.rotation.z=mix(z,seatTurn,settle);
   });
   if(draw)this.updatePlume?.();
   for(const l of this.legs){
    const {s:side,front:f,foot}=l;
    // Walk: LH, LF, RH, RF. Faster movement resolves into diagonal pairs.
    const ph=wrap(this.ph+(side>0?mix(.5,.912,bound):0)+(f?foreOffset:0));
    const sole=place(l,ph,gait);
    const lifted=f&&side<0;
    const wave=lifted?paw:0;
    const folded=side<0?left:right;
    const shoulder=strideWeight*((f?.083:.045)*cos(tau*ph)+(f?.061:-.029)*bound*sin(gallop))*strength;
    const root=new vector(side*(f?.247:.254),-.023+(f?.019:-.016)*strideWeight*sin(tau*ph)+(f?0:.48*arch),
      (f?.51:-.51)+shoulder+(f?0:.84*tuckBack))
       .applyQuaternion(this.body.quaternion).add(this.body.position);
    const raise=wave*(this.a==='ring'?.556:k?.715:.753)+.18*a.swipe*wave;
    const spring=a.spring;
    // Replace, never add, the running swing while aloft. On a moving
    // landing choose a lead placement and hold it in world space for
    // first compression, then lift the paw back into its regular stride.
    let sx=sole.x,sz=sole.z,sh=sole.h,rx=sole.rx,ry=sole.ry;
    if(this.a==='jump'){
     const leave=f?.186:.232,land=f?.68:.75;
     let transfer=pulse(leave,leave+.128,land+.053,land+.237,b);
     const base=f?.536:-.536;
     let px=(f?.229:.257)*side;
     let pz=base+ease(land-.24,land,b)*this._advance;
     if(b>=land&&transfer>0){
      const prev=l._land;
      const fraction=clamp((b-land)/max(.0001,dt));
      if(prev&&b>=prev.t&&prev.t>=land){
       px=prev.x*gait.cT-prev.z*gait.sT-dx;pz=prev.x*gait.sT+prev.z*gait.cT-dz
      }else{
       const c=cos(turn*fraction),d=sin(turn*fraction),xs=px;
       px=xs*c-pz*d-dx*fraction;pz=xs*d+pz*c-dz*fraction
      }
      px=clamp(px,(f?.229:.257)*side-.19,(f?.229:.257)*side+.19);pz=clamp(pz,base-.34,base+.34);
      l._land={x:px,z:pz,t:b};
      if(b-dt<land&&move&&ph<stance){
       // Install the contact into the gait solver itself so it stays put
       // until the next toe-off, even while steering through the landing.
       Object.assign(sole,{x:px,z:pz,h:0,rx:0,ry:0,swing:false,moving:true});
       sx=px;sz=pz;sh=rx=ry=0;l._land.handoff=true
      }else l._land.handoff=prev?.handoff;
      if(l._land.handoff)transfer=0
     }else l._land=null;
     sx=mix(sx,px,transfer); sz=mix(sz,pz,transfer);
     sh*=1-transfer;rx*=1-transfer;ry*=1-transfer;
     if(b>land&&transfer>0)sh+=min(.108,.32*hypot(sole.x-px,sole.z-pz))*4*transfer*(1-transfer)
    }
    const legLift=lift*(1-spring)+(f?a.foreY:a.hindY)*(quiet?.19:1);
    const footY=.115+sh+max(0,legLift)+raise+(f?.142:.119)*tuck+(f?.234:.036)*reach+(f?0:.098*folded.lift);
    const x=sx+side*(wave*(.109+a.swipe)+.029*tuck+.023*reach+(f?0:.042*folded.lift));
    const extension=this.a==='pounce'?max(0,legLift):lift*(1-spring);
    const z=sz+(f?0:folded.reach*.348)+(f?.343:-.172)*reach+wave*(.413+.026*wave)+(f?-.098:.145)*tuck+(f?.102:-.134)*extension+(f?a.foreZ:a.hindZ)*strength;
    const ankle=new vector(x,footY,z);
    if(wave&&a.tap){
     // Reach the left edge of the bell without putting the paw through it.
     const target=new vector(-.195,-.109,1.04).applyQuaternion(this.body.quaternion).add(this.body.position);
     ankle.lerp(target,a.tap*(1-w))
    }
    const cut=this._interrupt&&this._fadeFrom?1-ease(0,.171,this._fadeAge):0;
    if(cut)ankle.lerp(l._beforeCut,cut);
    // The front elbow folds back. The rear knee folds forward. Keep the
    // side plane and bend sign stable while a paw moves above its shoulder.
    const knee=root.clone().lerp(ankle,f?.505:.48);
    const deltaY=root.y-ankle.y,deltaZ=ankle.z-root.z,len=max(.07,hypot(deltaY,deltaZ));
    const bend=(f?-1:1)*sqrt(max(.0009,(f?.369:.389)**2-.25*len*len))*(f?.684:.782);
    knee.z+=bend*deltaY/len;knee.y=max(.177,knee.y+bend*deltaZ/len);
    knee.x+=side*(.019+.041*s);
    if(draw){
     if(this.poseLeg)this.poseLeg(l,root,knee,ankle);
     else{link(l.u,root,knee,f?.155:.188);link(l.l,knee,ankle,.136)}
    }
    foot.position.copy(ankle);
    foot.rotation.set(rx-(lifted?a.palm*(1-w):0)-reach*f*.531+tuck*.31+(f?a.forePitch:a.hindPitch)*strength,
      ry+side*.129*wave,side*wave*(a.swipe*2.74-.152)+side*.129*tuck);
    if(cut)for(const axis of ['x','y','z'])foot.rotation[axis]=mix(foot.rotation[axis],l._oldAngles[axis],cut)
   }
 }
 step.duration=duration;
 return step
})();
