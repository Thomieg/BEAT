# The sharp middle of a room for New Graphics, from HD=1 scene.py: python art/hd.py FOLDER classic. Same table stretch as room.py, so it lies exactly on the ordinary picture
import sys, os, numpy as np
from PIL import Image
S, K = sys.argv[1:3]; os.makedirs('art/hd', exist_ok=True); im = Image.open(S + '/back.png').convert('RGB'); W, H = im.size
y = np.asarray(im).astype(float).mean((1, 2)); lo = int(H * .8); under = next(r for r in range(lo, H) if y[r] < 18) if y[lo:].min() < 18 else H; edge = under - 1 - int(H * .062); end = under - int(H * .006); print('edge', edge / H, 'under', under / H)
im.paste(im.crop((0, edge, W, end)).resize((W, H - edge), Image.LANCZOS), (0, edge)); im.save(f'art/hd/{K}-room.webp', quality=88, method=6)
f = Image.open(S + '/front.png').convert('RGBA'); k = Image.new('RGBA', f.size, (0, 0, 0, 255)); k.alpha_composite(f); k.convert('RGB').save(f'art/hd/{K}-glass.webp', quality=86, method=6)
if os.path.exists(S + '/env.png'): Image.open(S + '/env.png').convert('RGB').save('art/hd/' + ('xxl-' if K == 'xxl' else '') + 'env.webp', quality=92, method=6)
