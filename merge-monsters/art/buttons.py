# Six takes on the monster-book button: python books.py WHICH OUT.png [size] [samples]
import bpy, math, random, sys, os
from mathutils import Vector, Matrix
WH,OUT=sys.argv[1],os.path.abspath(sys.argv[2]); W=int(sys.argv[3]) if len(sys.argv)>3 else 400; SPP=int(sys.argv[4]) if len(sys.argv)>4 else 20
random.seed(5); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
sc.render.engine='CYCLES'; c=sc.cycles; c.samples=SPP; c.use_denoising=True; c.max_bounces=10; c.transparent_max_bounces=12; c.sample_clamp_indirect=6
sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=W; sc.view_settings.view_transform='Standard'; sc.render.threads_mode='FIXED'; sc.render.threads=int(os.environ.get("TH","2"))
def col(h): f=lambda v:(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4); return (*[f(int(h[i:i+2],16)/255) for i in (1,3,5)],1)
R=bpy.data.objects.new('rig',None); sc.collection.objects.link(R)
def add(o,m=None,p=None):
    if o.name not in sc.collection.objects: sc.collection.objects.link(o)
    o.parent=p or R
    if m: o.data.materials.clear(); o.data.materials.append(m)
    return o
def mat(n,c,r=.35,coat=.3,sss=0,trans=0,bump=0,bs=6,ior=1.45):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; I=b.inputs; I['Base Color'].default_value=col(c); I['Roughness'].default_value=r; I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.05; I['Subsurface Weight'].default_value=sss; I['Subsurface Radius'].default_value=(.8,.8,.8); I['Subsurface Scale'].default_value=.25; I['Transmission Weight'].default_value=trans; I['IOR'].default_value=ior
    if bump:
        nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=bs; nz.inputs['Detail'].default_value=2; tc=nt.nodes.new('ShaderNodeTexCoord'); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.08; nt.links.new(tc.outputs['Object'],nz.inputs['Vector']); nt.links.new(nz.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],I['Normal'])
    return m
goo=lambda n,c: mat(n,c,.16,1,.08 if c in('#ff8f1f','#ff7a1f','#ffd84a') else .7,0,.4,2)  # deep scattering turns orange and yellow brown
def marble():
    m=mat('marble','#111111',.45,.25); nt=m.node_tree; b=nt.nodes['Principled BSDF']; tc=nt.nodes.new('ShaderNodeTexCoord'); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=3.6; n.inputs['Detail'].default_value=2.5; n.inputs['Distortion'].default_value=.9; rp=nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.interpolation='LINEAR'; E=rp.color_ramp.elements; E[0].position=.535; E[0].color=col('#17141c'); E[1].position=.56; E[1].color=col('#fbf6ea'); nt.links.new(tc.outputs['Object'],n.inputs['Vector']); nt.links.new(n.outputs[0],rp.inputs[0]); nt.links.new(rp.outputs[0],b.inputs['Base Color']); return m
def slab(w,h,t,r=.12,bev=.03,x=0,y=0,z=0,m=None,p=None,left=None):
    cu=bpy.data.curves.new('slab','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; bev=min(bev,t*.49); cu.extrude=t/2-bev; cu.bevel_depth=bev; cu.bevel_resolution=4; sp=cu.splines.new('POLY'); pts=[]; w2,h2=w/2-bev,h/2-bev
    for sx,sy,a0 in ((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        q=r if (left is None or sx>0) else left
        for i in range(9): a=math.radians(a0+i*90/8); pts.append((sx*(w2-q)+q*math.cos(a),sy*(h2-q)+q*math.sin(a)))
    sp.points.add(len(pts)-1); [setattr(s,'co',(*q,0,1)) for s,q in zip(sp.points,pts)]; sp.use_cyclic_u=True
    o=bpy.data.objects.new('slab',cu); o.location=(x,y,z); return add(o,m,p)
def ball(x,y,z,r,m,s=(1,1,1),p=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=28,radius=r,location=(x,y,z)); o=bpy.context.object; o.scale=s; [setattr(f,'use_smooth',True) for f in o.data.polygons]; o.parent=p or R; o.data.materials.append(m); return o
def cone(x,y,z,r,h,m,rot,p=None):
    bpy.ops.mesh.primitive_cone_add(vertices=24,radius1=r,radius2=r*.12,depth=h,location=(x,y,z),rotation=rot); o=bpy.context.object; [setattr(f,'use_smooth',True) for f in o.data.polygons]; b=o.modifiers.new('b','BEVEL'); b.width=r*.18; b.segments=3; o.parent=p or R; o.data.materials.append(m); return o
K=0
def blob(els,m,p=None,res=.03,smooth=10,scale=(1,1,1)):  # els: x,y,z,radius
    global K; K+=1; n='meta'+chr(64+K); mb=bpy.data.metaballs.new(n); mb.resolution=mb.render_resolution=res; mb.threshold=.35; G=bpy.data.objects.new(n,mb); sc.collection.objects.link(G)
    for x,y,z,r in els: e=mb.elements.new(); e.co=(x,y,z); e.radius=r*1.55; e.stiffness=2
    bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(G.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(G); [setattr(f,'use_smooth',True) for f in me.polygons]
    o=bpy.data.objects.new(n+'m',me); o.scale=scale; s=o.modifiers.new('s','SMOOTH'); s.factor=.5; s.iterations=smooth; return add(o,m,p)
def line(a,b,r0,r1,n=8,sag=0): return [(*(a[i]+(b[i]-a[i])*t+(sag*math.sin(t*math.pi) if i==2 else 0) for i in range(3)),r0+(r1-r0)*t) for t in [j/n for j in range(n+1)]]
def drip(x,y,z,L,r): return line((x,y,z),(x,y-L*.8,z),r*1.1,r*.62,7)+[(x,y-L,z,r*1.15)]
EW,PU,SP=mat('ew','#fffdf4',.08,1),mat('pu','#140b10',.05,1),mat('sp','#ffffff',.05,1); SP.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,1,1,1); SP.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=1
def eye(x,y,z,r,iris='#ff9d2e',lx=0,ly=0,p=None,lid=None):
    ball(x,y,z,r,EW,p=p); d=Vector((lx,ly,1)).normalized(); e=bpy.data.objects.new('e',None); add(e,p=p); e.location=(x,y,z); e.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    ball(0,0,r*.83,r*.56,mat('ir',iris,.15,1),(1,1,.36),e); ball(0,0,r*.95,r*.33,PU,(1,1,.3),e); ball(r*.17,r*.2,r*1.0,r*.12,SP,(1,1,.4),e)
    if lid:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=28,radius=r*1.09,location=(x,y,z)); o=bpy.context.object; me=o.data; import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,r*.32,0),plane_no=(0,-1,.35),clear_outer=True); bm.to_mesh(me); bm.free(); s=o.modifiers.new('s','SOLIDIFY'); s.thickness=r*.12; [setattr(f,'use_smooth',True) for f in me.polygons]; o.parent=p or R; me.materials.append(lid)
def text(s,size,x,y,z,m,p=None,rot=0,depth=.006):
    cu=bpy.data.curves.new('t','FONT'); cu.body=s; cu.size=size; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=depth; cu.bevel_depth=0
    if os.path.exists(F): cu.font=bpy.data.fonts.load(F)
    o=bpy.data.objects.new('t',cu); o.location=(x,y,z); o.rotation_euler=(0,0,rot); return add(o,m,p)
F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'titan.ttf')
def turn(x,y,z): R.rotation_euler=(Matrix.Rotation(math.radians(z),3,'Z')@Matrix.Rotation(math.radians(x),3,'X')@Matrix.Rotation(math.radians(y),3,'Y')).to_euler()
PAPER=mat('paper','#fff3d6',.8,0); 
def pagestack(w,h,t,z,x=.02):
    n=9
    for i in range(n): slab(w-random.uniform(0,.03),h-random.uniform(0,.03),t/n*.93,.05,.008,x,0,z-t/2+t*(i+.5)/n,PAPER)
def book(cov,spine,open_=0,w=2.1,h=2.7,t=.55,ct=.09,sw=.34):
    """back cover, pages, spine, and a front cover hinged on the left; returns the hinge (front cover's own space, x from 0 to w)"""
    slab(w,h,ct,.2,.035,0,0,-t/2-ct/2,cov,left=.05); pagestack(w-.16,h-.18,t,0)
    H=bpy.data.objects.new('hinge',None); add(H); H.location=(-w/2,0,t/2+ct/2); H.rotation_euler=(0,-math.radians(open_),0)
    slab(w,h,ct,.2,.035,w/2,0,0,cov,H,left=.05); slab(sw,h+.012,ct+.02,.05,.03,sw/2-.01,0,0,spine,H)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=t/2+ct,depth=h-.0,location=(-w/2,0,0),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.scale=(.45,1,1); [setattr(f,'use_smooth',len(f.vertices)==4) for f in o.data.polygons]; o.parent=R; o.data.materials.append(spine); return H
G1='#74da2e'
LV=(7,-18,2)  # nearly level: just enough turn to see the pages
def brass(): br=mat('brass','#ffc24a',.22,.6); br.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.85; return br
def label(H,cx,y=-1.0,s='WEIRDOS'): slab(1.35,.38,.05,.06,.015,cx,y,.07,mat('lab','#fff3d6',.6,0),H); text(s,.275,cx,y,.1,mat('ink','#3a1830',.5),H)
def shine(H,cx,cy,q=.56,z=.56):
    hl=mat('hl','#ffffff',.1,1); I=hl.node_tree.nodes['Principled BSDF'].inputs; I['Emission Color'].default_value=(1,1,1,1); I['Emission Strength'].default_value=.6
    blob([(cx+q*math.cos(math.radians(a)),cy+q*math.sin(math.radians(a)),z,.035+.025*math.sin((a-112)/50*3.14)) for a in range(112,163,4)]+[(cx+q*math.cos(math.radians(178)),cy+q*math.sin(math.radians(178)),z,.045)],hl,H,res=.015,smooth=3)
def ring(H,cx,cy,br):
    bpy.ops.mesh.primitive_torus_add(major_radius=.78,minor_radius=.1,major_segments=72,location=(cx,cy,.12)); o=bpy.context.object; [setattr(f,'use_smooth',True) for f in o.data.polygons]; o.parent=H; o.data.materials.append(br)
    for a in range(6): ball(cx+.93*math.cos(a*1.047+.5),cy+.93*math.sin(a*1.047+.5),.05,.055,br,(1,1,.7),H)
def zizi(H,cx,cy): blob([(cx,cy-.08,.2,.62),(cx-.24,cy-.2,.16,.45),(cx+.24,cy-.2,.16,.45),(cx,cy+.42,.17,.2),(cx+.04,cy+.58,.16,.1)],goo('pk','#ff4f7d'),H,scale=(1,1,.8)); eye(cx,cy,.42,.34,'#3aa0ff',.05,-.08,H)
def topgoo(H,g,w=2.1,D=((.42,.62),(.8,.3),(1.12,.16),(1.48,.22),(1.8,.7))):
    e=[(.16+i*.0745,1.27+.05*math.sin(i*.9),.05,.16+.045*math.sin(i*1.35+.6)) for i in range(26)]
    for x,L in D: e+=drip(x,1.2,.1,L,.1)
    blob(e,g,H)
def jaws(H,w=2.1):
    TE=mat('te','#fffbe8',.15,1); slab(1.95,2.5,.05,.12,.02,w/2,0,-.07,mat('gum','#a5123f',.25,1,.4),H); slab(1.9,2.45,.05,.12,.02,.0,0,.3,mat('gum2','#7d0b30',.25,1,.4))
    for i in range(6): cone(w-.1,-1.0+i*.4,-.19,.13,.32,TE,(math.pi,0,0),H)
    for i in range(5): cone(w/2-.12,-.8+i*.4,.43,.12,.28,TE,(0,0,0))
    T=[]
    for i in range(12): t=i/11; x=.75+.78*math.sin(min(1,t*1.5)*1.57); y=-.42-.95*max(0,t-.3)**1.35; q=.21-.03*t; T+=[(x+d*q*.75,y+(d*q*.9 if t<.45 else 0),.4-.12*t,q) for d in (-1,1)]
    blob(T,goo('tongue','#ff5f8f'),scale=(1,1,.8))
TEAL=lambda: mat('teal','#0f8f8c',.42,.5,0,0,.15,30)
RED=lambda: mat('sp1','#e8335f',.4,.6)
if WH=='living':
    H=book(marble(),mat('sp1','#e8335f',.4,.6),17); turn(5,-15,2.5); w,h=2.1,2.7; TE=mat('te','#fffbe8',.15,1); lidm=goo('lid','#8b4be8')
    slab(1.95,2.5,.05,.12,.02,w/2,0,-.07,mat('gum','#a5123f',.25,1,.4),H); slab(1.9,2.45,.05,.12,.02,.0,0,.3,mat('gum2','#7d0b30',.25,1,.4))
    for i in range(6): y=-1.0+i*.4; cone(w-.1,y,-.19,.13,.32,TE,(math.pi,0,0),H); 
    for i in range(5): y=-.8+i*.4; cone(w/2-.12,y,.43,.12,.28,TE,(0,0,0))
    T=[]
    for i in range(12):
        t=i/11; x=.75+.78*math.sin(min(1,t*1.5)*1.57); y=-.42-.95*max(0,t-.3)**1.35; q=.21-.03*t
        T+=[(x+d*q*.75*(1 if t<.45 else 1),y+(d*q*.9 if t<.45 else 0),.4-.12*t,q) for d in (-1,1)]
    blob(T,goo('tongue','#ff5f8f'),scale=(1,1,.8))
    eye(w/2+.14,.2,.16,.6,'#ff9d2e',.3,-.1,H,lidm); blob([(w/2+.14+.62*math.cos(a/30*6.283),.2+.62*math.sin(a/30*6.283),.05,.17) for a in range(30)],lidm,H)
    blob([(.16+i*.0745,1.27+.05*math.sin(i*.9),.05,.16+.045*math.sin(i*1.35+.6)) for i in range(26)]+drip(.42,1.22,.1,.62,.1)+drip(.8,1.2,.1,.3,.1)+drip(1.12,1.2,.1,.16,.1)+drip(w-.62,1.22,.1,.22,.1)+drip(w-.3,1.22,.1,.7,.1),goo('g',G1),H)
elif WH in('livlabel','livspine'):
    B=WH=='livspine'; H=book(marble(),RED(),17,sw=.56 if B else .34); turn(5,-15,2.5); jaws(H); lidm=goo('lid','#8b4be8'); cx=1.36 if B else 1.2; cy=.16 if B else .27; q=.56 if B else .54
    eye(cx,cy,.16,q,'#ff9d2e',.3,-.1,H,lidm); blob([(cx+(q+.02)*math.cos(a/30*6.283),cy+(q+.02)*math.sin(a/30*6.283),.05,.16) for a in range(30)],lidm,H)
    topgoo(H,goo('g',G1),D=((.74,.5),(1.05,.16),(1.4,.2),(1.8,.55)) if B else ((.42,.62),(.8,.2),(1.12,.12),(1.48,.18),(1.8,.55)))
    if B: text('WEIRDOS',.44,.27,-.12,.065,mat('ink','#fff6df',.4,.4),H,-math.pi/2,.012)
    else: slab(1.56,.46,.05,.07,.015,1.2,-.98,.07,mat('lab','#fff3d6',.6,0),H); text('WEIRDOS',.335,1.2,-.98,.1,mat('ink','#3a1830',.5),H)
elif WH=='cyclops':  # orange gummy cover, one huge eye, three horns
    B=goo('gb','#ff8f1f'); H=book(B,goo('gs','#ff7a1f'),12); turn(5,-16,2); cx=1.14; TE=mat('te','#fffbe8',.15,1); lid=goo('lid','#e0560f'); eye(cx,.38,.12,.66,'#39c46a',.1,-.12,H,lid)
    blob(line((cx-.55,-.62,.08),(cx,-.8,.08),.08,.13,6)+line((cx,-.8,.08),(cx+.55,-.62,.08),.13,.08,6),mat('mo','#5a1206',.3,.6),H); [cone(cx+x,-.66-.1*(x>-.3 and x<.3),.18,.08,.17,TE,(math.pi/2,0,0),H) for x in (-.3,0,.3)]
    for i,x in enumerate((.5,1.14,1.76)): blob(line((x,1.25,0),(x+(x-1.14)*.25,1.62+.12*(i==1),.02),.17,.08,6),goo('h%d'%i,'#ffd23f'),H)
    slab(1.95,2.5,.05,.12,.02,1.05,0,-.07,mat('gum','#7d1b05',.25,1,.4),H); [cone(1.99,-1.0+i*.4,-.14,.12,.24,TE,(math.pi,0,0),H) for i in range(6)]
elif WH=='manyeyes':
    H=book(marble(),mat('sp1','#6a2fd0',.4,.6),0); turn(*LV); g=goo('g','#9b59f5')
    E=((1.2,.35,.5,'#ff9d2e'),(.72,.98,.24,'#3aa0ff'),(1.72,.95,.29,'#39c46a'),(.68,-.3,.27,'#e8335f'),(1.76,-.32,.25,'#3aa0ff'),(1.2,-.62,.33,'#8d4df0'),(.62,-.92,.17,'#39c46a'),(1.8,-.95,.19,'#ff9d2e'))
    for k,(x,y,r,c) in enumerate(E): blob([(x+r*1.02*math.cos(a/18*6.283),y+r*1.02*math.sin(a/18*6.283),.05,r*.33+.02) for a in range(18)],g,H,res=.025,smooth=5); eye(x,y,.1,r,c,.22*math.sin(k*2.3),.2*math.cos(k*1.7),H)
elif WH=='flask':
    H=book(mat('navy','#2b4fc0',.42,.5,0,0,.15,30),mat('sp1','#1b2f7d',.4,.5),0); turn(*LV); cx=1.18; gl=mat('glass','#eaf6ff',.05,1); g=goo('g',G1)
    blob(line((cx-.52,-.42,.1),(cx+.52,-.42,.1),.3,.3,8)+line((cx-.34,-.1,.1),(cx+.34,-.1,.1),.3,.3,6)+line((cx-.12,.2,.1),(cx+.12,.2,.1),.25,.25,3)+[(cx,.5,.1,.17)],g,H,scale=(1,1,.9)); eye(cx-.2,-.12,.36,.27,'#ff9d2e',.08,-.08,H); eye(cx+.27,-.02,.34,.2,'#e8335f',-.02,-.08,H)
    P=[(cx-.25,1.02),(cx-.25,.52),(cx-.93,-.6),(cx-.78,-.8),(cx+.78,-.8),(cx+.93,-.6),(cx+.25,.52),(cx+.25,1.02)]; pts=[]
    for a,b in zip(P,P[1:]): pts+=line((*a,.14),(*b,.14),.06,.06,44)
    blob(pts,gl,H,res=.022,smooth=4); blob(line((cx-.36,1.04,.14),(cx+.36,1.04,.14),.085,.085,10),gl,H,res=.022,smooth=4); [ball(x,y,.14,r,g,(1,1,.8),H) for x,y,r in ((cx-.05,.72,.075),(cx+.08,.9,.05),(cx+.05,1.24,.09),(cx+.3,1.2,.055))]
    label(H,cx,-1.08)
elif WH=='jarbook':  # the game itself on the cover: a little jar full of weirdos
    H=book(RED(),mat('sp1','#a5163c',.4,.6),0); turn(*LV); cx=1.18; slab(1.36,1.62,.05,.3,.02,cx,.0,.06,mat('in','#ffe9b8',.6,.2),H)
    def mini(x,y,r,c,ic,n=1):
        blob([(x,y,.17,r),(x-r*.3,y-r*.15,.15,r*.75),(x+r*.3,y-r*.15,.15,r*.75)],goo('m'+c,c),H,res=.025,smooth=6)
        if n==1: eye(x,y+.02,.17+r*.75,r*.52,ic,.05,-.06,H)
        else: eye(x-r*.34,y+.06,.17+r*.72,r*.38,ic,.08,-.06,H); eye(x+r*.36,y+.08,.17+r*.72,r*.32,ic,-.04,-.06,H)
    mini(cx-.3,-.42,.34,'#8d4df0','#ff9d2e',2); mini(cx+.33,-.46,.3,'#ffd84a','#8d4df0',1); mini(cx+.12,.1,.27,G1,'#e8335f',2); mini(cx-.36,.14,.2,'#ff4f7d','#3aa0ff',1); mini(cx+.46,.12,.15,'#35cfe0','#ff9d2e',1)
    gl=mat('glass','#e3f4ff',.05,1); P=[(cx-.5,.78),(cx-.7,.6),(cx-.7,-.66),(cx-.56,-.82),(cx+.56,-.82),(cx+.7,-.66),(cx+.7,.6),(cx+.5,.78)]; pts=[]
    for a,b in zip(P,P[1:]): pts+=line((*a,.14),(*b,.14),.065,.065,16)
    blob(pts,gl,H,res=.022,smooth=4); blob(line((cx-.6,.84,.15),(cx+.6,.84,.15),.1,.1,16),gl,H,res=.022,smooth=4); label(H,cx,-1.1)
elif WH=='spiral':
    H=book(mat('yl','#ffc42e',.4,.5),mat('sp1','#ffb01a',.4,.5),0,sw=.3); turn(*LV); g=goo('g','#2fd3d8'); st=mat('steel','#e8edf3',.2,.5); st.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.9
    for i in range(9): bpy.ops.mesh.primitive_torus_add(major_radius=.27,minor_radius=.045,major_segments=40,location=(0,-1.12+i*.28,-.12),rotation=(math.pi/2,0,0)); o=bpy.context.object; [setattr(f,'use_smooth',True) for f in o.data.polygons]; o.parent=H; o.data.materials.append(st)
    cx=1.22; blob([(cx,.12,.12,.72),(cx-.34,-.1,.1,.5),(cx+.34,-.1,.1,.5),(cx-.42,.62,.1,.2),(cx+.42,.62,.1,.2)]+drip(cx-.42,-.4,.1,.38,.1)+drip(cx+.05,-.5,.1,.52,.12)+drip(cx+.46,-.4,.1,.26,.1),g,H,scale=(1,1,.8)); eye(cx-.28,.3,.42,.3,'#e8335f',.12,-.08,H); eye(cx+.3,.34,.42,.24,'#e8335f',.02,-.1,H)
    blob(line((cx-.34,-.14,.6),(cx,-.28,.62),.06,.1,6)+line((cx,-.28,.62),(cx+.34,-.14,.6),.1,.06,6),mat('mo','#0c4450',.3,.5),H,res=.02,smooth=3); cone(cx-.12,-.2,.7,.05,.12,EW,(math.pi/2,0,0),H)
elif WH=='candy':  # number 1 with other sweets: pink goo, teal eyelid, name on the binding
    H=book(marble(),mat('sp1','#14a79b',.4,.6),17,sw=.56); turn(5,-15,2.5); jaws(H); lidm=goo('lid','#ffd84a'); cx,cy,q=1.36,.16,.56
    eye(cx,cy,.16,q,'#18b7c9',.3,-.1,H,lidm); blob([(cx+(q+.02)*math.cos(a/30*6.283),cy+(q+.02)*math.sin(a/30*6.283),.05,.16) for a in range(30)],lidm,H)
    topgoo(H,goo('g','#ff5fae'),D=((.74,.5),(1.05,.16),(1.4,.2),(1.8,.55))); text('WEIRDOS',.44,.27,-.12,.065,mat('ink','#fff6df',.4,.4),H,-math.pi/2,.012)
elif WH=='peek':  # somebody is hiding behind the notebook
    H=book(marble(),RED(),0); turn(6,-14,2); g=goo('g',G1); blob([(.0,1.4,-.35,.62),(-.4,1.3,-.35,.55),(.42,1.3,-.35,.55)],g,scale=(1,1,.8)); eye(-.36,1.62,.3,.36,'#ff9d2e',.08,-.2); eye(.4,1.66,.28,.3,'#ff9d2e',-.02,-.2)
    for sx in (-.72,.76):
        e=[]
        for k in (-1,0,1): e+=line((sx+k*.17,1.42,.3),(sx+k*.19,1.02+.05*abs(k),.42),.11,.12,5)
        blob(e+[(sx,1.48,.2,.2)],g)
    eye(1.2,-.35,.05,.3,'#3aa0ff',0,.1,H,goo('ld','#ff5fae')); blob([(1.2+.32*math.cos(a/20*6.283),-.35+.32*math.sin(a/20*6.283),.05,.11) for a in range(20)],goo('ld2','#ff5fae'),H); label(H,1.2,-1.0)
elif WH=='locked':
    H=book(mat('br','#8a4a2a',.5,.4,0,0,.3,14),mat('sp1','#5f2f18',.5,.4),0); turn(*LV); br=brass(); cx=1.12; lidm=goo('lid','#1fb6a8'); eye(cx,.42,.12,.52,'#ffd23f',.12,-.1,H,lidm); blob([(cx+.54*math.cos(a/30*6.283),.42+.54*math.sin(a/30*6.283),.05,.16) for a in range(30)],lidm,H)
    slab(2.2,.36,.08,.05,.02,1.1,-.62,.07,mat('st','#3a1c10',.5,.4),H); [ball(x,-.62,.12,.055,br,(1,1,.7),H) for x in (.4,1.85)]
    slab(.62,.56,.24,.12,.06,cx,-.72,.2,br,H); bpy.ops.mesh.primitive_torus_add(major_radius=.2,minor_radius=.055,major_segments=40,location=(cx,-.42,.2)); o=bpy.context.object; [setattr(f,'use_smooth',True) for f in o.data.polygons]; o.parent=H; o.data.materials.append(mat('stl','#e8edf3',.2,.6)); ball(cx,-.68,.32,.075,PU,(1,1,.25),H); slab(.06,.2,.03,.02,.008,cx,-.78,.325,PU,H)
    for x,y in ((.5,1.16),(1.9,1.16),(1.9,-1.16),(.5,-1.16)): slab(.3,.3,.06,.08,.02,x,y,.06,br,H)
    topgoo(H,goo('g','#1fb6a8'),D=((.75,.16),(1.12,.12),(1.5,.3)))
elif WH=='snork':  # the frog is the book
    B=goo('gb','#5fd23a'); H=book(B,goo('gs','#2f9a22'),10); turn(5,-15,2); cx=1.14
    for x,r in ((.62,.4),(1.68,.36)): blob([(x,1.22,.02,r*1.05)],goo('l'+str(x),'#5fd23a'),H); eye(x,1.28,.24,r*.86,'#8d4df0',.1 if x<1 else -.05,-.1,H)
    mo=mat('mo','#14480f',.3,.6); blob([(cx-.68+i*.068,.12-.34*math.sin(i/20*3.14),.06,.06+.05*math.sin(i/20*3.14)) for i in range(21)],mo,H,res=.025,smooth=4); [ball(x,.36,.05,.045,mo,(1,1,.4),H) for x in (cx-.1,cx+.12)]; [ball(x,-.1+.1,.04,.13,goo('ck'+str(x),'#ff8fc0'),(1,1,.35),H) for x in (.4,1.9)]
    label(H,cx,-.86); T=[]
    for i in range(10): t=i/9; T+=[(cx+.2+d*.09,-.2-.42*t,.14-.02*t,.14) for d in (-1,1)]
    blob(T,goo('tongue','#ff4f7d'),H)
elif WH=='gummy':
    B=goo('gb','#8d4df0'); H=book(B,goo('gs','#6a2fd0'),14); turn(12,-27,6); w=2.1; TE=mat('te','#fffbe8',.15,1)
    slab(1.95,2.5,.05,.12,.02,w/2,0,-.07,mat('gum','#4b1392',.25,1,.4),H)
    for i in range(6): cone(w-.09,-1.0+i*.4,-.14,.12,.24,TE,(math.pi,0,0),H)
    eye(w/2-.32,.52,.14,.42,'#38c6e8',.16,-.1,H); eye(w/2+.46,.6,.12,.33,'#38c6e8',.1,-.14,H)
    mm=mat('mouth','#35084f',.3,.6); blob(line((w/2-.45,-.32,.06),(w/2+.05,-.52,.06),.1,.15,6)+line((w/2+.05,-.52,.06),(w/2+.58,-.28,.06),.15,.1,6),mm,H); cone(w/2-.14,-.36,.16,.09,.2,TE,(math.pi/2,0,0),H); cone(w/2+.32,-.32,.16,.09,.2,TE,(math.pi/2,0,0),H)
    for x,s in ((w/2-.62,1),(w/2+.66,-1)): blob(line((x,1.25,0),(x-s*.16,1.72,.02),.2,.09,6),goo('horn'+str(s),'#ff6cb4'),H)
    for x,y,r in ((.55,-.95,.1),(1.72,-.85,.13),(1.5,-1.12,.07),(1.85,.02,.08),(.5,.0,.07)): ball(x,y,.05,r,goo('sp'+str(x),'#c79bff'),(1,1,.35),H)
elif WH=='specimen':
    H=book(mat('teal','#0f8f8c',.42,.5,0,0,.15,30),mat('sp1','#0a6465',.4,.5),0); turn(15,-25,6); w=2.1; br=mat('brass','#ffc24a',.22,.6); br.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.85
    slab(1.42,1.42,.04,.7,.015,w/2+.12,.2,.06,mat('dark','#0d3a44',.6,0),H)
    P=goo('pk','#ff4f7d'); blob([(w/2+.12,.12,.2,.62),(w/2-.12,.0,.16,.45),(w/2+.36,.0,.16,.45),(w/2+.12,.62,.17,.2),(w/2+.16,.78,.16,.1)],P,H,scale=(1,1,.8)); eye(w/2+.12,.2,.42,.34,'#3aa0ff',.05,-.08,H)
    bpy.ops.mesh.primitive_torus_add(major_radius=.78,minor_radius=.1,major_segments=72,location=(w/2+.12,.2,.12)); o=bpy.context.object; [setattr(f,'use_smooth',True) for f in o.data.polygons]; o.parent=H; o.data.materials.append(br)
    ball(w/2+.12,.2,.1,.77,mat('glass','#ffffff',0,0,0,1,ior=1.12),(1,1,.92),H); hl=mat('hl','#ffffff',.1,1); hl.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(1,1,1,1); hl.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.6; blob([(w/2+.12+.56*math.cos(math.radians(a)),.2+.56*math.sin(math.radians(a)),.56,.035+.025*math.sin((a-112)/50*3.14)) for a in range(112,163,4)]+[(w/2+.12+.56*math.cos(math.radians(178)),.2+.56*math.sin(math.radians(178)),.56,.045)],hl,H,res=.015,smooth=3)
    for a in range(6): ball(w/2+.12+.93*math.cos(a*1.047+.5),.2+.93*math.sin(a*1.047+.5),.05,.055,br,(1,1,.7),H)
    slab(1.25,.34,.05,.06,.015,w/2+.12,-1.0,.06,mat('lab','#fff3d6',.6,0),H); text('WEIRDOS',.25,w/2+.12,-1.0,.09,mat('ink','#3a1830',.5),H)
elif WH=='window':  # speckled, goo from the pages, the pink monster in the window, the label
    H=book(marble(),RED(),0); turn(*LV); cx=1.18; dk=slab(1.42,1.42,.04,.7,.015,cx,.12,.06,mat('dark','#0d3a44',.6,0),H); zizi(H,cx,.12); ring(H,cx,.12,brass()); shine(H,cx,.12); topgoo(H,goo('g',G1),D=((.3,.95),(.62,.2),(1.5,.14),(1.84,.8))); label(H,cx,-1.02)
elif WH=='leak':  # the window is full of goo and it is getting out
    H=book(marble(),mat('sp1','#1d1a22',.5,.3),0); turn(*LV); cx,cy=1.18,.24; g=goo('g',G1); slab(1.42,1.42,.04,.7,.015,cx,cy,.06,mat('dark','#17401a',.6,0),H)
    blob([(cx,cy-.05,.2,.66),(cx-.26,cy-.14,.17,.46),(cx+.26,cy-.14,.17,.46),(cx-.3,cy+.3,.14,.24),(cx+.05,cy+.42,.14,.26)],g,H,scale=(1,1,.8)); eye(cx,cy+.02,.42,.38,'#3aa0ff',.05,-.08,H); ring(H,cx,cy,brass()); shine(H,cx,cy,.6,.52)
    blob([(cx-.5+i*.1,cy-.66-.1*math.sin(i/10*3.14),.2,.15+.03*math.sin(i*1.7)) for i in range(11)]+drip(cx-.42,cy-.68,.14,.3,.11)+drip(cx-.1,cy-.8,.16,.14,.1)+drip(cx+.42,cy-.68,.14,.36,.1),g,H); label(H,cx+.13,-1.06)
elif WH=='gooeye':  # the goo itself has the eye
    H=book(marble(),RED(),0); turn(*LV); cx=1.16; g=goo('g',G1); topgoo(H,g,D=((.3,.7),(1.86,.98),(1.6,.3)))
    blob([(cx,1.05,.1,.5),(cx-.3,.95,.08,.4),(cx+.3,.95,.08,.4),(cx,.42,.14,.66),(cx-.32,.3,.1,.42),(cx+.32,.3,.1,.42),(cx,.0,.1,.45)]+drip(cx-.42,.1,.1,.62,.11)+drip(cx+.1,-.1,.1,.4,.12)+drip(cx+.46,.1,.1,.34,.1),g,H,scale=(1,1,.8)); eye(cx,.34,.36,.5,'#3aa0ff',.12,-.1,H); label(H,cx,-1.02)
elif WH in('red','redjaw'):  # the goo itself has the eye
    J=WH=='redjaw'; H=book(marble(),RED(),15 if J else 9); turn(5,-17,2.5)
    if J:
        TE=mat('te','#fffbe8',.15,1); slab(1.95,2.5,.05,.12,.02,1.05,0,-.07,mat('gum','#a5123f',.25,1,.4),H); slab(1.9,2.45,.05,.12,.02,.0,0,.3,mat('gum2','#7d0b30',.25,1,.4))
        for i in range(6): cone(2.0,-1.0+i*.4,-.19,.13,.32,TE,(math.pi,0,0),H)
        for i in range(5): cone(.93,-.8+i*.4,.43,.12,.28,TE,(0,0,0))
    zz=.42 if J else .34; RS=goo('rs','#ff1a35'); e=[]
    for i in range(9): y=.22-i*.075; o=.1*math.sin(i/8*3.14); e+=[(.86,y,zz-.04,.15),(1.0,y-.03,zz,.17),(1.12+o,y-.07,zz-.03,.16)]
    for x,y,L,q in ((1.02,-.36,.42,.1),(1.2,-.32,.82,.12),(1.38,-.16,.5,.1)): e+=[(p[0],p[1],p[2]-.03,p[3]) for p in drip(x,y,zz,L,q)]+[(x,y+.12,zz-.02,q*1.4)]
    blob(e,RS); ball(1.4,-.98,zz-.05,.055,RS,(1,1.2,.8)); cx=1.16; g=goo('g',G1); topgoo(H,g,D=((.3,.7),(1.86,.98),(1.6,.3)))
    blob([(cx,1.05,.1,.5),(cx-.3,.95,.08,.4),(cx+.3,.95,.08,.4),(cx,.42,.14,.66),(cx-.32,.3,.1,.42),(cx+.32,.3,.1,.42),(cx,.0,.1,.45)]+drip(cx-.42,.1,.1,.62,.11)+drip(cx+.1,-.1,.1,.4,.12)+drip(cx+.46,.1,.1,.34,.1),g,H,scale=(1,1,.8)); eye(cx,.34,.36,.5,'#3aa0ff',.12,-.1,H); label(H,cx,-1.02)
elif WH=='hungry':  # the teal specimen book, alive
    H=book(TEAL(),mat('sp1','#0a6465',.4,.5),17); turn(5,-15,2.5); jaws(H); cx=1.15; slab(1.42,1.42,.04,.7,.015,cx,.12,.06,mat('dark','#0d3a44',.6,0),H); zizi(H,cx,.12); ring(H,cx,.12,brass()); shine(H,cx+.17,.12,.52,.5); topgoo(H,goo('g',G1),D=((.32,.8),(.7,.16),(1.5,.2),(1.82,.55))); label(H,cx,-1.04)
elif WH=='popgoo':  # the pop-up book, but it is the speckled notebook and the monster is the goo
    turn(-48,0,0); cv=marble(); w,h=1.75,2.3
    for s in (-1,1):
        e=bpy.data.objects.new('w',None); add(e); e.rotation_euler=(0,-s*math.radians(10),0); slab(w,h,.13,.14,.035,s*w/2,0,-.23,cv,e)
        for i in range(7): slab(w-.14-i*.012,h-.18,.036,.05,.008,s*(w/2-.05-i*.006),0,-.15+i*.04,PAPER,e)
        ik=mat('ink','#7a90c9',.7,0); [slab(.5,.05,.01,.02,.003,s*1.28,.72-i*.2,.12,ik,e) for i in range(3)]
    g=goo('g',G1); pud=[(1.0*math.cos(a/14*6.283),.78*math.sin(a/14*6.283)-.1,.13,.24+.08*math.sin(a*2.1)) for a in range(14)]
    blob([(0,0,.35,.8),(0,0,.95,.74),(0,-.02,1.35,.58),(-.8,.0,.95,.17),(-1.02,.0,1.22,.17),(.8,0,.95,.17),(1.04,0,1.2,.17),(.0,0,1.95,.12),(.05,0,2.12,.13)]+pud+line((-.95,-.7,.12),(-1.0,-1.3,.1),.2,.15,7)+line((.45,-.75,.12),(.5,-1.35,.05),.22,.16,7)+[(-1.0,-1.32,-.02,.17),(-1.0,-1.34,-.28,.15),(-1.0,-1.35,-.5,.17),(.5,-1.36,-.05,.18),(.5,-1.38,-.3,.17)],g)
    q=bpy.data.objects.new('face',None); add(q); q.rotation_euler=(math.radians(72),0,0); q.location=(0,-.05,1.1)
    eye(-.36,.22,.5,.27,'#ff9d2e',.08,-.02,q); eye(.04,.52,.46,.33,'#3aa0ff',.02,-.06,q); eye(.42,.2,.5,.22,'#e8335f',-.08,0,q); blob(line((-.3,-.3,.74),(0,-.42,.78),.07,.1,6)+line((0,-.42,.78),(.3,-.3,.74),.1,.07,6),mat('mo','#174a10',.3,.5),q,res=.02,smooth=3); cone(-.1,-.34,.88,.05,.12,EW,(math.pi/2,0,0),q); cone(.12,-.34,.88,.05,.12,EW,(math.pi/2,0,0),q)
elif WH=='slimed':
    H=book(marble(),mat('sp1','#1d1a22',.5,.3),0); turn(13,-24,-6); w=2.1; g=goo('g',G1)
    for i,(cc) in enumerate(('#ff5f8f','#ffb52e','#38c6e8','#8d4df0')): slab(.36,.3,.03,.05,.01,1.16,.95-i*.42,.18-i*.1,mat('tab%d'%i,cc,.5,.2))
    slab(1.3,.82,.04,.1,.012,w/2+.13,-.62,.06,mat('lab','#fffaf0',.6,0),H); slab(1.18,.7,.045,.07,.012,w/2+.13,-.62,.062,mat('lb2','#e8335f',.6,0),H); slab(1.12,.64,.05,.06,.012,w/2+.13,-.62,.064,mat('lb3','#fffaf0',.6,0),H); text('WEIRDO\nMANUAL',.27,w/2+.13,-.6,.095,mat('ink','#241420',.5),H)
    cx,cy=w/2+.12,.5; els=[(cx,cy,.06,.34),(cx-.12,cy-.1,.06,.26),(cx+.14,cy-.1,.06,.26)]
    for a,L in ((150,.62),(112,.8),(82,.86),(52,.78),(8,.58)): a=math.radians(a); els+=line((cx+.2*math.cos(a),cy+.2*math.sin(a),.06),(cx+L*math.cos(a),cy+L*math.sin(a),.06),.13,.1,6)+[(cx+L*math.cos(a),cy+L*math.sin(a),.07,.17)]
    blob(els+drip(cx-.16,cy-.2,.06,.42,.07),g,H,scale=(1,1,1)); [ball(x,y,.05,r,g,(1,1,.5),H) for x,y,r in ((.62,-.1,.06),(1.85,.2,.08),(.72,1.12,.05),(1.92,-1.15,.09))]
elif WH=='clipboard':
    turn(16,-18,-7); wd=mat('wood','#c9803f',.5,.4,0,0,.2,9); slab(2.1,2.75,.14,.16,.05,0,0,-.1,wd); [slab(1.8,2.3,.012,.03,.004,random.uniform(-.02,.02),-.12+random.uniform(-.02,.02),.0+i*.016,PAPER) for i in range(4)]
    st=mat('steel','#dfe6ee',.2,.5); st.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.9; slab(1.05,.36,.18,.1,.05,0,1.2,.1,st); slab(.5,.34,.14,.1,.05,0,1.42,.06,st); ball(0,1.45,.14,.07,PU,(1,1,.3))
    g=goo('g',G1); blob([(0,-.2,.1,.55),(-.24,-.36,.09,.42),(.24,-.36,.09,.42),(-.27,.24,.13,.23),(.27,.24,.13,.23)],g,scale=(1,1,.75)); eye(-.27,.3,.24,.23,'#8d4df0',.1,-.1); eye(.27,.3,.24,.23,'#8d4df0',-.05,-.1)
    blob(line((-.3,-.22,.62),(0,-.36,.64),.05,.07,6)+line((0,-.36,.64),(.3,-.22,.62),.07,.05,6),mat('mo','#1f5a12',.3,.5),scale=(1,1,1),res=.015,smooth=3)
    ink=mat('ink','#3a56c8',.6,0)
    for y,a,b in ((.72,-.72,.1),(-1.0,-.72,.72),(-1.18,-.72,.3)): slab(b-a,.045,.01,.02,.003,(a+b)/2,y,.066,ink)
    pc=bpy.data.objects.new('pencil',None); add(pc); pc.location=(.86,-.35,.2); pc.rotation_euler=(0,0,math.radians(-14)); yl=mat('yl','#ffbe2e',.35,.6)
    for y,L,rr,m in ((0,1.35,.085,yl),(.74,.12,.09,st),(.87,.16,.088,mat('er','#ff6c94',.5,.2))): bpy.ops.mesh.primitive_cylinder_add(vertices=6 if m==yl else 32,radius=rr,depth=L,location=(0,y,0),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.parent=pc; o.data.materials.append(m)
    cone(0,-.79,0,.083,.24,mat('tipw','#f3cf9b',.6,0),(math.pi/2,0,0),pc); cone(0,-.88,0,.03,.07,mat('lead','#2a2030',.4),(math.pi/2,0,0),pc)
elif WH=='popup':
    turn(-48,0,-4); cv=mat('red','#e8335f',.4,.6); w,h=1.75,2.3
    for s in (-1,1):
        e=bpy.data.objects.new('w',None); add(e); e.rotation_euler=(0,-s*math.radians(10),0); slab(w,h,.1,.14,.035,s*w/2,0,-.22,cv,e)
        for i in range(7): slab(w-.14-i*.012,h-.18,.036,.05,.008,s*(w/2-.05-i*.006),0,-.15+i*.04,PAPER,e)
        ik=mat('ink','#b79a7a',.7,0); [slab(.5,.05,.01,.02,.003,s*1.28,.72-i*.2,.12,ik,e) for i in range(4)]
    g=goo('g','#2fd3d8'); puddle=[(.8*math.cos(a/12*6.283),.62*math.sin(a/12*6.283),.12,.24+.06*math.sin(a*2.1)) for a in range(12)]
    blob([(0,0,.35,.75),(0,0,.95,.72),(0,-.02,1.35,.55),(-.75,.0,.95,.17),(-.98,.0,1.2,.15),(.75,0,.95,.17),(1.0,0,1.18,.15)]+puddle,g)
    blob(line((-.36,0,1.75),(-.5,0,2.2),.17,.07,6),goo('h1','#ff6cb4')); blob(line((.36,0,1.75),(.5,0,2.2),.17,.07,6),goo('h2','#ff6cb4'))
    q=bpy.data.objects.new('face',None); add(q); q.rotation_euler=(math.radians(72),0,0); q.location=(0,-.05,1.1)
    eye(-.26,.28,.56,.3,'#ff9d2e',.08,.02,q); eye(.32,.3,.55,.25,'#ff9d2e',-.05,.02,q); blob(line((-.3,-.2,.72),(0,-.32,.76),.08,.11,6)+line((0,-.32,.76),(.3,-.2,.72),.11,.08,6),mat('mo','#0c4450',.3,.5),q,res=.02,smooth=3); cone(-.1,-.24,.86,.05,.12,EW,(math.pi/2,0,0),q)
elif WH.startswith('trophy'):  # a goopy gold cup that Pip and Bobo are only just holding up
    turn(16,-8,0); GR=WH=='trophyg'
    au=mat('gold','#ffd03a',.17,1,0,0,.12,1.6); au.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.92; T=bpy.data.objects.new('cup',None); add(T); T.location=(0,-.3,0); T.scale=(1.2,1.08,1.2); T.rotation_euler=(0,0,math.radians(-7))
    def lathe(P,m,p,n=72):
        me=bpy.data.meshes.new('l'); V=[(r*math.cos(a*6.28318/n),y,r*math.sin(a*6.28318/n)) for r,y in P for a in range(n)]; me.from_pydata(V,[],[(i*n+a,(i+1)*n+a,(i+1)*n+(a+1)%n,i*n+(a+1)%n) for i in range(len(P)-1) for a in range(n)]); [setattr(f,'use_smooth',True) for f in me.polygons]; o=bpy.data.objects.new('l',me); u=o.modifiers.new('u','SUBSURF'); u.render_levels=2; return add(o,m,p)
    lathe([(.0,.0),(.6,.0),(.66,.05),(.64,.16),(.5,.22),(.27,.3),(.17,.42),(.17,.52),(.27,.6),(.23,.68),(.42,.78),(.72,1.0),(.9,1.35),(.97,1.78),(1.04,1.86),(1.05,1.94),(.98,1.98),(.9,1.93),(.86,1.7),(.6,1.5),(0,1.45)],au,T)
    for s in(-1,1):
        H=[(s*(.9-.42*t*t+.5*math.sin(t*math.pi)**.7),1.72-.72*t+.1*math.sin(t*math.pi),0,.115+.015*math.sin(t*9)) for t in [i/26 for i in range(27)]]; blob(H,au,T,res=.03,smooth=6)
    g=goo('g',G1) if GR else au; gz=lambda x:math.sqrt(max(0,1.0-x*x))
    e=[(1.0*math.cos(a/40*6.283),1.95+.03*math.sin(a*1.7),1.0*math.sin(a/40*6.283),.15+.035*math.sin(a*1.3)) for a in range(40)]+[(x*.33,1.93,z*.33,.3) for x in range(-2,3) for z in range(-2,3) if x*x+z*z<7]
    for x,L in((-.7,.3),(-.36,.6),(.34,.38),(.7,.8)):
        n=9
        for j in range(n+1): t=j/n; y=1.93-L*t; k=1.02-.16*max(0,(1.8-y))**1.2; e.append((x*k,y,gz(x)*k,(.12-.045*t) if j<n else .125))
    blob(e,g,T,res=.03,smooth=5)
    # the two friends underneath, cheeks squashed together, looking up at what they are carrying
    pr,bo=goo('pip','#ff3355'),goo('bobo','#ff8f1f'); bo.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=col('#ff7d12')
    P=[(-.7,-.82,.1,.74),(-.76,-.98,.1,.72),(-.62,-.92,.1,.74)]+line((-1.12,-.35,.1),(-1.38,.1,.1),.32,.13,6)+[(-1.29,.21,.1,.13)]+line((-.3,-.5,.78),(-.42,-.2,.95),.15,.15,4)
    B=[(.76,-.82,.1,.74),(.82,-.98,.1,.72),(.68,-.92,.1,.74)]+line((1.0,-.3,-.05),(1.13,.2,-.1),.13,.08,7)+[(1.16,.3,-.1,.17)]+line((1.36,-.5,.0),(1.72,-.08,0),.13,.08,7)+[(1.78,.0,0,.17)]+line((.34,-.5,.78),(.42,-.2,.95),.15,.15,4)
    blob(P,pr,res=.035,smooth=6); blob(B,bo,res=.035,smooth=6)
    eye(-.82,-.74,.74,.42,'#3aa0ff',.2,.42); eye(.62,-.74,.8,.29,'#8a4a1c',-.16,.45); eye(1.18,-.72,.68,.29,'#8a4a1c',-.2,.45)
    dk=mat('mo','#5a0f1c',.3,.5); blob([(-.56+(u*.23)*.87-(.1*u*u)*.5,-1.2+(u*.23)*.5+(.1*u*u)*.87,.93-.05*u,.055-.012*abs(u)) for u in [k/6-1 for k in range(13)]],dk,res=.02,smooth=3)  # Pip leans 30 degrees, so his smile does too
    blob(line((.66,-1.24,.9),(.88,-1.27,.92),.09,.1,5)+line((.88,-1.27,.92),(1.08,-1.22,.86),.1,.08,5),dk,res=.02,smooth=3); [slab(.1,.1,.05,.02,.01,x,-1.2,1.0,EW) for x in(.82,.94)]
elif WH=='playground':  # a square toy block: sky, sand, a swing set and Snork having the time of his life
    turn(10,-14,0); sky=mat('sky','#35b9f2',.3,.6); rim=mat('rim','#ffc21f',.25,.8); red=mat('red','#f0324f',.22,.9); sand=mat('sand','#ffd98a',.85,0,0,0,.5,14); rope=mat('rope','#fff3d6',.6,.1); wood=mat('wood','#ff8a1f',.3,.7)
    slab(3.1,3.1,.5,.62,.14,0,0,-.25,rim); slab(2.66,2.66,.2,.46,.05,0,0,-.03,sky)
    for x,y,q in ((-.78,.86,.17),(-.6,.93,.2),(-.4,.86,.16),(.74,.5,.13),(.9,.55,.16),(1.05,.49,.12)): ball(x,y,.06,q,mat('cl','#ffffff',.5,.2),(1,.85,.5))
    blob([(-1.2+i*.2,-1.17+.05*math.sin(i*1.9),.14,.27+.03*math.sin(i*2.7)) for i in range(13)]+[(.75,-.98,.3,.24),(.98,-1.02,.26,.2)],sand,res=.035,smooth=4)
    for s in (-1,1):
        for dz in (0,.62): blob(line((s*.98,1.12,.42),(s*1.26,-1.12,.16+dz),.105,.105,26),red,res=.03,smooth=3)
    blob(line((-1.22,1.15,.42),(1.22,1.15,.42),.13,.13,30),red,res=.03,smooth=3); [ball(s*1.27,1.15,.42,.17,rim) for s in (-1,1)]
    P=bpy.data.objects.new('swing',None); add(P); P.location=(0,1.15,.42); P.rotation_euler=(0,0,math.radians(13)); g=goo('snork',G1)
    B=[(0,-1.06,.5,.5),(-.13,-1.18,.5,.48),(.13,-1.18,.5,.48)]
    for s in (-1,1): B+=line((s*.24,-.68,.52),(s*.28,-.44,.56),.18,.16,4)+line((s*.46,-1.06,.6),(s*.7,-.82,.72),.12,.12,6)+line((s*.22,-1.5,.75),(s*.3,-1.78,1.05),.15,.16,5)
    M=blob(B,g,P,res=.032,smooth=6); bpy.context.view_layer.update()
    def zz(x,y): h=M.ray_cast(Vector((x,y,5)),Vector((0,0,-1))); return h[1].z if h[0] else .9
    for s in (-1,1): blob(line((s*.72,0,0),(s*.72,-1.66,.72),.05,.05,60),rope,P,res=.02,smooth=2)
    slab(1.72,.2,.62,.03,.03,0,-1.62,.62,wood,P)
    for s in (-1,1): eye(s*.29,-.34,.64,.25,'#8a4a14',-.12*s+.1,.05,P)
    dk=mat('mo','#123f0a',.3,.5); f=lambda u:-1.02+.13*u*u
    blob([(u*.27,f(u),zz(u*.27,f(u))+.01,.05) for u in [k/9-1 for k in range(19)]]+[(u*.16,-1.06+.07*u*u,zz(u*.16,-1.06)+.01,.085-.02*abs(u)) for u in (-1,-.5,0,.5,1)],dk,P,res=.018,smooth=3)
    [slab(.1,.1,.05,.02,.01,x,-.98,zz(x,-.98)+.06,EW,P) for x in (-.056,.056)]
def area(loc,size,p,c):
    l=bpy.data.lights.new('l','AREA'); l.energy=p; l.shape='RECTANGLE'; l.size,l.size_y=size; l.color=col(c)[:3]; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
area((-3.8,4.4,4.6),(2.8,1.8),420,'#fff6e8'); area((5,-.5,3.6),(1.6,3),170,'#ffd9a8'); area((0,-5.5,2.6),(4,1),80,'#dfe8ff')
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=col('#fff2e4'); w.node_tree.nodes['Background'].inputs[1].default_value=.5
if WH.startswith('trophy'):  # gold needs something to mirror: a warm floor, a dark skyline, a bright sky
    nt=w.node_tree; tc=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); rp=nt.nodes.new('ShaderNodeValToRGB'); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; nt.links.new(tc.outputs['Generated'],sx.inputs[0]); nt.links.new(sx.outputs[1],mr.inputs[0]); nt.links.new(mr.outputs[0],rp.inputs[0]); E=rp.color_ramp.elements; E[0].position=0; E[0].color=col('#c98a4a'); E[1].position=1; E[1].color=col('#ffffff')
    for q,c in((.42,'#a8743a'),(.52,'#e8c08a'),(.62,'#fff6e4')): k=E.new(q); k.color=col(c)
    E[0].color=col('#e0a860')
    nt.links.new(rp.outputs[0],nt.nodes['Background'].inputs[0]); nt.nodes['Background'].inputs[1].default_value=.95
# frame whatever was built
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); P=[]
for o in sc.objects:
    if o.type in('MESH','CURVE','FONT'): e=o.evaluated_get(dg); P+=[e.matrix_world@Vector(q) for q in e.bound_box]
    
x0,x1,y0,y1=min(p.x for p in P),max(p.x for p in P),min(p.y for p in P),max(p.y for p in P)
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=max(x1-x0,y1-y0)*1.02; o=bpy.data.objects.new('c',cam); o.location=((x0+x1)/2,(y0+y1)/2,12); sc.collection.objects.link(o); sc.camera=o
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
