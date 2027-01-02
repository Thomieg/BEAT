# art/cab-jar.webp out of the picture art/cabjar.cjs takes: the glass gets a cream backing, or the book's black and white pattern shows through. python art/cabjar.py PICTURE.png (pillow, numpy)
import sys, numpy as np
from PIL import Image, ImageFilter
i=Image.open(sys.argv[1]).convert('RGBA'); i=i.crop(i.getbbox()); i=i.crop((-4,-4,i.width+4,i.height+4)); a=np.array(i.getchannel('A'))>12; h,w=a.shape; x=np.arange(w); m=np.zeros((h,w),np.uint8)
for y in range(h):
    r=np.flatnonzero(a[y])
    if len(r): m[y,r[0]:r[-1]+1]=255
m=Image.fromarray(m).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(2)); b=Image.new('RGBA',i.size,(255,240,214,0)); b.putalpha(m.point(lambda v:int(v*.9))); b.alpha_composite(i)
b=b.convert('RGBa').resize((200,round(200*i.height/i.width)),Image.LANCZOS).convert('RGBA'); b.save('art/cab-jar.webp',quality=90,method=6); print(b.size)
