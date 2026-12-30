# flick2.py f0 f1 : finds single odd pictures (flicker, popping) inside the shots of the finished film
import sys,cv2,numpy as np,re; sys.path.insert(0,'lib'); import join,cap
from concurrent.futures import ThreadPoolExecutor
a,b=int(sys.argv[1]),int(sys.argv[2]); cv2.setNumThreads(1)
SF={0:'day',186:'hall'}; 
def rd(f):
    for n,x,y in join.SETS:
        if x<=f<y: im=cv2.imread('fin/%s/%05d.png'%(n,f),cv2.IMREAD_REDUCED_COLOR_4); return None if im is None else cv2.resize(im,(108,192),interpolation=cv2.INTER_AREA).astype(np.float32)
with ThreadPoolExecutor(2) as p: A=list(p.map(rd,range(a,b)))
cut=set(int(np.ceil(c*30-1e-4)) for c in cap.CUTS)|{186}; R=[]; T=[]
for f in range(a+1,b-1):
    x,y,z=A[f-1-a],A[f-a],A[f+1-a]
    if x is None or y is None or z is None or f in cut or f+1 in cut: continue
    d=y-(x+z)/2; m=cv2.resize(d,(9,16),interpolation=cv2.INTER_AREA).mean(-1); n=np.abs(cv2.resize(z-x,(9,16),interpolation=cv2.INTER_AREA).mean(-1)); s=np.abs(m)-n*.6; k=np.unravel_index(np.argmax(s),s.shape); R.append((f,float(d.mean()),float(s[k]),k,float(np.abs(y-x).mean())))
r=np.array([[q[0],q[1],q[2],q[4]] for q in R]); print(len(r),'pictures compared'); o=np.argsort(-np.abs(r[:,1]))[:8]; print('whole picture brighter/darker than both neighbours:',[(int(r[i,0]),round(r[i,1],2)) for i in o]); o=np.argsort(-r[:,2])[:14]; print('one part jumps (row,col of 16x9):',[(int(r[i,0]),round(r[i,2],1),tuple(int(v) for v in R[i][3])) for i in o])
fz=[int(q) for q in r[r[:,3]<.04][:,0]]; print('still pictures (no change):',fz[:20],len(fz)); print('missing',[f for f in range(a,b) if A[f-a] is None][:10])
