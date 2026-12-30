// =====================================================================
// Təbii mühit: ortaq küy teksturası, atmosfer dumanı, ağac növləri, peyk şəklinə görə meşələr,
// bina kölgələri, aeroport ətrafı (yol, parkinq, hasar). Hamısı real xəritə/peyk məlumatına bağlıdır.
// index.html, city.js və gfx.js-dəki qlobal funksiyalardan istifadə edir.
// =====================================================================
const ENV={sets:new Set(),forest:new Map(),near:null,t:0,nt:0};
// ---- Atmosfer: uzaqlıqla tədricən artan duman (hava perspektivi). Yalnız dünya səhnəsinə (uzaq duman) aiddir ----
THREE.ShaderChunk.fog_fragment=`#ifdef USE_FOG
#ifdef FOG_EXP2
float fogFactor=1.0-exp(-fogDensity*fogDensity*fogDepth*fogDepth);
#else
float fogFactor=smoothstep(fogNear,fogFar,fogDepth);
if(fogFar>50000.0){float fd=max(fogDepth-fogNear*0.2,0.0)/fogFar;fogFactor=max(fogFactor,1.0-exp(-fd*2.4));}
#endif
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);
#endif`;
// ---- Küy teksturası (təkrarlanır): R iri fbm, G orta fbm, B xırda dənə, A "damar" (ridged) ----
function envNoise(){if(ENV.noi)return ENV.noi;const S=MOBILE?256:512,R=mulberry(77),F=[];
  const lat=n=>{const a=new Float32Array(n*n);for(let i=0;i<n*n;i++)a[i]=R();return a};
  const layer=(n)=>{const L=lat(n),o=new Float32Array(S*S),k=n/S;for(let j=0;j<S;j++){const y=j*k,y0=y|0,fy=y-y0,sy=fy*fy*(3-2*fy),r0=y0*n,r1=((y0+1)%n)*n;
      for(let i=0;i<S;i++){const x=i*k,x0=x|0,fx=x-x0,sx=fx*fx*(3-2*fx),x1=(x0+1)%n;o[j*S+i]=(L[r0+x0]*(1-sx)+L[r0+x1]*sx)*(1-sy)+(L[r1+x0]*(1-sx)+L[r1+x1]*sx)*sy}}return o};
  [4,8,16,32,64,128].forEach(n=>F.push(layer(n)));const d=new Uint8Array(S*S*4),c=v=>Math.max(0,Math.min(255,v*255));
  for(let i=0;i<S*S;i++){const a=F[0][i]*.45+F[1][i]*.27+F[2][i]*.16+F[3][i]*.12,b=F[2][i]*.42+F[3][i]*.3+F[4][i]*.28,g=F[4][i]*.3+F[5][i]*.35+R()*.35,r=1-Math.abs(F[1][i]*.6+F[2][i]*.4-.5)*4;
    d[i*4]=c((a-.5)*1.7+.5);d[i*4+1]=c((b-.5)*1.7+.5);d[i*4+2]=c((g-.5)*1.5+.5);d[i*4+3]=c(r)}
  const t=new THREE.DataTexture(d,S,S,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=1;t.needsUpdate=true;return ENV.noi=t}
const ENV_U={noi:{value:null},det:{value:1},nc:{value:new THREE.Vector3()},nr:{value:0}};
function envUniforms(sh){ENV_U.noi.value=envNoise();sh.uniforms.tNoi=ENV_U.noi;sh.uniforms.uDet=ENV_U.det}
// Texnika: yola/torpağa yatan səthlər kameraya 0.5% yaxın çəkilir (dərinlik titrəməsi olmasın)
const ENV_PULL='vec4 mvPosition=modelViewMatrix*vec4(transformed,1.0);mvPosition.xyz*=0.995;gl_Position=projectionMatrix*mvPosition;';

// ================= AĞAC NÖVLƏRİ =================
// 0 enli yarpaqlı · 1 palıd · 2 qovaq · 3 sərv · 4 küknar · 5 çətirvari şam · 6 tozağacı · 7 kol.  h: metr [min,max], w: tacın eni/hündürlük
const SPEC=[{h:[7,15],w:[.7,1.05],c:[.35,.45,.22]},{h:[8,15],w:[.8,1.05],c:[.33,.42,.20]},{h:[13,23],w:[.8,1.1],c:[.38,.47,.24]},{h:[7,15],w:[.85,1.15],c:[.21,.32,.17]},
  {h:[9,21],w:[.85,1.15],c:[.19,.30,.19]},{h:[7,13],w:[.85,1.2],c:[.27,.38,.20]},{h:[9,16],w:[.75,1.1],c:[.45,.53,.27]},{h:[1.1,3],w:[.9,1.5],c:[.36,.42,.23]}];
// Bölgəyə görə növ payları (o yerin real florasına uyğun): [növ, pay]...
const FLORA={AZ:[[5,.34],[0,.26],[3,.20],[7,.20]],AZF:[[0,.38],[1,.34],[2,.12],[7,.16]],IST:[[0,.40],[5,.26],[3,.12],[7,.22]],TZX:[[0,.42],[4,.24],[1,.16],[7,.18]],SVO:[[4,.34],[6,.34],[0,.20],[7,.12]],
  TIV:[[3,.30],[5,.26],[0,.18],[7,.26]],PRG:[[0,.40],[1,.24],[4,.20],[7,.16]],FCO:[[5,.42],[3,.18],[1,.18],[7,.22]]};
// Azərbaycanda Böyük Qafqaz ətəyi (Qəbələ, Şəki, Zaqatala) enli yarpaqlı meşədir; Abşeron/aran quru
function floraAt(x,z){if(REG!=='AZ')return FLORA[REG]||FLORA.PRG;const p=w2ll(x,z);return p.lat>40.72&&p.lon<48.7||p.lat<39.1&&p.lon>48?FLORA.AZF:FLORA.AZ}
function specAt(F,r){for(const [s,p] of F){if(r<p)return s;r-=p}return F[0][0]}
let SPG=null;
function treeGeoms(){if(SPG)return SPG;
  const hsh=(x,y,z)=>{const v=Math.sin(x*12.99+y*78.23+z*37.71)*43758.55;return v-Math.floor(v)};
  const mk=()=>({p:[],n:[],c:[],u:[]});
  const add=(o,geo,c,s,col,bump,leaf)=>{const g=geo.index?geo.toNonIndexed():geo,P=g.attributes.position;for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);const l=Math.hypot(x,y,z)||1,nx=x/l,ny=y/l,nz=z/l;
      if(leaf){const b=1+(hsh(x*3.1,y*3.1,z*3.1)-.5)*bump;x*=b;y*=b;z*=b}
      o.p.push(c[0]+x*s[0],c[1]+y*s[1],c[2]+z*s[2]);
      if(leaf){const q=Math.hypot(nx/s[0],ny/s[1],nz/s[2]);o.n.push(nx/s[0]/q,ny/s[1]/q,nz/s[2]/q)}else{const q=Math.hypot(x,z)||1;o.n.push(x/q,0,z/q)}
      const yy=c[1]+y*s[1],ao=leaf?.5+.5*Math.min(1,Math.max(0,(ny*.5+.5)*.7+yy*.35)):.8;o.c.push(col[0]*ao,col[1]*ao,col[2]*ao);o.u.push(.02,.02)}};   // .02,.02 = atlasın dolu (opaq) küncü
  const trunk=(o,h,r,col,seg)=>{const t=new THREE.CylinderGeometry(r*.6,r,h,seg||4,1,true);t.translate(0,h/2,0);add(o,t,[0,0,0],[1,1,1],col,0,false)};
  const ico=d=>new THREE.IcosahedronGeometry(1,d),BR=[.36,.29,.23],WB=[.78,.77,.72];
  // Yarpaq "kartları": tac səthində təsadüfi əyilmiş kiçik düzbucaqlılar; normal tacdan çölə baxır → yumşaq, dolğun işıqlanma
  const cards=(o,n,seed,crown,size,col,cell)=>{const R=mulberry(seed);let tot=0;crown.forEach(b=>tot+=b[1][0]*b[1][1]);
    for(const [c,s] of crown){const m=Math.max(3,Math.round(n*s[0]*s[1]/tot));for(let i=0;i<m;i++){const y=1-2*(i+.5)/m,a=i*2.39996+R()*.6,r=Math.sqrt(1-y*y),d=[Math.cos(a)*r,y,Math.sin(a)*r],k=.72+R()*.34,
        ctr=[c[0]+d[0]*s[0]*k,c[1]+d[1]*s[1]*k,c[2]+d[2]*s[2]*k];
      const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(d[0]+(R()-.5)*1.1,d[1]*.6+(R()-.5)*1.1,d[2]+(R()-.5)*1.1).normalize()),sz=size*(.75+R()*.6),
        ax=new THREE.Vector3(1,0,0).applyQuaternion(q).multiplyScalar(sz),ay=new THREE.Vector3(0,1,0).applyQuaternion(q).multiplyScalar(sz),ln=Math.hypot(d[0]/s[0],d[1]/s[1],d[2]/s[2]),
        ao=(.52+.48*Math.min(1,Math.max(0,d[1]*.45+.55)))*(.86+R()*.28),u0=cell*.5;
      for(const [i2,j2] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){o.p.push(ctr[0]+ax.x*i2+ay.x*j2,ctr[1]+ax.y*i2+ay.y*j2,ctr[2]+ax.z*i2+ay.z*j2);
        o.n.push(d[0]/s[0]/ln,d[1]/s[1]/ln*.8+.2,d[2]/s[2]/ln);o.c.push(col[0]*ao,col[1]*ao,col[2]*ao);o.u.push(u0+(i2*.46+.5)*.5,j2*.46+.5)}}}};
  const fin=o=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));g.computeBoundingSphere();return g};
  // Hər növün tacı: ellipsoid siyahısı [mərkəz, radius] (hündürlük = 1)
  const CR=[
    [[[0,.64,0],[.32,.29,.32]],[[.18,.52,.1],[.21,.18,.21]],[[-.16,.74,-.1],[.2,.18,.2]]],
    [[[0,.62,0],[.42,.27,.42]],[[.26,.5,.12],[.24,.17,.24]],[[-.24,.56,-.14],[.24,.19,.24]],[[.02,.78,.02],[.25,.18,.25]]],
    [[[0,.5,0],[.105,.4,.105]],[[0,.76,0],[.075,.23,.075]]],
    [[[0,.5,0],[.105,.46,.105]],[[0,.8,0],[.055,.19,.055]]],
    null,
    [[[0,.82,0],[.42,.15,.42]],[[.18,.74,.12],[.24,.11,.24]],[[-.2,.76,-.1],[.24,.11,.24]]],
    [[[0,.62,0],[.22,.34,.22]],[[.1,.48,.06],[.15,.2,.15]],[[-.08,.78,-.05],[.13,.18,.13]]],
    [[[0,.45,0],[.55,.45,.55]],[[.32,.34,.14],[.34,.3,.34]]]];
  const TR=[[.4,.022],[.42,.03],[.2,.014],[.12,.014],[.14,.02],[.76,.022],[.42,.013],[0,0]];
  const lo=[],hi=[];
  SPEC.forEach((S,k)=>{const a=mk(),b=mk(),bc=k===6?WB:BR,C=S.c,main=CR[k]&&CR[k][0];
    if(main){add(a,new THREE.OctahedronGeometry(1,k===7?0:1),main[0],main[1],C,.28,true);a.core=a.p.length/3}   // ilk: əsas tac (uzaqda yalnız bu çəkilir)
    if(TR[k][0]){trunk(a,TR[k][0],TR[k][1],bc,3);trunk(b,TR[k][0]+.1,TR[k][1],bc,6)}
    if(k===4){[[.12,.34,.21],[.33,.32,.155],[.54,.28,.11],[.74,.27,.065]].forEach(([y,h,r],i)=>{const g=new THREE.ConeGeometry(1,1,6,1,true);g.rotateY(i*.7);const t=[C[0]*(.8+i*.09),C[1]*(.8+i*.09),C[2]*(.8+i*.09)];add(a,g,[0,y+h/2,0],[r,h,r],t,.0,true);
        add(b,new THREE.ConeGeometry(1,1,7,1,true),[0,y+h/2,0],[r*.72,h*.9,r*.72],C.map(v=>v*.55),0,true);
        const m=9-i*2;for(let q=0;q<m;q++){const an=q/m*6.283+i*.5,ca=Math.cos(an),sa=Math.sin(an),w=r*.62,L=r*1.25,y0=y+h*.42,y1=y-.015;   // aşağı əyilmiş budaqlar
          for(const [s,v] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){b.p.push(ca*L*v-sa*w*s*(1-.35*v),y0+(y1-y0)*v,sa*L*v+ca*w*s*(1-.35*v));b.n.push(ca*.75,.62,sa*.75);const ao=.55+.45*v;b.c.push(t[0]*ao*1.1,t[1]*ao*1.1,t[2]*ao*1.1);b.u.push(.5+(s*.46+.5)*.5,.04+v*.92)}}})}
    else{const cr=CR[k];cr.forEach(([c,s],i)=>i&&add(a,new THREE.OctahedronGeometry(1,0),c,s,C.map(v=>v*(.9+i*.09)),.28,true));
      cr.forEach(([c,s])=>add(b,ico(1),c,s.map(v=>v*.74),C.map(v=>v*.72),.15,true));
      cards(b,[120,150,90,90,0,120,110,60][k],31+k,cr,[.12,.13,.075,.065,0,.11,.095,.26][k],C.map(v=>v*1.4),k===3||k===5?1:0)}
    const la=fin(a);la.userData.core=a.core||0;lo.push(la);hi.push(fin(b))});
  return SPG={lo,hi}}
function leafTex(){ // solda yarpaq topası, sağda iynə budağı
  const t=gxTex(256,128,(x,w,h)=>{x.clearRect(0,0,w,h);const R=mulberry(9);
    for(let i=0;i<150;i++){const a=R()*6.283,d=Math.sqrt(R())*50,v=165+R()*90|0;x.fillStyle=`rgb(${v},${v},${v*.93|0})`;x.save();x.translate(64+Math.cos(a)*d,64+Math.sin(a)*d);x.rotate(R()*6.3);x.beginPath();x.ellipse(0,0,7+R()*5,3+R()*2.2,0,0,6.3);x.fill();x.restore()}
    for(let i=0;i<230;i++){const v=150+R()*95|0,y=6+R()*116,s=R()<.5?-1:1,l=(14+R()*34)*(1-Math.abs(y-64)/110);x.strokeStyle=`rgb(${v},${v},${v*.95|0})`;x.lineWidth=2.2+R()*1.6;x.beginPath();x.moveTo(192,y);x.lineTo(192+s*l,y-8-R()*12);x.stroke()}
    x.fillStyle='#e8e8e8';x.fillRect(0,h-12,12,12)},1,1);   // aşağı-sol künc: dolu ağ (gövdə və sadə taclar üçün)
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return gxBleed(t,190,190,180)}
// Uzaq ağac: opaq, sadə; yaxın dairədəki (uNr) nüsxələr yığılır, onların yerinə detallı ağac çəkilir
function treeMats(){if(ENV.tm)return ENV.tm;const flip=sh=>{sh.fragmentShader=sh.fragmentShader.replace('gl_FrontFacing ) ? vLightFront : vLightBack','gl_FrontFacing ) ? vLightFront : vLightFront').replace('gl_FrontFacing ) ? vIndirectFront : vIndirectBack','gl_FrontFacing ) ? vIndirectFront : vIndirectFront')};
  const lo=new THREE.MeshLambertMaterial({vertexColors:true});
  lo.onBeforeCompile=sh=>{sh.uniforms.uNc=ENV_U.nc;sh.uniforms.uNr=ENV_U.nr;envUniforms(sh);
    sh.vertexShader='uniform vec3 uNc;uniform float uNr;varying vec3 vTp;\n'+sh.vertexShader.replace('#include <begin_vertex>','vec3 transformed=vec3(position);\n#ifdef USE_INSTANCING\n{vec3 ip=(modelMatrix*vec4(instanceMatrix[3].xyz,1.0)).xyz;if(distance(ip.xz,uNc.xz)<uNr)transformed*=0.0;vTp=position*length(instanceMatrix[1].xyz)+instanceMatrix[3].xyz;}\n#else\nvTp=position;\n#endif');
    sh.fragmentShader='uniform sampler2D tNoi;varying vec3 vTp;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float q=texture2D(tNoi,vec2(vTp.x+vTp.z*0.6,vTp.y+vTp.z*0.4)*0.045).b;diffuseColor.rgb*=0.62+0.76*q;}')};
  const hi=new THREE.MeshLambertMaterial({vertexColors:true,map:leafTex(),alphaTest:.5,side:THREE.DoubleSide});
  hi.onBeforeCompile=sh=>{flip(sh);sh.uniforms.uTime=GX.time;sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>','vec3 transformed=vec3(position);\n#ifdef USE_INSTANCING\n{float ph=instanceMatrix[3].x*0.17+instanceMatrix[3].z*0.13;transformed.x+=sin(uTime*1.4+ph+position.y*3.0)*0.012*position.y;transformed.z+=cos(uTime*1.1+ph+position.x*4.0)*0.010*position.y;}\n#endif')};
  const sc=document.createElement('canvas');sc.width=sc.height=64;const g=sc.getContext('2d'),gr=g.createRadialGradient(32,32,4,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.62)');gr.addColorStop(.6,'rgba(0,0,0,.4)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
  const sh=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false});sh.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>',ENV_PULL.replace('vec4(transformed,1.0)','instanceMatrix*vec4(transformed,1.0)'))};
  return ENV.tm={lo,hi,sh}}
// Ağac dəsti: T = [x,y,z,növ,hündürlük,en,bucaq,r,g,b] × n (ranq üzrə təsadüfi sıralı → uzaqda yalnız ilk hissə çəkilir)
const TSZ=10;
function treeSet(T,n,cx,cz,rad,far){if(!n)return null;const G=treeGeoms(),M=treeMats(),by=new Map();let ys=0;for(let i=0;i<n;i++){const s=T[i*TSZ+3];by.set(s,(by.get(s)||0)+1);ys+=T[i*TSZ+1]}ys/=n;
  const grp=new THREE.Group(),mt=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),sc=new THREE.Vector3(),ay=new THREE.Vector3(0,1,0),cl=new THREE.Color(),ms=new Map(),ix=new Map();
  for(const [s,k] of by){const g=new THREE.BufferGeometry(),b=G.lo[s];for(const a in b.attributes)g.setAttribute(a,b.attributes[a]);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,ys,0),rad+60);g.userData.core=b.userData.core;
    const m=new THREE.InstancedMesh(g,M.lo,k);m.position.set(cx,0,cz);m.userData.n=k;ms.set(s,m);ix.set(s,0);grp.add(m)}
  for(let i=0;i<n;i++){const o=i*TSZ,s=T[o+3],m=ms.get(s),k=ix.get(s);ix.set(s,k+1);p.set(T[o]-cx,T[o+1],T[o+2]-cz);q.setFromAxisAngle(ay,T[o+6]);sc.set(T[o+5],T[o+4],T[o+5]);mt.compose(p,q,sc);m.setMatrixAt(k,mt);cl.setRGB(T[o+7],T[o+8],T[o+9]);m.setColorAt(k,cl)}
  scene.add(grp);const S={T,n,cx,cz,rad,far,grp};grp.userData.set=S;ENV.sets.add(S);return grp}
// sat: peyk pikselinin (xətti) rəngi — meşə yerlə eyni tondadır
function treePut(T,n,x,y,z,s,r,r2,sat){const o=n*TSZ,S=SPEC[s],h=S.h[0]+(S.h[1]-S.h[0])*r;T[o]=x;T[o+1]=y-.15;T[o+2]=z;T[o+3]=s;T[o+4]=h;T[o+5]=h*(S.w[0]+(S.w[1]-S.w[0])*r2);T[o+6]=r2*50;
  const v=(.86+r*.3)*.62,w=(r2-.5)*.16;let cr=v+w,cg=v+w*.3,cb=v-w*.6;if(sat){const q=.86+r*.4,c=S.c;cr=sat[0]/c[0]*q+w*.5;cg=sat[1]/c[1]*q;cb=sat[2]/c[2]*q}T[o+7]=cr;T[o+8]=cg;T[o+9]=cb}
// Tutulmuş yerlər xəritəsi (3 m): binalar, yollar (mövcud park ağacları ayrıca) — ağac heç vaxt yolun və evin üstünə düşmür
const OCC={c:null,x:null};
function occMask(x0,z0,w,trees){const S=Math.ceil(w/3);if(!OCC.c){OCC.c=document.createElement('canvas');OCC.x=OCC.c.getContext('2d',{willReadFrequently:true})}if(OCC.c.width!==S)OCC.c.width=OCC.c.height=S;
  const g=OCC.x,k=1/3;g.fillStyle='#000';g.fillRect(0,0,S,S);g.fillStyle=g.strokeStyle='#fff';g.lineJoin=g.lineCap='round';let any=false;
  for(const C of CITY.cities)for(const c of C.chunks.values()){const near=Math.abs(c.x-x0-w/2)<w/2+CH/2+60&&Math.abs(c.z-z0-w/2)<w/2+CH/2+60;
    if(near){any=true;g.lineWidth=2;g.beginPath();for(const L of [c.big,c.small])for(const b of L){const P=b.pts;g.moveTo((P[0]-x0)*k,(P[1]-z0)*k);for(let j=2;j<P.length;j+=2)g.lineTo((P[j]-x0)*k,(P[j+1]-z0)*k);g.closePath()}g.fill();g.stroke();
      if(trees)for(let i=0;i<c.trees.length;i+=3)g.fillRect((c.trees[i]-x0)*k-2,(c.trees[i+1]-z0)*k-2,4,4)}
    if(c.roads)for(const r of c.roads){const B=r.bb||(r.bb=roadBB(r));if(B[1]<x0-20||B[0]>x0+w+20||B[3]<z0-20||B[2]>z0+w+20)continue;const P=r.P;g.lineWidth=(r.w+7)*k;g.beginPath();g.moveTo((P[0]-x0)*k,(P[1]-z0)*k);for(let j=3;j<P.length;j+=3)g.lineTo((P[j]-x0)*k,(P[j+1]-z0)*k);g.stroke()}}
  for(const a of [DEP&&DEP.ap,ARR&&ARR.ap])for(const r of (a&&a.envRoads)||[]){const B=r.bb||(r.bb=roadBB(r));if(B[1]<x0-20||B[0]>x0+w+20||B[3]<z0-20||B[2]>z0+w+20)continue;any=true;const P=r.P;g.lineWidth=(r.w+7)*k;g.beginPath();g.moveTo((P[0]-x0)*k,(P[1]-z0)*k);for(let j=3;j<P.length;j+=3)g.lineTo((P[j]-x0)*k,(P[j+1]-z0)*k);g.stroke()}
  if(!any)return()=>true;const d=g.getImageData(0,0,S,S).data;return(x,z)=>{const i=Math.floor((x-x0)*k),j=Math.floor((z-z0)*k);return i>=0&&j>=0&&i<S&&j<S&&d[(j*S+i)*4]<60}}
function roadBB(r){let a=1e18,b=-1e18,e=1e18,f=-1e18;const P=r.P;for(let j=0;j<P.length;j+=3){a=Math.min(a,P[j]);b=Math.max(b,P[j]);e=Math.min(e,P[j+1]);f=Math.max(f,P[j+1])}return [a,b,e,f]}

// ================= MEŞƏLƏR: peyk şəklindəki tünd-yaşıl örtüyə görə =================
// Hər z14 plitəsi üçün 128×128 bitki xəritəsi (loadTile-dan çağırılır): 0 yox, 1 seyrək/kolluq, 2 meşə; rəng də saxlanır
const vgC=document.createElement('canvas');vgC.width=vgC.height=128;const vgX=vgC.getContext('2d',{willReadFrequently:true});
function vegMask(t,img,wm){try{vgX.drawImage(img,0,0,128,128);const d=vgX.getImageData(0,0,128,128).data,V=new Uint8Array(128*128),B=t.vegL=new Uint8Array(128*128);let n=0;
    for(let i=0;i<16384;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2],L=r*.3+g*.59+b*.11;B[i]=L;if(wm&&AUX===128&&wm[i]>20)continue;if(g<r*.98||g<b*1.04||L<14)continue;if(L<74){V[i]=2;n++}else if(L<96&&g>r*1.04){V[i]=1;n++}}
    t.veg=n>60?V:null;t.vegC=n>60?new Uint8Array(d):null}catch(e){t.veg=null}}
// Peyk şəklində açıq (çılpaq) yer: orada ağac ola bilməz
function bareAt(x,z){const {lat,lon}=w2ll(x,z),fx=lon2tx(lon,14),fy=lat2ty(lat,14),t=tiles.get('14/'+Math.floor(fx)+'/'+Math.floor(fy));return !!t&&!!t.vegL&&t.vegL[Math.min(127,Math.floor((fy%1)*128))*128+Math.min(127,Math.floor((fx%1)*128))]>116}
function vegRdy(x,z){const {lat,lon}=w2ll(x,z),t=tiles.get('14/'+Math.floor(lon2tx(lon,14))+'/'+Math.floor(lat2ty(lat,14)));return !!t&&!!t.vegL}
function vegAt(x,z){const {lat,lon}=w2ll(x,z),fx=lon2tx(lon,14),fy=lat2ty(lat,14),t=tiles.get('14/'+Math.floor(fx)+'/'+Math.floor(fy));if(!t||!t.veg)return -1;return t.veg[Math.min(127,Math.floor((fy%1)*128))*128+Math.min(127,Math.floor((fx%1)*128))]}
const Q4=4;   // plitə 4×4 hissəyə bölünür (hərəsi ≈460 m) → məsafə LOD-u və ekrandan kənar hissələrin atılması dəqiqdir
function forestPart(t,qi,qj){const cap=gq('forest',0),V=t.veg,W=t.maxx-t.minx,H=t.maxz-t.minz,cw=W/128,ch=H/128,x0=t.minx+W*qi/Q4,z0=t.minz+H*qj/Q4,cells=[],N=128/Q4;
  for(let j=qj*N;j<(qj+1)*N;j++)for(let i=qi*N;i<(qi+1)*N;i++){const v=V[j*128+i];if(!v)continue;const h=hash2(t.x*128+i,t.y*128+j),k=v===2?2:(h<.22?1:0);for(let a=0;a<k;a++)cells.push([hash2(i*3.1+a*7+t.x,j*1.7+t.y),i,j,a])}
  if(cells.length<6)return null;cells.sort((a,b)=>a[0]-b[0]);const T=new Float32Array(Math.min(cap,cells.length)*TSZ),ok=occMask(x0-10,z0-10,Math.max(W,H)/Q4+20,true),F=floraAt(x0,z0);let n=0;
  for(const [rk,i,j,a] of cells){if(n>=cap)break;const r=hash2(i*7.3+a,j*3.9+t.x),r2=hash2(j*5.1+a*3,i*2.7+t.y),x=t.minx+(i+r)*cw,z=t.minz+(j+r2)*ch;if(!ok(x,z)||!gxTreeOk(x,z))continue;
    const s=V[j*128+i]===1&&r<.6?7:specAt(F,hash2(x*.013,z*.017)*.5+hash2(x,z)*.5),o=(j*128+i)*4,D=t.vegC,ln=v=>v/255*.66,L=ln((D[o]*.3+D[o+1]*.6+D[o+2]*.1)),mxs=(v,k)=>Math.max(.012,(ln(v)*.7+L*.3)*k);
    treePut(T,n++,x,groundH(x,z),z,s,r2,r,[mxs(D[o],1.0),mxs(D[o+1],1.02),mxs(D[o+2],.85)])}
  return treeSet(T,n,x0+W/Q4/2,z0+H/Q4/2,Math.max(W,H)/Q4*.75,gq('fr',0))}
function forestTick(cam){const FR=gq('fr',0),agl=cam.y-groundH(cam.x,cam.z),on=FR>0&&agl<1900;let job=null,jd=1e18;
  if(on)for(const t of tiles.values()){if(t.z!==14||t.state!==2||!t.veg)continue;if(cam.x<t.minx-FR||cam.x>t.maxx+FR||cam.z<t.minz-FR||cam.z>t.maxz+FR)continue;
    for(let q=0;q<Q4*Q4;q++){const k=t.k+':'+q;if(ENV.forest.has(k))continue;const cx=t.minx+(t.maxx-t.minx)*(q%Q4+.5)/Q4,cz=t.minz+(t.maxz-t.minz)*((q/Q4|0)+.5)/Q4,d=Math.hypot(cx-cam.x,cz-cam.z);if(d<FR&&d<jd&&cityRdy(cx,cz)){jd=d;job=[t,q,k,cx,cz]}}}
  if(job){const g=forestPart(job[0],job[1]%Q4,job[1]/Q4|0);ENV.forest.set(job[2],{g,x:job[3],z:job[4]})}
  for(const [k,f] of ENV.forest)if(!on&&agl>2600||Math.hypot(f.x-cam.x,f.z-cam.z)>FR*1.5){treeDrop(f.g);ENV.forest.delete(k)}return !!job}
// Yaxındakı şəhərin bina/yol məlumatı gəlməyibsə gözlə (sonra ağac evin üstündə qalmasın)
function cityRdy(x,z){for(const D of CITY_DEFS){if(D.reg!==REG||D.st===2||D.st===-1)continue;const w=D.w||(D.w=ll2w(D.la,D.lo));if(Math.hypot(w.x-x,w.z-z)<22000)return false}return true}
function treeDrop(g){if(!g)return;ENV.sets.delete(g.userData.set);g.parent&&g.parent.remove(g);g.children.forEach(m=>m.dispose())}
// Yeni səhnə (eyni bölgədə də): material/ağac keşləri sıfırlanır; kölgə günün vaxtından asılıdır
function envWorld(){envReset();ENV.shM=null;for(const C of CITY.cities)for(const c of C.chunks.values())c.noS=c.noT=false}
function envReset(){ENV.sets.clear();ENV.forest.clear();ENV.near=null;ENV.tm=null;ENV_U.nr.value=0;ENV_U.det.value=gq('det',1)}
// Yaxın ağaclar: kamera ətrafında detallı (yarpaq kartlı) nüsxələr + yerdə kölgə; uzaqda ağacların sayı məsafə ilə azalır
function envTick(cam){if(!scene||!CITY.ready)return;const now=performance.now();if(now-ENV.t<90)return;ENV.t=now;
  if(GFXQ&&GFXQ.q!==ENV.q){ENV.q=GFXQ.q;ENV_U.det.value=gq('det',1);for(const f of ENV.forest.values())treeDrop(f.g);ENV.forest.clear();if(ENV.near){scene.remove(ENV.near.g);ENV.near=null}ENV_U.nr.value=0}
  for(const S of ENV.sets){if(S.grp.parent!==scene){ENV.sets.delete(S);continue}
    const d=Math.max(0,Math.hypot(S.cx-cam.x,S.cz-cam.z,Math.max(0,cam.y-S.T[1])*.8)-S.rad),k=d>S.far?0:Math.min(1,Math.max(.22,1.25-d/S.far*1.1));S.grp.visible=k>0;const cr=d>800;if(cr!==S.cr){S.cr=cr;for(const m of S.grp.children){const g=m.geometry;g.setDrawRange(0,cr&&g.userData.core?g.userData.core:Infinity)}}if(k!==S.k){S.k=k;for(const m of S.grp.children)m.count=Math.ceil(m.userData.n*k)}}
  const busy=forestTick(cam),R=gq('near',0);const agl=cam.y-groundH(cam.x,cam.z);
  if(!R||agl>R*1.3){if(ENV_U.nr.value){ENV_U.nr.value=0;if(ENV.near)ENV.near.g.visible=false}return}
  const U=ENV_U.nc.value;if(ENV_U.nr.value&&!busy&&now-ENV.nt<1500&&Math.hypot(U.x-cam.x,U.z-cam.z)<R*.18)return;if(now-ENV.nt<250)return;ENV.nt=now;
  const MAX=gq('nearN',500);let N=ENV.near;if(!N||N.g.parent!==scene){const G=treeGeoms(),M=treeMats(),g=new THREE.Group();const ms=G.hi.map(h=>{const m=new THREE.InstancedMesh(h,M.hi,MAX);m.setColorAt(0,new THREE.Color(1,1,1));m.count=0;m.frustumCulled=false;g.add(m);return m});
    const sg=new THREE.PlaneGeometry(1,1);sg.rotateX(-Math.PI/2);const sh=new THREE.InstancedMesh(sg,M.sh,MAX*3);sh.count=0;sh.frustumCulled=false;sh.renderOrder=1;g.add(sh);scene.add(g);N=ENV.near={g,ms,sh}}
  // ən yaxın ağaclar; limit aşılsa radius kiçilir ki, heç bir ağac itməsin
  const L=[];for(const S of ENV.sets){if(Math.hypot(S.cx-cam.x,S.cz-cam.z)>S.rad+R)continue;const T=S.T;for(let i=0;i<S.n;i++){const o=i*TSZ,d=Math.hypot(T[o]-cam.x,T[o+2]-cam.z);if(d<R)L.push([d,T,o])}}
  L.sort((a,b)=>a[0]-b[0]);const cnt=new Int32Array(8);let Rn=R,use=L.length;for(let i=0;i<L.length;i++){const s=L[i][1][L[i][2]+3];if(cnt[s]>=MAX||i>=MAX*3){Rn=L[i][0]-.01;use=i;break}cnt[s]++}
  cnt.fill(0);const mt=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),sc=new THREE.Vector3(),ay=new THREE.Vector3(0,1,0),cl=new THREE.Color(),sv=window.sunVec,sl=sv&&!isNight()?Math.min(2.2,.5/Math.max(.12,sv.y)):0,sx=sv?-sv.x:0,sz=sv?-sv.z:0,sa=Math.atan2(sx,sz),I=new THREE.Quaternion().setFromAxisAngle(ay,sa),hl=Math.hypot(sx,sz)||1;let ns=0;
  for(let i=0;i<use;i++){const [,T,o]=L[i],s=T[o+3],k=cnt[s]++,h=T[o+4],w=T[o+5];p.set(T[o],T[o+1],T[o+2]);q.setFromAxisAngle(ay,T[o+6]);sc.set(w,h,w);mt.compose(p,q,sc);N.ms[s].setMatrixAt(k,mt);cl.setRGB(T[o+7],T[o+8],T[o+9]);N.ms[s].setColorAt(k,cl);
    const cw=w*[.75,.95,.26,.26,.45,.9,.5,1.2][s],len=cw+h*sl*.6;p.set(T[o]+sx/hl*h*sl*.45,T[o+1]+.45,T[o+2]+sz/hl*h*sl*.45);sc.set(cw,1,len);mt.compose(p,I,sc);N.sh.setMatrixAt(ns++,mt)}
  N.ms.forEach((m,s)=>{m.count=cnt[s];m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true});N.sh.count=isNight()?0:ns;N.sh.instanceMatrix.needsUpdate=true;N.g.visible=true;U.set(cam.x,0,cam.z);ENV_U.nr.value=Rn}

// ================= BİNA KÖLGƏLƏRİ: günəş istiqamətində yerə proyeksiya =================
// Stensil ilə hər piksel bir dəfə tündləşir (üst-üstə düşən kölgələr qaralmır)
function shadowMat(){if(ENV.shM)return ENV.shM;const m=new THREE.MeshBasicMaterial({color:0x0c1420,transparent:true,opacity:.42,depthWrite:false,side:THREE.DoubleSide,stencilWrite:true,stencilRef:1,stencilFunc:THREE.NotEqualStencilFunc,stencilZPass:THREE.ReplaceStencilOp});
  m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',ENV_PULL)};return ENV.shM=m}
function buildShadows(lists,c){const sv=window.sunVec;if(!sv||isNight()||!gq('shd',1))return null;const hl=Math.hypot(sv.x,sv.z)||1,k=Math.min(2.6,hl/Math.max(.05,sv.y)),dx=-sv.x/hl*k,dz=-sv.z/hl*k,P=[],I=[];
  for(const list of lists)for(const b of apFree(list,c)){const n=b.pts.length/2,g=fixH(b.mx,b.mz,b.base),h=Math.min(b.h,70),ox=dx*h,oz=dz*h,v=P.length/3,ys=Math.max(g,groundH(b.mx+ox,b.mz+oz)-.2)+.35;
    for(let j=0;j<n;j++){const x=b.pts[j*2],z=b.pts[j*2+1];P.push(x-c.x,g+.35,z-c.z,x+ox-c.x,ys,z+oz-c.z)}
    for(let j=0;j<n;j++){const a=v+j*2,e=v+((j+1)%n)*2;I.push(a,e,a+1,e,e+1,a+1)}for(let j=2;j<n;j++)I.push(v+1,v+j*2-1,v+j*2+1)}
  if(!I.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeBoundingSphere();const m=new THREE.Mesh(g,shadowMat());m.position.set(c.x,0,c.z);m.renderOrder=1.5;m.matrixAutoUpdate=false;m.updateMatrix();scene.add(m);return m}

// ================= AEROPORT ƏTRAFI: real giriş yolları, parkinqlər, hasar (assets/airports/env/*.json, OSM) =================
const APENV={};
function loadApEnv(icao){return APENV[icao]||(APENV[icao]=fetch('assets/airports/env/'+icao+'.json').then(r=>r.ok?r.json():null).catch(()=>null))}
function apEnvBuild(A){const sc=scene;if(!A.icao)return;loadApEnv(A.icao).then(E=>{if(!E||scene!==sc)return;const O={x:Math.round(A.cx),z:Math.round(A.cz)},y=p=>fixH(p.x,p.z,p.e||A.elev);
    const Y=E.o,wp=(a,i)=>{const w=ll2w(Y[0]+a[i]/1e6,Y[1]+a[i+1]/1e6);w.e=a[i+2]/10;return w};
    // yollar: şəhər yolları ilə eyni material
    if(E.roads.length){const R=E.roads.map(r=>{const n=(r.length-1)/3,P=new Float64Array(n*3);for(let i=0;i<n;i++){const w=wp(r,1+i*3);P[i*3]=w.x;P[i*3+1]=w.z;P[i*3+2]=w.e}return {cls:r[0],w:ROAD_W[r[0]],P}});const ec={x:O.x,z:O.z,roads:R,env:1};ec.gR=gndSmp(ec);const g=ec.m=buildRoads(ec);if(g){A.envRoads=R;A.envC=ec;for(const C of CITY.cities)for(const c of C.chunks.values())if(Math.hypot(c.x-O.x,c.z-O.z)<8000){c.noT=false;if(c.mTree){treeDrop(c.mTree);c.mTree=null}}}}
    const pos=[],uv=[],lp=[],cars=[],R=mulberry(A.icao.charCodeAt(2)*31+7);
    for(const q of E.park){const pts=[];for(let i=0;i<q.length;i+=3)pts.push(wp(q,i));if(pts.length<3)continue;
      const ix=THREE.ShapeUtils.triangulateShape(pts.map(p=>new THREE.Vector2(p.x,p.z)),[]);for(const t of ix){const a=pts[t[0]],b=pts[t[1]],c=pts[t[2]];if((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)>0)t.reverse();for(const i of t){pos.push(pts[i].x-O.x,y(pts[i])+.12,pts[i].z-O.z);uv.push(pts[i].x-O.x,pts[i].z-O.z)}}
      // sıra istiqaməti: ən uzun kənar
      let bl=0,ux=1,uz=0;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],l=Math.hypot(b.x-a.x,b.z-a.z);if(l>bl){bl=l;ux=(b.x-a.x)/l;uz=(b.z-a.z)/l}}
      const c0=pts[0],inP=(x,z)=>{let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++)if((pts[i].z>z)!==(pts[j].z>z)&&x<(pts[j].x-pts[i].x)*(z-pts[i].z)/(pts[j].z-pts[i].z)+pts[i].x)c=!c;return c};
      let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const p of pts){const rx=p.x-c0.x,rz=p.z-c0.z,a=rx*ux+rz*uz,b=-rx*uz+rz*ux;a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b)}
      const occ=.35+R()*.5;let row=0;for(let b=b0+3.2;b<b1-2.6;b+=row++%2?11.2:5.3){for(let a=a0+2;a<a1-1.5;a+=2.7){const x=c0.x+a*ux-b*uz,z=c0.z+a*uz+b*ux;if(!inP(x,z)||!inP(x-uz*2.6,z+ux*2.6)||!inP(x+uz*2.6,z-ux*2.6))continue;
          const yy=y({x,z,e:c0.e});lp.push([x-ux*1.35-O.x,yy+.17,z-uz*1.35-O.z,Math.atan2(-uz,ux)]);if(R()<occ)cars.push([x-O.x,yy+.14,z-O.z,Math.atan2(-uz,ux)+(R()<.5?Math.PI:0),R()])}}}
    if(pos.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);
      const T=airTextures(),m=new THREE.Mesh(g,groundMat(T.asphalt,0xd2d2cf,-3));m.position.set(O.x,0,O.z);m.renderOrder=1;m.receiveShadow=true;scene.add(m)}
    const inst=(geo,mat,arr,fn,r)=>{if(!arr.length)return;const im=new THREE.InstancedMesh(geo,mat,arr.length);arr.forEach((v,i)=>fn(im,v,i));im.position.set(O.x,0,O.z);im.frustumCulled=false;im.matrixAutoUpdate=false;im.updateMatrix();gxLod(im,r);return im};
    const mt=new THREE.Matrix4(),col=new THREE.Color(),lm=new THREE.PlaneGeometry(.11,5);lm.rotateX(-Math.PI/2);
    inst(lm,new THREE.MeshLambertMaterial({color:0xb9b9b4,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),lp.length>9000?lp.filter((v,i)=>i<9000):lp,(im,v,i)=>{mt.makeRotationY(v[3]);mt.setPosition(v[0],v[1],v[2]);im.setMatrixAt(i,mt)},1500);
    const CG=carGeo(),cmax=gq('park',900),cs=cars.length>cmax?cars.filter(c=>hash2(c[0],c[2])<cmax/cars.length):cars,set=(im,v,i)=>{mt.makeRotationY(v[3]);mt.setPosition(v[0],v[1]-.05,v[2]);im.setMatrixAt(i,mt)};
    inst(CG[0],new THREE.MeshPhongMaterial({color:0xffffff,shininess:70,specular:0x555555}),cs,(im,v,i)=>{set(im,v,i);im.setColorAt(i,col.setHex(CAR_COL[Math.floor(v[4]*CAR_COL.length)]))},2600);
    inst(CG[1],new THREE.MeshPhongMaterial({color:0x1c2228,shininess:120,specular:0x888888}),cs,set,2600);inst(CG[2],new THREE.MeshLambertMaterial({color:0x111111}),cs,set,900);
    // hasar: şəbəkə lenti + dirəklər
    const fp=[],fu=[],posts=[];for(const f of E.fence){let acc=0;for(let i=0;i+5<f.length;i+=3){const a=wp(f,i),b=wp(f,i+3),l=Math.hypot(b.x-a.x,b.z-a.z);if(l<.5||l>900)continue;const ya=y(a),yb=y(b),H=2.6;
        const v=[[a.x,ya,a.z,acc,0],[b.x,yb,b.z,acc+l,0],[b.x,yb+H,b.z,acc+l,1],[a.x,ya,a.z,acc,0],[b.x,yb+H,b.z,acc+l,1],[a.x,ya+H,a.z,acc,1]];for(const q of v){fp.push(q[0]-O.x,q[1],q[2]-O.z);fu.push(q[3]/2.6,q[4])}
        for(let d=3-acc%3;d<l;d+=3)posts.push([a.x+(b.x-a.x)*d/l-O.x,ya+(yb-ya)*d/l,a.z+(b.z-a.z)*d/l-O.z]);acc+=l}}
    if(fp.length){const tx=gxTex(64,64,(x,w,h)=>{x.clearRect(0,0,w,h);x.strokeStyle='rgba(176,182,186,.9)';x.lineWidth=1.6;for(let i=-64;i<=64;i+=16){x.beginPath();x.moveTo(i,0);x.lineTo(i+64,64);x.moveTo(i+64,0);x.lineTo(i,64);x.stroke()}x.fillStyle='#9aa0a4';x.fillRect(0,0,64,3)},1,1);
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(fp,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(fu,2));g.computeVertexNormals();
      const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:tx,transparent:true,opacity:.75,depthWrite:false,side:THREE.DoubleSide,color:isNight()?0x20242c:0xb9bdbd}));m.position.set(O.x,0,O.z);m.frustumCulled=false;gxLod(m,1e9);
      const pg=new THREE.CylinderGeometry(.05,.05,2.8,4);pg.translate(0,1.4,0);if(posts.length<9000)inst(pg,new THREE.MeshLambertMaterial({color:0x8d9396}),posts,(im,v,i)=>{mt.makeTranslation(v[0],v[1],v[2]);im.setMatrixAt(i,mt)},1e9)}
  }).catch(e=>console.warn('Aeroport ətrafı',A.icao,e))}
