import sys,io,json,copy,numpy as np;sys.path.insert(0,'liv')
from parts import *;from ref import fpoly;from PIL import Image,ImageDraw,ImageFont
import os;REPO=os.environ.get('REPO','/home/user/hebibovi.github.io/flight-simulator/');LV=REPO+'assets/livery/'
W,H=4096,2048;SS=2
WHITE=(244,246,248);NAVY=(15,50,98);CYAN=(0,158,212);STEEL=(58,118,178);GREY=(196,201,206);DOORC=(120,128,136);LINE=(212,216,220);GLASS=(16,21,28)
FONT='/usr/share/fonts/opentype/inter/InterDisplay-BoldItalic.otf'
emblem=Image.open(LV+'emblem.png').convert('RGBA');_e=np.asarray(emblem,np.float32).copy();_d=np.abs(_e[...,:3]-np.array((9,40,72))).max(-1);_e[...,3]*=np.clip((_d-25)/60,0,1);emblem=Image.fromarray(_e.astype(np.uint8),'RGBA')
def navy(im):
    a=np.asarray(im).copy();a[...,:3]=NAVY;return Image.fromarray(a,'RGBA')
flag=Image.open(LV+'flag.png').convert('RGBA')
def title(cargo):return Image.open(LV+('title_cargo.png' if cargo else 'title.png')).convert('RGBA')
def regimg(t,col):
    f=ImageFont.truetype(FONT,150);b=f.getbbox(t);im=Image.new('RGBA',(b[2]-b[0]+8,b[3]-b[1]+8),col+(0,));ImageDraw.Draw(im).text((4-b[0],4-b[1]),t,font=f,fill=col+(255,));return im
REG=dict(A320='4K-CA320',B737='4K-CB738',A350='4K-CA359',B787='4K-CB789',B744='4K-CB744',A3ST='4K-CC300',A225='4K-CC225',A380='4K-CA388')
# Təyyarə üzrə: qapılar (z mərkəz, y alt, y üst, en), pəncərə cərgələri (y, z0, z1, addım, en, hünd), kabin şüşəsi, başlıq
CFG={
'A320':dict(doors=[(-13.85,.17,2.07,1.1),(10.32,.17,2.07,1.1)],exits=[(-4.62,.62,1.48,.5),(-3.8,.62,1.48,.5)],cargo=[(-10.8,-1.25,.15,1.75),(3.5,-1.25,.15,1.75)],win=[],title=dict(z=-12.7,h=1.02,el=26),reg=(.12,.42),sweep=.26),
'B737':dict(doors=[(-14.95,-.72,1.12,.82),(12.95,-.55,1.2,.78)],exits=[(-2.3,.15,1.05,.5),(-1.3,.15,1.05,.5)],cargo=[(-10.2,-1.75,-.7,1.3),(6.2,-1.7,-.65,1.3)],win=[(.62,-14.2,12.3,.515,.25,.36)],
  cock=dict(zr=-16.35,lo=.16,hi=.78,panes=[(1.5,31),(34,61),(64,89)]),title=dict(z=-13.6,h=1.0,el=32),reg=(-.55,.42),sweep=.25),
'A350':dict(doors=[(-26.5,.8,2.75,1.07),(-16.6,.8,2.75,1.07),(3.45,.8,2.75,1.07),(14.05,.8,2.75,1.07)],cargo=[(-21.5,-1.15,.45,2.7),(8.2,-1.1,.5,2.7)],win=[(1.97,-25.4,18.2,.635,.29,.42)],
  cock=dict(zr=-29.3,lo=1.82,hi=2.62,mask=.17,panes=[(1.2,29),(31.5,58),(60.5,88)]),title=dict(z=-25.2,h=1.45,el=25),reg=(.35,.62),sweep=.24),
'B787':dict(doors=[(-24.45,.8,2.65,1.07),(-10.9,.8,2.65,1.07),(5.6,.75,2.6,1.07),(15.1,.65,2.5,1.07)],cargo=[(-18,-1.35,.35,2.7),(10.2,-1.35,.3,2.6)],win=[(1.9,-23.4,18.6,.61,.29,.48)],
  cock=dict(zr=-27.85,lo=1.1,hi=1.95,panes=[(1.2,43),(46,88)]),title=dict(z=-23.2,h=1.4,el=32),reg=(.05,.62),sweep=.24),
'B744':dict(doors=[(-26.05,-.3,1.68,1.1),(-17.0,-.3,1.68,1.1),(-5.15,-.3,1.68,1.1),(4.4,-.3,1.68,1.1),(18.95,-.25,1.7,1.1),(-20.35,2.4,4.45,1.0)],cargo=[(-21.7,-2.4,-.75,2.65),(9.2,-2.1,-.45,2.6)],
  win=[(.73,-33.3,20.6,.51,.27,.38),(3.37,-26.3,-13.6,.51,.27,.38)],title=dict(z=-13.0,h=1.4,y=2.0),reg=(-.85,.66),sweep=.24),
'A380':dict(doors=[(-30.08,-1.12,.85,1.1),(-19.8,-1.12,.85,1.1),(-3.6,-1.12,.85,1.1),(8.45,-1.12,.85,1.1),(17.4,-1.12,.85,1.1),(-15.5,1.65,3.6,1.1),(4.0,1.65,3.6,1.1),(13.0,1.65,3.6,1.1)],cargo=[(-22.8,-3.2,-1.55,3.0),(11.3,-2.8,-1.5,2.9)],
  win=[(-.02,-28.9,19.9,.635,.29,.42),(2.75,-25.4,18.4,.635,.29,.42)],cock=dict(zr=-32.65,lo=.48,hi=1.22,panes=[(1.5,31),(33.5,61),(63.5,88)]),title=dict(z=-28.6,h=1.42,y=.93),reg=(.95,.78),sweep=.24),
'A3ST':dict(doors=[],crew=[(-21.0,-1.68,-.55,.62)],cargo=[],win=[(.22,-15.5,-13.6,1.25,.42,.2)],visor=(-18.12,.62),title=dict(z=-16.6,h=1.65,y=2.35),reg=(.55,.7),sweep=.27),
'A225':dict(doors=[(-34.4,-.95,1.0,.9)],crew=[(-32.05,-1.4,.1,.85)],cargo=[],win=[],visor=(-30.6,-9),title=dict(z=-36.6,h=1.32,y=1.4),reg=(.95,.8),sweep=.25,finroot=(29.5,5.0,1.05)),
}
CHK={}
def smooth(a,n):
    p=np.pad(a,n,mode='edge');k=np.ones(2*n+1)/(2*n+1);return np.convolve(p,k,'valid')
def lerp(col,c,m):
    m=np.clip(m,0,1)[...,None].astype(np.float32);col+= (np.asarray(c,np.float32)-col)*m
def rrect(dx,dy,hw,hh,r,px):
    """yuvarlaq düzbucaqlının işarəli məsafəsi → örtük"""
    qx=np.abs(dx)-hw+r;qy=np.abs(dy)-hh+r;d=np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r;return d
def cov(d,px):return np.clip(.5-d/px,0,1)
def stamp(col,im,u,v,extra=None):
    """im şəklini (u,v)∈[0,1] sahəsinə bilinear basır; mip üçün əvvəlcə kiçildilir"""
    m=(u>=0)&(u<=1)&(v>=0)&(v<=1)
    if extra is not None:m&=extra
    if not m.any():return
    A=np.asarray(im,np.float32);h,w=A.shape[:2];x=np.clip(u[m]*w-.5,0,w-1.001);y=np.clip(v[m]*h-.5,0,h-1.001);i=x.astype(int);j=y.astype(int);fx=(x-i)[:,None];fy=(y-j)[:,None]
    P=A.copy();P[...,:3]*=P[...,3:]/255;S=(P[j,i]*(1-fx)+P[j,i+1]*fx)*(1-fy)+(P[j+1,i]*(1-fx)+P[j+1,i+1]*fx)*fy;a=S[:,3:]/255;col[m]=col[m]*(1-a)+S[:,:3]
def fit(im,hpx):
    s=hpx/im.size[1];return im.resize((max(1,int(im.size[0]*s)),max(1,int(hpx))),Image.LANCZOS) if s<1 else im

class Bake:
  def __init__(s,k):
    s.k=k;s.A=Ms[k]['A'];s.c=CFG[k];s.L=s.A['L'];s.g,s.o=load(k)
    for q in s.o:q['cls']=classify(k,q)
    if k=='A3ST':
        for q in s.o:
            T=tri(q);n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);n/=np.linalg.norm(n,axis=1)[:,None]+1e-12;t=q['cls']=='T';q['cls'][t]='H';q['cls'][t&(np.abs(n[:,0])>.6)&(np.abs(T.mean(1)[:,0])>7.6)]='L'
    for q in s.o:
        nm=s.g.j['materials'][q['mat']].get('name','')
        if k=='A3ST' and q['name']=='Glass' or k=='A225' and q['name']=='Fuselage-Windows' or k=='B744' and q['name']=='cockpit_windows':q['cls'][:]='G'
    s.fus();s.layout()
  def tris(s,code):
    r=[tri(q)[q['cls']==code] for q in s.o];return np.concatenate([x for x in r if len(x)] or [np.zeros((0,3,3))])
  # ---- gövdə: mərkəz oxu ətrafında açılış (dikiş qarının altında)
  def fus(s):
    T=s.tris('F');w=np.random.default_rng(1).dirichlet([1,1,1],40);P=np.einsum('kj,tjc->tkc',w,T).reshape(-1,3);P=np.r_[P,T.reshape(-1,3)]
    n=int(s.L*2);s.zb=np.linspace(-s.L/2,s.L/2,n);b=np.clip(np.round((P[:,2]+s.L/2)/s.L*(n-1)).astype(int),0,n-1);lo=np.full(n,1e9);hi=np.full(n,-1e9)
    np.minimum.at(lo,b,P[:,1]);np.maximum.at(hi,b,P[:,1]);ok=lo<1e8;lo=np.interp(s.zb,s.zb[ok],lo[ok]);hi=np.interp(s.zb,s.zb[ok],hi[ok]);s.ylo=lo;s.yhi=hi
    m=np.abs(s.zb)<s.L*.32;c=(lo+hi)/2;mid=np.median(c[(s.zb<-s.L*.15)&(s.zb>-s.L*.3)]);c=np.where(np.abs(s.zb)<s.L*.3,np.interp(s.zb,[-s.L*.3,s.L*.3],[c[np.argmin(np.abs(s.zb+s.L*.3))],c[np.argmin(np.abs(s.zb-s.L*.3))]]),c);s.yc=smooth(c,3)
    s.R=np.percentile(np.hypot(T[...,0],T[...,1]-np.interp(T[...,2],s.zb,s.yc)),97)
  def cy(s,z):return np.interp(z,s.zb,s.yc)
  def fphi(s,T):
    x=T[...,0];y=T[...,1]-s.cy(T[...,2]);f=np.degrees(np.arctan2(x,y));r=np.hypot(x,y);C=T.mean(1);fc=np.degrees(np.arctan2(C[:,0],C[:,1]-s.cy(C[:,2])))[:,None]
    f=np.where(r<.06,fc,f);f=fc+((f-fc+180)%360-180);return f
  def layout(s):
    s.FM=8.0;Hf=int(min(1250,max(1000,2*np.pi*s.R*W/s.L*.74)));s.Hf=Hf;s.fz=s.L+.3
    s.P={'F':(0,0,W,Hf)};rest=H-Hf-8;y0=Hf+8
    V=s.tris('V').reshape(-1,3);s.vb=(V[:,2].min()-.15,V[:,2].max()+.15,V[:,1].min()-.15,V[:,1].max()+.15)
    vw=s.vb[1]-s.vb[0];vh=s.vb[3]-s.vb[2];sc=min((rest-4)/vh,860/vw);a,b=int(vw*sc),int(vh*sc);s.P['VL']=(4,y0,a,b);s.P['VR']=(a+12,y0,a,b);X=2*a+20
    e=ENG[s.k];s.eng=e;ET=s.tris('E');s.ei=None
    # mühərrik: ən yaxın mərkəz; z başlanğıcı hər mühərrik üçün
    def ek(C):return np.argmin([(C[:,0]-q[0])**2+(C[:,1]-q[1])**2 for q in e],0)
    s.ek=ek;i=ek(ET.mean(1));s.ez=[ET[i==j][...,2].min() for j in range(len(e))];s.ec=[((ET[i==j][...,0].min()+ET[i==j][...,0].max())/2,(ET[i==j][...,1].min()+ET[i==j][...,1].max())/2) for j in range(len(e))]
    s.el=max(ET[i==j][...,2].max()-s.ez[j] for j in range(len(e)))+.04;s.er=max((ET[i==j][...,0].max()-ET[i==j][...,0].min())/2 for j in range(len(e)))
    ew,eh=560,420;s.P['E']=(W-ew-4,y0,ew,eh);s.P['L']=(W-ew-4,y0+eh+8,256,rest-eh-70);s.P['sw']=(W-ew-4+264,y0+eh+8,288,48)
    ww=W-ew-12-X;
    s.hs={}
    for c in 'WH':
        t=s.tris(c).reshape(-1,3);ax=np.abs(t[:,0]);x0,x1=ax.min()-.05,ax.max()+.05
        tt=s.tris(c);w_=np.random.default_rng(4).dirichlet([1,1,1],60);Q=np.einsum('kj,tjc->tkc',w_,tt).reshape(-1,3);qx=np.abs(Q[:,0]);bn=np.linspace(x0+.35*(x1-x0),x1-.08*(x1-x0),16);bc=(bn[:-1]+bn[1:])/2
        mn=np.array([Q[(qx>=p)&(qx<=q),2].min() for p,q in zip(bn[:-1],bn[1:])]);m=np.polyfit(bc,mn,1)[0]
        v=t[:,2]-m*ax;s.hs[c]=dict(m=m,x0=x0,x1=x1,v0=v.min()-.05,v1=v.max()+.05)
    hw=int((rest-24)*.31);hh=int((rest-24)*.19)
    s.P['WT']=(X,y0,ww,hw);s.P['WB']=(X,y0+hw+8,ww,hw);s.P['HT']=(X,y0+2*hw+16,ww//2-4,rest-2*hw-24);s.P['HB']=(X+ww//2+4,y0+2*hw+16,ww//2-4,rest-2*hw-24)
    d=s.tris('L').reshape(-1,3);s.lb=(d[:,2].min()-.05,d[:,2].max()+.05,d[:,1].min()-.05,d[:,1].max()+.05) if len(d) else (0,1,0,1)
  SW=['S','D','M','G','N','I']
  SWC={'S':(222,226,230),'D':(150,150,152),'M':(186,190,196),'G':(12,16,22),'N':NAVY,'I':(150,155,160)}
  # ---- UV (piksel, y aşağı)
  def uv(s,code,T,nr):
    n=len(T);C=T.mean(1);o=np.zeros((n,3,2));key=np.zeros(n,int)
    def put(m,box,u,v,kk):
        x,y,w,h=s.P[box];pad=3;o[m,:,0]=x+pad+np.clip(u,0,1)*(w-2*pad);o[m,:,1]=y+pad+np.clip(v,0,1)*(h-2*pad);key[m]=kk
    al=np.ones(n,bool)
    if code=='F':
        f=s.fphi(T);put(al,'F',(T[...,2]+s.fz/2)/s.fz,(f+180+s.FM)/(360+2*s.FM),1);key[:]=np.where(f.max(1)>180,2,np.where(f.min(1)<-180,3,1))
    elif code=='V':
        sg=np.where(np.abs(nr[:,0])>.15,np.sign(nr[:,0]),np.sign(C[:,0]))
        if s.k!='A225':sg=np.where(np.abs(C[:,0])>.03,np.sign(C[:,0]),sg)
        a,b,c,d=s.vb;u=(T[...,2]-a)/(b-a);v=(d-T[...,1])/(d-c)
        for S,bx,kk in((-1,'VL',4),(1,'VR',5)):
            m=(sg<0) if S<0 else (sg>=0);put(m,bx,u[m],v[m],kk)
    elif code in 'WH':
        q=s.hs[code];ax=np.abs(T[...,0]);u=(ax-q['x0'])/(q['x1']-q['x0']);v=(T[...,2]-q['m']*ax-q['v0'])/(q['v1']-q['v0'])
        for up,kk in((True,6),(False,7)):
            m=(nr[:,1]>=0)==up;put(m,code+('T' if up else 'B'),u[m],v[m],kk+(10 if code=='H' else 0))
    elif code=='E':
        i=s.ek(C);cx=np.array([c[0] for c in s.ec])[i];cy=np.array([c[1] for c in s.ec])[i];z0=np.array(s.ez)[i];x=T[...,0]-cx[:,None];y=T[...,1]-cy[:,None]
        fc=np.degrees(np.arctan2(C[:,0]-cx,C[:,1]-cy))[:,None];f=np.degrees(np.arctan2(x,y));f=fc+((f-fc+180)%360-180)
        put(al,'E',(T[...,2]-z0[:,None])/s.el,(f+200)/400,1);key[:]=np.where(f.max(1)>180,2,np.where(f.min(1)<-180,3,1))
    elif code=='L':
        a,b,c,d=s.lb;put(al,'L',(T[...,2]-a)/(b-a),(d-T[...,1])/(d-c),1)
    else:
        x,y,w,h=s.P['sw'];i=s.SW.index(code);o[...,0]=x+48*i+24;o[...,1]=y+24
    return o,key
  # ---- xətlər
  def curve(s,y):
    zr,yt,m=s.cr;d=np.maximum(yt-y,0);full=yt-s.cb;q=(s.c['sweep']*s.L-m*full)/full**2
    return zr+m*(y-yt)-q*d*d
  def finle(s):
    V=s.tris('V');P=V.reshape(-1,3);y0,y1=P[:,1].min(),P[:,1].max();w=np.random.default_rng(2).dirichlet([1,1,1],60);Q=np.einsum('kj,tjc->tkc',w,V).reshape(-1,3);Q=np.r_[Q,P]
    ys=np.linspace(y0+.45*(y1-y0),y0+.88*(y1-y0),14);d=(y1-y0)*.03;le=[Q[np.abs(Q[:,1]-y)<d,2].min() for y in ys];te=[Q[np.abs(Q[:,1]-y)<d,2].max() for y in ys];s.lefit=np.polyfit(ys,le,1);s.tefit=np.polyfit(ys,te,1)
    s.cb=np.percentile(s.ylo[np.abs(s.zb)<s.L*.3],20)
    if 'finroot' in s.c:zr,yt,m=s.c['finroot'];s.cr=(zr,yt,m)
    else:
        yt=s.yhi[np.argmin(np.abs(s.zb-s.L*.2))];m=s.lefit[0];zr=np.polyval(s.lefit,yt);s.cr=(zr-.035*s.L,yt,m)
  def sweep(s,col,z,y,px,A=True):
    """dalğa zolağı: gövdədən quyruğa fasiləsiz"""
    u=z-s.curve(y);w=s.L*.011;sl=1.6   # px-in əyri istiqamətində genişlənməsi
    band=lambda a,b:np.minimum(np.clip(.5+(u-a)/(px*sl),0,1),np.clip(.5+(b-u)/(px*sl),0,1))
    lerp(col,CYAN,band(-2.1*w,-.55*w));lerp(col,NAVY,band(0,1e3));lerp(col,CYAN,band(2.4*w,5.0*w));lerp(col,STEEL,band(5.8*w,6.6*w));return u
  def paint_F(s):
    x0,y0,w,h=s.P['F'];ww,hh=w*SS,h*SS;pad=3
    # mövqe xəritəsi (yarım ölçü) üçbucaqlardan
    rw,rh=w//2,h//2;T=s.tris('F');f=s.fphi(T);buf=np.zeros((rh,rw,2),np.float32);dep=np.full((rh,rw),-1e9);rr=np.hypot(T[...,0],T[...,1]-s.cy(T[...,2]))
    for dphi in(-360,0,360):
        U=np.stack([(pad+(T[...,2]+s.fz/2)/s.fz*(w-2*pad))/2,(pad+(f+dphi+180+s.FM)/(360+2*s.FM)*(h-2*pad))/2],-1);ok=(U[...,1].max(1)>0)&(U[...,1].min(1)<rh)
        for i in np.nonzero(ok)[0]:fpoly(U[i],T[i,:,:2],rw,rh,buf,dep,rr[i])
    m=dep>-1e8;idx=np.arange(rw)
    for r in range(rh):
        g=m[r]
        if g.any() and not g.all():
            for c in(0,1):buf[r,:,c]=np.interp(idx,idx[g],buf[r,g,c])
    pos=np.stack([np.asarray(Image.fromarray(buf[...,c]).resize((ww,hh),Image.BILINEAR)) for c in(0,1)],-1);X=pos[...,0];Y=pos[...,1]
    z=(((np.arange(ww)+.5)/SS-pad)/(w-2*pad)*s.fz-s.fz/2).astype(np.float32)[None];phi=((np.arange(hh)+.5)/SS-pad)/(h-2*pad)*(360+2*s.FM)-180-s.FM
    Z=np.broadcast_to(z,X.shape);side=np.where(((phi+180)%360-180)<0,-1,1)[:,None];ax=np.abs(X);px=s.fz/ww*1.0;py=2*np.pi*s.R/hh
    col=np.empty((hh,ww,3),np.float32);col[:]=WHITE
    # panel xətləri: çox incə
    for fr in np.arange(-.40,.42,.082):
        lerp(col,LINE,cov(np.abs(Z-fr*s.L)-.012,px*1.3)*.8)
    el=np.degrees(np.arctan2(Y-s.cy(z),ax))
    for e in(-38,62):lerp(col,LINE,cov((np.abs(el-e))*np.pi/180*s.R-.012,py*1.3)*(np.abs(Z)<s.L*.36)*.8)
    u=s.sweep(col,Z,Y,px)
    dark=(u>0);dc=np.where(dark[...,None],np.array((150,170,195),np.float32),np.array(DOORC,np.float32))
    def blend(c,m):
        m=np.clip(m,0,1)[...,None];col[:]=col+(c-col)*m
    def door(zc,ya,yb,wd,ln=.028,win=True,handle=True,sm=None):
        i0=max(0,int((zc-wd+s.fz/2)/s.fz*ww)-8);i1=min(ww,int((zc+wd+s.fz/2)/s.fz*ww)+8);sl=np.s_[:,i0:i1];dz=Z[sl]-zc;dy=Y[sl]-(ya+yb)/2;k=np.ones(dz.shape,bool) if sm is None else np.broadcast_to(side==sm,dz.shape)
        d=rrect(dz,dy,wd/2,(yb-ya)/2,min(.16,wd*.2),px);C=col[sl];c=dc[sl];pp=max(px,py)
        a=cov(np.abs(d)-ln/2,pp)*k;C+=(c-C)*a[...,None]
        if win:
            d2=rrect(dz,Y[sl]-(ya+(yb-ya)*.66),.09,.14,.08,px);lerp(C,(170,176,182),cov(d2-.03,pp)*k);lerp(C,GLASS,cov(d2,pp)*k)
        if handle:
            a=cov(rrect(dz*side-(-wd*.28),Y[sl]-(ya+(yb-ya)*.46),.09,.025,.02,px),pp)*k;C+=(c-C)*a[...,None]
    dl=s.c['doors']+s.c.get('exits',[])
    for (yw,za,zb,pt,wd,hw) in s.c['win']:
        dd=[(d[0],d[3]/2+.12) for d in dl if d[1]<yw<d[2]];n=int((zb-za)/pt)
        for i in range(n+1):
            zc=za+i*pt
            if any(abs(zc-a)<b+wd/2 for a,b in dd):continue
            i0=int((zc-wd+s.fz/2)/s.fz*ww);i1=int((zc+wd+s.fz/2)/s.fz*ww)+1;sl=np.s_[:,i0:i1];d=rrect(Z[sl]-zc,Y[sl]-yw,wd/2,hw/2,wd*.46,px);pp=max(px,py);C=col[sl]
            up=(np.abs(phi)<150)[:,None];c=np.where(dark[sl][...,None],np.array((92,112,140),np.float32),np.array((198,203,208),np.float32));a=cov(d-.035,pp)*up;C+=(c-C)*a[...,None];lerp(C,GLASS,cov(d,pp)*up)
    for d in s.c['doors']:door(*d)
    for d in s.c.get('exits',[]):door(*d,ln=.022,handle=False)
    for d in s.c.get('crew',[]):door(*d,ln=.022)
    for d in s.c['cargo']:door(*d,ln=.022,win=False,sm=1)
    if 'visor' in s.c:
        zv,yv=s.c['visor'];a=np.maximum(cov(np.abs(Z-zv)-.018,px*1.4)*(Y>yv),cov(np.abs(Y-yv)-.018,py*1.4)*(Z<zv));lerp(col,(150,156,162),a*.9)
    ck=s.c.get('cock')
    if ck:
        az=np.degrees(np.arctan2(ax,ck['zr']-Z));fr=Z<ck['zr'];t=np.clip(az/90,0,1);lo=ck['lo']+.10*t*(ck['hi']-ck['lo']);hi=ck['hi']-.06*t*(ck['hi']-ck['lo']);R=np.maximum(np.hypot(ax,ck['zr']-Z),.3);pp=max(px,py)
        if 'mask' in ck:
            g=ck['mask'];d=np.maximum(np.maximum(lo-g-Y,Y-hi-g),(az-93)*np.pi/180*R);r=.34;q=np.maximum(lo-g-Y,Y-hi-g);e=(az-93)*np.pi/180*R;d=np.hypot(np.maximum(q+r,0),np.maximum(e+r,0))+np.minimum(np.maximum(q+r,e+r),0)-r;lerp(col,(18,22,28),cov(d,pp)*(Z<ck['zr']+.3))
        for a,b in ck['panes']:
            am=(a+b)/2;dx=(np.abs(az-am)-(b-a)/2)*np.pi/180*R;dy=np.abs(Y-(lo+hi)/2)-(hi-lo)/2;r=.07;d=np.hypot(np.maximum(dx+r,0),np.maximum(dy+r,0))+np.minimum(np.maximum(dx+r,dy+r),0)-r
            if 'mask' not in ck:lerp(col,(96,102,110),cov(d-.045,pp)*fr)
            lerp(col,(58,74,94) if 'mask' in ck else GLASS,cov(d,pp)*fr)
    # başlıq, qeydiyyat, bayraq — səth qövsü üzrə (yuxarı əyilmədə sıxılmasın)
    def text(im,z0,wd,base,ht,mode):
        zt=(z0+wd/2);i=int((zt+s.fz/2)/s.fz*ww);im=fit(im,int(ht/py*1.0));
        for sd in(-1,1):
            r=np.nonzero((side[:,0]==sd)&(np.abs(phi)<=180))[0];xs=X[r,i];ys=Y[r,i];o=np.argsort(ys);  # qövs uzunluğu
            if sd<0:ph=r
            else:ph=r[::-1]     # ph: aşağıdan yuxarı
            a=np.r_[0,np.cumsum(np.hypot(np.diff(X[ph,i]),np.diff(Y[ph,i])))];b0=np.interp(base,Y[ph,i][:int(len(ph)*.98)],a[:int(len(ph)*.98)]) if mode=='y' else np.interp(base,el[ph,i],a)
            arc=a-b0;sl=np.s_[ph.min():ph.max()+1];k=np.argsort(ph);v=1-arc[k]/ht;u=(z[0]-z0)/wd;u=u if sd<0 else 1-u;j0=max(0,int((z0+s.fz/2)/s.fz*ww)-2);j1=min(ww,int((z0+wd+s.fz/2)/s.fz*ww)+2)
            U=np.broadcast_to(u[j0:j1][None],(len(ph),j1-j0));VV=np.broadcast_to(v[:,None],U.shape);C=col[sl][:,j0:j1];stamp(C,im,U,VV);col[ph.min():ph.max()+1,j0:j1]=C
    t=s.c['title'];im=navy(title(s.k in('A3ST','A225')));tw=t['h']*im.size[0]/im.size[1]*.97;text(im,t['z'],tw,t.get('y',t.get('el')),t['h'],'y' if 'y' in t else 'el')
    ry,rhh=s.c['reg'];im=regimg(REG[s.k],NAVY);rw_=rhh*im.size[0]/im.size[1];ze=float(s.curve(np.array(ry)))-s.L*.026-.5;text(im,ze-rw_,rw_,ry,rhh,'y')
    fw=rhh*1.15*2;text(flag,ze-rw_-fw-.35,fw,ry-rhh*.075,rhh*1.15,'y');CHK[s.k]=dict(title=(t['z'],t['z']+tw),reg=(ze-rw_,ze))
    # kiçik texniki işarələr: statik port, xidmət panelləri
    for zc,yc_ in((-.40*s.L,-.25*s.R),(-.385*s.L,-.25*s.R)):
        d=np.hypot(Z-zc,Y-(s.cy(zc)+yc_));lerp(col,(150,156,162),cov(np.abs(d-.11)-.012,max(px,py)))
    return col
  def dn(s,col,w,h):
    return np.asarray(Image.fromarray(np.clip(col+.5,0,255).astype(np.uint8)).resize((w,h),Image.BOX))
  def grid(s,box):
    x,y,w,h=s.P[box];pad=3;u=((np.arange(w*SS)+.5)/SS-pad)/(w-2*pad);v=((np.arange(h*SS)+.5)/SS-pad)/(h-2*pad);return (*np.meshgrid(u.astype(np.float32),v.astype(np.float32)),w,h)
  def paint_V(s,sd):
    U,V,w,h=s.grid('VL');a,b,c,d=s.vb;z=a+U*(b-a);y=d-V*(d-c);px=(b-a)/(w*SS);col=np.empty(z.shape+(3,),np.float32);col[:]=NAVY if s.k=='A225' else WHITE
    if s.k=='A225':
        u=z-np.polyval(s.lefit,y);band=lambda p,q:np.minimum(np.clip(.5+(u-p)/(px*1.5),0,1),np.clip(.5+(q-u)/(px*1.5),0,1));lerp(col,CYAN,band(.5,1.5));lerp(col,STEEL,band(1.8,2.1));lerp(col,NAVY,cov(6.6-y,px)*0);yt=5.
    else:s.sweep(col,z,y,px);yt=s.cr[1]
    le=np.polyval(s.lefit,y);te=np.polyval(s.tefit,y);cf=(z-le)/np.maximum(te-le,.5)
    lerp(col,(40,66,104),cov(np.abs(cf-.70)*(te-le)-.022,px)*(y>yt+.5));lerp(col,(30,54,90),cov(np.abs(cf-.10)*(te-le)-.012,px)*(y>yt+.5)*.8)
    # emblem: finin faktiki hündürlüyünün ortasında, sükanın önündə
    ym=yt+(d-yt)*(.50 if s.k!='A225' else .42);l0,t0=np.polyval(s.lefit,ym),np.polyval(s.tefit,ym);w0=s.L*.011;bd=(w0*6.6-.035*s.L+0) if s.k!='A225' else 2.1
    bd=max(bd+ (np.polyval(s.lefit,ym)*0),0);lo=max(l0+.1,(float(s.curve(np.array(ym)))+6.6*w0 if s.k!='A225' else l0+2.1));cw=t0-lo;D=min(cw*.92,(d-yt)*.42);zc=lo+cw*.50
    u=(z-zc)/D+.5;u=u if sd<0 else 1-u;stamp(col,fit(emblem,int(D/px)),u,(ym-y)/D+.5);return s.dn(col,w,h)
  def chord(s,c):
    q=s.hs[c];T=s.tris(c);w=np.random.default_rng(3).dirichlet([1,1,1],80);P=np.r_[np.einsum('kj,tjc->tkc',w,T).reshape(-1,3),T.reshape(-1,3)];ax=np.abs(P[:,0]);v=P[:,2]-q['m']*ax;n=90;b=np.clip(((ax-q['x0'])/(q['x1']-q['x0'])*n).astype(int),0,n-1)
    lo=np.full(n,1e9);hi=np.full(n,-1e9);np.minimum.at(lo,b,v);np.maximum.at(hi,b,v);bc=(np.arange(n)+.5)/n;ok=lo<1e8;kn=np.array([0,.14,.38,.68,.93,1.]);X=bc[ok];H_=np.array([np.interp(X,kn,np.eye(6)[i]) for i in range(6)]).T
    def ft(y):
        w=np.ones(len(X))
        for _ in range(12):c=np.linalg.lstsq(H_*w[:,None],y*w,rcond=None)[0];r=np.abs(H_@c-y);w=1/np.sqrt(np.maximum(r,.03))
        return c
    return kn,ft(lo[ok]),ft(hi[ok])
  def paint_W(s,box):
    c=box[0];top=box[1]=='T';U,V,w,h=s.grid(box);q=s.hs[c];v=q['v0']+V*(q['v1']-q['v0']);bc,lo,hi=s.chord(c);LE=np.interp(U,bc,lo);TE=np.interp(U,bc,hi);ch=np.maximum(TE-LE,.3);f=(v-LE)/ch;py=(q['v1']-q['v0'])/(h*SS);px=(q['x1']-q['x0'])/(w*SS);span=q['x1']-q['x0'];x=U*span
    col=np.empty(U.shape+(3,),np.float32);col[:]=GREY if top else (186,191,196)
    if c=='H':
        col[:]=WHITE if top else (214,218,222);lerp(col,(182,187,193),cov((f-.075)*ch,py));lerp(col,(150,156,162),cov(np.abs(f-.70)*ch-.02,py)*(U>.12)*(U<.93))
        for t in(.12,.93):lerp(col,(150,156,162),cov(np.abs(U-t)*span-.018,px)*(f>.70))
        return s.dn(col,w,h)
    ln=(140,146,153)
    lerp(col,(214,217,220),cov((f-.085)*ch,py));lerp(col,ln,cov(np.abs(f-.16)*ch-.018,py)*(U>.13))
    cuts=[.13,.33,.36,.52,.68,.84,.97]
    for t in cuts:lerp(col,ln,cov(np.abs(U-t)*span-.018,px)*(f<.16))
    if top:   # spoylerlər + yeriş zolağı
        m=(f>.60)&(f<.72)&(U>.13)&(U<.70);lerp(col,(184,190,196),m*.9);lerp(col,ln,cov(np.abs(f-.60)*ch-.016,py)*(U>.13)*(U<.70))
        for t in(.13,.22,.32,.36,.445,.53,.615,.70):lerp(col,ln,cov(np.abs(U-t)*span-.016,px)*((f>.60)&(f<.72)))
        wl=((np.abs(f-.22)*ch<.04)|(np.abs(f-.57)*ch<.04))&(U>.05)&(U<.36)&((x*2.2)%1<.6);lerp(col,(96,101,108),wl*.8)
    else:
        for t in np.arange(.16,.92,.075):   # yanacaq çəni baxış lyukları
            d=np.hypot((U-t)*span/.30,(f-.38)*ch/.19)-1;lerp(col,(160,166,172),cov(np.abs(d)*.19-.012,max(px,py)))
    lerp(col,ln,cov(np.abs(f-.72)*ch-.022,py)*(U>.04)*(U<.97))
    for t in(.13,.35,.70,.72,.94):lerp(col,ln,cov(np.abs(U-t)*span-.02,px)*(f>.72))
    if not len(s.tris('L')):lerp(col,NAVY,cov((.945-U)*span+ (f-.5)*.0,px))
    return s.dn(col,w,h)
  def paint_E(s):
    U,V,w,h=s.grid('E');z=U*s.el;f=V*400-200;r=s.er;px=s.el/(w*SS);py=2*np.pi*r*400/360/(h*SS);col=np.empty(U.shape+(3,),np.float32);col[:]=WHITE;pp=max(px,py);F=(f+180)%360-180
    lerp(col,(188,192,198),cov(z-.115*2*r,px));lerp(col,(120,126,132),cov(np.abs(z-.115*2*r)-.012,px))
    nl=min(s.el,3.3*r);lerp(col,CYAN,np.minimum(cov(nl*.80-z,px),cov(z-nl*.835,px)));lerp(col,NAVY,np.minimum(cov(nl*.85-z,px),cov(z-nl*.862,px)))
    for t in(.36,.63):lerp(col,(190,196,202),cov(np.abs(z-nl*t)-.012,px))
    for a in(0,178):lerp(col,(190,196,202),cov((np.abs(F-a))*np.pi/180*r-.012,py)*(z>.23*r))
    T=s.tris('E');C=T.mean(1);T=T[s.ek(C)==0]-np.array([s.ec[0][0],s.ec[0][1],s.ez[0]]);C=T.mean(1);fc=np.degrees(np.arctan2(C[:,0],C[:,1]))[:,None];ff=np.degrees(np.arctan2(T[...,0],T[...,1]));ff=fc+((ff-fc+180)%360-180)
    rw,rh=w//2,h//2;buf=np.zeros((rh,rw,2),np.float32);dep=np.full((rh,rw),-1e9);rr=np.hypot(T[...,0],T[...,1])
    for dp in(-360,0,360):
        P=np.stack([(3+T[...,2]/s.el*(w-6))/2,(3+(ff+dp+200)/400*(h-6))/2],-1)
        for i in np.nonzero((P[...,1].max(1)>0)&(P[...,1].min(1)<rh))[0]:fpoly(P[i],T[i,:,:2],rw,rh,buf,dep,rr[i])
    PX,PY=[np.asarray(Image.fromarray(buf[...,c]).resize((w*SS,h*SS),Image.BILINEAR)) for c in(0,1)]
    D=r*.98;zc=nl*.495;a0=np.radians(80)
    for sd in(-1,1):
        X=PX*sd;yy=(X*np.cos(a0)-PY*np.sin(a0));ok=X>.25*r;d=np.where(ok,np.hypot(z-zc,yy),9);lerp(col,NAVY,cov(d-D*.59,pp));u=(z-zc)/D+.5;u=u if sd<0 else 1-u;stamp(col,fit(emblem,int(D/pp)),u,yy/D+.5,ok)
    return s.dn(col,w,h)
  def paint_L(s):
    U,V,w,h=s.grid('L');a,b,c,d=s.lb;z=U*(b-a);y=(1-V)*(d-c);col=np.empty(U.shape+(3,),np.float32);col[:]=NAVY;t=y-(d-c)*.30;px=(d-c)/(h*SS);th=(d-c)*.07;lerp(col,CYAN,np.minimum(cov(-t,px),cov(t-th,px)));lerp(col,WHITE,cov(t+th*.6,px));return s.dn(col,w,h)
  def texture(s):
    im=np.full((H,W,3),200,np.uint8);s.finle()
    def put(b,a):x,y,w,h=s.P[b];im[y:y+h,x:x+w]=a
    x,y,w,h=s.P['F'];put('F',s.dn(s.paint_F(),w,h))
    put('VL',s.paint_V(-1));put('VR',s.paint_V(1))
    for b in('WT','WB','HT','HB'):put(b,s.paint_W(b))
    put('E',s.paint_E());put('L',s.paint_L());x,y,w,h=s.P['sw']
    for i,c in enumerate(s.SW):im[y:y+h,x+48*i:x+48*i+48]=s.SWC[c]
    s.im=im;return im
  def orm(s):
    o=np.zeros((H//4,W//4,3),np.uint8);o[...,1]=74;o[...,2]=8
    def reg(x,y,w,h):return np.s_[int(y)//4:int(y+h)//4,int(x)//4:int(x+w)//4]
    x,y,w,h=s.P['F'];g=s.im[y:y+h:4,x:x+w:4].astype(int).sum(-1);k=o[0:g.shape[0],0:g.shape[1]];k[g<110]=(0,26,8)
    ln=int(w and s.P['E'][2]*.115*2*s.er/s.el);x,y,w,h=s.P['E'];o[reg(x,y,ln,h)]=(0,60,150)
    x,y,w,h=s.P['sw']
    for c,v in(('D',(0,110,120)),('M',(0,60,150)),('G',(0,14,20)),('I',(0,120,120))):o[reg(x+48*s.SW.index(c),y,48,h)]=v
    for b in('WT','WB'):o[reg(*s.P[b])]=(0,96,20)
    return Image.fromarray(o)
  def write(s,out,leftover):
    g=s.g;j=g.j;b=io.BytesIO();Image.fromarray(s.im).save(b,'JPEG',quality=90,subsampling=0,optimize=True);b2=io.BytesIO();s.orm().save(b2,'JPEG',quality=88)
    i1=g.add_img(b.getvalue(),'image/jpeg','CaspianAir_'+s.k+'_base');i2=g.add_img(b2.getvalue(),'image/jpeg','CaspianAir_'+s.k+'_orm')
    j.setdefault('textures',[]);j.setdefault('samplers',[]);j['samplers'].append({'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071});sm=len(j['samplers'])-1
    j['textures']+=[{'source':i1,'sampler':sm},{'source':i2,'sampler':sm}];t=len(j['textures'])
    j['materials'].append({'name':'CaspianAir_Livery','doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':t-2},'metallicRoughnessTexture':{'index':t-1},'metallicFactor':1,'roughnessFactor':1}});mat=len(j['materials'])-1
    for i,im in enumerate(j['images'][:i1]):     # köhnə teksturalar yalnız şassi/ventilyator kimi hissələrdə qalır
        I=g.img(i);mx=leftover
        if max(I.size)>mx:
            I=I.resize((max(1,I.size[0]*mx//max(I.size)),max(1,I.size[1]*mx//max(I.size))),Image.LANCZOS);bb=io.BytesIO()
            if I.mode in('RGBA','LA','P'):I.convert('RGBA').save(bb,'PNG',optimize=True);im['mimeType']='image/png'
            else:I.convert('RGB').save(bb,'JPEG',quality=88);im['mimeType']='image/jpeg'
            g.views[im['bufferView']]=bb.getvalue();j['bufferViews'][im['bufferView']]={'buffer':0,'byteLength':len(bb.getvalue())}
    seen={};newp={};st=dict(tri=0,keep=0,vin=0,vout=0)
    for q in s.o:
        key=q['mesh']
        if key in seen and seen[key]!=q['node']:
            if (q['mesh'],q['node']) not in newp:
                j['meshes'].append(copy.deepcopy(s.orig_mesh[q['mesh']]));newp[(q['mesh'],q['node'])]=len(j['meshes'])-1;j['nodes'][q['node']]['mesh']=len(j['meshes'])-1
            q['m2']=newp[(q['mesh'],q['node'])]
        else:seen[key]=q['node'];q['m2']=key
    add={}
    for q in s.o:
        p=j['meshes'][q['m2']]['primitives'][q['prim']];cl=q['cls'];T=tri(q);w=cl!='';st['tri']+=int(w.sum());st['keep']+=int((~w).sum())
        if not w.any():continue
        at=p['attributes'];P=g.acc(at['POSITION']);det=np.linalg.det(q['T'][:3,:3]);N=g.acc(at['NORMAL']) if 'NORMAL' in at else None
        n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0])*(1 if det>0 else -1);n/=np.linalg.norm(n,axis=1)[:,None]+1e-12
        if N is not None:
            NM=np.linalg.inv(q['T'][:3,:3]).T;nv=(N[q['I']].mean(1))@NM.T;nv/=np.linalg.norm(nv,axis=1)[:,None]+1e-12;n=np.where((np.linalg.norm(nv,axis=1)>.1)[:,None],nv,n)
        # mühərrik daxili / nüvə
        e=cl=='E'
        if e.any():
            C=T.mean(1);i=s.ek(C);cx=np.array([c[0] for c in s.ec])[i];cy=np.array([c[1] for c in s.ec])[i];rv=np.c_[C[:,0]-cx,C[:,1]-cy];r=np.hypot(*rv.T);d=(n[:,0]*rv[:,0]+n[:,1]*rv[:,1])/np.maximum(r,1e-3);z=C[:,2]-np.array(s.ez)[i]
            cl=cl.copy();ET=T[e].reshape(-1,3);ii=np.repeat(i[e],3);er=np.hypot(ET[:,0]-np.array([c[0] for c in s.ec])[ii],ET[:,1]-np.array([c[1] for c in s.ec])[ii]);ez=ET[:,2]-np.array(s.ez)[ii]
            nb=24;bb=np.clip((ez/s.el*nb).astype(int),0,nb-1);ro=np.zeros(nb);np.maximum.at(ro,bb,er);ro=np.maximum(ro,np.interp(np.arange(nb),np.nonzero(ro)[0],ro[ro>0]));s.ro=np.maximum(getattr(s,'ro',0),ro);inn=e&(d<-.25)&(r<.9*s.ro[np.clip((z/s.el*nb).astype(int),0,nb-1)])
            cl[inn]='I';cl[e&(r<.62*s.er)]='D';cl[inn&(z<.12*2*s.er)]='M'
        uv=np.zeros((len(T),3,2));key=np.zeros(len(T),int)
        for ci,c in enumerate(sorted(set(cl)-{''})):
            m=cl==c;uv[m],kk=s.uv(c,T[m],n[m]);key[m]=kk+ci*40
        I=q['I'][w];U=uv[w]/[W,H];K=np.repeat(key[w],3);vid=np.stack([I.ravel(),K],1);uq,first,inv=np.unique(np.c_[vid,np.round(U.reshape(-1,2)*1e5).astype(int)],axis=0,return_index=True,return_inverse=True);inv=inv.ravel();vi=uq[:,0]
        a={'POSITION':g.add_acc(P[vi].astype(np.float32),'VEC3',5126,34962,True)}
        if N is not None:
            Nn=N[vi].astype(np.float32)
            if s.k=='A320' and s.eng and re.match(r'^(Engine|Intake|Nacelle)',q['name']):Nn=s.smoothn(q,P,inv,vi,uq)
            a['NORMAL']=g.add_acc(Nn,'VEC3',5126,34962)
        a['TEXCOORD_0']=g.add_acc(U.reshape(-1,2)[first].astype(np.float32),'VEC2',5126,34962);st['vin']+=len(np.unique(I));st['vout']+=len(vi)
        ct=5123 if len(vi)<65535 else 5125;np_={'attributes':a,'indices':g.add_acc(inv.reshape(-1,1).astype(CTn(ct)),'SCALAR',ct,34963),'material':mat}
        if w.all():j['meshes'][q['m2']]['primitives'][q['prim']]=np_
        else:
            p['indices']=g.add_acc(q['I'][~w].reshape(-1,1).astype(np.uint32),'SCALAR',5125,34963);add.setdefault(q['m2'],[]).append(np_)
    for m,l in add.items():j['meshes'][m]['primitives']+=l
    j['extensionsUsed']=[];
    for m in j['materials']:m.pop('extensions',None)
    del j['extensionsUsed'];j.pop('extensionsRequired',None);g.save(out);import os;print(s.k,st,'KB',os.path.getsize(out)//1024,'tex',len(b.getvalue())//1024,'px/m %.0f'%(W/s.fz),{k:v for k,v in CHK.get(s.k,{}).items()})
  def smoothn(s,q,P,inv,vi,uq):
    pk=np.unique(np.round(P/1e-4).astype(int),axis=0,return_inverse=True)[1].ravel();T=P[q['I']];fn=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);un=fn/(np.linalg.norm(fn,axis=1)[:,None]+1e-12)
    acc=[[] for _ in range(pk.max()+1)]
    for t,f in enumerate(q['I']):
        for v in f:acc[pk[v]].append(t)
    N0=np.zeros((len(vi),3),np.float32);tw=q['I'][q['cls']!=''];fl=inv.reshape(-1,3);ti=np.nonzero(q['cls']!='')[0]
    for a,t in enumerate(ti):
        for c in range(3):
            l=acc[pk[q['I'][t][c]]];g=[x for x in l if un[x]@un[t]>.62];N0[fl[a][c]]+=fn[g].sum(0)
    return N0/(np.linalg.norm(N0,axis=1)[:,None]+1e-12)
def CTn(ct):return np.uint16 if ct==5123 else np.uint32
if __name__=='__main__':
  for k in sys.argv[1:]:
    b=Bake(k);b.orig_mesh=copy.deepcopy(b.g.j['meshes']);im=b.texture();Image.fromarray(im).save(f'liv/atlas_{k}.jpg',quality=85);b.write(REPO+Ms[k]['file'],{'A380':1024,'B744':1024,'A3ST':1024}.get(k,1024))
