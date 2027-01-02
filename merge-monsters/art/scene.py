# Renders the shelf, jar and reflection map for Merge Monsters. Game axes: x right, y up, z to viewer.
import bpy, math, os, random, sys, numpy as np
HD=bool(os.environ.get('HD'))  # New Graphics: only the middle .4 of the width, sharper, with finer wood and slightly used glass
from mathutils import Vector
OUT=sys.argv[1]; S=float(sys.argv[2]); SPP=int(sys.argv[3]); WHAT=sys.argv[4] if len(sys.argv)>4 else 'bfe'; XL=len(sys.argv)>5 and sys.argv[5]=='xxl'; KIND=sys.argv[5] if len(sys.argv)>5 else ''; K={'xxl':1.5,'lean':1.25,'skinny':1.12,'flask':1.12,'round':1.12}.get(KIND,1.0)  # XXL: bigger jar, camera pulled back by K
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=SPP; sc.cycles.use_denoising=True
sc.cycles.max_bounces=14; sc.cycles.transmission_bounces=12; sc.cycles.transparent_max_bounces=16; sc.cycles.sample_clamp_indirect=6
random.seed(4)
P=lambda x,y,z:Vector((x,-z,y))
def col(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((v/12.92) if v<=.04045 else ((v+.055)/1.055)**2.4) for v in c)+(1,)
def mat(name,c,rough=.5,emit=0,metal=0,sheen=0,sub=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes.get('Principled BSDF')
    if b is None:
        nt=m.node_tree; nt.nodes.clear(); b=nt.nodes.new('ShaderNodeBsdfPrincipled'); o=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(b.outputs[0],o.inputs[0])
    b.inputs['Base Color'].default_value=col(c); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=col(c); b.inputs['Emission Strength'].default_value=emit
    if sub: b.inputs['Subsurface Weight'].default_value=sub
    return m
def add(o,m,smooth=False):
    o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
    return o
def box(x,y,z,w,h,d,m,bev=.05,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=P(x,y,z)); o=bpy.context.object; o.scale=(w,d,h); bpy.ops.object.transform_apply(location=False,rotation=False)
    o.rotation_euler=rot
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=4
    return add(o,m,True)
def ball(x,y,z,r,m,sub=3):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=32,ring_count=16,location=P(x,y,z)); return add(bpy.context.object,m,True)
def spin(prof,m,x=0,y=0,z=0,seg=192,half=None):
    vs=[];fs=[];n=len(prof)
    a0,a1=(0,2*math.pi) if half is None else ((math.pi,2*math.pi) if half=='front' else (0,math.pi))
    k=seg if half is None else seg//2
    for i in range(k+(half is not None)):
        a=a0+(a1-a0)*i/k
        for (r,h) in prof: vs.append((r*math.cos(a),r*math.sin(a),h))
    c=k+(half is not None)
    for i in range(k):
        j=(i+1)%c
        for q in range(n-1): fs.append((i*n+q,j*n+q,j*n+q+1,i*n+q+1))
    me=bpy.data.meshes.new('spin'); me.from_pydata(vs,[],fs); me.update()
    o=bpy.data.objects.new('spin',me); sc.collection.objects.link(o); o.location=P(x,y,z)
    bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-4); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
    return add(o,m,True)
# ---- materials
wood=mat('wood','#8a5230',.38); nt=wood.node_tree; b=nt.nodes['Principled BSDF'] if 'Principled BSDF' in nt.nodes else [n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]
tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(.16,1.5,1.5)
nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=2.2; nz.inputs['Detail'].default_value=9; nz.inputs['Distortion'].default_value=1.4
rp=nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position=.3; rp.color_ramp.elements[0].color=col('#4e2a17'); rp.color_ramp.elements[1].position=.72; rp.color_ramp.elements[1].color=col('#b87440')
bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.12
for a,c in ((tc.outputs['Object'],mp.inputs[0]),(mp.outputs[0],nz.inputs['Vector']),(nz.outputs[0],rp.inputs[0]),(rp.outputs[0],b.inputs['Base Color']),(nz.outputs[0],bp.inputs['Height']),(bp.outputs[0],b.inputs['Normal'])): nt.links.new(a,c)
if HD: # deeper grain, scratches and pores, worn varnish
    nz.inputs['Detail'].default_value=15; bp.inputs['Strength'].default_value=.2
    m2=nt.nodes.new('ShaderNodeMapping'); m2.inputs['Scale'].default_value=(.5,14,14); n2=nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=3; n2.inputs['Detail'].default_value=8
    b2=nt.nodes.new('ShaderNodeBump'); b2.inputs['Strength'].default_value=.10; mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.35; mr.inputs[2].default_value=.7; mr.inputs[3].default_value=.26; mr.inputs[4].default_value=.5
    for a,c in ((tc.outputs['Object'],m2.inputs[0]),(m2.outputs[0],n2.inputs['Vector']),(n2.outputs[0],b2.inputs['Height']),(bp.outputs[0],b2.inputs['Normal']),(b2.outputs[0],b.inputs['Normal']),(n2.outputs[0],mr.inputs[0]),(mr.outputs[0],b.inputs['Roughness'])): nt.links.new(a,c)
# ---- set
top=-.34
box(0,top-.55*K,(4.9*K-7.7*K)/2,90,1.1*K,12.6*K,wood,.22)
wall=mat('wall','#7a6488' if XL else '#5f7f86',.9); box(0,8,-13-6*XL,170,90,.4,wall,0)
box(0,top-9*K,-5*K,90,16,.4,mat('under','#2b2030',.9),0)
cols=['#e4572e','#f2b134','#2f5d62','#f4ead5','#b23a6e','#5b7db1','#d98324','#7a3b69','#8fb339']
x=-17.5 if XL else -11.5; bz=-7.2 if XL else -4.6
while x<(-7 if XL else -4.9):
    w=random.uniform(.55,1.05); h=random.uniform(4.6,7.2); box(x+w/2,top+h/2,bz+random.uniform(-.3,.3),w*.94,h,3.4,mat('bk',random.choice(cols),.6),.07); x+=w
box(-5.5 if XL else -3.5,top+2.5,bz-.2,.8,5,3.2,mat('bk','#f2b134',.6),.07,(0,-.16,0))
# plant
PX,PZ=(8.6,-3.6) if XL else (6.2,-2.6)
pot=mat('pot','#e9dcc6',.45); spin([(0,0),(1.3,0),(1.55,.2),(1.8,2.6),(1.7,2.7),(1.55,2.5),(0,2.4)],pot,PX,top,PZ)
leafm=[mat('lf',c,.42,sub=.0) for c in ('#3d8b4f','#5aa85c','#2c6e49')]
def leaf(p,d,L,m,wd=.2,face=None):
    n=10; vs=[];fs=[]; d=d.normalized(); side=d.cross(face or Vector((0,0,1))).normalized(); up=side.cross(d)
    for i in range(n+1):
        t=i/n; w=L*wd*math.sin(math.pi*min(1,t*.93+.05))**.8; c=p+d*L*t-Vector((0,0,1))*L*.55*t*t
        vs+= [tuple(c-side*w+up*w*.25),tuple(c),tuple(c+side*w+up*w*.25)]
    for i in range(n): fs+=[(i*3,i*3+1,i*3+4,i*3+3),(i*3+1,i*3+2,i*3+5,i*3+4)]
    me=bpy.data.meshes.new('l'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('l',me); sc.collection.objects.link(o); add(o,m,True)
for i in range(46):
    a=random.uniform(0,6.28); e=random.uniform(.2,1.4); leaf(P(PX,top+2.4,PZ),Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e))),random.uniform(2.6,5),random.choice(leafm))
# hanging ivy in the top corners
for sx in (-1,1):
    for k in range(3):
        x0=sx*(3.0+k*1.5)*K; y=15.5*K-.3*XL; z=-1.6-k*.7
        for i in range(random.randint(9,14) if XL else random.randint(7,11)):
            y-=.42; x0+=random.uniform(-.16,.16)
            for s in (-1,1): leaf(P(x0,y,z),Vector((s*random.uniform(.6,1),random.uniform(-.8,.2),random.uniform(-.2,.5))),random.uniform(.7,1.15),random.choice(leafm),.34,Vector((random.uniform(-.5,.5),-1,random.uniform(-.2,.5))))
# mug and a tin
spin([(0,0),(1,0),(1.1,.15),(1.1,2),(1.02,2.05),(.96,2),(.96,.3),(0,.3)],mat('mug','#f05d5e',.25),13.2 if XL else 10.2,top,-1)
spin([(0,0),(1.2,0),(1.25,.1),(1.25,2.7),(1.3,2.75),(1.3,3.1),(1.2,3.2),(0,3.25)],mat('tin','#f2c14e',.3,metal=.5),-8.2 if XL else -6,top,.9)
# fairy lights, far out of focus
fl=mat('fl','#ffcf87',.3,emit=26)
for row,(ya,sag,z) in enumerate(((21.5,1.9,-16),(18.4,1.8,-16.5),(15,1.6,-17),(11.6,1.5,-17),(8.2,1.3,-17),(4.8,1.1,-17)) if XL else ((14.2,1.7,-11),(11.2,1.6,-11.5),(7.6,1.3,-12),(4.4,1.1,-12))):
    for i in range(*((-13,14) if XL else (-9,10))):
        u=(i+.5*(row%2))*1.9; ball(u,ya-sag*(1-abs(math.sin(u*.42+row))),z,.13 if XL else .1,fl)
# ---- light
def emitplane(x,y,z,w,h,c,s,target=(0,5,0)):
    bpy.ops.mesh.primitive_plane_add(size=1,location=P(x,y,z)); o=bpy.context.object; o.scale=(w,h,1); d=P(*target)-P(x,y,z); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return add(o,mat('e',c,1,emit=s))
bars=mat('bar','#20180f',.8)
wc=P(-13*K,14*K,17*K); wd=(P(0,5*K,0)-wc).normalized(); wr=wd.cross(Vector((0,0,1))).normalized(); wu=wr.cross(wd)
for i in (-1,1):
    for j in (-1,0,1):
        c=wc+wr*i*3.3*K+wu*j*4.4*K; o=emitplane(0,0,0,6*K,3.9*K,'#fff1dc',9); o.location=c; o.rotation_euler=wd.to_track_quat('Z','Y').to_euler()
emitplane(15*K,8*K,9*K,3.2*K,5*K,'#ffb066',13)
emitplane(0,26*K,2,14*K,5*K,'#cfe6ff',2.2)
def area(x,y,z,s,e,c,t):
    l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=s; l.color=col(c)[:3]; o=bpy.data.objects.new('a',l); sc.collection.objects.link(o); o.location=P(x,y,z); o.rotation_euler=(P(*t)-P(x,y,z)).to_track_quat('-Z','Y').to_euler(); return o
pool=area(0,-2,-9.5-4*XL,5*K,11500 if XL else 5200,'#ff9450',(0,7*K,-13-6*XL)); pool.visible_camera=False
for sx in (-1,1): area(sx*14*K,14*K,-6-5*XL,4*K,2900 if XL else 1300,'#ff5fa8' if XL else '#4fb3d9',(sx*12*K,6*K+4*XL,-13-6*XL)).visible_camera=False
if XL: area(0,24,-11,5,2600,'#7a6bff',(0,20,-19)).visible_camera=False
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
bg=[n for n in w.node_tree.nodes if n.type=='BACKGROUND']; bg=bg[0] if bg else None
if bg is None:
    bg=w.node_tree.nodes.new('ShaderNodeBackground'); o=w.node_tree.nodes.new('ShaderNodeOutputWorld'); w.node_tree.links.new(bg.outputs[0],o.inputs[0])
bg.inputs[0].default_value=col('#8d7a90'); bg.inputs[1].default_value=.8
# ---- jar: inner half width 3, inner floor y=0, corner radius 1
IN=3.0; T=.17; RC=1.0; H=8.15
if XL: IN=4.5; T=.24; RC=1.4; H=12.8
if KIND=='skinny': IN=2.05; RC=.9; H=9.3; T=.15
if KIND=='flask': IN=3.45; RC=.9; H=8.9; T=.15; NECK=1.8; NY=5.9  # an Erlenmeyer flask: round corner, a slope that touches it, then a straight neck from NY up; must match MODES.flask
if KIND=='round': IN=RC=3.45; H=8.0; T=.15; NECK=2.2; BALL=3.06  # a ball of glass cut flat by the floor, then a neck; must match MODES.round
def prof():
    a=[(0,-T-.1),(IN-RC*.6,-T-.1)]
    for i in range(1,9): t=-math.pi/2+math.pi/2*i/8; a.append((IN+T-RC*.9+RC*.9*math.cos(t),RC*.9-T-.1+RC*.9*math.sin(t)))
    a+=[(IN+T,H-.55)]
    for i in range(0,17): t=-math.pi/2+math.pi*1.0*i/16; a.append((IN+T+.02+.17*math.cos(t),H-.3+.22*math.sin(t)))
    a+=[(IN+.06,H-.07),(IN,H-.16)]
    for i in range(0,9): t=-math.pi/2*i/8; a.append((IN-RC+RC*math.cos(t),RC+RC*math.sin(t)))
    a.append((0,0)); return a
def flask():
    vx,vy=NECK-(IN-RC),NY-RC; ph=math.atan2(vy,vx)-math.acos(RC/math.hypot(vx,vy)); q=ph/2; f=1.4*math.tan(q); d=(math.sin(ph),-math.cos(ph)); m=lambda t:(math.cos(t),math.sin(t))
    c=(NECK+1.4,NY+f); a=[(IN-RC+RC*m(t)[0],RC+RC*m(t)[1]) for t in [-math.pi/2+(ph+math.pi/2)*i/12 for i in range(13)]]; n=[m(-math.pi/2+(ph+math.pi/2)*i/12) for i in range(13)]
    for i in range(9): t=ph*(1-i/8); n.append(m(t)); a.append((c[0]-1.4*m(t)[0],c[1]-1.4*m(t)[1]))  # the shoulder, a little rounded
    out=[(x+u*T,y+v*T*(1 if v>-.5 else 1.6)) for (x,y),(u,v) in zip(a,n)]
    p=[(0,-T*1.6)]+out+[(NECK+T,H-.5)]
    for i in range(17): t=-math.pi/2+math.pi*i/16; p.append((NECK+T+.03+.2*math.cos(t),H-.26+.2*math.sin(t)))
    return p+[(NECK+.05,H-.06),(NECK,H-.16)]+a[::-1]+[(0,0)]
if KIND=='flask': prof=flask
def globe():
    f=math.sqrt(IN*IN-BALL*BALL); t0=math.atan2(-BALL,f); t1=math.acos(NECK/IN); k=[(0,0),(f,0)]+[(IN*math.cos(t0+(t1-t0)*i/80),BALL+IN*math.sin(t0+(t1-t0)*i/80)) for i in range(1,81)]+[(NECK,H+1)]
    p=[]; step=.04
    for (x0,y0),(x1,y1) in zip(k,k[1:]): m=max(1,round(math.hypot(x1-x0,y1-y0)/step)); p+=[(x0+(x1-x0)*i/m,y0+(y1-y0)*i/m) for i in range(m)]
    q=np.array([(-x,y) for x,y in p[:0:-1]][-40:]+p); w=np.exp(-.5*(np.arange(-14,15)/5.5)**2); w/=w.sum(); s=np.stack([np.convolve(np.pad(q[:,i],14,'edge'),w,'valid') for i in (0,1)],1)[40:]  # corners a little rounded, as blown glass is
    s=s[s[:,1]<H-.16]; d=np.gradient(s,axis=0); d/=np.hypot(*d.T)[:,None]; o=np.stack([s[:,0]+d[:,1]*T,s[:,1]-d[:,0]*T*1.6*np.where(s[:,1]<.3,1,1/1.6)],1); s=s[::3]; o=o[::3]
    R=2.3; i=next(i for i in range(len(o)) if o[i,0]>R and o[i,1]>-.1); foot=[(0,-.24),(R-.5,-.24),(R-.42,-.33),(R-.1,-.33),(R,-.25),(R+.02,-.05)]  # a ring to stand on
    a=[tuple(v) for v in s]; return foot+[tuple(v) for v in o[i+1:]]+[(NECK+T,H-.5)]+[(NECK+T+.03+.2*math.cos(-math.pi/2+math.pi*j/16),H-.26+.2*math.sin(-math.pi/2+math.pi*j/16)) for j in range(17)]+[(NECK+.05,H-.06),(NECK,H-.16)]+a[:0:-1]+[(0,0)]
if KIND=='round': prof=globe
glass=bpy.data.materials.new('glass'); glass.use_nodes=True; n=glass.node_tree; n.nodes.clear()
g=n.nodes.new('ShaderNodeBsdfGlass'); g.inputs['Color'].default_value=(.93,.985,.965,1); g.inputs['Roughness'].default_value=0; g.inputs['IOR'].default_value=1.46
tr=n.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.9,.95,.93,1); lp=n.nodes.new('ShaderNodeLightPath'); mx=n.nodes.new('ShaderNodeMixShader'); o=n.nodes.new('ShaderNodeOutputMaterial')
n.links.new(lp.outputs['Is Shadow Ray'],mx.inputs[0]); n.links.new(g.outputs[0],mx.inputs[1]); n.links.new(tr.outputs[0],mx.inputs[2]); n.links.new(mx.outputs[0],o.inputs[0])
back=spin(prof(),glass)
refl=bpy.data.materials.new('refl'); refl.use_nodes=True; n=refl.node_tree; n.nodes.clear()
gl=n.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.015; t=n.nodes.new('ShaderNodeBsdfTransparent'); fr=n.nodes.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.5; mx=n.nodes.new('ShaderNodeMixShader'); o=n.nodes.new('ShaderNodeOutputMaterial')
n.links.new(fr.outputs[0],mx.inputs[0]); n.links.new(t.outputs[0],mx.inputs[1]); n.links.new(gl.outputs[0],mx.inputs[2]); n.links.new(mx.outputs[0],o.inputs[0])
if HD: # faint smears where fingers have been
    tx=n.nodes.new('ShaderNodeTexCoord'); ns=n.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=.9; ns.inputs['Detail'].default_value=6; ns.inputs['Distortion'].default_value=1.5; mr=n.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.5; mr.inputs[2].default_value=.72; mr.inputs[3].default_value=.012; mr.inputs[4].default_value=.075
    n.links.new(tx.outputs['Object'],ns.inputs['Vector']); n.links.new(ns.outputs[0],mr.inputs[0]); n.links.new(mr.outputs[0],gl.inputs['Roughness'])
front=spin(prof(),refl,half='front'); front.hide_render=True
marks=[]
if KIND=='flask': # white print on the front of the glass; only in the reflections picture, so it lies over the monsters
    ink=mat('ink','#ffffff',1,emit=.42); vx,vy=NECK-(IN-RC),NY-RC; ph=math.atan2(vy,vx)-math.acos(RC/math.hypot(vx,vy))
    rad=lambda y:(RC+(IN-RC)*math.cos(ph)-(y-RC)*math.sin(ph))/math.cos(ph)+T*1.1
    at=lambda y,f:tuple(P(rad(y)*math.sin(f)+.01*math.sin(f),y,(rad(y)+.01)*math.cos(f)))  # a spot on the glass: height, and the angle round to the right
    def arc(y,f0,w,h):
        vs=[];fs=[];N=14
        for i in range(N+1): vs+=[at(yy,f0+w/rad(y)*i/N) for yy in (y-h/2,y+h/2)]
        for i in range(N): fs.append((2*i,2*i+2,2*i+3,2*i+1))
        me=bpy.data.meshes.new('mark'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('mark',me); sc.collection.objects.link(o); add(o,ink); marks.append(o)
    F=math.radians(24)
    for i in range(10): arc(1.2+i*1.1/3,F,.42 if i%3==0 else .22,.04)
    for i,w in enumerate(('a few','some','plenty','too many')):
        y=1.2+i*1.1; bpy.ops.object.text_add(); o=bpy.context.object; o.data.body=w; o.data.size=.29
        if os.environ.get('FONT'): o.data.font=bpy.data.fonts.load(os.environ['FONT'])
        bpy.ops.object.convert(target='MESH'); o=bpy.context.object
        for v in o.data.vertices: v.co=at(y-.1+v.co.y,F+(.5+v.co.x)/rad(y))
        o.data.materials.clear(); add(o,ink); marks.append(o)
    for o in marks: o.hide_render=True
if KIND=='lean': # propped up on a book, leaning left; LEAN and SHIFT must match MODES.lean in monsters.js
    LEAN=math.radians(9); SHIFT=.6
    for ob in (back,front): ob.location=P(SHIFT,0,0); ob.rotation_euler=(0,-LEAN,0)
    ux,uy=IN*.62,-T-.1; hx=SHIFT+ux*math.cos(LEAN)-uy*math.sin(LEAN); hy=ux*math.sin(LEAN)+uy*math.cos(LEAN); low=SHIFT+(-IN*.8)*math.cos(LEAN),-IN*.8*math.sin(LEAN)-(T+.1)*math.cos(LEAN)
    dy=top-low[1]
    for ob in (back,front): ob.location=P(SHIFT,dy,0)
    h=hy+dy-top; print('lean dy',dy,'book',h); pages=mat('pages','#f3e6c8',.8); cover=mat('cover','#b23a6e',.45)
    box(hx+1.7,top+h/2,.2,3.3,h-.16,4.2,pages,.02); box(hx+1.72,top+h-.05,.2,3.5,.1,4.4,cover,.04); box(hx+1.72,top+.05,.2,3.5,.1,4.4,cover,.04); box(hx+3.46,top+h/2,.2,.12,h,4.4,cover,.05)
if KIND=='shelf': # half a round plank across the back of the jar, its front lip where the monsters rest; must match MODES.shelf
    sy,sx1=3.3,.15; r=IN-.03; n=40; pts=[]
    a1=math.acos(sx1/r); pts=[(sx1,-.32)]+[(r*math.cos(a),r*math.sin(a)) for a in [a1+(math.pi-a1)*i/n for i in range(n+1)]]+[(-math.sqrt(r*r-.32**2),-.32)]
    vs=[(px,pz,h) for h in (-.3,0) for (px,pz) in pts]; m=len(pts); fs=[tuple(range(m))[::-1],tuple(range(m,2*m))]+[(i,(i+1)%m,(i+1)%m+m,i+m) for i in range(m)]
    me=bpy.data.meshes.new('shelf'); me.from_pydata(vs,[],fs); me.update(); ob=bpy.data.objects.new('shelf',me); sc.collection.objects.link(ob); ob.location=P(0,sy,0); bv=ob.modifiers.new('b','BEVEL'); bv.width=.06; bv.segments=4; bv.limit_method='ANGLE'; w2=wood.copy(); w2.node_tree.nodes
    add(ob,w2)
if KIND=='crates': # two stacks of little pine crates, wedged where the floor curves up; must match MODES.crates
    pine=[mat('pine'+str(i),c,.62) for i,c in enumerate(('#c48a4c','#b67a3d','#cf9a5c'))]; dark=mat('gap','#4a2a14',.8); nail=mat('nail','#8b8f96',.35,metal=1)
    def crate(cx,cy,sz,turn,seed):
        rn=random.Random(seed); g=[]; q=sz/2; e=.07
        def add_(x,y,z,w,h,d,m,b): g.append((x,y,z,w,h,d,m,b))
        add_(0,0,0,sz-.16,sz-.10,sz-.16,dark,.01)
        for fz in (1,-1):
            for i in range(4): add_(0,-q+sz*(i+.5)/4,fz*(q-.055),sz-.06,sz/4-.035,.06,rn.choice(pine),.018)
            for sx in (1,-1): add_(sx*(q-.10),0,fz*(q-.018),.17,sz-.01,.05,rn.choice(pine),.018)
        for fx in (1,-1):
            for i in range(4): add_(fx*(q-.055),-q+sz*(i+.5)/4,0,.06,sz/4-.035,sz-.14,rn.choice(pine),.018)
        for i in range(4): add_(0,q-.03,-q+sz*(i+.5)/4,sz-.02,.06,sz/4-.03,rn.choice(pine),.018)
        for sx in (1,-1):
            for i in range(4): add_(sx*(q-.10),-q+sz*(i+.5)/4,q+.008,.035,.035,.02,nail,.008)
        c,s_=math.cos(turn),math.sin(turn)
        for x,y,z,w,h,d,m,b in g: box(cx+x*c+z*s_,cy+y,-x*s_+z*c,w,h,d,m,b,(0,0,turn))
    for i,(cx,cy,tn) in enumerate([(-1.95,.68,.05),(-1.95,1.78,-.10),(1.95,.68,-.06),(1.95,1.78,.09)]): crate(cx,cy,1.1,tn,i+3)
# ---- camera: must match CAM in gl.js
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
eye=P(0,10*K,40*K); tgt=P(0,5.5*K,0); co.location=eye; co.rotation_euler=(tgt-eye).to_track_quat('-Z','Y').to_euler()
D=(tgt-eye).length; cam.sensor_fit='HORIZONTAL'; cam.angle=2*math.atan(12*K/D)
cam.dof.use_dof=True; cam.dof.focus_distance=D-1.5*K; cam.dof.aperture_fstop=.0; 
r=sc.render; r.resolution_x=int(2400*S); r.resolution_y=int(1800*S); r.resolution_percentage=100
if HD: r.use_border=r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=.3,.7,0,1
sc.view_settings.view_transform='Khronos PBR Neutral'; sc.view_settings.exposure=.0
r.image_settings.file_format='PNG'
cam.dof.aperture_fstop=(cam.lens/1000)/(2*1.0*K)   # lens radius .62 units
def shoot(name): r.filepath=f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
if 'b' in WHAT: shoot('back')
if 'f' in WHAT:
    back.hide_render=True; front.hide_render=False; r.film_transparent=True
    for ob in marks: ob.hide_render=False
    for ob in sc.objects:
        if ob.type=='MESH' and ob is not front and ob not in marks: ob.visible_camera=False
    cam.dof.use_dof=False; sc.view_settings.view_transform='Standard'; r.image_settings.color_mode='RGBA'; shoot('front')
if 'e' in WHAT:
    for ob in marks: ob.hide_render=True
    front.hide_render=back.hide_render=True; front.hide_render=False; r.film_transparent=False; cam.dof.use_dof=False
    for ob in list(sc.objects): ob.visible_camera=not ob.name.startswith('Area')
    cam.type='PANO'
    try: cam.panorama_type='EQUIRECTANGULAR'
    except Exception: cam.cycles.panorama_type='EQUIRECTANGULAR'
    co.location=P(0,5*K,0); co.rotation_euler=(math.pi/2,0,0); r.use_border=False; r.resolution_x,r.resolution_y=(2048,1024) if HD else (512,256)
    r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_mode='RGB'; r.filepath=f'{OUT}/env.exr'; bpy.ops.render.render(write_still=True)
    im=bpy.data.images.load(f'{OUT}/env.exr'); a=np.array(im.pixels[:]).reshape(r.resolution_y,r.resolution_x,-1)[::-1,:,:3]; print('env max',a.max(),'mean',a.mean())
    from PIL import Image
    Image.fromarray((np.clip(a/16,0,1)**.5*255+.5).astype('uint8')).save(f'{OUT}/env.png')
