# score.py: "The Firefighter Who Needed Someone Else to Breathe": our own music. 150 beats a minute: one beat = one stomp of the kid. When he stops, the music stops.
# fiddle, clarinet and plucked strings = the kid and his boots · brass = the town · low strings = the fire
import sys,glob,re,numpy as np
sys.path[:0]=['/work/bl/fire/snd/src','/work/king/snd/src']
import orch; from orch import Inst,Score,nm,SR,R0
DUR=1982/30; LOOP=DUR; s=Score(150,DUR/.4,swing=.5,seed=11); V=lambda n,*a,**k: s.add(n,Inst(*a,**k)); b=lambda t: t/.4
V('cb','Strings/Solo Contrabass/Pizz','pluck',.10,1.5,.22); V('vc','Strings/Cello Section/pizzT','pluck',.42,-.5,.30); V('va','Strings/Viola Section/pizz','pluck',.18,-2.0,.32); V('vn','Strings/Violin Section/Pizz','pluck',-.42,-2.5,.34)
V('vnS','Strings/Violin Section/Spic','short',-.45,-4,.34); V('vaS','Strings/Viola Section/spic','short',.15,-3.5,.34); V('vcS','Strings/Cello Section/spic','short',.42,-2,.32)
V('vnL','Strings/Violin Section/susVib','sus',-.42,-5,.42,att=.14); V('vaL','Strings/Viola Section/susvib','sus',.16,-6,.42,att=.14); V('vcL','Strings/Cello Section/susvib','sus',.40,-4,.40,att=.10); V('cbL','Strings/Solo Contrabass/SusVib','sus',.10,-4,.30,att=.10); V('vnT','Strings/Violin Section/Trem','sus',-.40,-7,.45,att=.18); V('vcT','Strings/Cello Section/trem','sus',.40,-5,.42,att=.20)
V('sv','Strings/Solo Violin/Arco Vib','sus',-.20,-4.5,.32,shift=-12,att=.02); V('hp','Strings/Harp','pluck',-.25,-2,.42,shift=-12)
V('bn','Woodwinds/Bassoon/stac','short',.10,0,.26); V('bnL','Woodwinds/Bassoon/vib','sus',.10,-2,.32,att=.05); V('cl','Woodwinds/Clarinet/stac','short',-.12,-2.5,.28); V('clL','Woodwinds/Clarinet/susLong','sus',-.12,-3.5,.34,att=.05); V('flL','Woodwinds/Flute/susvib','sus',-.22,-6,.40,att=.07); V('pc','Woodwinds/Piccolo/Stac','short',-.30,-12,.38)
V('tb','Brass/Tuba/stac','short',.30,-1.5,.26); V('hnL','Brass/F Horn/sus','sus',-.30,-5,.44,att=.05); V('hn','Brass/F Horn/stac','short',-.30,-4,.42); V('tp','Brass/Trumpet/straightM-sus','sus',.22,-9,.36,att=.02); V('tpH','Brass/Trumpet/harmonM-sus','sus',.22,-8,.36,att=.03)
V('gl','Percussion/Glock','hit',-.30,-11,.42); V('mb','Percussion/Marimba','hit',.20,-5,.32); P='Percussion/'
TI={41.4:'Timpani1',46.5:'Timpani2',49.3:'Timpani3',52.:'Timpani4',54.3:'Timpani5'}; V('ti','','hit',.05,-1,.40,named={k:[f'{P}Timpani/{v}_Hit_v3_rr{r}_Sum.wav' for r in(1,2)] for k,v in TI.items()}); V('tiR','','sus',.05,-2,.40,att=.05,named={k:f'{P}Timpani/Rolls/{v}_Roll_v3_rr1_Sum.wav' for k,v in TI.items()})
def perc(n,pat,pan,g,room,kind='hit'): F=sorted(glob.glob(R0+P+pat)); assert F,pat; V(n,'',kind,pan,g,room,named={60:F}); return n
perc('tm','Tamb1-Hit_v1*',.40,-15,.24); perc('sn','Snare2-taps_v2*',.0,-12,.26); perc('snH','Snare2-HitNS_v3*',.0,-9,.32); perc('snR','Snare2-rollSN_v3*',.0,-12,.34,'sus'); perc('bd','BDrumNewhit_v3*',0,-4,.32); perc('bdH','BDrumNewhit_v5*',0,-2,.40); perc('cyS','susCymb1-cresc-Short*',-.15,-13,.4,'sus'); perc('cyC','cymbal-crash1_mp*',.1,-11,.45); perc('tr','Triangle3-Hit_v1*',.45,-17,.35)
I=s.play; L=s.line; C=s.chord
def tm(x):      # play this passage a little later or earlier: x = seconds of the first beat; returns a beat number for the score
    return x/.4
up=lambda t,o: ' '.join((w if w[0]=='-' else re.sub(r'(-?\d)(?=[\'!:])',lambda m:str(int(m[1])+o),w,count=1)) for w in t.split())
def oom(b0,bass,chords,vel=.60,n='va vn',tub=0.,off=1.):      # one bar = two stomps: bass on every stomp, the chord in between
    for i,(m,c) in enumerate(zip(bass.split(),chords.split('|'))):
        if m!='-': I('cb',m,b0+i,.55,vel+.12); I('vc',nm(m)+12,b0+i,.35,vel*.72); tub and I('tb',m if nm(m)>=34 else nm(m)+12,b0+i,.42,vel*tub)
        c=c.split()
        if c and c[0]!='-':
            for k,q in enumerate(c): I(n.split()[0 if k<2 else 1],q,b0+i+.5,.30,vel*.74*off)
def run(n,ms,t0,t1,v0,v1,**k): d=(t1-t0)/len(ms); [I(n,m,at=t0+i*d,dur=min(.5,d*k.get('hold',1.)),vel=v0+(v1-v0)*i/max(1,len(ms)-1)) for i,m in enumerate(ms)]
def hit(t,ch,bass,v,ti=None,cy=0.,br=True,w=1.):      # the whole orchestra on one moment
    if br: C('hn',ch,at=t,dur=.30*w,vel=v); C('tp',[nm(x)+12 for x in ch.split()[-2:]],at=t,dur=.20*w,vel=v*.62)
    C('vaS',ch,at=t,dur=.2,vel=v*.6); C('vnS',[nm(x)+12 for x in ch.split()],at=t,dur=.2,vel=v*.62); I('tb',bass,at=t,dur=.35*w,vel=v*.95); I('cb',bass,at=t,dur=.5,vel=v); I('vcS',nm(bass)+12,at=t,dur=.2,vel=v*.8); I('bd',60,at=t,dur=.8,vel=v*.6)
    if ti: I('ti',ti,at=t,dur=1,vel=v*.85)
    if cy: I('cyC',60,at=t,dur=1.4,vel=cy)
DM='F3 A3 D4'; F_='F3 A3 C4'; CM='E3 G3 C4'; AM='E3 A3 C4'; A7='E3 G3 C#4'; GM='G3 Bb3 D4'; BB='F3 Bb3 D4'; D='F#3 A3 D4'; G='G3 B3 D4'; A='E3 A3 C#4'; BMI='F#3 B3 D4'; EM='G3 B3 E4'
# our tune, 8 bars of two stomps
T1="D4':.5 F4':.5 A4!:1 G4':.5 A4':.5 F4!:1 E4':.5 F4':.5 G4':.5 E4':.5 C4!:1 E4':1"
T2="D4':.5 F4':.5 A4!:1 D5!:1 C5':.5 A4':.5 G4':.5 F4':.5 E4':.5 C4':.5 D4!:1.5 -:.5"
# …and the same tune when the town is happy
H1="D4':.5 F#4':.5 A4!:1 B4':.5 A4':.5 F#4!:1 E4':.5 F#4':.5 G4':.5 E4':.5 A4!:1 F#4':1"
H2="D4':.5 F#4':.5 A4!:1 D5!:1 C#5':.5 A4':.5 B4':.5 A4':.5 G4':.5 E4':.5 D4!:1.5 -:.5"
def fiddle(t,b0,v=.62,cl=.44,o=1): L('sv',up(t,o),b0,v,.80); L('cl',up(t,o),b0,cl); L('va',t,b0,v*.52)
# ═ 1 · 0–6.4: if this kid stops stomping, a man dies ═
oom(0,'D2 A1 D2 A1 C2 G1 C2 G1','|'.join([DM,DM,F_,F_,CM,CM,CM,CM]),.62); fiddle(T1,0,.66,.46)
for k in range(8): I('tm',60,k+.5,.3,.42 if k%2 else .32)
I('vcL','D3',0,1.8,.30); I('vcL','A2',0,1.8,.30); I('bd',60,0,1,.40)
oom(8,'D2 A1 F2 C2 Bb1 F2 A1 A1','|'.join([DM,DM,F_,F_,BB,GM,A7,A7]),.56,off=.9); L('sv',up(T2,1).rsplit(' ',4)[0],8,.54,.80); L('cl',up(T2,1).rsplit(' ',4)[0],8,.42); L('va',T2.rsplit(' ',4)[0],8,.34)
C('vnT','F4 A4',at=4.7,dur=1.65,vel=.34,swell=[(0,.1),(.7,.8),(1,1)],rel=.12); I('vcT','D3',at=4.7,dur=1.65,vel=.36,swell=[(0,.1),(.7,.8),(1,1)],rel=.12); I('cyS',60,at=5.72,dur=.62,vel=.30,swell=[(0,.3),(1,1)],rel=.08)
# ═ 2 · 6.4–8.8: the other end of the hose ═
I('cbL','D2',at=6.36,dur=2.35,vel=.46,rel=.25); C('vcL','D3 A3',at=6.36,dur=2.3,vel=.36,swell=[(0,.8),(1,.6)],rel=.25); I('vcT','F3',at=6.4,dur=2.2,vel=.26,rel=.2); I('ti',38,at=6.38,dur=1.4,vel=.46)
for i,(q,m) in enumerate(((17,'D3'),(17.5,'F3'),(18,'A3'),(19,'G#3'),(19.5,'A3'),(20,'F3'))): I('bn',m,q,.42,.60-.02*i); I('vc',m,q,.4,.34)
C('hnL','D3 A3 D4',at=8.36,dur=.50,vel=.44,swell=[(0,.5),(.4,1),(1,.7)],rel=.2); I('ti',38,at=8.40,dur=1,vel=.36)
# ═ 3 · 8.8–12.4: 1878, no air tank ═
oom(22,'F2 C2 F2 C2 C2 G1 C2 -','|'.join([F_,F_,F_,F_,CM,CM,CM,'-']),.50,off=.9); L('bn',"F3':.5 A3':.5 C4':1 D4':.5 C4':.5 A3':1 G3':.5 A3':.5 Bb3':.5 G3':.5 E3':1",22,.62); L('cl',"C5':.5 -:.5 F5':.5 -:1.5 D5':.5 C5':.5 -:.5 Bb4':.5 -:.5",23,.34)
for k in(22,24,26,28): I('tr',60,k,1.,.24)
I('va','E3',at=11.32,dur=.3,vel=.40); I('va','C#4',at=11.32,dur=.3,vel=.40); I('cb','A1',at=11.32,dur=.5,vel=.52); I('bn','C#3',at=11.80,dur=.2,vel=.50); I('cb','A1',at=11.80,dur=.5,vel=.46); I('clL','G4',at=11.80,dur=.50,vel=.30,swell=[(0,1),(1,.2)])
# ═ 4 · 12.4–13.8: every breath he takes ═
C('vaL','F3 A3',at=12.42,dur=1.36,vel=.30,swell=[(0,.3),(.45,1),(1,.35)],rel=.3); I('vnL','E4',at=12.42,dur=1.36,vel=.26,swell=[(0,.3),(.45,1),(1,.35)],rel=.3); I('vcL','Bb2',at=12.42,dur=1.36,vel=.32,swell=[(0,.4),(.45,1),(1,.4)],rel=.3)
for i,(t,m) in enumerate(((12.43,'A4'),(12.83,'D5'),(13.23,'E5'),(13.63,'F5'))): I('hp',m,at=t,dur=1.2,vel=.42-.02*i); I('gl',nm(m)+12,at=t,dur=1.2,vel=.20)
# ═ 5 · 13.8–16.8: this kid's feet; one pull means more air ═
oom(35,'A1 D2 A1 D2 A1 - - D2 A1','|'.join([A7,DM,DM,F_,F_,'-','-',DM,A7]),.58); L('sv',"E5':.5 G5':.5 D5':.5 F5':.5 A5!:1 G5':.5 A5':.5 F5!:1",35,.60,.80); L('cl',"E5':.5 G5':.5 D5':.5 F5':.5 A5!:1 G5':.5 A5':.5 F5!:1",35,.42)
for k in(35.5,36.5,37.5,38.5): I('tm',60,k,.3,.40)
I('cb','D2',at=15.93,dur=.5,vel=.80); I('vc','D3',at=15.93,dur=.4,vel=.70); I('mb','D4',at=15.93,dur=.4,vel=.50); I('vn','D5',at=15.93,dur=.3,vel=.52)                 # one pull
I('cb','D2',at=16.42,dur=.4,vel=.60); I('va','D4',at=16.42,dur=.3,vel=.44); L('cl',"D5':.5 E5':.5",41.5,.40)
# ═ 6 · 16.8–19.5: he stomps faster (three hits in the time of two) ═
q=[16.8+.2667*k for k in range(11)]; BS=['D2','D2','D2','F2','F2','F2','A1','A1','A1','A1','A1']; ML=['D5','F5','A5','C5','F5','A5','E5','G5','A5','C#5','E5']
for i,t in enumerate(q):
    if t>19.35: break
    I('cb',BS[i],at=t,dur=.4,vel=.58+.012*i); I('vcS',nm(BS[i])+12,at=t,dur=.2,vel=.44+.02*i); I('vaS',['D4','A3','F3'][i%3],at=t+.1333,dur=.15,vel=.42+.015*i); I('vnS',ML[i],at=t,dur=.18,vel=.44+.02*i); i<4 and I('sv',ML[i],at=t,dur=.20,vel=.50); I('sn',60,at=t+.1333,dur=.2,vel=.26+.01*i)
for i,(t,c) in enumerate(((17.90,'D3 G#3'),(18.16,'D3 G#3'),(18.42,'D3 G#3 B3'))): C('hn',c,at=t,dur=.16,vel=.60+.05*i); I('tb','D2',at=t,dur=.2,vel=.62+.05*i); I('ti',38,at=t,dur=.4,vel=.42+.06*i)      # three pulls
C('vnT','C#5 G5',at=18.54,dur=.95,vel=.40,swell=[(0,.4),(1,1.1)],rel=.06); C('vcT','A2 G3',at=18.54,dur=.95,vel=.40,swell=[(0,.4),(1,1.1)],rel=.06); I('cyS',60,at=18.96,dur=.52,vel=.36,rel=.06)
# ═ 7 · 19.5–20.8: out of the smoke, and up goes the sun ═
I('tiR',45,at=19.50,dur=1.26,vel=.40,swell=[(0,.4),(1,1)],rel=.05); I('snR',60,at=19.9,dur=.88,vel=.42,swell=[(0,.15),(1,1)],rel=.04); I('cbL','A1',at=19.5,dur=1.2,vel=.42)
for t,m,d in((19.60,'A3',.36),(20.00,'D4',.18),(20.20,'F#4',.18),(20.40,'A4',.36)): I('hnL',m,at=t,dur=d,vel=.62,rel=.08); I('tp',nm(m),at=t,dur=d,vel=.46)
run('vnS',[69,71,73,74,76,78,79,81],20.40,20.80,.40,.62); run('pc',[81,83,85,86,88,90,91,93],20.40,20.80,.30,.46)
# ═ 8 · 20.8–25.6: the whole town goes crazy (D major, brass band) ═
hit(20.80,'A3 D4 F#4','D2',.80,50,.50); oom(52,'D2 A1 D2 A1 E2 A1 D2 A1','|'.join([D,D,G,D,EM,A,D,D]),.66,tub=.95)
L('tp',up(H1,0),52,.60,.75); L('hn',up(H1,-1),52,.50); L('cl',up(H1,1),52,.52); L('pc',up(H1,2),52,.40); L('sv',up(H1,1),52,.52,.8)
for k in range(8): I('bd',60,52+k,.6,.44 if k%2==0 else .34); I('sn',60,52.5+k,.2,.44); I('sn',60,52.75+k,.2,.28); I('tm',60,52.5+k,.3,.44)
oom(60,'G1 D2 D2 A1','|'.join([G,G,D,'-']),.52,tub=.62); L('cl',"B4':.5 D5':.5 G5!:1 F#5':.5 A5':.5",60,.48); L('sv',"B4':.5 D5':.5 G5!:1 F#5':.5 A5':.5",60,.44,.8)
[I('gl',m,at=24.34+i*.055,dur=1.4,vel=.40) for i,m in enumerate((86,90,93))]                      # the kiss
I('tb','D2',at=24.93,dur=.22,vel=.70); I('tb','F#2',at=25.15,dur=.22,vel=.74); I('bn','D3',at=24.93,dur=.2,vel=.62); I('bn','F#3',at=25.15,dur=.2,vel=.62)      # two gulps
hit(25.56,'F#3 A3 D4','D2',.62,50,.0)
# ═ 9 · 25.75–28.1: …and the kid carries the hose ═
C('vcL','D3 A3',at=25.95,dur=2.1,vel=.24,swell=[(0,.3),(.4,1),(1,.5)],rel=.35); I('vaL','F3',at=26.65,dur=1.4,vel=.22,rel=.35)
for t,m in((25.967,'D2'),(26.667,'D2'),(27.35,'Bb1'),(28.033,'A1')): I('cb',m,at=t,dur=.6,vel=.46); I('va','F3',at=t+.03,dur=.35,vel=.22)
for t,m,d in((25.97,'A4',.62),(26.67,'F4',.33),(27.02,'G4',.31),(27.35,'E4',.62),(28.03,'D4',.30)): I('clL',m,at=t,dur=d,vel=.52,rel=.14)
# ═ 10 · 28.1–31.8: he does not even know his name ═
for i,(t,m) in enumerate(((28.40,'D3'),(28.60,'F3'),(28.80,'A3'),(29.20,'G3'),(29.40,'E3'),(29.60,'F3'),(30.00,'A2'),(30.20,'C#3'),(30.40,'E3'))): I('bn',m,at=t,dur=.16,vel=.62)
for t,m,c in((28.40,'D2',DM),(28.80,'A1',DM),(29.20,'C2',CM),(29.60,'F2',F_),(30.00,'A1',A7),(30.40,'A1',A7)): I('cb',m,at=t,dur=.4,vel=.52); C('va',' '.join(c.split()[:2]),at=t+.2,dur=.25,vel=.36); I('vn',c.split()[2],at=t+.2,dur=.25,vel=.34)
I('bn','D3',at=31.02,dur=.14,vel=.66); I('bn','A2',at=31.20,dur=.14,vel=.62); I('mb','D4',at=31.02,dur=.3,vel=.36); I('mb','A3',at=31.20,dur=.3,vel=.34)      # his toes
C('vaL','F3 A3',at=31.32,dur=.52,vel=.26,swell=[(0,.5),(.5,1),(1,.3)],rel=.2); I('vcL','D3',at=31.32,dur=.5,vel=.28,rel=.2)
# ═ 11 · 31.8–38.28: one night ═
def drive(b0,n,root,v0,v1,hi=None):      # low strings, two notes for every stomp
    for k in range(int(n*2)):
        v=v0+(v1-v0)*k/max(1,n*2-1); r=nm(root); m=[r,r+12,r+7,r+12][k%4] if k%2 else r; I('vcS',m+12 if m+12<60 else m,b0+k*.5,.32,v*(1. if k%2==0 else .72)); k%2==0 and I('cb',r,b0+k*.5,.5,v*.92); hi and I('vaS',[nm(x) for x in hi.split()][k%len(hi.split())],b0+k*.5,.28,v*.62)
drive(79.5,.5,'D2',.44,.44); drive(80,7,'D2',.52,.60,'A3 D4 A3 F4'); C('hnL','D3 A3',at=32.0,dur=1.5,vel=.34,swell=[(0,.4),(.6,1),(1,.5)],rel=.3); C('hnL','D3 Bb3',at=33.6,dur=1.2,vel=.38,swell=[(0,.4),(.8,1),(1,.7)],rel=.1); I('ti',38,at=32.0,dur=1,vel=.40); I('ti',38,at=33.6,dur=1,vel=.40)
hit(34.90,'D3 G#3 B3','D2',.74,38,.30); C('vnT','G#4 D5',at=35.0,dur=2.05,vel=.36,swell=[(0,.6),(.3,.35),(1,1.)],rel=.1); I('vcT','F3',at=35.0,dur=2.05,vel=.36,swell=[(0,.7),(.3,.4),(1,1)],rel=.1); I('cbL','D2',at=35.0,dur=2.1,vel=.40,rel=.1)
for i,(t,m) in enumerate(((35.6,'D3'),(36.0,'D#3'),(36.4,'E3'),(36.8,'F3'))): I('bnL',m,at=t,dur=.34,vel=.44+.04*i); I('vcS',nm(m)-12 if nm(m)-12>35 else nm(m),at=t,dur=.2,vel=.50+.05*i); I('cb',nm(m)-12,at=t,dur=.4,vel=.50+.04*i)
for v,c in(('vnT','F5 B5'),('vaL','G#4 D5')): C(v,c,at=37.12,dur=1.12,vel=.56,swell=[(0,.35),(.35,1),(1,1.1)],bend=[(0,-1.2),(.35,0),(.8,.3),(1.12,2.2)],rel=.05)      # his scream
drive(93,2.6,'E2',.62,.78,'B3 E4 B3 F4'); C('hnL','E3 Bb3',at=37.12,dur=1.12,vel=.50,swell=[(0,.4),(1,1.1)],rel=.05); I('tiR',40,at=37.3,dur=.96,vel=.46,swell=[(0,.2),(1,1)],rel=.04); I('cyS',60,at=37.62,dur=.63,vel=.46,rel=.04)
# ═ 12 · 38.3–40.9: inside the helmet: our tune, far away, as if nothing happened ═
for t,m in((38.42,'D5'),(38.62,'F5'),(38.82,'A5'),(39.22,'G5'),(39.42,'A5'),(39.62,'F5'),(40.02,'E5'),(40.22,'F5'),(40.42,'D5')): I('hp',m,at=t,dur=1.2,vel=.34); I('gl',nm(m)+12,at=t,dur=1.2,vel=.13)
I('cbL','D2',at=38.45,dur=2.3,vel=.20,rel=.3); I('vaL','A3',at=38.45,dur=2.3,vel=.16,swell=[(0,.3),(.5,1),(1,.4)],rel=.2)
# ═ 13 · 40.9–47.2: no pull for that. He does the one thing he is never allowed to do ═
for q,n,r,hi,v0,v1 in((102,4,'D2','A3 D4 A3 F4',.54,.60),(106,2,'Bb1','F3 Bb3 F3 D4',.58,.62),(108,2,'G1','G3 Bb3 G3 D4',.60,.66),(110,2,'A1','E3 A3 E3 C#4',.62,.68),(112,2,'F2','F3 A3 F3 D4',.64,.70),(114,2,'G1','G3 Bb3 G3 E4',.68,.76),(116,2,'A1','G3 A3 G3 C#4',.74,.90)): drive(q,n,r,v0,v1,hi)
for t,m,d,v in((40.8,'D3',.36,.44),(41.2,'F3',.36,.46),(41.6,'A3',.72,.50),(42.4,'G3',.36,.50),(42.8,'A3',.36,.52),(43.2,'F3',.72,.54),(44.0,'E3',.36,.54),(44.4,'G3',.36,.56),(44.8,'A3',.72,.60),(45.6,'Bb3',.36,.62),(46.0,'A3',.36,.66),(46.4,'C#4',.36,.72),(46.8,'E4',.36,.80)): I('hnL',m,at=t,dur=d,vel=v,rel=.08); I('hnL',nm(m)-12 if nm(m)-12>=40 else nm(m),at=t,dur=d,vel=v*.7,rel=.08)
C('vnT','D5 F5',at=43.95,dur=1.55,vel=.32,swell=[(0,.2),(1,1)],rel=.1); C('vnT','E5 G5',at=45.55,dur=1.60,vel=.46,swell=[(0,.4),(1,1.15)],rel=.03); I('tiR',45,at=45.6,dur=1.56,vel=.50,swell=[(0,.15),(1,1.1)],rel=.03); I('cyS',60,at=46.3,dur=.87,vel=.50,rel=.03)
for k in range(102,118): I('bd',60,k,.5,.30+.018*(k-102))
hit(47.20,'D3 A3 D4','D2',.98,38,.0); I('bdH',60,at=47.2,dur=.7,vel=.70)
# ═ 14 · 47.2–49.6: he stops. Nothing. ═
I('vnL','A6',at=48.25,dur=1.36,vel=.20,swell=[(0,.1),(1,1)],rel=.04); I('vnL','G#6',at=48.75,dur=.86,vel=.18,swell=[(0,.1),(1,1)],rel=.04); I('vcT','D3',at=48.7,dur=.92,vel=.28,swell=[(0,.1),(1,1)],rel=.04)
# ═ 15 · 49.65–54.8: he comes out, so mad ═
hit(49.65,'D3 A3 D4','D2',.80,38,.30)
def chase(t0,n,cell,v0,v1,dt=.1): 
    for k in range(n): v=v0+(v1-v0)*k/n; m=nm(cell[k%len(cell)]); I('vaS',m,at=t0+k*dt,dur=.09,vel=v*(1. if k%4==0 else .72)); k%2==0 and I('vnS',m+12,at=t0+k*dt,dur=.09,vel=v*.7)
chase(49.80,8,['D4','E4','F4','D4','E4','F4','G4','E4'],.44,.56); chase(50.60,8,['F4','G4','A4','F4','G4','A4','Bb4','G4'],.50,.62); chase(51.40,8,['A4','Bb4','C5','A4','Bb4','C5','D5','C5'],.56,.72)
for i,t in enumerate(np.arange(49.80,52.15,.4)): I('cb',['D2','D2','F2','F2','G1','A1'][i],at=t,dur=.35,vel=.66); I('vcS',nm(['D2','D2','F2','F2','G2','A2'][i])+12*(i<4),at=t,dur=.2,vel=.62); I('bd',60,at=t,dur=.5,vel=.42)
for t,m in((50.0,'D3'),(50.4,'F3'),(50.8,'A3'),(51.2,'G#3'),(51.6,'A3'),(51.8,'Bb3')): I('hn',m,at=t,dur=.22,vel=.60); I('tb',nm(m)-12 if nm(m)-12>=34 else nm(m),at=t,dur=.22,vel=.58)
hit(52.22,'D3 G#3 B3','D2',.86,38,.30)
for i,t in enumerate(np.arange(52.6,54.25,.2)): I('vcS','D3' if i%2==0 else 'D#3',at=t,dur=.15,vel=.50+.02*i); I('vaS','A3' if i%2==0 else 'Bb3',at=t,dur=.15,vel=.40+.02*i); i%2==0 and I('cb','D2',at=t,dur=.35,vel=.60)
C('hnL','D3 G#3',at=52.72,dur=.5,vel=.46,rel=.1); C('hnL','D#3 A3',at=53.30,dur=.6,vel=.52,rel=.1); I('tiR',38,at=53.7,dur=1.02,vel=.52,swell=[(0,.15),(1,1.1)],rel=.04); C('vnT','G#4 D5 F5',at=53.7,dur=1.02,vel=.46,swell=[(0,.2),(1,1.15)],rel=.04); I('cyS',60,at=54.05,dur=.68,vel=.52,rel=.04)
hit(54.80,'D3 F3 Bb3','Bb1',1.0,38,.62,w=1.6); I('bdH',60,at=54.80,dur=1.2,vel=.85); C('vcL','Bb2 F3',at=54.82,dur=1.2,vel=.44,swell=[(0,1),(1,.2)],rel=.3); C('hnL','D3 F3 Bb3',at=54.82,dur=.95,vel=.50,swell=[(0,1),(1,.2)],rel=.3); I('tiR',38,at=54.9,dur=1.0,vel=.40,swell=[(0,1),(1,.1)],rel=.2)
# ═ 16 · 56–61.2: he looks at the fire. He looks at the kid. (our tune, slow, in major) ═
for t,ch,bs,d in((56.05,'F#3 B3','B2',1.55),(57.60,'G3 B3','G2',1.55),(59.20,'F#3 A3','D3',.78),(60.00,'G3 B3','E2',.62),(60.64,'E3 A3','A2',.62)): C('vaL',ch,at=t,dur=d,vel=.28,swell=[(0,.5),(.45,1),(1,.6)],rel=.35); I('vcL',bs,at=t,dur=d,vel=.32,swell=[(0,.5),(.45,1),(1,.6)],rel=.35)
for t,m,d,v in((56.12,'D5',.50,.40),(56.64,'F#5',.50,.44),(57.16,'A5',.86,.50),(58.06,'B5',.42,.50),(58.50,'A5',.42,.46),(58.94,'F#5',.86,.44),(59.84,'E5',.40,.44),(60.26,'F#5',.40,.46),(60.68,'G5',.28,.46),(60.98,'E5',.26,.44)): I('sv',nm(m),at=t,dur=d,vel=v,rel=.22,swell=[(0,.75),(.4,1),(1,.8)])
for t,c in((56.10,'B2 F#3 B3 D4'),(57.64,'G2 D3 G3 B3'),(59.22,'D3 A3 D4 F#4'),(60.02,'E3 B3 E4'),(60.66,'A2 E3 A3')): [I('hp',m,at=t+i*.13,dur=1.4,vel=.30-.02*i) for i,m in enumerate(c.split())]
# ═ 17 · 61.2–64.07: that is why nobody calls him Shoes anymore ═
for t,ch,bs,d in((61.24,'F#3 A3 D4','D3',.96),(62.24,'G3 B3 D4','G2',.96),(63.24,'G3 A3 C#4','A2',.80)): C('vaL',' '.join(ch.split()[:2]),at=t,dur=d,vel=.36,rel=.2); I('hnL',ch.split()[2],at=t,dur=d,vel=.36,rel=.2); I('vcL',bs,at=t,dur=d,vel=.40,rel=.2); I('cb',nm(bs)-12 if nm(bs)>45 else nm(bs),at=t,dur=.8,vel=.48)
for t,m,d in((61.24,'D5',.30),(61.56,'F#5',.30),(61.88,'A5',.62),(62.52,'B5',.30),(62.84,'A5',.30),(63.16,'G5',.28),(63.46,'E5',.28),(63.76,'C#5',.26)): I('sv',m,at=t,dur=d,vel=.52,rel=.10); I('clL',nm(m)-12,at=t,dur=d,vel=.34,rel=.10)
[I('gl',m,at=62.13+i*.05,dur=1.6,vel=.38) for i,m in enumerate((86,93,98))]                        # the medal
I('snR',60,at=63.20,dur=.84,vel=.42,swell=[(0,.1),(1,1)],rel=.04); I('tiR',45,at=63.20,dur=.84,vel=.42,swell=[(0,.1),(1,1)],rel=.04); I('cyS',60,at=63.42,dur=.62,vel=.40,rel=.04)
# ═ 18 · 64.07–66.07: the whole town knows (five stomps, then second 0.0 again) ═
b0=(LOOP-2.0)/.4; hit(LOOP-2.0,'A3 C#4 E4','A1',.72,45,.44); oom(b0+1,'D2 A1 G1 A1','|'.join([D,D,GM,A7]),.66,tub=.9)
ET="A4':.5 C#5':.5 D5':.5 F#5':.5 A5!:1 G5':.5 F5':.5 E5':.5 C#5':.5"; L('sv',ET,b0,.68,.80); L('cl',ET,b0,.50); L('tp',up(ET,-1),b0,.52,.75); L('hn',up(ET,-1),b0,.46); L('pc',up(ET,1),b0,.36)
for k in range(5): I('bd',60,b0+k,.6,.44); I('sn',60,b0+k+.5,.2,.42); I('sn',60,b0+k+.75,.2,.26); I('tm',60,b0+k+.5,.3,.44)
if __name__=='__main__':
    import soundfile as sf,dsp
    x,_=s.mix(wet=1.0); x=x/np.abs(x).max()*.8; sf.write('/work/bl/fire/snd/out/music_raw.wav',x,SR,subtype='PCM_24'); k=dsp.kfilt(x.T)**2; print('music',round(len(x)/SR,3),'s; loudness per second:',' '.join(str(int(round(-0.691+10*np.log10(k[:,int(i*SR):int((i+1)*SR)].mean(1).sum()+1e-12)))) for i in range(int(len(x)/SR))))
