# night: deeper than ever, the crack, the scream, the boots stop, out he comes, the roof falls, the name
import hair
from post import NIGHT
from moves import *
def GRADE(t): return NIGHT
FALL=54.32; SAG=34.90; HELP=np.array([-.98,-.62,.0])
KN=(-.66,.985)
def POST(t): G.W.set(t,SAG,FALL)
class HelmProp:
    """the smoke helmet on its own, once he has torn it off"""
    def __init__(s,ch):
        s.root=link(bpy.data.objects.new('helm_off',None)); s.c=np.array([-1.,0,77.]); s.src=[o for o in ch['smoke'] if 'mantle' not in o.name]; s.o=[]
        for o in s.src:
            me=o.data.copy(); me.transform(Matrix.Translation(-Vector(s.c))); q=link(bpy.data.objects.new('helm_off',me)); q.parent=s.root; q.visible_shadow=o.visible_shadow; s.o.append(q)
        s.fit=np.array(ch['helm_hose'])-s.c
    def at(s,p,R): s.M=Matrix.Translation(Vector(p))@Matrix(R).to_4x4()@Matrix.Scale(.01,4); s.root.matrix_world=s.M
    def hose_end(s): a=np.array(s.M@Vector(s.fit)); d=np.array(s.M.to_3x3()@Vector((0,0,-1))); return a,d/np.linalg.norm(d)
def lit_lamp(x,s_):
    """gas lamp that burns at night"""
    ob=lamp(x,s_); lo,hi=bbox(ob); c=(lo+hi)/2; z=hi.z-.42; l=bpy.data.lights.new('gas','POINT'); l.energy=34; l.color=(1,.62,.28); l.shadow_soft_size=.09; o=link(bpy.data.objects.new('gas',l)); o.location=(c.x,c.y,z); f=once('gasflame',lambda:gasmat()); add('gas_fl',[mv(turn([(0,.0001),(.01,.020),(.05,.030),(.10,.018),(.15,.0001)],18),TR(c.x,c.y,z-.06))],f).visible_shadow=False; print('info lamp',[round(v,2) for v in (*lo,*hi)])
def gasmat():
    m,t=newmat('gasflame'); t.n.remove(t.b); t.link(t.add('ShaderNodeEmission',inp={0:(1,.60,.22,1),1:14}).outputs[0],t.out.inputs[0])
    try: m.cycles.emission_sampling='NONE'
    except Exception: pass
    return m
def cloth_pull(K,C,n,h=3.6,r=4.6):
    """shape key on everything the boy wears over the chest: the cloth stands out where the fists hold it"""
    ks=[]
    for o in G.Kobs:
        if o.type!='MESH' or o.parent is not K.arm or any(k in o.name.lower() for k in ('head','arm','boot','trs','hair','cap','eye','wrist','roll')): continue
        me=o.data; N=len(me.vertices); V=np.empty(N*3,np.float32); me.vertices.foreach_get('co',V); V=V.reshape(-1,3).astype(float); D=np.zeros_like(V)
        for c in C:
            d=V-c; q=np.linalg.norm(d*[.6,1,1],axis=1); w=np.exp(-(q/r)**2); an=np.arctan2(d[:,2],d[:,1]); far=np.exp(-(q/(r*1.9))**2)*(1-np.exp(-(q/2.2)**2)); D+=n*(h*w+.55*far*np.sin(an*7+c[1]))[:,None]+np.array([0,0,1.2])*w[:,None]-np.c_[0*q,d[:,1],d[:,2]]*(.30*w)[:,None]
        if np.abs(D).max()<.2: continue
        if not me.shape_keys: o.shape_key_add(name='Basis')
        k=o.shape_key_add(name='grab'); k.data.foreach_set('co',(V+D).astype(np.float32).ravel()); k.value=0; ks.append(k); print('info cloth',o.name,N,round(float(np.abs(D).max()),2))
    return ks
def build_set():
    global C
    G.sun=world(sc,'night'); build(day=False,ware=True)
    crates([('wooden_crate_01',-3.1,5.35,0,10,1),('wooden_crate_02',-3.75,5.5,0,-6,1),('wooden_crate_02',-3.3,5.42,.60,24,.75),('wine_barrel_01',5.05,5.55,0,15,1),('wine_barrel_01',5.95,5.5,0,70,1),('painted_wooden_bench',9.4,5.75,0,180,1),('wicker_basket_01',-2.4,5.3,0,20,1.1),('wooden_bucket_01',.55,5.2,0,0,1),('wooden_bucket_02',-7.9,5.3,0,30,1),('wooden_broom',-1.25,6.0,0,20,1),('wooden_bucket_01',-1.62,2.62,.0,10,1),('wooden_bucket_02',1.62,2.55,.0,40,1)])
    for x,s_ in ((-8.6,1),(3.1,1),(16.5,1),(11.0,-1)): lit_lamp(x,s_)
    G.W=Warehouse(FX_,sc); G.W.collapse(FALL); mesh('w_floor2',[(-4.4,-6.36,.292),(4.4,-6.36,.292),(4.4,-14.6,.292),(-4.4,-14.6,.292)],[(0,1,2,3)],bpy.data.materials['w_fl'])
    G.K=Actor(cast.kid()); G.b=Bellows(); G.b.root.location=(0,.60,.012); bpy.context.view_layer.update(); G.K.at(0,.63,0,.143); G.st=Stomp(G.K,G.b); G.Kobs=allof(G.K.ch)+tree(G.K.ch['boots']['L'])+tree(G.K.ch['boots']['R'])
    G.L0=hosepath(G.b); G.ln=Line(G.L0); r=.0215; add('n_coup',[mv(turn([(-.035,.0001),(-.035,r*1.25),(-.028,r*1.42),(-.006,r*1.42),(-.002,r*1.2),(.002,r*1.2),(.006,r*1.42),(.028,r*1.42),(.035,r*1.25),(.035,.0001)],30,'x'),frame_m(G.L0[3],G.L0[5]-G.L0[1]))],brass())
    G.sl=Slate(); G.sl.root.location=(.60,.30,.262); G.sl.root.rotation_euler=(math.radians(-13),0,math.radians(-14)); inst('wooden_bucket_01',(.66,.52,.0),20,1.0); G.pump=pump((5.4,3.1,.0),4)
    F=G.F=Actor(cast.fireman('smoke')); hair.strands(F.ch); G.Fobs=allof(F.ch); assert F.ch['hair'] in G.Fobs; G.HP=HelmProp(F.ch); G.LN=Lantern(7); G.LNo=tree(G.LN.root); G.LS=Lantern(6.0); q=np.array(G.b.root.matrix_world@Vector(G.b.railp)); G.rail=q
    l=bpy.data.lights.new('key','AREA'); l.size=.6; l.color=(1,.62,.32); G.key=link(bpy.data.objects.new('key',l)); G.key.visible_glossy=False; G.W.L.append(G.key) if False else None
    old=G.W.L[0].light_linking.receiver_collection; nc=bpy.data.collections.new('nofire'); [nc.objects.link(o) for o in list(old.objects)+[o for o in G.Fobs if o.name not in old.objects]]
    for q_ in nc.collection_objects: q_.light_linking.link_state='EXCLUDE'
    G.W.L[0].light_linking.receiver_collection=nc
    P=G.P=People(); P.add('docker',-1.25,2.75,0,-6.4); P.add('maid',1.05,3.05,0,-6.4); P.add('clerk',.30,3.95,0,-6.4); P.add('granny',1.95,3.55,0,-6.4); P.add('baker',-.55,3.60,0,-6.4)
    K=G.K; K.rig.reset(); c=[];
    o=[o for o in G.Kobs if o.name.startswith('kid_shirt')][0]; V=np.empty(len(o.data.vertices)*3,np.float32); o.data.vertices.foreach_get('co',V); V=V.reshape(-1,3).astype(float)
    for y in (6.0,-6.0): q=V[(np.abs(V[:,1]-y)<1.6)&(np.abs(V[:,2]-37)<1.6)]; c.append(np.array([q[:,0].max(),y,37.0]))
    G.gc=c; G.gk=cloth_pull(K,c,np.array([1.,0,0])); print('info grab at',np.round(c,1).tolist())
    G.puff=FX_.add('dustA',(0,-6.30,.10),5.2,4.0,once=49.46,speed=1.35,dens=.85,amb=(.012,.010,.010),sun=(.10,.070,.050),glow=(.46,.165,.032),gh=.7,gam=.9,bot=.17); G.leak=FX_.add('plumeA',(0,0,1.5),.72,1.5,off=30,speed=1.35,dens=.60,amb=(.020,.018,.018),sun=(.11,.085,.066),glow=(.02,.008,0),gh=.3,gam=.95,bot=.12)
    C=G.cam=Cam(sc)
def fz(x,y):
    """floor height on the way from the road over the kerb and the sill"""
    if y>-4.35: return gh(x,y)
    if y>-4.65: u=ease(-4.35,-4.65,y); return gh(x,-4.35)*(1-u)+KZ*u
    return .14+.155*ease(-5.90,-6.28,y)
SB=[(round(.4*k,3),'LR'[k%2]) for k in range(0,119)]     # last hit: 47.2 left
def base(t,F_=True,helm=True,lamp_=False,prop=False,ppl=()):
    G.W.set(t,SAG,FALL); show(G.Fobs,F_); show(G.HP.src,F_ and helm); show(G.HP.o,prop); show(G.LNo,lamp_); G.LN.l.hide_render=not lamp_; G.key.data.energy=0; [setattr(k,'value',0) for k in G.gk]; G.leak['k']=0; G.leak['o'].hide_render=True
    s_=1 if t<47.25 else math.exp(-(t-47.25)*1.4); G.LS.at(G.rail+[.352,0,-.012],yaw=90,swing=(3.2*math.sin(t*2*math.pi*2.5)*.35+2*math.sin(t*4.1))*(.25+.75*s_),tilt=1.5*math.sin(t*3.3)*s_); G.LS.flick(t)
    for i,(k,d) in enumerate(G.P.A.items()): d.update(mode='idle',look=(.4,-6.4,3.2 if t<FALL else 2.0),E=mix(WORRY,FEAR,.5) if t<58 else SOFT)
    G.P.set(t,ppl)
def keyat(p,c,e,size=.6,col=(1,.62,.32)): G.key.location=p; G.key.rotation_euler=(Vector(p)-Vector(c)).to_track_quat('Z','Y').to_euler(); G.key.data.energy=e; G.key.data.size=size; G.key.data.color=col
def kid(t,lean=15,look=(0,-6.4,1.4),E=EFFORT,effort=1.0,head=.75,hands=True,beats=SB,mid=None):
    G.st.beats=beats; G.st.pose(t,lean=lean,effort=effort,hands=hands); K=G.K; (mid(K) if mid else None)
    if look is not None: K.look(np.asarray(look,float)+[.05*noise1(t,1),0,.04*noise1(t,2)],head=head)
    K.apply(); face(K,E,t,3); return K
def nline(t,Cp,beats=True,n=10):
    P=catmull(np.array(Cp,float),n); L=float(path_len(P)[-1]); G.ln.set(P,airs(t,L,beats=[b for b,_ in SB])); return P
def fitting(F): i=F.rig.b('Head'); return F.a2w(F.rig.G[i]@(F.ch['helm_hose']-F.rig.P0[i])+F.rig.P[i]),bd(F,'Head',(0,0,-1)),A2(F,-1,0,0)
def gpts(y1,amp=1.0,step=7):
    """hose on the ground from the bellows to y1"""
    L=G.L0; k=int(np.argmax(L[:,1]<y1)); k=k or len(L); s_=np.clip((-L[:k,1]-.3)/1.0,0,1); Q=L[:k].copy(); Q[:,0]*=1+(amp-1)*s_; return [q for q in Q[:14:4]]+[q for q in Q[14::step]]
def hose_in(t,F,amp):
    x,y,z=F.pos; p,d,bk=fitting(F); g=lambda a,b,h=.021:np.array([a,b,fz(a,b)+h]); y1=max(y+1.0,-7.9); Q=gpts(y1,amp); u=[g(x+.03,y+.62),np.array([x+.05,y+.40,z+.16]),np.array([x+.05,y+.29,z+.62]),np.array([x+.03,y+.25,z+1.02]),p+d*.15+bk*.035,p+d*.05,p-d*.02]; return nline(t,Q+u)
def hose_gone(t): G.ln.set(G.L0,airs(t,float(path_len(G.L0)[-1]),beats=[b for b,_ in SB]))
def hose_down(t):
    e,d=G.HP.hose_end(); g=lambda a,b,h=.021:np.array([a,b,fz(a,b)+h]); L=G.L0; Q=[q for q in L[:46:5]]+[g(.24,-1.35),g(.16,-1.95),g(-.12,-2.35),g(-.55,-2.42),g(-.98,-2.15),g(-1.36,-1.62)]; b=e+d*.16; b[2]=max(b[2]*.5,.045); Q+=[g(-1.46,-1.10),b,e+d*.05,e-d*.02]; return nline(t,Q)
def Fwalk(name,x,y,yaw,dist,z=None): F=G.F; F.at(x,y,yaw,fz(x,y) if z is None else z); gait(F,name,dist,ground=fz); return F
# ---- he goes in
def S14(t):
    base(t,lamp_=True,ppl=('docker',)); q=t-31.80; d=1.60*q; x,y=.05,-3.55-d; F=Fwalk('m_walk_fast_01',x,y,0,d+.35); lean(F,7,tw=4*math.sin(q*2)); w=ease(32.5,33.5,t); g=fist(F,'R',P2(F,.40,-.27,1.16+.30*w),A2(F,-.5,-.6,-.65),A2(F,1,.12,-.10),A2(F,-.1,.10,-1)); G.LN.at(g+[0,0,.006],yaw=90,swing=5*math.sin(t*6.4),tilt=4*math.sin(t*3.1)); G.LN.flick(t); F.look((.1,-12,1.7),head=.6); F.apply(); face(F,{},t,5); hose_in(t,F,1.9-.8*ease(31.8,34,t))
    kid(t,look=(x,y,1.35+.5*w),E=WORRY); u=ease(31.5,34.1,t); C.set(np.array([.74,2.95,1.58])*(1-u)+np.array([.56,2.25,1.52])*u,np.array([-.10,-6.4,1.98])*(1-u)+np.array([-.10,-6.4,2.20])*u,33,5.6,focus=(x,y,1.4),t=t)
def S15(t):
    base(t,F_=False,ppl=('docker','clerk','baker','maid')); hose_gone(t); a=ease(34.92,35.03,t); b_=1-math.exp(-max(0,t-34.92)*3); jolt=pulse(t,35.0,.10)
    def md(K): K.rig.root[2]-=2.2*jolt; K.rig.add('Spine2',rot(Y,-6*a+4*b_)); [K.rig.add(s_+' Clavicle',rot(X,(6 if s_=='L' else -6)*(jolt+.35*a))) for s_ in 'LR']; K.rig.fk()
    kid(t,look=np.array([.1,-6.4,1.4])*(1-a)+np.array([.7,-6.4,6.3])*a,E=mix(mix(WORRY,EFFORT,.4),FEAR,a),head=.7,lean=15-4*a,mid=md); u=ease(33.8,35.4,t); C.set(np.array([-.60,-.92,1.22])*(1-u)+np.array([-.50,-.74,1.25])*u,(.03,.42,1.335),62,3.0,focus=np.array(G.K.bone('Head'))+[0,-.08,.05],shake=2.2*jolt,t=t)
def S16(t):
    base(t,F_=False,ppl=('docker','clerk','baker','maid','granny')); hose_gone(t); kid(t,look=(.2,-6.4,6.0),E=FEAR,lean=11); u=ease(35.2,37.2,t); C.set(np.array([2.45,5.1,3.75])*(1-u)+np.array([2.05,4.2,3.95])*u,np.array([.15,-6.6,3.55])*(1-u)+np.array([.05,-6.8,4.25])*u,31+5*u,9,focus=(0,-7,5),shake=.7,t=t)
SCR=dict(SCREAM,JawOpen=1.28); SCR['BrowDown*']=.75; SCR['EyeSquint*']=.55; SCR['MouthStretch*']=.65; SCR['MouthFunnel']=.25
def S17(t):
    base(t,F_=False,ppl=('docker','clerk','baker','maid','granny')); hose_gone(t); a=ease(37.10,37.32,t)*(1-.80*ease(38.02,38.26,t)); br=ease(36.9,37.10,t)*(1-ease(37.10,37.25,t))
    def md(K): K.rig.add('Spine2',rot(Y,-7*br+9*a)); K.rig.root[0]+=2.6*a-1.0*br; K.rig.fk(); K.rig.add('Neck',rot(Y,5*a))
    kid(t,look=(.0,-6.4,2.3),E=mix(FEAR,SCR,a),lean=15,head=.85,mid=md); hk=np.array(G.K.bone('Head')); u=ease(37.0,38.3,t); C.set(np.array([-.44,-.98,1.10])*(1-u)+np.array([-.33,-.74,1.10])*u,hk*[1,1,0]+[.01,-.02,1.345],55,3.2,focus=hk+[0,-.08,.05],shake=1.2+1.6*a,t=t)
# ---- no pull for this
SLP=np.array([.58,.28,.27])
def S19a(t):
    base(t,F_=False,ppl=('docker','clerk','baker','maid')); hose_gone(t); a=ease(41.15,41.42,t); kid(t,look=np.array([.1,-6.4,3.0])*(1-a)+SLP*a,E=mix(FEAR,WORRY,.35*a),head=.62,lean=12); u=ease(40.8,42.1,t); C.set(np.array([1.38,-1.08,.60])*(1-u)+np.array([1.28,-.96,.60])*u,(.29,.36,.90),34,4.0,focus=(.05,.38,1.3),t=t); keyat((1.0,-1.5,.7),(0,.4,1.3),9)
def S19b(t):
    base(t,F_=False,ppl=()); hose_gone(t); kid(t,look=SLP,E=WORRY); u=ease(41.9,43.9,t); C.set(np.array([.36,-.60,.42])*(1-u)+np.array([.41,-.50,.24])*u,np.array([.570,.30,.315])*(1-u)+np.array([.585,.30,.215])*u,42,3.4,focus=(.6,.3,.26),t=t)
def S20a(t):
    base(t,F_=False,ppl=('docker','clerk','baker','maid')); hose_gone(t); a=ease(44.92,45.15,t); K=kid(t,look=np.array([.1,-6.4,2.2])*(1-a)+np.array([-.02,-.25,.10])*a,E=mix(FEAR,mix(STERN,WORRY,.4),ease(44.5,45.0,t)),head=.75-.33*a,lean=12); u=ease(43.6,45.4,t); C.set(np.array([.36,-1.70,1.05])*(1-u)+np.array([.17,-.98,.99])*u,np.array([.02,.42,1.10])*(1-u)+np.array([.02,.42,1.27])*u,50,3.6,focus=np.array(K.bone('Head'))+[0,-.08,.05],t=t)
def S20b(t):
    base(t,F_=False,ppl=()); hose_gone(t); K=kid(t,look=(-.10,-.30,.12),E=mix(STERN,SAD,.25),head=.62,lean=15-2*ease(46.3,47,t)); u=ease(45.3,47.0,t); C.set(np.array([-.32,-.74,.18])*(1-u)+np.array([-.24,-.60,.17])*u,(.0,.40,.79),25,8,focus=(0,.35,.6),t=t); keyat((-.45,-1.0,.30),(0,.35,1.32),24,.5)
def S21(t):
    base(t,F_=False,ppl=()); hose_gone(t); K=kid(t,look=(-.05,.10,.16),E=STERN,effort=1-.5*ease(47.2,47.5,t),lean=13); u=ease(47.2,48.0,t); C.set(np.array([-.40,-.62,.29])*(1-u)+np.array([-.34,-.54,.265])*u,(.0,.42,.175),50,3.4,focus=(-.03,.34,.20),t=t); keyat((-.7,-1.0,.7),(0,.4,.2),9)
# ---- out he comes
def S23(t):
    base(t,ppl=()); q=t-49.62; d=3.42*q; y=-7.35+d; x=.05*math.sin(q*3); F=Fwalk('m_run_neutral_01',x,y,180,d+.2); lean(F,12,tw=5*math.sin(d*2.9)); F.look((-.1,.5,1.35),head=.9); c=bp(F,'Head',(3,13.6,69)); w=ease(49.4,49.6,t); F.hand('L',c+bd(F,'Head',(0,1,0))*.045-bd(F,'Head',(0,0,1))*.085,A2(F,.1,.95,-.45),bd(F,'Head',(.10,-.12,1)),bd(F,'Head',(0,-1,.05))); F.rig.curl('L',(20,26,18),(14,14,10),spread=7); F.rig.curl('R',(66,80,50),(28,34,28),thumb_in=22); F.apply(); face(F,mix(MAD,{'EyeSquint*':.6},.3),t,5)
    p,dn,bk=fitting(F); z=F.pos[2]; yu=(-8.3+y)/2-.35; g=lambda a,b,h=.021:np.array([a,b,fz(a,b)+h]); Q=gpts(yu+.35,1.25); x0=Q[-1][0]; k=[g(x0+.05,yu+.05),g(x0-.10,yu-.16),g(x0-.32,yu-.10),g(x0-.42,yu+.28)]; m=np.linspace(yu+.7,y-.95,4)[:3] if y-.95>yu+1.0 else []; k+=[g((x0-.40)*(1-j/3)+(x-.10)*(j/3),v) for j,v in enumerate(m)]; k+=[g(x-.06,y-.70),np.array([x-.05,y-.46,z+.22]),np.array([x-.03,y-.33,z+.68]),np.array([x-.01,y-.27,z+1.05]),p+dn*.15+bk*.035,p+dn*.05,p-dn*.02]; nline(t,Q+k)
    h=bp(F,'Head',(0,0,96)); G.leak['k']=1; G.leak['o'].hide_render=False; G.leak['loc']=h+[0,-.10,-.20]; G.leak['o'].location=G.leak['loc']; kid(t,look=(0,-6,1.5),E=FEAR,lean=9,effort=.3)
    u=ease(49.6,51.4,t); C.set(np.array([-.42,-1.45,.95])*(1-u)+np.array([-.36,.05,1.12])*u,np.array([x*.5,-6.4,1.60])*(1-u)+np.array([x+.02,y,1.42])*u,37,4.5,focus=(x,y,1.5),shake=1.5,t=t)
def grips(F,K,w,far=None):
    """both fists on the shirt; w 0 = hands on the way, 1 = holding"""
    G.gk and [setattr(k,'value',ease(.75,1,w)) for k in G.gk]
    for sd,c,sg in (('R',G.gc[0],-1),('L',G.gc[1],1)):
        g=bp(K,'Spine2',c+np.array([3.9*ease(.75,1,w)+.6,0,1.0])); f=nrm(A2(F,1,-.22*sg,-.10)); pm=nrm(A2(F,-.15,-.38*sg,-1)); a=P2(F,.30,.24*sg,1.12); g=a*(1-w)+g*w; cu=(66*w+20*(1-w),82*w+24*(1-w),50*w+16*(1-w)); fist(F,sd,g-f*.078-pm*.034,A2(F,-.25,.75*sg,-.75),f,pm,curl=cu)
def Fstand(t,y=-.20,lean_=10,yaw=180,tw=0,look=None,head=.8,x=0.0,low=0.0,f0=40):
    F=G.F; F.at(x,y,yaw,gz(x,y)); loopclip(F,'m_idle_neutral_01',f0+t*30)
    if low: F.rig.root[2]-=low*100; F.rig.fk(); settle(F)
    lean(F,lean_,tw=tw)
    if look is not None: F.look(np.asarray(look,float)+[.02*noise1(t,11),0,.02*noise1(t,12)],head=head)
    return F
def wrists(F,K,w=1.0):
    """the boy takes hold of the man's wrists"""
    for sd,fs,sg in (('L','R',1),('R','L',-1)):
        h=F.bone(fs+' Hand'); e=F.bone(fs+' Forearm'); u=nrm(e-h); p=h+u*.045; f=nrm(np.array([-.30*sg,-.55,.75])); pm=nrm(np.array([-1.0*sg,-.05,.10])); q=p-f*.070-pm*.040+[.012*sg,0,-.012]; r0=G.rail+np.array([.165*sg,.06,.034]); K.hand(sd,r0*(1-w)+q*w,A2(K,-.1,.9*sg,-.8),f*w+np.array([0,-1,-.42])*(1-w),pm*w+np.array([0,-.38,-1])*(1-w)); K.rig.curl(sd,(46,58,40),(24,28,22),spread=2,thumb_in=14)
def helm_rest(): G.HP.at(HELP+[0,0,gh(HELP[0],HELP[1])+.128],(rot(Z,205)@rot(X,96)@rot(Y,14)).tolist())
def S24(t,part='a'):
    base(t,helm=False,prop=True,ppl=() if part=='a' else ('docker','baker')); y=-1.05+.85*ease(51.0,51.78,t); w=ease(51.92,52.12,t); yk=ease(52.16,52.32,t)*(1-.25*ease(52.45,52.7,t)); sh=(math.sin((t-52.3)*17)*math.exp(-abs(t-52.6)*2.0) if t>52.3 else 0)*.8; s2=.9*math.sin((t-52.7)*13)*math.exp(-abs(t-53.05)*2.2) if part=='b' else 0; sh+=s2
    K=G.K; G.st.beats=SB; G.st.pose(t,lean=4+11*yk+3*sh,effort=.25,hands=True); K.rig.root+=np.array([4.0*yk+.8*sh,0,1.2*yk]); K.rig.add('Spine2',rot(Y,-7*yk)); [K.rig.add(s_+' Clavicle',rot(X,(9 if s_=='L' else -9)*yk)) for s_ in 'LR']; K.rig.fk()
    F=Fstand(t,y=y,lean_=6+7*w+2*sh,look=np.array(K.bone('Head'))+[0,-.05,.06],head=.9)
    if t<51.98 and part=='a': S_=snap(F); dd=.95*ease(51.0,51.78,t); gait(F,'m_walk_fast_01',dd+.2,ground=fz); lean(F,6); F.look(np.array(K.bone('Head'))+[0,0,.06],head=.9); mixsnap(F,S_,1-ease(51.52,51.96,t))
    grips(F,K,w); th=ease(51.28,51.50,t)
    if t<51.92 and part=='a':   # the helmet flies out of his left hand
        k=1-ease(51.62,51.92,t); p=P2(F,.30-.24*th,.20+.50*th,1.30-.14*th); f=nrm(A2(F,.55-.6*th,.35+.5*th,-.55)); pm=nrm(A2(F,-.1,-1+.6*th,-.35)); F.rig.fk(); hw=F.bone('L Hand'); F.hand('L',hw*(1-k)+p*k,A2(F,-.35,.8,-.6),f,pm); F.rig.curl('L',(40,48,34) if t<51.46 else (12,16,12),(16,20,14),spread=4)
    K.look(np.array(F.bone('Head'))+[0,.10,.08],head=.85); wrists(F,K,ease(52.25,52.5,t)); K.apply(); face(K,KF(t,(51.3,FEAR),(52.1,SHOCK),(52.6,mix(SHOCK,FEAR,.5))),t,3); F.apply(); face(F,mix(MAD,{'JawOpen':.45,'MouthStretch*':.4,'EyeWide*':.35},.35+.2*math.sin(t*5)),t,21,talk=.0 if t<52.5 else .9,bl=False)
    if t<51.92 and part=='a':
        rel=51.47
        if t<rel: G.HP.at(F.bone('L Hand')+A2(F,.06,.10,-.13),(rot(Z,180-40*th)@rot(X,30*th)).tolist())
        else: u=t-rel; p0=P2(F,.08,.80,1.03); G.HP.at(p0+np.array([-2.9*u,-.4*u,1.1*u-4.9*u*u]),(rot(Z,140+300*u)@rot(X,30+220*u)).tolist())
    else: helm_rest()
    hose_down(t); hk=np.array(K.bone('Head')); hf=np.array(F.bone('Head'))
    if part=='a': u=ease(51.2,52.7,t); keyat((.62,.30,1.15),hf+[0,0,.05],9,.5); C.set(np.array([-.66,1.66,1.64])*(1-u)+np.array([-.58,1.44,1.62])*u,np.array([.03,-.35,1.53])*(1-u)+np.array([.05,-.20,1.55])*u,44,3.2,focus=hf+[0,.10,.05],shake=.8+1.2*pulse(t,52.2,.1),t=t)
    else: u=ease(52.6,53.7,t); keyat((1.5,-.75,1.7),(0,.1,1.4),13,.7); C.set(np.array([1.86,.02,1.34])*(1-u)+np.array([1.62,.08,1.34])*u,np.array([.0,.235,1.30]),45,3.6,focus=(.02,.25,1.4),shake=1.0+1.2*pulse(t,52.9,.12),t=t)
def S25(t):
    base(t,helm=False,prop=True,ppl=()); im=54.92; dk=ease(54.66,54.92,t)*(1-.55*ease(55.55,56.0,t)); tn=ease(54.40,54.58,t)*(1-ease(54.66,54.86,t)); sk=math.exp(-max(0,t-im)*3.2) if t>im-.05 else 0
    K=G.K; G.st.beats=SB; G.st.pose(t,lean=14+20*dk,effort=.2,hands=True); K.rig.root+=np.array([3.2,0,.8-6*dk]); K.rig.add('Spine2',rot(Y,-6*(1-dk))); K.rig.fk()
    for s_,sg in (('L',1),('R',-1)): pass
    F=Fstand(t,y=-.18,lean_=12+15*dk,low=.10*dk,look=(np.array(K.bone('Head'))+[0,0,.05])*(1-tn)+np.array([-2.6,-.8,2.4])*tn,head=.9,tw=-16*tn); grips(F,K,1.0); K.look((np.array(F.bone('Head'))+[0,.05,.0])*(1-dk)+np.array([.0,-.20,.75])*dk,head=.85); wrists(F,K,1.0); K.apply(); face(K,FEAR,t,3); F.apply(); face(F,mix(mix(MAD,{'JawOpen':.5},.3),mix(SHOCK,{'EyeBlink*':.9,'BrowDown*':.6,'JawOpen':.2},dk),ease(54.42,54.55,t)),t,21,talk=.9*(1-ease(54.3,54.4,t)),bl=False); helm_rest(); hose_down(t)
    u=ease(53.5,56.1,t); keyat((.7,.9,1.2),(0,-.2,1.6),3.0,.6); C.set(np.array([.98,3.30,1.08])*(1-u)+np.array([.86,2.95,1.10])*u,np.array([-.28,-6.4,3.05])*(1-u)+np.array([-.26,-6.4,2.75])*u,30,6.3,focus=(0,-.1,1.4),shake=.5+4.5*sk,t=t)
def S26(t):
    base(t,helm=False,prop=True,ppl=('docker','clerk','maid','granny')); a=ease(55.9,56.4,t); F=Fstand(t,y=-.20,yaw=-64,lean_=3,look=(.3,-6.4,2.6),head=.75,f0=80); K=G.K; G.st.beats=SB; G.st.pose(t,lean=9,effort=.2); K.look((.3,-6.4,2.2),head=.8); breathe(F,t,2.2,.55)
    g=bp(K,'Spine2',(9,9.5,45)); F.hand('R',np.array(g)+[0,-.055,.035],A2(F,-.55,-.6,-.6),np.array([.0,1,-.25]),np.array([.0,.25,-1])); F.rig.curl('R',(26,34,26),(12,14,10),spread=5); F.apply(); K.apply(); face(K,mix(SHOCK,FEAR,.5),t,3); face(F,KF(t,(56.0,FEAR),(56.6,{'EyeWide*':.55,'BrowInnerUp':.75,'JawOpen':.34}),(57.3,{'EyeWide*':.25,'BrowInnerUp':.95,'JawOpen':.24,'MouthFrown*':.3})),t,21); helm_rest(); hose_down(t); h=np.array(F.bone('Head')); u=ease(56.0,57.4,t); C.set(np.array([-.98,-1.24,1.56])*(1-u)+np.array([-.86,-1.06,1.60])*u,h+[.03,.0,.055],60,3.0,focus=h+[-.04,-.08,.06],t=t)
def S27(t):
    base(t,helm=False,prop=True,ppl=()); a=ease(57.20,57.78,t); yaw=180+50*(1-a)
    F=Fstand(t,y=-.20,yaw=yaw,lean_=4+4*a,look=np.array([2.6,-1.8,1.7])*(1-a)+np.array([.0,.45,1.38])*a,head=.8,f0=110); K=G.K; G.st.beats=SB; G.st.pose(t,lean=8,effort=.2); K.look(np.array(F.bone('Head'))+[0,.08,.05],head=.85); breathe(F,t,2.0,.5)
    for sd,sg,c in (('R',-1,(12.5,7.0,41)),('L',1,(12.5,-7.0,41))): g=bp(K,'Spine2',c); w=a if sd=='L' else 1; q=np.array(g)+[0,-.075,.02]; p0=P2(F,.10,.30*sg,.92); F.hand(sd,p0*(1-w)+q*w,A2(F,-.3,.75*sg,-.75),nrm(A2(F,1,-.25*sg,.10)),nrm(A2(F,.2,-.5*sg,-1))); F.rig.curl(sd,(20,26,20),(12,14,10),spread=5)
    F.apply(); K.apply(); face(K,mix(FEAR,SAD,.6),t,3); face(F,KF(t,(57.35,{'BrowInnerUp':.9,'JawOpen':.24,'EyeWide*':.3}),(57.95,{'BrowInnerUp':1.0,'JawOpen':.16,'MouthFrown*':.25}),(58.5,mix(SOFT,{'JawOpen':.10,'BrowInnerUp':1.0},.4))),t,21); helm_rest(); hose_down(t); h=np.array(F.bone('Head')); u=ease(57.2,58.7,t); keyat((.52,.80,1.50),h+[0,0,.05],14,1.0); C.set(np.array([-.60,1.45,1.52])*(1-u)+np.array([-.50,1.20,1.50])*u,np.array([.06,-.22,1.58]),55,3.0,focus=h+[0,.10,.05],t=t)
KN2=(-.76,.44)
def S28(t):
    base(t,helm=False,prop=True,ppl=('docker','clerk','maid','granny','baker')); K=G.K; k=.80+.20*ease(58.45,59.0,t); ans=ease(60.42,60.6,t)
    G.st.beats=SB; G.st.pose(t,lean=6,effort=.0); K.rig.add('Spine2',rot(Z,-20)); breathe(K,t,1.2,.4); F=G.F; F.at(*KN2,yawto(*KN2,-.02,.52),gz(*KN2)); F.rig.reset(); kneel(F,k,side='L',lean_=9,low=.15,hip=4,open_=.42); breathe(F,t,1.4,.45); F.look(np.array(K.bone('Head'))+[-.05,-.05,.05],head=.9); K.look(np.array(F.bone('Head'))+[.05,-.05,.05],head=.80)
    ua,fa=K.bone('R UpperArm'),K.bone('R Forearm'); q=ua*.55+fa*.45+np.array([-.075,.03,.035]); w=ease(58.65,59.15,t); p0=P2(F,.34,.20,.95); F.hand('L',p0*(1-w)+q*w,A2(F,-.25,.7,-.8),nrm(np.array([.80,.10,.30])),nrm(np.array([.55,-.35,-.75]))); F.rig.curl('L',(30,36,26),(16,18,12),spread=6); F.rig.fk(); kn=F.bone('R Calf')+np.array([-.02,-.015,.075])-A2(F,.10,0,0); F.hand('R',kn,A2(F,-.4,-.75,.1),nrm(A2(F,.92,.25,-.25)),nrm(A2(F,-.1,.15,-1))); F.rig.curl('R',(24,32,24),(12,14,10),spread=5)
    F.apply(); K.apply(); face(F,KF(t,(58.6,mix(SOFT,{'BrowInnerUp':.9},.5)),(60.4,SOFT),(60.9,mix(SOFT,SMILE,.45))),t,21,talk=.75*ease(59.45,59.6,t)*(1-ease(60.15,60.35,t))); face(K,KF(t,(58.6,SAD),(59.6,mix(SAD,{'EyeWide*':.35,'BrowInnerUp':.8,'JawOpen':.12},.7)),(60.4,{'EyeWide*':.45,'BrowInnerUp':.75,'JawOpen':.12}),(61.0,mix(SHOCK,SMILE,.45))),t,3,talk=.6*ans*(1-ease(60.85,61.0,t))); helm_rest(); hose_down(t)
    u=ease(58.4,61.2,t); keyat((-.35,-1.6,1.5),(-.35,.5,1.2),9,.8); C.set(np.array([-.36,-2.05,1.12])*(1-u)+np.array([-.36,-1.62,1.10])*u,np.array([-.37,.5,1.10])*(1-u)+np.array([-.36,.5,1.14])*u,43,4.0,focus=(-.35,.45,1.2),t=t)
SHOTS=[('S14',31.80,33.90,S14),('S15',33.90,35.35,S15),('S16',35.35,37.10,S16),('S17',37.10,38.30,S17),('S19a',40.90,42.00,S19a),('S19b',42.00,43.80,S19b),('S20a',43.80,45.40,S20a),('S20b',45.40,47.00,S20b),('S21',47.00,48.00,S21),('S23',49.65,51.30,S23),('S24a',51.30,52.66,lambda t:S24(t,'a')),('S24b',52.66,53.64,lambda t:S24(t,'b')),('S25',53.64,56.05,S25),('S26',56.05,57.35,S26),('S27',57.35,58.60,S27),('S28',58.60,61.20,S28)]
