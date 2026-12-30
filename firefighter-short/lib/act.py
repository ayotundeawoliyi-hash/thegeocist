# acting: keyed values, faces, breathing, walking with planted feet, standing, kneeling, holding
from scene import *
from pose import *
from pose import clip as mclip
import random
def sm(u): u=min(1.,max(0.,u)); return u*u*(3-2*u)
def KF(t,*kv):
    """smooth value between keys (t,v); v = number, vector or face dict"""
    if t<=kv[0][0]: return kv[0][1]
    for (a,x),(b,y) in zip(kv,kv[1:]):
        if t<b:
            u=sm((t-a)/(b-a))
            if isinstance(x,dict): return {k:x.get(k,0)*(1-u)+y.get(k,0)*u for k in set(x)|set(y)}
            return np.asarray(x,float)*(1-u)+np.asarray(y,float)*u if not isinstance(x,(int,float)) else x*(1-u)+y*u
    return kv[-1][1]
def pulse(t,c,w): return math.exp(-((t-c)/w)**2)
def noise1(t,seed=0): return (math.sin(t*1.7+seed*1.3)+.6*math.sin(t*3.1+seed*2.7+1)+.4*math.sin(t*5.3+seed*4.1+2))/2
def blink(t,seed=0,per=2.7):
    k=int(math.floor(t/per)); r=random.Random(k*131+seed); c=(k+.2+.6*r.random())*per; u=abs(t-c); return max(0.,1-(u/.085)**2) if u<.085 else 0.
WORRY={'BrowInnerUp':.65,'BrowDown*':.20,'JawOpen':.14,'MouthStretch*':.22,'MouthFrown*':.2}
EFFORT={'BrowInnerUp':.40,'BrowDown*':.50,'JawOpen':.30,'MouthStretch*':.35,'EyeSquint*':.25}
FEAR={'EyeWide*':.75,'BrowInnerUp':.85,'JawOpen':.34,'MouthStretch*':.40,'MouthFrown*':.2}
SCREAM={'JawOpen':1.0,'MouthStretch*':.55,'EyeSquint*':.45,'BrowDown*':.55,'BrowInnerUp':.35,'NoseSneer*':.55,'MouthUpperUp*':.55,'MouthLowerDown*':.55}
MAD={'BrowDown*':1.0,'NoseSneer*':.75,'JawOpen':.30,'MouthUpperUp*':.35,'MouthLowerDown*':.35,'EyeSquint*':.35,'MouthStretch*':.30}
SHOCK={'EyeWide*':.85,'BrowInnerUp':.85,'BrowOuterUp*':.6,'JawOpen':.42}
SOFT={'BrowInnerUp':.60,'MouthSmile*':.28,'EyeSquint*':.22,'BrowDown*':.0}
SMILE={'MouthSmile*':.80,'CheekSquint*':.50,'JawOpen':.10,'EyeSquint*':.20}
LAUGH={'MouthSmile*':.95,'CheekSquint*':.75,'JawOpen':.42,'EyeSquint*':.45}
SAD={'BrowInnerUp':.90,'MouthFrown*':.60,'EyeBlink*':.16,'MouthPucker':.10}
STERN={'BrowDown*':.55,'EyeSquint*':.28,'MouthFrown*':.22,'JawOpen':.05}
def mix(a,b,w): return {k:a.get(k,0)*(1-w)+b.get(k,0)*w for k in set(a)|set(b)}
def face(a,E,t,seed=0,talk=0.0,bl=True,**x):
    if not a.face: return
    E=dict(E); E.update(x)
    if bl: E['EyeBlink*']=min(1,E.get('EyeBlink*',0)+blink(t,seed))
    if talk: j=.5+.5*math.sin(t*17+seed)*math.sin(t*7.3+1)+.25*math.sin(t*29); E['JawOpen']=E.get('JawOpen',0)*(1-talk*.5)+talk*.55*max(0,j); E['MouthFunnel']=talk*.35*max(0,math.sin(t*11+2)); E['MouthStretch*']=E.get('MouthStretch*',0)+talk*.2*max(0,math.sin(t*13))
    E={k:v for k,v in E.items() if k.replace('*','Left') in a.face.map or k in a.face.map}; a.face.set(E)
def mroot(a,name,f,travel=True):
    c=mclip(name); mw=c['mw']; n=c['n']; f=f%n; i=int(f); j=min(i+1,n-1); u=f-i; p=mw[i][:3,3]*(1-u)+mw[j][:3,3]*u; k=a.h/.90; a.rig.root=np.array([-p[1]*100*k if travel else 0,p[0]*100*k,(p[2]-.90)*100*k]); a.rig.fk()
def loopclip(a,name,f,mirror=False,travel=True,L=24,feet=True):
    """stationary recorded acting, looped softly, feet on the ground"""
    n=mclip(name)['n']; L=min(L,n//4); f=f%(n-L); a.rig.reset(); a.rig.load(name,f,mirror=mirror); mroot(a,name,f,travel)
    if f<L:
        D0=[None if d is None else d.copy() for d in a.rig.D]; r0=a.rig.root.copy(); a.rig.load(name,n-L+f-.01,mirror=mirror); mroot(a,name,n-L+f-.01,travel); w=sm(f/L)
        for i,d in enumerate(D0):
            if d is not None and a.rig.D[i] is not None: a.rig.D[i]=slerp(a.rig.D[i],d,w)
        a.rig.root=a.rig.root*(1-w)+r0*w; a.rig.fk()
    if mirror: a.rig.root[1]*=-1; a.rig.fk()
    a._g=False; a._clip=(name,mirror)
    if feet: settle(a)
def cyc(name,h): mw=mclip(name)['mw']; return abs(mw[-1][1,3]-mw[0][1,3])*h/.90
_FT={}
def _pose(a,name,f,mirror=False,travel=True,walk=False):
    c=mclip(name); mw=c['mw']; k=a.h/.90; i=int(min(f,c['n']-2)); q=f-i; p=mw[i][:3,3]*(1-q)+mw[i+1][:3,3]*q; a.rig.reset(); a.rig.load(name,min(f,c['n']-1.001),mirror=mirror)
    if walk: a.rig.root=np.array([0,p[0]*100*k*(-1 if mirror else 1),(p[2]-.90)*100*k])
    else: a.rig.root=np.array([-p[1]*100*k if travel else 0,p[0]*100*k*(-1 if mirror else 1),(p[2]-.90)*100*k])
    a.rig.fk()
def _bias(D):
    """turn that makes this foot flat again (keeps its heading)"""
    x=D@np.array([1.,0,0]); y=D@np.array([0,1.,0]); pt=math.degrees(math.asin(np.clip(x[2],-1,1))); h=nrm(np.array([x[0],x[1],0])); l=np.array([-h[1],h[0],0]); R=rot(l,pt); y=R@y; rl=math.degrees(math.asin(np.clip(y[2],-1,1))); return rot(h,-rl)@R
def _flat(D): x=D@np.array([1.,0,0]); return rot(Z,math.degrees(math.atan2(x[1],x[0])))
def _pit(D): x=D@np.array([1.,0,0]); return math.degrees(math.asin(np.clip(x[2],-1,1)))
def _lat(D): x=D@np.array([1.,0,0]); h=nrm(np.array([x[0],x[1],0])); return np.array([-h[1],h[0],0])
def gfeet(a,name,mirror=False):
    """where and when each foot stands on the ground in a walking or running cycle (all in cm along the path)"""
    key=(name,mirror,round(a.h,4))
    if key in _FT: return _FT[key]
    c=mclip(name); r=a.rig; n=c['n']; k=a.h/.90; N=n-1; y=-(c['mw'][:,1,3]-c['mw'][0,1,3])*k*100; D=y[-1]; T={}; A={s:[] for s in 'LR'}; Q={s:[] for s in 'LR'}; O={s:[] for s in 'LR'}
    for f in range(N):
        _pose(a,name,f,mirror,walk=True)
        for s in 'LR': A[s].append(r.P[r.b(s+' Foot')].copy()); Q[s].append(r.G[r.b(s+' Foot')].copy()); O[s].append(r.G[r.b(s+' Toe0')].copy())
    for s in 'LR':
        v=r.P0[r.b(s+' Toe0')]-r.P0[r.b(s+' Foot')]; tl=np.array([.62*np.linalg.norm(v[:2]),0,0]); z0,z1=r.P0[r.b(s+' Foot')][2],r.P0[r.b(s+' Toe0')][2]; an=np.array(A[s]); to=np.array([p+g@v for p,g in zip(an,Q[s])]); ti=np.array([p+g@tl for p,g in zip(to,O[s])]); h=np.min([an[:,2]-z0,to[:,2]-z1,ti[:,2]-z1],0); h=h-np.percentile(h,8); path=y[:N]+to[:,0]; ex=np.concatenate([path-D,path,path+D]); sp=np.abs((ex[N+1:2*N+1]-ex[N-1:2*N-1])/2); ok=(sp<max(2.4,.30*D/N))&(h<5.0); m=int(np.argmin(np.where(ok,sp+h,9e9))); c0=c1=m
        while ok[(c0-1)%N] and c1-c0<N-6: c0-=1
        while ok[(c1+1)%N] and c1-c0<N-6: c1+=1
        L=c1-c0; ix=[(c0+u)%N for u in range(N+1)]; yu=np.array([y[(c0+u)%N]+D*((c0+u)//N) for u in range(N+1)])-(D if c0<0 else 0)*0; f0,f1=.16*L,.55*L; md=[ix[u] for u in range(int(f0),max(int(f0)+1,int(f1)))]; pm=float(np.median([_pit(Q[s][i]) for i in md])); i0=md[int(np.argmin([abs(_pit(Q[s][i])-pm) for i in md]))]; Rb=_bias(Q[s][i0]); E=np.zeros(N+1); q=np.zeros((N+1,3)); sb=np.zeros(N+1); lb=np.zeros(N+1)
        for u in range(N+1):
            i=ix[u]; G=Rb@Q[s][i]; w=ss_(float(np.clip(u/max(1,f0),0,1)))*(1-ss_(float(np.clip((u-f1)/max(2.,.22*L),0,1)))) if u<=L else 0; E[u]=_pit(G)*w; R=rot(_lat(G),E[u])@Rb; G=R@Q[s][i]; t0=an[i]+G@v; t1=t0+(R@O[s][i])@tl; roll=ss_(float(np.clip((-_pit(G)-14)/26,0,1))); sb[u]=yu[u]+t0[0]*(1-roll)+(t1[0]-tl[0])*roll; lb[u]=t0[1]; q[u,2]=-min(an[i,2]-z0,t0[2]-z1,t1[2]-z1)
        S=float(np.median(sb[int(f0):max(int(f0)+1,int(.7*L)+1)])); Y=float(np.median(lb[:L+1])); q[:,0]=S-sb; q[:,1]=Y-lb; C=q.copy(); hm=-q[:,2]; B=max(3.5,.36*(N-L)); qn=np.array([S+D-sb[N],Y-lb[N],-hm[N]])
        for u in range(L+1,N+1): C[u]=q[L]*ss_(max(0.,1-(u-L)/B))+qn*ss_(max(0.,1-(N-u)/B)); C[u,2]=max(C[u,2],-hm[u]+min(1.2,.4*min(u-L,N-u)))
        T[s]=dict(c0=c0%N,L=L,S=S,Y=Y,D=D,C=C,yu=yu,Rb=Rb,N=N,E=E)
    _FT[key]=T; return T
def gait(a,name,dist,mirror=False,w=1.0,ground=None,lock=True):
    """walking or running cycle chosen from the distance already covered; planted feet stay exactly where they landed. ground(x,y) = height of the floor"""
    c=mclip(name); mw=c['mw']; k=a.h/.90; y=-(mw[:,1,3]-mw[0,1,3])*k; D=y[-1]; u=(dist%D); f=float(np.interp(u,y,np.arange(len(y)))); T=gfeet(a,name,mirror) if lock else None; fw=a.R@np.array([1.,0,0]); lf=a.R@np.array([0,1.,0])
    if ground is not None: x0,y0=a.pos[:2]; zz=float(np.mean([ground(x0+fw[0]*e,y0+fw[1]*e) for e in np.linspace(-.42,.42,13)])); a.at(x0,y0,a.yaw,zz)
    _pose(a,name,f,mirror,walk=True); a._g=True; a._clip=None
    if not lock: return f
    r=a.rig; lowr=.9; r.root[2]-=lowr; r.fk()
    for s in 'LR':
        d=T[s]; N=d['N']; v=(f-d['c0'])%N; i=int(v); q=v-i; j=min(i+1,N); C=d['C'][i]*(1-q)+d['C'][j]*q; yy=d['yu'][i]*(1-q)+d['yu'][j]*q; b=r.b(s+' Foot'); to=r.b(s+' Toe0'); P=r.P[b]+np.array([0,0,lowr])+C; G=d['Rb']@r.G[b]; R=rot(_lat(G),d['E'][i]*(1-q)+d['E'][j]*q)@d['Rb']; G=R@r.G[b]; GT=R@r.G[to]
        if ground is not None:
            g=lambda rel:(ground(*(a.pos+fw*rel*.01+lf*d['Y']*.01)[:2])-a.pos[2])*100; h0=g(d['S']-yy)
            if v>d['L']: e=(v-d['L'])/(N-d['L']); h1=g(d['S']+d['D']-yy); e=min(1,e*1.7) if h1>h0 else max(0,(e-.41)*1.7); h0=h0+(h1-h0)*ss_(e)
            P=P+np.array([0,0,h0])
        kn=r.P[r.b(s+' Calf')]-(r.P[r.b(s+' Thigh')]+r.P[b])/2; kn=nrm(kn+np.array([.6,0,0])); r.leg(s,P,G,kn); r.D[to]=GT; r.fk()
    return f
def footing(a,name,mirror=False):
    """average place of both feet in a standing clip"""
    key=('st',name,mirror,round(a.h,4))
    if key in _FT: return _FT[key]
    r=a.rig; n=mclip(name)['n']; T={}; A={s:[] for s in 'LR'}; Q={s:[] for s in 'LR'}
    for f in np.linspace(0,n-2,40): _pose(a,name,float(f),mirror); [ (A[s].append(r.P[r.b(s+' Foot')].copy()),Q[s].append(r.G[r.b(s+' Foot')]@np.array([1.,0,0]))) for s in 'LR']
    for s in 'LR': p=np.array(A[s]); x=np.mean(Q[s],0); T[s]=dict(p=np.median(p,0),dev=float(np.abs(p-np.median(p,0)).max()),yaw=math.degrees(math.atan2(x[1],x[0])))
    _FT[key]=T; return T
def settle(a,k=1.0):
    """both soles flat on the ground and not moving (standing clips)"""
    if not getattr(a,'_clip',None): return a
    r=a.rig; T=footing(a,*a._clip); r.fk()
    for s in 'LR':
        d=T[s]; b=r.b(s+' Foot'); z0=r.P0[b][2]; now=r.P[b].copy(); still=1-ss_(float(np.clip((d['dev']-5)/4,0,1))); up=max(0.,now[2]-z0-2.5); fl=1-ss_(min(1.,up/3)); P=now*(1-still)+np.array([d['p'][0],d['p'][1],z0])*still
        if still<1: P[2]=z0+up
        G=slerp(r.G[b],rot(Z,d['yaw']) if still>.5 else _flat(r.G[b]),fl); to=r.b(s+' Toe0'); GT=slerp(r.G[to],G,fl); kn=r.P[r.b(s+' Calf')]-(r.P[r.b(s+' Thigh')]+r.P[b])/2; kn=nrm(kn+np.array([.6,0,0])); r.leg(s,P,G,kn); r.D[to]=GT; r.fk()
    return a
def snap(a): r=a.rig; r.fk(); return [g.copy() for g in r.G],r.root.copy(),[d is not None for d in r.D]
def mixsnap(a,S,w):
    """blends the present pose with a stored one: w 0 = stored, 1 = present"""
    r=a.rig; r.fk(); G=[g.copy() for g in r.G]; r.root=S[1]*(1-w)+r.root*w
    for i in range(len(G)):
        if S[2][i] or r.D[i] is not None: r.D[i]=slerp(S[0][i],G[i],w)
    r.fk(); return a
def plant(a,z=0.0,k=1.0):
    """drops or lifts the body so the lower sole is on height z"""
    if getattr(a,'_g',False) or getattr(a,'_clip',None): return
    r=a.rig; lo=min(a.a2w(r.P[r.b(s+' Foot')])[2]-(-r.P0[r.b(s+' Foot')][2]*0+ (r.P0[r.b(s+' Foot')][2]+a.h*100)*.01) for s in 'LR'); r.root[2]-=(lo-z)*100*k; r.fk()
def lean(a,sp=0,side=0,tw=0):
    r=a.rig; 
    for b,k in (('Spine',.3),('Spine1',.35),('Spine2',.35)): r.add(b,rot(Y,sp*k)@rot(X,side*k)@rot(Z,tw*k))
def A2(a,x,y,z): return a.R@np.array([x,y,z],float)     # direction given as forward,left,up
def P2(a,x,y,z):                                         # point: metres forward,left of the body axis, height over the ground
    q=a.R@np.array([x,y,0.]); return a.pos+q+np.array([0,0,z])
def reach(a,side,p,fingers,palm,elbow=None,curl=None,thumb=(12,16,12),spread=3,thumb_in=6,per=None):
    sg=1 if side=='L' else -1; a.hand(side,p,A2(a,*(elbow or (-.35,.65*sg,-.7))),fingers,palm)
    if curl is not None: a.rig.curl(side,curl,thumb,spread=spread,thumb_in=thumb_in,per=per)
def breathe(a,t,k=1.0,rate=.32): q=math.sin(t*2*math.pi*rate); a.rig.add('Spine2',rot(Y,-.9*k*q)); a.rig.root[2]+=.12*k*q; a.rig.fk()
def gz(x,y): return KZ if abs(y)>4.55 else gh(x,y)
class Cam:
    """camera moved by keys: (t, position, look-at, lens, fstop)"""
    def __init__(s,sc):
        c=bpy.data.cameras.new('cam'); s.o=link(bpy.data.objects.new('cam',c)); sc.camera=s.o; c.sensor_fit='VERTICAL'; c.sensor_height=36; c.clip_start=.02; c.clip_end=400; c.dof.use_dof=True; s.c=c
    def set(s,p,l,lens=40,f=5.6,focus=None,roll=0,shake=0,t=0):
        p=np.asarray(p,float); l=np.asarray(l,float)
        if shake: p=p+shake*np.array([noise1(t*3.1,1),noise1(t*3.7,2),noise1(t*3.3,3)])*.012; l=l+shake*np.array([noise1(t*2.9,4),noise1(t*3.5,5),noise1(t*3.9,6)])*.018
        d=Vector(p-l); q=d.to_track_quat('Z','Y'); M=q.to_matrix().to_4x4()@Matrix.Rotation(math.radians(roll),4,'Z'); M.translation=Vector(p); s.o.matrix_world=M; s.c.lens=lens; s.c.dof.aperture_fstop=f; s.c.dof.focus_distance=float(np.linalg.norm(p-(np.asarray(focus,float) if focus is not None else l))); s.p=p; s.l=l
def show(obs,on):
    for o in obs: o.hide_render=not on
def tree(o): r=[o]; [r.extend(tree(c)) for c in o.children]; return r
def allof(ch): return [o for o in tree(ch['arm']) if o.type in ('MESH','CURVES')]
