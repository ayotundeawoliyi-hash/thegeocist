# the foot bellows, the air hose, the slate, the medal
from kit import *
import kit, math, numpy as np
_L={}
def once(k,f):
    if k not in _L: _L[k]=f()
    return _L[k]
def wood(name='bw_wood',tex='old_planks_02',tint=(.80,.62,.45),scale=1.4,rough=.55,coat=.0,hsv=None):
    def f():
        m,t=pbr(name,tex,scale=scale,tint=tint,box=True,hsv=hsv); t.b.inputs['Coat Weight'].default_value=coat; return m
    return once(name,f)
def brass(): return once('p_brass',lambda:metal('p_brass',(.80,.53,.19),.22,.35,6,dents=.4))
def iron(): return once('p_iron',lambda:metal('p_iron',(.10,.095,.09),.42,.5,8))
def bleather(): return once('p_blea',lambda:leather('p_blea',base=(.105,.045,.020),worn=(.30,.16,.08),rough=.42,scale=5,wear=1.0))
def rbox(sx,sy,sz,r=.006,seg=3):
    '''rounded box V,F centred at the origin'''
    import bmesh; bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); 
    for v in bm.verts: v.co=Vector((v.co.x*sx,v.co.y*sy,v.co.z*sz))
    bmesh.ops.bevel(bm,geom=bm.edges[:],offset=r,segments=seg,profile=.5,affect='EDGES'); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]); bm.verts.index_update(); V=np.array([v.co[:] for v in bm.verts]); F=[[v.index for v in f.verts] for f in bm.faces]; bm.free(); return V,F
def add(name,parts,mat,smooth=True,parent=None,angle=35):
    '''parts: list of (V,F) with python-list faces, metres'''
    vs=[];fs=[];k=0
    for V,F in parts:
        vs.append(np.asarray(V,float)); fs+=[[int(i)+k for i in f] for f in F]; k+=len(V)
    me=bpy.data.meshes.new(name); me.from_pydata(np.concatenate(vs).tolist(),[],fs); me.materials.append(mat); 
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(angle))
    me.update(); o=link(bpy.data.objects.new(name,me)); 
    if parent: o.parent=parent
    return o
def mv(P,T): V,F=P; V=np.c_[np.asarray(V,float),np.ones(len(V))]@np.array(T).T; return V[:,:3],F
def TR(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1): return Matrix.Translation((x,y,z))@Euler([math.radians(a) for a in (rx,ry,rz)]).to_matrix().to_4x4()@Matrix.Scale(s,4)
def turn(prof,n=40,axis='z'):
    P=np.asarray(prof,float); th=np.linspace(0,2*np.pi,n,endpoint=False); V=np.stack([(P[:,1][:,None]*np.cos(th)).ravel(),(P[:,1][:,None]*np.sin(th)).ravel(),np.repeat(P[:,0],n)],1); F=[[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(len(P)-1) for j in range(n)]
    if axis=='y': V=V[:,[0,2,1]]*[1,-1,1]
    if axis=='x': V=V[:,[2,1,0]]*[1,1,-1]
    return V,F
class Bellows:
    '''two hinged foot boards over leather bellows, brass valve chest, hand rail.
    origin on the ground under the middle, toes point to -Y'''
    HY=.165; BL=.35; BW=.150; X=.092; BASE=.075; TH=.020; GAP=.016
    def __init__(s,rail=True):
        s.root=link(bpy.data.objects.new('bellows',None)); r=s.root; W=wood('bw_wood','old_planks_02',(.92,.66,.44),1.5,coat=.12); W2=wood('bw_wood2','dark_planks',(1.5,1.05,.70),2.2,coat=.2); B=brass(); I=iron(); L=bleather()
        P=[]
        for k in range(5): y=-.30+.118*k+.0; P.append(mv(rbox(.62,.112,.034,.006),TR(.002*(-1)**k,y+.03,.055,rz=.25*(-1)**k)))
        P+= [mv(rbox(.05,.62,.038,.006),TR(x,-.03,.019)) for x in (-.24,.24)]; add('bw_base',P,W,parent=r)
        # iron straps and screws
        P=[mv(rbox(.026,.60,.005,.002),TR(x,-.034,.0745)) for x in (-.285,.285)]; scr=[mv(turn([(0,.0001),(.003,.004),(.0015,.0068),(0,.007)][::-1] and [(0,.007),(.0025,.006),(.0036,.003),(.0038,.0001)],14),TR(x,y,.077)) for x in (-.285,.285) for y in np.linspace(-.29,.225,6)]; add('bw_iron',P+scr,I,parent=r)
        # side cheeks that carry the hinge
        P=[mv(rbox(.022,.10,.075,.008),TR(x,s.HY+.012,s.BASE+.034)) for x in (-.185,0,.185)]; add('bw_cheek',P,W2,parent=r); add('bw_pin',[mv(turn([(-.20,.0001),(-.20,.0075),(-.196,.009),(.196,.009),(.20,.0075),(.20,.0001)],20,'x'),TR(0,s.HY+.010,s.BASE+.036))],B,parent=r)
        # valve chest in front with outlet and gauge
        P=[mv(rbox(.30,.085,.075,.012),TR(0,-.262,s.BASE+.037))]; add('bw_chest',P,W2,parent=r)
        P=[mv(rbox(.31,.012,.012,.003),TR(0,-.262+dy,s.BASE+.075)) for dy in (-.036,.036)]+[mv(turn([(0,.0001),(0,.046),(.006,.050),(.012,.050),(.016,.044),(.018,.030),(.046,.027),(.050,.034),(.060,.035),(.066,.031),(.072,.031),(.078,.035),(.090,.035),(.094,.029),(.094,.0001)],44,'y'),TR(0,-.304,s.BASE+.036))]
        P+=[mv(turn([(0,.0055),(.003,.005),(.0045,.003),(.0048,.0001)],14,'y'),TR(.040*math.cos(a),-.316,s.BASE+.036+.040*math.sin(a))) for a in np.linspace(0,2*np.pi,8,endpoint=False)]
        P+=[mv(turn([(0,.030),(.010,.030),(.014,.026),(.030,.024),(.036,.020),(.040,.010),(.041,.0001)],30),TR(x,-.262,s.BASE+.074)) for x in (-.10,.10)]; add('bw_brass',P,B,parent=r)
        # brass plate with letters
        s.plate(r)
        # foot boards
        s.board=[]; s.bag=[]
        for sg in (1,-1):
            h=link(bpy.data.objects.new('bw_hinge',None)); h.parent=r; h.location=(sg*s.X,s.HY,s.BASE+.036); P=[mv(rbox(s.BW,s.BL,s.TH,.006),TR(0,-s.BL/2+.004,s.GAP-.0+.004))]; add('bw_board',P,W,parent=h)
            P=[mv(rbox(s.BW*.86,.016,.006,.0025),TR(0,-.055-.052*i,s.GAP+.016)) for i in range(6)]; add('bw_grip',P,L,parent=h); P=[mv(rbox(.020,.075,.006,.002),TR(x,-.030,s.GAP+.0165)) for x in (-.045,.045)]+[mv(turn([(-.026,.0001),(-.026,.0125),(.026,.0125),(.026,.0001)],18,'x'),TR(x,.010,0)) for x in (-.045,.045)]+[mv(rbox(s.BW+.006,.010,.030,.003),TR(0,-s.BL+.002,s.GAP+.004))]; add('bw_hw',P,B,parent=h); s.board.append(h)
            me=bpy.data.meshes.new('bw_bag'); o=link(bpy.data.objects.new('bw_bag',me)); o.parent=r; o.location=h.location; V,F,UV=s.bagmesh(.3); me.from_pydata(V.tolist(),[],F.tolist()); me.materials.append(L); u=me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',UV[F].ravel()); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); s.bag.append(o)
        s.rail=None
        if rail:
            P=[]; 
            for x in (-.255,.255): P.append(mv(turn([(0,.026),(.02,.028),(.05,.020),(.10,.0145),(.42,.0125),(.445,.0175),(.47,.0125),(.80,.0125),(.83,.018),(.86,.0001)],24),TR(x,-.268,.07,rx=6)))
            add('bw_post',P,once('p_ironp',lambda:metal('p_ironp',(.020,.034,.028),.36,.55,7,dents=.5)),parent=r); top=.07+.835*math.cos(math.radians(6)); s.railp=np.array([0,-.268-.835*math.sin(math.radians(6))*-1*-1,top]); q=s.railp; P=[mv(turn([(-.33,.0001),(-.33,.012),(-.32,.019),(-.30,.0205),(-.27,.0185),(0,.0190),(.27,.0185),(.30,.0205),(.32,.019),(.33,.012),(.33,.0001)],24,'x'),TR(*q))]; add('bw_rail',P,W,parent=r)
            P=[mv(turn([(-.022,.0001),(-.022,.023),(-.018,.0245),(.018,.0245),(.022,.023),(.022,.0001)],24,'x'),TR(x,q[1],q[2])) for x in (-.255,.255)]+[mv(turn([(-.012,.0001),(-.012,.0215),(.012,.0215),(.012,.0001)],24,'x'),TR(x,q[1],q[2])) for x in (-.325,.325)]+[mv(turn([(0,.034),(.012,.036),(.020,.030)],24),TR(x,-.268,.072)) for x in (-.255,.255)]; add('bw_railbr',P,B,parent=r)
        s.set(0,.6)
    def plate(s,r):
        cu=bpy.data.curves.new('t','FONT'); cu.body='FIRE BRIGADE\n1878'; cu.size=.017; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=.0007; cu.space_line=1.05; cu.font=font('slab'); o=link(bpy.data.objects.new('bw_txt',cu)); o.location=(-.0,-.262-.0,0); o.parent=r; o.location=(0,-.262,s.BASE+.0765); o.rotation_euler=(0,0,0); o.data.materials.append(iron()); add('bw_plate',[mv(rbox(.13,.052,.004,.0015),TR(0,-.262,s.BASE+.0745))],brass(),parent=r)
    def bagmesh(s,u,N=6):
        th=.0+u*math.radians(23); w,l=s.BW*.92,s.BL*.93; r0=.03; pts=[]
        # outline (rounded rectangle) from the hinge corner round the toe
        def ol(d):
            q=[]; W=w/2+d; T=l+d; r=r0+d; q+=[(W,.012)]+[(W,y) for y in np.linspace(.05,T-r,9)]+[(W-r+r*math.cos(a),T-r+r*math.sin(a)) for a in np.linspace(0,np.pi/2,6)][1:]+[(x,T) for x in np.linspace(W-r,-W+r,8)][1:-1]+[(-W+r-r*math.sin(a),T-r+r*math.cos(a)) for a in np.linspace(0,np.pi/2,6)]+[(-W,y) for y in np.linspace(T-r,.05,9)][1:]+[(-W,.012)]; return np.array(q)
        K=2*N; lv=[]; z0=-.030
        for k in np.linspace(0,K,K*3+1):
            f=k%2; tri=1-abs(f-1); d=.004+.017*(.5-.5*math.cos(np.pi*tri))**.7-.002; o=ol(d); a=th*k/K; y=-o[:,1]*math.cos(a); z=o[:,1]*math.sin(a)+z0+(s.GAP-.004-z0)*k/K+.0; wr=.0012*np.sin(o[:,1]*90+k*2.1)+.0012*np.sin(o[:,0]*120+k); lv.append(np.stack([o[:,0]+wr,y,z+wr*.5],1))
        V=np.concatenate(lv); m=len(lv[0]); F=np.array([[i*m+j,i*m+j+1,(i+1)*m+j+1,(i+1)*m+j] for i in range(len(lv)-1) for j in range(m-1)]); UV=np.array([[j/m*3,i/len(lv)] for i in range(len(lv)) for j in range(m)]); return V,F,UV
    def set(s,l,r):
        '''0 = pressed flat, 1 = full of air'''
        s.u=(l,r)
        for u,h,b in zip((l,r),s.board,s.bag):
            h.rotation_euler=(-math.radians(23)*u,0,0); V,_,_=s.bagmesh(u); b.data.vertices.foreach_set('co',V.astype(np.float32).ravel()); b.data.update()
    def sole(s,side,u,back=.045):
        '''world matrix of the board top where the boot heel stands'''
        sg=1 if side=='L' else -1; h=Matrix.Translation((sg*s.X,s.HY,s.BASE+.036))@Matrix.Rotation(-math.radians(23)*u,4,'X'); return s.root.matrix_world@h@Matrix.Translation((0,-back,s.GAP+.021))
    def outlet(s): return s.root.matrix_world@Vector((0,-.395,s.BASE+.036))
def font(kind='slab'):
    import glob; pats={'slab':['*Rye*','*Slab*Bold*','*erif*Bold*'],'serif':['*erif*Bold*']}
    for p in pats[kind]:
        for g in (S+'/bl/fire/fonts/'+p,'/usr/share/fonts/**/'+p):
            x=[q for q in glob.glob(g,recursive=True) if q.endswith(('ttf','otf'))]
            if x: return bpy.data.fonts.load(x[0],check_existing=True)
    return None
class Hose:
    '''rubber-canvas air hose with a wire spiral; a swell of air runs along it with every stomp'''
    def __init__(s,P,r=.0215,step=.0052,seg=14,wet=0,name='hose',coup=True):
        s.P=np.asarray(P,float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(s.P,axis=0),axis=1))]; n=int(L[-1]/step); s.s=np.linspace(0,L[-1],n); s.C=np.stack([np.interp(s.s,L,s.P[:,k]) for k in range(3)],1); s.r=r; s.seg=seg; s.L=L[-1]
        T=np.gradient(s.C,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); A=np.cross(T,[0,0,1.]); bad=np.linalg.norm(A,axis=1)<.15; A[bad]=np.cross(T[bad],[0,1.,0]); A/=np.linalg.norm(A,axis=1,keepdims=True); 
        for i in range(1,n):
            if (A[i]*A[i-1]).sum()<0: A[i]*=-1
        s.A=A; s.B=np.cross(T,A); th=np.linspace(0,2*np.pi,seg,endpoint=False); s.th=th; i=np.arange(n-1)[:,None]; j=np.arange(seg)[None]; F=np.stack([i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j],-1).reshape(-1,4)
        s.o=npmesh(name,s.verts([]),F,once('hose_mat',s.mat),scale=1,uv=np.stack([np.repeat(s.s/(2*np.pi*r),seg),np.tile(np.arange(seg)/seg,n)],1)); 
        if coup: add(name+'_cp',[mv(turn([(-.035,.0001),(-.035,r*1.25),(-.028,r*1.42),(-.006,r*1.42),(-.002,r*1.2),(.002,r*1.2),(.006,r*1.42),(.028,r*1.42),(.035,r*1.25),(.035,.0001)],30,'x'),frame_m(s.C[k],s.C[min(k+3,n-1)]-s.C[max(k-3,0)])) for k in ([7]+[int(q/step) for q in np.arange(5.2,s.L-.5,5.2)])],brass())
    def verts(s,pulses,amp=.36,w=.13,rib=.0034,pitch=.031,seedflat=0):
        r=np.full(len(s.s),s.r)
        for p,a in pulses: r=r+s.r*amp*a*np.exp(-((s.s-p)/w)**2)
        rr=r[:,None]+rib*np.maximum(0,np.cos(2*np.pi*(s.s[:,None]/pitch)+s.th[None]))**2.5; V=s.C[:,None]+rr[...,None]*(np.cos(s.th)[None,:,None]*s.A[:,None]+np.sin(s.th)[None,:,None]*s.B[:,None]); lift=(r-s.r)[:,None]*.9; V[...,2]+=lift; return V.reshape(-1,3)
    def set(s,pulses,**k): s.o.data.vertices.foreach_set('co',s.verts(pulses,**k).astype(np.float32).ravel()); s.o.data.update()
    def mat(s):
        m,t=newmat('hose_mat'); b=t.b; uv=t.add('ShaderNodeUVMap',uv_map='UVMap').outputs[0]; o=t.add('ShaderNodeTexCoord').outputs['Object']; n=t.add('ShaderNodeTexNoise',inp={'Vector':o,'Scale':7,'Detail':7,'Roughness':.65}).outputs[0]; n2=t.add('ShaderNodeTexNoise',inp={'Vector':o,'Scale':90,'Detail':4}).outputs[0]
        c=t.add('ShaderNodeMix',data_type='RGBA',inp={0:t.add('ShaderNodeMapRange',inp={0:n,1:.38,2:.70}).outputs[0],6:(.050,.034,.024,1),7:(.17,.105,.062,1)}).outputs[2]; c=t.add('ShaderNodeMix',data_type='RGBA',inp={0:t.add('ShaderNodeMapRange',inp={0:n2,1:.52,2:.72,3:0,4:.5}).outputs[0],6:c,7:(.25,.19,.13,1)}).outputs[2]; t.link(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.50; b.inputs['Coat Weight'].default_value=.15; b.inputs['Coat Roughness'].default_value=.3
        w=t.add('ShaderNodeTexWave',inp={'Vector':t.add('ShaderNodeMapping',inp={'Vector':uv,'Scale':(26,20,1)}).outputs[0],'Scale':1.0}).outputs[1]; t.link(t.add('ShaderNodeBump',inp={'Height':t.add('ShaderNodeMath',operation='ADD',inp={0:w,1:n2}).outputs[0],'Strength':.25,'Distance':.002}).outputs[0],b.inputs['Normal']); return m
def frame_m(p,d): d=Vector(d).normalized(); q=d.to_track_quat('X','Z'); return Matrix.Translation(Vector(p))@q.to_matrix().to_4x4()
def curve(P,n=14): return catmull(P,n)
def ground_hose(P,z=.024): return catmull([[p[0],p[1],(p[2] if len(p)>2 else z)] for p in P],16)
class Slate:
    '''school slate in a wooden frame, chalk writing'''
    def __init__(s,w=.36,h=.46):
        from PIL import Image,ImageDraw,ImageFont; p=S+'/bl/fire/gen/slate.png'; W,H=900,1150
        if not os.path.exists(p):
            import glob; r=np.random.default_rng(3); b=np.zeros((H,W),np.float32); im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im); f=lambda z:ImageFont.truetype(S+'/bl/fire/fonts/chalk.ttf',z)
            for y,tx,z in ((150,'1 PULL',150),(330,'MORE AIR',142),(690,'3 PULLS',150),(890,'HELP!',210)): d.text((W//2,y),tx,font=f(z),fill=255,anchor='mm')
            d.line((90,505,820,492),fill=230,width=9); import cv2; a=np.asarray(im).astype(np.float32)/255; dx=cv2.resize(r.normal(size=(60,46)).astype(np.float32),(W,H),interpolation=2)*2.2; dy=cv2.resize(r.normal(size=(60,46)).astype(np.float32),(W,H),interpolation=2)*2.2; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); a=cv2.remap(a,xx+dx,yy+dy,1); g=cv2.GaussianBlur(r.random((H,W)).astype(np.float32),(0,0),1.1); g=(g-g.min())/(g.max()-g.min()); a=a*np.clip((g-.30)*3.2,0,1); sm=cv2.GaussianBlur(a,(0,0),26)*.35+.06*cv2.resize(r.random((9,7)).astype(np.float32),(W,H),interpolation=2); bg=np.array([.040,.044,.050]); o=bg+(np.array([.86,.86,.82])-bg)*np.clip(a*.95+sm,0,1)[...,None]; Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).save(p)
        m,t=newmat('slate'); t.link(t.add('ShaderNodeTexImage',image=img(p,'sRGB'),inp={'Vector':t.add('ShaderNodeUVMap',uv_map='UVMap').outputs[0]}).outputs[0],t.b.inputs['Base Color']); t.b.inputs['Roughness'].default_value=.62; s.root=link(bpy.data.objects.new('slate',None)); o=mesh('slate_f',[(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[(0,1,2,3)],m); u=o.data.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',[0,0,1,0,1,1,0,1]); o.parent=s.root
        W_=wood('slate_wood','weathered_brown_planks',(1.0,.72,.48),3.0); P=[mv(rbox(.034,.020,h+.066,.005),TR(x,.002,0)) for x in (-w/2-.013,w/2+.013)]+[mv(rbox(w+.0,.019,.034,.005),TR(0,.002,z)) for z in (-h/2-.013,h/2+.013)]+[mv(rbox(w+.01,.006,h+.01,.002),TR(0,.008,0))]; add('slate_w',P,W_,parent=s.root); add('slate_n',[mv(turn([(0,.0055),(.003,.004),(.004,.0001)],12,'y'),TR(x,-.010,z)) for x in (-w/2-.013,w/2+.013) for z in (-h/2-.013,h/2+.013)],iron(),parent=s.root)
def medal(name='medal',s=1.0):
    '''bronze-gold star medal on a red-and-cream ribbon with a pin bar; face -Y, hangs from the origin'''
    r=link(bpy.data.objects.new(name,None)); G=once('m_gold',lambda:metal('m_gold',(.95,.66,.20),.16,.25,30,dents=.3)); 
    m,t=once('m_rib',lambda:(newmat('m_rib'))); 
    if not t.b.inputs['Base Color'].links:
        u=t.add('ShaderNodeSeparateXYZ',inp={0:t.add('ShaderNodeTexCoord').outputs['Object']}).outputs[0]; a=t.add('ShaderNodeMath',operation='ABSOLUTE',inp={0:u}).outputs[0]; k=t.add('ShaderNodeMath',operation='LESS_THAN',inp={0:a,1:.0042}).outputs[0]; k2=t.add('ShaderNodeMath',operation='GREATER_THAN',inp={0:a,1:.0135}).outputs[0]; k=t.add('ShaderNodeMath',operation='ADD',inp={0:k,1:k2}).outputs[0]; t.link(t.add('ShaderNodeMix',data_type='RGBA',inp={0:k,6:(.50,.018,.022,1),7:(.82,.74,.58,1)}).outputs[2],t.b.inputs['Base Color']); t.b.inputs['Roughness'].default_value=.45; t.b.inputs['Sheen Weight'].default_value=.6
        w=t.add('ShaderNodeTexWave',inp={'Vector':t.add('ShaderNodeTexCoord').outputs['Object'],'Scale':420}); w.bands_direction='Z'; t.link(t.add('ShaderNodeBump',inp={'Height':w.outputs[1],'Strength':.3,'Distance':.0004}).outputs[0],t.b.inputs['Normal'])
    n=14; q=np.array([[x,.0010*math.sin(z*160)-.001*math.cos(x*140),z] for z in np.linspace(-.002,-.040,n) for x in np.linspace(-.0165,.0165,9)*1.0]); F=[[i*9+j,i*9+j+1,(i+1)*9+j+1,(i+1)*9+j] for i in range(n-1) for j in range(8)]; o=add(name+'_r',[(q,F),(q+[0,.0012,0],[f[::-1] for f in F])],m,parent=r)
    P=[mv(rbox(.040,.004,.0075,.0018),TR(0,-.001,0)),mv(rbox(.036,.004,.0055,.0015),TR(0,-.001,-.041))]; ring=[[.0048*math.cos(a),0,-.0485+.0048*math.sin(a)] for a in np.linspace(0,2*np.pi,24,endpoint=False)]; v,f,_=tube(np.array(ring),.0009,8,closed=True); P.append((v,f.tolist()))
    c=np.array([0,-.001,-.0725]); R=.0195; th=np.linspace(0,2*np.pi,96,endpoint=False); L=[(R*.0,.0034),(R*.30,.0034),(R*.33,.0024),(R*.62,.0024),(R*.66,.0034),(R*.72,.0034),(R*.76,.0022),(R*.90,.0022),(R*.94,.0034),(R*1.0,.0030),(R*1.02,.0018),(R*1.02,-.0015),(0,-.0015)]; V=np.array([[c[0]+a*math.cos(x),c[1]-h,c[2]+a*math.sin(x)] for a,h in L for x in th]); n=96; P.append((V,[[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(len(L)-1) for j in range(n)]))
    st=[]; 
    for k in range(10): a=math.pi/2+k*math.pi/5; q=R*(.60 if k%2==0 else .25); st.append([c[0]+q*math.cos(a),c[1]-.0026,c[2]+q*math.sin(a)])
    V=np.array(st+[[c[0],c[1]-.0056,c[2]]]); P.append((V,[[k,(k+1)%10,10] for k in range(10)])); add(name+'_g',P,G,parent=r,angle=25); r.scale=(s,)*3; return r
