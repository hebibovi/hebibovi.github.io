// =====================================================================
// Yüksək detallı aeroport qrafikası: jet bridge, xidmət maşınları,
// yer heyəti, konuslar, stand nişanları, işıq dirəkləri.
// index.html-dəki qlobal dəyişənlərdən istifadə edir (THREE, scene, renderer, st, ac, GM, box ...).
// =====================================================================
const GX={beacons:[]};
// ---- Kətan (canvas) teksturları ----
function gxTex(w,h,draw,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx||1,ry||1);t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.encoding=THREE.sRGBEncoding;return t}
// Şəffaf piksellərə yarpaq rəngi yay: mipmap-lərdə qara haşiyə (uzaqdan qara ləkə ağaclar) olmasın
function gxBleed(t,r,g,b){const c=t.image,w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data,o=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,j=((h-1-y)*w+x)*4;if(d[i+3]<8){o[j]=r;o[j+1]=g;o[j+2]=b;o[j+3]=0}else{o[j]=d[i];o[j+1]=d[i+1];o[j+2]=d[i+2];o[j+3]=d[i+3]}}
  const dt=new THREE.DataTexture(o,w,h,THREE.RGBAFormat);dt.encoding=t.encoding;dt.wrapS=t.wrapS;dt.wrapT=t.wrapT;dt.magFilter=THREE.LinearFilter;dt.minFilter=t.minFilter===THREE.LinearFilter?THREE.LinearFilter:THREE.LinearMipmapLinearFilter;dt.generateMipmaps=t.generateMipmaps!==false;dt.anisotropy=t.anisotropy;dt.needsUpdate=true;return dt}
function gxNoise(x,w,h,amp,n){for(let i=0;i<(n||w*h/5);i++){const v=Math.random();x.fillStyle=`rgba(${v>0.5?255:0},${v>0.5?255:0},${v>0.5?255:0},${Math.random()*amp})`;x.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2)}}
function gxMats(){if(GX.M)return GX.M;
  const S=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.55,metalness:0.1},o||{}));
  // Körpü: buruq metal panel + pəncərə zolağı
  const bridgeTex=gxTex(256,128,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#d9dcdf');g.addColorStop(1,'#b9bec3');x.fillStyle=g;x.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=8){x.fillStyle='rgba(0,0,0,.10)';x.fillRect(i,0,3,h);x.fillStyle='rgba(255,255,255,.18)';x.fillRect(i+4,0,1,h)}
    const wg=x.createLinearGradient(0,28,0,62);wg.addColorStop(0,'#5a7f9e');wg.addColorStop(0.5,'#20364b');wg.addColorStop(1,'#132230');x.fillStyle=wg;x.fillRect(0,30,w,30);
    x.fillStyle='rgba(255,255,255,.25)';x.fillRect(0,31,w,3);x.fillStyle='#8c9399';for(let i=0;i<w;i+=64)x.fillRect(i,30,4,30);
    x.fillStyle='#1d5fa0';x.fillRect(0,h-22,w,6);gxNoise(x,w,h,0.05,1500)});
  const bellows=gxTex(64,64,(x,w,h)=>{x.fillStyle='#1b1d20';x.fillRect(0,0,w,h);for(let i=0;i<w;i+=8){x.fillStyle='#34383d';x.fillRect(i,0,4,h)}});
  const hazard=gxTex(128,32,(x,w,h)=>{x.fillStyle='#f2c200';x.fillRect(0,0,w,h);x.fillStyle='#141414';for(let i=-h;i<w;i+=24){x.beginPath();x.moveTo(i,h);x.lineTo(i+12,h);x.lineTo(i+12+h,0);x.lineTo(i+h,0);x.closePath();x.fill()}});
  const tread=gxTex(64,64,(x,w,h)=>{x.fillStyle='#8d9296';x.fillRect(0,0,w,h);x.fillStyle='#6f7478';for(let i=0;i<w;i+=8)for(let j=0;j<h;j+=8)x.fillRect(i+(j%16?4:0),j,4,2)});
  const logo=(txt,bg,fg,stripe)=>gxTex(512,128,(x,w,h)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);if(stripe){x.fillStyle=stripe;x.fillRect(0,h-26,w,12);x.fillStyle='#e30613';x.fillRect(0,h-12,w,6)}
    x.fillStyle=fg;x.font='bold 44px Arial';x.textAlign='center';x.fillText(txt,w/2,62);gxNoise(x,w,h,0.04,2000)});
  // Köhnəlmiş boya: altda toz/çirk, panel tikişləri, cızıqlar (rəng material.color ilə vurulur)
  const wear=gxTex(256,256,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);
    const g=x.createLinearGradient(0,h,0,0);g.addColorStop(0,'rgba(70,58,44,.55)');g.addColorStop(0.28,'rgba(90,78,60,.18)');g.addColorStop(0.5,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.fillStyle='rgba(0,0,0,.22)';[0.33,0.68].forEach(v=>x.fillRect(v*w,0,1.5,h));x.fillRect(0,h*0.5,w,1.2);
    for(let i=0;i<260;i++){x.fillStyle=`rgba(60,50,40,${Math.random()*0.16})`;const r=1+Math.random()*5;x.beginPath();x.arc(Math.random()*w,h*0.45+Math.random()*h*0.55,r,0,7);x.fill()}
    for(let i=0;i<40;i++){x.strokeStyle=`rgba(255,255,255,${0.08+Math.random()*0.15})`;x.lineWidth=0.7;x.beginPath();const a=Math.random()*w,b=Math.random()*h;x.moveTo(a,b);x.lineTo(a+(Math.random()-0.5)*30,b+(Math.random()-0.5)*6);x.stroke()}
    gxNoise(x,w,h,0.06,3000)});
  const P=(c,o)=>S(c,Object.assign({map:wear,roughness:0.62,metalness:0.05},o||{}));
  GX.M={
    paintY:P(0xd9a514),paintW:P(0xe9ebec,{roughness:0.5}),paintB:P(0x24548f),
    paintR:P(0xb3182c),cartM:P(0x4d5a68,{roughness:0.7}),tarp:S(0x2c3238,{roughness:0.95,metalness:0}),alu:S(0xc3c8cc,{roughness:0.38,metalness:0.75}),paintO:S(0xff6a00,{roughness:0.5}),
    chrome:S(0xdfe3e6,{roughness:0.15,metalness:0.95}),steel:S(0x8a9096,{roughness:0.4,metalness:0.8}),darkMetal:S(0x2b2f33,{roughness:0.5,metalness:0.6}),
    rubber:S(0x121212,{roughness:0.95,metalness:0}),plastic:S(0x24272b,{roughness:0.7}),concrete:S(0xb4b2ab,{roughness:0.9,metalness:0}),
    glass:new THREE.MeshPhysicalMaterial({color:0x22313d,roughness:0.05,metalness:0.6,transparent:true,opacity:0.75,clearcoat:1}),
    glassL:new THREE.MeshPhysicalMaterial({color:0x9fc3dc,roughness:0.05,metalness:0.3,transparent:true,opacity:0.35,depthWrite:false}),
    bridge:S(0xffffff,{map:bridgeTex,roughness:0.45,metalness:0.35}),bridgeTex,
    bellows:S(0xffffff,{map:bellows,roughness:0.9}),hazard:S(0xffffff,{map:hazard,roughness:0.6}),tread:S(0xffffff,{map:tread,roughness:0.6,metalness:0.7}),
    lightW:new THREE.MeshBasicMaterial({color:0xfff6dd}),lightR:new THREE.MeshBasicMaterial({color:0xff2a2a}),beacon:new THREE.MeshBasicMaterial({color:0xffa000}),
    logoCat:S(0xffffff,{map:logo('CASPIAN CATERING','#f4f5f6','#0b3a6e','#0b3a6e'),roughness:0.35,metalness:0.1}),
    logoFuel:S(0xffffff,{map:logo('JET A-1  ·  AZFUEL','#f4f5f6','#c8102e','#7a7f85'),roughness:0.25,metalness:0.3}),
    logoBus:S(0xffffff,{map:logo('CASPIAN AIR','#1f5fa8','#ffffff'),roughness:0.3,metalness:0.15}),
  };
  return GX.M}
// ---- Həndəsə köməkçiləri ----
// Yuvarlaq künclü qutu: en x, hündürlük y, uzunluq z (profil y-z müstəvisində yuvarlaq)
function rbox(w,h,d,r,mat,x,y,z){r=Math.min(r,h/2-0.01,d/2-0.01);const b=Math.min(r*0.5,w*0.15),W=d-2*b,H=h-2*b,rr=Math.max(0.01,r-b),s=new THREE.Shape();
  s.moveTo(-W/2+rr,-H/2);s.lineTo(W/2-rr,-H/2);s.quadraticCurveTo(W/2,-H/2,W/2,-H/2+rr);s.lineTo(W/2,H/2-rr);s.quadraticCurveTo(W/2,H/2,W/2-rr,H/2);
  s.lineTo(-W/2+rr,H/2);s.quadraticCurveTo(-W/2,H/2,-W/2,H/2-rr);s.lineTo(-W/2,-H/2+rr);s.quadraticCurveTo(-W/2,-H/2,-W/2+rr,-H/2);
  const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(0.01,w-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:5});
  g.translate(0,0,-(w-2*b)/2);g.rotateY(Math.PI/2);
  // UV: yan üzlər üçün metrlə
  const p=g.attributes.position,uv=g.attributes.uv,nn=g.attributes.normal;for(let i=0;i<p.count;i++){let u=(p.getZ(i)+d/2)/d;if(nn&&nn.getX(i)>0.5)u=1-u;uv.setXY(i,u,(p.getY(i)+h/2)/h)}  // sol/sağ üzdə yazı tərs olmasın
  const m=new THREE.Mesh(g,mat);m.position.set(x||0,y||0,z||0);m.castShadow=m.receiveShadow=true;return m}
function cylX(r,len,mat,x,y,z,seg){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,seg||20),mat);m.rotation.z=Math.PI/2;m.position.set(x||0,y||0,z||0);m.castShadow=true;return m}
function cylZ(r,len,mat,x,y,z,seg){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,seg||20),mat);m.rotation.x=Math.PI/2;m.position.set(x||0,y||0,z||0);m.castShadow=true;return m}
function bx(w,h,d,m,x,y,z){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x||0,y||0,z||0);b.castShadow=true;b.receiveShadow=true;return b}
// Lastik + disk + qapaq (LatheGeometry profili)
const WHEEL_CACHE={};
function gxWheel(r,w){const k=r.toFixed(2)+'_'+w.toFixed(2),M=gxMats();
  if(!WHEEL_CACHE[k]){const pts=[],ri=r*0.62;
    pts.push(new THREE.Vector2(ri,-w/2),new THREE.Vector2(r*0.9,-w/2),new THREE.Vector2(r*0.98,-w*0.42),new THREE.Vector2(r,-w*0.25),new THREE.Vector2(r,w*0.25),new THREE.Vector2(r*0.98,w*0.42),new THREE.Vector2(r*0.9,w/2),new THREE.Vector2(ri,w/2));
    WHEEL_CACHE[k]={tire:new THREE.LatheGeometry(pts,26),rim:new THREE.CylinderGeometry(ri,ri,w*0.8,22),hub:new THREE.CylinderGeometry(r*0.2,r*0.24,w*0.9,12)}}
  const G=WHEEL_CACHE[k],g=new THREE.Group();
  const t=new THREE.Mesh(G.tire,M.rubber);const rim=new THREE.Mesh(G.rim,M.steel);const hub=new THREE.Mesh(G.hub,M.chrome);
  [t,rim,hub].forEach(m=>{m.rotation.z=Math.PI/2;m.castShadow=true;g.add(m)});
  for(let i=0;i<6;i++){const n=bx(w*0.82,r*0.08,r*0.08,M.darkMetal);n.position.set(0,Math.cos(i/6*Math.PI*2)*r*0.4,Math.sin(i/6*Math.PI*2)*r*0.4);g.add(n)}
  return g}
function wheels(g,pts,r,w){const M=gxMats();for(const [x,z] of pts){const wh=gxWheel(r,w);wh.position.set(x,r,z);g.add(wh);g.userData.wheels=(g.userData.wheels||[]).concat(wh)}}
function lights(g,w,y,zf,zr){const M=gxMats();[-1,1].forEach(s=>{const hl=bx(0.22,0.14,0.05,M.lightW,s*(w/2-0.25),y,zf);g.add(hl);const tl=bx(0.2,0.12,0.05,M.lightR,s*(w/2-0.22),y,zr);g.add(tl)})}
function beacon(g,x,y,z){const M=gxMats();const b=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.11,0.16,12),M.beacon);b.position.set(x,y,z);g.add(b);(GX.beacons||(GX.beacons=[])).push(b);return b}
// Sürücü kabinəsi (yuvarlaq, şüşəli)
function cabin(g,w,h,d,mat,x,y,z){const M=gxMats();
  g.add(rbox(w,h*0.5,d,0.12,mat,x,y+h*0.25,z));                                 // aşağı gövdə
  g.add(bx(w*0.95,h*0.42,d*0.9,M.glass,x,y+h*0.71,z));                          // şüşə
  [-1,1].forEach(sx=>[-1,1].forEach(sz=>g.add(bx(0.07,h*0.44,0.07,mat,x+sx*(w/2-0.05),y+h*0.71,z+sz*(d/2-0.05)))));  // dirəklər
  g.add(bx(w*0.95,0.05,0.05,mat,x,y+h*0.71,z+d/2-0.05));
  g.add(rbox(w*1.03,0.1,d*1.03,0.04,mat,x,y+h*0.95,z));                          // dam
  [-1,1].forEach(s=>{g.add(bx(0.16,0.025,0.025,M.plastic,x+s*(w/2+0.08),y+h*0.62,z-d/2+0.15));g.add(bx(0.04,0.22,0.13,M.plastic,x+s*(w/2+0.17),y+h*0.66,z-d/2+0.15));   // güzgülər
    const wp=bx(0.025,h*0.3,0.02,M.plastic,x+s*w*0.2,y+h*0.66,z-d*0.45-0.01);wp.rotation.z=s*0.5;g.add(wp)});                     // silənlər
  g.add(bx(w*0.9,0.06,0.2,M.rubber,x,y+0.05,z-d/2-0.06));
  return g}

// Sərnişin körpüsü (terminala bağlı, bütün stand-larda) → index.html makeJetBridge; materiallar gxBridgeSkin ilə
function makeTug(){const M=gxMats(),g=new THREE.Group();
  g.add(rbox(3.0,1.1,6.6,0.35,M.paintY,0,0.95,0));
  g.add(bx(3.05,0.28,0.4,M.hazard,0,0.75,-3.25));g.add(bx(3.05,0.28,0.4,M.hazard,0,0.75,3.25));
  g.add(bx(3.1,0.18,6.2,M.rubber,0,0.5,0));
  cabin(g,1.5,1.4,1.7,M.paintY,-0.65,1.5,-1.4);
  g.add(bx(2.2,0.08,2.4,M.tread,0.3,1.52,1.4));
  beacon(g,-0.65,3.05,-1.4);lights(g,3.0,1.1,-3.32,3.32);
  wheels(g,[[-1.35,-2.1],[1.35,-2.1],[-1.35,2.1],[1.35,2.1]],0.62,0.55);
  g.add(bx(0.5,0.3,0.6,M.darkMetal,0,0.8,-3.5));   // qarmaq
  // Buksir qolu (təyyarənin ön şassisinə)
  const bar=new THREE.Group();g.add(bar);g.userData.bar=bar;
  const tube=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,1,10),M.paintY);tube.rotation.x=Math.PI/2;tube.position.z=-0.5;bar.add(tube);
  bar.position.set(0,0.75,-3.6);
  gxBake(g,[bar]);gxLod(g,650);return g}
// Katerinq maşını: kabina + şassi + qaldırıcı (qayçı) + qutu
function makeCatering(){const M=gxMats(),g=new THREE.Group();
  g.add(bx(2.3,0.35,8.2,M.darkMetal,0,0.85,0.4));
  cabin(g,2.45,2.3,2.0,M.paintW,0,0.9,-3.6);lights(g,2.45,1.25,-4.62,4.5);beacon(g,0.6,3.3,-3.6);
  wheels(g,[[-1.05,-3.2],[1.05,-3.2],[-1.05,2.6],[1.05,2.6],[-1.05,3.8],[1.05,3.8]],0.5,0.38);
  const lift=new THREE.Group();lift.position.set(0,1.05,1.3);g.add(lift);
  const sc=[];[-1,1].forEach(s=>[0,1].forEach(k=>{const b=bx(0.12,0.12,5.6,M.steel,s*1.0,0,0);lift.add(b);sc.push({b,k})}));
  const boxG=new THREE.Group();lift.add(boxG);
  boxG.add(rbox(2.5,2.6,6.0,0.12,M.logoCat,0,1.45,0));
  boxG.add(bx(2.3,0.12,1.4,M.tread,0,0.12,4.6-0.1));                 // platforma (təyyarəyə tərəf)
  [-1,1].forEach(s=>boxG.add(bx(0.05,1.0,1.3,M.paintY,s*1.15,0.65,4.6)));
  g.userData.setLift=hh=>{const H=Math.max(0,hh-1.2);boxG.position.y=H;sc.forEach(({b,k})=>{const a=Math.asin(Math.min(0.95,H/5.4));b.rotation.x=k?a:-a;b.position.y=H/2})};
  g.userData.setLift(0);gxBake(boxG);gxBake(g,[lift]);gxLod(g,650);return g}
// Yanacaq maşını: kabina + elliptik çən + şlanq
function makeFuel(){const M=gxMats(),g=new THREE.Group();
  g.add(bx(2.2,0.35,10.4,M.darkMetal,0,0.85,0.6));
  cabin(g,2.5,2.4,2.1,M.paintR,0,0.95,-4.4);lights(g,2.5,1.3,-5.47,5.85);beacon(g,0,3.45,-4.4);
  const tank=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.25,7.8,28),M.alu);tank.rotation.x=Math.PI/2;tank.rotation.y=Math.PI/2;tank.scale.set(1,1,0.85);tank.position.set(0,2.35,1.3);tank.castShadow=true;g.add(tank);
  [-1,1].forEach(s=>{const cp=new THREE.Mesh(new THREE.SphereGeometry(1.25,24,12,0,Math.PI*2,0,Math.PI/2),M.chrome);cp.rotation.x=s*Math.PI/2;cp.scale.set(1,0.25,0.85);cp.position.set(0,2.35,1.3+s*3.9);g.add(cp)});
  g.add(bx(0.6,0.15,7.2,M.tread,0,3.45,1.3));
  [-1,1].forEach(s=>{const dc=new THREE.Mesh(new THREE.PlaneGeometry(5.2,1.0),M.logoFuel);dc.rotation.y=s*Math.PI/2;dc.position.set(s*1.08,2.3,1.3);g.add(dc)});   // yan yazılar (hər iki tərəf düz oxunur)
  wheels(g,[[-1.05,-4.0],[1.05,-4.0],[-1.05,3.6],[1.05,3.6],[-1.05,4.9],[1.05,4.9]],0.52,0.4);
  const reel=cylX(0.45,0.8,M.steel,1.3,1.6,4.8);g.add(reel);
  gxBake(g);gxLod(g,650);return g}
// Baqaj: açıq kabinalı traktor + 3 araba (çamadanlı açıq platforma və ya LD3 konteyner)
function makeBaggage(wide){const M=gxMats(),g=new THREE.Group();
  g.add(rbox(1.45,0.5,2.9,0.12,M.paintY,0,0.6,0));                                   // şassi
  g.add(rbox(1.3,0.42,0.95,0.16,M.paintY,0,1.05,-0.88));                             // kapot
  g.add(bx(0.95,0.22,0.03,M.darkMetal,0,0.98,-1.37));                                // radiator barmaqlığı
  for(let k=0;k<5;k++)g.add(bx(0.9,0.015,0.035,M.steel,0,0.9+k*0.04,-1.375));
  [-1,1].forEach(s=>{g.add(bx(1.56,0.22,0.16,M.rubber,0,0.42,s*1.5));const hl=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,0.05,12),M.lightW);hl.rotation.x=Math.PI/2;hl.position.set(s*0.5,1.06,-1.36);g.add(hl);
    g.add(bx(0.14,0.08,0.04,M.lightR,s*0.6,0.72,1.47))});
  g.add(bx(0.62,0.12,0.55,M.plastic,0,1.0,0.3));g.add(bx(0.62,0.55,0.1,M.plastic,0,1.3,0.6));   // oturacaq
  const col=cylX(0.03,0.5,M.darkMetal,0,1.2,-0.25);col.rotation.set(0.9,0,0);g.add(col);
  const sw=new THREE.Mesh(new THREE.TorusGeometry(0.17,0.025,6,18),M.plastic);sw.rotation.x=-0.7;sw.position.set(0,1.42,-0.38);g.add(sw);
  [[-0.66,-0.42],[0.66,-0.42],[-0.66,0.8],[0.66,0.8]].forEach(([px,pz])=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,1.15,8),M.darkMetal);p.position.set(px,1.45,pz);p.castShadow=true;g.add(p)});
  g.add(rbox(1.48,0.07,1.5,0.03,M.paintY,0,2.04,0.19));g.add(bx(1.25,0.72,0.02,M.glassL,0,1.55,-0.44));
  beacon(g,0,2.15,0.4);g.add(bx(0.2,0.12,0.25,M.darkMetal,0,0.55,1.62));
  wheels(g,[[-0.62,-0.85],[0.62,-0.85],[-0.62,0.85],[0.62,0.85]],0.32,0.26);
  const bagC=[0x1d1d1d,0x6e1f22,0x1f3a6b,0x3a3c40,0x5e4630,0x24513a,0x8a8f96,0x2a2a2e,0xa3361f];
  const bagM=bagC.map(c=>new THREE.MeshStandardMaterial({color:c,roughness:0.55,metalness:0.05}));
  for(let i=0;i<3;i++){const z=3.2+i*3.2,c=new THREE.Group();c.position.z=z;g.add(c);
    c.add(bx(1.55,0.1,2.5,M.darkMetal,0,0.48,0));c.add(bx(1.6,0.06,2.55,M.cartM,0,0.55,0));
    wheels(c,[[-0.62,-0.85],[0.62,-0.85],[-0.62,0.85],[0.62,0.85]],0.2,0.15);
    const tb=cylX(0.03,1.1,M.darkMetal,0,0.42,-1.75);tb.rotation.set(Math.PI/2,0,0);c.add(tb);c.add(bx(0.5,0.04,0.04,M.darkMetal,0,0.42,-1.25));
    if(wide){   // LD3 konteyner: bir tərəfi maili alüminium, ön tərəf brezent
      const sh=new THREE.Shape();sh.moveTo(-0.78,0);sh.lineTo(0.45,0);sh.lineTo(0.78,0.5);sh.lineTo(0.78,1.6);sh.lineTo(-0.78,1.6);sh.closePath();
      const cg=new THREE.ExtrudeGeometry(sh,{depth:1.5,bevelEnabled:false});cg.translate(0,0,-0.75);const ct=new THREE.Mesh(cg,M.alu);ct.position.y=0.6;ct.castShadow=true;c.add(ct);
      for(let k=-2;k<=2;k++)c.add(bx(1.58,0.04,0.04,M.steel,0,0.6+0.8+k*0.3,0.77));
      c.add(bx(1.2,1.1,0.02,M.tarp,-0.15,1.25,-0.77))}
    else{
      [-1,1].forEach(sx=>[-1,1].forEach(sz=>c.add(bx(0.05,1.25,0.05,M.darkMetal,sx*0.76,1.2,sz*1.22))));
      c.add(bx(1.62,0.05,2.55,M.cartM,0,1.84,0));c.add(bx(0.03,1.0,2.4,M.tarp,-0.78,1.25,0));         // dam + bir tərəf brezent
      const roll=cylZ(0.07,2.4,M.tarp,0.78,1.72,0,8);c.add(roll);                                       // bükülmüş pərdə
      for(let k=0;k<9;k++){const bw=0.4+Math.random()*0.3,bh=0.22+Math.random()*0.14,bd=0.55+Math.random()*0.25,b=bx(bw,bh,bd,bagM[(i*9+k)%bagM.length],-0.42+(k%3)*0.42,0.58+bh/2+Math.floor(k/3)*0.3,-0.85+((k*7)%3)*0.8);
        b.rotation.y=(Math.random()-0.5)*0.4;c.add(b);if(k%2===0)c.add(bx(0.12,0.03,0.03,M.plastic,b.position.x,b.position.y+bh/2+0.015,b.position.z))}}}
  gxBake(g);gxLod(g,650);return g}
function makeBeltLoader(h){const M=gxMats(),g=new THREE.Group();
  g.add(rbox(1.9,0.5,6.8,0.14,M.paintY,0,0.7,0));g.add(bx(1.96,0.2,0.18,M.rubber,0,0.5,-3.45));g.add(bx(1.96,0.2,0.18,M.rubber,0,0.5,3.45));
  wheels(g,[[-0.85,-2.4],[0.85,-2.4],[-0.85,2.4],[0.85,2.4]],0.36,0.28);
  cabin(g,0.95,1.15,1.1,M.paintY,0.45,0.95,2.55);beacon(g,0.45,2.2,2.55);lights(g,1.9,0.8,-3.42,3.42);
  const belt=new THREE.Group();belt.position.set(-0.25,1.15,3.0);g.add(belt);
  const L=9.4,a=Math.asin(Math.min(0.6,(h-1.15)/L));belt.rotation.x=a;
  [-1,1].forEach(s=>{belt.add(bx(0.08,0.32,L,M.paintY,s*0.55,0.05,-L/2));belt.add(bx(0.04,0.04,L,M.steel,s*0.55,0.55,-L/2));
    for(let t=0.1;t<1;t+=0.2)belt.add(bx(0.03,0.4,0.03,M.steel,s*0.55,0.35,-L*t))});
  belt.add(bx(1.02,0.1,L,M.darkMetal,0,0.02,-L/2));belt.add(bx(0.9,0.03,L-0.3,M.tread,0,0.09,-L/2));
  belt.add(cylX(0.1,1.0,M.steel,0,0.02,-L+0.05));belt.add(cylX(0.1,1.0,M.steel,0,0.02,-0.05));
  belt.add(bx(1.0,0.12,0.25,M.rubber,0,0.1,-L-0.1));                                                  // bamper (təyyarə tərəf)
  [0.35,0.65].forEach((t,k)=>{const len=L*t*Math.sin(a)+0.6,c=cylX(0.06,len,M.chrome,0,0,0);c.rotation.set(0,0,0);c.position.set(k?0.3:-0.3,-(len/2)*Math.cos(a)+0.1,-L*t);belt.add(c)});
  gxBake(g);gxLod(g,650);return g}
// Hava limanı avtobusu (alçaq döşəmə, panoramik şüşə)
function makeBus(p,yaw){const M=gxMats(),g=new THREE.Group();g.position.set(p.x,0,p.z);g.rotation.y=yaw;
  g.add(rbox(3.0,1.15,14,0.4,M.logoBus,0,0.95,0));
  g.add(rbox(3.0,1.55,13.6,0.35,M.glass,0,2.2,0));
  g.add(rbox(3.04,0.35,14,0.3,M.paintW,0,3.1,0));
  for(let z=-6;z<=6;z+=1.5)[-1,1].forEach(s=>g.add(bx(0.06,1.5,0.12,M.paintW,s*1.5,2.2,z)));
  [-4,0,4].forEach(z=>g.add(bx(3.06,2.4,1.3,M.glassL,0,1.65,z)));
  lights(g,3.0,0.85,-7.02,7.02);
  wheels(g,[[-1.25,-4.8],[1.25,-4.8],[-1.25,4.8],[1.25,4.8]],0.5,0.35);
  gxBake(g);gxLod(g,650);return g}
// Motorlu pilləkən maşını (pilləkən + məhəccər)
function makeStairs(door,l,h){const M=gxMats(),g=new THREE.Group();g.position.set(door.x,0,door.z);g.rotation.y=Math.atan2(l.x,l.z);
  const run=h*1.25;
  g.add(bx(2.4,0.5,run+3.4,M.paintW,0,0.75,run/2+0.6));
  cabin(g,2.3,1.5,1.6,M.paintW,0,1.0,run+1.6);beacon(g,0.8,2.65,run+1.6);
  wheels(g,[[-1.05,1.2],[1.05,1.2],[-1.05,run+1.4],[1.05,run+1.4]],0.42,0.32);
  const n=Math.max(8,Math.round(h/0.2));
  for(let i=0;i<n;i++){const t=i/(n-1);g.add(bx(1.5,0.06,0.32,M.tread,0,1.1+(h-1.1)*(1-t),0.4+run*t))}
  [-1,1].forEach(s=>{const sb=bx(0.12,0.3,Math.hypot(run,h-1.1)+0.2,M.paintW,s*0.8,1.0+(h-1.1)/2,0.4+run/2);sb.rotation.x=Math.atan2(h-1.1,run);g.add(sb);
    const rail=bx(0.05,0.05,Math.hypot(run,h-1.1),M.chrome,s*0.8,2.0+(h-1.1)/2,0.4+run/2);rail.rotation.x=Math.atan2(h-1.1,run);g.add(rail);
    for(let t=0;t<=1;t+=0.25)g.add(bx(0.04,1.0,0.04,M.chrome,s*0.8,1.6+(h-1.1)*(1-t),0.4+run*t))});
  g.add(bx(1.8,0.08,1.2,M.tread,0,h,-0.2));
  g.userData.bottom=run+1;gxBake(g);gxLod(g,650);return g}
// Yerüstü enerji bloku (GPU)
function makeGPU(){const M=gxMats(),g=new THREE.Group();g.add(rbox(1.4,1.3,2.4,0.15,M.paintW,0,1.05,0));g.add(bx(1.42,0.2,2.42,M.paintB,0,1.4,0));
  wheels(g,[[-0.55,-0.8],[0.55,-0.8],[-0.55,0.8],[0.55,0.8]],0.3,0.2);gxBake(g);gxLod(g,650);return g}
// Konus
let CONE_GEO=null;
function makeCone(){const M=gxMats();if(!CONE_GEO)CONE_GEO=new THREE.CylinderGeometry(0.04,0.2,0.75,14);
  const g=new THREE.Group(),c=new THREE.Mesh(CONE_GEO,M.paintO);c.position.y=0.42;c.castShadow=true;g.add(c);
  const s=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.13,0.14,14),M.paintW);s.position.y=0.5;g.add(s);g.add(bx(0.45,0.05,0.45,M.paintO,0,0.025,0));gxBake(g);gxLod(g,650);return g}
// ---- İnsan modeli (gövdə, qollar, ayaqlar; yürüş animasiyası) ----
const PX={};
function makePerson(vest){if(!PX.leg){PX.leg=new THREE.BoxGeometry(0.15,0.82,0.17);PX.leg.translate(0,-0.41,0);PX.arm=new THREE.BoxGeometry(0.11,0.66,0.12);PX.arm.translate(0,-0.33,0);
    PX.torso=new THREE.CylinderGeometry(0.2,0.17,0.62,10);PX.head=new THREE.SphereGeometry(0.115,12,10);PX.hair=new THREE.SphereGeometry(0.122,12,8,0,Math.PI*2,0,Math.PI/2);
    PX.skin=[0xe0b494,0xc68e6a,0x8d5a3b,0xf1cfb4].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:0.7}));PX.hairM=[0x1b1410,0x3b2618,0x6b4a2b,0x111111].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:0.8}));
    PX.pants=[0x1f2733,0x2a2a2a,0x3d4a5a,0x4d3b2a].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:0.85}));PX.bag=new THREE.MeshStandardMaterial({color:0x222,roughness:0.5})}
  const R=a=>a[Math.floor(Math.random()*a.length)];
  const top=vest?new THREE.MeshStandardMaterial({color:0xff7a00,roughness:0.5,emissive:0x331200}):new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(Math.random(),0.45,0.25+Math.random()*0.35),roughness:0.75});
  const g=new THREE.Group(),pants=R(PX.pants),skin=R(PX.skin);
  const legs=[-1,1].map(s=>{const m=new THREE.Mesh(PX.leg,pants);m.position.set(s*0.1,0.84,0);m.castShadow=true;g.add(m);return m});
  const t=new THREE.Mesh(PX.torso,top);t.position.y=1.15;t.castShadow=true;g.add(t);
  const arms=[-1,1].map(s=>{const m=new THREE.Mesh(PX.arm,top);m.position.set(s*0.26,1.42,0);g.add(m);return m});
  const h=new THREE.Mesh(PX.head,skin);h.position.y=1.6;g.add(h);const hr=new THREE.Mesh(PX.hair,R(PX.hairM));hr.position.y=1.62;g.add(hr);
  if(!vest&&Math.random()<0.6){const b=bx(0.35,0.45,0.22,PX.bag,0.32,0.45,0.1);g.add(b);b.castShadow=true}
  if(vest)g.add(bx(0.36,0.06,0.3,new THREE.MeshStandardMaterial({color:0xdfe7d0,emissive:0x555555}),0,1.18,0));
  arms.forEach(a=>a.userData.keep=1);legs.forEach(l=>l.userData.keep=1);gxBake(g);
  g.userData.legs=legs;g.userData.arms=arms;g.userData.walk=w=>{const a=Math.sin(w)*0.5;legs[0].rotation.x=a;legs[1].rotation.x=-a;arms[0].rotation.x=-a*0.8;arms[1].rotation.x=a*0.8};
  gxLod(g,650);return g}

// ================= YER XİDMƏTİ (stand-da) =================
function setupGround(A,stand,mode){mode=mode||'dep';
  const G={mode,pax:[],spawned:0,boarded:0,t:0,tc:0,vis:Math.min(48,Math.round(ac.pax/5)),tugOff:0,extra:[],crew:[]},y=A.elev,d=ac.door,wide=ac.code!=='C';
  const door=L2W(-d.r-0.3,-ac.L/2+d.back);G.doorY=y+d.h;
  const f={x:-Math.sin(st.yaw),z:-Math.cos(st.yaw)},l={x:-Math.cos(st.yaw),z:Math.sin(st.yaw)};G.f=f;G.l=l;
  const put=(o,lx,lz,rot)=>{const p=L2W(lx,lz);o.position.set(p.x,y,p.z);o.rotation.y=st.yaw+(rot||0);return o};
  if(stand.type==='contact'){
    // Gövdənin real səthini şüa ilə tap: kabinin körüyü gövdəyə tam söykənsin
    plane.position.set(st.x,st.y+plane.userData.yOff,st.z);plane.rotation.set(0,st.yaw,0);plane.updateMatrixWorld(true);
    const rc=new THREE.Raycaster(new THREE.Vector3(door.x+l.x*9,G.doorY+1.0,door.z+l.z*9),new THREE.Vector3(-l.x,0,-l.z),0,16);
    const hit=rc.intersectObject(plane,true).find(h=>h.object.visible!==false);
    const surf=hit?{x:hit.point.x,z:hit.point.z}:door;G.surf=surf;
    G.jb=stand.jb||(stand.jb=makeJetBridge(A,door,f,l));G.jb.dockTo(surf,d.h,f,l,hit?2.3:2.45);G.jb.set(mode==='dep'?1:0);G.path=G.jb.path()}
  else{G.stairs=makeStairs({x:door.x,z:door.z},l,d.h);G.stairs.position.y=y;
    const bot={x:door.x+l.x*G.stairs.userData.bottom,z:door.z+l.z*G.stairs.userData.bottom};
    const busP={x:door.x+l.x*30-f.x*4,z:door.z+l.z*30-f.z*4};G.bus=makeBus(busP,st.yaw);G.bus.position.y=y;
    G.path=polyPath([{x:busP.x+f.x*2-l.x*1.6,y,z:busP.z+f.z*2-l.z*1.6},{x:bot.x,y,z:bot.z},{x:door.x,y:G.doorY,z:door.z},{x:door.x-l.x*1.2,y:G.doorY,z:door.z-l.z*1.2}]);
    if(mode==='arr'){G.stairsHome=G.stairs.position.clone();G.busHome=G.bus.position.clone();
      G.stairs.position.addScaledVector(new THREE.Vector3(l.x,0,l.z),28);G.bus.position.addScaledVector(new THREE.Vector3(-f.x,0,-f.z),70)}}
  const half=ac.L/2;
  // Katerinq (sağ arxa qapı), bant yükləyici + baqaj (sağ ön/arxa yük), yanacaq (sağ qanad), GPU (burun)
  if(mode==='dep'){G.cat=put(makeCatering(),d.r+5.6,half-ac.L*0.12,-Math.PI/2);G.catH=d.h}
  G.belt=put(makeBeltLoader(wide?3.0:2.1),d.r+5.0,-half+ac.L*0.3,-Math.PI/2);
  G.bag=put(makeBaggage(wide),d.r+12,-half+ac.L*0.22,0);
  if(mode==='dep')G.fuel=put(makeFuel(),ac.S*0.24,ac.L*0.02,Math.PI/2);
  else{G.bagHome=G.bag.position.clone();G.bag.position.addScaledVector(new THREE.Vector3(-l.x,0,-l.z),40)}
  G.gpu=put(makeGPU(),1.8,-half+3,0.3);
  G.cones=[[0,-half-1.5],[ac.S*0.31,-ac.L*0.02],[-ac.S*0.31,-ac.L*0.02],[ac.S/2+1,ac.L*0.08],[-ac.S/2-1,ac.L*0.08],[0,half+1.5]].map(([x,z])=>put(makeCone(),x,z));
  // Yer heyəti (narıncı jilet)
  G.crew=[[2.5,-half-4],[d.r+3,half-ac.L*0.25],[ac.S*0.2,ac.L*0.06],[-d.r-4,-half+ac.L*0.4]].map(([x,z],i)=>{const p=put(makePerson(true),x,z,i*1.7);return p});
  G.tug=makeTug();G.tug.visible=false;G.tug.position.y=y;
  G.vehicles=[G.bag,G.fuel,G.bus,G.stairs,G.cat,G.belt,G.gpu,...G.cones,...G.crew].filter(Boolean);
  return G}
function updGround(T,dt){const G=T.G;if(!G)return;G.t+=dt;
  const total=G.vis;
  if(T.stage==='board'){
    if(G.spawned<total&&G.t>G.spawned*1.25){const p=makePerson(false);p.userData.t=0;G.pax.push(p);G.spawned++}
    if(G.cat)G.cat.userData.setLift(Math.min(G.catH,G.t*0.5));
  }
  // Gəliş: körpü/pilləkən qoşulur, sonra sərnişinlər qapıdan çıxıb terminala (avtobusa) gedir
  if(T.stage==='dock'){G.tc+=dt;const k=clamp(G.tc/10,0,1);
    if(G.jb)G.jb.set(k);
    if(G.stairs){const e=k*k*(3-2*k);G.stairs.position.lerp(G.stairsHome,Math.min(1,dt*0.6+e*0.02));G.bus.position.lerp(G.busHome,Math.min(1,dt*0.5))}
    if(G.bagHome)G.bag.position.lerp(G.bagHome,Math.min(1,dt*0.5));
    if(G.tc>11){T.stage='deboard';G.t=0}}
  if(T.stage==='deboard'){
    if(G.spawned<total&&G.t>G.spawned*1.2){const p=makePerson(false);p.userData.t=0;p.userData.rev=true;G.pax.push(p);G.spawned++}}
  for(const p of G.pax){if(!p.visible)continue;p.userData.t+=dt*1.35;
    const len=G.path(0).len,tt=p.userData.rev?len-p.userData.t:p.userData.t,q=G.path(tt),q2=G.path(p.userData.rev?tt-0.5:tt+0.5);
    p.position.set(q.x,q.y,q.z);p.rotation.y=Math.atan2(q2.x-q.x,q2.z-q.z);p.userData.walk(p.userData.t*4.2);
    if(p.userData.t>=len){p.visible=false;G.boarded++}}
  if(T.stage==='deboard'&&G.boarded>=total){T.stage='arrived';G.tc=0}
  G.crew.forEach((c,i)=>{c.userData.walk(Math.sin(G.t*0.7+i)*0.6);c.rotation.y+=Math.sin(G.t*0.3+i)*dt*0.3});
  if(T.stage==='board'&&G.boarded>=total){T.stage='close';G.tc=0}
  if(T.stage==='close'){G.tc+=dt;const k=Math.min(1,G.tc/6);
    if(G.jb)G.jb.set(1-k);
    if(G.cat)G.cat.userData.setLift(G.catH*(1-k));
    G.vehicles.forEach(v=>{const away=(v===G.stairs||v===G.bus)?G.l:{x:-G.l.x,z:-G.l.z},sp=(v===G.stairs||v===G.bus)?(k>0.2?6:0):6*k;v.position.x+=away.x*dt*sp;v.position.z+=away.z*dt*sp});
    if(G.tc>8){G.vehicles.forEach(v=>v.visible=false);G.pax.forEach(p=>scene.remove(p));G.pax=[];T.stage='ready';G.tug.visible=true;
      tkoBtn.textContent='PUSHBACK ▶';tkoBtn.style.display='block';timeScale=1;tsBtn.textContent='⏩ x1'}}
  if(G.tug.visible){
    const zN=ac.gs?-ac.L/2+ac.gs.nose:-ac.L/2+ac.L*0.13;
    if(['ready','push','turn'].includes(T.stage)){const p=L2W(0,zN-9.8);G.tug.position.x=p.x;G.tug.position.z=p.z;G.tug.rotation.y=st.yaw+Math.PI;
      const bar=G.tug.userData.bar;bar.visible=true;bar.scale.z=5.2;}
    else{G.tug.userData.bar.visible=false;G.tugOff+=dt;G.tug.position.x+=G.l.x*dt*5;G.tug.position.z+=G.l.z*dt*5;G.tug.rotation.y=st.yaw+Math.PI/2;if(G.tugOff>12)G.tug.visible=false}}
}
// Mayak işıqlarının yanıb-sönməsi
function gxTick(t){if(GX.beacons)GX.beacons.forEach((b,i)=>b.material=((t+i*137)%900)<180?gxMats().beacon:gxMats().plastic)}

// ================= ÇƏMƏNLİK, NİŞANLAR, İŞIQ DİRƏKLƏRİ =================
GX.time={value:0};GX.grassChunks=[];GX.ai=[];
// Aeroport ərazisində səki/bina maskası (4 m piksel) — ot yalnız boş yerlərə
function gxMask(A,hl,hw,px){
  const W=Math.ceil(2*hl/px),H=Math.ceil(2*hw/px),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const ax=A.ux,az=A.uz,toC=(q)=>{const p=W2(q);const rx=p.x-A.cx,rz=p.z-A.cz;return [(rx*ax+rz*az+hl)/px,(-rx*az+rz*ax+hw)/px]};
  x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#000';x.strokeStyle='#000';x.lineCap=x.lineJoin='round';
  const L=A.layout||{};
  (L.aprons||[]).forEach(r=>{x.beginPath();r.forEach((q,i)=>{const [u,v]=toC(q);i?x.lineTo(u,v):x.moveTo(u,v)});x.closePath();x.fill();x.lineWidth=10/px;x.stroke()});
  (L.taxiways||[]).forEach(t=>{x.lineWidth=((t.w||23)+14)/px;x.beginPath();t.pts.forEach((q,i)=>{const [u,v]=toC(q);i?x.lineTo(u,v):x.moveTo(u,v)});x.stroke()});
  (L.buildings||[]).forEach(b=>{x.beginPath();b.poly.forEach((q,i)=>{const [u,v]=toC(q);i?x.lineTo(u,v):x.moveTo(u,v)});x.closePath();x.fill();x.lineWidth=6/px;x.stroke()});
  x.fillRect(0,(hw-(A.wid/2+22))/px,W,(A.wid+44)/px);
  (L.extra_runways||[]).forEach(r=>{const e=Object.values(r.ends);x.lineWidth=((r.width_m||45)+40)/px;x.beginPath();const a=toC([e[0].lat,e[0].lon]),b=toC([e[1].lat,e[1].lon]);x.moveTo(...a);x.lineTo(...b);x.stroke()});
  const d=x.getImageData(0,0,W,H).data;return {W,H,px,hl,hw,ok:(u,v)=>{const i=Math.floor(v/px)*W+Math.floor(u/px);return i>=0&&i<W*H&&d[i*4]>128},
    w2:(lu,lv)=>({x:A.cx+ax*(lu-hl)-az*(lv-hw),z:A.cz+az*(lu-hl)+ax*(lv-hw)})}}
function gxGrassTex(){if(GX.gTex)return GX.gTex;
  GX.gTex=gxTex(512,512,(x,w,h)=>{x.fillStyle='#6f8a3c';x.fillRect(0,0,w,h);
    for(let i=0;i<9000;i++){const l=28+Math.random()*26;x.strokeStyle=`hsl(${70+Math.random()*30},${35+Math.random()*25}%,${l}%)`;x.lineWidth=1+Math.random();const X=Math.random()*w,Y=Math.random()*h;x.beginPath();x.moveTo(X,Y);x.lineTo(X+(Math.random()-0.5)*4,Y-3-Math.random()*6);x.stroke()}
    for(let i=0;i<40;i++){x.fillStyle=`rgba(${120+Math.random()*40},${110+Math.random()*30},60,.18)`;x.beginPath();x.arc(Math.random()*w,Math.random()*h,10+Math.random()*30,0,7);x.fill()}});
  GX.tTex=gxTex(128,128,(x,w,h)=>{x.clearRect(0,0,w,h);for(let i=0;i<55;i++){const X=10+Math.random()*108,l=30+Math.random()*30;x.strokeStyle=`hsl(${68+Math.random()*35},${40+Math.random()*25}%,${l}%)`;x.lineWidth=2+Math.random()*2;
    x.beginPath();x.moveTo(X,h);x.quadraticCurveTo(X+(Math.random()-0.5)*20,h*0.5,X+(Math.random()-0.5)*36,h*(0.05+Math.random()*0.4));x.stroke()}});
  GX.tTex.wrapS=GX.tTex.wrapT=THREE.ClampToEdgeWrapping;GX.tTex.generateMipmaps=false;GX.tTex.minFilter=THREE.LinearFilter;GX.tTex=gxBleed(GX.tTex,96,118,52);return GX.gTex}
function gxGrass(A){
  const hl=A.len/2+900,hw=Math.min(A.flatW||900,2600)+200,M=gxMask(A,hl,hw,4);gxGrassTex();
  A.gmask={M,hl,hw};
  // 1) Ot örtüyü (kənarlarda peyk şəklinə yumşaq keçid)
  const geo=new THREE.PlaneGeometry(2*hl,2*hw,Math.ceil(2*hl/100),Math.ceil(2*hw/100));/* böyük üçbucaqlar log-depth-də apronla qarışır */geo.rotateX(-Math.PI/2);
  const mat=new THREE.MeshLambertMaterial({map:GX.gTex,transparent:true,depthWrite:true});
  mat.onBeforeCompile=sh=>{sh.uniforms.gRep={value:new THREE.Vector2(2*hl/9,2*hw/9)};sh.uniforms.gSize={value:new THREE.Vector2(2*hl,2*hw)};
    sh.fragmentShader='uniform vec2 gRep;uniform vec2 gSize;\n'+sh.fragmentShader.replace('#include <map_fragment>',
      `vec4 texelColor=texture2D(map,vUv*gRep);texelColor=mapTexelToLinear(texelColor);vec4 t2=texture2D(map,vUv*gRep*0.13+0.37);diffuseColor*=mix(texelColor,t2,0.35);
       vec2 e=min(vUv,1.0-vUv)*gSize;diffuseColor.a*=clamp(min(e.x,e.y)/350.0,0.0,1.0);`)};
  const m=new THREE.Mesh(geo,mat);m.position.set(A.cx,A.elev+0.035,A.cz);m.rotation.y=Math.atan2(-A.ux,-A.uz)+Math.PI/2;m.renderOrder=-1;m.receiveShadow=true;scene.add(m);
  // Yerləşmə yoxlaması: PlaneGeometry rotation ilə maska oxlarının uyğunluğu
  // 2) Ot kolları (instanced, külək) — 300 m-lik çanklarda, yaxında görünür
  if(!GX.tGeo){const g=new THREE.BufferGeometry(),P=[],U=[],N=[],I=[];
    for(let k=0;k<3;k++){const a=k*Math.PI/3,c=Math.cos(a)*0.6,s=Math.sin(a)*0.6,b=P.length/3;P.push(-c,0,-s,c,0,s,c,1,s,-c,1,-s);U.push(0,0,1,0,1,1,0,1);N.push(0,1,0,0,1,0,0,1,0,0,1,0);I.push(b,b+1,b+2,b,b+2,b+3)}
    g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);GX.tGeo=g;
    GX.tMat=new THREE.MeshLambertMaterial({map:GX.tTex,alphaTest:0.5,side:THREE.DoubleSide});
    GX.tMat.onBeforeCompile=sh=>{sh.uniforms.uTime=GX.time;sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      `vec3 transformed=vec3(position);float ph=instanceMatrix[3].x*0.13+instanceMatrix[3].z*0.11;transformed.x+=sin(uTime*1.7+ph)*0.12*position.y;transformed.z+=cos(uTime*1.3+ph)*0.08*position.y;`)}}
  const CS=300,chunks=new Map(),rnd=mulberry(A.code.length*977+13),N=A.code==='GYD'?70000:40000;let placed=0;
  for(let i=0;i<N*3&&placed<N;i++){const u=rnd()*M.W*M.px,v=rnd()*M.H*M.px;if(!M.ok(u,v))continue;
    // səkiyə yaxın (≤140 m) yerlərdə daha sıx
    let near=false;for(const [du,dv] of [[60,0],[-60,0],[0,60],[0,-60],[140,0],[-140,0],[0,140],[0,-140]])if(!M.ok(u+du,v+dv)){near=true;break}
    if(!near&&rnd()>0.25)continue;
    const p=M.w2(u,v),k=Math.floor(p.x/CS)+','+Math.floor(p.z/CS);let c=chunks.get(k);if(!c){c={x:(Math.floor(p.x/CS)+0.5)*CS,z:(Math.floor(p.z/CS)+0.5)*CS,pts:[]};chunks.set(k,c)}c.pts.push(p.x,p.z,rnd());placed++}
  const mt=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(),pp=new THREE.Vector3(),ay=new THREE.Vector3(0,1,0);
  for(const c of chunks.values()){const n=c.pts.length/3,im=new THREE.InstancedMesh(GX.tGeo,GX.tMat,n);
    for(let i=0;i<n;i++){const r=c.pts[i*3+2],sc=0.55+r*0.7;pp.set(c.pts[i*3]-c.x,0,c.pts[i*3+1]-c.z);q.setFromAxisAngle(ay,r*20);s.set(sc*1.4,sc*(0.7+r*0.5),sc*1.4);mt.compose(pp,q,s);im.setMatrixAt(i,mt)}
    im.position.set(c.x,A.elev+0.03,c.z);im.frustumCulled=false;im.visible=false;scene.add(im);GX.grassChunks.push({m:im,x:c.x,z:c.z})}
  return M}
// Stand nişanları: sarı giriş xətti, dayanma xətti, stand nömrəsi; işıq dirəkləri; taksi yolu kənar işıqları
function gxMarkings(A){
  const L=A.layout;if(!L)return;const O={x:Math.round(A.cx),z:Math.round(A.cz)},y=A.elev+0.19;
  const P=[],U=[],Wp=[],Wu=[];
  const strip=(arr,ua,x0,z0,x1,z1,w)=>{const dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz)||1,nx=-dz/l*w/2,nz=dx/l*w/2;
    arr.push(x0+nx,0,z0+nz,x0-nx,0,z0-nz,x1+nx,0,z1+nz, x1+nx,0,z1+nz,x0-nx,0,z0-nz,x1-nx,0,z1-nz);for(let i=0;i<6;i++)ua.push(0,0)};
  for(const s of A.stands){const h=s.nose_heading*Math.PI/180,fx=Math.sin(h),fz=-Math.cos(h),lx=fz,lz=-fx;
    strip(P,U,s.nx-fx*95,s.nz-fz*95,s.nx+fx*1,s.nz+fz*1,0.25);
    strip(P,U,s.nx+fx*1.5-lx*3,s.nz+fz*1.5-lz*3,s.nx+fx*1.5+lx*3,s.nz+fz*1.5+lz*3,0.4);
    const half=(s.icao_code==='F'?82:s.icao_code==='E'?68:38)/2;   // təhlükəsizlik zonası (qırmızı)
    [[-1,-1,-1,1],[1,-1,1,1]].forEach(([a,b,c,d])=>strip(Wp,Wu,s.nx+lx*half*a-fx*0,s.nz+lz*half*a,s.nx+lx*half*c-fx*(half*2.2),s.nz+lz*half*c-fz*(half*2.2),0.2));
    // Nömrə
    const t=gxTex(128,64,(x,w,hh)=>{x.clearRect(0,0,w,hh);x.fillStyle='#f2c200';x.font='bold 54px Arial';x.textAlign='center';x.fillText(s.id,w/2,54)},1,1);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;
    const nm=new THREE.Mesh(new THREE.PlaneGeometry(6,3),new THREE.MeshLambertMaterial({map:t,transparent:true,depthWrite:false}));nm.rotation.order='YXZ';nm.rotation.set(-Math.PI/2,-h+Math.PI,0);
    nm.position.set(s.nx-fx*12,y+0.01,s.nz-fz*12);scene.add(nm)}
  scene.add(flatMesh(P,U,new THREE.MeshLambertMaterial({color:0xf2c200}),y,4,O));
  scene.add(flatMesh(Wp,Wu,new THREE.MeshLambertMaterial({color:0xd02020}),y,4,O));
  // İşıq dirəkləri apron kənarı boyunca
  const M=gxMats(),poles=[];
  (L.aprons||[]).forEach(r=>{const pts=r.map(W2);let acc=0;for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],l=Math.hypot(b.x-a.x,b.z-a.z);
    for(let d=(150-acc%150);d<l;d+=150)poles.push({x:a.x+(b.x-a.x)*d/l,z:a.z+(b.z-a.z)*d/l});acc+=l}});
  const twSeg=[];(L.taxiways||[]).forEach((t,ti)=>{const pts=t.pts.map(W2);for(let i=1;i<pts.length;i++)twSeg.push(pts[i-1].x,pts[i-1].z,pts[i].x,pts[i].z,(t.w||23)/2,ti)});
  const segD=(x,z,i)=>{const ax=twSeg[i],az=twSeg[i+1],ex=twSeg[i+2]-ax,ez=twSeg[i+3]-az,l2=ex*ex+ez*ez||1,t=Math.max(0,Math.min(1,((x-ax)*ex+(z-az)*ez)/l2));return Math.hypot(x-ax-ex*t,z-az-ez*t)};
  const onTw=(x,z,pad,skip)=>{for(let i=0;i<twSeg.length;i+=6)if(twSeg[i+5]!==skip&&segD(x,z,i)<twSeg[i+4]+pad)return true;return false};
  const inPoly=(x,z,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){if(((P[i].z>z)!==(P[j].z>z))&&(x<(P[j].x-P[i].x)*(z-P[i].z)/(P[j].z-P[i].z)+P[i].x))c=!c}return c};
  const aprP=(L.aprons||[]).map(r=>r.map(W2)),bldP=(L.buildings||[]).map(b=>b.poly.map(W2));
  const rwys=[{cx:A.cx,cz:A.cz,ux:A.ux,uz:A.uz,len:A.len,w:A.wid}];(L.extra_runways||[]).forEach(r=>{const e=Object.values(r.ends).map(q=>W2([q.lat,q.lon])),dx=e[1].x-e[0].x,dz=e[1].z-e[0].z,l=Math.hypot(dx,dz);rwys.push({cx:(e[0].x+e[1].x)/2,cz:(e[0].z+e[1].z)/2,ux:dx/l,uz:dz/l,len:l,w:r.width_m||45})});
  const onRw=(x,z,pad)=>rwys.some(R=>{const rx=x-R.cx,rz=z-R.cz;return Math.abs(rx*R.ux+rz*R.uz)<R.len/2+pad&&Math.abs(-rx*R.uz+rz*R.ux)<R.w/2+pad});
  for(let i=poles.length-1;i>=0;i--){const p=poles[i];if(onTw(p.x,p.z,6,-1)||bldP.some(P=>inPoly(p.x,p.z,P))||onRw(p.x,p.z,20))poles.splice(i,1)}
  if(poles.length){const pg=new THREE.CylinderGeometry(0.22,0.38,28,10);pg.translate(0,14,0);const hg=new THREE.BoxGeometry(3.2,0.7,1.4);hg.translate(0,28.2,0);
    const pm=new THREE.InstancedMesh(pg,M.steel,poles.length),hm=new THREE.InstancedMesh(hg,new THREE.MeshBasicMaterial({color:0xfff3d6}),poles.length),mt=new THREE.Matrix4();
    poles.forEach((p,i)=>{mt.makeRotationY(hash2(p.x,p.z)*6);mt.setPosition(p.x-O.x,0,p.z-O.z);pm.setMatrixAt(i,mt);hm.setMatrixAt(i,mt)});
    [pm,hm].forEach(m=>{m.position.set(O.x,A.elev,O.z);m.castShadow=true;m.frustumCulled=false;scene.add(m)})}
  // Taksi yolu kənar işıqları (mavi)
  const bl=[];(L.taxiways||[]).forEach((t,ti)=>{t._i=ti;const pts=t.pts.map(W2),w=(t.w||23)/2+1.5;for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],l=Math.hypot(b.x-a.x,b.z-a.z);if(l<1)continue;const nx=-(b.z-a.z)/l,nz=(b.x-a.x)/l;
    for(let d=0;d<l;d+=60)[-1,1].forEach(s=>{const x=a.x+(b.x-a.x)*d/l+nx*w*s,z=a.z+(b.z-a.z)*d/l+nz*w*s;if(!onRw(x,z,3)&&!aprP.some(P=>inPoly(x,z,P))&&!onTw(x,z,0.5,t._i))bl.push({x,z})})}});
  if(bl.length){const g=new THREE.CylinderGeometry(0.12,0.12,0.35,6);g.translate(0,0.35,0);const m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({color:0x2a6bff}),bl.length),mt=new THREE.Matrix4();
    bl.forEach((p,i)=>{mt.makeTranslation(p.x-O.x,0,p.z-O.z);m.setMatrixAt(i,mt)});m.position.set(O.x,A.elev,O.z);m.frustumCulled=false;scene.add(m)}
}
// Ağac üçün yer yoxlaması: aeroport səkisindən (zolaq, taksi yolu, apron, bina) uzaq olmalıdır
function gxTreeOk(x,z){for(const A of Object.values(AIRPORTS)){const G=A.gmask;if(!G)continue;
    const rx=x-A.cx,rz=z-A.cz,u=rx*A.ux+rz*A.uz+G.hl,v=-rx*A.uz+rz*A.ux+G.hw;
    if(u<-60||v<-60||u>2*G.hl+60||v>2*G.hw+60)continue;
    if(Math.abs(v-G.hw)<A.wid/2+150&&u>G.hl-A.len/2-400&&u<G.hl+A.len/2+400)return false;   // zolaq zolağı (strip)
    for(const [du,dv] of [[0,0],[45,0],[-45,0],[0,45],[0,-45],[32,32],[-32,32],[32,-32],[-32,-32]]){const uu=u+du,vv=v+dv;
      if(uu>=0&&vv>=0&&uu<2*G.hl&&vv<2*G.hw&&!G.M.ok(uu,vv))return false}}
  return true}
function gxAirportExtras(A){if(!A.layout||!A.layout.aprons)return;gxGrass(A);gxMarkings(A);gxTrafficSetup(A)}

// ================= HƏRƏKƏT EDƏN DÜNYA: apron maşınları + AI təyyarələr =================
function gxTrafficSetup(A){
  const st0=A.stands;if(st0.length<3)return;
  // Xidmət yolu: stand burunlarının qabağında (terminala tərəf 14 m) əsas apron oxu boyunca sıralanmış
  let mx=0,mz=0;st0.forEach(s=>{mx+=s.nx;mz+=s.nz});mx/=st0.length;mz/=st0.length;
  let sxx=0,sxz=0,szz=0;st0.forEach(s=>{const dx=s.nx-mx,dz=s.nz-mz;sxx+=dx*dx;sxz+=dx*dz;szz+=dz*dz});const ang=0.5*Math.atan2(2*sxz,sxx-szz),ex=Math.cos(ang),ez=Math.sin(ang);
  const road=st0.map(s=>{const h=s.nose_heading*Math.PI/180,L=s.icao_code==='F'?80:s.icao_code==='E'?72:45;return {x:s.nx-Math.sin(h)*L,z:s.nz+Math.cos(h)*L}}).sort((a,b)=>(a.x-mx)*ex+(a.z-mz)*ez-((b.x-mx)*ex+(b.z-mz)*ez));
  // yalnız apron üstündən keçən (bina və otdan keçməyən) ən uzun ardıcıl hissəni saxla; nöqtələr stand-dan geriyə (dayanma xəttinin arxasına) çəkilir
  {const L=A.layout||{},aprP=(L.aprons||[]).map(r=>r.map(W2)),bldP=(L.buildings||[]).map(b=>b.poly.map(W2));
   const inPoly=(x,z,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){if(((P[i].z>z)!==(P[j].z>z))&&(x<(P[j].x-P[i].x)*(z-P[i].z)/(P[j].z-P[i].z)+P[i].x))c=!c}return c};
   const good=(x,z)=>aprP.some(P=>inPoly(x,z,P))&&!bldP.some(P=>inPoly(x,z,P));
   const segOk=(a,b)=>{const l=Math.hypot(b.x-a.x,b.z-a.z);if(l>260)return false;for(let d=0;d<=l;d+=8){const t=l?d/l:0;if(!good(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false}return true};
   const pts=road.filter(p=>good(p.x,p.z));let best=[],cur=[];
   for(const p of pts){if(cur.length&&!segOk(cur[cur.length-1],p)){if(cur.length>best.length)best=cur;cur=[]}cur.push(p)}if(cur.length>best.length)best=cur;
   road.length=0;best.forEach(p=>road.push(p))}
  if(road.length<2){GX.ai.push({type:'plane',A,state:'idle',t:20+hash2(A.cz,1)*40,o:null});return}
  const mk=[()=>makeBaggage(false),()=>makeTug(),()=>makeFuel(),()=>makeBaggage(true),()=>makeCatering(),()=>makeGPU()];
  const n=Math.min(8,road.length);
  for(let i=0;i<n;i++){const v=mk[i%mk.length]();if(v.userData.bar)v.userData.bar.visible=false;v.position.y=A.elev;GX.ai.push({type:'car',A,o:v,path:road,u:(i/n)*(road.length-1),dir:i%2?1:-1,spd:5+hash2(i,A.cx)*4,lane:i%2?2.5:-2.5})}
  GX.ai.push({type:'plane',A,state:'idle',t:20+hash2(A.cz,1)*40,o:null})}
function gxPathPos(path,u){const i=Math.max(0,Math.min(path.length-2,Math.floor(u))),f=Math.min(1,Math.max(0,u-i)),a=path[i],b=path[i+1];return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,dx:b.x-a.x,dz:b.z-a.z}}
async function gxAIPlane(T,dt){
  const A=T.A;
  // GYD: köməkçi zolaq (17/35); GNJ: əsas zolaq — oyunçu zolağa yaxındırsa gözləyir
  let R=null;if(A.layout.extra_runways&&A.layout.extra_runways.length){const r=A.layout.extra_runways[0],e=Object.values(r.ends).map(q=>W2([q.lat,q.lon]));
    const dx=e[1].x-e[0].x,dz=e[1].z-e[0].z,l=Math.hypot(dx,dz);R={x0:e[0].x,z0:e[0].z,ux:dx/l,uz:dz/l,len:l}}
  else{const ids=Object.keys(A.rw),E=A.rw[ids[0]];R={x0:E.tx,z0:E.tz,ux:E.ux,uz:E.uz,len:A.len,main:true}}
  if(T.state==='idle'){T.t-=dt;if(T.t>0)return;
    if(R.main&&st&&Math.hypot(st.x-A.cx,st.z-A.cz)<A.len*0.8+1500){T.t=30;return}
    T.state='loading';const key=hash2(T.t,performance.now())>0.5?'A350':'A320';
    const fid=FLIGHT;try{T.o=await makePlane(key)}catch(e){T.state='idle';T.t=60;return}
    if(fid!==FLIGHT){T.o=null;return}
    {const L=T.o.userData.land;if(L&&L.parent)L.parent.remove(L)}scene.add(T.o);T.ac=AIRCRAFT[key];T.land=Math.random()<0.5;T.s=T.land?-9000:0;T.v=T.land?72:0;T.state='fly';return}
  if(T.state!=='fly'||!T.o)return;
  const o=T.o,ud=o.userData,yaw=Math.atan2(-R.ux,-R.uz);let y=0,pitch=0;
  if(T.land){T.s+=T.v*dt;if(T.s<0){y=-T.s*Math.tan(3*Math.PI/180)+1;pitch=0.04}else{y=0;pitch=0;T.v=Math.max(15,T.v-2.6*dt);if(T.s>R.len*0.75){T.state='end'}}ud.setGear&&ud.setGear(1)}
  else{T.v=Math.min(95,T.v+2.2*dt);T.s+=T.v*dt;if(T.v>75){T.cl=(T.cl||0)+dt;y=Math.pow(T.cl,1.6)*2.2;pitch=Math.min(0.17,T.cl*0.05)}ud.setGear&&ud.setGear(clamp(1-(T.cl||0)/9,0,1));if(T.s>R.len+12000)T.state='end'}
  o.position.set(R.x0+R.ux*T.s,A.elev+y+ud.yOff,R.z0+R.uz*T.s);o.rotation.set(pitch,yaw,0);
  if(ud.fans)ud.fans.forEach(f=>f.rotation.z+=dt*30);
  if(T.state==='end'){scene.remove(o);T.o=null;T.state='idle';T.t=60+Math.random()*90;T.cl=0}}
function gxTraffic(dt){
  for(const T of GX.ai){
    if(T.type==='car'){const d=T.path.length-1;T.u+=T.dir*T.spd*dt/Math.max(1,Math.hypot(T.path[1].x-T.path[0].x,T.path[1].z-T.path[0].z));
      if(T.u>d){T.u=d;T.dir=-1}if(T.u<0){T.u=0;T.dir=1}
      const p=gxPathPos(T.path,T.u),l=Math.hypot(p.dx,p.dz)||1,nx=-p.dz/l*T.lane,nz=p.dx/l*T.lane;
      T.o.position.x=p.x+nx;T.o.position.z=p.z+nz;T.o.rotation.y=Math.atan2(-p.dx*T.dir,-p.dz*T.dir);
      (T.o.userData.wheels||[]).forEach(w=>w.rotation.x-=T.spd*dt/0.5)}
    else gxAIPlane(T,dt)}}
// Məsafəyə görə gizlətmə (LOD): uzaqdakı kiçik obyektlər render olunmur, .visible-a toxunmadan (layer 1)
function gxLod(g,r){g.userData.lodR=r;(GX.lod||(GX.lod=[])).push(g);if(!g.parent)scene.add(g);return g}
function gxLodTick(cam){if(!GX.lod)return;const now=performance.now();if(now-(GX.lodT||0)<250)return;GX.lodT=now;
  GX.lod=GX.lod.filter(o=>o.parent);for(const o of GX.lod){const p=o.position,far=Math.hypot(p.x-cam.x,p.y-cam.y,p.z-cam.z)>o.userData.lodR;
    if(far!==!!o.userData.far){o.userData.far=far;o.traverse(c=>c.layers.set(far?1:0))}}}
function gxFrame(t,dt){GX.time.value=t/1000;gxTick(t);if(!st||!scene)return;gxLodTick(camera.position);
  const cam=camera.position;for(const c of GX.grassChunks)c.m.visible=Math.hypot(c.x-cam.x,c.z-cam.z)<700&&cam.y-c.m.position.y<400;
  gxTraffic(Math.min(dt,0.1)*(typeof timeScale==='number'?Math.min(timeScale,4):1))}

// ---- Birləşdirmə: qrupdakı statik meşləri materiala görə tək meşə yığır (draw call azalır) ----
function gxBake(root,keep){
  keep=new Set(keep||[]);root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),by=new Map(),rm=[];
  const walk=o=>{for(const c of [...o.children]){if(keep.has(c)||c.userData.keep)continue;
      if(c.isMesh&&!c.isInstancedMesh&&!GX.beacons.includes(c)){const m=c.material;if(Array.isArray(m)){walk(c);continue}
        let g=c.geometry.index?c.geometry.toNonIndexed():c.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,c.matrixWorld));
        if(!g.attributes.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
        if(!by.has(m))by.set(m,[]);by.get(m).push(g);rm.push(c)}
      walk(c)}};
  walk(root);
  rm.forEach(c=>c.parent&&c.parent.remove(c));
  for(const [m,gs] of by){let n=0;gs.forEach(g=>n+=g.attributes.position.count);const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;
    gs.forEach(g=>{P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);U.set(g.attributes.uv.array,o*2);o+=g.attributes.position.count;g.dispose()});
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('normal',new THREE.BufferAttribute(N,3));G.setAttribute('uv',new THREE.BufferAttribute(U,2));G.computeBoundingSphere();
    const mm=new THREE.Mesh(G,m);mm.castShadow=true;mm.receiveShadow=true;root.add(mm)}
  return root}
