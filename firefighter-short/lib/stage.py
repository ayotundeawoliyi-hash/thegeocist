# places actors, the stomping cycle, and hands and feet that really touch things
from street import *
import cast, rb
from pose import *
def world(sc,mode='day'):
    if mode=='day':
        hdri(PH+'/kloofendal_48d_partly_cloudy_puresky/kloofendal_48d_partly_cloudy_puresky_2k.hdr',1.25,rot=120); s=sun(142,44,5.2,col=(1,.915,.79)); sc.view_settings.exposure=.22
    else:
        hdri(PH+'/kloofendal_48d_partly_cloudy_puresky/kloofendal_48d_partly_cloudy_puresky_2k.hdr',.105,rot=120,tint=(.50,.70,1.20)); s=sun(325,40,1.35,angle=1.2,col=(.50,.70,1.0)); sc.view_settings.exposure=.42
    return s
def fast(sc,on=True):
    c=sc.cycles; c.use_fast_gi=on; c.fast_gi_method='REPLACE'; c.ao_bounces_render=1; c.ao_bounces=1; sc.world.light_settings.distance=3.0; sc.world.light_settings.ao_factor=1.0; c.max_bounces=3; c.diffuse_bounces=2; c.glossy_bounces=2; c.transmission_bounces=2; c.transparent_max_bounces=12
class Actor:
    '''a dressed person with world-space helpers. yaw 0 faces -Y (to the burning side), +90 faces +X'''
    def __init__(s,ch):
        s.ch=ch; s.arm=ch['arm']; s.rig=ch['rig']; s.face=ch.get('face'); s.M0=s.arm.matrix_world.copy(); s.h=s.M0.translation.z; s.at(0,0)
    def at(s,x,y,yaw=0,z=0):
        s.pos=np.array([x,y,z]); s.yaw=yaw; s.arm.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(math.radians(yaw),4,'Z')@s.M0; bpy.context.view_layer.update() if False else None; s.MW=np.array(s.arm.matrix_world); s.R=s.MW[:3,:3]/.01; s.T=s.MW[:3,3]; return s
    def w2a(s,p): return s.R.T@(np.asarray(p,float)-s.T)/.01
    def d2a(s,v): return s.R.T@np.asarray(v,float)
    def a2w(s,p): return s.R@np.asarray(p,float)*.01+s.T
    def bone(s,n): s.rig._fk(); return s.a2w(s.rig.P[s.rig.b(n)])
    def leg(s,side,ankle,pitch=0,yaw=0,roll=0,knee=None):
        '''ankle in world; pitch>0 lifts the toes; yaw turns the foot (deg, relative to the body)'''
        D=rot(Z,yaw)@rot(Y,-pitch)@rot(X,roll); k=np.array([1,.10 if side=='L' else -.10,0]) if knee is None else s.d2a(knee); s.rig.leg(side,s.w2a(ankle),D,k); return s
    def hand(s,side,wrist,elbow,fingers,palm): s.rig.arm_ik(side,s.w2a(wrist),s.d2a(elbow),fingers=s.d2a(fingers),palm=s.d2a(palm)); return s
    def look(s,p,**k): s.rig.look(s.w2a(p),**k); return s
    def apply(s): s.rig.apply(); return s
def ease(a,b,x): return ss_(np.clip((x-a)/(b-a),0,1))
def ss_(t): return t*t*(3-2*t)
def foot_cycle(u):
    '''0..1 height of a stomping foot; u = 0 is the hit'''
    u=u%1
    if u<.40: return 0.
    if u<.78: return float(ss_((u-.40)/.38))
    return float(1-((u-.78)/.22)**1.8)
class Stomp:
    '''kid on the bellows. beats = sorted list of (time, 'L'/'R')'''
    ANK=.0784
    def __init__(s,kid,bel,beats=None,period=.40,lift=.10): s.k,s.b,s.lift=kid,bel,lift; s.period=period; s.beats=beats; s.e=1
    def heights(s,t):
        if s.beats is None: p=2*s.period; return foot_cycle(t/p),foot_cycle(t/p+.5)
        r=[]
        for sd in 'LR':
            h=[b for b,q in s.beats if q==sd]; a=[b for b in h if b<=t]; c=[b for b in h if b>t]
            if not c: r.append(0. if a else 0.); continue
            n=c[0]; p=min(n-a[-1],1.0) if a else .8; u=1-(n-t)/p; r.append(foot_cycle(u) if u>0 else 0.)
        return r
    def pose(s,t,lean=15,effort=1.0,hands=True,yaw=0,settle=None):
        k,b=s.k,s.b; R=k.rig; hl,hr=s.heights(t); R.reset(); gain=1.45; ub=[min(1,h*gain) for h in (hl,hr)]; ex=[max(0,h*gain-1)/(gain-1) for h in (hl,hr)]; b.set(*[max(.03,u) for u in ub]); s.u=ub
        # body: drops on each hit, rises between, leans over the pressing foot
        press=1-max(hl,hr); side=(hr-hl); hit=0
        for q in (hl,hr): hit=max(hit,(1-q*4) if q<.25 and max(hl,hr)>0 else 0)
        root=np.array([1.5,3.4*side*effort,5.2-2.6-3.0*press*effort]); R.root=root; R.set('Pelvis',rot(X,-5.0*side*effort)@rot(Y,lean*.35)@rot(Z,6*side*effort)); R.set('Spine',rot(X,-1*side)@rot(Y,lean*.7)@rot(Z,2*side)); R.set('Spine1',rot(X,3.0*side)@rot(Y,lean*1.0+2.0*press)@rot(Z,-3*side)); R.set('Spine2',rot(X,4.5*side*effort)@rot(Y,lean*1.15+3.0*press)@rot(Z,-6*side*effort)); R.fk()
        for sd,u,e,h in (('L',ub[0],ex[0],hl),('R',ub[1],ex[1],hr)):
            M=b.sole(sd,max(.03,u),back=.088); th=23*max(.03,u); p=M@Vector((0,0,s.ANK)); p=np.array(p)+np.array([0,-.012*e,s.lift*e]); k.leg(sd,p,pitch=th-10*e-7*math.sin(np.pi*min(1,e)),knee=(.12 if sd=='L' else -.12,-1,0))
        if hands:
            q=np.array(b.root.matrix_world@Vector(b.railp))
            for sd,sx in (('L',.165),('R',-.165)):
                k.hand(sd,q+[sx,.060,.034],(.55 if sd=='L' else -.55,.55,-.75),(0.0,-1,-.42),(0,-.38,-1)); R.curl(sd,(62,78,48),(28,34,30),spread=2,thumb_in=26)
        s.press=press; s.side=side; return s
def hosepath(b,door=(0,-6.4)):
    o=b.outlet(); x,y=o.x,o.y; G=lambda a,c:[a,c,gh(a,c)+.017]
    P=[[x,y+.03,o.z],[x,y-.03,o.z-.002],[x+.004,y-.16,o.z-.040],[x+.02,y-.34,gh(x+.02,y-.34)+.022],G(x+.12,y-.75),G(x+.20,y-1.25),G(x+.05,y-1.8),G(x-.22,y-2.35),G(x-.24,y-2.95),G(x+.02,y-3.6),G(x+.13,y-4.2),[x+.08,-4.42,.05],[x+.04,-4.58,.147],[x,-5.0,.152],[x-.03,-5.5,.152],[x-.01,-5.80,.165],[x,-5.98,.215],[x,-6.2,.305],[x,-6.5,.300],[x-.05,-7.0,.21],[x-.3,-7.8,.20],[x-.9,-8.6,.20]]; return catmull(P,14)
def day_station(x=0,y=.60):
    b=Bellows(); b.root.location=(x,y,.012); bpy.context.view_layer.update(); h=Hose(hosepath(b)); return b,h
