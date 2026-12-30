# whole-body actions that need contact: kneeling, holding a mug, pinning, kissing, grabbing, dragging
from sets import *
def kneel(a,k=1.0,side='R',lean_=10,fwd=.0,open_=.10,low=0.0,hip=0.0):
    """k 0 = standing, 1 = down on one knee; the other foot stands flat in front"""
    r=a.rig; s=a.h/.895; o='L' if side=='R' else 'R'; sg=1 if side=='L' else -1; so=-sg; k=sm(k) if k<1 else 1.
    zk=.475-.140*low; z=.895*(1-k)+zk*k; x=fwd*k-.02*k; r.root=np.array([x*100*s,0,(z-.895)*100*s]); r.fk(); (r.set('Pelvis',rot(Y,hip*k)) if hip else None); lean(a,lean_*k+2)
    A=lambda p,q: np.asarray(p,float)*(1-k)+np.asarray(q,float)*k
    u=min(1,k*1.6); st=lambda p,q,h: np.asarray(p,float)*(1-u)+np.asarray(q,float)*u+np.array([0,0,h*math.sin(math.pi*u)])
    pf=st([-.015,so*.117,.102],[.37+.05*low,so*(.13+open_*.3),.102],.10); a.leg(o,P2(a,*(pf*s)),pitch=0,yaw=8*so)
    pb=A([-.015,sg*.117,.102],[-.40+.27*low,sg*.125,.115]); a.leg(side,P2(a,*(pb*s)),pitch=-62*k,yaw=4*sg,knee=A2(a,1,sg*.12,-.55*k))
    return a
def step_to(a,name,dist,x,y,yaw,z=None,w=1.0,mirror=False):
    a.at(x,y,yaw,gz(x,y) if z is None else z); f=gait(a,name,dist,mirror=mirror); plant(a,a.pos[2]); return f
def on_chest(F,y=9.5,z=43.5,tilt=0):
    """place on the tunic for a medal (body space matrix, cm)"""
    p,n=ray(F.ch['sk'],[60,y,z],[-1,0,0]); q,_=ray(F.ch['sk'],[60,y,z-7],[-1,0,0]); up=(p-q)/np.linalg.norm(p-q); n=n-up*(n@up); n/=np.linalg.norm(n); X=np.cross(up,-(-n)); X=np.cross(up,n); M=np.eye(4); M[:3,0]=np.cross(-n,up)*-1; M[:3,1]=-n; M[:3,2]=up
    if np.linalg.det(M[:3,:3])<0: M[:3,0]*=-1
    M[:3,:3]*=100; M[:3,3]=p+n*.9; return Matrix(M.tolist()),p
def hold_mug(a,mug,side,p,up,hx,elbow=None):
    """mug with base at p; the fist closes round the handle, which points along hx"""
    mug.at(p,hx,up); g=mug.grip(); z=np.asarray(Vector(up).normalized()); x=np.array(mug.root.matrix_world.to_3x3().col[0]); y=np.cross(z,x); sg=1 if side=='L' else -1
    # fingers wrap round the handle: hand comes from outside, knuckles across, thumb up
    f=-x*.35+y*(1 if side=='L' else -1)*-.94; f/=np.linalg.norm(f); pm=-x*.94-y*(1 if side=='L' else -1)*-.35; pm/=np.linalg.norm(pm); w=g-f*.088-pm*.030; a.hand(side,w,np.asarray(elbow if elbow is not None else A2(a,-.4,.7*sg,-.8)),f,pm); a.rig.curl(side,(70,86,58),(20,24,18),spread=1,thumb_in=14); return w
def mouth(a): return bp(a,'Head',(a.rig.P0[a.rig.b('MUpperLip')]+a.rig.P0[a.rig.b('MBottomLip')])/2+np.array([.9,0,0]))
def cheek(a,side='R'): return bp(a,'Head',a.rig.P0[a.rig.b(side+'Cheek')]+np.array([1.2,0,-1.5]))
def pinch(a,side,tip,elbow,fingers,palm):
    """thumb and first finger hold a small thing at tip"""
    f=np.asarray(fingers,float); f/=np.linalg.norm(f); p=np.asarray(palm,float); p=p-f*(p@f); p/=np.linalg.norm(p); w=np.asarray(tip,float)-f*.135-p*.045; a.hand(side,w,elbow,f,p); a.rig.curl(side,(48,42,22),(30,20,14),spread=3,thumb_in=20,per={1:(40,36,16)} if False else None); return w
