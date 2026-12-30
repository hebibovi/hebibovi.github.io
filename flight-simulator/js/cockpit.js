// ================= 3D KOKPİT — yüksək detallı (Airbus tipli, orijinal dizayn) =================
// Lokal koordinatlar (metr): x sağ, y yuxarı, -z irəli. Kapitanın gözü (-0.55,0,0).
let CKS=1; // ekran canvaslarının həll çarpanı (qrafika keyfiyyətinə görə)
function ckCanvas(w,h,S){S=S||1;const c=document.createElement('canvas');c.width=Math.round(w*S);c.height=Math.round(h*S);const t=new THREE.CanvasTexture(c);if(S!==1)c.getContext('2d').setTransform(S,0,0,S,0,0);
  t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.encoding=THREE.sRGBEncoding;return {c,x:c.getContext('2d'),t}}
function ckStatic(w,h,draw){const o=ckCanvas(w,h);draw(o.x,w,h);o.t.needsUpdate=true;return o.t}
// Qabarıq düymə (canvas)
function ckBtn(x,px,py,w,h,top,bot,lt,lb){const g=x.createLinearGradient(px,py,px,py+h);g.addColorStop(0,'#3a4048');g.addColorStop(1,'#15181c');x.fillStyle=g;x.fillRect(px,py,w,h);
  x.strokeStyle='#05070a';x.lineWidth=1.5;x.strokeRect(px+0.5,py+0.5,w-1,h-1);x.fillStyle='rgba(255,255,255,.12)';x.fillRect(px+1,py+1,w-2,2);
  x.font=`bold ${Math.round(h*0.22)}px Arial`;x.textAlign='center';
  if(top){x.fillStyle=top==='on'?'#3fb0ff':'#22262b';x.fillRect(px+4,py+4,w-8,h*0.36);if(lt){x.fillStyle=top==='on'?'#07121c':'#555b63';x.fillText(lt,px+w/2,py+4+h*0.27)}}
  if(bot){x.fillStyle=bot==='flt'?'#ffb000':bot==='on'?'#2ee86a':'#22262b';x.fillRect(px+4,py+h*0.54,w-8,h*0.36);if(lb){x.fillStyle=bot==='off'?'#555b63':'#111';x.fillText(lb,px+w/2,py+h*0.54+h*0.27)}}}
function ckPanelBg(x,w,h,c){x.fillStyle=c||'#56636f';x.fillRect(0,0,w,h);for(let i=0;i<w*h/30;i++){x.fillStyle=`rgba(${Math.random()<0.5?0:255},${Math.random()<0.5?0:255},255,${Math.random()*0.035})`;x.fillRect(Math.random()*w,Math.random()*h,2,2)}}
function ckScrew(x,px,py,r){x.fillStyle='#2a3036';x.beginPath();x.arc(px,py,r,0,7);x.fill();x.strokeStyle='#8a949e';x.lineWidth=1;x.beginPath();x.moveTo(px-r*0.7,py);x.lineTo(px+r*0.7,py);x.stroke()}

// Pəncərə çərçivəsi: 4 küncün müstəvisində xarici çoxbucaq (margin qədər böyük) və yumru künclü deşik (inset qədər içəri), qalınlıq + faska
function ckOffset(P,d){const n=P.length,L=[];for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],ex=b.x-a.x,ey=b.y-a.y,l=Math.hypot(ex,ey)||1,nx=ey/l,ny=-ex/l;L.push([a.x+nx*d,a.y+ny*d,ex,ey])}
  const out=[];for(let i=0;i<n;i++){const A=L[(i+n-1)%n],B=L[i],den=A[2]*B[3]-A[3]*B[2];if(Math.abs(den)<1e-9){out.push(new THREE.Vector2(B[0],B[1]));continue}
    const t=((B[0]-A[0])*B[3]-(B[1]-A[1])*B[2])/den;out.push(new THREE.Vector2(A[0]+A[2]*t,A[1]+A[3]*t))}return out}
function ckLiner(g,c4,margin,inset,rad,mat){
  const o=c4[0],ex=c4[1].clone().sub(o).normalize(),n=new THREE.Vector3().crossVectors(ex,c4[3].clone().sub(o)).normalize(),ey=new THREE.Vector3().crossVectors(n,ex);
  let P=c4.map(p=>{const d=p.clone().sub(o);return new THREE.Vector2(d.dot(ex),d.dot(ey))});
  let ar=0;for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4];ar+=a.x*b.y-b.x*a.y}if(ar<0)P=P.reverse();   // CCW: müsbət offset xaricə
  const O=ckOffset(P,margin),I=ckOffset(P,-inset);   // CCW-də sağ normal xaricə baxır: + böyüdür, − kiçildir
  const sh=new THREE.Shape(O),hole=new THREE.Path();
  for(let i=0;i<4;i++){const p=I[i],a=I[(i+3)%4],b=I[(i+1)%4],da=a.clone().sub(p),db=b.clone().sub(p),r=Math.min(rad,da.length()*0.45,db.length()*0.45);
    const p1=p.clone().add(da.normalize().multiplyScalar(r)),p2=p.clone().add(db.normalize().multiplyScalar(r));i?hole.lineTo(p1.x,p1.y):hole.moveTo(p1.x,p1.y);hole.quadraticCurveTo(p.x,p.y,p2.x,p2.y)}
  sh.holes.push(hole);
  const geo=new THREE.ExtrudeGeometry(sh,{depth:0.02,bevelEnabled:true,bevelThickness:0.012,bevelSize:0.014,bevelSegments:2,curveSegments:5});
  // kokpitin içinə doğru: normal mərkəzə baxmırsa çevir
  const cen=new THREE.Vector3(0,0.1,0);let nn=n.clone();if(nn.dot(cen.clone().sub(o))<0)nn.negate();
  geo.applyMatrix4(new THREE.Matrix4().makeBasis(ex,ey,n));
  const m=new THREE.Mesh(geo,mat);m.position.copy(o).addScaledVector(nn,0.012);g.add(m);return m}
function buildCockpit(){
  const g=new THREE.Group();
  const M=(c,o,e)=>{const m=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.82,metalness:0.05},o||{}));m.emissive=new THREE.Color(c).multiplyScalar(e==null?0.32:e);return m};
  const D=(tex,o)=>{const m=new THREE.MeshStandardMaterial(Object.assign({map:tex,roughness:0.8,metalness:0.0,emissiveMap:tex,emissive:new THREE.Color(0x777777)},o||{}));return m};
  const panel=M(0x56636f),panelD=M(0x46525d),dark=M(0x1e2226,{roughness:0.9}),frame=M(0x6e7882,{roughness:0.55}),wall=M(0x88919a,{roughness:0.9},0.16),
        knob=M(0x1a1c1f,{roughness:0.45,metalness:0.3},0.15),knobW=M(0xe6e9ec,{roughness:0.4},0.3),chrome=M(0xbfc6cc,{roughness:0.25,metalness:0.85},0.2),
        black=new THREE.MeshBasicMaterial({color:0x040506}),red=M(0xc81e1e,{roughness:0.4},0.5),yel=M(0xe6b800,{roughness:0.5},0.4);
  const fabric=D(ckStatic(256,256,(x,w,h)=>{x.fillStyle='#2b3748';x.fillRect(0,0,w,h);for(let i=0;i<9000;i++){x.fillStyle=`rgba(${Math.random()<.5?0:200},${Math.random()<.5?20:210},${Math.random()<.5?40:255},${Math.random()*0.12})`;x.fillRect(Math.random()*w,Math.random()*h,1,2)}
    x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=3;for(let y=32;y<h;y+=64){x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke()}}),{roughness:0.95,emissive:new THREE.Color(0x444444)});
  const carpet=D(ckStatic(256,256,(x,w,h)=>{x.fillStyle='#24282d';x.fillRect(0,0,w,h);for(let i=0;i<12000;i++){const v=20+Math.random()*30|0;x.fillStyle=`rgb(${v},${v+2},${v+6})`;x.fillRect(Math.random()*w,Math.random()*h,1,1)}}),{roughness:1});
  carpet.map.wrapS=carpet.map.wrapT=THREE.RepeatWrapping;carpet.map.repeat.set(4,4);
  const box=(w,h,d,mat,x,y,z,par,rx)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);if(rx)m.rotation.x=rx;(par||g).add(m);return m};
  const rb=(w,h,d,r,mat,x,y,z,par,rx)=>{const m=rbox(w,h,d,r,mat,x,y,z);if(rx)m.rotation.x=rx;(par||g).add(m);return m};
  const plate=(w,h,mat,x,y,z,par,rx,ry)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.position.set(x,y,z);if(rx)m.rotation.x=rx;if(ry)m.rotation.y=ry;(par||g).add(m);return m};
  const scrMat=t=>new THREE.MeshBasicMaterial({map:t,toneMapped:false});
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const beam=(a,b,w,d,mat)=>{const v=V().subVectors(b,a),L=v.length(),m=new THREE.Mesh(new THREE.CylinderGeometry(w/2,w/2,L,8),mat);m.scale.z=d/w;m.position.copy(a).add(b).multiplyScalar(0.5);m.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());g.add(m);return m};
  const quad=(pts,mat)=>{const G=new THREE.BufferGeometry(),P=[];[0,1,2,0,2,3].forEach(i=>P.push(pts[i].x,pts[i].y,pts[i].z));G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
    G.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));G.computeVertexNormals();const m=new THREE.Mesh(G,mat);g.add(m);return m};
  const knobAt=(par,x,y,z,r,h,mat,flat)=>{const k=new THREE.Group();k.position.set(x,y,z);par.add(k);
    const a=new THREE.Mesh(new THREE.CylinderGeometry(r*1.25,r*1.3,h*0.35,20),knob);a.rotation.x=Math.PI/2;a.position.z=h*0.17;k.add(a);
    const b=new THREE.Mesh(new THREE.CylinderGeometry(r*0.92,r,h,flat?4:18),mat||knob);b.rotation.x=Math.PI/2;b.position.z=h*0.5+h*0.17;k.add(b);
    const c=new THREE.Mesh(new THREE.CylinderGeometry(r*0.25,r*0.25,0.002,8),knobW);c.rotation.x=Math.PI/2;c.position.set(0,r*0.6,h*1.18);k.add(c);return k};
  const glare=ckStatic(64,64,(x,w,h)=>{const gr=x.createLinearGradient(0,0,w,h);gr.addColorStop(0,'rgba(255,255,255,.10)');gr.addColorStop(0.45,'rgba(255,255,255,.02)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,w,h)});
  const glareM=new THREE.MeshBasicMaterial({map:glare,transparent:true,depthWrite:false,toneMapped:false});

  // ---- Ekran canvasları (yüksək həll) ----
  CKS=typeof GFXQ!=='undefined'&&GFXQ?(GFXQ.ck||1.5):1.5;
  CKP.pfd=ckCanvas(512,512,CKS);CKP.nd=ckCanvas(512,512,CKS);CKP.ecam=ckCanvas(512,512,CKS);CKP.sd=ckCanvas(512,512,CKS);CKP.fcu=ckCanvas(1024,96,CKS);CKP.mcdu=ckCanvas(256,192,CKS*1.5);
  CKP.pfdT=CKP.pfd.t;CKP.ndT=CKP.nd.t;
  const bezelT=ckStatic(256,256,(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#2f353b');gr.addColorStop(1,'#1b1f23');x.fillStyle=gr;x.fillRect(0,0,w,h);
    x.strokeStyle='rgba(255,255,255,.18)';x.lineWidth=2;x.strokeRect(3,3,w-6,h-6);x.fillStyle='#000';x.fillRect(20,20,w-40,h-40);
    [[10,10],[w-10,10],[10,h-10],[w-10,h-10]].forEach(([a,b])=>ckScrew(x,a,b,4));x.fillStyle='#bfc6cc';x.font='bold 9px Arial';x.textAlign='center';x.fillText('BRT',w-11,h/2-8);
    x.fillStyle='#111';x.beginPath();x.arc(w-11,h/2+4,6,0,7);x.fill()});
  const bezelM=D(bezelT,{roughness:0.5,emissive:new THREE.Color(0x555555)});
  const disp=(par,x,y,tex,s)=>{s=s||0.205;plate(s*1.24,s*1.24,bezelM,x,y,0.002,par);const sm=plate(s,s,scrMat(tex),x,y,0.004,par);plate(s,s,glareM,x,y,0.006,par);return sm};

  // ---- Əsas alət paneli ----
  const P=new THREE.Group();P.position.set(0,-0.36,-0.8);P.rotation.x=-0.22;g.add(P);
  rb(2.34,0.42,0.08,0.03,panel,0,0,-0.042,P);
  const mainT=ckStatic(1024,192,(x,w,h)=>{ckPanelBg(x,w,h);x.fillStyle='#e8ecef';x.font='bold 11px Arial';x.textAlign='center';
    [[180,'MASTER WARN','#c81e1e'],[230,'MASTER CAUT','#ffb000'],[w-230,'MASTER CAUT','#ffb000'],[w-180,'MASTER WARN','#c81e1e']].forEach(([px,l,c])=>{x.fillStyle='#14171a';x.fillRect(px-20,12,40,26);x.fillStyle=c;x.globalAlpha=0.35;x.fillRect(px-17,15,34,20);x.globalAlpha=1;x.fillStyle='#ddd';x.font='bold 7px Arial';x.fillText(l,px,48)});
    for(let i=0;i<14;i++)ckScrew(x,30+i*(w-60)/13,h-8,3);});
  plate(2.3,0.42*0.42/0.42*0.42,D(mainT),0,0,0.001,P);
  disp(P,-0.70,0.0,CKP.pfd.t);disp(P,-0.43,0.0,CKP.nd.t);disp(P,0,0.0,CKP.ecam.t);disp(P,0.43,0.0,CKP.nd.t);disp(P,0.70,0.0,CKP.pfd.t);
  // ehtiyat cihaz (ISIS) + saat
  {const isis=plate(0.075,0.075,scrMat(CKP.pfd.t),-0.215,-0.135,0.006,P);plate(0.095,0.095,bezelM,-0.215,-0.135,0.003,P);
   const clk=ckStatic(128,128,(x,w,h)=>{x.fillStyle='#111';x.fillRect(0,0,w,h);x.strokeStyle='#ddd';x.lineWidth=3;x.beginPath();x.arc(64,64,54,0,7);x.stroke();for(let i=0;i<12;i++){const a=i/12*Math.PI*2;x.beginPath();x.moveTo(64+Math.sin(a)*46,64-Math.cos(a)*46);x.lineTo(64+Math.sin(a)*54,64-Math.cos(a)*54);x.stroke()}x.fillStyle='#ffb000';x.font='bold 16px monospace';x.textAlign='center';x.fillText('UTC',64,92)});
   plate(0.07,0.07,D(clk),0.215,-0.135,0.004,P)}
  // dizlər altı panel
  box(2.3,0.42,0.04,panelD,0,-0.79,-0.84);
  // ---- Mərkəz aşağı panel: aşağı ECAM, şassi qolu, autobrake ----
  const Cp=new THREE.Group();Cp.position.set(0,-0.67,-0.69);Cp.rotation.x=-0.6;g.add(Cp);
  rb(0.66,0.34,0.07,0.025,panel,0,0,-0.036,Cp);
  const cpT=ckStatic(512,256,(x,w,h)=>{ckPanelBg(x,w,h);x.fillStyle='#e8ecef';x.font='bold 12px Arial';x.textAlign='center';x.fillText('LDG GEAR',64,24);x.fillText('AUTO/BRK',448,24);
    x.fillStyle='#14171a';x.fillRect(48,36,32,170);x.strokeStyle='#888';x.strokeRect(48,36,32,170);x.fillStyle='#e8ecef';x.font='bold 10px Arial';x.fillText('UP',100,52);x.fillText('DOWN',104,198);
    ['LO','MED','MAX'].forEach((l,i)=>ckBtn(x,412,40+i*58,72,48,null,i===0?'on':'off',null,l));});
  plate(0.64,0.32,D(cpT),0,0,0.001,Cp);
  disp(Cp,0,0,CKP.sd.t,0.215);
  CKP.lever=new THREE.Group();CKP.lever.position.set(-0.258,0,0.01);Cp.add(CKP.lever);
  box(0.012,0.012,0.07,chrome,0,0,0.035,CKP.lever);const wh=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.04,24),knobW);wh.rotation.z=Math.PI/2;wh.position.set(0,0,0.075);CKP.lever.add(wh);
  CKP.glights=[-1,0,1].map(i=>{const m=new THREE.Mesh(new THREE.BoxGeometry(0.028,0.018,0.006),new THREE.MeshBasicMaterial({color:0x103010,toneMapped:false}));m.position.set(-0.17+i*0.034,0.12,0.004);Cp.add(m);return m});

  // ---- Glareshield + FCU + EFIS ----
  rb(2.52,0.075,0.4,0.035,dark,0,-0.135,-0.84);
  rb(2.4,0.03,0.05,0.012,panelD,0,-0.222,-0.66);
  rb(1.02,0.1,0.07,0.015,panel,0,-0.158,-0.67);
  plate(1.0,0.094,scrMat(CKP.fcu.t),0,-0.158,-0.634);
  [[-0.36],[-0.12],[0.15],[0.37]].forEach(([fx])=>knobAt(g,fx,-0.187,-0.637,0.013,0.016));
  const efT=ckStatic(256,96,(x,w,h)=>{ckPanelBg(x,w,h,'#4e5a65');x.fillStyle='#e8ecef';x.font='bold 10px Arial';x.textAlign='center';x.fillText('QNH  BARO',50,14);x.fillText('ND MODE  RANGE',170,14);
    ['FD','LS'].forEach((l,i)=>ckBtn(x,8+i*42,60,36,30,null,'off',null,l));['CSTR','WPT','VOR','NDB','ARPT'].forEach((l,i)=>ckBtn(x,104+i*30,64,28,26,null,i===4?'on':'off',null,l));
    x.fillStyle='#14171a';x.fillRect(16,22,60,30);x.fillStyle='#ffb000';x.font='bold 14px monospace';x.fillText('STD',46,43)});
  [-1,1].forEach(s=>{rb(0.3,0.1,0.07,0.015,panel,s*0.72,-0.158,-0.67);plate(0.29,0.094,D(efT,{emissive:new THREE.Color(0x888888)}),s*0.72,-0.158,-0.634);
    knobAt(g,s*0.72-0.1,-0.17,-0.633,0.012,0.014);knobAt(g,s*0.72+0.02,-0.17,-0.633,0.011,0.014,knob,true);knobAt(g,s*0.72+0.1,-0.17,-0.633,0.011,0.014);
    // Master warn/caution düymələri
    box(0.034,0.03,0.012,red,s*0.54,-0.14,-0.64);box(0.034,0.03,0.012,yel,s*0.54,-0.176,-0.64)});

  // ---- Pəncərə çərçivələri, şüşələr, silgəclər ----
  beam(V(0,-0.12,-0.98),V(0,0.42,-0.56),0.06,0.05,frame);
  beam(V(-1.06,-0.11,-0.94),V(1.06,-0.11,-0.94),0.05,0.09,dark);
  beam(V(-0.96,0.43,-0.53),V(0.96,0.43,-0.53),0.1,0.08,frame);
  const glass=new THREE.MeshBasicMaterial({color:0xb8d4e6,transparent:true,opacity:0.06,depthWrite:false,side:THREE.DoubleSide});glass.userData.glass=1;
  const liner=M(0x5d6670,{roughness:0.7,side:THREE.DoubleSide},0.22);
  [-1,1].forEach(s=>{
    beam(V(s*1.06,-0.12,-0.92),V(s*0.96,0.43,-0.52),0.09,0.06,frame);
    beam(V(s*1.25,-0.1,-0.35),V(s*1.16,0.43,-0.2),0.08,0.06,frame);
    beam(V(s*1.25,-0.1,0.5),V(s*1.16,0.43,0.5),0.15,0.07,frame);
    beam(V(s*1.16,0.43,-0.52),V(s*1.16,0.43,0.7),0.09,0.09,frame);
    beam(V(s*1.07,-0.1,-0.93),V(s*1.25,-0.1,0.7),0.07,0.09,frame);
    quad([V(s*0.03,-0.11,-0.975),V(s*1.04,-0.105,-0.93),V(s*0.96,0.425,-0.525),V(s*0.03,0.42,-0.56)],glass);
    quad([V(s*1.07,-0.1,-0.9),V(s*1.25,-0.1,-0.35),V(s*1.16,0.43,-0.2),V(s*0.97,0.43,-0.52)],glass);
    quad([V(s*1.25,-0.1,-0.33),V(s*1.25,-0.1,0.48),V(s*1.16,0.43,0.48),V(s*1.16,0.43,-0.2)],glass);
    // qəlibli pəncərə çərçivəsi (liner): qalın, yumru künclü, kənarı fasonlu — real kokpitdəki kimi
    ckLiner(g,[V(s*0.03,-0.11,-0.975),V(s*1.04,-0.105,-0.93),V(s*0.96,0.425,-0.525),V(s*0.03,0.42,-0.56)],0.13,0.045,0.08,liner);
    ckLiner(g,[V(s*1.07,-0.1,-0.9),V(s*1.25,-0.1,-0.35),V(s*1.16,0.43,-0.2),V(s*0.97,0.43,-0.52)],0.12,0.06,0.08,liner);
    ckLiner(g,[V(s*1.25,-0.1,-0.33),V(s*1.25,-0.1,0.48),V(s*1.16,0.43,0.48),V(s*1.16,0.43,-0.2)],0.12,0.16,0.09,liner);
    // silgəc (çölündə, park vəziyyəti)
    const wp=new THREE.Group();wp.position.set(s*0.5,-0.1,-1.01);wp.rotation.z=s*0.08;g.add(wp);box(0.62,0.012,0.012,knob,-s*0.31,0.01,0,wp);box(0.5,0.02,0.006,dark,-s*0.33,0.024,-0.004,wp);
    const pv=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.022,0.03,12),knob);pv.rotation.x=Math.PI/2;wp.add(pv);
    // günlük (yığılmış)
    const sv=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.008,0.24),new THREE.MeshStandardMaterial({color:0x2a2418,transparent:true,opacity:0.7,roughness:0.3}));sv.position.set(s*1.0,0.41,-0.2);sv.rotation.z=-s*0.25;g.add(sv);
    // aşağı divar, yan konsol, yuxarı divar
    rb(0.08,0.95,2.3,0.03,wall,s*1.29,-0.58,0.15);
    rb(0.34,0.1,0.95,0.03,panel,s*1.06,-0.52,-0.1);
    rb(0.08,0.5,2.2,0.03,wall,s*1.23,0.7,0.2);
    rb(0.08,0.62,0.84,0.02,wall,s*1.27,0.17,0.88);   // pəncərə ilə arxa divar arasındakı boşluq
  });
  // ehtiyat kompas (mərkəz dirəkdə)
  {const cg=new THREE.Group();cg.position.set(0,0.33,-0.6);g.add(cg);rb(0.09,0.07,0.07,0.012,dark,0,0,0,cg);
   const ct=ckStatic(128,64,(x,w,h)=>{x.fillStyle='#e9e2c8';x.fillRect(0,0,w,h);x.fillStyle='#111';x.font='bold 22px Arial';x.textAlign='center';['W','30','33','N','3','6','E'].forEach((l,i)=>x.fillText(l,i*21+1,42));x.fillStyle='#d00';x.fillRect(w/2-1,0,2,h)});
   plate(0.06,0.032,D(ct),0,0,0.037,cg)}

  // ---- Tavan + overhead panel ----
  box(2.5,0.05,1.6,wall,0,0.53,0.15);
  // Tam bağlı tavan qabığı: ön şüşənin üstü, yan pəncərələrin üstü və tavan arasında heç bir boşluq qalmır (yuxarı baxanda göy görünmürdü)
  const wallD=wall.clone();wallD.side=THREE.DoubleSide;
  box(2.75,0.06,2.4,wall,0,0.64,0.15);                       // əsas tavan qabığı
  box(2.7,0.2,0.42,wall,0,0.54,-0.74);                        // ön qaş (şüşənin üst kənarından tavana)
  [-1,1].forEach(s=>{box(0.22,0.22,2.3,wall,s*1.25,0.54,0.2);  // yan qaşlar
    quad([V(s*0.96,0.44,-0.53),V(s*1.16,0.44,-0.2),V(s*1.16,0.66,-0.2),V(s*0.96,0.66,-0.53)],wallD)});
  {const oh=new THREE.Group();oh.position.set(0,0.47,0.02);oh.rotation.x=Math.PI/2-0.25;g.add(oh);
   rb(1.02,1.08,0.06,0.02,panel,0,0,0.03,oh);
   const ot=ckStatic(1024,1024,(x,w,h)=>{ckPanelBg(x,w,h);x.textAlign='center';
     const sys=[['ADIRS','IR 1','IR 3','IR 2'],['FLT CTL','ELAC 1','SEC 1','FAC 1'],['EVAC','COMMAND','HORN','CAPT'],['GPWS','SYS','G/S','TERR'],['FIRE ENG 1','AGENT 1','AGENT 2','TEST'],['HYD','ENG 1','ELEC','ENG 2'],['FIRE ENG 2','AGENT 1','AGENT 2','TEST'],
       ['FUEL','L TK 1','CTR','R TK 1'],['FUEL','L TK 2','X FEED','R TK 2'],['ELEC','BAT 1','BAT 2','EXT PWR'],['ELEC','GEN 1','APU GEN','GEN 2'],['AIR COND','PACK 1','HOT AIR','PACK 2'],['BLEED','ENG 1','APU','ENG 2'],['ANTI ICE','WING','ENG 1','ENG 2'],
       ['APU','MASTER','START','FIRE'],['CABIN PRESS','MODE','LDG ELEV','DITCH'],['VENT','BLOWER','EXTRACT','CAB FANS'],['PROBE','WINDOW','HEAT','AUTO'],['EXT LT','STROBE','BEACON','WING'],['EXT LT','NAV','RWY TURN','LAND'],['INT LT','DOME','ANN LT','OVHD']];
     const cols=4,cw=(w-40)/cols,rh=(h-90)/6;
     sys.forEach((s,i)=>{const c=i%cols,r=Math.floor(i/cols),px=20+c*cw,py=20+r*rh;x.strokeStyle='#e8ecef';x.lineWidth=2;x.beginPath();x.moveTo(px+6,py+14);x.lineTo(px+cw-6,py+14);x.stroke();
       x.fillStyle='#56636f';x.fillRect(px+cw/2-60,py+4,120,20);x.fillStyle='#fff';x.font='bold 15px Arial';x.fillText(s[0],px+cw/2,py+20);
       for(let b=0;b<3;b++){const bw=cw/3-14,bx2=px+8+b*(cw/3);x.fillStyle='#e8ecef';x.font='bold 11px Arial';x.fillText(s[b+1],bx2+bw/2,py+42);
         const k=(i*3+b)%7;ckBtn(x,bx2+(bw-58)/2,py+50,58,58,k===2?'on':'off',k===5?'flt':'off',k===2?'ON':'',k===5?'FAULT':'OFF')}
       ckScrew(x,px+6,py+rh-8,3);ckScrew(x,px+cw-8,py+rh-8,3)});
     x.fillStyle='#1b1f23';x.fillRect(20,h-68,w-40,52);x.fillStyle='#e8ecef';x.font='bold 18px Arial';x.fillText('SEAT BELTS        NO SMOKING        EMER EXIT LT        CALLS        RAIN RPLNT',w/2,h-36)});
   plate(1.0,1.06,D(ot,{emissive:new THREE.Color(0x8a8a8a)}),0,0,0.061,oh)}
  // dome işığı
  {const dm=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.012,20),new THREE.MeshBasicMaterial({color:0xfff6e0,toneMapped:false}));dm.position.set(0,0.5,0.62);g.add(dm)}

  // ---- Pedestal: MCDU, qaz qolları, flap, spoyler, mühərrik açarları, radio panellər ----
  rb(0.46,0.46,1.02,0.03,panel,0,-0.79,-0.05);
  const pedT=ckStatic(256,512,(x,w,h)=>{ckPanelBg(x,w,h);x.textAlign='center';x.fillStyle='#e8ecef';x.font='bold 11px Arial';
    x.fillStyle='#14171a';x.fillRect(110,20,36,150);x.fillRect(30,20,14,130);x.fillRect(212,20,14,130);
    x.fillStyle='#e8ecef';['TOGA','FLX','CL','IDLE','REV'].forEach((l,i)=>x.fillText(l,175,34+i*30));x.fillText('SPEED BRAKE',37,164);x.fillText('FLAPS',219,164);
    ['0','1','2','3','FULL'].forEach((l,i)=>x.fillText(l,244,30+i*28));
    x.fillStyle='#1b1f23';x.fillRect(60,190,136,60);x.fillStyle='#e8ecef';x.fillText('ENG 1    MASTER    ENG 2',128,205);x.fillText('CRANK   NORM   IGN/START',128,244);
    for(let r=0;r<2;r++){const py=270+r*110;x.fillStyle='#1b1f23';x.fillRect(14,py,228,96);x.fillStyle='#e8ecef';x.font='bold 10px Arial';x.fillText('RADIO MANAGEMENT',128,py+12);
      x.fillStyle='#050505';x.fillRect(24,py+18,94,26);x.fillRect(138,py+18,94,26);x.fillStyle='#ffb000';x.font='bold 18px monospace';x.fillText(r?'118.100':'121.500',71,py+38);x.fillText(r?'119.300':'126.850',185,py+38);
      ['VHF1','VHF2','VHF3','HF1','HF2','AM'].forEach((l,i)=>ckBtn(x,22+i*37,py+52,34,36,null,i===r?'on':'off',null,l))}
    x.fillStyle='#e8ecef';x.font='bold 11px Arial';x.fillText('PARK BRK',128,498)});
  plate(0.42,0.84,D(pedT),0,-0.558,0.04,g,-Math.PI/2);
  // MCDU
  {const kt=ckStatic(256,384,(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#2e343a');gr.addColorStop(1,'#1d2125');x.fillStyle=gr;x.fillRect(0,0,w,h);x.fillStyle='#000';x.fillRect(32,14,192,140);
      for(let i=0;i<6;i++){ckBtn(x,4,22+i*22,24,16);ckBtn(x,228,22+i*22,24,16)}
      x.textAlign='center';const k1=['DIR','PROG','PERF','INIT','DATA','','F-PLN','RAD','FUEL','SEC','ATC','MENU'];k1.forEach((l,i)=>{const px=14+(i%6)*40,py=164+Math.floor(i/6)*28;ckBtn(x,px,py,36,22);x.fillStyle='#ddd';x.font='bold 8px Arial';x.fillText(l,px+18,py+14)});
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((l,i)=>{const px=104+(i%5)*29,py=222+Math.floor(i/5)*26;x.fillStyle='#d6d9dc';x.fillRect(px,py,25,20);x.fillStyle='#111';x.font='bold 11px Arial';x.fillText(l,px+12,py+14)});
      '123456789.0-'.split('').forEach((l,i)=>{const px=14+(i%3)*29,py=222+Math.floor(i/3)*30;x.fillStyle='#d6d9dc';x.beginPath();x.arc(px+12,py+11,11,0,7);x.fill();x.fillStyle='#111';x.font='bold 12px Arial';x.fillText(l,px+12,py+15)})});
   [-0.11,0.11].forEach(xx=>{const G=new THREE.Group();G.position.set(xx,-0.6,-0.47);G.rotation.x=-1.0;g.add(G);rb(0.18,0.26,0.03,0.008,dark,0,0,-0.015,G);
     plate(0.17,0.255,D(kt,{emissive:new THREE.Color(0x888888)}),0,0,0.001,G);plate(0.128,0.093,scrMat(CKP.mcdu.t),0,0.073,0.003,G)})}
  // Qaz qolları (tutacaqlı)
  CKP.tl=[-0.045,0.045].map(x=>{const L=new THREE.Group();L.position.set(x,-0.555,-0.2);g.add(L);
    box(0.016,0.16,0.022,chrome,0,0.08,0,L);rb(0.075,0.04,0.055,0.015,knob,0,0.17,0.005,L);box(0.077,0.008,0.02,knobW,0,0.185,0.012,L);return L});
  // Spoyler qolu
  CKP.sbrake=new THREE.Group();CKP.sbrake.position.set(-0.165,-0.555,-0.18);CKP.sbrake.rotation.x=0.25;g.add(CKP.sbrake);box(0.012,0.09,0.012,chrome,0,0.045,0,CKP.sbrake);rb(0.03,0.02,0.05,0.008,knob,0,0.095,0,CKP.sbrake);
  // Flap qolu
  CKP.flap=new THREE.Group();CKP.flap.position.set(0.165,-0.555,-0.18);g.add(CKP.flap);box(0.012,0.09,0.012,chrome,0,0.045,0,CKP.flap);rb(0.05,0.025,0.035,0.01,knobW,0,0.1,0,CKP.flap);
  // Mühərrik master açarları + park əyləci
  [-0.035,0.035].forEach(x=>{const k=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.014,0.03,16),red);k.position.set(x,-0.54,0.0);g.add(k)});
  {const pk=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.02,18),knob);pk.position.set(0,-0.548,0.43);g.add(pk);box(0.008,0.012,0.04,knobW,0,-0.534,0.43)}

  // ---- Sidestick-lər, sükan çarxı (tiller), yan konsol yazıları ----
  const sideT=ckStatic(128,384,(x,w,h)=>{ckPanelBg(x,w,h);x.fillStyle='#14171a';x.fillRect(10,10,108,80);x.fillStyle='#e8ecef';x.font='bold 10px Arial';x.textAlign='center';x.fillText('OXY MASK',64,104);
    x.fillStyle='#1b1f23';x.beginPath();x.arc(64,250,44,0,7);x.fill();x.fillStyle='#e8ecef';x.fillText('NOSE WHEEL',64,316);x.fillText('STEERING',64,328);x.fillText('PRIORITY',64,190);x.fillStyle='#c81e1e';x.fillRect(48,150,32,26)});
  const mkStick=(xx)=>{const S=new THREE.Group();S.position.set(xx,-0.468,-0.25);g.add(S);
    const boot=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.045,0.04,16),dark);boot.position.y=0.02;S.add(boot);
    const pts=[[0,0],[0.014,0],[0.016,0.04],[0.022,0.07],[0.026,0.1],[0.024,0.13],[0.018,0.15],[0.0,0.155]].map(([a,b])=>new THREE.Vector2(a,b));
    const grip=new THREE.Mesh(new THREE.LatheGeometry(pts,18),knob);grip.position.y=0.03;grip.rotation.x=0.15;grip.scale.set(1,1,1.3);S.add(grip);
    const ap=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.012,12),red);ap.rotation.z=Math.PI/2;ap.position.set(xx<0?0.022:-0.022,0.14,0.0);S.add(ap);
    const tr=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.006,0.01,10),knobW);tr.position.set(0,0.19,-0.01);S.add(tr);return S};
  CKP.stick=mkStick(-1.0);mkStick(1.0);
  [-1,1].forEach(s=>{plate(0.3,0.9,D(sideT),s*1.06,-0.469,-0.1,g,-Math.PI/2);
    const tw=new THREE.Mesh(new THREE.TorusGeometry(0.04,0.007,10,28),knob);tw.rotation.x=Math.PI/2;tw.position.set(s*1.06,-0.462,-0.45+0.25*0.0+0.0);tw.position.z=-0.43+0.25*0;g.add(tw);
    const th=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.006,0.03,8),knobW);th.position.set(s*1.06+0.03,-0.448,-0.43);g.add(th)});

  // ---- Pedallar ----
  [-0.55,0.55].forEach(px=>[-1,1].forEach(s=>{const pd=new THREE.Group();pd.position.set(px+s*0.13,-0.98,-0.66);pd.rotation.x=-0.55;g.add(pd);
    rb(0.09,0.2,0.025,0.02,knob,0,0.1,0,pd);for(let i=0;i<4;i++)box(0.08,0.006,0.006,chrome,0,0.04+i*0.04,0.014,pd);box(0.02,0.02,0.18,chrome,0,0.0,-0.09,pd)}));

  // ---- Oturacaqlar ----
  [-0.55,0.55].forEach(x=>{rb(0.5,0.12,0.5,0.05,fabric,x,-0.93,0.42);
    const bk=rb(0.5,0.8,0.13,0.05,fabric,x,-0.5,0.72,g,-0.12);rb(0.3,0.2,0.1,0.04,fabric,x,-0.0,0.77,g,-0.12);
    [-1,1].forEach(s=>{rb(0.06,0.05,0.38,0.02,dark,x+s*0.29,-0.72,0.42);box(0.03,0.2,0.03,chrome,x+s*0.29,-0.83,0.55)});
    box(0.32,0.12,0.4,chrome,x,-1.05,0.42);box(0.04,0.04,0.6,chrome,x-0.15,-1.1,0.3);box(0.04,0.04,0.6,chrome,x+0.15,-1.1,0.3)});
  // ---- Döşəmə, arxa divar, qapı ----
  box(2.6,0.04,2.4,carpet,0,-1.12,0.1);
  rb(2.6,1.7,0.06,0.02,wall,0,-0.2,1.25);rb(0.66,1.48,0.04,0.02,frame,0,-0.32,1.21);
  box(0.04,0.1,0.03,chrome,0.24,-0.3,1.18);box(0.12,0.12,0.01,black,0,0.15,1.19);
  // ---- Bişirmə: hərəkətli hissələrdən başqa hamısı birləşir ----
  gxBake(g,[...CKP.tl,CKP.flap,CKP.stick,CKP.lever,CKP.sbrake,...CKP.glights]);
  g.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false;m.frustumCulled=false}});
  g.traverse(o=>{const m=o.material;if(m&&m.emissive&&!m.userData.e0)m.userData.e0=m.emissive.clone()});CKP.nightK=-1;
  return g}
// Gecə: panellərin öz parıltısı zəifləyir (yalnız ekranlar, düymə işıqları və tavan lampası parlaq qalır)
function ckNight(n){const k=n?0.3:1;if(!cockpit||CKP.nightK===k)return;CKP.nightK=k;cockpit.traverse(o=>{const m=o.material;if(m&&m.userData.e0)m.emissive.copy(m.userData.e0).multiplyScalar(k)})}

// ---------------- Ekranların çəkilməsi ----------------
const CKC={g:'#2ee86a',c:'#3fd8ff',w:'#f2f2f2',a:'#ffb000',m:'#ff4fd8',y:'#ffe000',r:'#ff3b30'};
function ckPFD(){const o=CKP.pfd,x=o.x;x.setTransform(CKS,0,0,CKS,0,0);x.fillStyle='#000';x.fillRect(0,0,512,512);
  const kt=st.spd*1.944,ft=st.y*3.281,vs=st.vy*196.85,hdg=((-st.yaw*180/Math.PI)%360+360)%360,cx=250,cy=250,ppd=7;
  // FMA
  x.strokeStyle='#777';x.lineWidth=2;[100,200,300,400].forEach(px=>{x.beginPath();x.moveTo(px,6);x.lineTo(px,64);x.stroke()});
  x.font='bold 19px monospace';x.textAlign='center';
  const vm=!st.air?'':Math.abs(st.vy)<1.5?'ALT':st.vy>0?'CLB':'DES',lm=st.air?(st.loc?'LOC':'NAV'):'';
  [[50,apOn&&st.air?'SPEED':'',CKC.g],[150,vm,CKC.g],[250,lm,CKC.g],[350,st.loc?'CAT 3':'',CKC.w],[450,apOn?'AP1':'',CKC.w]].forEach(([px,t,c])=>{x.fillStyle=c;x.fillText(t,px,30)});
  x.fillStyle=CKC.w;x.font='bold 16px monospace';x.fillText('1FD2',450,52);if(apOn){x.fillStyle=CKC.c;x.fillText('A/THR',450,70)}
  // Üfüq
  x.save();x.beginPath();x.moveTo(cx-110,cy-130);x.lineTo(cx+110,cy-130);x.quadraticCurveTo(cx+125,cy,cx+110,cy+130);x.lineTo(cx-110,cy+130);x.quadraticCurveTo(cx-125,cy,cx-110,cy-130);x.clip();
  x.translate(cx,cy);x.rotate(-st.roll);x.translate(0,st.pitch*180/Math.PI*ppd);
  x.fillStyle='#1e86d8';x.fillRect(-400,-700,800,700);x.fillStyle='#8a5728';x.fillRect(-400,0,800,700);
  x.strokeStyle='#fff';x.lineWidth=2.5;x.beginPath();x.moveTo(-400,0);x.lineTo(400,0);x.stroke();
  x.font='bold 15px monospace';x.fillStyle='#fff';x.lineWidth=2;
  for(let p=-30;p<=30;p+=2.5){if(!p)continue;const y=-p*ppd,w=p%10===0?44:p%5===0?24:10;x.beginPath();x.moveTo(-w,y);x.lineTo(w,y);x.stroke();if(p%10===0){x.fillText(Math.abs(p),-w-18,y+5);x.fillText(Math.abs(p),w+18,y+5)}}
  for(let h=-180;h<=180;h+=10){const d=((h-hdg+540)%360)-180;}
  x.restore();
  // Yatım şkalası
  x.save();x.translate(cx,cy);x.strokeStyle='#fff';x.lineWidth=2.5;x.beginPath();x.arc(0,0,118,-Math.PI/2-Math.PI/4,-Math.PI/2+Math.PI/4);x.stroke();
  [-45,-30,-20,-10,0,10,20,30,45].forEach(a=>{const r=a*Math.PI/180,l=a%30===0?16:10;x.beginPath();x.moveTo(Math.sin(r)*118,-Math.cos(r)*118);x.lineTo(Math.sin(r)*(118+l),-Math.cos(r)*(118+l));x.stroke()});
  x.fillStyle=CKC.y;x.beginPath();x.moveTo(0,-118);x.lineTo(-9,-132);x.lineTo(9,-132);x.closePath();x.fill();
  x.rotate(-st.roll);x.beginPath();x.moveTo(0,-115);x.lineTo(-10,-100);x.lineTo(10,-100);x.closePath();x.fill();x.restore();
  // Təyyarə simvolu
  x.fillStyle='#000';x.strokeStyle=CKC.y;x.lineWidth=4;
  [[cx-95,cx-35],[cx+35,cx+95]].forEach(([a,b])=>{x.fillRect(a,cy-4,b-a,9);x.strokeRect(a,cy-4,b-a,9)});
  x.beginPath();x.moveTo(cx-35,cy-4);x.lineTo(cx-35,cy+18);x.moveTo(cx+35,cy-4);x.lineTo(cx+35,cy+18);x.stroke();x.fillRect(cx-5,cy-5,10,10);x.strokeRect(cx-5,cy-5,10,10);
  // Sürət lenti
  const tape=(x0,w,val,ppu,step,lab,box)=>{x.save();x.fillStyle='#3a3e44';x.fillRect(x0,110,w,280);x.beginPath();x.rect(x0,110,w,280);x.clip();x.strokeStyle='#fff';x.fillStyle='#fff';x.lineWidth=2;x.font='bold 17px monospace';
    const base=Math.floor(val/step)*step;for(let k=-12;k<=12;k++){const v=base+k*step;if(v<0)continue;const y=250-(v-val)*ppu;const major=v%(step*lab)===0;
      if(x0<200){x.beginPath();x.moveTo(x0+w-(major?16:10),y);x.lineTo(x0+w,y);x.stroke();if(major){x.textAlign='right';x.fillText(String(v).padStart(3,'0'),x0+w-20,y+6)}}
      else{x.beginPath();x.moveTo(x0,y);x.lineTo(x0+(major?16:10),y);x.stroke();if(major){x.textAlign='left';x.fillText(String(v/100|0),x0+20,y+6)}}}
    x.restore();box()};
  tape(30,80,kt,4,10,2,()=>{x.strokeStyle=CKC.y;x.lineWidth=3;x.beginPath();x.moveTo(30,250);x.lineTo(124,250);x.stroke();x.fillStyle=CKC.y;x.beginPath();x.moveTo(110,250);x.lineTo(124,242);x.lineTo(124,258);x.fill();
    if(st.spd>1){x.fillStyle=CKC.m;x.beginPath();x.moveTo(110,250-(Math.round(kt/10)*10-kt)*4);x.lineTo(98,242-(Math.round(kt/10)*10-kt)*4);x.lineTo(98,258-(Math.round(kt/10)*10-kt)*4);x.fill()}});
  tape(390,70,ft,0.4,100,5,()=>{x.fillStyle='#000';x.strokeStyle=CKC.y;x.lineWidth=2;x.fillRect(380,232,92,36);x.strokeRect(380,232,92,36);x.fillStyle=CKC.g;x.font='bold 22px monospace';x.textAlign='right';
    const a=Math.max(0,Math.round(ft));x.fillText(String(Math.floor(a/100)),436,258);x.font='bold 16px monospace';x.fillText(String(Math.round(a%100/20)*20).padStart(2,'0'),466,257)});
  // Şaquli sürət
  x.fillStyle='#3a3e44';x.beginPath();x.moveTo(478,140);x.lineTo(500,160);x.lineTo(500,340);x.lineTo(478,360);x.fill();
  const vy=clamp(-vs/2000*90,-100,100);x.strokeStyle=CKC.g;x.lineWidth=3;x.beginPath();x.moveTo(512,250);x.lineTo(482,250+vy);x.stroke();
  if(Math.abs(vs)>200){x.fillStyle=CKC.g;x.font='bold 14px monospace';x.textAlign='center';x.fillText(String(Math.round(Math.abs(vs)/100)).padStart(2,'0'),492,vy<0?132:376)}
  // İstiqamət lenti
  x.save();x.fillStyle='#3a3e44';x.fillRect(140,420,220,44);x.beginPath();x.rect(140,420,220,44);x.clip();x.strokeStyle='#fff';x.fillStyle='#fff';x.lineWidth=2;x.font='bold 17px monospace';x.textAlign='center';
  for(let d=Math.floor(hdg/5)*5-30;d<=hdg+30;d+=5){const px=250+(d-hdg)*8,h=(d+360)%360;x.beginPath();x.moveTo(px,420);x.lineTo(px,h%10===0?434:428);x.stroke();if(h%10===0)x.fillText(String(h/10|0),px,456)}x.restore();
  x.strokeStyle=CKC.y;x.lineWidth=3;x.beginPath();x.moveTo(250,412);x.lineTo(250,440);x.stroke();
  x.fillStyle=CKC.c;x.font='bold 17px monospace';x.textAlign='left';x.fillText('STD',402,410);
  x.fillStyle=CKC.w;x.textAlign='center';x.font='bold 15px monospace';if(!st.air)x.fillText('',250,495);
  o.t.needsUpdate=true}
function ckND(){const o=CKP.nd,x=o.x;x.setTransform(CKS,0,0,CKS,0,0);x.fillStyle='#000';x.fillRect(0,0,512,512);
  const hdg=((-st.yaw*180/Math.PI)%360+360)%360,cx=256,cy=420,R=330,c=Math.cos(st.yaw),s=Math.sin(st.yaw),kt=st.spd*1.944;
  const FD=ARR.iafd,iaf={x:ARR.tx-ARR.ux*FD,z:ARR.tz-ARR.uz*FD},via=(st.wp||[]).map((w,i)=>({n:'WP'+(i+1),x:w.x,z:w.z})),nv=via.length,wps=[{n:DEP.ap.code,x:DEP.tx,z:DEP.tz},...via,{n:'IAF',x:iaf.x,z:iaf.z},{n:ARR.ap.code,x:ARR.tx,z:ARR.tz}];
  const dA=Math.hypot(ARR.tx-st.x,ARR.tz-st.z),nx=nv?wps[1]:dA>FD*1.15?wps[1]:wps[2],dN=Math.hypot(nx.x-st.x,nx.z-st.z)/1852;
  const rng=[10,20,40,80,160,320].find(r=>r>=dN*1.1)||320,k=R/(rng*1852);
  const P=p=>{const dx=p.x-st.x,dz=p.z-st.z;return [cx+(dx*c-dz*s)*k,cy-(-dx*s-dz*c)*k]};
  x.save();x.beginPath();x.rect(0,40,512,472);x.clip();
  // məsafə halqaları
  x.strokeStyle='#888';x.lineWidth=1.5;x.setLineDash([6,8]);x.beginPath();x.arc(cx,cy,R/2,Math.PI*1.12,Math.PI*1.88);x.stroke();x.setLineDash([]);
  x.fillStyle=CKC.c;x.font='bold 15px monospace';x.textAlign='center';x.fillText(String(rng/2),cx-R/2*0.84-14,cy-R/2*0.55);
  // marşrut
  x.strokeStyle=CKC.g;x.lineWidth=3;x.beginPath();wps.forEach((w,i)=>{const p=P(w);i?x.lineTo(...p):x.moveTo(...p)});x.stroke();
  wps.forEach(w=>{const [px,py]=P(w);x.fillStyle=w===nx?CKC.w:CKC.g;x.strokeStyle=x.fillStyle;x.lineWidth=2;x.beginPath();x.moveTo(px,py-8);x.lineTo(px+8,py);x.lineTo(px,py+8);x.lineTo(px-8,py);x.closePath();x.stroke();
    x.font='bold 16px monospace';x.textAlign='left';x.fillText(w.n,px+12,py-6)});
  [DEP,ARR].forEach(r=>{const a=P({x:r.tx,z:r.tz}),b=P({x:r.tx+r.ux*3000,z:r.tz+r.uz*3000});x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke()});
  x.restore();
  // kompas qövsü
  x.strokeStyle='#fff';x.lineWidth=2.5;x.beginPath();x.arc(cx,cy,R,Math.PI*1.13,Math.PI*1.87);x.stroke();
  x.fillStyle='#fff';x.font='bold 18px monospace';x.textAlign='center';
  for(let d=Math.ceil((hdg-50)/5)*5;d<=hdg+50;d+=5){const a=(d-hdg)*Math.PI/180;if(Math.abs(a)>0.42*Math.PI/1)continue;const sx=Math.sin(a),sy=-Math.cos(a),L=d%10===0?16:9;
    if(Math.abs(d-hdg)>40)continue;x.beginPath();x.moveTo(cx+sx*R,cy+sy*R);x.lineTo(cx+sx*(R-L),cy+sy*(R-L));x.stroke();const h=((d%360)+360)%360;if(h%30===0){x.save();x.translate(cx+sx*(R-34),cy+sy*(R-34));x.rotate(a);x.fillText(String(h/10),0,6);x.restore()}}
  x.strokeStyle=CKC.y;x.lineWidth=4;x.beginPath();x.moveTo(cx,cy-R-14);x.lineTo(cx,cy-R+12);x.stroke();
  // təyyarə simvolu
  x.strokeStyle=CKC.y;x.lineWidth=4;x.beginPath();x.moveTo(cx,cy-22);x.lineTo(cx,cy+22);x.moveTo(cx-20,cy-6);x.lineTo(cx+20,cy-6);x.moveTo(cx-8,cy+18);x.lineTo(cx+8,cy+18);x.stroke();
  // mətnlər
  x.textAlign='left';x.font='bold 17px monospace';x.fillStyle=CKC.w;x.fillText('GS',8,24);x.fillStyle=CKC.g;x.fillText(String(Math.round(kt)).padStart(3,' '),40,24);x.fillStyle=CKC.w;x.fillText('TAS',94,24);x.fillStyle=CKC.g;x.fillText(st.air?String(Math.round(kt)):'---',136,24);
  x.textAlign='right';x.fillStyle=CKC.w;x.fillText(nx.n,504,24);const brg=((Math.atan2(nx.x-st.x,-(nx.z-st.z))*180/Math.PI)+360)%360;x.fillStyle=CKC.g;x.fillText(String(Math.round(brg)).padStart(3,'0')+'°',504,46);
  x.fillStyle=CKC.w;x.fillText(dN.toFixed(dN<10?1:0)+' NM',504,68);
  x.textAlign='left';x.fillStyle=CKC.g;x.fillText('ARC',8,500);x.fillStyle=CKC.c;x.fillText(rng+' NM',70,500);
  o.t.needsUpdate=true}
function drawCkScreens(){
  const flap=plane.userData.flapA||0,n1=eng.n1;
  // Yuxarı ECAM
  {const x=CKP.ecam.x;x.fillStyle='#000';x.fillRect(0,0,512,512);x.textAlign='center';
    const dial=(cx,cy,r,v,max,txt,c)=>{const a0=Math.PI*0.8,a1=Math.PI*2.2,a=a0+(a1-a0)*clamp(v/max,0,1);x.strokeStyle='#ddd';x.lineWidth=4;x.beginPath();x.arc(cx,cy,r,a0,a1);x.stroke();
      x.strokeStyle=CKC.r;x.beginPath();x.arc(cx,cy,r,a1-0.25,a1);x.stroke();for(let i=0;i<=10;i++){const t=a0+(a1-a0)*i/10;x.strokeStyle='#ddd';x.lineWidth=2;x.beginPath();x.moveTo(cx+Math.cos(t)*r,cy+Math.sin(t)*r);x.lineTo(cx+Math.cos(t)*(r-8),cy+Math.sin(t)*(r-8));x.stroke()}
      x.strokeStyle=CKC.g;x.lineWidth=5;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);x.stroke();
      x.fillStyle='#000';x.strokeStyle='#888';x.lineWidth=2;x.fillRect(cx+4,cy+6,74,30);x.strokeRect(cx+4,cy+6,74,30);x.fillStyle=c||CKC.g;x.font='bold 24px monospace';x.textAlign='right';x.fillText(txt,cx+74,cy+31);x.textAlign='center'};
    [120,392].forEach(cx=>{dial(cx,96,70,n1,110,n1.toFixed(1));dial(cx,250,50,n1>5?400+n1*5.2:20,1100,String(Math.round(n1>5?400+n1*5.2:20)))});
    x.font='bold 18px monospace';x.fillStyle=CKC.w;x.fillText('N1',256,96);x.fillStyle=CKC.c;x.font='bold 15px monospace';x.fillText('%',256,116);x.fillStyle=CKC.w;x.font='bold 18px monospace';x.fillText('EGT',256,250);x.fillStyle=CKC.c;x.font='bold 15px monospace';x.fillText('°C',256,270);
    x.fillStyle=CKC.w;x.font='bold 17px monospace';x.fillText('N2',256,320);x.fillText('FF',256,352);x.fillStyle=CKC.g;x.font='bold 20px monospace';
    const n2=n1>5?(n1*0.9+15).toFixed(1):'0.0',ff=Math.round(n1>5?200+n1*n1*0.28:0);x.fillText(n2,140,320);x.fillText(n2,372,320);x.fillText(ff,140,352);x.fillText(ff,372,352);
    x.strokeStyle='#888';x.lineWidth=2;x.beginPath();x.moveTo(10,372);x.lineTo(502,372);x.stroke();x.beginPath();x.moveTo(300,372);x.lineTo(300,500);x.stroke();
    x.textAlign='left';x.fillStyle=CKC.w;x.font='bold 17px monospace';x.fillText('FOB :',318,398);x.fillStyle=CKC.g;x.fillText(Math.round(9800-st.t*1.1)+' KG',380,398);
    x.fillStyle=CKC.w;x.fillText('S',330,430);x.fillText('F',470,430);x.fillStyle=CKC.g;x.beginPath();x.moveTo(350,440);x.lineTo(350+30*flap,446+12*flap);x.lineTo(345,452);x.fill();
    x.fillRect(396,436,50,8);x.beginPath();x.moveTo(446,436);x.lineTo(446+40*flap,440+22*flap);x.lineTo(446+34*flap,450+22*flap);x.lineTo(446,444);x.fill();
    x.font='bold 18px monospace';x.textAlign='center';x.fillText(flap>0.95?'FULL':flap>0.5?'3':flap>0.1?'1+F':'',420,488);
    x.textAlign='left';const memo=[st.gearA>0.99?'LDG GEAR DN':st.gearA<0.01?'':'GEAR TRANSIT','SEAT BELTS','NO SMOKING',apOn?'AP1 + A/THR':'',!st.air?'PARK BRK':''].filter(Boolean);
    memo.forEach((t,i)=>{x.fillStyle=t==='GEAR TRANSIT'?CKC.a:CKC.g;x.font='bold 18px monospace';x.fillText(t,18,400+i*24)});CKP.ecam.t.needsUpdate=true}
  // Aşağı ECAM (WHEEL səhifəsi)
  {const x=CKP.sd.x;x.fillStyle='#000';x.fillRect(0,0,512,512);x.textAlign='center';x.font='bold 24px monospace';x.fillStyle=CKC.w;x.fillText('WHEEL',256,36);x.fillRect(206,42,100,2);
    const down=st.gearA>0.99,tr=Math.abs(st.gearT-st.gearA)>0.005;
    [[256,110],[120,250],[392,250]].forEach(([cx,cy])=>{x.strokeStyle='#888';x.lineWidth=2;x.strokeRect(cx-46,cy-34,92,58);
      if(down||tr){x.fillStyle=down?CKC.g:CKC.r;[-20,20].forEach(o=>{x.beginPath();x.moveTo(cx+o-16,cy-20);x.lineTo(cx+o+16,cy-20);x.lineTo(cx+o,cy+12);x.closePath();x.fill()})}});
    x.fillStyle=CKC.w;x.font='bold 17px monospace';x.fillText('°C',256,250);
    [[120,330],[392,330]].forEach(([cx,cy])=>{[-34,34].forEach(o=>{x.fillStyle=CKC.g;x.fillText(String(Math.round(60+st.t*0.02)%400),cx+o,cy)});x.strokeStyle=CKC.g;x.lineWidth=2;x.beginPath();x.arc(cx,cy-30,14,Math.PI,0);x.stroke()});
    x.fillStyle=input.brake?CKC.a:CKC.g;x.fillText(input.brake?'BRAKES ON':'AUTO BRK LO',256,390);
    x.strokeStyle='#888';x.beginPath();x.moveTo(0,430);x.lineTo(512,430);x.moveTo(170,430);x.lineTo(170,512);x.moveTo(342,430);x.lineTo(342,512);x.stroke();
    const d=new Date();x.font='bold 18px monospace';x.fillStyle=CKC.w;x.fillText('TAT',40,462);x.fillStyle=CKC.g;x.fillText('+'+Math.round(15-st.y*0.0065)+' °C',110,462);
    x.fillStyle=CKC.w;x.fillText('UTC',210,462);x.fillStyle=CKC.g;x.fillText(String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0'),280,462);
    x.fillStyle=CKC.w;x.fillText('GW',372,462);x.fillStyle=CKC.g;x.fillText(Math.round(ac.L*1700/100)*100+' KG',440,462);CKP.sd.t.needsUpdate=true}
  // FCU
  {const x=CKP.fcu.x,W=1024;const gr=x.createLinearGradient(0,0,0,96);gr.addColorStop(0,'#5d6974');gr.addColorStop(1,'#46515b');x.fillStyle=gr;x.fillRect(0,0,W,96);
    const win=(px,w,l,v)=>{x.fillStyle='#e8ecef';x.font='bold 13px Arial';x.textAlign='left';x.fillText(l,px,16);x.fillStyle='#0b0c0d';x.fillRect(px,22,w,38);x.fillStyle=CKC.a;x.font='bold 28px monospace';x.fillText(v,px+8,52)};
    win(70,120,'SPD   MACH',String(Math.round(st.spd*1.944)).padStart(3,'0'));win(310,120,'HDG   TRK',String(Math.round(((-st.yaw*180/Math.PI)%360+360)%360)).padStart(3,'0'));
    win(560,150,'ALT  LVL/CH',String(Math.round(Math.max(0,st.y)*3.281/100)*100).padStart(5,'0'));win(790,150,'V/S   FPA',(st.vy>=0?'+':'-')+String(Math.abs(Math.round(st.vy*196.85/100))).padStart(2,'0')+'oo');
    [[220,'LOC',st.loc],[470,'AP1',apOn],[515,'AP2',false],[730,'A/THR',apOn],[950,'APPR',st.loc]].forEach(([px,l,on])=>{ckBtn(x,px-20,58,48,32);x.fillStyle=on?CKC.g:'#22262b';x.fillRect(px-12,62,32,5);x.fillStyle='#ddd';x.font='bold 10px Arial';x.textAlign='center';x.fillText(l,px+4,84)});
    CKP.fcu.t.needsUpdate=true}
  // MCDU
  {const x=CKP.mcdu.x;x.fillStyle='#000';x.fillRect(0,0,256,192);x.font='bold 15px monospace';x.textAlign='center';x.fillStyle=CKC.w;x.fillText(st.air?'PROG':'INIT',128,18);x.textAlign='left';
    const L=[['CO RTE',DEP.ap.code+ARR.ap.code+'01'],['FLT NBR','CSP123'],['CRZ FL','FL'+String(Math.round(crzFt()/100)).padStart(3,'0')],['COST INDEX','30'],['TROPO','36090']];
    L.forEach(([a,b],i)=>{x.fillStyle=CKC.w;x.font='12px monospace';x.fillText(a,8,40+i*30);x.fillStyle=CKC.c;x.font='bold 15px monospace';x.fillText(b,8,55+i*30)});CKP.mcdu.t.needsUpdate=true}
}
let ckPfdT=0;
const CK_T={v:new THREE.Vector3(),q:new THREE.Quaternion(),e:new THREE.Euler()};
function updCockpit(dt){
  if(!cockpit){cockpit=buildCockpit();scene.add(cockpit);drawCkScreens();ckND()}
  cockpit.visible=true;plane.updateMatrixWorld();
  const e=plane.userData.eye;cockpit.position.copy(plane.localToWorld(CK_T.v.set(0,e.y,e.z)));cockpit.quaternion.copy(plane.quaternion);
  const now=performance.now();if(now-ckPfdT>60){ckPfdT=now;ckPFD()}
  CKP.tl.forEach(L=>L.rotation.x=0.35-input.thr*0.85);CKP.flap.rotation.x=0.3-(plane.userData.flapA||0)*0.9;
  CKP.stick.rotation.x=-input.y*0.3;CKP.stick.rotation.z=-input.x*0.3;
  CKP.lever.position.y=st.gearT?-0.06:0.06;
  const down=st.gearA>0.99,tr=Math.abs(st.gearT-st.gearA)>0.005;CKP.glights.forEach(m=>m.material.color.setHex(down?0x22ff55:tr?0xff3020:0x101410));
  cockpit.updateMatrixWorld();
  // camMode 1 = geniş görünüş (oturacaqların arxasından), 2 = pilot gözü
  const wideV=camMode===1;camera.position.copy(cockpit.localToWorld(wideV?CK_T.v.set(0,0.28,1.08):CK_T.v.set(-0.55,0,0)));
  camera.quaternion.copy(plane.quaternion).multiply(CK_T.q.setFromEuler(CK_T.e.set((wideV?-0.3:-0.13)+look.pitch,-look.yaw,0,"YXZ")));
}
