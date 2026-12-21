extends Node2D
## Particles, floating labels, rings and light flashes, all in world space.

var game
var dot_tex: Texture2D
var soft_tex: Texture2D
var streak_tex: Texture2D
var add_mat := CanvasItemMaterial.new()

func _ready() -> void:
	dot_tex = Ink.radial_tex(32, true)
	soft_tex = Ink.radial_tex(64)
	var g := Gradient.new()
	g.colors = PackedColorArray([Color(1, 1, 1, 0), Color.WHITE, Color(1, 1, 1, 0)])
	g.offsets = PackedFloat32Array([0.0, 0.5, 1.0])
	var st := GradientTexture2D.new()
	st.gradient = g
	st.width = 6
	st.height = 28
	st.fill_from = Vector2(0, 0)
	st.fill_to = Vector2(1, 0)
	streak_tex = st
	add_mat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD

func _one_shot(p: CPUParticles2D, life: float) -> void:
	p.one_shot = true
	p.explosiveness = 1.0
	p.lifetime = life
	p.emitting = true
	add_child(p)
	get_tree().create_timer(life + 0.2, true, false, false).timeout.connect(p.queue_free)

## Ink or blood splash that falls with gravity.
func burst(pos: Vector2, col: Color, n: int, speed: float, gravity := 900.0, size := 9.0) -> void:
	var p := CPUParticles2D.new()
	p.position = pos
	p.amount = n
	p.texture = dot_tex
	p.direction = Vector2(0, -1)
	p.spread = 180.0
	p.initial_velocity_min = speed * 0.3
	p.initial_velocity_max = speed
	p.gravity = Vector2(0, gravity)
	p.damping_min = 40.0
	p.damping_max = 120.0
	p.scale_amount_min = size * 0.03
	p.scale_amount_max = size * 0.07
	var sc := Curve.new()
	sc.add_point(Vector2(0, 1))
	sc.add_point(Vector2(1, 0.3))
	p.scale_amount_curve = sc
	p.color = col
	_one_shot(p, 0.7)

## Bright additive streaks that fly along their velocity.
func sparks(pos: Vector2, col: Color, n: int, dir := 0.0, spread_deg := 180.0) -> void:
	var p := CPUParticles2D.new()
	p.position = pos
	p.amount = n
	p.texture = streak_tex
	p.material = add_mat
	p.direction = Vector2(cos(dir), sin(dir))
	p.spread = spread_deg
	p.initial_velocity_min = 260.0
	p.initial_velocity_max = 720.0
	p.gravity = Vector2(0, 500)
	p.damping_min = 300.0
	p.damping_max = 600.0
	p.particle_flag_align_y = true
	p.scale_amount_min = 0.5
	p.scale_amount_max = 1.0
	var ramp := Gradient.new()
	ramp.colors = PackedColorArray([Color(col, 1.0), Color(col, 0.0)])
	p.color_ramp = ramp
	_one_shot(p, 0.4)

## Slow drifting motes (heal, embers).
func motes(pos: Vector2, col: Color, n: int, area := Vector2(20, 40)) -> void:
	var p := CPUParticles2D.new()
	p.position = pos
	p.amount = n
	p.texture = soft_tex
	p.material = add_mat
	p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	p.emission_rect_extents = area
	p.direction = Vector2(0, -1)
	p.spread = 20.0
	p.initial_velocity_min = 30.0
	p.initial_velocity_max = 80.0
	p.gravity = Vector2.ZERO
	p.scale_amount_min = 0.08
	p.scale_amount_max = 0.16
	var ramp := Gradient.new()
	ramp.colors = PackedColorArray([Color(col, 0.9), Color(col, 0.0)])
	p.color_ramp = ramp
	p.explosiveness = 0.0
	p.one_shot = true
	p.lifetime = 0.8
	p.emitting = true
	add_child(p)
	get_tree().create_timer(1.2).timeout.connect(p.queue_free)

class Ring extends Node2D:
	var col := Color.WHITE
	var r0 := 10.0
	var life := 0.4
	var t := 0.0
	func _process(dt: float) -> void:
		t += dt
		if t > life:
			queue_free()
		queue_redraw()
	func _draw() -> void:
		var k := t / life
		draw_arc(Vector2.ZERO, r0 + k * 70.0, 0.0, TAU, 40, Color(col, 1.0 - k), 3.0 * (1.0 - k) + 1.0, true)

func ring(pos: Vector2, col: Color, r0 := 10.0) -> void:
	var r := Ring.new()
	r.position = pos
	r.col = col
	r.r0 = r0
	r.material = add_mat
	add_child(r)

## Floating word that pops in, rises and fades.
func text(pos: Vector2, s: String, col: Color, size := 28, font: Font = null, life := 0.9) -> void:
	var l := Label.new()
	var ls := LabelSettings.new()
	ls.font = font if font != null else game.f_black
	ls.font_size = size
	ls.font_color = col
	ls.outline_size = 8
	ls.outline_color = Ink.INK
	l.label_settings = ls
	l.text = s
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.size = Vector2(400, size * 1.4)
	l.position = pos - Vector2(200, size * 0.7)
	l.pivot_offset = l.size / 2.0
	l.z_index = 50
	# Undo the cave's darkness so hit words always read at full brightness.
	var cm: Color = game.cmod.color
	l.modulate = Color(1.0 / maxf(cm.r, 0.1), 1.0 / maxf(cm.g, 0.1), 1.0 / maxf(cm.b, 0.1), 1.0)
	add_child(l)
	l.scale = Vector2(0.4, 0.4)
	var tw := create_tween()
	tw.tween_property(l, "scale", Vector2(1.15, 1.15), 0.08)
	tw.tween_property(l, "scale", Vector2.ONE, 0.1)
	var tw2 := create_tween()
	tw2.tween_property(l, "position:y", l.position.y - 44.0, life).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw2.parallel().tween_property(l, "modulate:a", 0.0, life * 0.35).set_delay(life * 0.65)
	tw2.tween_callback(l.queue_free)

## A short burst of real light.
func flash(pos: Vector2, col: Color, energy := 1.4, scale_ := 2.0, life := 0.18) -> void:
	if game.w3d != null:
		game.w3d.flash(pos, col, energy, life)
	var L := PointLight2D.new()
	L.texture = game.light_tex
	L.position = pos
	L.color = col
	L.energy = energy
	L.texture_scale = scale_
	add_child(L)
	var tw := create_tween()
	tw.tween_property(L, "energy", 0.0, life)
	tw.tween_callback(L.queue_free)
