# art/lv-*.webp, the pictures on the level cards: monsters from levels.cjs, jars cropped from their own room renders
import sys, numpy as np
from PIL import Image, ImageDraw
S, D = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'art'
L = lambda n: np.asarray(Image.open(f'{S}/{n}.png').convert('RGB')).astype(float) / 255
for s in ('ice', 'nap', 'egg'):
    k, w, bk, bw = (L(s + q) for q in ('k', 'w', 'bk', 'bw'))
    a = np.clip(1 - ((w - k).sum(2) / np.maximum((bw - bk).sum(2), .05)), 0, 1); col = np.clip(k - bk * (1 - a)[..., None], 0, 1); hi = col.max(2)
    if s == 'ice': thin = a < .45; a = np.where(thin, np.clip(hi * 2.2, 0, 1), a); col = np.where(thin[..., None], np.array([.62, .86, 1]) * a[..., None], np.clip(col * 1.12, 0, 1))  # clear ice only adds light, which is lost on pale paper
    a = np.maximum(a, col.max(2)); a[a < .03] = 0
    im = Image.fromarray((np.dstack([np.clip(col / np.maximum(a, 1e-3)[..., None], 0, 1), a]) * 255).astype('uint8'), 'RGBA'); x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox(); q = max(x1 - x0, y1 - y0) + 12; o = Image.new('RGBA', (q, q)); o.paste(im.crop((x0, y0, x1, y1)), ((q - x1 + x0) // 2, (q - y1 + y0) // 2)); o.resize((256, 256), Image.LANCZOS).save(f'{D}/lv-{s}.webp', quality=88)
for s, cx, cy, h in (('skinny', .5, .58, .7), ('lean', .5, .6, .66), ('shelf', .5, .6, .66)):  # a round window on the jar
    try: im = Image.open(f'{D}/{s}/room.jpg')
    except FileNotFoundError: continue
    W, H = im.size; r = h * H / 2; im = im.crop((int(cx * W - r), int(cy * H - r), int(cx * W + r), int(cy * H + r))).resize((512, 512), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (1024, 1024)); ImageDraw.Draw(m).ellipse((8, 8, 1016, 1016), fill=255); im.putalpha(m.resize((512, 512), Image.LANCZOS)); im.resize((256, 256), Image.LANCZOS).save(f'{D}/lv-{s}.webp', quality=88)
