# hair.py: real strands of hair instead of the flat hair cards. strands(ch) grows them where the hair is painted on the head
import bpy,math,numpy as np
from mathutils import Matrix
from core import newmat
def _ss(a,b,x): u=np.clip((x-a)/(b-a),0,1); return u*u*(3-2*u)
def _nz(v): return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
def head_rest(o):
    me=o.data.copy(); q=bpy.data.objects.new('tmp_hd',me); bpy.context.scene.collection.objects.link(q)
    if me.shape_keys: q.shape_key_clear()
    m=q.modifiers.new('s','SUBSURF'); m.levels=1; m.render_levels=1; m.uv_smooth='PRESERVE_BOUNDARIES'; m.boundary_smooth='PRESERVE_CORNERS'; m.use_limit_surface=False
    bpy.context.view_layer.update(); ev=q.evaluated_get(bpy.context.evaluated_depsgraph_get()); e=ev.to_mesh(); e.calc_loop_triangles(); n=len(e.vertices); nt=len(e.loop_triangles)
    V=np.zeros(n*3); e.vertices.foreach_get('co',V); N=np.zeros(n*3); e.vertices.foreach_get('normal',N); T=np.zeros(nt*3,int); e.loop_triangles.foreach_get('vertices',T); L=np.zeros(nt*3,int); e.loop_triangles.foreach_get('loops',L); MI=np.zeros(nt,int); e.loop_triangles.foreach_get('material_index',MI); U=np.zeros(len(e.loops)*2); e.uv_layers[0].data.foreach_get('uv',U)
    V=V.reshape(-1,3);N=N.reshape(-1,3);T=T.reshape(-1,3);U=U.reshape(-1,2)[L.reshape(-1,3)]; ev.to_mesh_clear(); bpy.data.objects.remove(q,do_unlink=True); return V,N,T,U,MI
def blur(a,k):
    for ax in(0,1):
        c=np.cumsum(np.pad(a,[(k+1,k) if i==ax else (0,0) for i in(0,1)],mode='edge'),ax); a=(np.take(c,np.arange(2*k+1,c.shape[ax]),ax)-np.take(c,np.arange(0,c.shape[ax]-2*k-1),ax))/(2*k+1)
    return a
def strands(ch,n=17000,seed=4,name='fm_hair',lum=72,K=7):
    o=ch['mesh']; arm=ch['arm']; mats=[m.name if m else '' for m in o.data.materials]; fi=[i for i,s in enumerate(mats) if s.endswith('_face')][0]; oi=[i for i,s in enumerate(mats) if s.endswith('_op')][0]
    V,N,T,U,MI=head_rest(o); k=MI==fi; T=T[k];U=U[k]; im=[x.image for x in o.data.materials[fi].node_tree.nodes if x.type=='TEX_IMAGE' and x.image and '_head_' in x.image.name and 'normal' not in x.image.name and 'specular' not in x.image.name][0]; w,h=im.size; px=np.zeros(w*h*4,np.float32); im.pixels.foreach_get(px); px=px.reshape(h,w,4)[...,:3]; Lm=blur((px@np.array([.3,.59,.11],np.float32)).astype(np.float64),7)*255
    rng=np.random.default_rng(seed); P=V[T]; A=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1)/2; A=A*(P[...,2].mean(1)>160); M=n*7; i=rng.choice(len(T),M,p=A/A.sum()); a,b=rng.random((2,M)); s=a+b>1; a[s]=1-a[s]; b[s]=1-b[s]; W=np.stack([1-a-b,a,b],1)[...,None]; p=(P[i]*W).sum(1); nn=_nz((N[T[i]]*W).sum(1)); uv=(U[i]*W).sum(1); X=np.clip((uv[:,0]*w).astype(int),0,w-1); Y=np.clip((uv[:,1]*h).astype(int),0,h-1); L=Lm[Y,X]; c=px[Y,X]
    ok=(L<lum)&~((p[:,1]<-5.6)&(p[:,2]<175.4))&~((p[:,1]<-1.0)&(p[:,2]<168.5))&(p[:,2]>161)&(nn[:,2]>-.55); q=np.where(ok)[0][:n]; p,nn,c,L=p[q],nn[q],c[q],L[q]; m=len(p)
    top=_ss(173.6,177.6,p[:,2]); fr=_ss(-7.0,-10.2,p[:,1])*top; lo=_ss(168,163,p[:,2])
    # comb: the top goes back and a little to one side, the sides back and down, the neck down
    G=np.stack([(.30+.10*np.sin(p[:,1]*.8))*top+.05,1.0*top+(1-top)*(.62-.45*lo),-.10*top-(1-top)*(.80+.5*lo)],1); G=G+rng.normal(0,.13,G.shape)+.10*np.sin(p[:,[1,2,0]]*np.array([.9,1.1,.8])+np.array([0,2,4])); t=_nz(G-nn*(G*nn).sum(1,keepdims=True))
    Ln=(.55+1.75*top+.35*fr)*rng.uniform(.72,1.12,m)*(1-.35*_ss(50,lum,L)); lift=(.20+.36*top+.22*fr)*rng.uniform(.75,1.25,m)
    u=np.linspace(0,1,K)[:,None,None]; C=p[None]-nn[None]*.06+Ln[None,:,None]*(nn[None]*(lift[None,:,None]*(u*1.5-.85*u**2))+t[None]*(.35*u+.62*u**1.6))      # K,m,3
    # locks: tips lean towards their neighbours
    cc=p[rng.choice(m,m//26,replace=False)]; best=np.zeros(m,int)
    for j in range(0,m,2000): best[j:j+2000]=np.argmin(((p[j:j+2000,None]-cc[None])**2).sum(-1),1)
    mean=np.zeros((len(cc),K,3)); cnt=np.bincount(best,minlength=len(cc))[:,None,None]; np.add.at(mean,best,C.transpose(1,0,2)); mean/=np.maximum(cnt,1); g=(.50*top+.20)[None,:,None]*u**1.3; C=C*(1-g)+mean[best].transpose(1,0,2)*g
    # follow the skull: no strand goes under the skin
    d=((C-p[None])*nn[None]).sum(-1); C=C+nn[None]*np.maximum(.02+.05*u[...,0]-d,0)[...,None]*(u>0)
    cu=bpy.data.hair_curves.new(name); cu.add_curves([K]*m); cu.attributes['position'].data.foreach_set('vector',C.transpose(1,0,2).reshape(-1).astype(np.float32)); r=np.repeat(rng.uniform(.75,1.15,m)[:,None],K,1)*np.interp(np.linspace(0,1,K),[0,.5,1],[.024,.021,.007])[None]; ra=cu.attributes.get('radius') or cu.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',r.reshape(-1).astype(np.float32))
    lin=np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4); base=np.array([.030,.0195,.0125]); col=lin*.35+base*.75; col=col*rng.uniform(.65,1.45,m)[:,None]; grey=rng.random(m)<(.05+.42*(1-top)*_ss(-1.5,-6,p[:,1])+.16*(1-top)); col[grey]=np.array([.24,.215,.19])*rng.uniform(.5,1.1,grey.sum())[:,None]; tc=cu.attributes.new('tint','FLOAT_COLOR','CURVE'); tc.data.foreach_set('color',np.concatenate([col,np.ones((m,1))],1).reshape(-1).astype(np.float32))
    mt,t_=newmat(name); at=t_.add('ShaderNodeAttribute',attribute_name='tint'); t_.link(at.outputs[0],t_.b.inputs['Base Color']); t_.b.inputs['Roughness'].default_value=.46; t_.b.inputs['Specular IOR Level'].default_value=.42; cu.materials.append(mt)
    ob=bpy.data.objects.new(name,cu); bpy.context.scene.collection.objects.link(ob); bn=arm.data.bones['Bip01 Head']; ob.parent=arm; ob.parent_type='BONE'; ob.parent_bone=bn.name; R=arm.matrix_world.inverted()@o.matrix_world; ob.matrix_parent_inverse=(bn.matrix_local@Matrix.Translation((0,bn.length,0))).inverted()@R
    # the flat cards go
    import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index==oi],context='FACES_ONLY'); bm.to_mesh(o.data); bm.free(); o.data.update(); ch['hair']=ob; print('info hair',m,'strands',len(cc),'locks'); return ob
