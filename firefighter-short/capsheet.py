# capsheet.py out.jpg W cols t0 t1 [frames f,f,..]: one picture per caption between t0 and t1 (its middle), graded, with the caption drawn
import sys,cv2,numpy as np,os; sys.path.insert(0,'lib'); import cap,finish,join; from post import grade
out,W,cols,t0,t1=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]),float(sys.argv[5]); R=[]
FS=[int(x) for x in sys.argv[6].split(',')] if len(sys.argv)>6 else [int(round((g['t0']*.5+g['t1']*.5)*30)) for g in cap.L if t0<=g['t0']<t1]
for f in FS:
    p='fr/%s/%05d.png'%(join.where(f),f)
    if not os.path.exists(p): continue
    im=cv2.imread(p)[:,:,::-1].astype(np.float32)/255; im=cv2.resize(im,(W,W*16//9),interpolation=cv2.INTER_AREA); im=np.clip(grade(np.ascontiguousarray(im),**finish.look(f/30)),0,1); im=(im[...,::-1]*255+.5).astype(np.uint8).copy(); im=cap.draw(im,f/30); cv2.putText(im,'%d %.2f'%(f,f/30),(5,14),0,.42,(255,255,255),1,cv2.LINE_AA); R.append(im)
while len(R)%cols: R.append(R[0]*0)
cv2.imwrite(out,np.vstack([np.hstack(R[i:i+cols]) for i in range(0,len(R),cols)]),[1,90]); print(len(R),'pictures',R[0].shape)
