# join.py: finished frames + smoke transition + captions + sound -> mp4. run: join.py <out folder> [1080|4k|both] [f0 f1] [nocap]
import sys,os,subprocess,cv2,numpy as np
F='/work/bl/fire/'; sys.path.insert(0,F); sys.path.insert(0,F+'lib'); import cap,plate; from post import grain
N=1982; FIN=F+'fin/'
SETS=[('day',0,186),('hall',186,266),('day',266,306),('hall',306,417),('day',417,470),('hall',470,497),('day',497,585),('party',585,954),('night',954,1149),('hall',1149,1227),('night',1227,1440),('hall',1440,1490),('night',1490,1836),('day',1836,1982)]
def where(f): return [s for s,a,b in SETS if a<=f<b][0]
def rd(s,f):
    p=FIN+'%s/%05d.png'%(s,f); return cv2.imread(p) if os.path.exists(p) else None
def frame(f):
    """finished picture without captions, 1080x1920 bgr"""
    t=f/30
    if plate.A<t<plate.D:
        c=F+'fin/plate/%05d.png'%f                       # the smoke is slow to make: keep it
        if os.path.exists(c): return cv2.imread(c)
        o=rd('day',f) if f<186 else None; i=rd('hall',f) if f>=186 else None; fl=lambda q: None if q is None else q[...,::-1].astype(np.float32)/255
        if o is None and i is None: return None
        im=plate.plate(fl(o),fl(i),t); im=grain(np.clip(im,0,1),.008,f); im=(np.clip(im[...,::-1],0,1)*255+.5).astype(np.uint8); os.makedirs(F+'fin/plate',exist_ok=True); cv2.imwrite(c+'.tmp.png',im); os.replace(c+'.tmp.png',c); return im
    return rd(where(f),f)
def enc(path,w,h,crf,a0,dur):
    C=['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s','%dx%d'%(w,h),'-r','30','-i','-','-ss','%.6f'%a0,'-t','%.6f'%dur,'-i',F+'snd/out/mix.wav','-map','0:v','-map','1:a','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd,format=yuv420p','-c:v','libx264','-preset','medium','-crf',str(crf),'-maxrate','46M' if w>1080 else '40M','-bufsize','92M' if w>1080 else '80M','-profile:v','high','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-c:a','aac','-b:a','320k','-ar','48000','-movflags','+faststart','-t','%.6f'%dur,path]
    return subprocess.Popen(C,stdin=subprocess.PIPE)
if __name__=='__main__':
    out=sys.argv[1]; mode=sys.argv[2] if len(sys.argv)>2 else 'both'; n=[a for a in sys.argv[3:] if a.isdigit()]; f0,f1=(int(n[0]),int(n[1])) if len(n)>1 else (0,N); nc='nocap' in sys.argv; os.makedirs(out,exist_ok=True); P={}
    if mode in('1080','both'): P['1080']=enc(out+'/firefighter_1080p.mp4',1080,1920,14,f0/30,(f1-f0)/30)
    if mode in('4k','both'): P['4k']=enc(out+'/firefighter_4k.mp4',2160,3840,17,f0/30,(f1-f0)/30)
    miss=[]; last=None
    for f in range(f0,f1):
        im=frame(f)
        if im is None: miss.append(f); im=last if last is not None else np.zeros((1920,1080,3),np.uint8)
        last=im
        if '4k' in P: q=cv2.resize(im,(2160,3840),interpolation=cv2.INTER_LANCZOS4); P['4k'].stdin.write((q if nc else cap.draw(q.copy(),f/30)).tobytes())
        if '1080' in P: P['1080'].stdin.write((im if nc else cap.draw(im.copy(),f/30)).tobytes())
    for p in P.values(): p.stdin.close(); p.wait()
    print('frames',f1-f0,'missing',len(miss),miss[:12])
