# Renders the title as real gummies: every letter is inflated from a font outline, then lit and traced in Cycles.
# python logo.py OUTDIR WIDTH SAMPLES FONT.ttf   writes one picture per letter (and four looks for the O), plus where each goes; logo-pack.py packs them
import bpy, math, sys, random, numpy as np
from mathutils import Vector
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.basePen import BasePen
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from skimage.measure import marching_cubes
OUT,W,SPP,FONT=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; random.seed(7); rng=np.random.default_rng(7)
sc.render.engine='CYCLES'; c=sc.cycles; c.samples=SPP; c.use_denoising=True; c.max_bounces=16; c.transmission_bounces=14; c.transparent_max_bounces=16; c.sample_clamp_indirect=8; c.caustics_refractive=True
sc.render.film_transparent=True; sc.render.resolution_x=W; sc.render.resolution_y=round(W*.54); sc.view_settings.view_transform='Standard'
def col(h):
    h=h.lstrip('#'); return tuple((lambda v:v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4)(int(h[i:i+2],16)/255) for i in (0,2,4))+(1,)
# ---- letters: outline -> filled picture -> inflated height -> closed mesh
f=TTFont(FONT); gs=f.getGlyphSet(); cm=f.getBestCmap(); U=f['head'].unitsPerEm
class Poly(BasePen):
    def __init__(s,g): super().__init__(g); s.c=[]
    def _moveTo(s,p): s.c.append([p])
    def _lineTo(s,p): s.c[-1].append(p)
    def _curveToOne(s,a,b,p):
        q=s.c[-1][-1]
        for i in range(1,13): t=i/12; u=1-t; s.c[-1].append(tuple(u**3*q[k]+3*u*u*t*a[k]+3*u*t*t*b[k]+t**3*p[k] for k in (0,1)))
def letter(ch,size,puff,fill=False,wall=0,parts=(),pane=False):
    p=Poly(gs); gs[cm[ord(ch)]].draw(p); k=size/U; pts=[[(x*k,y*k) for x,y in c] for c in p.c]; A=np.array(sum(pts,[])); lo,hi=A.min(0),A.max(0); R=90; pad=70 if parts else 14
    w,h=((hi-lo)*R).astype(int)+2*pad; m=np.zeros((h,w))
    for q in pts:
        im=Image.new('L',(w,h)); ImageDraw.Draw(im).polygon([((x-lo[0])*R+pad,(y-lo[1])*R+pad) for x,y in q],fill=1); a=np.array(im)
        m=np.abs(m-a)
    if fill: m=nd.binary_fill_holes(m).astype(float)
    m=(nd.gaussian_filter(m,3.2)>.47).astype(float)  # candy moulds have no sharp corners
    u=np.zeros((h,w))
    for _ in range(1500): u=(np.roll(u,1,0)+np.roll(u,-1,0)+np.roll(u,1,1)+np.roll(u,-1,1)+1)*.25*m
    H=np.sqrt(u); H=H/H.max(); H=np.tanh(H*1.05)/np.tanh(1.05)
    D=nd.distance_transform_edt(1-m); lump=nd.gaussian_filter(rng.standard_normal((h,w)),11); lump/=np.abs(lump).max(); H=H*(1+.10*lump)*puff*R
    if pane: e=np.clip(nd.gaussian_filter(nd.distance_transform_edt(m),2)/(.17*R),0,1); H=(np.sqrt(1-(1-e)**2)*.88+.12*np.sqrt(u/u.max()))*puff*R  # blown glass: a smooth flat front with round shoulders
    H=np.where(m>0,H,-D*1.2); H=nd.gaussian_filter(H,1.3); n=int(max(puff*1.25,.3 if parts else 0)*R)+4; z=np.arange(-n,n+1)
    V=H[...,None]-np.where(z>0,z,-z*1.25)[None,None]  # flatter at the back, like a poured sweet
    if parts:  # horns, ears and stalks melt into the letter; heights are measured from its top edge
        Y,X,Z=np.meshgrid((np.arange(h)-h/2)/R,(np.arange(w)-w/2)/R,z/R,indexing='ij'); T=(hi-lo)[1]/2; V=np.clip(V/R,-9,9).astype(np.float32)
        for a,b,ra,rb in parts:
            a=np.array(a,float); b=np.array(b,float); a[1]+=T; b[1]+=T; d=b-a; q=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1]+(Z-a[2])*d[2])/max(1e-6,d@d),0,1); f1=(ra+(rb-ra)*q)-np.sqrt((X-a[0]-d[0]*q)**2+(Y-a[1]-d[1]*q)**2+(Z-a[2]-d[2]*q)**2); k=.09; e=np.maximum(k-np.abs(V-f1),0)/k; V=np.maximum(V,f1)+e*e*k*.25
    v,fc,_,_=marching_cubes(V,0,step_size=2); v=np.c_[v[:,1]-w/2,v[:,0]-h/2,v[:,2]-n]/R
    if wall:  # hollow, like the jar: a second skin inside, facing in
        t=wall*R; I=nd.distance_transform_edt(m); J=nd.gaussian_filter(np.minimum(H-t,(I-t)*1.3),1.3); v2,f2,_,_=marching_cubes(J[...,None]-np.where(z>0,z,-z*1.25)[None,None],0,step_size=2); v2=np.c_[v2[:,1]-w/2,v2[:,0]-h/2,v2[:,2]-n]/R; fc=np.r_[fc,f2[:,::-1]+len(v)]; v=np.r_[v,v2]
    me=bpy.data.meshes.new(ch); me.from_pydata(v.tolist(),[],fc.tolist()); me.update(); o=bpy.data.objects.new(ch,me); sc.collection.objects.link(o)
    s=o.modifiers.new('s','SMOOTH'); s.factor=.5; s.iterations=9; me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.update()
    return o,(hi-lo)[0],(hi-lo)[1]
# ---- sweets
def nodes(name): m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); return m,nt,nt.nodes.new('ShaderNodeOutputMaterial')
def gummy(name,light,deep,dens=5,rough=.09,skin=None):
    m,nt,out=nodes(name); N=nt.nodes.new; L=nt.links.new
    tc=N('ShaderNodeTexCoord'); n1=N('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=5; n1.inputs['Detail'].default_value=3; n2=N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=46; n2.inputs['Detail'].default_value=2
    b1=N('ShaderNodeBump'); b1.inputs['Strength'].default_value=.35; b1.inputs['Distance'].default_value=.05; b2=N('ShaderNodeBump'); b2.inputs['Strength'].default_value=.22; b2.inputs['Distance'].default_value=.012
    for a,b in ((tc.outputs['Object'],n1.inputs['Vector']),(tc.outputs['Object'],n2.inputs['Vector']),(n1.outputs[0],b1.inputs['Height']),(n2.outputs[0],b2.inputs['Height']),(b1.outputs[0],b2.inputs['Normal'])): L(a,b)
    g=N('ShaderNodeBsdfPrincipled'); g.inputs['Base Color'].default_value=(1,1,1,1); g.inputs['Roughness'].default_value=rough; g.inputs['IOR'].default_value=1.36; g.inputs['Transmission Weight'].default_value=1
    s=N('ShaderNodeBsdfPrincipled'); s.inputs['Base Color'].default_value=col(light); s.inputs['Roughness'].default_value=.22; s.inputs['Subsurface Weight'].default_value=1; s.inputs['Subsurface Radius'].default_value=(1,1,1); s.inputs['Subsurface Scale'].default_value=.1; s.inputs['Coat Weight'].default_value=.6; s.inputs['Coat Roughness'].default_value=.06
    mx=N('ShaderNodeMixShader'); mx.inputs[0].default_value=.42; ab=N('ShaderNodeVolumeAbsorption'); ab.inputs['Color'].default_value=col(deep); ab.inputs['Density'].default_value=dens
    if skin:  # a pattern: more body, less see-through, so it stays crisp
        mx.inputs[0].default_value=.72; ab.inputs['Density'].default_value=1.2; mp=N('ShaderNodeMapping'); L(tc.outputs['Object'],mp.inputs[0]); rp=N('ShaderNodeValToRGB'); E=rp.color_ramp.elements
        if skin=='swirl': mp.inputs['Rotation'].default_value=(0,0,math.radians(68)); t=N('ShaderNodeTexWave'); t.inputs['Scale'].default_value=.85; t.inputs['Distortion'].default_value=1.6; t.inputs['Detail'].default_value=0; t.inputs['Detail Scale'].default_value=.8; L(mp.outputs[0],t.inputs['Vector']); L(t.outputs[1],rp.inputs[0]); st=[(.40,'#1b8df0'),(.50,'#f4fbff')]
        else: mp.inputs['Rotation'].default_value=(0,0,math.radians(-60)); mp.inputs['Location'].default_value=(.5,0,0); mp.inputs['Scale'].default_value=(.52,.52,.52); t=N('ShaderNodeTexGradient'); L(mp.outputs[0],t.inputs[0]); L(t.outputs[1],rp.inputs[0]); st={'pearl':[(.02,'#ffd84a'),(.26,'#ff8fae'),(.5,'#ff5fb4'),(.76,'#ff8fdc'),(.98,'#9fd8ff')],'ember':[(.0,'#ff9a1e'),(.3,'#f22a1c'),(.75,'#d8101e')]}[skin]
        for i,(q,h) in enumerate(st): e=E[i] if i<2 else E.new(q); e.position=q; e.color=col(h)
        L(rp.outputs[0],s.inputs['Base Color']); L(rp.outputs[0],g.inputs['Base Color'])
        if skin=='ember': mp.inputs['Rotation'].default_value=(0,0,math.radians(-90)); L(rp.outputs[0],s.inputs['Emission Color']); s.inputs['Emission Strength'].default_value=.12
    L(b2.outputs[0],g.inputs['Normal']); L(b2.outputs[0],s.inputs['Normal']); L(b1.outputs[0],s.inputs['Coat Normal']); L(g.outputs[0],mx.inputs[1]); L(s.outputs[0],mx.inputs[2]); L(mx.outputs[0],out.inputs[0]); L(ab.outputs[0],out.inputs[1]); return m
def plain(name,c,rough=.08,trans=0,emit=0):
    m,nt,out=nodes(name); b=nt.nodes.new('ShaderNodeBsdfPrincipled'); b.name='Principled BSDF'; b.inputs['Base Color'].default_value=col(c); b.inputs['Roughness'].default_value=rough; b.inputs['Transmission Weight'].default_value=trans; b.inputs['Coat Weight'].default_value=0 if trans else .8; b.inputs['Emission Color'].default_value=col(c); b.inputs['Emission Strength'].default_value=emit; nt.links.new(b.outputs[0],out.inputs[0]); return m
SUG=plain('sugar','#ffffff',.12,.55,.05)
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,-90)); grain=bpy.context.object; grain.data.materials.append(SUG)
def sugar(o,count,lo=.014,hi=.032):  # crystals pressed into the front, thicker in places
    dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg).to_mesh(); e.calc_loop_triangles(); T=np.array([t.vertices for t in e.loop_triangles]); V=np.array([v.co for v in e.vertices]); a,b,c3=V[T[:,0]],V[T[:,1]],V[T[:,2]]; n=np.cross(b-a,c3-a); ar=np.linalg.norm(n,axis=1)
    pr=ar*(n[:,2]/np.maximum(ar,1e-9)>-.25); i=rng.choice(len(T),count,p=pr/pr.sum()); r=rng.random((count,2)); fl=r.sum(1)>1; r[fl]=1-r[fl]; P=a[i]+(b-a)[i]*r[:,:1]+(c3-a)[i]*r[:,1:]
    for q in P:
        g=bpy.data.objects.new('g',grain.data); s=random.uniform(lo,hi); g.scale=(s,s*random.uniform(.7,1.3),s); g.rotation_euler=[random.uniform(0,3) for _ in 'xyz']; g.parent=o; g.location=q; sc.collection.objects.link(g)
def sphere(r,loc,m,par=None,sc3=(1,1,1),rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,segments=64,ring_count=32,location=loc,rotation=rot); o=bpy.context.object; o.scale=sc3; o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); o.data.materials.append(m); o.parent=par; return o
def eye(par,x,y,z,r,look=(0,0),iris='#1fb7c9',shut=False,lid=None):
    e=bpy.data.objects.new('eye',None); sc.collection.objects.link(e); e.parent=par; e.location=(x,y,z); sphere(r,(0,0,0),plain('w','#fffaf0',.05,0,.14),e)
    p=bpy.data.objects.new('p',None); sc.collection.objects.link(p); p.parent=e; p.rotation_euler=(-look[1],look[0],0)
    sphere(r*.60,(0,0,r*.48),plain('i',iris,.1),p,(1,1,.93)); sphere(r*.36,(0,0,r*.755),plain('k','#12061a',.04),p,(1,1,.95)); sphere(r*.10,(-r*.15,r*.17,r*1.075),plain('h','#ffffff',.2,0,1.5),p)
    if shut: sphere(r*1.13,(0,0,0),lid,e)
C=[('#f0202c','#ff2a30'),('#ff8a10','#ff9018'),('#ffd414','#ffdc18'),('#5ccc1c','#5ce028'),('#12b4e8','#1cc0f8'),('#9a3cf0','#a850ff'),('#ff48ac','#ff50b4')]
def word(txt,size,cx,cy,gap,rot,dy,mats,puff,grains=0,z=0,fill='',wall=0,parts=None):
    ls=[letter(ch,size,puff,ch in fill,wall,parts[i] if parts else ()) for i,ch in enumerate(txt)]; w=sum(l[1] for l in ls)+gap*(len(ls)-1); x=cx-w/2; r=[]
    for i,(o,lw,lh) in enumerate(ls):
        o.location=(x+lw/2,cy+dy[i],z+(i%2)*.06); o.rotation_euler=(math.radians(-6+3*(i%3)),math.radians([5,-4,3,-6,4,0,-5][i%7]),math.radians(rot[i])); o.data.materials.append(mats[i]); x+=lw+gap
        if grains: sugar(o,int(grains*lw*lh))
        r.append((o,lw,lh))
    return r
# each letter is one of the monsters
two=lambda f:[f(-1),f(1)]; P=[
  [((-.52,-.12,0),(-.55,.1,0),.13,.085)],  # Fizzbang: a stub for the fuse
  [((-.12,-.12,0),(-.2,.2,.02),.085,.05),((-.22,.25,.02),(-.22,.26,.02),.115,.115),((.24,-.12,0),(.33,.2,.02),.085,.05),((.35,.25,.02),(.35,.26,.02),.115,.115)],  # Bobo
  [((0,-.1,0),(0,.32,0),.15,.035),*two(lambda s:((s*.15,-.12,0),(s*.29,.2,0),.12,.03))],  # Zizi
  [((-.3,-.12,.04),(-.33,.14,.08),.13,.11),((.17,-.12,.04),(.2,.14,.08),.13,.11)],  # Snork
  [((-.2,-.14,0),(.02,.14,0),.25,.14),((.02,.14,0),(-.14,.36,0),.13,.05),((-.19,.4,0),(-.19,.41,0),.055,.055)],  # Twizz
  [*two(lambda s:((s*.46,-.16,0),(s*.47,-.15,0),.23,.23)),*two(lambda s:((s*.3,-1.36,.08),(s*.31,-1.37,.08),.17,.17))],  # Mumble
  [((.02,.02,0),(.02,.03,0),.16,.16),((.08,.25,0),(.08,.26,0),.09,.09)]]  # Whoops
C=[('#e01420','#ff2a30','ember'),C[1],C[2],C[3],('#2a98f0','#8fd0ff','swirl'),('#7a48f0','#8a5aff'),('#ff48ac','#ffb0dc','pearl')]
big=word('WEIRDOS',2.0,0,-.72,.05,[6,-4,4,-5,5,0,-7],[-.05,.05,-.04,.04,-.05,.02,-.05],[gummy('g%d'%i,q[0],q[1],skin=q[2] if len(q)>2 else None) for i,q in enumerate(C)],.34,parts=P)
def seat(l,x,y):  # height of the letter's front at a spot
    dg=bpy.context.evaluated_depsgraph_get(); hit,at,_n,_i=l[0].evaluated_get(dg).ray_cast(Vector((x,y,3)),(0,0,-1)); return at.z if hit else 0
SUG.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=col('#d9c8ff'); sugar(big[5][0],2600,.009,.02)
O,ow,oh=big[5]; LID=plain('lid','#8a52f0',.2); looks={}
for k,l in (('open',(-.12,-.06)),('left',(-.5,.05)),('right',(.45,-.25)),('shut',(0,0))):
    n=set(sc.objects); eye(O,0,0,.1,ow*.33,l,shut=k=='shut',lid=LID); looks[k]=set(sc.objects)-n
I,_,ih=big[2]
for x,y,q in ((0,.36,.125),(-.135,.13,.1),(.135,.13,.1)): eye(I,x,y,seat(big[2],x,y)-q*.35,q,(.1*(-1 if x>0 else 1),-.05),'#c02a86')
R4,_,rh=big[3]
for x in (-.34,.21): eye(R4,x,rh/2+.2,.12,.165,(.12,-.12),'#8a4e12')
W0,_,wh=big[0]; cu=bpy.data.curves.new('fuse','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.036; cu.bevel_resolution=5; sp=cu.splines.new('NURBS'); sp.points.add(3); sp.use_endpoint_u=True; sp.order_u=4
for q,c4 in zip(sp.points,[(-.55,wh/2+.08,0),(-.55,wh/2+.24,0),(-.44,wh/2+.33,.02),(-.33,wh/2+.27,.04)]): q.co=(*c4,1)
a=bpy.data.objects.new('fuse',cu); a.parent=W0; sc.collection.objects.link(a); cu.materials.append(plain('rope','#d9b98a',.7)); FIRE=plain('fire','#ffb020',.4,0,1.6); sphere(.062,(-.33,wh/2+.27,.05),plain('hot','#fff3b0',.4,0,2),W0)
for q in range(9):  # sparks
    t=q/9*math.tau+.2; m=.2 if q%2 else .14; bpy.ops.mesh.primitive_cone_add(radius1=.03,radius2=0,depth=m,location=(-.33+math.cos(t)*(.05+m/2),wh/2+.27+math.sin(t)*(.05+m/2),.05),rotation=(0,0,0)); o=bpy.context.object; o.rotation_euler=Vector((math.cos(t),math.sin(t),0)).to_track_quat('Z','Y').to_euler(); o.parent=W0; o.data.materials.append(FIRE)
# ---- bubbles
AIR=plain('air','#ffffff',.02,1); AIR.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=.8
for o,lw,lh in big:
    dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg)
    for _ in range(9):
        q=Vector((random.uniform(-.45,.45)*lw,random.uniform(-.45,.45)*lh,3)); hit,at,n,_i=e.ray_cast(q,(0,0,-1))
        if hit and at.z>.2: sphere(random.uniform(.018,.045),(at.x,at.y,at.z-random.uniform(.09,.16)),AIR,o)
# ---- light: soft window up left, warm fill, strong light from behind so the sweets glow
def area(loc,size,power,c='#ffffff',to=(0,0,0)):
    l=bpy.data.lights.new('l','AREA'); l.energy=power; l.size=size[0]; l.shape='RECTANGLE'; l.size_y=size[1]; l.color=col(c)[:3]; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
area((-3.5,5,6),(2.6,1.8),300); area((5,1,5),(1,4),60,'#ffe2c0'); area((0,3.5,-5),(9,3),360,'#fff2dc'); area((0,-4,-3),(9,2.5),190,'#ffd9c0')
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; nt.nodes.clear(); bg=nt.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value=col('#fff0e2'); bg.inputs[1].default_value=.6; wo2=nt.nodes.new('ShaderNodeOutputWorld'); lp=nt.nodes.new('ShaderNodeLightPath'); ma=nt.nodes.new('ShaderNodeMath'); ma.operation='MULTIPLY_ADD'; ma.inputs[1].default_value=1.0; ma.inputs[2].default_value=.6; nt.links.new(lp.outputs['Is Transmission Ray'],ma.inputs[0]); nt.links.new(ma.outputs[0],bg.inputs[1])  # sweets see a brighter room behind them, so they glow
nt.links.new(bg.outputs[0],wo2.inputs[0])
cam=bpy.data.cameras.new('c'); cam.lens=70; cam.sensor_width=36; co=bpy.data.objects.new('c',cam); co.location=(0,-.9,18.6); co.rotation_euler=(Vector((0,.2,0))-co.location).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(co); sc.camera=co
import json, os
ONLY=sys.argv[5].split(',') if len(sys.argv)>5 else None  # just these pictures, e.g. 0,1,2
from bpy_extras.object_utils import world_to_camera_view as see
sc.render.image_settings.color_mode='RGBA'; r=sc.render; r.use_border=r.use_crop_to_border=True; where={}; bpy.context.view_layer.update()
def family(o): return [o]+list(o.children_recursive)
def shoot(name,o,box=None):  # only this letter is seen; the others still colour its light
    mine=set(family(o)); X=[];Y=[]
    for q in sc.objects:
        if q.type in('MESH','CURVE'):
            q.visible_camera=q in mine
            if q in mine and not q.hide_render:
                for c8 in q.bound_box: v=see(sc,co,q.matrix_world@Vector(c8)); X.append(v.x); Y.append(v.y)
    b=box or (max(0,min(X)-.012),min(1,max(X)+.012),max(0,min(Y)-.02),min(1,max(Y)+.02)); r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=b; r.filepath=f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); where[name]=b; json.dump(where,open(f'{OUT}/where.json','w')); return b
def wear(k):
    for n,g in looks.items():
        for q in g: q.hide_render=n!=k
if os.path.exists(OUT+'/where.json'): where=json.load(open(OUT+'/where.json'))
wear('open')
for i,l in enumerate(big,5):  # 0-4 are the glass letters, from logo-glass.py
    if ONLY and str(i) not in ONLY: continue
    b=shoot(str(i),l[0]); ob=b if i==10 else (ob if i>10 else None)
for k in ('left','right','shut'):
    if ONLY and k not in ONLY: continue
    wear(k); shoot(k,O,ob)
