extends Node2D
## Ink and blood splats that stay on the floor for the rest of the fight.

var items := []

func splat(pos: Vector2, col: Color, r: float, kind := "ink") -> void:
	if items.size() > 90:
		items.pop_front()
	var pts := []
	for i in 12:
		pts.append(r * randf_range(0.6, 1.2))
	items.append({"p": pos, "col": col, "r": r, "pts": pts, "kind": kind, "rot": randf() * TAU, "a": 1.0})
	for i in 3:
		var rr := r * randf_range(0.15, 0.35)
		var sp := []
		for j in 8:
			sp.append(rr * randf_range(0.7, 1.2))
		items.append({"p": pos + Vector2(randf_range(-r * 2, r * 2), randf_range(-3, 5)), "col": col, "r": rr, "pts": sp, "kind": "small", "rot": 0.0, "a": 1.0})
	queue_redraw()

func clear() -> void:
	items.clear()
	queue_redraw()

func _process(dt: float) -> void:
	var changed := false
	for d in items:
		if d["kind"] == "green":
			d["a"] -= dt * 0.15
			changed = true
	if changed:
		items = items.filter(func(d): return d["a"] > 0.0)
		queue_redraw()

func _draw() -> void:
	for d in items:
		var c: Vector2 = d["p"]
		if d["kind"] == "blood":
			draw_colored_polygon(Ink.ell_pts(c, d["r"] * 2.3, d["r"] * 0.75), Color(0.96, 0.88, 0.67, 0.16))
			draw_polyline(Ink.closed(Ink.ell_pts(c, d["r"] * 2.3, d["r"] * 0.75)), Color(1.0, 0.92, 0.75, 0.35), 2.0, true)
		var p := PackedVector2Array()
		var n: int = d["pts"].size()
		for i in n:
			var a: float = d["rot"] + TAU * i / n
			p.append(c + Vector2(cos(a), sin(a) * 0.32) * d["pts"][i])
		draw_colored_polygon(p, Color(d["col"], d["col"].a * d["a"]))
