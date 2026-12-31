# art/digger.webp: Pip in a hard hat for the Test Levels button, next to a traffic cone: python art/hat.py OUT (bpy, pillow). Pip comes from art/pals.webp
import bpy, math, sys, os
from mathutils import Vector
OUT=sys.argv[1]; bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=64; sc.cycles.use_denoising=True
def mat(c,r=.22,sub=0):
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Coat Weight'].default_value=.6; b.inputs['Subsurface Weight'].default_value=sub; return m
def spin(prof,m,sx=1,sy=1,n=96):
    vs=[(r*math.cos(i/n*math.tau)*sx,r*math.sin(i/n*math.tau)*sy,h) for i in range(n) for r,h in prof]; k=len(prof); fs=[(i*k+q,(i+1)%n*k+q,(i+1)%n*k+q+1,i*k+q+1) for i in range(n) for q in range(k-1)]
    me=bpy.data.meshes.new('s'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('s',me); sc.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth=True
    return o
Y=mat((1,.55,.01)); O=mat((1,.14,.01)); W=mat((.95,.93,.88)); K=mat((.02,.018,.02),.35)
what=sys.argv[2]
if what=='hat':
    Y=W
    spin([(1.0*math.cos(a),.95*math.sin(a)) for a in [i/20*math.pi/2 for i in range(21)]],Y)
    spin([(.98,.06),(1.2,.02),(1.27,-.03),(1.26,-.09),(1.18,-.1),(.95,-.05)],Y,1,1.12)
    for x,w in ((0,.15),(-.42,.07),(.42,.07)):  # ridges, front to back
        c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=w; c.bevel_resolution=6; sp=c.splines.new('NURBS'); pts=[(x*1.05,-math.cos(a)*1.0*math.sqrt(1-x*x*.9),.97*math.sin(a)*math.sqrt(1-x*x*.9)) for a in [-.03+i/14*(math.pi+.06) for i in range(15)]]; sp.points.add(14); sp.use_endpoint_u=True
        for q,v in zip(sp.points,pts): q.co=(*v,1)
        o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); c.materials.append(Y)
else:
    prof=lambda a,b:[(.62-(.62-.13)*t,-.9+2.1*t) for t in [a+(b-a)*i/8 for i in range(9)]]
    for a,b,m in ((0,.28,O),(.28,.48,W),(.48,.68,O),(.68,.84,W),(.84,1,O)): spin(prof(a,b),m)
    spin([(.13,1.2),(.11,1.26),(.05,1.28),(0,1.28)],O); bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,-.98)); o=bpy.context.object; o.scale=(1.75,1.75,.2); bv=o.modifiers.new('b','BEVEL'); bv.width=.12; bv.segments=6; o.data.materials.append(O); o.rotation_euler=(0,0,.5)
def area(x,y,z,s,e,c):
    l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=s; l.color=c; o=bpy.data.objects.new('a',l); sc.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(-Vector((x,y,z))).to_track_quat('-Z','Y').to_euler()
area(-3,-4,5,2.2,420,(1,.95,.88)); area(4,-2,2,2,130,(1,.75,.55)); area(0,4,4,3,220,(.7,.85,1))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=[n for n in w.node_tree.nodes if n.type=='BACKGROUND'][0]; bg.inputs[0].default_value=(.6,.55,.6,1); bg.inputs[1].default_value=.55
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.location=(0,-9,2.4); co.rotation_euler=(Vector((0,0,.15))-co.location).to_track_quat('-Z','Y').to_euler(); cam.type='ORTHO'; cam.ortho_scale=3
r=sc.render; r.resolution_x=r.resolution_y=400; r.film_transparent=True; sc.view_settings.view_transform='Standard'; r.image_settings.color_mode='RGBA'; r.filepath=f'{OUT}/{what}.png'; bpy.ops.render.render(write_still=True)
if what=='hat' and os.path.exists(OUT+'/cone.png'): # run cone first: then all three go into one picture
    from PIL import Image
    pal=Image.open('art/pals.webp').convert('RGBA'); n=pal.width//6; pip=pal.crop((0,0,n,pal.height)); cut=lambda p:(lambda i:i.crop(i.getbbox()))(Image.open(p).convert('RGBA'))
    hat=cut(OUT+'/hat.png'); cone=cut(OUT+'/cone.png'); im=Image.new('RGBA',(330,262)); cone=cone.resize((int(cone.width*.66),int(cone.height*.66)),Image.LANCZOS); im.alpha_composite(cone,(0,262-cone.height)); im.alpha_composite(pip,(118,262-pip.height)); hat=hat.resize((186,int(hat.height*186/hat.width)),Image.LANCZOS).rotate(-7,Image.BICUBIC,expand=True); im.alpha_composite(hat,(130,2)); im.save('art/digger.webp',quality=90)
