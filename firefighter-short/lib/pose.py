# Pose engine for the Rocketbox skeleton. A pose = delta rotation D (3x3) per bone, in armature space (x forward, y left, z up, cm).
import numpy as np, os, math
from mathutils import Matrix
S='/work'
def nrm(v): v=np.asarray(v,float); n=np.linalg.norm(v); return v/n if n>1e-9 else v
def rot(ax,deg):
    a=nrm(ax); t=math.radians(deg); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)+math.sin(t)*K+(1-math.cos(t))*K@K
X,Y,Z=np.eye(3)
def slerp(A,B,t):
    '''between two rotation matrices'''
    if t<=0: return A
    if t>=1: return B
    R=A.T@B; c=np.clip((np.trace(R)-1)/2,-1,1); th=math.acos(c)
    if th<1e-5: return A
    ax=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]]); n=np.linalg.norm(ax)
    if n<1e-6: return B if t>.5 else A
    return A@rot(ax/n,math.degrees(th)*t)
def align(a,b):
    '''smallest rotation taking direction a to b'''
    a=nrm(a); b=nrm(b); c=float(a@b); v=np.cross(a,b); s=np.linalg.norm(v)
    if s<1e-8: return np.eye(3) if c>0 else rot(np.cross(a,[1,0,0]) if abs(a[0])<.9 else np.cross(a,[0,1,0]),180)
    return rot(v/s,math.degrees(math.atan2(s,c)))
_C={}
def clip(n):
    if n not in _C:
        z=np.load(f'{S}/bl/fire/clips/{n}.npz',allow_pickle=False); _C[n]=dict(R=z['R'].astype(float),mw=z['mw'].astype(float),B=[str(b).replace('Bip02','Bip01') for b in z['B']],n=len(z['R']))
    return _C[n]
class Rig:
    def __init__(s,arm,scale=1.0):
        s.arm=arm; s.bones=[b.name for b in arm.data.bones]; s.ix={n:i for i,n in enumerate(s.bones)}
        s.par=[s.ix[b.parent.name] if b.parent else -1 for b in arm.data.bones]
        s.R0=np.array([[[b.matrix_local[r][c] for c in range(3)] for r in range(3)] for b in arm.data.bones]); s.P0=np.array([list(b.head_local) for b in arm.data.bones])
        s.rel=[]; 
        for i,b in enumerate(arm.data.bones): s.rel.append(np.array((b.parent.matrix_local.inverted()@b.matrix_local) if b.parent else b.matrix_local))
        s.reli=[np.linalg.inv(m) for m in s.rel]; s.order=list(range(len(s.bones)))   # data.bones is already parent-first
        s.S=arm.matrix_world.to_scale()[0]; s.sm=1.0
        for b in arm.pose.bones: b.rotation_mode='QUATERNION'
        s.reset()
        s.rest_h=-s.P0[:,2].min()
    def b(s,n): return s.ix['Bip01 '+n]
    def reset(s): s.D=[None]*len(s.bones); s.root=np.zeros(3); s._fk()
    def set(s,n,D): s.D[s.b(n)]=np.asarray(D)
    def _fk(s):
        n=len(s.bones); s.G=np.zeros((n,3,3)); s.P=np.zeros((n,3))
        for i in s.order:
            p=s.par[i]; s.G[i]=s.D[i] if s.D[i] is not None else (s.G[p] if p>=0 else np.eye(3))
            s.P[i]=s.P0[i]+s.root if p<0 else s.P[p]+s.G[p]@(s.P0[i]-s.P0[p])
    fk=_fk
    def add(s,n,R,local=True):
        '''turn a bone (and everything below) by R on top of what it has now; R in armature axes'''
        i=s.b(n); s._fk(); g=s.G[i]; 
        for j in s.order:   # children with own rotation follow
            if s.D[j] is not None and s._under(j,i): s.D[j]=R@s.D[j]
        s.D[i]=R@g; s._fk()
    def _under(s,j,i):
        while j>=0:
            if j==i: return True
            j=s.par[j]
        return False
    def load(s,name,f,mirror=False,only=None,w=1.0,offset=None):
        '''recorded movement at (float) frame f'''
        c=clip(name); n=c['n']; f=f%n if f>=n or f<0 else f; a=int(f); b=(a+1)%n; t=f-a
        for j,nm in enumerate(c['B']):
            src=j; tgt=nm
            if tgt not in s.ix: continue
            if only and not only(tgt.replace('Bip01 ','')): continue
            R=slerp(c['R'][a,src],c['R'][b,src],t) if t>1e-3 else c['R'][a,src]
            i=s.ix[tgt]
            if any(k in tgt for k in ('Eye','Jaw','Lip','Mouth','Tongue','Masseter','Caninus','Cheek','brow','Nose')): continue
            D=R@s.R0[i].T
            if mirror:
                M=np.diag([1,-1,1]); D=M@D@M; tgt=tgt.replace(' L ',' # ').replace(' R ',' L ').replace(' # ',' R '); i=s.ix[tgt]
            if w<1 and s.D[i] is not None: D=slerp(s.D[i],D,w)
            elif w<1: s._fk(); D=slerp(s.G[i],D,w)
            s.D[i]=D
        s._fk()
    def two(s,up,lo,end,target,pole,endD=None,stretch=.999):
        '''bends the two bones up,lo so that the head of bone end is at target (armature cm); pole = direction the knee/elbow points to'''
        s._fk(); a,b,c=s.b(up),s.b(lo),s.b(end); A=s.P[a]; T=np.asarray(target,float)
        l1=np.linalg.norm(s.P0[b]-s.P0[a]); l2=np.linalg.norm(s.P0[c]-s.P0[b]); v=T-A; d=np.linalg.norm(v); dm=min(d,(l1+l2)*stretch); dm=max(dm,abs(l1-l2)*1.02); u=v/d
        ca=(l1*l1+dm*dm-l2*l2)/(2*l1*dm); ca=np.clip(ca,-1,1); sa=math.sqrt(1-ca*ca); p=np.asarray(pole,float); p=nrm(p-u*(p@u)); K=A+u*(l1*ca)+p*(l1*sa); E=A+u*dm
        x1=nrm(K-A); x2=nrm(E-K); zc=-np.cross(x1,x2)
        z=nrm(zc) if np.linalg.norm(zc)>1e-4 else nrm(np.cross(p,u))
        for i,x in ((a,x1),(b,x2)):
            zz=nrm(z-x*(z@x)); R=np.stack([x,np.cross(zz,x),zz],1); s.D[i]=R@s._align0(i).T
        if endD is not None: s.D[c]=np.asarray(endD)
        s._fk(); return K
    def _align0(s,i):
        '''rest orientation with x exactly along the bone to its child joint'''
        ch=[j for j in s.order if s.par[j]==i]; nm=s.bones[i]
        t={'Thigh':'Calf','Calf':'Foot','UpperArm':'Forearm','Forearm':'Hand'}
        for k,v in t.items():
            if nm.endswith(k): ch=[s.ix[nm.replace(k,v)]]
        x=nrm(s.P0[ch[0]]-s.P0[i]); z=s.R0[i][:,2]; z=nrm(z-x*(z@x)); return np.stack([x,np.cross(z,x),z],1)
    def leg(s,side,ankle,footD=None,knee=(1,0,0)):
        s.two(f'{side} Thigh',f'{side} Calf',f'{side} Foot',ankle,knee,footD if footD is not None else np.eye(3))
    def arm_ik(s,side,wrist,elbow,handD=None,fingers=None,palm=None):
        s.two(f'{side} UpperArm',f'{side} Forearm',f'{side} Hand',wrist,elbow)
        if fingers is not None: s.set(f'{side} Hand',s.handD(side,fingers,palm))
        elif handD is not None: s.set(f'{side} Hand',handD)
        s._fk()
    def handD(s,side,fingers,palm):
        f=nrm(fingers); p=np.asarray(palm,float); p=nrm(p-f*(p@f)); R=np.stack([f,p,np.cross(f,p)],1); return R@s.R0[s.b(f'{side} Hand')].T
    def curl(s,side,a=(30,40,30),thumb=(10,10,10),spread=0,thumb_in=0,per=None):
        '''finger bend in degrees for the three joints; per = {1:(..)} for single fingers'''
        s._fk(); h=s.b(f'{side} Hand'); GH=s.G[h]; sg=1 if side=='L' else -1
        for k in range(1,5):
            A=(per or {}).get(k,a); G=GH
            for j,suf in enumerate(('','1','2')):
                nm=f'Bip01 {side} Finger{k}{suf}'
                if nm not in s.ix: break
                i=s.ix[nm]; ax=GH@s.R0[i][:,2] if j==0 else G@s.R0[i][:,2]; ax=G@s.R0[i][:,2]
                D=rot(ax,A[j])@G
                if j==0 and spread: D=rot(GH@s.R0[h][:,1],(k-2.5)*spread*sg)@D
                s.D[i]=D; G=D
        G=GH
        for j,suf in enumerate(('','1','2')):
            nm=f'Bip01 {side} Finger0{suf}'
            if nm not in s.ix: break
            i=s.ix[nm]; D=rot(G@s.R0[i][:,2],thumb[j])@G
            if j==0 and thumb_in: D=rot(GH@s.R0[h][:,0],thumb_in*sg)@D
            s.D[i]=D; G=D
        s._fk()
    def look(s,target,head=.8,neck=.35,eyes=1.0,up=None,roll=0):
        '''turns neck, head and eyes to a point (armature cm)'''
        s._fk(); t=np.asarray(target,float); h=s.b('Head'); n=s.b('Neck')
        eye=(s.P[s.b('LEye')]+s.P[s.b('REye')])/2; f=s.G[h]@np.array([1,0,0]); want=nrm(t-eye); R=align(f,want)
        ax,ang=axang(R); Rn=rot(ax,ang*neck*head); s.D[n]=Rn@s.G[n]; s._fk()
        eye=(s.P[s.b('LEye')]+s.P[s.b('REye')])/2; f=s.G[h]@np.array([1,0,0]); R=align(f,nrm(t-eye)); ax,ang=axang(R); rest=(1-head)/(max(1e-6,1-neck*head)); D=rot(ax,ang*(1-rest))@s.G[h]
        fwd=D@np.array([1,0,0]); upv=np.array([0,0,1.]) if up is None else up; z=nrm(upv-fwd*(upv@fwd)); yv=np.cross(z,fwd); L=np.stack([fwd,yv,z],1); D=slerp(D,L,.7)   # keep the head level
        if roll: D=rot(fwd,roll)@D
        s.D[h]=D; s._fk(); s.eyes(t,eyes)
    def eyes(s,target,w=1.0,lim=28):
        s._fk()
        for e in ('LEye','REye'):
            i=s.b(e); G=s.G[s.b('Head')]; f=G@np.array([1,0,0]); R=align(f,nrm(np.asarray(target,float)-s.P[i])); ax,ang=axang(R); s.D[i]=rot(ax,min(ang*w,lim))@G
        s._fk()
    def apply(s,frame=None):
        s._fk(); pb=s.arm.pose.bones; W=[None]*len(s.bones)
        for i in s.order:
            M=np.eye(4); M[:3,:3]=s.G[i]@s.R0[i]; M[:3,3]=s.P[i]; W[i]=M; p=s.par[i]
            B=s.reli[i]@(np.linalg.inv(W[p]) if p>=0 else np.eye(4))@M
            q=Matrix(B[:3,:3].tolist()).to_quaternion(); b=pb[s.bones[i]]
            if getattr(s,'_q',None) is None: s._q={}
            if i in s._q and s._q[i].dot(q)<0: q.negate()
            s._q[i]=q.copy(); b.rotation_quaternion=q; b.location=B[:3,3].tolist()
            if frame is not None:
                b.keyframe_insert('rotation_quaternion',frame=frame)
                if p<0: b.keyframe_insert('location',frame=frame)
    # world helpers -------------------------------------------------
    def w2a(s,p): M=s.arm.matrix_world.inverted(); return np.array(M@Matrix.Translation(p).translation)
    def a2w(s,p): from_=s.arm.matrix_world; return np.array(from_@Matrix.Translation(list(p)).translation)
    def dw2a(s,v): M=np.array(s.arm.matrix_world.to_3x3()); M/=np.linalg.norm(M[:,0]); return M.T@np.asarray(v,float)
def axang(R):
    c=np.clip((np.trace(R)-1)/2,-1,1); th=math.acos(c); ax=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]]); n=np.linalg.norm(ax)
    return (ax/n if n>1e-8 else np.array([0,0,1.])),math.degrees(th)
FACE=('EyeBlink','EyeSquint','EyeWide','EyeLook','Jaw','Mouth','Brow','Cheek','Nose','Tongue')
class Face:
    '''face shapes by their ARKit names (Left/Right given together with *)'''
    def __init__(s,mesh):
        s.kb=mesh.data.shape_keys.key_blocks; s.map={}
        for b in s.kb:
            if b.name.startswith('AK_'): s.map[b.name.split('_',2)[-1]]=b.name
        s.cur={}
    def set(s,d,frame=None):
        v={}
        for k,x in d.items():
            for kk in ([k.replace('*','Left'),k.replace('*','Right')] if '*' in k else [k]):
                if kk in s.map: v[kk]=max(0,min(1.3,x))
                elif kk in s.kb: v[kk]=x
                else: raise KeyError(kk)
        for k in set(s.cur)|set(v):
            b=s.kb[s.map.get(k,k)]; b.value=v.get(k,0)
            if frame is not None: b.keyframe_insert('value',frame=frame)
        if frame is None: s.cur=v
        else: s.cur={**{k:0 for k in s.cur},**v}
