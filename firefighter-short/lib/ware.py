# the brick rope-and-grain store that burns at night: doorway at x=0, facade at y=-6.4, big slate roof that sags and comes down
from street import *
from hall import charred,beam,rubble,card
from fxp import *
from mathutils.geometry import tessellate_polygon
FY=-6.4; EA=4.15; HD=4.3; RISE=4.6; WX=4.5
def arch(x,z0,w,h,rise=.35,n=10): a=np.linspace(0,math.pi,n+1); return [[x-w/2,z0],[x+w/2,z0]]+[[x+w/2*math.cos(q),z0+h-rise+rise*math.sin(q)] for q in a]
def wall_holes(name,x0,x1,z0,z1,holes,mat,y=FY,depth=.36,rmat=None,top=None):
    out=[[x0,z0],[x1,z0],[x1,z1]]+([list(p) for p in top] if top else [])+[[x0,z1]]; L=[out]+[h[::-1] for h in holes]; P=[Vector((p[0],p[1],0)) for l in L for p in l]; T=tessellate_polygon([[Vector((p[0],p[1],0)) for p in l] for l in L]); V=[(p.x,y,p.y) for p in P]; F=[]
    for t in T: a,b,c=[P[i] for i in t]; F.append(t if (b-a).cross(c-a).z<0 else (t[0],t[2],t[1]))
    F=[(f[0],f[2],f[1]) for f in F]; o=mesh(name,V,F,mat); RV=[];RF=[]
    for h in holes:
        k=len(RV); n=len(h); RV+=[(p[0],y,p[1]) for p in h]+[(p[0],y-depth,p[1]) for p in h]; RF+=[(k+i,k+(i+1)%n,k+n+(i+1)%n,k+n+i) for i in range(n)]
    mesh(name+'_rev',RV,RF,rmat or mat); return o
class Warehouse:
    def __init__(s,fx,sc):
        s.fx=fx; W=wallmat('brick2'); ST=wallmat('stone'); I=iron(); door=arch(0,.10,2.3,3.15,.42); wins=[arch(x,1.25,1.45,1.95,.30) for x in (-3.0,3.0)]; loft=[]
        s.wall=wall_holes('w_front',-WX,WX,0,EA,[door]+wins+loft,W); P=[]
        for sx in (-1,1): P+=[mv(rbox(.44,.12,.42,.02),TR(sx*(WX-.18),FY+.05,.21+.42*k)) for k in range(10)]
        for x in (-3,3): P+=[mv(rbox(1.75,.26,.13,.02),TR(x,FY+.06,1.19)),mv(rbox(.30,.10,.44,.02),TR(x,FY+.03,3.30))]
        P+=[mv(rbox(.36,.12,.50,.02),TR(0,FY+.04,3.40)),mv(rbox(2*WX,.20,.30,.02),TR(0,FY+.05,.15)),mv(rbox(2*WX+.1,.30,.16,.02),TR(0,FY+.07,EA-.02)),mv(rbox(2*WX+.1,.22,.12,.02),TR(0,FY+.05,EA-.16))]; add('w_stone',P,ST)
        # iron windows, broken panes
        P=[];G=[]; r=np.random.default_rng(4)
        for x in (-3,3):
            P+=[mv(rbox(.045,.05,1.93,.006),TR(x+dx,FY-.16,2.22)) for dx in (-.70,-.35,0,.35,.70)]+[mv(rbox(1.45,.05,.045,.006),TR(x,FY-.16,1.27+.37*k)) for k in range(6)]
        add('w_iron',P,I)
        # doors, swung open against the wall, with straps
        for sx in (-1,1):
            P=[mv(rbox(.185,.05,2.62,.008),TR(sx*(1.20+.10+.19*k),FY+.10,1.44)) for k in range(6)]; add('w_door',P,once('w_doorw',lambda:pbr('w_doorw','weathered_brown_planks',scale=.8,box=True,tint=(.42,.55,.50))[0])); add('w_strap',[mv(rbox(1.08,.02,.07,.004),TR(sx*1.78,FY+.135,z)) for z in (.55,1.45,2.40)]+[mv(turn([(0,.0001),(0,.022),(.014,.018),(.016,.0001)],12,'y'),TR(sx*(1.35+.22*k),FY+.142,z,rx=180)) for k in range(5) for z in (.55,1.45,2.40)],I)
        # sign and hoist
        sg=paint('sign_dark',(.030,.050,.040),wear=.8); add('w_sign',[mv(rbox(4.6,.05,.44,.01),TR(0,FY+.12,3.80))],sg); text('ROPE & GRAIN STORE',.25,(0,FY+.155,3.80),gilt(),None,.006,'Playfair',rot=(90,0,180),bevel=.002)
        # sides, back, floor
        dk=once('w_dark',lambda:pbr('w_dark','red_brick_03',scale=.6,box=True,tint=(.35,.28,.25))[0]); D=2*HD
        mesh('w_box',[(-WX,FY,0),(-WX,FY-D,0),(-WX,FY-D,EA),(-WX,FY,EA),(-WX,FY-HD,EA+RISE),(WX,FY,0),(WX,FY-D,0),(WX,FY-D,EA),(WX,FY,EA),(WX,FY-HD,EA+RISE)],[(0,1,2,4,3),(5,8,9,7,6),(1,6,7,2)],W); mesh('w_floor',[(-WX,FY,.12),(WX,FY,.12),(WX,FY-D,.12),(-WX,FY-D,.12)],[(0,1,2,3)],once('w_fl',lambda:pbr('w_fl','burned_ground_01',scale=.6,box=True)[0])); add('w_inner',[mv(rbox(2*WX-.1,.05,EA,.01,1),TR(0,FY-D+.2,EA/2))],dk)
        s.roof(); s.fire()
    def roof(s):
        R=roof(); ch=charred(); s.pan=[]; r=np.random.default_rng(12); L=math.hypot(HD,RISE); an=math.atan2(RISE,HD); nx,ny=11,6; dx=2*WX/nx; dl=L/ny
        def slab(name,V,F,mat,c,kind): o=mesh(name,[tuple(np.array(v)-c) for v in V],F,mat); o.location=c; s.pan.append(dict(o=o,c=np.array(c,float),k=kind,ax=r.normal(size=3),w=r.uniform(1.0,4.2),u=r.random(),dr=r.normal(size=3)*[.5,.4,0])); return o
        for sd in (1,-1):
            for i in range(nx):
                for j in range(ny):
                    x0=-WX+dx*i-.01; x1=x0+dx+.02; l0=j*dl-.02; l1=(j+1)*dl+.03; f=lambda x,l,h:(x,(FY+.10-l*math.cos(an)) if sd>0 else (FY-2*HD-.10+l*math.cos(an)),EA+.10+l*math.sin(an)+h); q=[f(x0,l0,0),f(x1,l0,0),f(x1,l1,0),f(x0,l1,0)]; n=np.array([0,sd*math.sin(an),math.cos(an)])*.055; V=q+[tuple(np.array(p)+n) for p in q]; F=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]; F=F if sd>0 else [f_[::-1] for f_ in F]; c=np.mean(V,0); hole=(sd>0 and (i,j) in ((4,4),(5,5),(6,4),(3,5),(8,4),(7,5)))
                    o=slab('r_slate',V,F,R,c,'slate'); uv=o.data.uv_layers.new(name='UVMap'); vv=np.array(V); U=np.stack([vv[:,0]*.5,np.r_[[l0,l0,l1,l1]*2]*.5],1); uv.data.foreach_set('uv',np.concatenate([U[list(f_)] for f_ in F]).ravel())
                    if hole: o.scale=(0,0,0); s.pan[-1]['hole']=True
        for i in range(8):   # rafters and ridge
            x=-WX+.35+(2*WX-.7)*i/7
            for sd in (1,-1): V,F=mv(beam(L*1.0,.12,.17,i*5+sd,14),TR(x,(FY+.05-HD/2) if sd>0 else FY-2*HD+HD/2-.05,EA+RISE/2,rx=0,rz=90)@Euler((0,an*sd,0)).to_matrix().to_4x4()); c=V.mean(0); slab('r_raft',V,F,ch,c,'raft')
        for k in range(3): V,F=mv(beam(3.05,.18,.22,90+k),TR(-3+3*k,FY-HD,EA+RISE+.02)); slab('r_ridge',V,F,ch,V.mean(0),'ridge')
        for k in range(4): V,F=mv(beam(2*HD,.22,.26,70+k),TR(-3.4+2.27*k,FY-HD,EA+.0,rz=90)); slab('r_tie',V,F,ch,V.mean(0),'tie')
    def sag(s,t,t_sag=1e9,t_fall=1e9):
        """before t_fall the middle sinks and shakes; after it the pieces drop one after the other"""
        a=np.clip((t-t_sag)/2.6,0,1); a=a*a*(3-2*a)
        for i,p in enumerate(s.pan):
            c=p['c']; m=(1-(c[0]/WX)**2)*np.clip((c[2]-EA)/RISE,0,1); jit=.012*a*math.sin(t*37+i*1.7)+.010*a*math.sin(t*23+i*2.9); q=c+np.array([0,0,-.50*a*m+jit*m]); R=Matrix.Rotation(.10*a*m*math.sin(i*2.3),3,'X')@Matrix.Rotation(.12*a*c[0]/WX*(c[2]-EA)/RISE,3,'Y'); td=t_fall+.10*abs(c[0])+.16*p['u']+(.10 if p['k']!='slate' else 0)+.10*(1-m); u=t-td
            if u>0: q=q+np.array([p['dr'][0]*u,p['dr'][1]*u,-4.9*u*u*1.05-.5*u]); ax=Vector(p['ax']).normalized(); R=Matrix.Rotation(p['w']*u,3,ax)@R; q[2]=max(q[2],.35)
            p['o'].matrix_world=Matrix.Translation(Vector(q))@R.to_4x4()@Matrix.Scale(0 if p.get('hole') else 1,4)
    def fire(s):
        F=s.fx.add; y=FY; k=dict(strength=2.6)
        for i,(kd,x,yy,z,w,h) in enumerate((('flameC',-3.0,y-.9,.6,2.6,3.6),('flameA',3.0,y-.9,.6,2.6,3.6),('flameB',0,y-4.6,.1,8.6,3.6),('flameA',-1.15,y-2.6,.1,2.2,3.9),('flameC',1.25,y-3.0,.1,2.4,4.0),('flameA',-2.2,y-3.8,.1,2.6,4.4),('flameC',2.4,y-3.6,.1,2.6,4.4))): F(kd,(x,yy,z),w,h,off=i*19,speed=1.02,flip=i%2==1,bot=.05,**k)
        s.top=[]
        for i,(kd,x,yy,z,w,h) in enumerate((('flameC',-.6,y-3.6,EA+3.3,3.8,4.6),('flameA',1.4,y-3.4,EA+2.9,3.2,4.8),('flameA',-2.6,y-4.4,EA+3.6,3.0,3.8),('flameC',3.0,y-4.4,EA+3.4,3.2,4.0),('flameB',0,y-4.5,EA+3.7,8.4,3.2))): s.top.append(F(kd,(x,yy,z),w,h,off=40+i*31,flip=i%2==0,bot=.22,**k))
        s.wf=[F('flameA',(-3.0,y+.02,2.25),1.7,3.0,off=11,bot=.40,**k),F('flameC',(3.0,y+.02,2.25),1.8,2.9,off=71,bot=.40,**k),F('flameC',(-.45,y+.03,2.35),2.0,2.3,off=30,bot=.42,strength=2.3),F('flameA',(.65,y+.04,2.35),1.7,2.4,off=95,bot=.42,strength=2.3)]
        dk=dict(amb=(.010,.010,.015),sun=(.085,.062,.052),glow=(.46,.165,.032),gh=.46,gam=.85); s.smoke=[F('plumeB',(-1.7,y-3.6,EA+3.2),9.5,18,off=0,speed=.85,dens=1.10,bot=.06,**dk),F('plumeA',(2.3,y-4.6,EA+3.0),9.0,17,off=70,speed=.8,dens=1.10,bot=.06,**dk),F('plumeA',(0,y+.3,2.35),2.9,5.6,off=40,speed=.95,dens=.70,bot=.10,gam=.9,amb=(.016,.014,.014),sun=(.060,.044,.036),glow=(.36,.13,.028),gh=.45)]
        c=(1,.55,.23); s.L=[s.fx.light((0,y+.25,1.7),150,2.0,look=(0,2,.9),seed=1,col=c),s.fx.light((-3,y+.25,2.3),75,1.4,look=(-2,2,.6),seed=2,col=c),s.fx.light((3,y+.25,2.3),75,1.4,look=(2,2,.6),seed=3,col=c),s.fx.light((0,y+.4,EA+3.6),520,3.4,look=(0,3.5,.6),seed=4,col=c),s.fx.light((0,y-3.2,1.8),420,.8,seed=5),s.fx.light((0,y-4.2,EA+6.2),260,.9,seed=6),s.fx.light((0,-1.2,2.6),46,3.0,look=(0,y,2.6),seed=7,col=c)]
        no_glass(s.L); c0=s.L[3].light_linking.receiver_collection; c1=bpy.data.collections.new('noroof'); [c1.objects.link(o) for o in list(c0.objects)+[p['o'] for p in s.pan]]   # the flat roof lamp left a straight line on the slates
        for q in c1.collection_objects: q.light_linking.link_state='EXCLUDE'
        s.L[3].light_linking.receiver_collection=c1
        s.sp=s.fx.embers([(-3.5,y-5,EA+1.5),(3.5,y-2,EA+4)],240,seed=3,up=3.2,size=.016,life=3.2,wind=(.5,.6,0)); s.sp2=s.fx.embers([(-1.1,y-.6,.4),(1.1,y+.2,2.8)],60,seed=5,up=1.7,size=.006,wind=(.1,.9,0),life=2.4)
        s.bur=None
    def collapse(s,t0):
        """dust, sparks and a flash when the roof lands"""
        y=FY; F=s.fx.add; d=dict(amb=(.012,.010,.010),sun=(.120,.082,.056),glow=(.50,.175,.032),gh=.62,gam=.85,bot=.02)
        s.bur=[F('dustA',(0,y-2.4,EA-.9),21,15,once=t0+.46,speed=1.05,dens=1.25,**d),F('dustA',(-.2,y+.30,.05),10.5,7.2,once=t0+.56,speed=1.15,dens=1.15,flip=True,**d),F('dustA',(-3,y+.22,1.15),5.0,4.2,once=t0+.60,speed=1.2,dens=1.1,**d),F('dustA',(3,y+.22,1.15),5.0,4.2,once=t0+.63,speed=1.15,dens=1.1,flip=True,**d),F('dustA',(1.4,y+2.6,.0),13,6.0,once=t0+.86,speed=.95,dens=.62,**dict(d,glow=(.16,.055,.012)))]; s.sp3=s.fx.embers([(-3.6,y-4,1.5),(3.6,y-.5,EA+.5)],420,seed=9,up=6.5,size=.018,life=1.9,wind=(.2,1.6,0)); s.t0=t0; s.top0=[f['loc'].copy() for f in s.top]; s.sm0=[f['loc'].copy() for f in s.smoke[:2]]; return s
    def set(s,t,t_sag=1e9,t_fall=1e9):
        s.sag(t,t_sag,t_fall); u=t-t_fall-.45; k=1+(2.4*math.exp(-((u-.18)/.22)**2) if u>-.4 else 0)+(.25*min(1,max(0,u)) if u>0 else 0)
        for o,e,sd,sp in s.fx.L:
            if o in s.L: o.data.energy=e*flick(t,sd)*k
        dn=np.clip((t-t_fall-.15)/.75,0,1); dn=dn*dn*(3-2*dn)
        if getattr(s,'top0',None):
            for f,l in zip(s.top+s.smoke[:2],s.top0+s.sm0): f['loc']=l-np.array([0,0,3.55*dn]); f['o'].location=f['loc']
            for f in s.bur: f['k']=float(np.clip(1-(t-f['once']-1.45)/1.0,0,1))
        for f in s.top: f['k']=1.0+(.9*math.exp(-((u-.25)/.35)**2) if u>-.5 else 0)
        if getattr(s,'sp3',None): s.sp3.o.hide_render=not(0<u<2.6)

def no_glass(L,names=('shop_glass','win_glass','glass','sh_glass','shopglass','pane','winglass')):
    """fire lamps leave no hard white squares in window panes"""
    c=bpy.data.collections.new('noglass'); k=0
    for o in list(bpy.context.scene.objects):
        if o.type=='MESH' and any((m and ('glass' in m.name.lower())) for m in o.data.materials):
            try: c.objects.link(o); k+=1
            except Exception: pass
    for q in c.collection_objects: q.light_linking.link_state='EXCLUDE'
    for l in L: l.light_linking.receiver_collection=c
    return k
