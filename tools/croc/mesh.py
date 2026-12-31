"""Step 1: surface -> light mesh with texture coordinates, bones and weights. Writes work/mesh.npz"""
import sys,time;t0=time.time()
from skin import *
from skimage.measure import marching_cubes
import fast_simplification,xatlas
TRI=int(sys.argv[1]) if len(sys.argv)>1 else 56000
h=.0019;X=np.arange(-.300,.3001,h);Y=np.arange(-.014,.46,h);S=np.arange(-.02,3.012,h)
Vs=[];Fs=[];off=0;CH=130
@nb.njit(parallel=True)
def grad(V):
    N=np.empty_like(V);D=np.empty(len(V));e=.0005
    for i in nb.prange(len(V)):
        x,y,s=V[i];a=solid(x+e,y,s)-solid(x-e,y,s);b=solid(x,y+e,s)-solid(x,y-e,s);c=solid(x,y,s+e)-solid(x,y,s-e);l=np.sqrt(a*a+b*b+c*c)+1e-12;N[i]=(a/l,b/l,c/l);D[i]=solid(x,y,s)/(l/(2*e))
    return N,D
if __name__=='__main__':
    for i in range(0,len(S)-1,CH):
        q=S[i:i+CH+1]
        if len(q)<2:break
        f=field(X,Y,q,solid)
        if f.min()>0:continue
        v,F,_,_=marching_cubes(f,0.);Vs.append(np.c_[X[0]+v[:,2]*h,Y[0]+v[:,1]*h,S[0]+(v[:,0]+i)*h]);Fs.append(F+off);off+=len(v)
    V=np.concatenate(Vs);F=np.concatenate(Fs);k=np.round(V/1e-6).astype(np.int64);_,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);V=V[ix];F=inv.ravel()[F];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    g=coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),shape=(len(V),)*2);n,l=connected_components(g,False);c=np.bincount(l);F=F[l[F[:,0]]==c.argmax()];print('pieces',n,'triangles',len(F),round(time.time()-t0,1))
    # more triangles for the head and feet: enlarge them before the reduction
    ks=1+.75*(1-1/(1+np.exp(-(SS-.50)/.03)));sm=np.cumsum(ks)*DS;sm-=np.interp(0,SS,sm);K=np.interp(V[:,2],SS,ks);W=np.c_[V[:,0]*K,(V[:,1]-.3)*K,np.interp(V[:,2],SS,sm)]
    used=np.unique(F);re=np.zeros(len(V),int);re[used]=np.arange(len(used));W=W[used];F=re[F]
    P,F=fast_simplification.simplify(W.astype(np.float32),F.astype(np.int32),target_count=TRI,agg=4.);P=P.astype(float);s=np.interp(P[:,2],sm,SS);K=np.interp(s,SS,ks);V=np.c_[P[:,0]/K,P[:,1]/K+.3,s]
    for _ in range(2):N,D=grad(V);V-=N*np.clip(D,-.0015,.0015)[:,None]*.8
    N,D=grad(V)
    F=F[:,::-1].copy()                                                       # s runs backwards in the game
    a=V[F];fn=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0])*[1,1,1];print('mesh',len(V),len(F),round(time.time()-t0,1))
    hd=(a[:,:,2].mean(1)<.555);ft=(a[:,:,1].mean(1)<.055)
    A=xatlas.Atlas();parts_=[]
    for m,z in((hd,1.75),(~hd&~ft,1.),(~hd&ft,1.25)):
        u=np.unique(F[m]);r=np.zeros(len(V),int);r[u]=np.arange(len(u));Q=V[u]*[1,1,-1]*z;A.add_mesh(Q.astype(np.float32),r[F[m]].astype(np.uint32),(N[u]*[1,1,-1]).astype(np.float32));parts_.append(u)
    co=xatlas.ChartOptions();co.max_iterations=2;co.normal_deviation_weight=1.5;co.max_cost=3.;po=xatlas.PackOptions();po.resolution=2048;po.padding=4;po.bilinear=True;po.rotate_charts=True
    A.generate(co,po);print('atlas',A.width,A.height,A.chart_count,A.utilization,round(time.time()-t0,1))
    VV=[];NN=[];UV=[];FF=[];o=0
    for i,u in enumerate(parts_):
        vm,ii,uv=A[i];VV.append(V[u[vm]]);NN.append(N[u[vm]]);UV.append(uv);FF.append(ii.astype(int)+o);o+=len(vm)
    V,N,UV,F=map(np.concatenate,(VV,NN,UV,FF));print('final',len(V),len(F),round(time.time()-t0,1))
    import os;os.makedirs(sys.argv[2],exist_ok=True);np.savez(sys.argv[2]+'/mesh.npz',V=V,N=N,UV=UV,F=F,wh=[A.width,A.height])
