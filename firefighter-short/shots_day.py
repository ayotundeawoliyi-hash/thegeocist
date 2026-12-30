# day: opening, hose, code, party, medal on the boot, loop
from post import DAY
from moves import *
def GRADE(t): return DAY
MED=np.array([1.55,1.05,0.])          # where the firefighter stands at the party
def build_set():
    global C
    G.sun=world(sc,'day'); build(); dress_day(); G.fire=DayFire(FX_,sc)
    G.K=Actor(cast.kid()); G.b,G.h=day_station(); G.K.at(0,.63,0,.143); G.st=Stomp(G.K,G.b); G.med=pin_medal(G.K.ch,'R'); G.Kobs=allof(G.K.ch)+tree(G.K.ch['boots']['L'])+tree(G.K.ch['boots']['R']); G.medo=tree(G.med)
    G.L0=hosepath(G.b); G.Lg=float(path_len(G.L0)[-1]); G.ln=Line(G.L0); G.h.o.hide_render=True
    G.sl=Slate(); G.sl.root.location=(.60,.30,.262); G.sl.root.rotation_euler=(math.radians(-13),0,math.radians(-14)); inst('wooden_bucket_01',(.66,.52,.0),20,1.0)
    G.pump=pump((5.4,3.1,.0),4)
    P=G.P=People()
    P.add('baker',-1.75,3.05); P.add('lady',-1.05,3.75); P.add('clerk',1.10,3.45); P.add('girl',1.72,2.35); P.add('docker',2.55,3.05); P.add('maid',.38,3.95); P.add('smith',3.25,2.05); P.add('granny',1.9,3.95); P.add('mayor',-.35,3.35); P.add('widow',-2.55,3.65)
    C=G.cam=Cam(sc); F=G.F=Actor(cast.fireman('brass',soot=.30,sweat=.35)); G.Fobs=allof(F.ch); F.rig.reset(); G.hm=medal('medal_h',1.15); G.hmo=tree(G.hm); common()
def common(F_=False,hm=False,fire=1.0,smoke=1.0):
    show(G.Fobs,F_); show(G.hmo,hm); G.fire.level(fire); [d.update(k=smoke) for d in G.fire.sm+G.fire.hz]
def kid(t,lean=15,look=(0,-6.4,1.2),E=EFFORT,effort=1.0,beats=None,head=.75,seed=3,hands=True,tau=None):
    G.st.beats=beats; tt=t if tau is None else tau; G.mt=(tt,beats); G.st.pose(tt,lean=lean,effort=effort,hands=hands); K=G.K
    if look is not None: K.look(np.asarray(look,float)+[.05*noise1(t,1),0,.04*noise1(t,2)],head=head)
    K.apply(); q=G.st.press; face(K,E,t,seed,**{'JawOpen':E.get('JawOpen',0)+.06*(1-q)})
def crowd_clap(t,on=None,beat=.80,tau=None):
    common()
    tt=t if tau is None else tau
    for i,(k,d) in enumerate(G.P.A.items()): d.update(mode='clap',beat=beat,ph=.010*((i*7)%5-2),look=(0,.55,1.25),E=mix(SMILE,WORRY,.45*ease(0,1,t) if tau is None else 0))
    G.P.set(tt,on)
def hose(t,pulls=(),beats=None,tau=None): G.ln.set(tugged(G.L0,t,pulls),airs(t if tau is None else tau,G.Lg,beats=beats))
def medal_on(v,swing=True):
    """the medal hangs on the boot; every stomp of that foot makes it jump a little"""
    show(G.medo,v)
    if not v: return
    bpy.context.view_layer.update(); tt,beats=G.mt; H=[b for b,q in beats if q=='R'] if beats else [.8*math.floor((tt-.4)/.8+1e-6)+.4]; H=[h for h in H if h<=tt+1e-6]; a=0.
    if H and swing: d=tt-H[-1]; a=15*math.exp(-d/.10)*abs(math.sin(math.pi*d/.115))+3.0*math.exp(-((d-.62)/.07)**2)
    hang(G.med,a)
# ---- opening
def S01(t):
    crowd_clap(t); kid(t,E=mix(EFFORT,WORRY,ease(1.4,2.2,t)),look=(-.35,-6,1.15),effort=1.0); hose(t); medal_on(True)
    u=ease(1.02,2.02,t); s=ease(0,2.96,t); p=np.array([-.86,.20,.315])*(1-u)+np.array([-.80,-.66,1.27])*u+[.05*t*(1-u),0,0]+np.array([.06,.08,0])*u*ease(1.9,2.96,t); p[0]-=.22*math.sin(math.pi*u); l=np.array([-.085,.600,.215])*(1-u)+np.array([.02,.42,1.29])*u; C.set(p,l,58-6*u,2.8+1.2*u,t=t)
def S02(t):
    crowd_clap(t); kid(t); hose(t); medal_on(True); u=np.clip((t-2.98)/3.47,0,1); y=.08-7.16*(.16*u+.84*u**1.55); L=G.L0; j=np.argmin(np.abs(L[:,1]-(y-1.25))); q=L[j]; q0=L[np.argmin(np.abs(L[:,1]-(y-.2)))]; k=ease(-3.9,-5.6,y); x=.30*(1-k)+.02*k+.55*(q0[0]*.6)*(1-k); z=.40+.12*math.sin(u*3)*(1-k)+.62*k; G.smx=(x,y,z); w=ease(-4.6,-6.2,y); l=np.array([q[0]*(1-w)+0*w,y-1.25,q[2]*(1-w)+(z-.12)*w]); C.set((x,y,z),l,26+4*k,4.0,focus=q*(1-w)+l*w,t=t)
def S04(t):
    crowd_clap(t); kid(t); hose(t); medal_on(True); u=ease(13.88,15.62,t); C.set(np.array([.44,-.98,.27])*(1-u)+np.array([.29,-.78,.30])*u,np.array([.0,.40,.265])*(1-u)+np.array([.0,.42,.275])*u,43,3.0,focus=(0,.42,.25),t=t)
FASTB=sorted([(round(.4*k,3),'LR'[k%2]) for k in range(0,43)]+[(round(16.8+.2667*(k+1),4),'RL'[k%2]) for k in range(0,14)])
def S05(t):
    crowd_clap(t); b=[x for x,_ in FASTB]; a=ease(16.62,16.9,t); kid(t,beats=FASTB,effort=1.0+.25*a,E=mix(WORRY,EFFORT,a),look=(-.1,-2.0,.2) if t<16.95 else (0,-6.4,1.2),lean=15+5*a); hose(t,pulls=(16.42,),beats=b); medal_on(True); u=ease(16.5,17.76,t); C.set(np.array([.72,-1.72,.80])*(1-u)+np.array([.66,-1.52,.80])*u,(.20,.42,.66),37,4.5,focus=(.25,.35,.7),t=t)
def S06(t):
    crowd_clap(t); kid(t); hose(t,pulls=(17.90,18.16,18.42)); medal_on(True); u=ease(17.7,18.6,t); C.set(np.array([.40,-.72,.36])*(1-u)+np.array([.44,-.62,.35])*u,(.575,.30,.245),42,3.5,focus=(.6,.3,.25),t=t)
def S06b(t):
    crowd_clap(t); a=ease(18.50,18.72,t); kid(t,E=mix(EFFORT,FEAR,a),look=(.4,-1.5,.15) if t<18.62 else (0,-6.4,1.3),effort=1-.15*a); hose(t,pulls=(17.90,18.16,18.42)); medal_on(True); u=ease(18.5,19.5,t); C.set(np.array([.55,-.80,1.26])*(1-u)+np.array([.46,-.62,1.29])*u,(.0,.42,1.30),58,2.8,t=t)
SHOTS=[('S01',0,2.98,S01),('S02',2.98,6.75,S02),('S04b',13.88,15.64,S04),('S05b',16.55,17.72,S05),('S06a',17.72,18.52,S06),('S06b',18.52,19.50,S06b)]
LOOP=1982/30
def still(t,lean_=4,look=None,E=SMILE,head=.8):
    """the boy stands on the pressed boards, both boots flat"""
    G.st.beats=[(0,'L'),(0,'R')]; G.st.pose(t,lean=lean_,effort=.0); K=G.K; breathe(K,t,1.0)
    if look is not None: K.look(np.asarray(look,float),head=head)
    K.apply(); face(K,E,t,3)
def boot_medal():
    bpy.context.view_layer.update(); hang(G.med,0.); bpy.context.view_layer.update(); return np.array(G.med.matrix_world)
def S03(t):
    """the engine's name plate; townspeople behind"""
    crowd_clap(t); kid(t); hose(t); medal_on(True); u=ease(8.6,10.4,t); C.set(np.array([4.72,1.42,1.22])*(1-u)+np.array([5.10,1.34,1.15])*u,np.array([5.36,2.66,1.015])*(1-u)+np.array([5.46,2.66,1.005])*u,47,3.4,focus=(5.43,2.66,1.0),t=t)
KN=(-.66,.985)
def S29(t,close=False):
    """his own medal goes onto the boot"""
    common(True,True,0.0,.35); hose(0.0); G.st.beats=[(0,'L'),(0,'R')]+([(64.0667,'R')] if close else []); K=G.K; G.st.pose(t,lean=7,effort=.15*(t>63.4)); K.rig.add('Spine2',rot(Z,-9)); breathe(K,t,1.0); K.look(np.array(KF(t,(61.3,(-.60,.70,.92)),(61.9,(-.42,.45,.66)),(62.4,(-.60,.70,.92)))),head=.72); K.apply(); face(K,KF(t,(61.2,SHOCK),(61.7,mix(SHOCK,SMILE,.45)),(62.35,SMILE)),t,3)
    show(G.medo,False); M=boot_medal(); T=M[:3,3]; g=ease(63.0,63.32,t); a=ease(61.25,62.15,t); X=M[:3,0]/np.linalg.norm(M[:3,0])
    for i,(k,d) in enumerate(G.P.A.items()): d.update(mode='idle',look=(-.3,.55,.8),E=SMILE)
    G.P.set(t,None); F=G.F; F.at(*KN,yawto(*KN,-.10,.60),gz(*KN)); F.rig.reset(); kneel(F,1.0,side='L',lean_=30-9*g,low=1.0,hip=12,open_=.50); breathe(F,t,.8); h0=P2(F,.47,-.04,.60); u_=a; tip=h0*(1-u_)+T*u_
    up=M[:3,2]/np.linalg.norm(M[:3,2]); F.look(tip if t<62.95 else np.array(K.bone('Head'))+[0,0,.12],head=.85)
    f=F.R@np.array([1.,0,0]); R0=np.eye(3); R0[:,2]=[0,0,1]; R0[:,1]=f*[1,1,0]/np.linalg.norm(f[:2]); R0[:,0]=np.cross(R0[:,1],R0[:,2]); R=R0*(1-a)+M[:3,:3]/1.15*a; q,_,v=np.linalg.svd(R); q=q@v; Mh=np.eye(4); Mh[:3,:3]=q*1.15; Mh[:3,3]=tip
    if a>=1: Mh=M.copy()
    G.hm.matrix_world=Matrix(Mh.tolist()); X=Mh[:3,0]/np.linalg.norm(Mh[:3,0]); n=-Mh[:3,1]/np.linalg.norm(Mh[:3,1]); L_=F.R@np.array([0,1.,0]); X=X*np.sign(X@L_); pr=.0035*math.sin(t*11)*(1-g)*a
    for sd,sg in (('R',-1),('L',1)):
        away=P2(F,.36,.20*sg,.50); tp=Mh[:3,3]+X*.020*sg+n*(.004+pr)+[0,0,.001]; tp=tp*(1-g)+away*g; dr=tp-F.bone(sd+' UpperArm'); dr/=np.linalg.norm(dr); pinch(F,sd,tp,A2(F,-.35,.9*sg,-.35),dr*.8+A2(F,.35,-.45*sg,-.15),A2(F,.35,-.55*sg,-.75))
    G.dbg=[(sd,float(np.linalg.norm(T-F.bone(sd+' UpperArm'))),float(np.linalg.norm(F.bone(sd+' Hand')-F.bone(sd+' UpperArm')))) for sd in 'LR']; pass
    F.apply(); face(F,mix(SOFT,SMILE,.35+.65*g),t,21,talk=0)
    if not close: u=ease(61.1,62.5,t); C.set(np.array([-.98,-1.66,.94])*(1-u)+np.array([-.88,-1.46,.90])*u,np.array([-.27,.70,.83])*(1-u)+np.array([-.28,.70,.80])*u,38,4.5,focus=(-.4,.7,.9),t=t)
    else: u=ease(62.4,63.9,t); C.set(np.array([-.93,.02,.47])*(1-u)+np.array([-.88,.10,.43])*u,(-.135,.625,.315),50,3.2,focus=T,t=t)
def S30(t):
    tau=t-LOOP; crowd_clap(t,tau=tau); u=ease(64.25,LOOP,t); G.st.beats=None; kid(t,tau=tau,E=mix(LAUGH,SMILE,.3),look=np.array([-1.0,-3.0,1.4])*(1-.6*ease(64.6,65.5,t))+np.array([-.2,-1.2,.2])*.6*ease(64.6,65.5,t),lean=13); hose(t,tau=tau); medal_on(True)
    s=ease(63.7,65.2,t); p0=np.array([-1.18,-2.15,1.52])+np.array([-.06,.16,-.02])*s; l0=np.array([.10,.85,1.12]); p1=np.array([-.86,.20,.315]); l1=np.array([-.085,.600,.215]); p=p0*(1-u)+p1*u; p[0]-=.34*math.sin(math.pi*u); C.set(p,l0*(1-u)+l1*u,31+27*u**1.5,4.5-1.7*u,focus=(l0*(1-u)+l1*u) if u>.35 else (0,.55,1.2),t=t)
SHOTS+=[('S03a',8.84,10.20,S03),('S29a',61.20,62.45,lambda t:S29(t)),('S29b',62.45,63.80,lambda t:S29(t,True)),('S30',63.80,66.2,S30)]
