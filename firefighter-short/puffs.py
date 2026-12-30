# billowing smoke and dust made of many lit, eroding puffs. writes fx/<name>/%04d.png (R = heat, G = density, B = light) like fxsim
import numpy as np, cv2, os, sys, time
cv2.setNumThreads(1); f32=np.float32
def spec(n,seed,b=1.7,lo=2):
    r=np.random.default_rng(seed); k=np.hypot(*np.meshgrid(np.fft.fftfreq(n)*n,np.fft.fftfreq(n)*n)); a=np.where(k>=lo,1/np.maximum(k,1)**b,0); q=np.fft.ifft2(a*np.exp(2j*np.pi*r.random((n,n)))).real; return (q/q.std()).astype(f32)
def tex(k,n=192):
    """height, normals and density of one puff"""
    y,x=np.mgrid[0:n,0:n].astype(f32); x=(x/(n-1)*2-1)*1.0; y=(y/(n-1)*2-1); w1,w2=spec(n,k*7+1,2.0),spec(n,k*7+2,2.0); xx=x+.075*w1; yy=y+.075*w2; r=np.hypot(xx,yy)/.86; h=np.sqrt(np.clip(1-r*r,0,1)); b=0
    for o,(lo,am) in enumerate(((2,1.0),(4,.50),(9,.17),(20,.05))): b=b+am*(1-np.abs(spec(n,k*7+3+o,1.9,lo))*.9)
    b=(b-b.min())/(b.max()-b.min()); H=cv2.GaussianBlur(h*.95+.30*b*np.clip(h*1.6,0,1),(0,0),6.5); gx=cv2.Sobel(H,cv2.CV_32F,1,0,ksize=3)/8*n*.5; gy=cv2.Sobel(H,cv2.CV_32F,0,1,ksize=3)/8*n*.5; m=np.sqrt(gx*gx+gy*gy+.55); return dict(d=(h*(.35+.95*b)).astype(f32),nx=(-gx/m).astype(f32),ny=(gy/m).astype(f32),nz=(.742/m).astype(f32))   # ny: up is positive
def draw(P,W,H,T,L,amb=.22):
    """P rows: x,y(up),radius,angle,alpha,erosion,shade,heat,tex (back to front)"""
    A=np.zeros((H,W),f32); C=np.zeros((H,W),f32); Q=np.zeros((H,W),f32)
    for x,y,r,an,al,er,sh,ht,k in P:
        if al<.01: continue
        q=T[int(k)]; n=q['d'].shape[0]; x0,x1=int(max(0,x-r)),int(min(W,x+r+1)); y0,y1=int(max(0,y-r)),int(min(H,y+r+1))
        if x1-x0<3 or y1-y0<3: continue
        c,s=np.cos(an),np.sin(an); f=n/(2*r); M=np.array([[c*f,s*f,n/2-f*(c*(x-x0)+s*(y-y0))],[-s*f,c*f,n/2-f*(-s*(x-x0)+c*(y-y0))]],f32); lx,ly,lz=L; l_=(c*lx+s*ly,-s*lx+c*ly)   # y grows upwards in this picture
        lit=np.clip(amb+(1-amb)*(q['nx']*l_[0]-q['ny']*l_[1]*-1*-1+q['nz']*lz),0,1.2) if False else np.clip(amb+(1-amb)*(q['nx']*l_[0]+(-q['ny'])*l_[1]+q['nz']*lz),.02,1.2)
        fl=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP; sz=(x1-x0,y1-y0); d=cv2.warpAffine(q['d'],M,sz,flags=fl,borderValue=0); g=cv2.warpAffine(lit,M,sz,flags=fl,borderValue=0); a=np.clip((d-er)/(.80),0,1); a=a*a*(3-2*a)*al; S=np.s_[y0:y1,x0:x1]; A[S]=A[S]*(1-a)+a; C[S]=C[S]*(1-a)+g*sh*a; Q[S]=Q[S]*(1-a)+ht*a
    return np.stack([Q,A,C/np.maximum(A,1e-3)],-1)
def out(name,i,a): d='fx/'+name; os.makedirs(d,exist_ok=True); cv2.imwrite(f'{d}/{i+1:04d}.png',(np.clip(a,0,1)*255+.5).astype(np.uint8)[::-1,:,::-1],[cv2.IMWRITE_PNG_COMPRESSION,3])
def dust(name='dustA',W=640,H=640,N=84,n=340,seed=3,wid=.27,L=(.25,-.35,.60)):
    T=[tex(k+20) for k in range(10)]; r=np.random.default_rng(seed); x0=r.uniform(-wid,wid,n); t0=np.sort(r.uniform(0,.42,n))**1.0; sp=r.random(n); vx=x0*r.uniform(.2,1.15,n)+r.normal(0,.045,n); vy=np.where(sp<.45,r.uniform(.05,.35,n),r.uniform(.4,1.55,n)*(1-np.abs(x0/wid)**2*.55)); r0=r.uniform(.035,.070,n); gr=r.uniform(.06,.125,n); an=r.uniform(0,6.28,n); w=r.uniform(-.7,.7,n); lf=r.uniform(1.5,3.0,n); al=r.uniform(.45,.95,n); z=r.random(n); k=r.integers(0,10,n); od=np.argsort(z); drag=r.uniform(1.5,2.6,n); ph=r.uniform(0,6.28,(n,2))
    for i in range(N):
        t=i/30; P=[]
        for j in od:
            u=t-t0[j]
            if u<=0: continue
            q=(1-np.exp(-drag[j]*u))/drag[j]; x=x0[j]+vx[j]*q+.012*np.sin(u*2.1+ph[j,0])*u; y=.015+vy[j]*q*.98+.030*u+.014*np.sin(u*1.7+ph[j,1])*u; R=r0[j]+gr[j]*(1-np.exp(-1.5*u)); e=.02+.40*(u/lf[j])**1.3; a=al[j]*.80*min(1,u*14)*np.exp(-u/lf[j]*.9)*np.clip(1.15-u/lf[j]*.62,0,1); sh=(.55+.45*z[j])*(.80+.55*np.clip(abs(x)*2.2+y*.5-.35,-.35,.45)); P.append((W*(.5+x),H*y,W*R,an[j]+w[j]*u*np.exp(-u*.4),a,e,sh,np.exp(-u*2.2)*np.clip(1-y*1.6,0,1),k[j]))
        out(name,i,draw(P,W,H,T,L))
def plume(name='plumeA',W=384,H=768,N=150,n=330,seed=7,wid=.13,rise=3.1,L=(-.50,.55,.55),sway=.05,open_=.17,rad=(.075,.15),gust=.0):
    """endless rising smoke; the last picture leads into the first"""
    T=[tex(k+60) for k in range(12)]; r=np.random.default_rng(seed); tb=np.sort(r.uniform(0,N/30,n)); x0=r.normal(0,wid*.55,n).clip(-wid,wid); vx=r.normal(0,open_*.5,n); sp=r.uniform(.82,1.2,n); r0=r.uniform(.6,1.2,n)*rad[0]; gr=r.uniform(.6,1.3,n)*rad[1]; an=r.uniform(0,6.28,n); w=r.uniform(-.6,.6,n)+np.sign(x0)*-.35; al=r.uniform(.55,1.0,n); z=r.random(n); k=r.integers(0,12,n); od=np.argsort(z); ph=r.uniform(0,6.28,(n,2)); D=N/30; lf=np.minimum(rise*r.uniform(.9,1.25,n),D-.12); asp=H/W
    for i in range(N):
        t=i/30; P=[]
        for j in od:
            u=(t-tb[j])%D
            if u>lf[j]: continue
            q=u/lf[j]; y=(.0+1.02*(u/rise)**.88*sp[j]); s=2*np.pi*tb[j]/D; x=x0[j]+vx[j]*q+sway*(q**1.2)*(np.sin(s*2+q*3.0)+.6*np.sin(s*3+1+q*4.4))+.012*np.sin(q*7+ph[j,0]); R=r0[j]+gr[j]*q**.8; e=.02+.40*q**1.5; a=al[j]*.72*min(1,u*7)*np.clip((1-q)/.55,0,1)**.9*(1-.40*q); of=(vx[j]*q+x0[j])/(wid+open_*q); sh=(.55+.45*z[j])*(.86+.42*np.clip(of*np.sign(L[0]),-1,1)*.8); P.append((W*(.5+x),H*y,W*R,an[j]+w[j]*u,a,e,sh,np.exp(-q*6),k[j]))
        out(name,i,draw(P,W,H,T,L))
def puffs(name='puffA',**k): dust(name,**k)
J={'dustA':lambda:dust(),'plumeA':lambda:plume(),'plumeB':lambda:plume('plumeB',seed=21,wid=.16,rise=3.6,open_=.22,sway=.07,L=(.45,.55,.60))}
if __name__=='__main__':
    t=time.time(); [J[k]() for k in sys.argv[1:]]; print(sys.argv[1:],round(time.time()-t,1),'s')
