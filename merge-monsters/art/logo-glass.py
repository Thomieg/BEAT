# Renders "Jar of" out of the jar's own glass, standing in the jar's own room (scene.py), then lifts each letter off the background.
# python logo-glass.py OUTDIR WIDTH SAMPLES FONT.ttf   (same frame as logo.py, so logo-pack.py can put them together)
import sys, os, json, math, numpy as np
OUT,W,SPP,FONT=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),os.path.abspath(sys.argv[4]); A=os.path.dirname(os.path.abspath(__file__)); H=round(W*.54)
sys.argv=['scene.py',OUT,'1',str(SPP)]; exec(open(A+'/scene.py').read().split("def shoot(name)")[0])  # room, lights, glass and camera
back.hide_render=front.hide_render=True; KIDS=set(sc.objects); roomH=globals()['H']
src=open(A+'/logo.py').read(); exec(src[src.index("from fontTools.ttLib"):src.index("OUT,W,SPP,FONT=")]); rng=np.random.default_rng(7); exec(src[src.index("f=TTFont(FONT)"):src.index("# ---- sweets")]); H=round(W*.54)
SC=.67; UNIT=9.57; Y0=8.4; Z0=2.0
def put(txt,size,cx,cy,gap,rot,dy):
    ls=[letter(ch,size,.2,wall=.062,pane=True) for ch in txt]; w=sum(l[1] for l in ls)+gap*(len(ls)-1); x=cx-w/2; r=[]
    for i,(o,lw,lh) in enumerate(ls):
        o.location=P((x+lw/2)*SC,Y0+(cy+dy[i]-.2)*SC,Z0); o.rotation_euler=(math.pi/2,-math.radians(rot[i]),0); o.scale=(SC,)*3; o.modifiers['s'].iterations=30; o.data.materials.append(glass); x+=lw+gap; r.append(o)
    return r
L=put('JAR',1.85,-1.23,1.5,.13,[7,-3,5],[-.04,.05,-.03])+put('of',1.42,1.93,1.54,.13,[-7,6],[0,-.03])
bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as see
from PIL import Image
r=sc.render; r.resolution_y=1800; r.resolution_x=2400; a=see(sc,co,P(-.5,Y0,Z0)); b=see(sc,co,P(.5,Y0,Z0)); k=(W/UNIT/SC)/((b.x-a.x)*2400); r.resolution_x=round(2400*k); r.resolution_y=round(1800*k); RX,RY=r.resolution_x,r.resolution_y; mid=see(sc,co,P(0,Y0,Z0)); r.use_border=r.use_crop_to_border=True
cam.dof.focus_distance=(co.location-P(0,Y0,Z0)).length; r.image_settings.color_mode='RGB'
flat=bpy.data.materials.new('flat'); flat.use_nodes=True; n=flat.node_tree; n.nodes.clear(); e=n.nodes.new('ShaderNodeEmission'); o=n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(e.outputs[0],o.inputs[0])
def snap(name): r.filepath=f'{OUT}/_{name}.png'; bpy.ops.render.render(write_still=True); return np.asarray(Image.open(r.filepath).convert('RGBA')).astype(float)/255
where=json.load(open(OUT+'/where.json')) if os.path.exists(OUT+'/where.json') else {}
for i,o in enumerate(L):
    for q in L: q.hide_render=q is not o
    v=[see(sc,co,o.matrix_world@Vector(c)) for c in o.bound_box]; x0=math.floor(min(q.x for q in v)*RX)-8; x1=math.ceil(max(q.x for q in v)*RX)+8; y0=math.floor(min(q.y for q in v)*RY)-8; y1=math.ceil(max(q.y for q in v)*RY)+8
    r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=x0/RX,x1/RX,y0/RY,y1/RY
    C=snap('with')[...,:3]; o.hide_render=True; B=snap('without')[...,:3]; o.hide_render=False
    o.data.materials[0]=flat; r.film_transparent=True; r.image_settings.color_mode='RGBA'
    for q in KIDS: q.visible_camera=False
    M=snap('shape')[...,3:]; r.film_transparent=False; r.image_settings.color_mode='RGB'; o.data.materials[0]=glass
    for q in KIDS: q.visible_camera=True
    d=np.abs(C-B).max(-1,keepdims=True); a=np.clip(.16+d*2.6,0,1); col3=np.clip((C-(1-a)*B)/a*1.35+.03,0,1)  # a little brighter than the jar, for reading
    Image.fromarray((np.concatenate([col3,a*M],-1)*255+.5).astype('uint8')).save(f'{OUT}/{i}.png')
    dx=W/2-mid.x*RX; dy=H/2-mid.y*RY; where[str(i)]=((x0+dx)/W,(x1+dx)/W,(y0+dy)/H,(y1+dy)/H); json.dump(where,open(OUT+'/where.json','w'))
