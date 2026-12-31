"""Step 2: textures. Every texel finds its place on the exact surface and asks the skin for height, colour and roughness.
usage: bake.py WORK SIZE   (writes WORK/col.png nor.png orm.png)"""
import sys,time;t0=time.time()
from skin import *
from PIL import Image
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
from scipy.ndimage import distance_transform_edt
W_,SZ=sys.argv[1],int(sys.argv[2])
d=np.load(W_+'/mesh.npz');V,N,UV,F=d['V'],d['N'],d['UV'].astype(float),d['F']
G=V*[1,1,-1];NG=N*[1,1,-1]                                   # game space (forward = +z)
# soft darkening where parts face each other, 64 directions per corner
m=trimesh.Trimesh(G,F,process=False);I=RayMeshIntersector(m);u,ix,inv=np.unique(np.round(G,6),axis=0,return_index=True,return_inverse=True);rg=np.random.default_rng(3);R=72
o=np.repeat(G[ix]+NG[ix]*.0025,R,0);nn=np.repeat(NG[ix],R,0);q=rg.normal(size=o.shape);q/=np.linalg.norm(q,axis=1)[:,None];dd=nn+q*.999;dd/=np.linalg.norm(dd,axis=1)[:,None]
tr,ry,loc=I.intersects_id(o,dd,multiple_hits=False,return_locations=True);ds=np.linalg.norm(loc-o[ry],axis=1);oc=np.zeros(len(o));oc[ry]=np.clip(1-ds/.16,0,1)**.7;AO=1-oc.reshape(-1,R).mean(1)
AO=AO[inv.ravel()];print('ao',round(time.time()-t0,1))
@nb.njit(parallel=True)
def raster(P,F,sz): # which triangle covers which texel, a little wider than the triangle
    T=np.full((sz,sz),-1,np.int32);A=np.zeros((sz,sz,2),np.float32)
    for g in nb.prange(8):
        for f in range(g*len(F)//8,(g+1)*len(F)//8):
            a,b,c=P[F[f,0]],P[F[f,1]],P[F[f,2]];D=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
            if abs(D)<1e-9:continue
            for j in range(max(int(min(a[1],b[1],c[1])-1.5),0),min(int(max(a[1],b[1],c[1])+2),sz)):
                for i in range(max(int(min(a[0],b[0],c[0])-1.5),0),min(int(max(a[0],b[0],c[0])+2),sz)):
                    x,y=i+.5-a[0],j+.5-a[1];u=(x*(c[1]-a[1])-y*(c[0]-a[0]))/D;v=(y*(b[0]-a[0])-x*(b[1]-a[1]))/D
                    if u>=-1e-6 and v>=-1e-6 and u+v<=1+1e-6:T[j,i]=f;A[j,i]=(u,v)
    return T,A
@nb.njit(parallel=True,fastmath=True)
def bake(T,A,V,N,UV,F,AO,R0,R1):
    n=T.shape[0];C=np.zeros((R1-R0,n,3),np.uint8);M=np.zeros((R1-R0,n,3),np.uint8);O=np.zeros((R1-R0,n,3),np.uint8)
    for j in nb.prange(R0,R1):
        for i in range(n):
            f=T[j,i]
            if f<0:continue
            u,v=A[j,i];w=1-u-v;a,b,c=F[f];p=V[a]*w+V[b]*u+V[c]*v;q=N[a]*w+N[b]*u+N[c]*v;q/=np.sqrt((q*q).sum())+1e-12;x,y,s=p
            e=.0005
            for _ in range(2):
                D=solid(x,y,s);gx=(solid(x+e,y,s)-D)/e;gy=(solid(x,y+e,s)-D)/e;gs=(solid(x,y,s+e)-D)/e;l=gx*gx+gy*gy+gs*gs+1e-6;k=max(min(D/l,.0025),-.0025);x-=gx*k;y-=gy*k;s-=gs*k
            gx=solid(x+e,y,s)-solid(x-e,y,s);gy=solid(x,y+e,s)-solid(x,y-e,s);gs=solid(x,y,s+e)-solid(x,y,s-e);l=np.sqrt(gx*gx+gy*gy+gs*gs)+1e-12;gx/=l;gy/=l;gs/=l
            h,r,g,bb,ro=skin(x,y,s,gx,gy,gs);e2=.00028
            hx=skin(x+e2,y,s,gx,gy,gs)[0]-h;hy=skin(x,y+e2,s,gx,gy,gs)[0]-h;hs=skin(x,y,s+e2,gx,gy,gs)[0]-h;hx/=e2;hy/=e2;hs/=e2
            l=np.sqrt(hx*hx+hy*hy+hs*hs);
            if l>1.6:hx*=1.6/l;hy*=1.6/l;hs*=1.6/l
            dn=hx*gx+hy*gy+hs*gs;nx,ny,ns=gx-(hx-dn*gx),gy-(hy-dn*gy),gs-(hs-dn*gs);nz=-ns
            # the frame three.js builds from screen derivatives
            e0=(V[b]-V[a])*np.array([1.,1.,-1.]);e1=(V[c]-V[a])*np.array([1.,1.,-1.]);s0=UV[b]-UV[a];s1=UV[c]-UV[a];Q=q*np.array([1.,1.,-1.])
            p1=np.cross(e1,Q);p0=np.cross(Q,e0);Tt=p1*s0[0]+p0*s1[0];Bt=p1*s0[1]+p0*s1[1];dt=np.sqrt(max((Tt*Tt).sum(),(Bt*Bt).sum()))+1e-20;Tt/=dt;Bt/=dt
            Z=np.array([nx,ny,nz]);bc=np.cross(Bt,Q);ca=np.cross(Q,Tt);ab=np.cross(Tt,Bt);D=(Tt*bc).sum()
            if abs(D)<1e-4:mx,my,mz=0.,0.,1.
            else:mx,my,mz=(Z*bc).sum()/D,(Z*ca).sum()/D,(Z*ab).sum()/D
            l=np.sqrt(mx*mx+my*my+mz*mz)+1e-12;mx/=l;my/=l;mz=max(mz/l,.12);jj=j-R0
            M[jj,i,0]=int(min(max(mx*127.5+128,0.),255.));M[jj,i,1]=int(min(max(my*127.5+128,0.),255.));M[jj,i,2]=int(min(max(mz*127.5+128,0.),255.))
            C[jj,i,0]=int(r*255);C[jj,i,1]=int(g*255);C[jj,i,2]=int(bb*255);ao=AO[a]*w+AO[b]*u+AO[c]*v
            O[jj,i,0]=int(min(max(ao,0.),1.)*255);O[jj,i,1]=int(ro*255)
    return C,M,O
P=UV*SZ;T,A=raster(P,F,SZ);print('raster',(T>=0).mean().round(3),round(time.time()-t0,1))
C,M,O=bake(T,A,V,N,UV,F,AO,0,SZ);print('bake',round(time.time()-t0,1))
bad=T<0;_,(jj,ii)=distance_transform_edt(bad,return_indices=True)
for nme,Q in(('col',C),('nor',M),('orm',O)):Image.fromarray(Q[jj,ii][::1]).save(f'{W_}/{nme}.png',compress_level=1)
np.save(W_+'/ao.npy',AO);print('saved',round(time.time()-t0,1))
