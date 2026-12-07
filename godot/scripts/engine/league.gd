extends RefCounted
# League — منقول من js/league.js
var e
func _init(eng) -> void:
	e = eng

func empty_row() -> Dictionary:
	return {"p": 0, "w": 0, "d": 0, "l": 0, "gf": 0, "ga": 0, "pts": 0}

func week_of(r: int, R: int) -> int:
	var lw: float = float(e.D.CONFIG.get("ligaWeeks", 38))
	return int(floor((r - 1) * lw / R)) + 1

func make(ids: Array, season: int, lg_id = null) -> Dictionary:
	var n := ids.size()
	var arr: Array = e.U.shuffle(ids.duplicate())
	var first: Array = []
	var run := {}
	var bal := {}
	for id in ids:
		run[id] = 0
		bal[id] = 0
	for r in range(n - 1):
		var rnd: Array = []
		for i in range(n / 2):
			var h = arr[i]
			var a = arr[n - 1 - i]
			if _cost(a, h, run, bal) < _cost(h, a, run, bal):
				var t = h
				h = a
				a = t
			run[h] = run[h] + 1 if run[h] > 0 else 1
			run[a] = run[a] - 1 if run[a] < 0 else -1
			bal[h] += 1
			bal[a] -= 1
			rnd.append({"h": h, "a": a})
		first.append(rnd)
		arr.insert(1, arr.pop_back())
	var second: Array = []
	for rd in first:
		var s2: Array = []
		for f in rd:
			s2.append({"h": f.a, "a": f.h})
		second.append(s2)
	var all: Array = first + second
	var wk: Array = []
	for ri in all.size():
		wk.append(week_of(ri + 1, all.size()))
	var rounds: Array = []
	for ri in all.size():
		var rr: Array = []
		for f in all[ri]:
			rr.append({"id": "LL%d-%d-%s-%s" % [season, ri + 1, f.h, f.a], "comp": "LL", "r": ri + 1, "h": f.h, "a": f.a, "played": false, "hg": null, "ag": null, "w": wk[ri]})
		rounds.append(rr)
	var table := {}
	for id in ids:
		table[id] = empty_row()
	return {"clubs": ids.duplicate(), "rounds": rounds, "table": table, "wk": wk, "lg": lg_id, "season": season}

func _cost(h, a, run: Dictionary, bal: Dictionary) -> int:
	var c: int = bal[h] - bal[a]
	if run[h] >= 2:
		c += 100
	if run[a] <= -2:
		c += 100
	return c

func record(L: Dictionary, fix: Dictionary, hg: int, ag: int) -> void:
	if fix.played:
		push_error("مباراة مكررة: " + str(fix.id))
		return
	fix.played = true
	fix.hg = hg
	fix.ag = ag
	var H: Dictionary = L.table[fix.h]
	var A: Dictionary = L.table[fix.a]
	H.p += 1; A.p += 1; H.gf += hg; H.ga += ag; A.gf += ag; A.ga += hg
	if hg > ag:
		H.w += 1; A.l += 1; H.pts += 3
	elif hg < ag:
		A.w += 1; H.l += 1; A.pts += 3
	else:
		H.d += 1; A.d += 1; H.pts += 1; A.pts += 1

func sorted_(L: Dictionary) -> Array:
	return e.stable_sort(L.clubs.duplicate(), func(x, y):
		var a: Dictionary = L.table[x]
		var b: Dictionary = L.table[y]
		var d1: int = b.pts - a.pts
		if d1 != 0: return d1
		var d2: int = (b.gf - b.ga) - (a.gf - a.ga)
		if d2 != 0: return d2
		var d3: int = b.gf - a.gf
		if d3 != 0: return d3
		return -1 if str(e.C(x).name) < str(e.C(y).name) else 1)

func position(id, L: Dictionary) -> int:
	return sorted_(L).find(id) + 1

func rebuild(L: Dictionary) -> void:
	for id in L.clubs:
		L.table[id] = empty_row()
	for rd in L.rounds:
		for f in rd:
			if not f.played:
				continue
			var H: Dictionary = L.table[f.h]
			var A: Dictionary = L.table[f.a]
			H.p += 1; A.p += 1; H.gf += f.hg; H.ga += f.ag; A.gf += f.ag; A.ga += f.hg
			if f.hg > f.ag:
				H.w += 1; A.l += 1; H.pts += 3
			elif f.hg < f.ag:
				A.w += 1; H.l += 1; A.pts += 3
			else:
				H.d += 1; A.d += 1; H.pts += 1; A.pts += 1

func validate(L: Dictionary) -> Array:
	var err: Array = []
	var sgf := 0
	var sga := 0
	var sp := 0
	var played_fix := 0
	for id in L.clubs:
		var t: Dictionary = L.table[id]
		if t.p != t.w + t.d + t.l: err.append("%s: عدد المباريات لا يساوي ف+ت+خ" % id)
		if t.pts != 3 * t.w + t.d: err.append("%s: النقاط غير صحيحة" % id)
		sgf += t.gf; sga += t.ga; sp += t.p
	if sgf != sga: err.append("مجموع الأهداف له/عليه غير متساوٍ")
	var seen := {}
	for i in L.rounds.size():
		var in_round := {}
		for f in L.rounds[i]:
			if not f.played:
				continue
			played_fix += 1
			if in_round.has(f.h) or in_round.has(f.a): err.append("نادٍ لعب مرتين في الجولة %d" % (i + 1))
			in_round[f.h] = true
			in_round[f.a] = true
			var key: String = "%s>%s" % [f.h, f.a]
			if seen.has(key): err.append("مباراة مكررة " + key)
			seen[key] = true
	if sp != played_fix * 2: err.append("عدد المباريات في الترتيب لا يطابق المباريات الملعوبة")
	var chk := {"clubs": L.clubs, "rounds": L.rounds, "table": {}}
	rebuild(chk)
	for id in L.clubs:
		var a: Dictionary = L.table[id]
		var b: Dictionary = chk.table[id]
		if a.pts != b.pts or a.gf != b.gf or a.ga != b.ga or a.p != b.p: err.append("%s: الترتيب لا يطابق النتائج المسجلة" % id)
	return err

func is_complete(L: Dictionary) -> bool:
	for rd in L.rounds:
		for f in rd:
			if not f.played:
				return false
	return true
