"""The crocodile as one mathematical surface.
An adult American crocodile, 3.00 m long. Units are metres. x is sideways, y is up, s runs from the tip of the snout to the tip of the tail.
Proportions follow published measurements (head 15 % of the length, head 2.2 times as long as wide, tail half of the length) and photographs."""
import numpy as np, numba as nb
from scipy.interpolate import PchipInterpolator

L=3.0; Y0=.300; DS=.0005; S0=-.05; NT=int((L+.15-S0)/DS)+2
SS=S0+np.arange(NT)*DS
HINGE=(.470,Y0+.012); OPEN=np.radians(16.)            # jaw joint; the mouth is sculpted a little open
def tab(*k):
    k=np.array(k,float).reshape(-1,2);return PchipInterpolator(k[:,0],k[:,1],extrapolate=False)(np.clip(SS,k[0,0],k[-1,0])).astype(np.float64)
def cap(r): # rounded nose
    u=np.clip((r-SS)/r,0,1);return np.sqrt(np.maximum(1-u*u,1e-6))
T={}
# ---- neck, trunk and tail: half width, height above and below the axis, axis height, roundness
T['BW']=tab(.40,.060, .44,.086, .50,.101, .56,.110, .66,.128, .76,.148, .90,.172, 1.05,.194, 1.18,.193, 1.30,.166, 1.40,.142, 1.50,.119, 1.62,.099, 1.80,.080, 2.0,.0625, 2.25,.045, 2.5,.031, 2.75,.0185, 2.9,.0105, 2.985,.005, 3.0,.0015)
T['BT']=tab(.40,.040, .44,.070, .50,.084, .58,.088, .70,.097, .85,.106, 1.0,.110, 1.18,.110, 1.32,.105, 1.45,.099, 1.6,.093, 1.8,.085, 2.0,.077, 2.25,.066, 2.5,.054, 2.75,.038, 2.9,.024, 2.985,.010, 3.0,.003)
T['BB']=tab(.40,.040, .44,.075, .50,.092, .58,.103, .70,.118, .85,.134, 1.0,.144, 1.18,.144, 1.32,.127, 1.45,.108, 1.6,.096, 1.8,.086, 2.0,.077, 2.25,.065, 2.5,.052, 2.75,.036, 2.9,.022, 2.985,.009, 3.0,.003)
T['BY']=tab(.40,Y0+.004, .50,Y0+.002, .62,.294, .80,.287, 1.0,.285, 1.4,.283, 1.7,.279, 3.0,.276)
T['BN']=tab(.40,2.2, .60,2.5, .80,2.75, 1.2,2.8, 1.5,2.5, 1.8,2.2, 3.0,2.0)
T['BM']=tab(.40,2.2, .60,2.3, 1.0,2.45, 1.5,2.2, 3.0,2.0)
# ---- skull and upper jaw. LIP is the wavy line of the mouth
LIP=tab(0,-.029, .012,-.033, .03,-.0385, .055,-.0400, .070,-.0365, .082,-.0320, .095,-.0325, .118,-.0365, .160,-.043, .185,-.038, .210,-.030, .25,-.021, .295,-.016, .325,-.005, .355,.010, .385,.021, .415,.025, .445,.021, .483,.006, .53,-.01)
c=cap(.026)
T['UW']=tab(0,.030, .012,.031, .03,.0345, .055,.0378, .068,.0368, .082,.0338, .095,.0345, .118,.0390, .160,.0455, .185,.0462, .210,.0452, .25,.0495, .30,.0605, .35,.077, .40,.0925, .44,.1010, .475,.1020, .505,.090, .54,.055)*c
HB=tab(0,.027, .03,.025, .055,.018, .085,.013, .2,.014, .3,.017, .40,.020, .53,.02)
top=tab(0,.004, .012,.012, .03,.0225, .055,.0290, .078,.0325, .10,.0350, .145,.0418, .19,.0500, .215,.0535, .25,.0585, .29,.068, .33,.080, .37,.083, .41,.081, .45,.074, .50,.055, .54,.03)
T['UL']=LIP+HB
T['UT']=(top-T['UL'])*c; T['UB']=HB*c; T['UN']=tab(0,2.2, .06,2.3, .13,2.35, .22,2.2, .30,2.1, .40,2.3, .53,2.2)
# ---- flat skull roof behind the eyes
T['KW']=tab(.285,.012, .300,.020, .320,.0285, .345,.038, .372,.0465, .41,.0505, .445,.0515, .458,.049, .466,.040, .474,.02)
T['KT']=tab(.285,.066, .300,.082, .320,.0915, .345,.0985, .372,.1015, .41,.1005, .445,.099, .458,.096, .466,.088, .474,.07)
# ---- lower jaw (mouth closed)
cj=cap(.024)
T['JW']=tab(0,.024, .015,.0255, .035,.0300, .060,.0335, .078,.0345, .095,.0305, .13,.0325, .17,.0375, .21,.0415, .26,.0495, .32,.0660, .38,.0860, .43,.0995, .465,.1015, .50,.090, .54,.05)*cj
T['JL']=LIP-tab(0,.007, .22,.0065, .30,.003, .36,.001, .54,.0)
JB=tab(0,-.058, .015,-.068, .035,-.077, .06,-.082, .11,-.087, .17,-.090, .24,-.091, .31,-.090, .37,-.085, .42,-.076, .46,-.060, .50,-.036, .54,-.02)
T['JB']=(T['JL']-JB)*cj; T['JT']=np.full(NT,.0115)*cj
T['LI']=LIP
TUP=np.array([[.012,.008,.026],[.024,.018,.024],[.040,.0265,.029],[.054,.0320,.032],[.067,.0325,.022],[.093,.0295,.018],[.107,.0325,.021],[.122,.0360,.026],[.140,.0400,.031],[.160,.0420,.039],[.179,.0420,.028],[.195,.0415,.021],[.210,.0415,.019],[.225,.0425,.019],[.241,.0440,.018],[.257,.0460,.018],[.273,.0485,.016],[.290,.0520,.014]]) # upper teeth: s, x, length
TLO=np.array([[.010,.0075,.031],[.024,.0165,.020],[.047,.0255,.022],[.082,.0305,.041],[.099,.0265,.017],[.113,.0275,.018],[.130,.0290,.019],[.149,.0310,.021],[.169,.0330,.024],[.187,.0345,.026],[.203,.0360,.024],[.219,.0375,.021],[.235,.0395,.018],[.251,.0420,.017],[.267,.0450,.015]]) # lower teeth
T['TU']=sum((a[2]/.03)*np.exp(-((SS-a[0])/.0062)**2) for a in TUP)
T['TL']=sum((a[2]/.03)*np.exp(-((SS-a[0])/.0062)**2) for a in TLO)
T['JM']=tab(0,2.2, .1,2.5, .2,2.7, .35,2.5, .54,2.2)
# ---- crest on the tail: distance from the middle, height, thickness
T['CX']=tab(1.40,.052, 1.60,.047, 1.80,.037, 1.98,.025, 2.12,.013, 2.20,.002, 2.24,0, 3.0,0)
T['CH']=tab(1.42,0, 1.50,.006, 1.62,.014, 1.80,.025, 2.0,.036, 2.2,.045, 2.4,.044, 2.6,.037, 2.8,.024, 2.93,.012, 3.0,.002)
T['CT']=tab(1.4,.009, 1.8,.0072, 2.2,.0062, 2.6,.0044, 3.0,.002)
# ---- scale rows: 17 on the back, then the whorls of the tail
def rows(p0,pitch): # integral of 1/pitch
    r=np.cumsum(DS/pitch);return r-np.interp(p0,SS,r)
PD=tab(0,.047, 1.50,.047, 1.62,.050, 1.9,.049, 2.2,.045, 2.6,.037, 3.0,.027)
T['RD']=rows(.705,PD); T['PD']=PD
PV=tab(0,.0265, 1.45,.0285, 1.6,.036, 1.75,.049, 1.9,.049, 2.2,.045, 2.6,.037, 3.0,.027)
T['RV']=rows(.62,PV)
P_=np.zeros(NT)
# half girth, to turn angles into centimetres on the skin
def girth(w,t,b,n,m):
    a=np.linspace(0,np.pi,60);cs,sn=np.cos(a),np.sin(a);out=[]
    for i in range(0,NT,20):
        h=np.where(cs>0,t[i],b[i]);e=np.where(cs>0,n[i],m[i]);g=((np.abs(sn)/max(w[i],1e-5))**e+(np.abs(cs)/np.maximum(h,1e-5))**e)**(-1/e);x,y=g*sn,g*cs;out.append(np.hypot(np.diff(x),np.diff(y)).sum())
    return np.interp(np.arange(NT),np.arange(0,NT,20),out)
T['BG']=girth(T['BW'],T['BT'],T['BB'],T['BN'],T['BM'])
NAMES=list(T); IX={k:i for i,k in enumerate(NAMES)}; TB=np.stack([T[k] for k in NAMES]); 
for k,i in IX.items(): globals()['i'+k]=i

# ---- legs: joints as (x,y,s), radius
FL=np.array([[.095,.275,.775,.056],[.150,.232,.812,.050],[.197,.182,.850,.036],[.199,.115,.828,.0335],[.188,.060,.800,.0245],[.194,.027,.772,.0225]])
HL=np.array([[.075,.272,1.375,.074],[.150,.250,1.318,.063],[.208,.212,1.288,.046],[.208,.145,1.340,.0395],[.196,.078,1.388,.0275],[.205,.030,1.345,.0235]])
def toes(base,n,ang,ln,r0,r1,h0,claw,cl):
    out=[];cb=[]
    for a,l,k in zip(ang,ln,claw):
        d=np.array([np.sin(np.radians(a)),-np.cos(np.radians(a))]);b=np.array(base)
        q=[];
        for u,h in((0,h0),(.42,h0*.98),(.78,h0*.66),(1.,h0*.46)):
            p=b+d*(.010+l*u);q.append([p[0],h,p[1],r0+(r1-r0)*u])
        out.append(q)
        if k:
            t=b+d*(.010+l);cq=[]
            for u,h,r in((-.1,.0085,.0056),(.35,.0095,.0044),(.7,.0070,.0028),(1.,.0025,.0009)):
                p=t+d*cl*u;cq.append([p[0],h,p[1],r])
            cb.append(cq)
    return np.array(out),np.array(cb)
FT,FC=toes((.196,.764),5,(-26,2,24,48,78),(.050,.066,.070,.060,.043),.0112,.0066,.0175,(1,1,1,0,0),.021)
HT,HC=toes((.207,1.333),4,(-14,7,27,50),(.080,.103,.104,.084),.0125,.0070,.0195,(1,1,1,0),.024)
# ---- eye
EYE=np.array([.0475,Y0+.0765,.3280]); ER=.0162
en=np.array([.80,.46,-.30]);en/=np.linalg.norm(en)
ea=np.array([0.,.16,-1.]);ea-=en*(ea@en);ea/=np.linalg.norm(ea)   # towards the nose
eb=np.cross(ea,en);eb*=np.sign(eb[1])
# big single scutes on the neck: s, x, half length, half width, thickness, keel
NECK=np.array([[.507,.018,.0125,.0140,.004,.008],[.512,.050,.0125,.0140,.004,.008],[.505,.079,.010,.011,.003,.006],
  [.598,.0285,.0265,.0265,.006,.0165],[.652,.0275,.0245,.0255,.006,.0170],[.632,.0800,.0210,.0195,.005,.0135],[.575,.0730,.0130,.0125,.004,.008]])

@nb.njit(fastmath=True,inline='always')
def look(i,s):
    u=(s-S0)/DS
    if u<0:u=0.
    if u>NT-2:u=NT-2.
    k=int(u);f=u-k;return TB[i,k]*(1-f)+TB[i,k+1]*f
@nb.njit(fastmath=True,inline='always')
def sst(a,b,x):
    t=(x-a)/(b-a)
    if t<0:t=0.
    if t>1:t=1.
    return t*t*(3-2*t)
@nb.njit(fastmath=True,inline='always')
def smin(a,b,k):
    h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25
@nb.njit(fastmath=True,inline='always')
def smax(a,b,k): return -smin(-a,-b,k)
@nb.njit(fastmath=True,inline='always')
def lobe(x,y,w,t,b,n,m):
    e=n if y>0 else m;h=t if y>0 else b
    w=max(w,2e-4);h=max(h,2e-4);r=np.sqrt(x*x+y*y)
    if r<1e-6:return -min(w,h)
    a=abs(x)/w;c=abs(y)/h;g=max((a**e+c**e)**(1/e),1e-3);q=g**(1-e);p1=a**(e-1)*q/w;p2=c**(e-1)*q/h;return max((g-1)/np.sqrt(p1*p1+p2*p2+1e-9),-min(w,h))
@nb.njit(fastmath=True,inline='always')
def cone(px,py,ps,A,B): # rounded cone between two joints; returns distance and place along it
    ax,ay,az=B[0]-A[0],B[1]-A[1],B[2]-A[2];qx,qy,qz=px-A[0],py-A[1],ps-A[2];t=(qx*ax+qy*ay+qz*az)/(ax*ax+ay*ay+az*az)
    t=0. if t<0 else(1. if t>1 else t)
    dx,dy,dz=qx-t*ax,qy-t*ay,qz-t*az;return np.sqrt(dx*dx+dy*dy+dz*dz)-(A[3]+(B[3]-A[3])*t),t
@nb.njit(fastmath=True,inline='always')
def ell(x,y,s,cx,cy,cs,rx,ry,rs):
    a,b,c=(x-cx)/rx,(y-cy)/ry,(s-cs)/rs;k=np.sqrt(a*a+b*b+c*c)
    a2,b2,c2=a/rx,b/ry,c/rs;q=np.sqrt(a2*a2+b2*b2+c2*c2);return k*(k-1)/max(q,1e-6)
@nb.njit(fastmath=True,inline='always')
def jawspace(y,s): # turn a point of the open mouth back to the closed mouth
    dy,ds=y-HINGE[1],s-HINGE[0];c,n=np.cos(OPEN),np.sin(OPEN);return HINGE[1]+dy*c-ds*n,HINGE[0]+ds*c+dy*n

@nb.njit(fastmath=True)
def body(x,y,s):
    if s<.40:return .3
    return max(.47-s,0.)*.9+lobe(x,y-look(iBY,s),look(iBW,s),look(iBT,s),look(iBB,s),look(iBN,s),look(iBM,s))
@nb.njit(fastmath=True)
def upper(x,y,s):
    if s>.56:return .3
    y=y-Y0;w=look(iUW,s);yl=look(iUL,s);dy=y-yl;hb=look(iUB,s)
    rim=.30+.70*sst(.52,.86,x/max(w,1e-4))              # vault of the palate behind the row of teeth
    d=lobe(x,dy,w,look(iUT,s),hb*rim,look(iUN,s),2.6)
    if s<0:d=max(d,-s)+(-s)
    if s<.36 and dy<.03:d-=.0022*look(iTU,s)*sst(.45,.95,x/max(w,1e-4))*np.exp(-((y-look(iLI,s)-.006)/.012)**2)
    # skull roof
    if s>.27 and s<.49:
        kt=look(iKT,s);k=lobe(x,y-(kt-.030),look(iKW,s),.030,.05,5.,3.);
        if s<.285:k+=.285-s
        if s>.474:k+=s-.474
        d=smin(d,k,.014)
    # nose pad, ridge over the eye, swelling in front of the eyes, cheek
    if s<.13:
        d=smin(d,ell(x,y,s,0.,.0200,.046,.0215,.0150,.030),.020)
        nx=x-.0088;ns=s-.0480;a=np.sqrt((nx/.0046)**2+(ns/.0060)**2);q=max((a-1)*.0046,.0260-y)          # nostril, half closed by its flap
        fl=ell(x,y,s,.0128,.0330,.0525,.0056,.0050,.0062);q=max(q,-fl);d=smax(d,-q,.003)
    if s>.25 and s<.40:
        d=smin(d,cone(x,y,s,np.array([.0330,.0560,.250,.0070]),np.array([.0390,.0900,.316,.0100]))[0],.018);d=smin(d,cone(x,y,s,np.array([.0390,.0900,.316,.0100]),np.array([.0415,.0945,.345,.0085]))[0],.010)
    if s>.13 and s<.33:d=smin(d,ell(x,y,s,0.,.042,.222,.022,.012,.050),.022)
    if s>.33 and s<.56:d=smin(d,ell(x,y,s,.072,.040,.430,.027,.026,.052),.022)
    if s>.24 and s<.45:d=smin(d,ell(x,y,s,.046,.050,.345,.024,.030,.055),.020)
    # eye: a dome with an almond shaped opening
    if s>.27 and s<.40:
        px,py,ps=x-EYE[0],y+Y0-EYE[1],s-EYE[2];r=np.sqrt(px*px+py*py+ps*ps)
        a=px*ea[0]+py*ea[1]+ps*ea[2];b=px*eb[0]+py*eb[1]+ps*eb[2];n=px*en[0]+py*en[1]+ps*en[2]
        d=smin(d,ell(a,b,n,0.,0.,0.,.0245,.0205,.0208),.018)
        hl=.0168;t=a/hl;up=.0092*(1-abs(t)**2.2)-.0012*t;lo=-.0076*(1-abs(t)**2.4)-.0012*t
        o=max(b-up,lo-b);o=max(o,abs(a)-hl);o=max(o,.004-n)
        d=smax(d,-o,.0035);d=max(d,-(r-ER*.985))            # room for the eyeball
        # fold above and below the opening
        for c0,rr in((.0128,.0021),(-.0112,.0018)):
            f=np.sqrt((b-c0*(1-.55*t*t))**2+(r-.0222)**2)-rr
            if abs(t)<1.15:d=smax(d,-f,.0025)
    # ear: a long slit under the edge of the skull roof, covered by a flap
    if s>.335 and s<.47:
        d=smin(d,cone(x,y,s,np.array([.0480,.0815,.362,.0110]),np.array([.0570,.0770,.420,.0150]))[0],.016)
        d=smax(d,-cone(x,y,s,np.array([.0590,.0705,.350,.0022]),np.array([.0690,.0640,.424,.0030]))[0],.005)
        d=smax(d,-cone(x,y,s,np.array([.0505,.0915,.366,.0016]),np.array([.0590,.0905,.428,.0020]))[0],.005)
    return d
@nb.njit(fastmath=True)
def lower(x,y,s):
    y,s=jawspace(y,s)
    if s>.57:return .3
    y=y-Y0;w=look(iJW,s);dy=y-look(iJL,s);rim=.12+.88*sst(.58,.88,x/max(w,1e-4))
    d=lobe(x,dy,w,look(iJT,s)*rim,look(iJB,s),3.2,look(iJM,s))
    if s<0:d=max(d,-s)+(-s)
    if s<.34:d-=.0018*look(iTL,s)*sst(.45,.95,x/max(w,1e-4))*np.exp(-((dy+.004)/.011)**2)
    if s>.08 and s<.46:d=smin(d,ell(x,y,s,0.,look(iJL,s)-.004,.275,.030+.10*max(s-.2,0),.0105,.165),.010)  # broad tongue, fixed to the floor of the mouth
    if s>.16 and s<.5:d=smin(d,ell(x,y,s,0.,-.066,.36,.055,.030,.14),.03)                              # soft throat
    return d
@nb.njit(fastmath=True)
def limb(x,y,s,J,TO,web):
    d=.4
    for i in range(J.shape[0]-1):
        c,t=cone(x,y,s,J[i],J[i+1]);d=smin(d,c,.005) if i else c
    if web>0:
        d=smin(d,ell(x,y,s,.128,.236,1.325,.058,.058,.080),.030);d=smin(d,cone(x,y,s,np.array([.200,.196,1.322,.034]),np.array([.203,.120,1.372,.024]))[0],.016)
    else:
        d=smin(d,ell(x,y,s,.135,.236,.806,.050,.050,.058),.026);d=smin(d,cone(x,y,s,np.array([.203,.170,.856,.027]),np.array([.196,.100,.824,.024]))[0],.014)
    if y<.09:
        e=.4
        for i in range(TO.shape[0]):
            q=.4
            for j in range(3):
                c,t=cone(x,y,s,TO[i,j],TO[i,j+1]);q=smin(q,c,.004)
            e=min(e,q) if i==0 else smin(e,q,.007)
        d=smin(d,e,.014)
        if web>0: # skin between the toes
            for i in range(TO.shape[0]-1):
                A,B=TO[i],TO[i+1];ox,os=.5*(A[0,0]+B[0,0]),.5*(A[0,2]+B[0,2])
                ax,as_=A[3,0]-ox,A[3,2]-os;bx,bs=B[3,0]-ox,B[3,2]-os;px,ps=x-ox,s-os;D=ax*bs-as_*bx
                u=(px*bs-ps*bx)/D;v=(ax*ps-as_*px)/D
                f=max(-min(u,v)*.05,(u+v+ .55*4*u*v/max((u+v)**2,1e-6)*(u+v)-web)*.05)
                yy=.0135-.006*min(max(u+v,0.),1.);f=max(f,abs(y-yy)-.0023);d=smin(d,f,.006)
    return d
@nb.njit(fastmath=True)
def claws(x,y,s,C):
    d=.4
    for i in range(C.shape[0]):
        q=.4
        for j in range(3):
            c,t=cone(x,y,s,C[i,j],C[i,j+1]);q=smin(q,c,.002)
        d=min(d,q)
    return d
@nb.njit(fastmath=True)
def crest(x,y,s):
    if s<1.42 or s>3.0:return .3
    h=look(iCH,s);r=look(iRD,s);yb=look(iBY,s);xc=look(iCX,s);t=look(iCT,s);bt=look(iBT,s);bw=look(iBW,s)
    base=yb+bt*max(1-(xc/bw)**2.3,0.)**(1/2.3)-.006;yy=y-base
    u=r-.42*max(yy,0.)/max(look(iPD,s),.01)-np.floor(r-.42*max(yy,0.)/max(look(iPD,s),.01))
    k=np.floor(r);v=.86+.28*((np.sin(k*12.9898)*43758.5453)%1.)
    f=(u/.70)**.8 if u<.70 else 1-((u-.70)/.30)**1.6*.88
    top=.006+h*v*f*1.05;q=yy/max(top,1e-4)
    return max(max(abs(x-xc)-t*(1.15-.72*min(max(yy/max(h,.004),0.),1.1)),(yy-top)*.72),-.012-yy)
@nb.njit(fastmath=True)
def parts(x,y,s):
    x=abs(x);return body(x,y,s),upper(x,y,s),lower(x,y,s),limb(x,y,s,FL,FT,0.) if s>.6 and s<1. else .3,limb(x,y,s,HL,HT,.60) if s>1.1 and s<1.65 else .3,crest(x,y,s),(claws(x,y,s,FC) if s<1. else claws(x,y,s,HC)) if y<.04 and x>.1 else .3
@nb.njit(fastmath=True)
def base(x,y,s):
    x=abs(x);B=body(x,y,s);d=B
    if s<.60:
        U=upper(x,y,s);J=lower(x,y,s);k=.004+.030*sst(.375,.45,s)
        d=smin(smin(U,J,k),B,.028)
    if s>.60 and s<1.02:d=smin(d,limb(x,y,s,FL,FT,0.),.040)
    if s>1.08 and s<1.66:d=smin(d,limb(x,y,s,HL,HT,.60),.045)
    if s>1.42:d=smin(d,crest(x,y,s),.007)
    if y<.04 and x>.1 and s>.6 and s<1.5:d=smin(d,claws(x,y,s,FC) if s<1. else claws(x,y,s,HC),.0015)
    return d
@nb.njit(parallel=True,fastmath=True)
def field(X,Y,S,fn=base,B=6):
    nz,ny,nx=len(S),len(Y),len(X);out=np.empty((nz,ny,nx),np.float32)
    for bi in nb.prange((nz+B-1)//B):
        i0,i1=bi*B,min(nz,bi*B+B);cs=.5*(S[i0]+S[i1-1])
        for bj in range((ny+B-1)//B):
            j0,j1=bj*B,min(ny,bj*B+B);cy=.5*(Y[j0]+Y[j1-1])
            for bk in range((nx+B-1)//B):
                k0,k1=bk*B,min(nx,bk*B+B);cx=.5*(X[k0]+X[k1-1])
                r=np.sqrt((S[i1-1]-S[i0])**2+(Y[j1-1]-Y[j0])**2+(X[k1-1]-X[k0])**2)*.5+(S[1]-S[0]);d=fn(cx,cy,cs)
                if abs(d)>r*1.9+.012:
                    out[i0:i1,j0:j1,k0:k1]=d
                else:
                    for i in range(i0,i1):
                        for j in range(j0,j1):
                            for k in range(k0,k1):out[i,j,k]=fn(X[k],Y[j],S[i])
    return out
