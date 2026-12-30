# lighter copies of very dense meshes: the scene is sent to the renderer again for every frame, so dense far-away things cost time in every frame
import bpy,time
def reduce(me,ratio):
    o=bpy.data.objects.new('_dec',me); bpy.context.scene.collection.objects.link(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=ratio; m.use_collapse_triangulate=True; dg=bpy.context.evaluated_depsgraph_get(); n=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); bpy.data.objects.remove(o); n.name=me.name+'_lt'; return n
def lighten(far=9000,near=130000,verbose=True):
    """boots in the shop window: about 9000 faces; the pair that is worn: at most 130000 per part"""
    t=time.time(); U={}
    for o in bpy.context.scene.objects:
        if o.type=='MESH' and o.data.name.startswith('boot_'): U.setdefault(o.data,[]).append(o)
    a=b=0
    for me,obs in U.items():
        k=len(me.polygons); a+=k; lim=far if len(obs)>4 else near
        if k<=lim*1.15: b+=k; continue
        n=reduce(me,lim/k); b+=len(n.polygons)
        for o in obs: o.data=n
    if verbose: print('info boots lightened',a,'->',b,'faces in',round(time.time()-t,1),'s')
