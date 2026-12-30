# film.py <day|hall|night> sheet out.jpg W spp name:t,t,... | film.py <set> frames dir W spp f0 f1 [step k]
import sys,time,os,json; sys.path.insert(0,'lib'); from sets import *
WHICH=sys.argv[1]; MODE=sys.argv[2]
sc=reset(); FX_=FX(); C=None; FPS=30; END=1982/30
class St: pass
G=St()
exec(open('shots_%s.py'%WHICH).read())
def shot_at(t):
    for n,a,b,f in SHOTS:
        if a<=t<b: return n,f
    return None,None
def frame(t,f,fn,path):
    t0=time.time(); sc.frame_set(f+1); fn(t); FX_.set(t); (POST(t) if 'POST' in globals() else None); G.tp=time.time()-t0; render(path)
if MODE=='sheet':
    import cv2; out,W,spp=sys.argv[3],int(sys.argv[4]),int(sys.argv[5]); T=[float(x) for x in sys.argv[6].split(',')]; t0=time.time(); setup(sc,W,W*16//9,spp); build_set(); fast(sc); (after_setup() if 'after_setup' in globals() else None); print('info built',round(time.time()-t0,1),len(bpy.data.objects),flush=True); from post import *; R=[]
    for t in T:
        n,fn=shot_at(t); t1=time.time(); p='st/_%s_%06.2f.png'%(WHICH,t); frame(t,int(round(t*30)),fn,p); im=cv2.imread(p).astype(np.float32)/255; g=(grade(im[:,:,::-1],**(GRADE(t)))[:,:,::-1]*255+.5).astype(np.uint8).copy(); cv2.putText(g,'%s %.2f'%(n,t),(6,20),0,.5,(0,0,0),3); cv2.putText(g,'%s %.2f'%(n,t),(6,20),0,.5,(255,255,255),1); R.append(g); print('info',n,t,'pose',round(G.tp,2),'all',round(time.time()-t1,1),flush=True)
    k=int(sys.argv[7]) if len(sys.argv)>7 else min(6,len(R)); 
    while len(R)%k: R.append(R[0]*0)
    cv2.imwrite(out,np.vstack([np.hstack(R[i:i+k]) for i in range(0,len(R),k)]),[1,90])
else:
    d,W,spp,f0,f1=sys.argv[3],int(sys.argv[4]),int(sys.argv[5]),int(sys.argv[6]),int(sys.argv[7]); os.makedirs(d,exist_ok=True); setup(sc,W,W*16//9,spp); build_set(); import light; light.lighten(); fast(sc); (after_setup() if 'after_setup' in globals() else None); sc.render.image_settings.compression=12; print('info built',WHICH,flush=True); t0=time.time(); n_=0
    LIM=float(os.environ.get('LIMIT','1e9')); T00=time.time(); tmp='%s/tmp_%s.png'%(d,WHICH)
    for f in range(f0,f1):
        n,fn=shot_at(f/30+1e-6); p='%s/%05d.png'%(d,f)
        if fn is None or os.path.exists(p): continue
        if time.time()-T00>LIM: print('info time is up at',f,flush=True); break
        frame(f/30,f,fn,tmp); os.replace(tmp,p); n_+=1
        if n_%20==0: print('info',f,round((time.time()-t0)/n_,2),'s/frame',flush=True)
