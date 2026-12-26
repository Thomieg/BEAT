extends Node3D
## The cave in real 3D: torchlight, shadows, fog and glow behind the 2D gameplay.
##
## The game still simulates in 2D pixels on one plane. This node mirrors that plane
## into 3D (1 px = S metres, the ground line GY = y 0, the play plane = z 0) and draws
## the cave, the knight's painted sprite and the serpent's beads in real light.
## The 3D camera looks straight at the play plane, so the 2D camera's framing maps onto
## it exactly and 2D effects (hit words, sparks, projectiles) still line up on top.

const S := 0.01
const GY := 452.0
const FOV := 40.0

var game  # main.gd
var active := false
var cam: Camera3D
var env: Environment
var root: Node3D  # rebuilt per scene
var knight_spr: Sprite3D
var knight_lamp: OmniLight3D
var beads := []  # MeshInstance3D pool, body beads
var lost_beads := []
var head: Node3D
var jaw: Node3D
var eyes := []
var eye_lamp: OmniLight3D
var collar: MeshInstance3D
var collar_mat: StandardMaterial3D
var collar_label: Label3D
var bead_mat: StandardMaterial3D
var skull_mat: StandardMaterial3D
var eye_mat: StandardMaterial3D
var torches := []  # [light, flame]
var orb_meshes := []
var spikes := []  # per bead: Node3D of gold spikes, shown once it turns MRSA
var base_emis := Color(0.25, 0.05, 0.4)
var arches := []
var t := 0.0

func to3(p: Vector2, z := 0.0) -> Vector3:
	return Vector3(p.x * S, (GY - p.y) * S, z)

func _ready() -> void:
	cam = Camera3D.new()
	cam.fov = FOV
	cam.keep_aspect = Camera3D.KEEP_HEIGHT
	cam.far = 80.0
	add_child(cam)
	var we := WorldEnvironment.new()
	env = Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.035, 0.012, 0.05)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.32, 0.2, 0.42)
	env.ambient_light_energy = 0.55
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure = 1.05
	env.glow_enabled = true
	env.glow_intensity = 0.6
	env.glow_bloom = 0.08
	env.glow_hdr_threshold = 1.1
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SCREEN
	env.fog_enabled = true
	env.fog_light_color = Color(0.22, 0.1, 0.3)
	env.fog_density = 0.045
	env.adjustment_enabled = true
	env.adjustment_contrast = 1.08
	env.adjustment_saturation = 1.1
	we.environment = env
	add_child(we)
	_build_actors()
	set_active(false)

func set_active(on: bool) -> void:
	active = on
	visible = on
	cam.current = on
	for c in get_children():
		if c is WorldEnvironment:
			c.environment = env if on else null

# --- materials -------------------------------------------------------------

func _mat(col: Color, rough := 0.85, metal := 0.0, emis := Color.BLACK, emis_e := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	m.metallic = metal
	if emis_e > 0.0:
		m.emission_enabled = true
		m.emission = emis
		m.emission_energy_multiplier = emis_e
	return m

var _rock_mat: StandardMaterial3D
func rock_mat() -> StandardMaterial3D:
	if _rock_mat == null:
		_rock_mat = _mat(Color(0.33, 0.24, 0.36), 0.92)
		var n := FastNoiseLite.new()
		n.frequency = 0.03
		n.fractal_octaves = 4
		var tex := NoiseTexture2D.new()
		tex.width = 256
		tex.height = 256
		tex.seamless = true
		tex.noise = n
		_rock_mat.albedo_texture = tex
		var nt := NoiseTexture2D.new()
		nt.width = 256
		nt.height = 256
		nt.seamless = true
		nt.as_normal_map = true
		nt.bump_strength = 6.0
		nt.noise = n
		_rock_mat.normal_enabled = true
		_rock_mat.normal_texture = nt
		_rock_mat.uv1_triplanar = true
		_rock_mat.uv1_scale = Vector3(0.6, 0.6, 0.6)
	return _rock_mat

func _mesh(mesh: Mesh, mat: Material, pos: Vector3, rot := Vector3.ZERO, scl := Vector3.ONE, parent: Node3D = null) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	mi.rotation = rot
	mi.scale = scl
	(parent if parent != null else root).add_child(mi)
	return mi

func _sphere(r: float, segs := 16) -> SphereMesh:
	var m := SphereMesh.new()
	m.radius = r
	m.height = r * 2.0
	m.radial_segments = segs
	m.rings = segs / 2
	return m

func _cone(r: float, h: float, sides := 7) -> CylinderMesh:
	var m := CylinderMesh.new()
	m.top_radius = 0.0
	m.bottom_radius = r
	m.height = h
	m.radial_segments = sides
	m.rings = 1
	return m

# --- the cave ----------------------------------------------------------------

## Builds the cave for a stretch of play plane width_px wide. tunnels: draw the three tunnel mouths at that x.
func build_cave(width_px: float, tunnels_x := -1.0) -> void:
	if root != null:
		root.queue_free()
	root = Node3D.new()
	add_child(root)
	torches.clear()
	arches.clear()
	var rng := RandomNumberGenerator.new()
	rng.seed = 7
	var w := width_px * S
	var rm := rock_mat()
	# floor and back wall
	var floor_m := PlaneMesh.new()
	floor_m.size = Vector2(w + 30.0, 30.0)
	_mesh(floor_m, rm, Vector3(w / 2.0, 0.0, -10.0))
	var wall := BoxMesh.new()
	wall.size = Vector3(w + 40.0, 14.0, 1.0)
	_mesh(wall, rm, Vector3(w / 2.0, 5.0, -9.0))
	var ceil_m := BoxMesh.new()
	ceil_m.size = Vector3(w + 40.0, 1.0, 16.0)
	_mesh(ceil_m, rm, Vector3(w / 2.0, 6.4, -4.0))
	# boulders along the back and sides
	var x := -6.0
	while x < w + 6.0:
		var r := rng.randf_range(0.9, 2.4)
		_mesh(_sphere(1.0, 9), rm, Vector3(x, r * 0.35, rng.randf_range(-8.0, -4.5)), Vector3(rng.randf(), rng.randf() * TAU, rng.randf()), Vector3(r * rng.randf_range(1.0, 1.6), r * rng.randf_range(0.6, 1.2), r))
		x += rng.randf_range(1.2, 2.6)
	# stalactites, some in the far dark and some right in front of the lens
	x = -4.0
	while x < w + 4.0:
		var h := rng.randf_range(0.8, 2.6)
		var z := rng.randf_range(-7.0, -1.0)
		_mesh(_cone(rng.randf_range(0.18, 0.45), h), rm, Vector3(x, 5.9 - h / 2.0, z), Vector3(PI, 0, 0))
		x += rng.randf_range(0.6, 1.6)
	x = -3.0
	while x < w + 3.0:
		var h2 := rng.randf_range(1.4, 3.2)
		_mesh(_cone(rng.randf_range(0.35, 0.7), h2), _mat(Color(0.05, 0.02, 0.06), 1.0), Vector3(x, 5.6 - h2 / 2.0 + 1.6, rng.randf_range(2.2, 3.2)), Vector3(PI, 0, 0))
		x += rng.randf_range(2.5, 5.0)
	# stalagmites and foreground rocks
	x = -2.0
	while x < w + 2.0:
		var h3 := rng.randf_range(0.6, 1.8)
		_mesh(_cone(rng.randf_range(0.25, 0.5), h3), rm, Vector3(x, h3 / 2.0, rng.randf_range(-6.0, -2.5)))
		x += rng.randf_range(1.5, 3.5)
	x = 0.0
	while x < w:
		_mesh(_sphere(1.0, 8), _mat(Color(0.04, 0.015, 0.05), 1.0), Vector3(x, -0.2, rng.randf_range(2.6, 3.4)), Vector3(0, rng.randf() * TAU, 0), Vector3(rng.randf_range(0.8, 1.6), rng.randf_range(0.4, 0.8), 0.8))
		x += rng.randf_range(3.0, 6.0)
	# glowing crystals
	var cm := _mat(Color(0.85, 0.45, 0.95), 0.2, 0.0, Color(0.9, 0.4, 1.0), 2.2)
	x = 1.0
	while x < w:
		var cl := Node3D.new()
		cl.position = Vector3(x, 0.0, rng.randf_range(-5.0, -2.0))
		root.add_child(cl)
		for i in rng.randi_range(3, 5):
			var cy := CylinderMesh.new()
			cy.top_radius = 0.02
			cy.bottom_radius = rng.randf_range(0.06, 0.12)
			cy.height = rng.randf_range(0.3, 0.8)
			cy.radial_segments = 6
			_mesh(cy, cm, Vector3(rng.randf_range(-0.2, 0.2), cy.height / 2.0 - 0.05, rng.randf_range(-0.15, 0.15)), Vector3(rng.randf_range(-0.5, 0.5), 0, rng.randf_range(-0.5, 0.5)), Vector3.ONE, cl)
		var cl_l := OmniLight3D.new()
		cl_l.light_color = Color(0.85, 0.45, 1.0)
		cl_l.light_energy = 0.8
		cl_l.omni_range = 2.5
		cl_l.position = Vector3(0, 0.5, 0.3)
		cl.add_child(cl_l)
		x += rng.randf_range(4.0, 7.0)
	# torches on the back rocks
	x = 1.5
	var i_t := 0
	while x < w - 0.5:
		var tp := Vector3(x, 2.2, -2.6)
		var stick := CylinderMesh.new()
		stick.top_radius = 0.05
		stick.bottom_radius = 0.03
		stick.height = 0.7
		_mesh(stick, _mat(Color(0.3, 0.18, 0.1)), tp, Vector3(0, 0, 0.25))
		var flame := _mesh(_sphere(0.12, 8), _mat(Color(1, 0.6, 0.2), 0.5, 0.0, Color(1.0, 0.55, 0.15), 6.0), tp + Vector3(-0.08, 0.45, 0), Vector3.ZERO, Vector3(1, 1.8, 1))
		var L := OmniLight3D.new()
		L.light_color = Color(1.0, 0.62, 0.3)
		L.light_energy = 2.4
		L.omni_range = 7.5
		L.omni_attenuation = 1.2
		L.position = tp + Vector3(-0.08, 0.6, 0.6)
		L.shadow_enabled = i_t % 2 == 0
		root.add_child(L)
		torches.append([L, flame])
		var embers := CPUParticles3D.new()
		embers.amount = 10
		embers.lifetime = 1.4
		embers.mesh = _sphere(0.015, 4)
		embers.material_override = _mat(Color(1, 0.7, 0.3), 0.5, 0.0, Color(1, 0.6, 0.2), 5.0)
		embers.direction = Vector3(0, 1, 0)
		embers.spread = 25.0
		embers.initial_velocity_min = 0.3
		embers.initial_velocity_max = 0.8
		embers.gravity = Vector3(0, 0.2, 0)
		embers.position = tp + Vector3(-0.08, 0.6, 0)
		root.add_child(embers)
		x += 4.2
		i_t += 1
	# dust drifting through the light
	var dust := CPUParticles3D.new()
	dust.amount = 140
	dust.lifetime = 9.0
	dust.preprocess = 9.0
	dust.mesh = _sphere(0.012, 4)
	dust.material_override = _mat(Color(0.9, 0.8, 1.0), 0.5, 0.0, Color(0.8, 0.6, 1.0), 1.6)
	dust.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	dust.emission_box_extents = Vector3(w / 2.0 + 2.0, 2.5, 3.0)
	dust.position = Vector3(w / 2.0, 2.5, -1.0)
	dust.direction = Vector3(1, 0.2, 0)
	dust.spread = 180.0
	dust.initial_velocity_min = 0.02
	dust.initial_velocity_max = 0.12
	dust.gravity = Vector3.ZERO
	root.add_child(dust)
	# a faint cold shaft from a crack above
	var moon := DirectionalLight3D.new()
	moon.light_color = Color(0.55, 0.6, 1.0)
	moon.light_energy = 0.25
	moon.rotation = Vector3(-1.0, 0.4, 0)
	root.add_child(moon)
	if tunnels_x >= 0.0:
		_build_tunnels(tunnels_x)

func _build_tunnels(cx_px: float) -> void:
	var rm := rock_mat()
	var void_m := _mat(Color(0, 0, 0), 1.0)
	for i in 3:
		var cx := (cx_px + (i - 1) * 230.0) * S
		var arch := Node3D.new()
		arch.position = Vector3(cx, 0.0, -1.2)
		root.add_child(arch)
		var tor := TorusMesh.new()
		tor.inner_radius = 0.62
		tor.outer_radius = 0.92
		tor.rings = 24
		tor.ring_segments = 8
		_mesh(tor, rm, Vector3(0, 0.9, 0), Vector3(PI / 2.0, 0, 0), Vector3(1, 1, 1.3), arch)
		var hole := CylinderMesh.new()
		hole.top_radius = 0.66
		hole.bottom_radius = 0.66
		hole.height = 0.1
		_mesh(hole, void_m, Vector3(0, 0.9, -0.05), Vector3(PI / 2.0, 0, 0), Vector3(1, 1, 1), arch)
		var lab := Label3D.new()
		lab.text = ["I", "II", "III"][i]
		lab.font = game.f_roman
		lab.font_size = 64
		lab.pixel_size = 0.006
		lab.modulate = Color(1.0, 0.85, 0.4)
		lab.position = Vector3(0, 2.0, 0.2)
		arch.add_child(lab)
		var heart := _mesh(_sphere(0.14, 10), _mat(Color(0.8, 0.1, 0.15), 0.4, 0.0, Color(1, 0.15, 0.2), 3.0), Vector3(0, 2.35, 0.2), Vector3.ZERO, Vector3.ONE, arch)
		heart.visible = false
		arches.append(heart)

func show_found_tunnel(i: int) -> void:
	for j in arches.size():
		arches[j].visible = j == i

# --- the knight and the serpent ---------------------------------------------

func _build_actors() -> void:
	knight_spr = Sprite3D.new()
	knight_spr.centered = false
	knight_spr.shaded = true
	knight_spr.double_sided = true
	knight_spr.alpha_cut = SpriteBase3D.ALPHA_CUT_DISCARD
	knight_spr.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	knight_spr.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(knight_spr)
	knight_lamp = OmniLight3D.new()
	knight_lamp.light_color = Color(1.0, 0.85, 0.7)
	knight_lamp.light_energy = 1.5
	knight_lamp.omni_range = 3.5
	add_child(knight_lamp)
	bead_mat = _mat(Color(0.42, 0.17, 0.66), 0.32, 0.15)
	bead_mat.rim_enabled = true
	bead_mat.rim = 0.6
	bead_mat.rim_tint = 0.4
	bead_mat.clearcoat_enabled = true
	bead_mat.clearcoat = 0.8
	bead_mat.emission_enabled = true
	bead_mat.emission = Color(0.25, 0.05, 0.4)
	bead_mat.emission_energy_multiplier = 0.4
	for i in 17:
		var mi := MeshInstance3D.new()
		mi.mesh = _sphere(1.0, 20)
		mi.material_override = bead_mat
		mi.visible = false
		add_child(mi)
		beads.append(mi)
	for i in 17:
		var mi2 := MeshInstance3D.new()
		mi2.mesh = _sphere(1.0, 12)
		mi2.material_override = bead_mat
		mi2.visible = false
		add_child(mi2)
		lost_beads.append(mi2)
	# head: skull, snout, jaw with teeth, spines, glowing eyes, the gold M-protein collar
	head = Node3D.new()
	add_child(head)
	skull_mat = _mat(Color(0.48, 0.22, 0.72), 0.35, 0.1)
	skull_mat.rim_enabled = true
	skull_mat.rim = 0.5
	skull_mat.emission_enabled = true
	skull_mat.emission = Color(0.25, 0.05, 0.4)
	skull_mat.emission_energy_multiplier = 0.4
	var hm := Node3D.new()
	hm.name = "Body"
	head.add_child(hm)
	_mesh(_sphere(1.0, 20), skull_mat, Vector3(0, 0.1, 0), Vector3.ZERO, Vector3(1.1, 0.95, 0.9), hm)
	var snout := CapsuleMesh.new()
	snout.radius = 0.42
	snout.height = 1.6
	_mesh(snout, skull_mat, Vector3(0.95, 0.05, 0), Vector3(0, 0, PI / 2.0 + 0.12), Vector3(1, 1, 0.9), hm)
	var tooth_m := _mat(Color(0.96, 0.92, 0.82), 0.4)
	for i in 4:
		_mesh(_cone(0.07, 0.22, 5), tooth_m, Vector3(0.6 + i * 0.22, -0.32, 0.22), Vector3(PI, 0, 0), Vector3.ONE, hm)
		_mesh(_cone(0.07, 0.22, 5), tooth_m, Vector3(0.6 + i * 0.22, -0.32, -0.22), Vector3(PI, 0, 0), Vector3.ONE, hm)
	var spine_m := _mat(Color(0.25, 0.08, 0.38), 0.5)
	for i in 3:
		_mesh(_cone(0.13, 0.75, 6), spine_m, Vector3(-0.35 - i * 0.28, 0.85 - i * 0.12, 0), Vector3(0, 0, 0.7 + i * 0.25), Vector3.ONE, hm)
	jaw = Node3D.new()
	jaw.position = Vector3(0.2, -0.3, 0)
	hm.add_child(jaw)
	var jm := CapsuleMesh.new()
	jm.radius = 0.28
	jm.height = 1.5
	_mesh(jm, _mat(Color(0.36, 0.15, 0.55), 0.5), Vector3(0.6, -0.1, 0), Vector3(0, 0, PI / 2.0 - 0.1), Vector3(1, 0.7, 1.1), jaw)
	for i in 4:
		_mesh(_cone(0.06, 0.2, 5), tooth_m, Vector3(0.45 + i * 0.22, 0.12, 0.18), Vector3.ZERO, Vector3.ONE, jaw)
	eye_mat = _mat(Color(1, 0.85, 0.3), 0.3, 0.0, Color(1, 0.8, 0.25), 4.0)
	for zz in [0.62, -0.62]:
		eyes.append(_mesh(_sphere(0.16, 10), eye_mat, Vector3(0.45, 0.45, zz), Vector3.ZERO, Vector3(1, 0.7, 0.6), hm))
	eye_lamp = OmniLight3D.new()
	eye_lamp.light_energy = 1.2
	eye_lamp.omni_range = 3.0
	eye_lamp.position = Vector3(0.9, 0.5, 0.9)
	hm.add_child(eye_lamp)
	collar_mat = _mat(Color(0.72, 0.56, 0.18), 0.3, 0.9)
	var tor := TorusMesh.new()
	tor.inner_radius = 0.75
	tor.outer_radius = 1.0
	collar = _mesh(tor, collar_mat, Vector3(-0.75, -0.05, 0), Vector3(0, 0, PI / 2.0), Vector3(1, 0.45, 1), head)
	collar_label = Label3D.new()
	collar_label.text = "M"
	collar_label.font = load("res://fonts/IMFeENrm28P.ttf")
	collar_label.font_size = 96
	collar_label.pixel_size = 0.006
	collar_label.modulate = Color(0.1, 0.04, 0.02)
	collar_label.outline_size = 0
	collar_label.position = Vector3(-0.78, -0.05, 1.02)
	head.add_child(collar_label)
	head.visible = false
	var orb_m := _mat(Color(1.0, 0.85, 0.4), 0.15, 1.0, Color(1.0, 0.75, 0.25), 1.6)
	for i in 6:
		var o := MeshInstance3D.new()
		o.mesh = _sphere(0.11, 14)
		o.material_override = orb_m
		o.visible = false
		add_child(o)
		orb_meshes.append(o)
	var spike_m := _mat(Color(1.0, 0.8, 0.3), 0.25, 0.9, Color(1.0, 0.7, 0.2), 1.2)
	for b in beads:
		var holder := Node3D.new()
		b.add_child(holder)
		for j in 7:
			var a := j * TAU / 7.0
			var sp := MeshInstance3D.new()
			sp.mesh = _cone(0.22, 0.7, 5)
			sp.material_override = spike_m
			sp.position = Vector3(cos(a), sin(a), 0.35) * 1.05
			sp.rotation = Vector3(0, 0, a - PI / 2.0)
			holder.add_child(sp)
		holder.visible = false
		spikes.append(holder)

## Colours and parts for this page's beast.
func set_boss_look(cfg: Dictionary) -> void:
	var c3: Array = cfg.get("c3", [0.42, 0.17, 0.66])
	var col := Color(c3[0], c3[1], c3[2])
	bead_mat.albedo_color = col
	skull_mat.albedo_color = col.lightened(0.08)
	base_emis = col.darkened(0.6)
	var metal: bool = cfg.get("shape", "chain") == "cluster"
	bead_mat.metallic = 0.55 if metal else 0.15
	bead_mat.roughness = 0.28 if metal else 0.32
	var chain: bool = cfg.get("shape", "chain") == "chain"
	collar.visible = chain
	collar_label.visible = chain

func flash(pos2: Vector2, col: Color, energy: float, life: float) -> void:
	if not active:
		return
	var L := OmniLight3D.new()
	L.light_color = col
	L.light_energy = energy * 3.0
	L.omni_range = 4.0 + energy
	L.position = to3(pos2, 0.8)
	add_child(L)
	var tw := create_tween()
	tw.tween_property(L, "light_energy", 0.0, life + 0.1)
	tw.tween_callback(L.queue_free)

## Mirrors the 2D state into 3D. Called every frame from main._process.
func sync(dt: float) -> void:
	if not active:
		return
	t += dt
	var c2: Camera2D = game.cam
	var z: float = c2.zoom.x
	var h := (540.0 / z) * S
	var d := h / (2.0 * tan(deg_to_rad(FOV) / 2.0))
	var cp: Vector2 = c2.position + c2.offset
	cam.position = Vector3(cp.x * S, (GY - cp.y) * S, d)
	for tr in torches:
		var fl := 1.0 + sin(t * 13.0 + tr[0].position.x * 3.0) * 0.08 + randf() * 0.12
		tr[0].light_energy = 2.4 * fl
		tr[1].scale = Vector3(1.0, 1.8 * fl, 1.0)
	# the knight: same frame the 2D knight picked, at the same place
	var k = game.knight
	var fr = k.cur_frame
	knight_spr.visible = fr != null
	if fr != null:
		var tex: Texture2D = fr["tex"]
		var off: Vector2 = fr["off"]
		knight_spr.texture = tex
		knight_spr.pixel_size = k.SPR_SCALE * S
		knight_spr.flip_h = k.face < 0
		var ox: float = off.x if k.face > 0 else -off.x - tex.get_width()
		knight_spr.offset = Vector2(ox, -(off.y + tex.get_height()))
		knight_spr.position = to3(k.position, 0.0)
		knight_spr.scale = Vector3(1.0 / sqrt(k.sq), k.sq, 1.0)
		knight_spr.rotation.z = (0.12 * k.face) if k.hurt_t > 0.0 else 0.0
		var flick: bool = k.inv > 0.0 and k.roll_t <= 0.0 and int(k.t * 22.0) % 2 == 0
		knight_spr.modulate = Color(1.6, 0.7, 0.7) if k.hurt_t > 0.0 else Color(1, 1, 1, 0.45 if flick else 1.0)
	knight_lamp.position = to3(k.position + Vector2(k.face * 30, -110), 1.4)
	_sync_serpent()

func _sync_serpent() -> void:
	var sp = game.serpent
	var on: bool = sp.visible
	head.visible = on and sp.segs.size() > 0 and not (sp.boom and sp.segs.size() == 1)
	var guard: bool = sp.guard > 0.0
	var fl: float = clampf(sp.flash * 8.0, 0.0, 1.0)
	var emis := base_emis
	if guard:
		emis = emis.lerp(Color(0.8, 0.55, 0.15), 0.5 + sin(sp.t * 10.0) * 0.15)
	emis = emis.lerp(Color(1.0, 0.9, 1.0), fl * 0.6)
	bead_mat.emission = emis
	bead_mat.emission_energy_multiplier = 0.4 + fl * 0.9 + (0.25 if guard else 0.0)
	skull_mat.emission = emis
	skull_mat.emission_energy_multiplier = bead_mat.emission_energy_multiplier
	for i in beads.size():
		var b: MeshInstance3D = beads[i]
		if not on or i == 0 or i >= sp.segs.size():
			b.visible = false
			continue
		var s = sp.segs[i]
		var r: float = s["r"] * S
		b.visible = true
		b.position = to3(Vector2(s["x"], s["y"] + sin(sp.t * 6.0 - i * 0.7) * 1.5), -0.05 * i)
		b.scale = Vector3(r, r, r)
	for i in spikes.size():
		spikes[i].visible = on and sp.mrsa
	for i in orb_meshes.size():
		var om: MeshInstance3D = orb_meshes[i]
		om.visible = on and head.visible and i < sp.orbs
		if om.visible:
			var op: Vector2 = sp.orb_pos(i)
			var depth := sin(sp.t * 1.8 + i * TAU / maxf(1.0, sp.orbs) + PI / 2.0)
			om.position = to3(op, depth * 0.6)
	for i in lost_beads.size():
		var lb: MeshInstance3D = lost_beads[i]
		if not on or i >= sp.lost.size():
			lb.visible = false
			continue
		var L = sp.lost[i]
		var lr: float = L["r"] * S * clampf(1.6 - L["t"], 0.0, 1.0)
		lb.visible = lr > 0.002
		lb.position = to3(Vector2(L["x"], L["y"]), 0.3)
		lb.scale = Vector3(lr, lr, lr)
	if not head.visible:
		eye_lamp.visible = false
		return
	eye_lamp.visible = true
	var h = sp.segs[0]
	var hr: float = h["r"] * S
	head.position = to3(Vector2(h["x"], h["y"]), 0.0)
	head.scale = Vector3(hr, hr, hr)
	head.rotation = Vector3(0, 0 if sp.face > 0 else PI, -0.35 if sp.state == "stun" else 0.0)
	jaw.rotation.z = -0.6 * sp.jaw
	var ec := Color(0.55, 0.5, 0.65) if sp.state == "stun" else (Color(1.0, 0.3, 0.2) if sp.enraged or sp.eye > 0.0 else Color(1.0, 0.82, 0.3))
	eye_mat.albedo_color = ec
	eye_mat.emission = ec
	eye_mat.emission_energy_multiplier = 4.0 + sp.eye * 12.0
	eye_lamp.light_color = ec
	eye_lamp.light_energy = 1.2 + sp.eye * 4.0 + (1.5 if sp.state == "st" and sp.jaw > 0.2 else 0.0)
	if sp.state == "st" and sp.jaw > 0.2:
		eye_lamp.light_color = Color(0.55, 0.95, 0.35)
	collar_mat.emission_enabled = guard
	collar_mat.emission = Color(1.0, 0.8, 0.3)
	collar_mat.emission_energy_multiplier = 1.6 + sin(sp.t * 10.0) * 0.4
	collar_mat.albedo_color = Color(1.0, 0.82, 0.35) if guard else Color(0.6, 0.45, 0.16)
	collar_label.rotation.y = 0.0 if sp.face > 0 else PI
	collar_label.position.z = 1.02 if sp.face > 0 else -1.02
