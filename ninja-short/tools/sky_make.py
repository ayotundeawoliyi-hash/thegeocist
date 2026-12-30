# Remake the sky textures: download the Poly Haven (CC0) tonemapped panoramas
#   kloofendal_48d_partly_cloudy_puresky, kloppenheim_06_puresky into SRC (api.polyhaven.com/files/<id> -> tonemapped.url),
#   then: python3 -I sky_make.py SRC OUT   (writes OUT/sky_day.jpg and OUT/sky_night.jpg; serve them at tex/ next to shots.html)
import sys, numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS=None
src, out = sys.argv[1], sys.argv[2]
def upper(f):
    im=Image.open(f).convert('RGB'); return im.crop((0,0,im.width,im.height//2))
day=upper(f'{src}/kloofendal_48d_partly_cloudy_puresky.jpg')
a=np.asarray(day).astype(np.float32)/255
# a touch richer blue and whiter clouds, like the cartoon skies
l=a.mean(2,keepdims=True); a=np.clip(l+(a-l)*1.18,0,1); a=np.clip((a-0.02)*1.06,0,1)
Image.fromarray((a*255).astype(np.uint8)).resize((8192,2048),Image.LANCZOS).save(f'{out}/sky_day.jpg',quality=90)
# night: cyan-blue moonlit sky from the same kind of clouds (shifted half a turn so it isn't the day sky), plus stars
c=np.roll(np.asarray(upper(f'{src}/kloppenheim_06_puresky.jpg')).astype(np.float32)/255,0,axis=1)
c2=np.roll(np.asarray(day).astype(np.float32)/255,4096,axis=1)
def mask(x):
    r,g,b=x[...,0],x[...,1],x[...,2]; m=np.clip((r/np.maximum(b,1e-3)-0.66)/0.26,0,1)*np.clip((x.mean(2)-0.35)/0.3,0,1); return m, x.mean(2)
m,L=mask(c2)
H,W=m.shape; y=np.linspace(0,1,H)[:,None]
top=np.array([10,38,86])/255; hor=np.array([46,120,196])/255; mid=np.array([22,74,148])/255
base=np.where(y[...,None]<0.6, top+(mid-top)*(y[...,None]/0.6), mid+(hor-mid)*((y[...,None]-0.6)/0.4))
base=np.broadcast_to(base,(H,W,3)).copy()
rng=np.random.default_rng(3); n=9000
ys=(rng.random(n)**1.4*H*0.85).astype(int); xs=rng.integers(0,W,n); br=rng.random(n)**2
for yy,xx,bb in zip(ys,xs,br):
    s=1 if bb<0.9 else 2; base[yy:yy+s,xx:xx+s]+=0.25+0.75*bb
dark=np.array([20,52,96])/255; lit=np.array([196,232,255])/255
t=np.clip((L-0.45)/0.5,0,1)[...,None]**1.3
col=dark+(lit-dark)*t
mm=(m*0.9)[...,None]
night=np.clip(base*(1-mm)+col*mm,0,1)
im=Image.fromarray((night*255).astype(np.uint8)).resize((8192,2048),Image.LANCZOS)
im.save(f'{out}/sky_night.jpg',quality=90)
Image.open(f'{out}/sky_day.jpg').resize((1600,400)).save(f'{out}/../../njbg/sky_day_s.jpg'); im.resize((1600,400)).save(f'{out}/../../njbg/sky_night_s.jpg')
