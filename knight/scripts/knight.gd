extends Node2D
class_name Knight
## The knight: movement, animation and attacks. Combat results are decided in main.gd.

signal landed
signal swung

const INK := Ink.INK
const GOLD := Ink.GOLD
const STEEL := Color("c3cbd2")
const DARK := Color("7b858e")

var ground_y := 452.0
var min_x := 40.0
var max_x := 1860.0
var vel := Vector2.ZERO
var face := 1
var on_ground := true
var hp := 100.0
var hp_ghost := 100.0
var inv := 0.0
var roll_t := 0.0
var roll_cd := 0.0
var hurt_t := 0.0
var ward_t := 0.0
var ward_cd := 0.0
var hands_cd := 0.0
var mac_cd := 0.0
var parry_t := 0.0
var parry_cd := 0.0
var drink_t := 0.0
var flask := 3
var rash := 0.0
var att = null
var queued := false
var last_att := -9.0
var combo_i := 0
var run_ph := 0.0
var sq := 1.0
var plume := 0.0
var plume_v := 0.0
var cape := [0.0, 0.0, 0.0]
var trail := []
var t := 0.0
var weapon: Dictionary = Data.WEAPONS[0]
var form: Dictionary = Data.WEAPONS[0]["forms"][0]
var tabard_col := Color("3f7a4e")
var shield_id := "plain"
var controllable := true
var walk_to := -1.0  # trail: walk automatically toward this x
## Draw the knight from the painted sprite sheet in art/knight/ instead of the ink rig.
var use_sprites := true
const SPR_SCALE := 0.84
static var SPR := {}
## The frame _sprite() picked this frame, for the 3D view. draw_body false: the 3D view shows the knight, so only effects draw here.
var cur_frame = null
var draw_body := true

static func load_sprites() -> void:
	if not SPR.is_empty():
		return
	var f := FileAccess.open("res://art/knight/frames.json", FileAccess.READ)
	if f == null:
		return
	var meta: Dictionary = JSON.parse_string(f.get_as_text())
	for anim in meta:
		var list := []
		for fr in meta[anim]:
			list.append({"tex": load("res://art/knight/" + fr["file"]), "off": Vector2(fr["off"][0], fr["off"][1])})
		SPR[anim] = list

func busy() -> bool:
	return roll_t > 0.0 or hurt_t > 0.0 or drink_t > 0.0 or parry_t > 0.0

func _physics_process(dt: float) -> void:
	t += dt
	var ax := 0
	if controllable:
		ax = int(Input.is_action_pressed("right")) - int(Input.is_action_pressed("left"))
	if walk_to >= 0.0:
		ax = 0 if absf(walk_to - position.x) < 8.0 else (1 if walk_to > position.x else -1)
		if ax == 0:
			walk_to = -1.0
	inv -= dt; roll_cd -= dt; hurt_t -= dt; ward_t -= dt; ward_cd -= dt; hands_cd -= dt; mac_cd -= dt
	parry_t -= dt; parry_cd -= dt; rash -= dt
	if drink_t > 0.0:
		drink_t -= dt
		hp = minf(100.0, hp + 40.0 * dt)
	if roll_t > 0.0:
		roll_t -= dt
		vel.x = face * (640.0 if roll_t > 0.1 else 300.0)
		trail.append({"p": position, "f": face, "a": 1.0})
	elif busy() or att != null:
		vel.x *= pow(0.004, dt)
	else:
		vel.x = lerpf(vel.x, ax * 300.0, 1.0 - exp(-16.0 * dt))
		if ax != 0:
			face = ax
	for tr in trail:
		tr["a"] -= dt * 4.0
	trail = trail.filter(func(x): return x["a"] > 0.0)
	var jump_held := controllable and Input.is_action_pressed("jump")
	vel.y += (1500.0 if (vel.y < 0.0 and jump_held) else 2100.0) * dt
	position += vel * dt
	if position.y >= ground_y:
		if not on_ground and vel.y > 350.0:
			sq = 0.75
			landed.emit()
		position.y = ground_y
		vel.y = 0.0
		on_ground = true
	else:
		on_ground = false
	position.x = clampf(position.x, min_x, max_x)
	sq = lerpf(sq, 1.0, 1.0 - exp(-12.0 * dt))
	if absf(vel.x) > 40.0 and on_ground:
		run_ph += absf(vel.x) * dt * 0.042
	var tgt := clampf(-vel.x * 0.0018 - vel.y * 0.0008, -0.9, 0.6)
	plume_v += (tgt - plume) * 90.0 * dt
	plume_v *= pow(0.02, dt)
	plume += plume_v * dt
	for i in 3:
		cape[i] = lerpf(cape[i], clampf(-vel.x * 0.0022 * (i + 1) * 0.6 - vel.y * 0.0006 * (i + 1), -1.1, 1.0), 1.0 - exp(-(9.0 - i * 2.0) * dt))
	hp_ghost = lerpf(hp_ghost, hp, 1.0 - exp(-2.5 * dt))
	if att != null:
		att["t"] += dt
		if att["t"] >= weapon["dur"]:
			att = null
			last_att = t
			if queued or (controllable and Input.is_action_pressed("strike")):
				queued = false
				attack()
	queue_redraw()

func jump() -> bool:
	if not on_ground or busy():
		return false
	vel.y = -760.0
	on_ground = false
	sq = 1.25
	return true

func roll() -> bool:
	if roll_t > 0.0 or roll_cd > 0.0 or hurt_t > 0.0 or drink_t > 0.0:
		return false
	var d := int(Input.is_action_pressed("right")) - int(Input.is_action_pressed("left"))
	if d != 0:
		face = d
	roll_t = 0.36
	inv = maxf(inv, 0.4)
	roll_cd = 0.5
	att = null
	return true

func attack() -> bool:
	if att != null:
		queued = true
		return false
	if busy():
		return false
	combo_i = (combo_i + 1) % 3 if t - last_att < 0.32 else 0
	att = {"t": 0.0, "done": false, "fired": false, "heavy": combo_i == 2}
	if on_ground:
		vel.x = face * (260.0 if combo_i == 2 else 140.0)
	swung.emit()
	return true

func parry() -> bool:
	if parry_cd > 0.0 or busy():
		return false
	parry_t = 0.3
	parry_cd = 0.75
	att = null
	return true

func drink() -> bool:
	if busy() or att != null or flask <= 0:
		return false
	flask -= 1
	drink_t = 0.9
	return true

## 0..1 progress through the current swing, or -1.
func att_p() -> float:
	return -1.0 if att == null else att["t"] / weapon["dur"]

func hitbox() -> Rect2:
	var r: float = weapon["reach"] * (1.15 if att != null and att["heavy"] else 1.0)
	var top := 150.0 if weapon["kind"] == "swing" else 120.0
	var x0 := position.x if face > 0 else position.x - r
	return Rect2(x0, position.y - top, r, top - 10.0)

# --- drawing ---------------------------------------------------------------

var _base := Transform2D()

func _tf(local: Transform2D) -> void:
	draw_set_transform_matrix(_base * local)

func _draw() -> void:
	for tr in trail:
		draw_set_transform(tr["p"] - position + Vector2(0, -38), 0.0, Vector2(tr["f"], 1))
		draw_colored_polygon(Ink.ell_pts(Vector2.ZERO, 24, 34), Color(0.62, 0.82, 1.0, tr["a"] * 0.3))
	var flick := inv > 0.0 and roll_t <= 0.0 and int(t * 22.0) % 2 == 0
	modulate.a = 0.45 if flick else 1.0
	_base = Transform2D(0.0, Vector2(face / sqrt(sq), sq), 0.0, Vector2.ZERO)
	if roll_t > 0.0:
		var p := 1.0 - roll_t / 0.36
		_base = _base * Transform2D(0.0, Vector2(0, -36)) * Transform2D(p * TAU, Vector2.ZERO) * Transform2D(0.0, Vector2(0.8, 0.8), 0.0, Vector2(0, 26))
	if hurt_t > 0.0:
		_base = _base * Transform2D(-0.18, Vector2.ZERO)
	_tf(Transform2D())
	if use_sprites and not SPR.is_empty():
		_sprite()
		return
	var running := absf(vel.x) > 40.0 and on_ground and roll_t <= 0.0 and att == null
	var sw := sin(run_ph) if running else 0.0
	var bob := absf(cos(run_ph)) * 4.0 if running else sin(t * 2.6) * 1.2
	# cape
	var cy := -78.0 - bob
	var p1 := Vector2(-20 - cape[0] * 14, cy + 22 - cape[0] * 6)
	var p2 := Vector2(-30 - cape[1] * 26, cy + 44 - cape[1] * 14)
	var p3 := Vector2(-34 - cape[2] * 40, cy + 64 - cape[2] * 24)
	var cp := Ink.cubic(Vector2(-6, cy), p1, p2, p3, 10)
	cp.append(p3 + Vector2(18, 4))
	cp.append_array(Ink.quad(p3 + Vector2(18, 4), Vector2(2, cy + 40), Vector2(10, cy + 2), 6))
	Ink.poly(self, cp, Color("24493a"))
	# legs
	var hip := -42.0 - bob
	var air := not on_ground and roll_t <= 0.0
	var bA := -0.35 if air else (-sw * 0.75 if running else -0.1)
	var bK := -0.5 if air else (-maxf(0.0, sw) * 1.1 if running else -0.05)
	var fA := 0.55 if air else (sw * 0.75 if running else 0.12)
	var fK := -1.0 if air else (-maxf(0.0, -sw) * 1.1 if running else -0.05)
	var bf := _limb(Vector2(-4, hip), bA, bK, 20, 21, 9, DARK)
	Ink.ellipse(self, bf + Vector2(4, 1), 9, 5, Color("3b3430"), 2.5)
	_limb(Vector2(-6, -74 - bob), -0.25 + (-sw * 0.5 if running else 0.0), 0.4, 16, 15, 7, DARK)
	# torso
	Ink.poly(self, PackedVector2Array([Vector2(-14, -80 - bob), Vector2(14, -80 - bob), Vector2(17, -34 - bob), Vector2(-17, -34 - bob)]), Color("8f989f"))
	Ink.poly(self, PackedVector2Array([Vector2(-12, -79 - bob), Vector2(13, -79 - bob), Vector2(18, -30 - bob + sw * 2), Vector2(2, -26 - bob), Vector2(-17, -30 - bob - sw * 2)]), tabard_col)
	draw_line(Vector2(1, -72 - bob), Vector2(1, -40 - bob), GOLD, 2.0, true)
	draw_polyline(Ink.cubic(Vector2(-3, -66 - bob), Vector2(6, -62 - bob), Vector2(-6, -56 - bob), Vector2(3, -52 - bob), 8), GOLD, 1.6, true)
	draw_polyline(Ink.cubic(Vector2(3, -52 - bob), Vector2(9, -49 - bob), Vector2(-5, -45 - bob), Vector2(1, -42 - bob), 8), GOLD, 1.6, true)
	Ink.poly(self, PackedVector2Array([Vector2(-16, -46 - bob), Vector2(17, -46 - bob), Vector2(17, -41 - bob), Vector2(-16, -41 - bob)]), Color("5a3a22"), 2.0)
	if rash > 0.0:
		for i in 9:
			draw_rect(Rect2(-10 + (i * 37) % 22, -75 - bob + (i * 53) % 30, 2.5, 2.5), Color(0.86, 0.16, 0.16, 0.8))
	# front leg
	var ff := _limb(Vector2(4, hip), fA, fK, 20, 21, 9, STEEL)
	Ink.ellipse(self, ff + Vector2(4, 1), 9, 5, Color("4a423c"), 2.5)
	# shield on the back arm side
	_shield(Vector2(-14, -58 - bob))
	# helm and plume
	var h := Vector2(4, -98 - bob)
	_tf(Transform2D(plume - 0.25, h + Vector2(0, -16)))
	var pl := Ink.cubic(Vector2(-2, 0), Vector2(-14, -20), Vector2(-36, -16), Vector2(-50, 4), 10)
	pl.append_array(Ink.cubic(Vector2(-50, 4), Vector2(-36, -4), Vector2(-18, -2), Vector2(4, 6), 10))
	Ink.poly(self, pl, Color("f1e3c2"), 2.5)
	draw_polyline(Ink.quad(Vector2(-40, 0), Vector2(-46, 0), Vector2(-50, 4), 5), Color("b8322a"), 4.0, true)
	_tf(Transform2D())
	var hr := Rect2(h + Vector2(-14, -18), Vector2(29, 35))
	draw_polygon(PackedVector2Array([hr.position, Vector2(hr.end.x, hr.position.y), hr.end, Vector2(hr.position.x, hr.end.y)]), PackedColorArray([Color("8d979f"), Color("eef2f5"), Color("9aa4ac"), Color("8d979f")]))
	draw_rect(hr, INK, false, 3.0)
	draw_rect(Rect2(h + Vector2(1, -4), Vector2(15, 4)), INK)
	draw_rect(Rect2(h + Vector2(9, -3), Vector2(4, 2)), Color(1.0, 0.78, 0.47, 0.95))
	draw_line(h + Vector2(1, -17), h + Vector2(1, 16), INK, 1.5)
	for i in 3:
		draw_circle(h + Vector2(9, 6 + i * 4), 0.9, INK)
	Ink.circle(self, Vector2(4, -78 - bob), 9, STEEL)
	# front arm and weapon
	var wp := _pose()
	var sh := Vector2(2, -76 - bob)
	var hd: Vector2 = wp["h"] + Vector2(0, -bob)
	var mid := (sh + hd) / 2.0 + Vector2(-4, 7)
	Ink.line(self, PackedVector2Array([sh, mid, hd]), 7.5, STEEL)
	_smears(sh, hd, wp["ang"])
	_tf(Transform2D(wp["ang"], hd))
	paint_weapon(self, weapon["id"], Color(form["col"]), form.get("mark", ""), att != null, att_p())
	_tf(Transform2D())
	_fx()
	draw_set_transform_matrix(Transform2D())

## Picks the sprite frame for the knight's state and draws it, feet at the origin.
func _sprite() -> void:
	var anim := "idle"
	var i := int(t * 6.0) % 5
	if roll_t > 0.0:
		anim = "roll"
		i = mini(4, int((1.0 - roll_t / 0.36) * 5.0))
	elif att != null:
		# Frames 0-3 are the swing; frame 4 of the sheet is a recovery pose that reads as facing away.
		anim = "slash"
		i = clampi(int(att_p() * 4.0), 0, 3)
	elif not on_ground:
		anim = "run"
		i = 2 if vel.y < 0.0 else 5
	elif absf(vel.x) > 40.0:
		anim = "run"
		i = int(fposmod(run_ph, TAU) / TAU * 6.0) % 6
	var fr: Dictionary = SPR[anim][i]
	cur_frame = fr
	if not draw_body:
		draw_set_transform(Vector2.ZERO, 0.0, Vector2(face, 1.0))
		_fx()
		draw_set_transform_matrix(Transform2D())
		return
	var tilt := -0.12 if hurt_t > 0.0 else 0.0
	draw_set_transform(Vector2.ZERO, tilt * face, Vector2(face * SPR_SCALE / sqrt(sq), SPR_SCALE * sq))
	var col := Color(1.6, 0.7, 0.7) if hurt_t > 0.0 else Color.WHITE
	draw_texture(fr["tex"], fr["off"], col)
	draw_set_transform(Vector2.ZERO, 0.0, Vector2(face, 1.0))
	_fx()
	draw_set_transform_matrix(Transform2D())

func _fx() -> void:
	if drink_t > 0.0:
		_tfx(Transform2D(-0.6, Vector2(14, -104)))
		Ink.poly(self, PackedVector2Array([Vector2(-5, -14), Vector2(5, -14), Vector2(5, 4), Vector2(-5, 4)]), Color("7fd07a"), 2.0)
		draw_rect(Rect2(-3, -18, 6, 5), Color("8a5a2e"))
		_tfx(Transform2D())
	if parry_t > 0.0:
		var al := minf(1.0, parry_t / 0.3)
		draw_arc(Vector2(26, -66), 40, -1.3, 1.3, 20, Color(1.0, 0.92, 0.67, al), 6.0, true)
		draw_arc(Vector2(26, -66), 50, -1.0, 1.0, 20, Color(1.0, 0.92, 0.67, al * 0.7), 2.0, true)
	if ward_t > 0.0:
		var a2 := minf(1.0, ward_t * 3.0)
		draw_arc(Vector2(30, -62), 62, -1.2, 1.2, 24, Color(1.0, 0.84, 0.43, 0.85 * a2), 4.0, true)
		draw_arc(Vector2(30, -62), 54, -1.1, 1.1, 24, Color(1.0, 0.84, 0.43, 0.6 * a2), 1.5, true)
		draw_colored_polygon(_fan(Vector2(30, -62), 62, -1.2, 1.2), Color(1.0, 0.78, 0.35, 0.12 * a2))
		for i in 7:
			var an := -1.05 + i * 0.35
			draw_circle(Vector2(30, -62) + Vector2(cos(an), sin(an)) * 70, 3.0, Color(1.0, 0.88, 0.55, a2))

func _tfx(local: Transform2D) -> void:
	draw_set_transform_matrix(Transform2D(0.0, Vector2(face, 1.0), 0.0, Vector2.ZERO) * local)

func _fan(c: Vector2, r: float, a0: float, a1: float) -> PackedVector2Array:
	var p := PackedVector2Array([c])
	for i in 13:
		var a := lerpf(a0, a1, i / 12.0)
		p.append(c + Vector2(cos(a), sin(a)) * r)
	return p

func _limb(o: Vector2, a1: float, a2: float, l1: float, l2: float, w: float, col: Color) -> Vector2:
	var k := o + Vector2(sin(a1), cos(a1)) * l1
	var f := k + Vector2(sin(a1 + a2), cos(a1 + a2)) * l2
	Ink.line(self, PackedVector2Array([o, k, f]), w, col)
	return f

func _shield(c: Vector2) -> void:
	var p := PackedVector2Array([c + Vector2(-11, -14), c + Vector2(11, -14), c + Vector2(11, 2)])
	p.append_array(Ink.quad(c + Vector2(11, 2), c + Vector2(10, 14), c + Vector2(0, 19), 5))
	p.append_array(Ink.quad(c + Vector2(0, 19), c + Vector2(-10, 14), c + Vector2(-11, 2), 5))
	var col := {"plain": Color("8a6a3e"), "pcv": Color("7a4fb0"), "men": Color("2f6f9a"), "hib": Color("a0522d")}.get(shield_id, Color("8a6a3e"))
	Ink.poly(self, p, col, 2.5)
	draw_polyline(Ink.closed(PackedVector2Array([c + Vector2(-7, -10), c + Vector2(7, -10), c + Vector2(7, 1), c + Vector2(0, 13), c + Vector2(-7, 1)])), GOLD, 1.5, true)

func _pose() -> Dictionary:
	var kind: String = weapon["kind"]
	var sh := Vector2(2, -76)
	if att == null:
		var b := sin(t * 2.4) * 0.03
		match kind:
			"thrust": return {"h": Vector2(16, -52), "ang": -1.15 + b}
			"swing": return {"h": Vector2(14, -50), "ang": -0.9 + b}
			"lash": return {"h": Vector2(14, -52), "ang": 0.3}
			"lob": return {"h": Vector2(18, -56), "ang": 1.35}
		return {"h": Vector2(22, -66), "ang": b}
	var p := att_p()
	var hv := 1.2 if att["heavy"] else 1.0
	match kind:
		"thrust":
			var ext := -14.0 * (p / 0.28) if p < 0.28 else (lerpf(-14.0, 40.0 * hv, (p - 0.28) / 0.22) if p < 0.5 else lerpf(40.0 * hv, 10.0, (p - 0.5) / 0.5))
			return {"h": Vector2(14 + ext, -66), "ang": -0.15 if p < 0.28 else -0.02}
		"swing":
			var an := lerpf(-1.2, -2.4, p / 0.28) if p < 0.28 else (lerpf(-2.4, 1.0, (p - 0.28) / 0.27) if p < 0.55 else lerpf(1.0, 0.6, (p - 0.55) / 0.45))
			return {"h": sh + Vector2(cos(an), sin(an)) * 30.0, "ang": an}
		"lash":
			var an2 := lerpf(-0.4, -2.2, p / 0.25) if p < 0.25 else (lerpf(-2.2, 0.1, (p - 0.25) / 0.25) if p < 0.5 else 0.1)
			return {"h": sh + Vector2(cos(an2), sin(an2)) * 28.0, "ang": an2}
		"lob":
			var an3 := lerpf(0.8, -2.0, p / 0.3) if p < 0.3 else lerpf(-2.0, 0.6, minf(1.0, (p - 0.3) / 0.2))
			return {"h": sh + Vector2(cos(an3), sin(an3)) * 28.0, "ang": an3 + PI / 2.0}
	var rec := -8.0 if p > 0.3 and p < 0.5 else 0.0
	return {"h": Vector2(22 + rec, -66), "ang": 0.0}

func _smears(sh: Vector2, hd: Vector2, ang: float) -> void:
	if att == null:
		return
	var p := att_p()
	var kind: String = weapon["kind"]
	var c := Color(form["col"]).lerp(Color(1, 0.95, 0.8), 0.6)
	if kind == "thrust" and p > 0.25 and p < 0.62:
		var al := 1.0 - absf(p - 0.42) / 0.2
		var reach: float = weapon["reach"] * (1.15 if att["heavy"] else 1.0)
		draw_polygon(PackedVector2Array([Vector2(10, hd.y - 3), Vector2(reach + 24, hd.y), Vector2(10, hd.y + 3)]), PackedColorArray([Color(c, 0.0), Color(c, 0.8 * al), Color(c, 0.0)]))
	elif kind == "swing" and p > 0.25 and p < 0.62:
		var al2 := 0.55 * (1.0 - absf(p - 0.42) / 0.22)
		var pts := PackedVector2Array()
		for i in 13:
			var a := lerpf(-2.4, ang, i / 12.0)
			pts.append(sh + Vector2(cos(a), sin(a)) * 108.0)
		for i in 13:
			var a := lerpf(ang, -2.4, i / 12.0)
			pts.append(sh + Vector2(cos(a), sin(a)) * 60.0)
		draw_colored_polygon(pts, Color(c, al2))
	elif kind == "lash" and p > 0.3 and p < 0.78:
		var L: float = weapon["reach"] * minf(1.0, (p - 0.3) / 0.15)
		var wv := sin(p * 30.0) * 12.0 * (1.0 - p)
		var lp := Ink.cubic(hd, hd + Vector2(L * 0.35, -30 + wv), hd + Vector2(L * 0.7, 20 - wv), hd + Vector2(L, 6), 16)
		draw_polyline(lp, INK, 5.0, true)
		draw_polyline(lp, Color(form["col"]), 2.5, true)
		draw_circle(hd + Vector2(L, 6), 5.0, Color(0.8, 1.0, 0.85, 0.8))

## Weapon drawn along +x from the hand. Also used for hotbar icons.
static func paint_weapon(ci: CanvasItem, id: String, col: Color, mark: String, attacking: bool, p: float) -> void:
	match id:
		"spear":
			Ink.line(ci, PackedVector2Array([Vector2(-48, 0), Vector2(86, 0)]), 5, Color("8a5a2e"))
			var hp := Ink.quad(Vector2(84, -8), Vector2(102, -6), Vector2(118, 0), 6)
			hp.append_array(Ink.quad(Vector2(118, 0), Vector2(102, 6), Vector2(84, 8), 6))
			Ink.poly(ci, hp, col, 2.5)
			ci.draw_rect(Rect2(92, -3, 6, 6), Color("b8322a"), false, 1.6)
			Ink.poly(ci, PackedVector2Array([Vector2(78, -4), Vector2(84, -4), Vector2(84, 4), Vector2(78, 4)]), GOLD, 1.5)
		"axe":
			Ink.line(ci, PackedVector2Array([Vector2(-10, 0), Vector2(66, 0)]), 5, Color("7a4f2a"))
			var ap := Ink.quad(Vector2(50, -4), Vector2(58, -30), Vector2(76, -30), 6)
			ap.append_array(Ink.quad(Vector2(76, -30), Vector2(70, 0), Vector2(76, 26), 6))
			ap.append_array(Ink.quad(Vector2(76, 26), Vector2(58, 24), Vector2(50, 4), 6))
			Ink.poly(ci, ap, col, 2.5)
			for i in mark.length():
				ci.draw_line(Vector2(60 + i * 4, -4), Vector2(60 + i * 4, 6), INK, 1.6)
		"bow":
			Ink.line(ci, PackedVector2Array([Vector2(-22, 0), Vector2(30, 0)]), 6, Color("5b3d22"))
			var bp := Ink.quad(Vector2(26, -24), Vector2(40, 0), Vector2(26, 24), 10)
			ci.draw_polyline(bp, INK, 6.0, true)
			ci.draw_polyline(bp, col, 3.5, true)
			ci.draw_polyline(PackedVector2Array([Vector2(26, -24), Vector2(6, 0), Vector2(26, 24)]), Color("dddddd"), 1.2, true)
			# D-Ala-D-Ala fork on the bolt
			if not attacking or p < 0.3:
				Ink.line(ci, PackedVector2Array([Vector2(4, 0), Vector2(44, 0)]), 2, Color("e8e2d0"))
				ci.draw_colored_polygon(PackedVector2Array([Vector2(44, -5), Vector2(54, 0), Vector2(44, 5)]), col)
		"whip":
			Ink.line(ci, PackedVector2Array([Vector2(-6, 0), Vector2(18, 0)]), 5, Color("3d2a1a"))
			if not attacking or p > 0.85:
				var e := Ink.ell_pts(Vector2(4, 16), 10, 7)
				ci.draw_polyline(Ink.closed(e), INK, 5.0, true)
				ci.draw_polyline(Ink.closed(e), col, 3.0, true)
		"lamp":
			ci.draw_line(Vector2(0, 0), Vector2(0, 14), INK, 2.0)
			Ink.poly(ci, PackedVector2Array([Vector2(-9, 14), Vector2(9, 14), Vector2(7, 34), Vector2(-7, 34)]), Color("3a2a20"), 2.5)
			ci.draw_rect(Rect2(-5, 18, 10, 12), col)
		_:
			var sp := Ink.quad(Vector2(0, 0), Vector2(14, -12), Vector2(26, -2), 6)
			ci.draw_polyline(sp, INK, 4.0, true)
			var sp2 := Ink.quad(Vector2(0, 0), Vector2(14, 12), Vector2(26, 2), 6)
			ci.draw_polyline(sp2, INK, 4.0, true)
			if not attacking or p < 0.3:
				Ink.circle(ci, Vector2(27, 0), 6, col, 2.0)
