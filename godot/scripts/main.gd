extends Control
# واجهة تجريبية RTL: تثبت عرض العربية وعكس التخطيط وقراءة البيانات.
func _ready() -> void:
	layout_direction = Control.LAYOUT_DIRECTION_RTL
	var bg := ColorRect.new(); bg.color = Color("0b1220"); bg.set_anchors_preset(Control.PRESET_FULL_RECT); add_child(bg)
	var m := MarginContainer.new(); m.set_anchors_preset(Control.PRESET_FULL_RECT)
	for s in ["left","right","top","bottom"]: m.add_theme_constant_override("margin_"+s, 14)
	add_child(m)
	var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 8); m.add_child(v)
	var t := Label.new(); t.text = "مسيرة لاعب — نسخة Godot"; t.add_theme_font_size_override("font_size", 24); t.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; v.add_child(t)
	var sub := Label.new(); sub.text = "الإصدار %s · %s" % [D.T.get("VERSION","?"), D.T.get("BUILD","?")]; sub.add_theme_color_override("font_color", Color("8aa0c0")); v.add_child(sub)
	var leagues: Dictionary = D.T.get("LEAGUES", {})
	var l1: Dictionary = leagues.get("ESP1", {})
	var h := Label.new(); h.text = "الدوري: %s" % l1.get("ar","؟"); h.add_theme_font_size_override("font_size", 18); v.add_child(h)
	var teams: Array = D.T.get("LALIGA", [])
	for i in range(min(6, teams.size())):
		var row := PanelContainer.new(); var hb := HBoxContainer.new(); row.add_child(hb)
		var n := Label.new(); n.text = "%d. %s" % [i+1, str(teams[i][1])]; n.size_flags_horizontal = Control.SIZE_EXPAND_FILL; hb.add_child(n)
		var r := Label.new(); r.text = "قوة: %s" % str(teams[i][2]); hb.add_child(r)
		v.add_child(row)
	var pl := Label.new(); pl.text = "المراكز: " + "، ".join(D.T.get("POS",[]).map(func(p): return D.pos_ar(p))); pl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; v.add_child(pl)
	var money := Label.new(); money.text = "الراتب: " + U.money(12500000) + " · مثال مختلط: Real Madrid 3–1 برشلونة"; money.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; v.add_child(money)
	var b := Button.new(); b.text = "ابدأ مسيرة جديدة"; b.custom_minimum_size = Vector2(0, 52); v.add_child(b)

func _process(_d: float) -> void:
	if OS.get_cmdline_user_args().has("--shot"):
		set_process(false)
		await get_tree().create_timer(0.5).timeout
		var img := get_viewport().get_texture().get_image()
		img.save_png(OS.get_cmdline_user_args()[OS.get_cmdline_user_args().find("--shot") + 1])
		get_tree().quit()
