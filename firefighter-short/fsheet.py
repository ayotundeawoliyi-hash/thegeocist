# fsheet.py out.jpg W cols f,f,.. [nocap] [x0,y0,x1,y1 crop in parts]: sheet of finished frames
import sys,cv2,numpy as np; sys.path.insert(0,'lib'); import join,cap
out,W,cols=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); R=[]; cr=[a for a in sys.argv[5:] if ',' in a]
for f in [int(x) for x in sys.argv[4].split(',')]:
    im=join.frame(f)
    if im is None: continue
    if 'nocap' not in sys.argv: im=cap.draw(im.copy(),f/30)
    if cr: x0,y0,x1,y1=[float(q) for q in cr[0].split(',')]; h,w=im.shape[:2]; im=im[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]
    im=cv2.resize(im,(W,int(round(im.shape[0]*W/im.shape[1]))),interpolation=cv2.INTER_AREA if im.shape[1]>W else cv2.INTER_CUBIC).copy(); cv2.putText(im,'%d %.2f'%(f,f/30),(5,14),0,.42,(255,255,255),1,cv2.LINE_AA); R.append(im)
while len(R)%cols: R.append(R[0]*0)
cv2.imwrite(out,np.vstack([np.hstack(R[i:i+cols]) for i in range(0,len(R),cols)]),[1,91])
