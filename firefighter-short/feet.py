# feet.py <set> shot,shot,...: when does each foot touch the ground? (from the animation, no pictures)
import sys,os,json; sys.path.insert(0,'lib'); from sets import *
WHICH=sys.argv[1]; WANT=sys.argv[2].split(','); sc=reset(); FX_=FX(); C=None
class St: pass
G=St(); exec(open('shots_%s.py'%WHICH).read()); setup(sc,216,384,1); build_set(); out={}
for n,a,b,fn in SHOTS:
    if n not in WANT: continue
    T=[f/60 for f in range(int(np.ceil(a*60)),int(np.ceil(b*60)))]; D={}
    for t in T:
        fn(t); bpy.context.view_layer.update()
        for who,A in (('F',getattr(G,'F',None)),('K',getattr(G,'K',None))):
            if A is None: continue
            for q in ('L Foot','R Foot','L Toe0','R Toe0','L Calf','R Calf','Head','L Hand','R Hand'): D.setdefault(who+' '+q,[]).append([float(x) for x in A.bone(q)])
    out[n]=dict(t=T,**D); print('info',n,len(T),flush=True)
json.dump(out,open('snd/feet_%s.json'%WHICH,'w')); print('info saved')
