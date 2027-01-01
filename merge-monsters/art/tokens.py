# The little faces of the Level Builder, art/tokens.webp, and its app icon: python art/tokens.py DIR, with pictures from: node art/pals.cjs DIR 0,1,2,3,4,5,6,7,8,9,13,14,15,16,17,10,11,12 2
import sys, numpy as np
from PIL import Image, ImageDraw
S = sys.argv[1]; K = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 14, 15, 16, 17, 10, 11, 12]; T = 132; out = Image.new('RGBA', (T * len(K), T))
for i, k in enumerate(K):
    im = {n: np.asarray(Image.open(f'{S}/{k}{n}.png').convert('RGB'), np.float32) for n in ('a', 'k', 'w', 'bk', 'bw')}
    al = np.clip(4 * (1 - (im['w'] - im['k']).max(-1) / np.maximum((im['bw'] - im['bk']).max(-1), 1)), 0, 1); ys, xs = np.nonzero(al > .6); y0, x0 = (int(np.percentile(v, .05)) for v in (ys, xs)); y1, x1 = (int(np.percentile(v, 99.95)) for v in (ys, xs))
    c = Image.fromarray(np.dstack([im['a'], al * 255]).astype('uint8')).crop((x0 - 3, y0 - 3, x1 + 3, y1 + 3)); s = (T - 8) / max(c.size); c = c.convert('RGBa').resize((round(c.width * s), round(c.height * s)), Image.LANCZOS).convert('RGBA'); out.paste(c, (i * T + (T - c.width) // 2, (T - c.height) // 2)); print(k, c.size)
out.save('art/tokens.webp', quality=88, method=6)
# the icon: the game's own on blueprint blue, with a plus
a = np.asarray(Image.open('art/icon-512.png').convert('RGB')).astype(float); pink = np.clip((a[..., 0] - a[..., 1]) / 70, 0, 1) * np.clip((a[..., 2] - a[..., 1]) / 20, 0, 1); pink = pink[..., None]; l = a.mean(2, keepdims=True) / 255; b = a * (1 - pink) + pink * np.array([40, 120, 190]) * (.35 + .95 * l)
im = Image.fromarray(np.clip(b, 0, 255).astype('uint8')).resize((1024, 1024), Image.LANCZOS); d = ImageDraw.Draw(im); d.ellipse((664, 664, 984, 984), fill='#ffc83a', outline='#fff8ea', width=22); d.rounded_rectangle((798, 738, 850, 910), 24, fill='#3a2000'); d.rounded_rectangle((738, 798, 910, 850), 24, fill='#3a2000')
for n in (512, 180): im.resize((n, n), Image.LANCZOS).save(f'art/build-{n}.png', optimize=True)
