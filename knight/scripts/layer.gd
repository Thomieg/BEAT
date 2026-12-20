extends Node2D
## One parallax layer of a scene. depth 0 = far, 1 = middle, 2 = ground.

const INK := Ink.INK
var kind := "road"
var depth := 0
var width := 2400.0
var ground_y := 452.0
var torches := []  # local positions, for lights and flames
var t := 0.0

func setup(k: String, d: int, w: float) -> void:
	kind = k
	depth = d
	width = w
	torches.clear()
	if kind == "cavern" and depth == 1:
		var x := 260.0
		while x < width - 100.0:
			torches.append(Vector2(x, ground_y - 168.0))
			x += 420.0
	queue_redraw()

func _process(dt: float) -> void:
	t += dt
	if torches.size() > 0:
		queue_redraw()

func _draw() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(kind) + depth * 7919
	if kind == "cavern":
		_cavern(rng)
	else:
		_outdoor(rng)

func _stal(x: float, top: bool, w: float, h: float, fill: Color, rim := true) -> void:
	var p: PackedVector2Array
	if top:
		p = Ink.cubic(Vector2(x - w, -5), Vector2(x - w * 0.6, h * 0.4), Vector2(x - w * 0.15, h * 0.8), Vector2(x, h), 8)
		p.append_array(Ink.cubic(Vector2(x, h), Vector2(x + w * 0.15, h * 0.8), Vector2(x + w * 0.6, h * 0.4), Vector2(x + w, -5), 8))
	else:
		var b := ground_y + 14.0
		p = Ink.cubic(Vector2(x - w, b), Vector2(x - w * 0.6, b - h * 0.4), Vector2(x - w * 0.15, b - h * 0.8), Vector2(x, b - h), 8)
		p.append_array(Ink.cubic(Vector2(x, b - h), Vector2(x + w * 0.15, b - h * 0.8), Vector2(x + w * 0.6, b - h * 0.4), Vector2(x + w, b), 8))
	Ink.poly(self, p, fill, 2.5 if rim else 0.0)

func _cavern(rng: RandomNumberGenerator) -> void:
	match depth:
		0:
			Ink.vgrad(self, Rect2(0, 0, width, 540), Color("0d0610"), Color("2a1230"))
			Ink.vgrad(self, Rect2(0, 300, width, 240), Color("2a1230"), Color("140716"))
			var x := -40.0
			while x < width + 40.0:
				_stal(x, true, rng.randf_range(20, 60), rng.randf_range(80, 250), Color("1f0c25"), false)
				x += rng.randf_range(40, 110)
			x = -40.0
			while x < width + 40.0:
				_stal(x, false, rng.randf_range(25, 65), rng.randf_range(60, 210), Color("1b0a20"), false)
				x += rng.randf_range(50, 140)
			for i in 40:
				var p := Vector2(rng.randf() * width, ground_y - 10.0 - rng.randf() * 220.0)
				draw_circle(p, rng.randf_range(1.2, 2.4), Color(0.45, 0.95, 0.82, 0.8))
				draw_circle(p, 6.0, Color(0.45, 0.95, 0.82, 0.12))
		1:
			var x := -30.0
			while x < width + 30.0:
				var w := rng.randf_range(26, 72)
				var h := rng.randf_range(70, 220)
				_stal(x, true, w, h, Color("3a1a3c"))
				_stal(x - w * 0.28, true, w * 0.33, h * 0.85, Color(0.45, 0.22, 0.42, 0.35), false)
				x += rng.randf_range(70, 180)
			x = -30.0
			while x < width + 30.0:
				var w2 := rng.randf_range(30, 70)
				var h2 := rng.randf_range(60, 170)
				_stal(x, false, w2, h2, Color("331634"))
				x += rng.randf_range(120, 280)
			for i in 16:
				var cx := rng.randf() * width
				var n := 2 + rng.randi() % 3
				for j in n:
					var a := (j - (n - 1) / 2.0) * 0.4 + rng.randf_range(-0.1, 0.1)
					var L := rng.randf_range(16, 46)
					var tr := Transform2D(a, Vector2(cx + j * 7, ground_y + 4))
					var cp := PackedVector2Array([Vector2(-5, 0), Vector2(-4, -L), Vector2(0, -L - 9), Vector2(4, -L), Vector2(5, 0)])
					Ink.poly(self, tr * cp, Color("b88ad9"), 2.0)
					draw_line(tr * Vector2(-2, -2), tr * Vector2(-2, -L), Color(1, 1, 1, 0.4), 2.0)
			for tp in torches:
				var p: Vector2 = tp
				Ink.line(self, PackedVector2Array([p + Vector2(-18, 48), p + Vector2(0, 18)]), 4, Color("5b4a3e"))
				Ink.poly(self, PackedVector2Array([p + Vector2(-10, 8), p + Vector2(10, 8), p + Vector2(6, 22), p + Vector2(-6, 22)]), Color("3a2a20"), 2.5)
				for i in 3:
					var fl := sin(t * 14.0 + i * 2.0 + p.x) * 0.5 + 0.5
					var fp := Ink.quad(p + Vector2(-8 + i * 3, 10), p + Vector2(-10 + i * 4, -10 - fl * 8), p + Vector2((i - 1) * 3, -22 - fl * 10), 5)
					fp.append_array(Ink.quad(p + Vector2((i - 1) * 3, -22 - fl * 10), p + Vector2(10 - i * 4, -8), p + Vector2(8 - i * 3, 10), 5))
					draw_colored_polygon(fp, [Color("ff7a1a"), Color("ffb02e"), Color("fff0b0")][i])
		2:
			_ground(rng, Color("55253a"), Color("301324"), Color("110510"), Color("8a4462"))

func _ground(rng: RandomNumberGenerator, top: Color, mid: Color, bot: Color, rim: Color) -> void:
	var edge := PackedVector2Array()
	var x := 0.0
	while x <= width:
		edge.append(Vector2(x, ground_y + sin(x * 0.013) * 3.0 + rng.randf() * 3.0))
		x += 30.0
	var body := edge.duplicate()
	body.append(Vector2(width, 560))
	body.append(Vector2(0, 560))
	var cols := PackedColorArray()
	for i in edge.size():
		cols.append(top)
	cols.append(bot)
	cols.append(bot)
	draw_polygon(body, cols)
	draw_rect(Rect2(0, ground_y + 18, width, 120), Color(mid, 0.55))
	draw_polyline(edge, INK, 4.0, true)
	var e2 := PackedVector2Array()
	for p in edge:
		e2.append(p + Vector2(0, 2.5))
	draw_polyline(e2, rim, 2.0, true)
	for i in int(width / 12.0):
		var p := Vector2(rng.randf() * width, ground_y + 20.0 + rng.randf() * 70.0)
		var rx := rng.randf_range(3, 10)
		Ink.ellipse(self, p, rx, rx * 0.45, mid.darkened(0.2) if rng.randf() < 0.5 else mid.lightened(0.08), 1.2, Color(INK, 0.8))

func _tree(x: float, s: float, col: Color) -> void:
	var b := ground_y + 4.0
	Ink.poly(self, PackedVector2Array([Vector2(x - 6 * s, b), Vector2(x - 4 * s, b - 60 * s), Vector2(x + 4 * s, b - 60 * s), Vector2(x + 6 * s, b)]), Color("4a3322"), 2.5)
	for c in [Vector2(0, -88), Vector2(-26, -66), Vector2(26, -66), Vector2(0, -60)]:
		Ink.circle(self, Vector2(x, b) + c * s, 30.0 * s, col, 2.5)
	for c in [Vector2(-8, -96), Vector2(-30, -72), Vector2(20, -74)]:
		draw_circle(Vector2(x, b) + c * s, 10.0 * s, col.lightened(0.18))

func _outdoor(rng: RandomNumberGenerator) -> void:
	match depth:
		0:
			Ink.vgrad(self, Rect2(0, 0, width, 300), Color("1f2b4a"), Color("6e5a78"))
			Ink.vgrad(self, Rect2(0, 300, width, 240), Color("6e5a78"), Color("d08a5c"))
			Ink.circle(self, Vector2(width * 0.62, 150), 46, Color("f6e3b0"), 3.0)
			draw_circle(Vector2(width * 0.62, 150), 70, Color(1.0, 0.9, 0.7, 0.12))
			for i in 7:
				var c := Vector2(rng.randf() * width, 60 + rng.randf() * 140)
				Ink.ellipse(self, c, rng.randf_range(50, 110), rng.randf_range(10, 18), Color(0.85, 0.75, 0.8, 0.5), 0.0)
			for layer in 2:
				var hp := PackedVector2Array([Vector2(0, 540)])
				var x := 0.0
				while x <= width:
					hp.append(Vector2(x, 330 + layer * 40 + sin(x * 0.004 + layer) * 30 + sin(x * 0.011) * 14))
					x += 40.0
				hp.append(Vector2(width, 540))
				Ink.poly(self, hp, [Color("3b4566"), Color("2f3a4f")][layer], 2.0)
			if kind == "road":
				_windmill(width * 0.35, 360)
		1:
			var x := 40.0
			while x < width:
				_tree(x, rng.randf_range(0.8, 1.3), Color("2f5a3e") if kind != "lair" else Color("5a2f2a"))
				x += rng.randf_range(160, 340) if kind != "forest" else rng.randf_range(80, 150)
			if kind == "rocks":
				for i in 6:
					var sx := 180.0 + i * 120.0
					var h := rng.randf_range(90, 150)
					Ink.poly(self, PackedVector2Array([Vector2(sx - 22, ground_y + 6), Vector2(sx - 18, ground_y - h), Vector2(sx + 16, ground_y - h - 8), Vector2(sx + 22, ground_y + 6)]), Color("7d7f8a"), 3.0)
					draw_line(Vector2(sx - 8, ground_y - h + 20), Vector2(sx - 6, ground_y - 20), Color("5d5f6a"), 3.0)
			elif kind == "square":
				for i in 5:
					_house(120.0 + i * 190.0, rng)
			elif kind == "forest":
				_hut(860.0)
		2:
			if kind == "square":
				_ground(rng, Color("8c7f73"), Color("6b5f55"), Color("3a322c"), Color("b0a090"))
				for i in int(width / 40.0):
					for j in 4:
						Ink.ellipse(self, Vector2(i * 40.0 + (j % 2) * 20.0, ground_y + 18.0 + j * 18.0), 17, 7, Color("7d7166"), 1.5, Color(INK, 0.7))
			elif kind == "lair":
				_ground(rng, Color("7a3a34"), Color("5a2622"), Color("2a0f0e"), Color("a85a50"))
			else:
				_ground(rng, Color("6b5536"), Color("4a3a26"), Color("221a10"), Color("8f7a4e"))
				for i in int(width / 18.0):
					var gx := rng.randf() * width
					for k in 3:
						draw_line(Vector2(gx + k * 3, ground_y + 2), Vector2(gx + k * 3 + rng.randf_range(-4, 4), ground_y - rng.randf_range(6, 14)), Color("4f6b3a"), 2.0, true)

func _windmill(x: float, y: float) -> void:
	Ink.poly(self, PackedVector2Array([Vector2(x - 20, y + 60), Vector2(x - 12, y), Vector2(x + 12, y), Vector2(x + 20, y + 60)]), Color("3a3048"), 2.0)
	for i in 4:
		var a := i * PI / 2.0 + t * 0.2
		var d := Vector2(cos(a), sin(a))
		Ink.poly(self, PackedVector2Array([Vector2(x, y) + d * 6 + d.orthogonal() * 4, Vector2(x, y) + d * 70 + d.orthogonal() * 8, Vector2(x, y) + d * 70, Vector2(x, y) + d * 6]), Color("3a3048"), 1.5)

func _house(x: float, rng: RandomNumberGenerator) -> void:
	var b := ground_y + 4.0
	var w := rng.randf_range(80, 120)
	var h := rng.randf_range(90, 140)
	Ink.poly(self, PackedVector2Array([Vector2(x, b), Vector2(x, b - h), Vector2(x + w, b - h), Vector2(x + w, b)]), Color("e3d3b0"), 3.0)
	for k in 3:
		draw_line(Vector2(x + w * k / 2.0, b - h), Vector2(x + w * k / 2.0, b), Color("5a3a22"), 4.0)
	draw_line(Vector2(x, b - h * 0.5), Vector2(x + w, b - h * 0.5), Color("5a3a22"), 4.0)
	Ink.poly(self, PackedVector2Array([Vector2(x - 10, b - h), Vector2(x + w * 0.5, b - h - 50), Vector2(x + w + 10, b - h)]), Color("8a3a2a"), 3.0)
	Ink.poly(self, PackedVector2Array([Vector2(x + w * 0.6, b), Vector2(x + w * 0.6, b - 40), Vector2(x + w * 0.85, b - 40), Vector2(x + w * 0.85, b)]), Color("4a2a18"), 2.5)

func _hut(x: float) -> void:
	var b := ground_y + 4.0
	Ink.poly(self, PackedVector2Array([Vector2(x, b), Vector2(x, b - 80), Vector2(x + 120, b - 80), Vector2(x + 120, b)]), Color("8a6a46"), 3.0)
	Ink.poly(self, PackedVector2Array([Vector2(x - 20, b - 80), Vector2(x + 60, b - 140), Vector2(x + 140, b - 80)]), Color("b89a4e"), 3.0)
	Ink.poly(self, PackedVector2Array([Vector2(x + 44, b), Vector2(x + 44, b - 46), Vector2(x + 76, b - 46), Vector2(x + 76, b)]), Color("3a2414"), 2.5)
