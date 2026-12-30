# live.py <set> <name>: builds a set once, then renders contact sheets on request (cmd/<name>.req) with freshly loaded shot code
import sys,time,os,traceback,importlib,types; sys.path.insert(0,'lib'); WHICH=sys.argv[1]; NAME=sys.argv[2] if len(sys.argv)>2 else WHICH
from sets import *
import cv2
sc=reset(); FX_=FX(); C=None
class St: pass
G=St(); NS=globals()
def code(build=False):
    for m in ('post','fxp','act','sets','moves'):
        if m in sys.modules and not build: importlib.reload(sys.modules[m]); NS.update({k:v for k,v in vars(sys.modules[m]).items() if not k.startswith('__')})
    src=open('shots_%s.py'%WHICH).read(); keep=(NS.get('C'),); exec(compile(src,'shots_%s.py'%WHICH,'exec'),NS); 
    if not build: NS['C']=keep[0]
def shot_at(t):
    for n,a,b,f in SHOTS:
        if a<=t<b: return n,f
    return None,None
def sheet(out,W,spp,T,k,raw=False):
    setup(sc,W,W*16//9,spp); fast(sc); (after_setup() if 'after_setup' in NS else None); R=[]
    for t in T:
        n,fn=shot_at(t)
        if fn is None: print('info no shot at',t); continue
        t1=time.time(); p='st/_%s_%07.3f.png'%(NAME,t); sc.frame_set(int(round(t*30))+1)
        try: fn(t)
        except Exception: traceback.print_exc(); continue
        FX_.set(t); (POST(t) if 'POST' in NS else None); tp=time.time()-t1; render(p); im=cv2.imread(p).astype(np.float32)/255; from post import grade; g=(grade(im[:,:,::-1],**(GRADE(t)))[:,:,::-1]*255+.5).astype(np.uint8).copy()
        if W<500 or len(T)>1: [cv2.putText(g,'%s %.2f'%(n,t),(6,20),0,.5,c,w) for c,w in (((0,0,0),3),((255,255,255),1))]
        R.append(g); print('info',n,t,'pose',round(tp,2),'all',round(time.time()-t1,1),flush=True)
    while len(R)%k: R.append(R[0]*0)
    if R: cv2.imwrite(out,np.vstack([np.hstack(R[i:i+k]) for i in range(0,len(R),k)]),[1,91])
t0=time.time(); setup(sc,270,480,4); code(True); build_set(); import light; light.lighten(); fast(sc); print('info built',WHICH,round(time.time()-t0,1),len(bpy.data.objects),flush=True); open('cmd/%s.up'%NAME,'w').write(str(os.getpid()))
q='cmd/%s.req'%NAME
while True:
    if not os.path.exists(q): time.sleep(.15); continue
    time.sleep(.05); a=open(q).read().split('\n'); os.rename(q,q+'.done'); d='cmd/%s.%s.out'%(NAME,a[0]); a=a[1:]; f=open(d+'.tmp','w'); old=os.dup(1); os.dup2(f.fileno(),1); os.dup2(f.fileno(),2); stop=a[0]=='quit'
    try:
        if not stop:
            code()
            if a[0]=='exec': exec(compile(open(a[1]).read(),a[1],'exec'),dict(NS))
            else: sheet(a[1],int(a[2]),int(a[3]),[float(x) for x in a[4].split(',')],int(a[5]))
    except Exception: traceback.print_exc()
    sys.stdout.flush(); sys.stderr.flush(); os.dup2(old,1); os.close(old); f.close(); os.rename(d+'.tmp',d)
    if stop: break
