# The lid in every chapter's color: python art/lids.py. From art/lid.webp (red): only the enamel changes, the gold and the star stay. lid-NAME.webp turns (4 x 6, for closing that jar), lids.webp is one of each, standing still, for the shelf
import numpy as np, os; from PIL import Image
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
C={'lean':'#ee2f6c','round':'#f4641c','flask':'#35a83a','tall':'#2487dd','mug':'#8446e0','egg':'#f0960c','twin':'#0e9c92'}
im=Image.open('art/lid.webp').convert('RGBA').resize((2400,1578),Image.LANCZOS); a=np.asarray(im,np.float32)/255; c=a[...,:3]; mx,mn=c.max(-1),c.min(-1); sat=(mx-mn)/np.maximum(mx,1e-4); R,G,B=c[...,0],c[...,1],c[...,2]
hue=np.degrees(np.arctan2(1.732*(G-B),2*R-G-B)); sm=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1)); w=sm((hue+75)/20)*sm((26-hue)/12)*sm((sat-.10)/.14)*(R>=mx-.02)
gray=mn; col=(mx-mn) # a pixel is so much white shine plus so much color
strip=Image.new('RGBA',(600,263*7))
for i,(n,h) in enumerate(C.items()):
    b=np.array([int(h[j:j+2],16)/255 for j in (1,3,5)],np.float32); shade=np.clip((mx-.35*gray)*1.12,0,1)[...,None]; shine=np.clip(gray-.30,0,1)[...,None]**1.15*1.25; new=np.clip(b*shade+(1-b*shade)*np.clip(shine,0,1),0,1)
    o=c*(1-w[...,None])+new*w[...,None]; o=Image.fromarray((np.dstack([o,a[...,3]])*255+.5).clip(0,255).astype('uint8')); o.save(f'art/lid-{n}.webp',quality=78,method=6); strip.paste(o.crop((0,0,600,263)),(0,i*263)); print(n,os.path.getsize(f'art/lid-{n}.webp'))
strip.save('art/lids.webp',quality=84,method=6)
