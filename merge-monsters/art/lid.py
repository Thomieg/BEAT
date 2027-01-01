# The sealed jar for the end of a chapter: art/sealed.webp (the glass, see-through) and art/lid.webp (the lid turning, a fifth of a turn in 24 steps, 4 x 6, same camera): python art/lid.py OUT (bpy, pillow)
import bpy, math, sys, os
from mathutils import Vector
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.use_denoising=True
def mat(c,r=.2,metal=0):
    m=bpy.data.materials.new('m'); m.use_nodes=True; b=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=.7; b.inputs['Coat Roughness'].default_value=.06; return m
def spin(prof,m,n=144,wave=None):
    vs=[]
    for i in range(n):
        a=i/n*math.tau
        for j,(r,h) in enumerate(prof):
            q=r+(wave(a,h) if wave else 0); vs.append((q*math.cos(a),q*math.sin(a),h))
    k=len(prof); fs=[(i*k+q,(i+1)%n*k+q,(i+1)%n*k+q+1,i*k+q+1) for i in range(n) for q in range(k-1)]
    me=bpy.data.meshes.new('s'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('s',me); sc.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth=True
    return o
arc=lambda cx,cy,r,a,b,n=10:[(cx+r*math.cos(a+(b-a)*i/n),cy+r*math.sin(a+(b-a)*i/n)) for i in range(n+1)]
P=math.pi
# ---- the glass: a heavy foot, straight sides, round shoulders, a neck under the lid
outer=[(0,0)]+arc(1.18,.3,.3,-P/2,0)+[(1.5,.32),(1.5,2.55)]+arc(1.16,2.55,.34,0,P/2*.8)+[(1.17,2.96),(1.17,3.2)]+arc(1.15,3.27,.07,-P/2,P/2)+[(1.08,3.3),(1.06,3.1)]
g=bpy.data.materials.new('g'); g.use_nodes=True; n=g.node_tree; n.nodes.clear(); N=lambda t:n.nodes.new('ShaderNode'+t)
gl=N('BsdfGlossy'); gl.inputs['Roughness'].default_value=.03; t=N('BsdfTransparent'); fr=N('Fresnel'); fr.inputs[0].default_value=1.5; mx=N('MixShader'); o=N('OutputMaterial')
ge=N('NewGeometry'); cp=N('Math'); cp.operation='MINIMUM'; cp.inputs[1].default_value=.6; n.links.new(fr.outputs[0],cp.inputs[0]); bk=N('MixRGB'); bk.inputs[2].default_value=(.0,.0,.0,1); n.links.new(ge.outputs['Backfacing'],bk.inputs[0]); n.links.new(cp.outputs[0],bk.inputs[1]); n.links.new(bk.outputs[0],mx.inputs[0]);  # the far side stays clear, the edges never go solid
n.links.new(t.outputs[0],mx.inputs[1]); n.links.new(gl.outputs[0],mx.inputs[2]); n.links.new(mx.outputs[0],o.inputs[0]); jar=spin(outer,g)
# the thread on the neck, one and a half times round, thin at both ends
hv=[];hf=[];HN,HK=260,10
for i in range(HN+1):
    q=i/HN; a=q*math.tau*1.75-P*.9; z=3.03+.2*q; w=.042*min(1,q*9,(1-q)*9)+.001
    for j in range(HK):
        e=j/HK*math.tau; rr=1.172+w*math.cos(e); hv.append((rr*math.cos(a),rr*math.sin(a),z+w*math.sin(e)*.9))
for i in range(HN):
    for j in range(HK): hf.append((i*HK+j,(i+1)*HK+j,(i+1)*HK+(j+1)%HK,i*HK+(j+1)%HK))
me=bpy.data.meshes.new('th'); me.from_pydata(hv,[],hf); th=bpy.data.objects.new('th',me); sc.collection.objects.link(th); me.materials.append(g)
for p in me.polygons: p.use_smooth=True
# ---- the lid: enamel, ridges all round, a rolled golden edge, a star on top
red=mat((.86,.05,.10)); gold=mat((1,.62,.16),.22,1); cream=mat((1,.9,.66),.3); lid=[]
side=[(0,3.62)]+[(.98,3.62)]+arc(1.2,3.54,.08,P/2,0,6)+[(1.285,3.5),(1.29,3.12),(1.28,3.06)]
lid.append(spin(side,red,n=576,wave=lambda a,h:.034*(.5+.5*math.cos(a*20))**.7 if 3.1<h<3.52 else 0)); lid.append(spin(arc(1.27,3.03,.055,0,math.tau,12),gold)); lid.append(spin(arc(.95,3.62,.035,0,math.tau,12),gold))
me=bpy.data.meshes.new('st'); pts=[((.72 if i%2==0 else .36)*math.cos(i*P/5+P/2),(.72 if i%2==0 else .36)*math.sin(i*P/5+P/2)) for i in range(10)]; me.from_pydata([(x,y,3.6) for x,y in pts]+[(x,y,3.7) for x,y in pts],[],[tuple(range(10,20))]+[(i,(i+1)%10,10+(i+1)%10,10+i) for i in range(10)])
st=bpy.data.objects.new('st',me); sc.collection.objects.link(st); me.materials.append(cream); b=st.modifiers.new('b','BEVEL'); b.width=.05; b.segments=4; lid.append(st)
def plane(x,y,z,w,h,e,c,to=(0,0,1.8)):
    bpy.ops.mesh.primitive_plane_add(size=1,location=(x,y,z)); o=bpy.context.object; o.scale=(w,h,1); o.rotation_euler=(Vector(to)-Vector((x,y,z))).to_track_quat('-Z','Y').to_euler(); m=bpy.data.materials.new('e'); m.use_nodes=True; q=m.node_tree; q.nodes.clear(); a=q.nodes.new('ShaderNodeEmission'); a.inputs[0].default_value=(*c,1); a.inputs[1].default_value=e; u=q.nodes.new('ShaderNodeOutputMaterial'); q.links.new(a.outputs[0],u.inputs[0]); o.data.materials.append(m); o.visible_camera=False
for i in (-1,1):
    for j in (-1,1): plane(-6+i*.75,-6+i*.75,4.2+j*1.25,1.9,2.2,11,(1,.95,.87))
plane(7,-3.4,3,.9,5,9,(1,.74,.5)); plane(0,1,9,5,3,3,(.85,.92,1)); plane(-7,3,3,2,5,5,(.7,.85,1))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=[q for q in w.node_tree.nodes if q.type=='BACKGROUND'][0]; bg.inputs[0].default_value=(.62,.66,.74,1); bg.inputs[1].default_value=.5
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; E=math.radians(13); co.location=(0,-12*math.cos(E),1.85+12*math.sin(E)); co.rotation_euler=(Vector((0,0,1.85))-co.location).to_track_quat('-Z','Y').to_euler(); cam.type='ORTHO'; cam.ortho_scale=4.5
r=sc.render; r.resolution_x=840; r.resolution_y=1080; cam.sensor_fit='VERTICAL'; r.film_transparent=True; sc.view_settings.view_transform='Standard'; r.image_settings.color_mode='RGBA'
def shoot(p,s): sc.cycles.samples=s; r.filepath=f'{OUT}/{p}.png'; bpy.ops.render.render(write_still=True)
only=sys.argv[2:] or ['jar','lid']
if 'jar' in only:
    for o in lid: o.hide_render=True
    r.image_settings.file_format='OPEN_EXR'; sc.cycles.samples=64; r.filepath=f'{OUT}/jar.exr'; bpy.ops.render.render(write_still=True); r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
    import numpy as np; from PIL import Image; i=bpy.data.images.load(f'{OUT}/jar.exr'); a=np.array(i.pixels[:]).reshape(1080,840,4)[::-1]; c=np.clip(a[...,:3]*1.25,0,1)**.4545; al=np.clip(np.maximum(a[...,3]*.55,c.max(-1)**1.35),0,1); c=np.where(al[...,None]>0,np.clip(c/np.maximum(al[...,None],1e-4),0,1),1); Image.fromarray((np.dstack([c,al])*255+.5).astype('uint8')).save(f'{OUT}/jar.png')  # bright reflections stay bright on thin glass
if 'lid' in only:
    jar.hide_render=th.hide_render=True; T=24; r.use_border=r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=0,1,.66,1
    for o in lid: o.hide_render=False
    for f in (range(T) if 'one' not in only else [3]):
        for o in lid: o.rotation_euler=(0,0,-f/T*math.tau/5) # a fifth of a turn: then the star and the 20 grips are back where they were, so it loops. Seen from above it screws on clockwise
        shoot(f'lid{f:02d}',40)
from PIL import Image
if os.path.exists(f'{OUT}/jar.png'): Image.open(f'{OUT}/jar.png').save('art/sealed.webp',quality=86,method=6)
if os.path.exists(f'{OUT}/lid23.png'):
    im=[Image.open(f'{OUT}/lid{f:02d}.png') for f in range(24)]; a,b=im[0].size; s=Image.new('RGBA',(a*4,b*6))
    for i,q in enumerate(im): s.paste(q,(i%4*a,i//4*b))
    s=s.resize((3200,2100),Image.LANCZOS); s.save("art/lid.webp",quality=78,method=6); print(a,b,os.path.getsize('art/lid.webp'),os.path.getsize('art/sealed.webp'))
