# Crops the renders and packs them into sheets. Usage: pack.py RENDER_DIR OUT_DIR
import sys,os,json,glob
from PIL import Image
R,OUT=sys.argv[1:3]; os.makedirs(OUT,exist_ok=True); A={}
def sheet(name,files,scale,W,q=88):
    im=[]
    for f in files:
        i=Image.open(f).convert('RGBA'); i=i.resize((round(i.width*scale),round(i.height*scale)),Image.LANCZOS); a=i.getchannel('A').point(lambda v:255 if v>8 else 0); b=a.getbbox(); im.append((os.path.basename(f)[:-4],i.size,b,i.crop(b)))
    im.sort(key=lambda t:-t[3].height); x=y=h=0; pos=[]
    for n,sz,b,c in im:
        if x+c.width+4>W: x=0; y+=h+4; h=0
        pos.append((x,y)); x+=c.width+4; h=max(h,c.height)
    S=Image.new('RGBA',(W,y+h),(0,0,0,0))
    for (n,sz,b,c),(px,py) in zip(im,pos): S.paste(c,(px,py)); A[n]=[name,px,py,c.width,c.height,b[0],b[1],*sz]
    S.save(f'{OUT}/{name}.webp',quality=q,method=6,alpha_quality=90); print(name,S.size,os.path.getsize(f'{OUT}/{name}.webp')//1024,'KB')
g=lambda p:sorted(glob.glob(f'{R}/{p}*.png'))
sheet('mo',g('m-'),.8,3000); sheet('friends',g('c-'),.84,2000); sheet('things',g('f-')+g('p-')+g('l-')+g('h-')+g('e-'),.8,2000); sheet('ui',g('u-')+g('b-')+g('s-')+g('logo'),.8,1900)
for n in('day','noon','night','stage'):
    if os.path.exists(f'{R}/bg-{n}.png'): Image.open(f'{R}/bg-{n}.png').convert('RGB').save(f'{OUT}/bg-{n}.jpg',quality=84,progressive=True,optimize=True)
open(OUT+'/../atlas.js','w').write('// Written by art/pack.py: sprite -> [sheet,x,y,w,h,offsetX,offsetY,frameW,frameH]\nexport const ATLAS='+json.dumps(A).replace('], ','],\n')+';\n')
