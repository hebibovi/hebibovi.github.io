// =====================================================================
// 3D şəhər: Bakı və Gəncə binaları (OSM/Overture) + parklarda ağaclar.
// assets/city/*.bin → tools/build_city.py ilə düzəldilir.
// Böyük binalar həmişə qurulur (uzaqdan görünür), kiçiklər yalnız yaxında (LOD).
// =====================================================================
const CITY={cities:[],mats:null,ready:false,t:0,building:false};
const CITY_FILES=['assets/city/BAK.bin','assets/city/GNJ.bin'];
const CH=1500;                         // çank ölçüsü (m)
const FAR_BIG=30000,FAR_SMALL=6500,FAR_TREE=6000;
function cityMats(){if(CITY.mats)return CITY.mats;
  const win=gxTex(128,128,(x,w,h)=>{x.fillStyle='#ffffff';x.fillRect(0,0,w,h);gxNoise(x,w,h,0.06,1200);
    const g=x.createLinearGradient(0,30,0,92);g.addColorStop(0,'#5b6d7c');g.addColorStop(1,'#26323d');x.fillStyle=g;x.fillRect(30,34,68,58);
    x.fillStyle='rgba(255,255,255,.22)';x.fillRect(30,34,68,6);x.fillStyle='#d9d9d9';x.fillRect(62,34,4,58);x.fillStyle='rgba(0,0,0,.18)';x.fillRect(0,118,w,10)},1,1);
  const lit=gxTex(128,128,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);x.fillStyle='#ffcf7a';x.fillRect(30,34,68,58)},1,1);
  const tree=gxTex(128,256,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='#5a4128';x.fillRect(58,150,12,106);
    for(let i=0;i<70;i++){const r=14+Math.random()*20,a=Math.random()*Math.PI*2,d=Math.random()*38,cx=64+Math.cos(a)*d,cy=95+Math.sin(a)*d*1.3;
      const g=x.createRadialGradient(cx-4,cy-4,1,cx,cy,r);const l=25+Math.random()*20;g.addColorStop(0,`hsl(${95+Math.random()*25},45%,${l+12}%)`);g.addColorStop(1,`hsla(${95+Math.random()*25},50%,${l-8}%,0)`);
      x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.fill()}},1,1);
  tree.wrapS=tree.wrapT=THREE.ClampToEdgeWrapping;
  const night=typeof todKey!=='undefined'&&todKey==='sunset';
  CITY.mats={
    wall:new THREE.MeshLambertMaterial({map:win,vertexColors:true,emissiveMap:night?lit:null,emissive:night?0x8a6a40:0x000000}),
    roof:new THREE.MeshLambertMaterial({vertexColors:true}),
    tree:new THREE.MeshLambertMaterial({map:tree,alphaTest:0.45,side:THREE.DoubleSide})};
  return CITY.mats}
const WALL_COL=[0xdccaa4,0xebe7df,0xbfc2c4,0x7d98b0,0xd9c2a0].map(c=>new THREE.Color(c));
const ROOF_COL=[0xa39d92,0xc4beb3,0x8f9499,0x5a6b7b,0x9c4f38].map(c=>new THREE.Color(c));
async function loadCities(){
  for(const url of CITY_FILES){try{const r=await fetch(url);if(!r.ok)throw new Error(r.status);parseCity(await r.arrayBuffer())}catch(e){console.warn('Şəhər yüklənmədi',url,e)}}
  CITY.ready=true}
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
  CITY.cities.push(C)}
// Bir çankın binalarından iki meş (divar + dam) qurur; koordinatlar çank mərkəzinə nisbətən
function buildBlds(list,c){
  if(!list.length)return null;const M=cityMats();
  let nq=0,nr=0;for(const b of list){const n=b.pts.length/2;nq+=n;nr+=n-2}
  const N=new Int8Array(nq*4*3),P=new Float32Array(nq*4*3),U=new Float32Array(nq*4*2),Cc=new Uint8Array(nq*4*3),I=new Uint32Array(nq*6);
  const RP=new Float32Array(nr*3*3),RC=new Uint8Array(nr*3*3);
  let v=0,ii=0,rv=0;const ox=c.x,oz=c.z,tmp=new THREE.Color();
  for(const b of list){const n=b.pts.length/2,g=fixH(b.mx,b.mz,b.base),y0=g-2.5,y1=g+b.h;
    const r=hash2(b.mx,b.mz),wc=tmp.copy(WALL_COL[b.col]).multiplyScalar(0.88+r*0.22),R=wc.r*255,G=wc.g*255,Bb=wc.b*255;
    let per=0;const vs=(y1-y0)/3.2,v0=-2.5/3.2;
    for(let j=0;j<n;j++){const k=(j+1)%n;let ax=b.pts[j*2]-ox,az=b.pts[j*2+1]-oz,bx2=b.pts[k*2]-ox,bz=b.pts[k*2+1]-oz;
      const ex=bx2-ax,ez=bz-az,len=Math.hypot(ex,ez);if(len<0.3)continue;
      // xaricə baxan sarğı: (-ez,ex) normalı mərkəzdən çölə olmalıdır
      const mxl=(ax+bx2)/2-(b.mx-ox),mzl=(az+bz)/2-(b.mz-oz);let sw=(-ez*mxl+ex*mzl)<0;
      const u0=per/3.4,u1=(per+len)/3.4;per+=len;
      const A=sw?[bx2,bz,u1]:[ax,az,u0],B=sw?[ax,az,u0]:[bx2,bz,u1];
      const q=[[A[0],y0,A[1],A[2],v0],[B[0],y0,B[1],B[2],v0],[B[0],y1,B[1],B[2],v0+vs],[A[0],y1,A[1],A[2],v0+vs]];
      const nl=len,nx=(sw?ez:-ez)/nl*127,nz=(sw?-ex:ex)/nl*127;
      for(let t=0;t<4;t++){N[(v+t)*3]=nx;N[(v+t)*3+2]=nz;P.set([q[t][0],q[t][1],q[t][2]],(v+t)*3);U.set([q[t][3],q[t][4]],(v+t)*2);Cc[(v+t)*3]=R;Cc[(v+t)*3+1]=G;Cc[(v+t)*3+2]=Bb}
      I.set([v,v+1,v+2,v,v+2,v+3],ii);v+=4;ii+=6}
    // Dam
    const cont=[];for(let j=0;j<n;j++)cont.push(new THREE.Vector2(b.pts[j*2]-ox,b.pts[j*2+1]-oz));
    const tris=THREE.ShapeUtils.triangulateShape(cont,[]);const rc=tmp.copy(ROOF_COL[b.col]).multiplyScalar(0.85+r*0.25);
    for(const t of tris){if(rv+3>nr*3)break;let a=cont[t[0]],bb=cont[t[1]],cc=cont[t[2]];
      if((bb.y-a.y)*(cc.x-a.x)-(bb.x-a.x)*(cc.y-a.y)<0){const s=bb;bb=cc;cc=s}
      [a,bb,cc].forEach((p,m)=>{RP.set([p.x,y1,p.y],(rv+m)*3);RC.set([rc.r*255,rc.g*255,rc.b*255],(rv+m)*3)});rv+=3}}
  const gw=new THREE.BufferGeometry();gw.setAttribute('position',new THREE.BufferAttribute(P.subarray(0,v*3),3));gw.setAttribute('uv',new THREE.BufferAttribute(U.subarray(0,v*2),2));
  gw.setAttribute('color',new THREE.BufferAttribute(Cc.subarray(0,v*3),3,true));gw.setAttribute('normal',new THREE.BufferAttribute(N.subarray(0,v*3),3,true));gw.setIndex(new THREE.BufferAttribute(I.subarray(0,ii),1));gw.computeBoundingSphere();
  const gr=new THREE.BufferGeometry();gr.setAttribute('position',new THREE.BufferAttribute(RP.subarray(0,rv*3),3));gr.setAttribute('color',new THREE.BufferAttribute(RC.subarray(0,rv*3),3,true));{const rn=new Int8Array(rv*3);for(let i=1;i<rn.length;i+=3)rn[i]=127;gr.setAttribute('normal',new THREE.BufferAttribute(rn,3,true))}gr.computeBoundingSphere();
  const grp=new THREE.Group();grp.position.set(ox,0,oz);grp.add(new THREE.Mesh(gw,M.wall),new THREE.Mesh(gr,M.roof));grp.matrixAutoUpdate=false;grp.updateMatrix();scene.add(grp);return grp}
let TREE_GEO=null;
function buildTrees(c){const n=c.trees.length/3;if(!n)return null;const M=cityMats();
  if(!TREE_GEO){const a=new THREE.PlaneGeometry(1,2);a.translate(0,1,0);const b=a.clone();b.rotateY(Math.PI/2);TREE_GEO=new THREE.BufferGeometry();
    const pa=new Float32Array([...a.attributes.position.array,...b.attributes.position.array]),ua=new Float32Array([...a.attributes.uv.array,...b.attributes.uv.array]),na=new Float32Array(pa.length);for(let i=1;i<na.length;i+=3)na[i]=1;
    const ia=[...a.index.array,...b.index.array.map(i=>i+4)];TREE_GEO.setAttribute('position',new THREE.BufferAttribute(pa,3));TREE_GEO.setAttribute('uv',new THREE.BufferAttribute(ua,2));TREE_GEO.setAttribute('normal',new THREE.BufferAttribute(na,3));TREE_GEO.setIndex(ia)}
  const m=new THREE.InstancedMesh(TREE_GEO,M.tree,n),mt=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),p=new THREE.Vector3(),ax=new THREE.Vector3(0,1,0);
  for(let i=0;i<n;i++){const x=c.trees[i*3],z=c.trees[i*3+1],r=hash2(x,z),s=4+r*5;
    p.set(x-c.x,fixH(x,z,c.trees[i*3+2])-0.3,z-c.z);q.setFromAxisAngle(ax,r*6.28);sc.set(s*(0.8+r*0.4),s,s*(0.8+r*0.4));mt.compose(p,q,sc);m.setMatrixAt(i,mt)}
  m.position.set(c.x,0,c.z);m.frustumCulled=false;const g=new THREE.Group();g.add(m);scene.add(g);return g}
// Hər kadr: kameraya yaxın çankları qur/göstər, uzaqları gizlət və ya sil. Bir kadrda ən çox bir ağır iş.
function cityUpdate(cam){
  if(!CITY.ready||!scene)return;const now=performance.now();if(now-CITY.t<120)return;CITY.t=now;
  let work=0;
  for(const C of CITY.cities)for(const c of C.chunks.values()){
    const d=Math.hypot(c.x-cam.x,c.z-cam.z,Math.max(0,cam.y-300)*0.6);
    if(c.mBig&&c.mBig.parent!==scene)c.mBig=null;
    if(c.mSmall&&c.mSmall.parent!==scene)c.mSmall=null;
    if(c.mTree&&c.mTree.parent!==scene)c.mTree=null;
    if(d<FAR_BIG){if(!c.mBig&&c.big.length&&work<1){c.mBig=buildBlds(c.big,c);work++}if(c.mBig)c.mBig.visible=true}else if(c.mBig)c.mBig.visible=false;
    if(d<FAR_SMALL){if(!c.mSmall&&c.small.length&&work<1){c.mSmall=buildBlds(c.small,c);work++}if(c.mSmall)c.mSmall.visible=true}
    else if(c.mSmall&&d>FAR_SMALL*1.4){scene.remove(c.mSmall);c.mSmall.traverse(o=>o.geometry&&o.geometry.dispose());c.mSmall=null}else if(c.mSmall)c.mSmall.visible=false;
    if(d<FAR_TREE){if(!c.mTree&&c.trees.length&&work<1){c.mTree=buildTrees(c);work++}if(c.mTree)c.mTree.visible=true}else if(c.mTree)c.mTree.visible=false}
}
