# leather smoke helmet sculpted as a distance field (cm, armature space of the firefighter)
import numpy as np,sys; sys.path.insert(0,'lib'); from boot import smin,ell,ss,noise,OUT
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates
def build(h=.22):
    lo=np.array([-17.,-18.,56.]); hi=np.array([22.,18.,99.]); n=((hi-lo)/h).astype(int); ax=[(lo[i]+h*np.arange(n[i])).astype(np.float32) for i in range(3)]; X,Y,Z=np.meshgrid(*ax,indexing='ij'); sh=X.shape
    N1=noise(sh,h,7,3); N2=noise(sh,h,2.0,8); N3=noise(sh,h,.7,9)
    dome=ell(X,Y,Z,(1.6,0,81.),(14.3,12.7,14.6)); u=np.sqrt(((X-1.4)/12.9)**2+(Y/12.0)**2); drum=np.maximum((u-1)*12.,np.maximum(60.2-Z,Z-82)); d=smin(dome,drum,5.)
    cz=78.4-.10*(X-10); r=np.sqrt(Y**2+(Z-cz)**2); face=np.maximum(r-9.5,np.maximum(6-X,X-17.0)); d=smin(d,face,2.6)
    r2=np.sqrt((X-2.6)**2+(Z-80.5)**2); side=np.maximum(r2-5.0,np.abs(Y)-13.5); d=smin(d,side,1.6)
    rim=np.maximum((u-1.035)*12.,np.abs(Z-61.4)-1.5)-.25; d=smin(d,rim,.8)
    d+=.10*N1+.03*N2
    # raised seams: centre ridge and a crossing strap
    rid=np.where(X<14,.55*(1-ss(.75,1.05,np.abs(Y)))*(Z>66),0); xs=np.abs(X-(-3.0+.0*Z)); st=.30*(1-ss(1.5,1.7,xs))*(Z>84); bk=.30*(1-ss(1.3,1.5,np.abs(Z-70.5-.12*X)))*(X<4)*(np.abs(Y)<20); out=d-np.maximum(np.maximum(rid,st),bk)
    # soft folds in the lower drum
    out+=.16*np.abs(np.sin(Z*1.25+.9*np.sin(np.arctan2(Y,X)*3)+N1))**.7*(1-ss(66,71,Z))*(Z>63)
    sh_=np.maximum(out,-(d+.55)); sh_=np.maximum(sh_,-np.maximum(r-7.2,5-X)); sh_=np.maximum(sh_,-np.maximum(r2-3.5,5-np.abs(Y))); sh_+=.012*N3
    v,f,_,_=marching_cubes(np.pad(sh_,1,constant_values=5).astype(np.float32),0,spacing=(h,)*3); v=v-h+lo; f=f[:,::-1]
    def samp(p): return map_coordinates(out,((np.asarray(p)-lo)/h).T,order=1,mode='nearest')
    def hit(p,dr,L=30): p=np.asarray(p,float);dr=np.asarray(dr,float);dr/=np.linalg.norm(dr);t=np.linspace(0,L,1500);q=p+t[:,None]*dr;w=samp(q);i=np.argmax(w<0);return q[i] if w[i]<0 else None
    def grad(p): e=.3;p=np.asarray(p,float);g=np.array([samp([p+np.eye(3)[i]*e])[0]-samp([p-np.eye(3)[i]*e])[0] for i in range(3)]);return g/np.linalg.norm(g)
    rv=[];st=[]
    for a in np.linspace(-.35,1.12,16)*np.pi*.75:   # rivets along the ridge
        for y in (-1.45,1.45): q=hit([1.6+30*np.sin(-a+.6),y,80+30*np.cos(-a+.6)],[-np.sin(-a+.6),0,-np.cos(-a+.6)]); rv.append(q) if q is not None and q[0]<13.5 and q[2]>66 else None
    for a in np.linspace(-1.25,1.25,15):
        for x in (-5.1,-.9): q=hit([x,30*np.sin(a),82+30*np.cos(a)],[0,-np.sin(a),-np.cos(a)]); rv.append(q) if q is not None and q[2]>85 and abs(q[1])>1.8 else None
    for a in np.linspace(.62,2*np.pi-.62,30): q=hit([1.4+30*np.cos(a),30*np.sin(a),61.4],[-np.cos(a),-np.sin(a),0]); rv.append(q) if q is not None else None
    rv=np.array(rv); rn=np.array([grad(p) for p in rv]); hs=hit([-30,0,70.4],[1,0,0]); print('verts',len(v),'rivets',len(rv),'hose at',hs)
    np.savez_compressed(OUT+'smoke_helmet.npz',v=v.astype(np.float32),f=f,rv=rv,rn=rn,hs=hs)
if __name__=='__main__': build()
