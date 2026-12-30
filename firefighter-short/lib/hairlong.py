# hairlong.py: long hair as real strands. They lie on the head's hair shape and bend with the body every frame (update())
import bpy,numpy as np
from scipy.spatial import cKDTree
from hair import head_rest,blur,_ss,_nz
from core import newmat
class LongHair:
    def __init__(s,ch,n=24000,seed=3,K=12,name='long_hair',hl=([128,138.7,150.7,156,163.3,168.0,168.7,175],[13.5,12.8,5.0,3.3,0.0,-3.4,-4.6,-4.6]),lum=92,yc=5.):
        o=s.o=ch['mesh']; mats=[m.name if m else '' for m in o.data.materials]; fi=[i for i,q in enumerate(mats) if q.endswith('_face')][0]; oi=[i for i,q in enumerate(mats) if q.endswith('_op')][0]
        V,N,T,U,MI=head_rest(o); k=np.where(MI==fi)[0]; Tk=T[k]; Uk=U[k]; im=[x.image for x in o.data.materials[fi].node_tree.nodes if x.type=='TEX_IMAGE' and x.image and '_head_' in x.image.name and 'normal' not in x.image.name and 'specular' not in x.image.name][0]; w,h=im.size; px=np.zeros(w*h*4,np.float32); im.pixels.foreach_get(px); px=px.reshape(h,w,4)[...,:3]; Lm=blur((px@np.array([.3,.59,.11],np.float32)).astype(np.float64),7)*255
        rng=np.random.default_rng(seed); P=V[Tk]; A=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1)/2; M=260000; i=rng.choice(len(Tk),M,p=A/A.sum()); a,b=rng.random((2,M)); q=a+b>1; a[q]=1-a[q]; b[q]=1-b[q]; W=np.stack([1-a-b,a,b],1)[...,None]; p=(P[i]*W).sum(1); nn=_nz((N[Tk[i]]*W).sum(1)); uv=(Uk[i]*W).sum(1); X=np.clip((uv[:,0]*w).astype(int),0,w-1); Y=np.clip((uv[:,1]*h).astype(int),0,h-1); L=Lm[Y,X]; c=px[Y,X]
        yh=np.interp(p[:,2],*hl); out=np.where(p[:,2]<152,nn[:,1]>-.25,(nn[:,0]*p[:,0]+nn[:,1]*(p[:,1]-yc)+nn[:,2]*np.maximum(p[:,2]-160,0))>0); ok=out&(p[:,1]>yh)&((L<lum)|(p[:,1]>yh+3)); S=p[ok]; Sn=nn[ok]; St=k[i[ok]]; Sc=c[ok]; tree=cKDTree(S)
        q=rng.choice(len(S),n,replace=False); p=S[q]; nr=Sn[q]; col=Sc[q]
        # streaks: which lock a strand belongs to, around the head
        cy=np.interp(p[:,2],[128,145,155,165],[17,15,8,yc]); th=np.arctan2(p[:,0],p[:,1]-cy)+.10*np.sin(p[:,2]*.35+p[:,0]*.4); lk=np.floor(th/(2*np.pi/120)).astype(int)%120; r1,r2,r3=rng.random((3,120)); r1=.55*r1+.45*np.roll(r1,1)
        Ln=rng.uniform(8,16,n)*np.where(p[:,2]>166,.95,1); Ln=np.minimum(Ln,np.maximum(p[:,2]-(125.5+5*rng.random(n)),3.0)); fly=rng.random(n)<.03; lift=.05+.24*r1[lk]+.16*rng.random(n); lift[fly]+=rng.uniform(.2,.7,fly.sum())
        dev=rng.normal(0,.10,n)+.16*(r2[lk]-.5)+np.where(fly,rng.normal(0,.22,n),0); C=np.zeros((K,n,3)); C[0]=p-nr*.03; q_=p.copy(); step=Ln/(K-1); tl=None
        for j in range(1,K):
            w_=_ss(170,160,q_[:,2])[:,None]; D=np.concatenate([np.zeros((n,1)),(1-w_)+.40*w_,-(.05*(1-w_)+1.0*w_)],1); t=_nz(D-nr*(D*nr).sum(1,keepdims=True)); t=_nz(t+np.cross(nr,t)*dev[:,None]); 
            if tl is not None: t=_nz(t*.6+tl*.4)
            und=nr[:,2]<-.55; t=np.where(und[:,None],tl if tl is not None else t,t); q_=q_+t*step[:,None]; dd,ii=tree.query(q_); off=((q_-S[ii])*Sn[ii]).sum(1); on=(dd<1.2)&~und; q_=q_-Sn[ii]*(off*on)[:,None]; nr=np.where(on[:,None],_nz(nr*.35+Sn[ii]*.65),nr); tl=t; u=j/(K-1); s_=-q_[:,2]*.8+q_[:,1]*.6; amp=(.10+.34*r3[lk])*_ss(166,150,q_[:,2])*u**.6
            C[j]=q_+nr*(lift*np.sin(np.pi*min(u*1.15,1)*.5+.1)*(1-.35*u))[:,None]+np.cross(nr,t)*(amp*np.sin(2*np.pi*s_/(6.0+3.5*r2[lk])+6.3*r1[lk]))[:,None]
        C[1:-1]=C[1:-1]*.5+(C[:-2]+C[2:])*.25; s.K=K;s.n=n; pts=C.transpose(1,0,2).reshape(-1,3); from wear import weights_from; arm=s.arm=ch['arm']; R0=np.array(arm.matrix_world.inverted()@o.matrix_world); s.p=pts@R0[:3,:3].T+R0[:3,3]; W=weights_from(ch['sk'],s.p,6); g=ch['sk'].g; s.b=[i for i in range(len(g)) if W[:,i].max()>.01]; s.g=[g[i] for i in s.b]; s.W=W[:,s.b]; s.W/=s.W.sum(1,keepdims=True); s.sc=None
        cu=bpy.data.hair_curves.new(name); cu.add_curves([K]*n); r=np.repeat(rng.uniform(.8,1.2,n)[:,None],K,1)*np.interp(np.linspace(0,1,K),[0,.15,.6,1],[.012,.024,.022,.006])[None]; ra=cu.attributes.get('radius') or cu.attributes.new('radius','FLOAT','POINT'); ra.data.foreach_set('value',r.reshape(-1).astype(np.float32))
        lin=np.where(col<.04045,col/12.92,((col+.055)/1.055)**2.4); base=np.array([.115,.058,.027]); cc=(lin*.35+base*.65)*(.62+.75*r1[lk])[:,None]*rng.uniform(.75,1.3,n)[:,None]; tc=cu.attributes.new('tint','FLOAT_COLOR','CURVE'); tc.data.foreach_set('color',np.concatenate([cc,np.ones((n,1))],1).reshape(-1).astype(np.float32))
        mt,t_=newmat(name); at=t_.add('ShaderNodeAttribute',attribute_name='tint'); t_.link(at.outputs[0],t_.b.inputs['Base Color']); t_.b.inputs['Roughness'].default_value=.40; t_.b.inputs['Specular IOR Level'].default_value=.45; cu.materials.append(mt)
        s.ob=bpy.data.objects.new(name,cu); bpy.context.scene.collection.objects.link(s.ob)
        import bmesh; me=o.data; bm=bmesh.new(); bm.from_mesh(me); uvl=bm.loops.layers.uv.active; g=[]
        for f in bm.faces:
            if f.material_index==oi: 
                z=np.mean([l.vert.co.z for l in f.loops]); y=np.mean([l.vert.co.y for l in f.loops])
                if not(y<0 and 156<z<166): g.append(f)                          # the eyelashes stay
        bmesh.ops.delete(bm,geom=g,context='FACES_ONLY'); bm.to_mesh(me); bm.free(); me.update(); ch['long']=s; print('info long hair',n,'strands; cards removed',len(g)); print('info bones',s.g)
    def update(s):
        bpy.context.view_layer.update(); pb=s.arm.pose.bones; P=np.zeros_like(s.p)
        for i,g in enumerate(s.g): M=np.array(pb[g].matrix@s.arm.data.bones[g].matrix_local.inverted()); P+=s.W[:,i:i+1]*(s.p@M[:3,:3].T+M[:3,3])
        W=np.array(s.arm.matrix_world); P=P@W[:3,:3].T+W[:3,3]; d=s.ob.data; d.attributes['position'].data.foreach_set('vector',P.reshape(-1).astype(np.float32))
        if s.sc is None: s.sc=np.linalg.norm(W[:3,0]); r=np.zeros(len(P),np.float32); d.attributes['radius'].data.foreach_get('value',r); d.attributes['radius'].data.foreach_set('value',r*s.sc)
        d.update_tag()
