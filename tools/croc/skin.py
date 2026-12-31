"""Skin of the crocodile: every scale, plate, crack and pit as height, plus colour. x keeps its sign, so left and right differ like on a real animal."""
import numpy as np, numba as nb
from shape import *

# arc length over the skin from the middle of the back, for a given place s and direction angle
AN=97;AS=np.arange(0,NT,20);ARC=np.zeros((len(AS),AN))
_a=np.linspace(0,np.pi,AN)
for _k,_i in enumerate(AS):
    _w,_n,_m=max(T['BW'][_i],1e-4),T['BN'][_i],T['BM'][_i];_h=np.where(np.cos(_a)>0,T['BT'][_i],T['BB'][_i]);_e=np.where(np.cos(_a)>0,_n,_m)
    _g=((np.abs(np.sin(_a))/_w)**_e+(np.abs(np.cos(_a))/np.maximum(_h,1e-4))**_e)**(-1/_e);_x,_y=_g*np.sin(_a),_g*np.cos(_a);ARC[_k,1:]=np.cumsum(np.hypot(np.diff(_x),np.diff(_y)))

@nb.njit(fastmath=True,inline='always')
def arc(s,a):
    u=(s-S0)/DS/20;u=min(max(u,0.),ARC.shape[0]-1.001);v=min(max(a/np.pi*(AN-1),0.),AN-1.001);i,j=int(u),int(v);f,g=u-i,v-j
    return (ARC[i,j]*(1-g)+ARC[i,j+1]*g)*(1-f)+(ARC[i+1,j]*(1-g)+ARC[i+1,j+1]*g)*f
@nb.njit(fastmath=True,inline='always')
def hsh(a,b,c):
    q=np.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return q-np.floor(q)
@nb.njit(fastmath=True)
def ns2(x,y,c):
    i,j=np.floor(x),np.floor(y);f,g=x-i,y-j;f=f*f*(3-2*f);g=g*g*(3-2*g)
    return (hsh(i,j,c)*(1-f)+hsh(i+1,j,c)*f)*(1-g)+(hsh(i,j+1,c)*(1-f)+hsh(i+1,j+1,c)*f)*g
@nb.njit(fastmath=True)
def ns3(x,y,z,c):
    k=np.floor(z);f=z-k;f=f*f*(3-2*f);return ns2(x+k*17.3,y+k*9.1,c)*(1-f)+ns2(x+(k+1)*17.3,y+(k+1)*9.1,c)*f
@nb.njit(fastmath=True)
def fbm(x,y,z,c): return ns3(x,y,z,c)*.55+ns3(x*2.1,y*2.1,z*2.1,c+3)*.28+ns3(x*4.3,y*4.3,z*4.3,c+7)*.17
@nb.njit(fastmath=True)
def cell(u,v,c,jit,shift): # cells on a jittered grid: distance to centre, distance to the border, random number, local position
    ju=np.floor(u);b1=b2=9.;ru=rv=0.;ri=rj=0.
    for a in range(-1,2):
        i=ju+a;off=shift*(i-2*np.floor(i/2));jv=np.floor(v-off)
        for b in range(-1,2):
            j=jv+b;cu=i+.5+(hsh(i,j,c)-.5)*jit;cv=j+.5+off+(hsh(i,j,c+5)-.5)*jit;d=(u-cu)**2+(v-cv)**2
            if d<b1:b1=d;ru=u-cu;rv=v-cv;ri=i;rj=j
    for a in range(-1,2):
        i=ju+a;off=shift*(i-2*np.floor(i/2));jv=np.floor(v-off)
        for b in range(-1,2):
            j=jv+b
            if i==ri and j==rj:continue
            cu=i+.5+(hsh(i,j,c)-.5)*jit;cv=j+.5+off+(hsh(i,j,c+5)-.5)*jit;eu=cu-(u-ru);ev=cv-(v-rv);l=np.sqrt(eu*eu+ev*ev);e=l*.5-(ru*eu+rv*ev)/l
            if e<b2:b2=e
    return b1**.5,b2,hsh(ri,rj,c+9),ru,rv
@nb.njit(fastmath=True)
def cell3(x,y,z,c): # the same in space: no stretching where surfaces meet
    ix,iy,iz=np.floor(x),np.floor(y),np.floor(z);b1=9.;rx=ry=rz=0.;ri=rj=rk=0.
    for i in range(-1,2):
        for j in range(-1,2):
            for k in range(-1,2):
                a,b,d=ix+i,iy+j,iz+k;cx=a+.1+.8*hsh(a+d*13.7,b,c);cy=b+.1+.8*hsh(a+d*13.7,b,c+3);cz=d+.1+.8*hsh(a+d*13.7,b,c+6);q=(x-cx)**2+(y-cy)**2+(z-cz)**2
                if q<b1:b1=q;rx=x-cx;ry=y-cy;rz=z-cz;ri=a;rj=b;rk=d
    e=9.
    for i in range(-1,2):
        for j in range(-1,2):
            for k in range(-1,2):
                a,b,d=ix+i,iy+j,iz+k
                if a==ri and b==rj and d==rk:continue
                ex=a+.1+.8*hsh(a+d*13.7,b,c)-x+rx;ey=b+.1+.8*hsh(a+d*13.7,b,c+3)-y+ry;ez=d+.1+.8*hsh(a+d*13.7,b,c+6)-z+rz;l=np.sqrt(ex*ex+ey*ey+ez*ez)+1e-9;q=l*.5-(rx*ex+ry*ey+rz*ez)/l
                if q<e:e=q
    return b1**.5,e,hsh(ri+rk*13.7,rj,c+9)
@nb.njit(fastmath=True,inline='always')
def rbox(u,v,a,b,r): # rounded rectangle
    q,w=abs(u)-a+r,abs(v)-b+r;return np.sqrt(max(q,0.)**2+max(w,0.)**2)+min(max(q,w),0.)-r

# ---------------- big armour: goes into the shape itself
@nb.njit(fastmath=True)
def armour(x,y,s): # height, 1 inside a plate, random number, how much of the keel
    ax=abs(x);sd=1. if x>0 else 2.
    if s<.47 or s>1.66:return 0.,0.,0.,0.
    yy=y-look(iBY,s)
    if yy<-.02:return 0.,0.,0.,0.
    g=arc(s,np.arctan2(ax,yy));h=0.;P=0.;R=0.;K=0.
    if s<.71:
        for i in range(NECK.shape[0]):
            n=NECK[i];w=1+.10*(hsh(i*1.,sd,3.)-.5);cs=n[0]+.006*(hsh(i*1.,sd,8.)-.5);u,v=(s-cs)/(n[2]*w),(g-n[1])/(n[3]*w);q=1-np.sqrt(u*u+v*v)
            if abs(u)<1.3 and abs(v)<1.3:
                e=rbox(u,v,1.,1.,.75)
                if e<.0:
                    t=min(max((u+1)*.5,0.),1.);k=t**1.25*(1-sst(.80,1.0,t))*np.exp(-(abs(v)/.27)**1.35);hh=n[4]*sst(0.,.30,-e)+n[5]*k*1.35
                    if hh>h:h=hh;P=sst(0.,.12,-e);R=hsh(i*1.,sd,5.);K=k
    if s>.685:
        r=look(iRD,s);pd=look(iPD,s);fade=sst(.69,.715,s)*(1-sst(1.52,1.62,s))
        for c in range(4):
            if c==3 and (s<.8 or s>1.4):continue
            sh=0. if c<2 else .5;rr=r+sh;k=np.floor(rr);t=rr-k;a=hsh(k,c*1.,sd);b=hsh(k,c*1.,sd+4)
            if c==2 and a<.42:continue
            if c==3 and a<.62:continue
            c0=(.0245,.0735,.1160,.1480)[c]+(b-.5)*(.003,.006,.014,.016)[c];
            if s>1.38 and c<2:c0+=(look(iCX,s)-c0)*sst(1.38,1.54,s) if c==1 else (0.*c0)
            ww=(.0222,.0218,.0150,.0125)[c]*(.92+.16*b);ll=(.455,.44,.33,.28)[c];u=(t-.5)/ll;v=(g-c0)/ww;e=rbox(u,v,1.,1.,(.35,.45,.85,.9)[c])
            if e<0:
                tt=min(max((u+1)*.5,0.),1.);kk=tt**1.15*(1-sst(.82,1.0,tt))*np.exp(-(abs(v+.12*(b-.5))/.24)**1.3)
                hh=((.0024,.0026,.0024,.002)[c]*sst(0.,.22,-e)+(.0082,.0140,.0095,.007)[c]*(.72+.5*a)*kk*1.3)*fade
                if c==0 and s>1.45:hh*=1-sst(1.45,1.58,s)
                if hh>h:h=hh;P=sst(0.,.10,-e)*fade;R=a;K=kk
    return h,P,R,K
@nb.njit(fastmath=True)
def solid(x,y,s): return base(x,y,s)-armour(x,y,s)[0]

# ---------------- where on a leg
@nb.njit(fastmath=True)
def onlimb(ax,y,s,J,TO):
    best=9.;bi=0;bt=0.;L0=0.;run=0.
    for i in range(J.shape[0]-1):
        c,t=cone(ax,y,s,J[i],J[i+1]);l=np.sqrt((J[i+1,0]-J[i,0])**2+(J[i+1,1]-J[i,1])**2+(J[i+1,2]-J[i,2])**2)
        if c<best:best=c;bi=i;bt=t;L0=run+t*l
        run+=l
    A,B=J[bi],J[bi+1];d0,d1,d2=B[0]-A[0],B[1]-A[1],B[2]-A[2];l=np.sqrt(d0*d0+d1*d1+d2*d2);d0/=l;d1/=l;d2/=l
    px,py,ps=ax-A[0]-d0*bt*l,y-A[1]-d1*bt*l,s-A[2]-d2*bt*l
    ox,oy,os=1.-d0*d0,-d0*d1,-d0*d2;q=np.sqrt(ox*ox+oy*oy+os*os)+1e-6;ox/=q;oy/=q;os/=q  # outward
    fx,fy,fs=d1*os-d2*oy,d2*ox-d0*os,d0*oy-d1*ox
    an=np.arctan2(px*fx+py*fy+ps*fs,px*ox+py*oy+ps*os);rad=A[3]+(B[3]-A[3])*bt
    te=9.;tu=0.;tv=0.;ti=0
    if y<.06:
        for i in range(TO.shape[0]):
            ru=0.
            for j in range(3):
                c,t=cone(ax,y,s,TO[i,j],TO[i,j+1]);l=np.sqrt((TO[i,j+1,0]-TO[i,j,0])**2+(TO[i,j+1,2]-TO[i,j,2])**2)
                if c<te:
                    te=c;ti=i;tu=ru+t*l;ex,es=(TO[i,j+1,0]-TO[i,j,0])/l,(TO[i,j+1,2]-TO[i,j,2])/l;tv=(ax-TO[i,j,0])*es-(s-TO[i,j,2])*ex
                ru+=l
    return best,L0,an,rad,te,tu,tv,ti

@nb.njit(fastmath=True)
def skin(x,y,s,nx,ny,nz):
    """returns height in metres, colour r g b (sRGB 0-1), roughness"""
    ax=abs(x);sd=1. if x>0 else 2.;B,U,J,A1,A2,CR,CL=parts(x,y,s)
    big=fbm(x*9,y*9,s*9,1.);med=fbm(x*34,y*34,s*34,2.);fine=ns3(x*420,y*420,s*420,3.);grain=ns3(x*1100,y*1100,s*1100,4.)
    h=0.;crk=1.;tint=0.;W=0.
    # ---- trunk, neck and tail
    yy=y-look(iBY,s);a=np.arctan2(ax,yy);g=arc(s,a);G=look(iBG,s);gn=g/G
    ah,ap,ar,ak=armour(x,y,s)
    wh=sst(-.006,.004,B-min(U,J)) if s<.56 else 0.      # 1 on the head
    if s<.30:wh=1.
    lim=min(A1,A2);wl=sst(.004,-.012,lim-B) if s>.6 and s<1.66 else 0.
    tail=sst(1.44,1.56,s);neck=1-sst(.66,.78,s);belly=sst(.60,.68,gn+.03*(med-.5));
    hb=0.;cb=1.;rb=0.
    if wh<.99 and wl<.99:
        # flanks and neck: rounded scales, in rows, small beads between
        if belly<.99 and tail<.99:
            sz=.0135*neck+(.0205+.004*(big-.5))*(1-neck);sz*=1-.30*(1-sst(.10,.17,g)) if s>.7 else 1.
            u=s/sz if False else (look(iRV,s)*look(iPD,s)*0+s)/sz;v=g/(sz*.92)
            d,e,rr,ru,rv=cell(u+.5*(ns2(s*21,g*21,sd)-.5),v+sd*40,sd,.62,.5)
            f1=sst(.012,.115,e);dome=f1*(.45+.55*(1-min(d*1.25,1.)**2));k1=0.
            if rr>.72 and g>.10 and s>.66:k1=np.exp(-(rv/.13)**2)*sst(-.45,.35,ru)*(1-sst(.32,.46,ru))      # keeled ones among them
            hf=(.0040*neck+.0030*(1-neck))*dome+.0030*k1
            hb+=hf*(1-tail)*(1-belly);cf=.25+.75*f1;cb+=(cf-1)*(1-tail)*(1-belly);rb+=rr*(1-tail)*(1-belly)
        if belly>.01 and tail<.99:
            r=look(iRV,s)+.10*(ns2(s*14,g*18,sd+3)-.5);k=np.floor(r);t=r-k;wd=.0255+.004*neck
            v=(G-g)/wd+(.5 if (k-2*np.floor(k/2))>0 else 0.)+.18*(hsh(k,np.floor((G-g)/.05),sd)-.5);j=np.floor(v);w=v-j
            e=min(min(t,1-t)*look(iPD,s)*.57,min(w,1-w)*wd) if g<G-.002 or True else 0.;f1=sst(.0002,.0015,e)
            hq=.0011*f1+.0005*sst(.0,.9,t)*f1;hb+=hq*belly*(1-tail);cb+=(.42+.58*f1-1)*belly*(1-tail);rb+=hsh(k,j,sd+2)*belly*(1-tail)
        if tail>.01:
            r=look(iRD,s);k=np.floor(r);t=r-k;pd=look(iPD,s);n=max(np.floor(G/.0315+.5),2.);v=g/G*n;j=np.floor(v);w=v-j
            if j<1 and s<2.2:pass
            low=1. if j>=n-1 else 0.;sub=2. if low>0 and s<2.5 else 1.;tt=t*sub-np.floor(t*sub)
            e=min(min(tt,1-tt)*pd/sub,min(w,1-w)*G/n);f1=sst(.0002,.0020,e);kk=np.exp(-((w-.45)/.11)**2)*sst(.1,.85,tt)*(1-sst(.88,1.,tt))*(1. if j<n*.55 else 0.)
            hb+=(.0019*f1+.0006*tt*f1+.0022*kk)*tail*(1-.6*sst(2.55,2.95,s));cb+=(.33+.67*f1-1)*tail;rb+=hsh(k,j,sd+6)*tail
        hb*=1-ap;cb+=(1-cb)*ap;rb=rb*(1-ap)+ar*ap
        if ap>0:hb+=ap*.0007*(ns3(x*160,y*160,s*70,sd)-.35)+ap*.0005*(fine-.5)                                 # rough, pitted horn
        if s>1.5 and CR<.002 and yy>look(iBT,s)*.75:
            q=sst(.002,-.0015,CR-B);hb=hb*(1-q)+q*(.0006*np.sin((s+.5*y)*900+3*med)*.5+.0005*fine);cb+=(1-cb)*q*.8
    # ---- legs
    hl=0.;cl=1.;rl=0.;sole=0.
    if wl>.01:
        F=A1<A2;best,L0,an,rad,te,tu,tv,ti=(onlimb(ax,y,s,FL,FT) if F else onlimb(ax,y,s,HL,HT))
        toe=sst(.004,-.003,te-best);sole=sst(-.45,-.8,ny)*sst(.05,.02,y)
        if toe<.99:
            pt=.0165+.0050*sst(.18,.02,L0) if F else .0185+.0060*sst(.20,.02,L0)
            inn=sst(1.5,2.3,abs(an));wd=.026*(1-inn)+.013*inn;pt=pt*(1-inn)+.012*inn
            d,e,rr,ru,rv=cell(L0/pt+.35*(ns2(L0*40,an*2,sd)-.5),an*rad/wd+20*sd,sd+11,.38,.5)
            f1=sst(.010,.085,e);hq=(.0012+.0014*sst(-.5,.45,ru))*f1*(1-.45*inn)+.0009*np.exp(-(rv/.16)**2)*(1-inn)*f1;root=max(1-sst(.085,.125,L0),sst(.5,.9,inn)*(1-sst(.16,.22,L0)))
            if root>0:
                q=.0165;d,e3,r3=cell3(x/q,y/q,s/q,41.);f3=sst(.010,.10,e3);hq=hq*(1-root)+root*.0019*f3*(.6+.4*(1-min(d*1.2,1.)));f1=f1*(1-root)+root*f3;rr=rr*(1-root)+r3*root
            hl+=(1-toe)*hq;cl+=(.28+.72*f1-1)*(1-toe);rl+=rr*(1-toe)
        if toe>.01:
            w=.0082;t=tu/w;k=np.floor(t);t-=k;up=sst(-.1,.45,ny);e=min(t,1-t);f1=sst(.015,.13,e)*up;sidef=1-up
            d,e2,rr,ru,rv=cell(ax/.0042,(s+y)/.0042,sd+15,.7,.5);f2=sst(.03,.22,e2)
            hl+=toe*(.0011*f1*(1-.5*abs(t-.55))+sidef*.0006*f2);cl+=(.35+.65*max(f1,f2*sidef)-1)*toe;rl+=hsh(k,ti*1.,sd)*toe
        if sole>0:
            d,e2,rr,ru,rv=cell(ax/.0050,s/.0050,sd+17,.7,.5);f2=sst(.03,.24,e2);hl=hl*(1-sole)+sole*.0009*f2;cl=cl*(1-sole)+sole*(.5+.5*f2)
    # ---- head
    hh=0.;ch=1.;rh=0.;inside=0.;tongue=0.;lid=0.;pit=0.
    if wh>.01:
        low=J<U;py=y;ps=s
        if low:py,ps=jawspace(y,s)
        yl=look(iJL,ps) if low else look(iUL,ps);dy=py-Y0-yl;w=look(iJW,ps) if low else look(iUW,ps);rx=ax/max(w,1e-3)
        if low:inside=sst(.0,.35,ny)*sst(.90,.78,rx)*sst(-.02,-.006,dy)
        else:inside=sst(.0,-.35,ny)*sst(.90,.78,rx)*sst(.012,.002,dy-look(iUB,ps)*0)
        lipu=look(iLI,s);yj,sj=jawspace(y,s);ww=min(look(iUW,s),look(iJW,sj))
        if s<.50:inside=max(inside,sst(lipu+.004,lipu-.001,y-Y0)*sst(look(iLI,sj)-.011,look(iLI,sj)-.006,yj-Y0)*sst(.90,.80,ax/max(ww,1e-3)))
        tongue=inside*(1. if low and ps>.10 and rx<.62 else 0.)
        # eyelids: fine beads
        px,pz,pq=ax-EYE[0],y-EYE[1],s-EYE[2];rad=np.sqrt(px*px+pz*pz+pq*pq);lid=sst(.031,.0235,rad)*(1-inside)*(0. if low else 1.)
        # cracked skin: a warped mesh of cracks, finer on the cheeks, with parts missing
        q1=x if abs(ny)>.55 else y;tx=x*1.0;ty=py*1.;ts=ps
        an=np.arctan2(tx,max(abs(ty-(.02+Y0)),.0)+.012) if False else 0.
        cu=ts;cv=(ax*abs(ny)+abs(ty)*np.sqrt(max(1-ny*ny,0.)))*1.0+sd*3
        wv=.010*(fbm(x*38,py*38,ps*38,5.)-.5);sz=.0165-.006*sst(.26,.42,ps)+.004*sst(.14,.05,ps)
        if low:sz*=1.12
        d,e,rr=cell3((x+wv)/sz,(py-wv)/sz,(ps+wv*1.2)/(sz*1.25),21.);miss=sst(.44,.62,ns3(x*45,py*45,ps*45,8.))
        c1=1-(1-sst(.0,.055,e))*(1-.80*miss)
        d2,e2,rr2=cell3((x-wv)/(sz*.42),(py+wv)/(sz*.42),(ps-wv)/(sz*.46),23.);c2=1-(1-sst(.0,.11,e2))*(.60*(1-miss*.6))
        lump=fbm(x*62,py*62,ps*48,9.);hh=.0013*(c1-1)+.0005*(c2-1)+(.0028-.0012*sst(.30,.42,ps))*(lump-.5)+.0009*sst(.15,.75,1-d)
        ch=(.42+.58*c1)*(.80+.20*c2);rh=rr*.7+rr2*.3
        # sensory pits, thick along the jaws
        near=sst(.055,.012,abs(dy))*sst(.40,.30,ps);d3,e3,r3,ru,rv=cell(ps/.0088,(cv+.0)/.0088,sd+29,.8,.5)
        if r3<.30+.70*near:pit=sst(.115,.075,d3);hh-=.0004*pit;hh+=.00022*(sst(.24,.16,d3)-pit)
        # throat: soft little scales
        if low:
            th=sst(-.55,-.85,ny)*sst(.10,.17,ps);d4,e4,r4,ru,rv=cell(ps/.0115,x/.0100,33.,.5,.5);f4=sst(.02,.17,e4);hh=hh*(1-th)+th*.0009*f4;ch=ch*(1-th)+th*(.55+.45*f4)
        if lid>0:
            d5,e5,r5,ru,rv=cell((cu)/.0036,(y+ax)/.0034,sd+35,.85,.5);f5=sst(.03,.25,e5);wr=.5+.5*np.sin(rad*2600+6*med);hh=hh*(1-lid)+lid*(.0005*f5+.00025*wr);ch=ch*(1-lid)+lid*(.6+.4*f5)
        if inside>0:
            rg=.00035*np.sin(ps*700+4*med)*(1. if not low else .3)+.0004*(fine-.5)*tongue;hh=hh*(1-inside)+inside*rg;ch=ch*(1-inside)+inside;pit*=1-inside
        jo=sst(.375,.44,s) # skin behind the corner of the mouth folds
        if jo>0 and not low and inside<.5:hh+=.0
    W=1.
    h=(hb*(1-wl)+hl*wl)*(1-wh)+hh*wh;c=(cb*(1-wl)+cl*wl)*(1-wh)+ch*wh;rn=(rb*(1-wl)+rl*wl)*(1-wh)+rh*wh
    h+=.00012*(fine-.5)+.00006*(grain-.5)
    # ---------------- colour
    up=sst(-.35,.55,ny);bel=sst(-.25,-.80,ny)
    r0,g0,b0=.590,.548,.412                                    # olive tan
    # dark saddles over the back and rings round the tail
    if s>.60:
        ph=np.sin((s-.70)*2*np.pi/.205+1.3*(big-.5)+.8*sd*.3);bd=sst(.10,.62,ph+.9*(med-.5))
        st=(.30+.50*sst(1.3,1.8,s))*(1-.85*sst(.55,.80,gn)*(1-sst(1.9,2.4,s)));blot=sst(.56,.72,fbm(x*26,y*26,s*26,12.))*sst(.25,.40,gn)*(1-sst(.62,.75,gn));dk=min(bd*st+.42*blot,.85)
    else:dk=.22*sst(.52,.75,med)*up
    top=sst(.10,.75,ny)*(1-wh)
    m=1-.27*top;r0*=m;g0*=m*1.005;b0*=m*1.02
    r0+=(.250-r0)*dk;g0+=(.240-g0)*dk;b0+=(.200-b0)*dk
    if wh>0:
        hr,hg,hb_=.590,.555,.435;k=.50*sst(.50,.72,fbm(x*70,py*70,ps*70,14.))*sst(-.6,.3,ny)+.24*sst(.0,.9,ny)*sst(.35,.10,ps)+.34*sst(.60,.74,fbm(x*190,py*190,ps*190,15.))*sst(-.7,0.,ny);hr+=(.255-hr)*k;hg+=(.250-hg)*k;hb_+=(.205-hb_)*k
        lo=sst(-.1,-.75,ny)
        if low:lo=max(lo,.55*sst(-.004,-.05,dy)*sst(.5,-.2,ny))
        hr+=(.760-hr)*lo;hg+=(.710-hg)*lo;hb_+=(.560-hb_)*lo
        r0+=(hr-r0)*wh;g0+=(hg-g0)*wh;b0+=(hb_-b0)*wh
    bb=max(bel,sst(.62,.78,gn)*.85*(1-wl))*(1-wh)*(1-.55*tail*sst(2.0,2.6,s))
    if wl>0:bb=max(bb,wl*.40*sst(1.6,2.5,abs(an)) if A1<9 else 0.)
    r0+=(.860-r0)*bb*.90;g0+=(.815-g0)*bb*.90;b0+=(.665-b0)*bb*.90
    t=1+.24*(rn-.5)+.22*(med-.5)+.16*(big-.5)+.07*(fine-.5);r0*=t;g0*=t;b0*=t
    k=ap*(.14+.62*ak)*(1-wh);r0+=(.640-r0)*k*.55;g0+=(.610-g0)*k*.55;b0+=(.500-b0)*k*.55          # worn, pale edges of the plates
    ck=c;r0*=.50+.50*ck;g0*=.48+.52*ck;b0*=.44+.56*ck
    if pit>0:p=pit*wh*.40;r0*=1-p;g0*=1-p;b0*=1-p
    if sole>0:q=sole*wl*.6;r0+=(.36-r0)*q;g0+=(.33-g0)*q;b0+=(.27-b0)*q
    rough=.66+.14*(1-c)+.10*(fine-.5)-.10*bb-.05*ap
    if wh>0 and inside>0:
        q=inside*wh;tr,tg,tb=.905,.745,.560
        if tongue>0:tr,tg,tb=.880,.700,.545
        e=sst(.25,.42,s);tr+=(.80-tr)*e*.5;tg+=(.52-tg)*e*.5;tb+=(.40-tb)*e*.5
        v=sst(.45,.85,ns3(x*150,y*150,s*60,31.))*.05;tg-=v;tb-=v*.9;vv=.93+.14*med
        r0+=(tr*vv-r0)*q;g0+=(tg*vv-g0)*q;b0+=(tb*vv-b0)*q;rough+=(.34-rough)*q
    if CL<.004:                                                                      # claws: dark horn, paler at the tip
        q=sst(.0008,-.0010,CL-min(A1,A2));sh=sst(.030,.004,y);h*=1-q;r0+=(.23+.16*sh*fine-r0)*q;g0+=(.205+.14*sh*fine-g0)*q;b0+=(.165+.11*sh*fine-b0)*q;rough+=(.36-rough)*q
    if lid>0:q=lid*wh*.55;r0+=(.42-r0)*q;g0+=(.40-g0)*q;b0+=(.29-b0)*q
    return h,min(max(r0,.02),1.),min(max(g0,.02),1.),min(max(b0,.02),1.),min(max(rough,.05),1.)
