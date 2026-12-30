# flames, smoke and embers standing in the 3D scene
from core import *
import numpy as np, math, os, glob
FXD=S+'/bl/fire/fx/'
class FX:
    def __init__(s): s.P=[]; s.E=[]; s.L=[]
    def _mat(s,name,kind,strength,dens,amb,sun,glow,gh,tint,gam,bot=None):
        m,t=newmat(name); t.n.remove(t.b); fs=sorted(glob.glob(FXD+kind+'/*.png')); im=bpy.data.images.load(fs[0],check_existing=False); im.source='SEQUENCE'; im.colorspace_settings.name='Non-Color'
        uv=t.add('ShaderNodeUVMap',uv_map='UVMap').outputs[0]; q=t.add('ShaderNodeTexImage',inp={'Vector':uv}); q.image=im; q.extension='EXTEND'; iu=q.image_user; iu.frame_duration=len(fs); iu.frame_start=1; iu.use_cyclic=True; iu.use_auto_refresh=True; sp=t.add('ShaderNodeSeparateColor',inp={0:q.outputs[0]}); sx=t.add('ShaderNodeSeparateXYZ',inp={0:uv}); M=lambda op,a,b=0.:t.add('ShaderNodeMath',operation=op,inp={0:a,1:b}).outputs[0]
        ed=lambda v,a,b:t.add('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP',inp={0:v,1:a,2:b,3:0,4:1}).outputs[0]
        side=M('MULTIPLY',ed(sx.outputs[0],0,.10),ed(M('SUBTRACT',1,sx.outputs[0]),0,.10)) if kind not in ('flameB','smokeB') else M('MULTIPLY',ed(sx.outputs[0],0,.05),ed(M('SUBTRACT',1,sx.outputs[0]),0,.05)); vert=M('MULTIPLY',ed(M('SUBTRACT',1,sx.outputs[1]),0,.18),ed(sx.outputs[1],0,bot if bot is not None else (.05 if 'flame' in kind else .05))); 
        if kind=='smokeB': vert=M('MULTIPLY',ed(M('SUBTRACT',1,sx.outputs[1]),0,.30),ed(sx.outputs[1],0,.25))
        ero=None
        if 'flame' in kind and bot is not None and bot>.1: ero=M('MULTIPLY',M('SUBTRACT',1,ed(sx.outputs[1],.02,bot)),.95); vert=ed(M('SUBTRACT',1,sx.outputs[1]),0,.18)
        k=M('MULTIPLY',side,vert); op=t.add('ShaderNodeValue'); op.name='OP'; op.outputs[0].default_value=1; k=M('MULTIPLY',k,op.outputs[0])
        if 'flame' in kind:
            burn=sp.outputs[0] if ero is None else M('MAXIMUM',M('SUBTRACT',sp.outputs[0],ero),0)
            cr=t.add('ShaderNodeValToRGB',inp={0:burn}); e=cr.color_ramp.elements; pts=[(0,(0,0,0)),(.05,(.018,.0016,0)),(.15,(.085,.012,0)),(.32,(.22,.050,0)),(.55,(.42,.135,.0)),(.80,(.66,.28,.002)),(1,(1,.50,.02))]; e[0].position=0; e[0].color=(0,0,0,1); e[1].position=1; e[1].color=pts[-1][1]+(1,)
            for p,c in pts[1:-1]: x=e.new(p); x.color=c+(1,)
            em=t.add('ShaderNodeEmission',inp={0:cr.outputs[0],1:M('MULTIPLY',k,strength)}); ab=M('MULTIPLY',M('MULTIPLY',burn,k),.65); tr=t.add('ShaderNodeBsdfTransparent',inp={0:t.add('ShaderNodeCombineColor',inp={i:M('SUBTRACT',1,ab) for i in range(3)}).outputs[0]}); t.link(t.add('ShaderNodeAddShader',inp={0:em.outputs[0],1:tr.outputs[0]}).outputs[0],t.out.inputs[0])
        else:
            a=M('MINIMUM',M('MULTIPLY',M('POWER',sp.outputs[1],gam),dens),1.0); a=M('MULTIPLY',a,k); V=lambda op,x,y:t.add('ShaderNodeVectorMath',operation=op,inp={0:x,1:y}).outputs[0]; g=t.add('ShaderNodeMapRange',inp={0:sx.outputs[1],1:0,2:gh,3:1,4:0}).outputs[0]; g=M('MULTIPLY',g,g)
            c=V('ADD',V('ADD',t.add('ShaderNodeCombineXYZ',inp={0:amb[0],1:amb[1],2:amb[2]}).outputs[0],t.add('ShaderNodeVectorMath',operation='SCALE',inp={0:sun,3:sp.outputs[2]}).outputs[0]),t.add('ShaderNodeVectorMath',operation='SCALE',inp={0:glow,3:g}).outputs[0]); em=t.add('ShaderNodeEmission',inp={0:c,1:1}); t.link(t.add('ShaderNodeMixShader',inp={0:a,1:t.add('ShaderNodeBsdfTransparent').outputs[0],2:em.outputs[0]}).outputs[0],t.out.inputs[0])
        try: m.cycles.emission_sampling='NONE'
        except Exception: pass
        return m,iu,op,len(fs)
    def add(s,kind,loc,w,h,off=0,speed=1,strength=2.5,dens=1.3,amb=(.05,.052,.06),sun=(.50,.45,.38),glow=(0,0,0),gh=.6,gam=.8,face='cam',yaw=0,lean=0,flip=False,once=None,name=None,sky=False,bot=None):
        '''loc = middle of the bottom edge; face='cam' turns round the vertical to the camera, 'full' looks right at it'''
        n=name or f'fx{len(s.P)}'; m,iu,op,N=s._mat(n,kind,strength,dens,amb,sun,glow,gh,None,gam,bot); V=[(-w/2,0,0),(w/2,0,0),(w/2,0,h),(-w/2,0,h)]; o=mesh(n,V,[(0,1,2,3)],m); u=o.data.uv_layers.new(name='UVMap'); a,b=(1,0) if flip else (0,1); u.data.foreach_set('uv',[a,0,b,0,b,1,a,1]); o.location=loc; o.visible_shadow=False; o.visible_diffuse=False; o.visible_volume_scatter=False; d=dict(o=o,iu=iu,op=op,N=N,off=off,speed=speed,face=face,yaw=yaw,lean=lean,once=once,loc=np.array(loc,float),k=1.0); s.P.append(d); return d
    def set(s,t,f=None):
        '''t seconds; the scene frame must already be set'''
        sc=bpy.context.scene; cam=sc.camera.matrix_world.translation; f=sc.frame_current if f is None else f
        for d in s.P:
            o=d['o']; q=(t-d['once'])*30*d['speed'] if d['once'] is not None else t*30*d['speed']+d['off']; 
            if d['once'] is not None: vis=0<=q<d['N']-1; o.hide_render=not vis; q=min(max(q,0),d['N']-1)
            want=int(q)%d['N']; d['iu'].frame_offset=want-((f-1)%d['N']); d['op'].outputs[0].default_value=d['k']
            v=cam-Vector(d['loc']); 
            if d['face']=='cam': o.rotation_euler=(d['lean'],0,math.atan2(v.y,v.x)+math.pi/2)
            elif d['face']=='full': q_=v.to_track_quat('-Y','Z'); o.rotation_mode='QUATERNION'; o.rotation_quaternion=q_
            else: o.rotation_euler=(d['lean'],0,math.radians(d['yaw']))
        for e in s.E: e.set(t,cam)
        for l,e0,sd,sp in s.L: l.data.energy=e0*flick(t*sp,sd)
    def light(s,loc,energy,size=.6,col=(1,.47,.15),look=None,seed=0,speed=1,shape='DISK'):
        if look is None: l=bpy.data.lights.new('fire','POINT'); l.shadow_soft_size=size
        else: l=bpy.data.lights.new('fire','AREA'); l.size=size; l.shape=shape
        l.energy=energy; l.color=col; o=link(bpy.data.objects.new('fire',l)); o.location=loc; 
        if look is not None: o.rotation_euler=(Vector(loc)-Vector(look)).to_track_quat('Z','Y').to_euler()
        try: o.visible_glossy=False if look is None else True
        except Exception: pass
        s.L.append((o,energy,seed,speed)); return o
    def embers(s,box,n=160,rate=1,up=1.6,size=.005,seed=0,strength=26,wind=(.3,0,0),life=2.6): e=Embers(box,n,up,size,seed,strength,wind,life); s.E.append(e); return e
def flick(t,seed=0):
    r=1+.16*math.sin(t*11.3+seed*2.1)+.11*math.sin(t*17.9+seed*5.3+1)+.08*math.sin(t*29.7+seed*3.7+2)+.07*math.sin(t*5.1+seed); return max(.45,r)
class Embers:
    def __init__(s,box,n,up,size,seed,strength,wind,life):
        r=np.random.default_rng(seed); s.n=n; s.b=np.array(box,float); s.p0=s.b[0]+(s.b[1]-s.b[0])*r.random((n,3)); s.ph=r.random(n); s.life=life*r.uniform(.6,1.3,n); s.up=up*r.uniform(.6,1.5,n); s.sz=size*r.uniform(.45,1.5,n)**1.3; s.w=np.array(wind,float); s.a=r.uniform(0,6.28,(n,6)); s.fr=r.uniform(.6,2.0,(n,3))
        me=bpy.data.meshes.new('embers'); F=(np.arange(n)[:,None]*4+np.arange(4)[None]); me.from_pydata(np.zeros((n*4,3)).tolist(),[],F.tolist()); s.at=me.attributes.new('e','FLOAT','POINT'); s.o=link(bpy.data.objects.new('embers',me)); m,t=newmat('embers'); t.n.remove(t.b); a=t.add('ShaderNodeAttribute',attribute_name='e').outputs['Fac']; c=t.add('ShaderNodeMix',data_type='RGBA',inp={0:a,6:(1,.12,.01,1),7:(1,.55,.16,1)}).outputs[2]; em=t.add('ShaderNodeEmission',inp={0:c,1:t.add('ShaderNodeMath',operation='MULTIPLY',inp={0:a,1:strength}).outputs[0]}); t.link(em.outputs[0],t.out.inputs[0]); me.materials.append(m); s.o.visible_shadow=False; s.o.visible_diffuse=False
        try: m.cycles.emission_sampling='NONE'
        except Exception: pass
        s.burst=None
    def pos(s,t):
        u=((t/s.life+s.ph)%1); a=u*s.life; sw=lambda k:np.sin(a*s.fr[:,k]*4+s.a[:,k])*.16*(1+a)+np.sin(a*s.fr[:,k]*9+s.a[:,k+3])*.05; p=s.p0+np.stack([sw(0)+s.w[0]*a,sw(1)+s.w[1]*a,s.up*a*(1-.12*a)+sw(2)*.5+s.w[2]*a],1); return p,u
    def set(s,t,cam):
        p,u=s.pos(t); q,_=s.pos(t-.022); d=p-q; bad=np.linalg.norm(d,axis=1)>.4; d[bad]=[0,0,.01]; L=np.linalg.norm(d,axis=1,keepdims=True)+1e-6; T=d/L; v=np.array(cam)-p; v/=np.linalg.norm(v,axis=1,keepdims=True); N=np.cross(T,v); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-6; br=np.clip(1.15-u,0,1)*np.clip(u*8,0,1)*(.65+.35*np.sin(t*23+s.a[:,0]*3)); near=np.clip((np.linalg.norm(np.array(cam)-p,axis=1)-.9)/.8,0,1); br=br*near; w=s.sz[:,None]*np.clip(br*1.6,.0,1)[:,None]; l=np.maximum(L*.9,s.sz[:,None]*1.1)*np.clip(br*1.6,0,1)[:,None]; V=np.stack([p-T*l,p-N*w,p+T*l,p+N*w],1).reshape(-1,3); s.o.data.vertices.foreach_set('co',V.astype(np.float32).ravel()); s.at=s.o.data.attributes['e']; s.at.data.foreach_set('value',np.repeat(br,4).astype(np.float32)); s.o.data.update()
