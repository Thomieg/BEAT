# The wooden cabinet behind the chapters' jars: art/cabinet.webp (the inside, straight from the front) and art/plank.webp (one shelf board, see-through around it, stretched sideways by style.css). python art/cabinet.py OUT back|plank (bpy, pillow)
import bpy, math, sys, os, random
from mathutils import Vector
OUT,WHAT=sys.argv[1],sys.argv[2]; os.makedirs(OUT,exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.use_denoising=True; sc.cycles.samples=40; random.seed(3)
def wood(dark,light,seed,along='Z'):
    m=bpy.data.materials.new('w'); m.use_nodes=True; n=m.node_tree; b=[q for q in n.nodes if q.type=='BSDF_PRINCIPLED'][0]; N=lambda t:n.nodes.new('ShaderNode'+t); L=n.links.new
    tc=N('TexCoord'); mp=N('Mapping'); mp.inputs['Location'].default_value=(seed*3.1,seed*1.7,seed*2.3); mp.inputs['Scale'].default_value=(3.2,3.2,.28) if along=='Z' else (.28,3.2,3.2); L(tc.outputs['Object'],mp.inputs[0])
    a=N('TexNoise'); a.inputs['Scale'].default_value=1.3; a.inputs['Detail'].default_value=5; a.inputs['Distortion'].default_value=1.1; L(mp.outputs[0],a.inputs['Vector'])
    w=N('Math'); w.operation='SINE'; k=N('Math'); k.operation='MULTIPLY'; k.inputs[1].default_value=34; L(a.outputs[0],k.inputs[0]); L(k.outputs[0],w.inputs[0])
    m2=N('Mapping'); m2.inputs['Scale'].default_value=(26,26,.9) if along=='Z' else (.9,26,26); L(tc.outputs['Object'],m2.inputs[0]); f=N('TexNoise'); f.inputs['Scale'].default_value=2; f.inputs['Detail'].default_value=3; L(m2.outputs[0],f.inputs['Vector'])
    s=N('Math'); s.operation='MULTIPLY_ADD'; s.inputs[1].default_value=.17; s.inputs[2].default_value=.5; L(w.outputs[0],s.inputs[0]); t=N('Math'); t.operation='MULTIPLY_ADD'; t.inputs[1].default_value=.7; t.inputs[2].default_value=-.35; L(f.outputs[0],t.inputs[0]); u=N('Math'); L(s.outputs[0],u.inputs[0]); L(t.outputs[0],u.inputs[1])
    r=N('ValToRGB'); r.color_ramp.elements[0].position=.15; r.color_ramp.elements[0].color=(*dark,1); r.color_ramp.elements[1].position=.85; r.color_ramp.elements[1].color=(*light,1); L(u.outputs[0],r.inputs[0]); L(r.outputs[0],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.48; b.inputs['Coat Weight'].default_value=.25; b.inputs['Coat Roughness'].default_value=.3; bp=N('Bump'); bp.inputs['Strength'].default_value=.12; bp.inputs['Distance'].default_value=.05; L(u.outputs[0],bp.inputs['Height']); L(bp.outputs[0],b.inputs['Normal']); return m
def box(x,y,z,w,d,h,m,b=.05):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z)); o=bpy.context.object; o.scale=(w,d,h); bpy.ops.object.transform_apply(location=False,rotation=False); q=o.modifiers.new('b','BEVEL'); q.width=b; q.segments=4; o.data.materials.append(m); return o
def lamp(x,y,z,w,h,e,c,to):
    l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size=w; l.size_y=h; l.energy=e; l.color=c; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(Vector(to)-Vector((x,y,z))).to_track_quat('-Z','Y').to_euler()
wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; bg=[q for q in wd.node_tree.nodes if q.type=='BACKGROUND'][0]; bg.inputs[0].default_value=(1,.86,.72,1); bg.inputs[1].default_value=.16
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; r=sc.render; sc.view_settings.view_transform='Standard'
if WHAT=='back':  # 10 wide, 20 high: planks at the back, sides and top coming forward
    for i in range(7): box(-4.29+i*1.43,0,10,1.40,.3,21,wood((.17-.02*(i%2),.066,.028),(.34+.03*(i%3),.155,.068),i+1),.06)
    for s in (-1,1): box(s*5.0,-1.4,10,.5,3,22,wood((.20,.08,.03),(.42,.20,.085),11+s),.08)
    box(0,-1.4,20,11,3,.6,wood((.20,.08,.03),(.42,.20,.085),15,'X'),.08); box(0,-1.4,0,11,3,.6,wood((.20,.08,.03),(.42,.20,.085),16,'X'),.08)
    lamp(0,-5,18.6,6,2,620,(1,.78,.52),(0,0,13)); lamp(-5,-13,13,5,9,620,(1,.90,.78),(0,0,9))
    co.location=(0,-30,10); co.rotation_euler=(P2:=math.pi/2,0,0); cam.sensor_fit='VERTICAL'; cam.angle=2*math.atan(10/29); r.resolution_x=900; r.resolution_y=1800
else:  # the board: 16 wide, seen a little from above like the jars
    box(0,0,0,16,2.6,.55,wood((.27,.115,.042),(.58,.30,.125),5,'X'),.07); r.film_transparent=True
    lamp(-4,-5,7,8,4,520,(1,.90,.76),(0,0,0)); lamp(4,-9,1,10,3,150,(1,.8,.6),(0,0,0)); E=math.radians(13); co.location=(0,-20*math.cos(E),20*math.sin(E)); co.rotation_euler=(-co.location).to_track_quat('-Z','Y').to_euler(); cam.type='ORTHO'; cam.ortho_scale=15.4; r.resolution_x=1400; r.resolution_y=140; r.image_settings.color_mode='RGBA'
r.filepath=f'{OUT}/{WHAT}.png'; bpy.ops.render.render(write_still=True)
from PIL import Image
im=Image.open(f'{OUT}/{WHAT}.png')
if WHAT=='back': im.convert('RGB').save('art/cabinet.webp',quality=80,method=6)
else: b=im.getbbox(); print(b); im.crop((0,b[1],1400,b[3])).save('art/plank.webp',quality=86,method=6)
