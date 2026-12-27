# App icon: python icon.py DIR, where DIR holds Snork's pictures from pals.cjs (3k, 3w, 3bk, 3bw). Run from the game folder.
import sys, numpy as np
from PIL import Image, ImageFilter
D = sys.argv[1]; L = lambda n: np.asarray(Image.open(f'{D}/3{n}.png').convert('RGB')).astype(float) / 255
b, w, bk, bw = map(L, ('k', 'w', 'bk', 'bw')); al = 1 - np.clip((w - b).mean(2) / np.maximum((bw - bk).mean(2), .02), 0, 1)
m = Image.fromarray(((al > .25) * 255).astype('uint8')).filter(ImageFilter.MinFilter(15)).filter(ImageFilter.MaxFilter(15)); mm = np.asarray(m) > 127
ys, xs = np.where(mm); box = (xs.min() - 12, ys.min() - 12, xs.max() + 12, ys.max() + 12); soft = np.asarray(m.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.3))).astype(float) / 255
c = Image.fromarray((np.clip(np.dstack([b * soft[..., None], al * soft]), 0, 1) * 255).astype('uint8'), 'RGBA').crop(box)
N = 1024; W = 800; c = c.resize((W, round(c.height * W / c.width)), Image.LANCZOS); p = np.zeros((N, N, 4)); x, y = (N - W) // 2, 90; q = np.asarray(c).astype(float) / 255; h = min(q.shape[0], N - y); p[y:y + h, x:x + W] = q[:h]
Y, X = np.mgrid[0:N, 0:N] / N; r = np.clip(np.hypot(X - .5, Y - .32) / .85, 0, 1)[..., None]; bg = np.array([1, .80, .93]) * (1 - r) + np.array([.93, .20, .50]) * r
sh = np.asarray(Image.fromarray((p[..., 3] * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(34))).astype(float)[..., None] / 255; sh = np.roll(sh, 26, 0); sh[:26] = 0; bg = bg * (1 - .38 * sh)
im = Image.fromarray((np.clip(p[..., :3] + (1 - p[..., 3:]) * bg, 0, 1) * 255).astype('uint8'))
im.resize((512, 512), Image.LANCZOS).save('art/icon-512.png', optimize=True); im.resize((180, 180), Image.LANCZOS).save('art/icon-180.png', optimize=True)
