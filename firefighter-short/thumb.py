# thumb.py out.png frame.png : a film picture with a big heading placed low
import sys,cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
im=cv2.imread(sys.argv[2])[...,::-1]; im=Image.fromarray(im).resize((1080,1920),Image.LANCZOS); a=np.asarray(im).astype(np.float32)/255
y=np.linspace(0,1,1920)[:,None,None]; d=np.clip((y-.54)/.22,0,1)*np.clip((1.0-y)/.10,.75,1); a=a**.94*(1-.52*d*d*(3-2*d)); 
X,Y=np.meshgrid(np.arange(1080),np.arange(1920)); r=np.hypot((X-572)/285,(Y-700)/300)[...,None]; w=np.clip((1.06-r)/.34,0,1); w=w*w*(3-2*w); l=a.max(-1,keepdims=True); a=a*(1+w*(.62*(1-l)**.8))          # the face behind the glass gets more light
im=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).convert('RGBA')
F=lambda s: ImageFont.truetype('fonts/montserrat-latin-800-normal.ttf' if len(sys.argv)<4 else sys.argv[3],s)
def line(txt,cy,maxw,col,st=.085):
    s=40; 
    while F(s).getlength(txt)<maxw: s+=2
    f=F(s); w=f.getlength(txt); x=(1080-w)/2; b=f.getbbox(txt); yy=cy-(b[1]+b[3])/2; sh=Image.new('RGBA',im.size,(0,0,0,0)); ImageDraw.Draw(sh).text((x,yy+s*.07),txt,font=f,fill=(0,0,0,215),stroke_width=int(s*st*1.15),stroke_fill=(0,0,0,215)); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(s*.06))); ImageDraw.Draw(im).text((x,yy),txt,font=f,fill=col,stroke_width=int(s*st),stroke_fill=(18,12,10,255)); return s
print(line('IF THE KID STOPS',1310,900,(255,255,255,255)),line('HE DIES',1490,800,(255,206,40,255)))
im.convert('RGB').save(sys.argv[1])
