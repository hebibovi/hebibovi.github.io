import re,numpy as np
from comp import load,comps,Ms
def tri(q):return q['P'][q['I']]
def cls_single(k,q,eng,Rx,tailz,winglet=0.47,keepz=None):
    """Tək meshli modellər: komponent qutusu + mövqe ilə hissə təyini"""
    A=Ms[k]['A'];T=tri(q);C=T.mean(1);c=comps(q['P'],q['I']);n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);n/=np.linalg.norm(n,axis=1)[:,None]+1e-12
    out=np.array(['']*len(T),dtype=object);mx=np.abs(T[:,:,0]).max(1)
    for a in np.unique(c):
        m=c==a;P=T[m].reshape(-1,3);l,h=P.min(0),P.max(0);ax=max(abs(l[0]),abs(h[0]));cx=(l+h)/2;d=h-l
        en=[e for e in eng if abs(cx[0]-e[0])<e[2]*0.35 and h[1]<e[1]+e[2]*1.3 and d[1]>e[2]*1.2 and d[2]>e[2]*1.0]
        if ax<1.0 and h[1]>A['H']*0.45 and d[2]>A['L']*0.1:out[m]='V'
        elif en and d[1]>0.6*e_h(en[0]) and d[2]>e_h(en[0])*.9:out[m]='E'
        elif any(abs(cx[0]-e[0])<e[2]*0.5 and d[1]>e[2] and d[2]<e[2] for e in eng):out[m]=''   # ventilyator
        elif l[2]>tailz and ax>Rx*1.5:out[m]='H'
        elif any(np.hypot(cx[0]-e[0],cx[1]-e[1])<e[2]*0.35 for e in eng) and d[2]<e_h(eng[0])*.9:out[m]=''
        elif any(np.hypot(cx[0]-e[0],cx[1]-e[1])<e[2]*0.85 and max(d[0],d[1])<e[2]*1.1 for e in eng) and d[2]<1.6:out[m]=''
        elif ax>A['S']*.49 and d[1]>1 and d[0]<1:out[m]='L'
        elif d[0]<1.4 and ax>Rx*1.05 and d[2]<A['L']*0.25:out[m]='S'
        else:out[m]='B'
    b=out=='B';out[b&(mx<=Rx*1.1)]='F';out[b&(mx>Rx*1.1)]='W';out[(out=='W')&(C[:,2]>tailz)]='H'
    out[(out=='W')&(np.abs(C[:,0])>A['S']*winglet)&(np.abs(n[:,0])>0.55)]='L'
    return out
def e_h(e):return e[2]*1.6
def by_name(rules):
    def f(k,q):
        for r,c in rules:
            if re.search(r,q['name']):
                return np.array([c]*len(q['I']),dtype=object)
        return np.array(['']*len(q['I']),dtype=object)
    return f
# mühərriklər: (x, y, radius)
ENG={'B737':[(-5.05,-1.85,1.1),(5.05,-1.85,1.1)],'A350':[(-10.15,-1.75,1.95),(10.15,-1.75,1.95)],'B787':[(-9.9,-1.65,2.05),(9.9,-1.65,2.05)],
 'A380':[(-14.8,-3.7,1.85),(14.8,-3.7,1.85),(-25.75,-2.7,1.85),(25.75,-2.7,1.85)],'A320':[(-6.35,-1.45,1.1),(6.35,-1.45,1.1)],
 'B744':[(-21,-2.1,1.35),(21,-2.1,1.35),(-13.4,-2.6,1.35),(13.4,-2.6,1.35)],'A3ST':[(-8.1,-2.25,1.55),(8.1,-2.25,1.55)],
 'A225':[(s*x,y,1.5) for s in(-1,1) for x,y in((25,.05),(17.4,.3),(9.5,.65))]}
def classify(k,q):
    if k=='B737':return cls_single(k,q,ENG[k],2.0,13) if q['name']=='B737' else np.array(['']*len(q['I']),dtype=object)
    if k=='A350':return cls_single(k,q,ENG[k],3.05,22)
    if k=='B787':return cls_single(k,q,ENG[k],3.0,19)
    if k=='A380':return cls_single(k,q,ENG[k],3.75,19) if q['name']=='Object_5' else np.array(['']*len(q['I']),dtype=object)
    return NAMES[k](k,q)
NAMES={
'A320':by_name([(r'^(Fuselage|Belly|Nose$|Door[LR]\d$|Cargo\d$|GearNFwd|Gear[LR]Door)','F'),(r'^(Vstab|Rudder)','V'),(r'^(Hstab|Elevator)','H'),(r'^Fairing','S'),
  (r'^(Wings|Aileron|Flap|Slat|Spoiler|Wingtips)','W'),(r'^(Engine[LR]|Intake(\.\d+)?$|Nacelle)','E'),(r'^Pylon','S'),(r'^(Core|Nozzle)','D')]),
'A3ST':by_name([(r'^(FuselageMain|CargoDoorMain|CrewDoor|LRbay|NGdoor|[LR]G)','F'),(r'^(Vstab|Rudder)','V'),(r'^(Hstabs|Elevator)','H'),(r'^HstabSup','F'),(r'^Stail','T'),
  (r'^(Wings$|Slats|[LR]Flap(IN|M|O)$|[LR]aileron|sp\d)','W'),(r'^WingsAT','F'),(r'^(FlapsSUP|[LR]FlapsLow|pylons|Ant)','S'),(r'^wingsExt_1','L'),(r'^(Eng\d|reverser)','E')]),
'B744':by_name([(r'^(fuselage|nosecone|nlg_large|nlg_small|cargodoor1|wlg_(inner|outer)_door)','F'),(r'^(vstab|rudder)','V'),(r'^(hstab|elevator)','H'),(r'^winglet','L'),(r'^(wing_|aileron|flap_.*_\d_\d|speedbrake|LEinb)','W'),
  (r'^(flap_.*_h_|eng_\d_2)','S'),(r'^engine_(reverser|body_1|chrome)','E'),(r'^engine_nozzle','D')]),
'A225':by_name([(r'^(Fuselage$|UC-Blister|Fuselage_[LR]|[LR]-[NM]G-.*Door)','F'),(r'(TailFin|Rudder)','V'),(r'(TailPlane|Elevator)','H'),(r'(Wing-|-Flap-\d|Flap-Cover|Aileron|Spoilers|Wing_ID)','W'),
  (r'(Flap-Br|Mount)','S'),(r'Engine-..-Casing|Engine_Stripes','E'),(r'Jetpipe|Bypass','D')])}
