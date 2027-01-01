# art/hats.webp: three party hats side by side, and art/party.webp: Pip wearing one (the final prize): python art/party.py OUT N renders hat N (0 to 2), without N it packs them (bpy, pillow)
import sys, math, os, random
OUT=sys.argv[1]
if len(sys.argv)>2:
    import bpy
    from mathutils import Vector
    N=int(sys.argv[2]); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=40; sc.cycles.use_denoising=True
    A,B,P=[((.95,.06,.26),(1,.72,.04),(1,.8,.08)),((.03,.34,.9),(.95,.95,.92),(1,.16,.36)),((.38,.1,.85),(.35,.95,.25),(.2,.9,.85))][N]
    def mat(c,r=.3):
        m=bpy.data.materials.new('m'); m.use_nodes=True; b=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Coat Weight'].default_value=.5; return m
    def obj(vs,fs,ms,idx):
        me=bpy.data.meshes.new('s'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('s',me); sc.collection.objects.link(o)
        for m in ms: me.materials.append(m)
        for p,i in zip(me.polygons,idx): p.use_smooth=True; p.material_index=i
        return o
    a,b=mat(A),mat(B); n,k=240,160; vs=[];fs=[];ix=[]
    for j in range(k+1):
        h=j/k; r=.66*(1-h)**.94+.015
        for i in range(n): t=i/n*math.tau; vs.append((r*math.cos(t),r*math.sin(t),h*1.62))
    for j in range(k):
        for i in range(n):
            fs.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i)); h=j/k; t=i/n
            if N==1: # dots, smaller toward the top
                row=h*5.2; q=math.floor(row); m=max(3,round(9*(1-(q+.5)/5.2))); u=(t*m+.5*(q%2))%1-.5; v=row%1-.5; ix.append(1 if math.hypot(u*math.tau*.66*(1-h)/m,v*.31)<.085*(1-h*.35) else 0)
            else: ix.append(1 if (t*2+h*(3.1 if N==0 else -2.6))%1<(.42) else 0)
    obj(vs,fs,[a,b],ix)
    random.seed(4+N); p=mat(P,.55)
    def fluff(c,r,m,s):
        for i in range(m):
            z=1-2*(i+.5)/m; t=i*2.39996; q=math.sqrt(1-z*z); bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=8,radius=s*random.uniform(.8,1.25),location=(c[0]+r*q*math.cos(t),c[1]+r*q*math.sin(t),c[2]+r*z)); o=bpy.context.object; o.data.materials.append(p); bpy.ops.object.shade_smooth()
    fluff((0,0,1.66),.14,70,.055)
    for i in range(46): t=i/46*math.tau; fluff((.66*math.cos(t),.66*math.sin(t),.02+.015*math.sin(i*2.4)),.035,5,.045)
    def area(x,y,z,s,e,c):
        l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=s; l.color=c; o=bpy.data.objects.new('a',l); sc.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(-Vector((x,y,z))).to_track_quat('-Z','Y').to_euler()
    area(-3,-4,5,2,360,(1,.95,.88)); area(4,-2,2,2,120,(1,.75,.55)); area(0,4,4,3,220,(.7,.85,1))
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=[q for q in w.node_tree.nodes if q.type=='BACKGROUND'][0]; bg.inputs[0].default_value=(.65,.6,.65,1); bg.inputs[1].default_value=.6
    cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.location=(0,-9,3.2); co.rotation_euler=(Vector((0,0,.86))-co.location).to_track_quat('-Z','Y').to_euler(); cam.type='ORTHO'; cam.ortho_scale=2.2
    r=sc.render; r.resolution_x=r.resolution_y=256; r.film_transparent=True; sc.view_settings.view_transform='Standard'; r.image_settings.color_mode='RGBA'; r.filepath=f'{OUT}/party{N}.png'; bpy.ops.render.render(write_still=True)
else:
    from PIL import Image
    H=[Image.open(f'{OUT}/party{i}.png').convert('RGBA') for i in range(3)]; im=Image.new('RGBA',(768,256)); [im.paste(h,(i*256,0)) for i,h in enumerate(H)]; im.save('art/hats.webp',quality=90)
    pal=Image.open('art/pals.webp').convert('RGBA'); n=pal.width//6; pip=pal.crop((0,0,n,pal.height)); im=Image.new('RGBA',(n,int(pal.height*1.42))); im.alpha_composite(pip,(0,im.height-pip.height)); h=H[0].rotate(-8,Image.BICUBIC); s=int(n*.72); h=h.resize((s,s),Image.LANCZOS); im.alpha_composite(h,(int(n*.52-s/2),0)); im.save('art/party.webp',quality=90)
