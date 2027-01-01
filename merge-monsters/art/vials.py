# The chapters' jars, one shape each, seen by lid.py's camera and closed with lid.py's lid (scaled to the neck). python art/vials.py OUT FONT.ttf NAME... [glass goo label book] (bpy, pillow; the font is Titan One)
# For every jar: vial-NAME.webp the glass (see-through, with its shine), goo-NAME.webp the jelly inside, lab-NAME.webp the paper label wrapped around it. Prints what seal.js needs to place the lid
import sys, os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT,FONT=sys.argv[1:3]; W=('glass','goo','label','book'); WHAT=[q for q in sys.argv[3:] if q in W] or W; NAMES=[q for q in sys.argv[3:] if q not in W]; SM=int(os.environ.get('SM','48')); A=ROOT+'/art'; sys.argv=['lid.py',OUT]; src=open(A+'/lid.py').read(); os.chdir(ROOT)
exec(src.split('jar=spin(outer,g)')[0]); exec('def plane('+src.split('def plane(')[1].split('def shoot')[0])
import numpy as np; from PIL import Image, ImageDraw, ImageFont
def neck(n,zt): return [(n,zt-.36),(n,zt-.1)]+arc(n-.03,zt-.03,.08,-P/2,P/2)+[(n-.1,zt-.02),(n-.12,zt-.2)]
def ball(r,cz,a,b,k=36,sq=1): return [(r*math.cos(a+(b-a)*i/k),cz+sq*r*math.sin(a+(b-a)*i/k)) for i in range(k+1)]
def soft(p,it=3):  # round the corners where two pieces meet
    for _ in range(it):
        q=[p[0]]
        for a,b in zip(p,p[1:]): q+=[(a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25),(a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75)]
        p=q+[p[-1]]
    return p
ac=math.acos
S={ # profile, neck radius, neck top, how high the goo stands, label: its middle, height, half its width as an angle
 'lean':([(0,0)]+arc(1.1,.4,.4,-P/2,0,16)+soft([(1.5,.42),(1.5,2.5),(1.36,2.84),(1.17,2.98)],3),1.17,3.3,2.2,(.88,.86,.86)),
 'round':([(0,.02),(.82,.02)]+ball(1.56,1.5,-ac(.86/1.56),ac(.8/1.56)),.78,3.3,1.95,(1.0,.8,.82)),
 'flask':([(0,0)]+arc(1.32,.3,.3,-P/2,.5)+soft([(1.56,.55),(.74,2.55),(.7,2.75)],2),.7,3.35,1.95,(.72,.74,.8)),
 'tall':([(0,0)]+arc(.76,.34,.34,-P/2,0,16)+soft([(1.1,.4),(1.1,2.9),(1.02,3.2),(.86,3.36)],3),.86,3.72,2.75,(.92,.86,1.12)),
 'mug':([(0,0)]+arc(.92,.34,.34,-P/2,0,16)+soft([(1.26,.4),(1.26,2.4),(1.16,2.7),(1.0,2.8)],3),1.0,3.14,2.1,(.86,.86,1.0)),
 'egg':([(0,0),(.78,0),(.8,.1),(.62,.2)]+[(1.46*math.sin(t)*(1-.16*(-math.cos(t))),1.62-1.5*math.cos(t)) for t in [P*(.16+.60*i/40) for i in range(41)]],.8,3.36,2.1,(1.12,.86,.9)),
 'twin':([(0,.02),(.8,.02)]+soft(ball(1.42,1.16,-ac(.9/1.42),.92,16)+ball(1.04,2.62,-.72,ac(.72/1.04),16),2),.72,3.72,1.95,(.86,.76,.9))}
C={'lean':('Odd jars','#ff8fc2','#e0336f'),'round':('Trick shots','#ffb27a','#ee6a22'),'flask':('Threes only','#a9ee8a','#3fae3a'),'tall':('One drop','#93ddff','#2f92dc'),'mug':('Special orders','#d3a8ff','#8a4be0'),'egg':('Handle with care','#ffc933','#f29d10'),'twin':('Mind benders','#86efe0','#129c90')} # the same colors as CHAPTERS
CE,SE=math.cos(math.radians(13)),math.sin(math.radians(13)); px=lambda r,z:(420+r*240,540-(z-1.85)*CE*240); lin=lambda h:tuple((int(h[i:i+2],16)/255)**2.2 for i in (1,3,5))
def at(p,z): # how wide the jar is at this height
    for (r0,z0),(r1,z1) in zip(p,p[1:]):
        if z0<=z<=z1 and z1>z0: return r0+(r1-r0)*(z-z0)/(z1-z0)
    return p[-1][0]
def nodes(m):
    m.use_nodes=True; n=m.node_tree; n.nodes.clear(); return n,(lambda t:n.nodes.new('ShaderNode'+t)),n.links.new
def shoot(f,s): sc.cycles.samples=s; r.image_settings.file_format='OPEN_EXR'; r.filepath=f'{OUT}/{f}.exr'; bpy.ops.render.render(write_still=True); i=bpy.data.images.load(r.filepath); a=np.array(i.pixels[:]).reshape(r.resolution_y,r.resolution_x,4)[::-1].copy(); bpy.data.images.remove(i); return a
gam=lambda c:np.clip(c,0,1)**.4545
# thick glass: its edge bends the light away, so it has a dark line with a bright one next to it, and a heavy foot
gg=bpy.data.materials.new('glass2'); n,N,L=nodes(gg); gs=N('BsdfGlossy'); gs.inputs['Roughness'].default_value=.015; tr=N('BsdfTransparent'); fr=N('Fresnel'); fr.inputs[0].default_value=1.5; ge=N('NewGeometry'); mm=N('MixRGB'); mm.inputs[2].default_value=(.0,.0,.0,1); L(ge.outputs['Backfacing'],mm.inputs[0]); L(fr.outputs[0],mm.inputs[1]); mx=N('MixShader'); L(mm.outputs[0],mx.inputs[0]); L(tr.outputs[0],mx.inputs[1]); L(gs.outputs[0],mx.inputs[2]); oo=N('OutputMaterial'); L(mx.outputs[0],oo.inputs[0])
fm=bpy.data.materials.new('edge'); n,N,L=nodes(fm); lw=N('LayerWeight'); lw.inputs[0].default_value=.5; em=N('Emission'); L(lw.outputs['Facing'],em.inputs[0]); oo=N('OutputMaterial'); L(em.outputs[0],oo.inputs[0]) # how much the glass turns away from us
def jelly(c1,c2,zt):
    m=bpy.data.materials.new('jelly'); m.use_nodes=True; n=m.node_tree; b=[q for q in n.nodes if q.type=='BSDF_PRINCIPLED'][0]; N=lambda t:n.nodes.new('ShaderNode'+t); L=n.links.new
    tc=N('NewGeometry'); se=N('SeparateXYZ'); L(tc.outputs['Position'],se.inputs[0]); rm=N('MapRange'); rm.inputs[1].default_value=0; rm.inputs[2].default_value=zt; L(se.outputs[2],rm.inputs[0]); mc=N('ValToRGB'); mc.color_ramp.elements[0].color=(*lin(c2),1); mc.color_ramp.elements[1].color=(*lin(c1),1); L(rm.outputs[0],mc.inputs[0]); L(mc.outputs[0],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.12; b.inputs['Coat Weight'].default_value=.6; b.inputs['Coat Roughness'].default_value=.04; b.inputs['Subsurface Weight'].default_value=.55; b.inputs['Subsurface Radius'].default_value=(1,.8,.8); b.inputs['Subsurface Scale'].default_value=.5
    L(mc.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=.16; return m
def book():
    pg=mat((.93,.86,.70),.8); cv=mat((.02,.10,.34),.45); gold=mat((1,.62,.16),.25,1)
    def bx(x,y,z,sx,sy,sz,m,b):
        bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z)); o=bpy.context.object; o.scale=(sx,sy,sz); bpy.ops.object.transform_apply(location=False,rotation=False); d=o.modifiers.new('b','BEVEL'); d.width=b; d.segments=4; o.data.materials.append(m)
    bx(.03,0,.19,1.9,1.5,.3,pg,.02); bx(0,0,.03,2,1.64,.07,cv,.03); bx(0,0,.35,2,1.64,.07,cv,.03); bx(0,-.80,.19,2,.08,.36,cv,.035) # its back is to us
    for x in (-.78,-.62,.62,.78): bx(x,-.845,.19,.05,.012,.37,gold,.004)
    bx(0,-.845,.19,.62,.012,.03,gold,.004)
    a=shoot('book',SM); al=a[...,3]; c=gam(a[...,:3]/np.maximum(al[...,None],1e-4)); im=Image.fromarray((np.dstack([c,al])*255+.5).clip(0,255).astype('uint8')); c=np.clip((c-.5)*1.25+.40,0,1); g_=c.mean(-1,keepdims=True); c=np.clip(g_+(c-g_)*1.7,0,1); im=Image.fromarray((np.dstack([c,al])*255+.5).clip(0,255).astype('uint8')); im.save('art/vial-book.webp',quality=88,method=6); print('book',im.getbbox(),flush=True)
def paper(nm): # the label: printed, a little worn
    t,c1,c2=C[nm]; w,h=900,420; im=Image.new('RGB',(w,h),'#fbf1da'); d=ImageDraw.Draw(im); rng=np.random.default_rng(4); d.rounded_rectangle((16,16,w-17,h-17),34,outline=c2,width=16); d.rounded_rectangle((42,42,w-43,h-43),20,outline=c2,width=4)
    ws=t.split(); ln=[t] if len(t)<9 else min(([' '.join(ws[:k]),' '.join(ws[k:])] for k in range(1,len(ws))),key=lambda q:max(map(len,q))); z=190
    while True:
        f=ImageFont.truetype(FONT,z); bb=[d.textbbox((0,0),q,font=f) for q in ln]
        if max(b[2]-b[0] for b in bb)<w-130 and z*.94*len(ln)<h-76: break
        z-=4
    for i,q in enumerate(ln): d.text((w/2,h/2+(i-(len(ln)-1)/2)*z*.94),q,font=f,fill='#33141f',anchor='mm')
    a=np.asarray(im,np.float32)*(1+rng.normal(0,.012,(h,w,1))); im=Image.fromarray(a.clip(0,255).astype('uint8')); p=f'{OUT}/paper-{nm}.png'; m=Image.new('L',(w,h),0); ImageDraw.Draw(m).rounded_rectangle((0,0,w-1,h-1),48,fill=255); im.putalpha(m); im.save(p); return p
base=set(bpy.data.objects)
for nm in NAMES or S:
    p,n_,zt,fill,(lz,lh,la)=S[nm]; prof=p+neck(n_,zt); txt=''
    def clear():
        for o in list(bpy.data.objects):
            if o not in base: bpy.data.objects.remove(o)
    if 'glass' in WHAT:
        ob=[spin(prof,gg,n=200)]; hv=[];hf=[];HN,HK=260,10
        for i in range(HN+1):
            q=i/HN; a=q*math.tau*1.75-P*.9; z=zt-.27+.2*q; w=.042*min(1,q*9,(1-q)*9)+.001
            for j in range(HK): e=j/HK*math.tau; rr=n_+.002+w*math.cos(e); hv.append((rr*math.cos(a),rr*math.sin(a),z+w*math.sin(e)*.9))
        for i in range(HN):
            for j in range(HK): hf.append((i*HK+j,(i+1)*HK+j,(i+1)*HK+(j+1)%HK,i*HK+(j+1)%HK))
        me=bpy.data.meshes.new('th'); me.from_pydata(hv,[],hf); th=bpy.data.objects.new('th',me); sc.collection.objects.link(th); me.materials.append(gg); ob.append(th)
        for q in me.polygons: q.use_smooth=True
        if nm=='mug': # its handle
            c=bpy.data.curves.new('h','CURVE'); c.dimensions='3D'; c.bevel_depth=.115; c.bevel_resolution=10; s=c.splines.new('BEZIER'); s.bezier_points.add(3)
            for b,(x,z) in zip(s.bezier_points,[(1.22,2.3),(1.56,2.05),(1.56,1.15),(1.22,.8)]): b.co=(x,0,z); b.handle_left_type=b.handle_right_type='AUTO'
            o=bpy.data.objects.new('h',c); sc.collection.objects.link(o); c.materials.append(gg); ob.append(o)
        a=shoot(nm,SM); shine=a[...,:3]*1.15
        for o in ob: o.data.materials.clear(); o.data.materials.append(fm)
        bpy.data.objects.remove(th); ob=[o for o in ob if o.name!='th'] if False else ob[:1]+ob[2:]
        vt=sc.view_settings.view_transform; f=shoot(nm+'-e',24); cov=f[...,3]; e=np.clip(f[...,0]/np.maximum(cov,1e-4),0,1)
        rim=np.clip((e-.62)/.3,0,1); rim=rim*rim*(3-2*rim); hi=np.exp(-((e-.70)/.085)**2); dk=np.clip((e-.84)/.12,0,1) # a bright line just inside a darker outline
        lum=shine.max(-1); sp=np.clip(lum,0,1.2)**.62; k=np.clip((lum-.4)/.4,0,1); k=k*k*(3-2*k); sp=sp*(.42+.68*k) # lamps are bright, the room only a hint
        al=1-(1-np.clip(sp,0,.96))*(1-.34*hi)*(1-.5*dk)*(1-.04*cov); al=al*np.clip(cov*1.0,0,1); tot=np.clip(sp,0,.96)+.34*hi+.04; white=np.stack([np.full_like(e,1.),np.full_like(e,.985),np.full_like(e,.96)],-1); dark=np.array(lin(C[nm][2]))**.4545*.55+.22
        k=np.clip(.5*dk/(tot+.5*dk+1e-5),0,1)[...,None]; c=white*(1-k)+dark*k; Image.fromarray((np.dstack([c,al])*255+.5).clip(0,255).astype('uint8')).save(f'art/vial-{nm}.webp',quality=86,method=6); clear()
    if 'goo' in WHAT: # the jelly: a little smaller than the glass, with a soft lip where it climbs the wall, and bubbles
        q=[(max(0,a-.085),b+.085*max(0,1-b/.7)) for a,b in p if b<fill and not(nm=='egg' and b<.25)]; R=at(p,fill)-.085
        if nm=='egg': q=[(0,.3)]+q
        q=q+[(R,fill-.02),(R-.015,fill+.035),(R-.06,fill+.035),(R-.16,fill-.02),(R-.3,fill-.035),(R*.4,fill-.03),(0,fill-.02)]; jm=jelly(*C[nm][1:],fill); spin(q,jm,n=180); lip=jelly('#ffffff',C[nm][1],fill); spin(arc(R-.03,fill+.02,.034,0,math.tau,12),lip,n=180); rng=np.random.default_rng(len(nm)*7+3)
        bm=jelly('#ffffff',C[nm][1],fill)
        for i in range(26):
            th=rng.uniform(-P*.95,-P*.05); z=rng.uniform(.3,fill-.12); rr=at(p,z)-.1; s=rng.uniform(.02,.06); bpy.ops.mesh.primitive_uv_sphere_add(radius=s,location=(rr*math.cos(th),rr*math.sin(th),z)); o=bpy.context.object; o.data.materials.append(bm); bpy.ops.object.shade_smooth()
        for i in range(7):
            th=rng.uniform(-P,P); rr=R*rng.uniform(.3,.92); s=rng.uniform(.04,.1); bpy.ops.mesh.primitive_uv_sphere_add(radius=s,location=(rr*math.cos(th),rr*math.sin(th),fill-.03)); o=bpy.context.object; o.data.materials.append(bm); bpy.ops.object.shade_smooth()
        a=shoot(nm+'-g',SM); al=a[...,3]; c=gam(a[...,:3]/np.maximum(al[...,None],1e-4)*1.05); Image.fromarray((np.dstack([c,al])*255+.5).clip(0,255).astype('uint8')).save(f'art/goo-{nm}.webp',quality=84,method=6); clear()
    if 'label' in WHAT:
        U,V=48,16; vs=[];uv=[]
        for j in range(V+1):
            for i in range(U+1):
                u,v=i/U,j/V; z=lz+(v-.5)*lh+(u-.5)*.0; a=-P/2+(u-.5)*2*la*at(p,lz)/max(at(p,z),.3); rr=at(p,z)+.02; vs.append((rr*math.cos(a),rr*math.sin(a),z+(u-.5)*.13)); uv.append((u,v))
        me=bpy.data.meshes.new('l'); me.from_pydata(vs,[],[(j*(U+1)+i,j*(U+1)+i+1,(j+1)*(U+1)+i+1,(j+1)*(U+1)+i) for j in range(V) for i in range(U)]); l=me.uv_layers.new()
        for lp in me.loops: l.data[lp.index].uv=uv[lp.vertex_index]
        for q in me.polygons: q.use_smooth=True
        o=bpy.data.objects.new('l',me); sc.collection.objects.link(o); m=bpy.data.materials.new('pp'); m.use_nodes=True; b=[q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'][0]; t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(paper(nm)); m.node_tree.links.new(t.outputs[0],b.inputs['Base Color']); m.node_tree.links.new(t.outputs[1],b.inputs['Alpha']); b.inputs['Roughness'].default_value=.5; me.materials.append(m)
        a=shoot(nm+'-l',SM); al=a[...,3]; c=gam(a[...,:3]/np.maximum(al[...,None],1e-4)*1.3); im=Image.fromarray((np.dstack([c,al])*255+.5).clip(0,255).astype('uint8')); im.save(f'art/lab-{nm}.webp',quality=90,method=6); bb=im.getbbox(); txt=f'label middle {(bb[0]+bb[2])/16.8:.1f}% {(bb[1]+bb[3])/21.6:.1f}%'; clear()
    print(nm,'lid',round(n_/1.17,3),'down',round((3.3-zt)*CE/4.5*100,2),'goo',round(px(0,fill)[1]/10.8,1),txt,flush=True)
if 'book' in WHAT and not NAMES: book()
