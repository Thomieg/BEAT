extends Node2D
## Projectiles: the knight's bolts, stones and lantern flasks, and the serpent's toxin and blood rain.

var kind := "bolt"
var vel := Vector2.ZERO
var col := Color.WHITE
var form_id := ""
var heavy := false
var life := 2.0
var delay := 0.0
var dead := false
var t := 0.0

func _draw() -> void:
	match kind:
		"drop":
			if delay > 0.0:
				var al := 0.25 + 0.5 * (1.0 - delay / 0.9)
				var gy: float = get_meta("gy", 452.0)
				var c := Vector2(0, gy + 4.0 - position.y)
				draw_colored_polygon(Ink.ell_pts(c, 22, 6), Color(0.78, 0.12, 0.16, al * 0.6))
				draw_polyline(Ink.closed(Ink.ell_pts(c, 22, 6)), Color(1.0, 0.35, 0.31, al), 2.0, true)
				return
			var p := Ink.quad(Vector2(0, -14), Vector2(7, 2), Vector2(0, 6), 6)
			p.append_array(Ink.quad(Vector2(0, 6), Vector2(-7, 2), Vector2(0, -14), 6))
			Ink.poly(self, p, Color("c0202e"), 2.0)
		"glob":
			draw_circle(Vector2.ZERO, 16.0, Color(0.55, 0.94, 0.35, 0.18))
			Ink.circle(self, Vector2.ZERO, 9, Color("7fd04e"), 2.5)
			draw_circle(Vector2(-3, -3), 3.0, Color(1, 1, 1, 0.7))
		"bolt":
			var sg := signf(vel.x)
			draw_set_transform(Vector2.ZERO, 0.0, Vector2(sg, 1))
			Ink.line(self, PackedVector2Array([Vector2(-26, 0), Vector2(8, 0)]), 2.5, Color("e8e2d0"))
			Ink.poly(self, PackedVector2Array([Vector2(8, -5), Vector2(20, 0), Vector2(8, 5)]), col, 2.0)
			draw_line(Vector2(18, 0), Vector2(24, -4), col, 2.0)
			draw_line(Vector2(18, 0), Vector2(24, 4), col, 2.0)
			draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
		"flask":
			draw_set_transform(Vector2.ZERO, t * 12.0, Vector2.ONE)
			Ink.poly(self, PackedVector2Array([Vector2(-6, -8), Vector2(6, -8), Vector2(7, 8), Vector2(-7, 8)]), Color("3a2a20"), 2.0)
			draw_rect(Rect2(-4, -4, 8, 9), col)
			draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
			draw_circle(Vector2.ZERO, 14.0, Color(col, 0.2))
		_:
			Ink.circle(self, Vector2.ZERO, 6, col, 2.5)
