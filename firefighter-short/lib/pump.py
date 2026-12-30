# horse-drawn manual fire pump of 1878: red body, gold lettering, spoked wheels, copper air dome, long pump handles, hose reel
from street import *
def wheel(R,name,parent,loc,turn_=0):
    e=link(bpy.data.objects.new(name,None)); e.parent=parent; e.location=loc; e.rotation_euler=(0,math.radians(turn_),0); red=paint('pump_red',(.30,.012,.010),wear=.6,rough=.30); I=iron(); B=brass(); n=72
    def ring(prof): th=np.linspace(0,2*np.pi,n,endpoint=False); V=np.concatenate([np.stack([r*np.cos(th),0*th+y,r*np.sin(th)],1) for r,y in prof]); m=len(prof); return V,[[i*n+j,((i+1)%m)*n+j,((i+1)%m)*n+(j+1)%n,i*n+(j+1)%n] for i in range(m) for j in range(n)]
    add(name+'_rim',[ring([(R-.075,-.020),(R-.070,-.026),(R-.018,-.030),(R-.012,-.026),(R-.012,.026),(R-.018,.030),(R-.070,.026),(R-.075,.020)])]+[mv(turn([(.05,.017),(.10,.021),(.16,.016),(R-.16,.013),(R-.10,.018),(R-.065,.020)],14,'z'),TR(0,0,0,ry=360/12*k)) for k in range(12)],red,parent=e); add(name+'_tyre',[ring([(R-.012,-.029),(R-.001,-.029),(R,-.025),(R,.025),(R-.001,.029),(R-.012,.029)])],I,parent=e)
    add(name+'_hub',[turn([(-.085,.0001),(-.085,.034),(-.080,.040),(-.05,.044),(-.045,.066),(-.03,.074),(.03,.074),(.045,.066),(.05,.050),(.075,.047),(.078,.0001)],36,'y')],red,parent=e); add(name+'_cap',[turn([(-.118,.0001),(-.117,.018),(-.110,.027),(-.088,.030),(-.084,.036),(-.080,.036),(-.080,.0001)],30,'y'),turn([(-.052,.0445),(-.052,.0475),(-.046,.0475),(-.046,.0445)],40,'y')],B,parent=e)
    add(name+'_line',[mv(turn([(R*.34,.0168),(R*.34,.0182),(R*.36,.0182),(R*.36,.0168)],16,'z'),TR(0,0,0,ry=30*k)) for k in range(12)],gilt(),parent=e); return e
def copper(): return once('p_copper',lambda:metal('p_copper',(.78,.33,.16),.20,.35,7,dents=.5))
def pump(loc=(4.3,2.7,.0),yaw=8):
    r=link(bpy.data.objects.new('pump',None)); r.location=loc; r.rotation_euler=(0,0,math.radians(yaw)); red=paint('pump_red',(.30,.012,.010),wear=.6,rough=.30); I=iron(); B=brass(); G=gilt(); W=wood('pump_wood','weathered_brown_planks',(.80,.52,.30),1.2,coat=.3); C=copper(); L=bleather()
    # body: tapered tank with panel frames (side facing -Y carries the lettering)
    P=[mv(rbox(2.05,.86,.50,.025),TR(0,0,.98)),mv(rbox(2.16,.96,.055,.018),TR(0,0,1.255)),mv(rbox(2.12,.92,.05,.016),TR(0,0,.735)),mv(rbox(.52,.80,.30,.02),TR(-1.22,0,1.02)),mv(rbox(.60,.90,.045,.015),TR(-1.24,0,1.19))]
    for sy in (-1,1): P+=[mv(rbox(1.92,.022,.05,.006),TR(0,sy*.436,z)) for z in (.80,1.165)]+[mv(rbox(.05,.022,.36,.006),TR(x,sy*.436,.982)) for x in (-.94,-.52,.52,.94)]
    add('pump_body',P,red,parent=r); P=[]
    for sy in (-1,1):
        for x0,x1 in ((-.915,-.545),(-.495,.495),(.545,.915)): P+=[mv(rbox(x1-x0,.004,.007,.001,1),TR((x0+x1)/2,sy*.4375,z)) for z in (.838,1.128)]+[mv(rbox(.007,.004,.29,.001,1),TR(x,sy*.4375,.983)) for x in (x0,x1)]
    add('pump_gold',P,G,parent=r)
    text('FIRE BRIGADE',.112,(0,-.4385,1.055),G,r,.003,'Playfair',bevel=.0012); text('1878',.150,(0,-.4385,.920),G,r,.003,'Playfair',bevel=.0014,space=1.1)
    text('No 4',.085,(-.73,-.4385,.985),G,r,.003,'Playfair',bevel=.001); text('No 4',.085,(.73,-.4385,.985),G,r,.003,'Playfair',bevel=.001)
    # chassis, springs, axles
    P=[mv(rbox(3.3,.07,.10,.012),TR(-.12,y,.66)) for y in (-.32,.32)]+[mv(rbox(.09,1.02,.09,.012),TR(x,0,.60)) for x in (-1.12,.92)]; add('pump_frame',P,red,parent=r); P=[]
    for x,z in ((-1.12,.44),(.92,.55)):
        P.append(mv(turn([(-.66,.0001),(-.66,.022),(.66,.022),(.66,.0001)],16,'y'),TR(x,0,z)))
        for y in (-.40,.40):
            for k in range(4): a=np.linspace(-1,1,17); q=.30-.05*k; pts=np.stack([a*q,0*a,.055*(1-a*a)+.011*k],1); v,f,_=tube(pts,.011,8,vscale=1); v[:,1]*=2.6; P.append(mv((v,f.tolist()),TR(x,y,z+.02)))
    add('pump_iron',P,I,parent=r)
    s=r; r['w']=0; s_=[]
    for x,z,R in ((-1.12,.44,.44),(.92,.55,.55)):
        for y in (-.62,.62): w=wheel(R,'wheel',r,(x,y,z),turn_=11*(x+y)); w.rotation_euler[2]=0 if y<0 else math.pi; s_.append(w)
    # pump: two brass cylinders, copper dome, rocking beam with long wooden handles
    cy=turn([(0,.0001),(0,.115),(.02,.12),(.05,.12),(.06,.098),(.30,.095),(.31,.115),(.35,.115),(.36,.06),(.40,.05),(.40,.0001)],44); add('pump_cyl',[mv(cy,TR(x,0,1.28)) for x in (-.33,.33)]+[mv(turn([(0,.0001),(0,.15),(.03,.155),(.05,.14),(.06,.0001)],44),TR(0,0,1.28))]+[mv(turn([(.0,.0001),(0,.030),(.03,.034),(.05,.022),(.075,.020),(.085,.030),(.10,.0001)],24),TR(0,0,1.94))],B,parent=r)
    add('pump_dome',[mv(turn([(0,.10),(.04,.115),(.14,.150),(.26,.168),(.38,.165),(.48,.140),(.56,.090),(.60,.040),(.61,.0001)],56),TR(0,0,1.34))],C,parent=r); add('pump_band',[mv(turn([(.30,.168),(.30,.174),(.33,.174),(.33,.168)],56),TR(0,0,1.34))],B,parent=r)
    bm=link(bpy.data.objects.new('beam',None)); bm.parent=r; bm.location=(0,0,1.52); r2=bm; P=[mv(rbox(1.5,.045,.07,.01),TR(0,sy*.24,0)) for sy in (-1,1)]+[mv(rbox(.05,.62,.05,.01),TR(x,0,0)) for x in (-.72,.72)]+[mv(turn([(-.30,.0001),(-.30,.03),(.30,.03),(.30,.0001)],20,'y'),TR(0,0,0))]; add('beam_i',P,I,parent=bm); add('beam_w',[mv(turn([(-.92,.0001),(-.92,.022),(-.90,.027),(0,.024),(.90,.027),(.92,.022),(.92,.0001)],20,'y'),TR(x,0,.02)) for x in (-.80,.80)],W,parent=bm); r['beam']=bm.name; bm.rotation_euler[1]=math.radians(7)
    # hose reel at the back
    rl=[mv(turn([(-.36,.0001),(-.36,.10),(-.34,.10),(-.34,.30),(-.325,.31),(-.31,.30),(-.31,.105),(.31,.105),(.31,.30),(.325,.31),(.34,.30),(.34,.10),(.36,.10),(.36,.0001)],44,'y'),TR(1.42,0,1.18))]; add('reel',rl,red,parent=r); V=[]; k=0; P=[]
    for lay,(R,ny) in enumerate(((.135,11),(.185,10),(.232,11))):
        a=np.linspace(0,2*np.pi*ny,ny*26); y=-.285+.57*a/a[-1]; y=y if lay%2==0 else -y; q=np.stack([1.42+R*np.cos(a),y,1.18+R*np.sin(a)],1); v,f,_=tube(q,.0265,9); P.append((v,f.tolist()))
    add('reel_hose',P,cloth('reel_canvas','rough_linen',(.50,.40,.26),12,sat=.4),parent=r); add('reel_arm',[mv(rbox(.05,.05,.50,.01),TR(1.30,sy*.39,.98,ry=28)) for sy in (-1,1)],I,parent=r)
    # drawbar, lamps, buckets, seat cushion
    q=catmull([[-1.40,0,.60],[-1.8,0,.56],[-2.4,0,.40],[-2.95,0,.20],[-3.15,0,.13]],8); v,f,_=tube(q,.032,14); add('drawbar',[(v,f.tolist()),mv(rbox(.06,.62,.05,.012),TR(-3.05,0,.19))],W,parent=r); add('seat',[mv(rbox(.46,.78,.09,.035),TR(-1.24,0,1.255))],L,parent=r)
    for sy in (-1,1):
        P=[mv(turn([(0,.0001),(0,.055),(.02,.060),(.03,.050),(.15,.050),(.16,.062),(.18,.055),(.22,.030),(.24,.034),(.25,.018),(.27,.0001)],28),TR(-1.0,sy*.56,1.30)),mv(rbox(.02,.12,.02,.004),TR(-1.0,sy*.50,1.33))]; add('lamp',P,B,parent=r)
    P=[]; 
    for x in (-.70,-.40,.40,.70): P.append(mv(turn([(.0,.0001),(.0,.085),(.012,.088),(.20,.112),(.205,.116),(.215,.112),(.21,.105),(.03,.080)],28),TR(x,.60,.80)))
    add('leather_buckets',P,once('bk_leather',lambda:leather('bk_leather',base=(.075,.030,.016),worn=(.26,.13,.07),rough=.35,scale=4)),parent=r)
    return r
