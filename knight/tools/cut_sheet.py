"""Cut a knight sprite sheet (grey background, dark outlines) into frames.
Usage: python3 tools/cut_sheet.py SHEET.png   (run from knight/). Writes art/knight/*.png and frames.json.
Rows are idle (5), run (6), slash (5), roll (5); edit `bands` if a new sheet differs."""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
im = Image.open(sys.argv[1]).convert('RGB')
a = np.asarray(im).astype(np.float32)
lum = a.mean(-1)
sat = a.max(-1) - a.min(-1)
ink = lum < 62
ink[:, :350] = False
ink = nd.binary_closing(ink, iterations=2)
core = nd.binary_fill_holes(ink)
# drop specks
lab, n = nd.label(core)
sz = nd.sum(core, lab, range(1, n + 1))
core = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s > 300])
bg = np.array([135, 133, 127], np.float32)
dbg = np.sqrt(((a - bg) ** 2).sum(-1))
near = nd.binary_dilation(core, iterations=30)
metal = ((lum > 152) | (sat > 30)) & near
metal[:, :350] = False
core = nd.binary_fill_holes(nd.binary_closing(core | metal, iterations=2))
lab, n = nd.label(core)
sz = nd.sum(core, lab, range(1, n + 1))
core = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s > 300])
glow = (sat > 38) & ~core
glow[:, :350] = False
alpha = np.zeros(lum.shape, np.float32)
alpha[core] = 1.0
ga = np.clip((sat - 38) / 60.0, 0, 1)
alpha = np.maximum(alpha, np.where(glow, ga, 0))
# soften the core edge by 1px
edge = core & ~nd.binary_erosion(core)
alpha[edge] = np.minimum(alpha[edge], 0.85)
rgba = np.dstack([a, alpha * 255]).astype(np.uint8)

al = rgba[..., 3].astype(np.float32) / 255
core = al >= 0.99
bands = [(0, 407, 'idle', 5), (407, 778, 'run', 6), (778, 1163, 'slash', 5), (1163, 1512, 'roll', 5)]
OUT = 'art/knight'
os.makedirs(OUT, exist_ok=True)
S = 0.5
meta = {}
for y0, y1, name, n in bands:
    c = core[y0:y1]
    lab, k = nd.label(c)
    sz = nd.sum(c, lab, range(1, k + 1))
    bodies = sorted(np.argsort(sz)[::-1][:n] + 1, key=lambda i: nd.center_of_mass(c, lab, i)[1])
    # each body's helmet x (top 14% of its rows) and centre
    info = []
    for b in bodies:
        ys, xs = np.where(lab == b)
        top = ys.min(); h = ys.max() - top
        hx = xs[ys < top + h * 0.14].mean()
        info.append((xs.mean(), hx, ys.max()))
    centers = np.array([i[0] for i in info])
    ground = int(np.median([i[2] for i in info]))
    # assign every visible pixel of the band to the nearest body by x; whole components stay together unless they hold 2 bodies
    vis = al[y0:y1] > 0.02
    vl, vk = nd.label(vis, structure=np.ones((3, 3)))
    owner = np.full(vis.shape, -1)
    X = np.arange(vis.shape[1])[None, :].repeat(vis.shape[0], 0)
    nearest = np.abs(X[..., None] - centers[None, None, :]).argmin(-1)
    for comp in range(1, vk + 1):
        m = vl == comp
        inside = set(np.unique(lab[m])) & set(bodies)
        if len(inside) == 1:
            owner[m] = bodies.index(inside.pop())
        elif len(inside) == 0:
            if m.sum() < 60: continue
            owner[m] = np.bincount(nearest[m]).argmax()
        else:
            owner[m] = nearest[m]
    frames = []
    for i in range(n):
        m = owner == i
        ys, xs = np.where(m)
        bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        img = rgba[y0:y1][by0:by1, bx0:bx1].copy()
        img[..., 3] = np.where(m[by0:by1, bx0:bx1], img[..., 3], 0)
        ax = info[i][0] if name == 'roll' else info[i][1]
        if name == 'roll':
            ax = (xs.min() + xs.max()) / 2  # bbox centre for tumbling frames
        im = Image.fromarray(img)
        im = im.resize((max(1, round(im.width * S)), max(1, round(im.height * S))), Image.LANCZOS)
        fn = f'{name}_{i}.png'
        im.save(f'{OUT}/{fn}')
        frames.append({'file': fn, 'off': [round((bx0 - ax) * S, 1), round((by0 - ground) * S, 1)]})
    meta[name] = frames
    print(name, ground, [f['off'] for f in frames])
json.dump(meta, open(f'{OUT}/frames.json', 'w'), indent=1)
