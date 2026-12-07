extends Node
# جداول البيانات المصدَّرة من اللعبة الأصلية (data/game_data.json). للقراءة فقط.
var T: Dictionary = {}

func _ready() -> void:
	var f := FileAccess.open("res://data/game_data.json", FileAccess.READ)
	if f == null:
		push_error("game_data.json مفقود")
		return
	var j = JSON.parse_string(f.get_as_text())
	if typeof(j) == TYPE_DICTIONARY:
		T = j

func pos_ar(p: String) -> String:
	return str(T.get("POS_AR", {}).get(p, p))
