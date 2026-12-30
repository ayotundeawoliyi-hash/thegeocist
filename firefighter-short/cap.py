# cap.py: captions, 1-4 words at a time, from the exact word times. import cap; cap.draw(img_bgr_uint8,t) or run it to write captions.json and captions.srt
import json,cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
F='/work/bl/fire/'; W=json.load(open(F+'voice/words.json')); W=W['words'] if isinstance(W,dict) else W
G='''If this kid|stops stomping|a man dies/See that hose?|It goes across|the street|through the door|into the smoke|and ends on|a firefighter's|head/It's 1878=4|and his helmet|has no|air tank/So every breath|he takes|comes from|this kid's feet/One pull|on the hose|means|more air/Three pulls|mean help/And after|every fire|the whole town|goes crazy/The firefighter|gets a medal|he gets kissed|he gets|free beer/And the kid|gets to carry|the hose/The guy|doesn't even|know his name|He just|calls him|Shoes/Then one night|he goes in|deeper|than ever|and the kid|hears a crack/The roof|is about|to fall/So he|screams!/But inside|that helmet|all you hear|is air/And there's|no pull for|"the roof|is falling"/So the kid|does the|one thing|he's never|allowed to do/He stops/The helmet|fills with|smoke/The firefighter|comes|running out|so mad|he grabs|the kid|by the shirt|and the|whole roof|comes down|behind him/He looks|at the fire/He looks|at the kid/And finally|he asks for|his name/That's why|nobody|calls him|Shoes|anymore/Because now|the whole|town knows'''
def groups():
    L=[];i=0
    for s in G.split('/'):
        for j,g in enumerate(s.split('|')):
            n=len(g.split()); 
            if '=' in g: g,n=g.split('='); n=int(n)
            w=W[i:i+n]; L.append(dict(text=g,t0=w[0]['t'],e=w[-1]['e'],raw=' '.join(q['w'] for q in w),first=j==0)); i+=n
    assert i==len(W),(i,len(W)); norm=lambda x: ''.join(c for c in x.lower() if c.isalnum())
    for g in L: assert norm(g['raw'])==norm(g['text']) or '1878' in g['text'],g
    for k,g in enumerate(L): nx=L[k+1]['t0'] if k+1<len(L) else 1982/30; g['t1']=min(nx,g['e']+.30) if nx-g['e']>.12 else nx
    for k,g in enumerate(L):                     # a caption changes together with the picture when the two are less than a blink apart
        for c in CUTS:
            c=np.ceil(c*30-1e-4)/30              # first picture of the new shot
            if 0<g['t1']-c<=.16:
                g['t1']=c
                if k+1<len(L) and 0<L[k+1]['t0']-c<=.12: L[k+1]['t0']=c
    return L
CUTS=[2.98,8.84,10.2,12.4,13.88,15.64,16.55,17.72,18.52,19.5,20.8,22.25,23.8,24.6,25.75,28.13,29.97,30.97,31.8,33.9,35.35,37.1,38.3,40.9,42.0,43.8,45.4,47.0,48.0,49.65,51.3,52.66,53.64,56.05,57.35,58.6,61.2,62.45,63.8]
L=groups()
Y=[(0,.70),(17.72,.725),(18.52,.70),(24.55,.735),(25.70,.70),(28.10,.795),(29.95,.70),(42.0,.79),(43.8,.70),(61.2,.80),(62.45,.70)]          # (from second, height): lower where a face or the mug is in the way
def ypos(t): return [y for a,y in Y if a<=t+1e-6][-1]
_c={}
def tile(text,w):
    k=(text,w)
    if k in _c: return _c[k]
    s=w/1080; f=ImageFont.truetype(F+'fonts/Montserrat.ttf',int(round(80*s))); 
    try: f.set_variation_by_axes([800])
    except Exception: pass
    st=int(round(7*s)); x0,y0,x1,y1=f.getbbox(text,stroke_width=st); p=int(22*s); a,d=f.getmetrics(); H=a+d+2*p; im=Image.new('L',(x1-x0+2*p,H),0); ink=im.copy(); dr=ImageDraw.Draw(im); dr.text((p-x0,p),text,font=f,fill=255,stroke_width=st,stroke_fill=255); ImageDraw.Draw(ink).text((p-x0,p),text,font=f,fill=255)
    out=np.asarray(im,np.float32)/255; ins=np.asarray(ink,np.float32)/255; sh=cv2.GaussianBlur(np.roll(out,int(4*s),0),(0,0),7*s)*.55; al=np.maximum(out,sh); col=np.where(al[...,None]>1e-4,ins[...,None]*np.array([252,253,255],np.float32)+(1-ins[...,None])*np.array([14,12,12],np.float32),0); _c[k]=(col,al); return _c[k]
def draw(im,t):
    g=[q for q in L if q['t0']-.03<=t<q['t1']-.03]
    if not g: return im
    g=g[-1]; h,w=im.shape[:2]; col,al=tile(g['text'],w); u=(t-(g['t0']-.03))/.10; k=1. if u>=1 else .86+.14*(1-(1-u)**3)+.035*np.sin(np.pi*min(1,max(0,u))); o=min(1.,.35+u*1.6)
    if k!=1: col=cv2.resize(col,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC); al=cv2.resize(al,(col.shape[1],col.shape[0]),interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC)
    H,B=al.shape; x=int(round(w/2-B/2)); y=int(round(ypos(max([g['t0']]+[c for c in CUTS if c<=t+1e-3]))*h-H/2)); A=(np.clip(al,0,1)*o)[...,None]; r=im[y:y+H,x:x+B].astype(np.float32); im[y:y+H,x:x+B]=np.clip(r*(1-A)+col*A,0,255).astype(np.uint8); return im
def srt():
    T=lambda t: '%02d:%02d:%02d,%03d'%(t//3600,t//60%60,t%60,round(t%1*1000)%1000); S=[]; cur=[]
    for g in L:
        if cur and (g['first'] or len(' '.join(q['raw'] for q in cur+[g]))>42): S.append(cur); cur=[]
        cur.append(g)
    S.append(cur); return '\n'.join('%d\n%s --> %s\n%s\n'%(i+1,T(c[0]['t0']),T(min(c[-1]['e'],1982/30,(S[i+1][0]['t0']-.01) if i+1<len(S) else 99)),' '.join(('1878,' if '1878' in q['text'] else '') and "It's 1878," or q['raw'] for q in c)) for i,c in enumerate(S))
if __name__=='__main__':
    json.dump(L,open(F+'out/captions.json','w'),indent=0); open(F+'out/captions.srt','w').write(srt()); print(len(L),'captions; shortest',round(min(g['t1']-g['t0'] for g in L),2),'widest',max((tile(g['text'],1080)[1].shape[1],g['text']) for g in L)); print(srt()[:700]); print([ (g['text'],round(g['t1']-g['t0'],2)) for g in L if g['t1']-g['t0']<.26])
    im=np.full((1920,1080,3),(120,140,150),np.uint8); cv2.imwrite(F+'st/cap.jpg',np.hstack([draw(im.copy(),t)[1180:1500] for t in(.5,2.5,8.0,9.6)]))
