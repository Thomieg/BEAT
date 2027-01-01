# Crumpled butcher paper behind the Test Levels page: python art/paper.py OUT.webp
import sys, numpy as np
from PIL import Image, ImageFilter
W, H = 1290, 2550; r = np.random.default_rng(7); y, x = np.mgrid[0:H, 0:W].astype(np.float32) / W
def soft(s, seed): # smooth noise, about s blobs across, -1 to 1
    q = np.random.default_rng(seed).normal(size=(int(s * H / W) + 3, int(s) + 3)); i = Image.fromarray(((q - q.min()) / np.ptp(q) * 255).astype('uint8')).resize((W, H), Image.BICUBIC); a = np.asarray(i, np.float32); return (a - a.mean()) / a.std() / 2
wx, wy = x + soft(6, 1) * .02, y + soft(6, 2) * .02
gx = np.zeros((H, W), np.float32); gy = gx.copy()
for i in range(150): # every crease tips the paper one way on its left and the other way on its right, and fades out along its length
    a = r.uniform(0, np.pi); n = np.cos(a), np.sin(a); cx, cy = r.uniform(0, 1), r.uniform(0, H / W); L = r.uniform(.12, .55); d = (wx - cx) * n[0] + (wy - cy) * n[1]; u = -(wx - cx) * n[1] + (wy - cy) * n[0]
    f = np.exp(-(u / L) ** 2 - (d / (L * .45)) ** 2) * np.tanh(d / .004) * r.uniform(.25, 1) * r.choice([-1, 1]); gx += f * n[0]; gy += f * n[1]
light = np.tanh((gx * .55 + gy * .85) * .55)
fib = np.random.default_rng(3).normal(size=(H, W)); fib = np.asarray(Image.fromarray((fib * 30 + 128).clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.0)), np.float32) - 128
flecks = np.zeros((H, W), np.float32)
for i in range(2600):
    X, Y, a, L = r.uniform(0, W), r.uniform(0, H), r.uniform(0, np.pi), r.uniform(4, 15); t = np.linspace(0, 1, 14); px, py = (X + np.cos(a) * L * t).astype(int) % W, (Y + np.sin(a) * L * t + np.sin(t * 3) * 1.5).astype(int) % H; flecks[py, px] += r.choice([-1, 1, -1]) * r.uniform(.3, 1)
flecks = np.asarray(Image.fromarray((flecks.clip(-1, 1) * 127 + 128).astype('uint8')).filter(ImageFilter.GaussianBlur(.6)), np.float32) / 127 - 1.008
base = np.array([203, 164, 118], np.float32); v = 1 + light * .13 + soft(3, 4) * .035 + fib / 128 * .16 + flecks * .13
edge = 1 - .22 * np.clip(np.hypot((x - .5) * 1.1, (y - H / W / 2) * .62) - .25, 0, 1) ** 1.2
out = base * (v * edge)[..., None] + (light.clip(0, 1) * 9)[..., None] * np.array([1, .95, .8])
Image.fromarray(out.clip(0, 255).astype('uint8')).save(sys.argv[1], quality=80, method=6)
