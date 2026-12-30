# worn leather work boot, sculpted as a distance field: toe cap, facings, tongue, heel counter, welt, stacked heel, creases (units cm, toe = +x)
import numpy as np, sys
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter, map_coordinates
OUT='/work/bl/fire/gen/'
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def ell(X,Y,Z,c,r): x,y,z=(X-c[0])/r[0],(Y-c[1])/r[1],(Z-c[2])/r[2]; k0=np.sqrt(x*x+y*y+z*z)+1e-6; k1=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2)+1e-6; return k0*(k0-1)/k1
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def noise(shape,h,scale,seed):
    r=np.random.default_rng(seed); n=[max(4,int(s*h/scale)+4) for s in shape]; g=r.normal(size=n)
    co=np.meshgrid(*[np.linspace(1,n[i]-2,shape[i]) for i in range(3)],indexing='ij'); return map_coordinates(g,co,order=2,mode='nearest').astype(np.float32)
def rise(x): return 2.7-1.5*ss(-1.5,7.5,x)+.9*ss(12.5,21,x)**1.4   # height of the foot bed: heel, ball, toe spring
def build(seed=1,h=.13,name='boot'):
    lo=np.array([-10.5,-6.8,-.4]); hi=np.array([22.5,6.8,20.4]); n=((hi-lo)/h).astype(int)
    ax=[lo[i]+h*np.arange(n[i]) for i in range(3)]; X,Y,Z0=np.meshgrid(*[a.astype(np.float32) for a in ax],indexing='ij'); sh=X.shape
    Z=Z0-rise(X); Yc=Y-.35*ss(2,16,X)*(1 if True else -1)
    N1=noise(sh,h,5.5,seed); N2=noise(sh,h,1.6,seed+9); N3=noise(sh,h,.55,seed+17)
    toe=ell(X,Yc,Z,(13.4,.15,2.5),(7.1,5.15,4.15)); ball=ell(X,Yc,Z,(8.0,0,2.6),(6.5,5.25,4.7)); vamp=ell(X,Yc,Z,(4.2,0,4.2),(7.0,4.4,5.9)); heel=ell(X,Yc,Z,(-3.6,0,3.8),(5.0,4.1,6.2))
    k=ss(3,15,Z); cx=-1.2-.5*k; rx=5.5+.65*k+.25*np.sin(Z*.9+1)*k; ry=4.15+.75*k; u=np.sqrt(((X-cx)/rx)**2+((Yc)/ry)**2); shaft=(u-1)*np.minimum(rx,ry)
    shaft=np.maximum(shaft,3.0-Z)
    d=smin(smin(toe,ball,2.2),smin(vamp,heel,2.5),2.4); d=smin(d,shaft,3.0)
    d+=.13*N1*ss(4,9,Z)+.05*N1
    # creases over the toes and around the ankle
    cm=ss(4.2,6.6,X)*(1-ss(10.6,12.2,X))*ss(2.2,4.5,Z); ph=X*2.35+.9*np.sin(Yc*.55+seed)+.8*N1+.35*Z; d+=cm*(.30*np.abs(np.sin(ph))**.55-.18)
    am=ss(6.0,8.0,Z)*(1-ss(11.5,14.0,Z)); ph2=Z*1.75+.55*np.cos(np.arctan2(Yc,X-cx)*2+seed)+1.0*N1; d+=am*(.34*np.abs(np.sin(ph2))**.65-.2)
    d+=.022*N2
    # panels: toe cap, heel counter, facings (each a second layer of leather)
    fc=X-(12.4-.055*Yc**2); cap=.16*ss(-.09,.09,fc); fh=-(X+1.6)+(7.6-Z)*.16-.35*np.maximum(0,Z-6.8)**1.7*.6; cnt=.14*ss(-.09,.09,fh)*(1-ss(7.6,7.9,Z+.12*(X+4)))
    # opening along the front
    s_front=ss(.5,2.0,X-cx); zz=np.clip((Z-7.0)/9.5,0,1); g=.55+1.55*zz**.8; vx=8.6-Z*.0
    front=(X>-.8+0*X); gap=np.abs(Yc)-g; gapz=6.7+0*X; infront=ss(-.05,.05,Z-6.4-.0*X)*(X>0)
    fdist=np.where((X>0)&(Z>5.0),np.sqrt(np.maximum(gap,0)**2+np.maximum(6.6-Z,0)**2),9); fac=.13*(1-ss(2.05,2.25,fdist))*(X>0)
    outer=d-np.maximum(np.maximum(cap,cnt),fac)
    inner=d+.42; top=Z-(16.6+.5*np.sin(X*.35+.5)-.10*(X-cx)); 
    shell=np.maximum(np.maximum(outer,-inner),top); shell=np.maximum(shell,-(Z+.0)+0)  # open at the bottom, closed by the insole
    hole=np.maximum(np.maximum(gap,6.6-Z),-(X-.2)); shell=np.maximum(shell,-hole)
    tw=3.1+.2*zz; tong=np.maximum(np.maximum(d+.62,-(d+.98)),np.maximum(np.maximum(np.abs(Yc)-tw,-(X-1.5)),np.maximum(5.0-Z,Z-(18.6+.35*N1)))); tong+=.05*N1
    up=np.minimum(shell,tong)+.012*N3
    ins=np.maximum(d+.1,np.abs(Z-.15)-.2); up=np.minimum(up,ins)
    # sole: footprint of the upper, a bit wider
    kz=int(round((3.2+0-lo[2])/h)); d2=np.min(np.where((Z>.3)&(Z<2.6),d,9),axis=2)
    d2=gaussian_filter(d2,2.0)[:,:,None]; xs=X
    welt=np.maximum(d2-.72+.03*N1,np.abs(Z+.10)-.26); sole=np.maximum(d2-.58+.04*N1,np.maximum(Z+.30,-(Z+1.05)))
    arch=ss(-1.2,-.4,X)
    heelb=np.maximum(np.maximum(d2-.50+.12*ss(0,2.6,2.6-Z0)*0+.05*N1,X-(-.6+.06*Yc**2*-1)),np.maximum(Z+.30,-(Z0-.02)))
    lay=.035*np.abs(np.sin(Z0*np.pi/.62)); heelb=heelb+lay-.02
    so=np.minimum(np.minimum(welt,sole),heelb); so+=.018*N2
    def mc(f):
        v,fa,nn,_=marching_cubes(np.pad(f,1,constant_values=5).astype(np.float32),0,spacing=(h,)*3); v=v-h+lo; return v,fa[:,::-1],nn
    vu,fu,nu=mc(up); vs,fs,ns=mc(so)
    def samp(f,p): return map_coordinates(f,((np.asarray(p)-lo)/h).T,order=1,mode='nearest')
    # points on the surface: march from outside along a direction
    def hit(p,dr,f=outer,L=9):
        p=np.asarray(p,float); dr=np.asarray(dr,float); dr/=np.linalg.norm(dr); t=np.linspace(0,L,900); q=p+t[:,None]*dr; v=samp(f,q); i=np.argmax(v<0); return q[i] if v[i]<0 else None
    ey=[]
    for i in range(6):
        t=i/5; z=7.35+8.4*t; zr=z
        for sg in (-1,1):
            g_=.55+1.55*np.clip((z-7)/9.5,0,1)**.8; y=sg*(g_+.75)+.35*ss(2,16,5.)
            q=hit([16,y,z+rise(4.)],[-1,0,-.12],outer,20); ey.append(q if q is not None else [0,0,0])
    gx=[ (up[2:,1:-1,1:-1]-up[:-2,1:-1,1:-1])/(2*h) ]
    def grad(p,f=outer):
        e=.25; p=np.asarray(p,float); g=np.array([samp(f,[p+np.eye(3)[i]*e])[0]-samp(f,[p-np.eye(3)[i]*e])[0] for i in range(3)]); return g/np.linalg.norm(g)
    ey=np.array(ey,float); en=np.array([grad(p) for p in ey])
    # seams for the stitches: iso-lines on the outer surface
    seams=[]
    def seam(fn,side=.22):
        r=[]
        for a in np.linspace(-1,1,260): r.append(fn(a))
        r=[p for p in r if p is not None]; r=np.array(r); 
        if len(r)<5: return
        sL=np.r_[0,np.cumsum(np.linalg.norm(np.diff(r,axis=0),axis=1))]; ok=np.r_[True,np.linalg.norm(np.diff(r,axis=0),axis=1)<1.0]
        m=int(sL[-1]/.34); q=np.stack([np.interp(np.linspace(0,sL[-1],m),sL,r[:,j]) for j in range(3)],1); T=np.gradient(q,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); seams.append(np.concatenate([q,T,np.array([grad(p) for p in q])],1))
    for off in (.30,.62):
        def cap_line(a,off=off):
            y=a*5.6; x=12.4-.055*(y-.35)**2+off; r=hit([x,y*1.0,14],[0,-y*.03,-1],outer,14); return r if r is not None and r[2]>2.0+rise(x) else None
        seam(cap_line)
    def fac_line(a,sg):
        z=7.0+9.2*(a+1)/2; g_=.55+1.55*np.clip((z-7)/9.5,0,1)**.8; y=sg*(g_+1.75)+.3; return hit([18,y,z+rise(4.)],[-1,0,-.10],outer,22)
    for sg in (-1,1): seam(lambda a,sg=sg:fac_line(a,sg))
    def top_line(a):
        th=a*2.6; c,s_=np.cos(th+np.pi),np.sin(th+np.pi); z=15.7+rise(-1.); return hit([cx_+c*11,s_*11,z],[-c,-s_,0],outer,11)
    cx_=-1.7; seam(top_line)
    # welt stitches all round
    a2=d2[:,:,0]-.66; import skimage.measure as M
    c=max(M.find_contours(a2,0),key=len)*h; c=c+lo[:2]; sL=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]; m=int(sL[-1]/.42); q=np.stack([np.interp(np.linspace(0,sL[-1],m),sL,c[:,j]) for j in range(2)],1); T=np.gradient(q,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)
    ins_=q-np.stack([T[:,1],-T[:,0]],1)*0; w=np.concatenate([np.c_[ins_,rise(ins_[:,0])+.17],np.c_[T,0*T[:,0]],np.tile([0,0,1.],(m,1))],1); seams.append(w)
    # tongue surface under the laces
    np.savez_compressed(OUT+name+'.npz',vu=vu.astype(np.float32),fu=fu,vs=vs.astype(np.float32),fs=fs,ey=ey,en=en,**{f'seam{i}':s for i,s in enumerate(seams)},nseam=len(seams))
    print(name,'upper',len(vu),len(fu),'sole',len(vs),len(fs),'eyelets',ey.round(1).tolist())
if __name__=='__main__':
    build(int(sys.argv[1]),float(sys.argv[2]),sys.argv[3])
