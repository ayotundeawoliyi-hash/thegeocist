# the town street of 1878. x runs along the street, houses stand at y=+-6.4
from props import *
import kit, props
from props import _L
Y0=6.4; KERB=4.55
def paint(name,col,wear=.35,rough=.42,under=(.30,.20,.12)):
    def f():
        m,t=newmat(name); b=t.b; g=t.add('ShaderNodeNewGeometry'); po=g.outputs['Pointiness']; pos=g.outputs['Position']; n=t.add('ShaderNodeTexNoise',inp={'Vector':pos,'Scale':9,'Detail':8,'Roughness':.7}).outputs[0]; n2=t.add('ShaderNodeTexNoise',inp={'Vector':t.add('ShaderNodeMapping',inp={'Vector':pos,'Scale':(1,1,.12)}).outputs[0],'Scale':14,'Detail':6,'Roughness':.6}).outputs[0]
        k=t.add('ShaderNodeMapRange',inp={0:t.add('ShaderNodeTexNoise',inp={'Vector':pos,'Scale':34,'Detail':5,'Roughness':.6}).outputs[0],1:.74-.05*wear,2:.77-.05*wear,3:0,4:.75}).outputs[0]
        c=t.add('ShaderNodeMix',data_type='RGBA',inp={0:n2,6:tuple(v*.80 for v in col)+(1,),7:tuple(min(1,v*1.15) for v in col)+(1,)}).outputs[2]; t.link(t.add('ShaderNodeMix',data_type='RGBA',inp={0:k,6:c,7:under+(1,)}).outputs[2],b.inputs['Base Color']); t.link(t.add('ShaderNodeMix',inp={0:k,2:rough,3:.85}).outputs[0],b.inputs['Roughness']); t.link(t.add('ShaderNodeBump',inp={'Height':t.add('ShaderNodeMath',operation='SUBTRACT',inp={0:t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:n2,1:.5}).outputs[0],1:k}).outputs[0],'Strength':.35,'Distance':.003}).outputs[0],b.inputs['Normal']); return m
    return once(name,f)
def gilt():
    def f(): m,t=newmat('gilt'); t.b.inputs['Base Color'].default_value=(.90,.62,.22,1); t.b.inputs['Metallic'].default_value=.35; t.b.inputs['Roughness'].default_value=.38; return m
    return once('gilt',f)
def shopglass():
    def f():
        m,t=newmat('shopglass'); t.n.remove(t.b); fr=t.add('ShaderNodeFresnel',inp={'IOR':1.45}).outputs[0]; pos=t.add('ShaderNodeNewGeometry').outputs['Position']; bp=t.add('ShaderNodeBump',inp={'Height':t.add('ShaderNodeTexNoise',inp={'Vector':pos,'Scale':1.6,'Detail':1}).outputs[0],'Strength':.10,'Distance':.05}).outputs[0]; gl=t.add('ShaderNodeBsdfGlossy',inp={'Roughness':.015,'Normal':bp}); tr=t.add('ShaderNodeBsdfTransparent',inp={'Color':(.86,.90,.90,1)}); t.link(t.add('ShaderNodeMixShader',inp={0:t.add('ShaderNodeMath',operation='ADD',inp={0:fr,1:.05}).outputs[0],1:tr.outputs[0],2:gl.outputs[0]}).outputs[0],t.out.inputs[0]); return m
    return once('shopglass',f)
def text(body,size,loc,mat,parent=None,ext=.012,fnt='Playfair',rot=(90,0,0),bevel=.002,align='CENTER',space=1.0):
    cu=bpy.data.curves.new('t','FONT'); cu.body=body; cu.size=size; cu.align_x=align; cu.align_y='CENTER'; cu.extrude=ext; cu.bevel_depth=bevel; cu.font=bpy.data.fonts.load(S+f'/bl/fire/fonts/{fnt}.ttf',check_existing=True); cu.space_character=space; o=link(bpy.data.objects.new('text',cu)); o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]; cu.materials.append(mat); 
    if parent: o.parent=parent
    return o
def side(s,x=0,z=0):
    '''local space with the wall at y=0, street towards -y, x to the right for the north side'''
    e=link(bpy.data.objects.new('side',None)); e.location=(x,Y0*s,z); e.rotation_euler=(0,0,0 if s>0 else math.pi); return e
# ---------- walls from the facade kit
_wm={}
def wallmat(k):
    if k in _wm: return _wm[k]
    T={'brick':('red_brick_03',.62,(1.55,1.32,1.20),None),'brick2':('red_bricks_02',.55,(1.18,.98,.84),None),'plaster':('grey_plaster_02',.40,(2.0,1.95,1.85),None),'ochre':('yellow_plaster',.40,(1.85,1.75,1.75),None),'grey':('grey_plaster_02',.4,(1.55,1.78,2.35),None),'stone':('white_sandstone_blocks_02',.42,(1.02,.95,.84),None),'rose':('grey_plaster_02',.40,(1.95,1.38,1.42),None),'burnt':('worn_plaster_wall',.30,(1.9,1.8,1.75),None),'soot':('red_brick_03',.62,(.9,.76,.68),None)}[k]
    m,t=pbr('wall_'+k,T[0],scale=T[1],tint=T[2],box=True,hsv=T[3]); 
    # rain streaks and soot under the ledges
    b=t.b; c=b.inputs['Base Color'].links[0].from_socket; pos=t.add('ShaderNodeNewGeometry').outputs['Position']; n=t.add('ShaderNodeTexNoise',inp={'Vector':t.add('ShaderNodeMapping',inp={'Vector':pos,'Scale':(2.2,2.2,.16)}).outputs[0],'Scale':1.6,'Detail':7,'Roughness':.62}).outputs[0]; n1=t.add('ShaderNodeTexNoise',inp={'Vector':pos,'Scale':.45,'Detail':5}).outputs[0]
    k_=t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:t.add('ShaderNodeMapRange',inp={0:n,1:.46,2:.74,3:0,4:.75}).outputs[0],1:t.add('ShaderNodeMapRange',inp={0:n1,1:.35,2:.65,3:.35,4:1}).outputs[0]}).outputs[0]; t.link(t.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',inp={0:k_,6:c,7:(.42,.37,.33,1)}).outputs[2],b.inputs['Base Color']); _wm[k]=m; return m
_kp={}
def kitpart(kitname,part,wall=None,trim=None,frame=None):
    '''one facade piece with our own materials'''
    key=(kitname,part,wall,trim,frame)
    if key in _kp: return _kp[key]
    src=[o for o in gltf(kitname) if o.name.split('.')[0]==part or o.name==part]
    if not src: raise KeyError(part)
    r=[]
    for o in src:
        me=o.data.copy(); me.transform(Matrix.Translation(-Vector(o['t'])))
        for i,m in enumerate(me.materials):
            n=m.name.lower()
            if 'plaster' in n or n.endswith('brick') or 'factory_brick' in n and 'door' not in n:
                if wall: me.materials[i]=wallmat(wall)
            elif 'glass' in n: me.materials[i]=winglass() if wall!='burnt' else noglass()
            elif 'trim' in n and trim: me.materials[i]=tinted(m,trim,'trim')
            elif ('objects' in n or 'windows' in n) and frame: me.materials[i]=tinted(m,frame,'frame')
        r.append((me,o.matrix_world.copy()))
    _kp[key]=r; return r
_tm={}
def tinted(m,col,kind):
    k=(m.name,col)
    if k in _tm: return _tm[k]
    q=m.copy(); q.name=m.name+'_t'; t=NT.__new__(NT); t.m=q; t.t=q.node_tree; t.n=t.t.nodes; t.l=t.t.links; b=[n for n in t.n if n.type=='BSDF_PRINCIPLED'][0]; i=b.inputs['Base Color']; 
    if i.links: 
        s_=i.links[0].from_socket
        if kind=='trim':
            n=t.add('ShaderNodeTexNoise',inp={'Vector':t.add('ShaderNodeNewGeometry').outputs['Position'],'Scale':3.5,'Detail':8,'Roughness':.65}).outputs[0]; ao=t.add('ShaderNodeMapRange',inp={0:t.add('ShaderNodeNewGeometry').outputs['Pointiness'],1:.44,2:.51,3:.45,4:1.0}).outputs[0]; v=t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:ao,1:t.add('ShaderNodeMapRange',inp={0:n,1:.3,2:.7,3:.62,4:1.08}).outputs[0]}).outputs[0]; t.link(t.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',inp={0:1,6:tuple(c_*.72 for c_ in col)+(1,),7:t.add('ShaderNodeCombineColor',inp={0:v,1:v,2:v}).outputs[0]}).outputs[2],i); _tm[k]=q; b.inputs['Metallic'].default_value=0; [t.l.remove(l) for l in list(b.inputs['Metallic'].links)]; return q
        h=t.add('ShaderNodeHueSaturation',inp={'Saturation':.25,'Value':1.5 if kind=='trim' else 2.4,'Color':s_}).outputs[0]; t.link(t.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',inp={0:1,6:h,7:col+(1,)}).outputs[2],i)
    _tm[k]=q; return q
def noglass():
    def f():
        m,t=newmat('burst_pane'); t.n.remove(t.b); t.link(t.add('ShaderNodeBsdfTransparent',inp={0:(1,1,1,1)}).outputs[0],t.out.inputs[0]); return m
    return once('burst_pane',f)
def winglass():
    def f():
        m,t=newmat('winglass'); b=t.b; pos=t.add('ShaderNodeNewGeometry').outputs['Position']; n=t.add('ShaderNodeTexNoise',inp={'Vector':pos,'Scale':1.1,'Detail':3}).outputs[0]; t.link(t.add('ShaderNodeMix',data_type='RGBA',inp={0:n,6:(.012,.015,.018,1),7:(.055,.055,.05,1)}).outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.04; b.inputs['Specular IOR Level'].default_value=.8; t.link(t.add('ShaderNodeBump',inp={'Height':t.add('ShaderNodeTexNoise',inp={'Vector':pos,'Scale':1.4,'Detail':1}).outputs[0],'Strength':.15,'Distance':.05}).outputs[0],b.inputs['Normal'])
        em=t.add('ShaderNodeValue'); em.name='LIT'; em.outputs[0].default_value=0; oi=t.add('ShaderNodeObjectInfo').outputs['Random']; k=t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:em.outputs[0],1:t.add('ShaderNodeMath',operation='GREATER_THAN',inp={0:oi,1:.55}).outputs[0]}).outputs[0]; b.inputs['Emission Color'].default_value=(1,.62,.26,1); t.link(k,b.inputs['Emission Strength']); return m
    return once('winglass',f)
def put(kitname,part,s,x,z,**k):
    '''x = left end of the 3 m module seen from the north-side view (world min x)'''
    out=[]
    for me,mw in kitpart(kitname,part,**k):
        o=bpy.data.objects.new(part,me); T=Matrix.Translation((x+3 if s>0 else x,Y0*s,z))@(Matrix.Rotation(math.pi,4,'Z') if s<0 else Matrix()); 
        o.matrix_world=T@Matrix.Translation(-Vector(mw.translation)*0)@mw_norm(part,mw); link(o); out.append(o)
    return out
def mw_norm(part,mw): m=mw.copy(); m.translation=(0,0,0); return m
AP='modular_urban_apartments_facade'; FA='modular_factory_facade'
def quoins(s,x,z0,z1,mat,w=.34):
    P=[];z=z0;k=0
    while z<z1-.05: L=w if k%2 else w*.68; P.append(mv(rbox(L,.05,.285,.012,2),TR((L/2 if s*0+1 else 0),-.012,z+.15))); z+=.30; k+=1
    return P
def building(s,x,n,floors=2,wall='brick',trim=(.92,.86,.76),frame=(.80,.76,.68),win='window_centered_small_02',z0=3.55,ground=None,crown=True,quoin=True,chim=1,seed=0,skip=(),roofh=1.6):
    '''n modules of 3 m; ground floor handled by shop() unless ground is given (list of kit pieces)'''
    k=dict(wall=wall,trim=trim,frame=frame)
    if ground:
        for i,g in enumerate(ground):
            put(AP,'base_standard_01',s,x+3*i,0,**k) if g[0] not in 'do' else None
            if g[0]=='d': put(AP,'wall_door_centered_small_01',s,x+3*i,.18,**k); put(AP,'door_centered_small_01',s,x+3*i,.18,**k); step(s,x+3*i+1.5,1.9); box(s,x+3*i+1.5,-.0,3.36,3.0,.02,.40,wallmat(wall))
            elif g[0]=='o': put(AP,'wall_door_centered_large_01',s,x+3*i,.18,**k); step(s,x+3*i+1.5,2.4); box(s,x+3*i+1.5,0,3.36,3.0,.02,.40,wallmat(wall))
            else: put(AP,'wall_'+g[2:],s,x+3*i,.55,**k); put(AP,g[2:],s,x+3*i,.55,**k)
    for f in range(floors):
        z=z0+3.0*f
        for i in range(n):
            if (f,i) not in skip: put(AP,win,s,x+3*i,z,**k)
            put(AP,'wall_'+win,s,x+3*i,z,**k); put(AP,'cornice_standard_standard_01' if f else 'cornice_standard_standard_01',s,x+3*i,z-.12,**k)
    zt=z0+3.0*floors
    if crown:
        for i in range(n): put(AP,'crown_standard_standard_01',s,x+3*i,zt,**k)
    e=side(s,x if s>0 else x+3*n); W=3.0*n
    if quoin: st=wallmat('stone'); add('quoin',quoins(s,0,z0+.1,zt-.05,st)+[mv((V*[-1,1,1],[f[::-1] for f in F]),TR(W,0,0)) for V,F in quoins(s,0,z0+.1,zt-.05,st)],st,parent=e)
    # slate roof and chimneys
    zr=zt+(.72 if crown else 0); R=roof(); d=4.6; V=[(-.02,.12,zr),(W+.02,.12,zr),(W+.02,d,zr+roofh*1.6),(-.02,d,zr+roofh*1.6),(W+.02,2*d,zr),(-.02,2*d,zr)]; o=mesh('roof',V,[(0,1,2,3),(3,2,4,5)],R); u=o.data.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',np.array([[0,0],[W/2,0],[W/2,2.7],[0,2.7]]*2).ravel()); o.parent=e; o2=mesh('gable',[(-.02,.12,zr-.1),(-.02,2*d,zr-.1),(-.02,d,zr+roofh*1.6),(W+.02,.12,zr-.1),(W+.02,2*d,zr-.1),(W+.02,d,zr+roofh*1.6),(-.02,.0,0),(-.02,2*d,0),(W+.02,0,0),(W+.02,2*d,0)],[(0,2,1),(3,4,5),(6,7,1,0),(8,3,4,9)],wallmat(wall)); o2.parent=e
    r=np.random.default_rng(seed+77)
    for c in range(chim):
        cx=W*(.18+.64*r.random()) if chim==1 else (.45 if c==0 else W-.45); cz=zr+roofh*1.1; P=[mv(rbox(.95,.55,2.1,.01,1),TR(cx,d-.5,cz+.7)),mv(rbox(1.08,.68,.12,.012,1),TR(cx,d-.5,cz+1.62)),mv(rbox(1.02,.62,.09,.012,1),TR(cx,d-.5,cz+1.52))]; add('chimney',P,wallmat('brick'),parent=e); add('pots',[mv(turn([(0,.0001),(0,.12),(.06,.13),(.10,.105),(.42,.09),(.46,.115),(.52,.115),(.53,.085),(.3,.08)],18),TR(cx+dx,d-.5,cz+1.74)) for dx in (-.27,0,.27)],plain('pot',(.42,.17,.09),.8,noise=.4),parent=e)
    return zt
def roof():
    def f(): m,t=pbr('slate_roof','roof_slates_02',scale=1.0,tint=(.80,.80,.86)); return m
    return once('slate_roof',f)
def stone(): return once('step_stone',lambda:pbr('step_stone','white_sandstone_blocks_02',scale=.45,tint=(.80,.76,.70),box=True)[0])
def step(s,xw,w): e=side(s,xw); add('step',[mv(rbox(w,.42,.16,.02),TR(0,-.20,.20)),mv(rbox(w+.3,.70,.10,.02),TR(0,-.30,.12))],stone(),parent=e)
def box(s,xw,y,z,w,d,h,mat): e=side(s,xw); return add('box',[mv(rbox(w,d,h,.002,1),TR(0,y,z))],mat,parent=e)
# ---------- shopfronts
def shop(s,x,W,col,txt,trimcol=None,awn=None,door='c',goods=None,sub=None,H=3.55,fnt='Playfair',tcol=None,ts=.30):
    e=side(s,x if s>0 else x+W); pm=paint('pt_%d_%d_%d'%tuple(int(c*255) for c in col),col); tm=paint('pt_%d_%d_%d'%tuple(int(c*255) for c in (trimcol or col)),trimcol or col); P=[];Q=[]
    for xx in (.17,W-.17):
        P+=[mv(rbox(.30,.16,3.0,.010),TR(xx,-.07,1.50)),mv(rbox(.36,.21,.42,.012),TR(xx,-.085,.21)),mv(rbox(.36,.21,.12,.014),TR(xx,-.085,2.86)),mv(rbox(.16,.03,1.9,.008),TR(xx,-.155,1.62))]; Q+=[mv(rbox(.22,.22,.46,.05),TR(xx,-.17,3.12)),mv(rbox(.30,.32,.07,.012),TR(xx,-.17,3.38))]
    dw=1.05; dx={'c':W/2,'l':.34+dw/2+.05,'r':W-.34-dw/2-.05}[door]; spans=[(a,b) for a,b in ((.32,dx-dw/2-.06),(dx+dw/2+.06,W-.32)) if b-a>.4]
    for a,b in spans:
        w=b-a; c=(a+b)/2; P+=[mv(rbox(w,.12,.60,.008),TR(c,-.06,.42)),mv(rbox(w+.02,.20,.06,.012),TR(c,-.09,.74)),mv(rbox(w,.15,.13,.008),TR(c,-.065,.065))]; k=max(1,round(w/.75))
        for i in range(k): pw=w/k-.14; q=a+w*(i+.5)/k; Q+=[mv(rbox(pw,.03,.36,.012),TR(q,-.125,.43))]
        P+=[mv(rbox(.075,.10,2.10,.010),TR(xx,-.05,1.82)) for xx in (a+.037,b-.037)]+[mv(rbox(w,.10,.075,.010),TR(c,-.05,z)) for z in (.80,2.20,2.84)]; k=max(1,round(w/.62)); P+=[mv(rbox(.036,.07,1.40,.008),TR(a+w*i/k,-.05,1.50)) for i in range(1,k)]; k2=k*2; P+=[mv(rbox(.026,.06,.58,.006),TR(a+w*i/k2,-.05,2.52)) for i in range(1,k2)]
        g=mesh('sg',[(a,-.045,.8),(b,-.045,.8),(b,-.045,2.84),(a,-.045,2.84)],[(0,1,2,3)],shopglass()); g.parent=e; g.visible_shadow=False
        # window shelf + backdrop
        add('shelf',[mv(rbox(w,.75,.04,.004,1),TR(c,.36,.78)),mv(rbox(w-.1,.32,.03,.004,1),TR(c,.62,1.32))],wood('shelfw','weathered_brown_planks',(.9,.68,.48),1.2),parent=e)
        if goods: goods(e,a,b)
    # door, set back a little
    P+=[mv(rbox(.07,.14,2.86,.010),TR(xx,-.05,1.45)) for xx in (dx-dw/2-.03,dx+dw/2+.03)]+[mv(rbox(dw+.1,.12,.08,.01),TR(dx,-.05,2.26))]; D=[mv(rbox(dw,.05,.85,.006),TR(dx,.12,.55)),mv(rbox(.11,.05,2.1,.006),TR(dx-dw/2+.055,.12,1.17)),mv(rbox(.11,.05,2.1,.006),TR(dx+dw/2-.055,.12,1.17)),mv(rbox(dw,.05,.12,.006),TR(dx,.12,2.16)),mv(rbox(dw,.05,.10,.006),TR(dx,.12,1.0)),mv(rbox(dw-.34,.03,.55,.014),TR(dx,.09,.55)),mv(rbox(.03,.04,1.1,.004),TR(dx,.12,1.6))]; add('shop_door',D,tm,parent=e)
    g=mesh('sg',[(dx-dw/2,.11,1.0),(dx+dw/2,.11,1.0),(dx+dw/2,.11,2.84),(dx-dw/2,.11,2.84)],[(0,1,2,3)],shopglass()); g.parent=e; g.visible_shadow=False; add('knob',[mv(turn([(0,.0001),(0,.03),(.01,.03),(.02,.013),(.045,.012),(.055,.026),(.075,.028),(.085,.018),(.088,.0001)],20,'y'),TR(dx+dw/2-.06,.095,1.05)),mv(rbox(.30,.006,.045,.002),TR(dx,.09,.80))],brass(),parent=e)
    add('shop_step',[mv(rbox(dw+.35,.55,.15,.02),TR(dx,-.12,.075))],stone(),parent=e)
    # fascia, cornice
    F=[mv(rbox(W-.02,.13,.50,.008),TR(W/2,-.06,3.10)),mv(rbox(W-.02,.20,.05,.010),TR(W/2,-.10,2.85))]; Q+=[mv(rbox(W+.10,.34,.055,.012),TR(W/2,-.17,3.46)),mv(rbox(W+.02,.25,.05,.012),TR(W/2,-.125,3.41)),mv(rbox(W+.14,.40,.03,.008),TR(W/2,-.20,3.50))]; add('shop_f',F,tm if trimcol else pm,parent=e); add('shop_p',P,pm,parent=e); add('shop_q',Q,tm,parent=e)
    text(txt,ts,(W/2,-.135,3.10 if not sub else 3.15),gilt() if tcol is None else paint('tx%d'%int(sum(tcol)*99),tcol),e,fnt=fnt,space=1.12); 
    if sub: text(sub,ts*.38,(W/2,-.135,2.945),gilt() if tcol is None else paint('tx%d'%int(sum(tcol)*99),tcol),e,ext=.006,fnt=fnt,bevel=.001,space=1.15)
    # dark room behind
    rm=once('roomwall',lambda:kit.plain('roomwall',(.20,.13,.085),.85,noise=.25,nscale=2)); L=bpy.data.lights.new('shopl','AREA'); L.energy=shop.lit; L.size=1.2; L.color=(1,.70,.40); lo=link(bpy.data.objects.new('shopl',L)); lo.parent=e; lo.location=(W/2,.75,3.2); L.shape='RECTANGLE'; L.size_y=.7; L.size=W*.8; add('room',[mv(rbox(W,.05,3.3,.004,1),TR(W/2,1.9,1.65)),mv(rbox(W,2.0,.05,.004,1),TR(W/2,.95,.06)),mv(rbox(W,2.0,.05,.004,1),TR(W/2,.95,3.35)),mv(rbox(.05,2,3.3,.004,1),TR(.03,.95,1.65)),mv(rbox(.05,2,3.3,.004,1),TR(W-.03,.95,1.65))],rm,parent=e)
    if awn: awning(e,W,*awn)
    return e
shop.lit=55
def awning(e,W,c1,c2,out=1.25,z0=2.86,drop=.55,seed=0):
    nx=int(W*22); ny=16; r=np.random.default_rng(seed); V=[];ph=r.uniform(0,6,4)
    for j in range(ny):
        v=j/(ny-1)
        for i in range(nx+1): u=i/nx; x=.12+u*(W-.24); sag=.05*math.sin(v*np.pi)*(.7+.3*math.cos(u*2*np.pi*3)); V.append((x,-.14-out*v,z0-drop*v-sag+.008*math.sin(u*40+ph[0])*v))
    base=len(V); L=.24
    for j in range(1,7):
        v=j/6
        for i in range(nx+1): u=i/nx; x=.12+u*(W-.24); sc=.75+.25*abs(math.sin(u*(W-.24)/.30*np.pi)); V.append((x,-.14-out-.012*math.sin(u*55+ph[1])*v-.01*v,z0-drop-L*sc*v))
    F=[[j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i] for j in range(ny-1+6) for i in range(nx)]
    def f():
        m,t=newmat('awn'); b=t.b; x=t.add('ShaderNodeSeparateXYZ',inp={0:t.add('ShaderNodeTexCoord').outputs['Object']}).outputs[0]; k=t.add('ShaderNodeMath',operation='LESS_THAN',inp={0:t.add('ShaderNodeMath',operation='FRACT',inp={0:t.add('ShaderNodeMath',operation='DIVIDE',inp={0:x,1:.60}).outputs[0]}).outputs[0],1:.5}).outputs[0]; pos=t.add('ShaderNodeNewGeometry').outputs['Position']; n=t.add('ShaderNodeTexNoise',inp={'Vector':pos,'Scale':3,'Detail':7}).outputs[0]
        c=t.add('ShaderNodeMix',data_type='RGBA',inp={0:k,6:c1+(1,),7:c2+(1,)}).outputs[2]; c=t.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',inp={0:t.add('ShaderNodeMapRange',inp={0:n,1:.4,2:.75,3:0,4:.6}).outputs[0],6:c,7:(.60,.52,.42,1)}).outputs[2]; t.link(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.9
        wt=t.add('ShaderNodeTexImage',image=img(f'{PH}/rough_linen/disp.jpg','Non-Color'),inp={'Vector':t.add('ShaderNodeMapping',inp={'Vector':pos,'Scale':(3,3,3)}).outputs[0]}); wt.projection='BOX'; t.link(t.add('ShaderNodeBump',inp={'Height':wt.outputs[0],'Strength':.4,'Distance':.003}).outputs[0],b.inputs['Normal'])
        tl=t.add('ShaderNodeBsdfTranslucent',inp={'Color':c}); t.link(t.add('ShaderNodeMixShader',inp={0:.35,1:b.outputs[0],2:tl.outputs[0]}).outputs[0],t.out.inputs[0]); return m
    m=once('awn%d_%d'%(int(sum(c1)*999),int(sum(c2)*999)),f); o=mesh('awning',V,F,m); o.parent=e; o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
    P=[]
    for x in (.16,W-.16): v,f_,_=tube(np.array([[x,-.14,z0-drop-.42],[x,-.14-out*.5,z0-drop-.20],[x,-.14-out,z0-drop-.01]]),.011,10); P.append((v,f_.tolist()))
    v,f_,_=tube(np.array([[.10,-.14-out,z0-drop-.012],[W/2,-.14-out,z0-drop-.012],[W-.10,-.14-out,z0-drop-.012]]),.013,10); P.append((v,f_.tolist())); add('awn_iron',P,iron(),parent=e)
# ---------- things in the shop windows
def putm(e,name,loc,rot=0,scale=1,**k):
    for o in inst(name,(0,0,0),0,1,**k): o.matrix_world=Matrix(); o.parent=e; o.matrix_parent_inverse=Matrix(); o.matrix_basis=Matrix.Translation(Vector(loc))@Matrix.Rotation(math.radians(rot),4,'Z')@Matrix.Scale(scale,4)
def crust():
    def f():
        m,t=newmat('crust'); b=t.b; o=t.add('ShaderNodeTexCoord').outputs['Object']; n=t.add('ShaderNodeTexNoise',inp={'Vector':o,'Scale':14,'Detail':7,'Roughness':.65}).outputs[0]; a=t.add('ShaderNodeAttribute',attribute_name='cut').outputs['Fac']; c=t.add('ShaderNodeMix',data_type='RGBA',inp={0:n,6:(.30,.105,.025,1),7:(.62,.30,.09,1)}).outputs[2]; t.link(t.add('ShaderNodeMix',data_type='RGBA',inp={0:a,6:c,7:(.80,.60,.34,1)}).outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.55; t.link(t.add('ShaderNodeBump',inp={'Height':n,'Strength':.4,'Distance':.006}).outputs[0],b.inputs['Normal']); return m
    return once('crust',f)
_lf=[]
def loaf(e,loc,rot=0,kind=0,s=1):
    if len(_lf)<3:
        for k,(a,b,c,cu) in enumerate(((.17,.075,.062,3),(.105,.105,.072,2),(.30,.040,.034,6))):
            th=np.linspace(0,np.pi,40); ph=np.linspace(0,2*np.pi,48,endpoint=False); T,P=np.meshgrid(th,ph,indexing='ij'); x=np.cos(T); r=np.sin(T)**(.62 if k!=1 else .9); V=np.stack([a*x,b*r*np.cos(P),c*(r*np.sin(P))],-1); up=np.clip(np.sin(P),0,1)*r; q=(x*cu*1.02+.35*np.cos(P)); d=np.abs((q+50)%1-.5); cut=np.exp(-(d/.11)**2)*np.clip(up*2-.9,0,1)*(np.abs(x)<.86); V[...,2]-=.012*cut; V[...,2]+=.006*np.exp(-((d-.17)/.05)**2)*np.clip(up*2-.9,0,1); V[...,2]=np.where(V[...,2]<-c*.55,-c*.55+(V[...,2]+c*.55)*.1,V[...,2])+c*.6; F=np.array([[i*48+j,i*48+(j+1)%48,(i+1)*48+(j+1)%48,(i+1)*48+j] for i in range(39) for j in range(48)]); o=npmesh('loaf',V.reshape(-1,3),F,crust(),scale=1); at=o.data.attributes.new('cut','FLOAT','POINT'); at.data.foreach_set('value',cut.ravel().astype(np.float32)); o.location=(0,0,-50); _lf.append(o)
    n=link(bpy.data.objects.new('loaf',_lf[kind].data)); n.parent=e; n.location=loc; n.rotation_euler=(0,0,math.radians(rot)); n.scale=(s,)*3; return n
def g_bread(e,a,b):
    r=np.random.default_rng(int(a*100)+3)
    for z,y,kinds in ((.80,.16,(0,1)),(.80,.38,(1,0)),(1.335,.62,(0,1))):
        x=a+.18
        while x<b-.12: k=kinds[int(r.integers(2))]; loaf(e,(x,y+r.uniform(-.02,.02),z),r.uniform(-14,14)+(80 if k==0 else 0),k,r.uniform(.9,1.1)); x+=.20 if k==0 else .235
def g_boots(e,a,b):
    import shoes; r=np.random.default_rng(int(a*100)+1); src=_L.setdefault('shopboots',[shoes.boot('bootA'),shoes.boot('bootB')]); [setattr(q,'location',(0,0,-60)) for q in src]
    for z,y in ((.80,.20),(1.335,.60)):
        x=a+.16
        while x<b-.14:
            for k in (0,1):
                n=link(bpy.data.objects.new('bt',None)); n.parent=e; n.location=(x+.115*k,y+r.uniform(-.02,.02),z); n.rotation_euler=(0,0,math.radians(-90+r.uniform(-8,8))); n.scale=(.92,)*3
                for c in src[k].children_recursive:
                    if c.type=='MESH': q=link(bpy.data.objects.new('b',c.data)); q.parent=n; q.matrix_local=c.matrix_local
            x+=.34
def g_jugs(e,a,b):
    r=np.random.default_rng(int(a*100)+7)
    for z,y in ((.80,.25),(1.335,.62)):
        x=a+.18
        while x<b-.14: k=int(r.integers(3)); putm(e,('jug_01','brass_goblets','vintage_oil_lamp')[k],(x,y,z),r.uniform(0,360),(1.0,1,1)[k]*(1.0)); x+=.32
# ---------- ground
def ground(patch=((-3.2,-5.0,3.2,3.2),),wet=0.0):
    C,t=pbr('cobbles','cobblestone_floor_08',scale=.50,box=True,tint=(1.02,.93,.82)); 
    if wet: wetten(t,wet)
    mesh('road',[(-60,-KERB,0),(60,-KERB,0),(60,KERB,0),(-60,KERB,0)],[(0,1,2,3)],C)
    import cv2; D=cv2.imread(f'{PH}/cobblestone_floor_08/disp.jpg',0).astype(np.float32)/255; D=cv2.GaussianBlur(D,(0,0),1.5)
    for (x0,y0,x1,y1) in patch:
        h=.011; nx,ny=int((x1-x0)/h),int((y1-y0)/h); X,Y=np.meshgrid(np.linspace(x0,x1,nx),np.linspace(y0,y1,ny),indexing='ij'); H_,W_=D.shape; u=(X*.50)%1; v=(Y*.50)%1; d=cv2.remap(np.pad(D,((0,1),(0,1)),mode='wrap'),(u*W_).astype(np.float32),((1-v)*H_).astype(np.float32),1); ed=np.minimum.reduce([X-x0,x1-X,Y-y0,y1-Y]); k=np.clip(ed/.35,0,1); z=.004*k+(d-.55)*.040*k; V=np.stack([X,Y,np.maximum(z,-.02)+.001],-1).reshape(-1,3); i=np.arange(nx-1)[:,None]*ny+np.arange(ny-1)[None]; F=np.stack([i,i+ny,i+ny+1,i+1],-1).reshape(-1,4); o=npmesh('cobble_relief',V,F,C,scale=1); ground.h=(x0,y0,h,nx,ny,V[:,2].reshape(nx,ny))
    pv,_=pbr('paving','rectangular_paving',scale=.42,box=True,tint=(1.75,1.85,2.1)); ks=once('kerb',lambda:pbr('kerb','white_sandstone_blocks_02',scale=.33,tint=(.62,.60,.58),box=True)[0]); r=np.random.default_rng(3)
    for s in (1,-1):
        o=mesh('pave',[(-60,s*(KERB+.22),.12),(60,s*(KERB+.22),.12),(60,s*(Y0+.4),.13),(-60,s*(Y0+.4),.13)][::s],[(0,1,2,3)],pv); P=[];x=-34
        while x<40: L=r.uniform(.8,1.25); P.append(mv(rbox(L-.012,.24,.20,.018,2),TR(x+L/2,s*(KERB+.12)+r.uniform(-.004,.004),.022+r.uniform(-.004,.004)))); x+=L
        add('kerb',P,ks); G=mesh('gutter',[(-60,s*(KERB-.30),.003),(60,s*(KERB-.30),.003),(60,s*KERB,.006),(-60,s*KERB,.006)][::s],[(0,1,2,3)],once('gut',lambda:pbr('gut','rectangular_paving',scale=.8,box=True,tint=(1.0,1.05,1.15))[0]))
def wetten(t,k):
    b=t.b; pos=t.add('ShaderNodeNewGeometry').outputs['Position']; n=t.add('ShaderNodeTexNoise',inp={'Vector':pos,'Scale':.55,'Detail':5}).outputs[0]; w=t.add('ShaderNodeMapRange',inp={0:n,1:.62-.35*k,2:.72-.35*k,3:.25*k,4:1}).outputs[0]; r=b.inputs['Roughness'].links[0].from_socket if b.inputs['Roughness'].links else b.inputs['Roughness'].default_value; t.link(t.add('ShaderNodeMix',inp={0:w,2:r,3:.10}).outputs[0],b.inputs['Roughness']); c=b.inputs['Base Color'].links[0].from_socket; t.link(t.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',inp={0:w,6:c,7:(.45,.45,.47,1)}).outputs[2],b.inputs['Base Color'])
def gh(x,y):
    '''height of the cobbles'''
    if not hasattr(ground,'h'): return .003
    x0,y0,h,nx,ny,Z=ground.h; i=int((x-x0)/h); j=int((y-y0)/h); return float(Z[max(0,i-2):i+3,max(0,j-2):j+3].max()) if 2<i<nx-3 and 2<j<ny-3 else .003
# ---------- dressing
class Bunting:
    def __init__(s,A,B,sag=.7,n=None,cols=((.55,.03,.03),(.86,.78,.62),(.05,.09,.22)),size=.26,seed=0):
        A,B=np.array(A,float),np.array(B,float); L=np.linalg.norm(B-A); n=n or int(L/.36); s.A,s.B,s.sag,s.n,s.size=A,B,sag,n,size; s.ph=np.random.default_rng(seed).uniform(0,6.28,n); s.o=[]; s.c=len(cols)
        for k,c in enumerate(cols):
            m=once('bunt%d'%k,lambda c=c:kit.cloth('bunt%d'%k,'rough_linen',tint=c,scale=4)); idx=[i for i in range(n) if i%len(cols)==k]; V=s.verts(0,idx); F=[]; 
            for q in range(len(idx)):
                b=q*15; o=lambda a,b_:b+(a*(a+1))//2+b_
                for a in range(4):
                    for b_ in range(a+1):
                        F.append([o(a,b_),o(a+1,b_),o(a+1,b_+1)]); 
                        if b_<a: F.append([o(a,b_),o(a+1,b_+1),o(a,b_+1)])
            ob=npmesh('bunting',V,np.array(F),m,scale=1); s.o.append((ob,idx))
        t=np.linspace(0,1,60); P=A+(B-A)*t[:,None]; P[:,2]-=sag*4*t*(1-t); v,f,_=tube(P,.006,6); add('bunt_line',[(v,f.tolist())],kit.plain('rope',(.45,.36,.24),.9))
    def verts(s,t,idx):
        V=[]; d=(s.B-s.A)/np.linalg.norm(s.B-s.A); nrm=np.cross(d,[0,0,1.])
        for i in idx:
            u=(i+.5)/s.n; c=s.A+(s.B-s.A)*u; c=c-[0,0,s.sag*4*u*(1-u)]; sw=.28*math.sin(t*2.1+s.ph[i])+.18*math.sin(t*3.7+s.ph[i]*2)+.25
            for a in range(5):
                q=(4-a)/4
                for b in range(a+1): w=(b-a/2)/4; h=1-a/4; z=h*s.size*1.15; V.append(c+d*w*s.size-np.array([0,0,z*math.cos(sw*h)])+nrm*(z*math.sin(sw*h)+.03*h*math.sin(t*5+s.ph[i]+w*5)))
        return np.array(V)
    def set(s,t):
        for ob,idx in s.o: ob.data.vertices.foreach_set('co',s.verts(t,idx).astype(np.float32).ravel()); ob.data.update()
def clocktower(x=47,y=0,scale=1.0):
    '''stone town hall with a clock tower that closes the street'''
    e=link(bpy.data.objects.new('hall',None)); e.location=(x,y,0); e.rotation_euler=(0,0,-math.pi/2); st=wallmat('stone'); W=17; P=[mv(rbox(W,6,9.0,.05,1),TR(0,3,4.5)),mv(rbox(W+.5,6.6,.35,.05,2),TR(0,3,9.1)),mv(rbox(W+.3,6.4,.25,.05,2),TR(0,3,4.6)),mv(rbox(4.2,4.4,17,.06,1),TR(0,1.7,8.5)),mv(rbox(4.8,5.0,.4,.06,2),TR(0,1.7,12.4)),mv(rbox(4.9,5.1,.45,.06,2),TR(0,1.7,17.1))]
    for sx in (-1,1): P+=[mv(rbox(.55,.55,17,.03,1),TR(sx*2.0,-.45,8.5))]
    for x_ in (-6.6,-4.4,4.4,6.6): 
        for z in (1.0,5.4): P+=[mv(rbox(1.5,.35,.18,.03,1),TR(x_,-.12,z)),mv(rbox(1.6,.35,.22,.03,1),TR(x_,-.12,z+2.7)),mv(rbox(.16,.25,2.6,.02,1),TR(x_-.62,-.08,z+1.35)),mv(rbox(.16,.25,2.6,.02,1),TR(x_+.62,-.08,z+1.35))]
    add('hall_stone',P,st,parent=e); G=[]
    for x_ in (-6.6,-4.4,4.4,6.6):
        for z in (1.0,5.4): G.append(([(x_-.55,-.02,z+.08),(x_+.55,-.02,z+.08),(x_+.55,-.02,z+2.6),(x_-.55,-.02,z+2.6)],[[0,1,2,3]]))
    add('hall_glass',G,winglass(),parent=e,smooth=False); add('hall_door',[mv(rbox(1.9,.15,3.3,.02),TR(0,-.55,1.65))],wood('halldoor','dark_planks',(1.0,.75,.55),1.0),parent=e)
    r=[mv(turn([(0,3.35),(.2,3.3),(1.2,2.5),(3.2,1.2),(5.6,.18),(5.7,.05),(6.6,.03),(6.7,.0001)],8),TR(0,1.7,17.3,rz=22.5))]; add('hall_roof',r,once('hroof',lambda:pbr('hroof','roof_slates_02',scale=.5,tint=(.62,.72,.70),box=True)[0]),parent=e,smooth=False)
    c=np.array([0,-.56,14.7]); add('clock_ring',[mv(turn([(0,1.25),(.08,1.45),(.16,1.45),(.2,1.3),(.1,1.22)],56,'y'),TR(*c))],brass(),parent=e); mf=kit.plain('clockface',(.86,.80,.66),.5); add('clock_face',[mv(turn([(0,.0001),(.02,.0001),(.05,1.25),(0,1.26)],48,'y'),TR(*c))],mf,parent=e); B=kit.plain('clockblack',(.02,.02,.022),.4); T=[]
    for h in range(12): a=h*np.pi/6; T.append(mv(rbox(.07 if h%3 else .11,.02,.24 if h%3 else .30,.004,1),TR(c[0]+1.04*math.sin(a),c[1]-.07,c[2]+1.04*math.cos(a),ry=math.degrees(a))))
    add('clock_ticks',T,B,parent=e); clocktower.h=[]
    for L,w in ((.62,.10),(.95,.07)): q=link(bpy.data.objects.new('hand',None)); q.parent=e; q.location=(c[0],c[1]-.10,c[2]); add('hand',[mv(rbox(w,.02,L*1.18,.004,1),TR(0,0,L*.41))],B,parent=q); clocktower.h.append(q)
    settime(10,8); return e
def settime(h,m):
    for q,a in zip(clocktower.h,((h%12+m/60)*30,m*6)): q.rotation_euler=(0,math.radians(a),0)
def lamp(x,s,lit=0): return inst('street_lamp_01',(x,s*(KERB+.55),.12),0 if s>0 else 180)
def noshadow(x0,x1):
    '''the camera never sees this side together with the sunlit one, so its houses do not darken the stage'''
    for o in bpy.data.objects:
        if o.type in ('MESH','FONT') and len(o.users_collection):
            M=o.matrix_world if o.parent is None else o.parent.matrix_world@o.matrix_local; c=M@Vector(o.bound_box[0]); d=M@Vector(o.bound_box[6])
            if max(c.y,d.y)<-4.9 and x0<(c.x+d.x)/2<x1: o.visible_shadow=False
def build(day=True,near=True,ware=False):
    clocktower(); ground(wet=0 if day else .55)
    # north side (behind the kid)
    building(1,-7.5,2,2,'ochre',win='window_centered_small_02',seed=1); shop(1,-7.5,6,(.045,.10,.065),'BAKERY',(.60,.45,.22),awn=((.55,.05,.04),(.86,.78,.62)),goods=g_bread,sub='FRESH BREAD DAILY')
    building(1,-1.5,2,3,'brick',win='window_centered_small_01',seed=2,frame=(.72,.70,.64)); shop(1,-1.5,6,(.20,.030,.028),'COBBLER',goods=g_boots,door='r',sub='BOOTS MADE & MENDED')
    building(1,4.5,3,2,'plaster',win='window_centered_large_02',seed=3,frame=(.35,.42,.40)); shop(1,4.5,9,(.030,.055,.105),'THE BRASS BELL',(.030,.055,.105),goods=g_jugs,sub='ALES & HOT SUPPERS',awn=((.10,.16,.30),(.86,.78,.62)))
    building(1,13.5,2,3,'brick2',win='window_centered_small_02',seed=4,ground=['d','w_window_centered_large_02']); building(1,19.5,3,2,'grey',win='window_centered_small_01',seed=5,ground=['w_window_centered_small_02','d','w_window_centered_small_02']); building(1,28.5,2,3,'rose',seed=6,ground=['d','w_window_centered_small_02']); building(1,34.5,3,2,'brick',seed=7,ground=['w_window_centered_small_02','d','w_window_centered_small_02'])
    # south side: the house of the day fire has its open door at x=0
    if not ware: building(-1,-4.5,3,1,'burnt',win='window_centered_large_02',seed=11,frame=(.30,.36,.42),ground=['w_window_centered_small_02','o','w_window_centered_small_02'],roofh=1.3)
    building(-1,4.5,2,2,'brick2',win='window_centered_small_02',seed=12); shop(-1,4.5,6,(.22,.13,.045),'HATTER',(.22,.13,.045),goods=g_jugs,sub='CAPS & TOP HATS'); building(-1,10.5,3,2,'stone',win='window_centered_small_01',seed=13,ground=['d','w_window_centered_large_02','w_window_centered_large_02']); building(-1,19.5,2,2,'ochre',seed=14,ground=['d','w_window_centered_small_02']); building(-1,25.5,3,3,'brick',seed=15,ground=['w_window_centered_small_02','d','w_window_centered_small_02']); building(-1,34.5,3,2,'grey',seed=16,ground=['w_window_centered_small_02','d','w_window_centered_small_02'])
    building(-1,-10.5,2,2,'rose',win='window_centered_small_01',seed=17,ground=['d','w_window_centered_small_02'])
    building(1,-13.5,2,3,'stone',win='window_centered_small_01',seed=8,ground=['w_window_centered_small_02','d']); building(1,-22.5,3,2,'brick2',win='window_centered_small_02',seed=9,ground=['w_window_centered_small_02','d','w_window_centered_small_02']); building(1,-31.5,3,3,'plaster',seed=10,ground=['w_window_centered_small_02','d','w_window_centered_small_02'])
    bpy.context.view_layer.update()
    if day: noshadow(-14,26)
