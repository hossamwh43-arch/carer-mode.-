extends Control
# واجهة تجريبية للمرحلة 1: موسم دوري إسباني كامل بمحرك GDScript المطابق للأصل (نفس البذرة = نفس النتائج).
var E: Eng
var L: Dictionary = {}
var round_i := 0
var table_box: GridContainer
var info: Label
var scorers: GridContainer
var btn_next: Button
var btn_all: Button
var seed_val := 777

func _ready() -> void:
	layout_direction = Control.LAYOUT_DIRECTION_RTL
	var bg := ColorRect.new(); bg.color = Color("0b1220"); bg.set_anchors_preset(Control.PRESET_FULL_RECT); add_child(bg)
	var m := MarginContainer.new(); m.set_anchors_preset(Control.PRESET_FULL_RECT)
	for s in ["left", "right", "top", "bottom"]: m.add_theme_constant_override("margin_" + s, 10)
	add_child(m)
	var sc := ScrollContainer.new(); sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; m.add_child(sc)
	var v := VBoxContainer.new(); v.size_flags_horizontal = Control.SIZE_EXPAND_FILL; v.add_theme_constant_override("separation", 8); sc.add_child(v)
	var t := Label.new(); t.text = "مسيرة لاعب — Godot"; t.add_theme_font_size_override("font_size", 22); v.add_child(t)
	var sub := Label.new(); sub.text = "تجربة المحرك: الدوري الإسباني (المرحلة 1) · %s · %s" % [Eng.read_json("res://data/game_data.json").get("VERSION", "?"), "Build 43 أصل"]
	sub.add_theme_color_override("font_color", Color("8aa0c0")); sub.add_theme_font_size_override("font_size", 12); sub.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; v.add_child(sub)
	var row := HBoxContainer.new(); row.add_theme_constant_override("separation", 6); v.add_child(row)
	btn_next = _btn("الجولة التالية", _on_next); row.add_child(btn_next)
	btn_all = _btn("حاكِ الموسم", _on_all); row.add_child(btn_all)
	row.add_child(_btn("موسم جديد", _on_reset))
	info = Label.new(); info.add_theme_font_size_override("font_size", 14); v.add_child(info)
	table_box = GridContainer.new(); table_box.columns = 9; table_box.add_theme_constant_override("h_separation", 6); table_box.add_theme_constant_override("v_separation", 2); v.add_child(table_box)
	var sh := Label.new(); sh.text = "الهدّافون"; sh.add_theme_font_size_override("font_size", 15); v.add_child(sh)
	scorers = GridContainer.new(); scorers.columns = 4; scorers.add_theme_constant_override("h_separation", 10); v.add_child(scorers)
	var note := Label.new(); note.text = "نتائج هذه الشاشة تطابق نسخة JS الأصلية رقميًا بنفس البذرة (فحص تكافؤ آلي). باقي اللعبة (المسيرة، الانتقالات، المباراة المباشرة…) لم تُنقل بعد."
	note.add_theme_font_size_override("font_size", 11); note.add_theme_color_override("font_color", Color("6b7f9e")); note.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; v.add_child(note)
	_reset()
	var args := OS.get_cmdline_user_args()
	if args.has("--shot"):
		_auto_shot(args)

func _btn(txt: String, cb: Callable) -> Button:
	var b := Button.new(); b.text = txt; b.custom_minimum_size = Vector2(0, 48); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; b.pressed.connect(cb); return b

func _reset() -> void:
	if E == null:
		E = Eng.new(Eng.read_json("res://data/game_data.json"), Eng.read_json("res://data/tunables.json"))
	var snap: Dictionary = Eng.read_json("res://data/state_s12.json")
	E.S = {"players": snap.players, "clubs": snap.clubs, "user": snap.user, "season": snap.season}
	var ids: Array = []
	for id in E.S.clubs:
		if E.S.clubs[id].get("lg") == "ESP1":
			ids.append(id)
	E.U.seed_rng(seed_val)
	L = E.league.make(ids, 2026, "ESP1")
	round_i = 0
	btn_next.disabled = false; btn_all.disabled = false
	_render()

func _play_round() -> void:
	if round_i >= L.rounds.size():
		return
	for f in L.rounds[round_i]:
		var r: Dictionary = E.matches.quick(f.h, f.a, {})
		E.league.record(L, f, r.hg, r.ag)
	round_i += 1

func _on_next() -> void:
	_play_round(); _render()

func _on_all() -> void:
	while round_i < L.rounds.size(): _play_round()
	_render()

func _on_reset() -> void:
	seed_val += 1
	_reset()

func _cell(txt: String, bold := false, col := Color("e6edf7"), expand := false) -> Label:
	var l := Label.new(); l.text = txt; l.add_theme_font_size_override("font_size", 13)
	l.add_theme_color_override("font_color", col)
	if expand: l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	return l

func _render() -> void:
	for c in table_box.get_children(): c.queue_free()
	var done: bool = round_i >= L.rounds.size()
	info.text = "البذرة %d · الجولة %d من %d%s" % [seed_val, round_i, L.rounds.size(), "  ✔ انتهى الموسم" if done else ""]
	for h in ["#", "النادي", "لعب", "ف", "ت", "خ", "له", "عليه", "ن"]:
		table_box.add_child(_cell(h, true, Color("8aa0c0"), h == "النادي"))
	var ord: Array = E.league.sorted_(L)
	for i in ord.size():
		var id = ord[i]; var t: Dictionary = L.table[id]
		var col := Color("fbbf24") if (done and i == 0) else Color("e6edf7")
		var vals := [str(i + 1), str(E.C(id).name), str(t.p), str(t.w), str(t.d), str(t.l), str(t.gf), str(t.ga), str(t.pts)]
		for k in vals.size():
			table_box.add_child(_cell(vals[k], false, col, k == 1))
	var best: Array = []
	for id in L.clubs:
		for pid in E.C(id).squad:
			var p = E.P(pid); var s = p.st.get("lg", [0, 0, 0, 0, 0])
			if s[1] > 0: best.append([p.n, s[1], s[2]])
	best.sort_custom(func(a, b): return a[1] > b[1] or (a[1] == b[1] and a[2] > b[2]))
	for c in scorers.get_children(): c.queue_free()
	for h in ["#", "اللاعب", "أهداف", "صناعة"]:
		scorers.add_child(_cell(h, true, Color("8aa0c0"), h == "اللاعب"))
	for i in min(5, best.size()):
		var vv := [str(i + 1), str(best[i][0]), str(best[i][1]), str(best[i][2])]
		for k in vv.size(): scorers.add_child(_cell(vv[k], false, Color("e6edf7"), k == 1))
	btn_next.disabled = done; btn_all.disabled = done

func _auto_shot(args: PackedStringArray) -> void:
	var n := 0
	if args.has("--rounds"): n = int(args[args.find("--rounds") + 1])
	for i in n: _play_round()
	if n > 0: _render()
	await get_tree().create_timer(0.6).timeout
	get_viewport().get_texture().get_image().save_png(args[args.find("--shot") + 1])
	get_tree().quit()
