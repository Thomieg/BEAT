import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from clay import *
OUT=sys.argv[1]; ONLY=sys.argv[2] if len(sys.argv)>2 else ''; SPP=int(sys.argv[3]) if len(sys.argv)>3 else 48; PX=int(sys.argv[4]) if len(sys.argv)>4 else 860
S=math.sin;C=math.cos;pi=math.pi
FUR=['#b5582a','#a94f25','#c26533','#b85c2c']
def locks(cx,cy,cz,rx,ry,rz,n,L,w,zmin,zmax,skip,seed):
    "overlapping clay locks lying on an ellipsoid, tips down, bottom rows first"
    random.seed(seed); g=pi*(3-5**.5)
    for i in range(n):
        t=zmin+(zmax-zmin)*(i+.5)/n; r=math.sqrt(max(0,1-t*t)); a=i*g; nx,ny,nz=C(a)*r,S(a)*r,t
        if ny>.45: continue
        p=Vector((cx+nx*rx,cy+ny*ry,cz+nz*rz))
        if skip(p): continue
        N=Vector((nx/rx,ny/ry,nz/rz)).normalized(); D=Vector((nx*.35,0,-1)); D=(D-N*D.dot(N)).normalized(); D=(D+N*.22).normalized(); X=D.cross(N).normalized(); N2=X.cross(D)
        l=L*random.uniform(.85,1.2); m=Matrix((X,N2,D)).transposed().to_4x4(); m.translation=p+D*l*.35
        o=LOCK.copy(); o.data=LOCK.data.copy() if False else LOCKS[random.randrange(4)].data; bpy.context.scene.collection.objects.link(o); o.matrix_world=m@Matrix.Diagonal((w*random.uniform(.9,1.15),w*.55,l,1)); 
def mklock():
    global LOCK,LOCKS; LOCKS=[]
    for c in FUR:
        prof=[(0,-.5),(.6,-.42),(1,-.05),(.85,.35),(.4,.75),(.12,1.0),(0,1.02)]; o=spin(prof,clay(c,.55,1.4),0,50,0,20); o.modifiers['s'].render_levels=1; LOCKS.append(o)
    LOCK=LOCKS[0]
def mo(p):
    mklock(); c=FUR[0]; skin='#d98a5c'
    ball(0,.25,1.55,1.5,c,(1.12,.95,1.0))                        # body
    for s in(-1,1):                                             # legs
        cone(s*.72,-.75,.42,.52,.46,.85,c,bev=.1)
        ball(s*.72,-.85,.18,.56,skin,(1,1.05,.38))
        for k in(-1,0,1): ball(s*.72+k*.3,-1.36+abs(k)*.1,.16,.14,'#fff1d8',(1,.6,1))
    locks(0,.25,1.55,1.68,1.43,1.5,330,.52,.17,-.75,.75,lambda v:v.z<.55,1)
    hz=2.72; ball(0,-.45,hz,1.12,c,(1.12,.92,1.0))               # head
    up=p in('open','happy','yum')
    for s in(-1,1):                                             # ears
        a=s*(.3 if not up else .02); ball(s*1.42,-.1,hz+.1+(.12 if up else 0),.62,c,(.95,.28,1.15),(0,a,s*.35)); ball(s*1.42,-.24,hz+.08+(.12 if up else 0),.44,'#f0a58c',(.95,.22,1.15),(0,a,s*.35))
    face=lambda v:(v.y<-.7 and abs(v.x)<.95 and v.z<hz+.62)
    locks(0,-.45,hz,1.25,1.03,1.12,190,.42,.15,.1,1.0,face,2)
    ball(0,-.95,hz-.12,.86,skin,(1.05,.66,.88))                  # face plate
    random.seed(9)                                              # silly tuft
    for i in range(9): a=(i-4)*.2; tube([(S(a)*.25,-.4,hz+1.02),(S(a)*.6,-.62,hz+1.45+C(a)*.12),(S(a)*1.0+.12,-.85,hz+1.35+C(a*2)*.12)],[.14,.12,.04],FUR[i%4])
    ey=-1.5; ez=hz+.12
    look={'idle':(0,0),'open':(0,.45),'think':(.55,.75),'chew':(0,.1),'yuck':(0,0),'wave':(0,0)}.get(p,(0,0))
    if p in('blink','happy','sleep','yum'):
        for s in(-1,1):
            if p=='sleep' or p=='blink':
                ball(s*.33,ey+.05,ez,.27,'#e2986b',(1,.75,1.15)); tube([(s*.33-C(pi*i/8)*.22,ey-.2,ez-.06-S(pi*i/8)*.1) for i in range(9)],.035,clay('#2b1b22',.4))
            else:
                tube([(s*.36-C(pi*i/8)*.24,ey-.02,ez-.08+S(pi*i/8)*.25) for i in range(9)],.06,clay('#2b1b22',.35))
    elif p=='yuck':
        for s in(-1,1): tube([(s*.56,ey+.02,ez+.2),(s*.2,ey-.08,ez+.03),(s*.56,ey+.02,ez-.14)],.06,clay('#2b1b22',.35))
    else:
        for s in(-1,1): eye(s*.36,ey+.04,ez,.32,(look[0]-(s*.12 if p!='think' else 0),look[1]),False,skin)
    b={'think':.16,'open':.12,'yuck':-.06}.get(p,.04)
    for s in(-1,1): ball(s*.38,ey+.05,ez+.47+b*(1 if p!='think' or s>0 else -.2),.2,FUR[1],(1.3,.6,.42),(0,s*(.25 if p!='yuck' else -.4),0))
    ck=.27 if p not in('chew','yum') else .43
    for s in(-1,1): ball(s*(.72 if ck<.3 else .74),-1.2,hz-.32,ck,'#ff9a86' if ck<.3 else skin,(1,.55 if ck<.3 else .9,.85)); 
    if ck>.3:
        for s in(-1,1): ball(s*.8,-1.52,hz-.3,.17,'#ff9a86',(1,.4,.9))
    for s in(-1,1): tube([(s*.5,-1.2,hz-.62),(s*.72,-1.55,hz-.95),(s*.95,-1.75,hz-.85),(s*1.02,-1.75,hz-.55)],[.15,.14,.1,.04],clay('#fff4dc',.3))
    # trunk
    T={'rest':[(0,-1.35,hz-.1),(0,-1.75,hz-.32),(0,-1.9,hz-.95),(.02,-1.95,hz-1.5),(.25,-2.1,hz-1.75),(.5,-2.15,hz-1.5)],
       'up':[(0,-1.35,hz-.08),(0,-1.9,hz-.28),(.5,-2.2,hz-.42),(1.15,-2.1,hz-.3),(1.45,-2.0,hz+.5),(1.15,-2.0,hz+1.15)],
       'chin':[(0,-1.35,hz-.1),(0,-1.75,hz-.35),(-.15,-2.0,hz-.9),(-.7,-2.05,hz-1.05),(-1.15,-1.9,hz-.5),(-1.0,-1.6,hz+.45)],
       'side':[(0,-1.35,hz-.1),(0,-1.78,hz-.3),(.1,-1.95,hz-.8),(.55,-2.0,hz-1.05),(1.0,-2.0,hz-.75),(1.3,-1.95,hz-.2)]}[{'open':'up','happy':'up','think':'chin','wave':'side','yuck':'side'}.get(p,'rest')]
    R=[.36,.33,.28,.23,.2,.17]; tube(T,R,skin)
    from mathutils.geometry import interpolate_bezier
    for k in range(1,9):                                        # wrinkles
        f=k/9*(len(T)-1); i=int(f); q=Vector(T[i]).lerp(Vector(T[min(i+1,5)]),f-i); 
    ball(T[-1][0],T[-1][1]-.02,T[-1][2],.19,'#c4744a',(1,1,.9)); 
    if p=='open': maw(0,-1.52,hz-.8,.5,.42)
    elif p=='happy': maw(0,-1.5,hz-.66,.42,.3)
    elif p=='think': ball(0.28,-1.62,hz-.62,.11,clay('#5a1428',.6),(1,.4,1.1))
    elif p=='yuck': maw(0,-1.52,hz-.72,.34,.16,False); ball(-.05,-1.75,hz-.88,.2,clay('#ff7f95',.35),(.9,.4,1.3))
for p in ['idle','blink','open','chew','yum','happy','think','yuck','wave','sleep']:
    if ONLY and p not in ONLY.split(','): continue
    if os.path.exists(f'{OUT}/m-{p}.png') and not ONLY: continue
    reset(SPP); mo(p); lights(); cam(4.9,2.18,84,PX,PX); shot(f'{OUT}/m-{p}.png'); print('did',p,flush=True)
