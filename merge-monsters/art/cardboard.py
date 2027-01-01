# The cardboard of the studio's sign: kraft paper over upright ridges, the wavy middle showing along the bottom, a torn corner, dents
# python3 art/cardboard.py WRITING.png OUT.webp   (the writing comes from art/studio.cjs)
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 2160, 1500; R = np.random.default_rng(7); Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
def G(a, s, mode=None): # a soft blur, by way of the frequencies
    s = (s,) * a.ndim if np.isscalar(s) else s; A = np.fft.rfftn(a); F = [np.fft.fftfreq(n) for n in a.shape[:-1]] + [np.fft.rfftfreq(a.shape[-1])]
    for k, (f, q) in enumerate(zip(F, s)): A = A * np.exp(-2 * (np.pi * f * q) ** 2).reshape([-1 if j == k else 1 for j in range(a.ndim)])
    return np.fft.irfftn(A, a.shape, axes=range(a.ndim)).astype(np.float32)
def noise(sy, sx): n = G(R.standard_normal((H, W)).astype(np.float32), (sy, sx), mode='wrap'); return n / n.std()
def line(n, s, a, seed): r = np.random.default_rng(seed).standard_normal(n); r = G(r, s, mode='nearest'); return r / r.std() * a
def poly(P): i = Image.new('L', (W, H)); ImageDraw.Draw(i).polygon([(x * 2, y * 2) for x, y in P], fill=255); return np.asarray(i, np.float32) / 255
mix = lambda a, b, k: a * (1 - k[..., None]) + np.array(b, np.float32) * k[..., None]
wob = noise(60, 60) * 3
# the sheet: cut by hand, so the sides are a little wavy and the left one is torn
top = 148 + line(W, 220, 7, 1) + line(W, 9, 1.6, 2); bot = 1356 + line(W, 240, 7, 3) + line(W, 8, 1.6, 4)
lef = 76 + line(H, 120, 7, 5) + line(H, 7, 4, 6); rig = 2084 + line(H, 200, 7, 7) + line(H, 8, 1.6, 8)
def box(t, b, l, r): return np.clip(Y - t[None], 0, 1) * np.clip(b[None] - Y, 0, 1) * np.clip(X - l[:, None], 0, 1) * np.clip(r[:, None] - X, 0, 1)
face = box(top, bot, lef, rig)
# ridges under the paper, pressed flat here and there
P = 27.; ph = (X + wob) / P * 2 * np.pi; fl = np.cos(ph); flat = np.clip(.75 + noise(90, 50) * .3, .25, 1.3)
C = np.ones((H, W, 3), np.float32) * np.array([204, 153, 98], np.float32)
L = 1 + .055 * (fl * .6 + np.sin(ph) * .8) * flat
L += noise(110, 170) * .022 + noise(1, 14) * .016 + noise(14, 1) * .012 + noise(.8, .8) * .022 + (.07 - Y / H * .13) + (.03 - X / W * .05)
# the fold in the middle and softer creases, each a dark valley next to a light lip
def crease(x0, y0, x1, y1, w, a, seed):
    global L; n = np.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / n, (y1 - y0) / n; s = (X - x0) * ux + (Y - y0) * uy
    j = line(3000, 30, 4, seed); d = (X - x0) * -uy + (Y - y0) * ux + j[np.clip(s + 200, 0, 2999).astype(int)]
    k = np.clip(s / 60, 0, 1) * np.clip((n - s) / 60, 0, 1); L = L + k * a * (np.exp(-((d - w * 1.1) / w) ** 2) * .8 - np.exp(-(d / w) ** 2))
crease(1092, 60, 1078, 1460, 8, .2, 11); crease(60, 470, 420, 120, 7, .15, 12); crease(1720, 130, 2120, 420, 7, .13, 13); crease(150, 1180, 560, 1390, 6, .1, 14); crease(1500, 1010, 2110, 880, 5, .07, 15)
for x, y, rx, ry in ((330, 860, 70, 40), (1830, 640, 60, 46), (1330, 260, 54, 26)): # dents
    u, v = (X - x) / rx, (Y - y) / ry; L += np.exp(-(u * u + v * v)) * (u * .5 + v) * .13
C *= L[..., None]
# fibres and flecks in the paper
f = Image.new('L', (W, H)); g = Image.new('L', (W, H)); df, dg = ImageDraw.Draw(f), ImageDraw.Draw(g)
for i in range(1500):
    x, y, a, n = R.uniform(0, W), R.uniform(0, H), R.normal(0, .8), R.uniform(5, 24); (df if i % 5 < 3 else dg).line([(x, y), (x + np.cos(a) * n, y + np.sin(a) * n)], fill=int(R.uniform(50, 170)), width=2)
C = mix(C, [112, 70, 34], np.asarray(f) / 255 * .6); C = mix(C, [244, 212, 164], np.asarray(g) / 255 * .6)
# the corner where the top paper has been ripped off: bare ridges, and a pale fuzzy rim
rag = noise(7, 7) * 7 + noise(30, 30) * 12
def rip(e, C):
    e = e + rag; open_ = np.clip(e / 2, 0, 1); rim = np.clip((e + 24 + noise(4, 4) * 6) / 6, 0, 1) * (1 - open_)
    c = np.cos(ph); ins = np.array([176, 122, 70], np.float32) * (1 + .3 * c + .12 * np.sin(ph) + noise(1, 1) * .03)[..., None]
    ins *= (1 - .45 * np.exp(-np.clip(e, 0, 999) / 11))[..., None]
    return mix(C, [232, 196, 146], rim * .85) * (1 - open_[..., None]) + ins * open_[..., None]
C = rip((X - 1800) * .62 + (Y - 1215) * .8 - 95, C)
C = rip(60 - np.hypot((X - 70) * 1.0, (Y - 690) * .45), C)
# worn edges
d = np.clip(np.minimum(np.minimum(Y - top[None], bot[None] - Y), np.minimum(X - lef[:, None], rig[:, None] - X)), 0, 999); C = mix(C, [240, 206, 156], np.exp(-d / 4) * .55); C *= (1 - .12 * np.exp(-d / 40))[..., None]
# the writing soaks in, a little thinner on top of the ridges
t = np.asarray(Image.open(sys.argv[1]).convert('RGBA').resize((W, H), Image.LANCZOS), np.float32); a = t[..., 3] / 255 * np.clip(.93 - .07 * fl * flat + noise(1, 3) * .025, 0, 1)
C = C * (1 - a[..., None]) + t[..., :3] * (.93 + .07 * L[..., None]) * a[..., None]
# the thickness: along the bottom you look into the waves between the two papers
T = 46; yb = (Y - bot[None]) ; side = np.clip(yb + 2, 0, 1) * np.clip(T + line(W, 10, 1.2, 21)[None] - yb, 0, 1) * np.clip(X - lef[1350] - 5, 0, 1) * np.clip(rig[1350] - 5 - X, 0, 1)
E = np.ones((H, W, 3), np.float32) * np.array([74, 43, 20], np.float32); wave = T / 2 + np.cos((X + wob) / (P * 2) * 2 * np.pi) * (T / 2 - 9)
slope = np.hypot(1, (T / 2 - 9) * np.pi / P * np.sin((X + wob) / (P * 2) * 2 * np.pi))
E = mix(E, [196, 143, 88], np.clip(4.6 - np.abs(yb - wave) / slope, 0, 1)); E = mix(E, [226, 180, 124], np.clip(7 - yb, 0, 1)); E = mix(E, [158, 108, 62], np.clip(yb - T + 8, 0, 1)); E *= (1 + noise(2, 2) * .04)[..., None]
A = np.clip(face + side, 0, 1); O = C * face[..., None] + E * (1 - face[..., None])
im = Image.fromarray(np.dstack([np.clip(O, 0, 255), A * 255]).astype(np.uint8), 'RGBA')
sh = Image.new('RGBA', (W, H), (8, 18, 28, 0)); sh.putalpha(Image.fromarray((np.roll(G(A, 16), 30, 0) * 120).astype(np.uint8)))
sh.alpha_composite(im); sh.resize((1080, 750), Image.LANCZOS).save(sys.argv[2], quality=86, method=6)
