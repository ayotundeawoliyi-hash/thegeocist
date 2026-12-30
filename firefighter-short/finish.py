# finish.py: steadies the rendered frames in time, adds a little shutter blur, grades, enlarges. run: finish.py <framesdir> <outdir> <f0> <f1> [W] [raw]
import sys,os,cv2,numpy as np; sys.path.insert(0,'lib'); from post import grade,grain,sharp,ss,DAY,NIGHT
CUTS=[0,2.98,6.2,8.84,10.20,12.40,13.88,15.64,16.55,17.72,18.52,19.50,20.80,22.25,23.80,24.60,25.75,28.13,29.97,30.97,31.80,33.90,35.35,37.10,38.30,40.90,42.00,43.80,45.40,47.00,48.00,49.65,51.30,52.66,53.64,56.05,57.35,58.60,61.20,62.45,63.80,66.2]
CF=[int(np.ceil(c*30-1e-6)) for c in CUTS]
NIGHTS=[(31.80,38.30),(40.90,48.00),(49.65,61.20)]; HALLS=[(6.2,8.84),(10.2,13.88),(15.64,16.55),(38.30,40.90),(48.0,49.65)]
def look(t): return NIGHT if any(a<=t<b for a,b in NIGHTS) else ((HALL1 if t<30 else HALL) if any(a<=t<b for a,b in HALLS) else DAY)
HALL=dict(NIGHT); HALL1=dict(NIGHT,glow=.20)
def shot(f): k=max(i for i,c in enumerate(CF) if c<=f); return CF[k],CF[k+1]
_D=None
def flow(a,b):
    """where every point of a is found in b (half size, smooth)"""
    global _D
    if _D is None: _D=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); _D.setFinestScale(1)
    return _D.calc(a,b,None)
def steady(I,G,i,rad=2,sig=.026):
    """mean of the neighbours after following the movement; only where the picture really is the same"""
    c=I[i]; h,w=c.shape[:2]; y,x=np.mgrid[0:h,0:w].astype(np.float32); S=c.copy(); Wt=np.ones((h,w),np.float32); cb=cv2.GaussianBlur(c,(0,0),1.1)
    for d in range(-rad,rad+1):
        j=i+d
        if d==0 or j not in I: continue
        f=flow(G[i],G[j]); f=cv2.resize(f,(w,h),interpolation=cv2.INTER_LINEAR)*2; q=cv2.remap(I[j],x+f[...,0],y+f[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT); e=np.abs(cv2.GaussianBlur(q,(0,0),1.1)-cb).max(2); k=np.exp(-(e/sig)**2)*(.85 if abs(d)==1 else .5); S+=q*k[...,None]; Wt+=k
    return S/Wt[...,None]
def shutter(im,G,i,open_=.30):
    """soft blur along very fast movements only; everything else stays crisp. As many steps as the movement is long, so no lines appear"""
    h,w=im.shape[:2]; a=flow(G[i],G[i+1]) if i+1 in G else (-flow(G[i],G[i-1]) if i-1 in G else None)
    if a is None: return im
    f=cv2.resize(cv2.GaussianBlur(a,(0,0),2.0),(w,h),interpolation=cv2.INTER_LINEAR)*2; m=np.hypot(f[...,0],f[...,1]); f=f*open_
    if m.max()<16: return im
    n=int(np.clip(np.ceil(np.percentile(m,99.7)*open_/1.3),7,41))|1; y,x=np.mgrid[0:h,0:w].astype(np.float32); S=np.zeros_like(im)
    for u in np.linspace(-.5,.5,n).astype(np.float32): S+=cv2.remap(im,(x+f[...,0]*u).astype(np.float32),(y+f[...,1]*u).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    k=ss(16,34,m)[...,None]; return im*(1-k)+S/n*k
def gray(im): return cv2.resize((im@np.array([.114,.587,.299],np.float32)*255).astype(np.uint8),(im.shape[1]//2,im.shape[0]//2),interpolation=cv2.INTER_AREA)
def run(src,dst,f0,f1,W=1080,raw=False):
    os.makedirs(dst,exist_ok=True); I={};G={}
    def need(j,a,b):
        if a<=j<b and j not in I:
            p='%s/%05d.png'%(src,j)
            if os.path.exists(p): I[j]=cv2.imread(p).astype(np.float32)/255; G[j]=gray(I[j])
    for f in range(f0,f1):
        a,b=shot(f)
        for j in [k for k in I if k<f-3 or not a<=k<b]: I.pop(j); G.pop(j)
        for j in range(f-2,f+3): need(j,a,b)
        if f not in I: continue
        im=I[f] if raw else shutter(steady(I,G,f),G,f); t=f/30; im=grade(np.ascontiguousarray(im[:,:,::-1]),**look(t)); im=cv2.resize(im,(W,W*16//9),interpolation=cv2.INTER_LANCZOS4) if W!=im.shape[1] else im; im=np.clip(im,0,1); im=grain(sharp(im,.55,1.0*W/1080),.010,f); cv2.imwrite('%s/%05d.png'%(dst,f),(im[:,:,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,2])
if __name__=='__main__': run(sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]) if len(sys.argv)>5 else 1080,len(sys.argv)>6 and sys.argv[6]=='raw')
