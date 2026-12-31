"""The crocodile's coat: a cloth shell grown from the body itself, with collar, belt and sleeves -> data/coat.bin + data/coat.json
python3 coat.py OUTDIR    (every uniform uses this shape with another picture on it)"""
import sys,json
from shape import *
OUT=sys.argv[1];ZC=1.05;J=json.load(open(OUT+'/croc.json'));ID={b['n']:i for i,b in enumerate(J['bones'])}
ss_=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
ax=lambda s:float(np.interp(s,SS,T['BY']))
P=[];UVs=[];SI=[];SW=[];F=[];CEN=[]
order=['neck2','neck1','chest','sp2','sp1','hips'];joint=[None,.60,.735,.90,1.08,1.25];half=[None,.045,.055,.07,.08,.08]
def axial(s):
    w={};c=1.
    for i,b in enumerate(order):
        n=float(ss_(joint[i+1]-half[i+1],joint[i+1]+half[i+1],s)) if i+1<len(order) else 0.
        w[b]=c*(1-n);c*=n
    return w
def vert(x,y,s,u,v,w,c=None):
    CEN.append((0,ax(min(s,1.4)),ZC-s) if c is None else (c[0],c[1],ZC-c[2]))
    P.append((x,y,ZC-s));UVs.append((u,v));q=sorted(w.items(),key=lambda a:-a[1])[:4];t=sum(a[1] for a in q);q=[(ID[a],b/t) for a,b in q]+[(0,0)]*(4-len(q));SI.append([a[0] for a in q]);r=[round(a[1]*255) for a in q];r[0]+=255-sum(r);SW.append(r);return len(P)-1
def grid(rows,inner=False): # faces turn away from the middle of the body (or towards it)
    k=len(F)
    for a,b in zip(rows,rows[1:]):
        for i in range(len(a)-1):
            q=(a[i],a[i+1],b[i+1],b[i]);
            for t in((q[0],q[1],q[2]),(q[0],q[2],q[3])):
                F.append(t)
    f=np.array(F[k:]);p=np.array(P);c=np.array(CEN);d=np.einsum('ij,ij->i',np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]),p[f].mean(1)-c[f].mean(1)).sum()
    if (d<0)!=inner:F[k:]=[t[::-1] for t in F[k:]]
def rad(s,a,off): # how far from the middle of the body until there is `off` of air
    y0=ax(min(s,1.40));dx,dy=np.sin(a),-np.cos(a);r=.02
    for _ in range(60):
        d=off-body(dx*r,y0+dy*r,s)
        if d<2e-4:break
        r+=max(d*.8,1e-4)
    return r
S0,S1=.585,1.60
def shell(s,a,off=.030):
    t=min(s,1.30);r=rad(t,a,off);k=float(ss_(1.12,1.60,s))
    # skirt: opens out, a little deeper at the front, with soft folds
    fr=np.cos(a);R=.185+.035*abs(np.sin(a))+.020*max(fr,0);r=r*(1-k)+(R*(1+.055*k*np.sin(a*9+.6)+.03*k*np.sin(a*5)))*k+0
    return r
NA=56;rows=[];A=np.linspace(-np.pi,np.pi,NA+1)
# the hem rises at the back so the tail can come out
end=lambda a:S1-.215*float(ss_(1.75,2.75,abs(a)))
N=36
for j in range(N+1):
    row=[]
    for a in A:
        t=j/N;s=S0+(end(a)-S0)*t;r=shell(s,a);y0=ax(min(s,1.40));gap=0
        # front edges fall open below the belt
        aa=a
        if s>1.30 and abs(a)<.9:aa=a+np.sign(a if a else 1)*.10*(s-1.30)/.3*(1-abs(a)/.9)
        row.append(vert(np.sin(aa)*r,y0-np.cos(aa)*r,s,.5+a/(2*np.pi)*.998,.70*(s-S0)/(S1-S0),axial(s)))
    rows.append(row)
# split the front below the belt: columns left and right of the middle no longer share points
mid=NA//2
cut=next(j for j in range(N+1) if S0+(S1-S0)*j/N>1.31)
grid([r[:mid+1] for r in rows]);sec=[]
for j,r in enumerate(rows):
    if j<=cut:sec.append(r[mid])
    else:
        i=r[mid];x,y,z=P[i];off=.006+.030*(j-cut)/(N-cut);P[i]=(-off,y,z);P.append((off,y+.004,z));CEN.append(CEN[i]);UVs.append(UVs[i]);SI.append(SI[i]);SW.append(SW[i]);sec.append(len(P)-1)
grid([[sec[j]]+r[mid+1:] for j,r in enumerate(rows)])
# collar: stands up, folds over, open at the throat
CA=np.linspace(-np.pi+.0,np.pi,49);CA=np.linspace(.42,2*np.pi-.42,45);prof=[(.640,.030),(.605,.031),(.572,.034),(.562,.040),(.569,.047),(.612,.051),(.668,.045)]
col=[]
for k,(s,o) in enumerate(prof):
    row=[]
    for a in CA:
        e=min(a,2*np.pi-a);pt=float(ss_(1.3,.42,e));sq=s+(.045*pt if k>=4 else .012*pt);r=rad(.62,a,.0)+o;row.append(vert(np.sin(a)*r,ax(.62)-np.cos(a)*r,sq,.02+.30*(a/(2*np.pi)),.735+.035*k/6,axial(sq)))
    col.append(row)
grid(col[:4],True);grid(col[3:])
# belt with a buckle in front
bl=[]
for k,(s,o) in enumerate(((1.128,.031),(1.131,.040),(1.176,.041),(1.180,.032))):
    bl.append([vert(np.sin(a)*(shell(s,a,.030)+o-.030),ax(s)-np.cos(a)*(shell(s,a,.030)+o-.030),s,.5+a/(2*np.pi)*.998,.785+.045*k/3,axial(s)) for a in A])
grid(bl)
# sleeves
RS=[.082,.070,.056,.050,.047]
for sd,k in(('L',1),('R',-1)):
    Jt=FL[:5,:3]*np.array([k,1,1]);pts=[];rr=[];L=[0];
    for i in range(4):
        for t in np.linspace(0,1,5)[(0 if i==0 else 1):]:pts.append(Jt[i]*(1-t)+Jt[i+1]*t);rr.append(RS[i]*(1-t)+RS[i+1]*t)
    pts=np.array(pts);
    for _ in range(2):pts[1:-1]=(pts[:-2]+pts[1:-1]*2+pts[2:])/4
    D=np.gradient(pts,axis=0);D/=np.linalg.norm(D,axis=1)[:,None];ln=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))];eL=ln[8];tot=ln[-1];rw=[];up=np.array([0,0,1.])
    pts=np.vstack([pts,pts[-1]+D[-1]*.012,pts[-1]+D[-1]*.010]);D=np.vstack([D,D[-1],D[-1]]);rr+= [.049,.036];ln=np.r_[ln,tot+.012,tot+.010]
    for i in range(len(pts)):
        a_=np.cross(D[i],up);a_/=np.linalg.norm(a_);b_=np.cross(D[i],a_);w=float(ss_(eL-.03,eL+.03,ln[i]));row=[]
        for q in range(17):
            t=2*np.pi*q/16;f=1+.03*np.sin(ln[i]*70+np.sin(t)*1.5)*(1 if 3<i<len(pts)-4 else 0);p=pts[i]+(np.cos(t)*a_+np.sin(t)*b_)*rr[i]*f;row.append(vert(p[0],p[1],p[2],(.02 if k>0 else .52)+.46*q/16,.845+.145*min(ln[i]/tot,1.),{f'fUp{sd}':1-w,f'fLo{sd}':w},pts[i]))
        rw.append(row)
    grid(rw)
P=np.array(P);F=np.array(F);UVs=np.array(UVs)
# smooth normals, shared across the texture seam
key=np.round(P*5e3).astype(int);_,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);acc=np.zeros((inv.max()+1,3));[np.add.at(acc,inv[F[:,i]],fn) for i in range(3)];n=acc[inv];n/=np.linalg.norm(n,axis=1)[:,None]+1e-12
b=b'';meta={}
for k,a,c in(('pos',P.astype(np.float32),3),('nor',n.astype(np.float32),3),('uv',UVs.astype(np.float32),2),('si',np.array(SI,np.uint8),4),('sw',np.array(SW,np.uint8),4),('idx',F.astype(np.uint16),1)):
    meta[k]=[len(b),int(a.size)];b+=a.tobytes();b+=b'\0'*(-len(b)%4)
open(OUT+'/coat.bin','wb').write(b);json.dump(meta,open(OUT+'/coat.json','w'));print('verts',len(P),'tris',len(F),'bytes',len(b))
