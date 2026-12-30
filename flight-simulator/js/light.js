// =====================================================================
// İşıq və atmosfer: günün vaxtı, səma, hava perspektivi, bulud kölgəsi, rəng korreksiyası,
// aeroport/təyyarə işıqları, yaş səth, yağış/qar və kino kameraları.
// Tam ekran post-effekt YOXDUR: hər şey materialların öz şeyderində, ortaq uniformlarla hesablanır.
// =====================================================================
// ---- Günün vaxtı. zen/hor/mid/sunH: səma rəngləri (ekran rəngi); sky: görünən günəşin mövqeyi; sun: işıq/kölgə istiqaməti;
// lamp: süni işıqların gücü; dark: ay/alaqaranlıq (günəş kölgəsi yoxdur); cT/cB/cS: buludun üstü/altı/günəş tərəfi
const TOD={
  dawn:{name:'Günəş çıxışı',zen:[.23,.35,.55],mid:[.62,.63,.66],hor:[.80,.71,.66],sunH:[.99,.73,.47],sky:[.80,.045,-.45],sun:[.80,.10,-.45],sunCol:0xffbf8a,amb:.80,light:.95,tint:0xc9b6aa,sky2:0xa9b6cc,gnd:0x4d443c,venus:.55,lamp:.55,exp:1.16,cT:[.60,.58,.62],cB:[.40,.41,.48],cS:[.62,.40,.24]},
  morning:{name:'Səhər',zen:[.17,.34,.62],mid:[.47,.61,.76],hor:[.80,.80,.79],sunH:[.98,.89,.74],sky:[.62,.36,-.52],sun:[.62,.36,-.52],sunCol:0xffe0b8,amb:.70,light:1.02,tint:0xf3e6d8,sky2:0xb9cbe2,gnd:0x5a5040,venus:0,lamp:0,exp:1.14,cT:[.74,.76,.80],cB:[.50,.54,.61],cS:[.42,.36,.27]},
  day:{name:'Gündüz',zen:[.16,.33,.60],mid:[.43,.60,.79],hor:[.76,.82,.87],sunH:[.88,.90,.90],sky:[.4,.75,.3],sun:[.4,.75,.3],sunCol:0xfff4e4,amb:.80,light:1.14,tint:0xffffff,sky2:0xbcd0ea,gnd:0x5f5647,venus:0,lamp:0,exp:1.13,cT:[.80,.82,.85],cB:[.52,.56,.62],cS:[.34,.32,.28]},
  golden:{name:'Qızıl saat',zen:[.19,.33,.56],mid:[.56,.63,.70],hor:[.84,.77,.68],sunH:[1,.82,.55],sky:[-.80,.17,.42],sun:[-.80,.17,.42],sunCol:0xffcb92,amb:.74,light:1.12,tint:0xecd6bf,sky2:0xb3c0d6,gnd:0x5c4e3e,venus:.15,lamp:.12,exp:1.15,cT:[.68,.67,.69],cB:[.46,.47,.54],cS:[.56,.41,.25]},
  sunset:{name:'Gün batımı',zen:[.17,.25,.44],mid:[.55,.52,.57],hor:[.76,.60,.54],sunH:[1,.63,.34],sky:[-.86,.035,.36],sun:[-.86,.09,.36],sunCol:0xffa970,amb:.76,light:.92,tint:0xbba294,sky2:0x98a4c2,gnd:0x4a3f38,venus:.8,lamp:.6,exp:1.16,cT:[.50,.46,.53],cB:[.35,.35,.44],cS:[.66,.36,.18]},
  dusk:{name:'Alaqaranlıq',zen:[.055,.095,.21],mid:[.17,.23,.38],hor:[.30,.31,.41],sunH:[.72,.45,.33],sky:[-.86,-.075,.36],sun:[-.80,.32,.36],sunCol:0x93a2cc,amb:.62,light:.22,tint:0x5f6880,sky2:0x6f82ad,gnd:0x24242b,venus:.5,lamp:.92,exp:1.2,stars:.3,dark:1,cT:[.21,.23,.32],cB:[.14,.16,.23],cS:[.22,.13,.10]},
  // Gecə: "günəş" = ay (zəif, mavi), ulduzlu səma, şəhər/zolaq/təyyarə işıqları yanır
  night:{name:'Gecə',zen:[.010,.017,.042],mid:[.020,.030,.062],hor:[.046,.056,.090],sunH:[.060,.070,.105],sky:[-.35,.55,.5],sun:[-.35,.55,.5],sunCol:0x9fb4e0,amb:.78,light:.42,tint:0x2e374f,sky2:0x5d6d98,gnd:0x1a1915,venus:0,lamp:1,exp:1.15,stars:1,dark:1,night:1,cT:[.085,.098,.135],cB:[.042,.048,.068],cS:[.05,.058,.08]}
};
// ---- Hava. oc: buludluluq (0–1), hz/hH: duman (1/m, miqyas hündürlüyü m), fg/fH: yer dumanı qatı, sun: günəşin payı, cs: bulud kölgəsi, cir: lələkli bulud
const WXP={clear:{oc:0,hz:1.5e-5,hH:2600,sun:1,cs:.36,cir:.30},few:{oc:0,hz:2.1e-5,hH:2400,sun:1,cs:.42,cir:.5},cloudy:{oc:.82,hz:4.6e-5,hH:2200,sun:.34,cs:0,cir:.2},
  rain:{oc:.95,hz:2.4e-4,hH:1500,sun:.13,cs:0,cir:0,wet:1,rain:.65,lamp:.7,dk:.86},storm:{oc:1,hz:3.2e-4,hH:1700,sun:.06,cs:0,cir:0,wet:1,rain:1,lamp:.9,dk:.60,bolt:1},
  snow:{oc:.92,hz:3.6e-4,hH:1300,sun:.16,cs:0,cir:0,snow:1,lamp:.65,wet:.25},fog:{oc:.12,hz:2.6e-5,hH:2200,fg:4.4e-3,fH:170,sun:1,cs:0,cir:.4,wet:.4,lamp:.85}};
const wxP=()=>WXP[sel.wx]||WXP.few;
const isNight=()=>!!TOD[todKey].dark;
const lampK=()=>Math.max(TOD[todKey].lamp,wxP().lamp||0);         // süni işıqların gücü 0–1
const dirN=a=>new THREE.Vector3(...a).normalize();

// ================= ORTAQ UNIFORMLAR =================
// Float32Array dəyəri THREE tərəfindən klonlanmır → bütün materiallar eyni massivi oxuyur, hər kadr bir dəfə yenilənir.
const G_={sun:new Float32Array([0,1,0]),up:new Float32Array([0,1,0]),fs:new Float32Array(3),atm:new Float32Array(4),cam:new Float32Array(4),cs:new Float32Array(4),wx:new Float32Array(4)};
// atm: hz,hH,fg,fH · cam: x, hündürlük, z, açıq/qapalı · cs: x,z,1/ölçü,güc · wx: yaş, qar, işıq, bulud altı (m)
const CSH={S:256,R:52000,x:1e9,z:1e9,cv:document.createElement('canvas')};CSH.cv.width=CSH.cv.height=CSH.S;CSH.tex=new THREE.CanvasTexture(CSH.cv);
CSH.tex.generateMipmaps=false;CSH.tex.minFilter=THREE.LinearFilter;CSH.tex.clone=()=>CSH.tex;
const G_U={gSunV:{value:G_.sun},gUpV:{value:G_.up},gFogSun:{value:G_.fs},gAtm:{value:G_.atm},gCam:{value:G_.cam},gCs:{value:G_.cs},gWx:{value:G_.wx},tCsh:{value:CSH.tex}};
for(const k in THREE.ShaderLib){const u=THREE.ShaderLib[k].uniforms;if(u&&u.fogColor)Object.assign(u,G_U)}
const ATM_GLSL=`uniform vec3 gSunV,gUpV,gFogSun;uniform vec4 gAtm,gCam,gCs,gWx;
float atmTau(float h0,float dy,float d,float s,float H){float h1=max(h0+dy,-30.0);h0=max(h0,-30.0);float a=h1-h0;return s*d*(abs(a)<1.0?exp(-h0/H):(exp(-h0/H)-exp(-h1/H))*H/a);}
float atmT(float dy,float d){return atmTau(gCam.y,dy,d,gAtm.x,gAtm.y)+(gAtm.z>0.0?atmTau(gCam.y,dy,d,gAtm.z,gAtm.w):0.0);}
vec3 atmC(vec3 base,float mu){float m=max(mu,0.0);m*=m;return mix(base,gFogSun,m*m*0.85);}
`;
THREE.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vFogV;\n#ifdef VFOG\nvarying vec4 vFt;uniform vec3 fogColor;\n'+ATM_GLSL+'\n#endif\n#endif';   // VFOG: buludlarda duman təpə nöqtəsində hesablanır (üst-üstə düşən böyük lövhələr)
THREE.ShaderChunk.fog_vertex='#ifdef USE_FOG\nvFogV=mvPosition.xyz;\n#ifdef VFOG\n{float fd=length(vFogV);vec3 fv=vFogV/fd;vFt=vec4(atmC(fogColor,dot(fv,gSunV)),1.0-exp(-atmT(dot(fv,gUpV)*fd,fd)));}\n#endif\n#endif';
THREE.ShaderChunk.fog_pars_fragment=`#ifdef USE_FOG
uniform vec3 fogColor;varying vec3 vFogV;
#ifdef VFOG
varying vec4 vFt;
#endif
uniform float fogNear,fogFar;uniform sampler2D tCsh;
${ATM_GLSL}
#endif`;
// Hava perspektivi: hündürlüklə seyrələn eksponensial duman, günəş tərəfində isti işıqlanma; bulud kölgəsi yalnız bulud altındakı səthlərə düşür
THREE.ShaderChunk.fog_fragment=`#ifdef USE_FOG
{float fz=-vFogV.z,ff=smoothstep(fogNear,fogFar,fz);vec3 fc=fogColor;
#ifdef VFOG
if(gCam.w>0.5){ff=1.0-(1.0-ff)*(1.0-vFt.a);fc=vFt.rgb;}
#else
if(gCam.w>0.5){float fd=length(vFogV);vec3 fv=vFogV/fd;float dy=dot(fv,gUpV)*fd;
#ifndef NO_CS
if(gCs.w>0.0){vec2 wp=gCam.xz+(vFogV*mat3(viewMatrix)).xz;vec2 cu=(wp-gCs.xy)*gCs.z+0.5;float hy=gCam.y+dy;
if(hy<gWx.w)gl_FragColor.rgb*=1.0-gCs.w*texture2D(tCsh,cu).r*smoothstep(gWx.w,gWx.w-300.0,hy);}
#endif
ff=1.0-(1.0-ff)*exp(-atmT(dy,fd));fc=atmC(fogColor,dot(fv,gSunV));}
#endif
gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,ff);}
#endif`;
// ---- Rəng korreksiyası: ACES-dən sonra. Yüngül kontrast, azca soyuq kölgə, çox az isti işıq, qorunan kölgə detalı ----
THREE.ShaderChunk.tonemapping_pars_fragment+=`
vec3 fsGrade(vec3 c){float l=dot(c,vec3(0.2126,0.7152,0.0722));
c*=mix(vec3(0.965,0.996,1.045),vec3(1.014,1.0,0.982),smoothstep(0.10,0.70,l));
c=mix(c,c*c*(3.0-2.0*c),0.16);c+=vec3(0.010,0.012,0.016)*(1.0-smoothstep(0.0,0.22,l))*step(0.004,l);
return clamp(mix(vec3(dot(c,vec3(0.2126,0.7152,0.0722))),c,1.04),0.0,1.0);}`;
THREE.ShaderChunk.tonemapping_fragment='#if defined( TONE_MAPPING )\ngl_FragColor.rgb=fsGrade(toneMapping(gl_FragColor.rgb));\n#endif';

// ================= SƏMA =================
const SKY_FS=`uniform vec3 sunDir,zen,mid,hor,sunH,sunC,cirC,ocC;uniform vec4 kA,kB;uniform sampler2D tNoi;uniform float uT;varying vec3 vD;
${ATM_GLSL}
float h31(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
void main(){vec3 d=normalize(vD);float h=max(d.y,0.0),mu=dot(d,sunDir),m=max(mu,0.0);
 float az=dot(normalize(d.xz+vec2(1e-5)),normalize(sunDir.xz+vec2(1e-5)))*0.5+0.5;
 vec3 H=atmC(hor,mu);
 vec3 c=mix(H,mix(mid,mix(mid,sunH,0.45),pow(az,3.0)*kA.x),smoothstep(0.0,0.20,h));      // üfüq → orta zolaq
 c=mix(c,zen,1.0-exp(-h*mix(2.7,1.9,az*kA.x)));
 c+=vec3(0.20,0.085,0.10)*kA.y*pow(1.0-az,2.0)*smoothstep(0.02,0.11,h)*(1.0-smoothstep(0.12,0.34,h));   // Venera kəməri
 c=mix(c,zen*1.25+0.05*hor,kA.y*0.35*pow(1.0-az,2.0)*(1.0-smoothstep(0.0,0.07,h)));                       // Yerin kölgəsi
 float clr=1.0-kB.x;
 if(kB.y>0.0&&d.y>0.02){vec2 q=d.xz/(d.y+0.16);vec4 n1=texture2D(tNoi,q*vec2(0.055,0.16)+uT*0.00002),n2=texture2D(tNoi,q.yx*vec2(0.21,0.07)+n1.rg*0.05);
  float ci=smoothstep(0.50,0.95,n1.r*0.62+n2.g*0.46)*kB.y*smoothstep(0.03,0.22,d.y);c=mix(c,cirC+sunC*(0.10+0.5*pow(m,6.0))*(1.0-kA.z),ci*0.55*clr);}
 c=mix(c,ocC*(0.86+0.20*h)*(0.93+0.14*texture2D(tNoi,d.xz/(d.y+0.35)*0.05).r),kB.x);
 float dsc=smoothstep(0.99994,0.999975,mu)*step(0.0,d.y+0.02),low=1.0-kA.z;
 c+=sunC*(low*(0.05*pow(m,8.0)+0.15*pow(m,48.0)+0.42*pow(m,700.0))+kA.z*(0.05*pow(m,60.0)+0.16*pow(m,1800.0)))*clr*clr;
 c=mix(c,mix(vec3(1.0,0.985,0.94),vec3(0.93,0.94,0.90)*(0.8+0.2*texture2D(tNoi,d.xy*18.0).r),kA.z),dsc*clr);
 if(kA.w>0.0){vec3 q=floor(d*420.0);float s=h31(q),tw=fract(s*91.7);c+=mix(vec3(1.0,0.86,0.72),vec3(0.78,0.88,1.0),tw)*step(0.9972,s)*(0.18+0.82*tw*tw)*kA.w*smoothstep(0.03,0.30,d.y)*clr;}
 c+=vec3(0.55,0.60,0.75)*kB.z*(0.35+0.65*smoothstep(0.6,0.95,dot(d,normalize(vec3(sin(kB.w*7.0),0.25,cos(kB.w*7.0))))));                        // ildırım
 float dy=d.y<0.0008?0.0008:d.y,tau=gAtm.x*gAtm.y*exp(-max(gCam.y,-30.0)/gAtm.y)/dy;if(gAtm.z>0.0)tau+=gAtm.z*gAtm.w*exp(-max(gCam.y,-30.0)/gAtm.w)/dy;
 c=mix(c,atmC(hor,mu),d.y<0.0?1.0:(1.0-exp(-tau*(gAtm.z>0.0?1.15:0.75))));
 gl_FragColor=vec4(c/(1.0+max(vec3(0.0),c-0.92)*0.75)+(h31(d*917.0)-0.5)/200.0,1.0);}`;
const LX={b:null,ab:0,bolt:0,bt:4,bs:0,amb:null,vel:new THREE.Vector3(),pc:null,part:null,pl:[],poles:[],gn:0};
const cMix=(a,b,t)=>a.map((q,i)=>q+(b[i]-q)*t),lum3=a=>a[0]*.3+a[1]*.59+a[2]*.11;
// Səhnə qurulanda: səma, günəş, ətraf işıq, duman
function lightWorld(){
  const T=TOD[todKey],W=wxP(),sd=dirN(T.sky),ld=dirN(T.sun);sd.y=T.sky[1]/Math.hypot(...T.sky);
  U_Q.value=gq('wet',1)?1:0;LX.sky=sd;LX.ab=0;LX.part=null;LX.pl=[];LX.poles=[];LX.pc=null;CSH.x=1e9;
  const V=a=>({value:new THREE.Vector3(...a)}),sc=new THREE.Color(T.sunCol);
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,toneMapped:false,
    uniforms:Object.assign({sunDir:{value:sd},zen:V(T.zen),mid:V(T.mid),hor:V(T.hor),sunH:V(T.sunH),sunC:V([sc.r,sc.g,sc.b]),cirC:V(T.cT),ocC:V(T.hor),kA:{value:new THREE.Vector4(T.dark||todKey==='day'?(T.night?0:todKey==='dusk'?1:.15):1,T.venus,T.night?1:0,T.stars||0)},kB:{value:new THREE.Vector4(0,W.cir*gq('cir',1),0,0)},tNoi:{value:envNoise()},uT:{value:0}},G_U),
    vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:SKY_FS});
  const sky=new THREE.Mesh(new THREE.SphereGeometry(100000,48,24),m);sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky);window.sky=sky;
  scene.fog=new THREE.Fog(new THREE.Color(...T.hor),60000,190000);window.sunVec=ld;
  const hemi=new THREE.HemisphereLight(T.sky2,T.gnd,T.amb);scene.add(hemi);LX.amb=hemi;
  const sun=new THREE.DirectionalLight(T.sunCol,T.light);sun.castShadow=true;
  const SM=Math.min(renderer.capabilities.maxTextureSize>=8192&&!/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)?4096:2048,gq('shadow',4096));sun.shadow.mapSize.set(SM,SM);
  const S=sun.shadow.camera;S.left=-80;S.right=80;S.top=80;S.bottom=-80;S.near=10;S.far=3000;sun.shadow.bias=-0.0002;sun.shadow.normalBias=0.04;
  scene.add(sun);scene.add(sun.target);window.sun=sun;
  // Apron projektorları: kameraya ən yaxın dirəklərin real işığı (sayı sabitdir, şeyderlər yenidən qurulmur)
  if(T.lamp>.3)for(let i=0;i<gq('lamps',1);i++){const p=new THREE.PointLight(0xffe7c4,0,170,1.3);p.position.set(0,-9999,0);scene.add(p);LX.pl.push(p)}
  // Buludlu havada səmanın və işığın "hədəf" rəngləri: gərgin boz, günün vaxtının parlaqlığına bağlı
  const gl=lum3(cMix(T.hor,T.zen,.35))*(W.dk||1)+(T.night?.028:0),wm=T.dark?.25:.12,gr=[gl*(.97+wm*sc.r*.2),gl*1.0,gl*1.045];
  LX.b={T,W,gr,zen:T.zen,mid:T.mid,hor:T.hor,sunH:T.sunH,cs:[sc.r,sc.g,sc.b]};
  if(terrainMat)terrainMat=null;const tc=new THREE.Color(T.tint),td=1-W.oc*.24*(2-(W.dk||1));tc.multiplyScalar(td);if(W.oc>.5)tc.lerp(new THREE.Color(1,1,1).multiplyScalar(lum3([tc.r,tc.g,tc.b])),.45);
  terrainMat={color:tc};lightApply(0);return {T,sun,sunDir:ld}}
// Kamera buludların üstünə çıxanda (ab→1) göy açılır, günəş tam gücünü alır, aşağıda isə boz hava qalır
function lightApply(ab){const B=LX.b,{T,W}=B,oc=W.oc*(1-ab),U=sky.material.uniforms,dk=1-(1-(W.dk||1))*(1-ab);LX.ab=ab;LX.oc=oc;
  U.zen.value.set(...cMix(B.zen,B.gr,oc*.9).map(v=>v*dk));U.mid.value.set(...cMix(B.mid,B.gr,oc*.92).map(v=>v*dk));const lh=lum3(B.hor)*1.02,H=cMix(cMix(B.hor,B.gr,oc*.9).map(v=>Math.min(1,v*(oc>.4?1.04:1))),[lh*.985,lh,lh*1.02],W.fg?.6:0);U.hor.value.set(...H);U.ocC.value.set(...B.gr);
  U.sunH.value.set(...cMix(B.sunH,H,oc));U.kB.value.x=oc*.94;LX.fsB=cMix(B.sunH,H,Math.min(1,oc*1.05));G_.fs.set(LX.fsB);
  LX.fogC=H;LX.zenC=[U.zen.value.x,U.zen.value.y,U.zen.value.z];
  sun.intensity=T.light*(W.sun+(1-W.sun)*ab);LX.sunI=sun.intensity;LX.amb.intensity=T.amb*(1+oc*.12)*(dk*.5+.5);
  if(oc>.4)LX.amb.color.setRGB(...cMix([1,1,1],[B.gr[0]/gl3(B.gr),1,B.gr[2]/gl3(B.gr)],.6)).multiplyScalar(T.dark?.5:.86);else LX.amb.color.set(T.sky2);
  const F=scene.userData.fog0;if(F){F.c.setRGB(...H);F.z.copy(U.zen.value);F.h.copy(U.hor.value);F.m.copy(U.mid.value)}
  scene.fog.color.setRGB(...H);
  TER_U.sunCol.value.set(T.sunCol).multiplyScalar(T.night?.35:(1-oc)*(1-oc));TER_U.zen.value.setRGB(...LX.zenC);TER_U.hor.value.setRGB(...H)}
const gl3=a=>Math.max(.001,lum3(a));
// Bulud kölgələri xəritəsi: kameranın ətrafındakı buludların günəş istiqamətində yerə proyeksiyası (256², yalnız kamera 9 km uzaqlaşanda yenilənir)
function cloudShadow(cam){const s=LX.b.W.cs*(LX.b.T.dark?0:1)*gq('cs',1);G_.cs[3]=s*Math.min(1,window.sunVec.y*3.2);if(!s)return;
  if(Math.hypot(cam.x-CSH.x,cam.z-CSH.z)<9000)return;CSH.x=cam.x;CSH.z=cam.z;const S=CSH.S,k=S/CSH.R,x=CSH.cv.getContext('2d'),v=window.sunVec,kx=-v.x/Math.max(.22,v.y),kz=-v.z/Math.max(.22,v.y);
  x.globalCompositeOperation='source-over';x.fillStyle='#000';x.fillRect(0,0,S,S);x.globalCompositeOperation='lighten';
  for(const c of CLOUDS){const px=(c.x+kx*c.y-cam.x)*k+S/2,py=(c.z+kz*c.y-cam.z)*k+S/2,r=c.r*1.15*k;if(px<-r||py<-r||px>S+r||py>S+r)continue;const g=x.createRadialGradient(px,py,0,px,py,Math.max(1.5,r));g.addColorStop(0,'#fff');g.addColorStop(.55,'#ccc');g.addColorStop(1,'#000');x.fillStyle=g;x.beginPath();x.arc(px,py,Math.max(1.5,r),0,6.3);x.fill()}
  x.globalCompositeOperation='source-over';x.strokeStyle='#000';x.lineWidth=6;x.strokeRect(0,0,S,S);CSH.tex.needsUpdate=true;G_.cs[0]=CSH.x;G_.cs[1]=CSH.z;G_.cs[2]=1/CSH.R}
// Hər kadr (kamera yerləşəndən sonra)
const _lv=new THREE.Vector3(),_lm=new THREE.Matrix3();
function lightTick(dt,cam){if(!scene||!LX.b)return;const {T,W}=LX.b,elev=groundRef(cam);
  const top=W.oc>.4?[1250,2250]:[1e8,2e8],h=cam.y,ab=Math.min(1,Math.max(0,(h-top[0])/(top[1]-top[0])));
  if(Math.abs(ab-LX.ab)>.004||(ab===1||ab===0)&&ab!==LX.ab)lightApply(ab);
  camera.updateMatrixWorld();_lm.setFromMatrix4(camera.matrixWorldInverse);
  _lv.copy(LX.sky).applyMatrix3(_lm);G_.sun[0]=_lv.x;G_.sun[1]=_lv.y;G_.sun[2]=_lv.z;_lv.set(0,1,0).applyMatrix3(_lm);G_.up[0]=_lv.x;G_.up[1]=_lv.y;G_.up[2]=_lv.z;
  G_.atm[0]=W.hz;G_.atm[1]=W.hH;G_.atm[2]=W.fg||0;G_.atm[3]=W.fH||100;G_.cam[0]=cam.x;G_.cam[1]=cam.y-elev;G_.cam[2]=cam.z;G_.cam[3]=1;
  G_.wx[0]=W.wet||0;G_.wx[1]=W.snow||0;G_.wx[2]=lampK();G_.wx[3]=(W.oc>.4?900:1100)-elev;
  // günəş yer dumanından keçəndə zəifləyir (işıq təyyarənin olduğu hündürlükdə hesablanır)
  const ph=st?Math.max(0,st.y-elev):0,ft=W.fg?Math.exp(-W.fg*W.fH*Math.exp(-ph/W.fH)/Math.max(.2,window.sunVec.y)):1;sun.intensity=LX.sunI*(.12+.88*ft);
  cloudShadow(cam);sky.material.uniforms.uT.value=performance.now()/1000%5000;
  // ildırım: qısa, yumşaq işıqlanma
  if(W.bolt&&ab<.9){LX.bt-=dt;if(LX.bt<=0){LX.bt=5+Math.random()*11;LX.bolt=.5+Math.random()*.3;LX.bs=Math.random()*9}LX.bolt*=Math.exp(-dt*7);if(LX.bolt<.01)LX.bolt=0;
    sky.material.uniforms.kB.value.z=LX.bolt*(1-ab);sky.material.uniforms.kB.value.w=LX.bs;LX.amb.intensity=T.amb*(dkA(W))*(1+LX.bolt*1.1)}
  renderer.toneMappingExposure+=(T.exp-renderer.toneMappingExposure)*Math.min(1,dt*1.5);
  lampTick(cam);partTick(dt,cam)}
const dkA=W=>1.12*((W.dk||1)*.5+.5);
let _gr=0,_grT=0;function groundRef(cam){const n=performance.now();if(n-_grT>400){_grT=n;let b=null,bd=1e9;for(const a of [DEP,ARR]){if(!a||!a.ap||a.ap.virt)continue;const d=Math.hypot(a.ap.cx-cam.x,a.ap.cz-cam.z);if(d<bd){bd=d;b=a.ap}}const e=b&&bd<30000?b.elev:0;_gr=bd<30000?e:_gr*.8}return _gr}

// ================= İŞIQ NÖQTƏLƏRİ (zolaq, taksi yolu, dirək, təyyarə) =================
// Bir sahə = bir draw call. dir: işığın baxdığı tərəf (sıfır = hər tərəfə), prm: [ölçü, növ, faza, min. gündüz parlaqlığı]
// növ: 0 daimi · 1 mayak · 2 strob (qoşa) · 3 enmə işığı · 4 taksi işığı · 5 qaçan yaxınlaşma işığı
const LAMP_VS=`attribute vec3 color,dir;attribute vec4 prm;uniform vec4 gAtm,gCam,gWx;uniform vec3 gUpV;uniform vec4 uOn;uniform float uPx,uT;varying vec3 vC;varying float vH;
#include <common>
#include <logdepthbuf_pars_vertex>
float aT(float h0,float dy,float d,float s,float H){float h1=max(h0+dy,-30.0);h0=max(h0,-30.0);float a=h1-h0;return s*d*(abs(a)<1.0?exp(-h0/H):(exp(-h0/H)-exp(-h1/H))*H/a);}
void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);float d=length(mv.xyz);vec3 v=mv.xyz/d;float I=1.0;
 if(dot(dir,dir)>0.01){float c=dot(normalize(mat3(modelViewMatrix)*dir),-v);I=smoothstep(length(dir)-1.0,length(dir)-0.55,c);}
 float k=floor(prm.y+0.5),t=uT+prm.z;
 if(k<0.5)I*=uOn.x;else if(k<1.5)I*=uOn.y*step(fract(t),0.13);else if(k<2.5){float q=fract(t/1.35);I*=uOn.y*(step(q,0.045)+step(abs(q-0.13),0.022));}else if(k<3.5)I*=uOn.z;else if(k<4.5)I*=uOn.w;else I*=step(fract(uT*1.7-prm.z),0.07);
 float dy=dot(v,gUpV)*d,tau=aT(gCam.y,dy,d,gAtm.x,gAtm.y);if(gAtm.z>0.0)tau+=aT(gCam.y,dy,d,gAtm.z,gAtm.w)*0.55;
 I*=max(gWx.z,prm.w)*exp(-tau);vH=clamp(tau*0.35,0.0,0.6);
 vC=color*I*(0.45+0.55/(1.0+d/5000.0));gl_Position=projectionMatrix*mv;
 gl_PointSize=I<0.012?0.0:clamp(uPx*prm.x*(1.9+760.0/(d+22.0)),1.6*uPx,30.0*uPx)*(1.0+vH);if(I<0.012)gl_Position=vec4(2.0,2.0,2.0,1.0);
 #include <logdepthbuf_vertex>
}`;
const LAMP_FS=`varying vec3 vC;varying float vH;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
 #include <logdepthbuf_fragment>
 float r=length(gl_PointCoord-0.5)*2.0;if(r>1.0)discard;float core=exp(-r*r*26.0),halo=exp(-r*r*5.0)*(0.25+vH*0.35)*(1.0-r);
 gl_FragColor=vec4(mix(vC,vec3(max(vC.r,max(vC.g,vC.b))),core*0.55)*core*1.35+vC*halo,1.0);}`;
const LAMP_T={value:0},LAMP_PX={value:1};
function lampMat(on){return new THREE.ShaderMaterial({uniforms:Object.assign({uOn:{value:on||new THREE.Vector4(1,1,1,1)},uT:LAMP_T,uPx:LAMP_PX},{gAtm:G_U.gAtm,gCam:G_U.gCam,gWx:G_U.gWx,gUpV:G_U.gUpV}),vertexShader:LAMP_VS,fragmentShader:LAMP_FS,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,fog:false})}
let LAMP_M=null;
// L: [x,y,z, r,g,b, dx,dy,dz, ölçü,növ,faza,gündüz]...
function lampField(L,mat){const n=L.length,p=new Float32Array(n*3),c=new Float32Array(n*3),d=new Float32Array(n*3),q=new Float32Array(n*4);
  L.forEach((a,i)=>{for(let k=0;k<3;k++){p[i*3+k]=a[k];c[i*3+k]=a[3+k];d[i*3+k]=a[6+k]||0}q[i*4]=a[9]||1;q[i*4+1]=a[10]||0;q[i*4+2]=a[11]||0;q[i*4+3]=a[12]||0});
  const g=new THREE.BufferGeometry(),A=(k,v,s)=>g.setAttribute(k,new THREE.BufferAttribute(v,s));A('position',p,3);A('color',c,3);A('dir',d,3);A('prm',q,4);
  const m=new THREE.Points(g,mat||(LAMP_M||(LAMP_M=lampMat())));m.frustumCulled=false;m.renderOrder=3;m.userData.lamp=1;return m}
const LC={w:[1,.93,.78],W:[1,.98,.94],y:[1,.72,.22],r:[1,.10,.07],g:[.12,1,.42],G:[.16,.95,.38],b:[.13,.30,1],s:[1,.84,.60]};
// Yaş səthdə işığın uzanan əksi: işığın altından kameraya tərəf yerə yatan zolaq
function wetGlow(P,y){if(!(wxP().wet>.5)||!gq('wet',1)||lampK()<.3||!P.length)return null;const n=P.length,ps=new Float32Array(n*12),co=new Float32Array(n*12),q=new Float32Array(n*8),ix=[];
  P.forEach((a,i)=>{for(let k=0;k<4;k++){ps.set([a[0],y,a[2]],(i*4+k)*3);co.set([a[3],a[4],a[5]],(i*4+k)*3);q[(i*4+k)*2]=k&1?1:-1;q[(i*4+k)*2+1]=k>>1}const b=i*4;ix.push(b,b+1,b+2,b+1,b+3,b+2)});
  const hs=new Float32Array(n*4);P.forEach((a,i)=>{for(let k=0;k<4;k++)hs[i*4+k]=Math.max(.4,a[1]-y)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(ps,3));g.setAttribute('color',new THREE.BufferAttribute(co,3));g.setAttribute('q',new THREE.BufferAttribute(q,2));g.setAttribute('hs',new THREE.BufferAttribute(hs,1));g.setIndex(ix);
  if(!LX.wetM)LX.wetM=new THREE.ShaderMaterial({uniforms:{gCam:G_U.gCam,gAtm:G_U.gAtm,gWx:G_U.gWx,tNoi:{value:envNoise()}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false,fog:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8,
    vertexShader:`attribute vec3 color;attribute vec2 q;attribute float hs;uniform vec4 gCam,gAtm,gWx;varying vec3 vC;varying vec2 vQ,vW;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vec3 w=(modelMatrix*vec4(position,1.0)).xyz;vec2 t=cameraPosition.xz-w.xz;float D=length(t),ch=max(0.5,cameraPosition.y-w.y);t/=D;
 float mir=D*hs/(ch+hs),len=clamp(D*0.10+hs*1.5,2.0,60.0),wd=clamp(0.25+D*0.004+hs*0.05,0.3,2.6);
 vec2 o=t*(mir+(q.y-0.35)*len)+vec2(-t.y,t.x)*q.x*wd;w.xz+=o;vW=w.xz;vQ=vec2(q.x,q.y);vC=color*gWx.z*exp(-D*(gAtm.x+gAtm.z*0.5))*(1.0-smoothstep(500.0,1600.0,D))*(1.0-smoothstep(0.05,0.6,ch/max(D,1.0)));
 vec4 mv=viewMatrix*vec4(w,1.0);mv.xyz*=0.995;gl_Position=projectionMatrix*mv;
 #include <logdepthbuf_vertex>
}`,fragmentShader:`uniform sampler2D tNoi;varying vec3 vC;varying vec2 vQ,vW;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
 #include <logdepthbuf_fragment>
 float a=(1.0-vQ.x*vQ.x)*smoothstep(0.0,0.35,vQ.y)*(1.0-smoothstep(0.35,1.0,vQ.y));a*=a*(0.45+0.9*texture2D(tNoi,vW/9.0).g);gl_FragColor=vec4(vC*a*0.50,1.0);}`});
  const m=new THREE.Mesh(g,LX.wetM);m.frustumCulled=false;m.renderOrder=3;return m}
// Zolaq işıqları (ICAO Əlavə 14 sxemi): kənar, mərkəz, astana, son, toxunma zonası, yaxınlaşma + qaçan işıqlar. Yerli koordinat: z zolaq boyu
function rwyLamps(A,g){const L=[],h=A.len/2,w=A.wid/2+3,ex=A.extra;
  for(let z=-h;z<=h;z+=60)for(const s of [-1,1])for(const e of [1,-1]){   // e: işığın baxdığı tərəf; e=+1 → +z-dən gələn pilot −z-ə gedir
    const left=z*e+h;L.push([s*w,.95,z,...(left<600?LC.y:LC.w),0,.04,e*.72,1,0,0,.0])}
  for(let z=-h+30;z<h;z+=30)for(const e of [1,-1]){const left=z*e+h;L.push([0,.25,z,...(left<300?LC.r:left<900&&Math.round(z/30)&1?LC.r:LC.W),0,.05,e*.8,.62,0,0,0])}
  for(const e of [1,-1]){for(let i=-8;i<=8;i++){L.push([i*A.wid/16,.5,e*(h+1),...LC.g,0,.04,e*.72,.9,0,0,0]);if(!(i%2))L.push([i*A.wid/16,.4,-e*(h+1),...LC.r,0,.04,e*.72,.9,0,0,0])}
    if(!ex)for(let d=60;d<=900;d+=60)for(const s of [-1,1])for(let k=0;k<3;k++)L.push([s*(9+k*1.5),.25,e*(h-d),...LC.W,0,.05,e*.8,.6,0,0,0]);
    for(let i=0;i<29;i++){const z=e*(h+60+i*30);for(let j=-2;j<=2;j++)L.push([j*1.1,1.3,z,...LC.W,0,.05,e*.66,.95,0,0,.10]);if(i===8)for(let j=-7;j<=7;j++)if(Math.abs(j)>1)L.push([j*2.1,1.3,z,...LC.W,0,.05,e*.66,.95,0,0,.10]);
      if(i<9)for(const s of [-1,1])for(let k=0;k<2;k++)L.push([s*(9+k*1.5),1.3,z,...LC.r,0,.05,e*.66,.8,0,0,0]);
      L.push([0,1.6,z,...LC.W,0,.05,e*.72,2.1,5,-i/29,.35])}}
  g.add(lampField(L));const r=wetGlow(L.filter((a,i)=>a[10]!==5&&a[9]>.8&&Math.abs(a[2])<h+5),.3);if(r)g.add(r)}
// Aeroportun qalan işıqları: taksi yolu (mavi kənar, yaşıl ox), projektor dirəkləri, terminal ətrafı
function apLamps(A,o){const L=[],y=A.elev,O=o.O,P=[];
  for(const p of o.blue)L.push([p.x-O.x,.62,p.z-O.z,...LC.b,0,0,0,.72,0,0,0]);
  let ac=0;for(const t of (A.layout.taxiways||[])){const pts=t.pts.map(W2);for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b.x-a.x,b.z-a.z);for(let d=12-ac%24;d<l;d+=24){if(d<0)continue;const x=a.x+(b.x-a.x)*d/l,z=a.z+(b.z-a.z)*d/l;if(!o.onRw(x,z,6))L.push([x-O.x,.22,z-O.z,...LC.G,0,0,0,.5,0,0,0])}ac+=l}}
  for(const p of o.poles){const a=[p.x-O.x,28.2,p.z-O.z,...LC.s,0,0,0,2.7,0,0,0];L.push(a);P.push([a[0],14,a[2],a[3],a[4],a[5]]);LX.poles.push({x:p.x,y:y+27,z:p.z})}
  for(const b of A.layout.buildings||[])if(b.kind==='terminal'){const pts=b.poly.map(W2);for(let i=1;i<pts.length;i++){const a=pts[i-1],c=pts[i],l=Math.hypot(c.x-a.x,c.z-a.z);for(let d=15;d<l;d+=30){const x=a.x+(c.x-a.x)*d/l,z=a.z+(c.z-a.z)*d/l,G=A.gmask;if(G){const rx=x-A.cx,rz=z-A.cz;let gr=false;for(const [i,j] of [[14,0],[-14,0],[0,14],[0,-14]])if(G.M.ok(rx*A.ux+rz*A.uz+G.hl+i,-rx*A.uz+rz*A.ux+G.hw+j))gr=true;if(gr)continue}P.push([x-O.x,6,z-O.z,.62,.50,.34])}}}
  if(L.length){const m=lampField(L);m.position.set(O.x,y,O.z);scene.add(m)}
  const r=wetGlow(P,.25);if(r){r.position.set(O.x,y,O.z);scene.add(r)}
  if(A.fl)floodMap(A,o.poles)}
// Projektorların yerdəki işığı: apronun üstündə bir dəfə çəkilən işıq xəritəsi (real vaxtda heç nə hesablanmır)
const U_Q={value:1};   // 0 = Low profili: yaş səth və bulud şeyderinin ucuz yolu
const FL_0=new THREE.DataTexture(new Uint8Array(4),1,1,THREE.RGBAFormat);
function floodUniform(A){return A.fl={tex:{value:FL_0},box:{value:new THREE.Vector4(0,0,0,0)}}}
function floodMap(A,poles){if(lampK()<.1)return;const tm=(A.layout.buildings||[]).filter(b=>b.kind==='terminal').map(b=>b.poly.map(W2));let a=1e9,b=1e9,c=-1e9,d=-1e9;const ext=(x,z)=>{a=Math.min(a,x);c=Math.max(c,x);b=Math.min(b,z);d=Math.max(d,z)};
  poles.forEach(p=>ext(p.x,p.z));tm.forEach(P=>P.forEach(p=>ext(p.x,p.z)));if(c<a)return;a-=140;b-=140;c+=140;d+=140;const S=MOBILE?512:1024,k=S/Math.max(c-a,d-b),cv=document.createElement('canvas');cv.width=cv.height=S;const x=cv.getContext('2d');
  x.fillStyle='#000';x.fillRect(0,0,S,S);x.globalCompositeOperation='lighter';
  for(const p of poles){const px=(p.x-a)*k,py=(p.z-b)*k,r=115*k,g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(255,255,255,.62)');g.addColorStop(.22,'rgba(255,255,255,.44)');g.addColorStop(.55,'rgba(255,255,255,.14)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(px-r,py-r,2*r,2*r)}
  x.lineJoin='round';for(const [w,al] of [[90,.07],[56,.10],[28,.14]]){x.lineWidth=w*k;x.strokeStyle=`rgba(255,255,255,${al})`;for(const P of tm){x.beginPath();P.forEach((p,i)=>x[i?'lineTo':'moveTo']((p.x-a)*k,(p.z-b)*k));x.stroke()}}
  const t=new THREE.CanvasTexture(cv);t.flipY=false;A.fl.tex.value=t;A.fl.box.value.set(a,b,k/S,1);LX.floodT=t}
// Yaş/qarlı/işıqlandırılmış səth: MeshStandard yer materiallarına əlavə. o: {w: dünya xz ifadəsi, fl, snow}
function groundFx(sh,o){sh.uniforms.uQ=U_Q;if(o.fl){sh.uniforms.tFl=o.fl.tex;sh.uniforms.uFl=o.fl.box}
  sh.vertexShader='varying vec2 vGw;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGw=(modelMatrix*vec4(position,1.0)).xz;');
  sh.fragmentShader='varying vec2 vGw;'+(o.fl?'uniform sampler2D tFl;uniform vec4 uFl;':'')+'uniform float uQ;float gPud;\n'+sh.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
gPud=0.0;if(uQ<0.5){gPud=0.25*gWx.x;diffuseColor.rgb=mix(diffuseColor.rgb*(1.0-gWx.x*0.38),vec3(0.80,0.83,0.87),gWx.y*clamp(${(o.snow||.3).toFixed(2)}+(texture2D(tNoi,vGw/43.0).r-0.5)*1.5,0.0,0.92));}
else if(gWx.x+gWx.y>0.0){vec4 g1=texture2D(tNoi,vGw/43.0),g2=texture2D(tNoi,vGw/187.0),g3=texture2D(tNoi,vGw/5.0);gPud=smoothstep(0.50,0.74,g1.g*0.62+g2.r*0.42)*gWx.x;
 diffuseColor.rgb*=1.0-gWx.x*(0.34+0.16*gPud);
 float sn=gWx.y*clamp(${(o.snow||.3).toFixed(2)}+(g1.r-0.5)*0.9+(g2.g-0.5)*0.8+(g3.g-0.5)*0.5,0.0,0.92);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.80,0.83,0.87),sn);gPud*=1.0-sn;}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,mix(0.42,0.07,gPud),gWx.x);')
   .replace('#include <emissivemap_fragment>',o.fl?'#include <emissivemap_fragment>\nif(uFl.w>0.5){vec2 fu=(vGw-uFl.xy)*uFl.z;if(fu.x>0.0&&fu.y>0.0&&fu.x<1.0&&fu.y<1.0)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.0,0.90,0.73)*texture2D(tFl,fu).r*gWx.z*0.60;}':'#include <emissivemap_fragment>')}
// Aeroport binaları: gecə pəncərələrin bir hissəsi işıqlı (şüşə = teksturada tünd sahə); nx,ny: teksturadakı bölmə sayı
function winGlow(m,nx,ny,share){m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
{float gl=1.0-smoothstep(0.30,0.50,dot(texture2D(map,vUv).rgb,vec3(0.3,0.6,0.1)));vec2 c=floor(vUv*vec2(${nx.toFixed(1)},${ny.toFixed(1)}));float h=fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453),h2=fract(h*91.7);
 totalEmissiveRadiance+=gl*step(h,${share.toFixed(2)})*mix(vec3(1.0,0.78,0.50),vec3(0.92,0.95,1.0),step(0.86,h2))*(0.09+0.24*h2*h2)*gWx.z*smoothstep(0.1,0.5,gWx.z);}`)};m.customProgramCacheKey=()=>'win'+nx+ny+share;return m}
// Maşın faraları: qabaqdakı yerə düşən işıq + iki fara nöqtəsi (yalnız işıqlar yananda)
function gseBeam(o){if(o.userData.beam||lampK()<.3)return;const bb=new THREE.Box3(),q=o.quaternion.clone(),p=o.position.clone();o.quaternion.identity();o.position.set(0,0,0);o.updateMatrixWorld(true);bb.setFromObject(o);o.position.copy(p);o.quaternion.copy(q);o.updateMatrixWorld(true);
  const z=Math.max(-14,bb.min.z),w=Math.min(1.1,(bb.max.x-bb.min.x)*.32);
  if(!LX.bmG){const g=new THREE.PlaneGeometry(7,17);g.rotateX(-Math.PI/2);g.translate(0,.3,-9.2);LX.bmG=g;const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d'),im=x.createImageData(64,128);
    for(let j=0;j<128;j++)for(let i=0;i<64;i++){const v=1-j/127,u=(i-31.5)/32,wd=.22+v*.75,a=Math.exp(-Math.pow(u/wd,2)*2.6)*Math.pow(1-v,1.3)*Math.min(1,v*9)*(1-Math.pow(Math.abs(u),4));const k=(j*64+i)*4;im.data[k]=255*a;im.data[k+1]=235*a;im.data[k+2]=195*a;im.data[k+3]=255}x.putImageData(im,0,0);
    LX.bmM=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,toneMapped:false,opacity:.34,polygonOffset:true,polygonOffsetFactor:-9,polygonOffsetUnits:-9})}
  const b=new THREE.Group(),m=new THREE.Mesh(LX.bmG,LX.bmM);m.renderOrder=3;b.add(m,lampField([[-w,.8,0,...LC.w,0,0,-.6,1,0,0,0],[w,.8,0,...LC.w,0,0,-.6,1,0,0,0],[-w,.9,bb.max.z-z,...LC.r,0,0,.6,.55,0,0,0],[w,.9,bb.max.z-z,...LC.r,0,0,.6,.55,0,0,0]]));b.position.z=z;b.userData.keep=1;b.children.forEach(c=>c.userData.keep=1);o.add(b);o.userData.beam=b}
// Təyyarə işıqları real yerlərində və real baxış bucaqları ilə: sol qırmızı, sağ yaşıl, quyruq ağ, mayak üst/alt, qoşa strob, qanad kökü enmə işıqları, burun taksi işığı
function acLamps(g,ud,A,tl,tr,topY,yOff){const on=new THREE.Vector4(0,0,0,0),z0=-A.L/2,L=[],by=-yOff+A.H*.13,wx=A.door.r+.7,wy=-yOff+A.H*.2;
  L.push([tl.x,tl.y,tl.z,...LC.r,-.15,0,-.15,1.05,0,0,.22],[tr.x,tr.y,tr.z,...LC.G,.15,0,-.15,1.05,0,0,.22],[0,-yOff+A.H*.36,A.L/2-.3,...LC.W,0,0,.78,.8,0,0,.2],
    [0,topY+.15,0,...LC.r,0,0,0,1.5,1,0,.5],[0,by,A.L*.03,...LC.r,0,0,0,1.5,1,.5,.5],
    [tl.x+.05,tl.y,tl.z+.35,...LC.W,0,0,0,1.9,2,0,.6],[tr.x-.05,tr.y,tr.z+.35,...LC.W,0,0,0,1.9,2,0,.6],[0,-yOff+A.H*.37,A.L/2-.1,...LC.W,0,0,.7,1.4,2,0,.5],
    [-wx,wy,z0+A.L*.36,...LC.W,0,-.03,-.86,3.1,3,0,.85],[wx,wy,z0+A.L*.36,...LC.W,0,-.03,-.86,3.1,3,0,.85],[-.25,-yOff+A.H*.13,z0+A.gs.nose,...LC.w,0,0,-.8,1.7,4,0,.6],[.25,-yOff+A.H*.13,z0+A.gs.nose,...LC.w,0,0,-.8,1.7,4,0,.6]);
  const m=lampField(L,lampMat(on));m.userData.keep=1;m.raycast=()=>{};g.add(m);ud.lamps=on;ud.tips=[tl,tr]}
function lampTick(cam){const dp=renderer.getPixelRatio();LAMP_T.value=performance.now()/1000%3600;LAMP_PX.value=dp;const P=LX.pl;
  if(P.length){const k=lampK(),t=st||cam;LX.poles.forEach(p=>p.d=Math.hypot(p.x-t.x,p.z-t.z)+Math.hypot(p.x-cam.x,p.z-cam.z)*.4);const n=LX.poles.length>P.length?[...LX.poles].sort((a,b)=>a.d-b.d):LX.poles;
    P.forEach((l,i)=>{const p=n[i];if(p&&p.d<900){l.position.set(p.x,p.y,p.z);l.intensity=.38*k}else l.intensity=0})}
  if(plane&&plane.userData.lamps&&st){const o=plane.userData.lamps,agl=st.y-groundH(st.x,st.z),run=!st.taxi||!['board','deboard','dock'].includes(st.taxi.stage);
    o.x=1;o.y=run?1:0;o.z=(st.air||!st.taxi)&&agl<3050?1:0;o.w=!st.air||st.gearA>.95&&agl<900?(run?1:0):0;
    const l=plane.userData.land;if(l){l.intensity=o.z?1.1+2.6*k0():o.w?.8*k0():0;l.getWorldPosition(_lv);const U=TER_U.lp.value;U.set(_lv.x,_lv.y,_lv.z,agl<700?l.intensity*k0():0);l.target.getWorldPosition(TER_U.ld.value).sub(_lv).normalize()}}}
const k0=()=>Math.max(0,lampK()-.1);

// ================= YAĞIŞ / QAR =================
function partBuild(){const W=wxP(),sn=!!W.snow,n=Math.round((sn?W.snow*2600:W.rain*2600)*gq('part',1)),B=sn?46:54,R=mulberry(9),p=new Float32Array(n*(sn?3:6)),e=new Float32Array(n*(sn?1:2));
  for(let i=0;i<n;i++){const a=[(R()-.5)*B,(R()-.5)*B,(R()-.5)*B];if(sn){p.set(a,i*3);e[i]=R()}else{p.set(a,i*6);p.set(a,i*6+3);e[i*2+1]=1}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('e',new THREE.BufferAttribute(e,1));
  const c=lum3(LX.b.gr),m=new THREE.ShaderMaterial({uniforms:{uO:{value:new THREE.Vector3()},uV:{value:new THREE.Vector3()},uK:{value:0},uN:{value:0},uPx:LAMP_PX,uC:{value:new THREE.Color(Math.min(1,c*1.5+.10),Math.min(1,c*1.52+.11),Math.min(1,c*1.56+.13))}},transparent:true,depthWrite:false,toneMapped:false,fog:false,
   vertexShader:`attribute float e;uniform vec3 uO,uV;uniform float uK,uN,uPx;varying float vA;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vec3 q=mod(position+uO,${B.toFixed(1)})-${(B/2).toFixed(1)};float d=length(q);${sn?'':'q+=uV*e;'}
 vA=uK*smoothstep(2.4+uN,6.0+uN,d)*(1.0-smoothstep(${(B*.32).toFixed(1)},${(B*.5).toFixed(1)},d))${sn?'*(0.45+0.55*e)':'*(1.0-e*0.85)'};
 gl_Position=projectionMatrix*viewMatrix*vec4(q+cameraPosition,1.0);${sn?'gl_PointSize=uPx*clamp((26.0+22.0*e)/d,1.2,7.0);':''}
 #include <logdepthbuf_vertex>
}`,fragmentShader:`uniform vec3 uC;varying float vA;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
 #include <logdepthbuf_fragment>
 float a=vA;${sn?'float r=length(gl_PointCoord-0.5)*2.0;a*=1.0-smoothstep(0.35,1.0,r);':''}if(a<0.01)discard;gl_FragColor=vec4(uC,a);}`});
  const o=sn?new THREE.Points(g,m):new THREE.LineSegments(g,m);o.frustumCulled=false;o.renderOrder=5;scene.add(o);return {o,m,sn,B,off:new THREE.Vector3()}}
function partTick(dt,cam){const W=wxP();if(!W.rain&&!W.snow||!gq('part',1))return;const P=LX.part||(LX.part=partBuild()),u=P.m.uniforms;u.uN.value=ckMode()?5:0;   // kokpitdə damcılar kabinənin içində görünmür
  if(!LX.pc){LX.pc=cam.clone();LX.vel.set(0,0,0)}
  _lv.copy(cam).sub(LX.pc);LX.pc.copy(cam);const jump=_lv.length()>60||dt<=0;if(!jump)LX.vel.lerp(_lv.divideScalar(Math.max(dt,.004)),.25);
  const fall=P.sn?[1.2,-1.5,.7]:[2.2,-8.5,1.1],k=(W.rain||W.snow)*(1-Math.min(1,Math.max(0,(cam.y-950)/500)));u.uK.value=k*(P.sn?.85:.5);P.o.visible=k>.02;if(!P.o.visible)return;
  // damcı/dənə sahəsi: düşmə sürəti − kamera sürəti
  const V=LX.vel,rx=fall[0]-V.x,ry=fall[1]-V.y,rz=fall[2]-V.z;P.off.x+=rx*dt;P.off.y+=ry*dt;P.off.z+=rz*dt;const B=P.B,md=v=>((v%B)+B)%B;P.off.set(md(P.off.x),md(P.off.y),md(P.off.z));
  u.uO.value.copy(P.off);const l=Math.hypot(rx,ry,rz),s=Math.min(.035,2.6/l);u.uV.value.set(-rx*s,-ry*s,-rz*s)}

// ================= KİNO KAMERALARI =================
// 0 arxadan · 1/2 kokpit · 3 kənardan · 4 360° · 5 qanad · 6 kino (avtomatik kadrlar) · 7 yaxınlaşma (zolağın qabağından) · 8 eniş (zolaq kənarı)
const CAM={m:-1,off:new THREE.Vector3(),look:new THREE.Vector3(),fov:60,roll:0,bl:1,p0:new THREE.Vector3(),q0:new THREE.Quaternion(),f0:60,sh:-1,sT:0,sp:new THREE.Vector3(),yaw:0,el:0};
const _cp=new THREE.Vector3(),_cl=new THREE.Vector3(),_cq=new THREE.Quaternion();
const isSpot=m=>m===7||m===8;
function camSpot(m,o,l){ // zolaq kənarındakı/altındakı nöqtə; aeroport uzaqdadırsa null
  let R=null,bd=1e9;for(const r of [ARR,DEP]){if(!r||!r.ap||r.ap.virt)continue;const d=Math.hypot(r.ap.cx-st.x,r.ap.cz-st.z);if(d<bd){bd=d;R=r}}if(!R||bd>14000)return null;
  const A=R.ap,sx=-R.uz,sz=R.ux,al=(st.x-R.tx)*R.ux+(st.z-R.tz)*R.uz;
  if(m===7&&al<700){const d=-650;if(al<-6500)return null;o.set(R.tx+R.ux*d+sx*95,0,R.tz+R.uz*d+sz*95);o.y=Math.max(groundH(o.x,o.z),A.elev-20)+5}
  else{const d=al<900?420:al<A.len*.62?A.len*.55:A.len*.9;o.set(R.tx+R.ux*d-sx*(A.wid/2+62),A.elev+3.2,R.tz+R.uz*d-sz*(A.wid/2+62))}
  const D=o.distanceTo(l);return Math.max(6,Math.min(48,2*Math.atan(ac.L*(m===7?.95:.85)/D)*180/Math.PI))}
const KINO=[[2.45,.05,1.05,38,.05],[.55,.22,1.5,34,-.045],[3.5,-.05,1.25,42,.03],[1.45,.02,1.15,36,.06],[5.4,.32,1.9,30,-.04],[2.9,.12,.8,46,-.05]];   // yaw, el, məsafə, fov, sürüşmə
function camTick(dt,snap){
  const ck=ac.L/37.6,m=camMode,w=timeScale>1;let hard=snap||w||look.active()||m===4;
  if(m!==4&&!look.active()&&performance.now()-look.t>2500){const f=Math.exp(-dt*1.2);look.yaw*=f;look.pitch*=f;look.dist=1+(look.dist-1)*f}
  if(CAM.m!==m){if(CAM.m>=0&&CAM.m!==1&&CAM.m!==2&&!snap&&!isSpot(m)&&!isSpot(CAM.m)&&m!==5&&CAM.m!==5){CAM.bl=0;CAM.p0.copy(camera.position).sub(plane.position);CAM.q0.copy(camera.quaternion);CAM.f0=camera.fov}else CAM.bl=1;CAM.m=m;hard=true;CAM.sh=-1}
  let fov=60,roll=0,near=.5;_cl.set(st.x,st.y+5*Math.min(1.6,ck),st.z);
  if(m===5&&plane.userData.tips){ // qanad: gövdədən qanadın ucuna
    const s=-1,t=plane.userData.tips[0],r=ac.door.r;plane.updateMatrixWorld();_cp.set(s*(r+.55),Math.max(t.y*.35,0)+r*.62+.35,t.z*.35+ac.L*.055);const px=_cp.x,py=_cp.y,pz=_cp.z;plane.localToWorld(_cp);
    const a=look.yaw,b=look.pitch;_cl.set(t.x-px,t.y-py+.6,t.z-pz-ac.L*.10).normalize();const az=Math.atan2(_cl.x,_cl.z)+a,el=Math.asin(_cl.y)-b*.7;_cl.set(px+Math.sin(az)*Math.cos(el)*10,py+Math.sin(el)*10,pz+Math.cos(az)*Math.cos(el)*10);plane.localToWorld(_cl);
    camera.position.copy(_cp);camera.up.set(0,1,0).applyQuaternion(plane.quaternion);camera.lookAt(_cl);camera.up.set(0,1,0);camera.fov=62;camera.near=.12;camPos.copy(_cp);return}
  if(isSpot(m)){const f=camSpot(m,_cp,_cl);if(f){if(CAM.sh!==m||camPos.distanceTo(_cp)>1)CAM.look.copy(_cl);CAM.sh=m;CAM.look.lerp(_cl,w?1:1-Math.exp(-dt*7));camPos.copy(_cp);camera.position.copy(_cp);camera.lookAt(CAM.look);camera.fov=f;camera.near=.5;return}}
  let b;if(m===6||isSpot(m)){CAM.sT+=dt;if(CAM.sh<0||CAM.sh>=KINO.length||CAM.sT>11){CAM.sh=(CAM.sh+1)%KINO.length;CAM.sT=0;hard=true}const k=KINO[CAM.sh],q=CAM.sT-5.5;b=[st.yaw+k[0]+k[4]*q*.35,k[1]+(st.air?0:.06),75*k[2]];fov=k[3];b[2]*=60/(fov+18)}
  else b=m===3?[st.yaw+.6+Math.PI/2,.114,70.5]:m===4?[st.yaw+2.4,.3,75]:[st.yaw,.249,56.8];
  const lag=m===0?2.6:3.4,e=hard?1:1-Math.exp(-dt*lag);CAM.yaw+=angDiff(b[0],CAM.yaw)*e;CAM.el+=(b[1]-CAM.el)*e;
  // ətalət: istiqamət və məsafə təyyarəyə nisbətən yumşaq izləyir; sürətlənəndə kamera bir az geri qalır
  const acc=st.air||st.spd>5?Math.min(1,Math.max(-1,(st.spd-(CAM.v===undefined?st.spd:CAM.v))*.12)):0;CAM.v=hard?st.spd:(CAM.v===undefined?st.spd:CAM.v+(st.spd-CAM.v)*(1-Math.exp(-dt*.8)));
  const az=CAM.yaw+look.yaw,el=clamp(CAM.el+look.pitch-(m===0&&st.air?st.pitch*.35:0),-.08,1.45),r=b[2]*ck*look.dist*(1+(m===0?acc*.10:0));
  _cp.set(Math.sin(az)*Math.cos(el)*r,Math.sin(el)*r,Math.cos(az)*Math.cos(el)*r);camPos.set(st.x+_cp.x,st.y+_cp.y,st.z+_cp.z);
  const gh=groundH(camPos.x,camPos.z)+(m===6?1.6:3);if(camPos.y<gh)camPos.y=gh;
  CAM.roll=hard?0:CAM.roll+(((m===0&&st.air)?st.roll*.10:0)-CAM.roll)*(1-Math.exp(-dt*2));
  camera.position.copy(camPos);camera.lookAt(_cl);if(CAM.roll)camera.rotateZ(-CAM.roll);camera.fov=fov;camera.near=near;
  if(CAM.bl<1){CAM.bl=Math.min(1,CAM.bl+dt/.9);const s=CAM.bl*CAM.bl*(3-2*CAM.bl);_cq.copy(camera.quaternion);camera.quaternion.copy(CAM.q0).slerp(_cq,s);_cp.copy(CAM.p0).add(plane.position).lerp(camPos,s);_cp.y=Math.max(_cp.y,groundH(_cp.x,_cp.z)+2);camera.position.copy(_cp);camera.fov=CAM.f0+(fov-CAM.f0)*s}}
// Qar: ağac taclarının üstü ağarır
function snowTree(m){const f=m.onBeforeCompile;m.onBeforeCompile=sh=>{f&&f(sh);sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(gWx.y>0.0)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.72,0.75,0.80),gWx.y*0.62*smoothstep(0.06,0.30,dot(vColor,vec3(0.33))));')};return m}
