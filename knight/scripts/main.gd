extends Node2D
## A Knight's Bestiary: game flow (title, quest, trail, tunnels, camp, duel, bestiary page) and combat rules.

const VW := 960.0
const VH := 540.0
const GY := 452.0
const INK := Ink.INK
const GOLD := Ink.GOLD
const PARCH := Ink.PARCH
const RED := Ink.RED
const EFF := {
	"strong": {"t": "STRONG", "col": Color("ffd76a")},
	"fair": {"t": "FAIR", "col": Color("f3e6c6")},
	"weak": {"t": "WEAK", "col": Color("a9a2b4")},
	"blocked": {"t": "BLOCKED", "col": Color("ff6a55")},
	"guarded": {"t": "GUARDED", "col": Color("e8c25a")},
}
const SFX_SCRIPT := preload("res://scripts/sfx.gd")
const LAYER_SCRIPT := preload("res://scripts/layer.gd")
const KNIGHT_SCRIPT := preload("res://scripts/knight.gd")
const SERPENT_SCRIPT := preload("res://scripts/serpent.gd")
const CLUE_SCRIPT := preload("res://scripts/clue.gd")
const FX_SCRIPT := preload("res://scripts/fx.gd")
const DECALS_SCRIPT := preload("res://scripts/decals.gd")
const PROJ_SCRIPT := preload("res://scripts/proj.gd")
const HUD_SCRIPT := preload("res://scripts/hud.gd")
const LENS_SCRIPT := preload("res://scripts/lens.gd")
const W3D_SCRIPT := preload("res://scripts/world3d.gd")

var f_black: Font
var f_roman: Font
var f_ital: Font
var light_tex: Texture2D
var sfx
var cam: Camera2D
var cmod: CanvasModulate
var w3d  # world3d.gd: the cave in real 3D
var pars := []
var layers := []
var world: Node2D
var decals
var clue
var knight
var serpent
var projl: Node2D
var fx
var knight_light: PointLight2D
var eye_light: PointLight2D
var torch_lights := []
var ui_layer: CanvasLayer
var ui_root: Control
var hud
var panel: Control = null
var primary_btn: Button = null
var prompt_btn: Button
var counter_lbl: Label
var touch_layer: CanvasLayer
var theme_: Theme

var state := "title"
var page: Dictionary = Data.PAGES[0]
var page_i := 0
var save := ConfigFile.new()
const SAVE_PATH := "user://bestiary.cfg"
var clue_i := 0
var examined := false
var choice := {"id": -1, "shield": "plain", "tabard": "plain"}
var forms_sel := {}
var found := {}
var taught := {}
var stats := {"time": 0.0}
var combo := 0
var combo_t := 0.0
var best_combo := 0
var score := 0
var best := 0
var trauma := 0.0
var hs_until := 0
var slow_until := 0
var zoom_punch := 0.0
var world_w := 1900.0
var touch_mode := false
var autotest := false
var swap_ms := 0
var end_t := 0.0
var last_ms := 0
var drip_t := 2.0

# --- setup -----------------------------------------------------------------

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	randomize()
	f_black = load("res://fonts/UnifrakturMaguntia-Book.ttf")
	f_roman = load("res://fonts/IMFeENrm28P.ttf")
	f_ital = load("res://fonts/IMFeENit28P.ttf")
	light_tex = Ink.radial_tex(256)
	touch_mode = DisplayServer.is_touchscreen_available()
	autotest = "--autotest" in OS.get_cmdline_user_args()
	save.load(SAVE_PATH)
	_setup_input()
	_setup_pad()
	sfx = SFX_SCRIPT.new()
	sfx.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(sfx)
	w3d = Node3D.new()
	w3d.set_script(W3D_SCRIPT)
	w3d.game = self
	add_child(w3d)
	cmod = CanvasModulate.new()
	add_child(cmod)
	for i in 3:
		var p := Parallax2D.new()
		p.scroll_scale = Vector2([0.3, 0.6, 1.0][i], 1.0)
		p.process_mode = Node.PROCESS_MODE_PAUSABLE
		add_child(p)
		var l := Node2D.new()
		l.set_script(LAYER_SCRIPT)
		p.add_child(l)
		pars.append(p)
		layers.append(l)
	world = Node2D.new()
	world.process_mode = Node.PROCESS_MODE_PAUSABLE
	add_child(world)
	decals = Node2D.new()
	decals.set_script(DECALS_SCRIPT)
	world.add_child(decals)
	clue = Node2D.new()
	clue.set_script(CLUE_SCRIPT)
	world.add_child(clue)
	serpent = Node2D.new()
	serpent.set_script(SERPENT_SCRIPT)
	serpent.game = self
	world.add_child(serpent)
	Knight.load_sprites()
	knight = Node2D.new()
	knight.set_script(KNIGHT_SCRIPT)
	world.add_child(knight)
	knight.landed.connect(func(): sfx.play("land"); fx.burst(knight.position, Color(0.47, 0.31, 0.39, 0.6), 8, 140.0, 200.0))
	knight.swung.connect(func(): sfx.play("whoosh", -4.0, randf_range(0.9, 1.15)))
	projl = Node2D.new()
	world.add_child(projl)
	fx = Node2D.new()
	fx.set_script(FX_SCRIPT)
	fx.game = self
	world.add_child(fx)
	knight_light = _light(Color(1.0, 0.82, 0.62), 0.9, 2.4)
	knight_light.position = Vector2(0, -70)
	knight.add_child(knight_light)
	eye_light = _light(Color(0.75, 0.45, 1.0), 0.8, 1.4)
	world.add_child(eye_light)
	cam = Camera2D.new()
	cam.position = Vector2(VW / 2.0, VH / 2.0)
	cam.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(cam)
	cam.make_current()
	_build_ui()
	_build_touch()
	last_ms = Time.get_ticks_msec()
	show_title()
	if autotest:
		_run_autotest()
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--page="):
			set_page(int(a.substr(7)))
		if a.begins_with("--skip="):
			_skip_to(a.substr(7))

## Jumps straight to a screen, for testing: --skip=camp, --skip=fight, --skip=tunnels, --skip=clueN.
func _skip_to(what: String) -> void:
	await get_tree().process_frame
	if what == "camp":
		show_camp()
	elif what == "fight":
		choice["id"] = page["answer"]
		start_fight()
	elif what == "win":
		choice["id"] = page["answer"]
		start_fight()
		await get_tree().create_timer(0.5).timeout
		serpent.hp = 1.0
		strike("peng", serpent.head(), 0, true, 30.0)
	elif what == "tunnels":
		start_trail(page["clues"].size() - 1)
	elif what.begins_with("clue"):
		start_trail(int(what.substr(4)))

func _light(col: Color, energy: float, sc: float) -> PointLight2D:
	var L := PointLight2D.new()
	L.texture = light_tex
	L.color = col
	L.energy = energy
	L.texture_scale = sc
	return L

func _key(action: String, keys: Array, mouse := -1) -> void:
	if not InputMap.has_action(action):
		InputMap.add_action(action)
	for k in keys:
		var e := InputEventKey.new()
		e.physical_keycode = k
		InputMap.action_add_event(action, e)
	if mouse >= 0:
		var m := InputEventMouseButton.new()
		m.button_index = mouse
		InputMap.action_add_event(action, m)

func _pad(action: String, buttons: Array, axis := -1, dir := 0.0) -> void:
	for b in buttons:
		var e := InputEventJoypadButton.new()
		e.button_index = b
		InputMap.action_add_event(action, e)
	if axis >= 0:
		var m := InputEventJoypadMotion.new()
		m.axis = axis
		m.axis_value = dir
		InputMap.action_add_event(action, m)

## Controller: left stick or d-pad move, A jump, X strike, B roll, RB parry, Y flask,
## LB opsonize, LT membrane attack, RT ward, d-pad up next drug, d-pad down change form, Start pause.
func _setup_pad() -> void:
	_pad("left", [JOY_BUTTON_DPAD_LEFT], JOY_AXIS_LEFT_X, -1.0)
	_pad("right", [JOY_BUTTON_DPAD_RIGHT], JOY_AXIS_LEFT_X, 1.0)
	_pad("jump", [JOY_BUTTON_A])
	_pad("confirm", [JOY_BUTTON_A])
	_pad("strike", [JOY_BUTTON_X])
	_pad("roll", [JOY_BUTTON_B])
	_pad("parry", [JOY_BUTTON_RIGHT_SHOULDER])
	_pad("flask", [JOY_BUTTON_Y])
	_pad("hands", [JOY_BUTTON_LEFT_SHOULDER])
	_pad("mac", [], JOY_AXIS_TRIGGER_LEFT, 1.0)
	_pad("ward", [], JOY_AXIS_TRIGGER_RIGHT, 1.0)
	_pad("next_form", [JOY_BUTTON_DPAD_DOWN])
	if not InputMap.has_action("next_weapon"):
		InputMap.add_action("next_weapon")
	_pad("next_weapon", [JOY_BUTTON_DPAD_UP])
	_pad("pause", [JOY_BUTTON_START])
	for a in ["left", "right", "mac", "ward"]:
		InputMap.action_set_deadzone(a, 0.4)

func _setup_input() -> void:
	_key("left", [KEY_A, KEY_LEFT])
	_key("right", [KEY_D, KEY_RIGHT])
	_key("jump", [KEY_W, KEY_UP])
	_key("roll", [KEY_SPACE, KEY_SHIFT])
	_key("strike", [KEY_J], MOUSE_BUTTON_LEFT)
	_key("parry", [KEY_K], MOUSE_BUTTON_RIGHT)
	_key("flask", [KEY_F])
	_key("hands", [KEY_Q])
	_key("mac", [KEY_E])
	_key("ward", [KEY_R])
	_key("next_form", [KEY_TAB])
	_key("pause", [KEY_ESCAPE, KEY_P])
	_key("confirm", [KEY_ENTER, KEY_KP_ENTER])
	for i in 6:
		_key("w%d" % (i + 1), [KEY_1 + i])

# --- UI kit ----------------------------------------------------------------

func _box(bg: Color, border: Color, bw := 2, radius := 8, pad := Vector4(16, 9, 16, 9)) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = border
	s.set_border_width_all(bw)
	s.set_corner_radius_all(radius)
	s.content_margin_left = pad.x
	s.content_margin_top = pad.y
	s.content_margin_right = pad.z
	s.content_margin_bottom = pad.w
	return s

func _build_ui() -> void:
	theme_ = Theme.new()
	theme_.default_font = f_roman
	theme_.default_font_size = 18
	theme_.set_color("font_color", "Label", INK)
	theme_.set_stylebox("normal", "Button", _box(Color("7a1f18"), GOLD))
	theme_.set_stylebox("hover", "Button", _box(Color("962a20"), Color("ffd970")))
	theme_.set_stylebox("pressed", "Button", _box(Color("5a160f"), GOLD))
	theme_.set_stylebox("focus", "Button", _box(Color(0, 0, 0, 0), Color("ffd970"), 2))
	theme_.set_stylebox("disabled", "Button", _box(Color("6a5a4a"), Color("8a7a6a")))
	for c in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		theme_.set_color(c, "Button", Color("f6ead0"))
	theme_.set_font_size("font_size", "Button", 19)
	theme_.set_type_variation("Choice", "Button")
	theme_.set_stylebox("normal", "Choice", _box(Color("e6d4a8"), Color("8a6a3e"), 2, 6, Vector4(12, 7, 12, 7)))
	theme_.set_stylebox("hover", "Choice", _box(Color("efdfb6"), Color("b8902e"), 2, 6, Vector4(12, 7, 12, 7)))
	theme_.set_stylebox("pressed", "Choice", _box(Color("2a1a0e"), GOLD, 3, 6, Vector4(12, 7, 12, 7)))
	theme_.set_stylebox("hover_pressed", "Choice", _box(Color("2a1a0e"), GOLD, 3, 6, Vector4(12, 7, 12, 7)))
	for c in ["font_color", "font_hover_color", "font_focus_color"]:
		theme_.set_color(c, "Choice", INK)
	theme_.set_color("font_pressed_color", "Choice", Color("f6ead0"))
	theme_.set_color("font_hover_pressed_color", "Choice", Color("f6ead0"))
	theme_.set_font_size("font_size", "Choice", 16)
	theme_.set_font("normal_font", "RichTextLabel", f_roman)
	theme_.set_font("italics_font", "RichTextLabel", f_ital)
	theme_.set_font("bold_font", "RichTextLabel", f_roman)
	theme_.set_color("default_color", "RichTextLabel", INK)
	theme_.set_font_size("normal_font_size", "RichTextLabel", 17)
	theme_.set_font_size("italics_font_size", "RichTextLabel", 18)
	theme_.set_font_size("bold_font_size", "RichTextLabel", 17)
	ui_layer = CanvasLayer.new()
	ui_layer.layer = 10
	ui_layer.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(ui_layer)
	ui_root = Control.new()
	ui_root.theme = theme_
	ui_root.size = Vector2(VW, VH)
	ui_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui_layer.add_child(ui_root)
	hud = Control.new()
	hud.set_script(HUD_SCRIPT)
	hud.game = self
	hud.size = Vector2(VW, VH)
	hud.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui_root.add_child(hud)
	prompt_btn = Button.new()
	prompt_btn.text = "Examine"
	prompt_btn.position = Vector2(380, 470)
	prompt_btn.custom_minimum_size = Vector2(200, 48)
	prompt_btn.visible = false
	prompt_btn.pressed.connect(_on_prompt)
	ui_root.add_child(prompt_btn)
	counter_lbl = Label.new()
	counter_lbl.position = Vector2(480, 18)
	counter_lbl.size = Vector2(410, 30)
	counter_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	var ls := LabelSettings.new()
	ls.font = f_roman
	ls.font_size = 17
	ls.font_color = PARCH
	ls.outline_size = 6
	ls.outline_color = INK
	counter_lbl.label_settings = ls
	ui_root.add_child(counter_lbl)
	var pause_btn := Button.new()
	pause_btn.text = "II"
	pause_btn.position = Vector2(904, 10)
	pause_btn.custom_minimum_size = Vector2(46, 44)
	pause_btn.pressed.connect(toggle_pause)
	pause_btn.focus_mode = Control.FOCUS_NONE
	pause_btn.name = "PauseBtn"
	ui_root.add_child(pause_btn)

func parch_box() -> StyleBoxFlat:
	var s := _box(Color("f3e6c8"), RED, 3, 6, Vector4(30, 24, 30, 24))
	s.shadow_color = Color(0, 0, 0, 0.55)
	s.shadow_size = 18
	return s

func close_panel() -> void:
	if panel != null:
		panel.queue_free()
	panel = null
	primary_btn = null

## Opens a parchment scroll. where: "center", "bottom" or "top".
func open_panel(width: float, where := "center", dim := true) -> VBoxContainer:
	close_panel()
	sfx.play("page", -6.0)
	var root := Control.new()
	root.size = Vector2(VW, VH)
	root.mouse_filter = Control.MOUSE_FILTER_STOP if dim else Control.MOUSE_FILTER_IGNORE
	if dim:
		var cr := ColorRect.new()
		cr.color = Color(0.03, 0.01, 0.05, 0.55)
		cr.size = Vector2(VW, VH)
		root.add_child(cr)
	var pc := PanelContainer.new()
	pc.add_theme_stylebox_override("panel", parch_box())
	pc.custom_minimum_size = Vector2(width, 0)
	root.add_child(pc)
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 10)
	pc.add_child(vb)
	ui_root.add_child(root)
	panel = root
	root.modulate.a = 0.0
	create_tween().tween_property(root, "modulate:a", 1.0, 0.2)
	pc.resized.connect(func():
		var y := (VH - pc.size.y) / 2.0 if where == "center" else (VH - pc.size.y - 14.0 if where == "bottom" else 60.0)
		pc.position = Vector2((VW - pc.size.x) / 2.0, maxf(8.0, y)))
	_shrink(pc)
	return vb

## Wrapped labels report a tall minimum size before their width is known, so
## shrink the scroll to its real content once layout has settled.
func _shrink(pc: PanelContainer) -> void:
	for i in 3:
		await get_tree().process_frame
		if not is_instance_valid(pc):
			return
		pc.reset_size()

func add_label(parent: Control, text: String, size: int, font: Font = null, col := INK, align := HORIZONTAL_ALIGNMENT_CENTER) -> Label:
	var l := Label.new()
	l.text = text
	var ls := LabelSettings.new()
	ls.font = font if font != null else f_roman
	ls.font_size = size
	ls.font_color = col
	l.label_settings = ls
	l.horizontal_alignment = align
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	parent.add_child(l)
	return l

func add_rich(parent: Control, bb: String, width: float) -> RichTextLabel:
	var r := RichTextLabel.new()
	r.bbcode_enabled = true
	r.fit_content = true
	r.scroll_active = false
	r.custom_minimum_size = Vector2(width, 0)
	r.text = bb
	parent.add_child(r)
	return r

func add_button(parent: Control, text: String, cb: Callable, primary := true, variation := "") -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(0, 46)
	if variation != "":
		b.theme_type_variation = variation
	b.pressed.connect(func(): sfx.play("page", -10.0); cb.call())
	parent.add_child(b)
	if primary:
		primary_btn = b
	return b

func centered_row(parent: Control) -> HBoxContainer:
	var h := HBoxContainer.new()
	h.alignment = BoxContainer.ALIGNMENT_CENTER
	h.add_theme_constant_override("separation", 12)
	parent.add_child(h)
	return h

# --- touch -----------------------------------------------------------------

func _touch_btn(action: String, pos: Vector2, r: float, label: String, visible_tex := true) -> void:
	var b := TouchScreenButton.new()
	var tex := Ink.radial_tex(int(r * 2), true)
	b.texture_normal = tex if visible_tex else null
	var sh := CircleShape2D.new()
	sh.radius = r
	b.shape = sh
	b.shape_centered = true
	b.action = action
	b.position = pos - Vector2(r, r)
	b.modulate = Color(0.1, 0.04, 0.09, 0.5) if visible_tex else Color(1, 1, 1, 0)
	b.visibility_mode = TouchScreenButton.VISIBILITY_TOUCHSCREEN_ONLY
	b.passby_press = action in ["left", "right"]
	touch_layer.add_child(b)
	if label != "":
		var l := Label.new()
		l.text = label
		var ls := LabelSettings.new()
		ls.font = f_roman
		ls.font_size = 22 if r > 40 else 16
		ls.font_color = PARCH
		ls.outline_size = 5
		ls.outline_color = INK
		l.label_settings = ls
		l.size = Vector2(r * 2, r * 2)
		l.position = pos - Vector2(r, r)
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		l.mouse_filter = Control.MOUSE_FILTER_IGNORE
		touch_layer.add_child(l)

func _build_touch() -> void:
	touch_layer = CanvasLayer.new()
	touch_layer.layer = 9
	add_child(touch_layer)
	_touch_btn("left", Vector2(78, 472), 44, "‹")
	_touch_btn("right", Vector2(180, 472), 44, "›")
	_touch_btn("strike", Vector2(872, 456), 54, "Strike")
	_touch_btn("roll", Vector2(770, 494), 36, "Roll")
	_touch_btn("jump", Vector2(790, 392), 36, "Jump")
	_touch_btn("parry", Vector2(886, 346), 34, "Parry")
	_touch_btn("flask", Vector2(792, 306), 26, "Flask")
	for i in 3:
		_touch_btn(["hands", "mac", "ward"][i], spell_pos_touch(i), 24, "", false)
	for i in 6:
		_touch_btn("w%d" % (i + 1), Vector2(slot_x(i), 500), 27, "", false)
	touch_layer.visible = false

func slot_x(i: int) -> float:
	return 480.0 + (i - 2.5) * 58.0

func spell_pos_touch(i: int) -> Vector2:
	return [Vector2(690, 494), Vector2(690, 424), Vector2(712, 356)][i]

func spell_pos(i: int) -> Vector2:
	return spell_pos_touch(i) if touch_mode else Vector2(690 + i * 54, 500)

func slot_form(i: int) -> Dictionary:
	var W: Dictionary = Data.WEAPONS[i]
	return W["forms"][forms_sel.get(W["id"], 0)]

func paint_weapon_icon(ci: CanvasItem, id: String, col: Color, mark: String) -> void:
	Knight.paint_weapon(ci, id, col, mark, false, 0.0)

# --- scenes ----------------------------------------------------------------

func set_scene(kind: String, width: float) -> void:
	world_w = width
	for i in 3:
		var sc: float = [0.3, 0.6, 1.0][i]
		layers[i].setup(kind, i, VW + (width - VW) * sc + 60.0)
	for L in torch_lights:
		L.queue_free()
	torch_lights.clear()
	for tp in layers[1].torches:
		var L := _light(Color(1.0, 0.6, 0.25), 1.25, 2.6)
		L.position = tp + Vector2(0, -16)
		layers[1].add_child(L)
		torch_lights.append(L)
	var outdoor := kind != "cavern"
	cmod.color = Color(0.9, 0.85, 0.9) if outdoor else Color(0.36, 0.28, 0.42)
	if kind == "lair":
		cmod.color = Color(0.82, 0.7, 0.75)
	knight_light.energy = 0.35 if outdoor else 0.95
	knight.max_x = width - 40.0
	knight.min_x = 40.0
	serpent.world_w = width
	cam.position = Vector2(VW / 2.0, VH / 2.0)
	sfx.drone(not outdoor)
	# Caves are drawn in real 3D; outdoor scenes stay in ink.
	var three := kind == "cavern"
	w3d.set_active(three)
	if three:
		w3d.build_cave(width)
		cmod.color = Color.WHITE
	for p in pars:
		p.visible = not three
	decals.visible = not three
	knight.draw_body = not three

func _reset_world() -> void:
	for p in projl.get_children():
		p.queue_free()
	decals.clear()
	clue.visible = false
	serpent.visible = false
	serpent.set_physics_process(false)
	eye_light.visible = false
	prompt_btn.visible = false
	counter_lbl.text = ""
	knight.att = null
	knight.vel = Vector2.ZERO
	knight.walk_to = -1.0
	hud.banner = {}

func show_title() -> void:
	sfx.music(false)
	state = "title"
	close_panel()
	_reset_world()
	set_scene("road", 1400.0)
	knight.position = Vector2(300, GY)
	knight.face = 1
	knight.controllable = false
	touch_layer.visible = false
	var vb := open_panel(640)
	add_label(vb, "A Knight's Bestiary", 52, f_black)
	add_label(vb, "Monsters made of microbiology", 18, f_ital, Color("7a5a3a"))
	add_rich(vb, "[center]A villager tells you who is sick. Follow the trail and read the clues, name the beast, choose your gear, then fight it with the right drug. Every hit tells you if your drug was the right call.[/center]", 580)
	var row := centered_row(vb)
	add_button(row, "Open the bestiary", show_book)
	var hint := "Tap the pad to move, and the buttons to strike, roll and parry." if touch_mode else "A D move · W jump · Space roll · J or click strike · K parry · F flask · 1–6 drugs · Q E R spells"
	add_label(vb, hint, 14, f_roman, Color("5a3a22"))

## The book of pages: pick a beast to hunt. Grades are saved on this device.
func show_book() -> void:
	state = "book"
	var vb := open_panel(700)
	add_label(vb, "The Bestiary", 44, f_black)
	add_label(vb, "Choose a page. Each one is a patient, a trail of clues and a beast.", 16, f_ital, Color("7a5a3a"))
	var roman := ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"]
	for i in Data.PAGES.size():
		var P: Dictionary = Data.PAGES[i]
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 14)
		vb.add_child(row)
		var lab := add_label(row, "Page %s · %s" % [roman[i], P["title"]], 22, f_roman, INK, HORIZONTAL_ALIGNMENT_LEFT)
		lab.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var gd: String = save.get_value(P["key"], "grade", "")
		var st := add_label(row, ("Grade " + gd) if gd != "" else "Not yet hunted", 16, f_ital, RED if gd != "" else Color("7a5a3a"), HORIZONTAL_ALIGNMENT_RIGHT)
		st.custom_minimum_size = Vector2(150, 0)
		var idx := i
		var b := add_button(row, "Hunt", func(): set_page(idx); show_quest(), i == _next_page())
		b.custom_minimum_size = Vector2(110, 42)
	add_label(vb, "More pages are being written.", 14, f_ital, Color("7a5a3a"))
	var br := centered_row(vb)
	add_button(br, "Back", show_title, false)

func _next_page() -> int:
	for i in Data.PAGES.size():
		if save.get_value(Data.PAGES[i]["key"], "grade", "") == "":
			return i
	return 0

func show_quest() -> void:
	state = "quest"
	close_panel()
	_reset_world()
	set_scene("road", 1400.0)
	clue.visible = true
	clue.kind = "npc"
	clue.variant = ""
	clue.npc_col = Color(page["npc"])
	clue.position = Vector2(620, GY)
	knight.position = Vector2(150, GY)
	knight.controllable = false
	knight.walk_to = 520.0
	var vb := open_panel(760, "bottom", false)
	add_label(vb, page["who"], 16, f_roman, RED, HORIZONTAL_ALIGNMENT_LEFT)
	add_rich(vb, "[i]“" + page["line"] + "”[/i]", 700)
	var row := centered_row(vb)
	add_button(row, "I will find it", func(): start_trail(0))

func start_trail(i: int) -> void:
	clue_i = i
	var c: Dictionary = page["clues"][i]
	close_panel()
	_reset_world()
	examined = false
	state = "trail"
	if c["kind"] == "tunnels":
		set_scene("cavern", VW)
		clue.visible = true
		clue.kind = "tunnels"
		clue.variant = ""
		clue.found_tunnel = -1
		clue.position = Vector2(520, GY)
		knight.position = Vector2(110, GY)
		knight.face = 1
		knight.controllable = false
		state = "tunnels"
		w3d._build_tunnels(520.0)
		clue.visible = not w3d.active
		counter_lbl.text = "Clue %d of %d" % [i + 1, page["clues"].size()]
		_open_tunnels()
		return
	set_scene(c["bg"], 1300.0)
	clue.visible = true
	clue.kind = c["kind"]
	clue.variant = c.get("v", "")
	clue.position = Vector2(760, GY)
	clue.glow = 0.0
	knight.position = Vector2(80, GY)
	knight.face = 1
	knight.controllable = true
	touch_layer.visible = touch_mode
	counter_lbl.text = "Clue %d of %d · %s" % [i + 1, page["clues"].size(), c["name"]]
	if i == 0:
		hud.show_banner("Follow the trail", "Walk to the clue and examine it. Every clue points at the beast without naming it.", 5.0)

func _on_prompt() -> void:
	if state == "trail":
		if not examined:
			examine()
		else:
			_next_clue()

func examine() -> void:
	var c: Dictionary = page["clues"][clue_i]
	examined = true
	prompt_btn.visible = false
	knight.controllable = false
	var vb := open_panel(840)
	add_label(vb, c["name"], 16, f_roman, RED)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 22)
	vb.add_child(row)
	var lens := Control.new()
	lens.set_script(LENS_SCRIPT)
	lens.kind = c["kind"]
	lens.opt = {"v": c.get("v", "")}
	lens.custom_minimum_size = Vector2(250, 250)
	row.add_child(lens)
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 10)
	row.add_child(col)
	add_rich(col, "[i]“" + c["say"] + "”[/i]", 500)
	add_rich(col, "[color=#7a1f18]What it means:[/color] " + c["lesson"], 500)
	var br := centered_row(vb)
	var last: bool = clue_i == page["clues"].size() - 1
	var nxt: Dictionary = {} if last else page["clues"][clue_i + 1]
	var label := "Enter the lair" if (not last and nxt["kind"] == "tunnels") else "Follow the trail"
	add_button(br, label, _next_clue)

func _next_clue() -> void:
	if clue_i < page["clues"].size() - 1:
		start_trail(clue_i + 1)
	else:
		show_camp()

func _open_tunnels() -> void:
	var c: Dictionary = page["clues"][clue_i]
	if not w3d.active:
		cmod.color = Color(0.62, 0.5, 0.64)
	var vb := open_panel(760, "top", false)
	add_label(vb, c["name"], 16, f_roman, RED)
	add_rich(vb, "[i]“" + c["say"] + "”[/i]", 700)
	# Buttons sit inside each tunnel mouth, so you listen at the tunnel itself.
	for i in 3:
		var colv := VBoxContainer.new()
		colv.add_theme_constant_override("separation", 8)
		colv.position = Vector2(clue.position.x + (i - 1) * 230.0 - 52.0, 336.0)
		colv.custom_minimum_size = Vector2(104, 0)
		panel.add_child(colv)
		var snd: String = page["tunnels"][i]
		add_button(colv, "Listen", func(): sfx.loop(snd); hud.show_banner("Tunnel " + ["I", "II", "III"][i], "Listening…", 1.5), false, "Choice")
		add_button(colv, "Take it", func(): _pick_tunnel(i), false)

func _pick_tunnel(i: int) -> void:
	var c: Dictionary = page["clues"][clue_i]
	if page["tunnels"][i] != page.get("tunnel_right", "ms"):
		sfx.play("blocked", -6.0)
		add_trauma(0.3)
		hud.show_banner("Wrong tunnel", page.get("tunnel_hint", "That heartbeat is not the one."), 4.0)
		return
	sfx.loop("")
	clue.found_tunnel = i
	w3d.show_found_tunnel(i)
	knight.walk_to = 520.0 + (i - 1) * 230.0
	var vb := open_panel(820, "center")
	add_label(vb, "The right tunnel", 16, f_roman, RED)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 22)
	vb.add_child(row)
	var lens := Control.new()
	lens.set_script(LENS_SCRIPT)
	lens.kind = "tunnels"
	lens.opt = {"found": i}
	lens.custom_minimum_size = Vector2(250, 250)
	row.add_child(lens)
	var col := VBoxContainer.new()
	row.add_child(col)
	add_rich(col, "[i]“" + c["right"] + "”[/i]", 500)
	add_rich(col, "[color=#7a1f18]What it means:[/color] " + c["lesson"], 500)
	var br := centered_row(vb)
	add_button(br, "Go deeper", show_camp)

func show_camp() -> void:
	state = "camp"
	sfx.loop("")
	close_panel()
	_reset_world()
	set_scene("cavern", VW)
	knight.position = Vector2(300, GY)
	knight.face = 1
	knight.controllable = false
	touch_layer.visible = false
	counter_lbl.text = ""
	choice["id"] = -1
	var vb := open_panel(760)
	add_label(vb, "Deep in the tunnel", 16, f_roman, RED)
	add_rich(vb, "[center]From the clues and the story, what waits in the lair? Name it right and you strike first. Name it wrong and it strikes first.[/center]", 700)
	var grid := GridContainer.new()
	grid.columns = 2
	grid.add_theme_constant_override("h_separation", 10)
	grid.add_theme_constant_override("v_separation", 8)
	vb.add_child(grid)
	var group := ButtonGroup.new()
	for i in page["opts"].size():
		var b := Button.new()
		b.text = page["opts"][i]
		b.toggle_mode = true
		b.button_group = group
		b.theme_type_variation = "Choice"
		b.custom_minimum_size = Vector2(345, 42)
		b.add_theme_font_override("font", f_ital)
		b.pressed.connect(func(): choice["id"] = i; sfx.play("page", -10.0); _camp_ready())
		grid.add_child(b)
	add_label(vb, "Shield: a vaccine", 15, f_roman, RED)
	_gear_row(vb, Data.SHIELDS, "shield")
	add_label(vb, "Tabard: an adjunct", 15, f_roman, RED)
	_gear_row(vb, Data.TABARDS, "tabard")
	var br := centered_row(vb)
	var go := add_button(br, "Prepare to defend yourself", start_fight)
	go.disabled = true
	go.name = "Go"

func _camp_ready() -> void:
	if primary_btn != null:
		primary_btn.disabled = false

func _gear_row(vb: VBoxContainer, items: Array, slot: String) -> void:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	vb.add_child(row)
	var group := ButtonGroup.new()
	for it in items:
		var b := Button.new()
		b.text = it["name"]
		b.tooltip_text = it["desc"]
		b.toggle_mode = true
		b.button_group = group
		b.theme_type_variation = "Choice"
		b.custom_minimum_size = Vector2(168, 40)
		b.add_theme_font_size_override("font_size", 14)
		b.button_pressed = it["id"] == choice[slot]
		var id: String = it["id"]
		b.pressed.connect(func(): choice[slot] = id; _apply_gear())
		row.add_child(b)

func _apply_gear() -> void:
	for t in Data.TABARDS:
		if t["id"] == choice["tabard"]:
			knight.tabard_col = Color(t["col"])
	knight.shield_id = choice["shield"]

# --- the fight -------------------------------------------------------------

func start_fight() -> void:
	swap_ms = Time.get_ticks_msec()
	state = "fight"
	close_panel()
	_reset_world()
	_apply_gear()
	set_scene("cavern", 1900.0)
	knight.position = Vector2(330, GY)
	knight.face = 1
	knight.hp = 100.0
	knight.hp_ghost = 100.0
	knight.flask = 3
	knight.inv = 0.0
	knight.controllable = true
	knight.weapon = Data.WEAPONS[0]
	knight.form = slot_form(0)
	serpent.visible = true
	serpent.cfg = page.get("boss", {"shape": "chain"})
	serpent.orbs = int(serpent.cfg.get("orbs", 0))
	serpent.mrsa = false
	serpent.max_hp = float(serpent.cfg.get("hp", 300.0))
	serpent.hp = serpent.max_hp
	serpent.state = "lurk"
	serpent.enraged = false
	serpent.boom = false
	serpent.guard = 0.0
	serpent.guards_left = serpent.cfg.get("guards", []).duplicate()
	w3d.set_boss_look(serpent.cfg)
	serpent.hx = 1500.0
	serpent.hy = GY - 40.0
	serpent.segs.clear()
	serpent.lost.clear()
	serpent._ready()
	serpent.set_physics_process(true)
	eye_light.visible = true
	touch_layer.visible = touch_mode
	combo = 0
	best_combo = 0
	score = 0
	stats = {"time": 0.0, "strong": 0, "fair": 0, "weak": 0, "blocked": 0, "guarded": 0, "taken": 0.0}
	end_t = 0.0
	var right: bool = choice["id"] == page["answer"]
	serpent.begin(right)
	sfx.play("roar")
	sfx.music(true)
	add_trauma(0.5)
	if right:
		serpent.stun(1.8)
		serpent.hx = 820.0
		hud.show_banner("You strike first", "You named the beast right, so it is caught off guard. Watch the label on every hit: it tells you if your drug was the right call.", 5.0)
	else:
		serpent.hx = 900.0
		hud.show_banner("It strikes first!", "You named it wrong at camp, so it caught you unprepared. Roll (Space) when the jaws pull back.", 4.5)

func add_trauma(a: float) -> void:
	trauma = minf(1.0, trauma + a)

## Controller rumble; does nothing without a controller.
func rumble(weak: float, strong: float, sec: float) -> void:
	for id in Input.get_connected_joypads():
		Input.start_joy_vibration(id, weak, strong, sec)

func hitstop(sec: float) -> void:
	hs_until = maxi(hs_until, Time.get_ticks_msec() + int(sec * 1000.0))

## The page's own wording for a lesson, or the fallback.
func ptext(key: String, fallback: Array) -> Array:
	return page.get("teach", {}).get(key, fallback)

func teach_p(key: String) -> void:
	var tx: Array = ptext(key, [])
	if tx.size() == 2:
		teach(key, tx[0], tx[1])

func set_page(i: int) -> void:
	page_i = i
	page = Data.PAGES[i]
	found.clear()
	choice = {"id": -1, "shield": "plain", "tabard": "plain"}

func teach(key: String, title: String, body: String) -> void:
	if taught.has(key):
		return
	taught[key] = true
	hud.show_banner(title, body, 5.5)

func _unhandled_input(e: InputEvent) -> void:
	if e.is_action_pressed("pause"):
		toggle_pause()
		return
	if e.is_action_pressed("confirm") and primary_btn != null and is_instance_valid(primary_btn) and not primary_btn.disabled:
		primary_btn.pressed.emit()
		return
	if get_tree().paused:
		return
	if state == "trail":
		if e.is_action_pressed("strike") or e.is_action_pressed("confirm"):
			if prompt_btn.visible:
				_on_prompt()
		if e.is_action_pressed("jump") and knight.jump():
			sfx.play("jump")
		if e.is_action_pressed("roll") and knight.roll():
			sfx.play("whoosh")
		return
	if state != "fight" or not knight.controllable:
		return
	var k = knight
	if e.is_action_pressed("jump") and k.jump():
		sfx.play("jump")
	elif e.is_action_pressed("roll") and k.roll():
		sfx.play("whoosh")
	elif e.is_action_pressed("strike"):
		k.attack()
	elif e.is_action_pressed("parry") and k.parry():
		sfx.play("weak", -8.0, 1.6)
	elif e.is_action_pressed("flask"):
		if k.drink():
			sfx.play("drink")
		elif k.flask <= 0:
			fx.text(k.position + Vector2(0, -140), "Flask empty", Color("cdbfa0"), 18, f_roman, 0.8)
	elif e.is_action_pressed("hands"):
		cast_hands()
	elif e.is_action_pressed("mac"):
		cast_mac()
	elif e.is_action_pressed("ward"):
		if k.ward_cd <= 0.0:
			k.ward_t = 1.3
			k.ward_cd = 5.0
			sfx.play("ward")
	elif e.is_action_pressed("next_weapon"):
		_select_weapon((Data.WEAPONS.find(k.weapon) + 1) % Data.WEAPONS.size(), false)
	elif e.is_action_pressed("next_form"):
		_select_weapon(Data.WEAPONS.find(k.weapon), true)
	else:
		for i in 6:
			if e.is_action_pressed("w%d" % (i + 1)):
				_select_weapon(i, Data.WEAPONS[i]["id"] == k.weapon["id"])

func _select_weapon(i: int, cycle: bool) -> void:
	var W: Dictionary = Data.WEAPONS[i]
	if cycle:
		forms_sel[W["id"]] = (forms_sel.get(W["id"], 0) + 1) % W["forms"].size()
	knight.weapon = W
	knight.form = slot_form(i)
	knight.att = null
	swap_ms = Time.get_ticks_msec()
	fx.text(knight.position + Vector2(0, -150), knight.form["name"], PARCH, 18, f_roman, 0.8)
	fx.sparks(knight.position + Vector2(knight.face * 24, -70), Color(knight.form["col"]), 8, -PI / 2.0, 120.0)

func toggle_pause() -> void:
	if state != "fight" and state != "trail":
		return
	if get_tree().paused:
		get_tree().paused = false
		close_panel()
		return
	get_tree().paused = true
	var vb := open_panel(420)
	add_label(vb, "Paused", 48, f_black)
	var row := centered_row(vb)
	add_button(row, "Resume", toggle_pause)
	add_button(row, "Restart hunt", func(): get_tree().paused = false; show_quest(), false)

func cast_hands() -> void:
	var k = knight
	if k.hands_cd > 0.0 or not serpent.alive():
		return
	k.hands_cd = 9.0
	sfx.play("spell")
	var from: Vector2 = k.position + Vector2(0, -80)
	var to: Vector2 = serpent.head()
	var tw := create_tween()
	var orb := Node2D.new()
	orb.position = from
	world.add_child(orb)
	var L := _light(Color(1.0, 0.85, 0.5), 1.2, 1.0)
	orb.add_child(L)
	tw.tween_property(orb, "position", to, 0.3).set_trans(Tween.TRANS_QUAD)
	tw.tween_callback(func():
		orb.queue_free()
		if not serpent.alive():
			return
		if page.has("hands_block"):
			var hb: Array = page["hands_block"]
			serpent.stun(0.4)
			var hp2: Vector2 = serpent.head()
			fx.sparks(hp2, GOLD, 10, 0.0, 120.0)
			fx.text(hp2 + Vector2(0, -70), "SLIPPED", Color("cdbfa0"), 28)
			sfx.play("weak")
			teach("hands_block", hb[0], hb[1])
			return
		var had: bool = serpent.guard > 0.0
		serpent.guard = 0.0
		serpent.stun(2.6 if had else 1.3)
		serpent.ops_t = 4.5 if had else 2.6
		hitstop(0.06)
		add_trauma(0.25)
		var h: Vector2 = serpent.head()
		fx.ring(h, GOLD, 30.0)
		fx.sparks(h, GOLD, 24, 0.0, 180.0)
		fx.flash(h, Color(1.0, 0.85, 0.5), 1.6, 2.5, 0.3)
		fx.text(h + Vector2(0, -70), "OPSONIZED" if had else "GRASPED", GOLD, 30)
		if had:
			teach_p("ops")
		else:
			var t0: Array = ptext("ops0", ["Grasping hands", "Opsonizing marks the beast for phagocytes: a short stun and double damage."])
			teach("ops0", t0[0], t0[1]))

func cast_mac() -> void:
	var k = knight
	if k.mac_cd > 0.0 or not serpent.alive():
		return
	k.mac_cd = 6.0
	var h: Vector2 = serpent.head()
	var from: Vector2 = k.position + Vector2(k.face * 30, -80)
	var beam := Line2D.new()
	beam.points = PackedVector2Array([from, h])
	beam.width = 6.0
	beam.default_color = Color(0.7, 0.9, 1.0, 0.9)
	world.add_child(beam)
	create_tween().tween_property(beam, "modulate:a", 0.0, 0.3).finished.connect(beam.queue_free)
	var m: Array = page["mac"]
	if m[0] <= 0.0:
		sfx.play("blocked")
		fx.sparks(h, Color(0.85, 0.87, 0.9), 16, PI if k.face > 0 else 0.0, 100.0)
		fx.text(h + Vector2(0, -40), "BLOCKED", EFF["blocked"]["col"], 30)
		teach("mac", "Blocked: membrane lance", m[1])

func spawn_glob(p: Vector2, v: Vector2) -> void:
	var pr := Node2D.new()
	pr.set_script(PROJ_SCRIPT)
	pr.kind = "glob"
	pr.position = p
	pr.vel = v
	pr.life = 3.0
	projl.add_child(pr)
	var L := _light(Color(0.55, 0.94, 0.35), 0.7, 0.6)
	pr.add_child(L)

func spawn_drop(x: float, delay: float) -> void:
	var pr := Node2D.new()
	pr.set_script(PROJ_SCRIPT)
	pr.kind = "drop"
	pr.position = Vector2(x, -20)
	pr.delay = delay
	pr.life = 5.0
	pr.set_meta("gy", GY)
	projl.add_child(pr)

func _spawn_knight_shot() -> void:
	var k = knight
	var pr := Node2D.new()
	pr.set_script(PROJ_SCRIPT)
	var sp: Vector2 = k.position + Vector2(k.face * 40, -72)
	pr.position = sp
	pr.col = Color(k.form["col"])
	pr.form_id = k.form["id"]
	pr.heavy = k.att["heavy"]
	pr.set_meta("dmg", k.weapon["dmg"])
	match k.weapon["id"]:
		"bow":
			pr.kind = "bolt"
			pr.vel = Vector2(k.face * 1150.0, 0)
		"lamp":
			pr.kind = "flask"
			pr.vel = Vector2(k.face * 560.0, -480)
		_:
			pr.kind = "stone"
			pr.vel = Vector2(k.face * 900.0, -140)
	pr.life = 1.6
	projl.add_child(pr)
	var L := _light(pr.col, 0.6, 0.5)
	pr.add_child(L)
	k.vel.x -= k.face * 60.0

func bite() -> void:
	var k = knight
	if k.parry_t > 0.0:
		_parried()
	elif k.inv > 0.0:
		fx.text(k.position + Vector2(0, -130), "DODGED", PARCH, 20, f_roman, 0.6)
	else:
		hurt(14.0, "bite")

func _parried() -> void:
	var S = serpent
	S.stun(1.7)
	S.riposte = 2.2
	S.hx -= S.lunge_dir * 90.0
	hitstop(0.16)
	add_trauma(0.6)
	zoom_punch = 0.06
	score += 300
	sfx.play("parry")
	var c: Vector2 = (S.head() + knight.position + Vector2(0, -70)) / 2.0
	fx.sparks(c, GOLD, 34, 0.0, 180.0)
	fx.flash(c, Color(1.0, 0.85, 0.5), 2.0, 3.0, 0.3)
	fx.ring(c, GOLD, 14.0)
	fx.text(c + Vector2(0, -40), "PARRIED", GOLD, 36)
	teach("parry", "Parry", "Turn the bite aside at the last instant (K or right-click) and the beast reels. Your next blows land as ripostes for extra damage.")

func hurt(d: float, src: String) -> void:
	var k = knight
	if state != "fight":
		return
	if not ((src == "toxin" or src == "lysin") and k.ward_t > 0.0) and k.inv <= 0.0:
		rumble(0.8, 0.9, 0.25)
	if (src == "toxin" or src == "lysin") and k.ward_t > 0.0:
		fx.text(k.position + Vector2(k.face * 50, -110), "NEUTRALIZED", GOLD, 24)
		fx.sparks(k.position + Vector2(k.face * 55, -60), GOLD, 14, 0.0 if k.face > 0 else PI, 90.0)
		sfx.play("ward")
		score += 150
		teach("ward", "Antibody ward", "Antibodies neutralize toxins before they bind. The green spit and the red rain can be warded. The bite cannot: roll or parry it.")
		return
	if k.inv > 0.0:
		return
	k.hp -= d
	stats["taken"] += d
	k.drink_t = 0.0
	k.parry_t = 0.0
	k.inv = 0.9
	k.hurt_t = 0.28
	k.att = null
	k.vel = Vector2((-1.0 if k.position.x < serpent.hx else 1.0) * 380.0, -260.0)
	k.on_ground = false
	add_trauma(0.55)
	hitstop(0.07)
	combo = 0
	sfx.play("hurt")
	fx.burst(k.position + Vector2(0, -60), Color("c0303a"), 14, 260.0)
	if src == "toxin":
		k.rash = 3.0
		teach_p("toxin")
	elif src == "lysin":
		teach_p("lysin")
	elif src == "bite":
		teach("bite", "The lunge", "When the jaws pull back and the eyes flash, roll (Space) through it, or parry (K) right as it lands.")
	if k.hp <= 0.0:
		k.hp = 0.0
		k.controllable = false
		state = "lose"
		slow_until = Time.get_ticks_msec() + 900
		get_tree().create_timer(1.2, true, false, true).timeout.connect(show_lose)

func on_guard() -> void:
	sfx.play("ward", -2.0, 0.8)
	var og: Array = ptext("on_guard", ["The collar blazes gold", "Blows glance off. Opsonize (Q) to strip it."])
	hud.show_banner(og[0], og[1], 3.5)

func strike(form_id: String, pos: Vector2, si: int, heavy: bool, base_dmg: float) -> void:
	var S = serpent
	if not S.alive():
		return
	var table: Dictionary = page["eff2"] if S.mrsa and page.has("eff2") else page["eff"]
	var e: Array = table.get(form_id, [0.5, ""])
	if S.orbs > 0:
		if form_id in S.cfg.get("orb_forms", []):
			_orb_clang(pos)
		elif form_id == "ptz":
			_orb_break()
	var m: float = e[0]
	var key := "strong" if m >= 0.95 else ("fair" if m >= 0.55 else ("weak" if m > 0.0 else "blocked"))
	var first := not found.has(form_id)
	found[form_id] = key
	var shown := key
	if key != "blocked" and S.guard > 0.0:
		m *= 0.35
		shown = "guarded"
	if S.ops_t > 0.0 and m > 0.0:
		m *= 2.0
	var rip: bool = S.riposte > 0.0 and m > 0.0
	if rip:
		m *= 1.8
	if si == 0:
		m *= 1.25
	stats[shown] += 1
	var fname: String = Data.form_by_id(form_id).get("name", "")
	var E: Dictionary = EFF[shown]
	var k = knight
	if shown == "blocked":
		sfx.play("blocked")
		fx.sparks(pos, Color(0.85, 0.87, 0.9), 16, PI if k.face > 0 else 0.0, 100.0)
		fx.text(pos + Vector2(0, -30), E["t"], E["col"], 30)
		hitstop(0.03)
		add_trauma(0.12)
		if first:
			hud.show_banner("Blocked: " + fname, e[1], 6.0)
		return
	var dmg := roundi(base_dmg * m * (1.5 if heavy else 1.0))
	S.hp -= dmg
	S.flash = 0.12
	combo += 1
	combo_t = 2.6
	best_combo = maxi(best_combo, combo)
	score += roundi(dmg * 10.0 * (1.0 + combo * 0.05))
	var big: bool = shown == "strong" or S.ops_t > 0.0 or rip
	rumble(0.5 if big else 0.25, 0.7 if big else 0.2, 0.18 if big else 0.08)
	hitstop((0.12 if heavy else 0.085) if big else (0.05 if shown == "fair" else 0.025))
	add_trauma((0.32 if big else 0.15) * (1.4 if heavy else 1.0))
	zoom_punch = maxf(zoom_punch, 0.045 if big else 0.02)
	if si == 0:
		S.hx += k.face * (60.0 if heavy else 34.0) * (1.0 if big else 0.4)
	fx.burst(pos, Color("5a2a80"), 22 if big else 10, 420.0 if big else 260.0)
	fx.burst(pos, Color("2a0f33"), 8, 300.0, 900.0, 12.0)
	for i in 3:
		decals.splat(Vector2(pos.x + randf_range(-60, 60), GY + randf_range(2, 10)), Color(0.18, 0.05, 0.22, 0.8), randf_range(5, 12))
	if big:
		fx.sparks(pos, Color("ffd76a"), 26 if heavy else 16, 0.0 if k.face > 0 else PI, 80.0)
		fx.flash(pos, Color(1.0, 0.85, 0.5), 1.8 if heavy else 1.2, 2.2)
		fx.ring(pos, Color("ffd76a"), 10.0)
		sfx.play("strong", 0.0, randf_range(0.95, 1.08))
	else:
		fx.sparks(pos, Color("9a93a8") if shown == "weak" else PARCH, 6, 0.0 if k.face > 0 else PI, 70.0)
		sfx.play("fair" if shown == "fair" else "weak")
	var word: String = "RIPOSTE" if rip else (E["t"] + (" x2" if S.ops_t > 0.0 else ""))
	fx.text(pos + Vector2(randf_range(-10, 10), -36), word, Color("ffe39a") if rip else E["col"], 34 if big else 26)
	fx.text(pos + Vector2(randf_range(-20, 20), -6), str(dmg), Color.WHITE, 18, f_roman, 0.7)
	if shown == "guarded":
		teach_p("guard")
	elif first:
		var lead: String = {"strong": "Strong: ", "fair": "Fair: ", "weak": "Weak: "}[key]
		hud.show_banner(lead + fname, e[1], 6.0)
	if S.hp > 0.0 and S.cfg.get("mrsa_at", 0.0) > 0.0 and not S.mrsa and S.hp < S.max_hp * S.cfg["mrsa_at"]:
		_turn_mrsa()
	if S.hp <= 0.0:
		_kill()
	elif not S.enraged and S.hp < S.max_hp * 0.4:
		S.enraged = true
		sfx.play("roar")
		add_trauma(0.6)
		var en: Array = ptext("enrage", ["The beast thrashes", "Its eyes burn red. Attacks come faster now."])
		hud.show_banner(en[0], en[1], 3.5)

func _orb_clang(pos: Vector2) -> void:
	var S = serpent
	var op: Vector2 = S.orb_pos(randi() % maxi(1, S.orbs))
	fx.sparks(op, GOLD, 12, 0.0, 140.0)
	fx.ring(op, GOLD, 12.0)
	teach_p("orb")

func _orb_break() -> void:
	var S = serpent
	var op: Vector2 = S.orb_pos(S.orbs - 1)
	S.orbs -= 1
	sfx.play("pop", 0.0, 1.3)
	fx.burst(op, GOLD, 18, 320.0)
	fx.flash(op, Color(1.0, 0.85, 0.4), 1.4, 2.0, 0.25)
	fx.text(op + Vector2(0, -30), "ORB SHATTERED", GOLD, 24)
	teach_p("orb")

func _turn_mrsa() -> void:
	var S = serpent
	S.mrsa = true
	found.clear()
	sfx.play("roar", 0.0, 0.8)
	add_trauma(0.7)
	hitstop(0.2)
	fx.flash(S.head(), Color(1.0, 0.8, 0.3), 3.0, 5.0, 0.6)
	fx.text(S.head() + Vector2(0, -90), "MRSA", Color("ffd76a"), 44)
	var tx: Array = ptext("mrsa", ["MRSA", "It now resists beta-lactams."])
	taught["mrsa"] = true
	hud.show_banner(tx[0], tx[1], 7.0)

func _kill() -> void:
	sfx.music(false)
	rumble(1.0, 1.0, 0.5)
	var S = serpent
	S.hp = 0.0
	S.state = "dead"
	S.st = 0.0
	slow_until = Time.get_ticks_msec() + 1400
	hitstop(0.18)
	add_trauma(0.8)
	sfx.play("roar")
	score += roundi(maxf(0.0, 90.0 - stats["time"]) * 40.0 + maxf(0.0, 100.0 - stats["taken"]) * 20.0)
	knight.controllable = false
	state = "dying"

func bead_lost(p: Vector2, r: float) -> void:
	sfx.play("pop", -2.0, randf_range(0.9, 1.2))
	fx.burst(p, Color("5a2a80"), 12, 260.0)
	decals.splat(Vector2(p.x, GY + 2), Color(0.16, 0.05, 0.2, 0.85), r * 0.9)

func death_pop(p: Vector2, r: float) -> void:
	fx.burst(p, Color("5a2a80"), 18, 360.0)
	fx.sparks(p, GOLD, 10)
	fx.flash(p, Color(1.0, 0.78, 0.47), 1.4, 1.6)
	sfx.play("pop")
	decals.splat(Vector2(p.x, GY + 2), Color(0.16, 0.05, 0.2, 0.85), r)
	add_trauma(0.15)

func death_boom(p: Vector2) -> void:
	fx.burst(p, Color("5a2a80"), 60, 600.0, 900.0, 14.0)
	fx.sparks(p, GOLD, 50, 0.0, 180.0)
	fx.flash(p, Color(1.0, 0.82, 0.55), 3.0, 5.0, 0.6)
	add_trauma(1.0)
	sfx.play("win")
	decals.splat(Vector2(p.x, GY + 2), Color(0.16, 0.05, 0.2, 0.9), 50)
	get_tree().create_timer(2.6).timeout.connect(show_win)

func _update_proj(dt: float) -> void:
	var k = knight
	var kc: Vector2 = k.position + Vector2(0, -55)
	for pr in projl.get_children():
		if pr.dead:
			continue
		pr.t += dt
		if pr.kind == "drop":
			if pr.delay > 0.0:
				pr.delay -= dt
				pr.position.y = -20.0
				pr.queue_redraw()
				continue
			pr.vel.y += 1800.0 * dt
			pr.position += pr.vel * dt
			pr.queue_redraw()
			if pr.position.y >= GY - 4.0:
				pr.dead = true
				decals.splat(Vector2(pr.position.x, GY + 3), Color(0.6, 0.08, 0.12, 0.9), 14.0, "blood")
				fx.burst(Vector2(pr.position.x, GY - 4), Color("b3202c"), 8, 200.0)
				fx.ring(Vector2(pr.position.x, GY), Color(1.0, 0.82, 0.69), 8.0)
				if absf(pr.position.x - k.position.x) < 30.0 and k.position.y > GY - 120.0:
					hurt(8.0, "lysin")
			continue
		pr.life -= dt
		if pr.life <= 0.0:
			pr.dead = true
			continue
		if pr.kind == "glob":
			pr.vel.y += 1000.0 * dt
			pr.position += pr.vel * dt
			if k.ward_t > 0.0 and absf(pr.position.x - (k.position.x + k.face * 55.0)) < 40.0 and absf(pr.position.y - (k.position.y - 60.0)) < 70.0 and signf(pr.position.x - k.position.x) == k.face:
				pr.dead = true
				hurt(0.0, "toxin")
				continue
			if pr.position.distance_to(kc) < 34.0:
				pr.dead = true
				hurt(9.0, "toxin")
				fx.burst(pr.position, Color("8ce65a"), 10, 200.0)
				continue
			if pr.position.y > GY - 4.0:
				pr.dead = true
				decals.splat(Vector2(pr.position.x, GY + 3), Color(0.43, 0.75, 0.27, 0.55), 12.0, "green")
				fx.burst(Vector2(pr.position.x, GY - 4), Color("8ce65a"), 8, 180.0)
			continue
		var grav := 700.0 if pr.kind == "stone" else (900.0 if pr.kind == "flask" else 0.0)
		pr.vel.y += grav * dt
		pr.position += pr.vel * dt
		pr.queue_redraw()
		var hit := -1
		for i in serpent.segs.size():
			var s = serpent.segs[i]
			if Vector2(s["x"], s["y"]).distance_to(pr.position) < s["r"] + (40.0 if pr.kind == "flask" else 6.0):
				hit = i
				break
		if hit >= 0 and serpent.alive():
			pr.dead = true
			if pr.kind == "flask":
				fx.burst(pr.position, Color("ffb02e"), 16, 300.0, 400.0)
				fx.flash(pr.position, Color(1.0, 0.7, 0.3), 1.5, 2.0)
			strike(pr.form_id, pr.position, hit, pr.heavy, pr.get_meta("dmg", 16.0))
		elif pr.position.y > GY:
			pr.dead = true
			fx.sparks(Vector2(pr.position.x, GY), Color(0.8, 0.8, 0.8), 5, -PI / 2.0, 60.0)
			if pr.kind == "flask":
				fx.burst(Vector2(pr.position.x, GY), Color("ffb02e"), 14, 260.0, 500.0)
	for pr in projl.get_children():
		if pr.dead:
			pr.queue_free()

func _physics_process(dt: float) -> void:
	if get_tree().paused:
		return
	if state == "trail":
		var near: bool = absf(knight.position.x - clue.position.x) < 120.0
		clue.glow = 1.0 if near and not examined else 0.0
		prompt_btn.visible = (near and not examined) or (examined and panel == null)
		prompt_btn.text = "Examine" if not examined else "Follow the trail »"
		if examined and panel == null and knight.position.x > world_w - 60.0:
			_next_clue()
		if absf(knight.vel.x) > 40.0 and knight.on_ground and int(knight.run_ph / PI) != int((knight.run_ph - absf(knight.vel.x) * dt * 0.042) / PI):
			sfx.play("step", -6.0, randf_range(0.9, 1.1))
		return
	if state != "fight" and state != "dying" and state != "lose":
		return
	stats["time"] += dt
	var k = knight
	var a = k.att
	if a != null and state == "fight":
		var p: float = k.att_p()
		var kind: String = k.weapon["kind"]
		if kind == "shot" or kind == "lob":
			if not a["fired"] and p > 0.3:
				a["fired"] = true
				_spawn_knight_shot()
		elif not a["done"] and p > 0.28 and p < 0.6 and serpent.alive():
			var hb: Rect2 = k.hitbox()
			var hit := -1
			for i in serpent.segs.size():
				var s = serpent.segs[i]
				var sc := Vector2(s["x"], s["y"])
				var cx := Vector2(clampf(sc.x, hb.position.x, hb.end.x), clampf(sc.y, hb.position.y, hb.end.y))
				if sc.distance_to(cx) < s["r"]:
					if hit < 0 or i == 0:
						hit = i
					if i == 0:
						break
			if hit >= 0:
				a["done"] = true
				var s2 = serpent.segs[hit]
				strike(k.form["id"], Vector2(s2["x"] - k.face * s2["r"] * 0.6, s2["y"]), hit, a["heavy"], k.weapon["dmg"])
	if k.drink_t > 0.0 and randf() < 0.3:
		fx.motes(k.position + Vector2(0, -60), Color(0.62, 0.94, 0.54), 2)
	_update_proj(dt)
	combo_t -= dt
	if combo_t <= 0.0:
		combo = 0
	drip_t -= dt
	if drip_t <= 0.0:
		drip_t = randf_range(1.5, 4.0)
		sfx.play("drip", -8.0, randf_range(0.8, 1.3))

func _process(_dt: float) -> void:
	var now := Time.get_ticks_msec()
	var rdt := minf(0.05, (now - last_ms) / 1000.0)
	last_ms = now
	if get_tree().paused:
		Engine.time_scale = 1.0
	elif now < hs_until:
		Engine.time_scale = 0.03
	elif now < slow_until:
		Engine.time_scale = 0.3
	else:
		Engine.time_scale = 1.0
	trauma = maxf(0.0, trauma - rdt * 1.7)
	zoom_punch = maxf(0.0, zoom_punch - rdt * 0.25)
	var focus: float = knight.position.x
	if state == "fight" or state == "dying":
		_bot_weapon()
		var hx: float = serpent.head().x
		focus = knight.position.x * 0.72 + hx * 0.28 if state == "fight" else hx * 0.6 + knight.position.x * 0.4
	var tx := clampf(focus + knight.face * 40.0, VW / 2.0, maxf(VW / 2.0, world_w - VW / 2.0))
	cam.position.x = lerpf(cam.position.x, tx, 1.0 - exp(-4.5 * rdt))
	var sh := trauma * trauma
	var tt := now * 0.001
	cam.offset = Vector2((sin(tt * 47.0) + sin(tt * 31.0)) * 9.0 * sh, (sin(tt * 53.0) + cos(tt * 29.0)) * 7.0 * sh)
	cam.rotation = sh * 0.012 * sin(tt * 20.0)
	var z := 1.0 + zoom_punch + (0.1 if state == "dying" else 0.0)
	cam.zoom = cam.zoom.lerp(Vector2(z, z), 1.0 - exp(-8.0 * rdt))
	w3d.sync(rdt)
	if serpent.visible:
		eye_light.position = serpent.head() + Vector2(serpent.face * 16, -14)
		eye_light.color = Color(1.0, 0.3, 0.2) if serpent.enraged else (Color(1.0, 0.85, 0.4) if serpent.guard > 0.0 else Color(0.75, 0.45, 1.0))
		eye_light.energy = 1.4 if serpent.guard > 0.0 else 0.8
	for L in torch_lights:
		L.energy = 1.25 + sin(tt * 13.0 + L.position.x) * 0.06 + randf() * 0.05

# --- end screens -----------------------------------------------------------

func _grade() -> String:
	var tot: int = stats["strong"] + stats["fair"] + stats["weak"] + stats["blocked"] + stats["guarded"]
	var sp: float = float(stats["strong"]) / maxf(1.0, tot)
	var pts: float = sp * 50.0 + maxf(0.0, 30.0 - stats["taken"] * 0.3) + maxf(0.0, 20.0 - maxf(0.0, stats["time"] - 60.0) * 0.3)
	return "S" if pts >= 85.0 else ("A" if pts >= 70.0 else ("B" if pts >= 55.0 else "C"))

func show_win() -> void:
	state = "win"
	touch_layer.visible = false
	if score > best:
		best = score
	var gd := _grade()
	var key: String = page["key"]
	var old: String = save.get_value(key, "grade", "")
	if old == "" or "SABC".find(gd) < "SABC".find(old):
		save.set_value(key, "grade", gd)
	save.set_value(key, "best", maxi(int(save.get_value(key, "best", 0)), score))
	save.save(SAVE_PATH)
	var vb := open_panel(880)
	add_label(vb, "Bestiary", 20, f_black, Color("5a3a22"))
	add_label(vb, page["species"], 38, f_black)
	add_label(vb, page["sub"] + " · " + page["title"], 16, f_ital, RED)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 26)
	vb.add_child(row)
	var left := VBoxContainer.new()
	left.custom_minimum_size = Vector2(230, 0)
	row.add_child(left)
	add_label(left, gd, 64, f_roman, RED)
	add_label(left, "Grade", 14, f_roman, Color("7a5a3a"))
	var right_id: bool = choice["id"] == page["answer"]
	var lines := "Time  %d s\nWounds taken  %d\nBest combo  %d hits\nStrong hits  %d\nFair · Weak · Blocked  %d · %d · %d\nScore  %d" % [int(stats["time"]), int(stats["taken"]), best_combo, stats["strong"], stats["fair"], stats["weak"], stats["blocked"], score]
	add_label(left, lines, 15, f_roman, INK, HORIZONTAL_ALIGNMENT_LEFT)
	var rcol := VBoxContainer.new()
	rcol.add_theme_constant_override("separation", 4)
	row.add_child(rcol)
	var bb := "[color=#7a1f18]What you saw[/color]\n"
	for l in page["labels"]:
		bb += "[color=#b8902e]§[/color] [i]" + l[0] + ".[/i] " + l[1] + "\n"
	bb += "[color=#7a1f18]Treatment[/color]  " + page["tx"] + "\n"
	var gear_ok: bool = choice["shield"] == page["shield"] and choice["tabard"] == page["tabard"]
	bb += "[color=#7a1f18]Your camp[/color]  " + ("You named it right. " if right_id else "You named it wrong, so it struck first. ") + ("" if gear_ok else "Gear note: ") + page["gear_note"]
	var rt := add_rich(rcol, bb, 560)
	rt.add_theme_font_size_override("normal_font_size", 15)
	rt.add_theme_font_size_override("italics_font_size", 15)
	var br := centered_row(vb)
	if page_i + 1 < Data.PAGES.size():
		add_button(br, "Next page: " + Data.PAGES[page_i + 1]["title"], func(): set_page(page_i + 1); show_quest())
		add_button(br, "Fight again", show_camp, false)
	else:
		add_button(br, "Fight again", show_camp)
	add_button(br, "The bestiary", show_book, false)
	if autotest:
		print("AUTOTEST WIN grade=%s time=%d taken=%d score=%d" % [gd, int(stats["time"]), int(stats["taken"]), score])
		get_tree().create_timer(0.5).timeout.connect(func(): get_tree().quit(0))

func show_lose() -> void:
	sfx.music(false)
	touch_layer.visible = false
	var vb := open_panel(520)
	add_label(vb, "You fell", 46, f_black, RED)
	var strong_found := "strong" in found.values()
	var tip := "Parry or roll the lunge when the eyes flash, ward the green spit, drink your flask (F), and opsonize the gold collar." if strong_found else "Try a different drug. Watch the label on each hit: one weapon here is Strong."
	add_rich(vb, "[center]" + tip + "[/center]", 460)
	var br := centered_row(vb)
	add_button(br, "Rise again", start_fight)
	add_button(br, "Back to camp", show_camp, false)
	if autotest:
		print("AUTOTEST LOSE")
		get_tree().quit(1)

# --- automated play-through for headless checks ----------------------------

## Autotest: hold the drug the page rates highest right now.
func _bot_weapon() -> void:
	var table: Dictionary = page["eff2"] if serpent.mrsa and page.has("eff2") else page["eff"]
	var best_id := ""
	var bm := -1.0
	for id in table:
		if table[id][0] > bm:
			bm = table[id][0]
			best_id = id
	for wi in Data.WEAPONS.size():
		var W: Dictionary = Data.WEAPONS[wi]
		for fi in W["forms"].size():
			if W["forms"][fi]["id"] == best_id and knight.form["id"] != best_id:
				forms_sel[W["id"]] = fi
				_select_weapon(wi, false)

func _run_autotest() -> void:
	var naive := "--naive" in OS.get_cmdline_user_args()
	await get_tree().create_timer(0.3).timeout
	show_quest()
	await get_tree().create_timer(0.3).timeout
	for i in page["clues"].size() - 1:
		start_trail(i)
		await get_tree().create_timer(0.2).timeout
		examine()
		await get_tree().create_timer(0.2).timeout
	start_trail(page["clues"].size() - 1)
	await get_tree().create_timer(0.2).timeout
	_pick_tunnel(0)
	_pick_tunnel(page["tunnels"].find(page.get("tunnel_right", "ms")))
	await get_tree().create_timer(0.2).timeout
	show_camp()
	choice["id"] = page["answer"]
	start_fight()
	print("AUTOTEST fight started")
	var t0 := Time.get_ticks_msec()
	while state == "fight" or state == "dying":
		await get_tree().create_timer(0.1).timeout
		if state != "fight":
			continue
		if not naive:
			knight.hp = maxf(knight.hp, 60.0)
		elif randf() < 0.6:
			continue
		var hx: float = serpent.head().x
		var d: float = hx - knight.position.x
		if absf(d) > 120.0:
			knight.position.x += signf(d) * 30.0
			knight.face = int(signf(d))
		else:
			knight.face = int(signf(d)) if d != 0.0 else 1
			knight.attack()
		if serpent.guard > 0.0:
			cast_hands()
		if Time.get_ticks_msec() - t0 > 90000:
			print("AUTOTEST TIMEOUT hp=", serpent.hp)
			get_tree().quit(2)
			return
