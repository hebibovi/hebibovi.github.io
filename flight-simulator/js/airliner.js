// FlightSim: parametrik (orijinal) təyyarə generatoru — gövdə kəsiklərlə qurulur, qanad/quyruq NACA profili ilə,
// mühərriklər lathe ilə, livreya canvas teksturasıdır. Koordinatlar: burun −z, quyruq +z, y yuxarı, x sağ (metr).
// Şassi, naviqasiya işıqları, flaplar və lak boya fitModel()-də GLB modellərindəki kimi əlavə olunur.
const AIRGEN_CACHE={};
// Real ölçülərə yaxın parametrlər (metr). z: qanad/quyruq kökünün ön kənarı; doors/udWin: burundan məsafə.
const LIV_CA={body:0xffffff,stripe:0x00b5e2,stripe2:0x0b2a4a,tail:0x0b2a4a,belly:0xe9edf0,eng:0xf2f4f6,title:'CASPIAN AIR',titleCol:0x0b2a4a};
const LIV_CC=Object.assign({},LIV_CA,{title:'CASPIAN CARGO'});
const AIRSPEC={
  A320:{L:37.6,R:1.98,fus:{nose:4.3,tail:10.6,up:0.55},liv:Object.assign({titleS:10},LIV_CA),
    wing:{span:34.1,sweep:25,dih:5.1,y:-0.6,z:-5.2,cr:7.0,ck:4.3,kink:0.33,ct:1.5,th:0.14,tip:{type:'sharklet',h:2.4,r:0.9}},
    eng:[{x:5.75,r:1.04,len:4.4}],htail:{z:12.6,span:12.45,cr:3.6,ct:1.3,sweep:29,dih:6},vtail:{z:10.9,h:6.0,cr:5.9,ct:2.0,sweep:34},
    win:{y:0.2,p:0.53,s0:5.6,e:8.4},doors:[3.4,31.6],ck:{s:1.25,y:0.36}},
  B38M:{L:39.5,R:1.88,fus:{nose:4.6,tail:11.2,up:0.5,droop:0.1},liv:Object.assign({titleS:10.5},LIV_CA),
    wing:{span:34.3,sweep:25,dih:6,y:-0.62,z:-5.6,cr:6.6,ck:4.0,kink:0.3,ct:1.3,th:0.14,tip:{type:'scimitar',h:2.4,r:0.7,down:0.9,cant:0.97}},
    eng:[{x:4.9,r:1.0,len:4.8,drop:0.95,fwd:0.8}],htail:{z:14.0,span:14.35,cr:3.8,ct:1.2,sweep:30,dih:7},vtail:{z:12.2,h:6.4,cr:6.0,ct:1.8,sweep:35},
    win:{y:0.2,p:0.51,s0:5.4,e:8.8},doors:[3.2,34.0],ck:{s:1.2,y:0.36}},
  B744:{L:70.7,R:3.25,fus:{nose:6.4,tail:15.5,up:0.5,hump:{z0:-35.1,z1:-6.5,h:1.95,fr:0.24},hk:1.7},liv:Object.assign({titleS:17},LIV_CA),
    wing:{span:62.0,sweep:37.5,dih:7,y:-0.58,z:-9.0,cr:14.5,ck:8.6,kink:0.36,ct:4.0,th:0.13,tip:{type:'winglet',h:1.9,r:0.4,cant:0.72}},
    eng:[{x:12.0,r:1.42,len:6.1},{x:21.2,r:1.38,len:5.9}],htail:{z:26.6,span:22.2,cr:7.6,ct:2.4,sweep:37,dih:7},vtail:{z:22.6,h:10.2,cr:10.6,ct:3.4,sweep:45},
    win:{y:0.16,p:0.53,s0:9.5,e:12},doors:[8.0,19.5,33.5,46.0,58.5],udWin:[9,25],ck:{s:2.0,y:0.95}},
  BLCF:{L:71.7,R:3.25,cargo:true,fus:{nose:6.4,tail:14,up:0.45,hump:{z0:-35.6,z1:-24,h:1.95,fr:0.4},bulge:{z0:-27.5,z1:33,h:4.9,w:1.3,fr:0.17,tf:0.84},hk:1.4},liv:Object.assign({titleS:24},LIV_CC),
    wing:{span:62.0,sweep:37.5,dih:7,y:-0.58,z:-9.5,cr:14.5,ck:8.6,kink:0.36,ct:4.0,th:0.13,tip:{type:'winglet',h:1.9,r:0.4,cant:0.72}},
    eng:[{x:12.0,r:1.42,len:6.1},{x:21.2,r:1.38,len:5.9}],htail:{z:27.2,span:22.2,cr:7.6,ct:2.4,sweep:37,dih:7},vtail:{z:24.2,h:9.0,cr:10.0,ct:3.4,sweep:45},
    doors:[8.0],ck:{s:2.0,y:0.95}},
  BLXL:{L:63.1,R:2.82,cargo:true,fus:{nose:4.6,tail:12,up:0.4,droop:0.25,bulge:{z0:-31.2,z1:28.5,h:5.4,w:1.5,fr:0.14,tf:0.78},hk:1.1},liv:Object.assign({titleS:22},LIV_CC),
    wing:{span:57.0,sweep:30,dih:5.5,y:-0.6,z:-8.4,cr:10.6,ck:6.0,kink:0.33,ct:1.9,th:0.13,tip:{type:'winglet',h:2.7,r:0.6,cant:0.92}},
    eng:[{x:9.4,r:1.45,len:6.2}],htail:{z:22.6,span:21.0,cr:6.8,ct:2.4,sweep:31,dih:5,endplate:2.4},vtail:{z:21.6,h:9.8,cr:8.0,ct:3.0,sweep:40},
    doors:[3.8],ck:{s:1.5,y:0.3,wt:0.5}},
  A124:{L:69.1,R:3.6,cargo:true,fus:{nose:5.6,tail:17,up:0.9,flat:true,bot:0.9,droop:0.05,hump:{z0:-34,z1:-17,h:0.85,fr:0.35}},liv:Object.assign({titleS:15,belly:0xd9dde2},LIV_CC),
    wing:{span:73.3,sweep:32,dih:-3,y:0.78,z:-7.6,cr:12.6,ck:8.0,kink:0.35,ct:3.5,th:0.14},
    eng:[{x:10.4,r:1.32,len:5.6,drop:2.3},{x:19.4,r:1.28,len:5.4,drop:2.0}],htail:{z:26.2,span:32.6,cr:7.2,ct:2.6,sweep:35,dih:-2,y:0.62},vtail:{z:22.6,h:10.4,cr:10.2,ct:3.6,sweep:40},
    sponson:{z:2,l:22,w:1.1,h:1.5},doors:[6.5],ck:{s:2.4,y:0.85}}};
function airGen(key,spec,lo){const k=key+(lo?'_lo':'');if(!AIRGEN_CACHE[k])AIRGEN_CACHE[k]=buildAirliner(spec,!!lo);return AIRGEN_CACHE[k]}

function buildAirliner(P,lo){
  const g=new THREE.Group(),L=P.L,R=P.R,F=P.fus||{},NS=lo?44:96,NA=lo?20:40;
  const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  const nl=F.nose||R*2.1,tl=F.tail||R*3.4,up=F.up==null?0.62:F.up;
  // ---- gövdə kəsiyi: yarı-en w, üst t, alt b, mərkəz xətti yc, üst qabarıqlıq (hump/bulge) ----
  const sec=z=>{const s=z+L/2,zn=Math.min(1,s/nl),zt=Math.min(1,(L/2-z)/tl);
    let w=R*Math.pow(1-Math.pow(1-zn,2.3),0.5),t=R*Math.pow(1-Math.pow(1-zn,1.7),0.55)*(F.top||1),b=R*Math.pow(1-Math.pow(1-zn,2.6),0.5)*(F.bot||1),yc=-(F.droop==null?0.16:F.droop)*R*Math.pow(1-zn,2);
    const ft=0.1+0.9*Math.pow(zt,0.8);w*=ft;b*=Math.pow(ft,1.25);t*=ft;yc+=up*R*Math.pow(1-zt,1.4);
    let hump=0,bw=0;
    if(F.hump){const H=F.hump,u=(z-H.z0)/(H.z1-H.z0);if(u>-0.2&&u<1){const f=u<0?0:u<H.fr?Math.sqrt(1-Math.pow(1-u/H.fr,2)):1-sm(H.fr+0.55*(1-H.fr),1,u);hump=H.h*f}}
    if(F.bulge){const B=F.bulge,u=(z-B.z0)/(B.z1-B.z0);if(u>0&&u<1.05){const f=u<B.fr?Math.sqrt(Math.max(0,1-Math.pow(1-u/B.fr,2))):1-sm(B.tf||0.82,1.05,u);hump=Math.max(hump,B.h*f);bw=B.w*f}}
    return {w,t,b,yc,hump,bw}};
  const ring=(z,th)=>{const S=sec(z),c=Math.cos(th),s=Math.sin(th);
    if(s>=0){const k=Math.pow(Math.min(1,s*2.4),0.7);return [c*(S.w+S.bw*k),S.yc+s*(S.t+S.hump*Math.pow(s,F.hk||2.2))]}
    const fl=F.flat?Math.max(-1,Math.min(1,s*1.25)):s;return [c*S.w,S.yc+fl*S.b]};
  {const pos=[],uv=[],idx=[];
    for(let i=0;i<=NS;i++){const u=i/NS,z=-L/2+L*Math.pow(u,1)*1;
      for(let j=0;j<=NA;j++){const v=j/NA,th=-Math.PI/2+v*Math.PI*2,[x,y]=ring(z,th);pos.push(x,y,z);uv.push(u,v)}}
    for(let i=0;i<NS;i++)for(let j=0;j<NA;j++){const a=i*(NA+1)+j,b=a+NA+1;idx.push(a,a+1,b,b,a+1,b+1)}   // xarici üzlər (normal çölə)
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
    // alt tikişdə (θ=−90°) normalları birləşdir
    const N=geo.attributes.normal;for(let i=0;i<=NS;i++){const a=i*(NA+1),b=a+NA;const nx=(N.getX(a)+N.getX(b))/2,ny=(N.getY(a)+N.getY(b))/2,nz=(N.getZ(a)+N.getZ(b))/2;N.setXYZ(a,nx,ny,nz);N.setXYZ(b,nx,ny,nz)}
    const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:airLivery(P,sec,ring,lo),roughness:0.35,metalness:0.12}));m.name='fuselage';g.add(m)}
  const yTop=z=>{const S=sec(z);return S.yc+S.t+S.hump},yBot=z=>{const S=sec(z);return S.yc-S.b};
  const wingM=new THREE.MeshStandardMaterial({color:P.wingCol||0xd6dbe0,roughness:0.42,metalness:0.2}),
        bodyM=new THREE.MeshStandardMaterial({color:P.liv.body||0xffffff,roughness:0.33,metalness:0.1}),
        tailM=new THREE.MeshStandardMaterial({map:airFinTex(P),roughness:0.33,metalness:0.1}),
        darkM=new THREE.MeshStandardMaterial({color:0x22262b,roughness:0.6,metalness:0.4}),
        metM=new THREE.MeshStandardMaterial({color:0xb9bfc6,roughness:0.3,metalness:0.85});
  // ---- loft: kəsiklər (LE nöqtəsi, vətər istiqaməti, qalınlıq istiqaməti, vətər, nisbi qalınlıq) ----
  const NF=lo?7:12,foil=[];for(let i=0;i<=NF;i++){const x=0.5-0.5*Math.cos(Math.PI*i/NF);foil.push(x)}
  const naca=(x,t)=>5*t*(0.2969*Math.sqrt(x)-0.126*x-0.3516*x*x+0.2843*x*x*x-0.1036*x*x*x*x);
  const loft=(S,mat,cap,uvf)=>{const pos=[],uv=[],idx=[],M=foil.length*2-2;
    S.forEach((s,k)=>{for(let j=0;j<M;j++){const up=j<foil.length,x=up?foil[j]:foil[M-j],tt=naca(x,s.t)*(up?1:-(s.lw==null?1:s.lw));
        const p=s.le.clone().addScaledVector(s.cd,x*s.c).addScaledVector(s.td,tt*s.c);pos.push(p.x,p.y,p.z);uv.push(x,uvf?uvf(k,S.length):k/(S.length-1))}});
    for(let k=0;k<S.length-1;k++)for(let j=0;j<M;j++){const a=k*M+j,b=k*M+(j+1)%M,c=(k+1)*M+j,d=(k+1)*M+(j+1)%M;idx.push(a,c,b,b,c,d)}
    if(cap){const k=S.length-1,c0=pos.length/3;const s=S[k],cc=s.le.clone().addScaledVector(s.cd,s.c*0.4);pos.push(cc.x,cc.y,cc.z);uv.push(0.4,1);for(let j=0;j<M;j++)idx.push(c0,k*M+j,k*M+(j+1)%M)}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,mat);m.material.side=THREE.DoubleSide;g.add(m);return m};
  const V=(x,y,z)=>new THREE.Vector3(x,y,z),Z=V(0,0,1);
  // ---- qanad ----
  const W=P.wing,hs=W.span/2,rad=Math.PI/180,swp=Math.tan(W.sweep*rad),dih=Math.tan(W.dih*rad);
  const wy0=W.y*R,x0=Math.max(0.3,sec(W.z).w*0.85);
  const chordAt=x=>{const f=(x-x0)/(hs-x0);return f<W.kink?W.cr+(W.ck-W.cr)*f/W.kink:W.ck+(W.ct-W.ck)*(f-W.kink)/(1-W.kink)};
  const wAt=x=>({le:V(x,wy0+(x-x0)*dih,W.z+(x-x0)*swp),c:chordAt(x)});
  const tipSecs=s=>{const out=[],tp=wAt(hs),tw=W.tip||{};
    if(tw.type==='sharklet'||tw.type==='winglet'||tw.type==='scimitar'){const h=tw.h,n=lo?3:6,r=tw.r||h*0.45;
      for(let i=1;i<=n;i++){const a=i/n*Math.PI/2*(tw.cant==null?0.92:tw.cant),dx=r*Math.sin(a),dy=r*(1-Math.cos(a));
        out.push({le:V(s*(hs+dx),tp.le.y+dy,tp.le.z+dy*0.55+dx*0.3),c:tp.c*(1-0.35*i/n),t:0.09,x:1})}
      const last=out[out.length-1];out.push({le:V(last.le.x,tp.le.y+h,tp.le.z+h*0.85),c:tp.c*0.36,t:0.08,x:1})}
    return out};
  [1,-1].forEach(s=>{const S=[],n=lo?6:12;
    for(let i=0;i<=n;i++){const x=x0+(hs-x0)*i/n,w=wAt(x);S.push({le:V(s*w.le.x,w.le.y,w.le.z),c:w.c,t:(W.th||0.13)-0.04*i/n,cd:Z,td:V(0,1,0)})}
    tipSecs(s).forEach(q=>{const prev=S[S.length-1],dir=q.le.clone().sub(prev.le);const td=V(-dir.y*s,dir.x*s,0).normalize();q.td=td.y<0?td.negate():td;q.cd=Z;S.push(q)});
    loft(S,wingM,true);
    if(W.tip&&W.tip.type==='scimitar'){const tp=wAt(hs);loft([{le:V(s*(hs-0.05),tp.le.y+0.05,tp.le.z+tp.c*0.2),c:tp.c*0.7,t:0.09,cd:Z,td:V(s,0,0)},{le:V(s*(hs+0.12),tp.le.y-W.tip.down,tp.le.z+tp.c*0.62),c:tp.c*0.32,t:0.08,cd:Z,td:V(s,0,0)}],wingM,true)}
    // gövdə-qanad birləşmə örtüyü (belly fairing)
  });
  {const zc=W.z+W.cr*0.45,fl=W.cr*1.3,fw=sec(zc).w*(W.y>0?0.42:0.5),fh=W.y>0?0.9:R*0.22;const bf=new THREE.Mesh(new THREE.SphereGeometry(1,lo?12:24,lo?8:14),bodyM);bf.scale.set(fw,fh,fl/2);
    bf.position.set(0,W.y>0?yTop(zc)-fh*0.5:yBot(zc)+fh*0.78,zc);g.add(bf)}
  // ---- mühərriklər ----
  const fanTex=airFanTex();
  (P.eng||[]).forEach(E=>[1,-1].forEach(s=>{const w=wAt(E.x),er=E.r,el=E.len;
    const ex=s*E.x,ey=w.le.y-(E.drop==null?er*1.15:E.drop),ez=w.le.z-el*(E.fwd==null?0.62:E.fwd);
    const prof=[[er*0.86,0],[er*0.97,0.02*el],[er*1.0,0.08*el],[er*1.0,0.35*el],[er*0.86,0.78*el],[er*0.72,el]];
    const pts=prof.map(([r,z])=>new THREE.Vector2(r,z)),inner=[[er*0.84,el*0.9],[er*0.84,0.01*el]].map(([r,z])=>new THREE.Vector2(r,z));
    const nac=new THREE.LatheGeometry(pts.concat(inner),lo?14:32);nac.rotateX(Math.PI/2);
    const nm=new THREE.Mesh(nac,new THREE.MeshStandardMaterial({color:E.col||P.liv.eng||0xf2f4f6,roughness:0.3,metalness:0.15,side:THREE.DoubleSide}));nm.position.set(ex,ey,ez);g.add(nm);
    // ön kənar metal halqa
    const lip=new THREE.Mesh(new THREE.TorusGeometry(er*0.92,er*0.07,lo?4:8,lo?14:32),metM);lip.position.set(ex,ey,ez+0.01);g.add(lip);
    // fan diski (fırlanır) və konus
    const fan=new THREE.Mesh(new THREE.CircleGeometry(er*0.84,lo?14:32),new THREE.MeshStandardMaterial({map:fanTex,roughness:0.4,metalness:0.6}));fan.rotation.y=Math.PI;fan.position.set(ex,ey,ez+el*0.16);fan.name='fan';g.add(fan);
    const sp=new THREE.Mesh(new THREE.ConeGeometry(er*0.26,er*0.5,lo?10:20),new THREE.MeshStandardMaterial({color:0x2a2e33,roughness:0.35,metalness:0.6}));sp.rotation.x=-Math.PI/2;sp.position.set(ex,ey,ez+el*0.16-er*0.22);g.add(sp);
    // daxili kanal (qaranlıq)
    const duct=new THREE.Mesh(new THREE.CylinderGeometry(er*0.84,er*0.84,el*0.15,lo?14:28,1,true),darkM);duct.rotation.x=Math.PI/2;duct.position.set(ex,ey,ez+el*0.08);g.add(duct);
    // arxa: nüvə soplosu və konus
    const core=new THREE.LatheGeometry([[er*0.62,0],[er*0.58,el*0.18],[er*0.42,el*0.32]].map(([r,z])=>new THREE.Vector2(r,z)),lo?12:24);core.rotateX(Math.PI/2);
    const cm=new THREE.Mesh(core,metM);cm.position.set(ex,ey,ez+el*0.94);g.add(cm);
    const plug=new THREE.Mesh(new THREE.ConeGeometry(er*0.34,er*0.9,lo?10:18),darkM);plug.rotation.x=Math.PI/2;plug.position.set(ex,ey,ez+el*1.26+er*0.45);g.add(plug);
    // pilon: mühərrikin üstündən qanadın altına
    const pt=ey+er*0.95,pb=w.le.y-0.05;if(pb>pt)loft([{le:V(ex,pt,ez+el*0.25),c:el*0.85,t:0.16,cd:Z,td:V(1,0,0)},{le:V(ex,pb,w.le.z-0.2),c:w.c*0.9,t:0.12,cd:Z,td:V(1,0,0)}],wingM,false);
    else loft([{le:V(ex,pb,w.le.z-0.2),c:w.c*0.9,t:0.12,cd:Z,td:V(1,0,0)},{le:V(ex,pt,ez+el*0.25),c:el*0.85,t:0.16,cd:Z,td:V(1,0,0)}],wingM,false)}));
  // ---- üfüqi stabilizator ----
  {const T=P.htail,zr=T.z,yr=T.y!=null?sec(zr).yc+T.y*R:sec(zr).yc,xr=Math.max(0.2,sec(zr+T.cr*0.4).w*0.8),sw=Math.tan(T.sweep*rad),dh=Math.tan((T.dih||6)*rad);
    [1,-1].forEach(s=>{const S=[];for(let i=0;i<=(lo?2:4);i++){const f=i/(lo?2:4),x=xr+(T.span/2-xr)*f;S.push({le:V(s*x,yr+(x-xr)*dh,zr+(x-xr)*sw),c:T.cr+(T.ct-T.cr)*f,t:0.1,cd:Z,td:V(0,1,0)})}
      loft(S,P.liv.htailCol?new THREE.MeshStandardMaterial({color:P.liv.htailCol,roughness:0.35}):wingM,true);
      if(T.endplate){const e=S[S.length-1];loft([{le:V(e.le.x,e.le.y-T.endplate*0.25,e.le.z-0.3),c:e.c*1.3,t:0.09,cd:Z,td:V(1,0,0)},{le:V(e.le.x,e.le.y+T.endplate,e.le.z+e.c*0.35),c:e.c*0.6,t:0.08,cd:Z,td:V(1,0,0)}],tailM,true)}})}
  // ---- şaquli stabilizator (quyruq) + dorsal fin ----
  {const T=P.vtail,zr=T.z,yr=yTop(zr+T.cr*0.3)-0.25,sw=Math.tan(T.sweep*rad),S=[];
    for(let i=0;i<=(lo?2:4);i++){const f=i/(lo?2:4),h=T.h*f;S.push({le:V(0,yr+h,zr+h*sw),c:T.cr+(T.ct-T.cr)*f,t:0.11,cd:Z,td:V(1,0,0)})}
    loft(S,tailM,true,(k,n)=>k/(n-1));
    const dz=T.cr*0.9;loft([{le:V(0,yTop(zr-dz)-0.15,zr-dz),c:dz+T.cr*0.3,t:0.05,cd:Z,td:V(1,0,0)},{le:V(0,yr+T.h*0.18,zr+T.h*0.18*sw),c:T.cr*0.8,t:0.08,cd:Z,td:V(1,0,0)}],tailM,false)}
  // ---- əlavələr: An-124 şassi bortları, antenalar ----
  if(P.sponson){const S2=P.sponson;[1,-1].forEach(s=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,lo?10:20,lo?8:12),bodyM);
    m.scale.set(S2.w,S2.h,S2.l/2);m.position.set(s*(sec(S2.z).w*0.8),yBot(S2.z)+S2.h*0.9,S2.z);g.add(m)})}
  if(!lo){const an=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.22,0.3),darkM);an.position.set(0,yTop(-L*0.2)+0.15,-L*0.2);g.add(an);
    const an2=an.clone();an2.position.set(0,yBot(L*0.05)-0.12,L*0.05);g.add(an2)}
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  return g}

// ---- Livreya teksturası (gövdə): u = burundan quyruğa, v = altdan (0) sağ tərəf (0.25) üst (0.5) sol (0.75) alt (1) ----
function airLivery(P,sec,ring,lo){
  const L=P.L,R=P.R,LV=P.liv,W=lo?1024:4096,H=lo?256:1024,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const X=s=>s/L*W,Yv=v=>(1-v)*H,hx=h=>'#'+h.toString(16).padStart(6,'0');
  x.fillStyle=hx(LV.body||0xffffff);x.fillRect(0,0,W,H);
  // alt tərəf (qarın) bir az boz
  if(LV.belly!=null){x.fillStyle=hx(LV.belly);x.fillRect(0,Yv(0.13),W,Yv(0)-Yv(0.13));x.fillRect(0,0,W,Yv(0.87))}
  // panel xətləri
  x.strokeStyle='rgba(60,70,80,.16)';x.lineWidth=Math.max(1,W/2048);for(let s=2;s<L-2;s+=L/16){x.beginPath();x.moveTo(X(s),0);x.lineTo(X(s),H);x.stroke()}
  for(const v of [0.12,0.38,0.62,0.88]){x.beginPath();x.moveTo(0,Yv(v));x.lineTo(W,Yv(v));x.stroke()}
  // v-ni z-dən asılı hesabla: pəncərə hündürlüyü (gövdə mərkəzindən y) → bucaq
  // verilən hündürlüyün (y) gövdə kəsiyində hansı bucağa düşdüyünü tap → tekstur v
  const vAt=(s,yy,side)=>{const z=s-L/2;let bt=0,bd=1e9;for(let i=0;i<=72;i++){const th=-Math.PI/2+i/72*Math.PI,d=Math.abs(ring(z,th)[1]-yy);if(d<bd){bd=d;bt=th}}
    return side>0?0.25+bt/(2*Math.PI):0.75-bt/(2*Math.PI)};
  const rW=P.win||{},wy=(rW.y==null?0.18:rW.y)*R,wh=(rW.h||0.32)/(2*Math.PI*R),ww=X(rW.w||0.24),pitch=rW.p||0.53;
  // zolaq (cheatline) və alt rəng
  if(LV.stripe!=null)[1,-1].forEach(sd=>{const se=L-(P.fus.tail||R*3.4)*0.55;for(let s=R*1.4;s<se;s+=L/220){const v=vAt(s,sec(s-L/2).yc+wy-0.21*R,sd);x.fillStyle=hx(LV.stripe);x.fillRect(X(s),Yv(v)-H*0.012,X(L/220)+1,H*0.024);
    if(LV.stripe2!=null){x.fillStyle=hx(LV.stripe2);x.fillRect(X(s),Yv(v)+(sd>0?H*0.02:-H*0.03),X(L/220)+1,H*0.01)}}});
  // sərnişin pəncərələri
  if(!P.cargo)[1,-1].forEach(sd=>{for(let s=rW.s0||R*2.6;s<L-(rW.e||R*3.2);s+=pitch){if((P.doors||[]).some(d=>Math.abs(d-s)<0.75))continue;const v=vAt(s,sec(s-L/2).yc+wy,sd);
    x.fillStyle='#1b2430';x.beginPath();const px=X(s),py=Yv(v),rw=ww/2,rh=wh*H/2;x.ellipse(px,py,rw,rh,0,0,7);x.fill();x.fillStyle='rgba(140,170,200,.35)';x.beginPath();x.ellipse(px-rw*0.2,py-rh*0.3,rw*0.45,rh*0.35,0,0,7);x.fill()}});
  // upper-deck pəncərələri (747)
  if(P.udWin)[1,-1].forEach(sd=>{for(let s=P.udWin[0];s<P.udWin[1];s+=pitch){const S=sec(s-L/2),v=vAt(s,S.yc+S.t+S.hump*0.75,sd);x.fillStyle='#1b2430';x.beginPath();x.ellipse(X(s),Yv(v),ww/2,wh*H/2,0,0,7);x.fill()}});
  // qapılar
  (P.doors||[]).forEach(s=>[1,-1].forEach(sd=>{const yc0=sec(s-L/2).yc,v0=vAt(s,yc0+wy-0.95,sd),v1=vAt(s,yc0+wy+0.95,sd),px=X(s-0.42),pw=X(0.84),y0=Yv(Math.max(v0,v1)),y1=Yv(Math.min(v0,v1));
    x.strokeStyle='rgba(50,58,66,.75)';x.lineWidth=Math.max(1.5,W/1400);x.beginPath();x.roundRect?x.roundRect(px,y0,pw,y1-y0,pw*0.18):x.rect(px,y0,pw,y1-y0);x.stroke();
    const vw=vAt(s,yc0+wy+0.15,sd);x.fillStyle='#1b2430';x.beginPath();x.ellipse(X(s),Yv(vw),ww*0.42,wh*H*0.42,0,0,7);x.fill()}));
  // kokpit şüşələri
  {const ck=P.ck||{},s0=ck.s||R*0.62,cy=(ck.y==null?0.34:ck.y)*R;
    [1,-1].forEach(sd=>{x.fillStyle='#10161d';const pane=(sa,sb,ya,yb,yc2,yd)=>{const p=[[sa,ya],[sb,yb],[sb,yd],[sa,yc2]].map(([s,y])=>[X(s),Yv(vAt(s,y,sd))]);
        x.beginPath();x.moveTo(...p[0]);p.slice(1).forEach(q=>x.lineTo(...q));x.closePath();x.fill();x.strokeStyle='rgba(120,130,140,.6)';x.lineWidth=Math.max(1,W/1600);x.stroke()};
      pane(s0,s0+R*0.36,cy,cy-0.05*R,cy+0.42*R,cy+0.3*R);
      pane(s0+R*0.42,s0+R*0.72,cy-0.05*R,cy-0.08*R,cy+0.3*R,cy+0.24*R);
      pane(s0+R*0.78,s0+R*0.96,cy-0.08*R,cy-0.08*R,cy+0.22*R,cy+0.18*R);
      // ön şüşə (üstə doğru)
      // ön şüşə: yan şüşənin önündən gövdənin yuxarı-ön hissəsinə (yan baxışda üçbucaq kimi görünür)
      const p=[[s0-R*0.02,cy+0.42*R],[s0+R*0.3,cy+0.32*R],[s0+R*0.18,cy+(ck.wt||0.62)*R],[s0-R*0.16,cy+(ck.wt||0.62)*0.97*R]].map(([s,y])=>[X(s),Yv(vAt(s,y,sd))]);
      x.beginPath();x.moveTo(...p[0]);p.slice(1).forEach(q=>x.lineTo(...q));x.closePath();x.fill()})}
  // yazı: aviaşirkətin adı (sağda güzgü, solda tərsinə — gövdəyə düzgün oxunur)
  if(LV.title){const s=LV.titleS||L*0.3,fs=H*0.065;[1,-1].forEach(sd=>{const v=vAt(s,wy+0.62*R*0.7,sd);x.save();x.translate(X(s),Yv(v));x.scale(sd>0?-1:1,sd>0?1:-1);
    x.font=`800 ${fs}px Inter,Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillStyle=hx(LV.titleCol||0x0b2a4a);x.fillText(LV.title,0,0);x.restore()})}
  // mühərrik isti izi yox; quyruq konusu bir az tünd
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t}
// Quyruq teksturası: tünd göy fon + ağ dalğa
function airFinTex(P){const LV=P.liv,c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),hx=h=>'#'+h.toString(16).padStart(6,'0');
  x.fillStyle=hx(LV.tail||0x0b2a4a);x.fillRect(0,0,256,256);
  if(LV.tailArt!==false){x.fillStyle=hx(LV.stripe||0x00b5e2);x.beginPath();x.moveTo(0,190);x.bezierCurveTo(80,120,150,210,256,120);x.lineTo(256,160);x.bezierCurveTo(150,240,90,160,0,226);x.closePath();x.fill();
    x.fillStyle='#ffffff';x.beginPath();x.arc(110,92,26,0,7);x.fill();x.fillStyle=hx(LV.tail||0x0b2a4a);x.beginPath();x.arc(122,86,21,0,7);x.fill()}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
function airFanTex(){if(airFanTex.t)return airFanTex.t;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  x.fillStyle='#1a1d21';x.fillRect(0,0,256,256);x.translate(128,128);
  for(let i=0;i<22;i++){x.rotate(Math.PI*2/22);const g=x.createLinearGradient(0,0,0,-124);g.addColorStop(0,'#5d646c');g.addColorStop(1,'#9aa3ac');x.fillStyle=g;x.beginPath();x.moveTo(-4,-20);x.quadraticCurveTo(14,-70,6,-124);x.lineTo(-8,-124);x.quadraticCurveTo(-2,-70,-12,-20);x.closePath();x.fill()}
  return airFanTex.t=new THREE.CanvasTexture(c)}
