# The chapters' jars, one shape each, all seen by lid.py's camera and closed with lid.py's lid (scaled to the neck): art/vial-NAME.webp (the glass), art/fill-NAME.webp (where the goo is, a mask), art/vial-book.webp. python art/vials.py OUT [NAME...] [goo: only the masks] (bpy, pillow). Prints what seal.js needs to place the lid
import sys, os
OUT=sys.argv[1]; NAMES=[q for q in sys.argv[2:] if q!='goo']; GOO='goo' in sys.argv; A=os.path.dirname(os.path.abspath(__file__)); sys.argv=['lid.py',OUT]; src=open(A+'/lid.py').read()
exec(src.split('jar=spin(outer,g)')[0]); exec('def plane('+src.split('def plane(')[1].split('def shoot')[0])
import numpy as np; from PIL import Image, ImageDraw
def neck(n,zt): return [(n,zt-.36),(n,zt-.1)]+arc(n-.02,zt-.03,.07,-P/2,P/2)+[(n-.09,zt),(n-.11,zt-.2)]
def ball(r,cz,a,b,k=36,sq=1): return [(r*math.cos(a+(b-a)*i/k),cz+sq*r*math.sin(a+(b-a)*i/k)) for i in range(k+1)]
def soft(p,it=3):  # round the corners where two pieces meet
    for _ in range(it):
        q=[p[0]]
        for a,b in zip(p,p[1:]): q+=[(a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25),(a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75)]
        p=q+[p[-1]]
    return p
ac=math.acos
S={ # profile, neck radius, neck top, how high the goo stands
 'jar':(outer[:-3],1.17,3.3,2.05),
 'round':([(0,.02),(.82,.02)]+ball(1.56,1.5,-ac(.86/1.56),ac(.8/1.56)),.78,3.3,1.9),
 'flask':([(0,0)]+arc(1.32,.3,.3,-P/2,.5)+soft([(1.56,.55),(.74,2.55),(.7,2.75)],2),.7,3.35,1.75),
 'tall':([(0,0)]+arc(.82,.26,.26,-P/2,0)+[(1.08,.4),(1.08,2.95)]+arc(.82,2.95,.26,0,P/2*.75),.86,3.72,2.5),
 'mug':([(0,0)]+arc(.98,.26,.26,-P/2,0)+[(1.24,.4),(1.24,2.4)]+arc(.94,2.4,.3,0,P/2*.8),1.0,3.14,1.95),
 'egg':([(0,0),(.78,0),(.8,.1),(.62,.2)]+[(1.46*math.sin(t)*(1-.16*(-math.cos(t))),1.62-1.5*math.cos(t)) for t in [P*(.16+.60*i/40) for i in range(41)]],.8,3.36,1.95),
 'twin':([(0,.02),(.8,.02)]+soft(ball(1.42,1.16,-ac(.9/1.42),.92,16)+ball(1.04,2.62,-.72,ac(.72/1.04),16),2),.72,3.72,1.75)}
CE,SE=math.cos(math.radians(13)),math.sin(math.radians(13)); px=lambda r,z:(420+r*240,540-(z-1.85)*CE*240)
for nm in NAMES or [*S,'book']:
    if nm=='book':
        for (w,h,x,c,tn) in ((2.0,.34,0,(.10,.30,.52),.05),):
            pg=mat((.93,.86,.70),.8); pg.node_tree.nodes[0]; cv=mat(c,.35); made=[]
            def bx(x,y,z,sx,sy,sz,m,b):
                bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z)); o=bpy.context.object; o.scale=(sx,sy,sz); bpy.ops.object.transform_apply(location=False,rotation=False); d=o.modifiers.new('b','BEVEL'); d.width=b; d.segments=4; o.data.materials.append(m); made.append(o)
            bx(x,0,h/2,w-.12,1.5,h-.1,pg,.02); bx(x,0,.035,w,1.64,.07,cv,.03); bx(x,0,h-.035,w,1.64,.07,cv,.03); bx(x-w/2+.03,0,h/2,.1,1.64,h,cv,.05); bx(x+.2,-.83,h/2,.1,.02,h*.5,cv,.005)
        sc.cycles.samples=40; r.image_settings.file_format='PNG'; r.filepath=f'{OUT}/book.png'; bpy.ops.render.render(write_still=True); im=Image.open(f'{OUT}/book.png'); im.save('art/vial-book.webp',quality=86,method=6); print('book',im.getbbox()); continue
    p,n_,zt,fill=S[nm]; prof=p+neck(n_,zt); ob=[spin(prof,g)]
    hv=[];hf=[];HN,HK=260,10
    for i in range(HN+1):
        q=i/HN; a=q*math.tau*1.75-P*.9; z=zt-.27+.2*q; w=.042*min(1,q*9,(1-q)*9)+.001
        for j in range(HK): e=j/HK*math.tau; rr=n_+.002+w*math.cos(e); hv.append((rr*math.cos(a),rr*math.sin(a),z+w*math.sin(e)*.9))
    for i in range(HN):
        for j in range(HK): hf.append((i*HK+j,(i+1)*HK+j,(i+1)*HK+(j+1)%HK,i*HK+(j+1)%HK))
    me=bpy.data.meshes.new('th'); me.from_pydata(hv,[],hf); th=bpy.data.objects.new('th',me); sc.collection.objects.link(th); me.materials.append(g); ob.append(th)
    if nm=='mug': # its handle
        c=bpy.data.curves.new('h','CURVE'); c.dimensions='3D'; c.bevel_depth=.085; c.bevel_resolution=8; s=c.splines.new('BEZIER'); pts=[(1.2,2.2),(1.6,1.98),(1.6,1.1),(1.2,.78)]; s.bezier_points.add(3)
        for b,(x,z) in zip(s.bezier_points,pts): b.co=(x,0,z); b.handle_left_type=b.handle_right_type='AUTO'
        o=bpy.data.objects.new('h',c); sc.collection.objects.link(o); c.materials.append(g); ob.append(o)
    for o in ob:
        if o.type=='MESH':
            for q in o.data.polygons: q.use_smooth=True
    if not GOO:
     r.image_settings.file_format='OPEN_EXR'; sc.cycles.samples=40; r.filepath=f'{OUT}/{nm}.exr'; bpy.ops.render.render(write_still=True)
     i=bpy.data.images.load(f'{OUT}/{nm}.exr'); a=np.array(i.pixels[:]).reshape(1080,840,4)[::-1]; c=np.clip(a[...,:3]*1.25,0,1)**.4545; al=np.clip(np.maximum(a[...,3]*.55,c.max(-1)**1.35),0,1); c=np.where(al[...,None]>0,np.clip(c/np.maximum(al[...,None],1e-4),0,1),1); Image.fromarray((np.dstack([c,al])*255+.5).astype('uint8')).save(f'art/vial-{nm}.webp',quality=86,method=6)
    m=Image.new('L',(840,1080),0); d=ImageDraw.Draw(m); zs=[q[1] for q in p]; top=0
    for (r0,z0),(r1,z1) in zip(p,p[1:]):
        K=max(12,int(abs(z1-z0)/.008))
        for k in range(K):
            t=k/K; R0=r0+(r1-r0)*t-.1; Z=z0+(z1-z0)*t+.07
            if Z>fill or R0<=0 or nm=='egg' and Z<.27: continue
            x,y=px(0,Z); d.ellipse((x-R0*240,y-R0*240*SE,x+R0*240,y+R0*240*SE),fill=255); top=R0
    z=Image.new('RGBA',(840,1080),(255,255,255,0)); z.putalpha(m); z.resize((420,540),Image.LANCZOS).save(f'art/fill-{nm}.webp',quality=70,method=6)
    print(nm,'lid',round(n_/1.17,3),'down',round((3.3-zt)*CE/4.5*100,2),'goo',round(px(0,fill)[1]/10.8,1),'wide',round(top*480/8.4,1),flush=True)
    for o in ob: bpy.data.objects.remove(o)
