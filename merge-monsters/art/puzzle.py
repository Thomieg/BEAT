# Draws what puzzle.mjs show wrote: python3 art/puzzle.py OUT.png IN.json ...
import json, sys, math
from PIL import Image, ImageDraw
C=['#fa2b4d','#ff6b0f','#ffc70f','#52db24','#0abdcc','#4d4dfa','#bd1fdb','#6b1a12','#e6d6f2','#cceffa']+['#888']*8+['#f5dcb3']
S=46; ims=[]
for f in sys.argv[2:]:
    d=json.load(open(f)); W,H=d['W'],d['DROP']+.6; im=Image.new('RGB',(int(2*W*S+20),int(H*S+30)),'#fbf6ea'); g=ImageDraw.Draw(im); P=lambda x,y:((x+W)*S+10,(H-y)*S+10); R=d['R']
    g.rectangle([P(-W,d['LINE']+.9),P(W,0)],outline='#345'); g.line([P(-W,d['LINE']),P(W,d['LINE'])],fill='#e88')
    for b in d.get('blocks') or []: g.rectangle([P(b[0],b[3]),P(b[1],b[2])],fill='#b98')
    for i,h in enumerate(d['holes']):
        x,y=P(h['x'],h['y']); r=h['r']*S; c=['#e040c0','#20a0a0','#e09000','#5060ff'][i//2%4]; g.ellipse([x-r,y-r,x+r,y+r],outline=c,width=5); g.line([x,y,x+math.cos(h['a'])*r*1.3,y-math.sin(h['a'])*r*1.3],fill=c,width=4)
    for p in d['planks']:
        a=p.get('a',0); T=p.get('T',.17); L=p['L']-T; c=math.cos(a)*L; s=math.sin(a)*L; col='#ff5fb0' if p.get('boing') else '#c33' if p.get('pad') else '#36c' if p.get('gate') else '#8a5a2b'; A,B=P(p['x']-c,p['y']-s),P(p['x']+c,p['y']+s); g.line([A,B],fill=col,width=int(2*T*S))
        for q in (A,B): g.ellipse([q[0]-T*S,q[1]-T*S,q[0]+T*S,q[1]+T*S],fill=col)
        if p.get('pad') or p.get('gate'): g.text(((A[0]+B[0])/2,(A[1]+B[1])/2-20),str(p.get('pad') or p.get('gate'))+(':'+str(p['need']) if p.get('pad') else ''),fill='#000')
    for k,x,y,s in d['start']:
        r=R[k]*S; X,Y=P(x,y); g.ellipse([X-r,Y-r,X+r,Y+r],outline=C[k],width=4); g.text((X-4,Y-6),str(k)+(s or '')[:1],fill='#222')
    for q in d['paths']:
        pts=[P(*a) for a in q['p']]
        for a,b in zip(pts,pts[1:]):
            if math.dist(a,b)<S*1.3: g.line([a,b],fill=C[q['k']],width=2)
    for k,x,y,s in d['end']:
        r=R[k]*S; X,Y=P(x,y); g.ellipse([X-r,Y-r,X+r,Y+r],outline='#999',width=1)
    g.text((14,12),d['id']+(' WIN' if d['win'] else ' no'),fill='#000'); ims.append(im)
n=min(len(ims),5); rows=[ims[i:i+n] for i in range(0,len(ims),n)]; w=max(sum(i.width for i in r) for r in rows); h=sum(max(i.height for i in r) for r in rows); o=Image.new('RGB',(w,h),'white'); y=0
for r in rows:
    x=0
    for i in r: o.paste(i,(x,y)); x+=i.width
    y+=max(i.height for i in r)
o.save(sys.argv[1])
