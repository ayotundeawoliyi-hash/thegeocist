# the people of the story, dressed for 1878
from wear import *
import rb, shoes
from PIL import Image
GEN=S+'/bl/fire/gen/'
def ss(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def vnoise(P,scale,seed=0,oct=2):
    '''smooth noise at points'''
    from scipy.ndimage import map_coordinates
    r=np.random.default_rng(seed); g=r.normal(size=(48,48,48)); v=0; a=1
    for o in range(oct): v=v+a*map_coordinates(g,((P/scale*2**o)%44+1.5).T,order=2,mode='wrap'); a*=.5
    return v
def split(ch,sub=1):
    '''head keeps the face shapes; the body becomes arrays we can tailor'''
    o=ch['mesh']; sk=Skin(o,ch['arm'],1); hi=[i for i,m in enumerate(o.data.materials) if 'head' in m.name or '_op' in m.name]
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index not in hi],context='FACES'); bm.to_mesh(o.data); bm.free()
    rb.quads(o); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
    for m in o.modifiers:
        if m.type=='ARMATURE': m.use_deform_preserve_volume=True
    if sub: rb.subsurf(o,sub)
    ch['head']=o; ch['skin']=sk; return sk
def soot_head(folder,out,seed,amount=.5,strokes=None,tone=1.0):
    p=rb.tex(folder,'head','color'); im=np.asarray(Image.open(p).convert('RGB')).astype(np.float32)/255; h,w=im.shape[:2]; r=np.random.default_rng(seed); import cv2
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32); xx/=w; yy/=h
    def fb(s0,sd): 
        rr=np.random.default_rng(sd); a=np.zeros((h,w),np.float32); amp=1; 
        for o in range(5): n=int(s0*2**o); a+=amp*cv2.resize(rr.normal(size=(n,n)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC); amp*=.55
        return a
    n1=fb(10,seed+1); n2=fb(60,seed+2); m=np.zeros((h,w),np.float32)
    for (x,y,a,b,ang,k) in strokes or [(.425,.375,.040,.016,-28,.9),(.60,.385,.045,.018,24,.9),(.47,.240,.055,.013,8,.8),(.555,.255,.028,.010,-12,.6),(.53,.455,.030,.011,-8,.6),(.385,.45,.05,.03,30,.7),(.64,.46,.05,.03,-30,.6)]:
        c,s_=math.cos(math.radians(ang)),math.sin(math.radians(ang)); u=(xx-x)*c+(yy-y)*s_; v=-(xx-x)*s_+(yy-y)*c; d=np.sqrt((u/a)**2+(v/b)**2)+.28*n1; m=np.maximum(m,k*np.clip(1.25-d,0,1))
    m=np.clip(m*(.85+.16*n2),0,1)*amount; g=np.clip(.10*n1-.02,0,1)*amount*.6; m=np.maximum(m,g)
    im=im*tone; im=im*(1-m[...,None])+np.array([.10,.085,.075])*m[...,None]; Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)).save(out)
def head_mat(ch,img_path=None,sweat=.0,rough=(.40,.72),sss=.16,name=None):
    '''skin with light going into it, hair a little shiny, wet eyes'''
    f=ch['folder']; m,t=rb.skin_mat((name or ch['name'])+'_face',f,'head',sss=sss,rough=rough,bump=.85)
    if img_path:
        for n in t.n:
            if n.type=='TEX_IMAGE' and '_color' in n.image.name: n.image=img(img_path,'sRGB')
    b=t.b; uv=t.add('ShaderNodeUVMap',uv_map=ch['head'].data.uv_layers[0].name).outputs[0]; sx=t.add('ShaderNodeSeparateXYZ',inp={0:uv}); 
    lt=lambda a,b_:t.add('ShaderNodeMath',operation='LESS_THAN',inp={0:a,1:b_}).outputs[0]
    eye=t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:lt(sx.outputs[0],.36),1:t.add('ShaderNodeMath',operation='GREATER_THAN',inp={0:sx.outputs[0],1:.195}).outputs[0]}).outputs[0],1:lt(sx.outputs[1],.17)}).outputs[0]
    # eyeball: glossy, no light scattering, slightly shaded top
    r0=b.inputs['Roughness'].links[0].from_socket; t.link(t.add('ShaderNodeMix',inp={0:eye,2:r0,3:.12}).outputs[0],b.inputs['Roughness']); t.link(t.add('ShaderNodeMix',inp={0:eye,2:sss,3:.02}).outputs[0],b.inputs['Subsurface Weight'])
    ct=t.add('ShaderNodeMix',inp={0:eye,2:sweat,3:1.0}); t.link(ct.outputs[0],b.inputs['Coat Weight']); 
    if sweat:
        n=t.add('ShaderNodeTexNoise',inp={'Vector':uv,'Scale':240,'Detail':2}).outputs[0]; k=t.add('ShaderNodeMapRange',inp={0:n,1:.52,2:.60,3:0,4:sweat}).outputs[0]; t.link(t.add('ShaderNodeMath',operation='ADD',inp={0:k,1:sweat*.35}).outputs[0],ct.inputs[2])
        cb=t.add('ShaderNodeBump',inp={'Height':n,'Strength':.25,'Distance':.0008}); t.link(cb.outputs[0],b.inputs['Coat Normal'])
    b.inputs['Coat Roughness'].default_value=.06; b.inputs['Coat IOR'].default_value=1.38
    o=ch['head']
    for i,mm in enumerate(o.data.materials):
        if '_head' in mm.name: o.data.materials[i]=m
    ch['face_mat']=m; return m
def body_mat(name,path,nor=None,rough=.85,sheen=.2,sss=0,bump=1.0,spec=.3,weave=None,wscale=6,wb=.4,extra=None):
    m,t=newmat(name); b=t.b; c=t.add('ShaderNodeTexImage',image=img(path,'sRGB')).outputs[0]; t.link(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Specular IOR Level'].default_value=spec
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(1,.32,.16); b.inputs['Subsurface Scale'].default_value=.01
    nn=None
    if nor: nn=t.add('ShaderNodeNormalMap',inp={'Color':t.add('ShaderNodeTexImage',image=img(nor,'Non-Color')).outputs[0],'Strength':bump}).outputs[0]; t.link(nn,b.inputs['Normal'])
    if weave: folds_weave(t,nn,weave,wscale,wb)
    return m
def folds_weave(t,nn,weave,wscale,wb):
    a=t.add('ShaderNodeAttribute',attribute_name='rest').outputs['Vector']; mp=t.add('ShaderNodeMapping',inp={'Vector':a}); mp.inputs['Scale'].default_value=(wscale,)*3
    n=t.add('ShaderNodeTexImage',image=img(f'{PH}/{weave}/disp.jpg','Non-Color'),inp={'Vector':mp.outputs[0]}); n.projection='BOX'; n.projection_blend=.3
    bp=t.add('ShaderNodeBump',inp={'Height':t.add('ShaderNodeRGBToBW',inp={0:n.outputs[0]}).outputs[0],'Strength':wb,'Distance':.002})
    if nn: t.link(nn,bp.inputs['Normal'])
    t.link(bp.outputs[0],t.b.inputs['Normal'])
def with_folds(m,nor,strength=.9):
    '''adds the photographed folds of the actor's own clothes under the weave'''
    t=NT.__new__(NT); t.m=m; t.t=m.node_tree; t.n=t.t.nodes; t.l=t.t.links
    b=[n for n in t.n if n.type=='BSDF_PRINCIPLED'][0]; bp=b.inputs['Normal'].links[0].from_node
    nm=t.add('ShaderNodeNormalMap',inp={'Color':t.add('ShaderNodeTexImage',image=img(nor,'Non-Color')).outputs[0],'Strength':strength}); t.link(nm.outputs[0],bp.inputs['Normal']); return m
def shade_folds(m,col_path,ref,k=.9):
    '''multiplies the baked fold shading of the original cloth into the new cloth colour'''
    t=NT.__new__(NT); t.m=m; t.t=m.node_tree; t.n=t.t.nodes; t.l=t.t.links; b=[n for n in t.n if n.type=='BSDF_PRINCIPLED'][0]; c=b.inputs['Base Color'].links[0].from_socket
    g=t.add('ShaderNodeRGBToBW',inp={0:t.add('ShaderNodeTexImage',image=img(col_path,'sRGB')).outputs[0]}).outputs[0]; v=t.add('ShaderNodeMapRange',inp={0:g,1:ref*.35,2:ref*1.5,3:1-.62*k,4:1+.42*k}).outputs[0]
    t.link(t.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',inp={0:1.0,6:c,7:t.add('ShaderNodeCombineColor',inp={0:v,1:v,2:v}).outputs[0]}).outputs[2],b.inputs['Base Color']); return m
def buttons(ch,sk,P,N,r,mat,name,thick=.28,dome=False):
    V=[];F=[];W=[];k=0
    for p,n in zip(P,N):
        a=np.cross(n,[0,0,1.]); a/=np.linalg.norm(a); b=np.cross(n,a); th=np.linspace(0,2*np.pi,24,endpoint=False); prof=[(0,thick),(.25*r,.98*thick),(.50*r,.88*thick),(.74*r,.66*thick),(.90*r,.42*thick),(r,.20*thick),(r*.98,0)] if dome else [(0,.55*thick),(.45*r,.55*thick),(.62*r,.62*thick),(.80*r,thick),(.95*r,.85*thick),(r,.35*thick),(r*.98,0)]
        v=[p+n*prof[0][1]]+[p+n*h+q*(np.cos(t)*a+np.sin(t)*b) for q,h in prof[1:] for t in th]; f=[[0,1+(j+1)%24,1+j,1+j] for j in range(24)]
        f+=[[1+i*24+j,1+i*24+(j+1)%24,1+(i+1)*24+(j+1)%24,1+(i+1)*24+j] for i in range(len(prof)-2) for j in range(24)]
        V+=v; F+=[[q+k for q in x] for x in f]; W.append(weights_from(sk,np.array(v),same=True)); k+=len(v)
    F=np.array(F); return skinned(name,np.array(V),F,np.concatenate(W),sk.g,ch['arm'],mat)
def flatcap(ch,sk,c,mat,band=(9.7,8.0),puff=(12.6,11.2),h=6.6,tilt=6,seed=3,name='cap',peak=4.6,drop=1.2,back=0,low=0):
    '''eight-panel cap: band, full crown that sags over the peak, button, stitched peak'''
    nth,ns=192,40; th=np.linspace(0,2*np.pi,nth,endpoint=False); s=np.linspace(0,1,ns); TH,SS=np.meshgrid(th,s,indexing='ij'); co,si=np.cos(TH),np.sin(TH)
    bulge=np.sin(np.clip(SS/.42,0,1)*np.pi/2); rx=band[0]+(puff[0]-band[0])*bulge; ry=band[1]+(puff[1]-band[1])*bulge; t=np.clip((SS-.36)/.64,0,1); shr=np.maximum(np.cos(t*np.pi/2),0)**.82; rx=rx*shr; ry=ry*shr
    z=np.where(SS<.36,h*.40*np.sin(SS/.36*np.pi/2)**.9+0,h*.40+h*.60*np.maximum(np.sin(t*np.pi/2),0)**.85); z=z-drop*np.maximum(0,co)**2*np.clip(SS/.3,0,1)*(1-t**2)-back*np.maximum(0,-co)*np.clip(SS/.3,0,1)*(1-t)
    sq=1+.05*np.cos(2*TH)*bulge; P=np.stack([rx*co*sq,ry*si*sq,z],-1).reshape(-1,3); seam=np.abs(np.sin(TH*4)).reshape(-1)
    P=np.nan_to_num(P); n=vnoise(P+50,4.2,seed)*.55+vnoise(P+50,1.7,seed+1)*.20; dirn=P/np.linalg.norm(P*[1,1,.8]+[0,0,2.],axis=1,keepdims=True); amp=np.clip(SS/.2,0,1).reshape(-1); P=P+dirn*((n*amp)[:,None])-dirn*((.20*np.exp(-(seam/.10)**2)*np.clip(SS*3,0,1).reshape(-1)*(1-.6*SS.reshape(-1)))[:,None])
    P=np.nan_to_num(P)
    i=np.arange(nth)[:,None]; j=np.arange(ns-1)[None]; a=i*ns+j; b=((i+1)%nth)*ns+j; F=np.stack([a,b,b+1,a+1],-1).reshape(-1,4); V=[P]; Fs=[F]; k=len(P)
    # turned-in band
    b0=np.stack([band[0]*np.cos(th),band[1]*np.sin(th),0*th],1); b1=b0*[.955,.95,1]+[0,0,1.2]; vv=np.concatenate([P.reshape(nth,ns,3)[:,0],b1]); f=np.array([[q,q+nth,(q+1)%nth+nth,(q+1)%nth] for q in range(nth)]); V.append(vv); Fs.append(f+k); k+=len(vv)
    # peak
    m=60; g=12; aa=np.linspace(-1.12,1.12,m); L=[]
    for q in np.linspace(0,1,g):
        ex=peak*q*np.cos(aa/1.12*np.pi/2)**.75; r1=np.stack([(band[0]-.25)*np.cos(aa)+ex,(band[1]-.2)*np.sin(aa)*(1+.10*q),-.05-ex*.34-.05*ex**1.5*.35+.9*(np.sin(aa)**2)*q*-.9],1); L.append(r1)
    top=np.array(L); bot=top-np.array([0,0,.42]); pv=np.concatenate([top.reshape(-1,3)+[0,0,.12],bot.reshape(-1,3)]); f=[]
    for u in range(g-1):
        for v in range(m-1): f.append([u*m+v,(u+1)*m+v,(u+1)*m+v+1,u*m+v+1]); f.append([g*m+u*m+v,g*m+u*m+v+1,g*m+(u+1)*m+v+1,g*m+(u+1)*m+v])
    for v in range(m-1): f.append([(g-1)*m+v,g*m+(g-1)*m+v,g*m+(g-1)*m+v+1,(g-1)*m+v+1])
    V.append(pv); Fs.append(np.array(f)+k); k+=len(pv)
    # button
    bt=np.array([[0,0,h+.05]]); th2=np.linspace(0,np.pi/2,6); bv=[[.75*np.cos(a)*np.cos(p),.75*np.cos(a)*np.sin(p),.42*np.sin(a)] for a in th2 for p in np.linspace(0,2*np.pi,16,endpoint=False)]; bv=np.array(bv)+bt+[-.2,0,-.05]; f=[[u*16+v,u*16+(v+1)%16,(u+1)*16+(v+1)%16,(u+1)*16+v] for u in range(5) for v in range(16)]; V.append(bv); Fs.append(np.array(f)+k); k+=len(bv)
    V=np.concatenate(V); V=V@rot3((0,1,0),tilt).T+np.asarray(c); o=skinned(name,V,np.concatenate(Fs),one(sk.g,'Bip01 Head',len(V)),sk.g,ch['arm'],mat); return o
def rot3(ax,deg): import pose; return pose.rot(ax,deg)
def limb(sk,a,b,rad,mask,soft=.35):
    '''gives a sleeve the girth of a bare arm: radii along the bone a->b'''
    A,B=np.asarray(a,float),np.asarray(b,float); L=np.linalg.norm(B-A); u=(B-A)/L; q=sk.V[mask]-A; t=q@u; r=q-t[:,None]*u; n=np.linalg.norm(r,axis=1); tt=np.clip(t/L,0,1); want=np.interp(tt,np.linspace(0,1,len(rad)),rad)
    med=np.array([np.median(n[np.abs(tt-x)<.08]) if (np.abs(tt-x)<.08).any() else np.median(n) for x in np.linspace(0,1,12)]); mm=np.interp(tt,np.linspace(0,1,12),med); k=want*(1-soft+soft*n/mm); w=ss(-.12,.06,t/L)*1.0; sk.V[mask]=A+t[:,None]*u+r/n[:,None]*(n*(1-w)+k*w)[:,None]
def kerchief(ch,sk,c,rx,ry,mat,r=1.55,drop=3.0,seed=4,tails=((-1,8.5,2.4),(1,7.2,3.1)),name='kerchief'):
    n=120; m=22; th=np.linspace(0,2*np.pi,n,endpoint=False); cen=np.stack([rx*np.cos(th),ry*np.sin(th),-drop*np.maximum(0,np.cos(th))**1.5+.8*np.maximum(0,-np.cos(th))],1); rad=r*(1-.30*np.maximum(0,np.cos(th))**6)
    v,f,_=tube(cen,rad,m,closed=True); ph=np.arctan2(v[:,1],v[:,0]); i=np.tile(np.arange(m),n); fold=.24*np.sin(i/m*2*np.pi*4+ph*2.5+1.5*np.sin(ph*2))+.10*vnoise(v+40,1.6,seed); cc=np.repeat(cen,m,0); d=(v-cc)/np.linalg.norm(v-cc,axis=1,keepdims=True); v=v+d*fold[:,None]*r/1.5; v[:,2]*=1.0
    V=[v];F=[f];k=len(v); kn=np.array([rx+.55,0,-drop-.2]); U=spheres_np([kn],np.diag([1.25,1.65,1.45])[None],24,14); u=U[0]; u=u+(u-kn)*(.16*np.sin(np.arctan2(u[:,2]-kn[2],u[:,1])*3)[:,None]); V.append(u);F.append(U[1]+k);k+=len(u)
    for sg,L,sp in tails:
        a,b=26,14; q=np.zeros((a,b,3))
        for i_ in range(a):
            t=i_/(a-1); wd=(.55+1.75*np.sin(np.pi*min(1,t*1.02)**.8)**.8)*(1-.25*t); cx=kn+np.array([.55+.5*t-1.1*t*t,sg*(.4+sp*t),-.5-L*t**1.1])
            for j_ in range(b): w=(j_/(b-1)-.5)*2; q[i_,j_]=cx+np.array([.28*np.cos(w*3.3+2*t)*(.4+t),w*wd*np.cos(.5*sg*t),.35*w*sg*t])
        q=q.reshape(-1,3); ff=np.array([[i_*b+j_,i_*b+j_+1,(i_+1)*b+j_+1,(i_+1)*b+j_] for i_ in range(a-1) for j_ in range(b-1)]); q2=q+[-.16,0,0]; V+=[q,q2]; F+=[ff+k,ff[:,::-1]+k+len(q)]; k+=2*len(q)
    V=np.concatenate(V)+np.asarray(c); W=weights_from(sk,V,6); return skinned(name,V,np.concatenate(F),W,sk.g,ch['arm'],mat)
def spheres_np(C,A,seg,rings):
    th=np.linspace(0,np.pi,rings+1); ph=np.linspace(0,2*np.pi,seg,endpoint=False); U=np.array([[np.sin(t)*np.cos(p),np.sin(t)*np.sin(p),np.cos(t)] for t in th for p in ph]); F0=np.array([[i*seg+j,(i+1)*seg+j,(i+1)*seg+(j+1)%seg,i*seg+(j+1)%seg] for i in range(rings) for j in range(seg)]); n=len(C); V=np.einsum('nij,kj->nki',np.asarray(A,float),U)+np.asarray(C,float)[:,None]; return V.reshape(-1,3),(F0[None]+np.arange(n)[:,None,None]*len(U)).reshape(-1,4)
def patch(ch,sk,p,size,ang,mat,stmat,name='patch',seed=0,lift=.5):
    '''sewn-on square of other cloth lying on the garment, with big stitches'''
    n=14; g=np.linspace(-1,1,n); Q=[];N=[]; p=np.asarray(p,float); q0,nn=ray(sk,p+np.array([30,0,0]),[-1,0,0]); r=np.random.default_rng(seed); co,si=math.cos(math.radians(ang)),math.sin(math.radians(ang))
    for a in g:
        for b in g: y=(a*co-b*si)*size[0]*(1+.05*math.sin(b*5+seed)); z=(a*si+b*co)*size[1]*(1+.05*math.sin(a*4+seed)); h,nr=ray(sk,[p[0]+30,p[1]+y,p[2]+z],[-1,0,0]); h=h if h is not None else q0; nr=nr if nr is not None else nn; Q.append(h+nr*lift); N.append(nr)
    Q=np.array(Q); N=np.array(N); F=np.array([[i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1] for i in range(n-1) for j in range(n-1)]); o=skinned(name,Q,F,weights_from(sk,Q,4),sk.g,ch['arm'],mat); 
    if (normals(Q,F[:,:3])*N).sum()<0: o.data.flip_normals()
    e=[(i,0) for i in range(n)]+[(n-1,j) for j in range(n)]+[(i,n-1) for i in range(n-1,-1,-1)]+[(0,j) for j in range(n-1,-1,-1)]; E=np.array([Q[i*n+j]*.93+Q.mean(0)*.07+N[i*n+j]*.1 for i,j in e]); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(E,axis=0),axis=1))]; m=int(L[-1]/.85); C=np.stack([np.interp(np.linspace(0,L[-1],m),L,E[:,k]) for k in range(3)],1); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; M_=np.array([nn]*m); B=np.cross(M_,T); A=np.stack([B*.34+T*.06,T*.07,M_*.07],2); v,f=spheres_np(C,A,8,5); skinned(name+'_st',v,f,weights_from(sk,v,3),sk.g,ch['arm'],stmat)
    return o
def younger(ch,k=1.0):
    """bigger eyes, rounder cheeks, small nose and chin: turns the 13-year-old into a 9-year-old"""
    o=ch['head']; M=np.array(ch['arm'].matrix_world.inverted()@o.matrix_world); Mi=np.linalg.inv(M); E={b.name.replace('Bip01 ',''):np.array(list(b.head_local)) for b in ch['arm'].data.bones}; el=E.get('LEye',np.array([7.5,2.5,62.5]))
    def f(p):
        q=p.copy()
        for sg in (1,-1):
            c=np.array([el[0],sg*abs(el[1]),el[2]]); d=np.linalg.norm((p-c)*[.7,1,1],axis=1); w=np.exp(-(d/2.35)**2)[:,None]; q+=(p-c)*np.array([.02,.15,.19])*w*k; c=np.array([5.4,sg*4.4,57.6]); w=np.exp(-(np.linalg.norm(p-c,axis=1)/3.1)**2); q[:,1]+=sg*.55*w*k; q[:,0]+=.28*w*k; q[:,2]+=.10*w
        fr=ss(-3,3,p[:,0]); z0=59.2; lo=np.clip(z0-p[:,2],0,9); q[:,2]+=lo*.13*fr*k*(p[:,2]>45)*ss(46,50,p[:,2]); q[:,0]-=.55*ss(56,52.2,p[:,2]) *fr*k*0+.40*np.clip((56.5-p[:,2])/4,0,1)*fr*k*ss(46,50,p[:,2]); q[:,1]*=1-.05*np.clip((56.0-p[:,2])/4,0,1)*fr*k*ss(46,50,p[:,2]); w=np.exp(-(np.linalg.norm(p-np.array([10.4,0,59.3]),axis=1)/1.9)**2); q[:,0]-=.50*w*k; q[:,1]*=1-.10*w*k; q[:,2]+=.18*w*k; return q
    B=[kb.data for kb in o.data.shape_keys.key_blocks] if o.data.shape_keys else [o.data.vertices]
    for D in B: v=np.empty(len(D)*3,np.float32); D.foreach_get('co',v); v=v.reshape(-1,3); a=f(v@M[:3,:3].T+M[:3,3]); D.foreach_set('co',((a@Mi[:3,:3].T+Mi[:3,3])).astype(np.float32).ravel())
    if o.data.shape_keys: v=np.empty(len(o.data.vertices)*3,np.float32); B[0].foreach_get('co',v); o.data.vertices.foreach_set('co',v)
    o.data.update()
def kid(sweat=.35,soot=.42,medal=False):
    ch=rb.load('Male_Child_01'); f=ch['folder']; sk=split(ch); arm=ch['arm']; hz=np.zeros(len(sk.V),bool); hz[np.unique(sk.F[sk.mi==1])]=True; from pose import Rig,Face; ch['rig']=Rig(arm); ch['face']=Face(ch['head'])
    hp=GEN+'kid_head.png'; soot_head(f,hp,11,soot,strokes=[(.425,.362,.034,.012,-28,.85),(.60,.372,.038,.013,24,.85),(.47,.240,.050,.012,8,.75),(.565,.262,.022,.008,-14,.5)]); head_mat(ch,hp,sweat=sweat); younger(ch)
    nor=rb.tex(f,'body','normal'); colp=rb.tex(f,'body','color'); V=sk.V; z=V[:,2]; g=sk.g; P0={b.name.replace('Bip01 ',''):np.array(list(b.head_local)) for b in arm.data.bones}
    kz=(1-ss(8,34,z))*ss(-14,-4,z)*(1-sk.w('UpperArm','Forearm','Hand','Finger')); V[:,1]*=1-.115*kz; V[:,0]=1+(V[:,0]-1)*(1-.10*kz)
    wA=sk.w('Forearm','Hand','Finger'); wU=sk.w('UpperArm'); up=sk.w('Forearm','Hand','Finger','UpperArm')
    # bare forearms and hands
    fo=sk.w('Forearm','Hand','Finger','UpperArm')>.5
    for sd in 'LR':
        a,b=P0[f'{sd} Forearm'],P0[f'{sd} Hand']; sgn=1 if sd=='L' else -1; u=(b-a)/np.linalg.norm(b-a); t=((V-a)@u)/np.linalg.norm(b-a); sleeve=(np.sign(V[:,1])==sgn)&fo&(t>-.35)&(t<1.06)&(np.linalg.norm(np.cross(V-a,u),axis=1)<9)
        hand=sk.w('Hand','Finger')>.6; q=sleeve&~hand; limb(sk,a,b,[3.75,3.7,3.45,3.0,2.6,2.3,2.25],q)
    sk.N=normals(sk.V,sk.F); arms=sk.piece((wA>.45)|((up>.6)&(np.abs(V[:,1])>31)))
    m,t=newmat('kid_arm'); b=t.b; c=t.add('ShaderNodeTexImage',image=img(colp,'sRGB')).outputs[0]; at=t.add('ShaderNodeAttribute',attribute_name='fa').outputs['Fac']; rs=t.add('ShaderNodeAttribute',attribute_name='rest').outputs['Vector']
    n1=t.add('ShaderNodeTexNoise',inp={'Vector':rs,'Scale':9,'Detail':6,'Roughness':.65}).outputs[0]; n2=t.add('ShaderNodeTexNoise',inp={'Vector':rs,'Scale':60,'Detail':4}).outputs[0]
    skc=t.add('ShaderNodeMix',data_type='RGBA',inp={0:n2,6:(.60,.34,.235,1),7:(.68,.40,.29,1)}).outputs[2]; c=t.add('ShaderNodeMix',data_type='RGBA',inp={0:at,6:c,7:skc}).outputs[2]
    d=t.add('ShaderNodeMapRange',inp={0:n1,1:.50,2:.68,3:0,4:.55}).outputs[0]; c=t.add('ShaderNodeMix',data_type='RGBA',inp={0:d,6:c,7:(.07,.05,.04,1)}).outputs[2]; t.link(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.52; b.inputs['Subsurface Weight'].default_value=.12; b.inputs['Subsurface Radius'].default_value=(1,.32,.16); b.inputs['Subsurface Scale'].default_value=.01
    nm=t.add('ShaderNodeNormalMap',inp={'Color':t.add('ShaderNodeTexImage',image=img(nor,'Non-Color')).outputs[0]}); t.link(t.add('ShaderNodeMath',operation='SUBTRACT',inp={0:1,1:at}).outputs[0],nm.inputs['Strength']); t.link(t.add('ShaderNodeBump',inp={'Height':n2,'Strength':.12,'Distance':.001,'Normal':nm.outputs[0]}).outputs[0],b.inputs['Normal'])
    arms.smooth(1,.4); o=arms.obj('kid_arms',m,thick=0); a_=o.data.attributes.new('fa','FLOAT','POINT'); a_.data.foreach_set('value',(1-ss(.55,.75,arms.w('Hand','Finger'))).astype(np.float32))
    # shirt: torso and upper sleeves
    lin=lambda nme,tint,dirt=.35:shade_folds(with_folds(rcloth(nme,'rough_linen',tint=tint,sat=0,val=1.25,scale=7,dirt=dirt,bump=.5,sheen=.12),nor),colp,.075,.8)
    LN=lin('kid_shirt',(1.0,.87,.68)); up2=sk.w('Forearm','Hand','Finger'); tor=(z>13)&(up2<.75)&~hz; sh=sk.piece(tor)
    fcl=[];
    for sd in 'LR':
        a,b_=P0[f'{sd} UpperArm'],P0[f'{sd} Forearm']; u=(b_-a)/np.linalg.norm(b_-a); L=np.linalg.norm(b_-a); t_=((sh.V-a)@u)/L; fcl.append(np.where((np.sign(sh.V[:,1])==(1 if sd=='L' else -1))&(np.abs(sh.V[:,1])>17),1.02-t_,1))
    sh=sh.clip(np.minimum(*fcl)*20); sh.push(.35+.35*np.clip(vnoise(sh.V+60,6,2),-1,1)); sh.smooth(1,.4)
    for sd in 'LR':
        a,b_=P0[f'{sd} UpperArm'],P0[f'{sd} Forearm']; u=(b_-a)/np.linalg.norm(b_-a); n=64; m_=14; L=np.linalg.norm(b_-a); ax=np.cross(u,[1,0,0]); ax/=np.linalg.norm(ax); bx=np.cross(u,ax); C=[]
        for k_,(t0,rr) in enumerate(((.82,4.7),(.82,5.35),(.85,5.7),(.91,5.6),(.95,5.8),(1.01,5.65),(1.04,5.2),(1.05,4.6),(1.03,4.1))):
            th=np.linspace(0,2*np.pi,n,endpoint=False); wv=.16*np.sin(th*3+k_)+.12*np.sin(th*7+k_*2); C.append(a+u*L*(t0+.015*np.sin(th*2+k_))[:,None]+(rr+wv)[:,None]*.97*(np.cos(th)[:,None]*ax*.98+np.sin(th)[:,None]*bx))
        Vc=np.concatenate(C); k0=len(C); Fc=np.array([[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(k0-1) for j in range(n)]); W=weights_from(sk,Vc,5); skinned('kid_roll_'+sd,Vc,Fc,W,g,arm,rcloth('kid_roll','rough_linen',tint=(.96,.83,.64),sat=0,val=1.2,scale=7,dirt=.45,bump=.6) if sd=='L' else bpy.data.materials['kid_roll'])
    for sd,mt,wd in (('L',rcloth('kid_wrap','hessian_230',tint=(.72,.62,.48),scale=9,sat=.4,dirt=.5),.17),('R',stick(leather('kid_cuff',base=(.09,.045,.025),scale=9)),.20)):
        a,b_=P0[f'{sd} Forearm'],P0[f'{sd} Hand']; u=(b_-a)/np.linalg.norm(b_-a); L=np.linalg.norm(b_-a); ax=np.cross(u,[1,0,0]); ax/=np.linalg.norm(ax); bx=np.cross(u,ax); n=56; C=[]
        q=(np.sign(sk.V[:,1])==(1 if sd=='L' else -1))&(wA>.5)&(np.linalg.norm(np.cross(sk.V-a,u),axis=1)<6)
        def rr(t): 
            k=q&(np.abs(((sk.V-a)@u)/L-t)<.05); w_=sk.V[k]-a; w_=w_-np.outer(w_@u,u); aa=np.arctan2(w_@bx,w_@ax); d_=np.linalg.norm(w_,axis=1); th=np.linspace(-np.pi,np.pi,n,endpoint=False); return np.array([d_[np.abs((aa-h+np.pi)%(2*np.pi)-np.pi)<.6].max() if (np.abs((aa-h+np.pi)%(2*np.pi)-np.pi)<.6).any() else np.median(d_) for h in th]),th
        K=22
        for k_ in range(K):
            t=1.03-wd*1.15*k_/(K-1); r_0,th=rr(t); r_0=np.convolve(np.r_[r_0[-3:],r_0,r_0[:3]],np.ones(7)/7,'valid'); e=(.0 if k_ in (0,K-1) else .30)+(.16*np.abs(np.sin(k_*.9+th*.5+(0 if sd=='L' else 99))) if sd=='L' else .02*np.sin(th*9)); C.append(a+u*L*(t+(.012*np.sin(th) if sd=='L' else 0))[...,None] if False else a+(L*(t+(.014*np.sin(th) if sd=='L' else 0*th)))[:,None]*u+(r_0+e)[:,None]*(np.cos(th)[:,None]*ax+np.sin(th)[:,None]*bx))
        Vc=np.concatenate(C); Fc=np.array([[i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n] for i in range(K-1) for j in range(n)]); skinned('kid_wrist_'+sd,Vc,Fc,weights_from(sk,Vc,5),g,arm,mt)
    # trousers: outgrown, frayed, patched
    TR=shade_folds(with_folds(rcloth('kid_trs','hessian_230',tint=(.30,.24,.19),scale=9,dirt=.5,bump=.5,sheen=.3),nor,1.0),colp,.22,.9); lg=sk.piece((z<10)&(z>-52)&(up<.4)&(sk.w('Thigh','Calf','Pelvis','Spine')>.5)); r_=np.random.default_rng(2); a_=np.arctan2(lg.V[:,0]-1,np.abs(lg.V[:,1])-9)
    lg=lg.clip(lg.V[:,2]+43.5+.5*np.sin(a_*5)+.35*np.sin(a_*11+1)); fl=1-ss(-44,-24,lg.V[:,2]); cx=np.sign(lg.V[:,1])*9.3; lg.push(.35+.25*vnoise(lg.V+70,5,5)+1.25*fl+.35*fl*np.sin(np.arctan2(lg.V[:,0],lg.V[:,1]-cx)*4)); lg.smooth(1,.3); lg.obj('kid_trousers',TR,thick=.3)
    # waistcoat
    TW=rcloth('kid_vest','poly_wool_herringbone',tint=(.66,.43,.26),scale=4.2,sat=.6,val=1.2,dirt=.3,bump=.9,sheen=.35); body=sk.piece((up<.55)&~hz&(z>-11)&(z<50)&(np.abs(V[:,1])<20)); q=body.V; x,y,zz=q[:,0],np.abs(q[:,1]),q[:,2]; fr=ss(-1,3,x)
    fb=zz-(-2.5-3.2*fr*np.exp(-((y-3.2)/3.0)**2)+2.6*fr*np.exp(-(y/1.0)**2)); fa=np.where(zz>22,13.0+1.6*(1-ss(22,31,zz))-y,9); fv=np.where((x>0)&(zz>25),(y-(zz-25)*.36),9); fn=np.where(x<=1.5,47.2-zz-0*y,9); fn2=np.where(y<7.5,np.maximum(47.0-zz,fv),9)
    vs=body.clip(np.minimum.reduce([fb,fa,fv,fn])); vs.smooth(6,.5); vs.push(.75+.25*(1-ss(-6,6,vs.V[:,2]))+.30*vnoise(vs.V*[1,1,.8]+30,4.2,7)); vs.smooth(1,.4); vs.above(sh,.6,3); vs.above(lg,.75,2); o=vs.obj('kid_vest',TW,thick=.34); sh.N=normals(sh.V,sh.F); sh.hide_under(vs).obj('kid_shirt',LN,thick=0)
    BP=[];BN=[]
    for zb in (1.5,7.8,14.1,20.4): p,n_=ray(vs,[40,.55,zb],[-1,0,0]); BP.append(p+n_*.33); BN.append(n_)
    buttons(ch,sk,BP,BN,.82,plain('horn',(.055,.030,.016),.32,spec=.6,noise=.5,nscale=90),'kid_btn')
    # front edge of the waistcoat, pockets
    E=[];
    for zb in np.linspace(-4.2,24.5,40): p,n_=ray(vs,[40,-.75,zb],[-1,0,0]); E.append(p+n_*.40) if p is not None else None
    v,f_,_=tube(np.array(E),.16,8); skinned('kid_edge',v,f_,weights_from(sk,v,4),g,arm,TW)
    for sg in (-1,1):
        E=[]; 
        for s_ in np.linspace(0,1,16): p,n_=ray(vs,[40,sg*(4.2+6.0*s_),6.2+1.0*s_],[-1,0,0]); E.append(p+n_*.30) if p is not None else None
        v,f_,_=tube(np.array(E),.52,10); v[:,0]=v[:,0]*1; skinned('kid_pocket',v,f_,weights_from(sk,v,4),g,arm,TW)
    P1=rcloth('kid_patch1','denim_fabric_05',tint=(.75,.72,.70),scale=9,dirt=.4,sat=.7); P2=rcloth('kid_patch2','ribbed_corduroy',tint=(.75,.50,.28),scale=8,dirt=.3); ST=plain('kid_thread',(.55,.50,.40),.9)
    patch(ch,lg,[0,9.2,-28.5],(3.7,4.3),6,P1,ST,'kid_p1',1); patch(ch,lg,[0,-8.0,-17],(3.2,3.0),-11,P2,ST,'kid_p2',2)
    # wool socks
    SO=rcloth('kid_sock','ribbed_corduroy',tint=(.70,.62,.55),scale=11,sat=.25,val=1.0,dirt=.45,bump=1.0,sheen=.5); so=sk.piece((z<-34)&(z>-66)&(sk.w('Calf','Foot')>.5))
    for sd in 'LR': a,b_=P0[f'{sd} Calf'],P0[f'{sd} Foot']; q=(np.sign(so.V[:,1])==(1 if sd=='L' else -1)); limb(so,a,b_,[5.0,4.9,4.8,4.3,3.9,3.9],q,.2)
    so.N=normals(so.V,so.F); so.smooth(2,.4); so.obj('kid_socks',SO,thick=0)
    NP=paper()
    for sd in 'LR':
        a=P0[f'{sd} Foot']; gz=-70.53; C0=np.array([a[0]-.75,a[1],gz+17.6]); rr=np.random.default_rng(14 if sd=='L' else 29); VV=[];FF=[];UU=[]; k0=0; np_=8; th0=rr.uniform(0,6.28)
        for q_ in range(np_):
            # one torn sheet: stuck down between sock and leather, crumpled, its torn end stands out over the rim
            thc=th0+2*np.pi*(q_+rr.uniform(-.22,.22))/np_; wd=rr.uniform(4.6,7.4); up=rr.uniform(1.5,3.5) if q_%3 else rr.uniform(2.6,4.4); lean=math.radians(rr.uniform(8,44)); nu,nv=30,22; u=np.linspace(-.5,.5,nu); v=np.linspace(0,1,nv); U,Vv=np.meshgrid(u,v); lo=-3.2
            tear=np.interp(u,np.linspace(-.5,.5,9),rr.uniform(-.55,.35,9))+np.interp(u,np.linspace(-.5,.5,25),rr.uniform(-.14,.14,25)); H=lo+(up-lo+tear[None])*Vv; sd_=np.interp(v,np.linspace(0,1,8),rr.uniform(-.35,.35,8))[:,None]*(np.abs(U)*2)**6*np.sign(U)
            S_=U*wd+sd_; cr=0
            for _ in range(5): ph=rr.uniform(0,np.pi); c_=rr.uniform(-1.6,1.6); cr=cr+rr.choice((-1,1))*rr.uniform(.10,.26)*np.abs(S_*np.cos(ph)+(H-1.0)*np.sin(ph)-c_)
            cr=(cr-cr.mean())*np.clip((H+1.2)/2.2,.12,1); ov=np.maximum(H,0); R_=4.75+.22*(q_%2)+cr+np.sin(lean)*ov; Z_=np.minimum(H,0)+np.cos(lean)*ov; tt_=thc+S_/5.0; bn=rr.uniform(0,1.2)*np.maximum(H-1.8,0)**1.3*.35; R_=R_+bn; Z_=Z_-bn*.7; cap_=4.55+.14*(q_%2)+np.clip((H-.15)/1.1,0,1)*3.5; R_=np.minimum(R_,cap_)   # stays inside the shaft below the rim
            P_=np.stack([R_*np.cos(tt_)*1.07,R_*.86*np.sin(tt_),Z_],2).reshape(-1,3)+C0; ra=rr.uniform(-.5,.5)+(np.pi if rr.random()<.3 else 0); o_=rr.uniform(.2,.75,2); uu=np.stack([o_[0]+(S_*np.cos(ra)-H*np.sin(ra))/42,o_[1]+(S_*np.sin(ra)+H*np.cos(ra))/29],2).reshape(-1,2); VV.append(P_); UU.append(uu)
            FF.append(k0+np.array([[i_*nu+j_,i_*nu+j_+1,(i_+1)*nu+j_+1,(i_+1)*nu+j_] for i_ in range(nv-1) for j_ in range(nu-1)])); k0+=len(P_)
        Vc=np.concatenate(VV); W=np.tile(one(g,f'Bip01 {sd} Calf',1),(len(Vc),1)); o=skinned('kid_paper_'+sd,Vc,np.concatenate(FF),W,g,arm,NP,uvv=np.concatenate(UU),smooth=False)
        m_=o.modifiers.new('t','SOLIDIFY'); m_.thickness=.035; order(o)
    arm.pose.bones['Bip01 Head'].scale=(1.19,)*3
    # boots, carried by the feet
    ch['boots']={}
    for sd,nm,mi_ in (('L','bootA',False),('R','bootB',True)):
        e=shoes.boot(nm,mirror=mi_,untied=(sd=='R')); a=P0[f'{sd} Foot']; ref=link(bpy.data.objects.new('footref_'+sd,None)); ref.parent=arm; ref.parent_type='BONE'; ref.parent_bone=f'Bip01 {sd} Foot'; bone=arm.data.bones[f'Bip01 {sd} Foot']
        W=Matrix.Translation(Vector((a[0]+1.0,a[1],-70.53)))@Matrix.Scale(100,4)@Matrix.Rotation(math.radians(9 if sd=='L' else -9),4,'Z'); BM=bone.matrix_local@Matrix.Translation((0,bone.length,0)); ref.matrix_parent_inverse=Matrix(); ref.matrix_basis=BM.inverted()@W; e.parent=ref; e.matrix_parent_inverse=Matrix(); ch['boots'][sd]=e
        cb=arm.data.bones[f'Bip01 {sd} Calf']; r2=link(bpy.data.objects.new('shinref_'+sd,None)); r2.parent=arm; r2.parent_type='BONE'; r2.parent_bone=cb.name; r2.matrix_parent_inverse=Matrix(); r2.matrix_basis=(cb.matrix_local@Matrix.Translation((0,cb.length,0))).inverted()@W
        e2=link(bpy.data.objects.new('shin_'+sd,None)); e2.parent=r2; e2.matrix_parent_inverse=Matrix(); e2.scale=e.scale; ch.setdefault('shins',{})[sd]=e2; shoes.bend(e,e2)
    # neckerchief and cap
    kerchief(ch,sk,(-.2,0,47.6),7.0,6.7,rcloth('kid_kerchief','cotton_jersey',tint=(.62,.085,.055),scale=8,sat=.2,val=1.0,dirt=.35,bump=.5,sheen=.3))
    CP=rcloth('kid_cap','poly_wool_herringbone',tint=(.56,.44,.33),scale=3.6,sat=.5,val=1.1,dirt=.35,bump=1.0,sheen=.45); flatcap(ch,sk,(.35,0,67.3),CP,tilt=1.5,band=(9.75,8.05),puff=(11.7,10.6),h=7.0,drop=1.7,back=.6)
    return ch
_paper=None
def paper():
    '''our own 1878 newspaper'''
    global _paper
    if _paper: return _paper
    p=GEN+'news.png'
    if not os.path.exists(p):
        from PIL import ImageDraw,ImageFont; import glob
        W,H=1600,1100; im=Image.new('RGB',(W,H),(206,190,158)); d=ImageDraw.Draw(im); r=np.random.default_rng(5); fs=[x for x in glob.glob('/usr/share/fonts/**/*erif*Bold*.ttf',recursive=True)]+glob.glob('/usr/share/fonts/**/*.ttf',recursive=True); big=ImageFont.truetype(fs[0],78); mid=ImageFont.truetype(fs[0],34); sm=ImageFont.truetype(fs[0],15)
        d.text((W//2,56),'THE  TOWN  CRIER',font=big,fill=(38,32,28),anchor='mm'); d.line((30,108,W-30,108),fill=(40,34,30),width=3); d.text((W//2,128),'MONDAY, OCTOBER 14, 1878   ·   ONE PENNY',font=sm,fill=(50,44,38),anchor='mm'); d.line((30,146,W-30,146),fill=(40,34,30),width=2)
        words='the town fire brigade hero smoke helmet market street last night engine water crowd mayor brave roof bell horses morning council air hose tonight found large house ladder men gave cheers medal'.split(); heads=['GREAT FIRE','HERO OF THE HOUR','MARKET NEWS','THE NEW ENGINE','LOST DOG','SMOKE!','COAL PRICES','MAYOR SPEAKS']
        for c in range(6):
            x=34+c*258; y=160
            while y<H-40:
                if r.random()<.10: d.text((x+118,y+16),heads[int(r.integers(len(heads)))],font=mid if r.random()<.0 else sm,fill=(34,28,24),anchor='mm'); y+=32
                s=''; 
                while d.textlength(s,font=sm)<215: s+=words[int(r.integers(len(words)))]+' '
                d.text((x,y),s[:-6],font=sm,fill=(64,56,48)); y+=17
            d.line((x+240,160,x+240,H-30),fill=(110,98,82),width=1)
        im.save(p)
    m,t=newmat('newspaper'); c=t.add('ShaderNodeTexImage',image=img(p,'sRGB'),inp={'Vector':t.add('ShaderNodeUVMap',uv_map='UVMap').outputs[0]}).outputs[0]; t.link(t.add('ShaderNodeHueSaturation',inp={'Saturation':.9,'Value':.85,'Color':c}).outputs[0],t.b.inputs['Base Color']); t.b.inputs['Roughness'].default_value=.95; t.b.inputs['Subsurface Weight'].default_value=.0; _paper=m; return m
def lathe(prof,n=64):
    '''profile (axial, radius) turned round the x axis'''
    P=np.asarray(prof,float); th=np.linspace(0,2*np.pi,n,endpoint=False); V=np.stack([np.repeat(P[:,0],n),(P[:,1][:,None]*np.cos(th)).ravel(),(P[:,1][:,None]*np.sin(th)).ravel()],1); m=len(P); F=np.array([[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(m-1) for j in range(n)]); return V,F
def frame_to(d,up=(0,0,1)): x=np.asarray(d,float); x=x/np.linalg.norm(x); y=np.cross(up,x); y/=np.linalg.norm(y); return np.stack([x,y,np.cross(x,y)],1)
def rigid(ch,sk,name,V,F,mat,bone='Bip01 Head',smooth=True,uvv=None): return skinned(name,V,F,one(sk.g,bone,len(V)),sk.g,ch['arm'],mat,smooth=smooth,uvv=uvv)
def glass_mat(name='win_glass',dirt=.35):
    m,t=newmat(name); t.n.remove(t.b); co=t.add('ShaderNodeTexCoord').outputs['Object']; fr=t.add('ShaderNodeFresnel',inp={'IOR':1.5}).outputs[0]; gl=t.add('ShaderNodeBsdfGlossy',inp={'Roughness':.03}); tr=t.add('ShaderNodeBsdfTransparent',inp={'Color':(.93,.95,.94,1)}); mx=t.add('ShaderNodeMixShader',inp={0:fr,1:tr.outputs[0],2:gl.outputs[0]})
    n=t.add('ShaderNodeTexNoise',inp={'Vector':t.add('ShaderNodeAttribute',attribute_name='rest').outputs['Vector'],'Scale':16,'Detail':6,'Roughness':.7}).outputs[0]; ed=t.add('ShaderNodeAttribute',attribute_name='edge').outputs['Fac']; k=t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:t.add('ShaderNodeMapRange',inp={0:n,1:.42,2:.75,3:0,4:dirt}).outputs[0],1:t.add('ShaderNodeMapRange',inp={0:ed,1:.35,2:1,3:.12,4:1.6}).outputs[0]}).outputs[0]
    df=t.add('ShaderNodeBsdfDiffuse',inp={'Color':(.16,.13,.10,1)}); m2=t.add('ShaderNodeMixShader',inp={0:k,1:mx.outputs[0],2:df.outputs[0]}); t.link(m2.outputs[0],t.out.inputs[0]); return m
def smoke_helmet(ch,sk):
    z=np.load(GEN+'smoke_helmet.npz'); obs=[]; LE=stick(leather('helm_leather',base=(.150,.062,.026),worn=(.40,.22,.11),rough=.34,scale=6,wear=.9,bump=.4)); LE.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=.35; LE.node_tree.nodes['Principled BSDF'].inputs['Coat Roughness'].default_value=.22
    BR=metal('helm_brass',(.78,.50,.17),.24,.45,18,dents=.6); obs.append(rigid(ch,sk,'sh_shell',z['v'],z['f'],LE)); C=np.array([16.4,0,77.75]); tl=rot3((0,1,0),5.7)
    ring=[(-1.6,7.0),(.35,6.95),(.95,7.15),(1.15,7.5),(1.10,7.85),(.62,8.1),(.55,8.35),(.62,9.3),(.50,9.75),(.10,9.95),(-.8,9.95),(-1.3,9.6)]
    v,f=lathe(ring,96); V=[v@tl.T+C]; F=[f]; k=len(v); bolts=[]
    for a in np.linspace(0,2*np.pi,12,endpoint=False): bolts.append(np.array([.70,8.82*np.cos(a+.26),8.82*np.sin(a+.26)]))
    v,f=spheres_np(bolts,np.tile(np.diag([.42,.44,.44]),(12,1,1)),12,8); V.append(v@tl.T+C); F.append(f+k); k+=len(v)
    for sg in (-1,1):
        v,f=lathe([(-.9,3.4),(.35,3.35),(.75,3.6),(.72,4.0),(.42,4.2),(.45,4.85),(.25,5.15),(-.6,5.2)],64); R=frame_to((0,sg,0)); V.append(v@R.T+np.array([2.6,sg*13.35,80.5])); F.append(f+k); k+=len(v)
        b=[np.array([.5,4.52*np.cos(a),4.52*np.sin(a)]) for a in np.linspace(0,2*np.pi,8,endpoint=False)]; v,f=spheres_np(b,np.tile(np.diag([.26,.27,.27]),(8,1,1)),10,6); V.append(v@R.T+np.array([2.6,sg*13.35,80.5])); F.append(f+k); k+=len(v)
    v,f=spheres_np(z['rv']+z['rn']*.02,np.stack([np.stack([np.cross(n,[0,1,.01])*.30/np.linalg.norm(np.cross(n,[0,1,.01])),np.cross(n,np.cross(n,[0,1,.01]))*.30/np.linalg.norm(np.cross(n,[0,1,.01])),n*.20],1) for n in z['rn']]),10,6); V.append(v); F.append(f+k); k+=len(v)
    # hose fitting at the back: flange, elbow, coupling with grip lugs
    hs=z['hs']; v,f=lathe([(1.70,1.62),(1.74,1.86),(1.62,2.06),(1.34,2.12),(1.06,2.24),(.86,2.48),(.76,2.80),(.70,3.10),(.60,3.42),(.44,3.62),(.52,3.76),(.50,3.96),(.28,4.08),(-.20,4.10),(-1.3,4.05)],64); R=frame_to((-1,0,0)); V.append(v@R.T+hs); F.append(f+k); k+=len(v)      # a flared brass flange with a beaded rim
    v,f=spheres_np([np.array([.72,3.08*np.cos(a_),3.08*np.sin(a_)]) for a_ in np.linspace(0,2*np.pi,6,endpoint=False)+.3],np.tile(np.diag([.30,.36,.36]),(6,1,1)),12,8); V.append(v@R.T+hs); F.append(f+k); k+=len(v)
    el=catmull([hs+[.2,0,0],hs+[-1.8,0,-.1],hs+[-3.6,0,-1.0],hs+[-4.5,0,-3.0],hs+[-4.6,0,-5.2]],8); v,f,_=tube(el,1.75,28); V.append(v); F.append(f+k); k+=len(v)
    v,f=lathe([(-1.6,1.7),(-1.6,2.5),(-1.1,2.75),(-.6,2.55),(0,2.55),(.6,2.75),(1.2,2.75),(1.6,2.45),(1.6,1.7)],40); R=frame_to((0,0,-1),(0,1,0)); V.append(v@R.T+el[-1]+[0,0,.9]); F.append(f+k); k+=len(v)
    # small breathing grille low on the front left
    g=np.array([11.9,7.1,66.6]); d=np.array([.72,.66,-.05]); R=frame_to(d); v,f=lathe([(-.6,.1),(.2,.1),(.28,1.5),(.5,1.75),(.42,2.2),(-.5,2.3)],36); V.append(v@R.T+g); F.append(f+k); k+=len(v); v,f=spheres_np([np.array([.26,.95*np.cos(a),.95*np.sin(a)]) for a in np.linspace(0,2*np.pi,7,endpoint=False)]+[np.array([.24,0,0])],np.tile(np.diag([.12,.22,.22]),(8,1,1)),8,5); V.append(v@R.T+g); F.append(f+k); k+=len(v)
    obs.append(rigid(ch,sk,'sh_brass',np.concatenate(V),np.concatenate(F),BR))
    # glass
    GL=glass_mat(); 
    for c,R,r in ((C,tl,7.15),(np.array([2.6,13.3,80.5]),frame_to((0,1,0)),3.45),(np.array([2.6,-13.3,80.5]),frame_to((0,-1,0)),3.45)):
        rr=np.linspace(.02,1,14); v,f=lathe([(.9*(r/7.15)*(1-q*q)-.35,q*r) for q in rr],56); o=rigid(ch,sk,'sh_glass',v@R.T+c,f,GL); a=o.data.attributes.new('edge','FLOAT','POINT'); a.data.foreach_set('value',np.repeat(rr,56).astype(np.float32)); o.visible_shadow=False; obs.append(o)
    ch['helm_hose']=el[-1]+np.array([0,0,-1.0]); return obs
def brass_helmet(ch,sk):
    BR=metal('fire_brass',(.86,.60,.22),.13,.22,14,dents=.25,bump=.08); cx,cz=1.4,79.6; rx,ry,rz=12.6,10.7,13.0; n,m=120,34; V=[];F=[];k=0
    th=np.linspace(0,2*np.pi,n,endpoint=False); L=[]
    for q in np.linspace(np.pi/2,0,m): L.append(np.stack([cx+rx*np.cos(q)*np.cos(th),ry*np.cos(q)*np.sin(th),np.full(n,cz)+rz*np.sin(q)],1))
    # brim: front peak, side dip, long neck guard
    fr=np.maximum(np.cos(th),0)**1.6; bk=np.maximum(-np.cos(th),0)**1.2; ext=1.0+4.4*fr+5.6*bk; dz=-.55*fr-3.6*bk-.25
    for q in (.0,.06,.16,.35,.6,.85,1.0): L.append(np.stack([cx+(rx+ext*q)*np.cos(th),(ry+ext*q*.9)*np.sin(th),cz-.9*min(1,q*8)+dz*q**1.3],1))
    q=1.0; L.append(np.stack([cx+(rx+ext*q+.18)*np.cos(th),(ry+ext*q*.9+.18)*np.sin(th),cz-1.1+dz],1)); L.append(np.stack([cx+(rx+ext*q)*np.cos(th),(ry+ext*q*.9)*np.sin(th),cz-1.32+dz],1))
    P=np.concatenate(L); M=len(L); V.append(P); F.append(np.array([[i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n] for i in range(M-1) for j in range(n)])); k+=len(P)
    # comb
    a=np.linspace(math.radians(22),math.radians(166),90); hgt=4.1*np.sin(np.clip((a-a[0])/(a[-1]-a[0]),0,1)*np.pi)**.42; g=12; S_=[]
    for sg in (1,-1):
        for q in np.linspace(0,1,g): S_.append((sg,q))
    S_=[(1,q) for q in np.linspace(0,1,g)]+[(-1,q) for q in np.linspace(1,0,g)]; C=[]
    for sg,q in S_:
        w=(1.25*(1-q)**1.4+.42)*np.where(q>.97,.35,1); fl=.16*np.sin(a*26)*np.sin(np.pi*min(1,q*1.1)); r_=1+(hgt*q-.25)/13.; C.append(np.stack([cx+rx*np.cos(a)*r_,sg*(w+fl),cz+rz*np.sin(a)*r_],1))
    P=np.concatenate(C); c=len(C); na=len(a); V.append(P); F.append(np.array([[i*na+j,((i+1)%c)*na+j,((i+1)%c)*na+j+1,i*na+j+1] for i in range(c) for j in range(na-1)])+k); k+=len(P)
    # sunburst badge on the front
    nb=96; ab=np.linspace(0,2*np.pi,nb,endpoint=False); q0=math.radians(27); p0=np.array([cx+rx*math.cos(q0),0,cz+rz*math.sin(q0)]); d=np.array([math.cos(q0)/rx,0,math.sin(q0)/rz]); R=frame_to(d); L=[]
    for r_,h_ in ((1.0,.62),(.86,.60),(.80,.45),(.66,.45),(.60,.75),(.30,.95),(.02,1.0)):
        star=(4.4+.75*np.abs(np.mod(ab*8/np.pi,1)*2-1)) if r_>.7 else 4.7; L.append(np.stack([np.full(nb,h_)-(.03*(r_*4.6)**2),r_*star*np.cos(ab)*.92,r_*star*np.sin(ab)*1.08],1))
    L.append(L[0]+[-1.0,0,0]); L=[L[-1]]+L[:-1]; P=np.concatenate(L)@R.T+p0; V.append(P); F.append(np.array([[i*nb+j,i*nb+(j+1)%nb,(i+1)*nb+(j+1)%nb,(i+1)*nb+j] for i in range(len(L)-1) for j in range(nb)])+k); k+=len(P)
    V=np.concatenate(V); V=(V-[cx,0,cz])@rot3((0,1,0),-3).T+[cx-.3,0,cz+.8]; o=rigid(ch,sk,'brass_helmet',V,np.concatenate(F),BR); return [o]
def triclass(ch,sk):
    im=np.asarray(Image.open(rb.tex(ch['folder'],'body','color')).convert('RGB')).astype(float)/255; h,w=im.shape[:2]; c=sk.UV.mean(1); return im[np.clip(((1-c[:,1]%1)*h).astype(int),0,h-1),np.clip((c[:,0]%1*w).astype(int),0,w-1)]
def tri_piece(sk,k):
    import copy; p=copy.copy(sk); u=np.unique(sk.F[k]); m=-np.ones(len(sk.V),int); m[u]=np.arange(len(u)); p.V=sk.V[u].copy(); p.F=m[sk.F[k]]; p.UV=sk.UV[k]; p.W=sk.W[u]; p.mi=sk.mi[k]; p.N=normals(p.V,p.F); return p
def belt(ch,sk,src,z0,z1,mat,brass,push=.9,name='belt',buckle=True,xoff=.0):
    b=src.clip(np.minimum(src.V[:,2]-z0,z1-src.V[:,2])); b.push(push); b.smooth(2,.5); b.obj(name,mat,thick=.45)
    if not buckle: return b
    p,n=ray(b,[60,xoff,(z0+z1)/2],[-1,0,0]); R=frame_to(n); w=(z1-z0)/2+.9; V=[];F=[];k=0
    for sx,sy,r in ((w*1.15,w,.42),(w*.62,w*.52,.30)):
        q=[]; 
        for a in np.linspace(0,2*np.pi,64,endpoint=False): c,s_=math.cos(a),math.sin(a); q.append([.75,sx*np.sign(c)*abs(c)**.45,sy*np.sign(s_)*abs(s_)**.45])
        v,f,_=tube(np.array(q),r,10,closed=True); V.append(v); F.append(f+k); k+=len(v)
    q=[[.70,(w*1.1)*np.sign(math.cos(a))*abs(math.cos(a))**.45*t,(w*.95)*np.sign(math.sin(a))*abs(math.sin(a))**.45*t] for t in (.02,.5,1.0) for a in np.linspace(0,2*np.pi,48,endpoint=False)]; V.append(np.array(q)); F.append(np.array([[i*48+j,(i+1)*48+j,(i+1)*48+(j+1)%48,i*48+(j+1)%48] for i in range(2) for j in range(48)])+k); k+=len(q)
    V=np.concatenate(V)@R.T+p; skinned(name+'_buckle',V,np.concatenate(F),weights_from(sk,V,same=True),sk.g,ch['arm'],brass); return b
def big_islands(sk,k,n=60):
    """keeps only the large connected patches of a face selection"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    P=np.round(sk.V,3); _,inv=np.unique(P,axis=0,return_inverse=True); inv=inv.ravel(); F=inv[sk.F]; f=np.where(k)[0]; q=F[f]; e=np.concatenate([q[:,[0,1]],q[:,[1,2]]]+([q[:,[2,3]]] if q.shape[1]>3 else [])); m=inv.max()+1; c=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(m,m)),directed=False)[1]; l=c[q[:,0]]; u,cnt=np.unique(l,return_counts=True); r=np.zeros_like(k); r[f[np.isin(l,u[cnt>=n])]]=True; return r
def fireman(helmet='smoke',sweat=.3,soot=.45,name='Gardener_Male_01',tunic=(.050,.062,.115),kc=(.48,.05,.035),hero=True):
    ch=rb.load(name); f=ch['folder']; sk=split(ch); arm=ch['arm']; from pose import Rig,Face; ch['rig']=Rig(arm); ch['face']=Face(ch['head']) if ch['head'].data.shape_keys else None
    hp=GEN+name+f'_head_{int(soot*100)}.png'; 
    if not os.path.exists(hp): soot_head(f,hp,21,soot,strokes=[(.41,.36,.05,.02,-25,.8),(.60,.37,.045,.022,20,.8),(.46,.215,.06,.016,6,.8),(.55,.235,.035,.012,-10,.6),(.37,.30,.03,.05,10,.6),(.64,.31,.03,.05,-10,.6)])
    head_mat(ch,hp,sweat=sweat); nor=rb.tex(f,'body','normal'); colp=rb.tex(f,'body','color'); g=sk.g; P0={b.name.replace('Bip01 ',''):np.array(list(b.head_local)) for b in arm.data.bones}; ch['P0']=P0
    c=triclass(ch,sk); mx=c.max(1); r_,g_,b_=c.T; bd=sk.mi==0; yel=bd&(r_>.55)&(b_<.45); olv=bd&(g_>=r_*.98)&(mx>.28)&~yel; W=lambda *k: sk.w(*k)[sk.F].mean(1); olv=bd&((W('Hand','Finger')>.35)&(mx>.22)); leg=W('Thigh','Calf','Foot','Toe'); zc=sk.V[sk.F][:,:,2].mean(1); boot=bd&(yel|((leg>.5)&(zc<-46))); grey=bd&~yel&~olv&(np.abs(r_-b_)<.10)&(mx>.33)&(zc>44); rest=bd&~boot&~olv&~grey
    zz0=sk.V[:,2].min(); tr=rest&(zc<-2)&(leg>.35); ja=rest&~tr
    def NV(nm,tint,ref,**k): return shade_folds(with_folds(rcloth(nm,'poly_wool_herringbone',tint=tint,sat=0,val=1.3,scale=9,bump=.35,sheen=.10,rough=.90,**k),nor,1.1),colp,ref,.8)
    grey=big_islands(sk,grey); rest=bd&~boot&~olv&~grey; tr=rest&(zc<-2)&(leg>.35); ja=rest&~tr
    J=tri_piece(sk,ja); J.push(.15); J.obj('fm_tunic',NV('fm_wool',tunic,.036,dirt=.28,dirtcol=(.09,.075,.06)),thick=0)
    T=tri_piece(sk,tr); T.obj('fm_trousers',NV('fm_wool2',tuple(v*.62 for v in tunic),.030,dirt=.35,dirtcol=(.10,.085,.065)),thick=0)
    B=tri_piece(sk,boot); BL=with_folds(stick(leather('fm_boot',base=(.030,.024,.020),worn=(.17,.12,.085),rough=.36,scale=7,dust=.0,wear=.7)),nor,.8); B.obj('fm_boots',BL,thick=0)
    lg=sk.piece((sk.w('Thigh','Calf')>.55)&(sk.V[:,2]<-36)&(sk.V[:,2]>-60)); bz=lg.clip(np.minimum(lg.V[:,2]+52.5+.5*np.sin(np.arctan2(lg.V[:,1]-np.sign(lg.V[:,1])*10,lg.V[:,0])*2),-43.2-lg.V[:,2])); bz.smooth(3,.5,pin=False); bz.push(.55); bz.obj('fm_bootcuff',stick(leather('fm_bootcuff',base=(.045,.032,.024),worn=(.20,.14,.095),rough=.40,scale=7,wear=.7)),thick=.45)   # turned leather top: hides the seam between trousers and boots
    G=tri_piece(sk,olv); G.push(.08); G.obj('fm_gloves',with_folds(stick(leather('fm_glove',base=(.20,.095,.042),worn=(.42,.25,.13),rough=.55,scale=11,wear=1.0)),nor,.9),thick=0); ch['gloves']=G
    if grey.any(): grey=big_islands(sk,grey); rest=bd&~boot&~olv&~grey; tr=rest&(zc<-2)&(leg>.35); ja=rest&~tr
    if grey.any(): tri_piece(sk,grey).obj('fm_shirt',rcloth('fm_shirt','rough_linen',tint=(.8,.72,.6),sat=0,scale=7),thick=0)
    BR=metal('fm_brass',(.83,.56,.20),.18,.3,40,bump=.1); LT=stick(leather('fm_belt',base=(.060,.028,.015),worn=(.16,.085,.045),rough=.34,scale=8,wear=.45)); ML=stick(leather('sh_mantle',base=(.125,.052,.023),worn=(.23,.115,.055),rough=.42,scale=5,wear=.45,bump=.6))
    J2=tri_piece(sk,ja); J2.push(.15)
    pts=[];nn=[]
    for z in np.linspace(14.5,45,5):
        for y in (-5.6,5.6):
            p,n=ray(J2,[60,y*(1+.12*(z-14.5)/30),z],[-1,0,0]); 
            if p is not None: pts.append(p+n*.05); nn.append(n)
    if hero or True: buttons(ch,sk,pts,nn,1.12,BR,'fm_btn',thick=.78,dome=True)
    E=[]; 
    for z in np.linspace(3,50,60): p,n=ray(J2,[60,-2.3-.02*z,z],[-1,0,0]); E.append(p+n*.12) if p is not None else None
    v,f_,_=tube(np.array(E),.20,8); skinned('fm_edge',v,f_,weights_from(sk,v,4),g,arm,bpy.data.materials['fm_wool'])
    belt(ch,sk,J2,6.0,12.0,LT,BR,.95,'fm_belt')
    # crossing shoulder strap with rivets
    for sd in 'LR':   # turned-back cuffs, sized to the sleeve they cover
        a,b=ch['P0'][sd+' Forearm'],ch['P0'][sd+' Hand']; d=(b-a)/np.linalg.norm(b-a); FR=frame_to(d,(0,0,1)); q=(sk.V-b)@FR; k=(sk.w(sd+' Forearm',sd+' Hand')>.6)&(q[:,0]>-13)&(q[:,0]<1.5)&(np.hypot(q[:,1],q[:,2])<11); q=q[k]; n=56; th=np.linspace(0,2*np.pi,n,endpoint=False); ta=np.arctan2(q[:,2],q[:,1]); ra=np.hypot(q[:,1],q[:,2])
        def rad(z,wz=2.2): return np.array([np.max(np.where((np.abs(q[:,0]-z)<wz)&(np.abs((ta-x+np.pi)%(2*np.pi)-np.pi)<.42),ra,0)) for x in th])
        R0={z:rad(z) for z in (-10,-7,-4,-1.5)}; 
        for z in R0: v=R0[z]; v[v<1]=np.median(v[v>1]) if (v>1).any() else 4.5; R0[z]=np.real(np.fft.ifft(np.fft.fft(v)*(np.abs(np.fft.fftfreq(n)*n)<4)))
        def ri(z): zs=sorted(R0); return np.array([np.interp(z,zs,[R0[x][j] for x in zs]) for j in range(n)])
        C=[]
        for z,e in ((-9.5,-.1),(-9.7,.55),(-9.3,.95),(-6,.80),(-3,.85),(1.0,1.00),(1.7,.92),(1.9,.6),(1.5,.15),(-.5,-.9)): m_=ri(z)+e; C.append(np.stack([0*th+z,np.cos(th)*m_,np.sin(th)*m_],1))
        V=np.concatenate(C)@FR.T+b; F=np.array([[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(len(C)-1) for j in range(n)]); rigid(ch,sk,'fm_cuff'+sd,V,F,rcloth('fm_cuff','poly_wool_herringbone',tint=tuple(v*.8 for v in tunic),sat=0,val=1.3,scale=9,bump=.4,sheen=.1,rough=.9),bone=f'Bip01 {sd} Forearm')
    if False: kerchief(ch,sk,(-.6,0,60.4),7.3,6.9,rcloth('fm_kerchief_'+name,'cotton_jersey',tint=kc,scale=7,sat=.2,dirt=.35,bump=.5,sheen=.3),r=1.9,drop=5.2,tails=((-1,5.5,1.2),(1,5.0,1.6)),name='fm_kerchief')
    # axe in a loop on the left hip
    ax=[o for o in inst('wooden_axe_03')]; lo,hi=bbox(ax); H=hi.z-lo.z; ref=link(bpy.data.objects.new('axe',None)); ref.parent=arm; ref.parent_type='BONE'; ref.parent_bone='Bip01 Pelvis'; bn=arm.data.bones['Bip01 Pelvis']; BM=bn.matrix_local@Matrix.Translation((0,bn.length,0)); s_=62/H; W_=Matrix.Translation((-9.5,19.2,-45))@Matrix.Rotation(math.radians(9),4,'Y')@Matrix.Rotation(math.radians(-5),4,'X')@Matrix.Rotation(math.radians(180),4,'Z')@Matrix.Scale(s_,4)@Matrix.Translation((-(lo.x+hi.x)/2,-(lo.y+hi.y)/2,-lo.z)); ref.matrix_basis=BM.inverted()@W_
    for o in ax: o.parent=ref; o.matrix_parent_inverse=Matrix(); o.matrix_basis=Matrix()
    ch['axe']=ref; ch['sk']=sk; ch['smoke']=[]; ch['brass']=[]
    if helmet in ('smoke','both'):
        ch['smoke']=smoke_helmet(ch,sk); q=J.V; neckd=np.sqrt(((q[:,0]+1.8)/1.05)**2+(q[:,1])**2); mt=J.clip(np.minimum(q[:,2]-(46.5-4.5*ss(2,12,q[:,0])+.25*np.sin(np.arctan2(q[:,1],q[:,0])*7)),19.5-np.abs(q[:,1]))); mt=mt.split4(); mt.smooth(4,.5); mt.hull(J2,1.25); mt.rim(); ch['mantle_src']=(mt,J2); ch['smoke'].append(mt.obj('sh_mantle',ML,thick=.4))
    if helmet in ('brass','both'):
        ch['brass']=brass_helmet(ch,sk)
        for o in ch['brass']:   # pushed back a little so the eyes catch the light
            n=len(o.data.vertices); V=np.empty(n*3,np.float32); o.data.vertices.foreach_get('co',V); V=V.reshape(-1,3); k=1 if np.abs(V).max()>5 else .01; c=np.array([-2.,0,80.])*k; a=math.radians(13); d=V-c; V=np.stack([d[:,0]*math.cos(a)-d[:,2]*math.sin(a),d[:,1],d[:,0]*math.sin(a)+d[:,2]*math.cos(a)],1)+c+np.array([-1.2,0,1.6])*k; o.data.vertices.foreach_set('co',V.astype(np.float32).ravel()); o.data.update()
    return ch
def fireman_smoke(): return fireman('smoke')
def fireman_brass(): return fireman('brass')

# ---------------------------------------------------------------- townspeople
def headfit(ch):
    o=ch['head']; V=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',V); V=V.reshape(-1,3); M=np.array(ch['arm'].matrix_world.inverted()@o.matrix_world); V=V@M[:3,:3].T+M[:3,3]; zt=np.percentile(V[:,2],99.7); r=V[(V[:,2]>zt-7.5)&(V[:,2]<zt-5.0)]; x0,x1=np.percentile(r[:,0],[.5,99.5]); y=np.percentile(np.abs(r[:,1]),99.5); return dict(top=zt,c=(x0+x1)/2,rx=(x1-x0)/2,ry=y,z=zt-6.2)
def silk(name,col,rough=.30): 
    m,t=newmat(name); b=t.b; b.inputs['Base Color'].default_value=col+(1,); b.inputs['Roughness'].default_value=rough; b.inputs['Sheen Weight'].default_value=.8; b.inputs['Sheen Roughness'].default_value=.4; a=t.add('ShaderNodeAttribute',attribute_name='rest').outputs['Vector']; n=t.add('ShaderNodeTexNoise',inp={'Vector':a,'Scale':3,'Detail':4}).outputs[0]; t.link(t.add('ShaderNodeMapRange',inp={0:n,3:rough*.8,4:rough*1.5}).outputs[0],b.inputs['Roughness']); return m
def hatlathe(ch,sk,prof,mat,name,curl=0,sq=1.0,tilt=4,dz=0,ribbon=None):
    """prof: list of (extra radius, height); brim points get the side curl"""
    h=headfit(ch); n=72; th=np.linspace(0,2*np.pi,n,endpoint=False); C=[]
    for e,z in prof: C.append(np.stack([(h['rx']+e)*np.cos(th),(h['ry']+e*sq)*np.sin(th),z+curl*max(0,e-.8)*np.abs(np.sin(th))**2.2*.22-max(0,e-.8)*.10*np.maximum(0,np.cos(th))**2],1))
    V=np.concatenate(C); F=np.array([[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(len(prof)-1) for j in range(n)]); T=lambda v:v@rot3((0,1,0),-tilt).T+np.array([h['c'],0,h['z']+dz]); o=rigid(ch,sk,name,T(V),F,mat)
    if ribbon:
        m2,z0,z1,e=ribbon; C=[np.stack([(h['rx']+e+d)*np.cos(th),(h['ry']+e+d)*np.sin(th),0*th+z],1) for d,z in ((0,z0),(.22,z0+.1),(.22,z1-.1),(0,z1))]; V=np.concatenate(C); F=np.array([[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(3) for j in range(n)]); rigid(ch,sk,name+'_rib',T(V),F,m2)
    return o
def tophat(ch,sk,col=(.018,.018,.021),dz=0): return hatlathe(ch,sk,[(.1,1.0),(.25,-.4),(1.2,-.5),(3.0,-.35),(4.3,.05),(4.75,.45),(4.65,.75),(4.2,.45),(3.0,.05),(1.2,-.05),(.55,.15),(.42,1.0),(.20,4),(.05,8),(.25,12),(.75,15.2),(.70,15.7),(.2,15.95),(-3,15.9),(-6.0,15.85),(-7.2,15.85)],silk('tophat',col),'tophat',curl=2.6,tilt=5,dz=dz,ribbon=(silk('hatband',(.03,.03,.035),.5),.2,3.4,.42))
def bowler(ch,sk,col=(.045,.032,.024),dz=0): return hatlathe(ch,sk,[(.1,1.0),(.2,-.3),(1.2,-.4),(2.8,-.15),(3.7,.35),(3.85,.8),(3.5,.8),(2.6,.25),(1.0,.02),(.5,.2),(.45,1.4),(.40,3.6),(.10,6.2),(-.8,8.5),(-2.4,10.2),(-4.6,11.2),(-6.8,11.6),(-7.4,11.62)],rcloth('felt%d'%int(col[0]*999),'velour_velvet',tint=tuple(c*4 for c in col),sat=.2,scale=5,sheen=.4,dirt=.2),'bowler',curl=3.2,tilt=5,dz=dz,ribbon=(silk('hatband2',(.02,.018,.018),.5),.25,2.6,.47))
def straw(ch,sk,rib=(.42,.05,.05),dz=.4,wide=6.2): return hatlathe(ch,sk,[(.2,.8),(.3,-.2),(1.4,-.45),(wide*.6,-.9),(wide,-1.5),(wide+.1,-1.3),(wide*.6,-.6),(1.3,-.05),(.75,.2),(.7,2),(.55,4.6),(.1,6.0),(-1.2,6.6),(-4,6.8),(-7.2,6.85)],rcloth('straw','hessian_230',tint=(1.15,.86,.42),scale=4,sat=.7,val=1.5,bump=1.0,sheen=.1),'straw',curl=-1.0,tilt=6,dz=dz,ribbon=(silk('strawrib%d'%int(rib[0]*99),rib,.5),.3,2.6,.72))
def cap(ch,sk,tint=(.50,.40,.30),seed=3,dz=.2,sc=1.0): h=headfit(ch); k=h['rx']/9.3*sc; return flatcap(ch,sk,(h['c']-.1,0,h['z']+dz),rcloth('cap%d'%int(sum(tint)*999),'poly_wool_herringbone',tint=tint,scale=3.4,sat=.5,val=1.15,dirt=.3,bump=1.0,sheen=.4),tilt=2,band=(h['rx']+.55,h['ry']+.55),puff=((h['rx']+2.4),(h['ry']+2.9)),h=6.4*k,drop=1.6,back=.6,peak=4.8*k,seed=seed)
def skirt(ch,sk,mat,zt=8,zh=None,flare=1.0,pleat=16,seed=0,apron=None,name='skirt',span=None,push=0):
    g=sk.g; V=sk.V; gz=V[:,2].min(); zh=gz+4.5 if zh is None else zh; n=160; m=44; th=np.linspace(0,2*np.pi,n,endpoint=False); k=(V[:,2]>zt-2.5)&(V[:,2]<zt+2.5)&(sk.w('Forearm','Hand','Finger','UpperArm')<.3); q=V[k]; cx=(q[:,0].max()+q[:,0].min())/2; rx,ry=(q[:,0].max()-q[:,0].min())/2+.6,np.abs(q[:,1]).max()+.6; hp=(V[:,2]>zt-22)&(V[:,2]<zt-12)&(sk.w('Forearm','Hand','Finger','UpperArm')<.3); q=V[hp]; hx0,hx1,hy=q[:,0].min(),q[:,0].max(),np.abs(q[:,1]).max(); r=np.random.default_rng(seed); ph=r.uniform(0,6.3,6); C=[]
    for i in range(m):
        t=i/(m-1); z=zt+(zh-zt)*t; h=(zt-z); b=np.clip(h/16,0,1); b=np.sin(b*np.pi/2); ex=max(0,h-14)/(zt-zh-14); A=(rx*(1-b)+((hx1-hx0)/2+1.6+push)*b)+ex*13*flare; B=(ry*(1-b)+(hy+1.4)*b)+ex*11*flare; c0=cx*(1-b)+(hx0+hx1)/2*b-ex*2.0; am=(.25+2.3*np.clip(h/60,0,1)**.8); f=am*(.55*np.cos(pleat*th+ph[0]+.6*np.sin(2*th+ph[1]))+.30*np.cos((pleat//2+1)*th+ph[2]+t*1.4)+.15*np.cos(29*th+ph[3])); bk=np.maximum(0,-np.cos(th))**2*np.clip(h/18,0,1)*3.2; C.append(np.stack([c0+(A+f+bk)*np.cos(th),(B+f)*np.sin(th),0*th+z-(0 if i<m-1 else .5)+.4*np.sin(5*th+ph[4])*t],1))
    V_=np.concatenate(C); F=np.array([[i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n] for i in range(m-1) for j in range(n)]); W=np.zeros((len(V_),len(g))); L=lambda nm:g.index('Bip01 '+nm); s_=ss(-8,8,V_[:,1]); h=zt-V_[:,2]; pel=1-ss(3,26,h)*.80; kz=-V[:,2].min(); calf=ss(kz*.42,kz*.72,zt*0-V_[:,2]); W[:,L('Pelvis')]=pel; 
    for sd,wt in (('L',s_),('R',1-s_)): W[:,L(sd+' Thigh')]=(1-pel)*wt*(1-calf*.75); W[:,L(sd+' Calf')]=(1-pel)*wt*calf*.75
    if span: a_=np.abs((th[F%n]+np.pi)%(2*np.pi)-np.pi).max(1); F=F[a_<span]
    o=skinned(name,V_,F,W,g,ch['arm'],mat); 
    if span: mm=o.modifiers.new('t','SOLIDIFY'); mm.thickness=.3; order(o)
    if apron:
        a=np.abs((th+np.pi)%(2*np.pi)-np.pi); jj=[j for j in range(n) if a[j]<.95]; jj=sorted(jj,key=lambda j:((th[j]+np.pi)%(2*np.pi)-np.pi)); M_=int(m*.80); P=[];
        for i in range(M_):
            for j in jj: v=V_[i*n+j]; d=v-np.array([cx,0,v[2]]); d/=np.linalg.norm(d); P.append(v+d*.55)
        P=np.array(P); w=len(jj); F2=np.array([[i*w+j,(i+1)*w+j,(i+1)*w+j+1,i*w+j+1] for i in range(M_-1) for j in range(w-1)]); ix=[i*n+j for i in range(M_) for j in jj]; ap=skinned(name+'_apron',P,F2,W[ix],g,ch['arm'],apron); mm=ap.modifiers.new('t','SOLIDIFY'); mm.thickness=.25; order(ap)
        b=np.array([V_[1*n+j]+(V_[1*n+j]-[cx,0,V_[1*n+j][2]])/np.linalg.norm(V_[1*n+j]-[cx,0,V_[1*n+j][2]])*.75 for j in range(n)]); v,f,_=tube(b,.9,8,closed=True); v[:,2]=b.mean(0)[2]+(v[:,2]-b.mean(0)[2])*1.6; skinned(name+'_tie',v,f,np.repeat(W[[n+j for j in range(n)]],8,0),g,ch['arm'],apron)
    return o
def shawl(ch,sk,mat,low=26,push=1.6,name='shawl',open_=.16):
    V=sk.V; hz=np.zeros(len(V),bool); hz[np.unique(sk.F[sk.mi==1])]=True; top=ch['P0']['Neck'][2]; p=sk.piece(~hz&(V[:,2]>low-12)&(sk.w('Forearm','Hand','Finger')<.4)&(np.abs(V[:,1])<ch['P0']['L Forearm'][1]-1)); q=p.V; fr=np.maximum(0,q[:,0]-0)/12; f=np.minimum(q[:,2]-(low+7*np.abs(np.sin(np.arctan2(q[:,0],q[:,1])))*0+9*np.clip(1-np.abs(q[:,1])/26,0,1)*-1+4),np.where(q[:,0]>2,np.abs(q[:,1])-(q[:,2]-low-4)*open_+3.2,9)); p=p.clip(f); p.smooth(5,.5); p.push(push+.5*vnoise(p.V+60,5,9)); p.smooth(2,.4); return p.obj(name,mat,thick=.5)
def recol(ch,sk,name,up=(1,1,(1,1,1)),lo=(1,1,(1,1,1)),zs=0,bump=1.0,keephand=True):
    """the actor's own photographed clothes in the colours of 1878"""
    f=ch['folder']; m,t=newmat(name); b=t.b; c=t.add('ShaderNodeTexImage',image=img(rb.tex(f,'body','color'),'sRGB')).outputs[0]; z=t.add('ShaderNodeAttribute',attribute_name='lo').outputs['Fac']; hd=t.add('ShaderNodeAttribute',attribute_name='hd').outputs['Fac']; q=[]
    for s_,v,tint in (up,lo): h=t.add('ShaderNodeHueSaturation',inp={'Saturation':s_,'Value':v,'Color':c}).outputs[0]; q.append(t.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',inp={0:1,6:h,7:tint+(1,)}).outputs[2])
    k=t.add('ShaderNodeMix',data_type='RGBA',inp={0:z,6:q[0],7:q[1]}).outputs[2]; k=t.add('ShaderNodeMix',data_type='RGBA',inp={0:hd,6:k,7:c}).outputs[2]; t.link(k,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.85; b.inputs['Specular IOR Level'].default_value=.25; b.inputs['Sheen Weight'].default_value=.15; n=rb.tex(f,'body','normal')
    if n: t.link(t.add('ShaderNodeNormalMap',inp={'Color':t.add('ShaderNodeTexImage',image=img(n,'Non-Color')).outputs[0],'Strength':bump}).outputs[0],b.inputs['Normal'])
    return m
CAST={
 'baker':dict(n='Business_Male_07',up=(.6,1.0,(1.0,.95,.86)),lo=(.15,.55,(1.0,.80,.62)),hat='cap',ht=(.95,.88,.74),apron=True,soot=.0),
 'smith':dict(n='Business_Male_04',up=(.8,1.0,(1.05,.92,.78)),lo=(.4,1.0,(1.0,.85,.7)),hat='cap',ht=(.34,.36,.40)),
 'docker':dict(n='Delivery_Male_01',up=(.42,.80,(1.0,.80,.58)),lo=(.18,.62,(1.0,.82,.64)),hat=None),
 'clerk':dict(n='Male_Adult_07',up=(.6,.9,(1.0,.92,.82)),lo=(.12,.60,(.85,.80,.78)),hat='bowler',ht=(.040,.036,.034)),
 'mayor':dict(n='Male_Adult_03',up=(.75,.80,(1.0,.93,.86)),lo=(.5,1.0,(1,1,1)),hat='top',chain=True),
 'lady':dict(n='Female_Adult_09',up=(.75,.95,(1.0,.92,.84)),lo=(1,1,(1,1,1)),hat='straw',ht=(.40,.05,.06),skirt=(.36,.085,.085),shawl=None),
 'maid':dict(n='Female_Adult_15',up=(.45,1.0,(1.0,.93,.84)),lo=(1,1,(1,1,1)),hat=None,skirt=(.16,.18,.26),apron=True),
 'widow':dict(n='Business_Female_03',up=(.8,1.0,(.80,.92,.85)),lo=(1,1,(1,1,1)),hat='straw',ht=(.06,.12,.20),skirt=(.17,.20,.14),shawl=(.70,.60,.42)),
 'granny':dict(n='Female_Adult_06',up=(.45,.72,(1.0,.80,.62)),lo=(.4,.6,(1,.85,.7)),hat=None),
 'girl':dict(n='Female_Child_02',up=(.55,.95,(1.0,.92,.75)),lo=(.5,.8,(1,.9,.75)),hat=None),
}
def person(kind,facial=True,lv=0,name=None):
    C=CAST[kind]; ch=rb.load(C['n'],facial=facial); sk=split(ch,sub=0 if lv==0 else 1); arm=ch['arm']; from pose import Rig,Face; ch['rig']=Rig(arm); ch['face']=Face(ch['head']) if ch['head'].data.shape_keys else None; ch['P0']={b.name.replace('Bip01 ',''):np.array(list(b.head_local)) for b in arm.data.bones}; g=sk.g; nm='pp_'+kind
    head_mat(ch,None,sweat=0,name=nm); hd=ss(.5,.8,sk.w('Hand','Finger')); lo=(1-ss(-3,-1,sk.V[:,2]))*(sk.w('Forearm','Hand','Finger')<.5); bodyk=sk.mi==0
    if C.get('skirt'): bodyk&=~((sk.V[sk.F][:,:,2]<4).all(1)&(sk.w('Forearm','Hand','Finger','UpperArm')[sk.F].max(1)<.5)&(sk.V[sk.F][:,:,2]>sk.V[:,2].min()+14).all(1))
    B=sk.piece(bodyk,faces=True); u=np.unique(sk.F[bodyk]); o=B.obj(nm+'_body',recol(ch,sk,nm+'_body',C['up'],C['lo']),thick=0)
    for a,v in (('hd',hd),('lo',lo)): q=o.data.attributes.new(a,'FLOAT','POINT'); q.data.foreach_set('value',v[u].astype(np.float32))
    if C.get('skirt'): skirt(ch,sk,rcloth(nm+'_skirt','cotton_jersey',tint=C['skirt'],sat=.2,val=1.0,scale=6,dirt=.25,bump=.4,sheen=.3),apron=rcloth('apron','rough_linen',tint=(1.0,.93,.80),sat=0,val=1.25,scale=6,dirt=.3,bump=.4) if C.get('apron') else None,seed=len(kind))
    elif C.get('apron'): skirt(ch,sk,rcloth('apron','rough_linen',tint=(1.0,.93,.80),sat=0,val=1.25,scale=6,dirt=.3,bump=.4),zt=14,zh=-44,flare=.36,pleat=7,name='apron_m',span=1.35,push=2.0)
    if C.get('shawl'): shawl(ch,sk,rcloth(nm+'_shawl','hessian_230',tint=C['shawl'],scale=5,sat=.3,val=1.2,dirt=.2,bump=.9,sheen=.5))
    h=C.get('hat'); ch['hat']=None; old_=set(o.name for o in bpy.data.objects)
    if h=='cap': ch['hat']=cap(ch,sk,C['ht'],seed=len(kind))
    if h=='bowler': ch['hat']=bowler(ch,sk,C['ht'])
    if h=='top': ch['hat']=tophat(ch,sk)
    if h=='straw': ch['hat']=straw(ch,sk,C['ht'])
    ch['hat']=[o for o in bpy.data.objects if o.name not in old_ and o.type=='MESH']
    if C.get('chain'):
        G=metal('mayor_gold',(.92,.64,.20),.2,.3,30); P=[]; z0=ch['P0']['Neck'][2]-6
        for a in np.linspace(-1,1,33): p,n=ray(sk,[60,a*11.5,z0-20*(1-abs(a)**1.7)],[-1,0,0]); P.append(p+n*.8 if p is not None else P[-1])
        P=np.array(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); V=[];F=[];k=0
        for i in range(33):
            q=catmull(np.array([P[i]+T[i]*1.0*math.cos(b)+np.cross(T[i],[1,0,0])*.62*math.sin(b)+np.array([.25 if i%2 else 0,0,0]) for b in np.linspace(0,2*np.pi,7)[:-1]]),4,closed=True); v,f,_=tube(q,.20,6,closed=True); V.append(v);F.append(f+k);k+=len(v)
        skinned('chain',np.concatenate(V),np.concatenate(F),weights_from(sk,np.concatenate(V),4),g,arm,G); p=P[16]+np.array([.4,0,-3.2]); v,f=lathe([(-.3,.01),(-.3,2.5),(.2,2.6),(.5,2.4),(.5,1.8),(.8,1.5),(1.0,.01)],40); skinned('pendant',v+p,f,weights_from(sk,v+p,same=True),g,arm,G)
        # red sash across the chest
        S_=[]; 
        for a in np.linspace(0,1,40):
            y=15.5-27*a; z=ch['P0']['Neck'][2]-3-45*a; r=[]
            for w in np.linspace(-1,1,7): p,n=ray(sk,[60,y+w*3.9,z-w*2.4],[-1,0,0]); r.append(p+n*.45 if p is not None else (r[-1] if r else S_[-1][len(r)]))
            S_.append(r)
        V=np.array(S_).reshape(-1,3); F=np.array([[i*7+j,i*7+j+1,(i+1)*7+j+1,(i+1)*7+j] for i in range(39) for j in range(6)]); o=skinned('sash',V,F,weights_from(sk,V,4),g,arm,silk('sash',(.50,.02,.025),.42)); mm=o.modifiers.new('t','SOLIDIFY'); mm.thickness=.2; order(o)
    ch['sk']=sk; return ch
