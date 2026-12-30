# inside the burning building. origin = middle of the room, door towards +Y (the street), floor z=0
from street import *
from fxp import *
HX=100.0
def charred():
    def f():
        m,t=newmat('charred'); b=t.b; pos=t.add('ShaderNodeNewGeometry').outputs['Position']; dn=t.add('ShaderNodeTexNoise',inp={'Vector':pos,'Scale':14,'Detail':4}).outputs[1]; v=t.add('ShaderNodeTexVoronoi',inp={'Vector':t.add('ShaderNodeVectorMath',operation='ADD',inp={0:pos,1:t.add('ShaderNodeVectorMath',operation='SCALE',inp={0:dn,3:.085}).outputs[0]}).outputs[0],'Scale':30}); v.feature='DISTANCE_TO_EDGE'; n=t.add('ShaderNodeTexNoise',inp={'Vector':pos,'Scale':2.2,'Detail':5}).outputs[0]; cr=t.add('ShaderNodeMapRange',inp={0:v.outputs[0],1:0,2:.10}).outputs[0]
        t.link(t.add('ShaderNodeMix',data_type='RGBA',inp={0:n,6:(.012,.011,.011,1),7:(.055,.048,.043,1)}).outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.62; t.link(t.add('ShaderNodeBump',inp={'Height':cr,'Strength':.85,'Distance':.012}).outputs[0],b.inputs['Normal'])
        gl=t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:t.add('ShaderNodeMapRange',inp={0:v.outputs[0],1:0,2:.085,3:1,4:0}).outputs[0],1:t.add('ShaderNodeMapRange',inp={0:n,1:.55,2:.74}).outputs[0]}).outputs[0]; e=t.add('ShaderNodeValue'); e.name='GLOW'; e.outputs[0].default_value=1.5; b.inputs['Emission Color'].default_value=(1,.20,.004,1); t.link(t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:gl,1:e.outputs[0]}).outputs[0],b.inputs['Emission Strength'])
        try: m.cycles.emission_sampling='NONE'
        except Exception: pass
        return m
    return once('charred',f)
def beam(L,w=.22,h=.24,seed=0,seg=26):
    '''hand-cut timber, a little twisted, with worn edges'''
    r=np.random.default_rng(int(seed)%99991); ph=r.uniform(0,6.28,8); V=[];n=16; a=np.linspace(0,2*np.pi,n,endpoint=False); sq=lambda c:np.sign(c)*np.abs(c)**.42
    for i in range(seg+1): x=-L/2+L*i/seg; k=1+.05*math.sin(i*.9+ph[0])+.03*math.sin(i*2.1+ph[1]); j=.012*np.sin(3*a+i*.7+ph[2])+.010*np.sin(5*a+i*1.3+ph[3]); V.append(np.stack([0*a+x,(w/2*k+j)*sq(np.cos(a))+.015*math.sin(i*.5+ph[4]),(h/2*k+j)*sq(np.sin(a))+.02*math.sin(i*.4+ph[5])],1))
    V=np.concatenate(V); F=[[i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n][::-1] for i in range(seg) for j in range(n)]; F+=[list(range(n)),list(range(seg*n,seg*n+n))[::-1]]; return V,F
def truss(W=8,H=2.6,seed=0,w=.2):
    r=seed; P=[mv(beam(W,w,w*1.2,r),TR(0,0,0)),mv(beam(H,w,w,r+1),TR(0,0,H/2,ry=90))]; L=math.hypot(W/2,H); an=math.degrees(math.atan2(H,W/2))
    for s in (1,-1): P.append(mv(beam(L+.3,w,w*1.1,r+2+s),TR(-s*W/4,0,H/2+.05,ry=-an*s))); P.append(mv(beam(math.hypot(W/4,H*.5),w*.8,w*.8,r+5+s),TR(s*W/8,0,H*.25,ry=-an*s*1.0+0)))
    return P
class Hall:
    def __init__(s,sc,fx,night=False,x=HX):
        s.fx=fx; s.x=x; W,D,H=8.0,11.0,4.3; e=link(bpy.data.objects.new('hall_in',None)); e.location=(x,0,0); s.e=e; X=x
        fl=once('hfloor',lambda:pbr('hfloor','old_planks_02',scale=.55,box=True,tint=(.62,.52,.44))[0]); wl=once('hwall',lambda:pbr('hwall','red_brick_03',scale=.62,box=True,tint=(.62,.52,.47))[0]); 
        P=[]; r=np.random.default_rng(3); yy=-D/2
        while yy<D/2: w=r.uniform(.17,.24); P.append(mv(rbox(W,w-.008,.05,.006,1),TR(0,yy+w/2,-.025+r.uniform(-.004,.004)))); yy+=w
        add('h_floor',P,fl,parent=e); B=[mv(rbox(.3,D,H,.01,1),TR(sx*(W/2+.15),0,H/2)) for sx in (-1,1)]+[mv(rbox(W+.6,.3,H,.01,1),TR(0,-D/2-.15,H/2)),mv(rbox(W/2-.75,.3,H,.01,1),TR(-(W/4+.675),D/2+.15,H/2)),mv(rbox(W/2-.75,.3,H,.01,1),TR((W/4+.675),D/2+.15,H/2)),mv(rbox(2.1,.3,H-2.75,.01,1),TR(0,D/2+.15,2.75+(H-2.75)/2))]; add('h_wall',B,wl,parent=e)
        ch=charred(); P=[]
        for i,y in enumerate(np.linspace(-D/2+.8,D/2-.7,6)): P+=[mv(q,TR(0,y,H-.30)) for q in truss(W+.1,1.9,i*9)]
        for x_ in (-3.2,-1.6,0,1.6,3.2): P.append(mv(beam(D,.14,.16,int(x_*10)+50),TR(x_,0,H+.95-abs(x_)*.42,rz=90)))
        for sx in (-1,1):
            for y in (-3.6,-.4,2.9): P.append(mv(beam(H,.24,.24,int(y*3+sx)+80),TR(sx*2.75,y,H/2,ry=90)))
        s.beams=add('h_beams',P,ch,parent=e)
        # roof boards with burnt gaps
        P=[]; r=np.random.default_rng(8)
        for i in range(74):
            y=-D/2+D*(i+.5)/74
            for sx in (-1,1):
                if r.random()<.16: continue
                L=4.4*r.uniform(.72,1.0); an=math.degrees(math.atan2(1.85,4)); P.append(mv(rbox(L,.135,.028,.006,1),TR(sx*(L/2*math.cos(math.radians(an))+.05+(4.4-L)*.0),y,H+1.62-(L/2)*math.sin(math.radians(an))+.02,ry=an*sx,rz=r.uniform(-.8,.8))))
        add('h_boards',P,ch,parent=e)
        # clutter
        P=[mv(beam(3.4,.2,.22,61),TR(-2.2,-2.3,.55,ry=17,rz=38)),mv(beam(2.8,.18,.2,62),TR(2.3,-3.4,.75,ry=-27,rz=-22)),mv(beam(2.2,.16,.18,63),TR(2.6,.9,.12,rz=68)),mv(beam(1.6,.14,.16,64),TR(-1.6,-4.0,.10,rz=14))]; add('h_fallen',P,ch,parent=e)
        T=lambda n,l,rt=0,sc_=1:[(setattr(o,'location',o.location)) for o in inst(n,(X+l[0],l[1],l[2]),rt,sc_)]
        for n,l,rt,k in (('wooden_crate_01',(-3.1,.9,0),12,1),('wooden_crate_02',(-3.2,1.9,0),-8,1),('wooden_crate_02',(-3.05,1.0,.62),30,.8),('wine_barrel_01',(3.2,-1.0,0),20,1),('wine_barrel_01',(3.3,-2.0,0),80,1),('wooden_barrels_01',(-2.6,-4.4,0),10,1),('wooden_crate_01',(3.0,2.3,0),-14,1.1),('wooden_ladder',(-3.6,-1.4,0),90,1),('wooden_bucket_01',(1.9,1.6,0),0,1),('barrel_stove',(1.9,-4.6,0),0,1)):
            try: T(n,l,rt,k)
            except Exception as ex: print('skip',n,ex)
        debris(X,-3.4,3.4,-5,5,90,ch,3); rubble(X,-3.9,3.9,-5.3,-4.3,130,ch,5); rubble(X,-3.9,-2.7,-3.0,-1.2,50,ch,6); rubble(X,2.7,3.9,-3.4,-1.9,50,ch,7)
        # fire along the walls and in the roof
        F=fx.add; k=dict(strength=2.5)
        for i,(kd,x_,y,z,w,h) in enumerate((('flameA',-3.2,-1.7,0,2.5,4.1),('flameC',3.15,-2.2,.1,2.9,4.2),('flameB',0,-5.15,-.1,7.8,2.7),('flameC',-1.9,-4.5,0,3.2,4.3),('flameA',1.7,-4.4,0,2.9,4.6),('flameA',-2.95,.9,.55,1.3,2.3),('flameC',3.1,1.9,.5,1.4,2.2),('flameA',.1,-4.8,0,2.9,4.4))): F(kd,(X+x_,y,z),w,h,off=i*17,speed=1.0+.07*(i%3),flip=i%2==1,bot=.06,**k)
        for i,(x_,y,z,w,h) in enumerate(((-1.7,-3.9,H-.35,4.2,1.5),(1.9,-3.8,H-.35,4.2,1.6),(-2.2,-2.0,H-.30,3.4,1.2),(2.4,-.2,H-.3,3.0,1.1),(-2.6,1.6,H-.3,2.6,1.0))): F('flameB',(X+x_,y,z),w,h,off=30+i*23,flip=i%2==1,bot=.30,strength=2.2)
        s.smoke=[]
        for i,(x_,y,z,w,h,d) in enumerate(((0,-3.6,.4,9,5.4,.55),(-1.5,-1.6,.8,8,4.6,.42),(1.4,.6,1.3,7,3.6,.30))): s.smoke.append(F('smokeB',(X+x_,y,z),w,h,off=i*50,speed=.8,dens=d,amb=(.050,.026,.016),sun=(.17,.075,.030),glow=(.10,.035,.008),gh=.8,flip=i%2==1))
        # firelight
        for i,(x_,y,z,E,sz) in enumerate(((-2.8,-1.9,1.2,210,.5),(2.8,-2.6,1.3,230,.5),(0,-4.6,1.4,420,.9),(-2.5,.9,1.6,90,.4),(2.7,1.9,1.4,95,.4),(1.6,-3.6,3.6,150,.5))): fx.light((X+x_,y,z),E,sz,seed=i)
        if not night: a=bpy.data.lights.new('door','AREA'); a.energy=260; a.size=2.0; a.color=(.80,.90,1.0); o=link(bpy.data.objects.new('door',a)); o.location=(X,D/2+1.0,2.3); o.rotation_euler=(Vector((0,1,.35))).to_track_quat('Z','Y').to_euler(); o.visible_glossy=False; s.door=o
        card((X,D/2+.2,1.55),(X,0,1.4),2.0,2.9,(.80,.90,1.0) if not night else (1,.55,.25),2.2 if not night else 1.2); card((X-3.9,1.5,1.6),(X,.8,1.4),2.6,2.6,(1,.45,.12),1.3); card((X+3.9,1.5,1.6),(X,.8,1.4),2.6,2.6,(1,.45,.12),1.3)
        fx.embers([(X-3.4,-5,.1),(X+3.4,3,2.2)],150,seed=2,up=1.1,size=.0045)
def debris(X,x0,x1,y0,y1,n,mat,seed=0,smin=.03,smax=.16):
    r=np.random.default_rng(seed); P=[]
    for i in range(n): L=r.uniform(smin,smax)*(2.6 if r.random()<.35 else 1); P.append(mv(beam(L,r.uniform(.02,.06),r.uniform(.015,.05),i+300,3),TR(r.uniform(x0,x1),r.uniform(y0,y1),.03,rz=r.uniform(0,180),ry=r.uniform(-8,8))))
    e=add('debris',P,mat); e.location=(X,0,0); return e

def rubble(X,x0,x1,y0,y1,n,mat,seed=0,hmax=.42):
    """a heap of burning timber the flames stand in"""
    r=np.random.default_rng(seed); P=[]
    for i in range(n):
        u,v=r.random(2); h=hmax*math.sin(math.pi*v)*r.random()**.7; L=r.uniform(.25,1.0); P.append(mv(beam(L,r.uniform(.05,.13),r.uniform(.05,.12),i*3+seed,4),TR(x0+(x1-x0)*u,y0+(y1-y0)*v,.05+h,rz=r.uniform(0,180),ry=r.uniform(-28,28))))
    e=add('rubble',P,mat); e.location=(X,0,0); return e

def card(loc,look,w,h,col,power):
    """soft bright panel that only polished metal and glass can see"""
    m,t=newmat('card'); t.n.remove(t.b); u=t.add('ShaderNodeSeparateXYZ',inp={0:t.add('ShaderNodeUVMap',uv_map='UVMap').outputs[0]}); f=lambda i:t.add('ShaderNodeMath',operation='SINE',inp={0:t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:u.outputs[i],1:math.pi}).outputs[0]}).outputs[0]; k=t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:f(0),1:f(1)}).outputs[0]; t.link(t.add('ShaderNodeEmission',inp={0:col+(1,),1:t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:k,1:power}).outputs[0]}).outputs[0],t.out.inputs[0]); o=mesh('card',[(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[(0,1,2,3)],m); u=o.data.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',[0,0,1,0,1,1,0,1]); o.location=loc; o.rotation_euler=(Vector(loc)-Vector(look)).to_track_quat('Z','Y').to_euler()
    for a in ('camera','diffuse','transmission','volume_scatter','shadow'): setattr(o,'visible_'+a,False)
    try: m.cycles.emission_sampling='NONE'
    except Exception: pass
    return o
