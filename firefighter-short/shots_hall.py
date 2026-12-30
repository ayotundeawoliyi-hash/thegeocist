# inside the burning building: hose to helmet, no tank, breath on the glass, the pull, the calm face, the helmet full of smoke
from post import NIGHT
from moves import *
def GRADE(t): return dict(NIGHT,glow=.20) if t<30 else NIGHT
def helmfog(ch):
    """thin disc behind the front glass: breath mist and rising smoke"""
    m,t=newmat('helmfog'); t.n.remove(t.b); M=lambda o,a,b=0.:t.add('ShaderNodeMath',operation=o,inp={0:a,1:b}).outputs[0]; V={k:t.add('ShaderNodeValue') for k in ('FOG','LEVEL','W')}
    for k,v in V.items(): v.name=k; v.outputs[0].default_value=0
    q=t.add('ShaderNodeTexCoord').outputs['Object']; sp=t.add('ShaderNodeSeparateXYZ',inp={0:q}); x,y=sp.outputs[0],sp.outputs[1]; W=V['W'].outputs[0]
    def ns(sc_,dy,wk,det=5,ro=.58):
        c=t.add('ShaderNodeCombineXYZ',inp={0:x,1:M('SUBTRACT',y,M('MULTIPLY',W,dy)),2:0.}).outputs[0]; return t.add('ShaderNodeTexNoise',noise_dimensions='4D',inp={'Vector':c,'W':M('MULTIPLY',W,wk),'Scale':sc_,'Detail':det,'Roughness':ro}).outputs[0]
    sst=lambda v,a,b:t.add('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP',inp={0:v,1:a,2:b,3:0,4:1}).outputs[0]
    r1=M('SQRT',M('ADD',M('POWER',M('MULTIPLY',x,.95),2),M('POWER',M('MULTIPLY',M('ADD',y,.42),.85),2))); a1=M('MULTIPLY',sst(M('ADD',M('SUBTRACT',M('MULTIPLY',V['FOG'].outputs[0],1.12),r1),M('MULTIPLY',M('SUBTRACT',ns(5.5,.02,.10),.5),.55)),-.10,.62),.66)
    n=M('ADD',M('MULTIPLY',ns(1.7,.55,.55),.75),M('MULTIPLY',ns(4.6,.80,.9),.45)); lv=M('SUBTRACT',M('MULTIPLY',V['LEVEL'].outputs[0],3.2),1.55); a2=M('MULTIPLY',sst(M('ADD',M('SUBTRACT',lv,y),M('MULTIPLY',M('SUBTRACT',n,.60),3.0)),-.15,1.05),.90); a=M('MAXIMUM',a1,a2)
    shd=M('ADD',M('MULTIPLY',M('SUBTRACT',ns(1.5,.6,.6,4,.52),.38),3.6),.34); cs=t.add('ShaderNodeVectorMath',operation='SCALE',inp={0:(.150,.136,.124),3:shd}).outputs[0]; col=t.add('ShaderNodeMix',data_type='RGBA',inp={0:M('DIVIDE',a2,M('ADD',a,.001)),6:(.36,.385,.40,1),7:(0,0,0,1)}); t.link(cs,col.inputs[7]); df=t.add('ShaderNodeBsdfDiffuse',inp={0:col.outputs[2]}); em=t.add('ShaderNodeEmission',inp={0:col.outputs[2],1:.12}); sh=t.add('ShaderNodeAddShader',inp={0:df.outputs[0],1:em.outputs[0]}).outputs[0]; t.link(t.add('ShaderNodeMixShader',inp={0:a,1:t.add('ShaderNodeBsdfTransparent').outputs[0],2:sh}).outputs[0],t.out.inputs[0])
    try: m.cycles.emission_sampling='NONE'
    except Exception: pass
    k=56; A=np.linspace(0,2*np.pi,k,endpoint=False); P=[(0,0,0)]+[(math.cos(a_),math.sin(a_),0) for a_ in A]; o=mesh('helmfog',P,[(0,i+1,(i+1)%k+1) for i in range(k)],m); o.visible_shadow=False
    R=Matrix(((0,.0995,.995,15.95),(1,0,0,0),(0,.995,-.0995,77.75),(0,0,0,1)))@Matrix.Diagonal((7.25,7.25,7.25,1)); bonefix(ch,'Head',o,R); return {k_:v.outputs[0] for k_,v in V.items()},o
def build_set():
    global C
    G.sd=world(sc,'day'); G.wd=sc.world; G.sn=world(sc,'night'); G.wn=sc.world; G.H=Hall(sc,FX_); G.dc=[o for o in bpy.data.objects if o.name.startswith('card')][0]
    F=G.F=Actor(cast.fireman('smoke')); G.Fobs=allof(F.ch); G.LN=Lantern(6); G.LNo=tree(G.LN.root); G.fog,G.fogo=helmfog(F.ch); F.at(HX,.6,0); F.rig.reset(); F.rig.fk(); G.LI=Line(hoseQ(F,'back')); G.LIo=[G.LI.h.o]
    l=bpy.data.lights.new('key','AREA'); l.size=.6; l.color=(1,.68,.40); G.key=link(bpy.data.objects.new('key',l)); G.key.visible_glossy=False
    ch=charred(); add('h_under',[mv(rbox(9,12,.04,.005,1),TR(HX,0,-.12))],once('soot',lambda:kit.plain('soot',(.012,.010,.009),.95))); G.sag=add('sagbeam',[mv(beam(6.6,.26,.30,777),TR(3.3,0,0))],ch); G.sag.location=(HX-3.3,-1.9,3.35); G.sag2=add('sagbeam2',[mv(beam(3.4,.18,.2,778),TR(1.7,0,0))],ch); G.sag2.location=(HX+3.1,-2.4,3.5); G.bur=FX_.add('dustA',(HX+1.5,-1.6,.05),5.2,4.2,once=40.06,speed=1.15,dens=1.1,amb=(.018,.012,.010),sun=(.17,.095,.050),glow=(.42,.15,.028),gh=.7,gam=.9,bot=.02)
    C=G.cam=Cam(sc)
def mode(m):
    d=m=='day'; sc.world=G.wd if d else G.wn; G.sd.hide_render=not d; G.sn.hide_render=d; sc.view_settings.exposure=.30 if d else .36; l=G.H.door.data; l.energy=300 if d else 70; l.color=(.82,.91,1.0) if d else (.45,.62,1.0); sc.world.light_settings.distance=3.0; sc.world.light_settings.ao_factor=1.0; G.sag.hide_render=G.sag2.hide_render=d; G.sag.rotation_euler=(0,0,0); G.sag2.rotation_euler=(0,0,math.pi); G.fog['FOG'].default_value=0; G.fog['LEVEL'].default_value=0
def hoseQ(F,way,slack=1.0,g=None):
    x,y,z=F.pos
    if way=='back':  # he looks away from the door
        sw=.030*math.sin(y*5.2); Q=[(x+.075+sw,y+.245,1.00),(x+.13+sw,y+.25,.64),(x+.115+sw*.5,y+.34,.27),(x+.02,y+.66,.06),(x-.13,y+1.15,.024),(x+.06,y+2.0,.024),(x+.22,y+2.9,.024),(x-.06,y+3.8,.024),(HX-.03,5.35,.03),(HX,5.75,.10),(HX,6.5,.2)]
    else: Q=[(x+.04,y-.42,.55),(x+.12,y-.48,.12),(x+.36,y-.36,.026),(x+.70,y+.05,.024),(x+.74,y+.8,.024),(x+.44,y+1.6,.024),(x+.15,y+2.6,.024),(HX+.05,5.4,.10),(HX,6.4,.2)]
    return helm_line(F,[q for q in Q if q[1]<6.6])
def hose(F,t,way,P=None,per=.40):
    P=hoseQ(F,way) if P is None else P; L=float(path_len(P)[-1]); st=VAIR*per; o=(VAIR*t)%st; G.LI.set(P,[(L-o-k*st,1) for k in range(12) if 0<L-o-k*st<L])
def keyl(F,e,fwd=.9,left=.45,up=.18,size=.6,col=(1,.68,.40)):
    c=bp(F,'Head',(10,0,77)); f=bd(F,'Head',(1,0,0)); l=bd(F,'Head',(0,1,0)); p=c+f*fwd+l*left+[0,0,up]; G.key.location=p; G.key.rotation_euler=(Vector(p)-Vector(c)).to_track_quat('Z','Y').to_euler(); G.key.data.energy=e; G.key.data.size=size; G.key.data.color=col
def lamp_hand(F,p,t,on=True):
    show(G.LNo,on); G.LN.l.hide_render=not on
    if not on: return
    g=fist(F,'R',p,A2(F,-.5,-.6,-.65),A2(F,1,.12,-.10),A2(F,-.1,.10,-1)); G.LN.at(g+[0,0,.006],yaw=F.yaw+90,swing=3*math.sin(t*4.4),tilt=3+2*math.sin(t*3.1)); G.LN.flick(t)
TERR={'EyeWide*':1.0,'BrowInnerUp':1.0,'BrowOuterUp*':.35,'JawOpen':.50,'MouthStretch*':.45,'MouthFrown*':.25}
CALM={'BrowDown*':.35,'EyeSquint*':.16,'JawOpen':.10,'MouthFrown*':.12}
def S02b(t):
    mode('day'); F=G.F; q=t-6.3; d=1.10*(1-math.exp(-q*1.15)); F.at(HX,1.00-d,0,0); gait(F,'m_walk_neutral_01',.55+d); plant(F); lean(F,6,tw=6*math.sin(q*1.3)); tu=ease(7.75,8.55,t); lamp_hand(F,P2(F,.42,-.24,1.46+.02*math.sin(t*2)),t)
    F.rig.add('Spine2',rot(Z,16*tu)); F.look(np.array([HX+2.2*tu,F.pos[1]-2.4+.2*tu,1.60]),head=.85); F.apply(); face(F,mix(CALM,{'BrowDown*':.55,'BrowInnerUp':.2,'EyeSquint*':.2,'JawOpen':.16},tu),t,5); hose(F,t,'back'); keyl(F,9*ease(7.6,8.3,t),fwd=.85,left=.10,up=.22); G.fog['FOG'].default_value=.30*max(0,math.sin((t-7.9)*3.2)); G.fog['W'].default_value=t
    h=bp(F,'Head',(0,0,77)); ft=bp(F,'Head',(-16,0,66)); y=F.pos[1]
    p=KF(t,(6.2,(HX+.16,5.7,.62)),(6.95,(HX+.42,y+2.25,1.02)),(7.55,(HX+.62,y+1.15,1.66)),(8.15,(HX+1.02,y+.02,1.70)),(8.84,(HX+.60,y-.80,1.66))); l=KF(t,(6.2,(HX+.12,3.0,.10)),(6.95,(HX+.03,y+.25,1.05)),(7.55,ft+[0,0,.02]),(8.15,h+[0,-.02,0]),(8.84,h+[0,0,-.02])); C.set(p,l,KF(t,(6.2,28),(7.5,38),(8.84,46)),KF(t,(6.2,5.6),(7.6,3.6),(8.84,3.2)),focus=KF(t,(6.2,(HX+.1,3.4,.05)),(7.3,ft),(8.0,h),(8.5,h+(p-h)*.10)),t=t)
def S03b(t):
    mode('day'); F=G.F; q=t-10.2; d=.95*q; F.at(HX-.04,1.75-d,0,0); gait(F,'m_walk_neutral_01',.2+d); plant(F); lean(F,5); lamp_hand(F,P2(F,.40,-.27,1.34),t); F.look(np.array([HX-.9+1.2*ease(10.6,11.8,t),-6,1.5]),head=.6); F.apply(); face(F,CALM,t,5); hose(F,t,'back'); keyl(F,0)
    y=F.pos[1]; u=q/2.2; c=np.array([HX-.70+.18*u,3.95-1.35*u,1.62-.10*u]); C.set(c,(HX+.02,y,1.20),40,4.5,focus=(HX,y+.15,1.4),t=t)
def facing(t,x=HX,y=.6,yaw=180,nod=0):
    F=G.F; F.at(x,y,yaw,0); loopclip(F,'m_idle_neutral_01',40+t*30); plant(F); lean(F,4); return F
def S04(t):
    mode('day'); F=facing(t); lamp_hand(F,P2(F,.30,-.27,1.10),t); c=((t-12.46)%1.45)/1.45; ex=math.sin(math.pi*min(1,c/.42))**1.2 if c<.42 else 0; F.rig.add('Spine2',rot(Y,-2.2*math.sin(math.pi*min(1,max(0,(c-.42)/.58))))); F.look(np.array([HX+.12,3.2,1.62]),head=.9); F.apply(); fg=KF(c,(0,.12),(.36,1.0),(.62,.62),(1,.12)); G.fog['FOG'].default_value=fg; G.fog['W'].default_value=t*.6; face(F,mix(CALM,{'JawOpen':.30,'MouthFunnel':.35,'BrowInnerUp':.2},ex),t,5); hose(F,t,'front'); g=bp(F,'Head',(16.4,0,77.75)); f=bd(F,'Head',(1,0,0)); l=bd(F,'Head',(0,1,0)); keyl(F,8,fwd=.75,left=.55,up=.22); u=ease(12.3,14.0,t); C.set(g+f*(.56-.07*u)+l*(.115-.03*u)+[0,0,.022],g+[0,0,-.004],58,2.8,focus=g-f*.012,t=t)
def S05(t):
    mode('day'); F=G.F; F.at(HX,.4,0,0); loopclip(F,'m_idle_neutral_02',70+t*30); plant(F); w=ease(15.90,16.05,t)*(1-ease(16.34,16.66,t)); pre=ease(15.60,15.88,t)*(1-w); F.rig.root[0]+=-1.0*pre+2.2*w; F.rig.fk(); lean(F,4+8*w,tw=9*pre-9*w); lamp_hand(F,P2(F,.36,-.28,1.20),t)
    gp=P2(F,-.10-.05*pre+.27*w,.300-.02*w,1.02+.05*w); f=A2(F,1,-.12,.10); f/=np.linalg.norm(f); pm=A2(F,.10,-1,0); pm=pm-f*(pm@f); pm/=np.linalg.norm(pm); fist(F,'L',gp-f*.078-pm*.032,A2(F,-1,.45,-.35),f,pm,curl=(66,80,52),thumb=(24,30,24)); F.look(np.array([HX+.35,-3,1.3]),head=.6); F.apply(); face(F,CALM,t,5); keyl(F,0)
    x,y=HX,.4; ax=np.cross(f,pm); ax=ax*np.sign(ax[2]); s=1-w; H_=F.a2w(F.rig.G[F.rig.b('Head')]@(F.ch['helm_hose']-F.rig.P0[F.rig.b('Head')])+F.rig.P[F.rig.b('Head')]); d=bd(F,'Head',(0,0,-1)); bk=A2(F,-1,0,0); T=np.array([HX,5.55,.12])
    up=[H_-d*.02,H_+d*.05,H_+d*.14+bk*.03,np.array([x+.09,y+.29,1.32+.02*w]),(np.array([x+.21,y+.27,1.17])*s+np.array([x+.23,y+.13,1.20])*w),gp+ax*.055+bk*.012,gp,gp-ax*.055+bk*.014]
    lo=[]; g0=gp-ax*.12+bk*.055; lo.append(g0)
    for ty,tz,tx in ((.52,.58,.35),(.78,.20,.36),(1.20,.030,.27),(2.0,.024,.10),(3.0,.024,-.10),(4.2,.024,.02)): u=(ty)/5.3; st=g0*(1-u)+T*u-np.array([0,0,.30*math.sin(math.pi*u)]); lo.append(np.array([x+tx,y+ty,tz])*s+st*w)
    P=catmull(np.array(up+lo+[T,T+[0,.9,.05]]),10); hose(F,t,'',P=P); u=ease(15.6,16.6,t); C.set((HX+1.42-.10*u,.24,1.17-.02*u),(HX+.18,.42,1.03),46,3.2,focus=gp,t=t)
def S18(t):
    mode('night'); F=facing(t,yaw=177); lamp_hand(F,P2(F,.34,-.30,1.06),t); br=math.sin((t-38.3)*2*math.pi/2.1); F.rig.add('Spine2',rot(Y,-1.6*br)); F.look(np.array([HX+.25+.5*math.sin(t*1.1),4,1.62-.1*ease(39.4,40.2,t)]),head=.8); F.apply(); G.fog['FOG'].default_value=.42*max(0,-br); G.fog['W'].default_value=t*.6; face(F,mix(CALM,SOFT,.25),t,5); hose(F,t,'front'); keyl(F,8.5,fwd=.85,left=.50,up=.22)
    a=KF(t,(38.3,1.5),(39.35,3),(39.5,6.5),(39.75,7.5)); z=t-39.75; a=a if z<0 else min(33,7.5+.5*150*z*z); G.sag.rotation_euler=(0,math.radians(a),0); G.sag2.rotation_euler=(0,math.radians(min(40,2+.5*190*max(0,t-40.0)**2)),math.pi); h=bp(F,'Head',(6,0,77)); u=ease(38.2,41.0,t); C.set(np.array([HX+.44,2.55,1.60])*(1-u)+np.array([HX+.26,1.72,1.62])*u,h*(1-.0)+np.array([.10*(1-u),0,.05*(1-u)]),50,3.6,focus=bp(F,'Head',(15,0,77)),t=t)
def S22(t):
    mode('night'); F=facing(t,yaw=179); lamp_hand(F,P2(F,.34,-.30,1.06),t); L=KF(t,(48.0,.02),(48.35,.30),(48.9,.52),(49.5,.86)); G.fog['LEVEL'].default_value=L; G.fog['W'].default_value=t*1.15; cg=[48.62,48.90,49.22]; k=sum(math.exp(-((t-c)/.075)**2) for c in cg); al=ease(48.10,48.30,t); F.rig.add('Spine2',rot(Y,9*k)); lean(F,3*al); F.look(np.array([HX+.1+.5*ease(48.4,48.55,t)-.55*ease(48.95,49.15,t),2.6,1.60-.45*pulse(t,48.32,.12)]),head=.85); F.rig.add('Head',rot(Y,11*k)@rot(X,5*math.sin(t*9)*al))
    r=ease(48.75,49.05,t); c=bp(F,'Head',(3,13.6,70)); 
    if r>0: p0=np.array(F.bone('L Hand')); p1=c+bd(F,'Head',(0,1,0))*.045-bd(F,'Head',(0,0,1))*.085; F.hand('L',p0*(1-r)+p1*r,A2(F,-.2,.9,-.55),bd(F,'Head',(.10,-.12,1)),bd(F,'Head',(0,-1,.05))); F.rig.curl('L',(20,26,18),(14,14,10),spread=7)
    F.apply(); face(F,KF(t,(48.0,CALM),(48.20,mix(SHOCK,FEAR,.4)),(48.55,TERR),(48.62,{'EyeBlink*':.85,'JawOpen':.75,'BrowDown*':.7,'MouthStretch*':.4}),(48.78,TERR),(48.90,{'EyeBlink*':.9,'JawOpen':.8,'BrowDown*':.8,'MouthStretch*':.4}),(49.05,TERR),(49.22,{'EyeBlink*':.9,'JawOpen':.8,'BrowDown*':.8}),(49.4,FEAR)),t,5,bl=False); hose(F,t,'front'); keyl(F,8.5,fwd=.80,left=.50,up=.22); g=bp(F,'Head',(16.4,0,77.75)); u=ease(47.9,49.7,t); C.set(np.array([HX+.13,1.44,1.625])*(1-u)+np.array([HX+.10,1.34,1.62])*u,np.array([HX+.01,.76,1.60]),54,3.4,focus=g,shake=1.2*al,t=t)
SHOTS=[('S02b',6.2,8.84,S02b),('S03b',10.2,12.40,S03b),('S04a',12.40,13.88,S04),('S05a',15.64,16.55,S05),('S18',38.30,40.90,S18),('S22',48.0,49.65,S22)]
