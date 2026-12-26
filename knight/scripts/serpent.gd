extends Node2D
## The Chain Serpent: group A strep as a chain of purple beads.
## Coordinates are world space (this node sits at the origin).

const INK := Ink.INK
var game  # main.gd
var ground_y := 452.0
var world_w := 1900.0
var hp := 300.0
var max_hp := 300.0
var hx := 1500.0
var hy := 412.0
var face := -1
var state := "lurk"
var st := 0.0
var next := 1.6
var flash := 0.0
var guard := 0.0
var guards_left := [0.7, 0.35]
var stun_t := 0.0
var ops_t := 0.0
var riposte := 0.0
var jaw := 0.0
var enraged := false
var hit_lunge := false
var lunge_dir := -1
var rec_t := 0.5
var eye := 0.0
var shake := 0.0
var segs := []
var lost := []
var boom := false
var t := 0.0
## Boss setup from the page's "boss" entry: body shape ("chain" or "cluster"), guards, penicillinase orbs, MRSA turn.
var cfg := {"shape": "chain"}
var orbs := 0
var mrsa := false
var offs := []  # cluster: where each bead sits relative to the head

func _ready() -> void:
	offs.clear()
	for i in 17:
		var r := 34.0 if i == 0 else 24.0 - (i - 1) * 0.65
		if cfg.get("shape", "chain") == "cluster" and i > 0:
			# a bunch of grapes behind the head, filled from the middle outwards
			var a := i * 2.39996
			var rr := 78.0 * sqrt((i - 0.5) / 16.0)
			offs.append(Vector2(-70.0 + cos(a) * rr, 24.0 + sin(a) * rr * 0.85))
			r = randf_range(19.0, 25.0)
		else:
			offs.append(Vector2.ZERO)
		var x := hx + i * 34.0
		segs.append({"x": x, "y": ground_y - r, "px": x, "py": ground_y - r, "r": r})

## Where penicillinase orb i circles, for effects.
func orb_pos(i: int) -> Vector2:
	var a := t * 1.8 + i * TAU / maxf(1.0, orbs)
	return head() + Vector2(cos(a) * 78.0, sin(a) * 52.0)

func head() -> Vector2:
	return Vector2(segs[0]["x"], segs[0]["y"])

func alive() -> bool:
	return state != "dead" and state != "lurk"

func begin(strike_first: bool) -> void:
	state = "intro"
	st = 0.0
	if not strike_first:
		state = "lt"
		lunge_dir = -1
		st = 0.25

func stun(sec: float) -> void:
	state = "stun"
	st = 0.0
	stun_t = sec

func _physics_process(dt: float) -> void:
	t += dt
	st += dt
	flash -= dt; guard -= dt; ops_t -= dt; riposte -= dt
	shake = maxf(0.0, shake - dt)
	var k = game.knight
	var dx: float = k.position.x - hx
	var tx := hx
	var ty := hy
	var sp := 6.0
	var jw := 0.0
	if state != "lunge" and state != "dead" and state != "stun":
		face = 1 if dx > 0.0 else -1
	var fast := 0.78 if enraged else 1.0
	match state:
		"lurk":
			tx = 1500.0; ty = ground_y - 30.0 + sin(t * 1.2) * 6.0; sp = 2.0
		"intro":
			tx = 1180.0
			ty = ground_y - 40.0 - st * 120.0 if st < 1.2 else ground_y - 110.0 + sin(st * 2.0) * 20.0
			jw = 1.0 if st > 0.8 and st < 2.0 else 0.0
			shake = 0.1 if st > 0.8 and st < 2.0 else shake
			sp = 3.0
			if st > 2.3:
				state = "prowl"; next = 1.4
		"prowl":
			var want: float = k.position.x + (200.0 if hx > k.position.x else -200.0)
			tx = want + sin(t * 0.9) * 50.0
			ty = ground_y - 90.0 + sin(t * 2.1) * 28.0
			sp = 1.5
			next -= dt
			if guards_left.size() > 0 and hp < max_hp * guards_left[0]:
				guards_left.pop_front()
				guard = 5.0
				game.on_guard()
			elif next <= 0.0:
				var r := randf()
				if absf(dx) < 480.0 and r < 0.5:
					state = "lt"; st = 0.0; lunge_dir = face
				elif hp < max_hp * 0.6 and r < 0.78:
					state = "rt"; st = 0.0
				else:
					state = "st"; st = 0.0
		"lt":
			tx = hx - lunge_dir * 50.0 * dt * 8.0
			ty = ground_y - 70.0
			jw = 1.0; shake = 0.1; sp = 4.0; eye = 1.0
			if st > 0.8 * fast:
				state = "lunge"; st = 0.0; hit_lunge = false
				game.sfx.play("roar", -6.0, 1.3)
		"lunge":
			hx += lunge_dir * 1150.0 * dt
			hy = lerpf(hy, ground_y - 58.0, 1.0 - exp(-10.0 * dt))
			tx = hx; ty = hy; jw = 1.0
			if not hit_lunge and Vector2(hx, hy).distance_to(k.position + Vector2(0, -55)) < segs[0]["r"] + 30.0:
				hit_lunge = true
				game.bite()
			if st > 0.36 or hx < 60.0 or hx > world_w - 60.0:
				hx = clampf(hx, 60.0, world_w - 60.0)
				state = "rec"; st = 0.0; rec_t = 0.8
				game.add_trauma(0.2)
		"st":
			tx = hx - face * 30.0; ty = ground_y - 200.0; jw = minf(1.0, st * 3.0); sp = 4.0
			if st > 0.75 * fast:
				var n := 5 if enraged else 3
				for i in n:
					var p0 := Vector2(hx + face * 30.0, hy + 10.0)
					var tgt: float = k.position.x + (i - (n - 1) / 2.0) * 70.0
					var T := 0.8 + i * 0.07
					game.spawn_glob(p0, Vector2((tgt - p0.x) / T, ((ground_y - 60.0 - p0.y) - 0.5 * 1000.0 * T * T) / T))
				game.sfx.play("spit")
				state = "rec"; st = 0.0; rec_t = 0.7
		"rt":
			tx = clampf(k.position.x + (220.0 if hx > k.position.x else -220.0), 80.0, world_w - 80.0)
			ty = 110.0; sp = 3.0; jw = 1.0
			shake = 0.12 if st > 0.3 else 0.0
			if st > 1.0 * fast:
				var n2 := 8 if enraged else 6
				for i in n2:
					game.spawn_drop(clampf(k.position.x + (i - (n2 - 1) / 2.0) * 62.0 + randf_range(-14, 14), 30.0, world_w - 30.0), 0.65 + i * 0.08 + randf() * 0.1)
				game.sfx.play("roar", -4.0)
				state = "rec"; st = 0.0; rec_t = 1.3
		"rec":
			ty = ground_y - 75.0; tx = hx; sp = 3.0
			if st > rec_t:
				state = "prowl"
				next = randf_range(0.9, 1.5) if enraged else randf_range(1.5, 2.4)
		"stun":
			tx = hx; ty = ground_y - 40.0; sp = 4.0
			if st > stun_t:
				state = "prowl"; next = 1.0
	if state != "lunge" and state != "dead":
		hx += (tx - hx) * (1.0 - exp(-sp * dt))
		hy += (ty - hy) * (1.0 - exp(-sp * 1.3 * dt))
	hx = clampf(hx, 60.0, world_w - 60.0)
	jaw = lerpf(jaw, jw, 1.0 - exp(-14.0 * dt))
	eye = maxf(0.0, eye - dt * 2.0)
	_body(dt)
	queue_redraw()

func _body(dt: float) -> void:
	var h = segs[0]
	h["x"] = hx + (randf_range(-4, 4) if shake > 0.0 else 0.0)
	h["y"] = hy + (randf_range(-3, 3) if shake > 0.0 else 0.0)
	var g := 1600.0 * dt * dt
	if cfg.get("shape", "chain") == "cluster":
		for i in range(1, segs.size()):
			var s = segs[i]
			var o: Vector2 = offs[i]
			var tgt := Vector2(h["x"] + o.x * face, h["y"] + o.y) + Vector2(sin(t * 3.0 + i), cos(t * 2.6 + i * 1.7)) * 3.0
			var k := 1.0 - exp(-(16.0 - i * 0.5) * dt)
			s["x"] += (tgt.x - s["x"]) * k
			s["y"] = minf(s["y"] + (tgt.y - s["y"]) * k, ground_y - s["r"])
	for i in (range(1, segs.size()) if cfg.get("shape", "chain") == "chain" else []):
		var s = segs[i]
		var vx: float = (s["x"] - s["px"]) * 0.9
		var vy: float = (s["y"] - s["py"]) * 0.9
		s["px"] = s["x"]; s["py"] = s["y"]
		s["x"] += vx - face * 35.0 * dt
		s["y"] += vy + g
	for it in (3 if cfg.get("shape", "chain") == "chain" else 0):
		for i in range(1, segs.size()):
			var a = segs[i - 1]
			var s = segs[i]
			var d := Vector2(s["x"] - a["x"], s["y"] - a["y"])
			var L: float = (a["r"] + s["r"]) * 0.8
			var n := d.normalized() if d.length() > 0.001 else Vector2.RIGHT
			s["x"] = a["x"] + n.x * L
			s["y"] = minf(a["y"] + n.y * L, ground_y - s["r"])
	# beads break off as HP falls
	var want := segs.size() if state == "dead" else 1 + int(ceil(maxf(0.0, hp) / max_hp * 16.0))
	while segs.size() > want and segs.size() > 1:
		var s = segs.pop_back()
		lost.append({"x": s["x"], "y": s["y"], "vx": randf_range(-160, 160) - face * 120.0, "vy": randf_range(-420, -250), "r": s["r"], "t": 0.0})
		game.bead_lost(Vector2(s["x"], s["y"]), s["r"])
	for L in lost:
		L["t"] += dt
		L["vy"] += 1400.0 * dt
		L["x"] += L["vx"] * dt
		L["y"] += L["vy"] * dt
		if L["y"] > ground_y - L["r"]:
			L["y"] = ground_y - L["r"]; L["vy"] *= -0.35; L["vx"] *= 0.7
	var keep := []
	for L in lost:
		if L["t"] > 1.6:
			game.fx.burst(Vector2(L["x"], L["y"]), Color("5a2a80"), 8, 160.0)
		else:
			keep.append(L)
	lost = keep
	if state == "dead":
		if segs.size() > 1 and st > 0.25 + (17 - segs.size()) * 0.09:
			var s2 = segs.pop_back()
			game.death_pop(Vector2(s2["x"], s2["y"]), s2["r"])
		if segs.size() == 1 and not boom:
			boom = true
			game.death_boom(head())

func _draw() -> void:
	if game.w3d != null and game.w3d.active:
		return  # the 3D view draws the serpent
	for s in segs:
		var d: float = ground_y - s["y"]
		draw_colored_polygon(Ink.ell_pts(Vector2(s["x"], ground_y + 4), s["r"] * clampf(1.2 - d / 400.0, 0.4, 1.2), 5), Color(0.04, 0.01, 0.04, 0.45))
	var glow := 0.18 + sin(t * 10.0) * 0.06 if guard > 0.0 else 0.0
	for i in range(segs.size() - 1, 0, -1):
		var a = segs[i]
		var b = segs[i - 1]
		Ink.line(self, PackedVector2Array([Vector2(a["x"], a["y"]), Vector2(b["x"], b["y"])]), a["r"] * 0.5, Color("2c1140"))
	for i in range(segs.size() - 1, 0, -1):
		var s = segs[i]
		_bead(Vector2(s["x"], s["y"] + sin(t * 6.0 - i * 0.7) * 1.5), s["r"], glow)
	for L in lost:
		var al := clampf(1.6 - L["t"], 0.0, 1.0)
		modulate = Color(1, 1, 1, 1)
		_bead(Vector2(L["x"], L["y"]), L["r"], 0.0, al)
	if boom and segs.size() == 1:
		return
	_head()

func _bead(c: Vector2, r: float, glow: float, al := 1.0) -> void:
	if al < 1.0:
		draw_circle(c, r, Color(0.48, 0.25, 0.7, al))
		draw_arc(c, r, 0.0, TAU, 28, Color(INK, al), 3.0, true)
		return
	draw_circle(c + Vector2(0, 2), r + 1.5, INK)
	Ink.sphere(self, c, r, Color("391462"), Color("7f43ba"), Color("c39ae6"))
	draw_arc(c, r * 0.72, 0.4, 2.2, 12, Color(INK, 0.45), 2.0, true)
	if glow > 0.0:
		draw_circle(c, r + 3.0, Color(1.0, 0.82, 0.39, glow))
	if flash > 0.0:
		draw_circle(c, r, Color(1, 1, 1, minf(1.0, flash * 8.0)))

func _head() -> void:
	var h = segs[0]
	var r: float = h["r"]
	var c := Vector2(h["x"], h["y"])
	var j := jaw
	var base := Transform2D(0.35 if state == "stun" else 0.0, Vector2(face, 1), 0.0, c)
	draw_set_transform_matrix(base)
	for i in 3:
		var rot := -2.3 + i * 0.35 + sin(t * 4.0 + i) * 0.05
		var fin := PackedVector2Array([Vector2(r * 0.6, -7).rotated(rot), Vector2(r + 22 - i * 3, 0).rotated(rot), Vector2(r * 0.6, 7).rotated(rot)])
		Ink.poly(self, fin, Color("4a1d70"), 2.5)
	# the M protein collar
	Ink.ellipse(self, Vector2(-r * 0.55, 4), 10, r * 0.95, Color("ffd970") if guard > 0.0 else Color("b8902e"), 3.0, INK, 0.2)
	if guard > 0.0:
		for i in 4:
			draw_circle(Vector2.ZERO, r * (1.2 + i * 0.25), Color(1.0, 0.84, 0.43, 0.09))
	# lower jaw
	var jt := Transform2D(0.55 * j, Vector2(r * 0.2, 8))
	draw_set_transform_matrix(base * jt)
	var jp := Ink.quad(Vector2(-6, 0), Vector2(r * 0.9, 10), Vector2(r * 1.45, 2), 8)
	jp.append(Vector2(r * 1.3, -4))
	jp.append_array(Ink.quad(Vector2(r * 1.3, -4), Vector2(r * 0.6, -2), Vector2(-6, -6), 6))
	Ink.poly(self, jp, Color("5e2a8c"))
	for i in 4:
		draw_colored_polygon(PackedVector2Array([Vector2(r * 0.35 + i * 9, -4), Vector2(r * 0.35 + i * 9 + 4, -12), Vector2(r * 0.35 + i * 9 + 8, -4)]), Color("f4ead2"))
	draw_set_transform_matrix(base)
	if j > 0.2:
		var mc := Color(0.55, 0.94, 0.35) if state == "st" else Color(1.0, 0.27, 0.24)
		for i in 4:
			draw_circle(Vector2(r * 0.9, 10), 34.0 * (1.0 - i * 0.22), Color(mc, 0.16 * j))
	# skull
	var sk := Ink.cubic(Vector2(-r * 0.9, -r * 0.2), Vector2(-r * 0.9, -r * 1.15), Vector2(r * 0.6, -r * 1.15), Vector2(r * 1.1, -r * 0.35), 12)
	sk.append_array(Ink.quad(Vector2(r * 1.1, -r * 0.35), Vector2(r * 1.65, -r * 0.1), Vector2(r * 1.55, r * 0.18), 6))
	sk.append_array(Ink.quad(Vector2(r * 1.55, r * 0.18), Vector2(r * 0.9, r * 0.32 - j * 4), Vector2(r * 0.1, r * 0.3), 6))
	sk.append_array(Ink.quad(Vector2(r * 0.1, r * 0.3), Vector2(-r * 0.8, r * 0.75), Vector2(-r * 0.9, -r * 0.2), 8))
	draw_colored_polygon(sk, Color("6a35a0"))
	for i in 4:
		var k := (i + 1) / 5.0
		draw_circle(Vector2(-r * 0.2, -r * 0.45) * k + Vector2(r * 0.15, -r * 0.1) * (1.0 - k), r * (0.75 - k * 0.5), Color("6a35a0").lerp(Color("c9a2ea"), k))
	draw_polyline(Ink.closed(sk), INK, 3.5, true)
	for i in 4:
		draw_colored_polygon(PackedVector2Array([Vector2(r * 0.5 + i * 9, r * 0.26), Vector2(r * 0.5 + i * 9 + 4, r * 0.26 + 9), Vector2(r * 0.5 + i * 9 + 8, r * 0.26)]), Color("f4ead2"))
	draw_circle(Vector2(r * 1.25, -r * 0.05), 2.5, INK)
	var ec := Color("8a7aa0") if state == "stun" else (Color("ff5a3c") if enraged or eye > 0.0 else Color("ffd24a"))
	Ink.ellipse(self, Vector2(r * 0.45, -r * 0.38), 9, 6, ec, 2.5, INK, -0.25)
	draw_rect(Rect2(r * 0.45 - 1.5, -r * 0.38 - 5, 3, 10), INK)
	draw_line(Vector2(r * 0.1, -r * 0.62), Vector2(r * 0.85, -r * 0.5), INK, 4.0, true)
	if flash > 0.0:
		draw_circle(Vector2.ZERO, r, Color(1, 1, 1, minf(1.0, flash * 8.0)))
	draw_set_transform_matrix(Transform2D())
	# the M on the collar, drawn unmirrored
	var mpos := c + Vector2(-r * 0.55 * face, 4)
	var f: Font = game.f_roman
	draw_string(f, mpos + Vector2(-6, 6), "M", HORIZONTAL_ALIGNMENT_LEFT, -1, 15, INK)
	if eye > 0.0:
		var ep := c + Vector2(face * r * 0.45, -r * 0.38)
		var s := eye * 40.0
		draw_line(ep - Vector2(s, 0), ep + Vector2(s, 0), Color(1.0, 0.47, 0.31, eye), 3.0, true)
		draw_line(ep - Vector2(0, s * 0.5), ep + Vector2(0, s * 0.5), Color(1.0, 0.47, 0.31, eye), 3.0, true)
