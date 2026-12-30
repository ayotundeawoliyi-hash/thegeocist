from kit import *
_M={}
def sticky(m):
    '''the leather grain follows the shape at rest, so it does not swim when the shaft bends'''
    t=m.node_tree
    for n in list(t.nodes):
        if n.type=='TEX_COORD':
            a=t.nodes.new('ShaderNodeAttribute'); a.attribute_name='rest'
            for l in list(n.outputs['Object'].links): t.links.new(a.outputs['Vector'],l.to_socket)
    return m
def rest(o):
    me=o.data; V=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',V); a=me.attributes.get('rest') or me.attributes.new('rest','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',V); return V.reshape(-1,3)
def bend(e,shin,lo=.070,hi=.138):
    '''the shaft above the ankle follows the shin (shin = empty that sits exactly like e at rest and is carried by the calf)'''
    for o in e.children:
        if o.type!='MESH' or o.name.startswith('boot_so'): continue
        V=rest(o); t=np.clip((V[:,2]-lo)/(hi-lo),0,1); w=np.round(t*t*(3-2*t)*40)/40; g=o.vertex_groups.new(name='shaft')
        for q in np.unique(w):
            if q>0: g.add(np.where(w==q)[0].tolist(),float(q),'REPLACE')
        m=o.modifiers.new('shaft','HOOK'); m.object=shin; m.vertex_group='shaft'; m.falloff_type='NONE'; m.strength=1.0; m.matrix_inverse=Matrix()
def mats():
    if not _M:
        _M['up']=leather('boot_leather',base=(.062,.030,.017),worn=(.34,.19,.10),dust=.50,dustz=(.012,.07),rough=.40,wear=1.15); _M['so']=leather('boot_sole',base=(.055,.034,.022),worn=(.20,.14,.09),dust=.8,dustz=(0,.03),rough=.7)
        for m_ in _M.values(): sticky(m_)
        _M['st']=plain('boot_stitch',(.42,.33,.20),.8); _M['ey']=metal('boot_eyelet',(.60,.42,.19),.35,.5,60); _M['la']=sticky(cloth('boot_lace','hessian_230',(.42,.30,.19),30,bump=1.0))
    return _M
def boot(name='bootA',mirror=False,laced=5,untied=False):
    '''returns an empty (ankle on the ground) with all boot parts under it; toe points to +x, metres'''
    M=mats(); z=np.load(S+'/bl/fire/gen/'+name+'.npz'); obs=[npmesh('boot_up',z['vu'],z['fu'],M['up']),npmesh('boot_so',z['vs'],z['fs'],M['so'])]
    C=[];A=[]
    for i in range(int(z['nseam'])):
        s=z[f'seam{i}']; q,T,N=s[:,:3],s[:,3:6],s[:,6:9]; T=T/np.linalg.norm(T,axis=1,keepdims=True); B=np.cross(N,T); C.append(q+N*.02); A.append(np.stack([T*.125,B*.04,N*.045],2))
    obs.append(spheres('boot_st',np.concatenate(C),1,M['st'],seg=6,rings=4,axes=np.concatenate(A)))
    ey,en=z['ey'],z['en']; V=[];F=[];k=0
    for p,n in zip(ey,en):
        a=np.cross(n,[0,0,1.]); a/=np.linalg.norm(a); b=np.cross(n,a); th=np.linspace(0,2*np.pi,20,endpoint=False); ring=p+n*.05+.27*(np.cos(th)[:,None]*a+np.sin(th)[:,None]*b); v,f,_=tube(ring,.095,8,closed=True); V.append(v); F.append(f+k); k+=len(v)
    obs.append(npmesh('boot_ey',np.concatenate(V),np.concatenate(F),M['ey']))
    L=ey[0::2]; Rr=ey[1::2]; nL=en[0::2]; nR=en[1::2]; r=.15; W=[]
    def seg(p,np_,q,nq,lift,over):
        m=(p+q)/2+np.array([.55,0,.45])*lift; return catmull([p-np_*.15,p+np_*.12+(q-p)*.04,m+over*np.array([.12,0,.10]),q+nq*.12+(p-q)*.04,q-nq*.15],8)
    W.append(seg(L[0],nL[0],Rr[0],nR[0],.55,0))
    for i in range(laced-1): W.append(seg(L[i],nL[i],Rr[i+1],nR[i+1],.75,.0)); W.append(seg(Rr[i],nR[i],L[i+1],nL[i+1],.75,1.6))
    top=(L[laced-1]+Rr[laced-1])/2+np.array([1.15,0,.55]); 
    W.append(catmull([L[laced-1]-nL[laced-1]*.1,L[laced-1]+nL[laced-1]*.15,top+[0,-.25,0]],8)); W.append(catmull([Rr[laced-1]-nR[laced-1]*.1,Rr[laced-1]+nR[laced-1]*.15,top+[0,.25,0]],8))
    if not untied:
        for sg in (-1,1):
            W.append(catmull([top,top+[.9,sg*1.6,.5],top+[1.1,sg*3.4,-.7],top+[.6,sg*4.2,-2.2],top+[.5,sg*3.0,-2.0],top+[.4,sg*1.2,-.5],top+[.15,0,0]],9))
            W.append(catmull([top,top+[1.0,sg*.9,-.4],top+[1.6,sg*1.9,-2.4],top+[1.7,sg*2.5,-4.6],top+[2.2,sg*2.9,-6.0]],9))
        W.append(catmull([top+[-.1,-.38,.05],top+[.35,-.2,.2],top+[.42,.2,.12],top+[-.05,.38,-.05]],6))
    else:
        for sg,e in ((-1,[[1.2,-.8,-.3],[2.4,-2.6,-2.6],[4.2,-4.4,-6.2],[6.0,-6.4,-11.4],[8.4,-8.0,-14.9],[11.5,-8.6,-15.1]]),(1,[[1.0,.9,-.4],[1.8,2.8,-2.2],[2.6,4.9,-6.0],[2.0,6.3,-11.2],[.2,8.2,-14.6],[-3.0,9.4,-15.0]])): W.append(catmull([top]+[top+np.array(q) for q in e],9))
    V=[];F=[];U=[];k=0
    for w in W: v,f,uv=tube(w,r,8,vscale=1); V.append(v);F.append(f+k);U.append(uv);k+=len(v)
    obs.append(npmesh('boot_la',np.concatenate(V),np.concatenate(F),M['la']))
    e=link(bpy.data.objects.new('boot',None))
    for o in obs: o.parent=e; rest(o)
    if mirror: e.scale=(1,-1,1)
    return e
