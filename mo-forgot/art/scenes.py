# Square backgrounds; the game crops them to the screen, so nothing important sits at the edges.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from clay import *
OUT=sys.argv[1]; ONLY=sys.argv[2] if len(sys.argv)>2 else ''; SPP=int(sys.argv[3]) if len(sys.argv)>3 else 48; PX=int(sys.argv[4]) if len(sys.argv)>4 else 1700
S=math.sin;C=math.cos;pi=math.pi
PAL=dict(day=dict(sky='#7fd0f5',g=['#8fd65a','#7cc94c','#68b93f'],far='#a9dfb0',cloud='#ffffff',sun='#ffd23f'),
 noon=dict(sky='#ffc58a',g=['#c9d65a','#b3c94a','#9cb93f'],far='#f0b98a',cloud='#fff0dc',sun='#ff7a4d'),
 night=dict(sky='#2c2a6b',g=['#3f6a8a','#35597a','#2c4a6a'],far='#40508f',cloud='#6a67b5',sun='#ffeeb0'))
def cloud(x,y,z,k,c):
    for dx,dz,r in((0,0,.9),(-1,-.15,.65),(1,-.15,.7),(.4,.4,.6),(-.5,.3,.55),(1.7,-.3,.42),(-1.65,-.3,.4)): ball(x+dx*k,y,z+dz*k,r*k,clay(c,.6,.6,.7),(1,.45,1))
def tree(x,y,z,k,c,t='#9a5f35'):
    tube([(x,y,z),(x+.05*k,y,z+1.3*k)],.22*k,t)
    for dx,dz,r in((0,2.1,.95),(-.6,1.7,.65),(.6,1.75,.65),(.1,2.8,.6)): ball(x+dx*k,y,z+dz*k,r*k,clay(c,.55,.8))
def flower(x,y,z,k,c):
    tube([(x,y,z),(x,y,z+.45*k)],.05*k,'#4f9d3a')
    for i in range(6): a=i*pi/3; ball(x+C(a)*.17*k,y-.05,z+.55*k+S(a)*.17*k,.12*k,c)
    ball(x,y-.12*k,z+.55*k,.1*k,'#ffd93b')
def meadow(kind):
    P=PAL[kind]; random.seed(6); box(0,40,0,90,.2,90,clay(P['sky'],.9,.18,.9),0)
    # rays of slightly lighter sky pressed on like thumbed clay
    if kind=='night':
        for i in range(34):
            x=random.uniform(-15,15); z=random.uniform(3.5,16); ball(x,30,z,random.uniform(.08,.2),clay('#fff3b8',.5,1,.3,1.2))
        ball(-4.2,29,10.2,1.75,clay('#fff0b5',.5,.7,1,.75)); 
        for a,b,r in((-.5,.5,.32),(.4,-.3,.42),(.55,.7,.2)): ball(-4.2+a,27.6,10.2+b,r,clay('#f0dc94',.5,1,1,.5),(1,.35,1))
    else:
        ball(-4.4,30,10.3,1.6,clay(P['sun'],.5,.7,1,.35))
        for i in range(14): a=i*2*pi/14; k=2.35 if i%2 else 2.6; cone(-4.4+C(a)*k,30.2,10.3+S(a)*k,.3,.05,.9,clay(P['sun'],.5,.7,1,.35),(0,pi/2-a,0),.05)
    for x,z,k in((4.6,10.8,1.15),(-10.5,8.2,1.2),(10.8,7.6,1.3),(0.4,13.6,.75),(-8.5,13.4,.9),(9,14,.9)): cloud(x,28,z,k,P['cloud'])
    for x,z,r in((-9,-1,6),(1,-3.2,7.5),(10,-1.4,6.4),(-15,-1,7),(16,-2,7)): ball(x,24,z,r,clay(P['far'],.7,.3),(1.2,.4,1))
    ball(-7,16,-7.0,10,clay(P['g'][0],.65,.4),(1.5,.6,1)); ball(9,14,-8.2,10.6,clay(P['g'][1],.65,.4),(1.4,.6,1))
    tr=['#4fb347','#6cc551','#3f9d5a'] if kind!='night' else ['#2f5f7a','#3a6e85','#28527a']
    if kind=='noon': tr=['#f2913d','#e8713a','#d9b23a']
    for x,y,z,k,i in((-8.8,13,1.7,1.15,0),(-6.4,14,2.3,.85,1),(8.2,12,1.0,1.25,2),(10.6,12,.6,1.0,0),(5.9,13,1.6,.75,1),(-11.8,12,1.0,1.2,2)): tree(x,y,z,k,tr[i])
    ball(0,4,-21.4,22,clay(P['g'][2],.65,.35),(1.6,.62,1))
    for i in range(46):
        x=random.uniform(-14,14); z=random.uniform(-9.5,-.6); 
        if abs(x)<5 and z>-7: continue
        y=-9+z*.05
        if i%3: 
            for q in(-1,0,1): cone(x+q*.13,y,z+.2,.09,.01,.5,clay(P['g'][0]),(0,q*.35,0),.01,16)
        else: flower(x,y,z,1.0,random.choice(['#ff7fb0','#ffffff','#ffd93b','#b98cf0'] if kind!='night' else ['#8f8fe0','#a9c4f0']))
def stage():
    box(0,12,0,60,.2,40,'#6b1f3a',0)
    for i in range(46): x=(i-22.5)*.8; tube([(x,10+.3*S(i*1.3),14),(x+.08*S(i),9.7+.4*S(i*2.1),4),(x+.1*S(i*1.7),9.8+.5*S(i),-3.4)],[.5,.52,.6],clay('#c42f4b',.6,.5,.6),4)
    box(0,0,-9.4,40,24,12,clay('#d0935a',.55,.3),.2)
    for i in range(18): box((i-8.5)*2,-.2,-3.42,1.94,24,.14,clay(['#d99c60','#cf8f52','#dca468'][i%3],.5,.35),.06)
    for i in range(13): tube([((i-6)*3.0-1.7,8.6,14.2),((i-6)*3.0-.8,8.2,12.1),((i-6)*3.0+.8,8.2,12.1),((i-6)*3.0+1.7,8.6,14.2)],[.7,.95,.95,.7],clay('#ffb52e',.5,.5))
    for i in range(13): ball((i-6)*3.0+1.5,7.7,12.6,.38,clay('#ffe58a',.5,1,.5,.6))
    for i in range(9): ball((i-4)*2.6,-11.6,-4.4,.55,clay('#ffe9a0',.4,1,.5,.9)); torus((i-4)*2.6,-11.6,-4.7,.6,.16,'#8a4f2a')
    ball(0,2,-3.4,6.5,clay('#ffe0a0',.6,.4,.4),(1,.55,.03))
def go(n,fn,k,rx=88,z=3.6):
    if ONLY and n not in ONLY.split(','): return
    reset(SPP,k[2]); fn(); lights(k[0],k[1]); cam(20,z,rx,PX,PX,False); shot(f'{OUT}/bg-{n}.png'); print('did',n,flush=True)
go('day',lambda:meadow('day'),(.95,(1,.94,.84),.6)); go('noon',lambda:meadow('noon'),(.9,(1,.84,.66),.55)); go('night',lambda:meadow('night'),(.55,(.7,.78,1),.5)); go('stage',stage,(.85,(1,.9,.78),.45),80,3.2)
