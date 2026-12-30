# mix.py: voice + music + effects + air. Measures every cue against everything else that sounds at that moment.
import sys,json,subprocess,numpy as np,soundfile as sf
from scipy import signal,ndimage
sys.path[:0]=['/work/bl/fire/snd/src','/work/king/snd/src','/home/user/thegeocist/iceland-short/audio']; import dsp
from dsp import SR,lp,hp,peq,shelf,make_ir,convolve_st,dbg
S='/work/bl/fire/'; OUT=S+'snd/out/'; DUR=1982/30; N=int(round(DUR*SR))      # 1982 pictures at 30 per second
import fx
lu=lambda x: float(-0.691+10*np.log10((dsp.kfilt(x)**2).mean(1).sum()+1e-12))
W=json.load(open(S+'voice/words.json')); W=W['words'] if isinstance(W,dict) else W; ws=[(w['t'],w['e']) for w in W]
v,sr=sf.read(S+'voice/voice.wav',always_2d=True); v=v.mean(1); assert sr==SR; v=np.pad(v,(0,max(0,N-len(v))))[:N]
v=hp(v,70); v=peq(v,240,-1.2,.9); v=peq(v,3300,1.0,.8); v=np.stack([v,v]); v*=dbg(-15.0-dsp.integrated(v))
# how much is being spoken right now (0…1), for the ducking
c=1000; nc=int(66.2*c); act=np.zeros(nc)
for a,b in ws: act[max(0,int((a-.06)*c)):int((b+.10)*c)]=1
def follow(x,att,rel):
    ka,kr=1-np.exp(-1/(att*c)),1-np.exp(-1/(rel*c)); y=np.zeros_like(x); e=0.
    for i,t in enumerate(x): e+=(t-e)*(ka if t>e else kr); y[i]=e
    return y
cur=lambda env: np.interp(np.arange(N)/SR,np.arange(nc)/c,env); duck=cur(follow(act,.06,.38))
m,sr=sf.read(OUT+'music_raw.wav',always_2d=True); m=m.T; m=np.pad(m,((0,0),(0,max(0,N-m.shape[1]))),mode='wrap')[:,:N]; m=hp(m,34); m=peq(m,2700,-3.0,.7); m=peq(m,420,-1.0,.8)
# music level: evened out half way, bar by bar; the planned holes stay holes
hop=int(.1*SR); k=dsp.kfilt(m)**2; e=np.array([k[:,max(0,i-SR):i+SR].mean(1).sum() for i in range(0,N,hop)]); L=-0.691+10*np.log10(e+1e-12); ref=np.percentile(L,60); lev=np.clip(-.45*(L-ref),-3,4); hole=L<ref-14; lev[hole]=0; lev=ndimage.gaussian_filter1d(lev,8); lev=np.interp(np.arange(N),np.arange(len(lev))*hop,lev)
SEC=[(0,1.2),(3,.2),(6.2,0),(8.8,-.6),(12.3,-.2),(13.8,.6),(16.8,.8),(19.4,.4),(20.7,1.4),(23.8,.6),(25.6,.2),(26,1.0),(28.2,-.2),(31.6,.0),(32,.6),(34.8,1.0),(37,1.2),(38.2,.8),(38.4,0),(40.8,.2),(44,.8),(47.1,1.6),(47.9,0),(48.2,-2),(49.6,0),(49.7,1.4),(54.2,1.2),(54.8,2.2),(56,.6),(57,1.0),(61,1.0),(63.8,.8),(64.1,1.4),(66.06,1.2)]
sec=np.interp(np.arange(N)/SR,[a for a,_ in SEC],[b for _,b in SEC]); m=m*dbg(lev+sec); m*=dbg(-25.6-dsp.integrated(m)); m*=dbg(-2.8*duck)
B,info=fx.render(); T=lambda x: x[:,:N]
ff,fo,be,ro=(T(B[k]) for k in('fx','foley','bed','room')); G=dict(fx=1.2,foley=1.5,bed=1.0,room=.8)
# the first sentence: effects 5–6 LU under the voice (and the last second, so that the loop does not jump)
opn=np.interp(np.arange(N)/SR,[0,3.0,3.8,DUR-2.1,DUR-1.9],[1.2,1.2,0,0,1.2]); g1=dbg(G['fx']-1.0*duck+opn); g2=dbg(G['foley']-.8*duck+.7*opn); ff=ff*g1; fo=fo*g2; be=be*dbg(G['bed']); ro=ro*dbg(G['room']-1.0*duck)
rest=v+m+ff+fo+be+ro
def limiter(x,ceil_db,look=.003,rel=.08):
    cc=dbg(ceil_db); n=x.shape[1]; up=np.abs(signal.resample_poly(x,4,1,axis=-1)).max(0); pk=np.pad(up,(0,max(0,4*n-len(up))))[:4*n].reshape(n,4).max(1); gr=np.minimum(1.,cc/np.maximum(pk,1e-12)); La=int(look*SR); g=ndimage.minimum_filter1d(gr,2*La+1,mode='nearest'); kr=1-np.exp(-1/(rel*SR)); o=np.empty(n); q=1.
    for i in range(n): q=min(g[i],q+(1-q)*kr); o[i]=q
    o=ndimage.uniform_filter1d(o,La,mode='nearest'); return x*np.minimum(o,1),o
x=rest*dbg(-14.0-dsp.integrated(rest)); y,gr=limiter(x,-2.3); y*=dbg(np.clip(-14.0-dsp.integrated(y),-.6,.6)); tp=20*np.log10(dsp.true_peak(y)) if dsp.true_peak(y)>0 and dsp.true_peak(y)<4 else dsp.true_peak(y)
sf.write(OUT+'mix.wav',y.T,SR,subtype='PCM_24'); [sf.write(OUT+f'stem_{n}.wav',s.T,SR,subtype='PCM_24') for n,s in(('voice',v),('music',m),('fx',ff+ro),('foley',fo),('air',be))]
print('mix LUFS',round(dsp.integrated(y),2),'true peak dBTP',round(float(tp),2),'limiter at most',round(20*np.log10(gr.min()),1),'dB, active',round(100*(gr<.98).mean(),1),'% of the time')
sp=np.concatenate([np.arange(int(a*SR),min(N,int(b*SR))) for a,b in ws]); V=lu(v[:,sp]); print('while speaking: voice',round(V,1),'| music',round(lu(m[:,sp])-V,1),'| effects',round(lu((ff+ro)[:,sp])-V,1),'| small sounds',round(lu(fo[:,sp])-V,1),'| air',round(lu(be[:,sp])-V,1),'LU'); a=slice(0,int(4.0*SR)); print('first 4 s: music',round(lu(m[:,a])-V,1),'effects',round(lu((ff+ro)[:,a])-V,1))
vp=np.percentile(np.abs(v[0,sp]),99.9); print('voice p99.9 peak',round(float(vp),3),'loudest effect peaks:',sorted([(q['peak'],q['name'],q['t']) for q in info],reverse=True)[:6])
# audibility: the best third-octave band of each cue against all other sound in the same 60 ms
if '-a' in sys.argv:
    F=np.geomspace(100,10000,21); nf=2048; f=np.fft.rfftfreq(nf,1/SR); bands=[(f>=a)&(f<b) for a,b in zip(F[:-1],F[1:])]; hann=np.hanning(nf)
    def spec(x,i): 
        s=x[:,max(0,i):i+nf]; s=np.pad(s,((0,0),(0,nf-s.shape[1]))); P=(np.abs(np.fft.rfft(s*hann))**2).sum(0); return np.array([P[b].sum()+1e-9 for b in bands])
    rows=[]
    for q,o in zip(fx.Q,info): pass
    for q,o in sorted(zip(fx.Q,info),key=lambda z:z[0]['t']):
        if q['bus']=='bed': continue
        xx=np.asarray(q['x'],float); xx=xx-xx.mean(); l=o['lufs']; k=ns4=int(.004*SR); en=np.convolve(np.abs(xx),np.ones(k)/k,'same'); off={'start':0,'peak':int(np.argmax(en)),'onset':int(np.argmax(en>.25*en.max()))}[q['sync']]; i0=int(round(q['t']*SR))-off; an=(q['pan']+1)*np.pi/4; s=np.stack([xx*np.cos(an),xx*np.sin(an)]); s*=o['peak']/(np.abs(s).max()+1e-9); s*=dbg(G[q['bus']]); buf=np.zeros((2,N)); a0=max(0,i0); s=s[:,a0-i0:][:,:N-a0]; buf[:,a0:a0+s.shape[1]]=s; oth=rest-buf; best=-99
        for j in range(a0,min(a0+s.shape[1],a0+int(.7*SR)),nf//2): c1,c2=spec(buf,j),spec(oth,j); best=max(best,10*np.log10((c1/c2).max()))
        rows.append((q['t'],q['name'],round(best,1),l))
    print('hidden (best band under -3 dB):'); [print('  ',r) for r in rows if r[2]<-3 and 'step' not in r[1]]
    st=[r[2] for r in rows if 'step' in r[1]]; print('steps: median best band',np.median(st),'hidden',sum(s<-3 for s in st),'of',len(st)); print('stand out most:',sorted([(r[2],r[0],r[1]) for r in rows],reverse=True)[:14])
