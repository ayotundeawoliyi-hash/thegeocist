import numpy as np, wave
S=48000; N=S*8; a=np.zeros(N); r=np.random.default_rng(4)
def put(t,x,g):
    i=int(t*S); x=x[:N-i]; a[i:i+len(x)]+=x*g
def knock(fs,d,n=.4,L=.3):
    t=np.arange(int(L*S))/S; y=sum(np.sin(2*np.pi*f*t+k)*np.exp(-t*(d+f/60)) for k,f in enumerate(fs)); w=r.normal(size=len(t))*np.exp(-t*160); w=np.convolve(w,np.ones(9)/9,'same'); y=y+n*w*3; y[:40]*=np.linspace(0,1,40); return y/abs(y).max()
def low(x,n): return np.convolve(x,np.ones(n)/n,'same')
def rustle(L): t=np.linspace(0,1,int(L*S)); y=low(r.normal(size=len(t)),14)*np.sin(np.pi*t)**2; return y/abs(y).max()
for t,g in((.95,.16),(2.36,.55),(2.52,.24),(2.67,.12),(2.8,.06)): put(t,knock((410,690,1130),22),g)      # sign on the door glass rail
for t in(2.23,2.4,2.7,4.68): put(t,knock((95,150),30,.5,.2),.3)          # boots
put(.45,rustle(.5),.05); put(1.6,rustle(.35),.05); put(1.95,rustle(.6),.08); put(4.9,rustle(.35),.05); put(6.0,rustle(.3),.05)
put(6.42,knock((180,260),45,.9,.12),.16)                                  # pat on the peak
air=low(r.normal(size=N),220); a+=air/abs(air).max()*.012
f=np.linspace(0,1,2400); a[:2400]*=f; a[-2400:]*=f[::-1]
w=wave.open('sign.wav','wb'); w.setparams((1,2,S,N,'NONE','')); w.writeframes((np.clip(a,-1,1)*30000).astype('<i2').tobytes()); w.close()
