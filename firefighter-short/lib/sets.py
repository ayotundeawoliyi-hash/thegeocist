# the three places of the film with everything that acts in them
from act import *
from hall import *
from ware import *
from wear import ray,weights_from,skinned
def bonefix(ch,bone,o,M):
    """hang object o on a bone; M = place in body space (cm)"""
    arm=ch['arm']; o.parent=arm; o.parent_type='BONE'; o.parent_bone='Bip01 '+bone; bn=arm.data.bones['Bip01 '+bone]; BM=bn.matrix_local@Matrix.Translation((0,bn.length,0)); o.matrix_parent_inverse=Matrix(); o.matrix_basis=BM.inverted()@M; return o
def bp(a,bone,p):
    """world place of a body point that moves with a bone"""
    r=a.rig; r._fk(); i=r.b(bone); return a.a2w(r.G[i]@(np.asarray(p,float)-r.P0[i])+r.P[i])
def bd(a,bone,d): r=a.rig; r._fk(); return a.R@(r.G[r.b(bone)]@np.asarray(d,float))
class DayFire:
    """the house over the road: dark burnt room behind the open door, smoke out of door and windows"""
    def __init__(s,fx,sc,k=1.0):
        y=-6.4; s.fx=fx; old_=set(o.name for o in bpy.data.objects); ch=charred(); bk=once('soot',lambda:kit.plain('soot',(.012,.010,.009),.95)); P=[mv(rbox(8.9,.05,3.2,.01,1),TR(0,y-5.5,1.7)),mv(rbox(.05,5.4,3.2,.01,1),TR(-4.4,y-2.8,1.7)),mv(rbox(.05,5.4,3.2,.01,1),TR(4.4,y-2.8,1.7)),mv(rbox(8.9,5.4,.05,.01,1),TR(0,y-2.9,3.32)),mv(rbox(8.9,5.4,.05,.01,1),TR(0,y-2.95,.15))]; add('df_box',P,bk); add('df_low',[mv(rbox(.95,.10,1.1,.01,1),TR(sx*1.62,y-.12,.55)) for sx in (-1,1)]+[mv(rbox(3.0,.10,.75,.01,1),TR(sx*3.0,y-.16,.40)) for sx in (-1,1)],wallmat('burnt')); rubble(0,-4.2,4.2,y-5.2,y-3.4,150,ch,15,.55); rubble(0,-4.2,-1.6,y-2.6,y-.6,70,ch,16,.6); rubble(0,1.6,4.2,y-2.6,y-.6,70,ch,17,.6); add('df_beams',[mv(beam(8.4,.16,.2,i+40),TR(0,y-.9-1.1*i,3.12)) for i in range(4)]+[mv(beam(2.6,.14,.16,55),TR(1.6,y-1.9,1.3,ry=48))],ch)
        up=[mv(rbox(8.9,.05,3.0,.01,1),TR(0,y-3.0,5.1)),mv(rbox(.05,3.0,3.0,.01,1),TR(-4.4,y-1.6,5.1)),mv(rbox(.05,3.0,3.0,.01,1),TR(4.4,y-1.6,5.1)),mv(rbox(8.9,3.0,.05,.01,1),TR(0,y-1.6,3.55)),mv(rbox(8.9,3.0,.05,.01,1),TR(0,y-1.6,6.6))]; add('df_box2',up,bk); add('df_base',[mv(rbox(3.04,.34,.60,.012,2),TR(sx*3.02,y+.08,.40)) for sx in (-1,1)],wallmat('brick2')); add('df_base2',[mv(rbox(3.10,.40,.07,.012,2),TR(sx*3.02,y+.08,.72)) for sx in (-1,1)],wallmat('stone'))
        sm,t=newmat('soot_mark'); t.n.remove(t.b); uv=t.add('ShaderNodeUVMap',uv_map='UVMap').outputs[0]; sp=t.add('ShaderNodeSeparateXYZ',inp={0:uv}); M=lambda o,a_,b_=0.:t.add('ShaderNodeMath',operation=o,inp={0:a_,1:b_}).outputs[0]; nz=t.add('ShaderNodeTexNoise',inp={'Vector':t.add('ShaderNodeMapping',inp={'Vector':t.add('ShaderNodeNewGeometry').outputs['Position'],'Scale':(1.6,1.6,.55)}).outputs[0],'Scale':1.5,'Detail':7,'Roughness':.62}).outputs[0]; hx=M('MULTIPLY',M('ABSOLUTE',M('SUBTRACT',sp.outputs[0],.5)),2.0); al=M('SUBTRACT',M('ADD',M('SUBTRACT',1.05,sp.outputs[1]),M('MULTIPLY',M('SUBTRACT',nz,.5),1.5)),M('MULTIPLY',M('POWER',hx,2.0),1.9)); al=t.add('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP',inp={0:al,1:.10,2:.75,3:0,4:.86}).outputs[0]; al=M('MULTIPLY',al,t.add('ShaderNodeMapRange',inp={0:sp.outputs[1],1:0,2:.05,3:0,4:1}).outputs[0]); t.link(t.add('ShaderNodeMixShader',inp={0:al,1:t.add('ShaderNodeBsdfTransparent').outputs[0],2:t.add('ShaderNodeBsdfDiffuse',inp={0:(.013,.011,.010,1)}).outputs[0]}).outputs[0],t.out.inputs[0])
        for x,z,w,h in ((0,2.55,3.0,3.4),(-3,2.1,2.6,3.0),(3,2.1,2.6,3.0),(-3,5.5,2.6,2.0),(0,5.5,2.6,2.0),(3,5.5,2.6,2.0)): o=mesh('soot_mark',[(x-w/2,y+.055,z),(x+w/2,y+.055,z),(x+w/2,y+.055,z+h),(x-w/2,y+.055,z+h)],[(0,1,2,3)],sm); u=o.data.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',[0,0,1,0,1,1,0,1]); o.visible_shadow=False
        d=dict(amb=(.022,.021,.023),sun=(.235,.215,.205),glow=(.12,.042,.010),gh=.16,gam=.85,bot=.17); A=fx.add
        s.sm=[A('plumeA',(0,y+.14,1.15),6.6,13.2,off=0,speed=.95,dens=1.15*k,**d),A('plumeB',(.45,y+.22,1.55),5.0,10.5,off=75,speed=1.05,dens=.80*k,flip=True,**d),A('plumeB',(-3,y+.12,1.25),4.6,9.6,off=60,speed=.9,dens=1.05*k,flip=True,**d),A('plumeA',(3,y+.12,1.25),4.6,9.8,off=110,speed=1.0,dens=1.05*k,**d),A('plumeA',(-3,y+.16,4.4),4.4,9.2,off=30,speed=.95,dens=1.0*k,flip=True,**d),A('plumeB',(0,y+.17,4.4),4.4,9.4,off=90,speed=1.0,dens=1.0*k,**d),A('plumeA',(3,y+.16,4.4),4.4,9.0,off=15,speed=.92,dens=1.0*k,**d)]
        s.fl=[A('flameA',(-3,y-.55,1.0),2.0,2.6,off=5,bot=.12),A('flameC',(3,y-.55,1.0),2.0,2.6,off=47,bot=.12),A('flameB',(0,y-4.1,.30),7.6,2.7,off=20,bot=.30),A('flameA',(-1.9,y-3.0,.25),2.4,2.9,off=66,bot=.22),A('flameC',(2.0,y-3.1,.25),2.4,2.8,off=99,bot=.22),A('flameA',(-3,y-.6,3.9),1.9,2.3,off=80,bot=.15),A('flameC',(0,y-.6,3.9),1.9,2.3,off=34,bot=.15),A('flameC',(3,y-.6,3.9),1.9,2.3,off=10,bot=.15)]
        s.hz=[A('smokeB',(0,y-.5,.1),3.4,3.2,off=20,speed=.8,dens=1.5,amb=(.035,.028,.024),sun=(.16,.12,.095),glow=(.15,.050,.010),gh=.55),A('smokeB',(0,y-2.2,.2),5.0,3.2,off=90,speed=.8,dens=1.1,amb=(.030,.022,.018),sun=(.12,.075,.05),glow=(.20,.068,.013),gh=.65)]
        [setattr(o,'visible_shadow',False) for o in bpy.data.objects if o.name not in old_]; s.L=[fx.light((0,y-2.6,1.2),150,.7,seed=2),fx.light((-3,y-1.0,1.6),60,.4,seed=5),fx.light((3,y-1.0,1.6),60,.4,seed=7)]
    def level(s,k):
        for d in s.fl: d['k']=k
        for d in s.hz+s.sm: d['k']=1.0
class Mug:
    """pub glass with a handle, amber beer and a head of foam; origin = middle of the base"""
    def __init__(s,full=.84):
        s.root=r=link(bpy.data.objects.new('mug',None)); n=40; H=.135; R=.041
        gm,t=newmat('mug_glass'); t.n.remove(t.b); fr=t.add('ShaderNodeMath',operation='POWER',inp={0:t.add('ShaderNodeLayerWeight',inp={'Blend':.5}).outputs['Facing'],1:4.2}).outputs[0]; er=t.add('ShaderNodeValToRGB',inp={0:t.add('ShaderNodeLayerWeight',inp={'Blend':.5}).outputs['Facing']}); er.color_ramp.elements[0].position=.35; er.color_ramp.elements[0].color=(.96,.98,.97,1); er.color_ramp.elements[1].position=.95; er.color_ramp.elements[1].color=(.42,.52,.50,1); edge=er.outputs[0]; k=t.add('ShaderNodeMath',operation='ADD',inp={0:t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:fr,1:.85}).outputs[0],1:.06}).outputs[0]; t.link(t.add('ShaderNodeMixShader',inp={0:k,1:t.add('ShaderNodeBsdfTransparent',inp={0:edge}).outputs[0],2:t.add('ShaderNodeBsdfGlossy',inp={'Roughness':.05}).outputs[0]}).outputs[0],t.out.inputs[0])
        def flute(P,k=.0016): V,F=P; V=np.array(V,float); a=np.arctan2(V[:,1],V[:,0]); q=np.hypot(V[:,0],V[:,1]); m=(V[:,2]>.018)&(V[:,2]<.105)&(q>.036); V[m,:2]*=(1+(k*np.abs(np.cos(a[m]*5))/q[m]))[:,None]; return V,F
        g=add('mug_glass',[flute(turn([(0,.0001),(0,R*1.02),(.004,R*1.08),(.012,R*1.06),(.018,R),(.110,R*1.02),(H,R*1.05),(H+.0015,R*1.03),(H,R*.98),(.110,R*.95),(.020,R*.92),(.016,.0001)],60))],gm,parent=r)
        q=catmull(np.array([[R*.98,0,.112],[R+.016,0,.118],[R+.034,0,.104],[R+.038,0,.074],[R+.030,0,.045],[R+.012,0,.030],[R*.97,0,.032]]),10); v,f,_=tube(q,.0062,12); add('mug_handle',[(v,f.tolist())],gm,parent=r); g.visible_shadow=False
        bm,t=newmat('beer'); br=t.add('ShaderNodeValToRGB',inp={0:t.add('ShaderNodeLayerWeight',inp={'Blend':.5}).outputs['Facing']}); br.color_ramp.elements[0].position=.10; br.color_ramp.elements[0].color=(.60,.20,.014,1); br.color_ramp.elements[1].position=.85; br.color_ramp.elements[1].color=(.26,.055,.003,1); t.link(br.outputs[0],t.b.inputs['Base Color']); t.link(br.outputs[0],t.b.inputs['Emission Color']); t.b.inputs['Roughness'].default_value=.12; t.b.inputs['Emission Color'].default_value=(.75,.27,.02,1); t.b.inputs['Emission Strength'].default_value=.34; h=.016+(H-.016)*full-.016; add('mug_beer',[flute(turn([(.0165,.0001),(.0165,R*.905),(.10,R*.935),(h,R*.94),(h,.0001)],60),.0014)],bm,parent=r)
        fm,t=newmat('foam'); t.b.inputs['Base Color'].default_value=(.93,.88,.76,1); t.b.inputs['Roughness'].default_value=.75; t.b.inputs['Subsurface Weight'].default_value=0; nz=t.add('ShaderNodeTexVoronoi',inp={'Vector':t.add('ShaderNodeTexCoord').outputs['Object'],'Scale':260}); t.link(t.add('ShaderNodeBump',inp={'Height':nz.outputs[0],'Strength':.35,'Distance':.0015}).outputs[0],t.b.inputs['Normal']); V,F=turn([(h-.002,.0001),(h-.002,R*.94),(H-.003,R*.965),(H+.006,R*1.04),(H+.016,R*.98),(H+.024,R*.72),(H+.027,R*.35),(H+.026,.0001)],60); V=np.array(V,float); rr=np.random.default_rng(2); a=np.arctan2(V[:,1],V[:,0]); m=V[:,2]>H; V[m,2]+=.0035*np.sin(a[m]*3+1)*np.hypot(V[m,0],V[m,1])/R+.002*np.sin(a[m]*7); add('mug_foam',[(V,F)],fm,parent=r); s.H=H; s.R=R
        P=[]   # foam running down the side
        for a,l in ((.6,.045),(2.4,.030),(3.6,.055),(5.0,.035)):      # thin runs that end in a round drop, pressed against the glass
            zz=np.array([0,.10,.22,.36,.52,.68,.82,.90,.955,.985,1.0]); q=np.array([[(R*1.052+.0008*math.sin(k*1.7))*math.cos(a+.03*math.sin(k*.9)),(R*1.052+.0008*math.sin(k*1.7))*math.sin(a+.03*math.sin(k*.9)),H+.006-(l+.004)*u] for k,u in enumerate(zz)]); v,f,_=tube(q,np.array([.0060,.0052,.0042,.0034,.0029,.0028,.0036,.0043,.0040,.0027,.0003]),12); d=np.array([math.cos(a),math.sin(a),0]); v=np.asarray(v,float); w=(v@d)-R*1.052; v-=np.outer(w*.45,d); P.append((v,f.tolist()))
        add('mug_drip',P,fm,parent=r)
        s.fm=fm; s.bm=bm; s.still=[o for o in r.children if o.name.startswith(('mug_beer','mug_foam'))]; s.dyn=None
    def liquid(s,frac,foam=.09):
        """beer that stays level when the glass tilts. frac = how full; foam = share of the glass. Call it after at()"""
        import bmesh; H,R=s.H,s.R; n=48
        if s.dyn is None:
            Z=[(.0168,.88),(.0185,.90),(.022,.905),(.066,.918),(.110,.935),(H-.0015,.962)]; th=np.linspace(0,2*np.pi,n,endpoint=False); s.tv=[(0,0,.0167)]+[(R*q*math.cos(a),R*q*math.sin(a),z) for z,q in Z for a in th]; s.tf=[(0,1+(j+1)%n,1+j) for j in range(n)]+[(1+i*n+j,1+i*n+(j+1)%n,1+(i+1)*n+(j+1)%n,1+(i+1)*n+j) for i in range(len(Z)-1) for j in range(n)]; s.top=tuple(1+(len(Z)-1)*n+j for j in range(n))
            g=np.random.default_rng(0); z=g.uniform(.0167,H-.0015,6000); q=R*.93*np.sqrt(g.random(6000)); a=g.random(6000)*2*np.pi; s.smp=np.stack([q*np.cos(a),q*np.sin(a),z],1); bm=s.bm.copy(); bm.name='beer_level'
            lm,t=newmat('foam_film'); t.n.remove(t.b); co=t.add('ShaderNodeTexCoord').outputs['Object']; ns=t.add('ShaderNodeTexNoise',inp={'Vector':co,'Scale':95,'Detail':6,'Roughness':.7}).outputs[0]; mr=t.add('ShaderNodeMapRange',inp={'Value':ns,'From Min':.47,'From Max':.66,'To Min':.03,'To Max':.62}).outputs[0]; t.link(t.add('ShaderNodeMixShader',inp={0:mr,1:t.add('ShaderNodeBsdfTransparent').outputs[0],2:t.add('ShaderNodeBsdfDiffuse',inp={'Color':(.93,.89,.79,1)}).outputs[0]}).outputs[0],t.out.inputs[0])
            s.dyn=[]
            for nm,mt in(('beer_level',bm),('foam_level',s.fm),('foam_film',lm)): me=bpy.data.meshes.new(nm); me.materials.append(mt); o=link(bpy.data.objects.new(nm,me)); o.parent=s.root; s.dyn.append(o)
            s.dyn[2].visible_shadow=False
        u=np.array(s.root.matrix_world)[:3,:3].T@np.array([0,0,1.]); u/=np.linalg.norm(u); h=np.sort(s.smp@u); c0=h[int(np.clip(frac,.02,.98)*5999)]; c1=h[int(np.clip(frac+foam,.03,.999)*5999)]
        for o,lo,hi,cap in((s.dyn[0],None,c0,True),(s.dyn[1],c0,c1,True),(s.dyn[2],c1-.001,None,False)):
            b=bmesh.new(); vs=[b.verts.new(v) for v in s.tv]; [b.faces.new([vs[i] for i in f]) for f in s.tf]; (b.faces.new([vs[i] for i in s.top]) if cap else None)
            for c,out in((lo,False),(hi,True)):
                if c is None: continue
                r=bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],dist=1e-6,plane_co=Vector(u*c),plane_no=Vector(u),clear_outer=out,clear_inner=not out); e=[g for g in r['geom_cut'] if isinstance(g,bmesh.types.BMEdge)]
                if cap and len(e)>2: bmesh.ops.holes_fill(b,edges=e,sides=0)
            bmesh.ops.recalc_face_normals(b,faces=b.faces[:]) if cap else None; [setattr(f,'smooth',True) for f in b.faces]; b.to_mesh(o.data); b.free(); o.data.set_sharp_from_angle(angle=math.radians(38)); o.hide_render=False
        for o in s.still: o.hide_render=True
    def at(s,p,x,z):
        """p = base middle; z = up axis of the glass; x = side of the handle"""
        z=Vector(z).normalized(); x=Vector(x); x=(x-z*x.dot(z)).normalized(); y=z.cross(x); M=Matrix((x,y,z)).transposed().to_4x4(); M.translation=Vector(p); s.root.matrix_world=M
    def grip(s): return np.array(s.root.matrix_world@Vector((s.R+.030,0,.074)))
def coil(K,turns=4,r=.024):
    """heavy hose worn across the body: left shoulder to right hip"""
    A=np.array([-1.6,9.2,47.6]); B=np.array([-.6,-17.5,3.0]); C=(A+B)/2; u=(A-B); L=np.linalg.norm(u)/2; u/=2*L; f=np.array([1.,0,0]); f=f-u*(f@u); f/=np.linalg.norm(f); n=np.cross(u,f); P=[]; m=26; g=np.random.default_rng(6)
    for k in range(turns*m): a=2*np.pi*k/m; w=(k/m-(turns-1)/2-.5); q=C+u*(L+3.2+.9*math.sin(a*.5+k*.05))*math.cos(a)+f*((14.2+1.6*math.sin(w*2.2))*math.sin(a)+.6)+n*(w*4.3+1.1*math.sin(a*2+w)); P.append(q)
    v,fc,uv=tube(catmull(np.array(P),5),r*100,14); o=npmesh('coil',v*.01,fc,once('hose_mat',lambda:Hose.mat(None)),scale=1); bonefix(K.ch,'Spine1',o,Matrix.Scale(100,4)); return o
def clap(a,t,beat=.40,phase=0,amp=.12,h=None,fw=.31,seed=0,k=1.0,body=1.0):
    """hands meet exactly on the beat"""
    s_=a.h/.90; h=(1.17 if h is None else h)*s_; u=((t-phase)/beat)%1; d=math.sin(math.pi*u)**.85; q=fw*s_
    a.rig.root[2]-=1.2*body*max(0,1-u*3.2)*s_; a.rig.fk()
    for sd,sg in (('L',1),('R',-1)):
        p=P2(a,q-.05*d*(sg>0)*.5,sg*(.026+amp*d)+.01*math.sin(seed),h+(.025 if sg<0 else -.02)*d+(.012 if sg<0 else 0)); fg=A2(a,.62,-.30*sg-.10*sg*(1-d),.70 if sg>0 else .62); pm=A2(a,-.05,-sg,-.05); a.hand(sd,p,A2(a,-.45,.85*sg,-.75),fg,pm); a.rig.curl(sd,(10,14,10),(4,6,6),spread=4,thumb_in=-4)
def yawto(x,y,tx,ty): return math.degrees(math.atan2(tx-x,-(ty-y)))
class People:
    """townspeople: idle recorded movement plus what they do in the shot"""
    def __init__(s): s.A={}
    def add(s,kind,x,y,tx=0,ty=.6,turn=0,f0=0,clip=None,key=None):
        a=Actor(cast.person(kind,facial=True)); d=dict(a=a,x=x,y=y,yaw=yawto(x,y,tx,ty)+turn,f0=f0,clip=clip or ('m_idle_neutral_01' if len(s.A)%2 else 'm_idle_neutral_02'),seed=len(s.A)*3.7+1,look=None,E=SMILE,mode='idle',beat=.40,ph=0,obs=allof(a.ch)); s.A[key or kind]=d; a.at(x,y,d['yaw'],KZ if abs(y)>4.55 else gh(x,y)); return d
    def put(s,k,x,y,tx,ty,turn=0,**kw): d=s.A[k]; d.update(x=x,y=y,yaw=yawto(x,y,tx,ty)+turn,**kw); d['a'].at(x,y,d['yaw'],KZ if abs(y)>4.55 else gh(x,y)); return d
    def pose(s,k,t):
        d=s.A[k]; a=d['a']; m=d['mode']
        if m=='clip': loopclip(a,d['clip'],d['f0']+t*30*d.get('sp',1.0),mirror=d.get('mir',False))
        else: loopclip(a,'m_idle_neutral_01' if d['seed']%2>1 else 'm_idle_neutral_02',d['f0']+t*30)
        if m=='clap': clap(a,t,d['beat'],d['ph'],amp=.11+.03*math.sin(d['seed']),h=1.17+.05*math.sin(d['seed']*2),seed=d['seed'])
        if d['look'] is not None: a.look(np.asarray(d['look'],float)+[.03*noise1(t*.8,d['seed']),0,.03*noise1(t*.7,d['seed']+3)],head=.75)
        return d
    def done(s,k,t): d=s.A[k]; d['a'].apply(); face(d['a'],d['E'],t,d['seed'],talk=d.get('talk',0))
    def set(s,t,keys=None):
        for k,d in s.A.items():
            on=keys is None or k in keys; 
            if d.get('on')!=on: show(d['obs'],on); d['on']=on
            if on: s.pose(k,t); (d['hook'](d,t) if d.get('hook') else None); s.done(k,t)
VAIR=2.875
def airs(t,L,per=.40,v=VAIR,beats=None,off=0):
    """swells of air that leave the bellows with every stomp"""
    if beats is None: k=int(math.floor((t-off)/per)); T=[off+per*(k-i) for i in range(0,16)]
    else: T=[b for b in beats if b<=t]
    return [(v*(t-b)+.02,1) for b in T if 0<v*(t-b)<L]
def path_len(P): return np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
def tugged(P,t,pulls,v=9.0,taut=.55,up=.085):
    """hose path when somebody pulls at the far end: a jerk runs back along it"""
    P=np.asarray(P,float); L=path_len(P); T=L[-1]; Q=P.copy(); n=len(P); i0=np.argmin(np.abs(L-.55)); A=P[i0]; k=np.clip((L-.45)/.9,0,1); k=k*k*(3-2*k)
    for tp in pulls:
        u=t-tp
        if u<0 or u>1.2: continue
        a=taut*math.exp(-u*3.6)*min(1,u/.07)
        S0=np.stack([np.interp(L,[0,L[i0],T],[P[0,c],A[c],P[-1,c]]) for c in range(3)],1); far=(1-np.clip((L-5.0)/1.5,0,1)); Q[:,:2]+=(S0-P)[:,:2]*(a*k*far)[:,None]; s_=T-v*u*1.4; Q[:,2]+=up*np.exp(-((L-s_)/.55)**2)*k*far*math.exp(-u*1.5)+.030*a*k*far*np.abs(np.sin(L*7-u*30))
    return Q

class Petals:
    """flower petals thrown over the crowd, turning as they fall"""
    def __init__(s,n=170,box=((-1.2,-1.0,.0),(4.4,3.2,3.6)),seed=4,size=.017):
        r=np.random.default_rng(seed); s.n=n; s.b=np.array(box,float); s.p=s.b[0]+(s.b[1]-s.b[0])*r.random((n,3)); s.v=r.uniform(.45,.85,n); s.a=r.uniform(0,6.28,(n,4)); s.w=r.uniform(1.5,5.5,(n,2)); s.sz=size*r.uniform(.7,1.35,n); q=np.array([[-1,-.1,0],[-.55,-.62,.12],[.35,-.62,.16],[1,0,.05],[.35,.62,.16],[-.55,.62,.12]]); s.q=q; m=len(q); me=bpy.data.meshes.new('petals'); me.from_pydata(np.zeros((n*m,3)).tolist(),[],[list(range(i*m,i*m+m)) for i in range(n)]); at=me.color_attributes.new('col','FLOAT_COLOR','POINT'); C=np.array([[.80,.05,.06],[.88,.80,.72],[.90,.42,.50],[.86,.62,.10],[.92,.86,.82]])[r.integers(0,5,n)]*r.uniform(.8,1.1,(n,1)); at.data.foreach_set('color',np.repeat(np.c_[C,np.ones(n)],m,0).astype(np.float32).ravel()); s.o=link(bpy.data.objects.new('petals',me)); mt,t=newmat('petal'); t.link(t.add('ShaderNodeVertexColor',layer_name='col').outputs[0],t.b.inputs['Base Color']); t.b.inputs['Roughness'].default_value=.6; me.materials.append(mt)
    def set(s,t):
        H=s.b[1][2]-s.b[0][2]; z=s.b[0][2]+((s.p[:,2]-s.b[0][2]-s.v*t)%H); p=s.p.copy(); p[:,2]=z; p[:,0]+=.10*np.sin(t*2.1+s.a[:,0])+.05*np.sin(t*3.7+s.a[:,1]); p[:,1]+=.10*np.cos(t*1.8+s.a[:,1]); a=s.a[:,2]+s.w[:,0]*t; b=s.a[:,3]+s.w[:,1]*t; ca,sa,cb,sb=np.cos(a),np.sin(a),np.cos(b),np.sin(b); q=s.q[None]*s.sz[:,None,None]; x,y,w=q[...,0],q[...,1],q[...,2]; x1=x*ca[:,None]-w*sa[:,None]; w1=x*sa[:,None]+w*ca[:,None]; y2=y*cb[:,None]-w1*sb[:,None]; w2=y*sb[:,None]+w1*cb[:,None]; V=np.stack([x1,y2,w2],-1)+p[:,None]; k=np.clip((s.b[1][2]-z)/.3,0,1); V=p[:,None]+(V-p[:,None])*k[:,None,None]; s.o.data.vertices.foreach_set('co',V.astype(np.float32).ravel()); s.o.data.update()
