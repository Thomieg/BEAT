extends Control
## The gold lens that zooms in on a clue.

var kind := "prints"
var opt := {}
var t := 0.0

func _process(dt: float) -> void:
	t += dt
	queue_redraw()

func _draw() -> void:
	var c := size / 2.0
	var r := minf(size.x, size.y) / 2.0 - 8.0
	draw_circle(c, r, Color("d9c79e"))
	var o := c + Vector2(0, r * 0.32)
	var s := 0.95 if kind == "lair" else (1.15 if kind == "tunnels" else 1.55)
	if kind == "tunnels":
		s = 0.55
	var oo := opt.duplicate()
	oo["t"] = t
	draw_circle(c, r, Color(0.35, 0.25, 0.18, 0.25))
	Clue.paint(self, kind, o, s, oo)
	# mask the overflow with a thick parchment ring, then the gold rim
	draw_arc(c, r + 40.0, 0.0, TAU, 64, Color("f3e6c8"), 80.0, true)
	draw_arc(c, r, 0.0, TAU, 64, Ink.INK, 6.0, true)
	draw_arc(c, r - 5.0, 0.0, TAU, 64, Ink.GOLD, 5.0, true)
	draw_arc(c, r - 9.0, 0.0, TAU, 64, Ink.INK, 1.5, true)
	draw_arc(c, r * 0.8, -2.4, -1.7, 12, Color(1, 1, 1, 0.35), 4.0, true)
