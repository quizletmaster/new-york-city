# Packs each person's clothes, skin and hair into one picture for the crowd, marks which cloth may change colour, and paints two extra outfits.
# python3 atlas.py PEOPLE_DIR OUT_DIR   (run after crowd.mjs)
import sys,json,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
SRC,OUT=sys.argv[1:3];S=1932.
# regions of the cloth pictures, in 1932-pixel units: part, x0,y0,x1,y1   (1 upper body, 2 trousers or skirt)
R={'hoodie':[(2,0,0,705,1000),(2,690,0,1424,976),(1,1400,0,1925,602),(1,1400,585,1870,1137),(1,0,985,468,1540),(1,688,955,1278,1600),(1,0,1583,760,1842)],
 'blazer':[(2,0,0,692,976),(2,672,0,1392,948),(1,1376,0,1925,575),(1,1376,560,1932,1112),(1,1376,720,1722,1446),(1,0,960,314,1562),(1,670,930,1308,1668),(1,466,1650,1012,1892)],
 'office':[(2,0,0,1298,727),(1,1286,0,1662,728),(1,1650,0,1932,592),(1,1286,700,1662,1445),(1,1655,575,1905,1125),(1,0,715,510,1420),(1,490,718,1102,1548),(1,968,1660,1745,1800)],
 'suit':[(2,0,0,571,800),(2,571,0,1137,808),(1,1137,0,1700,630),(1,1137,626,1692,1260),(1,1692,0,1856,505),(1,560,790,1060,1300),(1,1266,1716,1722,1915)]}
EYES={'office':(553,1476,752,1842),'hoodie':(1693,286,1932,730),'blazer':(1706,280,1932,1932),'suit':(1010,1725,1445,1932)}
lin=lambda c:(c/255.)**2.2
srgb=lambda c:np.clip(c,0,1)**(1/2.2)*255
def mask(n,sz):
    m=np.zeros((sz,sz),np.uint8)
    for p,x0,y0,x1,y1 in R[n]:
        k=sz/S;a=m[int(y0*k):int(y1*k)+1,int(x0*k):int(x1*k)+1];a[a==0]=p
    return m
def font(sz):return ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf',sz)
for n in R:
    J=json.load(open(f'{OUT}/crowd_{n}.json'));B=bytearray(open(f'{OUT}/crowd_{n}.bin','rb').read())
    cl=Image.open(f'{SRC}/{n}_cloth.webp').convert('RGB');sk=Image.open(f'{SRC}/{n}_skin.webp').convert('RGB');ha=Image.open(f'{SRC}/{n}_hair.webp').convert('RGBA')
    c=np.asarray(cl.resize((1024,1024),Image.LANCZOS)).astype(float);M=mask(n,1024);L=lin(c)@[.2126,.7152,.0722]
    if n=='office':M[(M==1)&(c[...,2]<60)]=0;M[(M==1)&(c[...,2]-c[...,0]<6)]=0
    ref={}
    for p in(1,2):
        q=L[(M==p)&(L>np.percentile(L[M==p],20))];ref[p]=float(np.median(q))
    # vertices: where they sit on the sheet decides the part; the sheet place becomes a place in the shared picture
    N=J['n'];pos=np.frombuffer(B,np.int16,J['pos'][1],J['pos'][0]).reshape(N,4).copy();uv=np.frombuffer(B,np.uint16,J['uv'][1],J['uv'][0]).reshape(N,2)/65535.
    kind=pos[:,3].copy();u,v=uv[:,0],1-uv[:,1];ix=np.clip((u*1024).astype(int),0,1023);iy=np.clip((v*1024).astype(int),0,1023);code=np.zeros(N,int)
    code[kind==0]=M[iy,ix][kind==0];x0,y0,x1,y1=EYES[n];ey=(u*S>x0)&(u*S<x1)&(v*S>y0)&(v*S<y1);code[(kind==1)&~ey]=3;code[kind==2]=4
    # one colour per triangle: a triangle that touches a fixed bit stays fixed only if most of it is
    pos[:,3]=code;au=np.where(kind==0,u*2/3,2/3+u/3);av=np.where(kind==0,v,np.where(kind==1,v/2,.5+v/2));nu=np.stack([au,av],1)
    B[J['pos'][0]:J['pos'][0]+N*8]=pos.astype(np.int16).tobytes();B[J['uv'][0]:J['uv'][0]+N*4]=np.round(nu*65535).astype(np.uint16).tobytes()
    J['ref']=[ref[1],ref[2]];J['uvDone']=1;open(f'{OUT}/crowd_{n}.bin','wb').write(B);json.dump(J,open(f'{OUT}/crowd_{n}.json','w'))
    print(n,'parts',np.bincount(code,minlength=5),'ref',J['ref'])
    def save(cloth,name):
        A=Image.new('RGBA',(1536,1024),(0,0,0,255));A.paste(cloth.resize((1024,1024),Image.LANCZOS),(0,0));A.paste(sk.resize((512,512),Image.LANCZOS),(1024,0))
        h=np.asarray(ha.resize((512,512),Image.LANCZOS)).copy();a=h[...,3:]/255.;m=(np.asarray(ha).reshape(-1,4)[np.asarray(ha).reshape(-1,4)[:,3]>200][:,:3]).mean(0);h[...,:3]=h[...,:3]*np.clip(a*1.5,0,1)+m*(1-np.clip(a*1.5,0,1));A.paste(Image.fromarray(h),(1024,512));A.save(f'{OUT}/crowd_{name}.webp',quality=82,method=6,alpha_quality=80)
    save(cl,n)
    if n!='hoodie':continue
    big=np.asarray(cl).astype(float);MB=mask(n,2048);LB=lin(big)@[.2126,.7152,.0722];k=2048/S
    def recolor(top,bot):
        o=lin(big)
        for p,t in((1,top),(2,bot)):
            w=MB==p;o[w]=(np.array(lin(np.array(t,float)))[None]*np.clip(LB[w]/ref[p],0,2.2)[:,None])
        # the grey between the pieces must not bleed in
        return o
    def paint(o,fn):
        im=Image.fromarray(srgb(o).astype(np.uint8));lay=Image.new('RGBA',im.size,(0,0,0,0));fn(ImageDraw.Draw(lay));l=np.asarray(lay).astype(float);a=l[...,3:]/255.;sh=np.clip(LB/ref[1],0,1.35)[...,None];base=o*(1-a)+lin(l[...,:3])*sh*a;return Image.fromarray(srgb(base).astype(np.uint8))
    P=lambda x,y:(x*k,y*k)
    def off(d):
        for t,y,s in(('ANIMAL',1235,76),('CONTROL',1318,76)):d.text(P(982,y),t,font=font(int(s*k)),fill=(255,214,64,255),anchor='mm')
        d.rounded_rectangle([*P(840,1375),*P(1124,1392)],6,fill=(255,214,64,255))
        d.ellipse([*P(1748,150),*P(1806,208)],fill=(238,190,60,255));d.ellipse([*P(1760,162),*P(1794,196)],fill=(120,84,20,255));d.rounded_rectangle([*P(1530,160),*P(1618,190)],5,fill=(30,34,28,255));d.text(P(1574,175),'CITY A.C.',font=font(int(17*k)),fill=(255,230,140,255),anchor='mm')
        for x in(1408,): d.rectangle([*P(1408,515),*P(1925,600)],fill=(38,30,22,255));d.rectangle([*P(1636,528),*P(1690,586)],fill=(214,178,84,255))
        d.rectangle([*P(700,1512),*P(1262,1600)],fill=(38,30,22,255))
    def ven(d):
        d.polygon([P(1560,120),P(1770,120),P(1840,300),P(1880,600),P(1440,600),P(1480,300)],fill=(196,32,28,255))
        for i in range(-3,4):d.rectangle([*P(1660+i*62-12,122 if abs(i)<2 else 300),*P(1660+i*62+12,600)],fill=(250,246,236,255))
        d.line([P(1560,120),P(1600,20)],fill=(196,32,28,255),width=int(16*k));d.line([P(1770,120),P(1730,20)],fill=(196,32,28,255),width=int(16*k));d.rectangle([*P(1500,372),*P(1820,384)],fill=(120,16,14,255))
        d.rectangle([*P(690,1440),*P(1270,1462)],fill=(196,32,28,255))
    save(paint(recolor((96,108,66),(52,56,44)),off),'officer');save(paint(recolor((232,230,224),(44,46,52)),ven),'vendor')
