# Renders the kitchen, glass pan, hot coil and reflection map for Melt. Same camera as Jar of Weirdos (merge-monsters/art/scene.py). Game axes: x right, y up, z to viewer.
# python scene.py OUT SCALE SAMPLES bhfelk   l: the press, k: the stove knob, b: room and pan, h: only the light of the hot coil, f: front of the glass, e: reflections
import bpy, math, os, random, sys, numpy as np
HD=bool(os.environ.get('HD'))  # New Graphics: only the middle .4 of the width, sharper, with finer wood and slightly used glass
from mathutils import Vector
OUT=sys.argv[1]; S=float(sys.argv[2]); SPP=int(sys.argv[3]); WHAT=sys.argv[4] if len(sys.argv)>4 else 'bfe'; XL=len(sys.argv)>5 and sys.argv[5]=='xxl'; KIND=sys.argv[5] if len(sys.argv)>5 else ''; K={'xxl':1.5,'lean':1.25,'skinny':1.12}.get(KIND,1.0)  # XXL: bigger jar, camera pulled back by K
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
top=-.95
steel=mat('steel','#3a3c42',.32,metal=1); black=mat('hob','#141518',.12); 
box(0,top-.5,-1.5,90,1,12,black,.12); box(0,top-3.2,3.6,90,4.4,1.5,mat('oven','#e8dcc6',.35),.2); box(0,top-1.5,4.45,60,.16,.16,mat('rail','#c9a04a',.25,metal=1),.06)
wall=mat('wall','#cdbb9d',.35)
for r_ in range(-1,13):
    for c_ in range(-12,13): box(c_*2.3+(r_%2)*1.15,top+1+r_*1.35,-9.2+random.uniform(-.03,.03),2.2,1.25,.3,mat('t',random.choice(['#d8c7ab','#cfbd9f','#dccdb4','#c8b596','#8fb0a4']),.22) if (r_,c_)==(-1,-12) else bpy.data.materials[random.choice([m.name for m in bpy.data.materials if m.name.startswith('t')])] if random.random()<.8 else mat('t',random.choice(['#d8c7ab','#cfbd9f','#dccdb4','#c8b596','#8fb0a4']),.22),.06)
box(0,top+8.0,-9.2,90,40,.2,mat('grout','#8d7c66',.9),0)
# shelf with jars and things, far out of focus
box(0,11.2,-7.6,60,.35,2.4,wood,.08)
jars=['#e4572e','#f2b134','#b23a6e','#f4ead5','#5b7db1','#8fb339']; x=-10
while x<10.5:
    r_=random.uniform(.5,.85); h=random.uniform(1.4,2.6); spin([(0,0),(r_,0),(r_*1.03,.1),(r_*1.03,h*.8),(r_*.8,h*.9),(r_*.85,h),(0,h)],mat('j',random.choice(jars),.25),x+r_,11.38,-7.5); x+=r_*2+random.uniform(.25,.9)
# hanging from a rail: ladle, spatula, whisk, little pan
box(0,9.6,-7.0,40,.14,.14,mat('rail2','#d8a650',.25,metal=1),.05); cop=mat('cop','#d9824a',.22,metal=1)
for hx_,kind in ((-8.6,2),(-6.6,0),(-5.0,1),(5.2,1),(6.8,0),(8.8,2)):
    box(hx_,8.1,-6.9,.16,2.9,.10,wood if kind==1 else cop,.05)
    if kind==0: ball(hx_,6.4,-6.7,.75,cop)
    elif kind==1: box(hx_,6.1,-6.9,1.0,1.6,.10,wood,.2)
    else: bpy.ops.mesh.primitive_cylinder_add(radius=1.05,depth=.35,location=P(hx_,5.9,-6.8),rotation=(math.pi/2,0,0)); add(bpy.context.object,mat('pn','#c8553d',.3),True)
# a kettle, a salt pig and a plant on the hob's edge
spin([(0,0),(1.5,0),(1.75,.5),(1.6,1.6),(.9,2.4),(.5,2.5),(.35,2.75),(0,2.85)],mat('kettle','#e4572e',.2),-6.6,top,-4)
spin([(0,0),(1.1,0),(1.25,.2),(1.3,1.9),(1.2,2.0),(0,1.9)],mat('pot','#f2c14e',.4),6.3,top,-3.8)
leafm=[mat('lf',c,.42) for c in ('#3d8b4f','#5aa85c','#2c6e49')]
for i in range(60):
    a=random.uniform(0,6.28); e=random.uniform(.2,1.45); d=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e))); p=P(6.3,top+2,-3.8)+d*random.uniform(1.0,2.4); bpy.ops.mesh.primitive_uv_sphere_add(radius=.3,segments=12,ring_count=8,location=p); o=bpy.context.object; o.scale=(1,.35,.7); o.rotation_euler=(random.uniform(0,3),random.uniform(0,3),random.uniform(0,3)); add(o,random.choice(leafm),True)
fl=mat('fl','#ffcf87',.3,emit=22)
for i in range(-9,10): ball(i*1.7,13.6-1.2*(1-abs(math.sin(i*.75+.4))),-6.8,.10,fl); ball(i*1.9+.6,4.6-1.0*(1-abs(math.sin(i*.7+1.2))),-8.7,.08,fl)
# ---- the burner: a flat spiral. Its glow is rendered on its own (h) so the page can turn it up and down
coil=mat('coil','#2a2022',.5); cu=bpy.data.curves.new('coil','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.135; cu.bevel_resolution=5; sp=cu.splines.new('POLY'); n=420; sp.points.add(n-1)
for i in range(n):
    t=i/(n-1); a=t*math.pi*2*4.6; rr=.5+2.75*t; q=P(rr*math.cos(a),top+.17,rr*math.sin(a)); sp.points[i].co=(q.x,q.y,q.z,1)
coilo=bpy.data.objects.new('coil',cu); sc.collection.objects.link(coilo); coilo.data.materials.append(coil)
spin([(3.55,0),(3.7,.02),(3.75,.12),(3.62,.16),(3.5,.05)],steel,0,top,0)
# ---- light
def emitplane(x,y,z,w,h,c,s,target=(0,5,0)):
    bpy.ops.mesh.primitive_plane_add(size=1,location=P(x,y,z)); o=bpy.context.object; o.scale=(w,h,1); d=P(*target)-P(x,y,z); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return add(o,mat('e',c,1,emit=s))
wc=P(-13,14,17); wd=(P(0,5,0)-wc).normalized(); wr=wd.cross(Vector((0,0,1))).normalized(); wu=wr.cross(wd); lamps=[]
for i in (-1,1):
    for j in (-1,0,1):
        c=wc+wr*i*3.3+wu*j*4.4; o=emitplane(0,0,0,6,3.9,'#fff1dc',9); o.location=c; o.rotation_euler=wd.to_track_quat('Z','Y').to_euler(); lamps.append(o)
lamps+=[emitplane(15,8,9,3.2,5,'#ffb066',13),emitplane(0,26,2,14,5,'#cfe6ff',2.2)]
def area(x,y,z,s,e,c,t):
    l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=s; l.color=col(c)[:3]; o=bpy.data.objects.new('a',l); sc.collection.objects.link(o); o.location=P(x,y,z); o.rotation_euler=(P(*t)-P(x,y,z)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; lamps.append(o); return o
area(0,3.5,-4.5,5,900,'#ffb060',(0,5.5,-9)); area(-9,13,-3,4,500,'#ffd9a0',(-6,6,-9)); area(9,13,-3,4,420,'#ffb0a0',(6,6,-9))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
bg=[n for n in w.node_tree.nodes if n.type=='BACKGROUND']; bg=bg[0] if bg else None
if bg is None:
    bg=w.node_tree.nodes.new('ShaderNodeBackground'); o=w.node_tree.nodes.new('ShaderNodeOutputWorld'); w.node_tree.links.new(bg.outputs[0],o.inputs[0])
bg.inputs[0].default_value=col('#8d8a90'); bg.inputs[1].default_value=.8
# ---- the pan: glass, inner half width 3, floor y=0, corner radius .8, on a copper foot. Must match sim.js
IN=3.0; T=.15; RC=.8; H=6.3
def prof():
    a=[(0,-T-.08),(IN-RC*.6,-T-.08)]
    for i in range(1,9): t=-math.pi/2+math.pi/2*i/8; a.append((IN+T-RC*.9+RC*.9*math.cos(t),RC*.9-T-.08+RC*.9*math.sin(t)))
    a+=[(IN+T,H-.45)]
    for i in range(0,17): t=-math.pi/2+math.pi*1.0*i/16; a.append((IN+T+.02+.15*math.cos(t),H-.25+.2*math.sin(t)))
    a+=[(IN+.06,H-.06),(IN,H-.14)]
    for i in range(0,9): t=-math.pi/2*i/8; a.append((IN-RC+RC*math.cos(t),RC+RC*math.sin(t)))
    a.append((0,0)); return a
copper=mat('copper','#e08a50',.24,metal=1)
spin([(0,-.24),(2.75,-.24),(2.95,-.2),(3.02,-.32),(2.98,-.56),(2.8,-.62),(0,-.62)],copper)
bak=mat('bak','#2a1c1a',.3)
for sx in (-1,1):
    bpy.ops.mesh.primitive_torus_add(major_radius=.62,minor_radius=.17,major_segments=48,minor_segments=16,location=P(sx*3.45,4.7,0),rotation=(math.pi/2,0,0)); o=bpy.context.object; o.scale=(.75,1,1); add(o,bak,True); box(sx*3.2,4.7,0,.18,.9,.5,copper,.05)
glass=bpy.data.materials.new('glass'); glass.use_nodes=True; n=glass.node_tree; n.nodes.clear()
g=n.nodes.new('ShaderNodeBsdfGlass'); g.inputs['Color'].default_value=(.93,.985,.965,1); g.inputs['Roughness'].default_value=0; g.inputs['IOR'].default_value=1.46
tr=n.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.9,.95,.93,1); lp=n.nodes.new('ShaderNodeLightPath'); mx=n.nodes.new('ShaderNodeMixShader'); o=n.nodes.new('ShaderNodeOutputMaterial')
n.links.new(lp.outputs['Is Shadow Ray'],mx.inputs[0]); n.links.new(g.outputs[0],mx.inputs[1]); n.links.new(tr.outputs[0],mx.inputs[2]); n.links.new(mx.outputs[0],o.inputs[0])
back=spin(prof(),glass)
refl=bpy.data.materials.new('refl'); refl.use_nodes=True; n=refl.node_tree; n.nodes.clear()
gl=n.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.015; t=n.nodes.new('ShaderNodeBsdfTransparent'); fr=n.nodes.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.5; mx=n.nodes.new('ShaderNodeMixShader'); o=n.nodes.new('ShaderNodeOutputMaterial')
n.links.new(fr.outputs[0],mx.inputs[0]); n.links.new(t.outputs[0],mx.inputs[1]); n.links.new(gl.outputs[0],mx.inputs[2]); n.links.new(mx.outputs[0],o.inputs[0])
front=spin(prof(),refl,half='front'); front.hide_render=True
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
if 'h' in WHAT: # the coil alone, everything else dark
    m=coil.node_tree; b=[n for n in m.nodes if n.type=='BSDF_PRINCIPLED'][0]; b.inputs['Emission Color'].default_value=col('#ff4a12'); b.inputs['Emission Strength'].default_value=16
    keep=[(o,o.hide_render) for o in lamps]; bg.inputs[1].default_value=0
    for o in lamps: o.hide_render=True
    fe=[n for n in fl.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]; fe.inputs['Emission Strength'].default_value=0; sc.view_settings.view_transform='Standard'
    shoot('hot'); sc.view_settings.view_transform='Khronos PBR Neutral'; bg.inputs[1].default_value=.8; b.inputs['Emission Strength'].default_value=0; fe.inputs['Emission Strength'].default_value=22
    for o,h in keep: o.hide_render=h
if 'f' in WHAT:
    back.hide_render=True; front.hide_render=False; r.film_transparent=True
    for ob in sc.objects:
        if ob.type=='MESH' and ob is not front: ob.visible_camera=False
    cam.dof.use_dof=False; sc.view_settings.view_transform='Standard'; r.image_settings.color_mode='RGBA'; shoot('front')
if 'l' in WHAT or 'k' in WHAT: # the press (a copper plate with a cherry knob) and the stove knob, each alone on nothing
    from mathutils import Vector
    for ob in list(sc.objects):
        if ob.type=='MESH' and ob not in lamps: ob.visible_camera=False
    r.film_transparent=True; r.image_settings.color_mode='RGBA'; cam.dof.use_dof=False; r.use_border=r.use_crop_to_border=True
    cu=mat('lidcu','#e8935c',.2,metal=1); red=mat('lidred','#e2222c',.12); blk=mat('kblk','#241a1a',.28); rim=mat('kcu','#e8a06a',.22,metal=1)
    if 'l' in WHAT:
        lidp=[]; bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=1,depth=1,location=P(0,4.21,0)); o=bpy.context.object; o.scale=(2.93,.55,.42); m=o.modifiers.new('b','BEVEL'); m.width=.07; m.segments=5; m.limit_method='ANGLE'; add(o,cu,True)
        bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=.16,depth=1.3,location=P(0,4.9,0)); add(bpy.context.object,cu,True)
        bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=.36,depth=.12,location=P(0,4.48,0)); add(bpy.context.object,cu,True)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=.52,location=P(0,5.75,0)); o=bpy.context.object; o.scale=(1,1,.86); add(o,red,True)
        r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=.36,.64,.38,.60; shoot('lid')
    if 'k' in WHAT:
        c0=P(0,5.5,14); 
        for ra,dz,h_,ma in ((1,0,.5,blk),(1.12,-.2,.2,rim),(.80,.30,.22,blk)):
            bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=ra,depth=h_,location=c0+P(0,0,dz),rotation=(math.pi/2,0,0)); o=bpy.context.object; m=o.modifiers.new('b','BEVEL'); m.width=.09; m.segments=6; m.limit_method='ANGLE'; add(o,ma,True)
        cam.type='ORTHO'; cam.ortho_scale=2.36; r.resolution_x=r.resolution_y=int(320*S); r.use_border=False; co.location=c0+P(0,0,9); co.rotation_euler=(math.pi/2,0,0); shoot('knob')
if 'e' in WHAT:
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
