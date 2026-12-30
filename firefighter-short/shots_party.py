# day, earlier: the town goes crazy, medal, kiss, beer, the kid drags the hose, "Shoes"
from post import DAY
from moves import *
def GRADE(t): return DAY
M0=np.array([1.55,1.05])
class FlyHat:
    def __init__(s,ch,name):
        h=ch['hat']; hs=h if isinstance(h,(list,tuple)) else [h]; s.o=[]; V=np.concatenate([np.array([v.co[:] for v in o.data.vertices]) for o in hs]); c=(V.max(0)+V.min(0))/2; s.root=link(bpy.data.objects.new(name,None))
        for o in hs: me=o.data.copy(); me.transform(Matrix.Translation(-Vector(c))); q=link(bpy.data.objects.new(name,me)); q.parent=s.root; s.o.append(q)
        s.src=hs; s.c=c
    def set(s,t,t0,p0,v=(0,0,4.6),w=(3,2,5),on=True):
        u=t-t0; fly=on and u>0; show(s.src,not fly); show(s.o,fly)
        if fly: p=np.asarray(p0,float)+np.asarray(v,float)*u+np.array([0,0,-4.9*u*u]); s.root.matrix_world=Matrix.Translation(Vector(p))@Euler((w[0]*u,w[1]*u,w[2]*u)).to_matrix().to_4x4()@Matrix.Rotation(-math.pi/2,4,'Z')@Matrix.Scale(.01,4)
def build_set():
    global C
    world(sc,'day'); build(); dress_day(); G.fire=DayFire(FX_,sc,k=.30); G.fire.level(0.0); [setattr(o.data,'energy',0) for o in G.fire.L]; FX_.L=[l for l in FX_.L if l[0] not in G.fire.L]; G.veil=FX_.add('smokeB',(0,-6.12,.16),3.1,3.3,off=50,speed=.95,dens=1.25,amb=(.035,.030,.028),sun=(.22,.18,.155),glow=(.10,.035,.008),gh=.5)
    G.K=Actor(cast.kid()); G.Kobs=allof(G.K.ch)+tree(G.K.ch['boots']['L'])+tree(G.K.ch['boots']['R']); G.b=Bellows(); G.b.root.location=(0,.6,.012); G.b.set(.06,.05); G.sl=Slate(); G.sl.root.location=(.60,.30,.262); G.sl.root.rotation_euler=(math.radians(-13),0,math.radians(-14)); inst('wooden_bucket_01',(.66,.52,.0),20,1.0); G.pump=pump((5.4,3.1,.0),4)
    F=G.F=Actor(cast.fireman('brass',soot=.30,sweat=.35)); G.Fobs=allof(F.ch); F.rig.reset(); M,G.mp=on_chest(F); G.fm=medal('medal_f',1.0); bonefix(F.ch,'Spine2',G.fm,M); G.fmo=tree(G.fm)
    G.mug=Mug(); G.mug2=Mug(.8); G.co=coil(G.K); G.tail=Line(np.array([[0,0,.03],[1,0,.03],[2,.2,.03],[3,.3,.03]])*1.0,name='tail',r=.024)
    G.bunt=[Bunting((-6.8,4.7,3.9),(3.9,-6.0,4.6),sag=.9,seed=1),Bunting((2.2,4.7,4.0),(9.5,-6.0,4.4),sag=1.0,seed=2),Bunting((-1.0,4.75,3.95),(12.5,4.75,3.9),sag=.55,seed=3)]
    P=G.P=People()
    for k,x,y in (('baker',.55,1.75),('lady',.80,.95),('mayor',1.02,2.05),('docker',2.42,1.55),('smith',2.75,.85),('clerk',2.05,2.25),('maid',.10,2.35),('girl',.25,1.15),('granny',3.30,1.75),('widow',1.50,2.75)): P.add(k,x,y,*M0)
    from hairlong import LongHair; d=P.A['maid']; G.LH=LongHair(d['a'].ch); d['obs'].append(G.LH.ob)          # her hair: real strands
    G.hats={k:FlyHat(P.A[k]['a'].ch,'fly_'+k) for k in P.A if P.A[k]['a'].ch.get('hat') and k!='mayor' and k!='lady'}; G.more=[FlyHat(P.A[k]['a'].ch,'more_%d'%i) for i,k in enumerate(('clerk','widow','baker','smith','clerk','baker','widow'))]; [setattr(h,'src',[]) for h in G.more]; G.pet=Petals(); C=G.cam=Cam(sc); bounce()
def bounce():
    l=bpy.data.lights.new('bounce','AREA'); l.size=1.1; l.energy=0; l.color=(1,.90,.76); G.bl=link(bpy.data.objects.new('bounce',l)); G.bl.visible_glossy=False
def extras(t,coil_=False,kid_=False,mug=False,mug2=False,med=False,F_=True,tail=True,pet=True):
    hz=G.fire.hz[0]; hz.setdefault('home',hz['loc'].copy()); hz['loc']=hz['home'].copy(); hz['o'].location=hz['loc']; G.veil['k']=0; G.veil['o'].hide_render=True
    G.bl.data.energy=0; show([G.co],coil_); show([G.tail.h.o],coil_ and tail); show(G.Kobs,kid_); show(tree(G.mug.root),mug); show(tree(G.mug2.root),mug2); show(G.fmo,med); show(G.Fobs,F_); show([G.pet.o],pet); G.pet.set(t); [show(h.o,False) for h in list(G.hats.values())+G.more]; [d.update(hook=None,talk=0) for d in G.P.A.values()]
    for k,h in G.hats.items():
        if G.P.A[k].get('on'): show(h.src,True)
def Fstand(t,x,y,yaw,E,look=None,head=.75,clip='m_idle_neutral_01',f0=40,talk=0,z=None,mid=None,pre=None):
    F=G.F; F.at(x,y,yaw,gz(x,y) if z is None else z); loopclip(F,clip,f0+t*30); (pre(F) if pre else None)
    if look is not None: F.look(np.asarray(look,float)+[.04*noise1(t,11),0,.03*noise1(t,12)],head=head)
    (mid(F) if mid else None); F.apply(); face(F,E,t,21,talk=talk); return F
def S07a(t):
    extras(t,pet=False); G.P.set(t,()); y=-7.0+1.25*(t-19.50); F=G.F; F.at(.05,y,180,.30-.16*ease(-6.3,-5.9,y)); gait(F,'m_walk_neutral_01',1.25*(t-19.5)+.3,ground=lambda gx,gy:(.14+.155*ease(-5.90,-6.28,gy)) if gy<-4.65 else gz(gx,gy)); lean(F,3); hz=G.fire.hz[0]; hz['loc']=hz['home']+np.array([0,-1.05,0]); hz['o'].location=hz['loc']; G.veil['k']=.85*(1-ease(19.5,20.05,t)); G.veil['o'].hide_render=bool(G.veil['k']<.01); F.look((-.5+.3*(t-19.5),-2.2,1.55),head=.7); F.apply(); face(F,mix(SOFT,SMILE,ease(19.8,20.5,t)),t,21); C.set((-.75,-2.75+.45*(t-19.5),1.25),(.0,-6.1,1.62),34,5.6,focus=(.05,y,1.6),t=t)
CLP={'baker':('m_claphands_01',10),'lady':('f_claphands_01',30),'mayor':('m_claphands_02',60),'docker':('m_cheer_03',18),'smith':('m_claphands_01',100),'clerk':('m_cheer_04',20),'maid':('f_claphands_02',40),'girl':('f_cheer_03',6),'granny':('f_claphands_01',200),'widow':('f_claphands_02',150)}
def crowd_party(t,on=None,look=None,ex=()):
    for k,d in G.P.A.items():
        if k in ex: continue
        d.update(mode='clip',clip=CLP[k][0],f0=CLP[k][1],look=(M0[0],M0[1],1.6) if look is None else look,E=LAUGH if k in ('docker','girl','clerk','baker') else SMILE)
    G.P.set(t,on)
def S07b(t):
    extras(t)
    for k,x,y in (('baker',.55,1.75),('lady',.80,.95),('mayor',1.02,2.05),('docker',2.42,1.55),('smith',2.75,.85),('clerk',2.05,2.25),('maid',.10,2.35),('girl',.25,1.15),('granny',3.30,1.75),('widow',1.50,2.75)): G.P.put(k,x,y,*M0)
    crowd_party(t,None); 
    for (k,h),t0,v in zip(G.hats.items(),(20.95,21.20,21.05,21.42,21.3),((-.3,-.2,4.9),(.25,-.3,4.6),(.2,-.25,5.1),(-.45,-.1,4.7),(.1,-.3,4.4))): a=G.P.A[k]['a']; h.set(t,t0,bp(a,'Head',h.c),v=v,w=(4+len(k),2,5))
    HP=((-.4,3.3,2.0),(3.5,2.7,2.0),(-.9,1.7,1.9),(3.9,1.3,1.9),(.9,3.4,2.0),(2.7,3.3,2.0),(.2,.2,1.9))
    for h,p,t0 in zip(G.more,HP,(20.80,21.0,21.15,21.3,21.45,20.9,21.55)): h.set(t,t0,p,v=(.35*math.sin(p[0]*9),-.35,4.4+.5*math.sin(p[1]*7)),w=(3+p[0],2.5,4))
    Fstand(t,*M0,8*math.sin(t*1.6),LAUGH,look=(1.55+1.5*math.sin(t*2.0),-1.5,1.62),pre=lambda F:gesture_heart(F,t))
    u=ease(20.7,22.6,t); C.set(np.array([1.25,-1.95,1.30])*(1-u)+np.array([.95,-3.35,2.75])*u,np.array([1.50,1.2,1.42])*(1-u)+np.array([1.55,1.5,1.30])*u,33,7,t=t)
def gesture_heart(F,t):
    lean(F,4+3*math.sin(t*3.3)); c=bp(F,'Spine2',(17.0,3.5,42)); f=bd(F,'Spine2',(.05,.80,.45)); f/=np.linalg.norm(f); F.hand('R',c-f*.085,A2(F,-.35,-.8,-.7),f,bd(F,'Spine2',(-1,.05,0))); F.rig.curl('R',(14,18,12),(10,10,8),spread=4,thumb_in=4)
def gesture_wide(F,t):
    k=.5+.5*math.sin(t*3.1)
    for sd,sg in (('L',1),('R',-1)): reach(F,sd,P2(F,.26,sg*(.40+.04*k),1.10+.04*k),A2(F,.75,sg*.60,.10),A2(F,.1,-sg*.1,1),elbow=(-.35,.6*sg,-.75),curl=(18,22,16))
def S08(t):
    """mayor pins the medal on"""
    x,y=M0; extras(t,med=True); G.P.put('mayor',x-.50,y-.40,x+.02,y); G.P.put('lady',x-.62,y+.72,x,y-.6); G.P.put('docker',x+.62,y+.60,x,y-.3); G.P.put('clerk',x+.05,y+1.05,x,y-.5); G.P.put('baker',x-1.3,y+1.35,x,y); G.P.put('maid',x+1.35,y+1.35,x,y); on=('mayor','lady','docker','clerk','baker','maid')
    F=Fstand(t,x,y,-4,mix(SOFT,SMILE,ease(22.6,23.2,t)),look=(x-.46,y-.55,1.50+.12*ease(22.9,23.3,t)) if t<23.25 else (x+.5,y-2,1.68),head=.7)
    mp=np.array(G.fm.matrix_world.translation) if False else bp(F,'Spine2',G.mp); crowd_party(t,None,look=(x,y,1.5),ex=('mayor',)); d=G.P.A['mayor']; a=d['a']; w=ease(22.95,23.35,t); d.update(mode='idle',look=(mp[0],mp[1],mp[2]+.03+.25*w),E=SMILE)
    def hk(d,t):
        a=d['a']; n=F.R@np.array([1.,0,0]); 
        for sd,off,sg in (('R',np.array([-.012,-.0,.010]),-1),('L',np.array([.028,0,-.006]),1)):
            tip=mp+n*.025+np.array([off[0],0,off[2]])+np.array([.004*math.sin(t*9),0,.004*math.sin(t*11)])*(1-w); fw=(mp-a.pos); fw[2]=0; fw/=np.linalg.norm(fw); far=a.pos+fw*.30+np.array([0,0,1.02])+a.R@np.array([0,.17*sg,0]); tip=tip*(1-w)+far*w; pinch(a,sd,tip,A2(a,-.35,.75*sg,-.75),fw+np.array([0,0,.25*(1-w)])+a.R@np.array([0,-.25*sg,0]),np.array([0,0,-1.])*.55+a.R@np.array([0,-.8*sg,0]))
    d['hook']=hk; G.P.set(t,on); u=ease(22.2,23.9,t); C.set(np.array([x+.70,y-1.62,1.55])*(1-u)+np.array([x+.60,y-1.44,1.55])*u,(x-.21,y-.12,1.49),35,4,focus=mp,t=t)
def S09(t):
    """a kiss on the cheek"""
    x,y=M0; extras(t,med=True); G.P.put('mayor',x+.75,y+.55,x-.2,y-.4); G.P.put('docker',x+.22,y+1.0,x,y-.5); G.P.put('clerk',x-.85,y+1.15,x,y-.3); G.P.put('baker',x+1.4,y+1.4,x,y); on=('mayor','docker','clerk','baker','maid'); crowd_party(t,on,look=(x,y,1.6),ex=('maid',)); k=ease(23.80,24.02,t)*(1-ease(24.36,24.62,t)); sh=ease(23.98,24.10,t)
    F=Fstand(t,x,y,4,mix(SMILE,{'EyeWide*':.45,'BrowOuterUp*':.85,'BrowInnerUp':.55,'MouthSmile*':.75,'CheekSquint*':.35},sh),look=(x+.42,y-1.5,1.66),head=.75); F.rig.add('Spine2',rot(X,-3*k)); F.rig.add('Head',rot(X,-6*k)); F.apply(); ck=cheek(F,'R')+F.R@np.array([.004,-.010,0]); d=G.P.A['maid']; a=d['a']; px,py=x-.40,y-.12; far=ck+np.array([1.2,.42,.04]); dz=.05
    for _ in range(4):
        a.at(px,py,yawto(px,py,ck[0],ck[1]),gz(px,py)); loopclip(a,'m_idle_neutral_02',60+t*30); a.rig.root[2]+=dz*100; a.rig.fk(); lean(a,5+7*k,side=0); a.look(far,head=.9,eyes=.3,roll=-9); a.rig.fk(); m=mouth(a); e=ck-m
        if _<3: px+=e[0]; py+=e[1]; dz+=e[2]
    away=(1-k)*.085; q=a.R@np.array([1.,0,0]); a.at(px-q[0]*away,py-q[1]*away,a.yaw,a.pos[2]-.02*(1-k))
    n=bd(F,'Spine2',(1,0,.05)); c=bp(F,'Spine2',(16.2,-6.5,47)); fg=bd(F,'Spine2',(.02,.80,.55)); fg/=np.linalg.norm(fg); w=ease(23.86,24.02,t); a.hand('R',c+n*(.020+.05*(1-w))-fg*.085,A2(a,-.25,-.75,-.9),fg,-n); a.rig.curl('R',(12,16,12),(10,10,8),spread=5,thumb_in=2); a.apply(); face(a,{'EyeBlink*':.92*k,'MouthPucker':.9*k,'MouthFunnel':.15*k,'MouthSmile*':.6*(1-k),'CheekSquint*':.3},t,5,bl=False); show(d['obs'],True); d['on']=True; C.set((x+.20,y-1.22,1.61),(x-.13,y-.02,1.60),46,3.2,focus=ck,t=t)
KISS=dict(cal=True,f=1.0,p=(0,0))
def S10(t):
    """free beer"""
    x,y=M0; extras(t,med=True,mug=True,mug2=True); G.P.put('docker',x+.66,y+.34,x-.1,y-.5); G.P.put('smith',x-.72,y+.45,x,y-.4); G.P.put('clerk',x+.0,y+1.1,x,y-.5); G.P.put('baker',x-1.3,y+1.35,x,y); G.P.put('maid',x+1.35,y+1.35,x,y); on=('docker','smith','clerk','baker','maid'); a_=G.P.A['docker']; crowd_party(t,None,look=(x,y,1.6),ex=('docker',)); a_.update(mode='idle',look=(x,y-.1,1.7),E=LAUGH)
    def hk(d,t): a=d['a']; q=P2(a,.36,-.10,1.42+.05*math.sin(t*6)); hold_mug(a,G.mug2,'R',q,(0,0,1),A2(a,.1,-1,0)); reach(a,'L',P2(a,.30,.24,1.10),A2(a,.7,-.2,.6),A2(a,0,-1,0),curl=(14,18,12))
    a_['hook']=hk; G.P.set(t,on); a_['hook']=None; up=KF(t,(24.55,.55),(24.80,1.0),(25.25,1.0),(25.55,.0)); E=mix(SMILE,{'JawOpen':.12,'MouthPucker':.45,'EyeBlink*':.75,'CheekSquint*':.2},up) if t<25.3 else mix({'EyeBlink*':.7,'MouthPucker':.3},LAUGH,ease(25.3,25.6,t))
    def md(F):
        F.rig.add('Head',rot(Y,-13*up)); F.rig.fk(); m=mouth(F); hd=bd(F,'Head',[1,0,0]); hu=bd(F,'Head',[0,0,1]); tl=KF(t,(24.55,28),(24.85,52),(25.2,66),(25.5,4)); f=hd-hu*(hd@hu); ax=np.cross(f,[0,0,1.]); z=np.array([0,0,1.])*math.cos(math.radians(tl))-np.array([hd[0],hd[1],0])/np.linalg.norm(hd[:2])*math.sin(math.radians(tl)); fr=np.array([hd[0],hd[1],0])/np.linalg.norm(hd[:2]); rim=m+hd*.004; base=rim+fr*G.mug.R*1.02*math.cos(math.radians(tl))-z*G.mug.H+np.array([0,0,1.])*G.mug.R*math.sin(math.radians(tl))*0; low=P2(F,.30,-.12,1.30); p=base*up+low*(1-up); hold_mug(F,G.mug,'R',p,z,A2(F,.25,-1,0)); G.mug.liquid(KF(t,(24.55,.82),(24.85,.60),(25.2,.36)))          # the beer goes down
    Fstand(t,x,y,-6,E,look=(x-.2,y-1.6,1.66),head=.6,mid=md); C.set((x-.42,y-1.18,1.58),(x+.03,y,1.58),46,3.6,focus=(x,y-.1,1.6),t=t)
def dragpose(x,y,yaw,dist,t,E,look=None,head=.7,walk=True,tail=None,lean_=17,seed=3,blendk=1.0):
    K=G.K; K.at(x,y,yaw,gz(x,y))
    if walk: gait(K,'m_walk_neutral_01',dist)
    else: loopclip(K,'m_idle_neutral_01',30+t*30)
    lean(K,lean_,side=-3,tw=4*math.sin(dist*4.4) if walk else 0); plant(K,K.pos[2])
    if look is not None: K.look(np.asarray(look,float),head=head)
    b=lambda p:bp(K,'Spine1',p); d=lambda v:bd(K,'Spine1',v)
    K.hand('L',b((16.6,12.4,36.5)),A2(K,-.1,.9,-.8),d((.04,-.96,.12)),d((-1,-.05,-.05))); K.rig.curl('L',(52,64,40),(20,24,18),spread=2,thumb_in=14)
    K.hand('R',b((17.0,-16.5,17.5)),A2(K,-.3,-.9,-.7),d((.05,.85,.36)),d((-1,.05,0))); K.rig.curl('R',(52,64,40),(20,24,18),spread=2,thumb_in=14); K.apply(); face(K,E,t,seed)
    s=b((-13.5,-9,14)); bk=-(K.R@np.array([1.,0,0])); bk[2]=0; bk/=np.linalg.norm(bk); lf=np.array([-bk[1],bk[0],0]); g=lambda u,w:[*(np.array([x,y])+bk[:2]*u+lf[:2]*w),0]
    Q=[s,s+bk*.05+np.array([0,0,-.12]),s+bk*.09+np.array([0,0,-.34])]+[g(.42,.03),g(.62,.02),g(.95,.10+.02*math.sin(t*3)),g(1.35,-.02),g(1.8,-.16),g(2.3,.05),g(2.8,.20)]
    for q in Q[3:]: q[2]=gz(q[0],q[1])+.021
    G.tail.set(catmull(np.array(Q),10)); return K
def rel(k,on): pass
TIRED={'BrowInnerUp':.75,'MouthFrown*':.45,'JawOpen':.16,'EyeBlink*':.20,'MouthStretch*':.12}
def bgparty(t,on=('baker','lady','mayor','docker','smith','clerk','maid','girl')):
    for k,x,y in (('baker',.55,1.75),('lady',.80,.95),('mayor',1.02,2.05),('docker',2.42,1.55),('smith',2.75,.85),('clerk',2.05,2.25),('maid',.10,2.35),('girl',.25,1.15)): G.P.put(k,x,y,*M0)
    crowd_party(t,on)
def S11(t):
    extras(t,coil_=True,kid_=True,mug=True,med=True); bgparty(t); d=.70*(t-25.70); x,y=2.30-d,-1.05
    u=ease(26.5,27.0,t)*(1-ease(27.35,27.8,t)); dragpose(x,y,-90,d,t,TIRED,look=np.array([x-2.4,y-.35,.75])*(1-u)+np.array([M0[0]-.6,M0[1],1.45])*u,head=.6)
    Fstand(t,*M0,10,LAUGH,look=(2.4,1.4,1.7),mid=lambda F:hold_mug(F,G.mug,'R',P2(F,.36,-.16,1.32+.06*math.sin(t*5)),(0,0,1),A2(F,.25,-1,0)))
    C.set((x-1.30-.10*d,y-1.50,.98),(x+.02,y+.02,.80),36,3.6,focus=(x,y,1.0),t=t)
def S12(t):
    extras(t,coil_=True,kid_=True,mug=True,med=True); x,y=M0; bgparty(t,('baker','docker','clerk','maid','mayor','smith')); G.P.put('docker',x+.98,y+.50,x-.1,y-.6); G.P.put('clerk',x-.05,y+1.25,x,y-.5); G.P.put('smith',x+1.5,y+1.0,x,y); crowd_party(t,('baker','docker','clerk','maid','mayor','smith'))
    d=.62*(t-28.1); kx,ky=2.35-d,-.20; dragpose(kx,ky,-90,d,t,TIRED,look=(kx-2.0,ky-.2,.9),head=.6); a=ease(28.95,29.25,t); b_=ease(28.2,28.5,t); lk=np.array([kx,ky,1.35])*(1-a)+np.array([x+.85,y-.55,1.72])*a
    def md(F):
        hold_mug(F,G.mug,'R',P2(F,.34,-.17,1.22),(0,0,1),A2(F,.25,-1,0)); q=a; reach(F,'L',P2(F,.10+.20*q,.30+.05*q,.92+.17*q),A2(F,.65,.55*q,-.75*(1-q)+.05),A2(F,.1*(1-q),-.6*(1-q),.95*q-.2),elbow=(-.3,.7,-.8),curl=(16,20,14))
        for sd in 'LR': F.rig.add(sd+' Clavicle',rot(X,(7 if sd=='L' else -7)*q*math.sin(math.pi*min(1,(t-28.95)/.9) if t>28.95 else 0)))
    Fstand(t,x,y,2,mix(mix(SMILE,{'BrowDown*':.35,'EyeSquint*':.35,'MouthPucker':.25},b_),{'BrowInnerUp':.8,'BrowOuterUp*':.75,'MouthFrown*':.45,'MouthPress*':.3,'MouthShrugLower':.6},a),look=lk,head=.72,mid=md); u=ease(28.1,30.0,t); C.set(np.array([1.38,-1.72,1.44])*(1-u)+np.array([1.42,-1.45,1.46])*u,(1.55,1.0,1.50),40,3.2,focus=(x,y-.1,1.6),t=t)
def point_at(F,side,p,sh):
    d=np.asarray(p,float)-sh; d/=np.linalg.norm(d); sg=1 if side=='L' else -1; w=sh+d*.50; F.hand(side,w,A2(F,-.2,.7*sg,-.6),d,np.cross(d,A2(F,0,0,1))*(-sg)*.3+np.array([0,0,-1.])*.95); F.rig.curl(side,(66,80,46),(34,30,20),spread=2,thumb_in=20,per={1:(6,6,4)})
def S13a(t):
    extras(t,coil_=True,kid_=True,mug=True,med=True); x,y=M0; bgparty(t,('baker','docker','clerk','maid','mayor','smith')); G.P.put('docker',x+.98,y+.50,x-.1,y-.6); G.P.put('clerk',x+.25,y+1.25,x,y-.5); crowd_party(t,('baker','docker','clerk','maid','mayor','smith'))
    kx,ky=.98,-.06; a=ease(29.9,30.25,t); b_=ease(30.55,30.9,t); dragpose(kx,ky,yawto(kx,ky,x,y),0,t,mix(TIRED,SAD,b_),look=np.array([x-.1,y-.1,1.6])*(1-b_)+np.array([kx+.25,ky+.35,.10])*b_,head=.85,walk=False,lean_=8)
    def md(F): hold_mug(F,G.mug,'L',P2(F,.34,.17,1.20),(0,0,1),A2(F,.25,1,0)); point_at(F,'R',np.array([kx+.02,ky+.10,.15])+[.02*math.sin(t*9),0,0],F.bone('R UpperArm'))
    Fstand(t,x,y,yawto(x,y,kx,ky),LAUGH,look=np.array([kx,ky,.25])*(1-.0)+np.array([0,0,1.0])*(1-a),head=.7,talk=.5,pre=lambda F:lean(F,10*a),mid=md); C.set((2.58-.10*(t-30),-1.52,1.20),(1.12,.40,1.00),35,4.5,focus=(1.3,.3,1.2),t=t)
def S13b(t):
    extras(t,coil_=True,kid_=True,F_=False,tail=False); bgparty(t,('docker','clerk')); kx,ky=.98,-.06; yw=-62.; k=ease(31.0,31.35,t); K=dragpose(kx,ky,yw,0,t,SAD,look=(kx-.36,ky-.22,.02),head=.92,walk=False,lean_=7); f=K.R@np.array([1.,0,0]); l=K.R@np.array([0,1.,0])
    q=np.array([kx,ky,.35])+f*1.0-l*.35; G.bl.location=q; G.bl.rotation_euler=(Vector(q)-Vector((kx,ky,1.15))).to_track_quat('Z','Y').to_euler(); G.bl.data.energy=16
    C.set(np.array([kx,ky,0])+f*(.80-.05*(t-31))+l*.10+[0,0,.10],np.array([kx,ky,0])+f*.02+[0,0,.60],21,7,focus=np.array([kx,ky,.1])+f*.15,t=t)
def POST(t): G.LH.update() if G.P.A['maid']['on'] else None
SHOTS=[('S07a',19.50,20.80,S07a),('S07b',20.80,22.25,S07b),('S08',22.25,23.80,S08),('S09',23.80,24.60,S09),('S10',24.60,25.75,S10),('S11',25.75,28.13,S11),('S12',28.13,29.97,S12),('S13a',29.97,30.97,S13a),('S13b',30.97,31.80,S13b)]
