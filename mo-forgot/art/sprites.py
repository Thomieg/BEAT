import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from clay import *
OUT=sys.argv[1]; ONLY=sys.argv[2] if len(sys.argv)>2 else ''; SPP=int(sys.argv[3]) if len(sys.argv)>3 else 40
os.makedirs(OUT,exist_ok=True)
S=math.sin; C=math.cos; pi=math.pi
def go(name,fn,scale=2.7,z=1.12,w=360,h=360,rx=84):
    if ONLY and not any(name.startswith(q) for q in ONLY.split(',')): return
    if os.path.exists(f'{OUT}/{name}.png') and not ONLY: return
    random.seed(name.split('-')[0]); reset(SPP); fn(); lights(); cam(scale,z,rx,w,h); shot(f'{OUT}/{name}.png'); print('did',name,flush=True)
# ---------------------------------------------------------------- critters. pose 0 idle, 1 blink, 2 singing
def face(p,y,z,gap=.24,r=.2,lid='#fff',m=(0,-.3),cheek='#ff8f8f',mw=.13,cy=0):
    for s in(-1,1): eye(s*gap,y,z,r,(-s*.15,0 if p<2 else .25),p==1,lid)
    if p==2: maw(m[0],y-.08+cy,z+m[1]-.04,.17,.2)
    else: smile(m[0],y-.17+cy,z+m[1],mw)
    if cheek:
        for s in(-1,1): ball(s*(gap+.23),y+.06,z-.2,.1,cheek,(1,.4,.8))
def arms(p,c,x=.72,y=-.12,z=.75,r=.13,L=.34):
    for s in(-1,1):
        up=p==2; tube([(s*x*.92,y,z),(s*(x+.14),y-.06,z+(.12 if up else -.12)),(s*(x+.18),y-.12,z+(L if up else -L*.8))],[r,r*.95,r*1.05],c)
def feet(c,x=.3,y=-.25,r=.2):
    for s in(-1,1): ball(s*x,y,.13,r,c,(1.05,1.35,.65))
def dot(p):
    c='#e8322f'; ball(0,.05,.82,.76,c,(1.02,.9,.95)); ball(0,-.28,.98,.6,'#2e2230',(1,.75,.85)); 
    for x,z,r in((-.62,.72,.13),(.62,.72,.13),(-.45,.36,.12),(.45,.36,.12),(-.42,1.42,.1),(.42,1.42,.1),(0,1.56,.1)): ball(x,-.42 if z<.6 else -.2,z,r,'#2e2230',(1,.8,1))
    for s in(-1,1): tube([(s*.2,-.1,1.5),(s*.3,-.15,1.75),(s*.46,-.18,1.86)],.045,'#2e2230'); ball(s*.46,-.18,1.88,.11,'#ffcf3a')
    face(p,-.7,1.05,.23,.2,'#4a3a4c',cheek='#ff6b6b')
    if p<2: smile(0,-.88,.75,.13,'#ffd9d0')
    feet('#2e2230')
def zuzu(p):
    c='#ffc62b'; ball(0,.05,.85,.74,c,(1,.92,1.02))
    for z,r in((.5,.66),(.24,.45)): torus(0,.05,z,r,.1,'#3a2a24')
    for s in(-1,1): ball(s*.78,.35,1.35,.42,clay('#cfefff',.3),(1,.25,.72),(0,-s*.5,0)); tube([(s*.18,0,1.5),(s*.22,-.05,1.8),(s*.36,-.08,1.92)],.045,'#3a2a24'); ball(s*.36,-.08,1.93,.1,'#3a2a24')
    face(p,-.58,1.08,.24,.21,c,(0,-.32)); arms(p,'#3a2a24',.66,-.2,.72,.1); feet('#3a2a24')
def boing(p):
    c='#5cc43c'; ball(0,.05,.72,.78,c,(1.08,.92,.86)); ball(0,-.38,.55,.52,'#d5f0a0',(1,.7,.85))
    for s in(-1,1): ball(s*.36,-.05,1.38,.33,c); eye(s*.36,-.24,1.42,.24,(-s*.12,0),p==1,c); ball(s*.62,-.52,.95,.1,'#ff8f8f',(1,.4,.8)); ball(s*.5,-.4,.16,.24,c,(1.2,1.5,.6))
    for s in(-1,1):
        for k in(-1,0,1): ball(s*.52+k*.15,-.74,.1,.08,'#8fe063')
    if p==2: maw(0,-.62,.92,.3,.22)
    else: smile(0,-.7,1.0,.32,t=.035,d=.45)
def pudge(p):
    c='#ff9db8'; ball(0,.05,.82,.8,c,(1.05,.92,.95))
    for s in(-1,1): cone(s*.45,-.05,1.55,.24,.03,.42,c,(.25,s*.5,0)); ball(s*.46,-.13,1.52,.12,'#e96a90',(.8,.4,1.2),(0,s*.5,0))
    for s in(-1,1): eye(s*.29,-.6,1.12,.18,(-s*.15,.1),p==1,c); ball(s*.55,-.55,.85,.12,'#ff6f94',(1,.4,.8)); ball(s*.09,-1.0,.9,.05,'#a83a5c',(1,.4,1.5))
    ball(0,-.78,.9,.23,'#ff7da0',(1.15,.8,.85))
    if p==2: maw(0,-.72,.55,.17,.16)
    else: smile(0,-.76,.62,.13)
    arms(p,c,.72,-.15,.7,.13); feet('#e96a90')
def noodle(p):
    c='#b98cf0'; tube([(-.75,.05,.2),(-.2,0,.17),(.3,-.1,.25),(.42,-.15,.7),(.4,-.2,1.1)],[.12,.24,.28,.27,.3],c)
    pts=[];rr=[]
    for i in range(34): a=i*.42; r=.62*(1-i/38); pts.append((-.32+C(a-.6)*r*.95,.02-i*.012,.86+S(a-.6)*r*.95)); rr.append(.21*(1-i/46))
    tube(pts,rr,'#ff8a3c',6); ball(-.32,.12,.86,.6,'#ffb14d',(1,.35,1))
    ball(.42,-.22,1.2,.42,c)
    for s in(-1,1): tube([(.42+s*.15,-.2,1.5),(.42+s*.22,-.22,1.72)],.055,c); eye(.42+s*.23,-.26,1.82,.18,(-s*.1,0),p==1,c); ball(.42+s*.3,-.52,1.12,.08,'#ff8fc0',(1,.4,.8))
    if p==2: maw(.42,-.56,1.1,.16,.18)
    else: smile(.42,-.63,1.18,.13)
def fizz(p):
    c='#ff7a2b'; ball(0,.05,.68,.62,c,(1,.9,1)); ball(0,-.4,.6,.38,'#fff0dc',(1,.6,1.1)); ball(0,-.05,1.15,.62,c,(1.12,.9,.88))
    for s in(-1,1): cone(s*.46,0,1.72,.25,.03,.5,c,(.1,s*.32,0)); cone(s*.45,-.1,1.68,.14,.02,.32,'#4a2a2a',(.1,s*.32,0),.02); ball(s*.36,-.42,1.0,.27,'#fff0dc',(1.1,.6,.75)); eye(s*.27,-.52,1.24,.18,(-s*.12,0),p==1,c)
    ball(0,-.78,1.08,.09,shiny('#2b1b22'),(1.2,.8,.8)); tube([(.45,.4,.4),(.95,.35,.5),(1.05,.3,.95)],[.15,.24,.2],c); ball(1.06,.3,1.08,.19,'#fff0dc',(1,1,1.2))
    if p==2: maw(0,-.66,.86,.15,.16)
    else: smile(0,-.72,.95,.12)
    arms(p,'#4a2a2a',.52,-.25,.65,.1,.28); feet('#4a2a2a',.27)
def gus(p):
    c='#3d6fd6'; ball(0,.05,.92,.74,c,(.95,.88,1.18)); ball(0,-.33,.72,.54,'#fffaf0',(1,.7,1.12)); 
    for s in(-1,1): ball(s*.24,-.42,1.26,.3,'#fffaf0',(1,.6,1)); eye(s*.22,-.62,1.32,.17,(-s*.15,0),p==1,'#fffaf0'); ball(s*.46,-.6,1.08,.1,'#ffa1a1',(1,.4,.8)); ball(s*.3,-.35,.1,.22,'#ff9d2e',(1.1,1.4,.5))
    if p==2: cone(0,-.82,1.13,.13,.02,.25,'#ff9d2e',(pi/2-.35,0,0),.03); cone(0,-.78,.96,.11,.02,.2,'#e67f12',(pi/2+.45,0,0),.03)
    else: cone(0,-.84,1.07,.15,.02,.3,'#ff9d2e',(pi/2+.1,0,0),.03)
    for s in(-1,1): ball(s*.74,-.02,.98+(.18 if p==2 else -.1),.33,c,(.35,.6,1.1),(0,s*(-2.2 if p==2 else -.35),0))
    for k in(-1,0,1): tube([(k*.05,0,1.72),(k*.14,0,1.95)],.05,c)
def waffles(p):
    c='#a9683a'; ball(0,.05,.66,.66,c,(1.02,.9,.95)); ball(0,-.4,.6,.42,'#e8bf8e',(1,.6,1)); ball(0,-.08,1.18,.62,c,(1.1,.92,.92))
    for s in(-1,1): ball(s*.5,0,1.65,.23,c,(1,.6,1)); ball(s*.5,-.1,1.65,.13,'#e8bf8e',(1,.5,1)); eye(s*.27,-.58,1.3,.17,(-s*.12,0),p==1,c); ball(s*.48,-.55,1.05,.1,'#ff8a7a',(1,.4,.8))
    ball(0,-.6,1.03,.25,'#e8bf8e',(1.15,.8,.85)); ball(0,-.83,1.12,.1,shiny('#2b1b22'),(1.25,.7,.85))
    if p==2: maw(0,-.76,.88,.14,.14)
    else: smile(0,-.8,.98,.1)
    arms(p,c,.56,-.2,.66,.15,.3); feet(c,.32,-.3,.23)
def kiki(p):
    c='#1fbfb2'; ball(0,.05,.82,.74,c,(1,.92,1)); ball(0,-.36,.62,.5,'#c9f7ea',(1,.7,.95))
    for k,(a,q) in enumerate(((-.5,'#ff5d8f'),(0,'#ffcf3a'),(.5,'#ff5d8f'))): ball(S(a)*.32,0,1.55+C(a)*.28,.14,q,(.6,.6,1.9),(0,a,0))
    for s in(-1,1): eye(s*.25,-.6,1.12,.21,(-s*.15,0),p==1,c); ball(s*.5,-.56,.86,.1,'#ff8fa8',(1,.4,.8)); ball(s*.76,0,.85+(.15 if p==2 else 0),.34,'#128f8a',(.4,.75,1),(0,s*(-2.1 if p==2 else -.3),0))
    if p==2: cone(0,-.82,.95,.14,.02,.28,'#ffab2e',(pi/2-.4,0,0),.03); cone(0,-.76,.76,.12,.02,.22,'#e0851a',(pi/2+.5,0,0),.03)
    else: cone(0,-.82,.86,.16,.02,.32,'#ffab2e',(pi/2+.15,0,0),.03)
    for s in(-1,1): ball(s*.25,-.35,.08,.18,'#ffab2e',(1.1,1.4,.5))
def blub(p):
    c='#e84fa6'; ball(0,.05,1.08,.72,c,(1,.92,1.02))
    for i in range(7):
        a=pi*(i/6)-pi; x=C(a)*.62; y=S(a)*.5; k=1.45 if p<2 else 1.55; z2=.12 if p<2 or i%2 else .4
        tube([(x*.8,y*.8,.62),(x*1.1,y*1.2,.3),(x*k,y*k,.13),(x*(k+.25),y*(k+.2),z2)],[.2,.17,.14,.09],c)
    for x,z in((-.42,1.55),(.1,1.72),(.45,1.5)): ball(x,-.22,z,.1,'#ff9fd2',(1,.5,1))
    face(p,-.6,1.15,.26,.21,c,(0,-.32))
def moss(p):
    c='#7fd6a0'; ball(0,.05,.62,.62,c,(1.05,.95,.95)); ball(0,-.38,.55,.4,'#fdf3b8',(1,.65,1)); ball(0,-.12,1.18,.58,c,(1.12,.98,.88))
    for k,(x,z,a) in enumerate(((0,1.78,0),(-.34,1.66,-.45),(.34,1.66,.45),(-.62,1.36,-1),(.62,1.36,1))): cone(x,.1,z,.17,.03,.32,'#ff7f50',(0,a,0),.03)
    tube([(.4,.4,.35),(.85,.4,.3),(1.12,.3,.5)],[.26,.18,.07],c)
    for s in(-1,1): eye(s*.3,-.58,1.32,.18,(-s*.12,0),p==1,c); ball(s*.13,-.72,1.08,.035,'#2f7a55'); ball(s*.52,-.55,1.05,.1,'#ffa08f',(1,.4,.8))
    if p==2: maw(0,-.64,.88,.22,.15)
    else: smile(0,-.68,.98,.24)
    for s in(-1,1): cone(s*.12,-.72,.9 if p<2 else .98,.045,.01,.09,'#ffffff',(pi,0,0),.01)
    arms(p,c,.55,-.25,.62,.1,.2); feet(c,.32,-.3,.23)
def twig(p):
    c='#f7efe2'; ball(0,.05,.64,.62,c,(1,.9,.98)); ball(0,-.08,1.12,.58,c,(1.08,.92,.92))
    for s in(-1,1):
        b=.0 if s<0 or p==2 else .75
        tube([(s*.24,.02,1.5),(s*.32,.02,1.9),(s*(.36+b*.35),-.1*b,2.2-b*.35)],[.15,.17,.13],c); tube([(s*.25,-.12,1.6),(s*.32,-.12,1.88)],.075,'#ffb0c0')
        eye(s*.25,-.55,1.22,.18,(-s*.12,0),p==1,c); ball(s*.46,-.52,.98,.12,'#ffa3b5',(1,.4,.8))
    ball(0,-.64,1.03,.075,'#ff6f94',(1.3,.8,.9))
    if p==2: maw(0,-.58,.84,.14,.15)
    else: smile(-.07,-.62,.96,.07); smile(.07,-.62,.96,.07)
    for s in(-1,1): box(s*.042,-.68,.87,.075,.05,.11,'#ffffff',.015)
    arms(p,c,.5,-.25,.64,.12,.24); feet(c,.3,-.32,.21)
CR=dict(dot=dot,zuzu=zuzu,boing=boing,pudge=pudge,noodle=noodle,fizz=fizz,gus=gus,waffles=waffles,kiki=kiki,blub=blub,moss=moss,twig=twig)
for n,f in CR.items():
    for p in range(3): go(f'c-{n}-{p}',lambda:f(p),2.75,1.16)
# ---------------------------------------------------------------- snacks
def f_banana():
    pts=[(C(a)*1.0,0,S(a)*1.0+.35) for a in [pi*1.08+i*pi*.8/8 for i in range(9)]]; tube(pts,[.1,.2,.28,.31,.32,.31,.28,.2,.12],'#ffd93b'); ball(*pts[-1],.13,'#6b4a1f'); ball(*pts[0],.11,'#6b4a1f')
def f_strawberry():
    spin([(0,-1),(.25,-.88),(.6,-.3),(.75,.25),(.6,.6),(0,.72)],'#ee2f3f'); random.seed(3)
    for i in range(26):
        z=-.7+1.2*(i/26); r=.36+.42*((z+.8)/1.1)**.7 if z<.3 else .72; a=i*2.4; ball(C(a)*r,S(a)*r,z,.05,'#ffe28a',(.8,.8,1.3))
    for i in range(6): a=i*pi/3; ball(C(a)*.33,S(a)*.33,.72,.27,'#4fb33a',(1.2,.5,.22),(0,.25,a))
    tube([(0,0,.7),(.06,0,1.0)],.07,'#4fb33a')
def f_cheese():
    o=poly([(-.95,-.45),(.95,-.45),(.95,.0),(-.95,.62)],1.0,'#ffc933',(0,0,-.05),(0,0,.45),.07)
    for x,z,r in((.45,-.2,.17),(-.1,.0,.2),(-.6,.1,.15),(-.5,-.28,.1),(.1,-.32,.08)): 
        v=Euler((0,0,.45)).to_matrix()@Vector((x,-.57,z-.05)); ball(*v,r,'#e09a10',(1,.18,1),(0,0,.45))
def f_carrot():
    spin([(0,-1.1),(.1,-1.0),(.3,-.2),(.4,.35),(.3,.52),(0,.55)],'#ff7f1f')
    for z,r in((-.55,.2),(-.1,.32),(.25,.385)): torus(0,0,z,r,.025,'#e0620c')
    for a in(-.5,-.2,.15,.5): tube([(0,0,.5),(S(a)*.35,0,.85),(S(a)*.75,0,1.1)],[.08,.1,.06],'#57bb3c')
def f_pizza():
    poly([(-.85,.62),(.85,.62),(0,-1.05)],.12,'#ffd35c',(0,0,0),bev=.08); tube([(-.92,0,.68),(0,0,.86),(.92,0,.68)],.19,'#d28a43')
    for x,z in((-.38,.32),(.38,.3),(0,-.25)): ball(x,-.16,z,.21,'#d6362b',(1,.35,1))
    for x,z in((0,.45),(-.2,-.02),(.28,-.02),(.05,-.65)): ball(x,-.17,z,.07,'#4fa83a')
def f_donut():
    torus(0,0,0,.62,.34,'#dfa25c',(pi/2,0,0)); torus(0,-.1,0,.62,.31,'#ff7fb0',(pi/2,0,0)); random.seed(1)
    for i in range(22): a=i*2.4; r=.62+random.uniform(-.17,.17); ball(C(a)*r,-.40+abs(r-.62)*.4,S(a)*r,.07,random.choice(['#fff36b','#6bd6ff','#ffffff','#8ce05a']),(1.6,.5,.5),(0,random.random()*3,0))
def f_icecream():
    cone(0,0,-.5,.05,.42,1.1,'#e2a45a',bev=.03)
    for z in(-.7,-.45,-.2): torus(0,0,z,.05+.37*(z+1.05)/1.1,.025,'#b87432')
    ball(0,0,.22,.48,'#ff9ec4'); ball(0,0,.72,.4,'#8fe0d0'); 
    for i in range(7): ball(C(i*.9)*.42,S(i*.9)*.42,.0,.12,'#ff9ec4')
    ball(.05,0,1.12,.15,shiny('#e6202e')); 
def f_cookie():
    ball(0,0,0,.92,'#d99a52',(1,.28,1)); random.seed(5)
    for i in range(11): a=i*2.4; r=.22*math.sqrt(i)*1.02; ball(C(a)*r,-.23,S(a)*r,.12,'#4a2716',(1,.6,.9))
def f_fish():
    ball(-.12,0,0,.7,'#4aa8ef',(1.15,.5,.8)); poly([(.0,0),(.5,.45),(.42,0),(.5,-.45)],.15,'#ff9d2e',(.55,0,0),bev=.08); poly([(-.3,0),(.1,.35),(.3,0)],.1,'#ff9d2e',(0,0,.5),bev=.06)
    ball(-.55,-.28,.14,.17,'#ffffff',(1,.6,1)); ball(-.58,-.39,.14,.09,shiny('#1c1218'),(1,.5,1)); ball(-.92,-.05,-.08,.1,'#ff7f8f',(.8,1,1.2))
    for x,z in((.0,.1),(.0,-.22),(.25,-.05)): torus(x,-.33,z,.12,.025,'#2b7fc4',(pi/2,0,0))
def f_broccoli():
    tube([(0,0,-.95),(0,0,-.1)],[.24,.3],'#a5d65a'); tube([(0,0,-.4),(-.4,0,.1)],.15,'#a5d65a'); tube([(0,0,-.4),(.4,0,.1)],.15,'#a5d65a'); random.seed(2)
    for i in range(34): a=random.random()*6.28; r=random.random()**.5*.75; ball(C(a)*r,S(a)*r*.6,.28+(.5-(r*.55)**2)*random.uniform(.5,1.1),.2,random.choice(['#3f9d3a','#49ab40','#368c34']))
def f_watermelon():
    pts=[(C(pi+i*pi/20)*1.0,S(pi+i*pi/20)*1.0+.45) for i in range(21)]; poly(pts,.34,'#3ea043',bev=.05); poly([(x*.9,(z-.45)*.9+.46) for x,z in pts],.42,'#e8f7c8',bev=.03); poly([(x*.82,(z-.45)*.82+.47) for x,z in pts],.5,'#ff4a5a',bev=.03)
    for x,z in((-.45,.2),(0,.22),(.45,.2),(-.22,-.08),(.24,-.08)): ball(x,-.29,z,.06,'#2b1b22',(.8,.5,1.4))
def f_egg():
    random.seed(4)
    for i in range(9): a=i*.7; ball(C(a)*.42,0,S(a)*.36,.45,'#fffdf5',(1.1,.2,1)); 
    ball(.05,-.1,.03,.36,clay('#ffb81f',.2),(1,.55,1))
def f_sock():
    tube([(.0,0,1.0),(.0,0,.3),(-.02,0,-.35),(-.35,0,-.62),(-.72,0,-.68)],[.33,.32,.36,.36,.32],'#57c7e8')
    for z in(.85,.45,.05): torus(0,0,z,.31,.06,'#ff5d6c')
    torus(0,0,1.12,.3,.1,'#ffffff'); ball(-.85,-.05,-.66,.29,'#ff5d6c'); ball(-.25,-.3,-.55,.13,'#ffcf3a',(1,.4,1)); 
    for x in(.55,.8): tube([(x,0,-.3),(x+.1,0,0),(x-.05,0,.25),(x+.08,0,.55)],.045,'#9ccf3a')
def f_boot():
    tube([(.1,0,.95),(.1,0,.2),(.05,0,-.35)],[.38,.36,.4],'#8a4f2a'); tube([(.0,0,-.5),(-.45,0,-.52),(-.75,0,-.56)],[.38,.36,.3],'#8a4f2a'); box(-.3,0,-.88,1.45,.72,.16,'#3a2620',.07); torus(.1,0,1.05,.36,.1,'#d9a066')
    for z in(.0,.25,.5): tube([(-.25,-.3,z),(.0,-.42,z+.05),(.25,-.36,z)],.045,'#ffd97a')
FO=dict(banana=f_banana,strawberry=f_strawberry,cheese=f_cheese,carrot=f_carrot,pizza=f_pizza,donut=f_donut,icecream=f_icecream,cookie=f_cookie,fish=f_fish,broccoli=f_broccoli,watermelon=f_watermelon,egg=f_egg,sock=f_sock,boot=f_boot)
for n,f in FO.items(): go('f-'+n,f,2.75,.03,300,300,80)
# ---------------------------------------------------------------- pots and lids (six colours, six patterns)
PC=[('red','#ea3d3d','#ffd2a8'),('blue','#3f83ea','#d2ecff'),('yellow','#ffc62b','#ff7a3c'),('green','#4fb848','#eaffb0'),('purple','#9559dd','#ffc4f2'),('orange','#ff8a2b','#fff2d0')]
def pot(i):
    _,c,d=PC[i]; spin([(0,.02),(.5,.02),(.72,.12),(.86,.5),(.84,.85),(.74,1.08),(.82,1.2),(.82,1.28),(.70,1.28),(.66,1.1),(.7,.6),(.5,.25),(0,.2)],c)
    A=[-pi/2+k*pi/6 for k in range(-3,4)]
    R=.86
    for j,a in enumerate(A):
        p=lambda r,z:(C(a)*r,S(a)*r,z)
        if i==0: ball(*p(R-.02,.62),.12,d,(1,1,1))
        if i==1 and j==0:
            for z in(.42,.66): torus(0,0,z,.845,.05,d)
        if i==2: ball(*p(R-.02,.62),.09,d,(.6,.6,3),)
        if i==3: ball(*p(R-.02,.5+.24*(j%2)),.09,d)
        if i==4 and j%2: 
            for q in range(5): b=q*2*pi/5; ball(C(a)*R+C(a+pi/2)*C(b)*.11,S(a)*R+S(a+pi/2)*C(b)*.11,.62+S(b)*.11,.07,d)
            ball(*p(R+.02,.62),.07,'#ffd93b')
        if i==5 and j<6: b=A[j+1]; tube([(C(a)*R,S(a)*R,.5+.26*(j%2)),(C(b)*R,S(b)*R,.5+.26*((j+1)%2))],.05,d)
def lid(i):
    _,c,d=PC[i]; spin([(0,.42),(.3,.4),(.7,.2),(.94,.06),(.94,-.04),(.8,-.06),(0,-.02)],c); ball(0,0,.5,.17,d)
for i in range(6): go(f'p-{PC[i][0]}',lambda:pot(i),2.3,.72,360,360,72); go(f'l-{PC[i][0]}',lambda:lid(i),2.3,.2,360,220,72)
# ---------------------------------------------------------------- hats (sit at z=0)
def h_party():
    cone(0,0,.6,.5,.03,1.2,'#ff5da2',bev=.03)
    for i in range(12): a=i*2.4; z=.15+i*.075; r=.5*(1-z/1.25); ball(C(a)*r,S(a)*r,z,.075,['#ffe14d','#6be0ff','#ffffff'][i%3])
    ball(0,0,1.22,.17,'#ffe14d')
def h_crown():
    pts=[(-.62,0),(.62,0),(.75,.75),(.36,.42),(0,.92),(-.36,.42),(-.75,.75)]; poly(pts,.2,clay('#ffc21f',.25),bev=.07)
    for x,z,q in((-.75,.8,'#ff4d6d'),(0,.98,'#4db8ff'),(.75,.8,'#ff4d6d'),(0,.28,'#ff4d6d'),(-.36,.2,'#5fd66b'),(.36,.2,'#5fd66b')): ball(x,-.14 if z<.5 else 0,z,.1,shiny(q))
def h_cowboy():
    ball(0,0,.12,1.0,'#b8743c',(1,.62,.12)); 
    for q in(-1,1): tube([(q*.72,-.42,.2),(q*.98,0,.36),(q*.72,.42,.2)],.12,'#b8743c')
    cone(0,0,.5,.5,.4,.8,'#b8743c',bev=.14); torus(0,0,.24,.5,.075,'#5a2f18'); ball(0,-.5,.26,.12,'#ffd93b',(1,.5,1)); ball(0,-.36,.86,.1,'#a5642f',(2,.5,.7))
def h_chef():
    cone(0,0,.22,.46,.5,.45,'#ffffff',bev=.05)
    for x,y,z in((-.4,0,.72),(.4,0,.72),(0,-.2,.8),(0,0,.98),(-.2,.1,.95),(.24,.1,.95)): ball(x,y,z,.36,'#ffffff')
def h_top():
    cone(0,0,.04,.82,.82,.1,'#3a2f4d',bev=.04); cone(0,0,.55,.48,.56,1.0,'#3a2f4d',bev=.06); torus(0,0,.2,.49,.08,'#e8384f'); ball(.3,-.44,.3,.14,'#7be06b')
def h_propeller():
    spin([(.6,0),(.58,.25),(.4,.48),(0,.58)],'#ff5a4d')
    for i in range(3): a=-pi/2+(i-1)*.9; tube([(C(a)*.6,S(a)*.6,.08),(C(a)*.5,S(a)*.5,.38),(0,0,.6)],.06,'#ffd93b')
    tube([(0,0,.55),(0,0,.82)],.05,'#4a5a70'); ball(-.36,0,.86,.36,'#4db8ff',(1,.3,.3),(0,.15,0)); ball(.36,0,.86,.36,'#5fd66b',(1,.3,.3),(0,-.15,0)); ball(0,0,.88,.1,'#ffd93b')
def h_flower():
    tube([(0,0,-.02),(.05,0,.35),(0,0,.6)],.06,'#4fb33a'); ball(.24,0,.25,.2,'#4fb33a',(1,.4,.4),(0,-.5,0))
    for i in range(7): a=i*2*pi/7; ball(C(a)*.33,0,.85+S(a)*.33,.21,'#ff7fc0',(1,.5,1))
    ball(0,-.12,.85,.23,'#ffd93b',(1,.7,1))
def h_viking():
    spin([(.62,0),(.6,.3),(.4,.58),(0,.7)],clay('#b9c4d0',.3)); torus(0,0,.06,.6,.09,'#c98a3a')
    for s in(-1,1): tube([(s*.55,0,.3),(s*.95,0,.4),(s*1.02,0,.85)],[.17,.13,.03],'#fff3d6')
    ball(0,-.6,.1,.09,'#ffd93b')
HA=dict(party=h_party,crown=h_crown,cowboy=h_cowboy,chef=h_chef,top=h_top,propeller=h_propeller,flower=h_flower,viking=h_viking)
for n,f in HA.items(): go('h-'+n,f,2.3,.6,300,300,80)
# ---------------------------------------------------------------- egg, bits and buttons
def eggy(part):
    prof=[(0,0),(.4,.05),(.7,.4),(.78,.8),(.66,1.3),(.4,1.7),(0,1.86)]
    if part==0: spin(prof,'#fff1d8')
    if part==1: spin([(0,0),(.4,.05),(.7,.4),(.78,.75),(.72,.76),(.62,.42),(.3,.15),(0,.12)],'#fff1d8')
    if part==2: spin([(.79,.8),(.66,1.3),(.4,1.7),(0,1.86)],'#fff1d8')
    if part!=0:
        for i in range(14): a=i*2*pi/14; z=.77; poly([(-.18,-.05),(.18,-.05),(0,.2)],.03,'#fff1d8',(C(a)*.75,S(a)*.75,z-(0 if part==1 else -.02)),(0 if part==1 else pi,0,a+pi/2),bev=.02)
    for i in range(16):
        a=i*2.4; z=.3+i*.09; r=.74 if z<1.1 else .74-(z-1.1)*.7
        if (part==1 and z>.6) or (part==2 and z<1.0): continue
        if z<.62: r=.5+.33*z
        ball(C(a)*r,S(a)*r,z,.11,['#ff7fb0','#57c7e8','#ffc62b'][i%3])
for i in range(3): go(f'e-{i}',lambda:eggy(i),2.2,.93,360,360,82)
def heart(c): 
    pts=[]
    for i in range(48):
        t=i*2*pi/48
        if abs(t-pi)<.5: continue
        pts.append((16*S(t)**3*.052,(13*C(t)-5*C(2*t)-2*C(3*t)-C(4*t))*.052+.1))
    poly(pts,.25,c,bev=.13)
def star(c): poly([(C(pi/2+i*pi/5)*(1 if i%2==0 else .52),S(pi/2+i*pi/5)*(1 if i%2==0 else .52)) for i in range(10)],.2,c,bev=.13)
go('u-heart',lambda:heart(clay('#ff3f62',.3)),2.6,0,200,200,86); go('u-heart0',lambda:heart('#d9c8c0'),2.6,0,200,200,86); go('u-star',lambda:star(clay('#ffcb2b',.3)),2.6,0,220,220,86)
def note():
    ball(-.35,0,-.6,.32,'#ffffff',(1.15,.6,.9)); tube([(-.05,0,-.5),(-.05,0,.8)],.08,'#ffffff'); tube([(-.05,0,.8),(.3,0,.55),(.45,0,.2)],[.12,.12,.05],'#ffffff')
go('u-note',note,2.3,.05,160,160,86)
def disc(c): cone(0,0,0,1.05,1.05,.35,c,(pi/2,0,0),.14,96)
def b_play(): disc('#35b558'); poly([(-.36,-.55),(.62,0),(-.36,.55)],.2,'#fffbe8',(0,-.25,0),bev=.09)
def b_home(): disc('#ff9d2e'); poly([(-.62,.05),(0,.62),(.62,.05)],.18,'#fffbe8',(0,-.25,0),bev=.08); box(0,-.26,-.22,.8,.25,.55,'#fffbe8'); box(0,-.42,-.28,.24,.1,.4,'#c96a10',.04)
def b_ear():
    disc('#4a90e8'); box(-.42,-.25,0,.28,.25,.42,'#fffbe8',.07); poly([(-.35,-.18),(.05,-.55),(.05,.55),(-.35,.18)],.2,'#fffbe8',(0,-.25,0),bev=.07)
    for r in(.35,.62): tube([(.12+C(a)*r,-.28,S(a)*r) for a in(-.75,-.4,0,.4,.75)],.075,'#fffbe8')
def b_gear():
    disc('#8a7f94'); torus(0,-.24,0,.4,.15,'#fffbe8',(pi/2,0,0))
    for i in range(8): a=i*pi/4; box(C(a)*.62,-.24,S(a)*.62,.24,.24,.24,'#fffbe8',.06,(0,-a,0))
def b_book():
    disc('#e8559a'); 
    for s in(-1,1): box(s*.32,-.25,.0,.58,.12,.78,'#fffbe8',.05,(0,0,s*.25))
    heartm=[(x*.28,z*.28) for x,z in [(16*S(t*2*pi/40)**3*.052,(13*C(t*2*pi/40)-5*C(4*t*pi/40)-2*C(6*t*pi/40)-C(8*t*pi/40))*.052) for t in range(40) if abs(t-20)>3]]; poly(heartm,.1,'#ff3f62',(0.02,-.42,.03),bev=.05)
for n,f in dict(play=b_play,home=b_home,ear=b_ear,gear=b_gear,book=b_book).items(): go('b-'+n,f,2.4,0,420 if n=='play' else 240,420 if n=='play' else 240,86)
def sign(c):
    box(0,0,0,2.1,.3,1.9,c,.28)
for i,c in enumerate(['#6cc551','#ff9d2e','#b06be8','#f0525f']): go(f's-{i}',lambda:sign(c),2.4,0,360,360,86)
def bubble():
    for x,z,r in((0,0,.75),(-.75,.05,.55),(.75,.05,.55),(-.4,.35,.55),(.4,.35,.55),(-.4,-.3,.52),(.4,-.3,.52),(-1.15,0,.4),(1.15,0,.4)): ball(x,.0,z,r,clay('#ffffff',.6,1,.6),(1,.3,1))
go('u-bubble',bubble,3.4,.02,900,560,88)
def puff():
    random.seed(8)
    for i in range(12): a=i*2.4; r=.2*math.sqrt(i); ball(C(a)*r,0,S(a)*r,.36,random.choice(['#b6e06a','#c6ec80','#a4d455']))
go('u-puff',puff,2.5,0,240,240,86)
def tray():
    box(0,0,0,6,.9,.3,'#b8743c',.12); box(0,-.45,.12,6,.14,.42,'#d08c4e',.07)
TT='/mnt/project-files/merge-monsters/manual-icons/round2/titan.ttf'
def logo():
    cs=['#ff5a4d','#ffb02b','#5fc84a','#3fa8f0','#b06be8','#ff6fae']
    for row,(t,sz,z,adv) in enumerate((('MO',2.5,1.25,1.95),('FORGOT!',1.7,-.75,1.2))):
        n=len(t); xs=[(i-(n-1)/2)*adv for i in range(n)]
        if row: xs=[-3.55,-2.35,-1.05,.2,1.42,2.55,3.45]
        for i,ch in enumerate(t):
            zz=z+S(i*1.7+row)*.12; r=S(i*2.3+row)*.12
            text(ch,TT,sz*1.02,.1,clay('#fffbe8',.45),(xs[i],.28,zz),r,.24); text(ch,TT,sz,.2,cs[(i+row*2)%6],(xs[i],-.1,zz),r,.07)
go('logo',logo,9.4,.2,1300,820,86)
