# samples the recorded movements (Rocketbox, MIT) into arrays: bone orientation per frame in armature space
import sys; sys.path.insert(0,'lib'); from core import *; import numpy as np,io,contextlib,time
OUT=S+'/bl/fire/clips'; os.makedirs(OUT,exist_ok=True); A=RB+'/Animations/'
names=sys.argv[1:]; sc=reset()
for n in names:
    p=None
    for d in ('xy','static','xyz'):
        q=f'{A}all_animations_max_motextr_{d}/{n}.max.fbx'
        if os.path.exists(q): p=q;break
    if not p: print('missing',n); continue
    if os.path.exists(f'{OUT}/{n}.npz'): continue
    old=set(bpy.data.objects)
    with contextlib.redirect_stdout(io.StringIO()): bpy.ops.import_scene.fbx(filepath=p,ignore_leaf_bones=False)
    new=[o for o in bpy.data.objects if o not in old]; arm=[o for o in new if o.type=='ARMATURE'][0]
    act=arm.animation_data.action; f0,f1=[int(round(v)) for v in act.frame_range]; fps=sc.render.fps
    B=[b.name for b in arm.pose.bones]; F=range(f0,f1+1); R=np.zeros((len(F),len(B),3,3),np.float32); H=np.zeros((len(F),3),np.float32); mw=np.zeros((len(F),4,4),np.float32)
    for i,f in enumerate(F):
        sc.frame_set(f)
        for j,b in enumerate(arm.pose.bones):
            m=b.matrix; R[i,j]=[[m[r][c] for c in range(3)] for r in range(3)]
        H[i]=arm.pose.bones[0].matrix.translation; mw[i]=arm.matrix_world
    R/=np.linalg.norm(R,axis=2,keepdims=True)
    np.savez_compressed(f'{OUT}/{n}.npz',R=R,H=H,mw=mw,B=np.array(B),fps=fps); print(n,len(F),'fps',fps,'H0',H[0].round(1),'H1',H[-1].round(1),'mw',mw[0][:3,3].round(2),mw[-1][:3,3].round(2),os.path.basename(os.path.dirname(p))[-6:])
    for o in new: bpy.data.objects.remove(o)
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
