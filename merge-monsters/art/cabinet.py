# Tyler likes it cute, plain and rough, out of big boards, a little crooked (board() below).
# The wooden cabinet behind the chapters' jars: art/cabinet.webp (the inside, straight from the front) and art/plank.webp (one shelf board, see-through around it, stretched sideways by style.css). python art/cabinet.py OUT back|plank (bpy, pillow). The button to it is art/cabjar.cjs
import bpy, math, sys, os, random
from mathutils import Vector
OUT,WHAT=sys.argv[1],sys.argv[2]; os.makedirs(OUT,exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.use_denoising=True; sc.cycles.samples=40; random.seed(3)
def plain(c,seed,lines=17,long=.16,dark=.72): # simple wood: one color, a few soft wide lines
    m=bpy.data.materials.new('p'); m.use_nodes=True; n=m.node_tree; b=[q for q in n.nodes if q.type=='BSDF_PRINCIPLED'][0]; N=lambda t:n.nodes.new('ShaderNode'+t); L=n.links.new
    tc=N('TexCoord'); mp=N('Mapping'); mp.inputs['Location'].default_value=(seed*2.7,seed,seed*1.9); mp.inputs['Scale'].default_value=(1,1,long); L(tc.outputs['Object'],mp.inputs[0]); a=N('TexNoise'); a.inputs['Scale'].default_value=1.5; a.inputs['Detail'].default_value=1; a.inputs['Distortion'].default_value=.5; L(mp.outputs[0],a.inputs['Vector'])
    k=N('Math'); k.operation='MULTIPLY'; k.inputs[1].default_value=lines; w=N('Math'); w.operation='SINE'; L(a.outputs[0],k.inputs[0]); L(k.outputs[0],w.inputs[0]); r=N('ValToRGB'); e=r.color_ramp.elements; e[0].position=.0; e[0].color=(*c,1); e[1].position=.93; e[1].color=(*(q*dark for q in c),1); e.new(.62).color=(*c,1); L(w.outputs[0],r.inputs[0]); L(r.outputs[0],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.55; b.inputs['Coat Weight'].default_value=.18; b.inputs['Coat Roughness'].default_value=.35; bp=N('Bump'); bp.inputs['Strength'].default_value=.35; bp.inputs['Distance'].default_value=-.06; L(r.outputs[0],bp.inputs['Height']); L(bp.outputs[0],b.inputs['Normal']); return m
root=bpy.data.objects.new('root',None); sc.collection.objects.link(root)
def board(x,y,z,w,d,h,c,seed,rot=0,flat=0,j=.07,b=.13,grain=()): # its corners are never quite square
    me=bpy.data.meshes.new('b'); R=lambda:random.uniform(-j,j); W,H=(h,w) if flat else (w,h); v=[]
    for zz in (-1,1):
        for xx in (-1,1):
            dx,dz=R(),R()
            for yy in (-1,1): v.append((xx*W/2+dx,yy*d/2,zz*H/2+dz))
    me.from_pydata(v,[],[(0,2,6,4),(1,5,7,3),(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6)]); o=bpy.data.objects.new('b',me); sc.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(0,math.radians(rot+(90 if flat else 0)),0); o.parent=root
    q=o.modifiers.new('b','BEVEL'); q.width=b; q.segments=5; me.materials.append(plain(c,seed,*grain)); [setattr(p,'use_smooth',True) for p in me.polygons]; n=o.modifiers.new('n','WEIGHTED_NORMAL'); return o
def lamp(x,y,z,w,h,e,c,to):
    l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size=w; l.size_y=h; l.energy=e; l.color=c; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(Vector(to)-Vector((x,y,z))).to_track_quat('-Z','Y').to_euler()
wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; bg=[q for q in wd.node_tree.nodes if q.type=='BACKGROUND'][0]; bg.inputs[0].default_value=(1,.86,.72,1); bg.inputs[1].default_value=.16
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; r=sc.render; sc.view_settings.view_transform='Standard'
H1,H2,H3,H4=(.58,.235,.062),(.36,.125,.032),(.64,.275,.078),(.30,.10,.026); random.seed(11)
if WHAT=='back':  # 10 wide, 20 high: five big boards at the back, never quite the same width or straight, and a chunky frame. Plain and light, as if somebody built it in an afternoon
    board(0,.9,10,13,.3,24,(.20,.072,.024),1,j=0) # dark, seen only in the gaps
    for i,(x,w,t,c) in enumerate(((-4.05,2.2,.3,(.56,.25,.082)),(-1.98,1.92,-.3,(.64,.305,.108)),(.02,2.06,.25,(.58,.265,.088)),(2.12,2.12,-.25,(.66,.32,.115)),(4.18,2.05,.3,(.57,.255,.084)))): board(x,.2,10,w,.5,23,c,i+2,rot=t,j=.05,b=.14,grain=(9,.06,.84))
    for s in (-1,1): board(s*5.0,-.9,10,.95,1.9,23,(.50,.205,.06),21+s,rot=s*.35,j=.05,b=.2,grain=(9,.06,.8))
    board(0,-1.0,19.9,12,2.0,1.0,(.50,.205,.06),30,rot=-.7,flat=1,b=.2,grain=(9,.06,.8)); board(0,-1.0,.05,12,2.0,.9,(.50,.205,.06),33,rot=.5,flat=1,b=.2,grain=(9,.06,.8))
    lamp(-6,-14,17,7,9,760,(1,.94,.84),(0,0,10)); lamp(7,-14,4,7,9,420,(1,.88,.74),(0,0,9)); bg.inputs[1].default_value=.42
    co.location=(0,-30,10); co.rotation_euler=(math.pi/2,0,0); cam.sensor_fit='VERTICAL'; cam.angle=2*math.atan(10/29); r.resolution_x=900; r.resolution_y=1800
else:  # the board: 16 wide, seen a little from above like the jars
    board(0,0,0,17,2.6,.66,(.86,.47,.19),7,flat=1,j=.06,b=.2,grain=(11,.05,.82)); r.film_transparent=True
    lamp(-4,-5,7,8,4,520,(1,.90,.76),(0,0,0)); lamp(4,-9,1,10,3,150,(1,.8,.6),(0,0,0)); E=math.radians(13); co.location=(0,-20*math.cos(E),20*math.sin(E)); co.rotation_euler=(-co.location).to_track_quat('-Z','Y').to_euler(); cam.type='ORTHO'; cam.ortho_scale=15.4; r.resolution_x=1400; r.resolution_y=140; r.image_settings.color_mode='RGBA'
r.filepath=f'{OUT}/{WHAT}.png'; bpy.ops.render.render(write_still=True)
from PIL import Image
im=Image.open(f'{OUT}/{WHAT}.png')
if WHAT=='back': im.convert('RGB').save('art/cabinet.webp',quality=80,method=6)
else: b=im.getbbox(); print(b); im.crop((0,b[1],1400,b[3])).save('art/plank.webp',quality=86,method=6)
