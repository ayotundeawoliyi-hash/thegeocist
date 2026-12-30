# the dressed sets: day street with people and props, medal on the boot
from stage import *
from pump import *
from fxp import *
from mathutils.bvhtree import BVHTree
def pin_medal(ch,side='R',ang=44,z=.180,s=1.15,name='medal_boot'):
    """medal pinned into the leather of one boot, hanging over the outside"""
    e=ch['boots'][side]; up=[o for o in e.children if o.name.startswith('boot_up')][0]; V=np.empty(len(up.data.vertices)*3,np.float32); up.data.vertices.foreach_get('co',V); V=V.reshape(-1,3); T=BVHTree.FromPolygons(V.tolist(),[tuple(p.vertices) for p in up.data.polygons]); sh=V[(V[:,2]>z-.02)&(V[:,2]<z+.01)].mean(0); a=math.radians(ang); d=Vector((math.cos(a),math.sin(a),0)); 
    def hit(zz): c=Vector((sh[0],sh[1],zz)); h=T.ray_cast(c+d*.4,-d,.4); return h[0],(h[1] if h[1].dot(d)>0 else -h[1])
    p0,n0=hit(z); p1,n1=hit(z-.075); up_=(p0-p1).normalized(); n=(n0+n1); n=(n-up_*n.dot(up_)).normalized(); x=up_.cross(-n).normalized()*-1; M=Matrix((x,-n,up_)).transposed()
    if M.determinant()<0: M=Matrix((-x,-n,up_)).transposed()
    m=medal(name,s); m.parent=ch.get('shins',ch['boots'])[side]; m.matrix_parent_inverse=Matrix(); m.matrix_basis=Matrix.Translation(p0+n*.0065)@M.to_4x4()@Matrix.Scale(s,4)
    I=np.array(m.matrix_basis.inverted()); q=V@I[:3,:3].T+I[:3,3]; k=(np.abs(q[:,0])<.024)&(q[:,2]<.004)&(q[:,2]>-.115)&(q[:,1]<.03)&(q[:,1]>-.03); m['side']=side; HANG[m.name]=dict(m=m,e=e,s=ch.get('shins',ch['boots'])[side],V=np.c_[V[k],np.ones(k.sum())],w=w_shaft(V[k][:,2]),B=m.matrix_basis.copy()); return m
HANG={}
def w_shaft(z,lo=.070,hi=.138): t=np.clip((z-lo)/(hi-lo),0,1); return t*t*(3-2*t)
def hang(m,swing=0.,gap=.0022):
    '''the medal hangs from its pin and leans on the leather, whatever the boot does; swing = extra angle away from the boot (degrees)'''
    h=HANG[m.name]; R=np.array(h['e'].matrix_world.inverted()@h['s'].matrix_world); P=h['V']@R.T; P=h['V'][:,:3]*(1-h['w'][:,None])+P[:,:3]*h['w'][:,None]   # leather in boot space, bent
    M=np.linalg.inv(R@np.array(h['B'])); q=np.c_[P,np.ones(len(P))]@M.T; k=(np.abs(q[:,0])<.0215)&(q[:,2]<-.012)&(q[:,2]>-.098); a=np.arctan2(-q[k,1]+gap,-q[k,2]).max() if k.any() else 0.; a=max(a,0)+math.radians(max(swing,0)); m.matrix_basis=h['B']@Matrix.Rotation(-a,4,'X'); return math.degrees(a)
def crates(D):
    for n,x,y,z,r,k in D: inst(n,(x,y,z+(KZ if abs(y)>4.55 else 0)),r,k)
KZ=.14
def dress_day():
    crates([('wooden_crate_01',-3.1,5.35,0,10,1),('wooden_crate_02',-3.75,5.5,0,-6,1),('wooden_crate_02',-3.3,5.42,.60,24,.75),('wine_barrel_01',5.05,5.55,0,15,1),('wine_barrel_01',5.95,5.5,0,70,1),('wooden_barrels_01',12.9,5.2,0,0,1),('painted_wooden_bench',9.4,5.75,0,180,1),('wicker_basket_01',-2.4,5.3,0,20,1.1),('wooden_bucket_01',.55,5.2,0,0,1),('wooden_bucket_02',-7.9,5.3,0,30,1),('wooden_broom',-1.25,6.0,0,20,1),('wooden_crate_01',7.2,-5.4,0,-12,1),('wine_barrel_01',-6.0,-5.3,0,0,1)])
    for x,s in ((-8.6,1),(3.1,1),(16.5,1),(28,1),(-5.4,-1),(11.0,-1),(23,-1)):
        try: lamp(x,s)
        except Exception as ex: print('lamp',ex)
class Crowd:
    """townspeople with looping real mocap"""
    def __init__(s): s.A=[]
    def add(s,kind,x,y,yaw,clip,f0=0,sp=1.0,look=None,smile=.5,z=None,lv=0,face=None,mirror=False):
        a=Actor(cast.person(kind,facial=True,lv=lv)); a.at(x,y,yaw,(KZ if abs(y)>4.55 else gh(x,y)) if z is None else z); s.A.append(dict(a=a,clip=clip,f0=f0,sp=sp,look=look,smile=smile,face=face or {},n=__import__('pose').clip(clip)['n'],mirror=mirror,seed=len(s.A)*7.7)); return a
    def set(s,t):
        for q in s.A:
            a=q['a']; n=q['n']; f=(q['f0']+t*30*q['sp']); L=min(24,n//4); f=f%(n-L); a.rig.load(q['clip'],f,mirror=q['mirror'])
            if f<L: # soft loop
                D0=[None if d is None else d.copy() for d in a.rig.D]; r0=a.rig.root.copy(); a.rig.load(q['clip'],n-L+f-.01,mirror=q['mirror']); w=f/L; w=w*w*(3-2*w); from pose import slerp
                for i,d in enumerate(D0):
                    if d is not None and a.rig.D[i] is not None: a.rig.D[i]=slerp(a.rig.D[i],d,w)
                a.rig.root=a.rig.root*(1-w)+r0*w; a.rig.fk()
            if q['look'] is not None: a.look(q['look'],head=.75)
            a.apply(); bl=(t*.31+q['seed']*.37)%1; b=max(0,1-abs(bl-.5)/.018); E={'EyeBlink*':min(1,b*1.4),'MouthSmile*':q['smile'],'CheekSquint*':q['smile']*.5}; E.update(q['face']); 
            if a.face: a.face.set(E)
class Lantern:
    """brass fireman's lantern; origin = middle of the grip, hangs down"""
    def __init__(s,power=7,lit=True):
        s.root=r=link(bpy.data.objects.new('lantern',None)); B=brass(); o=-.118; T=lambda z:TR(0,0,z+o)
        P=[mv(turn([(0,.0001),(0,.052),(.006,.056),(.012,.053),(.040,.053),(.050,.047),(.058,.036),(.066,.036),(.070,.045),(.076,.045),(.078,.030),(.080,.0001)],48),T(-.232)),mv(turn([(0,.0001),(0,.044),(.006,.048),(.012,.044),(.030,.036),(.044,.020),(.050,.024),(.056,.030),(.064,.022),(.072,.0001)],48),T(-.040))]
        for z in (-.128,-.085): q=np.array([[.047*math.cos(a),.047*math.sin(a),z+o] for a in np.linspace(0,2*np.pi,40,endpoint=False)]); v,f,_=tube(q,.0017,7,closed=True); P.append((v,f.tolist()))
        for k in range(4): a=math.pi/4+k*math.pi/2; q=np.array([[.044*math.cos(a),.044*math.sin(a),-.158+o],[.049*math.cos(a),.049*math.sin(a),-.12+o],[.049*math.cos(a),.049*math.sin(a),-.08+o],[.042*math.cos(a),.042*math.sin(a),-.036+o]]); v,f,_=tube(catmull(q,6),.0017,7); P.append((v,f.tolist()))
        q=np.array([[.040*math.cos(a)*(1 if math.sin(a)>-.2 else .9),0,.052*math.sin(a)-.052] for a in np.linspace(-.35,math.pi+.35,30)]); q=np.r_[[[.044,0,-.105]],[[.043,0,-.085]],q,[[-.043,0,-.085]],[[-.044,0,-.105]],[[-.040,0,o-.025]]]; q=np.r_[[[.040,0,o-.025]],q]; v,f,_=tube(catmull(q,4),.0030,9); P.append((v,f.tolist())); add('lan_brass',P,B,parent=r)
        gm,t=newmat('lan_glass'); t.n.remove(t.b); fr=t.add('ShaderNodeFresnel',inp={0:1.4}).outputs[0]; t.link(t.add('ShaderNodeMixShader',inp={0:fr,1:t.add('ShaderNodeBsdfTransparent',inp={0:(1,.93,.82,1)}).outputs[0],2:t.add('ShaderNodeBsdfGlossy',inp={'Roughness':.06}).outputs[0]}).outputs[0],t.out.inputs[0]); g=add('lan_glass',[mv(turn([(0,.030),(.012,.036),(.045,.040),(.080,.037),(.112,.027)],40),T(-.156))],gm,parent=r); g.visible_shadow=False
        fm,t=newmat('lan_flame'); t.n.remove(t.b); z=t.add('ShaderNodeSeparateXYZ',inp={0:t.add('ShaderNodeTexCoord').outputs['Generated']}).outputs[2]; t.link(t.add('ShaderNodeEmission',inp={0:t.add('ShaderNodeMix',data_type='RGBA',inp={0:z,6:(1,.62,.16,1),7:(1,.30,.02,1)}).outputs[2],1:9}).outputs[0],t.out.inputs[0]); s.fl=add('lan_flame',[mv(turn([(0,.0001),(.003,.006),(.012,.0095),(.024,.0075),(.038,.003),(.048,.0001)],20),T(-.150))],fm,parent=r); s.fl.visible_shadow=False; s.fl.visible_diffuse=False
        try: fm.cycles.emission_sampling='NONE'
        except Exception: pass
        l=bpy.data.lights.new('lan','POINT'); l.energy=power if lit else 0; l.color=(1,.56,.22); l.shadow_soft_size=.03; s.l=link(bpy.data.objects.new('lan',l)); s.l.parent=r; s.l.location=(0,0,o-.122); s.p=power
    def at(s,p,yaw=0,swing=0,tilt=0): s.root.matrix_world=Matrix.Translation(Vector(p))@Euler((math.radians(swing),math.radians(tilt),math.radians(yaw)),'ZYX').to_matrix().to_4x4()
    def flick(s,t): s.l.data.energy=s.p*(.5+.5*flick(t,3))
def fist(a,side,wrist,elbow,fingers,palm,curl=(66,82,50),thumb=(30,36,30)):
    """close the hand round something; returns the middle of the grip in world space"""
    a.hand(side,wrist,elbow,fingers,palm); a.rig.curl(side,curl,thumb,spread=2,thumb_in=24); f=np.asarray(fingers,float); f/=np.linalg.norm(f); p=np.asarray(palm,float); p=p-f*(p@f); p/=np.linalg.norm(p); k=a.rig.S/.01 if a.rig.S else 1; return np.asarray(wrist)+f*.078+p*.034
class Line:
    """air hose that follows a moving path (rebuilt every frame)"""
    def __init__(s,P,name='hose_live',**k): s.k=k; s.n=name; s.h=Hose(P,name=name,coup=False,**k)
    def set(s,P,pulses=()):
        h=s.h; P=np.asarray(P,float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; n=len(h.s); h.s=np.linspace(0,L[-1],n); h.L=L[-1]; h.C=np.stack([np.interp(h.s,L,P[:,k]) for k in range(3)],1); T=np.gradient(h.C,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; A=np.cross(T,[0,0,1.]); bad=np.linalg.norm(A,axis=1)<.15; A[bad]=np.cross(T[bad],[0,1.,0]); A/=np.linalg.norm(A,axis=1,keepdims=True)+1e-9; d=(A[1:]*A[:-1]).sum(1); sg=np.cumprod(np.r_[1,np.where(d<0,-1,1)]); A*=sg[:,None]; h.A=A; h.B=np.cross(T,A); h.o.data.vertices.foreach_set('co',h.verts(list(pulses)).astype(np.float32).ravel()); h.o.data.update()
def helm_line(F,Q,drop=.55):
    """points from the helmet fitting, down the back, then along Q (world points)"""
    p=F.a2w(F.rig.G[F.rig.b('Head')]@(F.ch['helm_hose']-F.rig.P0[F.rig.b('Head')])+F.rig.P[F.rig.b('Head')]); d=F.R@(F.rig.G[F.rig.b('Head')]@np.array([0,0,-1.])); bk=F.R@np.array([-1.,0,0]); bk[2]=0; bk/=np.linalg.norm(bk); return catmull(np.array([p-d*.02,p+d*.05,p+d*.14+bk*.03,p+[0,0,-.34]+bk*.10*np.array([1,1,0])]+[list(q) for q in Q]),12)
