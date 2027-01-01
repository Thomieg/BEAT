# The little pictures of the Difficult Puzzles, cut from screenshots of the game (402x826 at 2x), side by side in the order of puzzles.js
# python3 art/puzzles.py OUT.webp SHOT...
import sys
from PIL import Image
W,H=200,260; S=sys.argv[2:]; o=Image.new('RGB',(W*len(S),H))
for i,f in enumerate(S): o.paste(Image.open(f).convert('RGB').crop((6,398,798,1428)).resize((W,H),Image.LANCZOS),(i*W,0))
o.save(sys.argv[1],quality=80,method=6)
