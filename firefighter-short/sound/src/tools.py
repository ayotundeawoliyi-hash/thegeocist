# tools.py: building blocks for sound effects. Real CC0 recordings (freesound clips via ESC-50, VSCO 2 percussion) + sounds made here from noise and damped tones.
import sys,glob,os,re,numpy as np,soundfile as sf
from scipy import signal
sys.path[:0]=["/work/bl/fire/snd/src","/work/king/snd/src",'/home/user/thegeocist/iceland-short/audio']; import dsp
from dsp import SR,lp,hp,bp,peq,shelf,colored,modal,fades,make_ir,convolve_st,momentary_max,ns,tt
from sfx_gen import whoosh,creak,wood_crack,timber_tear,clink,WOOD,TIMBER
import orch
ESC='/work/ice/snd/lib/esc50/audio/'; VS=orch.R0+'Percussion/'
R=np.random.default_rng(1424); _c={}
def raw(f):
    if f not in _c: x,sr=sf.read(f,always_2d=True); x=x.mean(1); _c[f]=(signal.resample_poly(x,160,147) if sr==44100 else x)
    return _c[f]
def E(n,a=0,d=None,sp=1.,fin=.004,fout=.05,lo=None,hi=None,g=1.):      # a slice of a real recording: start, length, speed, fades, band
    x=raw((ESC+n+'.wav') if not n.startswith('/') else n); i=int(a*SR); x=x[i:i+int(d*sp*SR)] if d else x[i:]; x=x.copy()
    if sp!=1: p=np.arange(0,len(x)-1,sp); x=np.interp(p,np.arange(len(x)),x)
    if lo: x=hp(x,lo)
    if hi: x=lp(x,hi)
    return g*fades(x,fin,min(fout,len(x)/SR*.6))
def V(p,i=0,**k): F=sorted(glob.glob(VS+p)); assert F,p; return E(F[i%len(F)],**k)
def norm(x,p=1.): return x*p/(np.abs(x).max()+1e-9)
def add(*L,dur=None):    # [(sound, at, gain)…] into one mono buffer, each normalised to its peak first
    n=max(int((t+len(x)/SR)*SR)+2 for x,t,g in L); y=np.zeros(n)
    for x,t,g in L: i=int(t*SR); y[i:i+len(x)]+=norm(x)*g
    return y
def env(x,pts): t=np.arange(len(x))/SR; return x*np.interp(t,[p[0] for p in pts],[p[1] for p in pts])
def noise(d,lo=None,hi=None,slope=0.): n=ns(d); x=colored(n,R,slope); x=hp(x,lo) if lo else x; return norm(lp(x,hi) if hi else x)
def thump(f0=80,f1=48,d=.22,t=.06): n=ns(d); u=np.arange(n)/SR; f=f1+(f0-f1)*np.exp(-u/.02); return fades(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-u/t),.001,.03)
def grains(d,rate,lo,hi,pts,g=(.0008,.004)):      # crackle: snow, paper, sawdust
    n=ns(d); y=np.zeros(n+2000); t=0
    while t<d:
        a=np.interp(t,[p[0] for p in pts],[p[1] for p in pts]); t+=R.exponential(1/max(rate*(.15+a),1)); k=int(t*SR); L=int(R.uniform(*g)*5*SR)
        if k+L<n and a>.01: y[k:k+L]+=R.standard_normal(L)*np.exp(-np.arange(L)/(L/5))*a*R.uniform(.25,1)**2
    return fades(bp(y[:n],lo,hi),.001,.02)
CR=[('5-263491-A-25',.34,.20),('5-263491-A-25',.68,.17),('5-263491-A-25',2.59,.19),('5-263491-A-25',3.79,.18),('5-263491-A-25',4.70,.22),('5-263501-A-25',.24,.20),('5-263501-A-25',1.15,.18),('5-263501-A-25',1.52,.17),('5-263501-A-25',2.52,.23),('5-263501-A-25',3.90,.12),('5-263501-A-25',4.38,.24)]; _k=[0]
def step(w=1.,sp=None):      # a boot in dry snow: real crunch, squeezed powder, a little weight
    _k[0]+=1; n,a,d=CR[(_k[0]*4)%len(CR)]; s=sp or R.uniform(.92,1.12)/w**.3; return add((E(n,a,d,s,lo=250,fout=.07),0,.85),(grains(.17,900,900,5200,[(0,.2),(.03,1),(.08,.5),(.17,0)]),.004,.42),(thump(95*w**-.4,55,.10,.03),.004,.40*w))
def paper(d,pts,flap=0.): x=grains(d,2600,900,8500,pts,(.0003,.0022))+.35*noise(d,1800,7000)*np.interp(np.arange(ns(d))/SR,[p[0] for p in pts],[p[1] for p in pts])*np.abs(np.max(1e-3)); x=x if not flap else x*(.45+.55*np.abs(np.sin(np.pi*flap*np.arange(len(x))/SR+1))); return norm(x)
def cloth(d,pk,flap=0.): x=whoosh(d,R,peak=pk,f_lo=180,f_hi=1100,width=1.1,tail=d*.28,air=.05); return x if not flap else x*(.5+.5*np.abs(np.sin(np.pi*flap*np.arange(len(x))/SR)))
def ice_tick(f=2600,d=.12): return modal(d,[(f,1,.018),(f*1.72,.6,.012),(f*2.61,.35,.008)],R)
GL=['3-203374-A-39','3-203377-A-39','3-203373-A-39','3-203375-A-39']
def pick(v=1.,sp=1.,i=0):   # steel into ice and sawdust: a dull crack, a short ring, crumbs
    return add((V('Anvil_Hit1*',i,d=.16,sp=1.75*sp,lo=900,fout=.12),0,.50),(E(GL[i%4],0,.13,.62*sp,hi=6500,fout=.09),.001,.60),(V('BDrumNewhit_v3*',i,d=.20,sp=1.5*sp,fout=.12),0,.95),(E('1-103999-A-30',[.02,.26,.47][i%3],.12,.9*sp,fout=.06),.001,.65),(E('5-263491-A-25',[.34,2.59,4.7][i%3],.2,1.25),.05,.20),(grains(.42,70,2500,9000,[(0,.0),(.06,.8),(.42,0)],(.001,.004)),.05,.22))
def laugh(L,d=1.5): return add(*[(E(n,a,q,sp,lo=160,fout=.12),t,g) for n,a,q,sp,t,g in L])
Q=[]     # (time, name, sound, loudness, pan, room, how the sound is set on the time, bus)
def cue(t,name,x,lv,pan=0.,room=.12,sync='peak',bus='fx',src=''): Q.append(dict(t=t,name=name,x=x,lv=lv,pan=pan,room=room,sync=sync,bus=bus,src=src))
def walk(name,pts,t0,t1,st,stop,lv,pan=(0,0),w=1.,ea=.3,every=1):      # one crunch for every footfall, at the moment the print appears in the snow
    P=np.array(pts,float); L=np.sqrt((np.diff(P,axis=0)**2).sum(1)).sum(); sE=L-(.34 if stop>0 else 0); wv=1/(1-ea/2); u=np.linspace(0,1,4000); so=np.where(u<ea,wv*u*u/(2*ea),wv*(u-ea/2))*sE; ks=np.arange(0,int(sE/(st/2))+1)*st/2; T=[t0+u[np.argmax(so>=k)]*(t1-t0) for k in ks if so[-1]>=k]
    if stop>0: T.append(t1+stop*.9)
    T=[t for i,t in enumerate(T) if t>t0+.03 or i]
    for i,t in enumerate(T[::every]): f=(t-t0)/(t1-t0); cue(t,f'{name}: step in the snow',step(w),lv+R.uniform(-1.2,1.2),pan[0]+(pan[1]-pan[0])*min(1,f),.06,'peak','foley')
T_=lambda t0,x: x
def bed(n,a,b,hi=None,lo=60,fi=.4,fo=.4):
    x=raw(ESC+n+'.wav'); x=hp(x,lo); x=lp(x,hi) if hi else x; L=ns(b-a); y=np.zeros(L+SR); p=0; xf=ns(.6); w=np.sqrt(np.linspace(0,1,xf)); s=x[ns(.1):-ns(.1)].copy(); s[:xf]*=w; s[-xf:]*=w[::-1]
    while p<L: q=min(len(s),len(y)-p); y[p:p+q]+=s[:q]; p+=len(s)-xf
    return fades(y[:L],fi,fo)

LOUD=()
# ═ tools of this film ═
SAWS=[(.60,.35),(1.02,.43),(1.52,.33),(1.92,.43),(2.40,.32),(2.80,.42),(3.25,.33),(3.65,.45),(4.17,.28)]
def saw(t0,t1,f,pts,sp=1.3,ph=0.,hi=9000,dust=.12):      # a real hand saw, one stroke for every half turn of the arm: loudest where the blade is fastest (|cos 2πft| like in the picture)
    h=1/(2*f); y=np.zeros(int((t1-t0+.3)*SR)); 
    for j in range(int(np.ceil((t0-ph)/h-.5)),int(np.floor((t1-ph)/h+.5))+1):
        c=ph+j*h; a,d=SAWS[j%9]; L=h*1.12; q=min(sp,d/L); x=E('4-251645-A-49',a+(d-L*q)*.5,L,q,lo=240,hi=hi,fin=.001,fout=.001); w=np.sin(np.pi*np.linspace(0,1,len(x)))**.7; x=norm(x)*w*(1. if j%2==0 else .66)*np.interp(c,[p[0] for p in pts],[p[1] for p in pts]); x=x+dust*norm(grains(L,500,3500,10000,[(0,0),(L*.5,1),(L,0)]))[:len(x)]*np.abs(x).max()
        i=int((c-L/2-t0)*SR); 
        if i<0: x=x[-i:]; i=0
        n=min(len(x),len(y)-i); 
        if n>0: y[i:i+n]+=x[:n]
    return y
KN=[('1-103999-A-30',.02),('1-103999-A-30',.26),('1-103999-A-30',.47),('2-118624-A-30',.10),('2-118624-A-30',.29)]
def tok(i=0,f=520,sp=1.): n,a=KN[i%5]; return add((E(n,a,.11,sp,fout=.06),0,1),(modal(.12,[(f,1,.022),(f*2.42,.5,.012),(f*4.1,.25,.006)],R),0,.55))      # a small piece of wood on the floor
def wood(i=0,sp=1.,big=1.): return add((V('BDrumNewhit_v5*',i,d=.30,sp=1.25*sp,fout=.16),0,.8*big),(E('2-118624-A-30',[.10,.29,.50][i%3],.17,.9*sp),.002,.9),(E('1-103999-A-30',[.02,.26,.47][i%3],.12,.8*sp),.001,.5))   # furniture on stone
def heel(i=0,sp=1.): return E('4-198962-A-25',[.26,.71,1.22,2.36,3.22][i%5],.14,sp,fout=.07,hi=3400)                                    # a small boot on the hall floor
def boots(i=0,w=1.): return add((heel(i,1.12),0,.9),(heel(i+2,1.05),.012,.8),(thump(105,62,.14,.04),.002,.75*w),(cloth(.16,.03),0,.12))      # both boots land
def jing(k=1.): return add(*[(modal(.35,[(f*k,1,.07),(f*k*1.51,.6,.05),(f*k*2.76,.35,.03)],R),t,g) for f,t,g in((2310,0,1),(2780,.022,.7),(3240,.051,.45))])     # the crown shakes: small gold parts
def leather(a=0,d=.24,sp=1.35): return E('3-103401-A-33',[.35,.98,2.0,2.25,3.65][a%5],d,sp,lo=420,hi=5200,fin=.02,fout=.08)
def run(name,t0,t1,dt,lv,pan=(0,0),bus='foley',f=None,sp=1.1,room=.18):
    for i,t in enumerate(np.arange(t0,t1+.001,dt)): u=(t-t0)/max(t1-t0,.01); cue(t,name,f(i) if f else heel(i,sp*R.uniform(.95,1.06)),lv+R.uniform(-1.3,1.3),pan[0]+(pan[1]-pan[0])*u,room,'peak',bus)
def crowd(d,rate,pts,f,g0=.35):      # many small feet: f() at random moments, density and strength follow pts
    y=np.zeros(int((d+.7)*SR)); t=0.
    while t<d:
        a=float(np.interp(t,[p[0] for p in pts],[p[1] for p in pts])); t+=R.exponential(1/max(rate,1)); 
        if a<.01 or t>=d: continue
        x=norm(f())*a*R.uniform(g0,1); i=int(t*SR); n=min(len(x),len(y)-i); y[i:i+n]+=x[:n]
    return y
def flaps(d,f,pts,ph=0.):      # a dove's wings: soft double strokes of air and feathers
    y=np.zeros(int((d+.3)*SR))
    for t in np.arange(ph/f,d,1/f):
        a=np.interp(t,[p[0] for p in pts],[p[1] for p in pts]); x=add((env(noise(.11,350,2600,.7),[(0,0),(.022,1),(.06,.35),(.11,0)]),0,1),(env(noise(.05,2500,7000),[(0,0),(.010,1),(.05,0)]),.004,.30))*a*R.uniform(.8,1); i=int(t*SR); n=min(len(x),len(y)-i); y[i:i+n]+=x[:n]
    return y
def sweep(d=.40): return env(noise(d,1500,7500,-.2)*(1+.5*np.sin(2*np.pi*(38+9*np.sin(9*tt(d)))*tt(d))),[(0,0),(d*.35,1),(d*.7,.6),(d,0)])      # broom on stone
def hen(a,d,sp=1.): return E('4-197103-A-6',a,d,sp,lo=320,hi=6500,fout=.05)
def moo(a=.58,d=.72,sp=1.,hi=None): return E('5-194899-A-3',a,d,sp,lo=90,hi=hi,fin=.02,fout=.10)
def plate(f=2900,g=.5): return add((clink(R,f,.18,.9),0,1),(clink(R,f*1.31,.14,.7),.034,.55),(clink(R,f*.92,.14,.6),.075,.35),(tok(1,900,1.4),0,g))
def steam(d=.6): return env(noise(d,1800,8000),[(0,0),(.08,1),(d,0)])
def droplets(n,d): return add(*[(E('4-188293-A-15',[.25,1.31,3.43,4.49][i%4],.16,R.uniform(.85,1.35),fout=.10),float(t),R.uniform(.35,1)) for i,t in enumerate(np.sort(R.uniform(0,d,n)))])
def swish(d,pk,lo=260,hi=1500,w=.95): return whoosh(d,R,peak=pk,f_lo=lo,f_hi=hi,width=w,tail=d*.24,air=.06)
def armour(k=1.,n=4): return add(*[(clink(R,R.uniform(1500,3300)*k,.12,.8),i*.045+R.uniform(0,.02),R.uniform(.3,1)) for i in range(n)])
def bump(i=0): return add((E('4-261068-A-30',.83,.22,1.15,fout=.12),0,.9),(E('2-118624-A-30',[.10,.29][i%2],.16,.95),0,1),(thump(190,88,.16,.035),0,.8),(V('LogDrumLo_MedM_v2*',i,d=.22,sp=1.7,fout=.14),0,.35))

# ═ new for the firefighter film ═
def slow(n,f,lo=.35,seed=None): r=np.random.default_rng(seed) if seed is not None else R; m=max(4,int(n/SR*f)+4); return np.interp(np.linspace(0,m-1,n),np.arange(m),r.uniform(lo,1,m))      # irregular rise and fall, about f times per second
def flat(d,pts): return np.interp(tt(d),[p[0] for p in pts],[p[1] for p in pts])
SOLE=[.26,.71,1.22,2.36,3.22]
def air(d,pts,f=520,lo=240,hi=3000): x=env(noise(d,lo,hi,.9),pts); x=peq(x,f,8,1.1); return norm(peq(x,f*2.7,4,1.5))      # air pushed through a leather bag
def stomp(k,w=1.,wind=.42,bright=1.):      # the heart of the film: the bag breathes out, the boot meets the wooden pedal, a small brass valve closes
    l=k%2==0; a=air(.34,[(0,0),(.09,.30),(.17,1),(.215,.50),(.34,0)],560 if l else 455)
    hit=add((E('4-198962-A-25',SOLE[(k*2)%5],.14,1.03 if l else .95,fout=.07,hi=7000*bright),0,.80),(E('2-118624-A-30',[.10,.29,.50][k%3],.17,.80 if l else .74),.001,.95),(thump(114 if l else 102,56,.19,.05),.001,.85*w),(modal(.10,[(2380 if l else 2210,1,.016),(3660,.5,.010),(5200,.25,.006)],R),.018,.15*bright))
    return add((a,0,wind),(hit,.170,1.))
def puff(k,w=1.):      # the same air, 40 metres of hose later: it arrives inside the helmet
    x=air(.36,[(0,0),(.045,1),(.12,.62),(.22,.30),(.36,0)],640 if k%2==0 else 560,170,4200); return add((x,0,1.),(thump(170,95,.07,.016),.004,.22*w),(env(noise(.05,900,3000),[(0,0),(.004,1),(.05,0)]),.002,.10))
def helm(x,cut=1500):      # how things sound inside a leather helmet: dull, close, with very short reflections
    x=np.concatenate([np.asarray(x,float),np.zeros(ns(.03))]); y=lp(x,cut); y=peq(y,310,6,1.0); y=peq(y,820,3,1.6)
    for d,g in((.0019,.45),(.0034,-.28),(.0053,.20)): k=ns(d); y[k:]+=g*lp(x,cut*1.4)[:-k]
    return y
def fire(a,b,roar=1.,mid=.35,crack=1.,hi=8000,fi=.4,fo=.4,seed=1):      # a big fire: low roar that breathes, a flickering middle, real crackle on top
    d=b-a; L=ns(d); lo=lp(bed('5-213802-A-12',a,b,None,38,.01,.01),460); lo=norm(lo)*slow(L,2.6,.55,seed); r=np.random.default_rng(seed+50); m=colored(L,r,1.1); m=bp(m,220,1700); m=norm(m)*slow(L,7.,.30,seed+1)*slow(L,1.7,.55,seed+2); c=hp(bed('4-182368-A-12',a,b,hi,None or 60,.01,.01),700); c2=hp(bed('5-189212-A-12',a,b,hi,60,.01,.01),650); c=norm(c)+.8*norm(c2)
    n=min(len(lo),len(m),len(c)); return fades(roar*lo[:n]+mid*m[:n]+.55*crack*c[:n],fi,fo)
def beam(i=0,sp=1.,big=1.): return add((wood_crack(R),0,.9),(E('2-117615-D-48',[3.48,1.98][i%2],.55,.82*sp,lo=45,fout=.35),0,.85*big),(E('2-117615-C-48',3.25,.60,.90*sp,lo=40,fout=.4),.004,.8*big),(creak(.42,R,60,120,TIMBER),.03,.35),(grains(.6,60,900,6000,[(0,1),(.6,0)],(.001,.006)),.02,.25))      # a big beam breaks
BD=[(.10,.17),(.29,.17),(.50,.17)]
def board(i=0,w=1.): return add((heel(i,.90),0,.75),(E('2-118624-A-30',BD[i%3][0],.17,.66),.002,.70),(thump(86,48,.20,.05),.002,.75*w),(creak(.12,R,130,190),.05,.10))      # heavy boot on an old wooden floor
def stone(i=0,w=1.,sp=.92): return add((heel(i,sp),0,1.),(thump(98,58,.12,.03),.002,.55*w),(grains(.07,500,900,4200,[(0,1),(.07,0)],(.0008,.003)),.004,.22))      # heavy boot on cobbles
CL=[.91,1.10,1.24,1.35,2.27,2.49,2.84]
def clap1(i=0,sp=1.): return E('3-130330-A-22',CL[i%7]-.004,.085,sp,fin=.001,fout=.05,lo=300)
def townclap(n=9,spread=.020,lo=.35): return add(*[(lp(clap1(int(R.integers(7)),R.uniform(.82,1.22)),R.uniform(3200,7500)),.05+float(np.clip(R.normal(0,spread),-.045,.045)),R.uniform(lo,1)) for _ in range(n)],(np.zeros(ns(.20)),0,0))
def drag(d,pts,bumps=7.,lo=130,hi=1900,seed=3):      # the heavy leather hose over cobbles
    n=ns(d); x=norm(noise(d,lo,hi,1.0))*slow(n,bumps,.25,seed)+.55*norm(grains(d,420,450,3200,[(0,1),(d,1)],(.001,.006)))[:n]*slow(n,bumps*1.3,.2,seed+1); return x*flat(d,pts)
def tug(i=0): return add((leather(i,.20,1.05),0,.85),(thump(120,74,.13,.035),.006,.8),(E('2-118624-A-30',[.10,.29,.50][i%3],.13,1.05,fout=.08),.012,.35),(clink(R,1900+140*i,.12,.6),.016,.22))      # the hose goes tight, the brass coupling knocks
def breathe_(kind='in',d=1.,sp=1.,lo=200,hi=5000): n,a,q={'in':('3-166125-A-23',1.28,.62),'out':('3-166125-A-23',3.27,.45),'pant':('5-238492-A-23',.13,.57),'pant2':('5-238492-A-23',.72,.23)}[kind]; return E(n,a,q,sp,lo=lo,hi=hi,fin=.04,fout=.14)
def slate(i=0): return add((modal(.16,[(1240+170*i,1,.020),(2310+150*i,.7,.013),(3900,.4,.007)],R),0,1.),(E('3-203375-A-39',0,.10,.70,hi=5200,fout=.07),.001,.55),(thump(200,120,.06,.014),0,.5))      # a roof slate hits the stones and breaks
def heart(): return add((thump(64,42,.24,.075),0,1.),(thump(58,40,.20,.06),.17,.62))
def rumble(d,pts,cut=130): return env(lp(colored(ns(d),R,1.6),cut),pts)
def debris(d,rate,pts): return crowd(d,rate,pts,lambda:[lambda:tok(int(R.integers(5)),R.uniform(300,620),R.uniform(.7,1.1)),lambda:slate(int(R.integers(4))),lambda:stone(int(R.integers(5)),.8,R.uniform(.8,1.3)),lambda:E(GL[int(R.integers(4))],0,.25,R.uniform(.7,1.2),fout=.15)][int(R.integers(4))]())
def collapse():      # the whole roof comes down
    boom=add((thump(66,27,1.5,.42),0,1.),(E('2-117615-C-48',3.25,1.0,.62,lo=30,fout=.7),0,.95),(E('2-117615-D-48',3.48,.8,.55,lo=30,fout=.6),.05,.75),(V('BDrumNewhit_v5*',0,d=1.6,sp=.62,fout=1.0),0,.85),(V('BDrumNewhit_v5*',1,d=1.4,sp=.50,fout=1.0),.16,.55))
    wood_=add((wood_crack(R),0,1.),(wood_crack(R),.09,.8),(wood_crack(R),.21,.75),(wood_crack(R),.38,.5),(timber_tear(R,.7),.05,.6),(E('2-117615-E-48',1.0,.6,.7,lo=60,fout=.4),.30,.5))
    top=add((debris(1.9,46,[(0,1),(.35,1),(.9,.5),(1.9,.08)]),0,1.),(E('2-173559-A-39',0,1.0,.85,fout=.6),.06,.45),(E('3-203373-A-39',0,.8,.8,fout=.5),.34,.35)); low=rumble(3.2,[(0,.3),(.08,1),(.7,.62),(1.8,.25),(3.2,0)])
    dust=env(noise(3.0,200,3200,1.0),[(0,.2),(.16,1),(.8,.5),(1.8,.18),(3.0,0)])
    return add((boom,0,1.),(wood_,0,.62),(top,.02,.42),(low,0,.70),(dust,.02,.26))
def helmet_hit(i=0,w=1.): return add((modal(.30,[(523+31*i,1,.045),(1187,.55,.03),(2043,.35,.02),(3310,.2,.012)],R),0,.45),(thump(150,84,.12,.03),0,1.*w),(E('4-198962-A-25',SOLE[i%5],.12,.75,fout=.08),.001,.7),(leather(i,.14,1.2),.004,.35))      # thick leather with brass rings on stone
