import json,struct,numpy as np,io
from PIL import Image
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,f):
        d=open(f,'rb').read();n=struct.unpack('<I',d[12:16])[0];s.j=json.loads(d[20:20+n]);s.b=d[28+n:]
        s.views=[s.b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']] for v in s.j.get('bufferViews',[])]
    def acc(s,i):
        a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);c=NC[a['type']];st=v.get('byteStride',0) or t.itemsize*c
        raw=np.frombuffer(s.views[a['bufferView']],np.uint8);o=a.get('byteOffset',0);n=a['count']
        idx=o+np.arange(n)[:,None]*st+np.arange(t.itemsize*c)[None]
        r=raw[idx].tobytes();r=np.frombuffer(r,t).reshape(n,c)
        if a.get('normalized'):r=r.astype(np.float32)/np.iinfo(t).max
        return r.copy()
    def img(s,i):
        im=s.j['images'][i];return Image.open(io.BytesIO(s.views[im['bufferView']]))
    def add_acc(s,arr,typ,ct,target=None,mm=False,norm=False):
        arr=np.ascontiguousarray(arr);s.j['bufferViews'].append({'buffer':0,'byteLength':arr.nbytes,**({'target':target} if target else {})});s.views.append(arr.tobytes())
        a={'bufferView':len(s.views)-1,'componentType':ct,'count':len(arr),'type':typ}
        if mm:a['min']=[float(x) for x in arr.min(0)];a['max']=[float(x) for x in arr.max(0)]
        if norm:a['normalized']=True
        s.j['accessors'].append(a);return len(s.j['accessors'])-1
    def add_img(s,data,mime,name):
        s.j['bufferViews'].append({'buffer':0,'byteLength':len(data)});s.views.append(data)
        s.j.setdefault('images',[]).append({'bufferView':len(s.views)-1,'mimeType':mime,'name':name});return len(s.j['images'])-1
    def node_mats(s):
        out={}
        def loc(n):
            if 'matrix' in n:return np.array(n['matrix'],float).reshape(4,4).T
            T=np.eye(4);T[:3,3]=n.get('translation',[0,0,0]);x,y,z,w=n.get('rotation',[0,0,0,1]);R=np.eye(4);R[:3,:3]=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]
            return T@R@np.diag(list(n.get('scale',[1,1,1]))+[1])
        def rec(i,P):
            n=s.j['nodes'][i];M=P@loc(n);out[i]=M
            for c in n.get('children',[]):rec(c,M)
        for r in s.j['scenes'][s.j.get('scene',0)]['nodes']:rec(r,np.eye(4))
        return out
    def gc(s):
        # istifadə olunmayan accessor / view / şəkil / tekstura / materialı at
        j=s.j;um=sorted({p['material'] for m in j['meshes'] for p in m['primitives'] if 'material' in p});mm={o:i for i,o in enumerate(um)}
        for m in j['meshes']:
            for p in m['primitives']:
                if 'material' in p:p['material']=mm[p['material']]
        j['materials']=[j['materials'][i] for i in um]
        tx=[]
        def walk(o,f):
            if isinstance(o,dict):
                for k,v in o.items():
                    if k.endswith('Texture') and isinstance(v,dict) and 'index' in v:f(v)
                    else:walk(v,f)
        ut=set();walk({'m':None},lambda v:0)
        for m in j['materials']:walk(m,lambda v:ut.add(v['index']))
        ut=sorted(ut);tm={o:i for i,o in enumerate(ut)}
        for m in j['materials']:walk(m,lambda v:v.__setitem__('index',tm[v['index']]))
        j['textures']=[j['textures'][i] for i in ut];ui=sorted({t['source'] for t in j['textures']});im={o:i for i,o in enumerate(ui)}
        for t in j['textures']:t['source']=im[t['source']]
        j['images']=[j['images'][i] for i in ui]
        ua=set()
        def pa(f):
            for m in j['meshes']:
                for p in m['primitives']:
                    p['attributes']={k:f(v) for k,v in p['attributes'].items()}
                    if 'indices' in p:p['indices']=f(p['indices'])
            for a in j.get('animations',[]):
                for q in a['samplers']:q['input']=f(q['input']);q['output']=f(q['output'])
        pa(lambda v:(ua.add(v),v)[1]);ua=sorted(ua);am={o:i for i,o in enumerate(ua)};pa(lambda v:am[v]);j['accessors']=[j['accessors'][i] for i in ua]
        uv=sorted({a['bufferView'] for a in j['accessors']}|{i['bufferView'] for i in j['images']});vm={o:i for i,o in enumerate(uv)}
        for a in j['accessors']:a['bufferView']=vm[a['bufferView']]
        for i in j['images']:i['bufferView']=vm[i['bufferView']]
        j['bufferViews']=[j['bufferViews'][i] for i in uv];s.views=[s.views[i] for i in uv]
        for k in ('images','textures'):
            if not j[k]:del j[k]
    def save(s,f):
        s.gc();b=b''
        for v,d in zip(s.j['bufferViews'],s.views):
            b+=b'\0'*(-len(b)%4);v['byteOffset']=len(b);b+=d
        b+=b'\0'*(-len(b)%4);s.j['buffers']=[{'byteLength':len(b)}];h=json.dumps(s.j,separators=(',',':')).encode();h+=b' '*(-len(h)%4)
        open(f,'wb').write(struct.pack('<4sIII4s',b'glTF',2,28+len(h)+len(b),len(h),b'JSON')+h+struct.pack('<I4s',len(b),b'BIN\0')+b)
