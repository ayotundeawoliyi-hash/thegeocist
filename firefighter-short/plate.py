# plate.py: the thick smoke that carries us from the sunny street into the burning hall (two shots become one move). plate(out_rgb, in_rgb, t) -> picture (float rgb, 0-1, already graded)
import cv2,numpy as np
A,B,SW,C,D=5.50,6.06,6.20,6.24,7.02      # smoke starts, full, the picture behind it changes, still full, gone
F='/work/bl/fire/'
def ss(a,b,x): u=np.clip((x-a)/(b-a),0,1); return u*u*(3-2*u)
_c={}
def _fr(seq,i,n):
    i=int(np.clip(i,0,n-1)) if seq=='dustA' else int(i)%n
    if (seq,i) not in _c: _c[seq,i]=cv2.imread(F+'fx/%s/%04d.png'%(seq,i+1)).astype(np.float32)/255
    return _c[seq,i]
def tex(seq,n,fi): a=np.floor(fi); k=fi-a; return _fr(seq,a,n)*(1-k)+_fr(seq,a+1,n)*k
# film, frames, first frame, speed, centre on the picture, size (part of the picture width the film covers at the start), growth per second, turn, flip, point of the film the camera flies at, thickness, starts, ends
LAY=[('dustA',84,34,.50,(.50,.52),1.75,.55,.10,False,(.50,.60),3.2,0.0,.10),
     ('dustA',84,46,.45,(.42,.60),1.30,.85,2.70,True ,(.50,.62),2.4,.05,.0),
     ('plumeB',150,60,.9,(.72,.40),1.10,1.15,-1.05,False,(.50,.42),2.6,.02,.0),
     ('dustA',84,40,.60,(.30,.36),1.00,1.30,-1.9,False,(.50,.55),2.0,.12,.0),
     ('plumeA',150,20,1.1,(.34,.70),1.25,1.60,1.25,True ,(.50,.50),2.4,.10,.0)]
def warp(q,t,cen,size,grow,rot,flip,src,w,h):
    H,W=q.shape[:2]; s=size*np.exp(grow*(t-A)); px=W/(w*s); rot=rot+.10*(t-A); c,s_=np.cos(rot),np.sin(rot); M=np.array([[c*px,-s_*px,0],[s_*px,c*px,0]],np.float32)
    if flip: M[0]*=-1
    M[0,2]=src[0]*W-M[0,0]*cen[0]*w-M[0,1]*cen[1]*h; M[1,2]=src[1]*H-M[1,0]*cen[0]*w-M[1,1]*cen[1]*h
    return cv2.warpAffine(q,M,(w,h),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REFLECT_101)
def plate(o,i,t):
    if t<=A: return o
    if t>=D: return i
    ref=o if o is not None else i; h,w=ref.shape[:2]; base=i if (i is not None and (t>=SW or o is None)) else o; inn=ss(5.80,6.24,t)
    y,x=np.mgrid[0:h,0:w].astype(np.float32); r=np.hypot(x/w-.5,(y/h-.50)*1.55); out=base.astype(np.float32).copy(); up=1-y/h
    for j,(seq,n,f0,sp,cen,size,grow,rot,flip,src,dn,d0,d1) in enumerate(LAY):
        q=warp(tex(seq,n,f0+(t-A)*30*sp),t,cen,size,grow,rot,flip,src,w,h); u=(t-A-d0)/(B-A-d0); v=(t-C)/(D-C)
        # in: rolls up from below and from the sides; out: tears open from the middle. Squared, because thick smoke hides everything long before it is at full strength
        g=np.clip(q[...,1],0,1); lt=np.clip(q[...,0]*1.25,0,1.15); far=np.clip(.75*ss(.0,.80,up)+.45*(1-ss(.10,.55,np.abs(x/w-.5))),0,1); wob=(cv2.GaussianBlur(lt,(0,0),w/60)-cv2.GaussianBlur(lt,(0,0),w/7))*1.1; k=ss(0,1,u*1.75-.75*np.clip(far-wob*.5,0,1))**2.6; f=(1-ss(0,1,v*1.6-.6*ss(.05,.62,r+wob)))**2.4
        a=1-np.exp(-dn*(g**.9)*k*f-(2.2*(k**3)*(f**2) if j==0 else 0)); lt=.5*lt+.5*np.clip(.5+(lt-cv2.GaussianBlur(lt,(0,0),w/14))*2.2,0,1.1); lt=lt[...,None]
        day=np.array([.150,.125,.110],np.float32)*(1-lt)+np.array([.560,.450,.370],np.float32)*lt; glow=np.clip(1.10-r*1.5,0,1)[...,None]**1.4
        fire=np.array([.060,.028,.016],np.float32)*(1-lt)+np.array([.420,.190,.070],np.float32)*lt+np.array([.42,.17,.025],np.float32)*glow*(.25+.75*lt)*(.55+.45*j/4)
        out=out*(1-a[...,None])+(day*(1-inn)+fire*inn)*a[...,None]
    return out
if __name__=='__main__':
    import sys; sys.path.insert(0,F+'lib'); from post import grade,NIGHT,DAY; d=cv2.imread(F+'st/d9a.jpg').astype(np.float32)/255; R=[]
    TT=[float(q) for q in sys.argv[1].split(',')]; st={5.6:d[:768,:432],5.9:d[:768,432:864],6.15:d[:768,864:1296]}
    for t in TT:
        k=min(st,key=lambda q:abs(q-t)); o=cv2.resize(st[k],(540,960))[...,::-1]; f=int(round(t*30)); i=None
        if f>=186: i=cv2.imread(F+'seq/f_hall/%05d.png'%f).astype(np.float32)[...,::-1]/255; i=cv2.resize(i,(540,960),interpolation=cv2.INTER_AREA)
        R.append(plate(o,i,t))
    cv2.imwrite(F+'st/pl1.jpg',(np.clip(np.vstack([np.hstack(R[:6]),np.hstack(R[6:])])[...,::-1],0,1)*255).astype(np.uint8),[1,90])
