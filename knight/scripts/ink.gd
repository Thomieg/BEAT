class_name Ink
extends RefCounted
## Drawing helpers for the illuminated-manuscript look: flat colour, thick ink outlines.

const INK := Color("1b0f0c")
const GOLD := Color("e8c25a")
const PARCH := Color("f1e3c2")
const RED := Color("7a1f18")

static func ell_pts(c: Vector2, rx: float, ry: float, n := 28, rot := 0.0) -> PackedVector2Array:
	var p := PackedVector2Array()
	for i in n:
		var a := TAU * i / n
		p.append(c + Vector2(cos(a) * rx, sin(a) * ry).rotated(rot))
	return p

static func closed(p: PackedVector2Array) -> PackedVector2Array:
	var q := p.duplicate()
	if q.size() > 0:
		q.append(q[0])
	return q

static func poly(ci: CanvasItem, p: PackedVector2Array, fill: Color, lw := 3.0, stroke := INK) -> void:
	if p.size() < 3:
		return
	ci.draw_colored_polygon(p, fill)
	if lw > 0.0:
		ci.draw_polyline(closed(p), stroke, lw, true)

static func ellipse(ci: CanvasItem, c: Vector2, rx: float, ry: float, fill: Color, lw := 3.0, stroke := INK, rot := 0.0) -> void:
	poly(ci, ell_pts(c, rx, ry, 28, rot), fill, lw, stroke)

static func circle(ci: CanvasItem, c: Vector2, r: float, fill: Color, lw := 3.0, stroke := INK) -> void:
	if fill.a > 0.0:
		ci.draw_circle(c, r, fill)
	if lw > 0.0:
		ci.draw_arc(c, r, 0.0, TAU, 36, stroke, lw, true)

## Thick inked stroke with round caps: dark outline first, then the colour.
static func line(ci: CanvasItem, p: PackedVector2Array, w: float, col: Color) -> void:
	if p.size() < 2:
		return
	var ow := w + 5.0
	ci.draw_polyline(p, INK, ow, true)
	ci.draw_circle(p[0], ow * 0.5, INK)
	ci.draw_circle(p[p.size() - 1], ow * 0.5, INK)
	ci.draw_polyline(p, col, w, true)
	ci.draw_circle(p[0], w * 0.5, col)
	ci.draw_circle(p[p.size() - 1], w * 0.5, col)

static func quad(a: Vector2, b: Vector2, c: Vector2, n := 10) -> PackedVector2Array:
	var p := PackedVector2Array()
	for i in n + 1:
		var t := float(i) / n
		p.append(a.lerp(b, t).lerp(b.lerp(c, t), t))
	return p

static func cubic(a: Vector2, b: Vector2, c: Vector2, d: Vector2, n := 14) -> PackedVector2Array:
	var p := PackedVector2Array()
	for i in n + 1:
		var t := float(i) / n
		var u := 1.0 - t
		p.append(a * u * u * u + b * 3.0 * u * u * t + c * 3.0 * u * t * t + d * t * t * t)
	return p

## Shaded ball: stacked circles drift toward the highlight, then an ink rim and a glint.
static func sphere(ci: CanvasItem, c: Vector2, r: float, dark: Color, mid: Color, light: Color, lw := 3.0) -> void:
	ci.draw_circle(c, r, dark)
	var hl := Vector2(-0.35, -0.4) * r
	for i in 6:
		var k := (i + 1) / 6.0
		var col := dark.lerp(mid, minf(1.0, k * 1.6)) if k < 0.6 else mid.lerp(light, (k - 0.6) / 0.4)
		ci.draw_circle(c + hl * k, r * (1.0 - k * 0.72), col)
	ci.draw_arc(c, r, 0.0, TAU, 36, INK, lw, true)
	ci.draw_circle(c + hl * 1.05, r * 0.17, Color(1, 1, 1, 0.75))

## Vertical gradient rectangle.
static func vgrad(ci: CanvasItem, r: Rect2, top: Color, bottom: Color) -> void:
	var p := PackedVector2Array([r.position, Vector2(r.end.x, r.position.y), r.end, Vector2(r.position.x, r.end.y)])
	ci.draw_polygon(p, PackedColorArray([top, top, bottom, bottom]))

## A soft round texture shared by lights, glows and particles.
static func radial_tex(size := 256, hard := false) -> GradientTexture2D:
	var g := Gradient.new()
	if hard:
		g.offsets = PackedFloat32Array([0.0, 0.62, 0.7])
		g.colors = PackedColorArray([Color.WHITE, Color.WHITE, Color(1, 1, 1, 0)])
	else:
		g.offsets = PackedFloat32Array([0.0, 0.35, 1.0])
		g.colors = PackedColorArray([Color.WHITE, Color(1, 1, 1, 0.45), Color(1, 1, 1, 0)])
	var t := GradientTexture2D.new()
	t.gradient = g
	t.fill = GradientTexture2D.FILL_RADIAL
	t.fill_from = Vector2(0.5, 0.5)
	t.fill_to = Vector2(1.0, 0.5)
	t.width = size
	t.height = size
	return t
