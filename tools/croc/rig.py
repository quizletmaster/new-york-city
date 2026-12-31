"""Step 3: skeleton, weights, teeth, eyes and lids -> data/croc.bin + data/croc.json, and the texture files."""
import sys,json
from shape import *
from PIL import Image
W_,OUT=sys.argv[1],sys.argv[2];ZC=1.05
d=np.load(W_+'/mesh.npz');V,N,UV,F=d['V'],d['N'],d['UV'],d['F']
# ---- bones: name, parent, joint (x,y,s)
B=[];ID={}
def bone(n,p,x,y,s):ID[n]=len(B);B.append((n,ID[p] if p else -1,(x,y,s)))
ax=lambda s:float(np.interp(s,SS,T['BY']))
bone('hips',None,0,.285,1.36);bone('sp1','hips',0,.287,1.19);bone('sp2','sp1',0,.288,1.01);bone('chest','sp2',0,.290,.83);bone('neck1','chest',0,.295,.68);bone('neck2','neck1',0,.302,.565);bone('head','neck2',0,.305,.475);bone('jaw','head',0,HINGE[1],HINGE[0])
TS=(1.52,1.68,1.84,2.00,2.16,2.32,2.48,2.63,2.77,2.89);p='hips'
for i,s in enumerate(TS):bone(f't{i}',p,0,ax(s),s);p=f't{i}'
for sd,k in(('L',1),('R',-1)):
    for nm,J,par,TO in(('f',FL,'chest',FT),('h',HL,'hips',HT)):
        b=TO.mean(0)[1] if 0 else None;tb=(TO[:,0,0].mean(),.013,TO[:,0,2].mean()-.022)
        for a,q in((f'{nm}Up{sd}',J[0]),(f'{nm}Lo{sd}',J[2]),(f'{nm}Ft{sd}',J[4])):bone(a,par,k*q[0],q[1],q[2]);par=a
        bone(f'{nm}To{sd}',par,k*tb[0],tb[1],tb[2])
    bone(f'lid{sd}','head',k*EYE[0],EYE[1],EYE[2])
AX=[('t%d'%i,s) for i,s in reversed(list(enumerate(TS)))]+[('hips',1.36),('sp1',1.19),('sp2',1.01),('chest',.83),('neck1',.68),('neck2',.565),('head',.475)]
# along the body: weights change smoothly around each joint
def axial(s):
    w=np.zeros((len(s),len(B)))
    order=['head','neck2','neck1','chest','sp2','sp1','hips']+['t%d'%i for i in range(10)]
    joint=[None,.505,.60,.735,.90,1.08,1.25]+[TS[0]]+list(TS[1:])   # border between a bone and the one before it (towards the tail)
    half=[None,.035,.045,.055,.07,.08,.08]+[.07]+[.07]*9
    cum=np.ones(len(s))
    for i,b in enumerate(order):
        nxt=np.zeros(len(s))
        if i+1<len(order):t=np.clip((s-(joint[i+1]-half[i+1]))/(2*half[i+1]),0,1);nxt=t*t*(3-2*t)
        w[:,ID[b]]=cum*(1-nxt);cum=cum*nxt
    return w
ss_=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def weights(V):
    x,y,s=np.abs(V[:,0]),V[:,1],V[:,2];w=axial(s);P=np.array([parts(*v) for v in V]);Bd,U,Jw,A1,A2=P[:,0],P[:,1],P[:,2],P[:,3],P[:,4]
    j=ss_(-.006,.010,U-Jw)*ss_(.545,.455,s);j=np.where(s<.33,(Jw<U)*1.,j);w*=(1-j)[:,None];w[:,ID['jaw']]+=j
    for nm,J,TO,Ds,lo,hi in(('f',FL,FT,A1,.58,1.03),('h',HL,HT,A2,1.06,1.68)):
        best=np.full(len(V),9.);L=np.zeros(len(V));run=0;Ls=[]
        for i in range(len(J)-1):
            a,b=J[i,:3],J[i+1,:3];e=b-a;l=np.linalg.norm(e);q=np.c_[x,y,s]-a;t=np.clip((q@e)/(l*l),0,1);D=np.linalg.norm(q-t[:,None]*e,axis=1)-(J[i,3]+(J[i+1,3]-J[i,3])*t);m=D<best;best[m]=D[m];L[m]=(run+t*l)[m];run+=l;Ls.append(run)
        body=np.minimum(Bd,.2);wl=ss_(.030,-.030,Ds-body)*((s>lo)&(s<hi));wl=np.where(L>Ls[1]*.95,np.maximum(wl,((Ds<.012)&(Bd>.012))*1.),wl)
        kn,an=Ls[1],Ls[3];hb=.030;lo_=ss_(kn-hb,kn+hb,L);ft=ss_(an-.022,an+.016,L)
        for sd,k in(('L',1),('R',-1)):
            m=wl*(V[:,0]*k>0);jt=B[ID[f'{nm}To{sd}']][2];to=ss_(jt[2]+.012,jt[2]-.016,s)*(y<.055)*ft
            add=np.zeros_like(w);add[:,ID[f'{nm}Up{sd}']]=1-lo_;add[:,ID[f'{nm}Lo{sd}']]=lo_*(1-ft);add[:,ID[f'{nm}Ft{sd}']]=lo_*ft*(1-to);add[:,ID[f'{nm}To{sd}']]=lo_*ft*to
            w=w*(1-m)[:,None]+add*m[:,None]
    i=np.argsort(-w,1)[:,:4];v=np.take_along_axis(w,i,1);v/=v.sum(1)[:,None];return i,v
SI,SW=weights(V)
# ---- teeth: curved cones with a slight edge; ivory, stained at the root
hv=[];hn=[];hc=[];hi=[];hw=[]
def tube(pts,rad,nseg,colr,bone,flat=1.,tip=True):
    o=sum(len(q) for q in hv);P=np.array(pts);n=len(P);T_=np.gradient(P,axis=0);T_/=np.linalg.norm(T_,axis=1)[:,None];up=np.array([0,0,1.]) if abs(T_[0][2])<.8 else np.array([1.,0,0]);vv=[];nn=[];cc=[]
    for i in range(n):
        a=np.cross(T_[i],up);a/=np.linalg.norm(a);b=np.cross(T_[i],a)
        for k in range(nseg):
            q=2*np.pi*k/nseg;dr=np.cos(q)*a*flat+np.sin(q)*b;vv.append(P[i]+dr*rad[i]);sl=-(rad[min(i+1,n-1)]-rad[max(i-1,0)])/max(np.linalg.norm(P[min(i+1,n-1)]-P[max(i-1,0)]),1e-6);m=dr/np.linalg.norm(dr)+T_[i]*sl;nn.append(m/np.linalg.norm(m));cc.append(colr(i/(n-1),q))
    f=[]
    for i in range(n-1):
        for k in range(nseg):a,b=i*nseg+k,i*nseg+(k+1)%nseg;f+=[(a,b,a+nseg),(b,b+nseg,a+nseg)]
    vv.append(P[-1]+T_[-1]*rad[-1]*.6);nn.append(T_[-1]);cc.append(colr(1,0));t=len(vv)-1
    for k in range(nseg):f.append(((n-1)*nseg+k,(n-1)*nseg+(k+1)%nseg,t))
    hv.append(np.array(vv));hn.append(np.array(nn));hc.append(np.array(cc));hi.append(np.array(f)+o);hw.append(np.full(len(vv),bone))
rg=np.random.default_rng(11)
def ivory(seed):
    v=rg.uniform(.92,1.03)
    def c(t,q):
        a=np.array([.89,.83,.67])*v;b=np.array([.62,.50,.30]);k=max(0,1-t*1.9)**1.3*.75;k+=.05*np.sin(q*5+seed);return np.clip(a*(1-k)+b*k,0,1)
    return c
lip=lambda s:float(np.interp(s,SS,T['LI']))
def fwd(y,s): # closed mouth -> sculpted open mouth (undo jawspace)
    dy,ds=y-HINGE[1],s-HINGE[0];c,n=np.cos(-OPEN),np.sin(-OPEN);return HINGE[1]+dy*c-ds*n,HINGE[0]+ds*c+dy*n
for k in(1,-1):
    for i,(s,x,l) in enumerate(TUP):
        l*=rg.uniform(.80,.92);y0=Y0+lip(s)+.006;out=.16*min(x/.04,1.);r=.0034+l*.082;pts=[]
        for t in np.linspace(0,1,7):pts.append((k*(x+out*l*t*.55-.10*l*t*t),y0-(l+.004)*t,s-.05*l*t+.16*l*t*t))
        tube(pts,[r*(1.02-.10*t-.80*t**2.2) for t in np.linspace(0,1,7)],9,ivory(i),ID['head'],.82)
    for i,(s,x,l) in enumerate(TLO):
        l*=rg.uniform(.80,.92);r=.0033+l*.080;pts=[];y0=Y0+lip(s)-.012
        for t in np.linspace(0,1,7):
            Y,S_=fwd(y0+(l+.004)*t,s-.03*l*t+.14*l*t*t);pts.append((k*(x+.10*l*t),Y,S_))
        tube(pts,[r*(1.02-.10*t-.80*t**2.2) for t in np.linspace(0,1,7)],9,ivory(i+40),ID['jaw'],.82)
nt=sum(len(q) for q in hi)
# ---- upper eyelids: a cap that turns down over the eye
el=np.array([1,1,1.])
for k,sd in((1,'L'),(-1,'R')):
    o=sum(len(q) for q in hv);vv=[];nn=[];cc=[];f=[];nu,nv=14,18
    for i in range(nu+1):
        for j in range(nv+1):
            a=np.pi*j/nv;b=np.radians(62)+np.radians(150)*i/nu                 # rotated up and back = open
            q=ea*np.cos(a)+np.sin(a)*(eb*np.sin(b)+en*np.cos(b));p=EYE+q*(ER+.0010);vv.append((k*p[0],p[1],p[2]));nn.append((k*q[0],q[1],q[2]));z=.9+.2*rg.random();cc.append(np.array([.44,.41,.30])*z)
    for i in range(nu):
        for j in range(nv):
            a=i*(nv+1)+j;t=[(a,a+1,a+nv+1),(a+1,a+nv+2,a+nv+1)];f+=t if k>0 else [x[::-1] for x in t]
    hv.append(np.array(vv));hn.append(np.array(nn));hc.append(np.array(cc));hi.append(np.array(f)+o);hw.append(np.full(len(vv),ID['lid'+sd]))
HV,HN,HC,HI,HW=map(np.concatenate,(hv,hn,hc,hi,hw))
# ---- eyeballs with their own picture
ev=[];eu=[];ef=[];ew=[];o=0
for k,sd in((1,'L'),(-1,'R')):
    n,m=16,28
    for i in range(n+1):
        for j in range(m+1):
            a=np.pi*.56*i/n;b=2*np.pi*j/m;q=en*np.cos(a)+np.sin(a)*(ea*np.cos(b)+eb*np.sin(b));bulge=1+.055*max(0,1-(a/.75)**2);p=EYE+q*ER*bulge*.985;ev.append((k*p[0],p[1],p[2]));eu.append((.5+.5*(a/(np.pi*.56))*np.cos(b),.5+.5*(a/(np.pi*.56))*np.sin(b)));ew.append(ID['head'])
    for i in range(n):
        for j in range(m):
            a=o+i*(m+1)+j;t=[(a,a+m+1,a+1),(a+1,a+m+1,a+m+2)];ef+=t if k>0 else [x[::-1] for x in t]
    o=len(ev)
EV,EU,EF=np.array(ev),np.array(eu),np.array(ef)
def fixwind(V,F,N=None): # make triangles face outwards in game space
    G=V*[1,1,-1];a=G[F];c=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);ref=(N[F].sum(1)*[1,1,-1]);w=(c*ref).sum(1)<0;F=F.copy();F[w]=F[w][:,::-1];return F
HI=fixwind(HV,HI,HN);en2=[];
for q in EV:
    c=EYE*np.array([np.sign(q[0]),1,1]);t=q-c;en2.append(t/np.linalg.norm(t))
EN=np.array(en2);EF=fixwind(EV,EF,EN);F=fixwind(V,F,N)
# ---- write
buf=bytearray();man={'bones':[{'n':n,'p':p,'j':[round(q[0],5),round(q[1],5),round(ZC-q[2],5)]} for n,p,q in B],'open':float(OPEN),'eyeAxis':[float(ea[0]),float(ea[1]),float(-ea[2])],'eyeR':ER,'parts':{}}
def put(a,t):
    while len(buf)%4:buf.append(0)
    o=len(buf);b=np.ascontiguousarray(a.astype(t)).tobytes();buf.extend(b);return [o,int(a.size),{'<i2':'i16','<u2':'u16','<i1':'i8','|i1':'i8','<u1':'u8','|u1':'u8'}[np.dtype(t).str]]
def part(n,V,N,F,SI,SW,uv=None,col=None):
    G=np.c_[V[:,0],V[:,1],ZC-V[:,2]];lo,hi=G.min(0),G.max(0);c=(lo+hi)/2;h=float((hi-lo).max()/2);q=np.round((G-c)/h*32767);p={'c':[float(x) for x in c],'h':h,'n':len(V),'tri':len(F)}
    p['pos']=put(np.c_[q,np.zeros(len(q))],'<i2');n3=N*[1,1,-1];p['nor']=put(np.c_[np.round(n3*127),np.zeros(len(q))],'i1');p['idx']=put(F.ravel(),'<u2');p['si']=put(SI,'u1');w=np.round(SW*255);w[:,0]+=255-w.sum(1);p['sw']=put(w,'u1')
    if uv is not None:p['uv']=put(np.round(np.clip(uv,0,1)*65535),'<u2')
    if col is not None:p['col']=put(np.c_[np.round((col**2.2)*255),np.full(len(col),255)],'u1')
    man['parts'][n]=p
one=lambda b:(np.c_[b,np.zeros((len(b),3))],np.tile([1.,0,0,0],(len(b),1)))
part('skin',V,N,F,SI,SW,uv=UV);part('hard',HV,HN,HI,*one(HW),col=HC);part('eyes',EV,EN,EF,*one(np.array(ew)),uv=EU)
import os;os.makedirs(OUT,exist_ok=True);open(OUT+'/croc.bin','wb').write(buf);json.dump(man,open(OUT+'/croc.json','w'),separators=(',',':'));print('bin',len(buf),'verts',len(V),'hard',len(HV),len(HI),'bones',len(B))
# ---- eye picture: green gold iris, upright slit
if not os.path.exists(OUT+'/croc_eye.webp') or 1:
    n=512;yy,xx=np.mgrid[0:n,0:n];u,v=(xx+.5)/n*2-1,(yy+.5)/n*2-1;r=np.hypot(u,v);a=np.arctan2(v,u);rn=np.random.default_rng(5);ph=rn.uniform(0,6.28,9);fr=np.array([9,17,23,31,43,57,71,97,131]);fib=sum(np.sin(a*k+p+3*r)/(1+i*.35) for i,(k,p) in enumerate(zip(fr,ph)));fib=fib/3.2
    ir=.70;base=np.stack([.47+.09*fib,.44+.08*fib,.23+.04*fib],-1);k=np.clip((r-.18)/(ir-.18),0,1)[...,None];base=base*(1-.45*k**2.2)+np.array([.10,.11,.05])*k*.3;ring=np.clip((r-ir+.05)/.05,0,1)[...,None];base=base*(1-ring*.85)
    sp=np.random.default_rng(8).normal(size=(64,64));from scipy.ndimage import zoom,gaussian_filter;sp=gaussian_filter(zoom(sp,8,order=1),2.5);base*=(1-.28*np.clip(sp*2.4,0,1))[...,None]
    hh=.60;w=.052*np.sqrt(np.clip(1-(v/hh)**2,0,1))*(1+.35*np.clip(1-(v/hh)**2,0,1));pu=np.clip((w-np.abs(u)*1.0)/.012+.5,0,1)*(np.abs(v)<hh);rim=np.clip((w+.05-np.abs(u))/.05,0,1)*(np.abs(v)<hh+.03);base=base*(1+.25*rim[...,None]);base=base*(1-pu[...,None])
    sc=np.clip((r-ir)/.03,0,1)[...,None];base=base*(1-sc)+np.array([.23,.17,.11])*sc
    Image.fromarray((np.clip(base,0,1)*255).astype(np.uint8)).save(OUT+'/croc_eye.webp',quality=90)
if os.path.exists(W_+'/col.png'):
    for z in(4096,2048,1024):
        if Image.open(W_+'/col.png').width<z:continue
        for n,q in(('col',86),('nor',88),('orm',80)):
            im=Image.open(f'{W_}/{n}.png')
            if im.width!=z:
                im=im.resize((z,z),Image.BOX)
                if n=='nor':a=np.asarray(im).astype(float)/127.5-1.0039;a/=np.linalg.norm(a,axis=2)[...,None]+1e-9;im=Image.fromarray(np.clip(a*127.5+128,0,255).astype(np.uint8))
            im.save(f'{OUT}/croc_{n}{z//1024}k.webp',quality=q,method=4)
