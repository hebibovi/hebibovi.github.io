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
// ---- Fasad atlası: 4 üslub (sütun) × 4 sıra (0,1,3 = yuxarı mərtəbə variantları, 2 = birinci mərtəbə) ----
// Üslublar: 0 panel (sovet), 1 şüşə göydələn, 2 klassik daş (İçərişəhər/mərkəz), 3 müasir yaşayış.
// Eyni çəkiliş 3 canvas-a gedir: rəng, parıltı (şüşə = ağ) və gecə işığı.
function cityAtlas(){
  const T=256,S=T*4,mk=()=>{const c=document.createElement('canvas');c.width=c.height=S;return c};
  const C=mk(),G=mk(),L=mk(),cx=C.getContext('2d'),gx=G.getContext('2d'),lx=L.getContext('2d');gx.fillStyle='#000';gx.fillRect(0,0,S,S);lx.fillStyle='#000';lx.fillRect(0,0,S,S);
  const rnd=mulberry(42);
  // köməkçilər (tile daxilində 0..256 koordinatlarla)
  let ox=0,oy=0;
  const R=(x,y,w,h,c)=>{cx.fillStyle=c;cx.fillRect(ox+x,oy+y,w,h)};
  const glass=(x,y,w,h,tint,lit)=>{const g=cx.createLinearGradient(0,oy+y,0,oy+y+h);g.addColorStop(0,tint[0]);g.addColorStop(0.55,tint[1]);g.addColorStop(1,tint[2]);cx.fillStyle=g;cx.fillRect(ox+x,oy+y,w,h);
    cx.fillStyle='rgba(255,255,255,.18)';cx.beginPath();cx.moveTo(ox+x,oy+y+h*0.75);cx.lineTo(ox+x+w*0.55,oy+y);cx.lineTo(ox+x+w*0.75,oy+y);cx.lineTo(ox+x,oy+y+h);cx.fill();
    gx.fillStyle='#fff';gx.fillRect(ox+x,oy+y,w,h);
    if(lit!==false){lx.fillStyle=rnd()<0.5?'#ffcf7a':'#ffe6b8';lx.fillRect(ox+x,oy+y,w,h);lx.fillStyle='rgba(0,0,0,.35)';lx.fillRect(ox+x,oy+y+h*0.7,w,h*0.3)}};
  const noise=(a)=>{for(let i=0;i<1400;i++){const v=rnd();cx.fillStyle=`rgba(${v>0.5?255:0},${v>0.5?255:0},${v>0.5?255:0},${rnd()*a})`;cx.fillRect(ox+rnd()*T,oy+rnd()*T,1+rnd()*2,1+rnd()*2)}};
  const frame=(x,y,w,h,c,t)=>{cx.strokeStyle=c;cx.lineWidth=t;cx.strokeRect(ox+x,oy+y,w,h)};
  const SKY=['#9db8cc','#4f6a80','#2a3846'],SKY2=['#a9c4d6','#5d7d93','#33495a'],GL=['#7fb0c8','#2f6584','#1c3f58'],GLG=['#c9b98a','#7d6c45','#4a3f28'];
  const tile=(col,row,fn)=>{ox=col*T;oy=row*T;cx.save();cx.beginPath();cx.rect(ox,oy,T,T);cx.clip();fn();cx.restore()};
  // 0 — panel
  const panelBg=()=>{R(0,0,T,T,'#e4ddd0');noise(0.07);R(0,T-6,T,6,'#b9b2a5');R(0,0,3,T,'#c9c2b5');R(T-3,0,3,T,'#c9c2b5')};
  tile(0,0,()=>{panelBg();R(66,58,124,118,'#f4f2ee');glass(74,66,108,102,SKY);R(126,66,5,102,'#f4f2ee');R(74,112,108,4,'#f4f2ee');R(60,176,136,8,'#cfc8bb')});
  tile(0,1,()=>{panelBg();R(30,40,196,150,'#9c958a');glass(38,48,180,92,SKY2);for(let i=0;i<6;i++)R(38+i*36,48,4,92,'#e9e6df');R(30,140,196,52,'#d8d1c4');R(30,140,196,5,'#a29b8f')});
  tile(0,3,()=>{panelBg();R(66,58,124,118,'#f4f2ee');glass(74,66,108,102,SKY);R(126,66,5,102,'#f4f2ee');R(150,182,46,30,'#dcdcdc');R(152,184,42,4,'#9a9a9a')});
  tile(0,2,()=>{R(0,0,T,T,'#cfc8bb');noise(0.06);R(0,22,T,34,['#b22d2d','#2d5bb2','#2f8f4a','#c98a1a'][1]);cx.fillStyle='#fff';cx.font='bold 26px Arial';cx.fillText('MARKET',ox+60,oy+48);glass(18,70,220,176,GL);R(124,70,6,176,'#3a3f44');R(18,70,220,6,'#3a3f44')});
  // 1 — şüşə göydələn
  const curtain=(t)=>{glass(0,0,T,T,t);for(let i=0;i<=4;i++)R(i*64-3,0,6,T,'#2b3238');R(0,T-26,T,26,'#3b444b');R(0,T-28,T,4,'#8b969e');gx.fillStyle='#000';gx.fillRect(ox,oy+T-28,T,28)};
  tile(1,0,()=>curtain(GL));tile(1,1,()=>curtain(['#8fb7c4','#3e7486','#24495a']));tile(1,3,()=>curtain(GLG));
  tile(1,2,()=>{glass(0,0,T,T,['#6e8a99','#2a3d48','#161f25']);for(let i=0;i<=2;i++)R(i*128-4,0,8,T,'#1d2226');R(0,0,T,18,'#1d2226')});
  // 2 — klassik daş
  const stone=()=>{R(0,0,T,T,'#e2cfa6');noise(0.08);cx.strokeStyle='rgba(120,95,60,.25)';cx.lineWidth=1.5;for(let y=0;y<T;y+=21){cx.beginPath();cx.moveTo(ox,oy+y);cx.lineTo(ox+T,oy+y);cx.stroke();for(let x=(y/21)%2*24;x<T;x+=48){cx.beginPath();cx.moveTo(ox+x,oy+y);cx.lineTo(ox+x,oy+y+21);cx.stroke()}}
    R(0,T-14,T,14,'#d3bd90');R(0,T-15,T,3,'#b9a173')};
  const arch=(x,y,w,h,tint)=>{cx.fillStyle='#cdb78b';cx.beginPath();cx.moveTo(ox+x-8,oy+y+h+6);cx.lineTo(ox+x-8,oy+y+w/2);cx.arc(ox+x+w/2,oy+y+w/2,w/2+8,Math.PI,0);cx.lineTo(ox+x+w+8,oy+y+h+6);cx.fill();
    cx.save();cx.beginPath();cx.moveTo(ox+x,oy+y+h);cx.lineTo(ox+x,oy+y+w/2);cx.arc(ox+x+w/2,oy+y+w/2,w/2,Math.PI,0);cx.lineTo(ox+x+w,oy+y+h);cx.closePath();cx.clip();glass(x,y,w,h,tint);
    R(x+w/2-3,y,6,h,'#f1ead8');R(x,y+h*0.55,w,5,'#f1ead8');cx.restore();R(x+w/2-7,y-12,14,16,'#bfa678')};
  tile(2,0,()=>{stone();arch(84,52,88,138,SKY)});
  tile(2,1,()=>{stone();arch(84,40,88,150,SKY2);R(64,188,128,10,'#b9a173');cx.strokeStyle='#2c2c2c';cx.lineWidth=3;for(let x=68;x<=188;x+=12){cx.beginPath();cx.moveTo(ox+x,oy+160);cx.lineTo(ox+x,oy+188);cx.stroke()}R(64,158,128,4,'#2c2c2c')});
  tile(2,3,()=>{stone();R(0,0,26,T,'#d6c296');R(T-26,0,26,T,'#d6c296');arch(90,60,76,128,SKY)});
  tile(2,2,()=>{R(0,0,T,T,'#d9c49a');noise(0.08);for(let y=0;y<T;y+=32)R(0,y,T,3,'#bfa678');arch(60,60,136,196,GL)});
  // 3 — müasir yaşayış
  const plaster=()=>{R(0,0,T,T,'#f1efea');noise(0.05)};
  tile(3,0,()=>{plaster();glass(40,40,176,160,SKY);R(126,40,5,160,'#e0e0e0');R(28,196,200,12,'#cfcfcf');cx.fillStyle='rgba(180,210,225,.45)';cx.fillRect(ox+30,oy+150,196,46);R(30,150,196,3,'#9aa')});
  tile(3,1,()=>{plaster();glass(30,54,86,130,SKY2);glass(140,54,86,130,SKY2);R(20,184,216,8,'#d4d4d4')});
  tile(3,3,()=>{plaster();R(0,0,T,T,'#e9e4da');glass(100,70,56,96,SKY);R(92,166,72,6,'#cfcfcf')});
  tile(3,2,()=>{plaster();const aw=['#c0392b','#1f6fb2','#27864a','#d68910'][2];cx.fillStyle=aw;cx.beginPath();cx.moveTo(ox+10,oy+48);cx.lineTo(ox+246,oy+48);cx.lineTo(ox+236,oy+86);cx.lineTo(ox+20,oy+86);cx.fill();
    for(let i=0;i<8;i++){cx.fillStyle=i%2?'rgba(255,255,255,.75)':'rgba(255,255,255,0)';cx.fillRect(ox+20+i*27,oy+48,27,38)}glass(22,90,212,166,GL);R(126,90,6,166,'#444')});
  const tex=(c,srgb)=>{const t=new THREE.CanvasTexture(c);t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(srgb)t.encoding=THREE.sRGBEncoding;return t};
  return {map:tex(C,true),gloss:tex(G,false),lit:tex(L,true)}}
function cityMats(){if(CITY.mats)return CITY.mats;
  const A=cityAtlas(),gl2=renderer.capabilities.isWebGL2;
  // Ağac atlası 2x2 (hər hüceyrə 128x256): 0 dəyirmi yarpaqlı, 1 sərv, 2 enli palıd, 3 kol/zeytun. Yarpaq topaları yuxarı-soldan işıqlı
  const tree=gxTex(256,512,(x,w,h)=>{x.clearRect(0,0,w,h);const R=mulberry(5);
    const clump=(cx,cy,r,hue,lit)=>{const g=x.createRadialGradient(cx-r*0.3,cy-r*0.35,r*0.2,cx,cy,r);const L=lit-6,S=28+R()*10;
      g.addColorStop(0,`hsl(${hue},${S}%,${L+6}%)`);g.addColorStop(0.7,`hsl(${hue+3},${S+4}%,${L-2}%)`);g.addColorStop(1,`hsl(${hue+6},${S+6}%,${L-9}%)`);
      x.fillStyle=g;x.beginPath();for(let k=0;k<=14;k++){const a=k/14*6.283,rr=r*(0.78+R()*0.3);x.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr)}x.fill();   // nizamsız kənar
      for(let k=0;k<r*3;k++){const a=R()*6.28,d=Math.sqrt(R())*r*1.05;x.fillStyle=`hsla(${hue+R()*16-8},${S}%,${L+(R()-0.55)*20}%,.75)`;const z=1.2+R()*2.2;x.fillRect(cx+Math.cos(a)*d,cy+Math.sin(a)*d,z,z*0.8)}};
    const trunk=(cx,top,bot,wd,col)=>{x.fillStyle=col;x.beginPath();x.moveTo(cx-wd*0.6,bot);x.lineTo(cx-wd*0.35,top);x.lineTo(cx+wd*0.35,top);x.lineTo(cx+wd*0.6,bot);x.fill();
      x.strokeStyle=col;x.lineWidth=wd*0.3;[[-1,0],[1,8]].forEach(([s,o])=>{x.beginPath();x.moveTo(cx,top+14+o);x.lineTo(cx+s*wd*1.4,top-6+o);x.stroke()});
      x.fillStyle='rgba(255,235,200,.18)';x.fillRect(cx-wd*0.5,top,wd*0.3,bot-top)};
    // 0: dəyirmi yarpaqlı (çinar/akasiya)
    trunk(64,150,256,10,'#7b634b');for(let i=0;i<90;i++){const a=R()*6.28,d=Math.sqrt(R())*46,cx=64+Math.cos(a)*d*1.05,cy=100+Math.sin(a)*d*1.0;clump(cx,cy,7+R()*8,92+R()*20,40+(cy<100?9:0)+R()*6)}
    // 1: sərv (Bakıda çox) — dar, hündür
    x.save();x.translate(128,0);trunk(64,215,256,6,'#6a5440');for(let i=0;i<90;i++){const t=R(),cy=22+t*200,wd=(Math.sin(Math.min(1,t*1.25)*Math.PI*0.9)*0.8+0.2)*30,cx=64+(R()-0.5)*wd*1.5;clump(cx,cy,6+R()*6,112+R()*14,33+(1-t)*10+R()*5)}x.restore();
    // 2: enli palıd
    x.save();x.translate(0,256);trunk(64,140,256,14,'#776048');for(let i=0;i<100;i++){const a=R()*6.28,d=Math.sqrt(R()),cx=64+Math.cos(a)*d*54,cy=96+Math.sin(a)*d*40;clump(cx,cy,7+R()*8,85+R()*18,39+(cy<96?9:0)+R()*6)}x.restore();
    // 3: kol / zeytun (boz-yaşıl, alçaq)
    x.save();x.translate(128,256);trunk(64,175,256,8,'#857260');for(let i=0;i<80;i++){const a=R()*6.28,d=Math.sqrt(R()),cx=64+Math.cos(a)*d*52,cy=165+Math.sin(a)*d*36;clump(cx,cy,6+R()*8,70+R()*16,42+(cy<165?8:0)+R()*6)}x.restore();
  },1,1);
  tree.wrapS=tree.wrapT=THREE.ClampToEdgeWrapping;const treeT=gxBleed(tree,74,96,52);
  const roofT=gxTex(256,256,(x,w,h)=>{x.fillStyle='#bdbdbd';x.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const v=150+Math.random()*80|0;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(Math.random()*w,Math.random()*h,1.5,1.5)}
    x.strokeStyle='rgba(60,60,60,.35)';x.lineWidth=2;for(let i=0;i<=w;i+=64){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke();x.beginPath();x.moveTo(0,i);x.lineTo(w,i);x.stroke()}},1,1);
  const night=typeof todKey!=='undefined'&&(todKey==='sunset'||todKey==='night');
  const env=scene&&scene.environment&&scene.environment.isCubeTexture?scene.environment:null;
  const wall=new THREE.MeshPhongMaterial({map:A.map,specularMap:A.gloss,vertexColors:true,shininess:60,specular:0x777777,envMap:env,combine:THREE.MixOperation,reflectivity:0.55,
    emissiveMap:night?A.lit:null,emissive:night?0xffffff:0x000000});
  const smp=(t,uv)=>gl2?`textureGrad(${t},${uv},dFdx(vUv)*0.6,dFdy(vUv)*0.6)`:`texture2D(${t},${uv})`;
  wall.onBeforeCompile=sh=>{
    sh.vertexShader='attribute float sty;\nvarying float vSty;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSty=sty;');
    sh.fragmentShader='varying float vSty;\nvec2 cAtlas;float cHash;\n'+sh.fragmentShader
      .replace('#include <map_fragment>',`float stl=floor(vSty/16.0+0.001),sd=vSty-stl*16.0;vec2 cell=floor(vUv),ff=fract(vUv);
        float row=cell.y<0.5?2.0:(sd<6.0?0.0:(sd<11.0?1.0:3.0));
        cHash=fract(sin(dot(cell,vec2(12.9898,78.233))+sd*3.7)*43758.5453);
        if(cell.y>=0.5&&stl!=1.0&&cHash>0.82)row=row==0.0?1.0:0.0;
        cAtlas=(vec2(stl,3.0-row)+ff*0.996+0.002)*0.25;
        vec4 texelColor=${smp('map','cAtlas')};texelColor=mapTexelToLinear(texelColor);diffuseColor*=texelColor;
        diffuseColor.rgb*=mix(0.5,1.0,smoothstep(-0.4,1.4,vUv.y));`)
      .replace('#include <specularmap_fragment>',`float specularStrength=${smp('specularMap','cAtlas')}.r;`)
      .replace('#include <emissivemap_fragment>',night?`vec4 emissiveColor=${smp('emissiveMap','cAtlas')};emissiveColor.rgb=emissiveMapTexelToLinear(emissiveColor).rgb*step(0.55,fract(cHash*7.13));totalEmissiveRadiance*=emissiveColor.rgb;`:'')};
  CITY.mats={wall,
    roof:new THREE.MeshLambertMaterial({map:roofT,vertexColors:true}),
    tree:(()=>{const m=new THREE.MeshLambertMaterial({map:treeT,alphaTest:0.42,side:THREE.DoubleSide,color:new THREE.Color(1.12,1.12,1.05)});
      m.onBeforeCompile=sh=>{sh.vertexShader='attribute vec2 aOff;\n'+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_UV\nvUv=vUv*0.5+aOff;\n#endif');
        sh.fragmentShader=sh.fragmentShader.replace('gl_FrontFacing ) ? vLightFront : vLightBack','gl_FrontFacing ) ? vLightFront : vLightFront').replace('gl_FrontFacing ) ? vIndirectFront : vIndirectBack','gl_FrontFacing ) ? vIndirectFront : vIndirectFront')};   // arxa üz qaralmasın
      return m})()};
  return CITY.mats}
const WALL_COL=[0xdccaa4,0xebe7df,0xbfc2c4,0xe3e8ec,0xd9c2a0].map(c=>new THREE.Color(c));
const ROOF_COL=[0xa39d92,0xc4beb3,0x8f9499,0x6a7782,0xa4523a].map(c=>new THREE.Color(c));
// Mərkəzlər (klassik daş üslubu üçün): Bakı — İçərişəhər/Fəvvarələr, Gəncə — mərkəz
const CITY_OLD=[[40.3665,49.8355,1700],[40.6828,46.3606,1100],[41.691,44.808,900],[41.012,28.97,2200],[41.005,39.72,700],[50.087,14.42,2200],[41.898,12.478,2500],[42.4245,18.771,400]];
function cityStyle(b){const r=hash2(b.mz,b.mx);
  if(b.col===3||b.h>=45)return 1;
  for(const [la,lo,R] of CITY_OLD){const w=ll2w(la,lo);if(Math.hypot(b.mx-w.x,b.mz-w.z)<R&&b.h<32)return r<0.8?2:3}
  if(b.col===2)return r<0.7?0:1;
  if(b.col===0)return b.h>=14?(r<0.65?0:2):3;
  if(b.col===1)return b.h>=14&&r<0.5?0:3;
  return 3}
async function loadCities(){CITY.ready=true}
function cityReset(){CITY.cities.length=0;for(const D of CITY_DEFS){D.st=0;D.w=null}}   // bölgə dəyişəndə
async function loadCity(D){D.st=1;let C=null;const fr=FRN;
  try{const r=await fetch('assets/city/'+D.id+'.bin');if(!r.ok)throw new Error(r.status);const b=await r.arrayBuffer();if(fr!==FRN)return;C=parseCity(b)}catch(e){console.warn('Şəhər yüklənmədi',D.id,e);if(fr===FRN)D.st=-1;return}
  try{const r=await fetch('assets/city/'+D.id+'_roads.bin');if(!r.ok)throw new Error(r.status);const b=await r.arrayBuffer();if(fr!==FRN)return;parseRoads(b,C)}catch(e){console.warn('Yollar yüklənmədi',D.id,e)}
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
// Yol lentləri: asfalt + kənar xətləri + qırıq orta xətt. Torpaqdan sonra çəkilir, dərinliyə yazmır (kəsişmələrdə titrəmə olmur)
function roadMat(){if(CITY.roadM)return CITY.roadM;
  const t=gxTex(64,256,(x,w,h)=>{x.fillStyle='#4b4d51';x.fillRect(0,0,w,h);for(let i=0;i<2500;i++){const v=58+Math.random()*30|0;x.fillStyle=`rgb(${v},${v},${v+2})`;x.fillRect(Math.random()*w,Math.random()*h,1,1)}
    x.fillStyle='rgba(235,235,230,.9)';x.fillRect(3,0,2,h);x.fillRect(w-5,0,2,h);x.fillRect(w/2-1,0,2,h*0.5);
    x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,0,2,h);x.fillRect(w-2,0,2,h)},1,1);
  t.wrapS=THREE.ClampToEdgeWrapping;
  const m=new THREE.MeshLambertMaterial({map:t,depthWrite:false});
  m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>','vec4 mvPosition=modelViewMatrix*vec4(transformed,1.0);mvPosition.xyz*=0.995;gl_Position=projectionMatrix*mvPosition;')};
  return CITY.roadM=m}
function buildRoads(c){const R=c.roads;if(!R||!R.length)return null;
  let nv=0;for(const r of R)nv+=r.P.length/3*2;
  const P=new Float32Array(nv*3),U=new Float32Array(nv*2),N=new Int8Array(nv*3),I=[];let v=0;
  for(const r of R){const m=r.P.length/3,hw=r.w/2;let dist=0;
    for(let j=0;j<m;j++){const x=r.P[j*3],z=r.P[j*3+1],a=Math.max(0,j-1),b=Math.min(m-1,j+1);
      let tx=r.P[b*3]-r.P[a*3],tz=r.P[b*3+1]-r.P[a*3+1];const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
      if(j>0)dist+=Math.hypot(x-r.P[j*3-3],z-r.P[j*3-2]);
      const y=Math.max(fixH(x,z,r.P[j*3+2]),groundH(x,z))+0.6,nx=-tz*hw,nz=tx*hw,vv=dist/(r.w*1.6);
      P.set([x+nx-c.x,y,z+nz-c.z,x-nx-c.x,y,z-nz-c.z],v*3);U.set([0,vv,1,vv],v*2);N[v*3+1]=127;N[v*3+4]=127;
      if(j>0)I.push(v-2,v,v-1,v-1,v,v+1);v+=2}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setAttribute('normal',new THREE.BufferAttribute(N,3,true));
  g.setIndex(I);g.computeBoundingSphere();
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
  if(lamps.length){if(!CITY.lampG){const pg=new THREE.CylinderGeometry(0.09,0.14,9,6);pg.translate(0,4.5,0);const ag=new THREE.BoxGeometry(0.18,0.18,2.2);ag.translate(0,8.9,1.0);const hg=new THREE.BoxGeometry(0.5,0.18,0.9);hg.translate(0,8.85,2.0);
      CITY.lampG=[pg,ag,hg];const night=typeof todKey!=='undefined'&&(todKey==='sunset'||todKey==='night');CITY.lampM=[new THREE.MeshLambertMaterial({color:0x5d6267}),new THREE.MeshBasicMaterial({color:night?0xffd27a:0xe8e4d8})]}
    const n=lamps.length/4,mt=new THREE.Matrix4();
    [[CITY.lampG[0],CITY.lampM[0]],[CITY.lampG[1],CITY.lampM[0]],[CITY.lampG[2],CITY.lampM[1]]].forEach(([geo,mat])=>{const im=new THREE.InstancedMesh(geo,mat,n);
      for(let i=0;i<n;i++){mt.makeRotationY(lamps[i*4+3]);mt.setPosition(lamps[i*4]-c.x,lamps[i*4+1],lamps[i*4+2]-c.z);im.setMatrixAt(i,mt)}im.frustumCulled=false;im.renderOrder=2;grp.add(im)});
    if(typeof isNight==='function'&&isNight()){const gp=[];for(let i=0;i<n;i++){const a=lamps[i*4+3];gp.push(lamps[i*4]-c.x+Math.sin(a)*2,lamps[i*4+1]+8.7,lamps[i*4+2]-c.z+Math.cos(a)*2)}grp.add(glowPts(gp,0xffb85c,4))}}
  grp.matrixAutoUpdate=false;grp.updateMatrix();scene.add(grp);return grp}
// ---- Hərəkət edən avtomobillər (kamera yaxınlığında, yollar boyunca) ----
function carGeo(){if(CITY.carG)return CITY.carG;
  const merge=(list)=>{const P=[],N=[];list.forEach(([w,h,d,x,y,z])=>{const g=new THREE.BoxGeometry(w,h,d).toNonIndexed();g.translate(x,y,z);P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array)});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g};
  CITY.carG=[merge([[1.8,0.75,4.4,0,0.55,0],[1.75,0.12,4.3,0,0.24,0]]),merge([[1.6,0.6,2.3,0,1.2,0.15]]),merge([[0.5,0.5,0.5,-0.55,0.3,-1.6],[0.5,0.5,0.5,0.55,0.3,-1.6],[0.5,0.5,0.5,-0.55,0.3,1.4],[0.5,0.5,0.5,0.55,0.3,1.4]])];
  return CITY.carG}
const CAR_COL=[0xf2f2f2,0x1b1b1b,0x9aa0a6,0xb5121b,0x1f4fa0,0x2d2d33,0xd8c9a3,0x0d6b3a,0xe6b400,0x6b6f75];
const CF_TMP={mt:new THREE.Matrix4(),q:new THREE.Quaternion(),ax:new THREE.Vector3(0,1,0),p:new THREE.Vector3(),one:new THREE.Vector3(1,1,1)};
function cityFrame(dt,cam){
  if(!CITY.ready||!scene)return;
  if(!CITY.car||CITY.car.mesh[0].parent!==scene){const G=carGeo(),n=320;
    const body=new THREE.InstancedMesh(G[0],new THREE.MeshPhongMaterial({color:0xffffff,shininess:80,specular:0x666666}),n),cab=new THREE.InstancedMesh(G[1],new THREE.MeshPhongMaterial({color:0x1c2228,shininess:120,specular:0x999999}),n),wh=new THREE.InstancedMesh(G[2],new THREE.MeshLambertMaterial({color:0x111111}),n);
    const col=new THREE.Color();for(let i=0;i<n;i++){col.setHex(CAR_COL[i%CAR_COL.length]);body.setColorAt(i,col)}
    [body,cab,wh].forEach(m=>{m.count=0;m.frustumCulled=false;m.renderOrder=2;scene.add(m)});CITY.car={mesh:[body,cab,wh],list:[],t:0}}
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
    p.set(x,Math.max(fixH(x,z,e),groundH(x,z))+0.6,z);q.setFromAxisAngle(ax,Math.atan2(dx*o.dir,dz*o.dir));mt.compose(p,q,one);
    K.mesh.forEach(mm=>mm.setMatrixAt(n,mt));n++}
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
function buildBlds(list,c){
  if(!list.length)return null;const M=cityMats();
  let nq=0;for(const b of list)nq+=b.pts.length/2;
  const N=new Int8Array(nq*4*3),P=new Float32Array(nq*4*3),U=new Float32Array(nq*4*2),Cc=new Uint8Array(nq*4*3),Sy=new Uint8Array(nq*4),I=new Uint32Array(nq*6);
  const RP=[],RN=[],RC=[],RU=[];
  let v=0,ii=0;const ox=c.x,oz=c.z,tmp=new THREE.Color(),va=new THREE.Vector3(),vb=new THREE.Vector3(),vn=new THREE.Vector3();
  // Dam üçbucağı: istənilən istiqamətə (want) baxan normal ilə
  const tri=(a,b2,cc,col,want)=>{va.set(b2[0]-a[0],b2[1]-a[1],b2[2]-a[2]);vb.set(cc[0]-a[0],cc[1]-a[1],cc[2]-a[2]);vn.crossVectors(va,vb).normalize();
    if(want&&vn.x*want[0]+vn.y*want[1]+vn.z*want[2]<0){const t=b2;b2=cc;cc=t;vn.negate()}
    for(const q of [a,b2,cc]){RP.push(q[0],q[1],q[2]);RN.push(vn.x*127,vn.y*127,vn.z*127);RC.push(col[0],col[1],col[2]);RU.push(q[0]/6,q[2]/6)}};
  const roofBox=(x,z,y,w,d,h,col)=>{const X=[x-w/2,x+w/2],Z=[z-d/2,z+d/2],Y=[y,y+h];const pt=(i,j,k)=>[X[i],Y[j],Z[k]];
    const f=(a,b2,cc,dd,n)=>{tri(a,b2,cc,col,n);tri(a,cc,dd,col,n)};
    f(pt(0,1,0),pt(1,1,0),pt(1,1,1),pt(0,1,1),[0,1,0]);f(pt(0,0,0),pt(1,0,0),pt(1,1,0),pt(0,1,0),[0,0,-1]);f(pt(0,0,1),pt(1,0,1),pt(1,1,1),pt(0,1,1),[0,0,1]);
    f(pt(0,0,0),pt(0,0,1),pt(0,1,1),pt(0,1,0),[-1,0,0]);f(pt(1,0,0),pt(1,0,1),pt(1,1,1),pt(1,1,0),[1,0,0])};
  for(const b of list){const n=b.pts.length/2,g=fixH(b.mx,b.mz,b.base),y0=g-2.5,y1=g+b.h;
    const r=hash2(b.mx,b.mz),stl=cityStyle(b),sty=stl*16+Math.floor(r*15.99),wc=tmp.copy(WALL_COL[b.col]).multiplyScalar(0.9+r*0.2);if(stl===1)wc.setRGB(0.95,0.95,0.95);
    const R=wc.r*255,G=wc.g*255,Bb=wc.b*255;
    let per=0;const vs=(y1-y0)/3.2,v0=-2.5/3.2;
    for(let j=0;j<n;j++){const k=(j+1)%n;let ax=b.pts[j*2]-ox,az=b.pts[j*2+1]-oz,bx2=b.pts[k*2]-ox,bz=b.pts[k*2+1]-oz;
      const ex=bx2-ax,ez=bz-az,len=Math.hypot(ex,ez);if(len<0.3)continue;
      const mxl=(ax+bx2)/2-(b.mx-ox),mzl=(az+bz)/2-(b.mz-oz);let sw=(-ez*mxl+ex*mzl)<0;
      // fasad eni tam pəncərə sayına yuvarlaqlaşdırılır (künclərdə yarımçıq pəncərə olmasın)
      const bays=Math.max(1,Math.round(len/3.4)),u0=per,u1=per+bays;per+=bays;
      const A=sw?[bx2,bz,u1]:[ax,az,u0],B=sw?[ax,az,u0]:[bx2,bz,u1];
      const q=[[A[0],y0,A[1],A[2],v0],[B[0],y0,B[1],B[2],v0],[B[0],y1,B[1],B[2],v0+vs],[A[0],y1,A[1],A[2],v0+vs]];
      const nx=(sw?ez:-ez)/len*127,nz=(sw?-ex:ex)/len*127;
      for(let t=0;t<4;t++){N[(v+t)*3]=nx;N[(v+t)*3+2]=nz;P.set([q[t][0],q[t][1],q[t][2]],(v+t)*3);U.set([q[t][3],q[t][4]],(v+t)*2);Cc[(v+t)*3]=R;Cc[(v+t)*3+1]=G;Cc[(v+t)*3+2]=Bb;Sy[v+t]=sty}
      I.set([v,v+1,v+2,v,v+2,v+3],ii);v+=4;ii+=6}
    // Dam
    const rc=tmp.copy(ROOF_COL[b.col]).multiplyScalar(0.85+r*0.25),col=[rc.r*255,rc.g*255,rc.b*255],lx=b.mx-ox,lz=b.mz-oz;
    const L=i=>[b.pts[i*2]-ox,y1,b.pts[i*2+1]-oz];
    if(n===4&&b.h<11&&(b.col===4||r<0.35)){
      // maili (ikiyamaclı) dam: tirə uzun tərəf boyunca
      let p=[L(0),L(1),L(2),L(3)];const d01=Math.hypot(p[1][0]-p[0][0],p[1][2]-p[0][2]),d12=Math.hypot(p[2][0]-p[1][0],p[2][2]-p[1][2]);if(d12>d01)p=[p[1],p[2],p[3],p[0]];
      const sh=Math.min(d01,d12),rh=Math.min(3,sh*0.38),mid=(a2,b3)=>[(a2[0]+b3[0])/2,y1+rh,(a2[2]+b3[2])/2],m30=mid(p[3],p[0]),m12=mid(p[1],p[2]);
      const out=q2=>[q2[0]-lx,0,q2[2]-lz];
      tri(p[0],p[1],m12,col,[0,1,0]);tri(p[0],m12,m30,col,[0,1,0]);tri(p[2],p[3],m30,col,[0,1,0]);tri(p[2],m30,m12,col,[0,1,0]);
      const wcol=[R,G,Bb];tri(p[1],p[2],m12,wcol,out(m12));tri(p[3],p[0],m30,wcol,out(m30))}
    else{
      const cont=[];for(let j=0;j<n;j++)cont.push(new THREE.Vector2(b.pts[j*2]-ox,b.pts[j*2+1]-oz));
      for(const t of THREE.ShapeUtils.triangulateShape(cont,[]))tri([cont[t[0]].x,y1,cont[t[0]].y],[cont[t[1]].x,y1,cont[t[1]].y],[cont[t[2]].x,y1,cont[t[2]].y],col,[0,1,0]);
      // damüstü: pilləkən qutusu, kondisionerlər, su çəni
      let area=0;for(let j=0;j<n;j++){const k=(j+1)%n;area+=b.pts[j*2]*b.pts[k*2+1]-b.pts[k*2]*b.pts[j*2+1]}area=Math.abs(area)/2;
      if(area>220&&b.h>6){const rr=Math.sqrt(area)*0.18,gc=[150+r*40,150+r*40,150+r*40];roofBox(lx,lz,y1,3.2,4.2,2.8,gc);
        const k2=Math.min(5,Math.floor(area/250));for(let m=0;m<k2;m++){const a3=hash2(m*7.1+b.mx,b.mz)*6.28,dd=rr*(0.6+hash2(b.mz,m)*0.8);roofBox(lx+Math.cos(a3)*dd,lz+Math.sin(a3)*dd,y1,1.4,1.1,1.1,[205,205,200])}
        if(r>0.6)roofBox(lx-rr*0.7,lz+rr*0.5,y1,2.2,2.2,2.4,[225,225,225])}}
  }
  const gw=new THREE.BufferGeometry();gw.setAttribute('position',new THREE.BufferAttribute(P.subarray(0,v*3),3));gw.setAttribute('uv',new THREE.BufferAttribute(U.subarray(0,v*2),2));
  gw.setAttribute('color',new THREE.BufferAttribute(Cc.subarray(0,v*3),3,true));gw.setAttribute('normal',new THREE.BufferAttribute(N.subarray(0,v*3),3,true));gw.setAttribute('sty',new THREE.BufferAttribute(Sy.subarray(0,v),1));
  gw.setIndex(new THREE.BufferAttribute(I.subarray(0,ii),1));gw.computeBoundingSphere();
  const gr=new THREE.BufferGeometry();gr.setAttribute('position',new THREE.Float32BufferAttribute(RP,3));gr.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(RC),3,true));
  gr.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(RN),3,true));gr.setAttribute('uv',new THREE.Float32BufferAttribute(RU,2));gr.computeBoundingSphere();
  const grp=new THREE.Group();grp.position.set(ox,0,oz);const mw=new THREE.Mesh(gw,M.wall),mr=new THREE.Mesh(gr,M.roof);mw.castShadow=mr.castShadow=false;grp.add(mw,mr);grp.matrixAutoUpdate=false;grp.updateMatrix();scene.add(grp);return grp}
// ---- 3D ağaclar (düz şəkil deyil): gövdə + topa-topa yarpaq tacı. 2 forma: enli yarpaqlı və sərv ----
let TREE_G3=null,TREE_M3=null;
function treeGeos(){if(TREE_G3)return TREE_G3;
  const hsh=(x,y,z)=>{const v=Math.sin(x*12.99+y*78.23+z*37.71)*43758.55;return v-Math.floor(v)};
  const part=(geo,cx,cy,cz,sx,sy,sz,col,bump,leaf)=>{const g=geo.toNonIndexed?geo.toNonIndexed():geo,P=g.attributes.position,n=P.count,N=new Float32Array(n*3),C=new Float32Array(n*3),U=new Float32Array(n*2),pos=new Float32Array(n*3);
    for(let i=0;i<n;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);const l=Math.hypot(x,y,z)||1,b=1+(hsh(x*3.1,y*3.1,z*3.1)-0.5)*bump;
      const nx=x/l,ny=y/l,nz=z/l;if(leaf){x*=b;y*=b;z*=b}
      pos[i*3]=cx+x*sx;pos[i*3+1]=cy+y*sy;pos[i*3+2]=cz+z*sz;
      if(leaf){const qn=Math.hypot(nx/sx,ny/sy,nz/sz)||1;N[i*3]=nx/sx/qn;N[i*3+1]=ny/sy/qn;N[i*3+2]=nz/sz/qn}else{const q=Math.hypot(x,z)||1;N[i*3]=x/q;N[i*3+1]=0;N[i*3+2]=z/q}
      const ao=leaf?0.55+0.45*(ny*0.5+0.5):1-0.25*(1-y);C[i*3]=col[0]*ao;C[i*3+1]=col[1]*ao;C[i*3+2]=col[2]*ao;   // tacın altı kölgəli
      U[i*2]=(Math.atan2(nz,nx)/6.283+0.5)*5;U[i*2+1]=pos[i*3+1]*1.6}
    return {pos,N,C,U}};
  const merge=parts=>{let n=0;parts.forEach(p=>n+=p.pos.length);const g=new THREE.BufferGeometry(),A=(k,d)=>{const a=new Float32Array(n/3*d);let o=0;parts.forEach(p=>{a.set(p[k],o);o+=p[k].length});return a};
    g.setAttribute('position',new THREE.BufferAttribute(A('pos',3),3));g.setAttribute('normal',new THREE.BufferAttribute(A('N',3),3));g.setAttribute('color',new THREE.BufferAttribute(A('C',3),3));g.setAttribute('uv',new THREE.BufferAttribute(A('U',2),2));return g};
  const trunk=(h,r,col)=>{const t=new THREE.CylinderGeometry(r*0.7,r,h,5,1,true);t.translate(0,h/2,0);return part(t,0,0,0,1,1,1,col,0,false)};
  const LF=[0.36,0.5,0.24],LF2=[0.30,0.45,0.2],BR=[0.42,0.32,0.24];
  // enli yarpaqlı: əsas tac + 3 kiçik topa (vahid ölçü: hündürlük ~2)
  const ico=d=>new THREE.IcosahedronGeometry(1,d);
  // az üçbucaqlı (~70): ikosaedr topalar, hamar ellipsoid normallar formanı yumru göstərir
  const broad=merge([trunk(0.95,0.045,BR),part(ico(0),0,1.2,0,0.66,0.56,0.66,LF,0.12,true),part(ico(0),0.36,1.02,0.14,0.4,0.34,0.4,LF2,0.1,true),
    part(ico(0),-0.3,1.48,-0.18,0.42,0.36,0.42,[0.4,0.55,0.27],0.1,true)]);
  // sərv: dar, hündür, sivri
  const cyp=merge([trunk(0.35,0.035,BR),part(ico(0),0,1.05,0,0.24,0.95,0.24,[0.2,0.36,0.16],0.1,true),part(ico(0),0,1.7,0,0.14,0.35,0.14,[0.22,0.38,0.17],0.15,true)]);
  return TREE_G3=[broad,cyp]}
function treeMat(){if(TREE_M3)return TREE_M3;
  const t=gxTex(128,128,(x,w,h)=>{x.fillStyle='#d8d8d8';x.fillRect(0,0,w,h);const R=mulberry(9);   // yarpaq dənəsi (boz → rəngi vertex verir)
    for(let i=0;i<1400;i++){const v=R()<0.45?150+R()*60:220+R()*35|0;x.fillStyle=`rgb(${v|0},${v|0},${v|0})`;const a=R()*6.28,l=2+R()*3;x.save();x.translate(R()*w,R()*h);x.rotate(a);x.beginPath();x.ellipse(0,0,l,l*0.5,0,0,6.28);x.fill();x.restore()}},1,1);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  return TREE_M3=new THREE.MeshLambertMaterial({vertexColors:true,map:t})}
function buildTrees(c){const n=c.trees.length/3;if(!n)return null;
  const G=treeGeos(),MAT=treeMat(),ms=G.map(g=>{const m=new THREE.InstancedMesh(g,MAT,n);m.frustumCulled=false;return m}),cnt=[0,0];
  const tcol=new THREE.Color(),mt=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),p=new THREE.Vector3(),ax=new THREE.Vector3(0,1,0);
  // yollara yaxın ağacları at: qonşu çankların yol seqmentləri 40 m-lik şəbəkədə
  const C=CITY.cities.find(C=>C.chunks.get(c.k)===c),GS=40,grid=new Map(),[ci,cj]=c.k.split(',').map(Number);
  // uzun yollar bir neçə çankdan keçir: çankla kəsişən bütün yolların seqmentləri (açar orta nöqtə çankı deyil)
  const bx0=c.x-CH/2-20,bx1=c.x+CH/2+20,bz0=c.z-CH/2-20,bz1=c.z+CH/2+20;
  if(C)for(const nc of C.chunks.values()){if(!nc.roads)continue;
    for(const r of nc.roads){if(!r.bb){let a=1e18,b=-1e18,e=1e18,f=-1e18;for(let j=0;j<r.P.length;j+=3){a=Math.min(a,r.P[j]);b=Math.max(b,r.P[j]);e=Math.min(e,r.P[j+1]);f=Math.max(f,r.P[j+1])}r.bb=[a,b,e,f]}
      if(r.bb[1]<bx0||r.bb[0]>bx1||r.bb[3]<bz0||r.bb[2]>bz1)continue;
      const P=r.P,m2=P.length/3;for(let j=1;j<m2;j++){const x0=P[j*3-3],z0=P[j*3-2],x1=P[j*3],z1=P[j*3+1],pad=r.w/2+6;
        if(Math.max(x0,x1)<bx0||Math.min(x0,x1)>bx1||Math.max(z0,z1)<bz0||Math.min(z0,z1)>bz1)continue;
      for(let gx=Math.floor((Math.min(x0,x1)-pad)/GS);gx<=Math.floor((Math.max(x0,x1)+pad)/GS);gx++)for(let gz=Math.floor((Math.min(z0,z1)-pad)/GS);gz<=Math.floor((Math.max(z0,z1)+pad)/GS);gz++){
        const k=gx+','+gz;let L=grid.get(k);if(!L)grid.set(k,L=[]);L.push(x0,z0,x1,z1,pad)}}}}
  const nearRoad=(x,z)=>{const L=grid.get(Math.floor(x/GS)+','+Math.floor(z/GS));if(!L)return false;
    for(let i=0;i<L.length;i+=5){const ex=L[i+2]-L[i],ez=L[i+3]-L[i+1],l2=ex*ex+ez*ez||1,t=Math.max(0,Math.min(1,((x-L[i])*ex+(z-L[i+1])*ez)/l2)),dx=x-L[i]-ex*t,dz=z-L[i+1]-ez*t;
      if(dx*dx+dz*dz<L[i+4]*L[i+4])return true}return false};
  const okT=typeof gxTreeOk==='function'?gxTreeOk:()=>true,dens=typeof GFXQ!=='undefined'&&GFXQ?GFXQ.treeDens:1;
  for(let i=0;i<n;i++){const x=c.trees[i*3],z=c.trees[i*3+1],r=hash2(x,z),s=4+r*5;if(hash2(x*0.7,z*1.3)>dens||nearRoad(x,z)||!okT(x,z))continue;
    const r2=hash2(z*1.7,x*0.3),ty=r2<0.22?1:0,m=ms[ty],k=cnt[ty]++,wk=ty?1:(0.8+hash2(x*2.1,z)*0.6),hk=ty?1.3:(0.7+r2*0.5);
    p.set(x-c.x,fixH(x,z,c.trees[i*3+2])-0.2,z-c.z);q.setFromAxisAngle(ax,r*6.28);sc.set(s*wk,s*hk,s*wk);mt.compose(p,q,sc);m.setMatrixAt(k,mt);
    tcol.setHSL(0.07+r*0.12,0.35,0.42+r2*0.18);tcol.r=0.8+tcol.r*0.4;tcol.g=0.8+tcol.g*0.4;tcol.b=0.8+tcol.b*0.4;m.setColorAt(k,tcol)}   // hər ağac bir az fərqli çalar (sarımtıl/göyümtül)
  let ys=0;for(let i=0;i<n;i++)ys+=c.trees[i*3+2];ys/=n;
  const g=new THREE.Group();ms.forEach((m,i)=>{m.count=cnt[i];m.position.set(c.x,0,c.z);if(!cnt[i])return;
    // ekrandan kənar çanklar çəkilmir: GPU buferləri ortaq, yalnız sərhəd sferası çanka aiddir
    const gg=new THREE.BufferGeometry();for(const k in m.geometry.attributes)gg.setAttribute(k,m.geometry.attributes[k]);
    gg.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,ys,0),CH*0.75+40);m.geometry=gg;m.frustumCulled=true;g.add(m)});scene.add(g);return g}
// Hər kadr: kameraya yaxın çankları qur/göstər, uzaqları gizlət və ya sil. Bir kadrda ən çox bir ağır iş.
function cityUpdate(cam){
  if(!CITY.ready||!scene)return;const now=performance.now();if(now-CITY.t<120)return;CITY.t=now;cityPrefetch(cam);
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
    if(d<FAR_ROAD){if(!c.mRoad&&c.roads)want(d-200,()=>c.mRoad=buildRoads(c));if(c.mRoad)c.mRoad.visible=true}
    else if(c.mRoad&&d>FAR_ROAD*1.5){scene.remove(c.mRoad);c.mRoad.traverse(o=>o.geometry&&!o.isInstancedMesh&&o.geometry.dispose());c.mRoad=null}else if(c.mRoad)c.mRoad.visible=false;
    if(d<FAR_TREE){if(!c.mTree&&c.trees.length&&C.roadsReady)want(d+300,()=>c.mTree=buildTrees(c));if(c.mTree)c.mTree.visible=true}else if(c.mTree)c.mTree.visible=false}
  if(best)best();
}
