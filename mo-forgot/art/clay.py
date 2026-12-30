# Clay toolkit for Mo Forgot!  Blender axes: x right, z up, camera looks along +y.
import bpy, math, random
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
def col(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((v/12.92) if v<=.04045 else ((v+.055)/1.055)**2.4) for v in c)+(1,)
def reset(spp=40,sky=.68):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=spp; sc.cycles.use_denoising=True
    sc.cycles.max_bounces=6; sc.cycles.diffuse_bounces=3; sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
    bg=next((n for n in w.node_tree.nodes if n.type=='BACKGROUND'),None)
    if bg is None:
        nt=w.node_tree; bg=nt.nodes.new('ShaderNodeBackground'); o=nt.nodes.new('ShaderNodeOutputWorld'); nt.links.new(bg.outputs[0],o.inputs[0])
    bg.inputs[0].default_value=(.80,.88,1,1); bg.inputs[1].default_value=sky
    MATS.clear(); return sc
MATS={}
def clay(c,rough=.5,scale=1.,bump=1.,emit=0):
    k=(c,rough,scale,bump,emit)
    if k in MATS: return MATS[k]
    m=bpy.data.materials.new('clay'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes.new; L=nt.links.new
    b=N('ShaderNodeBsdfPrincipled'); o=N('ShaderNodeOutputMaterial'); L(b.outputs[0],o.inputs[0])
    b.inputs['Roughness'].default_value=rough; b.inputs['Subsurface Weight'].default_value=.12; b.inputs['Subsurface Radius'].default_value=(.12,.06,.04)
    b.inputs['Coat Weight'].default_value=.12; b.inputs['Coat Roughness'].default_value=.35
    if emit: b.inputs['Emission Color'].default_value=col(c); b.inputs['Emission Strength'].default_value=emit
    g=N('ShaderNodeNewGeometry'); mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,)*3; L(g.outputs['Position'],mp.inputs[0])
    n1=N('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=3.2; n1.inputs['Detail'].default_value=2; L(mp.outputs[0],n1.inputs['Vector'])
    wv=N('ShaderNodeTexWave'); wv.wave_type='RINGS'; wv.inputs['Scale'].default_value=9; wv.inputs['Distortion'].default_value=7; wv.inputs['Detail Scale'].default_value=1.2; L(mp.outputs[0],wv.inputs['Vector'])
    b1=N('ShaderNodeBump'); b1.inputs['Strength'].default_value=.55*bump; b1.inputs['Distance'].default_value=.12/scale; L(n1.outputs[0],b1.inputs['Height'])
    b2=N('ShaderNodeBump'); b2.inputs['Strength'].default_value=.10*bump; b2.inputs['Distance'].default_value=.03/scale; L(wv.outputs[1],b2.inputs['Height']); L(b1.outputs[0],b2.inputs['Normal']); L(b2.outputs[0],b.inputs['Normal'])
    hs=N('ShaderNodeHueSaturation'); hs.inputs['Color'].default_value=col(c); mr=N('ShaderNodeMapRange'); mr.inputs[3].default_value=.88; mr.inputs[4].default_value=1.1; L(n1.outputs[0],mr.inputs[0]); L(mr.outputs[0],hs.inputs['Value']); L(hs.outputs[0],b.inputs['Base Color'])
    MATS[k]=m; return m
def shiny(c,r=.12):
    m=clay(c,r+.0001,1.,0); return m
def fin(o,m,sm=True):
    o.data.materials.append(m if not isinstance(m,str) else clay(m))
    if sm:
        for p in o.data.polygons: p.use_smooth=True
    return o
def ball(x,y,z,r,m,s=(1,1,1),rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=40,ring_count=24,location=(x,y,z),rotation=rot); o=bpy.context.object; o.scale=s; return fin(o,m)
def cone(x,y,z,r1,r2,h,m,rot=(0,0,0),bev=.05,v=48):
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r1,radius2=r2,depth=h,location=(x,y,z),rotation=rot); o=bpy.context.object
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=4; b.limit_method='ANGLE'
    return fin(o,m)
def box(x,y,z,w,d,h,m,bev=.06,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z),rotation=rot); o=bpy.context.object; o.dimensions=(w,d,h); bpy.ops.object.transform_apply(location=False,rotation=False)
    b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=5; return fin(o,m)
def torus(x,y,z,R,r,m,rot=(0,0,0),s=(1,1,1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=64,minor_segments=20,location=(x,y,z),rotation=rot); o=bpy.context.object; o.scale=s; return fin(o,m)
def tube(pts,rad,m,res=16):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=8; cu.use_fill_caps=True; cu.resolution_u=res
    s=cu.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=4 if len(pts)>3 else len(pts)
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=rad[i] if isinstance(rad,(list,tuple)) else rad
    o=bpy.data.objects.new('t',cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m if not isinstance(m,str) else clay(m))
    for q,r in ((pts[0],rad[0] if isinstance(rad,(list,tuple)) else rad),(pts[-1],rad[-1] if isinstance(rad,(list,tuple)) else rad)): ball(*q,r,m)
    return o
def poly(pts,depth,m,loc=(0,0,0),rot=(0,0,0),bev=.05):
    "flat outline in x,z extruded along y"
    cu=bpy.data.curves.new('p','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=depth/2; cu.bevel_depth=bev; cu.bevel_resolution=4
    s=cu.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
    for i,p in enumerate(pts): s.points[i].co=(p[0],p[1],0,1)
    o=bpy.data.objects.new('p',cu); bpy.context.scene.collection.objects.link(o); o.matrix_world=Matrix.Translation(loc)@Euler(rot).to_matrix().to_4x4()@Euler((math.pi/2,0,0)).to_matrix().to_4x4(); cu.materials.append(m if not isinstance(m,str) else clay(m)); return o
def text(t,font,size,depth,m,loc,rot=0,bev=.04):
    cu=bpy.data.curves.new('x','FONT'); cu.body=t; cu.font=bpy.data.fonts.load(font,check_existing=True); cu.size=size; cu.extrude=depth; cu.bevel_depth=bev; cu.bevel_resolution=5; cu.align_x='CENTER'; cu.align_y='CENTER'
    o=bpy.data.objects.new('x',cu); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=(math.pi/2,rot,0); cu.materials.append(m if not isinstance(m,str) else clay(m)); return o
def spin(prof,m,x=0,y=0,z=0,seg=72):
    vs=[];fs=[];n=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,h in prof: vs.append((r*math.cos(a),r*math.sin(a),h))
    for i in range(seg):
        j=(i+1)%seg
        for q in range(n-1): fs.append((i*n+q,j*n+q,j*n+q+1,i*n+q+1))
    me=bpy.data.meshes.new('s'); me.from_pydata(vs,[],fs); me.update(); o=bpy.data.objects.new('s',me); bpy.context.scene.collection.objects.link(o); o.location=(x,y,z)
    b=o.modifiers.new('s','SUBSURF'); b.levels=b.render_levels=2; return fin(o,m)
def lights(k=1.,key=(1,.93,.82),el=(48,0,-32),fill=.9):
    def sun(rot,e,c,a):
        l=bpy.data.lights.new('l','SUN'); l.energy=e; l.color=c; l.angle=a; o=bpy.data.objects.new('l',l); bpy.context.scene.collection.objects.link(o); o.rotation_euler=[math.radians(v) for v in rot]
    sun(el,2.35*k,key,.25); sun((70,0,60),fill*.8*k,(.75,.85,1),.6); sun((-115,0,-20),1.4*k,(1,.85,.75),.3)
def cam(scale,z,rx=84,w=512,h=512,trans=True,x=0):
    sc=bpy.context.scene; c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=scale; c.clip_end=200; o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); sc.camera=o
    a=math.radians(rx); o.rotation_euler=(a,0,0); o.location=Vector((x,0,z))+Vector((0,-math.sin(a),math.cos(a)))*30
    sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.film_transparent=trans; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA' if trans else 'RGB'
def shot(path): bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
def eye(x,y,z,r,look=(0,0),shut=False,lid='#ffffff',sq=1.12):
    "white eye with pupil; shut draws a smiling lid line"
    if shut:
        ball(x,y+.02,z,r*1.0,lid,(1,.8,sq)); n=9
        tube([(x+math.cos(math.pi*i/(n-1))*r*.78,y-r*.86,z-.02-math.sin(math.pi*i/(n-1))*r*.42) for i in range(n)],r*.13,clay('#2b1b22',.4)); return
    ball(x,y,z,r,clay('#fffdf6',.25,1,.25),(1,.8,sq))
    px,pz=x+look[0]*r*.4,z+look[1]*r*.4
    ball(px,y-r*.56,pz,r*.55,shiny('#1c1218'),(1,.5,1.1)); ball(px-r*.2,y-r*.84,pz+r*.24,r*.17,clay('#ffffff',.2,1,0,1.5)); ball(px+r*.2,y-r*.80,pz-r*.2,r*.08,clay('#ffffff',.2,1,0,1))
def smile(x,y,z,w,m='#2b1b22',t=.03,d=.4):
    n=9; tube([(x-math.cos(math.pi*i/(n-1))*w,y,z-math.sin(math.pi*i/(n-1))*w*d) for i in range(n)],t,clay(m,.4))
def maw(x,y,z,w,h,tongue=True):
    ball(x,y,z,w,clay('#5a1428',.6),(1,.35,h/w)); 
    if tongue: ball(x,y-.12*w-.03,z-h*.45,w*.62,clay('#ff7f95',.35),(1,.35,.55))
