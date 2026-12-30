// =====================================================================
// 3D şəhər: Bakı və Gəncə binaları (OSM/Overture) + parklarda ağaclar.
// assets/city/*.bin → tools/build_city.py ilə düzəldilir.
// Böyük binalar həmişə qurulur (uzaqdan görünür), kiçiklər yalnız yaxında (LOD).
// =====================================================================
const CITY={cities:[],mats:null,ready:false,t:0,building:false};
// Şəhərlər kamera 45 km-ə yaxınlaşanda yüklənir (lazy): yaddaş və ilk yükləmə vaxtı azalır
const CITY_DEFS=[['BAK',40.377,49.852],['GNJ',40.683,46.360],['SGT',40.590,49.650],['NAJ',39.209,45.413],['LLK',38.753,48.851],['GBB',40.981,47.846],['ZTU',41.631,46.643],['MNG',40.764,47.050],['SHK',41.196,47.170],
  ['TBS',41.710,44.800],['IST',41.030,28.980,'IST'],['TZX',41.000,39.730,'TZX'],['SVO',55.752,37.617,'SVO'],['KHI',55.900,37.430,'SVO'],['TIV',42.430,18.700,'TIV'],['PRG',50.080,14.430,'PRG'],['FCO',41.897,12.482,'FCO'],['FIU',41.770,12.235,'FCO']].map(([id,la,lo,reg])=>({id,la,lo,reg:reg||'AZ',st:0}));
const CITY_LOAD_R=45000;
const CH=1500;                         // çank ölçüsü (m)
const FAR_BIG=30000,FAR_SMALL=6500,FAR_ROAD=4500;let FAR_TREE=6000;   // FAR_TREE qrafika ayarından (GFXQ) dəyişir
const ROAD_W=[24,20,15,12,10,7.5,6.5,5];
// ---- Fasad atlası: 8 üslub (sütun) × 4 sıra (0,1,3 = mərtəbə variantları, 2 = mağaza/giriş mərtəbəsi) ----
// 0 panel, 1 şüşə göydələn, 2 klassik daş, 3 müasir yaşayış, 4 kərpic, 5 sənaye/anbar, 6 fərdi ev, 7 ofis (lent pəncərə).
// Fon neytral boz-ağdır: rəngi divar palitrası verir. Eyni çəkiliş 3 canvas-a gedir: rəng, parıltı (şüşə = ağ), gecə işığı.
function cityAtlas(){
  const T=256,K=MOBILE?0.5:1,mk=()=>{const c=document.createElement('canvas');c.width=T*8*K;c.height=T*4*K;return c};
  const C=mk(),G=mk(),L=mk(),cx=C.getContext('2d'),gx=G.getContext('2d'),lx=L.getContext('2d');[cx,gx,lx].forEach(q=>q.scale(K,K));gx.fillStyle='#000';gx.fillRect(0,0,T*8,T*4);lx.fillStyle='#000';lx.fillRect(0,0,T*8,T*4);
  const rnd=mulberry(42);let ox=0,oy=0;
  const R=(x,y,w,h,c)=>{cx.fillStyle=c;cx.fillRect(ox+x,oy+y,w,h)};
  const glass=(x,y,w,h,tint,lit)=>{const g=cx.createLinearGradient(0,oy+y,0,oy+y+h);g.addColorStop(0,tint[0]);g.addColorStop(0.55,tint[1]);g.addColorStop(1,tint[2]);cx.fillStyle=g;cx.fillRect(ox+x,oy+y,w,h);
    cx.fillStyle='rgba(0,0,0,.28)';cx.fillRect(ox+x,oy+y,w,5);cx.fillRect(ox+x,oy+y,3,h);                       // pəncərə oyuğunun kölgəsi (dərinlik hissi)
    if(lit!==false&&w<130){const v=rnd();cx.fillStyle=`rgba(226,220,205,${0.18+v*0.3})`;cx.fillRect(ox+x+3,oy+y+5,w*(0.2+v*0.25),h-5)}   // pərdə
    gx.fillStyle='#c8c8c8';gx.fillRect(ox+x,oy+y,w,h);
    if(lit!==false){lx.fillStyle=rnd()<0.5?'#ffcf7a':'#ffe6b8';lx.fillRect(ox+x,oy+y,w,h);lx.fillStyle='rgba(0,0,0,.35)';lx.fillRect(ox+x,oy+y+h*0.7,w,h*0.3)}};
  const noise=(a,n)=>{for(let i=0;i<(n||1600);i++){const v=rnd()>0.5?255:0;cx.fillStyle=`rgba(${v},${v},${v},${rnd()*a})`;cx.fillRect(ox+rnd()*T,oy+rnd()*T,1+rnd()*2,1+rnd()*2)}};
  const drip=(x,y,w)=>{const g=cx.createLinearGradient(0,oy+y,0,oy+y+46);g.addColorStop(0,'rgba(70,62,50,.26)');g.addColorStop(1,'rgba(70,62,50,0)');cx.fillStyle=g;for(let i=0;i<4;i++)cx.fillRect(ox+x+rnd()*w,oy+y,2+rnd()*7,20+rnd()*26)};   // pəncərə altı çirk izi
  const SKY=['#8b9ca8','#5d6b76','#414c55'],SKY2=['#95a4ad','#66747d','#4a555e'],GL=['#7f96a3','#46596a','#27343f'],GLG=['#94907f','#5f5c50','#37352e'];
  const tile=(col,row,fn)=>{ox=col*T;oy=row*T;[cx,gx,lx].forEach(q=>{q.save();q.beginPath();q.rect(ox,oy,T,T);q.clip()});fn();[cx,gx,lx].forEach(q=>q.restore())};
  const shop=(bg,sign,fr)=>{R(0,0,T,T,bg);noise(0.07);R(0,24,T,34,sign);R(0,56,T,4,'rgba(0,0,0,.35)');for(let i=0;i<6;i++)R(70+i*20,36,12,10,'rgba(255,255,255,.55)');glass(18,70,220,166,GL);R(124,70,6,166,fr);R(18,70,220,6,fr);R(0,236,T,20,'#8d8880')};
  // 0 — panel (sovet tipli)
  const panelBg=()=>{R(0,0,T,T,'#dedbd4');noise(0.09);R(0,T-5,T,5,'#a8a49b');R(0,0,3,T,'#b9b5ac');R(T-3,0,3,T,'#b9b5ac')};
  tile(0,0,()=>{panelBg();R(66,58,124,118,'#eceae6');glass(74,66,108,102,SKY);R(126,66,5,102,'#eceae6');R(74,112,108,4,'#eceae6');R(60,176,136,6,'#b5b0a6');drip(62,182,130)});
  tile(0,1,()=>{panelBg();R(30,40,196,150,'#8f8a81');glass(38,48,180,92,SKY2);for(let i=0;i<6;i++)R(38+i*36,48,4,92,'#dedbd5');R(30,140,196,52,'#cfcac0');R(30,140,196,5,'#96907f');drip(34,192,180)});
  tile(0,3,()=>{panelBg();R(66,58,124,118,'#eceae6');glass(74,66,108,102,SKY);R(126,66,5,102,'#eceae6');R(150,182,46,30,'#d2d2d0');R(152,186,42,3,'#8f8f8d');R(152,194,42,3,'#8f8f8d');drip(150,212,44)});
  tile(0,2,()=>shop('#c6c1b7','#6b7680','#3a3f44'));
  // 1 — şüşə göydələn
  const curtain=(t,m)=>{glass(0,0,T,T,t);for(let i=0;i<4;i++)if(rnd()<0.5)R(i*64+3,20,58,60+rnd()*120,'rgba(215,212,200,.16)');for(let i=0;i<=4;i++)R(i*64-2,0,4,T,m);R(0,T-26,T,26,m);R(0,T-28,T,3,'#7d858b');gx.fillStyle='#303030';gx.fillRect(ox,oy+T-28,T,28)};
  tile(1,0,()=>curtain(GL,'#39424a'));tile(1,1,()=>curtain(['#8798a0','#4b5d68','#2a3841'],'#39424a'));tile(1,3,()=>curtain(['#75899a','#3e5060','#222d38'],'#444d54'));
  tile(1,2,()=>{glass(0,0,T,T,['#66757f','#2f3a43','#1a2126']);for(let i=0;i<=2;i++)R(i*128-4,0,8,T,'#23282c');R(0,0,T,18,'#23282c')});
  // 2 — klassik daş
  const stone=()=>{R(0,0,T,T,'#e2dccf');noise(0.1);cx.strokeStyle='rgba(95,84,66,.2)';cx.lineWidth=1.5;for(let y=0;y<T;y+=21){cx.beginPath();cx.moveTo(ox,oy+y);cx.lineTo(ox+T,oy+y);cx.stroke();for(let x=(y/21)%2*24;x<T;x+=48){cx.fillStyle=`rgba(${rnd()<.5?'90,80,60':'255,250,240'},${rnd()*.09})`;cx.fillRect(ox+x,oy+y,48,21);cx.beginPath();cx.moveTo(ox+x,oy+y);cx.lineTo(ox+x,oy+y+21);cx.stroke()}}
    R(0,T-14,T,14,'#d2cabb');R(0,T-15,T,3,'#a59c8a')};
  const arch=(x,y,w,h,tint)=>{cx.fillStyle='#cfc6b4';cx.beginPath();cx.moveTo(ox+x-8,oy+y+h+6);cx.lineTo(ox+x-8,oy+y+w/2);cx.arc(ox+x+w/2,oy+y+w/2,w/2+8,Math.PI,0);cx.lineTo(ox+x+w+8,oy+y+h+6);cx.fill();
    [cx,gx,lx].forEach(q=>{q.save();q.beginPath();q.moveTo(ox+x,oy+y+h);q.lineTo(ox+x,oy+y+w/2);q.arc(ox+x+w/2,oy+y+w/2,w/2,Math.PI,0);q.lineTo(ox+x+w,oy+y+h);q.closePath();q.clip()});glass(x,y,w,h,tint);
    R(x+w/2-3,y,6,h,'#e4ded1');R(x,y+h*0.55,w,5,'#e4ded1');[cx,gx,lx].forEach(q=>q.restore());R(x+w/2-7,y-12,14,16,'#b8ad98')};
  const rect=(x,y,w,h,tint)=>{R(x-10,y-10,w+20,h+18,'#cfc6b4');glass(x,y,w,h,tint);R(x+w/2-3,y,6,h,'#e4ded1');R(x,y+h*0.35,w,5,'#e4ded1');R(x-14,y-20,w+28,9,'#bfb5a1');drip(x-6,y+h+8,w+10)};
  tile(2,0,()=>{stone();rect(86,52,84,140,SKY)});
  tile(2,1,()=>{stone();rect(86,42,84,146,SKY2);R(64,188,128,10,'#a59c8a');cx.strokeStyle='#33312e';cx.lineWidth=3;for(let x=68;x<=188;x+=12){cx.beginPath();cx.moveTo(ox+x,oy+160);cx.lineTo(ox+x,oy+188);cx.stroke()}R(64,158,128,4,'#33312e')});
  tile(2,3,()=>{stone();R(0,0,22,T,'#d8d0c1');R(T-22,0,22,T,'#d8d0c1');arch(90,54,76,134,SKY)});
  tile(2,2,()=>{R(0,0,T,T,'#cfc7b8');noise(0.1);for(let y=0;y<T;y+=32)R(0,y,T,3,'#a89e8b');arch(60,60,136,196,GL)});
  // 3 — müasir yaşayış
  const plaster=()=>{R(0,0,T,T,'#e9e7e2');noise(0.06)};
  tile(3,0,()=>{plaster();glass(40,40,176,150,SKY);R(126,40,5,150,'#c9c9c7');R(28,196,200,10,'#b7b5b0');cx.fillStyle='rgba(120,138,148,.4)';cx.fillRect(ox+30,oy+150,196,46);R(30,150,196,3,'#7e868a');drip(30,206,190)});
  tile(3,1,()=>{plaster();glass(30,54,86,130,SKY2);glass(140,54,86,130,SKY2);R(20,184,216,7,'#c4c2bd');drip(24,191,200)});
  tile(3,3,()=>{plaster();R(0,0,T,T,'rgba(120,112,98,.16)');glass(100,70,56,96,SKY);R(92,166,72,6,'#c0beb8');drip(94,172,66)});
  tile(3,2,()=>shop('#d6d3cd','#7a5a4a','#4a4a4a'));
  // 4 — kərpic
  const brick=()=>{R(0,0,T,T,'#d9d0c9');for(let y=0;y<T;y+=8)for(let x=(y/8)%2*-10;x<T;x+=20){const v=rnd();cx.fillStyle=`rgba(${v<.5?'70,40,30':'255,235,220'},${rnd()*.2})`;cx.fillRect(ox+x,oy+y,19,7)}cx.fillStyle='rgba(235,228,218,.3)';for(let y=7;y<T;y+=8)cx.fillRect(ox,oy+y,T,1)};
  const bw=(x,y,w,h,t)=>{R(x-4,y-14,w+8,12,'#e8e2d8');R(x-3,y-3,w+6,h+6,'#efece6');glass(x,y,w,h,t);R(x+w/2-2,y,4,h,'#efece6');R(x,y+h*.4,w,4,'#efece6');R(x-8,y+h+2,w+16,8,'#c9c1b6');drip(x-4,y+h+10,w+6)};
  tile(4,0,()=>{brick();bw(82,56,92,124,SKY)});tile(4,1,()=>{brick();bw(34,62,70,112,SKY2);bw(150,62,70,112,SKY)});tile(4,3,()=>{brick();bw(98,70,60,96,SKY2)});tile(4,2,()=>shop('#b9aca3','#3f5a4a','#33302d'));
  // 5 — sənaye / anbar: profilli metal, üst lent pəncərə, dok qapısı
  const rib=()=>{R(0,0,T,T,'#d3d6d6');for(let x=0;x<T;x+=16){R(x,0,5,T,'rgba(0,0,0,.13)');R(x+6,0,2,T,'rgba(255,255,255,.22)')}noise(0.06);for(let i=0;i<5;i++){const x=rnd()*T,g=cx.createLinearGradient(0,oy,0,oy+T);g.addColorStop(0,'rgba(120,82,50,.22)');g.addColorStop(1,'rgba(120,82,50,0)');cx.fillStyle=g;cx.fillRect(ox+x,oy,5+rnd()*9,T)}R(0,T-4,T,4,'rgba(0,0,0,.25)')};
  tile(5,0,()=>rib());tile(5,1,()=>{rib();glass(0,60,T,64,GLG,false);for(let i=0;i<5;i++)R(i*64-2,60,4,64,'#8a9092')});tile(5,3,()=>rib());
  tile(5,2,()=>{rib();R(38,40,180,T-40,'#9aa1a4');for(let y=46;y<T;y+=14)R(40,y,176,2,'rgba(0,0,0,.28)');R(30,34,196,8,'#5c6366');R(30,T-20,12,20,'#c9a227');R(214,T-20,12,20,'#c9a227')});
  // 6 — fərdi ev
  tile(6,0,()=>{plaster();R(74,66,108,110,'#d8d4cb');glass(82,74,92,94,SKY);R(125,74,5,94,'#eceae5');R(68,176,120,7,'#aaa59b');drip(70,183,112)});
  tile(6,1,()=>{plaster();drip(20,10,200)});tile(6,3,()=>{plaster();glass(100,80,58,72,SKY2);R(127,80,4,72,'#eceae5');R(94,152,70,6,'#aaa59b')});
  tile(6,2,()=>{plaster();R(84,50,88,206,'#77695a');R(92,58,72,198,'#5d5146');glass(104,72,48,50,GL);R(0,T-26,T,26,'#a9a39a')});
  // 7 — ofis
  const rb=(t)=>{R(0,0,T,T,'#d4d4d0');noise(0.05);glass(0,56,T,120,t);for(let i=0;i<4;i++){if(rnd()<.6)R(i*64+3,60,58,20+rnd()*70,'rgba(220,216,204,.22)');R(i*64-2,56,4,120,'#5a6166')}R(0,176,T,5,'#8b8b86');drip(10,181,230)};
  tile(7,0,()=>rb(GL));tile(7,1,()=>rb(SKY2));tile(7,3,()=>rb(GLG));tile(7,2,()=>{glass(0,30,T,T-30,GL);R(0,0,T,30,'#8c8f90');for(let i=0;i<=2;i++)R(i*128-3,30,6,T,'#3a3f44')});
  const tex=(c,srgb)=>{const t=new THREE.CanvasTexture(c);t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(srgb)t.encoding=THREE.sRGBEncoding;return t};
  return {map:tex(C,true),gloss:tex(G,false),lit:tex(L,true)}}
function cityMats(){if(CITY.mats)return CITY.mats;
  const A=cityAtlas(),gl2=renderer.capabilities.isWebGL2;
  const night=lampK()>.1;
  const env=scene&&scene.environment&&scene.environment.isCubeTexture?scene.environment:null;
  const wall=new THREE.MeshPhongMaterial({map:A.map,specularMap:A.gloss,vertexColors:true,shininess:48,specular:0x4a4a4a,envMap:gq('det',1)?env:null,combine:THREE.MixOperation,reflectivity:0.42,
    emissiveMap:night?A.lit:null,emissive:night?0xffffff:0x000000});
  const smp=(t,uv)=>gl2?`textureGrad(${t},${uv},dFdx(vUv)*vec2(0.14,0.28),dFdy(vUv)*vec2(0.14,0.28))`:`texture2D(${t},${uv})`;
  wall.onBeforeCompile=sh=>{envUniforms(sh);
    sh.vertexShader='attribute float sty;\nvarying float vSty;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSty=sty;');
    sh.fragmentShader='uniform sampler2D tNoi;uniform float uDet;varying float vSty;\nvec2 cAtlas;float cHash,cPl;\n'+sh.fragmentShader
      .replace('#include <map_fragment>',`float sc=floor(vSty+0.5),stl=floor(sc/16.0),sd=sc-stl*16.0;vec2 cell=floor(vUv),ff=fract(vUv);
        cHash=fract(sin(dot(cell,vec2(12.9898,78.233))+sd*3.7)*43758.5453);
        float row=sd<6.0?0.0:(sd<11.0?1.0:3.0);
        if(stl!=1.0&&cHash>0.84)row=row==0.0?3.0:0.0;
        if(cell.y<0.5){if(stl==1.0||stl==7.0)row=2.0;else if(stl==5.0)row=cHash>0.72?2.0:0.0;else if(stl==6.0)row=cHash>0.8?2.0:0.0;else if(mod(sd,3.0)<1.0||cHash>0.9)row=2.0;}
        cPl=sd>14.5?1.0:0.0;
        cAtlas=vec2((stl+ff.x*0.992+0.004)*0.125,(3.0-row+ff.y*0.992+0.004)*0.25);
        vec4 texelColor=${smp('map','cAtlas')};texelColor=mapTexelToLinear(texelColor);texelColor=mix(texelColor,vec4(vec3(0.68)*(1.0-0.16*step(0.95,ff.y)),1.0),cPl);diffuseColor*=texelColor;
        float nb=0.5,ns=0.5;if(uDet>0.5){nb=texture2D(tNoi,vUv*vec2(0.031,0.027)+sd*0.071).r;ns=texture2D(tNoi,vec2(vUv.x*0.17+sd*0.13,vUv.y*0.014)).g;}   // günəşdən solma + su axını izləri
        diffuseColor.rgb*=(0.86+0.30*nb+0.24*ns)*mix(0.72,1.0,smoothstep(-0.5,1.6,vUv.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.0,0.95,0.86),smoothstep(0.55,0.2,ns)*0.6);`)
      .replace('#include <specularmap_fragment>',`float specularStrength=${smp('specularMap','cAtlas')}.r*(1.0-cPl);`)
      .replace('#include <emissivemap_fragment>',night?`vec4 emissiveColor=${smp('emissiveMap','cAtlas')};emissiveColor.rgb=emissiveMapTexelToLinear(emissiveColor).rgb*step(0.62,fract(cHash*7.13))*(0.5+0.5*fract(cHash*31.7))*(1.0-cPl)*gWx.z*gWx.z;totalEmissiveRadiance*=emissiveColor.rgb;`:'')};
  // Dam: 0 düz (bitum/çınqıl), 1 kirəmit, 2 profilli metal, 3 suvaq (frontal), 4 avadanlıq. uv metrlə
  const roof=new THREE.MeshLambertMaterial({vertexColors:true});roof.extensions={derivatives:true};
  roof.onBeforeCompile=sh=>{envUniforms(sh);sh.vertexShader='attribute float rk;varying float vRk;varying vec2 vRu;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRk=rk;vRu=uv;');
    sh.fragmentShader='uniform sampler2D tNoi;uniform float uDet;varying float vRk;varying vec2 vRu;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {float k=floor(vRk+0.5);vec4 a=texture2D(tNoi,vRu/47.0),b=uDet>0.5?texture2D(tNoi,vRu/7.0):vec4(0.5);vec2 fw=fwidth(vRu);float f=1.0;
       if(k<0.5){f=0.70+0.42*a.r+0.20*b.g;f*=1.0-0.17*smoothstep(0.56,0.80,a.g);vec2 g=abs(fract(vRu/5.2)-0.5)*5.2;f*=1.0-0.14*(1.0-smoothstep(0.03,0.10+fw.x,2.6-max(g.x,0.0)))*clamp(1.0-fw.x*2.0,0.0,1.0);}
       else if(k<1.5){f=0.66+0.36*a.r+0.36*b.g;float v=clamp(1.0-max(fw.x,fw.y)*3.0,0.0,1.0);f*=1.0-v*(0.24*smoothstep(0.5,1.0,fract(vRu.y/0.36))+0.16*abs(fract(vRu.x/0.24)*2.0-1.0));}
       else if(k<2.5){f=0.76+0.30*a.r+0.16*b.g;float v=clamp(1.0-fw.x*2.0,0.0,1.0);f*=1.0-v*0.22*(1.0-smoothstep(0.03,0.08+fw.x,abs(fract(vRu.x/0.62)-0.5)*0.62));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.22,0.12,0.07),0.4*smoothstep(0.6,0.8,texture2D(tNoi,vec2(vRu.x/9.0,vRu.y/60.0)).g));}
       diffuseColor.rgb*=f*(1.0-0.28*gWx.x);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.80,0.83,0.87),gWx.y*(k>2.5?0.12:0.86)*smoothstep(0.15,0.45,a.r+0.3*b.g));}`)};
  CITY.mats={wall,roof};return CITY.mats}
// Divar palitraları (sRGB) — bölgənin real tikinti materialına uyğun, doyğunluğu az
const PAL={AZ:['#d8c6a0','#cdb98f','#e0d6bf','#c9bda6','#b9b2a4','#d9cdb4','#bfae8c','#a8a196'],IST:['#dcd2bf','#d8c3a4','#c9b9a6','#d9b9a0','#bcb8b0','#e2dccf','#c7a98c','#b4aa9b'],TZX:['#ddd6c8','#d3bfa2','#c4bdb1','#d9b48f','#b9c0bd','#e0d9c8'],
  SVO:['#cfc6b0','#d8d2c4','#b8b1a4','#c9b48c','#b09a80','#a9a8a4','#d9cda9','#9c8f82'],TIV:['#e0d8c6','#d3c5a8','#cfc3b0','#e4ddcf','#c4b496'],PRG:['#dccfae','#d9c49a','#cfd0c0','#e0d5c4','#d3b49a','#c4bfb2','#b9c2bd'],FCO:['#d9ab78','#cf9a6b','#dcc199','#d8b48c','#c98e66','#e0cdaa','#cdb79a']};
const BRK=['#a8705a','#96604c','#b5866c','#8d6a58','#a98f7a'],IND=['#b9bcba','#a7aeb0','#c6c2b6','#8fa0a8','#9fa89c','#b3a894'];
const TILEC=['#a3705a','#96654f','#ac7c64','#8a6050','#9d7764','#806256','#8f7a6c'],METC=['#8b8f90','#7a6055','#6f7d74','#9a9c98','#75605a','#8a5548'],FLATC=['#8f8c85','#a5a19a','#77756f','#b4b0a7','#6b6a67','#989389'];
const PITCH={AZ:.4,IST:.72,TZX:.55,SVO:.22,TIV:.93,PRG:.92,FCO:.74};
const _pc={};function palC(l,r){const h=l[Math.min(l.length-1,Math.floor(r*l.length))];return _pc[h]||(_pc[h]=new THREE.Color(h).convertSRGBToLinear())}
// Mərkəzlər (klassik daş üslubu üçün): Bakı — İçərişəhər/Fəvvarələr, Gəncə — mərkəz
const CITY_OLD=[[40.3665,49.8355,1700],[40.6828,46.3606,1100],[41.691,44.808,900],[41.012,28.97,2200],[41.005,39.72,700],[50.087,14.42,2200],[41.898,12.478,2500],[42.4245,18.771,400]];
// Üslub binanın real ölçüsündən (sahə, hündürlük) və bölgədən çıxır
function cityStyle(b,area){const r=hash2(b.mz,b.mx),r2=hash2(b.mx*1.7,b.mz*0.6),E=REG==='SVO';
  if(b.h>=70||b.h>=42&&r<0.55)return 1;
  if(b.h<16){if(area>2600)return r<0.72?5:7;if(area>900&&b.h<10)return r<0.6?5:r<0.8?7:3}
  for(const [la,lo,R] of CITY_OLD){const w=ll2w(la,lo);if(Math.hypot(b.mx-w.x,b.mz-w.z)<R&&b.h<32)return r<0.8?2:r<0.92?3:4}
  if(b.h<9.5&&area<340)return r<0.8?6:4;
  if(b.h>=26)return r<(E?0.6:0.42)?0:r<0.8?3:7;
  if(b.h>=13)return r<(E?0.45:0.3)?0:r<0.52?3:r<(REG==='AZ'?0.6:0.72)?4:r<0.86?2:7;
  return r<0.34?3:r<0.56?4:r<0.8?6:r2<0.5?2:7}
async function loadCities(){CITY.ready=true}
function cityReset(){envReset();CITY.cities.length=0;for(const D of CITY_DEFS){D.st=0;D.w=null}}   // bölgə dəyişəndə
async function loadCity(D){D.st=1;let C=null;const fr=FRN;
  try{const r=await fetch('assets/city/'+D.id+'.bin');if(!r.ok)throw new Error(r.status);const b=await r.arrayBuffer();if(fr!==FRN)return;C=parseCity(b)}catch(e){console.warn('Şəhər yüklənmədi',D.id,e);if(fr===FRN)D.st=-1;return}
  try{const r=await fetch('assets/city/'+D.id+'_roads.bin');if(!r.ok)throw new Error(r.status);const b=await r.arrayBuffer();if(fr!==FRN)return;parseRoads(b,C);bridgeFix(C)}catch(e){console.warn('Yollar yüklənmədi',D.id,e)}
  if(fr!==FRN)return;C.roadsReady=true;D.st=2;CITY.roadsReady=true}
function cityPrefetch(cam){for(const D of CITY_DEFS){if(D.st||D.reg!==REG)continue;const w=D.w||(D.w=ll2w(D.la,D.lo));if(Math.hypot(w.x-cam.x,w.z-cam.z)<CITY_LOAD_R)loadCity(D)}}
function parseRoads(buf,C){if(!C)return;
  const dv=new DataView(buf);let o=4;const cx=dv.getFloat64(o,true),cz=dv.getFloat64(o+8,true),n=dv.getUint32(o+16,true);o+=20;
  for(let i=0;i<n;i++){const cls=dv.getUint8(o),m=dv.getUint16(o+1,true);o+=3;const P=new Float64Array(m*3);let px=0,pz=0;
    for(let j=0;j<m;j++){if(j===0){px=dv.getInt32(o,true);pz=dv.getInt32(o+4,true);P[2]=dv.getInt16(o+8,true)/10;o+=10}else{px+=dv.getInt16(o,true);pz+=dv.getInt16(o+2,true);P[j*3+2]=dv.getInt16(o+4,true)/10;o+=6}
      P[j*3]=cx+px/10;P[j*3+1]=cz+pz/10}
    const k=m>>1,mx=P[k*3],mz=P[k*3+1],key=Math.floor(mx/CH)+','+Math.floor(mz/CH);let c=C.chunks.get(key);
    if(!c){c={k:key,x:(Math.floor(mx/CH)+0.5)*CH,z:(Math.floor(mz/CH)+0.5)*CH,big:[],small:[],mBig:null,mSmall:null,trees:[],mTree:null};C.chunks.set(key,c)}
    (c.roads||(c.roads=[])).push({cls,P,w:ROAD_W[cls]})}}
// Körpülər: su üzərindən keçən yol nöqtələri dənizin/çayın səviyyəsində deyil, sahillər arasında (yüngül qövslə) uzanır
function waterGrid(cx,cz,H){if(!WATER.ready)return null;const S=2000,k=S/(2*H),c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle=g.strokeStyle='#f00';let any=false;
  const X=x=>(x-cx+H)*k,Y=z=>(z-cz+H)*k,hit=b=>b[2]>=cx-H&&b[0]<=cx+H&&b[3]>=cz-H&&b[1]<=cz+H;
  for(const p of WATER.P){if(!hit(p.b))continue;any=true;g.beginPath();for(const P of p.R){g.moveTo(X(P[0]),Y(P[1]));for(let i=2;i<P.length;i+=2)g.lineTo(X(P[i]),Y(P[i+1]));g.closePath()}g.fill('evenodd')}
  if(!any)return null;const d=g.getImageData(0,0,S,S).data,m=new Uint8Array(S*S);for(let i=0;i<S*S;i++)m[i]=d[i*4]>140?1:0;return(x,z)=>{const i=Math.floor(X(x)),j=Math.floor(Y(z));return i>=0&&j>=0&&i<S&&j<S&&m[j*S+i]===1}}
function bridgeFix(C){const W=waterGrid(C.cx,C.cz,14000);if(!W)return;const N=new Map(),key=(x,z)=>Math.round(x)+','+Math.round(z),node=(x,z,e,w)=>{const k=key(x,z);let n=N.get(k);if(!n)N.set(k,n={e,w,a:[]});return n},wet=[];
  for(const c of C.chunks.values())for(const r of c.roads||[]){const P=r.P,m=P.length/3;let any=false;for(let j=0;j<m;j++)if(W(P[j*3],P[j*3+1])){any=true;break}if(!any)continue;wet.push(r);
    let p=null;for(let j=0;j<m;j++){const n=node(P[j*3],P[j*3+1],P[j*3+2],W(P[j*3],P[j*3+1]));if(p&&p!==n){const l=Math.max(1,Math.hypot(P[j*3]-P[j*3-3],P[j*3+1]-P[j*3-2]));p.a.push([n,l]);n.a.push([p,l])}p=n}}
  const U=[...N.values()].filter(n=>n.w&&n.a.length>1);if(!U.length)return;
  for(let it=0;it<400;it++){let mx=0;for(const n of U){let s=0,w=0,l=0;for(const [q,d] of n.a){s+=q.e/d;w+=1/d;l+=d}l/=n.a.length;const v=s/w+l*l*2.2e-5;mx=Math.max(mx,Math.abs(v-n.e));n.e=v}if(mx<0.02)break}
  for(const r of wet){const P=r.P,m=P.length/3;r.br=new Uint8Array(m);for(let j=0;j<m;j++){const n=N.get(key(P[j*3],P[j*3+1]));if(n&&n.w&&n.a.length>1&&n.e>P[j*3+2]+0.8){if(n.e>P[j*3+2]+2)r.br[j]=1;P[j*3+2]=n.e}}}}
// Yol səthi tam şeyderdədir: köhnəlmiş asfalt, təkər izləri, yamaqlar, sinfə görə zolaq cizgiləri, kəsişmədə zebra. aR = [eninə m, uzununa m, yarım en, sinif (səki: +30)], aE = kəsişməyə məsafə
function roadMat(){if(CITY.roadM)return CITY.roadM;
  const m=new THREE.MeshLambertMaterial({color:0xffffff,depthWrite:false,transparent:true});   // transparent: aeroportun ot örtüyündən sonra çəkilsinm.extensions={derivatives:true};
  m.onBeforeCompile=sh=>{envUniforms(sh);sh.vertexShader='attribute vec4 aR;attribute float aE;varying vec4 vR;varying float vE;varying vec2 vL;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=aR;vE=aE;vL=position.xz;').replace('#include <project_vertex>',ENV_PULL);
    sh.fragmentShader='uniform sampler2D tNoi;uniform float uDet;varying vec4 vR;varying float vE;varying vec2 vL;\nfloat rLn(float d,float w,float aa){return (1.0-smoothstep(w,w+aa,d))*min(1.0,w*2.0/aa);}\n'+sh.fragmentShader.replace('#include <map_fragment>',`{
      float a=abs(vR.x),hw=vR.z,cl=floor(vR.w+0.5),aa=fwidth(vR.x)+0.02,ay=fwidth(vR.y)+0.02;vec4 n1=texture2D(tNoi,vL/71.0),n2=uDet>0.5?texture2D(tNoi,vL/11.0):vec4(0.5);vec3 c;
      if(cl>25.0){c=vec3(0.30,0.285,0.26)*(0.72+0.38*n1.r+0.2*n2.g);float v=clamp(1.0-ay*1.5,0.0,1.0);c*=1.0-0.16*v*step(0.93,fract(vR.y/1.5));c=mix(c,vec3(0.42),rLn(abs(a-hw+0.12),0.13,aa)*0.5);}
      else{float mn=smoothstep(3.5,6.5,cl);c=mix(vec3(0.098,0.099,0.103),vec3(0.150,0.146,0.138),mn);
        c*=0.70+0.42*n1.r+0.26*n2.g;c*=1.0-0.12*smoothstep(0.56,0.72,texture2D(tNoi,vec2(vR.x*0.02+vL.y*0.004,vR.y*0.013)).g);
        float lw=cl<2.5?3.6:hw,tr=abs(fract(a/lw)-0.5)*lw;c*=1.0+0.13*(1.0-smoothstep(0.25,0.65,abs(tr-0.8)))*(1.0-mn*0.6);
        c=mix(c,vec3(0.30,0.265,0.21)*(0.7+0.5*n2.r),smoothstep(hw-mix(0.6,0.8,mn),hw+0.15,a+n2.g*0.6-0.3)*mix(0.45,0.6,mn));
        float mk=0.0,on=smoothstep(8.0,9.0,vE);
        if(cl<2.5){float k=floor(a/3.6+0.5);if(k*3.6<hw-1.5&&(k>0.5||cl>1.5))mk=rLn(abs(a-k*3.6),0.08,aa)*(k<0.5?1.0:step(fract(vR.y/12.0),0.36));mk=max(mk,rLn(abs(a-hw+0.55),0.09,aa));}
        else if(cl<5.5)mk=max(rLn(a,0.07,aa)*step(fract(vR.y/9.0),0.42),cl<4.5?rLn(abs(a-hw+0.35),0.06,aa):0.0);
        mk*=on;if(cl>1.5&&cl<5.5&&vE>3.6&&vE<7.0)mk=max(mk,smoothstep(0.5-aa,0.5+aa,abs(fract(vR.x)-0.5)*2.0)*step(a,hw-0.4)*clamp(1.2-aa*1.4,0.35,1.0)*0.9);
        c=mix(c,vec3(0.56,0.56,0.53),mk*(0.45+0.5*n2.g));}
      c*=1.0-gWx.x*0.38;c=mix(c,vec3(0.62,0.64,0.67),gWx.y*smoothstep(0.35,0.8,n1.r*0.6+n2.g*0.5+0.35*a/max(hw,0.1))*0.8);diffuseColor.rgb*=c;}`)};
  return CITY.roadM=m}
function roadNodes(R){const m=new Map();for(const r of R){const P=r.P,e=P.length-3;for(const i of [0,e]){const k=Math.round(P[i])+','+Math.round(P[i+1]);m.set(k,(m.get(k)||0)+1)}}return m}
function buildRoads(c){const R=c.roads;if(!R||!R.length)return null;
  const C=CITY.cities.find(C=>C.chunks.get(c.k)===c);let nd;if(C){if(!C.nodes){const all=[];for(const q of C.chunks.values())if(q.roads)all.push(...q.roads);C.nodes=roadNodes(all)}nd=C.nodes}else nd=roadNodes(R);
  const P=[],A=[],E=[],Iw=[],Ir=[],dk=[],hf=[];let v=0;const js=(x,z)=>nd.get(Math.round(x)+','+Math.round(z))!==2;
  const strip=(r,L,o0,o1,cls,out)=>{for(let j=0;j<L.length;j++){const q=L[j];for(const o of [o0,o1]){P.push(q[0]-q[3]*o-c.x,q[2],q[1]+q[4]*o-c.z);A.push(o,q[5],r.w/2,cls);E.push(q[6])}if(j)out.push(v-2,v-1,v,v-1,v+1,v);v+=2}};
  // kiçik yollar əvvəl, magistrallar sonra çəkilir (kəsişmədə böyük yol üstdə qalır)
  for(const r of [...R].sort((a,b)=>b.cls-a.cls)){const Q=r.P,m=Q.length/3;let len=0;const S=[0];for(let j=1;j<m;j++)S.push(len+=Math.hypot(Q[j*3]-Q[j*3-3],Q[j*3+1]-Q[j*3-2]));
    const a0=js(Q[0],Q[1]),a1=js(Q[m*3-3],Q[m*3-2]),cutS=[];if(len>24){if(a0)cutS.push(10);if(a1)cutS.push(len-10)}
    const L=[],ed=d=>Math.min(99,a0?d:99,a1?len-d:99);let ci=0;
    for(let j=0;j<m;j++){const x=Q[j*3],z=Q[j*3+1],a=Math.max(0,j-1),b=Math.min(m-1,j+1);let tx=Q[b*3]-Q[a*3],tz=Q[b*3+1]-Q[a*3+1];const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
      const y=Math.max(fixH(x,z,Q[j*3+2]),groundH(x,z))+0.6;
      while(j&&ci<cutS.length&&cutS[ci]<S[j]-0.5){const d=cutS[ci++];if(d<=S[j-1]+0.5)continue;const p=L[L.length-1],t=(d-p[5])/(S[j]-p[5]);if(t>0&&t<1)L.push([p[0]+(x-p[0])*t,p[1]+(z-p[1])*t,p[2]+(y-p[2])*t,p[3]+(tz-p[3])*t,p[4]+(tx-p[4])*t,d,ed(d)])}
      L.push([x,z,y,tz,tx,S[j],ed(S[j])]);
      if(r.br&&r.br[j]&&j&&r.cls<6){const X=Q[j*3-3],Z=Q[j*3-2],Y=Math.max(fixH(X,Z,Q[j*3-1]),groundH(X,Z))+0.6,hw=r.w/2+(r.cls>1?2:0.6);
        for(const o of [-hw,hw])dk.push(X-tz*o,Y+0.9,Z+tx*o,x-tz*o,y+0.9,z+tx*o,x-tz*o,y-1.6,z+tx*o,X-tz*o,Y+0.9,Z+tx*o,x-tz*o,y-1.6,z+tx*o,X-tz*o,Y-1.6,Z+tx*o);
        const gy=groundH(x,z);if(y-gy>4&&S[j]-(r.lp||-99)>38){r.lp=S[j];const w=r.w*0.34,q=[[-w,-1],[w,-1],[w,1],[-w,1]].map(([u,t])=>[x-tz*u+tx*t,z+tx*u+tz*t]);for(let k=0;k<4;k++){const e=q[k],f=q[(k+1)%4];dk.push(e[0],y-1.4,e[1],f[0],y-1.4,f[1],f[0],gy-6,f[1],e[0],y-1.4,e[1],f[0],gy-6,f[1],e[0],gy-6,e[1])}}}}
    r.lp=undefined;
    if(!c.env&&r.cls>1&&r.cls<6){strip(r,L,-r.w/2-2,-r.w/2+0.1,r.cls+30,Iw);strip(r,L,r.w/2-0.1,r.w/2+2,r.cls+30,Iw)}
    strip(r,L,-r.w/2,r.w/2,r.cls,Ir)}
  const g=new THREE.BufferGeometry(),nv=P.length/3,N=new Int8Array(nv*3);for(let i=0;i<nv;i++)N[i*3+1]=127;
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aR',new THREE.Float32BufferAttribute(A,4));g.setAttribute('aE',new THREE.Float32BufferAttribute(E,1));g.setAttribute('normal',new THREE.BufferAttribute(N,3,true));
  g.setIndex(Iw.concat(Ir));g.computeBoundingSphere();
  const mesh=new THREE.Mesh(g,roadMat());mesh.renderOrder=1;mesh.receiveShadow=true;
  // Küçə işıqları (əsas yollarda, hər 40 m)
  const onOther=(x,z,own)=>{for(const r of R){if(r===own)continue;const P=r.P,hw=r.w/2+0.8;for(let j=3;j<P.length;j+=3){const ax=P[j-3],az=P[j-2],ex=P[j]-ax,ez=P[j+1]-az;
      if(Math.abs(x-ax)>Math.abs(ex)+hw+30&&Math.abs(x-P[j])>hw+30)continue;const l2=ex*ex+ez*ez||1,t=Math.max(0,Math.min(1,((x-ax)*ex+(z-az)*ez)/l2)),dx=x-ax-ex*t,dz=z-az-ez*t;if(dx*dx+dz*dz<hw*hw)return true}}return false};
  const lamps=[];let lampN=0;for(const r of R){if(r.cls>4)continue;const m=r.P.length/3;let acc=0;
    for(let j=1;j<m;j++){const ax=r.P[j*3-3],az=r.P[j*3-2],bx=r.P[j*3],bz=r.P[j*3+1],l=Math.hypot(bx-ax,bz-az);
      for(let d=40-acc%40;d<l;d+=40){const t=d/l,x=ax+(bx-ax)*t,z=az+(bz-az)*t,nx=-(bz-az)/l,nz=(bx-ax)/l,s=((++lampN)&1)?1:-1;
        const lx=x+nx*(r.w/2+1)*s,lz=z+nz*(r.w/2+1)*s;if(onOther(lx,lz,r))continue;
        lamps.push(lx,fixH(x,z,r.P[j*3+2]),lz,Math.atan2(-nx*s,-nz*s))}acc+=l}}
  const grp=new THREE.Group();grp.position.set(c.x,0,c.z);grp.add(mesh);
  if(dk.length){for(let i=0;i<dk.length;i+=3){dk[i]-=c.x;dk[i+2]-=c.z}const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.Float32BufferAttribute(dk,3));dg.computeVertexNormals();if(!CITY.deckM)CITY.deckM=new THREE.MeshLambertMaterial({color:0x8b8a85,side:THREE.DoubleSide});grp.add(new THREE.Mesh(dg,CITY.deckM))}
  if(lamps.length){if(!CITY.lampG){const pg=new THREE.CylinderGeometry(0.09,0.14,9,6);pg.translate(0,4.5,0);const ag=new THREE.BoxGeometry(0.18,0.18,2.2);ag.translate(0,8.9,1.0);const hg=new THREE.BoxGeometry(0.5,0.18,0.9);hg.translate(0,8.85,2.0);
      CITY.lampG=[pg,ag,hg];const night=lampK()>.1;CITY.lampM=[new THREE.MeshLambertMaterial({color:0x5d6267}),new THREE.MeshBasicMaterial({color:night?0xffd27a:0xe8e4d8})]}
    const n=lamps.length/4,mt=new THREE.Matrix4();
    [[CITY.lampG[0],CITY.lampM[0]],[CITY.lampG[1],CITY.lampM[0]],[CITY.lampG[2],CITY.lampM[1]]].forEach(([geo,mat])=>{const im=new THREE.InstancedMesh(geo,mat,n);
      for(let i=0;i<n;i++){mt.makeRotationY(lamps[i*4+3]);mt.setPosition(lamps[i*4]-c.x,lamps[i*4+1],lamps[i*4+2]-c.z);im.setMatrixAt(i,mt)}im.frustumCulled=false;im.renderOrder=2;grp.add(im)});
    if(lampK()>.3){const gp=[];for(let i=0;i<n;i++){const a=lamps[i*4+3];gp.push(lamps[i*4]-c.x+Math.sin(a)*2,lamps[i*4+1]+8.7,lamps[i*4+2]-c.z+Math.cos(a)*2)}grp.add(glowPts(gp,0xffb85c,4))}}
  grp.matrixAutoUpdate=false;grp.updateMatrix();scene.add(grp);return grp}
// ---- Hərəkət edən avtomobillər (kamera yaxınlığında, yollar boyunca) ----
function carGeo(){if(CITY.carG)return CITY.carG;
  const merge=(list)=>{const P=[],N=[];list.forEach(([w,h,d,x,y,z])=>{const g=new THREE.BoxGeometry(w,h,d).toNonIndexed();g.translate(x,y,z);P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array)});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g};
  // Yan profil [z,y] üzrə prizma: kapot, maili şüşələr, baqaj; yuxarıya daralır (ön tərəf −z)
  const prism=(pr,w0,w1)=>{const ys=pr.map(q=>q[1]),y0=Math.min(...ys),y1=Math.max(...ys),wd=y=>w0+(w1-w0)*(y-y0)/(y1-y0),P=[],n=pr.length;for(let i=0;i<n;i++){const a=pr[i],b=pr[(i+1)%n],A=wd(a[1]),B=wd(b[1]);P.push(-A,a[1],a[0],B,b[1],b[0],A,a[1],a[0],-A,a[1],a[0],-B,b[1],b[0],B,b[1],b[0]);
      if(i>0&&i<n-1){const c=pr[0],C=wd(c[1]);P.push(C,c[1],c[0],A,a[1],a[0],B,b[1],b[0],-C,c[1],c[0],-B,b[1],b[0],-A,a[1],a[0])}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return g};
  const join=gs=>{const P=[],N=[];gs.forEach(g=>{g=g.index?g.toNonIndexed():g;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g};
  const wh=[];for(const x of [-0.78,0.78])for(const z of [-1.38,1.36]){const w=new THREE.CylinderGeometry(0.32,0.32,0.2,8);w.rotateZ(Math.PI/2);w.translate(x,0.32,z);wh.push(w)}
  CITY.carG=[join([prism([[-2.18,0.3],[-2.2,0.6],[-2.0,0.76],[-1.0,0.9],[1.7,0.94],[2.12,0.88],[2.2,0.6],[2.16,0.3]],0.9,0.82),prism([[-0.3,1.4],[-0.05,1.47],[0.8,1.47],[1.0,1.42]],0.68,0.62)]),
    prism([[-1.1,0.88],[-0.3,1.41],[1.0,1.43],[1.75,0.92]],0.8,0.66),join(wh)];
  return CITY.carG}
const CAR_COL=[0xc9cbcb,0x15171a,0x7d8286,0x5e1a1c,0x22344f,0x24262a,0x8f8672,0xb4b7b9,0xc2c2be,0x4b4f53,0x9a9ea1,0x33383d];
const CF_TMP={mt:new THREE.Matrix4(),q:new THREE.Quaternion(),ax:new THREE.Vector3(0,1,0),p:new THREE.Vector3(),one:new THREE.Vector3(1,1,1)};
function cityFrame(dt,cam){
  if(!CITY.ready||!scene)return;
  if(!CITY.car||CITY.car.mesh[0].parent!==scene){const G=carGeo(),n=320;
    const body=new THREE.InstancedMesh(G[0],new THREE.MeshPhongMaterial({color:0xffffff,shininess:80,specular:0x666666}),n),cab=new THREE.InstancedMesh(G[1],new THREE.MeshPhongMaterial({color:0x1c2228,shininess:120,specular:0x999999}),n),wh=new THREE.InstancedMesh(G[2],new THREE.MeshLambertMaterial({color:0x111111}),n);
    const col=new THREE.Color();for(let i=0;i<n;i++){col.setHex(CAR_COL[i%CAR_COL.length]);body.setColorAt(i,col)}
    [body,cab,wh].forEach(m=>{m.count=0;m.frustumCulled=false;m.renderOrder=2;scene.add(m)});CITY.car={mesh:[body,cab,wh],list:[],t:0,lg:null};if(lampK()>.3){const a=[];for(let i=0;i<n;i++)a.push([0,0,0,...LC.W,0,0,1,.85,0,0,0],[0,0,0,...LC.r,0,0,1,.55,0,0,0]);scene.add(CITY.car.lg=lampField(a))}}
  const K=CITY.car,gh=cam.y-fixH(cam.x,cam.z,0);
  K.t-=dt;if(K.t<=0){K.t=0.8;
    K.list=K.list.filter(o=>Math.hypot(o.x-cam.x,o.z-cam.z)<2600);
    if(gh<1800){const pool=[];for(const C of CITY.cities)for(const c of C.chunks.values())if(c.mRoad&&c.roads&&Math.hypot(c.x-cam.x,c.z-cam.z)<2200)for(const r of c.roads)if(r.cls<=6)pool.push(r);
      for(let k=0;k<40&&K.list.length<320&&pool.length;k++){const r=pool[Math.floor(Math.random()*pool.length)],m=r.P.length/3;if(m<2)continue;
        const seg=Math.floor(Math.random()*(m-1)),dir=Math.random()<0.5?1:-1;K.list.push({r,seg,t:Math.random(),dir,spd:[24,20,14,12,11,8,7][r.cls]*(0.75+Math.random()*0.4),x:r.P[seg*3],z:r.P[seg*3+1]})}}}
  const {mt,q,ax,p,one}=CF_TMP;let n=0;
  for(const o of K.list){const r=o.r,P=r.P,m=P.length/3;
    let a=o.seg,b=a+1,l=Math.hypot(P[b*3]-P[a*3],P[b*3+1]-P[a*3+1])||1;o.t+=o.dir*o.spd*dt/l;
    while(o.t>1){o.t-=1;o.seg++;if(o.seg>=m-1){o.seg=m-2;o.t=1;o.dir=-1;break}}
    while(o.t<0){o.t+=1;o.seg--;if(o.seg<0){o.seg=0;o.t=0;o.dir=1;break}}
    a=o.seg;b=a+1;const dx=P[b*3]-P[a*3],dz=P[b*3+1]-P[a*3+1];l=Math.hypot(dx,dz)||1;
    const lane=r.w*0.25*o.dir,x=P[a*3]+dx*o.t+(-dz/l)*lane,z=P[a*3+1]+dz*o.t+(dx/l)*lane,e=P[a*3+2]+(P[b*3+2]-P[a*3+2])*o.t;o.x=x;o.z=z;
    p.set(x,Math.max(fixH(x,z,e),groundH(x,z))+0.6,z);q.setFromAxisAngle(ax,Math.atan2(-dx*o.dir,-dz*o.dir));   // maşının qabağı −z
    if(K.lg){const f=o.dir/l,ux=dx*f,uz=dz*f,L=K.lg.geometry.attributes,i=n*2;L.position.setXYZ(i,x+ux*2.3,p.y+.7,z+uz*2.3);L.dir.setXYZ(i,ux*.62,0,uz*.62);L.position.setXYZ(i+1,x-ux*2.3,p.y+.75,z-uz*2.3);L.dir.setXYZ(i+1,-ux*.6,0,-uz*.6)}
    mt.compose(p,q,one);
    K.mesh.forEach(mm=>mm.setMatrixAt(n,mt));n++}
  if(K.lg){const g=K.lg.geometry;g.setDrawRange(0,n*2);g.attributes.position.needsUpdate=g.attributes.dir.needsUpdate=true}
  K.mesh.forEach(mm=>{mm.count=n;mm.instanceMatrix.needsUpdate=true;if(mm.instanceColor)mm.instanceColor.needsUpdate=true})}

function parseCity(buf){
  const dv=new DataView(buf);let o=4;const cx=dv.getFloat64(o,true),cz=dv.getFloat64(o+8,true),nb=dv.getUint32(o+16,true),nt=dv.getUint32(o+20,true);o+=24;
  const C={cx,cz,chunks:new Map(),trees:[]};
  const chunk=(x,z)=>{const k=Math.floor(x/CH)+','+Math.floor(z/CH);let c=C.chunks.get(k);
    if(!c){c={k,x:(Math.floor(x/CH)+0.5)*CH,z:(Math.floor(z/CH)+0.5)*CH,big:[],small:[],mBig:null,mSmall:null,trees:[],mTree:null};C.chunks.set(k,c)}return c};
  for(let i=0;i<nb;i++){const n=dv.getUint8(o),cb=dv.getUint8(o+1),h=dv.getUint16(o+2,true)/10,base=dv.getInt16(o+4,true)/10;o+=6;
    const pts=new Float64Array(n*2);let px=dv.getInt32(o,true),pz=dv.getInt32(o+4,true);o+=8;pts[0]=cx+px/10;pts[1]=cz+pz/10;
    for(let j=1;j<n;j++){px+=dv.getInt16(o,true);pz+=dv.getInt16(o+2,true);o+=4;pts[j*2]=cx+px/10;pts[j*2+1]=cz+pz/10}
    let mx=0,mz=0;for(let j=0;j<n;j++){mx+=pts[j*2];mz+=pts[j*2+1]}mx/=n;mz/=n;
    const b={pts,h,base,col:cb&15,mx,mz};const c=chunk(mx,mz);(cb>>4?c.big:c.small).push(b)}
  for(let i=0;i<nt;i++){const x=cx+dv.getInt32(o,true)/10,z=cz+dv.getInt32(o+4,true)/10,e=dv.getInt16(o+8,true)/10;o+=10;chunk(x,z).trees.push(x,z,e)}
  C.id=null;CITY.cities.push(C);return C}
// Bir çankın binalarından iki meş (divar + dam) qurur; koordinatlar çank mərkəzinə nisbətən
// Aeroport planındakı binanın üstünə düşən OSM binası çəkilmir (iki fasad üst-üstə düşməsin)
function apFree(list,c){const K=CITY.apB&&CITY.apB.s===scene?CITY.apB:(CITY.apB={s:scene,L:[DEP.ap,ARR.ap].filter(a=>a&&!a.virt&&a.layout&&a.layout.buildings).map(a=>({a,P:a.layout.buildings.map(b=>b.poly.map(W2))}))});
  const N=K.L.filter(q=>Math.hypot(q.a.cx-c.x,q.a.cz-c.z)<9000);if(!N.length)return list;
  const ins=(P,x,z)=>{let q=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i].z>z)!==(P[j].z>z)&&x<(P[j].x-P[i].x)*(z-P[i].z)/(P[j].z-P[i].z)+P[i].x)q=!q;return q};
  return list.filter(b=>{for(const q of N)for(const P of q.P){if(Math.abs(P[0].x-b.mx)>900||Math.abs(P[0].z-b.mz)>900)continue;if(ins(P,b.mx,b.mz))return false;let k=0;const n=b.pts.length/2;for(let i=0;i<n;i++)if(ins(P,b.pts[i*2]*.9+b.mx*.1,b.pts[i*2+1]*.9+b.mz*.1))k++;if(k*2>=n)return false}return true})}
function buildBlds(list,c){list=apFree(list,c);
  if(!list.length)return null;const M=cityMats();
  let nq=0;for(const b of list)nq+=b.pts.length/2;
  const N=new Int8Array(nq*4*3),P=new Float32Array(nq*4*3),U=new Float32Array(nq*4*2),Cc=new Uint8Array(nq*4*3),Sy=new Uint8Array(nq*4),I=new Uint32Array(nq*6);
  const RP=[],RN=[],RC=[],RU=[],RK=[];
  let v=0,ii=0;const ox=c.x,oz=c.z,tmp=new THREE.Color(),va=new THREE.Vector3(),vb=new THREE.Vector3(),vn=new THREE.Vector3();
  // Dam üçbucağı: istənilən istiqamətə (want) baxan normal ilə
  const tri=(a,b2,cc,col,want,kd)=>{kd=kd||0;va.set(b2[0]-a[0],b2[1]-a[1],b2[2]-a[2]);vb.set(cc[0]-a[0],cc[1]-a[1],cc[2]-a[2]);vn.crossVectors(va,vb).normalize();
    if(want&&vn.x*want[0]+vn.y*want[1]+vn.z*want[2]<0){const t=b2;b2=cc;cc=t;vn.negate()}
    const hn=Math.hypot(vn.x,vn.z),sl=kd>0&&kd<3&&hn>0.05;   // maili dam: u — karniz boyunca, v — yamac boyunca (kirəmit sıraları düz olsun)
    for(const q of [a,b2,cc]){RP.push(q[0],q[1],q[2]);RN.push(vn.x*127,vn.y*127,vn.z*127);RC.push(col[0],col[1],col[2]);RK.push(kd);if(sl)RU.push((q[0]*vn.z-q[2]*vn.x)/hn,(q[1]-y1r)/hn);else RU.push(q[0],q[2])}};let y1r=0;
  const roofBox=(x,z,y,w,d,h,col)=>{const X=[x-w/2,x+w/2],Z=[z-d/2,z+d/2],Y=[y,y+h];const pt=(i,j,k)=>[X[i],Y[j],Z[k]];
    const f=(a,b2,cc,dd,n)=>{tri(a,b2,cc,col,n,4);tri(a,cc,dd,col,n,4)};
    f(pt(0,1,0),pt(1,1,0),pt(1,1,1),pt(0,1,1),[0,1,0]);f(pt(0,0,0),pt(1,0,0),pt(1,1,0),pt(0,1,0),[0,0,-1]);f(pt(0,0,1),pt(1,0,1),pt(1,1,1),pt(0,1,1),[0,0,1]);
    f(pt(0,0,0),pt(0,0,1),pt(0,1,1),pt(0,1,0),[-1,0,0]);f(pt(1,0,0),pt(1,0,1),pt(1,1,1),pt(1,1,0),[1,0,0])};
  for(const b of list){const n=b.pts.length/2,g=fixH(b.mx,b.mz,b.base),y0=g-2.5,y1=g+b.h;
    let area=0,mxL=0;for(let j=0;j<n;j++){const k=(j+1)%n;area+=(b.pts[j*2]-b.mx)*(b.pts[k*2+1]-b.mz)-(b.pts[k*2]-b.mx)*(b.pts[j*2+1]-b.mz);mxL=Math.max(mxL,Math.hypot(b.pts[k*2]-b.pts[j*2],b.pts[k*2+1]-b.pts[j*2+1]))}const sgn=area<0?1:-1;area=Math.abs(area)/2;
    const r=hash2(b.mx,b.mz),r2=hash2(b.mz*0.37,b.mx*0.91),r3=hash2(b.mx*2.3,b.mz*1.1),stl=cityStyle(b,area),nst=Math.min(14,Math.floor(r*15)),
      wc=tmp.copy(stl===4?palC(BRK,r2):stl===5?palC(IND,r2):stl===1?palC(['#d5d9db','#c3ccd1','#dcd9d0'],r2):palC(PAL[REG]||PAL.PRG,r2)).multiplyScalar(1.2+r3*0.3);{const g=wc.r*0.3+wc.g*0.55+wc.b*0.15;wc.r+=(g-wc.r)*0.22;wc.g+=(g-wc.g)*0.22;wc.b+=(g-wc.b)*0.22}
    const R=Math.min(255,wc.r*255),G=Math.min(255,wc.g*255),Bb=Math.min(255,wc.b*255);
    const convex=(()=>{if(n<4||n>8)return false;for(let j=0;j<n;j++){const a=j*2,e=(j+1)%n*2,f=(j+2)%n*2;if(((b.pts[e]-b.pts[a])*(b.pts[f+1]-b.pts[e+1])-(b.pts[e+1]-b.pts[a+1])*(b.pts[f]-b.pts[e]))*sgn>0.5)return false}return true})();
    const pr=REG==='AZ'?(b.mx<-60000||floraAt(b.mx,b.mz)===FLORA.AZF?0.8:PITCH.AZ):PITCH[REG]||0.5,pitched=convex&&area<(REG==='AZ'?420:900)&&b.h<(REG==='AZ'||REG==='SVO'?11:24)&&stl!==1&&stl!==5&&stl!==7&&(r3<pr||b.col===4),
      parap=!pitched&&b.h>6.5&&stl!==5?0.8:0;
    let per=0;const vs=(y1-y0)/3.2,v0=-2.5/3.2;y1r=y1;
    for(let j=0;j<n;j++){const k=(j+1)%n;let ax=b.pts[j*2]-ox,az=b.pts[j*2+1]-oz,bx2=b.pts[k*2]-ox,bz=b.pts[k*2+1]-oz;
      const ex=bx2-ax,ez=bz-az,len=Math.hypot(ex,ez);if(len<0.3)continue;
      const sw=sgn<0;   // künc sırasına görə: girintili binalarda da divar həmişə çölə baxır
      const sty=stl*16+((stl===0||stl===4||stl===6||stl===3)&&len<mxL*0.62&&hash2(b.mx+j,b.mz)<0.3?15:nst);   // qısa yan divarlar çox vaxt pəncərəsizdir
      // fasad eni tam pəncərə sayına yuvarlaqlaşdırılır (künclərdə yarımçıq pəncərə olmasın)
      const bays=Math.max(1,Math.round(len/3.4)),u0=per,u1=per+bays;per+=bays;
      const A=sw?[bx2,bz,u1]:[ax,az,u0],B=sw?[ax,az,u0]:[bx2,bz,u1];
      const q=[[A[0],y0,A[1],A[2],v0],[B[0],y0,B[1],B[2],v0],[B[0],y1,B[1],B[2],v0+vs],[A[0],y1,A[1],A[2],v0+vs]];
      const nx=(sw?ez:-ez)/len*127,nz=(sw?-ex:ex)/len*127;
      for(let t=0;t<4;t++){N[(v+t)*3]=nx;N[(v+t)*3+2]=nz;P.set([q[t][0],q[t][1],q[t][2]],(v+t)*3);U.set([q[t][3],q[t][4]],(v+t)*2);Cc[(v+t)*3]=R;Cc[(v+t)*3+1]=G;Cc[(v+t)*3+2]=Bb;Sy[v+t]=sty}
      I.set([v,v+1,v+2,v,v+2,v+3],ii);v+=4;ii+=6}
    // Dam
    const kd=pitched?(REG==='AZ'||REG==='SVO'?(b.col===4||r2<0.35?1:2):(r2<0.9?1:2)):(stl===5?2:0),rc=tmp.copy(kd===1?palC(TILEC,r2*7%1):kd===2?palC(METC,r2*5%1):palC(FLATC,r2)).multiplyScalar(kd===1?0.62+r*0.3:kd===2?0.8+r*0.3:0.8+r*0.4),col=[Math.min(255,rc.r*255),Math.min(255,rc.g*255),Math.min(255,rc.b*255)],lx=b.mx-ox,lz=b.mz-oz;
    const L=i=>[b.pts[i*2]-ox,y1,b.pts[i*2+1]-oz],yr=y1-parap;
    if(parap){const pc=[R*0.62,G*0.62,Bb*0.62];for(let j=0;j<n;j++){const a=L(j),e=L((j+1)%n),ex=e[0]-a[0],ez=e[2]-a[2];if(ex*ex+ez*ez<4)continue;const w=[ez*sgn,0,-ex*sgn],a0=[a[0],yr,a[2]],e0=[e[0],yr,e[2]];tri(a,e,e0,pc,w,3);tri(a,e0,a0,pc,w,3)}}   // parapetin iç üzü
    if(pitched&&(n>4||r2>0.62)){   // çoxyamaclı (hip) dam: hər kənardan zirvəyə
      const rh=Math.min(4.2,Math.sqrt(area)*0.24),ap=[lx,y1+rh,lz];for(let j=0;j<n;j++)tri(L(j),L((j+1)%n),ap,col,[0,1,0],kd);if(r<0.45&&b.h<14)roofBox(lx+1.4,lz+0.8,y1+rh*0.35,0.7,0.7,rh*0.75+0.7,[128,96,82])}
    else if(pitched){
      // maili (ikiyamaclı) dam: tirə uzun tərəf boyunca
      let p=[L(0),L(1),L(2),L(3)];const d01=Math.hypot(p[1][0]-p[0][0],p[1][2]-p[0][2]),d12=Math.hypot(p[2][0]-p[1][0],p[2][2]-p[1][2]);if(d12>d01)p=[p[1],p[2],p[3],p[0]];
      const sh=Math.min(d01,d12),rh=Math.min(3,sh*0.38),mid=(a2,b3)=>[(a2[0]+b3[0])/2,y1+rh,(a2[2]+b3[2])/2],m30=mid(p[3],p[0]),m12=mid(p[1],p[2]);
      const out=q2=>[q2[0]-lx,0,q2[2]-lz];
      tri(p[0],p[1],m12,col,[0,1,0],kd);tri(p[0],m12,m30,col,[0,1,0],kd);tri(p[2],p[3],m30,col,[0,1,0],kd);tri(p[2],m30,m12,col,[0,1,0],kd);
      const wcol=[R,G,Bb];tri(p[1],p[2],m12,wcol,out(m12),3);tri(p[3],p[0],m30,wcol,out(m30),3)}
    else{
      const cont=[];for(let j=0;j<n;j++)cont.push(new THREE.Vector2(b.pts[j*2]-ox,b.pts[j*2+1]-oz));
      for(const t of THREE.ShapeUtils.triangulateShape(cont,[]))tri([cont[t[0]].x,yr,cont[t[0]].y],[cont[t[1]].x,yr,cont[t[1]].y],[cont[t[2]].x,yr,cont[t[2]].y],col,[0,1,0],kd);
      // damüstü: pilləkən qutusu, kondisionerlər, su çəni
      if(area>200&&b.h>6&&stl!==5){const rr=Math.sqrt(area)*0.18,q=78+r*46,gc=[q,q,q*0.97];if(b.h>11)roofBox(lx,lz,yr,3.2,4.2,2.8,gc);
        const k2=Math.min(5,Math.floor(area/250));for(let m=0;m<k2;m++){const a3=hash2(m*7.1+b.mx,b.mz)*6.28,dd=rr*(0.6+hash2(b.mz,m)*0.8);roofBox(lx+Math.cos(a3)*dd,lz+Math.sin(a3)*dd,yr,1.4,1.1,1.1,[140,141,138])}
        if(r>0.6)roofBox(lx-rr*0.7,lz+rr*0.5,yr,2.2,2.2,2.4,[118,112,104]);if(b.h>55)roofBox(lx,lz,yr+2.8,0.35,0.35,9,[120,120,120])}
      else if(stl===5&&area>900){const e0=L(0),e1=L(1),l=Math.hypot(e1[0]-e0[0],e1[2]-e0[2])||1,ux=(e1[0]-e0[0])/l,uz=(e1[2]-e0[2])/l,k2=Math.min(6,Math.floor(l/16));   // işıq fənərləri / havalandırma
        for(let m=0;m<k2;m++){const t=(m+0.5)/k2-0.5;roofBox(lx+ux*t*l*0.7,lz+uz*t*l*0.7,yr,2.4,2.4,0.9,m%2?[150,156,158]:[92,94,95])}}}
  }
  const gw=new THREE.BufferGeometry();gw.setAttribute('position',new THREE.BufferAttribute(P.subarray(0,v*3),3));gw.setAttribute('uv',new THREE.BufferAttribute(U.subarray(0,v*2),2));
  gw.setAttribute('color',new THREE.BufferAttribute(Cc.subarray(0,v*3),3,true));gw.setAttribute('normal',new THREE.BufferAttribute(N.subarray(0,v*3),3,true));gw.setAttribute('sty',new THREE.BufferAttribute(Sy.subarray(0,v),1));
  gw.setIndex(new THREE.BufferAttribute(I.subarray(0,ii),1));gw.computeBoundingSphere();
  const gr=new THREE.BufferGeometry();gr.setAttribute('position',new THREE.Float32BufferAttribute(RP,3));gr.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(RC),3,true));
  gr.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(RN),3,true));gr.setAttribute('uv',new THREE.Float32BufferAttribute(RU,2));gr.setAttribute('rk',new THREE.BufferAttribute(new Uint8Array(RK),1));gr.computeBoundingSphere();
  const grp=new THREE.Group();grp.position.set(ox,0,oz);const mw=new THREE.Mesh(gw,M.wall),mr=new THREE.Mesh(gr,M.roof);mw.castShadow=mr.castShadow=false;grp.add(mw,mr);grp.matrixAutoUpdate=false;grp.updateMatrix();scene.add(grp);return grp}
// ---- Ağaclar: park/meşə nöqtələri (OSM) + küçə ağacları. Növlər, detallı yaxın nüsxə və LOD js/env.js-dədir ----
const ST_TREE={AZ:.42,IST:.38,TZX:.35,SVO:.7,TIV:.35,PRG:.6,FCO:.6};   // küçə boyu ağac ehtimalı
function buildTrees(c){const n=c.trees.length/3,dens=GFXQ?GFXQ.treeDens:1,ok=occMask(c.x-CH/2-30,c.z-CH/2-30,CH+60,false),F=floraAt(c.x,c.z),A=[];
  for(let i=0;i<n;i++){const x=c.trees[i*3],z=c.trees[i*3+1];if(hash2(x*0.7,z*1.3)>dens||!ok(x,z)||!gxTreeOk(x,z)||hash2(z,x)<0.9&&bareAt(x,z))continue;const r=hash2(x,z);A.push([hash2(z*0.9,x*1.9),x,z,c.trees[i*3+2],specAt(F,hash2(Math.floor(x/60),Math.floor(z/60))*0.45+hash2(z*1.7,x*0.3)*0.55),r,hash2(x*2.1,z)])}
  const pst=(ST_TREE[REG]||.4)*Math.min(1,dens*1.2),main=F.filter(f=>f[0]!==7&&f[0]!==4);
  for(const r of c.roads||[]){if(r.cls<2||r.cls>5)continue;const P=r.P,m=P.length/3,one=main[Math.floor(hash2(P[0],P[1])*main.length)][0];if(hash2(P[1],P[0])>0.75)continue;let acc=6;
    for(let j=1;j<m;j++){if(r.br&&r.br[j]){acc=0;continue}const ax=P[j*3-3],az=P[j*3-2],dx=P[j*3]-ax,dz=P[j*3+1]-az,l=Math.hypot(dx,dz)||1;for(let d=13-acc%13;d<l;d+=13)for(const s of [-1,1]){const h=hash2(ax+d*s,az+d);if(h>pst)continue;const o=r.w/2+4+h*2,q=d+(h*50%1-.5)*5,x=ax+dx/l*q-dz/l*o*s,z=az+dz/l*q+dx/l*o*s;
        if(ok(x,z)&&gxTreeOk(x,z))A.push([hash2(z,x*1.9),x,z,P[j*3-1],one,0.25+hash2(x,z)*0.4,hash2(x*2.1,z)])}acc+=l}}
  if(!A.length)return null;A.sort((a,b)=>a[0]-b[0]);const T=new Float32Array(A.length*TSZ);A.forEach((a,i)=>treePut(T,i,a[1],Math.max(fixH(a[1],a[2],a[3]),groundH(a[1],a[2])),a[2],a[4],a[5],a[6]));
  return treeSet(T,A.length,c.x,c.z,CH*0.75,FAR_TREE)}
// Hər kadr: kameraya yaxın çankları qur/göstər, uzaqları gizlət və ya sil. Bir kadrda ən çox bir ağır iş.
// Relyef plitələri dəqiqləşdikcə yer səviyyəsi dəyişir: yol/kölgə/ağac köhnə səviyyədə qalıbsa yenidən qurulur (yol havada asılı qalmasın)
function gndSmp(c){if(!c.gp){const q=[];if(c.roads&&c.roads.length)for(let i=0;i<8;i++){const P=c.roads[Math.floor(i*c.roads.length/8)].P,j=Math.floor(P.length/6)*3;q.push(P[j],P[j+1])}else for(const [a,b] of [[0,0],[.3,.3],[-.3,.3],[.3,-.3],[-.3,-.3]])q.push(c.x+a*CH,c.z+b*CH);c.gp=q}const o=[];for(let i=0;i<c.gp.length;i+=2)o.push(groundH(c.gp[i],c.gp[i+1]));return o}
function gndOld(c,g){if(!g)return false;const n=gndSmp(c);for(let i=0;i<n.length;i++)if(Math.abs(n[i]-g[i])>0.8)return true;return false}
function roadFree(m){scene.remove(m);m.traverse(o=>o.geometry&&!o.isInstancedMesh&&o.geometry.dispose())}
function cityUpdate(cam){
  if(!CITY.ready||!scene)return;envTick(cam);const now=performance.now();if(now-CITY.t<120)return;CITY.t=now;cityPrefetch(cam);
  const chk=now-(CITY.tg||0)>500;if(chk)CITY.tg=now;
  let best=null,bd=1e18;const want=(d,fn)=>{if(d<bd){bd=d;best=fn}};
  for(const C of CITY.cities)for(const c of C.chunks.values()){
    const d=Math.hypot(c.x-cam.x,c.z-cam.z,Math.max(0,cam.y-300)*0.6);
    if(c.mBig&&c.mBig.parent!==scene)c.mBig=null;
    if(c.mSmall&&c.mSmall.parent!==scene)c.mSmall=null;
    if(c.mTree&&c.mTree.parent!==scene)c.mTree=null;
    if(c.mRoad&&c.mRoad.parent!==scene)c.mRoad=null;
    if(d<FAR_BIG){if(!c.mBig&&c.big.length)want(d,()=>c.mBig=buildBlds(c.big,c));if(c.mBig)c.mBig.visible=true}else if(c.mBig)c.mBig.visible=false;
    if(d<FAR_SMALL){if(!c.mSmall&&c.small.length)want(d,()=>c.mSmall=buildBlds(c.small,c));if(c.mSmall)c.mSmall.visible=true}
    else if(c.mSmall&&d>FAR_SMALL*1.4){scene.remove(c.mSmall);c.mSmall.traverse(o=>o.geometry&&o.geometry.dispose());c.mSmall=null}else if(c.mSmall)c.mSmall.visible=false;
    if(d<FAR_ROAD){if(!c.mRoad&&c.roads)want(d-200,()=>{c.gR=gndSmp(c);c.mRoad=buildRoads(c)});else if(chk&&c.mRoad&&gndOld(c,c.gR))want(d+100,()=>{const m=c.mRoad;c.gR=gndSmp(c);c.mRoad=buildRoads(c);roadFree(m)});if(c.mRoad)c.mRoad.visible=true}
    else if(c.mRoad&&d>FAR_ROAD*1.5){scene.remove(c.mRoad);c.mRoad.traverse(o=>o.geometry&&!o.isInstancedMesh&&o.geometry.dispose());c.mRoad=null}else if(c.mRoad)c.mRoad.visible=false;
    if(d<FAR_TREE){if(!c.mTree&&!c.noT&&(c.trees.length||c.roads)&&C.roadsReady&&cityRdy(c.x,c.z))want(d+300,()=>{c.gT=gndSmp(c);c.mTree=buildTrees(c);c.noT=!c.mTree;c.tv=vegRdy(c.x,c.z)});else if(chk&&c.mTree&&gndOld(c,c.gT))want(d+500,()=>{const m=c.mTree;c.gT=gndSmp(c);c.mTree=buildTrees(c);treeDrop(m)});else if(c.mTree&&!c.tv&&vegRdy(c.x,c.z)){treeDrop(c.mTree);c.mTree=null}}else if(c.mTree&&d>FAR_TREE*2){treeDrop(c.mTree);c.mTree=null}
    const FS=gq('shd',1)*3600;if(c.mSh&&c.mSh.parent!==scene)c.mSh=null;if(d<FS){if(!c.mSh&&!c.noS&&(c.mBig||!c.big.length)&&(c.mSmall||!c.small.length))want(d+400,()=>{c.gS=gndSmp(c);c.mSh=buildShadows([c.big,c.small],c);c.noS=!c.mSh});else if(chk&&c.mSh&&gndOld(c,c.gS))want(d+600,()=>{const m=c.mSh;c.gS=gndSmp(c);c.mSh=buildShadows([c.big,c.small],c);scene.remove(m);m.geometry.dispose()});if(c.mSh)c.mSh.visible=true}
    else if(c.mSh&&d>FS*1.4){scene.remove(c.mSh);c.mSh.geometry.dispose();c.mSh=null}else if(c.mSh)c.mSh.visible=false}
  if(chk)for(const a of [DEP.ap,ARR.ap]){const c=a&&a.envC;if(c&&c.m&&c.m.parent===scene&&gndOld(c,c.gR))want(Math.hypot(c.x-cam.x,c.z-cam.z)+100,()=>{const m=c.m;c.gR=gndSmp(c);c.m=buildRoads(c);roadFree(m)})}
  if(best)best();
}
