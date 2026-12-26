extends Node2D
class_name Clue
## A clue on the trail, drawn at ground level. paint() is also used, scaled up, in the lens.

const INK := Ink.INK
var kind := "prints"
var npc_col := Color("a8261b")
var found_tunnel := -1
var variant := ""  # a page's twist on a clue: "cluster" prints, "clot" blood, "catalase" potion, "chapel" lair
var glow := 0.0
var t := 0.0

func _process(dt: float) -> void:
	t += dt
	queue_redraw()

func _draw() -> void:
	if glow > 0.0 and kind != "tunnels" and kind != "npc":
		var a := 0.25 + 0.15 * sin(t * 4.0)
		draw_arc(Vector2(0, -20), 70, 0, TAU, 40, Color(1.0, 0.85, 0.45, a * glow), 3.0, true)
	paint(self, kind, Vector2.ZERO, 1.0, {"npc": npc_col, "found": found_tunnel, "t": t, "v": variant})

static func paint(ci: CanvasItem, k: String, o: Vector2, s: float, opt := {}) -> void:
	var tt: float = opt.get("t", 0.0)
	var v: String = opt.get("v", "")
	if v != "" and _paint_variant(ci, k, v, o, s, tt):
		return
	match k:
		"npc":
			var col: Color = opt.get("npc", Color("a8261b"))
			var b := o
			var bob := sin(tt * 2.0) * 1.5
			Ink.poly(ci, PackedVector2Array([b + Vector2(-22, 0), b + Vector2(-14, -70 + bob), b + Vector2(14, -70 + bob), b + Vector2(22, 0)]) , col)
			Ink.poly(ci, PackedVector2Array([b + Vector2(-12, -40 + bob), b + Vector2(12, -40 + bob), b + Vector2(10, -8), b + Vector2(-10, -8)]), Color("e8d8b0"), 2.0)
			Ink.circle(ci, b + Vector2(0, -86 + bob), 15, Color("f0d2b0"), 2.5)
			var sc := Ink.quad(b + Vector2(-18, -84 + bob), b + Vector2(0, -116 + bob), b + Vector2(18, -84 + bob), 8)
			sc.append(b + Vector2(16, -70 + bob))
			sc.append(b + Vector2(-16, -70 + bob))
			Ink.poly(ci, sc, Color("6b4a8a"), 2.5)
			ci.draw_circle(b + Vector2(5, -88 + bob), 1.8, INK)
			ci.draw_line(b + Vector2(2, -80 + bob), b + Vector2(8, -81 + bob), INK, 1.5)
			Ink.line(ci, PackedVector2Array([b + Vector2(14, -58 + bob), b + Vector2(28, -66 + bob)]), 5, col)
		"prints":
			Ink.ellipse(ci, o + Vector2(0, 8) * s, 150 * s, 26 * s, Color("4a3524"), 2.5 * s)
			for i in 10:
				var x := -118.0 + i * 25.0
				var y := sin(i * 0.7) * 6.0 + 6.0
				Ink.circle(ci, o + Vector2(x, y) * s, 11.5 * s, Color("2c1d12"), 2.0 * s, Color("6b5236"))
				ci.draw_circle(o + Vector2(x - 3, y - 3) * s, 3.0 * s, Color(1, 1, 1, 0.08))
		"husk":
			var rock := PackedVector2Array([Vector2(-80, 10), Vector2(-70, -70), Vector2(-20, -110), Vector2(50, -100), Vector2(85, -40), Vector2(80, 10)])
			for i in rock.size():
				rock[i] = o + rock[i] * s
			Ink.poly(ci, rock, Color("7d7f8a"), 3.0 * s)
			var hk := PackedVector2Array([Vector2(-40, -90), Vector2(20, -96), Vector2(46, -40), Vector2(38, 8), Vector2(-30, 8), Vector2(-52, -40)])
			for i in hk.size():
				hk[i] = o + hk[i] * s
			Ink.poly(ci, hk, Color("7a5530"), 3.5 * s)
			for j in 5:
				var y := -80.0 + j * 18.0
				ci.draw_polyline(Ink.quad(o + Vector2(-40 + j * 2, y) * s, o + Vector2(0, y + 8) * s, o + Vector2(36 - j, y - 2) * s, 8), Color("4a3018"), 3.0 * s, true)
		"blood":
			for i in 7:
				var c := o + Vector2(-110 + i * 36, 4 + (i % 2) * 6) * s
				Ink.ellipse(ci, c, 18 * s, 8 * s, Color("8c7f73"), 1.5 * s)
			for p in [Vector2(-70, 2), Vector2(10, 8), Vector2(80, 0)]:
				var c2: Vector2 = o + p * s
				Ink.ellipse(ci, c2, 46 * s, 14 * s, Color("8a1620"), 2.0 * s)
				ci.draw_colored_polygon(Ink.ell_pts(c2 + Vector2(6, 0) * s, 22 * s, 7 * s), Color("efe1b8"))
				ci.draw_polyline(Ink.closed(Ink.ell_pts(c2 + Vector2(6, 0) * s, 22 * s, 7 * s)), Color(1, 1, 1, 0.5), 1.5 * s, true)
			Ink.line(ci, PackedVector2Array([o + Vector2(110, 0) * s, o + Vector2(140, -80) * s]), 4 * s, Color("8a5a2e"))
			ci.draw_arc(o + Vector2(148, -80) * s, 9 * s, PI, TAU, 10, INK, 4 * s, true)
		"potion":
			Ink.ellipse(ci, o + Vector2(0, 6) * s, 140 * s, 22 * s, Color("4a3524"), 2.0 * s)
			for i in 6:
				var gx := -110.0 + i * 40.0
				ci.draw_line(o + Vector2(gx, -2) * s, o + Vector2(gx + 18, 10) * s, Color("2c1d12"), 3.0 * s, true)
			var tr := Transform2D(1.3, o + Vector2(-20, -8) * s)
			var bot := PackedVector2Array([Vector2(-16, 22), Vector2(16, 22), Vector2(14, -6), Vector2(6, -14), Vector2(6, -26), Vector2(-6, -26), Vector2(-6, -14), Vector2(-14, -6)])
			for i in bot.size():
				bot[i] = tr * (bot[i] * 1.7 * s)
			Ink.poly(ci, bot, Color(0.75, 0.85, 0.9, 0.7), 2.5 * s)
			var lab := PackedVector2Array([Vector2(-10, 0), Vector2(10, 0), Vector2(10, 14), Vector2(-10, 14)])
			for i in lab.size():
				lab[i] = tr * (lab[i] * s)
			Ink.poly(ci, lab, Color("f1e3c2"), 1.5 * s)
			ci.draw_string(ThemeDB.fallback_font, tr * (Vector2(-5, 12) * s), "B", HORIZONTAL_ALIGNMENT_LEFT, -1, int(13 * s), Ink.RED)
			for i in 4:
				Ink.circle(ci, o + Vector2(40 + i * 26, 4 - i * 2 + (i % 2) * 8) * s, 9 * s, Color("2c1d12"), 2.0 * s, Color("6b5236"))
		"lair":
			var hill := PackedVector2Array([Vector2(-260, 10)])
			hill.append_array(Ink.cubic(Vector2(-260, 10), Vector2(-200, -260), Vector2(200, -280), Vector2(260, 10), 20))
			for i in hill.size():
				hill[i] = o + hill[i] * s
			Ink.poly(ci, hill, Color("a8443a"), 3.0 * s)
			var mouth := Ink.cubic(Vector2(-110, 10), Vector2(-110, -170), Vector2(110, -170), Vector2(110, 10), 18)
			for i in mouth.size():
				mouth[i] = o + mouth[i] * s
			Ink.poly(ci, mouth, Color("1a0608"), 3.0 * s)
			Ink.poly(ci, PackedVector2Array([o + Vector2(-8, -128) * s, o + Vector2(8, -128) * s, o + Vector2(6, -96) * s, o + Vector2(0, -88) * s, o + Vector2(-6, -96) * s]), Color("c4605a"), 2.5 * s)
			for side in [-1, 1]:
				var bc: Vector2 = o + Vector2(side * 95, -30) * s
				Ink.circle(ci, bc, 38 * s, Color("b8343a"), 3.0 * s)
				for j in 6:
					ci.draw_circle(bc + Vector2(cos(j * 1.1) * 20, sin(j * 1.7) * 18) * s, 4.0 * s, Color("f4efe0"))
		"tunnels":
			var found: int = opt.get("found", -1)
			for i in 3:
				var cx: float = o.x + (i - 1) * 230.0 * s
				var arch := Ink.cubic(Vector2(cx - 70 * s, o.y + 8 * s), Vector2(cx - 70 * s, o.y - 190 * s), Vector2(cx + 70 * s, o.y - 190 * s), Vector2(cx + 70 * s, o.y + 8 * s), 16)
				Ink.poly(ci, arch, Color("5a2a50"), 4.0 * s)
				var inner := Ink.cubic(Vector2(cx - 52 * s, o.y + 8 * s), Vector2(cx - 52 * s, o.y - 160 * s), Vector2(cx + 52 * s, o.y - 160 * s), Vector2(cx + 52 * s, o.y + 8 * s), 16)
				Ink.poly(ci, inner, Color("0b0308"), 3.0 * s)
				ci.draw_string(ThemeDB.fallback_font, Vector2(cx - 10 * s, o.y - 150 * s), ["I", "II", "III"][i], HORIZONTAL_ALIGNMENT_LEFT, -1, int(16 * s), Color("e8c25a"))
				if found == i:
					var hc := Vector2(cx, o.y - 168 * s)
					var heart := Ink.cubic(hc + Vector2(0, 14) * s, hc + Vector2(-26, -4) * s, hc + Vector2(-12, -22) * s, hc + Vector2(0, -8) * s, 8)
					heart.append_array(Ink.cubic(hc + Vector2(0, -8) * s, hc + Vector2(12, -22) * s, hc + Vector2(26, -4) * s, hc + Vector2(0, 14) * s, 8))
					Ink.poly(ci, heart, Color("c0303a"), 2.5 * s)
					ci.draw_polyline(PackedVector2Array([hc + Vector2(0, -8) * s, hc + Vector2(-4, 0) * s, hc + Vector2(4, 4) * s, hc + Vector2(0, 12) * s]), Ink.INK, 2.0 * s, true)

## Page variants of the clues. Returns true if it drew the clue.
static func _paint_variant(ci: CanvasItem, k: String, v: String, o: Vector2, s: float, tt: float) -> bool:
	match v:
		"cluster":
			Ink.ellipse(ci, o + Vector2(0, 8) * s, 150 * s, 26 * s, Color("4a3524"), 2.5 * s)
			for cx in [-95.0, -20.0, 60.0, 115.0]:
				var n := 7 if cx < 100.0 else 4
				for j in n:
					var a := j * 2.4
					var rr := 15.0 * sqrt(j + 0.3)
					var p := Vector2(cx + cos(a) * rr, 6.0 + sin(a) * rr * 0.45)
					Ink.circle(ci, o + p * s, 9.0 * s, Color("2c1d12"), 1.8 * s, Color("6b5236"))
			return true
		"clot":
			for i in 7:
				var c := o + Vector2(-110 + i * 36, 4 + (i % 2) * 6) * s
				Ink.ellipse(ci, c, 18 * s, 8 * s, Color("8c7f73"), 1.5 * s)
			for p in [Vector2(-70, 0), Vector2(10, 6), Vector2(80, -2)]:
				var c2: Vector2 = o + p * s
				Ink.ellipse(ci, c2, 46 * s, 14 * s, Color("8a1620"), 2.0 * s)
				for j in 5:
					var lc := c2 + Vector2(-26 + j * 13, -4 - (j % 2) * 4) * s
					Ink.circle(ci, lc, (9 - (j % 3)) * s, Color("3a0408"), 2.0 * s, Color("5a0a10"))
				ci.draw_circle(c2 + Vector2(-8, -10) * s, 2.5 * s, Color(1, 1, 1, 0.3))
			return true
		"catalase":
			Ink.ellipse(ci, o + Vector2(0, 6) * s, 140 * s, 22 * s, Color("4a3524"), 2.0 * s)
			Ink.ellipse(ci, o + Vector2(40, 6) * s, 70 * s, 12 * s, Color(0.55, 0.65, 0.7, 0.8), 1.5 * s)
			for i in 14:
				var bx := 40.0 + sin(i * 2.7) * 58.0
				var by := 2.0 - fmod(tt * 30.0 + i * 13.0, 40.0)
				var br := 3.0 + (i % 3) * 2.0
				ci.draw_arc(o + Vector2(bx, by) * s, br * s, 0.0, TAU, 12, Color(1, 1, 1, 0.8), 1.5 * s, true)
			var tr := Transform2D(1.5, o + Vector2(-70, -6) * s)
			var bot := PackedVector2Array([Vector2(-16, 22), Vector2(16, 22), Vector2(14, -6), Vector2(6, -14), Vector2(6, -26), Vector2(-6, -26), Vector2(-6, -14), Vector2(-14, -6)])
			for i in bot.size():
				bot[i] = tr * (bot[i] * 1.7 * s)
			Ink.poly(ci, bot, Color(0.7, 0.8, 0.95, 0.7), 2.5 * s)
			ci.draw_string(ThemeDB.fallback_font, tr * (Vector2(-19, 18) * s), "H2O2", HORIZONTAL_ALIGNMENT_LEFT, -1, int(15 * s), Ink.RED)
			return true
		"chapel":
			var hill := PackedVector2Array([Vector2(-260, 10)])
			hill.append_array(Ink.cubic(Vector2(-260, 10), Vector2(-200, -120), Vector2(200, -130), Vector2(260, 10), 20))
			for i in hill.size():
				hill[i] = o + hill[i] * s
			Ink.poly(ci, hill, Color("5a6a3a"), 3.0 * s)
			var body := PackedVector2Array([Vector2(-120, 10), Vector2(-120, -150), Vector2(0, -230), Vector2(120, -150), Vector2(120, 10)])
			for i in body.size():
				body[i] = o + body[i] * s
			Ink.poly(ci, body, Color("b8a890"), 3.0 * s)
			Ink.poly(ci, PackedVector2Array([o + Vector2(-10, -230) * s, o + Vector2(10, -230) * s, o + Vector2(10, -290) * s, o + Vector2(-10, -290) * s]), Color("8a7a66"), 2.0 * s)
			ci.draw_line(o + Vector2(-18, -275) * s, o + Vector2(18, -275) * s, Ink.INK, 4.0 * s)
			# left door shut, right door hanging open and crusted
			Ink.poly(ci, PackedVector2Array([o + Vector2(-70, 10) * s, o + Vector2(-70, -80) * s, o + Vector2(-20, -80) * s, o + Vector2(-20, 10) * s]), Color("5a3a22"), 2.5 * s)
			Ink.poly(ci, PackedVector2Array([o + Vector2(20, 10) * s, o + Vector2(20, -80) * s, o + Vector2(70, -80) * s, o + Vector2(70, 10) * s]), Color("140808"), 2.5 * s)
			var dr := Transform2D(0.5, o + Vector2(72, -78) * s)
			var door := PackedVector2Array([Vector2(0, 0), Vector2(46, 0), Vector2(46, 86), Vector2(0, 86)])
			for i in door.size():
				door[i] = dr * (door[i] * s)
			Ink.poly(ci, door, Color("5a3a22"), 2.5 * s)
			for j in 6:
				Ink.circle(ci, dr * (Vector2(6 + (j % 3) * 16, 10 + j * 13) * s), (7 + (j % 2) * 3) * s, Color("8a9a6a"), 2.0 * s, Color("c8d0a0"))
			for j in 5:
				Ink.circle(ci, o + Vector2(140 + j * 22, 4 - (j % 2) * 3) * s, 5 * s, Color("5a3a22"), 1.5 * s)
			return true
	return false
