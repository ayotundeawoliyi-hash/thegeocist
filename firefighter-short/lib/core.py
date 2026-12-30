import bpy,os,math,sys
from mathutils import Vector,Matrix,Euler,Quaternion
S='/work'; RB=S+'/bl/third/rocketbox/Assets'; PH=S+'/bl/third/ph'
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    try: bpy.ops.preferences.addon_enable(module='io_scene_fbx')
    except Exception: pass
    return bpy.context.scene
def setup(sc,w=1080,h=1920,spp=16,scale=100,look='AgX - Medium High Contrast',expo=0.0,bounces=(4,2,2,4,6)):
    sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'
    sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.resolution_percentage=scale
    c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.adaptive_min_samples=max(4,spp//4)
    c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_input_passes='RGB_ALBEDO_NORMAL'
    try: c.denoising_prefilter='ACCURATE'; c.denoising_quality='BALANCED'
    except Exception as e: print(e)
    c.max_bounces,c.diffuse_bounces,c.glossy_bounces,c.transmission_bounces,c.transparent_max_bounces=bounces
    c.volume_bounces=0; c.caustics_reflective=False; c.caustics_refractive=False
    c.sample_clamp_indirect=4; c.sample_clamp_direct=0; c.use_light_tree=True; c.blur_glossy=1.0
    sc.render.use_persistent_data=True; sc.render.threads_mode='AUTO'
    sc.view_settings.view_transform='AgX'; sc.view_settings.look=look; sc.view_settings.exposure=expo
    sc.render.image_settings.file_format='PNG'; sc.render.film_transparent=False
    sc.render.fps=30
def link(o,col=None):
    (col or bpy.context.scene.collection).objects.link(o); return o
def img(p,cs=None):
    p=os.path.realpath(p); i=bpy.data.images.load(p,check_existing=True)
    if cs: i.colorspace_settings.name=cs
    return i
class NT:
    '''tiny node helper'''
    def __init__(s,mat):
        s.m=mat; 
        s.t=mat.node_tree; s.n=s.t.nodes; s.l=s.t.links
    def add(s,t,**k):
        n=s.n.new(t)
        for a,v in k.items():
            if a=='inp':
                for kk,vv in v.items():
                    if isinstance(vv,bpy.types.NodeSocket): s.l.new(vv,n.inputs[kk])
                    else: n.inputs[kk].default_value=vv
            else: setattr(n,a,v)
        return n
    def link(s,a,b): s.l.new(a,b)
def newmat(name):
    m=bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes=True
    t=NT(m); t.n.clear(); out=t.add('ShaderNodeOutputMaterial'); b=t.add('ShaderNodeBsdfPrincipled'); t.link(b.outputs[0],out.inputs[0]); t.b=b; t.out=out
    return m,t
def pbr(name,folder,scale=1.0,tint=None,rough=1.0,nor=1.0,uv='UVMap',rot=0,box=False,disp=0,spec=.4,hsv=None,gen=None):
    m,t=newmat(name); d=os.path.join(PH,folder) if not folder.startswith('/') else folder
    if box: co=t.add('ShaderNodeNewGeometry').outputs['Position'] if gen!='obj' else t.add('ShaderNodeTexCoord').outputs['Object']
    else: co=t.add('ShaderNodeUVMap',uv_map=uv).outputs[0]
    mp=t.add('ShaderNodeMapping',inp={'Vector':co}); mp.inputs['Scale'].default_value=(scale,)*3 if not isinstance(scale,tuple) else scale; mp.inputs['Rotation'].default_value=(0,0,rot)
    def tex(f,cs):
        for e in ('.jpg','.png'):
            p=os.path.join(d,f+e)
            if os.path.exists(p):
                n=t.add('ShaderNodeTexImage',image=img(p,cs),inp={'Vector':mp.outputs[0]})
                if box: n.projection='BOX'; n.projection_blend=.25
                return n.outputs[0]
    col=tex('col','sRGB')
    if hsv: col=t.add('ShaderNodeHueSaturation',inp={'Hue':hsv[0],'Saturation':hsv[1],'Value':hsv[2],'Color':col}).outputs[0]
    if tint: col=t.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',inp={0:1.0,6:col,7:(*tint,1)}).outputs[2]
    t.link(col,t.b.inputs['Base Color']); t.col=col; t.mp=mp
    r=tex('rough','Non-Color')
    if r: 
        r=t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:r,1:rough}).outputs[0]; t.link(r,t.b.inputs['Roughness'])
    t.rough=r
    n=tex('nor','Non-Color')
    if n: nm=t.add('ShaderNodeNormalMap',inp={'Color':n,'Strength':nor}); 
    if n and not box: nm.uv_map=uv
    if n: t.link(nm.outputs[0],t.b.inputs['Normal'])
    t.b.inputs['Specular IOR Level'].default_value=spec
    return m,t
def sun(az,el,strength=4,angle=.6,col=(1,.93,.82)):
    l=bpy.data.lights.new('sun','SUN'); l.energy=strength; l.angle=math.radians(angle); l.color=col
    o=link(bpy.data.objects.new('sun',l)); d=Vector((math.cos(math.radians(el))*math.sin(math.radians(az)),math.cos(math.radians(el))*math.cos(math.radians(az)),math.sin(math.radians(el))))
    o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return o
def hdri(path,strength=1,rot=0,clampv=6.0,bgstrength=None,tint=None):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w
    if not w.node_tree: w.use_nodes=True
    t=NT(w); t.n.clear(); out=t.add('ShaderNodeOutputWorld'); bg=t.add('ShaderNodeBackground'); 
    co=t.add('ShaderNodeTexCoord'); mp=t.add('ShaderNodeMapping',inp={'Vector':co.outputs['Generated']}); mp.inputs['Rotation'].default_value=(0,0,math.radians(rot))
    e=t.add('ShaderNodeTexEnvironment',image=img(path),inp={'Vector':mp.outputs[0]})
    c=t.add('ShaderNodeVectorMath',operation='MINIMUM',inp={0:e.outputs[0],1:(clampv,)*3}).outputs[0]
    if tint: c=t.add('ShaderNodeVectorMath',operation='MULTIPLY',inp={0:c,1:tint}).outputs[0]
    t.link(c,bg.inputs[0]); bg.inputs[1].default_value=strength
    if bgstrength is not None:
        lp=t.add('ShaderNodeLightPath'); mx=t.add('ShaderNodeMix',inp={0:lp.outputs['Is Camera Ray'],2:strength,3:bgstrength}); t.link(mx.outputs[0],bg.inputs[1])
    t.link(bg.outputs[0],out.inputs[0]); w.cycles.sampling_method='MANUAL'; w.cycles.sample_map_resolution=512
    return w
def cam(loc,look,lens=50,fstop=None,focus=None,roll=0,sensor=24):
    c=bpy.data.cameras.new('cam'); c.lens=lens; c.sensor_fit='VERTICAL'; c.sensor_height=36; c.sensor_width=20.25
    o=link(bpy.data.objects.new('cam',c)); aim(o,loc,look,roll); bpy.context.scene.camera=o; c.clip_end=2000; c.clip_start=.02
    if fstop: c.dof.use_dof=True; c.dof.aperture_fstop=fstop; c.dof.focus_distance=focus or (Vector(look)-Vector(loc)).length
    return o
def aim(o,loc,look,roll=0):
    loc=Vector(loc); look=Vector(look); q=(look-loc).to_track_quat('-Z','Y'); o.location=loc; o.rotation_mode='QUATERNION'; o.rotation_quaternion=q@Quaternion((0,0,1),math.radians(roll))
def mesh(name,verts,faces,mats=None,smooth=False,uvs=None,col=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts],[],[tuple(f) for f in faces]); me.update()
    if uvs is not None:
        u=me.uv_layers.new(name='UVMap'); 
        for i,l in enumerate(me.loops): u.data[i].uv=uvs[i]
    if mats:
        for m in (mats if isinstance(mats,(list,tuple)) else [mats]): me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return link(bpy.data.objects.new(name,me),col)
def render(path,sc=None):
    sc=sc or bpy.context.scene; sc.render.filepath=path; bpy.ops.render.render(write_still=True)
_G={}
def gltf(name,join=True):
    '''Poly Haven model -> list of mesh objects (kept in a hidden library collection); use inst() to place copies'''
    if name in _G: return _G[name]
    import io,contextlib
    old=set(bpy.data.objects)
    try: bpy.ops.preferences.addon_enable(module='io_scene_gltf2')
    except Exception: pass
    with contextlib.redirect_stdout(io.StringIO()): bpy.ops.import_scene.gltf(filepath=f'{PH}/{name}/{name}.gltf',loglevel=50)
    new=[o for o in bpy.data.objects if o not in old]; ms=[o for o in new if o.type=='MESH']
    bpy.context.view_layer.update()
    for o in ms:
        mw=o.matrix_world.copy(); o.parent=None; o.data=o.data.copy() if o.data.users>1 else o.data; o.data.transform(mw); o.matrix_world=Matrix(); o['t']=list(mw.translation)
    for o in new:
        if o.type!='MESH': bpy.data.objects.remove(o)
    for o in ms:
        for c in list(o.users_collection): c.objects.unlink(o)
    _G[name]=ms; return ms
def inst(name,loc=(0,0,0),rot=0,scale=1,parts=None,col=None,euler=None):
    '''linked copies of a library model'''
    r=[]
    for i,o in enumerate(gltf(name)):
        if parts is not None and i not in parts and o.name not in parts: continue
        n=bpy.data.objects.new(name+'_i',o.data); n.matrix_world=Matrix.LocRotScale(Vector(loc),Euler(euler if euler else (0,0,math.radians(rot))),Vector((scale,)*3 if not isinstance(scale,(tuple,list)) else scale)); link(n,col); r.append(n)
    return r
def bbox(obs):
    import numpy as np; P=[]
    for o in obs:
        a=np.empty(len(o.data.vertices)*3,np.float32); o.data.vertices.foreach_get('co',a); a=a.reshape(-1,3); lo,hi=a.min(0),a.max(0); P+=[o.matrix_world@Vector((x,y,z)) for x in (lo[0],hi[0]) for y in (lo[1],hi[1]) for z in (lo[2],hi[2])]
    return Vector([min(p[i] for p in P) for i in range(3)]),Vector([max(p[i] for p in P) for i in range(3)])
