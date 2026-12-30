// =====================================================================
// Yüksək detallı aeroport qrafikası: jet bridge, xidmət maşınları,
// yer heyəti, konuslar, stand nişanları, işıq dirəkləri.
// index.html-dəki qlobal dəyişənlərdən istifadə edir (THREE, scene, renderer, st, ac, GM, box ...).
// =====================================================================
const GX={beacons:[]};
// ---- Kətan (canvas) teksturları ----
function gxTex(w,h,draw,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx||1,ry||1);t.anisotropy=Math.min(typeof GFXQ!=='undefined'&&GFXQ?GFXQ.aniso:8,renderer.capabilities.getMaxAnisotropy());t.encoding=THREE.sRGBEncoding;return t}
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

// ===== Realistik yer texnikası: ümumi kabina/şassi qurucusu =====
function gxVM(){if(GX.VM)return GX.VM;const M=gxMats(),S=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.5,metalness:0.1},o||{}));
  const alu=gxTex(512,128,(x,w,h)=>{x.fillStyle='#c9cdd1';x.fillRect(0,0,w,h);for(let i=0;i<900;i++){const v=Math.random()*40|0;x.fillStyle=`rgba(${v>20?255:60},${v>20?255:60},${v>20?255:70},.06)`;x.fillRect(Math.random()*w,Math.random()*h,40+Math.random()*160,1)}
    x.fillStyle='rgba(0,0,0,.18)';for(let i=0;i<w;i+=128)x.fillRect(i,0,2,h)});
  const shutter=gxTex(128,256,(x,w,h)=>{x.fillStyle='#e7e9ea';x.fillRect(0,0,w,h);for(let j=0;j<h;j+=10){x.fillStyle='rgba(0,0,0,.16)';x.fillRect(0,j,w,2);x.fillStyle='rgba(255,255,255,.5)';x.fillRect(0,j+2,w,1)}
    x.fillStyle='#9aa0a5';x.fillRect(w/2-14,h-16,28,8)});
  const grille=gxTex(128,64,(x,w,h)=>{x.fillStyle='#16181a';x.fillRect(0,0,w,h);for(let j=4;j<h;j+=8){x.fillStyle='#3a3e42';x.fillRect(4,j,w-8,3)}});
  const placard=gxTex(128,96,(x,w,h)=>{x.fillStyle='#ff7a00';x.fillRect(0,0,w,h);x.strokeStyle='#111';x.lineWidth=7;x.strokeRect(4,4,w-8,h-8);x.fillStyle='#111';x.fillRect(4,h/2-3,w-8,6);
    x.font='bold 32px Arial';x.textAlign='center';x.fillText('30',w/2,38);x.fillText('1863',w/2,h-16)});
  const curtain=gxTex(256,128,(x,w,h)=>{x.fillStyle='#1d3557';x.fillRect(0,0,w,h);for(let i=0;i<w;i+=32){x.fillStyle='rgba(0,0,0,.25)';x.fillRect(i,0,3,h)}x.fillStyle='#f2c200';x.fillRect(0,h-18,w,8);gxNoise(x,w,h,0.06,1500)});
  const uld=gxTex(256,256,(x,w,h)=>{x.fillStyle='#b9bec3';x.fillRect(0,0,w,h);x.fillStyle='rgba(0,0,0,.2)';for(let i=0;i<w;i+=64)x.fillRect(i,0,3,h);for(let j=0;j<h;j+=64)x.fillRect(0,j,w,3);
    x.fillStyle='rgba(0,0,0,.35)';for(let i=0;i<w;i+=16)for(let j=0;j<h;j+=64){x.fillRect(i,j+1,2,2)}x.fillStyle='#1f5fa8';x.font='bold 26px Arial';x.fillText('AKE 12034 J2',20,h-24);gxNoise(x,w,h,0.05,2500)});
  const decal=(lines,fg,sub,bar)=>gxTex(1024,256,(x,w,h)=>{x.clearRect(0,0,w,h);if(bar){x.fillStyle=bar;x.fillRect(0,h-40,w,16);x.fillStyle='#e30613';x.fillRect(0,h-20,w,8)}
    x.fillStyle=fg;x.font='bold 96px Arial';x.textAlign='center';x.fillText(lines,w/2,120);if(sub){x.font='600 40px Arial';x.fillStyle='#5c6670';x.fillText(sub,w/2,180)}});
  const dm=t=>new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:0.4,metalness:0.1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  GX.VM={
    cabW:S(0xf1f2f3,{roughness:0.28,metalness:0.2}),cabR:S(0xb3121f,{roughness:0.3,metalness:0.25}),cabY:S(0xf0b400,{roughness:0.32,metalness:0.2}),cabG:S(0x4a5058,{roughness:0.38,metalness:0.25}),
    alu:S(0xf4f6f8,{map:alu,roughness:0.28,metalness:0.35}),shutter:S(0xffffff,{map:shutter,roughness:0.45,metalness:0.3}),grille:S(0xffffff,{map:grille,roughness:0.6,metalness:0.4}),
    placard:S(0xffffff,{map:placard,roughness:0.5}),curtain:S(0xffffff,{map:curtain,roughness:0.85,side:THREE.DoubleSide}),uld:S(0xffffff,{map:uld,roughness:0.4,metalness:0.7}),
    trim:S(0x1a1c1f,{roughness:0.7,metalness:0.1,side:THREE.DoubleSide}),frame:S(0x23262a,{roughness:0.55,metalness:0.6}),
    amber:new THREE.MeshBasicMaterial({color:0xffa31a}),seat:S(0x202224,{roughness:0.9}),
    glass:new THREE.MeshPhysicalMaterial({color:0x56707f,roughness:0.06,metalness:0.05,clearcoat:1,clearcoatRoughness:0.05,emissive:0x0a1218}),
    decCat:dm(decal('CASPIAN CATERING','#0b3a6e','Inflight Services',null)),decFuel:dm(decal('JET A-1','#c8102e','AZFUEL AVIATION',null)),
    decWarn:dm(gxTex(512,128,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='#c8102e';x.font='bold 64px Arial';x.textAlign='center';x.fillText('NO SMOKING',w/2,84)})),
    reflR:S(0xd01020,{roughness:0.3,emissive:0x300000}),
  };return GX.VM}
// Yan profili (z,y) olan, x boyunca w enində çıxarılan yuvarlaq kənarlı forma
function sideX(pts,w,mat,bev){const s=new THREE.Shape();pts.forEach(([z,y],i)=>i?s.lineTo(z,y):s.moveTo(z,y));bev=bev===undefined?0.05:bev;
  const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(0.01,w-2*bev),bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:4});
  g.translate(0,0,-(w-2*bev)/2);g.rotateY(-Math.PI/2);
  const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getZ(i)/4,p.getY(i)/4);
  const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}
// Ön/yan şüşə: maili panel (a = yuxarıya doğru arxaya əyilmə)
function slab(w,len,t,mat,x,y,z,a){const b=bx(w,len,t,mat,x,y,z);b.rotation.x=a||0;return b}
function wheelArch(g,r,x,z,w){const V=gxVM(),m=new THREE.Mesh(new THREE.CylinderGeometry(r+0.1,r+0.1,w,18,1,true,0,Math.PI),V.trim);m.rotation.z=Math.PI/2;m.position.set(x,r,z);g.add(m)}
// Kabina/gövdə yanında təkər yuvası (tünd yarımdisk; gövdənin alt kənarından yuxarı hissə)
function wellArch(g,r,x,z,yMin){const V=gxVM(),R=r+0.1,h0=yMin-r,t0=Math.asin(Math.max(-0.99,Math.min(0.99,h0/R))),s=new THREE.Shape();
  s.moveTo(R*Math.cos(t0),h0);s.absarc(0,0,R,t0,Math.PI-t0,false);s.closePath();const geo=new THREE.ShapeGeometry(s,12);geo.rotateY(-Math.PI/2);
  const m=new THREE.Mesh(geo,V.trim);m.position.set(x,r,z);g.add(m);
  const rg=new THREE.Shape();rg.absarc(0,0,R+0.07,t0,Math.PI-t0,false);rg.lineTo(-R*Math.cos(t0),h0);rg.absarc(0,0,R,Math.PI-t0,t0,true);rg.closePath();
  const g2=new THREE.ShapeGeometry(rg,12);g2.rotateY(-Math.PI/2);const m2=new THREE.Mesh(g2,V.frame);m2.position.set(x+Math.sign(x)*0.004,r,z);g.add(m2)}
function dualWheel(g,r,w,x,z){const s=Math.sign(x)||1;wheels(g,[[x,z],[x-s*(w+0.04),z]],r,w)}
// Avtomobil kabinəsi (kabina-üst-mühərrik, Avropa tipli): ön tərəf -z
// o: {w,d,h,y(alt),z(mərkəz),mat,low:bool(alçaq kabina)}
function truckCab(g,o){const M=gxMats(),V=gxVM(),{w,d,h,y,z,mat}=o,f=z-d/2;
  const P=[[d/2,0],[-d/2,0],[-d/2-0.04,h*0.40],[-d/2+0.06,h*0.47],[-d/2+0.30,h*0.93],[-d/2+0.46,h],[d/2,h],[d/2,0]];
  const body=sideX(P,w,mat,0.07);body.position.set(0,y,z);g.add(body);
  // ön şüşə
  const a=Math.atan2(0.24,h*0.46),wl=Math.hypot(0.24,h*0.46)*0.92;
  g.add(slab(w-0.22,wl,0.03,V.glass,0,y+h*0.70,f+0.18-Math.cos(a)*0.06-0.02,a));
  // yan şüşələr + qapı xətləri + tutacaq
  [-1,1].forEach(s=>{g.add(bx(0.03,h*0.36,d*0.55,V.glass,s*(w/2+0.015),y+h*0.71,f+0.32+d*0.275));
    g.add(bx(0.02,h*0.86,0.025,V.trim,s*(w/2+0.01),y+h*0.47,f+0.3+d*0.62));
    g.add(bx(0.03,0.04,0.22,M.chrome,s*(w/2+0.025),y+h*0.48,f+0.3+d*0.5));
    // pillə
    g.add(bx(0.3,0.05,0.5,M.tread,s*(w/2-0.1),y-0.18,f+0.55));g.add(bx(0.04,0.3,0.5,V.frame,s*(w/2-0.25),y-0.05,f+0.55));
    // güzgü
    const arm=bx(0.42,0.04,0.04,V.frame,s*(w/2+0.2),y+h*0.62,f+0.18);g.add(arm);g.add(bx(0.06,0.46,0.22,V.trim,s*(w/2+0.42),y+h*0.62,f+0.2));
    g.add(bx(0.015,0.4,0.17,M.chrome,s*(w/2+0.42),y+h*0.62,f+0.09));
    // ön fara + dönmə işığı
    g.add(bx(0.42,0.2,0.04,M.lightW,s*(w/2-0.38),y+0.32,f-0.13));g.add(bx(0.5,0.26,0.03,M.chrome,s*(w/2-0.38),y+0.32,f-0.115));
    g.add(bx(0.14,0.12,0.04,V.amber,s*(w/2-0.08),y+0.32,f-0.13))});
  // radiator barmaqlığı, bamper, günlük
  g.add(bx(w*0.62,h*0.2,0.03,V.grille,0,y+h*0.27,f-0.12));g.add(bx(w*0.66,0.05,0.04,M.chrome,0,y+h*0.38,f-0.13));
  g.add(rbox(w+0.08,0.3,0.32,0.06,V.trim,0,y+0.1,f-0.1));
  g.add(bx(w*0.9,0.05,0.3,V.trim,0,y+h*0.96,f+0.25));
  // dam: işıq paneli + mayak
  g.add(bx(w*0.5,0.08,0.22,V.frame,0,y+h+0.06,z));beacon(g,0,y+h+0.18,z);
  return {front:f,top:y+h}}
// Şassi: rama, yan qoruyucular, yanacaq çəni, palçıqlıqlar, arxa bamper + stop işıqları
function truckChassis(g,o){const M=gxMats(),V=gxVM(),{w,z0,z1,r,axF,axR,cabY}=o,y=r+0.12;
  [-1,1].forEach(s=>g.add(bx(0.16,0.28,z1-z0,V.frame,s*0.5,y,(z0+z1)/2)));
  for(let zz=z0+0.6;zz<z1;zz+=1.6)g.add(bx(1.0,0.12,0.1,V.frame,0,y,zz));
  wheels(g,[[-(w/2-0.25),axF],[(w/2-0.25),axF]],r,0.34);[-1,1].forEach(s=>wellArch(g,r,s*(w/2+0.01),axF,cabY));
  axR.forEach(az=>{dualWheel(g,r,0.3,-(w/2-0.17),az);dualWheel(g,r,0.3,(w/2-0.17),az)});
  const ra=axR[0],rb=axR[axR.length-1];
  [-1,1].forEach(s=>{if(o.guard!==false){g.add(bx(0.05,0.08,ra-axF-2*r-0.5,M.steel,s*(w/2-0.06),r*0.9,(axF+ra)/2));g.add(bx(0.05,0.08,ra-axF-2*r-0.5,M.steel,s*(w/2-0.06),r*1.35,(axF+ra)/2))}
    g.add(bx(0.03,0.55,0.5,V.trim,s*(w/2-0.2),r*0.75,rb+r+0.25))});
  g.add(cylZ(0.28,0.9,M.alu||V.alu,-(w/2-0.3),r*1.1,axF+r+0.8,16));
  // arxa bamper + işıqlar
  g.add(bx(w-0.1,0.16,0.14,V.frame,0,r*0.95,z1+0.05));
  [-1,1].forEach(s=>{g.add(bx(0.28,0.14,0.04,M.lightR,s*(w/2-0.3),r*1.25,z1+0.1));g.add(bx(0.12,0.14,0.04,V.amber,s*(w/2-0.55),r*1.25,z1+0.1));g.add(bx(0.1,0.1,0.04,M.lightW,s*(w/2-0.75),r*1.25,z1+0.1))});
  return y+0.14}
// ===== Pushback buksiri: alçaq ağır gövdə, yan kabina =====
function makeTug(){const M=gxMats(),V=gxVM(),g=new THREE.Group();
  const P=[[3.3,0.35],[-3.3,0.35],[-3.45,0.9],[-3.1,1.35],[3.1,1.35],[3.45,0.9],[3.3,0.35]];
  const body=sideX(P,3.0,V.cabG,0.08);g.add(body);
  g.add(bx(3.06,0.06,6.0,V.cabY,0,1.12,0));g.add(bx(3.02,0.18,6.2,V.cabY,0,0.95,0));       // sarı zolaq
  [-1,1].forEach(e=>{g.add(rbox(3.2,0.45,0.42,0.1,V.trim,0,0.7,e*3.5));g.add(bx(3.1,0.3,0.05,M.hazard,0,0.95,e*3.72))});
  // kabina: sol tərəfdə yüksək, şüşəli
  const cz=-1.6,cx=-0.75;g.add(rbox(1.4,0.35,1.7,0.1,V.cabG,cx,1.52,cz));
  [-1,1].forEach(s=>{g.add(bx(0.06,1.15,0.06,V.frame,cx+s*0.66,2.25,cz-0.8));g.add(bx(0.06,1.15,0.06,V.frame,cx+s*0.66,2.25,cz+0.8))});
  g.add(bx(1.3,1.05,0.03,V.glass,cx,2.22,cz-0.8));g.add(bx(1.3,1.05,0.03,V.glass,cx,2.22,cz+0.8));
  [-1,1].forEach(s=>g.add(bx(0.03,1.05,1.55,V.glass,cx+s*0.66,2.22,cz)));
  g.add(rbox(1.5,0.14,1.85,0.06,V.cabG,cx,2.86,cz));beacon(g,cx,3.0,cz);
  g.add(bx(0.5,0.5,0.45,V.seat,cx,1.95,cz+0.2));
  // mühərrik barmaqlıqları, dam lyukları
  [-1,1].forEach(s=>g.add(bx(1.0,0.03,1.3,V.grille,0.6,1.36,s*1.6+0.3)));
  g.add(bx(1.1,0.12,0.9,V.frame,0.7,1.4,1.0));
  // faralar (hər iki uc)
  [-1,1].forEach(e=>[-1,1].forEach(s=>{g.add(bx(0.3,0.16,0.04,e<0?M.lightW:M.lightR,s*1.1,1.15,e*3.47));g.add(bx(0.12,0.1,0.04,V.amber,s*0.75,1.15,e*3.47))}));
  wheels(g,[[-1.3,-2.15],[1.3,-2.15],[-1.3,2.15],[1.3,2.15]],0.6,0.52);
  [-1,1].forEach(s=>[-1,1].forEach(e=>wellArch(g,0.6,s*1.505,e*2.15,0.35)));
  g.add(bx(0.5,0.3,0.6,V.frame,0,0.8,-3.75));   // qarmaq
  const bar=new THREE.Group();g.add(bar);g.userData.bar=bar;
  const tube=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,1,10),V.cabY);tube.rotation.x=Math.PI/2;tube.position.z=-0.5;bar.add(tube);
  bar.position.set(0,0.78,-3.8);
  gxBake(g,[bar]);gxLod(g,650);return g}
// ===== Katerinq yük maşını (hi-loader): kabina + şassi + qayçı qaldırıcı + izolyasiyalı qutu + platforma =====
function makeCatering(){const M=gxMats(),V=gxVM(),g=new THREE.Group(),r=0.5;
  const fy=truckChassis(g,{w:2.45,z0:-3.3,z1:5.6,r,axF:-3.1,axR:[3.9],cabY:0.72});
  truckCab(g,{w:2.45,d:1.9,h:2.15,y:0.72,z:-3.7,mat:V.cabW});
  g.add(bx(2.3,0.22,6.4,V.frame,0,fy+0.1,1.9));     // alt çərçivə
  [-1,1].forEach(s=>[-1,1].forEach(e=>{g.add(bx(0.18,0.9,0.18,M.steel,s*1.15,fy-0.35,1.9+e*2.9));g.add(bx(0.4,0.06,0.4,V.frame,s*1.15,0.05,1.9+e*2.9))}));  // dayaq ayaqları
  const lift=new THREE.Group();lift.position.set(0,fy+0.22,1.9);g.add(lift);
  const sc=[];[-1,1].forEach(s=>[0,1].forEach(k=>{const b=bx(0.14,0.18,5.4,V.cabY,s*0.95,0,0);lift.add(b);sc.push({b,k})}));
  const ram=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,1,10),M.chrome);lift.add(ram);
  const boxG=new THREE.Group();lift.add(boxG);
  boxG.add(rbox(2.5,0.16,6.2,0.04,V.frame,0,0.08,0));
  boxG.add(rbox(2.55,2.55,6.2,0.08,V.cabW,0,1.45,0));
  [-1,1].forEach(s=>{const d=new THREE.Mesh(new THREE.PlaneGeometry(4.6,1.15),V.decCat);d.position.set(s*1.29,1.75,-0.1);d.rotation.y=s*Math.PI/2;boxG.add(d);
    for(const zz of [-3.05,3.05])boxG.add(bx(0.05,2.5,0.06,M.steel,s*1.28,1.45,zz));
    boxG.add(bx(0.06,0.08,0.08,V.amber,s*1.3,2.65,-2.9));boxG.add(bx(0.06,0.08,0.08,V.amber,s*1.3,2.65,2.9))});
  boxG.add(bx(2.0,2.1,0.03,V.shutter,0,1.38,3.12));    // ön (təyyarə tərəfi) jalüz qapı
  boxG.add(bx(2.6,0.12,6.3,V.trim,0,2.78,0));
  // platforma + qatlanan məhəccər + rezin bufer
  boxG.add(bx(2.4,0.12,1.5,M.tread,0,0.1,3.85));boxG.add(rbox(2.4,0.2,0.2,0.06,V.trim,0,0.12,4.62));
  [-1,1].forEach(s=>{boxG.add(bx(0.05,1.05,0.05,V.cabY,s*1.16,0.65,3.2));boxG.add(bx(0.05,1.05,0.05,V.cabY,s*1.16,0.65,4.5));boxG.add(bx(0.05,0.05,1.35,V.cabY,s*1.16,1.17,3.85));boxG.add(bx(0.04,0.04,1.35,V.cabY,s*1.16,0.68,3.85))});
  g.userData.setLift=hh=>{const H=Math.max(0,hh-1.25);boxG.position.y=H;const a=Math.asin(Math.min(0.95,H/5.3));
    sc.forEach(({b,k})=>{b.rotation.x=k?a:-a;b.position.y=H/2});ram.position.set(0,H/2,-1.2);ram.scale.y=Math.max(0.3,H*0.9);ram.rotation.x=0.5};
  g.userData.setLift(0);gxBake(boxG);gxBake(g,[lift]);gxLod(g,650);return g}
// ===== Yanacaq doldurma maşını: qırmızı kabina, elliptik alüminium çən, keçid yolu, nərdivan, şlanq barabanı =====
function makeFuel(){const M=gxMats(),V=gxVM(),g=new THREE.Group(),r=0.52;
  const fy=truckChassis(g,{w:2.5,z0:-4.2,z1:6.1,r,axF:-4.0,axR:[3.3,4.5],cabY:0.76,guard:false});
  truckCab(g,{w:2.5,d:2.0,h:2.25,y:0.76,z:-4.6,mat:V.cabR});
  // çən: elliptik kəsik (ExtrudeGeometry) + yuvarlaq qapaqlar
  const L=7.0,tz=1.5,tyc=fy+1.15,es=new THREE.Shape();es.absellipse(0,0,1.22,1.02,0,Math.PI*2,false,0);
  const tg=new THREE.ExtrudeGeometry(es,{depth:L,bevelEnabled:false,curveSegments:32});tg.translate(0,0,-L/2);
  {const p=tg.attributes.position,uv=tg.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getZ(i)+L/2)/L*2,Math.atan2(p.getY(i),p.getX(i))/Math.PI)}
  const tank=new THREE.Mesh(tg,V.alu);tank.position.set(0,tyc,tz);tank.castShadow=true;g.add(tank);
  [-1,1].forEach(s=>{const cp=new THREE.Mesh(new THREE.SphereGeometry(1,28,12,0,Math.PI*2,0,Math.PI/2),V.alu);cp.rotation.x=s*Math.PI/2;cp.scale.set(1.22,0.32,1.02);cp.position.set(0,tyc,tz+s*L/2);cp.castShadow=true;g.add(cp)});
  for(const zz of [-2.4,0,2.4]){const t=new THREE.Mesh(new THREE.TorusGeometry(1.0,0.035,6,40),V.frame);t.position.set(0,tyc,tz+zz);t.scale.set(1.225,1.025,1);g.add(t)}
  // dayaq çərçivəsi, yan şkaflar
  g.add(bx(2.2,0.3,L,V.frame,0,fy+0.05,tz));
  [-1,1].forEach(s=>{g.add(rbox(0.5,0.75,2.2,0.05,V.cabR,s*1.0,fy-0.25,0.4));g.add(bx(0.02,0.6,2.0,V.shutter,s*1.26,fy-0.25,0.4));
    const d=new THREE.Mesh(new THREE.PlaneGeometry(3.0,0.6),V.decFuel);d.position.set(s*1.235,tyc+0.05,tz-0.4);d.rotation.y=s*Math.PI/2;g.add(d);
    const pl=new THREE.Mesh(new THREE.PlaneGeometry(0.4,0.3),V.placard);pl.position.set(s*1.24,tyc-0.45,tz+2.4);pl.rotation.y=s*Math.PI/2;g.add(pl);
    const w=new THREE.Mesh(new THREE.PlaneGeometry(1.4,0.35),V.decWarn);w.position.set(s*1.22,tyc-0.55,tz-0.6);w.rotation.y=s*Math.PI/2;g.add(w)});
  // üst keçid yolu + qatlanan məhəccər + lyuklar
  g.add(bx(0.7,0.05,L-0.6,M.tread,0,tyc+1.04,tz));
  [-1,1].forEach(s=>{for(let k=0;k<6;k++)g.add(bx(0.04,0.5,0.04,V.cabY,s*0.38,tyc+1.3,tz-L/2+0.6+k*(L-1.2)/5));g.add(bx(0.04,0.04,L-1.2,V.cabY,s*0.38,tyc+1.55,tz))});
  for(const zz of [-2,0,2])g.add(cylX(0.24,0.08,M.steel,0,tyc+1.1,tz+zz).rotateZ(Math.PI/2));
  // arxa avadanlıq şkafı: şlanq barabanı, idarə paneli, nərdivan
  const rz=tz+L/2+0.55;g.add(rbox(2.4,1.5,0.9,0.06,V.cabR,0,fy+0.55,rz));
  g.add(bx(1.4,1.1,0.02,V.frame,-0.3,fy+0.6,rz+0.46));
  const reel=cylX(0.42,1.1,V.trim,-0.3,fy+0.6,rz+0.15,22);g.add(reel);g.add(cylX(0.45,0.05,M.steel,-0.88,fy+0.6,rz+0.15,22));g.add(cylX(0.45,0.05,M.steel,0.28,fy+0.6,rz+0.15,22));
  g.add(bx(0.6,0.5,0.04,M.steel,0.75,fy+0.85,rz+0.47));g.add(bx(0.5,0.12,0.03,V.amber,0.75,fy+1.0,rz+0.49));g.add(bx(0.12,0.12,0.03,M.lightR,0.62,fy+0.72,rz+0.49));
  const pl=new THREE.Mesh(new THREE.PlaneGeometry(0.4,0.3),V.placard);pl.position.set(0.75,fy+0.3,rz+0.47);g.add(pl);
  [-1,1].forEach(s=>g.add(bx(0.05,2.3,0.05,M.steel,1.05+s*0.2,fy+1.45,rz+0.5)));for(let k=0;k<7;k++)g.add(bx(0.4,0.04,0.04,M.steel,1.05,fy+0.45+k*0.32,rz+0.5));
  gxBake(g);gxLod(g,650);return g}
// ===== Baqaj: traktor (açıq kabina, kanopi) + qoşqular (narrow: pərdəli araba, wide: AKE konteyner dolly) =====
function makeBagTractor(g){const M=gxMats(),V=gxVM();
  const P=[[1.4,0.3],[-1.3,0.3],[-1.45,0.75],[-1.2,1.05],[-0.2,1.1],[0.2,0.95],[1.4,0.95],[1.4,0.3]];
  g.add(sideX(P,1.45,V.cabY,0.06));g.add(bx(1.4,0.04,0.9,V.grille,0,1.1,-0.75));
  g.add(rbox(1.55,0.3,0.25,0.06,V.trim,0,0.45,-1.5));
  [-1,1].forEach(s=>{g.add(bx(0.22,0.14,0.04,M.lightW,s*0.48,0.85,-1.47));g.add(bx(0.18,0.1,0.04,M.lightR,s*0.55,0.75,1.43))});
  // oturacaq, sükan, kanopi
  g.add(bx(0.55,0.12,0.5,V.seat,0,1.05,0.55));g.add(bx(0.55,0.55,0.12,V.seat,0,1.35,0.82));
  const col=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.04,0.6,8),V.frame);col.position.set(0,1.3,0.05);col.rotation.x=-0.6;g.add(col);
  const sw=new THREE.Mesh(new THREE.TorusGeometry(0.18,0.025,6,20),V.trim);sw.position.set(0,1.55,0.2);sw.rotation.x=-0.95;g.add(sw);
  [[-0.66,-0.25],[0.66,-0.25],[-0.66,1.1],[0.66,1.1]].forEach(([x,z])=>g.add(bx(0.06,1.25,0.06,V.frame,x,1.65,z)));
  g.add(rbox(1.55,0.08,1.6,0.03,V.cabY,0,2.3,0.42));g.add(bx(1.3,0.9,0.03,V.glass,0,1.75,-0.25));beacon(g,0,2.42,0.42);
  wheels(g,[[-0.62,-0.85],[0.62,-0.85],[-0.62,0.85],[0.62,0.85]],0.36,0.28);
  [-1,1].forEach(s=>[-1,1].forEach(e=>wellArch(g,0.36,s*0.73,e*0.85,0.3)));
  g.add(bx(0.2,0.15,0.3,V.frame,0,0.5,1.55))}
function makeBaggage(wide){const M=gxMats(),V=gxVM(),g=new THREE.Group();makeBagTractor(g);
  const bagM=[0x1d1d1d,0x7a1f1f,0x1f3f7a,0x3c3c3c,0x6b4e2e,0x245c3a,0x8a8f96].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:0.55}));
  const carts=[];for(let i=0;i<3;i++){const z=3.2+i*3.3,c=new THREE.Group();c.position.z=z;g.add(c);carts.push(c);
    c.add(bx(1.7,0.14,2.5,V.frame,0,0.52,0));c.add(bx(1.6,0.04,2.4,M.tread,0,0.6,0));wheels(c,[[-0.68,-0.85],[0.68,-0.85],[-0.68,0.85],[0.68,0.85]],0.24,0.18);
    // qoşqu qolu
    const bar=bx(0.07,0.07,1.0,V.cabY,0,0.42,-1.7);bar.rotation.x=0.12;c.add(bar);c.add(bx(0.4,0.06,0.06,V.cabY,0,0.48,-1.25));
    if(wide){// AKE konteyner (bir küncü maili)
      const s=new THREE.Shape();s.moveTo(-0.38,0);s.lineTo(0.76,0);s.lineTo(0.76,1.62);s.lineTo(-0.76,1.62);s.lineTo(-0.76,0.5);s.closePath();
      const gg=new THREE.ExtrudeGeometry(s,{depth:1.5,bevelEnabled:true,bevelThickness:0.02,bevelSize:0.02,bevelSegments:1});gg.translate(0,0,-0.75);
      {const p=gg.attributes.position,uv=gg.attributes.uv;for(let k=0;k<p.count;k++)uv.setXY(k,(p.getX(k)+p.getZ(k))/1.6,p.getY(k)/1.62)}
      const u=new THREE.Mesh(gg,V.uld);u.position.set(0,0.62,0);u.castShadow=true;c.add(u);
      c.add(bx(1.3,1.35,0.02,V.curtain,0.05,1.36,-0.77));c.add(bx(1.54,0.06,1.54,V.frame,0,0.64,0))}
    else{// pərdəli baqaj arabası, bir tərəfi açıq
      [[-0.8,-1.2],[0.8,-1.2],[-0.8,1.2],[0.8,1.2]].forEach(([x,zz])=>c.add(bx(0.05,1.35,0.05,V.frame,x,1.3,zz)));
      c.add(rbox(1.75,0.1,2.55,0.04,V.cabW,0,2.0,0));c.add(bx(0.02,1.25,2.4,V.curtain,-0.82,1.32,0));
      c.add(bx(1.6,1.25,0.02,V.curtain,0,1.32,-1.22));c.add(cylZ(0.09,2.4,V.curtain,0.8,1.85,0,10));
      for(let k=0;k<9;k++){const s=bx(0.45+Math.random()*0.25,0.28,0.6+Math.random()*0.2,bagM[(i*9+k)%bagM.length],-0.4+(k%2)*0.75,0.78+Math.floor(k/3)*0.3,-0.8+(k%3)*0.8);s.rotation.y=(Math.random()-0.5)*0.2;c.add(s)}}}
  // qoşqular ayrıca: sürüşdə traktorun izi ilə gedir (oynaq birləşmə)
  carts.forEach(c=>gxBake(c));g.userData.trail=carts.map((c,i)=>({o:c,d:3.2+i*3.3}));
  gxBake(g,carts);gxLod(g,650);return g}
// ===== Bant yükləyici: alçaq şassi, yan kabina, rolikli bant, hidravlik dayaqlar =====
function makeBeltLoader(h){const M=gxMats(),V=gxVM(),g=new THREE.Group();
  g.add(sideX([[3.4,0.35],[-3.4,0.35],[-3.5,0.8],[-3.3,0.95],[3.3,0.95],[3.5,0.8],[3.4,0.35]],1.9,V.cabW,0.05));
  g.add(bx(1.95,0.12,6.9,V.cabY,0,0.88,0));
  wheels(g,[[-0.82,-2.4],[0.82,-2.4],[-0.82,2.4],[0.82,2.4]],0.38,0.3);[-1,1].forEach(s=>[-1,1].forEach(e=>wellArch(g,0.38,s*0.955,e*2.4,0.35)));
  // yan kabina (sağ arxa)
  const cx=0.45,cz=2.5;g.add(rbox(0.95,0.3,1.2,0.05,V.cabW,cx,1.1,cz));g.add(bx(0.5,0.4,0.45,V.seat,cx,1.45,cz+0.15));
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>g.add(bx(0.05,1.0,0.05,V.frame,cx+a*0.43,1.75,cz+b*0.55)));
  g.add(rbox(1.05,0.07,1.3,0.03,V.cabW,cx,2.27,cz));g.add(bx(0.86,0.8,0.03,V.glass,cx,1.75,cz-0.56));beacon(g,cx,2.38,cz);
  [-1,1].forEach(s=>{g.add(bx(0.24,0.12,0.04,M.lightW,s*0.7,0.75,-3.48));g.add(bx(0.2,0.12,0.04,M.lightR,s*0.7,0.75,3.48))});
  const belt=new THREE.Group();belt.position.set(-0.3,1.15,3.2);g.add(belt);
  const L=9.4,a=Math.asin(Math.min(0.6,(h-1.15)/L));belt.rotation.x=a;
  belt.add(bx(1.05,0.22,L,V.frame,0,0,-L/2));belt.add(bx(0.86,0.03,L,M.rubber,0,0.13,-L/2));
  const cl=new THREE.Group();belt.add(cl);for(let k=0;k<L-0.5;k+=0.5)cl.add(bx(0.86,0.014,0.05,V.trim,0,0.15,-k-0.2));
  const bags=new THREE.Group();belt.add(bags);const bagC=[0x1d1d1d,0x7a1f1f,0x1f3f7a,0x6b4e2e];
  for(let k=0;k<4;k++){const b=bx(0.5,0.3,0.62,new THREE.MeshStandardMaterial({color:bagC[k],roughness:0.6}),0,0.32,0);b.visible=false;bags.add(b)}
  [-1,1].forEach(s=>{belt.add(bx(0.06,0.3,L,V.cabY,s*0.52,0.24,-L/2));
    for(let k=0;k<5;k++)belt.add(bx(0.04,0.7,0.04,V.cabY,s*0.5,0.6,-1-k*2));belt.add(bx(0.04,0.04,8.2,V.cabY,s*0.5,0.95,-5.1))});
  g.add(rbox(0.9,0.25,0.35,0.06,V.trim,-0.3,1.1+Math.sin(a)*L,3.2-Math.cos(a)*L-0.05));
  // hidravlik dayaqlar
  [2,5].forEach(sd=>{const top=1.15+Math.sin(a)*sd-0.11,hgt=top-0.95,c=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,hgt,8),M.chrome);c.position.set(-0.3,0.95+hgt/2,3.2-Math.cos(a)*sd);g.add(c);
    const sl=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.11,hgt*0.5,8),V.frame);sl.position.set(-0.3,0.95+hgt*0.25,3.2-Math.cos(a)*sd);g.add(sl)});
  gxBake(cl);gxBake(g,[cl,bags]);
  // bant işləyir: ara çubuqları axır, baqaj bant boyunca qalxır (dir=1) və ya enir (dir=-1)
  let u=0;g.userData.run=(dt,dir,on)=>{u+=dir*dt*0.75;cl.position.z=-(((u%0.5)+0.5)%0.5);
    bags.children.forEach((b,k)=>{b.visible=!!on;const t=(((u/L+k/4)%1)+1)%1;b.position.z=-0.4-t*(L-0.8)})};
  gxLod(g,650);return g}
// Hava limanı avtobusu (alçaq döşəmə, panoramik şüşə)
function makeBus(p,yaw){const M=gxMats(),g=new THREE.Group();g.position.set(p.x,0,p.z);g.rotation.y=yaw;
  g.add(rbox(3.0,1.15,14,0.4,M.logoBus,0,0.95,0));
  g.add(rbox(3.0,1.55,13.6,0.35,M.glass,0,2.2,0));
  g.add(rbox(3.04,0.35,14,0.3,M.paintW,0,3.1,0));
  for(let z=-6;z<=6;z+=1.5)[-1,1].forEach(s=>g.add(bx(0.06,1.5,0.12,M.paintW,s*1.5,2.2,z)));
  [-4,0,4].forEach(z=>g.add(bx(3.06,2.4,1.3,M.glassL,0,1.65,z)));
  lights(g,3.0,0.85,-7.02,7.02);
  {const V=gxVM();g.add(rbox(1.8,0.32,3.2,0.1,M.paintW,0,3.42,1.2));g.add(bx(1.5,0.05,2.8,V.grille,0,3.6,1.2));          // dam kondisioneri
   [-4.2,0,4.2].forEach(z=>{g.add(bx(0.04,2.45,1.22,V.frame,1.53,1.55,z));g.add(bx(0.03,0.04,1.1,M.chrome,1.56,1.6,z))});   // sağ tərəf qoşa qapılar
   [-1,1].forEach(sd=>{g.add(bx(0.5,0.04,0.04,V.frame,sd*1.7,2.6,-6.9));g.add(bx(0.06,0.5,0.24,V.trim,sd*1.95,2.5,-6.9))});  // güzgülər
   g.add(bx(2.2,0.28,0.03,V.amber,0,2.95,-7.03));g.add(bx(2.6,0.04,0.04,V.amber,0,0.55,-7.02));g.add(bx(2.6,0.04,0.04,M.lightR,0,0.55,7.02))}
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
  g.userData.bottom=run+1;gxBake(g);
  // maşının önü kabinadır (+z): xarici qrup -z = irəli olsun deyə 180° çevrilmiş qabıq
  const o=new THREE.Group();g.position.set(0,0,0);g.rotation.y=Math.PI;o.add(g);o.position.set(door.x,0,door.z);o.rotation.y=Math.atan2(l.x,l.z)-Math.PI;o.userData.bottom=run+1;
  gxLod(o,650);return o}
// ===== Texniki xidmət maşını (pikap): sarı, işıq paneli, yan yazı, arxa alət qutusu =====
function makeOpsVan(){const M=gxMats(),V=gxVM(),g=new THREE.Group(),r=0.4;
  const fy=truckChassis(g,{w:2.0,z0:-1.9,z1:2.7,r,axF:-1.55,axR:[1.9],cabY:0.62,guard:false});
  const cab=truckCab(g,{w:2.0,d:2.0,h:1.55,y:0.62,z:-1.75,mat:V.cabY});
  // yük yeri: alçaq bortlar + alət qutusu + ehtiyat konus
  g.add(bx(1.96,0.12,2.6,V.frame,0,fy+0.05,1.45));
  [-1,1].forEach(sd=>g.add(rbox(0.08,0.55,2.6,0.03,V.cabY,sd*0.96,fy+0.38,1.45)));g.add(rbox(1.96,0.55,0.08,0.03,V.cabY,0,fy+0.38,2.74));
  g.add(rbox(1.7,0.45,0.55,0.05,M.steel,0,fy+0.34,0.42));g.add(bx(0.5,0.4,0.5,M.paintO||V.cabR,0.5,fy+0.32,1.9));
  // dama işıq paneli (iki narıncı mayak + ağ iş işıqları)
  g.add(rbox(1.5,0.12,0.32,0.04,V.trim,0,cab.top+0.12,-1.75));beacon(g,-0.58,cab.top+0.24,-1.75);beacon(g,0.58,cab.top+0.24,-1.75);
  [-0.2,0.2].forEach(x=>g.add(bx(0.22,0.1,0.04,M.lightW,x,cab.top+0.14,-1.92)));
  // yan yazı + şahmat zolağı
  const dec=gxTex(512,128,(x,w,h)=>{x.clearRect(0,0,w,h);for(let i=0;i<w;i+=32){x.fillStyle=(i/32)%2?'#111':'#f0b400';x.fillRect(i,h-26,32,13);x.fillStyle=(i/32)%2?'#f0b400':'#111';x.fillRect(i,h-13,32,13)}
    x.fillStyle='#111';x.font='bold 50px Arial';x.textAlign='center';x.fillText('AIRPORT OPS',w/2,62)});
  const dm=new THREE.MeshStandardMaterial({map:dec,transparent:true,roughness:0.4,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  [-1,1].forEach(sd=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(1.9,0.48),dm);p.position.set(sd*1.02,0.62+0.55,-1.75);p.rotation.y=sd*Math.PI/2;g.add(p)});
  gxBake(g);gxLod(g,650);return g}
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

// ================= YER XİDMƏTİ: SÜRÜCÜ + YOL PLANLAYICI =================
// Stand-dakı bütün maşınlar bir sistemlə hərəkət edir. Maneələr: təyyarənin real səthi (qanad, mühərrik, quyruq,
// şassi — üçbucaqlardan hündürlük xəritəsi), körpü, binalar, qonşu stand-lardakı təyyarələr və artıq dayanmış maşınlar.
// A* yol tapır → yol hamarlanır (dönmələr qövs olur) → maşın sürətlənir/tormozlayır, döngədə yavaşıyır, lazım olsa geri gedir.
const GSE={C:0.5,AL:1.2,ACC:1.0,DEC:1.8,VF:6.5,VR:1.7};
// Stand çərçivəsi: x = təyyarənin sağı, z = quyruğa doğru (L2W ilə eyni)
function gseL(F,x,z){const c=Math.cos(F.yaw),s=Math.sin(F.yaw),dx=x-F.x,dz=z-F.z;return {x:dx*c-dz*s,z:dx*s+dz*c}}
function gseW(F,lx,lz){const c=Math.cos(F.yaw),s=Math.sin(F.yaw);return {x:F.x+lx*c+lz*s,z:F.z-lx*s+lz*c}}
// Hamarlanmış yol (Chaikin, 3 keçid) + qövs uzunluğu
function gsePath(pts,loop){let P=pts.map(p=>({x:p.x,z:p.z}));
  for(let it=0;it<3;it++){const n=P.length;if(n<3&&!loop)break;const Q=loop?[]:[P[0]];
    for(let i=0;i<(loop?n:n-1);i++){const a=P[i],b=P[(i+1)%n];Q.push({x:a.x*0.75+b.x*0.25,z:a.z*0.75+b.z*0.25},{x:a.x*0.25+b.x*0.75,z:a.z*0.25+b.z*0.75})}
    if(!loop)Q.push(P[n-1]);P=Q}
  if(loop)P.push({x:P[0].x,z:P[0].z});
  const S=[0];for(let i=1;i<P.length;i++)S.push(S[i-1]+Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z));
  return {P,S,len:S[S.length-1],loop:!!loop}}
function gseAt(R,s){if(R.loop){s%=R.len;if(s<0)s+=R.len}else s=Math.max(0,Math.min(R.len,s));
  let lo=0,hi=R.S.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(R.S[m]<=s)lo=m;else hi=m}
  const a=R.P[lo],b=R.P[hi],u=(s-R.S[lo])/((R.S[hi]-R.S[lo])||1);return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u}}
function gseDir(R,s){if(!R.loop)s=Math.max(0.7,Math.min(R.len-0.7,s));const p=gseAt(R,s-0.7),q=gseAt(R,s+0.7),dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1;return {x:dx/l,z:dz/l}}
// Sürücü: yol boyunca sürət (təcil 1.0, tormoz 1.8 m/s²), döngədə yanal təcil ≤ 1.2 m/s², sonda yumşaq dayanma
function gseGo(o,pts,gear,vmax){const d={R:gsePath(pts,false),s:0,v:0,gear:gear||1,vmax:vmax||(gear<0?GSE.VR:GSE.VF),done:false};o.userData.drv=d;o.visible=true;gsePose(o,d);return d}
function gsePose(o,d){if(!o.userData.beam)gseBeam(o);const p=gseAt(d.R,d.s),t=gseDir(d.R,d.s),th=d.gear>0?Math.atan2(-t.x,-t.z):Math.atan2(t.x,t.z);o.position.x=p.x;o.position.z=p.z;o.rotation.y=th;
  // qoşqular (baqaj arabaları) traktorun izini izləyir; yolun əvvəlindən geridə qalanlar başlanğıc istiqamətində uzadılır
  if(o.userData.trail&&d.gear>0){const t0=gseDir(d.R,0),c=Math.cos(th),s=Math.sin(th);
    for(const tr of o.userData.trail){const q=d.s-tr.d;let w,dir;if(q>=0){w=gseAt(d.R,q);dir=gseDir(d.R,q)}else{const a=gseAt(d.R,0);w={x:a.x+t0.x*q,z:a.z+t0.z*q};dir=t0}
      const dx=w.x-p.x,dz=w.z-p.z;tr.o.position.x=dx*c-dz*s;tr.o.position.z=dx*s+dz*c;tr.o.rotation.y=Math.atan2(-dir.x,-dir.z)-th}}}
function gseTarget(d){let vt=d.vmax;const t0=gseDir(d.R,d.s);
  for(const a of [2.5,5,9,14]){const t1=gseDir(d.R,d.s+a),ang=Math.acos(Math.max(-1,Math.min(1,t0.x*t1.x+t0.z*t1.z)));
    if(ang>0.04)vt=Math.min(vt,Math.sqrt(GSE.AL*a/ang+2*GSE.DEC*Math.max(0,a-2.5)))}
  if(!d.R.loop)vt=Math.min(vt,Math.sqrt(2*GSE.DEC*Math.max(0,d.R.len-d.s-0.05))+0.12);
  return Math.max(vt,0)}
function gseStep(o,dt,hold){const d=o.userData.drv;if(!d||d.done)return true;const n=Math.ceil(dt/0.08),h=dt/n;
  for(let i=0;i<n;i++){const vt=hold?0:gseTarget(d);d.v+=Math.max(-GSE.DEC*h,Math.min(GSE.ACC*h,vt-d.v));d.v=Math.max(0,d.v);d.s+=d.v*h;
    if(!d.R.loop&&d.s>=d.R.len-0.03){d.s=d.R.len;d.v=0;d.done=true;break}}
  gsePose(o,d);return d.done}
// ---- Maneə xəritəsi ----
// Təyyarə (və körpü) üçbucaqları 0.5 m addımla nümunələnir: hər xanada səthin yerdən ən aşağı hündürlüyü
function gseHeights(G,root){const C=GSE.C,M=G.hm,F=G.F,a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  const put=(x,y,z)=>{const hy=y-F.y;if(hy>8)return;const l=gseL(F,x,z),k=(Math.floor(l.x/C)+4096)*8192+Math.floor(l.z/C)+4096,o=M.get(k);if(o===undefined||hy<o)M.set(k,hy)};
  root.updateMatrixWorld(true);
  root.traverse(m=>{if(!m.isMesh||!m.geometry||!m.geometry.attributes.position)return;for(let o=m;o;o=o.parent)if(o.visible===false)return;
    if(m.material&&m.material.transparent&&m.material.opacity<0.3)return;
    const P=m.geometry.attributes.position,I=m.geometry.index,nt=(I?I.count:P.count)/3,W=m.matrixWorld;
    for(let t=0;t<nt;t++){const i0=I?I.getX(t*3):t*3,i1=I?I.getX(t*3+1):t*3+1,i2=I?I.getX(t*3+2):t*3+2;
      a.fromBufferAttribute(P,i0).applyMatrix4(W);b.fromBufferAttribute(P,i1).applyMatrix4(W);c.fromBufferAttribute(P,i2).applyMatrix4(W);
      if(Math.min(a.y,b.y,c.y)-F.y>8)continue;
      const e=Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a)),n=Math.min(80,Math.ceil(e/(C*0.8)));
      if(n<=1){put(a.x,a.y,a.z);put(b.x,b.y,b.z);put(c.x,c.y,c.z);continue}
      for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){const u=i/n,v=j/n;put(a.x+(b.x-a.x)*u+(c.x-a.x)*v,a.y+(b.y-a.y)*u+(c.y-a.y)*v,a.z+(b.z-a.z)*u+(c.z-a.z)*v)}}})}
function gseH(G,lx,lz){const C=GSE.C;return G.hm.get((Math.floor(lx/C)+4096)*8192+Math.floor(lz/C)+4096)}
// 1 m-lik naviqasiya şəbəkəsi: hər xanada maşının keçə biləcəyi hündürlük həddi (-1 = bina/təyyarə, keçilməz), apron xaricində baha
function gseBase(G,A){const S=ac.S,half=ac.L/2,x0=Math.floor(-S/2-55),x1=Math.ceil(S/2+55),z0=Math.floor(-half-55),z1=Math.ceil(half+55),NX=x1-x0,NZ=z1-z0;
  const base=new Float32Array(NX*NZ).fill(99),off=new Uint8Array(NX*NZ);
  for(const [k,h] of G.hm){const ix=Math.floor(((Math.floor(k/8192)-4096)*GSE.C-x0)),iz=Math.floor(((k%8192-4096)*GSE.C-z0));if(ix>=0&&iz>=0&&ix<NX&&iz<NZ){const i=iz*NX+ix;if(h<base[i])base[i]=h}}
  const L=A.layout||{},R=Math.hypot(S/2+60,half+60),near=P=>P.some(q=>Math.hypot(q.x-G.F.x,q.z-G.F.z)<R+300);
  const bld=(L.buildings||[]).map(b=>b.poly.map(W2)).filter(near),apr=(L.aprons||[]).map(r=>r.map(W2)).filter(near);
  const inP=(x,z,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){if(((P[i].z>z)!==(P[j].z>z))&&(x<(P[j].x-P[i].x)*(z-P[i].z)/(P[j].z-P[i].z)+P[i].x))c=!c}return c};
  const bb=P=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;P.forEach(q=>{a=Math.min(a,q.x);b=Math.max(b,q.x);c=Math.min(c,q.z);d=Math.max(d,q.z)});return [a,b,c,d]},bbB=bld.map(bb),bbA=apr.map(bb);
  const park=(GX.parked||[]).filter(p=>Math.hypot(p.x-G.F.x,p.z-G.F.z)<R+p.r+10);
  // taksi yolları da bərk örtükdür (xidmət yolları onları kəsir): oxdan w/2 məsafədə
  const tw=[];(L.taxiways||[]).forEach(t=>{const P=t.pts.map(W2);for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];if(Math.hypot(a.x-G.F.x,a.z-G.F.z)<R+200)tw.push([a,b,(t.w||20)/2])}});
  const onTw=(x,z)=>{for(const [a,b,h] of tw){const ex=b.x-a.x,ez=b.z-a.z,l2=ex*ex+ez*ez||1,u=Math.max(0,Math.min(1,((x-a.x)*ex+(z-a.z)*ez)/l2));if(Math.hypot(a.x+ex*u-x,a.z+ez*u-z)<h)return true}return false};
  for(let iz=0;iz<NZ;iz++)for(let ix=0;ix<NX;ix++){const i=iz*NX+ix,w=gseW(G.F,x0+ix+0.5,z0+iz+0.5);
    for(let k=0;k<bld.length;k++){const q=bbB[k];if(w.x>=q[0]-1&&w.x<=q[1]+1&&w.z>=q[2]-1&&w.z<=q[3]+1&&inP(w.x,w.z,bld[k])){base[i]=-1;break}}
    for(const p of park){const c=Math.cos(p.yaw),s=Math.sin(p.yaw),dx=w.x-p.x,dz=w.z-p.z,lx=dx*c-dz*s,lz=dx*s+dz*c;
      if(Math.abs(lz)<p.L/2+2&&Math.abs(lx)<(Math.abs(lz)<p.L*0.2?p.S/2+2:p.L*0.1+4)){base[i]=-1;break}}
    if(apr.length){let on=false;for(let k=0;k<apr.length;k++){const q=bbA[k];if(w.x>=q[0]&&w.x<=q[1]&&w.z>=q[2]&&w.z<=q[3]&&inP(w.x,w.z,apr[k])){on=true;break}}if(!on&&!onTw(w.x,w.z))off[i]=1}}
  G.nav={x0,z0,NX,NZ,base,off}}
// Maşının ölçüsünə görə keçilməz xanalar (hündürlük + en radiusu ilə genişləndirilmiş) + dayanmış maşınların yerləri
function gseOcc(G,fp,skip){const N=G.nav,{NX,NZ}=N,b=new Uint8Array(NX*NZ),h=fp.h+0.35;
  for(let i=0;i<NX*NZ;i++)if(N.base[i]<h)b[i]=1;
  for(const v of G.all){if(v===skip||!v.visible||!v.userData.fp||v.userData.drv&&!v.userData.drv.done)continue;const f=v.userData.fp,c=Math.cos(v.rotation.y),s=Math.sin(v.rotation.y);
    for(let x=f.x0-0.5;x<=f.x1+0.5;x+=0.5)for(let z=f.z0-0.5;z<=f.z1+0.5;z+=0.5){const wx=v.position.x+x*c+z*s,wz=v.position.z-x*s+z*c,l=gseL(G.F,wx,wz),ix=Math.floor(l.x-N.x0),iz=Math.floor(l.z-N.z0);if(ix>=0&&iz>=0&&ix<NX&&iz<NZ)b[iz*NX+ix]=1}}
  const r=Math.ceil(fp.rad),o=new Uint8Array(NX*NZ);
  for(let iz=0;iz<NZ;iz++)for(let ix=0;ix<NX;ix++){if(!b[iz*NX+ix])continue;for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){if(dx*dx+dz*dz>fp.rad*fp.rad+0.5)continue;const X=ix+dx,Z=iz+dz;if(X>=0&&Z>=0&&X<NX&&Z<NZ)o[Z*NX+X]=1}}
  return o}
// A* (8 qonşu): start → hədəflərdən ən yaxını; apron xaricində 4 qat baha. Nəticə: yerli nöqtələr (sadələşdirilmiş)
function gseAstar(G,occ,s,goals){const N=G.nav,{NX,NZ}=N,id=(x,z)=>Math.floor(z-N.z0)*NX+Math.floor(x-N.x0),ok=i=>i>=0&&i<NX*NZ;
  let si=id(s.x,s.z);if(!ok(si))return null;
  if(occ[si]){let best=-1,bd=1e9;const sx=si%NX,sz=(si/NX)|0;for(let dz=-6;dz<=6;dz++)for(let dx=-6;dx<=6;dx++){const X=sx+dx,Z=sz+dz;if(X<0||Z<0||X>=NX||Z>=NZ)continue;const j=Z*NX+X;if(!occ[j]&&dx*dx+dz*dz<bd){bd=dx*dx+dz*dz;best=j}}if(best<0)return null;si=best}
  const gs=new Set(),gl=[];for(const g of goals){const gi=id(g.x,g.z);if(ok(gi)&&!occ[gi]){gs.add(gi);gl.push([gi%NX,(gi/NX)|0])}}if(!gs.size)return null;
  const H=i=>{const x=i%NX,z=(i/NX)|0;let m=1e9;for(const [gx,gz] of gl)m=Math.min(m,Math.hypot(gx-x,gz-z));return m};
  const g=new Float32Array(NX*NZ).fill(1e9),from=new Int32Array(NX*NZ).fill(-1),heap=[];
  const push=(i,f)=>{heap.push([f,i]);let k=heap.length-1;while(k>0){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}};
  const pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let k=0;for(;;){const a=2*k+1,b=a+1;let m=k;if(a<heap.length&&heap[a][0]<heap[m][0])m=a;if(b<heap.length&&heap[b][0]<heap[m][0])m=b;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m}}return t};
  g[si]=0;push(si,H(si));let end=-1,it=0;
  while(heap.length&&it++<250000){const [,i]=pop();if(gs.has(i)){end=i;break}const x=i%NX,z=(i/NX)|0;
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const X=x+dx,Z=z+dz;if(X<0||Z<0||X>=NX||Z>=NZ)continue;const j=Z*NX+X;if(occ[j])continue;
      if(dx&&dz&&(occ[z*NX+X]||occ[Z*NX+x]))continue;const ng=g[i]+(dx&&dz?1.414:1)*(N.off[j]?4:1);if(ng<g[j]){g[j]=ng;from[j]=i;push(j,ng+H(j))}}}
  if(end<0)return null;const cells=[];for(let i=end;i>=0;i=from[i])cells.push(i);cells.reverse();
  const P=cells.map(i=>({x:N.x0+(i%NX)+0.5,z:N.z0+((i/NX)|0)+0.5}));
  // görünmə xətti ilə sadələşdirmə (ip çəkmə)
  const los=(a,b)=>{const l=Math.hypot(b.x-a.x,b.z-a.z);for(let d=0;d<=l;d+=0.4){const t=l?d/l:0,j=id(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t);if(!ok(j)||occ[j])return false}return true};
  const out=[P[0]];let k=0;while(k<P.length-1){let j=P.length-1;while(j>k+1&&!los(P[k],P[j]))j--;out.push(P[j]);k=j}
  return out}
// Yol yoxlaması: maşının tam izi (döngələr daxil) təyyarə səthinə dəyirmi (0.8 m addımla)
function gseHitAt(G,x,z,yaw,fp){const c=Math.cos(yaw),s=Math.sin(yaw);
  for(let a=fp.x0;a<=fp.x1+1e-6;a+=0.45)for(let b=fp.z0;b<=fp.z1+1e-6;b+=0.45){const wx=x+a*c+b*s,wz=z-a*s+b*c,l=gseL(G.F,wx,wz),h=gseH(G,l.x,l.z);if(h!==undefined&&h<fp.h)return true}
  return false}
function gsePathHit(G,pts,gear,fp){const R=gsePath(pts,false);for(let s=0;s<=R.len;s+=0.8){const p=gseAt(R,s),t=gseDir(R,s),y=gear>0?Math.atan2(-t.x,-t.z):Math.atan2(t.x,t.z);if(gseHitAt(G,p.x,p.z,y,fp))return true}return false}
// Giriş/çıxış nöqtələri: stand-ın 4 küncündə xidmət zolaqları (bina, otluq və digər təyyarələrdən kənar)
function gseGates(G,occ){const S=ac.S,half=ac.L/2,X=S/2+22,Z=half+34,N=G.nav,c=[[X,-Z],[-X,-Z],[X,Z],[-X,Z],[S/2+44,0],[-S/2-44,0],[0,-Z-12],[0,Z+12]];
  return c.map(([x,z])=>({x,z})).filter(p=>{const ix=Math.floor(p.x-N.x0),iz=Math.floor(p.z-N.z0);return ix>=0&&iz>=0&&ix<N.NX&&iz<N.NZ&&!occ[iz*N.NX+ix]&&!N.off[iz*N.NX+ix]})}
// Maşının izi (model qutusundan), o: {z0,z1,h,...} əl ilə dəqiqləşdirmə (təyyarəyə toxunan pilləkən/bant hissəsi daxil deyil)
function gseFP(v,o){const p=v.position.clone(),r=v.rotation.y;v.position.set(0,0,0);v.rotation.y=0;v.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(v);v.position.copy(p);v.rotation.y=r;
  const fp=Object.assign({x0:b.min.x+0.05,x1:b.max.x-0.05,z0:b.min.z+0.05,z1:b.max.z-0.05,h:b.max.y},o||{});
  fp.rad=Math.min(3.2,Math.max(Math.abs(fp.x0),Math.abs(fp.x1))+0.6);v.userData.fp=fp;return fp}
// ---- Yüksək səviyyə: maşını yerli hədəfə (stand-a) gətir / oradan apar ----
// fin: {x,z,r} (stand çərçivəsində; r = təyyarə kursuna görə dönmə). Gövdəyə arxası ilə duranlar geri-geri yanaşır.
function gseFace(r){return {x:-Math.sin(r),z:-Math.cos(r)}}
function gsePlanIn(G,v,fin){const fp=v.userData.fp,F=gseFace(fin.r),rev=F.x*Math.sign(fin.x||1)>0.5,W=p=>gseW(G.F,p.x,p.z),jobs=[];
  for(let tryk=0;tryk<3;tryk++){const occ=gseOcc(G,Object.assign({},fp,{rad:fp.rad+tryk*0.7}),v),gates=gseGates(G,occ);if(!gates.length)break;
    let route=null;
    if(!rev){const pre={x:fin.x-F.x*14,z:fin.z-F.z*14},mid={x:fin.x-F.x*5,z:fin.z-F.z*5},p=gseAstar(G,occ,pre,gates);
      if(p){route=[{pts:[...p.reverse(),mid,fin].map(W),gear:1}]}}
    else{const pre={x:fin.x+F.x*11,z:fin.z+F.z*11},mid={x:fin.x+F.x*4,z:fin.z+F.z*4};
      // geri yanaşma: yanından keçib (Q), dayanıb, döngə ilə geri-geri yerə
      for(const sg of [1,-1]){const T={x:-F.z*sg,z:F.x*sg},Q={x:pre.x+T.x*9,z:pre.z+T.z*9},Q0={x:Q.x-T.x*9,z:Q.z-T.z*9},p=gseAstar(G,occ,Q0,gates);
        if(p){route=[{pts:[...p.reverse(),Q].map(W),gear:1},{pts:[Q,pre,mid,fin].map(W),gear:-1}];if(!route.some(j=>gsePathHit(G,j.pts,j.gear,fp)))break;route=null}}}
    if(route&&!route.some(j=>gsePathHit(G,j.pts,j.gear,fp))){G.stats.planned++;return route}}
  G.stats.fallback++;return null}
function gsePlanOut(G,v){const fp=v.userData.fp,l=gseL(G.F,v.position.x,v.position.z),r=v.rotation.y-G.F.yaw,F=gseFace(r),here={x:l.x,z:l.z},W=p=>gseW(G.F,p.x,p.z);
  const inward=F.x*Math.sign(here.x||1)<-0.5;
  for(let tryk=0;tryk<3;tryk++){const occ=gseOcc(G,Object.assign({},fp,{rad:fp.rad+tryk*0.7}),v),gates=gseGates(G,occ);if(!gates.length)break;
    // manevrlər: (1) düz irəli, (2) geri çəkil + döngə ilə geri (sağa/sola), sonra irəli; gövdəyə baxan maşın əvvəlcə geri çəkilir
    const opts=[];
    if(!inward)opts.push(()=>{const a={x:here.x+F.x*6,z:here.z+F.z*6},b={x:here.x+F.x*11,z:here.z+F.z*11},p=gseAstar(G,occ,b,gates);return p&&[{pts:[here,a,...p].map(W),gear:1}]});
    for(const sg of [1,-1])opts.push(()=>{const T={x:-F.z*sg,z:F.x*sg},b={x:here.x-F.x*7,z:here.z-F.z*7},R={x:here.x-F.x*11+T.x*7,z:here.z-F.z*11+T.z*7},D={x:-T.x,z:-T.z},a={x:R.x+D.x*6,z:R.z+D.z*6},p=gseAstar(G,occ,a,gates);
      return p&&[{pts:[here,b,R].map(W),gear:-1},{pts:[R,a,...p].map(W),gear:1}]});
    for(const o of opts){const rt=o();if(rt&&!rt.some(j=>gsePathHit(G,j.pts,j.gear,fp))){G.stats.planned++;return rt}}}
  G.stats.fallback++;return null}
// Hədəf yer təyyarəyə dəyirsə gövdədən uzaqlaşdır (yanacaq maşını qanad/mühərrik altında sığmırsa və s.)
function gseClear(G,v,fin,dx,dz,max){const fp=v.userData.fp,sg=Math.sign(fin.x||1);if(dx===undefined){dx=sg;dz=0}const f0=fin;
  for(let k=0;k<(max||40)*2;k++){const w=gseW(G.F,fin.x,fin.z);if(!gseHitAt(G,w.x,w.z,G.F.yaw+fin.r,fp)&&!gseOver(G,v,fin))return fin;fin={x:fin.x+dx*0.5,z:fin.z+dz*0.5,r:fin.r}}return f0}
// Başqa maşının dayanacaq yeri ilə üst-üstə düşürmü (0.8 m ara ilə)
function gseOver(G,v,fin){const fp=v.userData.fp,c=Math.cos(fin.r),s=Math.sin(fin.r);
  for(const o of G.all){const u=o.userData;if(o===v||!u.fp)continue;const of=u.fin||(()=>{const l=gseL(G.F,o.position.x,o.position.z);return {x:l.x,z:l.z,r:o.rotation.y-G.F.yaw}})(),f2=u.fp,c2=Math.cos(of.r),s2=Math.sin(of.r);
    if(Math.hypot(of.x-fin.x,of.z-fin.z)>20)continue;
    for(let a=fp.x0;a<=fp.x1+1e-6;a+=0.5)for(let b=fp.z0;b<=fp.z1+1e-6;b+=0.5){const x=fin.x+a*c+b*s-of.x,z=fin.z-a*s+b*c-of.z,la=x*c2-z*s2,lb=x*s2+z*c2;
      if(la>f2.x0-0.8&&la<f2.x1+0.8&&lb>f2.z0-0.8&&lb<f2.z1+0.8)return true}}
  return false}
// Qanadın ön kənarı (x1..x2 zolağında, maşın hündürlüyü h-dan alçaq ən öndəki səth) — yanacaq maşını onun qabağında dayanır
function gseLE(G,x1,x2,h){let best=1e9;for(const [k,hy] of G.hm){if(hy>=h)continue;const lx=(Math.floor(k/8192)-4096)*GSE.C,lz=(k%8192-4096)*GSE.C;if(lx>=x1&&lx<=x2&&lz>-ac.L*0.3&&lz<best)best=lz}return best<1e8?best:0}
// Maşının iş növbəsi: [{k:'wait',t}|{k:'in'}|{k:'drive',pts,gear}|{k:'until',f}|{k:'do',f}|{k:'out'}|{k:'hide'}]
function gseQ(G,v,fin,jobs){v.userData.fin=fin;v.userData.q=jobs;v.userData.arr=false;v.visible=false;G.all.includes(v)||G.all.push(v)}
function gseRun(G,v,dt){const u=v.userData,q=u.q;if(!q||!q.length)return;const j=q[0];
  if(j.k==='wait'){j.t-=dt;if(j.t<=0)q.shift();return}
  if(j.k==='until'){if(j.f())q.shift();return}
  if(j.k==='do'){q.shift();j.f();return}
  if(j.k==='hide'){q.shift();v.visible=false;u.gone=true;return}
  const nm=()=>Object.keys(G).find(k=>G[k]===v)||'?';
  if(j.k==='in'){q.shift();const w=gseW(G.F,u.fin.x,u.fin.z),rt=gsePlanIn(G,v,u.fin);if(!rt)(G.stats.fb||(G.stats.fb=[])).push(nm()+':in');
    if(rt){q.unshift(...rt.map(r=>({k:'drive',pts:r.pts,gear:r.gear})),{k:'do',f:()=>{u.arr=true}})}
    else{v.position.set(w.x,G.F.y,w.z);v.rotation.y=G.F.yaw+u.fin.r;v.visible=true;u.arr=true}return}
  if(j.k==='out'){q.shift();u.arr=false;u.leaving=true;const rt=gsePlanOut(G,v);if(!rt)(G.stats.fb||(G.stats.fb=[])).push(nm()+':out');if(rt)q.unshift(...rt.map(r=>({k:'drive',pts:r.pts,gear:r.gear})));q.splice(rt?rt.length:0,0,{k:'hide'});return}
  if(j.k==='drive'){if(!j.d){j.d=gseGo(v,j.pts,j.gear);v.position.y=G.F.y}
    // qarşıda başqa maşın varsa gözlə (8 m)
    let hold=false;const d=j.d,t=gseDir(d.R,d.s),sx=t.x*d.gear,sz=t.z*d.gear;
    for(const o of G.all){if(o===v||!o.visible)continue;const dx=o.position.x-v.position.x,dz=o.position.z-v.position.z,ahead=dx*sx+dz*sz,lat=Math.abs(dx*sz-dz*sx);
      if(ahead>0&&ahead<9&&lat<3.2&&!(o.userData.drv&&!o.userData.drv.done&&(o.userData.hold||0)>0)){hold=true;break}}
    u.hold=hold?(u.hold||0)+dt:0;if(u.hold>6)hold=false;   // ilişib qalmasın
    if(gseStep(v,dt,hold)){q.shift();v.userData.drv=null}
    if(!hold&&!u.noHit&&d.v>0.3&&v.userData.fp&&gseHitAt(G,v.position.x,v.position.z,v.rotation.y,v.userData.fp))G.stats.hits++}}
// ================= YER XİDMƏTİ (stand-da) =================
// Gəliş/gediş zamanı maşınlar xidmət zolağından sürərək gəlir, iş görür, sonra çıxıb gedir:
// gediş: texniki maşın → pilləkən+avtobus (və ya körpü) → bant yükləyici + baqaj qatarı → yanacaq → katerinq → yedək maşını
function setupGround(A,stand,mode){mode=mode||'dep';
  const G={mode,pax:[],spawned:0,boarded:0,t:0,tc:0,paxT:0,vis:Math.min(48,Math.round(ac.pax/5)),extra:[],crew:[],all:[],hm:new Map(),stats:{planned:0,fallback:0,hits:0}},y=A.elev,d=ac.door,wide=ac.code!=='C';
  G.F={x:st.x,z:st.z,yaw:st.yaw,y};
  const door=L2W(-d.r-0.3,-ac.L/2+d.back);G.doorY=y+d.h;
  const f={x:-Math.sin(st.yaw),z:-Math.cos(st.yaw)},l={x:-Math.cos(st.yaw),z:Math.sin(st.yaw)};G.f=f;G.l=l;
  const put=(o,lx,lz,rot)=>{const p=L2W(lx,lz);o.position.set(p.x,y,p.z);o.rotation.y=st.yaw+(rot||0);return o};
  plane.position.set(st.x,st.y+plane.userData.yOff,st.z);plane.rotation.set(0,st.yaw,0);plane.updateMatrixWorld(true);
  gseHeights(G,plane);
  if(stand.type==='contact'&&!ac.cargo){ // yük təyyarəsi körpüyə qoşulmur
    // Gövdənin real səthini şüa ilə tap: kabinin körüyü gövdəyə tam söykənsin
    const rc=new THREE.Raycaster(new THREE.Vector3(door.x+l.x*9,G.doorY+1.0,door.z+l.z*9),new THREE.Vector3(-l.x,0,-l.z),0,16);
    const hit=rc.intersectObject(plane,true).find(h=>h.object.visible!==false);
    const surf=hit?{x:hit.point.x,z:hit.point.z}:door;G.surf=surf;
    G.jb=stand.jb||(stand.jb=makeJetBridge(A,door,f,l));G.jb.dockTo(surf,d.h,f,l,hit?2.3:2.45);G.jb.set(1);gseHeights(G,G.jb.g);G.jb.set(mode==='dep'?1:0);G.path=G.jb.path()}
  gseBase(G,A);
  const half=ac.L/2,dl=gseL(G.F,door.x,door.z);
  // statik avadanlıq: GPU (burun), konuslar, yer heyəti — maşınlar onların ətrafından keçir
  G.gpu=put(makeGPU(),1.8,-half+3,0.3);gseFP(G.gpu);G.all.push(G.gpu);
  G.cones=[[0,-half-1.5],[ac.S*0.31,-ac.L*0.02],[-ac.S*0.31,-ac.L*0.02],[ac.S/2+1,ac.L*0.08],[-ac.S/2-1,ac.L*0.08],[0,half+1.5]].map(([x,z])=>{const c=put(makeCone(),x,z);gseFP(c,{h:0.8});G.all.push(c);return c});
  G.crew=[[2.5,-half-4],[d.r+3,half-ac.L*0.25],[ac.S*0.2,ac.L*0.06],[-d.r-4,-half+ac.L*0.4]].map(([x,z],i)=>put(makePerson(true),x,z,i*1.7));
  const Q=(v,fin,jobs)=>{gseQ(G,v,fin,jobs);v.position.y=y;return v};
  // texniki xidmət maşını (gəzərək yoxlama): burnun sağ önündə
  if(!G.jb){// pilləkən + avtobus
    G.stairs=makeStairs({x:0,z:0},{x:0,z:1},d.h);gseFP(G.stairs,{z1:-(G.stairs.userData.bottom-0.4),h:2.7});
    Q(G.stairs,{x:dl.x,z:dl.z,r:Math.PI/2},[{k:'wait',t:mode==='dep'?0.5:1},{k:'in'}]);
    G.bus=makeBus({x:0,z:0},0);gseFP(G.bus);
    const bf=gseClear(G,G.bus,{x:dl.x-30,z:dl.z-4,r:0});Q(G.bus,bf,[{k:'wait',t:mode==='dep'?1:2},{k:'in'}]);
    const busP=gseW(G.F,bf.x,bf.z);
    const bot=gseW(G.F,dl.x-G.stairs.userData.bottom,dl.z);
    G.path=polyPath([{x:busP.x+f.x*2+(-l.x)*1.6,y,z:busP.z+f.z*2+(-l.z)*1.6},{x:bot.x,y,z:bot.z},{x:door.x,y:G.doorY,z:door.z},{x:door.x-l.x*1.2,y:G.doorY,z:door.z-l.z*1.2}])}
  // bant yükləyici (ön yük qapısı) + baqaj qatarı
  // bant yükləyici: bantın yuxarı ucu (önü) gövdəyə baxır; mühərrikə dəyirsə burna doğru sürüşür
  G.belt=makeBeltLoader(wide?3.0:2.1);gseFP(G.belt,{z0:-3.5,z1:3.5,h:2.45});Q(G.belt,gseClear(G,G.belt,{x:d.r+5.6,z:-half+ac.L*0.3,r:Math.PI/2},0,-1,10),[{k:'wait',t:mode==='dep'?3:4},{k:'in'}]);
  // baqaj qatarı bantın aşağı ucunun yanında, gövdəyə paralel; arabalar burna doğru düzülür
  {const bf=G.belt.userData.fin;G.bag=makeBaggage(wide);gseFP(G.bag);Q(G.bag,gseClear(G,G.bag,{x:bf.x+5.2,z:bf.z+3,r:Math.PI}),[{k:'wait',t:mode==='dep'?7:8},{k:'in'}]);}
  if(mode==='dep'){
    // yanacaq: mühərrikdən kənarda, qanadın ön kənarının qabağında; önü çölə baxır (təcili çıxış), geri-geri yanaşır
    G.fuel=makeFuel();gseFP(G.fuel);{let fx=Math.max(ac.S*0.3,d.r+9)+6.2,le=gseLE(G,fx-6.6,fx+6.6,G.fuel.userData.fp.h+0.4),fin={x:fx,z:le-2.2,r:-Math.PI/2};
      for(let k=0;k<30&&gseOver(G,G.fuel,fin);k++)fin={x:fin.x+0.5,z:Math.min(fin.z,gseLE(G,fin.x-6.1,fin.x+7.1,G.fuel.userData.fp.h+0.4)-2.2),r:fin.r};
      Q(G.fuel,gseClear(G,G.fuel,fin,0,-1,12),[{k:'wait',t:5},{k:'in'},{k:'do',f:()=>gseHose(G,true)},{k:'wait',t:28},{k:'do',f:()=>gseHose(G,false)},{k:'wait',t:2},{k:'out'}])}
    G.cat=makeCatering();G.catH=d.h;gseFP(G.cat,{z1:3.1,h:4.2});G.catL=0;
    Q(G.cat,{x:d.r+5.6,z:half-ac.L*0.12,r:-Math.PI/2},[{k:'wait',t:10},{k:'in'},{k:'do',f:()=>{G.catUp=1}},{k:'wait',t:24},{k:'do',f:()=>{G.catUp=-1}},{k:'until',f:()=>G.catL<=0.01},{k:'out'}])}
  G.van=makeOpsVan();gseFP(G.van);Q(G.van,gseClear(G,G.van,{x:d.r+13,z:-half+2,r:0},1,0,30),[{k:'wait',t:0.2},{k:'in'}]);
  G.tug=makeTug();G.tug.visible=false;G.tug.position.y=y;gseFP(G.tug,{h:1.6});G.tug.userData.bar.scale.z=0.2;
  G.vehicles=[G.bag,G.fuel,G.bus,G.stairs,G.cat,G.belt,G.van].filter(Boolean);
  return G}
// Yanacaq şlanqı: maşının arxasındakı barabandan qanadın altındakı doldurma nöqtəsinə
function gseHose(G,on){const v=G.fuel;if(!v)return;if(!on){if(G.hose)G.hose.visible=false;return}
  const p=new THREE.Vector3(-0.3,1.55,5.6).applyMatrix4(v.matrixWorld.compose(v.position,v.quaternion,v.scale)),l=gseL(G.F,p.x,p.z);
  let top=null;for(let r=0;r<=4&&top===null;r+=0.5)for(const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){const h=gseH(G,l.x+dx,l.z+dz);if(h!==undefined&&h>2&&h<7.5){top={h,x:l.x+dx,z:l.z+dz};break}}
  if(!top)return;const w=gseW(G.F,top.x,top.z),a=p,b=new THREE.Vector3(w.x,G.F.y+top.h-0.05,w.z),len=a.distanceTo(b);
  if(!G.hose){G.hose=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,1,8),gxVM().trim);G.hose.castShadow=true;scene.add(G.hose)}
  G.hose.visible=true;G.hose.scale.y=len;G.hose.position.copy(a).add(b).multiplyScalar(0.5);G.hose.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize())}
function gseTugIn(G){const zN=ac.gs?-ac.L/2+ac.gs.nose:-ac.L/2+ac.L*0.13;gseQ(G,G.tug,{x:0,z:zN-9.8,r:Math.PI},[{k:'in'},{k:'do',f:()=>{G.tugBar=1}}])}
function updGround(T,dt){const G=T.G;if(!G)return;G.t+=dt;
  const total=G.vis,dep=G.mode==='dep';
  // maşınlar (addımlı: ⏩ zamanı da hamar)
  const n=Math.ceil(dt/0.1);for(let i=0;i<n;i++)for(const v of G.all)gseRun(G,v,dt/n);
  if(G.cat&&G.catUp){G.catL=Math.max(0,Math.min(1,G.catL+G.catUp*dt/7));G.cat.userData.setLift(G.catH*G.catL*G.catL*(3-2*G.catL));if(G.catL>=1&&G.catUp>0)G.catUp=0}
  // bant: baqaj qatarı yanında olanda işləyir (minişdə yuxarı, enişdə aşağı baqaj)
  if(G.belt&&G.belt.userData.run){const on=G.belt.userData.arr&&G.bag&&G.bag.userData.arr&&(T.stage==='board'||T.stage==='deboard'||T.stage==='dock');G.belt.userData.run(on?dt:0,dep?1:-1,on)}
  const paxReady=G.jb?(!dep||true):(G.stairs.userData.arr&&G.bus.userData.arr);
  if(T.stage==='board'){
    if(paxReady)G.paxT+=dt;
    if(paxReady&&G.spawned<total&&G.paxT>G.spawned*1.25){const p=makePerson(false);p.userData.t=0;G.pax.push(p);G.spawned++}
    // avtobus boşaldı → terminala qayıdır; baqaj qatarı yüklənib qurtardı → gedir
    if(G.bus&&G.spawned>=total&&!G.busOut&&G.paxT>total*1.25+3){G.busOut=1;G.bus.userData.q.push({k:'out'})}
    if(G.bag&&!G.bagOut&&!G.bag.userData.leaving&&G.boarded>=total*0.9){G.bagOut=1;G.bag.userData.q.push({k:'until',f:()=>G.bag.userData.arr},{k:'wait',t:2},{k:'out'})}
  }
  // Gəliş: körpü/pilləkən qoşulur, avtobus gəlir, sonra sərnişinlər qapıdan çıxıb terminala (avtobusa) gedir
  if(T.stage==='dock'){G.tc+=dt;const k=clamp(G.tc/10,0,1);
    if(G.jb)G.jb.set(k);
    if((G.jb?k>=1:paxReady)&&G.tc>4||G.tc>120){T.stage='deboard';G.t=0;G.paxT=0}}
  if(T.stage==='deboard'){G.paxT+=dt;
    if(G.spawned<total&&G.paxT>G.spawned*1.2){const p=makePerson(false);p.userData.t=0;p.userData.rev=true;G.pax.push(p);G.spawned++}}
  for(const p of G.pax){if(!p.visible)continue;p.userData.t+=dt*1.35;
    const len=G.path(0).len,tt=p.userData.rev?len-p.userData.t:p.userData.t,q=G.path(tt),q2=G.path(p.userData.rev?tt-0.5:tt+0.5);
    p.position.set(q.x,q.y,q.z);p.rotation.y=Math.atan2(q2.x-q.x,q2.z-q.z);p.userData.walk(p.userData.t*4.2);
    if(p.userData.t>=len){p.visible=false;G.boarded++}}
  if(T.stage==='deboard'&&G.boarded>=total){T.stage='arrived';G.tc=0;
    // sərnişinlər avtobusda → avtobus terminala; baqaj boşaldıldı → maşınlar gedir
    [G.bus,G.bag,G.belt,G.stairs,G.van].forEach((v,i)=>v&&!v.userData.leaving&&!v.userData.gone&&v.userData.q.push({k:'until',f:()=>v.userData.arr},{k:'wait',t:2+i*3},{k:'out'}))}
  G.crew.forEach((c,i)=>{c.userData.walk(Math.sin(G.t*0.7+i)*0.6);c.rotation.y+=Math.sin(G.t*0.3+i)*dt*0.3});
  if(T.stage==='board'&&G.boarded>=total){T.stage='close';G.tc=0;
    // qapılar bağlanır: pilləkən, bant, texniki maşın gedir; yedək maşını gəlir
    [G.van,G.stairs,G.belt,G.bag].forEach((v,i)=>{if(!v)return;const u=v.userData;if(u.leaving||u.gone||u.q.some(j=>j.k==='out'))return;u.q.push({k:'until',f:()=>u.arr},{k:'wait',t:2+i*2.5},{k:'out'})});
    gseTugIn(G)}
  if(T.stage==='close'){G.tc+=dt;const k=Math.min(1,G.tc/6);
    if(G.jb)G.jb.set(1-k);
    if(G.cat&&G.catUp===0&&G.catL>0){G.catUp=-1}
    if(G.tugBar){const b=G.tug.userData.bar;b.visible=true;b.scale.z=Math.min(5.2,b.scale.z+dt*2.2);if(b.scale.z>=5.2)G.tugConn=true}
    const busy=G.vehicles.some(v=>v.visible&&!v.userData.gone&&v.userData.q&&v.userData.q.length);
    if(G.tc>6&&G.tugConn&&(!busy||G.tc>60)){G.vehicles.forEach(v=>{v.visible=false;v.userData.q=[]});G.pax.forEach(p=>scene.remove(p));G.pax=[];
      G.gpu.visible=false;G.cones.forEach(c=>c.visible=false);G.crew.forEach(c=>c.visible=c===G.crew[0]);
      T.stage='ready';tkoBtn.textContent='PUSHBACK ▶';tkoBtn.style.display='block';timeScale=1;tsBtn.textContent='⏩ x1'}}
  // yedək maşını: itələmə və döndərmə zamanı burun təkərinə bağlı
  const zN=ac.gs?-ac.L/2+ac.gs.nose:-ac.L/2+ac.L*0.13,tg=G.tug,bar=tg.userData.bar;
  if(['ready','push','turn'].includes(T.stage)&&G.tugConn){const p=L2W(0,zN-9.8);tg.position.x=p.x;tg.position.z=p.z;tg.rotation.y=st.yaw+Math.PI;bar.visible=true;bar.scale.z=5.2}
  if(T.stage==='release'){G.rt=(G.rt||0)+dt;
    if(!G.tugOut){bar.scale.z=Math.max(0.2,bar.scale.z-dt*2.2);G.crew[0].visible=true;const cp=L2W(2.2,zN-4);G.crew[0].position.set(cp.x,G.F.y,cp.z);
      if(bar.scale.z<=0.2){bar.visible=false;G.tugOut=1;
        // geri 7 m çəkil, sonra sağa dönüb uzaqlaş (təyyarənin önündən çıx)
        const fw={x:-Math.sin(tg.rotation.y),z:-Math.cos(tg.rotation.y)},rt={x:-fw.z,z:fw.x},p0={x:tg.position.x,z:tg.position.z},p1={x:p0.x-fw.x*7,z:p0.z-fw.z*7};
        const P=(a,b)=>({x:p1.x+fw.x*a+rt.x*b,z:p1.z+fw.z*a+rt.z*b});
        tg.userData.noHit=true;tg.userData.q=[{k:'drive',pts:[p0,p1],gear:-1},{k:'drive',pts:[p1,P(2.5,1.5),P(4,7),P(4,20),P(4,48)],gear:1},{k:'hide'}];G.all.includes(tg)||G.all.push(tg)}}
    else{const away=Math.hypot(tg.position.x-st.x,tg.position.z-st.z);if(!tg.visible||tg.userData.gone||away>ac.L/2+25)G.tugGone=true;
      if(G.rt>3)G.crew[0].visible=false}}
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
  let wt=null;
  if(A.reg!=='AZ'&&WATER.ready){   // su: ot örtüyü və kollar dənizin/çayın üstünə çıxmır
    const S=512,k=document.createElement('canvas');k.width=k.height=S;const y=k.getContext('2d');y.fillStyle='#fff';y.fillRect(0,0,S,S);y.fillStyle=y.strokeStyle='#000';y.filter='blur(3px)';
    const P=(X,Z)=>{const rx=X-A.cx,rz=Z-A.cz;return [(rx*ax+rz*az+hl)/(2*hl)*S,(-rx*az+rz*ax+hw)/(2*hw)*S]},R=Math.hypot(hl,hw);
    for(const p of WATER.P){const b=p.b;if(b[2]<A.cx-R||b[0]>A.cx+R||b[3]<A.cz-R||b[1]>A.cz+R)continue;y.beginPath();for(const q of p.R){y.moveTo(...P(q[0],q[1]));for(let i=2;i<q.length;i+=2)y.lineTo(...P(q[i],q[i+1]));y.closePath()}y.lineWidth=60/(2*hl)*S;y.fill('evenodd');y.stroke()}
    x.globalCompositeOperation='multiply';x.drawImage(k,0,0,W,H);x.globalCompositeOperation='source-over';
    wt=new THREE.CanvasTexture(k);wt.generateMipmaps=false;wt.minFilter=THREE.LinearFilter}
  const d=x.getImageData(0,0,W,H).data;return {W,H,px,hl,hw,wt,ok:(u,v)=>{const i=Math.floor(v/px)*W+Math.floor(u/px);return i>=0&&i<W*H&&d[i*4]>128},
    w2:(lu,lv)=>({x:A.cx+ax*(lu-hl)-az*(lv-hw),z:A.cz+az*(lu-hl)+ax*(lv-hw)})}}
// Ot rəngi yerin iqliminə uyğundur (Abşeron quru saman, Qəbələ/Trabzon yaşıl): [quru, yaşıl, quruluq payı]
const GRASS={GYD:['#a89a72','#8a8a58',.62],GNJ:['#9f9566','#7f8550',.5],NAJ:['#ab9a70','#8c8657',.68],LLK:['#918f5c','#6d7c46',.3],GBB:['#96935f','#6f7e48',.32],ZTU:['#93925c','#6b7b45',.28],IST:['#9a9464','#727e4b',.42],TZX:['#8c8f5b','#677a45',.24],TBS:['#a2966b','#7f8452',.55],SVO:['#8c8f60','#66774a',.28],TIV:['#96925f','#6d7a47',.36],PRG:['#8e9060','#6a7a4a',.3],FCO:['#a19764','#77804c',.48]};
function gxGrassTex(){if(GX.gTex)return GX.gTex;
  GX.gTex=gxTex(512,512,(x,w,h)=>{x.fillStyle='#bdbdb6';x.fillRect(0,0,w,h);
    for(let i=0;i<15000;i++){const v=120+Math.random()*125|0;x.strokeStyle=`rgba(${v},${v},${v*.95|0},.8)`;x.lineWidth=.7+Math.random()*.8;const X=Math.random()*w,Y=Math.random()*h;x.beginPath();x.moveTo(X,Y);x.lineTo(X+(Math.random()-0.5)*6,Y-3-Math.random()*7);x.stroke()}});
  GX.tTex=gxTex(128,128,(x,w,h)=>{x.clearRect(0,0,w,h);for(let i=0;i<70;i++){const X=16+Math.random()*96,v=165+Math.random()*90|0;x.strokeStyle=`rgb(${v},${v},${v*.9|0})`;x.lineWidth=1.6+Math.random()*1.8;
    x.beginPath();x.moveTo(X,h);x.quadraticCurveTo(X+(Math.random()-0.5)*20,h*0.5,X+(Math.random()-0.5)*46,h*(0.05+Math.random()*0.6));x.stroke()}});
  GX.tTex.wrapS=GX.tTex.wrapT=THREE.ClampToEdgeWrapping;GX.tTex.generateMipmaps=false;GX.tTex.minFilter=THREE.LinearFilter;GX.tTex=gxBleed(GX.tTex,190,190,170);return GX.gTex}
function gxGrass(A){
  const hl=A.len/2+900,hw=Math.min(A.flatW||900,2600)+200,M=gxMask(A,hl,hw,4);gxGrassTex();
  A.gmask={M,hl,hw};
  // 1) Ot örtüyü (kənarlarda peyk şəklinə yumşaq keçid)
  const geo=new THREE.PlaneGeometry(2*hl,2*hw,Math.ceil(2*hl/100),Math.ceil(2*hw/100));/* böyük üçbucaqlar log-depth-də apronla qarışır */geo.rotateX(-Math.PI/2);
  const GP=GRASS[A.code]||GRASS.IST,gC=k=>new THREE.Color(GP[k]).convertSRGBToLinear();
  const mat=new THREE.MeshLambertMaterial({map:GX.gTex,transparent:true,depthWrite:true});
  mat.onBeforeCompile=sh=>{sh.uniforms.gRep={value:new THREE.Vector2(2*hl/9,2*hw/9)};sh.uniforms.gSize={value:new THREE.Vector2(2*hl,2*hw)};if(M.wt)sh.uniforms.gWat={value:M.wt};
    sh.uniforms.gDry={value:gC(0)};sh.uniforms.gGrn={value:gC(1)};sh.uniforms.gK={value:GP[2]};envUniforms(sh);if(A.fl){sh.uniforms.tFl=A.fl.tex;sh.uniforms.uFl=A.fl.box;sh.vertexShader='varying vec2 vGw;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGw=(modelMatrix*vec4(position,1.0)).xz;');sh.fragmentShader='varying vec2 vGw;uniform sampler2D tFl;uniform vec4 uFl;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(uFl.w>0.5){vec2 fu=(vGw-uFl.xy)*uFl.z;if(fu.x>0.0&&fu.y>0.0&&fu.x<1.0&&fu.y<1.0)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.0,0.90,0.73)*texture2D(tFl,fu).r*gWx.z*0.42;}')}
    // İqlimə uyğun ot: iri/xırda ləkələr, biçin zolaqları (yalnız zolağın yanında), uzaqda peyk şəkli görünür (alfa dəyişkəndir)
    sh.fragmentShader=(M.wt?'uniform sampler2D gWat;\n':'')+'uniform sampler2D tNoi;uniform vec2 gRep;uniform vec2 gSize;uniform vec3 gDry,gGrn;uniform float gK;\n'+sh.fragmentShader.replace('#include <map_fragment>',
      `vec2 gp=vUv*gSize;vec4 n1=texture2D(tNoi,gp/610.0),n2=texture2D(tNoi,gp/97.0),n3=texture2D(tNoi,gp/13.0);vec4 tx=texture2D(map,vUv*gRep*1.7);float tl=mapTexelToLinear(tx).g;
       float d=clamp((n1.r-0.5)*1.5+(n2.g-0.5)*1.1+(n3.g-0.5)*0.35+gK,0.0,1.0);vec3 gc=mix(gGrn,gDry,d);
       gc=mix(gc,vec3(0.30,0.24,0.165),smoothstep(0.64,0.84,n2.g+(n1.g-0.5)*0.5)*0.55*gK*1.3);                      // çılpaq torpaq
       gc*=(0.74+0.36*n1.g+0.22*n3.g)*(0.52+0.95*tl);
       float ry=abs(vUv.y-0.5)*gSize.y,strip=1.0-smoothstep(110.0,190.0,ry+n2.g*40.0);gc*=1.0+0.07*strip*sign(sin(ry*0.42));
       gc=mix(gc,vec3(0.80,0.83,0.88),gWx.y*smoothstep(0.22,0.50,n2.r*0.6+n1.g*0.5))*(1.0-0.16*gWx.x);diffuseColor.rgb*=gc;
       vec2 e=min(vUv,1.0-vUv)*gSize;diffuseColor.a*=mix(0.34+0.42*n2.r+0.22*n1.g,0.93,strip)*clamp(min(e.x,e.y)/800.0,0.0,1.0);${M.wt?'diffuseColor.a*=texture2D(gWat,vUv).g;if(diffuseColor.a<0.01)discard;':''}`)};
  mat.customProgramCacheKey=()=>'grass2'+(M.wt?'W':'');
  const m=new THREE.Mesh(geo,mat);m.position.set(A.cx,A.elev+0.035,A.cz);m.rotation.y=Math.atan2(-A.ux,-A.uz)+Math.PI/2;m.renderOrder=-1;m.receiveShadow=true;scene.add(m);
  // Yerləşmə yoxlaması: PlaneGeometry rotation ilə maska oxlarının uyğunluğu
  // 2) Ot kolları (instanced, külək) — 300 m-lik çanklarda, yaxında görünür
  if(!GX.tGeo){const g=new THREE.BufferGeometry(),P=[],U=[],N=[],I=[];
    for(let k=0;k<3;k++){const a=k*Math.PI/3,c=Math.cos(a)*0.6,s=Math.sin(a)*0.6,b=P.length/3;P.push(-c,0,-s,c,0,s,c,1,s,-c,1,-s);U.push(0,0,1,0,1,1,0,1);N.push(0,1,0,0,1,0,0,1,0,0,1,0);I.push(b,b+1,b+2,b,b+2,b+3)}
    g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);GX.tGeo=g;
    GX.tMat=new THREE.MeshLambertMaterial({map:GX.tTex,alphaTest:0.45,side:THREE.DoubleSide});
    GX.tMat.onBeforeCompile=sh=>{sh.uniforms.uTime=GX.time;sh.fragmentShader=sh.fragmentShader.replace('gl_FrontFacing ) ? vLightFront : vLightBack','gl_FrontFacing ) ? vLightFront : vLightFront').replace('gl_FrontFacing ) ? vIndirectFront : vIndirectBack','gl_FrontFacing ) ? vIndirectFront : vIndirectFront');
      // uzaqda kollar tədricən kiçilib itir (qəfil görünmə yoxdur)
      sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      `vec3 transformed=vec3(position);float ph=instanceMatrix[3].x*0.13+instanceMatrix[3].z*0.11;transformed*=1.0-smoothstep(110.0,260.0,distance((modelMatrix*vec4(instanceMatrix[3].xyz,1.0)).xyz,cameraPosition));transformed.x+=sin(uTime*1.7+ph)*0.12*position.y;transformed.z+=cos(uTime*1.3+ph)*0.08*position.y;`)}}
  const CS=300,chunks=new Map(),rnd=mulberry(A.code.length*977+13),N=gq('det',1)?90000:26000;let placed=0;
  for(let i=0;i<N*3&&placed<N;i++){const u=rnd()*M.W*M.px,v=rnd()*M.H*M.px;if(!M.ok(u,v))continue;
    // səkiyə yaxın (≤140 m) yerlərdə daha sıx
    let near=false;for(const [du,dv] of [[60,0],[-60,0],[0,60],[0,-60],[140,0],[-140,0],[0,140],[0,-140]])if(!M.ok(u+du,v+dv)){near=true;break}
    if(!near&&rnd()>0.25)continue;
    const p=M.w2(u,v),k=Math.floor(p.x/CS)+','+Math.floor(p.z/CS);let c=chunks.get(k);if(!c){c={x:(Math.floor(p.x/CS)+0.5)*CS,z:(Math.floor(p.z/CS)+0.5)*CS,pts:[]};chunks.set(k,c)}c.pts.push(p.x,p.z,rnd());placed++}
  const cD=gC(0),cG=gC(1),tc=new THREE.Color(),mt=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(),pp=new THREE.Vector3(),ay=new THREE.Vector3(0,1,0);
  for(const c of chunks.values()){const n=c.pts.length/3,im=new THREE.InstancedMesh(GX.tGeo,GX.tMat,n);
    for(let i=0;i<n;i++){const r=c.pts[i*3+2],sc=0.34+r*0.42;pp.set(c.pts[i*3]-c.x,0,c.pts[i*3+1]-c.z);q.setFromAxisAngle(ay,r*20);s.set(sc*1.5,sc*(0.55+r*0.5),sc*1.5);mt.compose(pp,q,s);im.setMatrixAt(i,mt);const u=hash2(c.pts[i*3],c.pts[i*3+1]);im.setColorAt(i,tc.copy(cD).lerp(cG,Math.max(0,Math.min(1,u*1.5-GP[2]))).multiplyScalar(1.1+r*.5))}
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
  if(lampK()>.05)apLamps(A,{O,poles,blue:bl,onRw});
  if(bl.length){const g=new THREE.CylinderGeometry(0.12,0.12,0.35,6);g.translate(0,0.35,0);const m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({color:0x2a6bff}),bl.length),mt=new THREE.Matrix4();
    bl.forEach((p,i)=>{mt.makeTranslation(p.x-O.x,0,p.z-O.z);m.setMatrixAt(i,mt)});m.position.set(O.x,A.elev,O.z);m.frustumCulled=false;scene.add(m)}
}
// Ağac üçün yer yoxlaması: aeroport səkisindən (zolaq, taksi yolu, apron, bina) uzaq olmalıdır
function gxTreeOk(x,z){for(const A of hereAps()){const G=A.gmask;if(!G)continue;
    const rx=x-A.cx,rz=z-A.cz,u=rx*A.ux+rz*A.uz+G.hl,v=-rx*A.uz+rz*A.ux+G.hw;
    if(u<-60||v<-60||u>2*G.hl+60||v>2*G.hw+60)continue;
    return false;   // aeroport ərazisində (perimetr içində) ağac olmur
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
  // Xidmət yolu halqası: sağ zolaqla bir tərəfə, uclarda U-dönmə (r=5 m), sol zolaqla geri — maşınlar yavaşlayıb dönür
  const w=5,fw=[],bk=[],D=i=>{const a=road[Math.max(0,i-1)],b=road[Math.min(road.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;return {x:(b.x-a.x)/l,z:(b.z-a.z)/l}};
  road.forEach((p,i)=>{const d=D(i),n={x:-d.z,z:d.x};fw.push({x:p.x+n.x*w,z:p.z+n.z*w});bk.push({x:p.x-n.x*w,z:p.z-n.z*w})});
  const cap=(p,d,sg)=>{const n={x:-d.z,z:d.x},o=[];for(let k=1;k<6;k++){const t=k/6*Math.PI;o.push({x:p.x+sg*(n.x*w*Math.cos(t)+d.x*w*Math.sin(t)),z:p.z+sg*(n.z*w*Math.cos(t)+d.z*w*Math.sin(t))})}return o};
  const last=road.length-1,loop=[...fw,...cap(road[last],D(last),1),...bk.reverse(),...cap(road[0],{x:-D(0).x,z:-D(0).z},1)];
  const R=gsePath(loop,true);
  const mk=[()=>makeBaggage(false),()=>makeOpsVan(),()=>makeFuel(),()=>makeBaggage(true),()=>makeTug(),()=>makeCatering(),()=>makeBus({x:0,z:0},0),()=>makeOpsVan(),()=>makeBaggage(false)];
  const n=Math.min({low:3,med:6,high:9}[(typeof sel!=='undefined'&&sel.traffic)||'med']||6,Math.max(2,Math.floor(R.len/45)));
  for(let i=0;i<n;i++){const v=mk[i%mk.length]();if(v.userData.bar)v.userData.bar.visible=false;v.position.y=A.elev;
    const d={R,s:(i/n)*R.len,v:0,gear:1,vmax:5+hash2(i,A.cx)*3,done:false};v.userData.drv=d;gsePose(v,d);GX.ai.push({type:'car',A,o:v,R})}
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
    T.state='loading';const key=['A320','B737','A350','B787'][Math.floor(hash2(T.t,performance.now())*4)];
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
    if(T.type==='car'){const o=T.o,d=o.userData.drv;
      // ara məsafə: eyni halqada qabaqdakı maşına 14 m-dən yaxın olma; təyyarə yaxındadırsa (xüsusən hərəkətdə) dayan, yol ver
      let hold=false;for(const U of GX.ai){if(U===T||U.type!=='car'||U.R!==T.R)continue;const gap=((U.o.userData.drv.s-d.s)%T.R.len+T.R.len)%T.R.len;if(gap>0&&gap<14){hold=true;break}}
      if(!hold&&st&&typeof plane!=='undefined'&&plane){const t=gseDir(d.R,d.s),px=o.position.x+t.x*9,pz=o.position.z+t.z*9,dd=Math.hypot(px-st.x,pz-st.z),r=ac.S/2+(st.spd>0.3?14:5);if(dd<r&&st.y-groundH(st.x,st.z)<20)hold=true}
      for(const P of GX.ai){if(P.type==='plane'&&P.o&&Math.hypot(P.o.position.x-o.position.x,P.o.position.z-o.position.z)<45&&P.o.position.y-T.A.elev<15){hold=true;break}}
      gseStep(o,dt,hold);if(d.s>d.R.len)d.s-=d.R.len}
    else gxAIPlane(T,dt)}}
// Məsafəyə görə gizlətmə (LOD): uzaqdakı kiçik obyektlər render olunmur, .visible-a toxunmadan (layer 1)
function gxLod(g,r){g.userData.lodR=r;(GX.lod||(GX.lod=[])).push(g);if(!g.parent)scene.add(g);return g}
function gxLodTick(cam){if(!GX.lod)return;const now=performance.now();if(now-(GX.lodT||0)<250)return;GX.lodT=now;
  GX.lod=GX.lod.filter(o=>o.parent);for(const o of GX.lod){const p=o.position,far=Math.hypot(p.x-cam.x,p.y-cam.y,p.z-cam.z)>o.userData.lodR;
    if(far!==!!o.userData.far){o.userData.far=far;o.traverse(c=>c.layers.set(far?1:0))}}}
function gxFrame(t,dt){GX.time.value=t/1000;if(typeof TER_U!=='undefined')TER_U.time.value=(t/1000)%3600;gxTick(t);if(!st||!scene)return;gxLodTick(camera.position);
  const cam=camera.position;for(const c of GX.grassChunks)c.m.visible=Math.hypot(c.x-cam.x,c.z-cam.z)<480&&cam.y-c.m.position.y<260;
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
