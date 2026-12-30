# clothes: cuts garments out of the body surface, lets them stand off the body, gives them thickness and the same movement as the body
from kit import *
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
class Skin:
    '''body surface as arrays: V (armature cm), N, tris, UV per corner, weights'''
    def __init__(s,o,arm,level=2):
        dup=o.copy(); dup.data=o.data.copy(); link(dup); dup.shape_key_clear() if dup.data.shape_keys else None
        for m in list(dup.modifiers): dup.modifiers.remove(m)
        import rb; rb.quads(dup)
        if level: m=dup.modifiers.new('s','SUBSURF'); m.levels=level; m.render_levels=level; m.uv_smooth='PRESERVE_BOUNDARIES'
        dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(dup.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg)
        M=arm.matrix_world.inverted()@dup.matrix_world; me.transform(M); me.calc_loop_triangles(); n=len(me.vertices)
        s.V=np.empty(n*3); me.vertices.foreach_get('co',s.V); s.V=s.V.reshape(-1,3); T=len(me.loop_triangles); s.F=np.empty(T*3,int); me.loop_triangles.foreach_get('vertices',s.F); s.F=s.F.reshape(-1,3)
        L=np.empty(T*3,int); me.loop_triangles.foreach_get('loops',L); uv=np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',uv); s.UV=uv.reshape(-1,2)[L].reshape(-1,3,2)
        s.mi=np.empty(T,int); me.loop_triangles.foreach_get('material_index',s.mi); s.g=[g.name for g in dup.vertex_groups]; s.W=np.zeros((n,len(s.g)),np.float32)
        for i,v in enumerate(me.vertices):
            for g in v.groups: s.W[i,g.group]=g.weight
        s.W/=s.W.sum(1,keepdims=True)+1e-9; s.N=normals(s.V,s.F); bpy.data.objects.remove(dup); bpy.data.meshes.remove(me); s.arm=arm
    def w(s,*keys): return sum(s.W[:,i] for i,g in enumerate(s.g) if any(k in g for k in keys))
    def piece(s,keep,faces=False): 
        '''copy with only the triangles whose vertices all satisfy keep'''
        import copy; p=copy.copy(s); k=keep if faces else keep[s.F].all(1); u=np.unique(s.F[k]); m=-np.ones(len(s.V),int); m[u]=np.arange(len(u)); p.V=s.V[u].copy(); p.F=m[s.F[k]]; p.UV=s.UV[k]; p.W=s.W[u]; p.mi=s.mi[k]; p.N=normals(p.V,p.F); return p
    def clip(s,f):
        '''cut along f=0, keep f>0 (exact smooth edges)'''
        F=s.F; a=f[F]>0; c=a.sum(1); V=[s.V]; W=[s.W]; n=len(s.V); outF=[F[c==3]]; outU=[s.UV[c==3]]; outM=[s.mi[c==3]]
        ed={}; nv=[]; nw=[]
        def mid(i,j):
            k=(min(i,j),max(i,j))
            if k not in ed: t=f[k[0]]/(f[k[0]]-f[k[1]]); ed[k]=(n+len(nv),t); nv.append(s.V[k[0]]*(1-t)+s.V[k[1]]*t); nw.append(s.W[k[0]]*(1-t)+s.W[k[1]]*t)
            return ed[k]
        nf=[];nu=[];nm=[]
        for q in np.where((c>0)&(c<3))[0]:
            tri=F[q]; uv=s.UV[q]; ins=a[q]; k=int(np.argmax(ins)) if c[q]==1 else int(np.argmin(ins)); i0,i1,i2=[(k+z)%3 for z in range(3)]
            def E(x,y): 
                m,t=mid(tri[x],tri[y]); lo=min(tri[x],tri[y]); tt=t if tri[x]==lo else 1-t; return m,uv[x]*(1-tt)+uv[y]*tt
            m1,u1=E(i0,i1); m2,u2=E(i0,i2)
            if c[q]==1: nf.append([tri[i0],m1,m2]); nu.append([uv[i0],u1,u2]); nm.append(s.mi[q])
            else: nf+=[[m1,tri[i1],tri[i2]],[m1,tri[i2],m2]]; nu+=[[u1,uv[i1],uv[i2]],[u1,uv[i2],u2]]; nm+=[s.mi[q]]*2
        import copy; p=copy.copy(s)
        if nf: p.V=np.concatenate([s.V,np.array(nv)]); p.W=np.concatenate([s.W,np.array(nw)]); p.F=np.concatenate(outF+[np.array(nf)]); p.UV=np.concatenate(outU+[np.array(nu)]); p.mi=np.concatenate(outM+[np.array(nm)])
        else: p.F=outF[0]; p.UV=outU[0]; p.mi=outM[0]
        u=np.unique(p.F); m=-np.ones(len(p.V),int); m[u]=np.arange(len(u)); p.V=p.V[u]; p.W=p.W[u]; p.F=m[p.F]; p.N=normals(p.V,p.F); return p
    def smooth(s,n=3,k=.5,pin=True):
        A=nbr(len(s.V),s.F); B=border(s.F,len(s.V)) if pin else np.zeros(len(s.V),bool)
        for _ in range(n): M=(A@s.V)/np.maximum(A.sum(1),1).A1[:,None] if hasattr(A.sum(1),'A1') else (A@s.V)/np.asarray(A.sum(1)).reshape(-1,1); d=(M-s.V)*k; d[B]*=.0; s.V=s.V+d
        s.N=normals(s.V,s.F); return s
    def push(s,d): s.V=s.V+s.N*np.asarray(d).reshape(-1,1); s.N=normals(s.V,s.F); return s
    def split4(s):
        '''every triangle into four (finer cloth, same shape)'''
        import copy; p=copy.copy(s); E=np.sort(np.concatenate([s.F[:,[0,1]],s.F[:,[1,2]],s.F[:,[2,0]]]),1); u,ix=np.unique(E,axis=0,return_inverse=True); ix=np.asarray(ix).ravel(); n=len(s.V); m=len(s.F); a,b,c=(n+ix[:m],n+ix[m:2*m],n+ix[2*m:]); i,j,k=s.F.T
        p.V=np.concatenate([s.V,(s.V[u[:,0]]+s.V[u[:,1]])/2]); p.W=np.concatenate([s.W,(s.W[u[:,0]]+s.W[u[:,1]])/2]); p.F=np.concatenate([np.stack(q,1) for q in ((i,a,c),(a,j,b),(c,b,k),(a,b,c))]); U=s.UV; A,B,C=(U[:,0]+U[:,1])/2,(U[:,1]+U[:,2])/2,(U[:,2]+U[:,0])/2; p.UV=np.concatenate([np.stack(q,1) for q in ((U[:,0],A,C),(A,U[:,1],B),(C,B,U[:,2]),(A,B,C))]); p.mi=np.tile(s.mi,4); p.N=normals(p.V,p.F); return p
    def hull(s,other,d=1.2,out=4.5,nsm=45,sm=3,under=.4):
        '''lays the piece over the OUTER side of another layer, so deep folds can not cross each other; covered parts stay a little below'''
        T=BVHTree.FromPolygons(other.V.tolist(),other.F.tolist()); A=nbr(len(s.V),s.F); D=s.N.copy()
        for _ in range(nsm): D=np.asarray(A@D)+D; D/=np.linalg.norm(D,axis=1,keepdims=True)+1e-9
        P=s.V.copy(); cov=np.zeros(len(P),bool)
        for i,(v,n) in enumerate(zip(s.V,D)):
            h=T.ray_cast(Vector(v+n*out),Vector(-n),out+4)
            if h[0] is None: P[i]=v+n*d; continue
            q=np.array(h[0]); lift=(q-v)@n; cov[i]=lift>.55; P[i]=q+n*(d-(under if cov[i] else 0))
        s.V=P; s.D=D; s.cov=cov; s.smooth(sm,.5,pin=False) if sm else None; s.N=normals(s.V,s.F); return s
    def rim(s,n=14,k=.5,mid=2):
        '''evens out the cut edges along their own line, then settles the cloth next to them'''
        import scipy.sparse as sp; E=np.sort(np.concatenate([s.F[:,[0,1]],s.F[:,[1,2]],s.F[:,[2,0]]]),1); u,c=np.unique(E,axis=0,return_counts=True); u=u[c==1]; m=len(s.V); A=sp.coo_matrix((np.ones(2*len(u)),(np.r_[u[:,0],u[:,1]],np.r_[u[:,1],u[:,0]])),shape=(m,m)).tocsr(); g=np.asarray(A.sum(1)).ravel(); b=g>=2
        for _ in range(n): M=np.asarray(A@s.V)/np.maximum(g,1)[:,None]; s.V[b]+=(M-s.V)[b]*k
        if mid: s.smooth(mid,.5,pin=True)
        s.N=normals(s.V,s.F); return s
    def iron(s,rounds=12):
        '''flattens single faces that are turned against the cloth around them (tiny holes)'''
        A=nbr(len(s.V),s.F)
        for _ in range(rounds):
            n=np.cross(s.V[s.F[:,1]]-s.V[s.F[:,0]],s.V[s.F[:,2]]-s.V[s.F[:,0]]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; d=(n*s.D[s.F].mean(1)).sum(1); f=(d<.12)&(s.cov[s.F].sum(1)==0)
            if not f.any(): break
            b=np.zeros(len(s.V)); b[np.unique(s.F[f])]=1; b=np.maximum(b,.6*(np.asarray(A@b)>0)); M=np.asarray(A@s.V)/np.maximum(np.asarray(A.sum(1)).ravel(),1)[:,None]; s.V+=(M-s.V)*(b*.6)[:,None]
        s.N=normals(s.V,s.F); return s
    def hide_under(s,cover,reach=3.5,rings=2):
        '''drops the faces that are hidden below another layer (keeps a margin at its edges)'''
        T=BVHTree.FromPolygons(cover.V.tolist(),cover.F.tolist()); c=np.zeros(len(s.V),bool)
        for i,(v,n) in enumerate(zip(s.V,s.N)):
            h=T.ray_cast(Vector(v-n*.6),Vector(n),reach); c[i]=h[0] is not None
            if not c[i]: loc,nr,_,d=T.find_nearest(Vector(v)); c[i]=loc is not None and d<.35 and (Vector(v)-loc).dot(nr)>-.2 and T.ray_cast(Vector(v+n*.6),Vector(-n),reach)[0] is not None
        for _ in range(rings):
            bad=~c[s.F].all(1); c[np.unique(s.F[bad])]=False
        keep=~c[s.F].all(1); return s.piece(keep,faces=True)
    def above(s,other,d,n=2,k=.35):
        '''keeps this layer at least d outside another layer (no poking through)'''
        T=BVHTree.FromPolygons(other.V.tolist(),other.F.tolist())
        for it in range(n):
            for i,v in enumerate(s.V):
                loc,nr,_,dist=T.find_nearest(Vector(v))
                if loc is None or dist>9: continue
                sd=(Vector(v)-loc).dot(nr)
                if sd<d: s.V[i]=np.array(loc+nr*d)
            if it<n-1: s.smooth(1,k,pin=True)
        s.N=normals(s.V,s.F); return s
    def obj(s,name,mat,thick=.25,offset=1,rest=True,uv=True,subsurf=0,col=None):
        o=skinned(name,s.V,s.F,s.W,s.g,s.arm,mat,uv=s.UV,col=col)
        if thick: m=o.modifiers.new('t','SOLIDIFY'); m.thickness=thick; m.offset=offset; m.use_even_offset=False; m.use_quality_normals=True
        order(o); return o
def order(o):
    '''thickness first, then the movement'''
    a=[m for m in o.modifiers if m.type=='ARMATURE'][0]; i=len(o.modifiers)-1
    with bpy.context.temp_override(object=o): bpy.ops.object.modifier_move_to_index(modifier=a.name,index=i)
def normals(V,F):
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); N=np.zeros_like(V)
    for i in range(3): np.add.at(N,F[:,i],n)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def nbr(n,F):
    import scipy.sparse as sp; e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); e=np.concatenate([e,e[:,::-1]]); A=sp.csr_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)); A.data[:]=1; return A
def border(F,n):
    e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,c=np.unique(e,axis=0,return_counts=True); b=np.zeros(n,bool); b[u[c==1].ravel()]=True; return b
def skinned(name,V,F,W,groups,arm,mat,uv=None,col=None,smooth=True,uvv=None):
    '''object that moves with the skeleton; V in armature cm'''
    o=npmesh(name,V,F,mat,smooth=smooth,scale=1,col=col); me=o.data
    if uv is not None: u=me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',np.asarray(uv,np.float32).ravel())
    if uvv is not None: u=me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',np.asarray(uvv,np.float32)[np.asarray(F).ravel()].ravel())
    a=me.attributes.new('rest','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',(np.asarray(V,np.float32)*.01).ravel())
    for i,g in enumerate(groups):
        w=W[:,i]; k=np.where(w>.004)[0]
        if len(k)==0: continue
        vg=o.vertex_groups.new(name=g)
        q=np.round(w[k],2)
        for val in np.unique(q):
            if val>0: vg.add(k[q==val].tolist(),float(val),'REPLACE')
    o.parent=arm; o.matrix_parent_inverse=Matrix(); m=o.modifiers.new('arm','ARMATURE'); m.object=arm; m.use_deform_preserve_volume=True; return o
def weights_from(skin,P,k=1,same=False):
    '''weights of the nearest body points; same=True gives one rigid weight set for all points'''
    from scipy.spatial import cKDTree
    t=cKDTree(skin.V)
    if same: d,i=t.query(np.mean(P,0),k=8); w=skin.W[i].mean(0); return np.tile(w/w.sum(),(len(P),1))
    d,i=t.query(P,k=max(k,1)); w=skin.W[i] if k==1 else (skin.W[i]*(1/(d+.1))[...,None]).sum(1); return w/w.sum(1,keepdims=True)
def one(groups,name,n): W=np.zeros((n,len(groups)),np.float32); W[:,groups.index(name)]=1; return W
def ray(skin,p,d): 
    if getattr(skin,'_bvh',None) is None or skin._n!=len(skin.V): skin._bvh=BVHTree.FromPolygons(skin.V.tolist(),skin.F.tolist()); skin._n=len(skin.V)
    r=skin._bvh.ray_cast(Vector(p),Vector(d).normalized()); return (np.array(r[0]),np.array(r[1])) if r[0] is not None else (None,None)
def rcloth(name,tex,**k):
    '''cloth() that sticks to the moving garment (uses the rest shape for the weave)'''
    m=cloth(name,tex,**k); t=m.node_tree
    for n in list(t.nodes):
        if n.type=='TEX_COORD':
            a=t.nodes.new('ShaderNodeAttribute'); a.attribute_name='rest'
            for l in list(n.outputs['Object'].links): t.links.new(a.outputs['Vector'],l.to_socket)
    return m
def stick(m):
    t=m.node_tree
    for n in list(t.nodes):
        if n.type=='TEX_COORD':
            a=t.nodes.new('ShaderNodeAttribute'); a.attribute_name='rest'
            for l in list(n.outputs['Object'].links): t.links.new(a.outputs['Vector'],l.to_socket)
    return m
