extends Control
## In-fight HUD, drawn directly: boss bead bar, health, flasks, hotbar, spells, combo, banner.

const INK := Ink.INK
const GOLD := Ink.GOLD
const PARCH := Ink.PARCH
var game
var banner := {}
var banner_t := 0.0

func show_banner(title: String, body: String, life := 5.0) -> void:
	banner = {"title": title, "body": body, "life": life}
	banner_t = 0.0

func _process(dt: float) -> void:
	banner_t += dt
	if banner.size() > 0 and banner_t > banner["life"]:
		banner = {}
	queue_redraw()

func _txt(s: String, pos: Vector2, size: int, col: Color, font: Font, align := HORIZONTAL_ALIGNMENT_CENTER, outline := 0, width := 600.0) -> void:
	var p := pos
	if align == HORIZONTAL_ALIGNMENT_CENTER:
		p.x -= width / 2.0
	elif align == HORIZONTAL_ALIGNMENT_RIGHT:
		p.x -= width
	if outline > 0:
		draw_string_outline(font, p, s, align, width, size, outline, INK)
	draw_string(font, p, s, align, width, size, col)

func _draw() -> void:
	var g = game
	if g == null:
		return
	var fb: Font = g.f_black
	var fr: Font = g.f_roman
	if banner.size() > 0:
		_draw_banner(fr)
	if g.state != "fight":
		return
	var S = g.serpent
	var k = g.knight
	# boss
	_txt(g.page["title"], Vector2(480, 44), 34, GOLD, fb, HORIZONTAL_ALIGNMENT_CENTER, 8)
	var n := 16
	var alive: float = maxf(0.0, S.hp) / S.max_hp * n
	for i in n:
		var c := Vector2(480 + (i - (n - 1) / 2.0) * 24.0, 64)
		draw_circle(c, 8.5, Color(0.08, 0.03, 0.1, 0.85))
		var amt := clampf(alive - i, 0.0, 1.0)
		if amt > 0.0:
			var c3: Array = S.cfg.get("c3", [0.54, 0.31, 0.78])
			var bc := Color(c3[0], c3[1], c3[2]).lightened(0.15)
			var col := Color("e8c25a") if S.guard > 0.0 else (Color("b04070") if S.enraged else bc)
			if S.mrsa:
				col = Color("e8643a")
			draw_circle(c, 8.5 * (0.45 + 0.55 * amt), col)
			draw_circle(c + Vector2(-3, -3), 2.2, Color(1, 1, 1, 0.7))
		draw_arc(c, 8.5, 0, TAU, 20, INK, 2.5, true)
	if S.guard > 0.0:
		_txt("M protein: blows glance off. Opsonize (Q)!", Vector2(480, 92), 15, GOLD, fr, HORIZONTAL_ALIGNMENT_CENTER, 4)
	elif S.ops_t > 0.0:
		_txt("Opsonized: double damage", Vector2(480, 92), 15, Color("ffe39a"), fr, HORIZONTAL_ALIGNMENT_CENTER, 4)
	elif S.riposte > 0.0:
		_txt("Riposte! Strike now", Vector2(480, 92), 15, Color("ffe39a"), fr, HORIZONTAL_ALIGNMENT_CENTER, 4)
	# knight
	var touch: bool = g.touch_mode
	var b := Vector2(20, 14) if touch else Vector2(26, 482)
	Ink.circle(self, b + Vector2(24, 18), 24, k.tabard_col, 3.0)
	draw_rect(Rect2(b + Vector2(14, 6), Vector2(20, 25)), Color("dfe5ea"))
	draw_rect(Rect2(b + Vector2(14, 6), Vector2(20, 25)), INK, false, 2.5)
	draw_rect(Rect2(b + Vector2(23, 16), Vector2(11, 3)), INK)
	_txt("Sir Knight", b + Vector2(56, 10), 17, PARCH, fr, HORIZONTAL_ALIGNMENT_LEFT, 4, 200)
	var bar := Rect2(b + Vector2(56, 16), Vector2(170, 14))
	draw_rect(bar, Color(0.08, 0.03, 0.1, 0.85))
	draw_rect(Rect2(bar.position + Vector2(2, 2), Vector2(166 * k.hp_ghost / 100.0, 10)), PARCH)
	draw_rect(Rect2(bar.position + Vector2(2, 2), Vector2(166 * k.hp / 100.0, 10)), Color("e0453a") if k.hp < 30 else Color("c4303c"))
	draw_rect(bar, INK, false, 3.0)
	for i in 3:
		var fp := b + Vector2(244 + i * 20, 12)
		var a := 1.0 if i < k.flask else 0.3
		draw_rect(Rect2(fp + Vector2(-6, 0), Vector2(12, 18)), Color(0.5, 0.82, 0.48, a))
		draw_rect(Rect2(fp + Vector2(-6, 0), Vector2(12, 18)), Color(INK, a), false, 2.0)
		draw_rect(Rect2(fp + Vector2(-3, -5), Vector2(6, 5)), Color(0.54, 0.35, 0.18, a))
	if not touch:
		_txt("F", b + Vector2(306, 26), 12, Color("cdbfa0"), fr, HORIZONTAL_ALIGNMENT_LEFT, 0, 20)
	# hotbar
	var f: Dictionary = k.form
	# The drug's name shows for a few seconds after a swap, then fades so it never hides the duel.
	var na := clampf(3.0 - (Time.get_ticks_msec() - g.swap_ms) / 1000.0, 0.0, 1.0)
	if na > 0.0:
		_txt(f["name"], Vector2(480, 440), 20, Color(PARCH, na), fr, HORIZONTAL_ALIGNMENT_CENTER, 5)
		_txt(k.weapon["name"] + " · " + f["tag"], Vector2(480, 459), 13, Color(Color("cdbfa0"), na), fr, HORIZONTAL_ALIGNMENT_CENTER, 4)
	for i in Data.WEAPONS.size():
		var W: Dictionary = Data.WEAPONS[i]
		var sel: bool = W["id"] == k.weapon["id"]
		var c2 := Vector2(g.slot_x(i), 500 - (4 if sel else 0))
		var r := Rect2(c2 - Vector2(26, 26), Vector2(52, 52))
		draw_rect(r, Color("3b2412") if sel else Color(0.09, 0.04, 0.08, 0.88))
		draw_rect(r, GOLD if sel else Color("5a4030"), false, 3.5 if sel else 2.5)
		var fi: Dictionary = k.form if sel else g.slot_form(i)
		draw_set_transform(c2 + Vector2(-14, 10), -0.6, Vector2(0.34, 0.34))
		var off := -34.0 if W["id"] in ["spear", "axe"] else 0.0
		draw_set_transform_matrix(Transform2D(-0.6, Vector2(0.34, 0.34), 0.0, c2 + Vector2(-6, 8)) * Transform2D(0.0, Vector2(off, 0)))
		g.paint_weapon_icon(self, W["id"], Color(fi["col"]), fi.get("mark", ""))
		draw_set_transform_matrix(Transform2D())
		if not touch:
			_txt(str(i + 1), c2 + Vector2(-20, -12), 12, Color("cdbfa0"), fr, HORIZONTAL_ALIGNMENT_LEFT, 0, 20)
		if W["forms"].size() > 1:
			for j in W["forms"].size():
				draw_circle(c2 + Vector2(-8 + j * 8, -20), 2.5, GOLD if W["forms"][j]["id"] == fi["id"] else Color(0.6, 0.5, 0.4, 0.6))
		var fd = g.found.get(fi["id"])
		if fd != null:
			var E: Dictionary = g.EFF[fd]
			draw_circle(c2 + Vector2(16, 16), 8.0, E["col"])
			draw_arc(c2 + Vector2(16, 16), 8.0, 0, TAU, 16, INK, 2.0, true)
			_txt(E["t"].substr(0, 1), c2 + Vector2(16, 21), 11, INK, fr, HORIZONTAL_ALIGNMENT_CENTER, 0, 20)
	# spells
	var spells := [["Q", "Opsonize", k.hands_cd, 9.0], ["E", "Lance", k.mac_cd, 6.0], ["R", "Ward", k.ward_cd, 5.0]]
	for i in spells.size():
		var sp: Array = spells[i]
		var c3 := Vector2(g.spell_pos(i))
		draw_circle(c3, 22, Color(0.09, 0.04, 0.08, 0.88))
		draw_arc(c3, 22, 0, TAU, 28, Color("5a4030") if sp[2] > 0.0 else GOLD, 2.5, true)
		_spell_icon(i, c3)
		if sp[2] > 0.0:
			var pie := PackedVector2Array([c3])
			for j in 21:
				var a: float = -PI / 2.0 + TAU * (sp[2] / sp[3]) * j / 20.0
				pie.append(c3 + Vector2(cos(a), sin(a)) * 22.0)
			if pie.size() >= 3:
				draw_colored_polygon(pie, Color(0, 0, 0, 0.55))
		if not touch:
			_txt(sp[0], c3 + Vector2(-16, -12), 12, Color("cdbfa0"), fr, HORIZONTAL_ALIGNMENT_LEFT, 0, 20)
	# combo and score
	if g.combo > 1:
		var cs := int(minf(60.0, 30.0 + g.combo * 1.2))
		_txt(str(g.combo) + " hits", Vector2(930, 150), cs, GOLD if g.combo >= 10 else PARCH, fb, HORIZONTAL_ALIGNMENT_RIGHT, 8, 300)
	_txt("Score " + str(g.score), Vector2(930, 180), 15, Color("cdbfa0"), fr, HORIZONTAL_ALIGNMENT_RIGHT, 4, 300)
	if g.stats["time"] < 12.0 and banner.size() == 0 and not touch:
		_txt("A D move · W jump · Space roll · J or click strike · K parry · F flask · 1–6 drugs (again: change form) · Q E R spells", Vector2(480, 118), 13, Color(0.95, 0.89, 0.76, 0.8), fr, HORIZONTAL_ALIGNMENT_CENTER, 3, 900)

func _spell_icon(i: int, c: Vector2) -> void:
	var col := Color("ffd970")
	match i:
		0:
			for j in 4:
				draw_line(c + Vector2(-6 + j * 4, 2), c + Vector2(-7 + j * 4.5, -9), col, 2.0, true)
			draw_polyline(Ink.closed(Ink.ell_pts(c + Vector2(0, 5), 8, 6)), col, 2.0, true)
		1:
			draw_line(c + Vector2(-10, 8), c + Vector2(10, -8), col, 3.0, true)
			draw_colored_polygon(PackedVector2Array([c + Vector2(10, -8), c + Vector2(3, -8), c + Vector2(10, -1)]), col)
		2:
			draw_arc(c + Vector2(-4, 0), 12, -1.1, 1.1, 12, col, 2.5, true)

func _draw_banner(fr: Font) -> void:
	var al := minf(1.0, banner_t / 0.25)
	if banner_t > banner["life"] - 0.4:
		al = maxf(0.0, (banner["life"] - banner_t) / 0.4)
	var w := 560.0
	var lines := fr.get_multiline_string_size(banner["body"], HORIZONTAL_ALIGNMENT_CENTER, w - 40.0, 16).y
	var h := 44.0 + lines
	var r := Rect2(480 - w / 2.0, 106 - (1.0 - minf(1.0, banner_t / 0.25)) * 14.0, w, h)
	draw_rect(r, Color(0.95, 0.89, 0.76, 0.96 * al))
	draw_rect(r, Color(INK, al), false, 3.0)
	draw_rect(r.grow(-5), Color(0.72, 0.56, 0.18, al), false, 1.5)
	_txt(banner["title"], r.position + Vector2(w / 2.0, 26), 19, Color(Ink.RED, al), fr, HORIZONTAL_ALIGNMENT_CENTER, 0, w)
	draw_multiline_string(fr, r.position + Vector2(20, 48), banner["body"], HORIZONTAL_ALIGNMENT_CENTER, w - 40.0, 16, -1, Color(INK, al))
