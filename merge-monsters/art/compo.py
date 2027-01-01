# The composition book on the Chapters page: art/compo.webp (the marbled cover) and art/leaf.webp (a tile of its paper): python art/compo.py
import numpy as np
from PIL import Image
r = np.random.default_rng(11); W, H = 480, 1040
fx, fy = np.meshgrid(np.fft.fftfreq(W), np.fft.fftfreq(H)); f2 = fx ** 2 + fy ** 2
blur = lambda a, s: np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * np.pi ** 2 * f2 * s * s)))
def norm(a): return (a - a.mean()) / a.std()
big_ = lambda a: np.asarray(Image.fromarray(a.astype('float32')).resize((1200, 2600), Image.BICUBIC))
q = np.random.default_rng(3).normal(size=(2600, 1200)); FX, FY = np.meshgrid(np.fft.fftfreq(1200), np.fft.fftfreq(2600)); soft = lambda a, s: np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * np.pi ** 2 * (FX ** 2 + FY ** 2) * s * s)))
n = [r.normal(size=(H, W)) for _ in range(3)]; u = norm(blur(n[0], 3.7) - blur(n[0], 9)) + .5 * norm(blur(n[1], 1.9) - blur(n[1], 4)) + .35 * norm(blur(n[2], 22)) # spatter: islands of ink with small crumbs between them
m = np.clip((big_(u) + norm(soft(q, 2)) * .16 - .22) * 3.4 + .5, 0, 1)[..., None]
grain = (norm(soft(q, .9)) * 2)[..., None]
out = np.array([27, 25, 33.]) * (1 - m) + np.array([240, 235, 222.]) * m + grain * (.5 + .6 * m)
Image.fromarray(out.clip(0, 255).astype('uint8')).save('art/compo.webp', quality=58, method=6)
# paper: soft fibres that wrap round at the edges
n = 420; fx, fy = np.meshgrid(np.fft.fftfreq(n), np.fft.fftfreq(n)); f2 = fx ** 2 + fy ** 2; v = norm(blur(r.normal(size=(n, n)), .8)) * 1.5 + norm(blur(r.normal(size=(n, n)), 9)) * 1.6
fib = np.zeros((n, n))
for i in range(260):
    x, y, a, l = r.uniform(0, n), r.uniform(0, n), r.uniform(0, 6.28), r.uniform(5, 16); t = np.linspace(0, 1, 26); fib[((y + np.sin(a) * l * t) % n).astype(int), ((x + np.cos(a) * l * t + np.sin(t * 3) * 2) % n).astype(int)] += r.choice([-1, 1]) * 5
v += blur(fib, .7); Image.fromarray((np.array([253, 247, 232.]) + v[..., None]).clip(0, 255).astype('uint8')).save('art/leaf.webp', quality=82, method=6)
