# Packs the letters from logo.py: python logo-pack.py DIR WIDTH -> logo.webp (sheet), logo-all.webp (whole title), logo-shade.webp, and writes the letters into ../index.html
import sys, json, re, os
from PIL import Image, ImageFilter, ImageChops
D,W=sys.argv[1],int(sys.argv[2]); FROST=.5; H=round(W*.54); A=os.path.dirname(os.path.abspath(__file__)); wh=json.load(open(D+'/where.json'))
P={k:(Image.open(f'{D}/{k}.png').convert('RGBA'),round(b[0]*W),round((1-b[3])*H)) for k,b in wh.items()}
for k,(im,x,y) in list(P.items()):
    if k in('10','left','right','shut'): continue
    b=im.getbbox(); im=im.crop(b); x+=b[0]; y+=b[1]
    if int(k)<5:  # glass letters: a dark line all round and a breath of white inside, so they read on any background
        o=9; c=Image.new('RGBA',(im.width+2*o,im.height+2*o)); c.paste(im,(o,o)); a=c.getchannel('A').point(lambda v:255 if v>20 else 0).filter(ImageFilter.GaussianBlur(.8)); big=a.resize((c.width*2,c.height*2),3).filter(ImageFilter.GaussianBlur(9)).point(lambda v:max(0,min(255,(v-14)*9))).resize(c.size,3)
        line=Image.new('RGBA',c.size,(12,14,22,255)); line.putalpha(ImageChops.subtract(big,a)); mist=Image.new('RGBA',c.size,(226,246,242,255)); mist.putalpha(a.point(lambda v:round(v*FROST))); im=Image.alpha_composite(Image.alpha_composite(line,mist),c); x-=o; y-=o
    P[k]=(im,x,y)
b=[P[k][0].getbbox() for k in ('10','left','right','shut')]; b=(min(q[0] for q in b),min(q[1] for q in b),max(q[2] for q in b),max(q[3] for q in b))
for k in ('10','left','right','shut'): im,x,y=P[k]; P[k]=(im.crop(b),x+b[0],y+b[1])
m=26; x0=min(x for _,x,_ in P.values())-m; y0=min(y for _,_,y in P.values())-m; x1=max(x+i.width for i,x,_ in P.values())+m; y1=max(y+i.height for i,_,y in P.values())+m; w,h=x1-x0,y1-y0
flat=Image.new('RGBA',(w,h))
for i in range(12): im,x,y=P[str(i)]; t=Image.new('RGBA',(w,h)); t.paste(im,(x-x0,y-y0)); flat=Image.alpha_composite(flat,t)
a=flat.getchannel('A'); sh=Image.new('RGBA',(w,h),(26,8,24,0)); d=Image.new('L',(w,h)); d.paste(a,(0,9)); near=d.filter(ImageFilter.GaussianBlur(5)); d.paste(0,(0,0,w,h)); d.paste(a,(0,14)); far=d.filter(ImageFilter.GaussianBlur(15))
sh.putalpha(ImageChops.add(near.point(lambda v:v*.5),far.point(lambda v:v*.45))); sh.resize((w//2,h//2)).save(A+'/logo-shade.webp',quality=70); Image.alpha_composite(sh,flat).save(A+'/logo-all.webp',quality=88)
# sheet
SW=1300; x=y=rh=0; at={}
for k in sorted(P,key=lambda k:-P[k][0].height):
    im=P[k][0]
    if x+im.width>SW: x=0; y+=rh+4; rh=0
    at[k]=(x,y); x+=im.width+4; rh=max(rh,im.height)
SH=y+rh; sheet=Image.new('RGBA',(SW,SH))
for k,(x,y) in at.items(): sheet.paste(P[k][0],(x,y))
sheet.save(A+'/logo.webp',quality=88)
f=lambda v:('%.2f'%v).rstrip('0').rstrip('.')
def bg(k): im=P[k][0]; x,y=at[k]; return f'background-size:{f(SW/im.width*100)}% {f(SH/im.height*100)}%;background-position:{f(x/max(1,SW-im.width)*100)}% {f(y/max(1,SH-im.height)*100)}%'
o=''
for i in range(12):
    k=str(i); im,x,y=P[k]; pos=f'--i:{i};left:{f((x-x0)/w*100)}%;top:{f((y-y0)/h*100)}%;width:{f(im.width/w*100)}%;height:{f(im.height/h*100)}%'
    o+=f'<i style="{pos};{bg(k)}"></i>' if i!=10 else f'<i class="o" style="{pos}">'+''.join(f'<i class="{c}" style="{bg(q)}"></i>' for c,q in(('open','10'),('left','left'),('right','right'),('shut','shut')))+'</i>'
p=A+'/../index.html'; s=open(p).read(); s=re.sub(r'<h1 id="logo".*?</h1>',lambda _:f'<h1 id="logo" aria-label="Jar of Weirdos" style="--ar:{w}/{h}">{o}</h1>',s,flags=re.S); s=re.sub(r'<img id="whole"[^>]*>',f'<img id="whole" src="art/logo-all.webp" width="{w}" height="{h}" alt="Jar of Weirdos">',s); open(p,'w').write(s); print(w,h,SW,SH)
