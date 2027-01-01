# Packs the pictures of art/pals.cjs into art/pals.webp: python art/pals.py DIR. Each monster is lined up with the one it replaces
import sys, numpy as np
from PIL import Image
S = sys.argv[1]; O = len(sys.argv) > 3; F = 'art/opal.webp' if O else 'art/pals.webp'; T = 432; old = Image.open(F).convert('RGBA'); q = old.height; out = Image.new('RGBA', (T if O else T * 6, T)) # with a third word it is Opal alone, art/opal.webp
box = lambda a: (lambda y, x: (x.min(), y.min(), x.max() + 1, y.max() + 1))(*np.nonzero(a > 90))
for k in ([0] if O else range(6)):
    im = {n: np.asarray(Image.open(f'{S}/{8 if O else k}{n}.png').convert('RGB'), np.float32) for n in ('a', 'k', 'w', 'bk', 'bw')}
    al = np.clip(1 - (im['w'] - im['k']).max(-1) / np.maximum((im['bw'] - im['bk']).max(-1), 1), 0, 1); al = np.clip(al * 4, 0, 1) # the jelly itself is solid, only its edge is soft
    b = box(np.pad(al * 255, 0)); o = box(np.asarray(old.crop((k * q, 0, k * q + q, q)))[..., 3]); s = T / q * ((o[2] - o[0]) / (b[2] - b[0]) + (o[3] - o[1]) / (b[3] - b[1])) / 2
    p = np.dstack([im['a'], al * 255]); p[..., :3] *= al[..., None]; i = [Image.fromarray(p[..., c]).resize((round(p.shape[1] * s), round(p.shape[0] * s)), Image.LANCZOS) for c in range(4)]; p = np.dstack([np.asarray(c) for c in i]); a = np.clip(p[..., 3:], 0, 255); p = np.dstack([np.clip(p[..., :3] / np.maximum(a / 255, .004), 0, 255), a]).astype('uint8')
    cx, cy = (o[0] + o[2]) / 2 * T / q, (o[1] + o[3]) / 2 * T / q; nx, ny = (b[0] + b[2]) / 2 * s, (b[1] + b[3]) / 2 * s; t = Image.new('RGBA', (T, T)); t.paste(Image.fromarray(p), (round(cx - nx), round(cy - ny))); out.paste(t, (k * T, 0)); print(k, b, o, round(s, 3))
out.save('art/pals.webp' if len(sys.argv) < 3 else sys.argv[2], quality=88, method=6)
