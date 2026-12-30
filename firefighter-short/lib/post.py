# look of the finished picture: glow, colour, fine grain
import numpy as np, cv2
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def grade(im,sat=1.10,warm=.02,con=.06,glow=.10,fire=0.0,vig=.10,thr=.72,lift=0.0):
    """im float 0..1 RGB (display)"""
    h,w=im.shape[:2]; s=h/1280; L=im@np.array([.2126,.7152,.0722],np.float32)
    if fire>0:   # flames keep their colour where the tone curve bleached them
        mx,mn=im.max(2),im.min(2); d=mx-mn+1e-5; hue=((im[...,1]-im[...,2])/d)*60*(mx==im[...,0]); k=ss(8,18,hue)*(1-ss(52,62,hue))*ss(.80,.97,mx)*ss(.06,.2,d); im=im+(im-mx[...,None])*(k*fire)[...,None]; im=np.clip(im,0,1)
    if glow>0:
        b=np.clip(im-thr,0,1)/(1-thr); q=cv2.resize(b,(w//4,h//4),interpolation=cv2.INTER_AREA); g=sum(cv2.GaussianBlur(q,(0,0),r*s/4*1.0+.6)*k for r,k in ((10,.45),(34,.35),(95,.30))); g=cv2.resize(g,(w,h),interpolation=cv2.INTER_LINEAR); im=1-(1-im)*(1-np.clip(g*glow*2.2,0,1))
    L=im@np.array([.2126,.7152,.0722],np.float32); im=L[...,None]+(im-L[...,None])*sat; im=im*np.array([1+warm,1+warm*.25,1-warm*1.1],np.float32)
    if con: im=im+con*(ss(0,1,np.clip(im,0,1))-im)*1.6
    if vig: y,x=np.mgrid[0:h,0:w].astype(np.float32); r=np.sqrt(((x/w-.5)*1.15)**2+((y/h-.5)*1.0)**2); im=im*(1-vig*ss(.42,.86,r))[...,None]
    return np.clip(im+lift,0,1).astype(np.float32)
def grain(im,k,seed): r=np.random.default_rng(seed); n=cv2.GaussianBlur(r.normal(size=im.shape[:2]).astype(np.float32),(0,0),.7); return np.clip(im+(n*k)[...,None]*(1-.6*im),0,1)
def sharp(im,a=.35,r=1.1): return np.clip(im+a*(im-cv2.GaussianBlur(im,(0,0),r)),0,1)
DAY=dict(sat=1.13,warm=.028,con=.07,glow=.06,thr=.80); NIGHT=dict(sat=1.08,warm=.010,con=.05,glow=.26,fire=.55,thr=.62,vig=.16)
if __name__=='__main__':
    import sys; a=cv2.imread(sys.argv[1]).astype(np.float32)/255; a=grade(a[:,:,::-1],**(DAY if sys.argv[3]=='day' else NIGHT)); W=int(sys.argv[4]) if len(sys.argv)>4 else a.shape[1]; a=cv2.resize(a,(W,W*16//9),interpolation=cv2.INTER_LANCZOS4) if W!=a.shape[1] else a; a=grain(sharp(np.clip(a,0,1)),.012,1); cv2.imwrite(sys.argv[2],(a[:,:,::-1]*255+.5).astype(np.uint8))
