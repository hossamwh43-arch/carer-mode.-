class_name Eng
extends RefCounted
# Eng — حاوية المحرك: الحالة S + الأدوات + الوحدات (Lineup/Match/League). منقول من js/*.js بلا تغيير في المنطق.
var U            # util.gd (مولّد عشوائي مطابق)
var S: Dictionary = {}
var D: Dictionary = {}   # جداول البيانات (game_data.json)
var TUN: Dictionary = {} # ثوابت المعايرة (tunables.json)
var lineup
var matches
var league

static func read_json(path: String):
	var f := FileAccess.open(path, FileAccess.READ)
	if f == null:
		return null
	return JSON.parse_string(f.get_as_text())

func _init(data: Dictionary, tun: Dictionary) -> void:
	U = load("res://scripts/util.gd").new()
	D = data
	TUN = tun
	lineup = load("res://scripts/engine/lineup.gd").new(self)
	matches = load("res://scripts/engine/match_sim.gd").new(self)
	league = load("res://scripts/engine/league.gd").new(self)

func P(id):
	return S.players.get(id)

func C(id):
	return S.clubs.get(id)

# قيمة رقمية لحقل قد يكون غائبًا (يعادل undefined → 0 في JS)
func num(d: Dictionary, k: String, dflt: float = 0.0) -> float:
	var v = d.get(k)
	if v == null:
		return dflt
	return float(v)

func flag(d: Dictionary, k: String) -> bool:
	var v = d.get(k)
	if v == null:
		return false
	if typeof(v) == TYPE_BOOL:
		return v
	return float(v) != 0.0

# فرز مستقر (Array.sort في JS مستقر؛ sort_custom في Godot ليس كذلك). cmp يعيد عددًا سالبًا/0/موجبًا.
func stable_sort(arr: Array, cmp: Callable) -> Array:
	if arr.size() <= 1:
		return arr
	var mid: int = arr.size() / 2
	var l: Array = stable_sort(arr.slice(0, mid), cmp)
	var r: Array = stable_sort(arr.slice(mid), cmp)
	var out: Array = []
	var i := 0
	var j := 0
	while i < l.size() and j < r.size():
		if cmp.call(l[i], r[j]) <= 0:
			out.append(l[i]); i += 1
		else:
			out.append(r[j]); j += 1
	while i < l.size():
		out.append(l[i]); i += 1
	while j < r.size():
		out.append(r[j]); j += 1
	return out

func clamp_f(v: float, a: float, b: float) -> float:
	return a if v < a else (b if v > b else v)

func avg(a: Array) -> float:
	if a.is_empty():
		return 0.0
	var s := 0.0
	for x in a:
		s += x
	return s / a.size()

# Math.round في JS (نصف لأعلى)
func jsround(x: float) -> float:
	return floor(x + 0.5)
