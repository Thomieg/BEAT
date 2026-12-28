# room.jpg and glass.jpg from scene.py's back.png and front.png: python art/room.py FOLDER art/lean. The table's front edge is stretched to the bottom row, so tall phones never see under it
import sys, os, numpy as np
from PIL import Image
S, D = sys.argv[1:3]; os.makedirs(D, exist_ok=True); im = Image.open(S + '/back.png').convert('RGB'); W, H = im.size
y = np.asarray(im).astype(float).mean((1, 2)); under = next(r for r in range(int(H * .8), H) if y[r] < 18) if y[int(H * .8):].min() < 18 else H; edge = under - 1 - int(H * .062); end = under - int(H * .006); print('edge', edge, 'under', under)
im.paste(im.crop((0, edge, W, end)).resize((W, H - edge), Image.LANCZOS), (0, edge)); im.save(D + '/room.jpg', quality=88, subsampling=0)
if os.path.exists(S + '/front.png'):
    f = Image.open(S + '/front.png').convert('RGBA'); k = Image.new('RGBA', f.size, (0, 0, 0, 255)); k.alpha_composite(f); k.convert('RGB').save(D + '/glass.jpg', quality=86)
