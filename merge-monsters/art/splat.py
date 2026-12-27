# The goo splat behind the cog menu: python splat.py OUT.png [size] [samples]
import bpy, math, random, sys
from mathutils import Vector
OUT=sys.argv[1]; W=int(sys.argv[2]) if len(sys.argv)>2 else 1000; SPP=int(sys.argv[3]) if len(sys.argv)>3 else 96
random.seed(11); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
sc.render.engine='CYCLES'; c=sc.cycles; c.samples=SPP; c.use_denoising=True; c.max_bounces=8; c.sample_clamp_indirect=6
sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=W; sc.view_settings.view_transform='Standard'
def col(h): f=lambda v:(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4); return (*[f(int(h[i:i+2],16)/255) for i in (1,3,5)],1)
# ---- shape: one thick puddle, arms that swell at the tips, loose drops
mb=bpy.data.metaballs.new('goo'); mb.resolution=.035; mb.render_resolution=.028; mb.threshold=.35; G=bpy.data.objects.new('goo',mb); sc.collection.objects.link(G)
def ball(x,y,r,z=0,flat=1):
    e=mb.elements.new(); e.co=(x,y,z); e.radius=r*1.55; e.stiffness=2
ball(0,-.05,1.0); ball(-.62,.12,.74); ball(.58,.2,.72); ball(-.5,-.55,.72); ball(.6,-.5,.7); ball(.05,.6,.78); ball(.08,-.82,.66); ball(-.95,-.2,.46); ball(1.0,-.1,.42); ball(.55,.85,.4); ball(-.6,.8,.42); ball(-.35,-1.12,.36)
arms=[(8,1.72,.15),(33,2.02,.23),(74,1.72,.12),(122,1.5,.17),(147,2.06,.21),(186,1.95,.16),(207,1.6,.2),(238,2.08,.24),(263,1.75,.13),(284,2.06,.17),(318,1.98,.22),(343,1.6,.13)]
for a,L,w in arms:
    a=math.radians(a+random.uniform(-3,3)); bend=random.uniform(-.16,.16); s0=.95
    n=14
    for i in range(n+1):
        t=i/n; d=s0+(L-s0)*t; r=w*(.62+1.5*(1-t)**2.2+.5*max(0,(t-.7)/.3)**1.5); b=a+bend*t*t
        ball(math.cos(b)*d,math.sin(b)*d*.98,r)
for a,d,r in ((26,2.12,.075),(131,2.14,.085),(157,2.2,.06),(209,2.13,.07),(259,2.2,.075),(309,2.2,.085),(334,2.16,.055),(77,2.08,.07),(4,2.12,.06),(234,2.2,.05),(104,2.03,.05)):
    a=math.radians(a); ball(math.cos(a)*d,math.sin(a)*d,r)
G.scale=(1,1,.42); bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(G.evaluated_get(dg)); sc.collection.objects.unlink(G)
g=bpy.data.objects.new('splat',me); g.scale=G.scale; sc.collection.objects.link(g); [setattr(p,'use_smooth',True) for p in me.polygons]
sm=g.modifiers.new('s','SMOOTH'); sm.factor=.5; sm.iterations=14
m=bpy.data.materials.new('goo'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; I=b.inputs
I['Roughness'].default_value=.16; I['Subsurface Weight'].default_value=.75; I['Subsurface Radius'].default_value=(.5,1,.2); I['Subsurface Scale'].default_value=.3; I['Coat Weight'].default_value=1; I['Coat Roughness'].default_value=.04
geo=nt.nodes.new('ShaderNodeNewGeometry'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); rp=nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(geo.outputs['Position'],sep.inputs[0]); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=0; mr.inputs[2].default_value=.55; nt.links.new(sep.outputs[2],mr.inputs[0]); nt.links.new(mr.outputs[0],rp.inputs[0])
E=rp.color_ramp.elements; E[0].color=col('#3fae1c'); E[1].color=col('#a2ee48'); e=E.new(.35); e.color=col('#74da2e'); nt.links.new(rp.outputs[0],I['Base Color'])
nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=1.7; nz.inputs['Detail'].default_value=2; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.5; bp.inputs['Distance'].default_value=.12; tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],nz.inputs['Vector']); nt.links.new(nz.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],I['Normal']); nt.links.new(bp.outputs[0],I['Coat Normal'])
me.materials.clear(); me.materials.append(m)
def mat(n,c,r=.05,em=0):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=col(c); b.inputs['Roughness'].default_value=r; b.inputs['Coat Weight'].default_value=1; return m
def disc(x,y,z,r,c,h=.03):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=r,location=(x,y,z)); o=bpy.context.object; o.scale=(1,1,h/r); [setattr(p,'use_smooth',True) for p in o.data.polygons]; o.data.materials.append(c)
WH,IR,PU,SP=mat('w','#fffdf6'),mat('i','#ff9d2e',.2),mat('p','#1a0f14'),mat('s','#ffffff')
top=max(v.co.z for v in me.vertices)*.42
for x,y,r,lx,ly in ((-.36,1.02,.33,.06,-.07),(.33,1.1,.26,-.05,-.06)):
    disc(x,y,top-.02,r,WH,r*.8); z=top-.02+r*.8; disc(x+lx,y+ly,z-.06,r*.56,IR,.075); disc(x+lx*1.15,y+ly*1.15,z-.02,r*.33,PU,.05); disc(x+lx+r*.17,y+ly+r*.2,z+.045,r*.1,SP,.015)
def area(loc,size,p,c):
    l=bpy.data.lights.new('l','AREA'); l.energy=p; l.shape='RECTANGLE'; l.size,l.size_y=size; l.color=col(c)[:3]; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
area((-3.6,4.2,3.6),(2.6,1.6),330,'#fff6e8'); area((4.5,-1,3.2),(1.4,3),90,'#ffd9a8'); area((0,-5,2.4),(4,1),70,'#d9ffe8')
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=col('#fff2e4'); w.node_tree.nodes['Background'].inputs[1].default_value=.45
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=4.75; o=bpy.data.objects.new('c',cam); o.location=(0,0,8); sc.collection.objects.link(o); sc.camera=o
sc.render.filepath=OUT; bpy.ops.render.render(write_still=True)
