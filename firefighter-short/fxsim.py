# 2D fluid simulation for flames, smoke and dust. writes fx/<name>/%04d.png  (R = burn 0..1, G = smoke density, B = smoke shading)
import numpy as np, cv2, sys, os, time
from scipy.fft import dctn, idctn, dct, idct, rfft2, irfft2
cv2.setNumThreads(1); f32=np.float32
class Sim:
    def __init__(s,W,H,seed=0,perx=False):
        s.W,s.H=W,H; s.r=np.random.default_rng(seed); s.u=np.zeros((H,W),f32); s.v=np.zeros((H,W),f32); s.Y=np.zeros((H,W),f32); s.S=np.zeros((H,W),f32); s.X,s.Z=np.meshgrid(np.arange(W,dtype=f32),np.arange(H,dtype=f32)); s.per=perx; s.b=cv2.BORDER_WRAP
        kx=(2*np.pi*np.arange(W)/W) if perx else (np.pi*np.arange(W)/W); ky=np.pi*np.arange(H)/H
        if perx: s.den=(2*np.cos(2*np.pi*np.arange(W//2+1)/W)-2)[None]+(2*np.cos(ky)-2)[:,None]
        else: s.den=(2*np.cos(kx)-2)[None]+(2*np.cos(ky)-2)[:,None]
        s.den[0,0]=1; s.noi=[s.r.normal(size=(9,9)).astype(f32) for _ in range(400)]
    def smp(s,q,mx,my,cub=False): return cv2.remap(q,mx,my,cv2.INTER_CUBIC if cub else cv2.INTER_LINEAR,borderMode=s.b,borderValue=0)
    def adv(s,q,dt,mc=True):
        bx,by=s.X-dt*s.u,s.Z-dt*s.v; q1=s.smp(q,bx,by)
        if not mc: return q1
        q0=s.smp(q1,s.X+dt*s.u,s.Z+dt*s.v); e=q1+.5*(q-q0); k=np.ones((3,3),np.uint8); lo=s.smp(cv2.erode(q,k),bx,by); hi=s.smp(cv2.dilate(q,k),bx,by); return np.clip(e,lo,hi)
    def project(s):
        '''open air: periodic solve, the plume leaves through a fading top'''
        if not hasattr(s,'KX'): s.KX=np.fft.rfftfreq(s.W)*2*np.pi; s.KY=np.fft.fftfreq(s.H)*2*np.pi; s.KX=s.KX[None].astype(f32); s.KY=s.KY[:,None].astype(f32); s.K2=s.KX**2+s.KY**2; s.K2[0,0]=1; s.top=np.clip((s.H-1-s.Z)/(s.H*.10),0,1)**.5
        U=rfft2(s.u,workers=1); V=rfft2(s.v,workers=1); d=(s.KX*U+s.KY*V)/s.K2; d[0,0]=0; U-=s.KX*d; V-=s.KY*d; s.u=irfft2(U,s=(s.H,s.W),workers=1).astype(f32); s.v=irfft2(V,s=(s.H,s.W),workers=1).astype(f32)
    def vort(s,eps,dt):
        gx=lambda q:(np.roll(q,-1,1)-np.roll(q,1,1))*.5; gy=lambda q:np.gradient(q,axis=0); w=gx(s.v)-gy(s.u); a=cv2.GaussianBlur(np.abs(w),(0,0),1.2); nx,ny=gx(a),gy(a); m=np.sqrt(nx*nx+ny*ny)+1e-4; s.u+=dt*eps*(ny/m*w); s.v-=dt*eps*(nx/m*w)
    def noise(s,k,n=6,amp=1): return cv2.resize(s.noi[k%400][:n,:n+(0 if not s.per else 0)],(s.W,s.H),interpolation=cv2.INTER_CUBIC)*amp
    def swirl(s,t,amp,n=6):
        k=int(t); f=t-k; q=s.noise(k,n)*(1-f)+s.noise(k+1,n)*f; s.u+=amp*np.gradient(q,axis=0)*s.H/n; s.v-=amp*np.gradient(q,axis=1)*s.W/n
def light(S,k=.05,ang=35):
    '''how much sky/sun light reaches each part of the smoke (from the upper left)'''
    H,W=S.shape; D=int(np.hypot(H,W))+4; M=cv2.getRotationMatrix2D((W/2,H/2),ang,1); M[0,2]+=(D-W)/2; M[1,2]+=(D-H)/2; R=cv2.warpAffine(S,M,(D,D)); C=np.cumsum(R,0); C=cv2.GaussianBlur(C,(0,0),2); L=np.exp(-k*C); return cv2.warpAffine(L,M,(W,H),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderValue=1)
def save(name,fr,loop=0):
    d='fx/'+name; os.makedirs(d,exist_ok=True); n=len(fr)
    if loop:
        for i in range(loop): w=(i+.5)/loop; w=w*w*(3-2*w); fr[i]=fr[i]*w+fr[n-loop+i]*(1-w)
        fr=fr[:n-loop]
    for i,a in enumerate(fr): cv2.imwrite(f'{d}/{i+1:04d}.png',(np.clip(a,0,1)*255+.5).astype(np.uint8)[::-1,:,::-1],[cv2.IMWRITE_PNG_COMPRESSION,3])
    print(name,len(fr),fr[0].shape,flush=True)
def edge(s): s.Y*=s.top; s.S*=s.top; s.Y[:2]=0; s.S[:2]=0; s.u[:4]*=.6; s.u[-8:]*=.8
def flame(name,W=320,H=640,frames=120,seed=1,width=.42,life=.95,buoy=1500,up=420,per=False,sub=5,warm=45,loop=20,vor=5,soot=.5,co=170,sw=.55,puls=.30,hb=.020):
    s=Sim(W,H,seed,per); fr=[]; dt=1/30/sub; t=0; xx=(s.X[0]/W-.5)*2; r=s.r; ph=r.uniform(0,6.28,(9,)); s.v+=co
    for i in range(frames+loop+warm):
        acc=0
        for _ in range(sub):
            t+=dt; e=np.zeros(W,f32)
            for k in range(9): w=(round(1+k*1.4) if per else 1.3+k*1.7); e+=np.sin(xx*w*np.pi+ph[k]+t*(2.2+k*1.9)*(1 if k%2 else -1))/(1+k*.30)
            env=np.ones(W,f32) if per else np.clip((width*(1+.12*np.sin(t*5.3)+.08*np.sin(t*9.1+1))-np.abs(xx))/.16,0,1); a=np.clip(.52+puls*e,0,1)*env; h=H*.028; src=a[None]*np.exp(-((s.Z-h)/(H*hb))**2); s.Y=np.maximum(s.Y,np.clip(src*1.2,0,1)); s.v+=dt*(buoy*np.clip(s.Y,0,1)**.7+up*src*3); s.swirl(t*3.0,dt*sw,6); s.vort(vor,dt)
            s.u=s.adv(s.u,dt); s.v=s.adv(s.v,dt); s.project(); s.u*=1-1.2*dt; s.v=(s.v-co)*(1-1.0*dt)+co; s.S=s.adv(s.S,dt); s.Y=np.maximum(0,s.adv(s.Y,dt)-dt/life*(.60+.8*s.Z/H)); s.S+=np.clip(.35-np.abs(s.Y-.12)*4,0,1)*dt*3.0*soot; s.S*=1-.5*dt; edge(s); acc=acc+s.Y*(1. if _>=sub-3 else 0)
        if i>=warm: fr.append(np.stack([acc/3,np.clip(s.S*.8,0,1),light(s.S,.05)],-1))
    save(name,fr,loop)
def smoke(name,W=384,H=768,frames=150,seed=2,width=.30,buoy=420,up=300,per=False,sub=2,warm=110,loop=36,vor=5,dens=1.0,fade=.16,cool=.55,k=.055,co=120,sw=.5):
    s=Sim(W,H,seed,per); fr=[]; dt=1/30/sub; t=0; xx=(s.X[0]/W-.5)*2; ph=s.r.uniform(0,6.28,6); T=np.zeros((H,W),f32); s.v+=co
    for i in range(frames+loop+warm):
        for _ in range(sub):
            t+=dt; e=sum(np.sin(xx*((round(2+q*2.3)) if per else (2+q*2.3))*np.pi+ph[q]+t*(1.4+q*1.1)*(-1)**q)/(1+q*.5) for q in range(6)).astype(f32); env=np.ones(W,f32) if per else np.clip((width-np.abs(xx))/.12,0,1); a=np.clip(.62+.38*e,0,1)*env; h=int(H*.03); src=a[None]*np.exp(-((s.Z-h)/(h*.8))**2); s.S=np.maximum(s.S,src*dens); T=np.maximum(T,src); s.v+=dt*(buoy*T+up*src); s.swirl(t*1.3,dt*sw,6); s.vort(vor,dt); s.u=s.adv(s.u,dt); s.v=s.adv(s.v,dt); s.project(); s.u*=1-.6*dt; s.v=(s.v-co)*(1-.5*dt)+co; s.S=s.adv(s.S,dt)*(1-fade*dt); T=s.adv(T,dt)*(1-cool*dt)*s.top; edge(s)
        if i>=warm: fr.append(np.stack([np.clip(T,0,1),np.clip(s.S,0,1),light(s.S,k)],-1))
    save(name,fr,loop)
def burst(name,W=640,H=640,frames=84,seed=5,sub=4):
    '''dust and hot smoke thrown up when the roof lands'''
    s=Sim(W,H,seed); fr=[]; dt=1/30/sub; x=(s.X/W-.5)*2; T=np.zeros((H,W),f32); t=0; z=s.Z/H
    for i in range(frames):
        for _ in range(sub):
            t+=dt; p=np.exp(-(t/.55)**4); e=.80+.30*np.sin(x*8+1+t*6)*np.sin(x*21+t*11)+.25*np.sin(x*37-t*9); src=(np.clip((.50-np.abs(x))/.15,0,1))*np.exp(-((z-.04)/.06)**2)*np.clip(e,0,1)*np.clip(t*20,0,1)*p; s.S=np.maximum(s.S,np.clip(src*1.6,0,1)); T=np.maximum(T,np.clip(src*1.3,0,1)); s.v+=dt*src*11500; s.u+=dt*src*x*9000; s.v+=dt*(330*T+90*s.S); s.swirl(t*2.6,dt*2.6*(1+2*p),8); s.vort(6,dt); s.u=s.adv(s.u,dt); s.v=s.adv(s.v,dt); s.project(); s.u*=1-1.5*dt; s.v*=1-1.3*dt; s.S=s.adv(s.S,dt)*(1-.10*dt); T=s.adv(T,dt)*(1-1.0*dt)*s.top; edge(s)
        fr.append(np.stack([np.clip(T,0,1),np.clip(s.S,0,1),light(s.S,.022)],-1))
    save(name,fr)
J={'flameA':lambda:flame('flameA'),'flameB':lambda:flame('flameB',W=640,H=384,seed=4,per=True,life=.72,buoy=1050,up=300,vor=5,co=110,puls=.42,hb=.03),'flameC':lambda:flame('flameC',W=384,H=640,seed=9,width=.55,life=.80,buoy=1350,up=380,puls=.42,sw=.75),'smokeA':lambda:smoke('smokeA'),'smokeB':lambda:smoke('smokeB',W=512,H=512,seed=6,per=True,buoy=60,up=30,width=2,dens=.8,fade=.05,cool=.3,vor=4,k=.012,frames=180,loop=40,warm=150,co=34,sw=.8),'burst':burst and (lambda:burst('burst'))}
if __name__=='__main__': t=time.time(); J[sys.argv[1]](); print(sys.argv[1],round(time.time()-t,1),'s')
