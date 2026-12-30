# fx.py: every sound effect of "The Firefighter Who Needed Someone Else to Breathe", as a timestamped list (see ../sfx_timeline.md).
import sys,json; sys.path[:0]=['/work/bl/fire/snd/src','/work/bl/fire/snd']
from tools import *; import tools; from contacts import falls
S='/work/bl/fire/snd/'; DUR=1982/30; LOOP=DUR; N=int(round(DUR*SR)); Q.clear()
FEET={}; [FEET.update(json.load(open(S+'feet_%s.json'%w))) for w in('hall','party','night') if os.path.exists(S+'feet_%s.json'%w)]
LOUD=('the roof comes down','CRACK: a big roof beam breaks','the last stomp')
far=lambda x,cut=1600,lo=110: hp(lp(np.concatenate([x,np.zeros(ns(.05))]),cut),lo)      # the same sound from far away
sm=lambda *p: (lambda t: float(np.interp(t,[a for a,_ in p],[b for _,b in p])))
FIX=dict(S14=[31.92,32.33,32.82,33.31,33.80],S23=[49.77,50.09,50.41,50.69,51.01,51.28],S24a=[51.63,51.92])      # read by eye from the foot tracks: stairs and running
def steps(shot,who,f,name,lv,pan=0.,room=.14,t0=-1,t1=99,extra=()):
    T=FIX[shot] if shot in FIX and who=='F' else [t for t,sd,v in falls(FEET[shot],who)] if shot in FEET else []
    for i,t in enumerate(sorted(list(T)+list(extra))):
        if t0<=t<=t1: cue(t,name,f(i),lv+R.uniform(-1,1),pan(t) if callable(pan) else pan,room,'peak','foley')
# ═ A · the heartbeat: every stomp of the kid ═
def kick(k,t,lv,w=1.,wind=.42,cut=None,pan=0.,room=.10,name='stomp on the bellows'): x=stomp(k,w,wind); x=far(x,cut) if cut else x; cue(t,name,x,lv,pan,room)
L2=sm((3.0,-21.3),(4.6,-25.5),(6.1,-33)); C2=sm((3.0,8000),(4.6,3200),(6.2,1200))
for k in range(0,8): kick(k,.4*k,-20.6,1.05)                                    # S01: boot in front of us, then his face
for k in range(8,16): kick(k,.4*k,L2(.4*k),1.,.42,C2(.4*k),0,.16)               # S02: we fly away from him along the hose
for k in range(22,26): kick(k,.4*k,-31,1.,.3,1700,.35,.30,'stomps across the street')      # S03a
for k in range(35,40): kick(k,.4*k,-20.4,1.05)                                  # S04b: his boots
for k in range(41,43): kick(k,.4*k,-21.0)                                       # S05b
for k in range(0,10):                                                           # more air: he goes faster
    t=16.8+.2667*(k+1); kick(k+1,t,-20.6 if t<17.72 else -22.6 if t<18.52 else -21.6,1.02,.55)
NL=sm((32,-21.0),(35,-21.4),(37,-22),(41,-21),(43.8,-20.4),(45.4,-19.6),(46.9,-18.6))
for k in range(80,118):
    t=.4*k
    if 38.25<t<40.88: continue
    kick(k,t,NL(t),1.05+.25*max(0,(t-43.8)/3.4),.42+.12*max(0,(t-43.8)/3.4),None,0.,.13+.05*(t>43.8))
cue(47.2,'the last stomp',add((stomp(0,1.4,.6),0,1.),(V('BDrumNewhit_v5*',0,d=1.,sp=.8,fout=.7),.170,.55)),-16.8,0,.34)
cue(47.30,'the bellows sink with one long sigh',env(peq(noise(.95,180,2600,1.2),430,7,1.1),[(0,0),(.08,1),(.35,.55),(.95,0)]),-27.5,0,.16,'start')
for k in range(-5,0): kick(k,LOOP+.4*k,-20.6,1.05)                                # S30: again, and into second 0.0
# his air, 40 metres of hose later
for k in range(16,22): cue(.4*k+.03,'a puff of air arrives in the helmet',puff(k),-27.5,0,.16)
for k in range(26,31): cue(.4*k+.03,'a puff of air arrives in the helmet',puff(k),-28,0,.16)
for k in range(31,35): cue(.4*k+.03,'a puff of air, inside the helmet',helm(puff(k),2600),-23.5,0,.03)
for k in(39,40,41): cue(.4*k+.03,'a puff of air arrives in the helmet',puff(k),-27.5,0,.14) if k>39 else None
for k in range(96,102): cue(.4*k+.03,'a puff of air, inside the helmet',helm(puff(k),2400),-21.8,0,.02)
# ═ B · the town claps along (every second stomp) ═
for j in range(0,8): t=.8*j; cue(t,'the town claps along',far(townclap(11),sm((0,7000),(3,6000),(6,1500))(t)),sm((0,-29),(3,-29),(6,-37))(t),.0,.26)
for j in(11,12): cue(.8*j,'claps across the street',far(townclap(9),2200),-35,.4,.34)
for j in(18,19): cue(.8*j,'the town claps along',townclap(10),-30,.05,.26)
for j in(21,22,23,24): cue(.8*j,'the town claps along',townclap(10),-30.5,.1,.26)
for j in(-2,-1): cue(LOOP+.8*j,'the whole town claps',townclap(16,.022,.45),-26.5,0,.30)
cue(0.0,'the whole town claps',townclap(16,.022,.45),-27.5,0,.30)
# ═ C · places ═
def birds(a,b,lv,pan,seed=0,src='4-223125-A-14'): cue(a,'sparrows',bed(src,a%2,b-a+a%2,None,1500,.6,.6),lv,pan,.22,'start','bed')
def fire_(a,b,lv,roar=1.,mid=.35,crack=1.,cut=None,pan=0.,room=.2,fi=.25,fo=.25,seed=1,name='fire'): x=fire(a%2.5,a%2.5+b-a,roar,mid,crack,8000,fi,fo,seed); cue(a,name,far(x,cut,40) if cut else x,lv,pan,room,'start','bed')
air_=lambda a,b,lv,src='3-117504-A-16',hi=2600: cue(a,'air of the street',bed(src,0,b-a,hi,90,.5,.5),lv,0,.1,'start','bed')
air_(0,6.6,-45); air_(8.7,10.4,-45); air_(13.7,15.8,-45); air_(16.4,19.8,-45); air_(20.2,31.9,-46); air_(61.0,LOOP,-46)
birds(.0,4.6,-43,-.5); birds(8.8,10.3,-42,.5,src='4-187769-A-14'); birds(13.8,15.7,-43,-.4,src='4-223127-A-14'); birds(26.4,31.7,-42,.45); birds(61.0,LOOP,-41,-.45,src='4-223125-A-14')
cue(3.6,'air rushes through the hose',add((env(peq(noise(3.0,160,2400,1.1),620,8,1.0),[(0,.0),(.6,.35),(2.1,.9),(2.6,1),(3.0,0)]),0,1.),(env(lp(noise(3.0,60,300),240),[(0,0),(2.4,1),(3,0)]),0,.6)),-30,0,.12,'start')
fire_(5.0,6.6,-31,1.,.45,.7,None,0,.3,1.1,.3,3,'the fire swallows the street'); fire_(6.15,8.9,-29.5,1.,.40,1.,None,0,.34,.35,.12,5); fire_(10.15,12.45,-30.5,1.,.36,1.,None,0,.34,.10,.12,7)
fire_(12.38,13.95,-34,1.,.3,.5,700,0,.05,.05,.06,9,'fire outside the leather helmet'); fire_(15.58,16.62,-31,1.,.36,1.,None,0,.34,.06,.10,11)
for a,b,lv,cut in((31.7,33.95,-35,1500),(33.85,35.4,-33,2400),(35.3,37.15,-29,None),(37.05,38.34,-26.5,None),(40.86,43.85,-32,3400),(43.75,47.25,-31,3000)): fire_(a,b,lv,1.,.45,.9,cut,.0,.30,.12,.10,int(a),'the warehouse burns')
cue(31.7,'night wind',bed('5-179496-A-16',0,15.6,1100,70,.5,.2),-40,-.2,.15,'start','bed')
fire_(38.28,40.94,-35.5,1.,.25,.4,520,0,.03,.03,.04,21,'the fire outside the leather helmet')
fire_(47.24,48.02,-47,1.,.3,.5,1100,0,.3,.05,.05,22,'silence: only a breath of fire'); fire_(48.0,49.7,-40,1.,.2,.3,480,0,.03,.05,.05,23,'the fire outside the leather helmet')
for a,b,lv,cut in((49.6,51.35,-27,None),(51.25,53.7,-31,3600),(53.55,54.85,-30,3800)): fire_(a,b,lv,1.,.45,1.,cut,.0,.30,.06,.10,int(a),'the warehouse burns')
fire_(54.8,57.4,-31,1.,.4,.9,None,0,.3,.5,.3,31,'the ruin burns'); fire_(57.25,61.3,-39,1.,.3,.8,2400,0,.3,.2,.8,32,'the ruin burns, quietly')
# ═ D · S02b–S05: the man on the other end ═
cue(7.35,'a beam cracks somewhere',far(wood_crack(R),3000),-32,.5,.5)
steps('S02b','F',board,'heavy boots on the old floor',-29.5,0,.26); steps('S03b','F',board,'heavy boots on the old floor',-27.5,0,.26)
cue(10.22,'the hose drags over the boards',drag(2.2,[(0,.4),(.1,1),(.35,.5),(.7,1),(1.0,.45),(1.35,1),(1.7,.5),(2.0,1),(2.2,.2)],6,170,1500,4),-33,.0,.2,'start','foley')
for t in(10.42,11.05,11.70): cue(t,'the lantern swings on its handle',creak(.16,R,170,240,WOOD)*.4+modal(.16,[(3100,1,.02),(4300,.5,.012)],R),-40,.45,.2,'peak','foley')
cue(12.44,'he breathes in',helm(breathe_('in',sp=.86),2800),-26.5,0,.03,'start'); cue(13.12,'he breathes out: mist on the glass',helm(breathe_('out',sp=.62),2300),-26,0,.03,'start')
for t in(14.0,14.8): cue(t+.10,'his trousers rustle',cloth(.20,.06),-38,0,.08,'peak','foley')
cue(15.62,'a leather glove takes the hose',add((leather(1,.22,1.0),0,1),(cloth(.18,.05),.02,.4)),-29,.05,.10,'start'); cue(15.93,'ONE pull',tug(0),-22,.05,.14); cue(16.38,'the glove lets go',leather(3,.18,1.2),-33,.05,.1,'start','foley')
cue(16.42,'the pull arrives at the bellows',tug(1),-22.5,.25,.12)
cue(16.9,'the kid works harder',add((breathe_('pant',sp=1.35),0,1),(breathe_('pant2',sp=1.2),.55,.7)),-33,.05,.08,'start','foley')
for i,t in enumerate((17.90,18.16,18.42)): cue(t,'THREE pulls',tug(i),-21.5+.4*i,.2,.14); cue(t+.03,'the slate rattles',add((modal(.12,[(1450+90*i,1,.012),(2630,.6,.008)],R),0,1),(tok(i,700),.035,.6)),-32,.35,.12)
cue(18.56,'the kid gasps',breathe_('in',sp=1.55),-27,0,.08,'start')
# ═ E · the party ═
steps('S07a','F',stone,'heavy boots on the stones',-26.5,0,.20,extra=(19.60,)); cue(19.50,'smoke rolls out of the door',env(noise(1.5,140,1800,1.3),[(0,.8),(.4,1),(1.5,0)]),-31,0,.25,'start')
for i,t in enumerate((19.62,20.06,20.51)): cue(t+.05,'the wet leather coat',leather(i,.2,.9),-36,0,.1,'peak','foley')
CH=lambda a,d,sp=1.,hi=None: E('5-221567-A-22',a,d,sp,hi=hi,fin=.05,fout=.5); CH2=lambda a,d,sp=1.,hi=None: E('5-221568-A-22',a,d,sp,hi=hi,fin=.05,fout=.5); AP=lambda a,d,sp=1.,hi=None: E('3-138114-A-22',a,d,sp,hi=hi,fin=.1,fout=.5)
cue(20.25,'the crowd starts to roar',env(CH(.0,1.0,.96,3800),[(0,.0),(.55,1),(1.0,.8)]),-28,.0,.30,'start')
cue(20.72,'the whole town cheers',env(add((CH(.0,3.0,1.0),0,1.),(CH2(.0,2.8,.90),.06,.9),(AP(.2,3.6,1.04),.0,.75)),[(0,.25),(.10,1),(1.2,1),(1.65,.62),(2.9,.30),(3.5,0)]),-20.5,0,.34,'start')
for i,t in enumerate((20.80,20.90,20.95,21.0,21.05,21.15,21.20,21.3,21.42,21.55)): cue(t+.12,'hats fly up',cloth(.34,.10),-37,[-.6,.5,-.3,.7,.1,-.7,.3,-.1,.6,-.4][i],.12,'peak','foley')
cue(20.86,'the church bell',far(E('3-87936-A-46',2.0,2.9,.985,fout=1.4),2600,160),-34.5,-.65,.5,'start','bed')
cue(22.5,'the crowd holds its breath and claps',AP(1.0,1.6,.97,3600),-35,0,.3,'start'); cue(22.62,'the ribbon',cloth(.26,.10),-36,0,.06,'peak','foley')
cue(22.95,'the pin closes: a medal',add((clink(R,3300,.10,.5),0,.7),(tok(2,1500,1.6),.0,.6)),-27.5,0,.10); cue(23.12,'the medal swings against the buttons',jing(1.1),-33,0,.12)
cue(23.98,'a coat rustles',cloth(.3,.12),-36,-.2,.08,'start','foley'); cue(24.34,'a kiss on the cheek',add((E('1-56270-A-29',1.0,.07,1.35,lo=700,fout=.03),0,1.),(env(noise(.07,1500,6000),[(0,0),(.012,1),(.07,0)]),.0,.5)),-28.5,-.12,.10); cue(24.36,'somebody whistles and laughs',laugh([('3-119459-A-26',.06,.62,.96,0,.9),('5-263775-A-26',.30,.12,1,.40,.3)]),-33.5,.55,.26,'start')
cue(24.66,'the mug is full',add((clink(R,1500,.12,.8),0,.6),(tok(1,420,.9),0,.8)),-31,.1,.10)
for t,a,d in((24.92,.42,.31),(25.14,1.28,.27)): cue(t,'a big gulp of beer',E('5-243036-A-29',a,d,.92,lo=140,fout=.06),-27.5,.05,.06)
cue(25.42,'aah',E('4-194808-A-29',.55,.62,.86,lo=140,hi=5200,fin=.02,fout=.3),-32,.05,.08,'start'); cue(25.56,'the mug comes down',add((tok(0,300,.8),0,1),(clink(R,1400,.10,.6),.002,.4)),-27,.12,.12)
cue(22.3,'the party',env(far(CH2(.6,2.6,.95),3000),[(0,.3),(.5,1),(2.4,.6),(2.7,0)]),-35,.3,.35,'start','bed'); cue(24.6,'the party',env(far(CH(1.6,2.0,.93),3200),[(0,.3),(.3,1),(1.6,.5),(2.1,0)]),-34,-.3,.35,'start','bed')
px=sm((25.75,-.45),(28.13,.45)); cue(25.72,'the party is far away now',env(far(add((CH(.4,2.6,.9),0,1),(CH2(.2,2.6,.93),.9,.8)),1300,130),[(0,.6),(.6,1),(2.4,.8),(3.4,0)]),-38,-.2,.5,'start','bed')
steps('S11','K',lambda i: add((stone(i,.7,1.12),0,1),(grains(.16,700,600,3200,[(0,.2),(.03,1),(.16,0)],(.001,.004)),.0,.45)),'big boots on small feet',-28,px,.14)
cue(25.75,'the heavy hose drags over the stones',drag(2.5,[(0,.7),(.25,1),(.6,.55),(.95,1),(1.3,.55),(1.65,1),(2.0,.55),(2.35,.9),(2.5,.3)],8),-27.5,.0,.14,'start'); [cue(t,'the brass coupling hops over a stone',add((clink(R,1700+80*i,.14,.7),0,.6),(tok(i,480),0,.8)),-31.5,px(t)-.2,.14) for i,t in enumerate((26.20,26.92,27.61))]
cue(26.30,'the kid puffs',breathe_('pant',sp=1.35),-33,.0,.08,'start','foley'); cue(27.25,'the kid puffs',breathe_('pant2',sp=1.15),-33,.2,.08,'start','foley')
steps('S12','K',lambda i: far(stone(i,.7,1.12),2600),'the kid walks past behind him',-37,.3,.2); cue(28.13,'the hose drags on, behind him',far(drag(1.8,[(0,.8),(.4,.4),(.9,.8),(1.4,.4),(1.8,.1)],8,seed=6),1800),-37.5,.35,.2,'start','foley'); cue(28.96,'he shrugs',cloth(.34,.12),-33,0,.08,'start')
cue(29.88,'they point at his shoes and laugh',laugh([('3-119459-A-26',.06,1.03,.86,0,.95),('5-263775-A-26',.06,.52,.84,.06,.8),('5-244526-A-26',.03,.95,.90,.12,.7),('1-36164-A-26',.10,1.0,1.0,.20,.5)]),-24,.05,.22,'start'); cue(30.12,'a slap on the shoulder',add((clap1(2,.7),0,.7),(thump(150,90,.10,.025),0,.8),(cloth(.14,.03),0,.3)),-29,-.3,.1)
cue(30.98,'leather creaks: toes in the big boots',leather(2,.24,1.05),-27,-.08,.05,'start'); cue(31.19,'leather creaks: toes in the big boots',leather(4,.22,1.18),-28,.10,.05,'start'); cue(31.02,'the newspaper in his boots crackles',paper(.42,[(0,.3),(.06,1),(.18,.4),(.26,1),(.42,0)]),-30.5,.02,.05,'start'); cue(31.15,'the laughing goes on',far(laugh([('5-244526-A-26',.03,.7,.88,0,.8),('3-119459-A-26',1.6,.6,.95,.05,.7)]),2400),-34,.2,.3,'start')
# ═ F · the night ═
BL=lambda sp=1.: E('5-219044-A-46',1.44,1.9,sp,lo=300,hi=4200,fin=.002,fout=1.2)
for i,t in enumerate((31.90,32.42,32.94,33.46,33.98)): cue(t,'the fire bell, far away',BL(1. if i%2==0 else .985),-36.5,.75,.55)
steps('S14','F',lambda i: far(stone(i) if i<3 else board(i),2600),'he goes in, deeper than ever',-29.5,sm((31.8,.1),(33.9,0)),.3); cue(31.85,'the hose slides over the sill',far(drag(2.0,[(0,.6),(.5,1),(1.0,.6),(1.6,1),(2.0,.3)],6,150,1300,8),2400),-33.5,.0,.24,'start')
cue(34.90,'CRACK: a big roof beam breaks',add((beam(0,.9),0,1),(beam(1,.7),.10,.75),(debris(.9,16,[(0,.2),(.15,1),(.9,0)]),.15,.18)),-16.4,.10,.55,'onset')
def groan(d,f0,f1,seed,pts): x=creak(d,np.random.default_rng(seed),f0,f1,TIMBER,[(0,0),(.2,1),(.75,.8),(1,0)],rough=.3,noise=.06); return env(x,pts)
cue(35.02,'the roof groans',add((groan(1.5,30,52,1,[(0,.4),(.6,1),(1.5,0)]),0,1.),(E('4-107120-A-33',0,1.5,.55,lo=90,hi=3000,fin=.1,fout=.5),.05,.7)),-24.5,.1,.5,'start')
cue(36.05,'the roof sags',add((groan(1.4,42,24,2,[(0,.3),(.5,1),(1.4,0)]),0,1.),(E('3-103401-A-33',.35,1.4,.45,lo=90,hi=2600,fin=.1,fout=.5),.0,.8),(rumble(1.4,[(0,.2),(.6,1),(1.4,0)]),0,.8)),-23,.0,.5,'start')
for i,t in enumerate((35.90,36.35,36.42,36.80,36.93)): cue(t,'roof slates slide and fall',slate(i),-30+(-3 if i in(2,4) else 0),[.5,-.4,-.3,.6,.4][i],.4)
cue(37.12,'the fire roars over his voice',env(peq(noise(1.25,90,2600,1.1),300,5,.8),[(0,0),(.35,1),(.8,.85),(1.25,0)]),-25.5,0,.4,'start'); cue(37.44,'the roof groans again',groan(.9,36,60,3,[(0,.2),(.4,1),(.9,0)]),-28,.2,.5,'start')
for t,k,sp,lv in((38.36,'in',.80,-25),(39.30,'out',.58,-25),(40.16,'in',.84,-25.5)): cue(t,'his slow breath inside the helmet',helm(breathe_(k,sp=sp),2300),lv,0,.02,'start')
cue(40.06,'behind him a burning beam falls: he only hears a thud',add((helm(far(beam(1,.7),420,40),420),0,1),(thump(58,34,.5,.13),0,.9)),-24,.25,.10)
cue(42.22,'the roof groans',groan(1.5,28,46,4,[(0,.3),(.7,1),(1.5,0)]),-29,.2,.5,'start'); cue(44.7,'the roof groans',groan(1.3,34,58,5,[(0,.3),(.6,1),(1.3,0)]),-30,-.1,.5,'start'); cue(46.0,'the roof groans, louder',add((groan(1.1,30,66,6,[(0,.3),(.8,1),(1.1,.1)]),0,1.),(E('4-107122-A-33',.2,1.1,.6,lo=90,hi=3000,fin=.1,fout=.4),0,.6)),-27.5,.1,.5,'start')
for t in(41.35,43.05,44.5): cue(t,'something falls inside',far(debris(.4,20,[(0,1),(.4,0)]),2400),-35,R.uniform(-.4,.5),.45,'start')
for i,t in enumerate((43.95,44.75,45.55,46.35)): cue(t,'the kid breathes fast',breathe_('pant' if i%2==0 else 'pant2',sp=1.35),-31+.6*i,0,.08,'start')
# ═ G · no air ═
for i,t in enumerate((48.12,48.70,49.22)): cue(t,'his heart',heart(),-24.5+.7*i,0,.02,'start')
cue(49.02,'his hand grabs the leather helmet',helm(add((thump(150,85,.11,.03),0,1),(leather(0,.22,1.4),.0,1.0),(leather(3,.18,1.2),.10,.5)),2600),-24,0,.04)
cue(48.30,'smoke hisses into the helmet',env(peq(noise(1.36,700,6000,.6),1900,5,1.2),[(0,0),(.35,.8),(1.0,1),(1.33,.9),(1.36,0)]),-32,0,.03,'start')
for t,a,d,lv in((48.60,.67,.27,-25.5),(48.88,1.50,.31,-24.5),(49.20,.69,.36,-24)): cue(t,'he coughs',helm(E('3-125418-A-24',a,d,1.06,fin=.002,fout=.08),2400),lv,0,.03,'start')
cue(48.0,'the hose hangs dead: a last trickle of air',env(peq(noise(.5,300,3000,1.),700,8,1.2),[(0,.7),(.5,0)]),-32,0,.03,'start')
# ═ H · he comes out ═
cue(49.63,'smoke bursts out of the door',add((whoosh(1.1,R,peak=.10,f_lo=140,f_hi=1100,width=1.1,tail=.42,air=.05),0,1.),(rumble(.9,[(0,1),(.9,0)],160),0,.7)),-22.5,0,.3,'start')
rn=sm((49.6,0),(51.3,1)); steps('S23','F',lambda i: stone(i,1.25,.86),'he runs',-23.5,0,.18); cue(49.72,'the hose whips over the stones',drag(1.5,[(0,1),(.3,.6),(.6,1),(.9,.5),(1.2,1),(1.5,.2)],13,170,2400,9),-29,.0,.16,'start'); [cue(t,'brass on stone',add((clink(R,1500,.14,.8),0,.6),(tok(i,520),0,.7)),-31,.2,.18) for i,t in enumerate((50.12,50.74))]
cue(49.95,'he gasps for air',breathe_('in',sp=1.25),-28,0,.10,'start'); cue(50.75,'he gasps for air',breathe_('out',sp=1.1),-29,0,.10,'start')
cue(51.33,'he tears the helmet off',add((leather(3,.30,.85),0,1.),(modal(.10,[(2100,1,.014),(3300,.5,.008)],R),.06,.4),(cloth(.26,.10),.02,.5)),-23.5,-.15,.12,'start'); cue(51.62,'the helmet flies',cloth(.40,.16),-31,-.5,.12); cue(51.98,'the helmet hits the stones',helmet_hit(0,1.1),-20.5,-.62,.2); cue(52.17,'it bounces',helmet_hit(1,.6),-26,-.68,.2); cue(52.33,'it rolls',add((helmet_hit(2,.3),0,1),(helmet_hit(3,.2),.10,.5)),-31,-.72,.2)
steps('S24a','F',lambda i: stone(i,1.2,.88),'two last steps',-25,0,.16)
cue(52.22,'he grabs the shirt',add((cloth(.24,.06),0,1.),(leather(2,.2,.95),.02,.7),(thump(140,82,.10,.025),.0,.6)),-22,0,.08); cue(52.30,'the kid gasps',breathe_('in',sp=1.7),-29,.1,.08,'start')
for i,t in enumerate((52.74,53.02,53.27)): cue(t,'he shakes him',add((cloth(.20,.06,9),0,1.),(leather(i,.16,1.1),.01,.5)),-27.5-.7*i,.1*(-1)**i,.08)
# ═ I · the roof ═
cue(53.98,'wood gives way',add((timber_tear(R,.8),0,1.),(groan(.8,26,70,7,[(0,.5),(.7,1),(.8,.3)]),0,.6)),-21.5,.05,.5,'start')
cue(54.80,'the roof comes down',collapse(),-12.8,.0,.55,'onset'); cue(54.66,'both duck',add((cloth(.26,.07),0,1.),(leather(1,.2,1.),.02,.5)),-29,0,.08,'start')
cue(55.15,'the dust cloud rolls over the street',env(noise(2.2,90,2200,1.2),[(0,0),(.45,1),(1.2,.55),(2.2,0)]),-25,0,.45,'start')
for i,t in enumerate((55.92,56.18,56.52,56.98,57.41,58.1)): cue(t,'last stones trickle down',far([slate,lambda i: tok(i,430,.8),lambda i: debris(.3,24,[(0,1),(.3,0)])][i%3](i),3600),-31-.9*i,[-.4,.5,.2,-.2,.4,-.3][i],.4)
for t,k,sp in((55.85,'pant',.95),(56.62,'out',.8),(57.42,'in',.85)): cue(t,'he breathes hard',breathe_(k,sp=sp),-31,-.05,.10,'start')
cue(57.24,'he turns to the kid',add((cloth(.42,.16),0,1.),(leather(0,.24,.9),.10,.5)),-31.5,0,.08,'start')
steps('S28','F',lambda i: stone(i,.8,.9),'he goes down on his knee',-30,0,.12); cue(58.50,'the coat folds',add((leather(1,.34,.8),0,1),(cloth(.44,.2),0,.6)),-31.5,0,.08,'start'); cue(58.98,'his knee on the stone',add((thump(110,64,.13,.03),0,1.),(cloth(.12,.02),0,.4),(heel(2,.8),.004,.4)),-28,-.05,.10)
cue(59.14,'his hand on the arm of the kid',add((cloth(.18,.05),0,1.),(leather(4,.14,1.1),.01,.3)),-33.5,.05,.06); cue(60.92,'the kid breathes out',breathe_('out',sp=1.25,lo=300),-33,.08,.06,'start')
# ═ J · the medal goes to the boot ═
cue(61.34,'the ribbon',cloth(.28,.10),-34.5,.05,.05,'start','foley'); cue(61.86,'the pin goes through the leather',add((leather(2,.14,1.3),0,1.),(modal(.05,[(4200,1,.006)],R),.05,.25)),-31,.05,.05,'start'); cue(62.12,'the pin closes',add((clink(R,3300,.10,.5),0,.7),(tok(2,1500,1.6),0,.6)),-27,.05,.08); cue(62.30,'the medal taps on the boot',jing(1.),-31,.05,.10)
cue(63.02,'his hand leaves',add((cloth(.24,.08),0,1),(leather(3,.16,1.1),.03,.4)),-34.5,0,.06,'start','foley'); cue(63.55,'the kid climbs up again',add((stone(1,.7,1.1),0,1.),(tok(1,280,.8),.16,.6)),-31,0,.12)
cue(63.2,'the whole town',env(add((CH2(.0,3.6,.95),0,1.),(CH(.1,3.6,.97),.3,.9),(AP(.0,3.6,1.),.2,.6)),[(0,0),(.7,.55),(1.4,1),(2.9,.9),(3.6,.35),(3.9,0)]),-26.5,0,.34,'start')
for t in(.40,1.20,2.00,2.80,LOOP-2.0,LOOP-1.2,LOOP-.4): cue(t+.06,'the medal on his boot jingles',add((jing(1.),0,1.),(jing(1.04),.11,.45)),-34,.02,.06)
for t in(.62,1.42,2.22,LOOP-1.45,LOOP-.65): cue(t,'the kid breathes in time',breathe_('pant2',sp=1.3),-33.5,0,.06,'start','foley')
def render():
    B={k:np.zeros((2,N+6*SR)) for k in('fx','foley','bed')}; send=np.zeros((2,N+6*SR)); info=[]
    for q in Q:
        x=np.asarray(q['x'],float); x=x-x.mean(); y=np.concatenate([np.zeros(ns(.4)),x,np.zeros(ns(.4))]); l=momentary_max(np.stack([y,y])); g=10**((q['lv']-l)/20); pk=np.abs(x).max()*g; cap={'fx':.46,'foley':.16,'bed':.2}[q['bus']]
        if q['name'] in LOUD: cap=.75
        if pk>cap: g*=cap/pk
        e=np.abs(x); k=ns(.004); en=np.convolve(e,np.ones(k)/k,'same'); off={'start':0,'peak':int(np.argmax(en)),'onset':int(np.argmax(en>.25*en.max()))}[q['sync']]; i=int(round(q['t']*SR))-off; a=(q['pan']+1)*np.pi/4; s=np.stack([x*np.cos(a),x*np.sin(a)])*1.2*g
        if i<0 and q['t']<.7 and off>0:      # what sounds before 0.0 sounds at the end of the film: the video loops
            h=s[:,:-i]; B[q['bus']][:,N+i:N+i+h.shape[1]]+=h[:,:]; s=s[:,-i:]; i=0
        n=min(s.shape[1],N+6*SR-i); B[q['bus']][:,i:i+n]+=s[:,:n]; send[:,i:i+n]+=s[:,:n]*q['room']; info.append(dict(t=round(q['t'],2),name=q['name'],bus=q['bus'],lufs=round(20*np.log10(g)+l,1),peak=round(float(np.abs(s).max()),3),pan=round(float(q['pan']),2),len=round(len(x)/SR,2),i0=i))
    ir=make_ir(1.25,11,pre=.024,hf=.5,early=((.031,.35,-.4),(.047,.25,.5),(.071,.20,-.1))); w=convolve_st(hp(send,170),ir)[:,:N+6*SR]; B['room']=np.pad(w,((0,0),(0,max(0,N+6*SR-w.shape[1]))))
    for k in B: B[k][:,:6*SR]+=B[k][:,N:N+6*SR]; B[k]=B[k][:,:N]      # …and what still rings at the end rings on in the first seconds
    return B,info
if __name__=='__main__':
    B,info=render(); info.sort(key=lambda q:q['t']); json.dump(info,open(S+'out/events.json','w'),indent=0); print(len(info),'cues;',len({q['name'] for q in info}),'different'); np.save(S+'out/fx_stems.npy',np.stack([B[k] for k in('fx','foley','bed','room')]).astype('float32'))
    for k,v in B.items(): print(k,'LUFS',round(dsp.integrated(v),1),'peak',round(float(np.abs(v).max()),3))
