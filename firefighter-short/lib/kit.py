# shared modelling helpers + leather, brass, rope materials
from core import *
import numpy as np, bmesh
def npmesh(name,v,f,mat=None,smooth=True,scale=.01,col=None,uv=None):
    me=bpy.data.meshes.new(name); v=np.asarray(v,np.float32)*scale; f=np.asarray(f,np.int32); k=f.shape[1]
    me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel()); me.loops.add(len(f)*k); me.loops.foreach_set('vertex_index',f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(len(f),dtype=np.int32)*k)
    try: me.polygons.foreach_set('loop_total',np.full(len(f),k,np.int32))
    except Exception: pass
    me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',np.full(len(f),smooth))
    if uv is not None:
        u=me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',np.asarray(uv,np.float32)[f.ravel()].ravel() if len(uv)==len(v) else np.asarray(uv,np.float32).ravel())
    me.validate(); 
    if mat: me.materials.append(mat)
    return link(bpy.data.objects.new(name,me),col)
def tube(pts,r,seg=10,closed=False,cap=True,vscale=1.0,ref=(0,0,1),twist=0):
    '''sweep a circle along points (n,3); r scalar or (n,), returns verts, quads, uv(per vertex: u=around, v=length)'''
    P=np.asarray(pts,float); n=len(P); T=np.gradient(P,axis=0); 
    if closed: T=(np.roll(P,-1,0)-np.roll(P,1,0))
    T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-12; N=np.zeros((n,3)); a=np.cross(T[0],ref); 
    if np.linalg.norm(a)<1e-3: a=np.cross(T[0],(1,0,.1))
    N[0]=a/np.linalg.norm(a)
    for i in range(1,n): b=N[i-1]-T[i]*(N[i-1]@T[i]); N[i]=b/np.linalg.norm(b)
    B=np.cross(T,N); r=np.broadcast_to(np.asarray(r,float),(n,)); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
    th=np.linspace(0,2*np.pi,seg,endpoint=False); th=th[None,:]+twist*L[:,None]
    V=(P[:,None]+r[:,None,None]*(np.cos(th)[...,None]*N[:,None]+np.sin(th)[...,None]*B[:,None])).reshape(-1,3)
    F=[];m=n if closed else n-1; i=np.arange(m)[:,None]; j=np.arange(seg)[None]; a=i*seg+j; b=i*seg+(j+1)%seg; c=((i+1)%n)*seg+(j+1)%seg; d=((i+1)%n)*seg+j; F=np.stack([a,b,c,d],-1).reshape(-1,4)
    UV=np.stack([np.broadcast_to(np.arange(seg)/seg,(n,seg)),np.broadcast_to((L*vscale)[:,None],(n,seg))],-1).reshape(-1,2)
    return V,F,UV
def catmull(P,n=12,closed=False):
    P=np.asarray(P,float); m=len(P); Q=[]
    for i in range(m if closed else m-1):
        g=(lambda k:P[k%m]) if closed else (lambda k:P[min(max(k,0),m-1)]); a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for t in np.linspace(0,1,n,endpoint=False): Q.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    if not closed: Q.append(P[-1])
    return np.array(Q)
def tubeobj(name,pts,r,mat,seg=10,scale=.01,**k): v,f,uv=tube(pts,r,seg,**k); return npmesh(name,v,f,mat,scale=scale,uv=uv)
def join(obs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; o.name=name; return o
def spheres(name,C,r,mat,scale=.01,seg=10,rings=6,axes=None):
    '''many small ellipsoids in one mesh; axes: (n,3,3) columns scaled'''
    th=np.linspace(0,np.pi,rings+1); ph=np.linspace(0,2*np.pi,seg,endpoint=False); U=np.array([[np.sin(t)*np.cos(p),np.sin(t)*np.sin(p),np.cos(t)] for t in th for p in ph]); F0=np.array([[i*seg+j,(i+1)*seg+j,(i+1)*seg+(j+1)%seg,i*seg+(j+1)%seg] for i in range(rings) for j in range(seg)])
    C=np.asarray(C,float); n=len(C); A=axes if axes is not None else np.broadcast_to(np.eye(3)*r,(n,3,3)); V=np.einsum('nij,kj->nki',A,U)+C[:,None]; F=(F0[None]+np.arange(n)[:,None,None]*len(U)).reshape(-1,4)
    return npmesh(name,V.reshape(-1,3),F,mat,scale=scale)
def leather(name,base=(.115,.055,.028),worn=(.36,.21,.115),rough=.46,tex='brown_leather',scale=9,dust=.0,wear=1.0,wet=0,bump=.35,dustz=None):
    '''old leather: box-mapped grain, lighter where it rubs (edges), dusty near the ground'''
    m,t=newmat(name); b=t.b; co=t.add('ShaderNodeTexCoord').outputs['Object']
    mp=t.add('ShaderNodeMapping',inp={'Vector':co}); mp.inputs['Scale'].default_value=(scale,)*3
    def T(f,cs): n=t.add('ShaderNodeTexImage',image=img(f'{PH}/{tex}/{f}.jpg',cs),inp={'Vector':mp.outputs[0]}); n.projection='BOX'; n.projection_blend=.3; return n.outputs[0]
    c=t.add('ShaderNodeRGBToBW',inp={0:T('col','sRGB')}).outputs[0]
    n1=t.add('ShaderNodeTexNoise',inp={'Vector':co,'Scale':14,'Detail':6,'Roughness':.65}).outputs[0]; n2=t.add('ShaderNodeTexNoise',inp={'Vector':co,'Scale':70,'Detail':5,'Roughness':.7}).outputs[0]
    v=t.add('ShaderNodeMapRange',inp={0:c,1:.03,2:.35,3:.55,4:1.5}).outputs[0]
    col=t.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',inp={0:1.0,6:(*base,1),7:t.add('ShaderNodeCombineColor',inp={0:v,1:v,2:v}).outputs[0]}).outputs[2]
    pt=t.add('ShaderNodeNewGeometry').outputs['Pointiness']; e=t.add('ShaderNodeMapRange',inp={0:pt,1:.505,2:.56,3:0,4:1}).outputs[0]; e=t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:e,1:t.add('ShaderNodeMapRange',inp={0:n2,1:.38,2:.62,3:0,4:wear}).outputs[0]}).outputs[0]
    p=t.add('ShaderNodeMapRange',inp={0:n1,1:.56,2:.72,3:0,4:.42*wear}).outputs[0]; w=t.add('ShaderNodeMath',operation='MAXIMUM',inp={0:e,1:p}).outputs[0]
    col=t.add('ShaderNodeMix',data_type='RGBA',inp={0:w,6:col,7:(*worn,1)}).outputs[2]
    dk=t.add('ShaderNodeMapRange',inp={0:pt,1:.42,2:.49,3:.35,4:1}).outputs[0]; col=t.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',inp={0:1.0,6:col,7:t.add('ShaderNodeCombineColor',inp={0:dk,1:dk,2:dk}).outputs[0]}).outputs[2]
    rg=t.add('ShaderNodeMath',operation='ADD',inp={0:t.add('ShaderNodeMapRange',inp={0:n2,1:.3,2:.7,3:rough-.10,4:rough+.14}).outputs[0],1:t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:w,1:.25}).outputs[0]}).outputs[0]
    if dust:
        z=t.add('ShaderNodeSeparateXYZ',inp={0:co}).outputs[2]; a0,a1=dustz or (0,.075); dz=t.add('ShaderNodeMapRange',inp={0:t.add('ShaderNodeMath',operation='ADD',inp={0:z,1:t.add('ShaderNodeMapRange',inp={0:n1,1:.3,2:.7,3:-.03,4:.03}).outputs[0]}).outputs[0],1:a0,2:a1,3:dust,4:dust*.12}).outputs[0]
        up=t.add('ShaderNodeSeparateXYZ',inp={0:t.add('ShaderNodeNewGeometry').outputs['Normal']}).outputs[2]; du=t.add('ShaderNodeMapRange',inp={0:up,1:.3,2:1,3:0,4:dust*.35}).outputs[0]; dz=t.add('ShaderNodeMath',operation='MAXIMUM',inp={0:dz,1:du}).outputs[0]
        dz=t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:dz,1:t.add('ShaderNodeMapRange',inp={0:n2,1:.35,2:.6,3:.45,4:1}).outputs[0]}).outputs[0]
        col=t.add('ShaderNodeMix',data_type='RGBA',inp={0:dz,6:col,7:(.30,.25,.19,1)}).outputs[2]; rg=t.add('ShaderNodeMix',inp={0:dz,2:rg,3:.92}).outputs[0]
    t.link(col,b.inputs['Base Color']); t.link(rg,b.inputs['Roughness']); b.inputs['Specular IOR Level'].default_value=.5
    h=t.add('ShaderNodeMath',operation='ADD',inp={0:t.add('ShaderNodeRGBToBW',inp={0:T('disp','Non-Color')}).outputs[0],1:t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:n2,1:.6}).outputs[0]}).outputs[0]
    bp=t.add('ShaderNodeBump',inp={'Height':h,'Strength':bump,'Distance':.0012}); t.link(bp.outputs[0],b.inputs['Normal'])
    if wet: b.inputs['Coat Weight'].default_value=wet; b.inputs['Coat Roughness'].default_value=.18
    return m
def metal(name,col=(.72,.47,.16),rough=.28,wear=.35,scale=30,dirt=(.09,.05,.02),bump=.15,dents=.0):
    m,t=newmat(name); b=t.b; co=t.add('ShaderNodeTexCoord').outputs['Object']
    n=t.add('ShaderNodeTexNoise',inp={'Vector':co,'Scale':scale,'Detail':6,'Roughness':.7}).outputs[0]; n2=t.add('ShaderNodeTexNoise',inp={'Vector':co,'Scale':scale*5,'Detail':3}).outputs[0]
    pt=t.add('ShaderNodeNewGeometry').outputs['Pointiness']; cav=t.add('ShaderNodeMapRange',inp={0:pt,1:.44,2:.495,3:1,4:0}).outputs[0]
    k=t.add('ShaderNodeMath',operation='MAXIMUM',inp={0:cav,1:t.add('ShaderNodeMapRange',inp={0:n,1:.5,2:.78,3:0,4:wear}).outputs[0]}).outputs[0]
    t.link(t.add('ShaderNodeMix',data_type='RGBA',inp={0:k,6:(*col,1),7:(*dirt,1)}).outputs[2],b.inputs['Base Color'])
    t.link(t.add('ShaderNodeMapRange',inp={0:t.add('ShaderNodeMath',operation='ADD',inp={0:n,1:t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:k,1:.6}).outputs[0]}).outputs[0],1:.3,2:1.0,3:rough,4:min(1,rough+.42)}).outputs[0],b.inputs['Roughness'])
    b.inputs['Metallic'].default_value=1; h=t.add('ShaderNodeMath',operation='ADD',inp={0:t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:n2,1:.15}).outputs[0],1:t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:t.add('ShaderNodeTexNoise',inp={'Vector':co,'Scale':scale*.35,'Detail':1}).outputs[0],1:dents}).outputs[0]}).outputs[0]
    bp=t.add('ShaderNodeBump',inp={'Height':h,'Strength':bump,'Distance':.002}); t.link(bp.outputs[0],b.inputs['Normal']); return m
def plain(name,col,rough=.7,metal=0,spec=.4,sheen=0,noise=0,nscale=40,bump=0):
    m,t=newmat(name); b=t.b; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Specular IOR Level'].default_value=spec; b.inputs['Sheen Weight'].default_value=sheen
    if noise or bump:
        n=t.add('ShaderNodeTexNoise',inp={'Vector':t.add('ShaderNodeTexCoord').outputs['Object'],'Scale':nscale,'Detail':5,'Roughness':.7}).outputs[0]
        if noise: v=t.add('ShaderNodeMapRange',inp={0:n,1:.3,2:.7,3:1-noise,4:1+noise}).outputs[0]; t.link(t.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',inp={0:1.0,6:(*col,1),7:t.add('ShaderNodeCombineColor',inp={0:v,1:v,2:v}).outputs[0]}).outputs[2],b.inputs['Base Color'])
        if bump: t.link(t.add('ShaderNodeBump',inp={'Height':n,'Strength':bump,'Distance':.002}).outputs[0],b.inputs['Normal'])
    return m
def cloth(name,tex,tint=(1,1,1),scale=6,uv=None,rough=.9,sheen=.25,bump=.8,dirt=0,sat=1,val=1,dirtcol=(.10,.075,.05),holes=0,box=True,oh=None):
    '''woven cloth from a photo material; tint multiplies the grey weave'''
    m,t=newmat(name); b=t.b; co=t.add('ShaderNodeTexCoord').outputs['Object'] if uv is None else t.add('ShaderNodeUVMap',uv_map=uv).outputs[0]
    mp=t.add('ShaderNodeMapping',inp={'Vector':co}); mp.inputs['Scale'].default_value=(scale,)*3; d=f'{PH}/{tex}/'
    def T(f,cs):
        n=t.add('ShaderNodeTexImage',image=img(d+f+'.jpg',cs),inp={'Vector':mp.outputs[0]})
        if uv is None: n.projection='BOX'; n.projection_blend=.3
        return n.outputs[0]
    c=t.add('ShaderNodeHueSaturation',inp={'Saturation':sat,'Value':val,'Color':T('col','sRGB')}).outputs[0]
    c=t.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',inp={0:1.0,6:c,7:(*tint,1)}).outputs[2]
    if dirt:
        o=t.add('ShaderNodeTexCoord').outputs['Object']; n=t.add('ShaderNodeTexNoise',inp={'Vector':o,'Scale':5,'Detail':7,'Roughness':.68}).outputs[0]; k=t.add('ShaderNodeMapRange',inp={0:n,1:.46,2:.72,3:0,4:dirt}).outputs[0]
        c=t.add('ShaderNodeMix',data_type='RGBA',inp={0:k,6:c,7:(*dirtcol,1)}).outputs[2]
    t.link(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Specular IOR Level'].default_value=.25
    nm=t.add('ShaderNodeBump',inp={'Height':t.add('ShaderNodeRGBToBW',inp={0:T('disp','Non-Color')}).outputs[0],'Strength':bump,'Distance':.002}); t.link(nm.outputs[0],b.inputs['Normal']); t.col=c; return m
