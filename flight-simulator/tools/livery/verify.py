# Həndəsənin dəyişmədiyini və UV gərilməsini yoxlayır: python3 -I yox, liv qovluğundan işlədilir
import json,struct,sys,os,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def rd(p):
    b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];return json.loads(b[20:20+n]),b[28+n:]
def acc(j,b,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d=np.dtype(CT[a['componentType']]);k=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride',0) or d.itemsize*k
    r=np.ndarray((a['count'],k),d,b,o,(s,d.itemsize)).astype(np.float64)
    if a.get('normalized'):r/=np.iinfo(d).max
    return r
def nodes(j):
    def M(n):
        if 'matrix' in n:return np.array(n['matrix']).reshape(4,4).T
        m=np.eye(4);x,y,z,w=n.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]);m[:3,:3]=R*np.array(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);return m
    out=[]
    def w(i,P):
        n=j['nodes'][i];m=P@M(n)
        if 'mesh' in n:out.append((n['mesh'],m))
        for c in n.get('children',[]):w(c,m)
    for r in j['scenes'][j.get('scene',0)]['nodes']:w(r,np.eye(4))
    return out
def tris(p,uv=False):
    j,b=rd(p);T=[];U=[];K=[]
    for me,m in nodes(j):
        for q in j['meshes'][me]['primitives']:
            P=acc(j,b,q['attributes']['POSITION'])@m[:3,:3].T+m[:3,3];ix=acc(j,b,q['indices']).astype(int).ravel() if 'indices' in q else np.arange(len(P));ix=ix[:len(ix)//3*3].reshape(-1,3)
            T.append(P[ix]);t=q['attributes'].get('TEXCOORD_0')
            mat=j['materials'][q['material']] if 'material' in q else {};nm=mat.get('name','')
            U.append(acc(j,b,t)[ix] if t is not None else np.zeros((len(ix),3,2)));K+= [nm]*len(ix)
    return np.concatenate(T),np.concatenate(U),np.array(K),j
def key(T):
    c=np.round(T.reshape(len(T),-1)/max(np.ptp(T),1e-9)*2e5).astype(np.int64);c=c.reshape(-1,3,3)
    s=c.sum(1);return s[np.lexsort(s.T)]
for k,f in dict(A320='A320fg',B737='B737',A350='A350',B787='B787',B744='B744',A3ST='A3ST',A225='A225',A380='A380').items():
    o,_,_,_=tris(f'orig/{f}.glb');n,U,K,j=tris(f'/home/user/hebibovi.github.io/flight-simulator/assets/aircraft/{f}.glb')
    same=len(o)==len(n) and np.abs(key(o)-key(n)).max()
    L=np.char.startswith(np.char.lower(K.astype(str)),'caspianair');T,W=n[L],U[L]*[4096,2048]
    e1,e2=T[:,1]-T[:,0],T[:,2]-T[:,0];A=np.linalg.norm(np.cross(e1,e2),axis=1)/2
    x=e1/np.maximum(np.linalg.norm(e1,axis=1,keepdims=True),1e-9);nn=np.cross(e1,e2);nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-12);y=np.cross(nn,x)
    S=np.stack([np.stack([(e1*x).sum(1),(e2*x).sum(1)],-1),np.stack([(e1*y).sum(1),(e2*y).sum(1)],-1)],1);d1,d2=W[:,1]-W[:,0],W[:,2]-W[:,0];D=np.stack([d1,d2],-1)
    ok=(A>A.sum()*1e-7);J=D[ok]@np.linalg.inv(S[ok]);sv=np.linalg.svd(J,compute_uv=False);r=sv[:,0]/np.maximum(sv[:,1],1e-9);a=A[ok];u=sv[:,0]>1e-3
    r,a=r[u],a[u];q=np.argsort(r);cw=np.cumsum(a[q])/a.sum();pc=lambda p:r[q][np.searchsorted(cw,p)]
    print(k,'tris',len(o),len(n),'maxdiff',same,'liv',L.sum(),'aniso p50/p90/p97 %.2f %.2f %.2f'%(pc(.5),pc(.9),pc(.97)),set(K.tolist()) if not L.any() else '',flush=True)
