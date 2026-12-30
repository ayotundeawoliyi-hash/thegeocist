# Rocketbox people (MIT licence) -> Blender, with real skin, cloth and hair shading
from core import *
import glob
def find(name):
    for g in ('Children','Adults','Professions'):
        p=f'{RB}/Avatars/{g}/{name}'
        if os.path.isdir(p): return p
    raise FileNotFoundError(name)
def tex(folder,part,kind):
    c=glob.glob(f'{folder}/Textures/*_{part}_{kind}.tga') or glob.glob(f'{folder}/Textures/*_{part}_{kind}.*')
    return c[0] if c else None
def skin_mat(name,folder,part='head',sss=.18,rough=(.42,.75),bump=.9,tint=None,scale=1.0):
    m,t=newmat(name); b=t.b
    c=t.add('ShaderNodeTexImage',image=img(tex(folder,part,'color'),'sRGB')).outputs[0]
    if tint: c=t.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',inp={0:1.0,6:c,7:(*tint,1)}).outputs[2]
    t.col=c; t.link(c,b.inputs['Base Color'])
    s=tex(folder,part,'specular')
    if s:
        sp=t.add('ShaderNodeTexImage',image=img(s,'Non-Color')).outputs[0]
        bw=t.add('ShaderNodeRGBToBW',inp={0:sp}).outputs[0]
        r=t.add('ShaderNodeMapRange',inp={0:bw,1:0.0,2:.6,3:rough[1],4:rough[0]}).outputs[0]; t.link(r,b.inputs['Roughness']); t.rough=r; t.bw=bw
    n=tex(folder,part,'normal')
    if n:
        nm=t.add('ShaderNodeNormalMap',inp={'Color':t.add('ShaderNodeTexImage',image=img(n,'Non-Color')).outputs[0],'Strength':bump}); t.link(nm.outputs[0],b.inputs['Normal']); t.nm=nm
    b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(1,.32,.16); b.inputs['Subsurface Scale'].default_value=.012*scale
    b.inputs['Specular IOR Level'].default_value=.45
    return m,t
def cloth_mat(name,folder,part='body',bump=1.0,rough=.85,sheen=.15,hsv=None,tint=None):
    m,t=newmat(name); b=t.b
    c=t.add('ShaderNodeTexImage',image=img(tex(folder,part,'color'),'sRGB')).outputs[0]
    if hsv: c=t.add('ShaderNodeHueSaturation',inp={'Hue':hsv[0],'Saturation':hsv[1],'Value':hsv[2],'Color':c}).outputs[0]
    if tint: c=t.add('ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY',inp={0:1.0,6:c,7:(*tint,1)}).outputs[2]
    t.col=c; t.link(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Sheen Roughness'].default_value=.5
    n=tex(folder,part,'normal')
    if n: nm=t.add('ShaderNodeNormalMap',inp={'Color':t.add('ShaderNodeTexImage',image=img(n,'Non-Color')).outputs[0],'Strength':bump}); t.link(nm.outputs[0],b.inputs['Normal']); t.nm=nm
    b.inputs['Specular IOR Level'].default_value=.3
    return m,t
def load(name,facial=True):
    f=find(name); p=f'{f}/Export/{name}_facial.fbx' if facial and os.path.exists(f'{f}/Export/{name}_facial.fbx') else f'{f}/Export/{name}.fbx'
    old=set(bpy.data.objects)
    import io,contextlib
    with contextlib.redirect_stdout(io.StringIO()): bpy.ops.import_scene.fbx(filepath=p,use_image_search=False,ignore_leaf_bones=False)
    new=[o for o in bpy.data.objects if o not in old]
    arm=[o for o in new if o.type=='ARMATURE'][0]; ms=[o for o in new if o.type=='MESH']
    arm.name=name+'_arm'
    for b in arm.data.bones:
        if b.name.startswith('Bip02'): b.name=b.name.replace('Bip02','Bip01')
    if arm.animation_data: arm.animation_data_clear()
    for o in ms:
        o.name=name+'_'+o.name[-8:]
        for i,m in enumerate(list(o.data.materials)):
            k=m.name.lower()
            if 'head' in k: o.data.materials[i]=skin_mat(name+'_head',f)[0]
            elif 'opacity' in k:
                mm,t=skin_mat(name+'_op',f,'opacity',sss=0,rough=(.35,.6)); a=t.add('ShaderNodeTexImage',image=img(tex(f,'opacity','color'))); t.link(a.outputs[1],t.b.inputs['Alpha']); [t.l.remove(l) for l in list(t.b.inputs['Roughness'].links)]; t.b.inputs['Roughness'].default_value=.82; t.b.inputs['Specular IOR Level'].default_value=.10; o.data.materials[i]=mm
            elif 'body' in k: o.data.materials[i]=cloth_mat(name+'_body',f)[0]
            else: o.data.materials[i]=cloth_mat(name+'_'+k.split('_')[-1],f,k.split('_')[-1])[0]
        o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
    return dict(name=name,arm=arm,mesh=ms[0],meshes=ms,folder=f)
def keys(ch,**k):
    kb=ch['mesh'].data.shape_keys.key_blocks
    for a,v in k.items():
        for b in kb:
            if b.name==a or b.name.split('_',2)[-1]==a and b.name.startswith('AK_'): b.value=v
def quads(o):
    '''triangles -> quads so subdivision is smooth'''
    import bmesh
    me=o.data; bm=bmesh.new(); bm.from_mesh(me)
    bmesh.ops.join_triangles(bm,faces=bm.faces,cmp_seam=False,cmp_sharp=False,cmp_uvs=True,cmp_vcols=False,cmp_materials=True,angle_face_threshold=math.radians(40),angle_shape_threshold=math.radians(60))
    bm.to_mesh(me); bm.free(); me.update()
def subsurf(o,lv=1):
    m=o.modifiers.new('sub','SUBSURF'); m.levels=lv; m.render_levels=lv; m.uv_smooth='PRESERVE_BOUNDARIES'; m.boundary_smooth='PRESERVE_CORNERS'; m.use_limit_surface=False
    return m
