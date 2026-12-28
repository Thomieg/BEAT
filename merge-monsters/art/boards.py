import sys
from PIL import Image, ImageDraw
O = sys.argv[1]
for s, cy, r in (('slide', 960, 400), ('timber', 960, 400), ('ferry', 960, 400), ('spinner', 1040, 400), ('eggshelf', 1040, 400), ('buried', 1150, 340)):
    im = Image.open(f'{O}/bd_{s}.png').convert('RGB').crop((402 - r, cy - r, 402 + r, cy + r)).resize((512, 512), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (1024, 1024)); ImageDraw.Draw(m).ellipse((8, 8, 1016, 1016), fill=255); im.putalpha(m.resize((512, 512), Image.LANCZOS)); im.resize((256, 256), Image.LANCZOS).save(f'art/lv-{s}.webp', quality=88)
