extends SceneTree
# تكافؤ محرك GDScript (الدوري + التشكيلة + المباراة السريعة + الترجيح) مع محرك JS الأصلي: لقطة حالة واحدة + بذرة 777.
var fails := 0
func ok(c: bool, m: String) -> void:
	print(("OK   " if c else "FAIL ") + m)
	if not c: fails += 1
func close(a, b) -> bool:
	return absf(float(a) - float(b)) <= 1e-9 * maxf(1.0, absf(float(b)))
func _init() -> void:
	var snap: Dictionary = Eng.read_json("res://tests/state_s12.json")
	var exp: Dictionary = Eng.read_json("res://tests/expected_engine.json")
	var E := Eng.new(Eng.read_json("res://data/game_data.json"), Eng.read_json("res://data/tunables.json"))
	E.S = {"players": snap.players, "clubs": snap.clubs, "user": snap.user, "season": snap.season}
	var ids: Array = exp.ids
	# 1) تشكيلات بلا ضوضاء (لا عشوائية)
	var bad := 0
	for i in ids.size():
		var le: Array = exp.lineups[i]
		var l: Dictionary = E.lineup.for_club(ids[i], {"noise": 0})
		var xs: Array = []
		for x in l.xi: xs.append("%s:%s" % [x.id, x.slot])
		var r: Dictionary = E.lineup.ratings(l.xi)
		if xs != le[1] or l.bench != le[2] or not close(r.A, le[3]) or not close(r.D, le[4]) or not close(r.M, le[5]) or not close(r.gk, le[6]):
			bad += 1
			print("  lineup mismatch ", ids[i])
	ok(bad == 0, "تشكيلة + قوة الفريق لـ 20 ناديًا (بلا ضوضاء)")
	# 2) الدوري: الجدول ثم 380 مباراة
	E.U.seed_rng(777)
	var L: Dictionary = E.league.make(ids, 2026, "ESP1")
	var sched: Array = []
	for rd in L.rounds:
		var rr: Array = []
		for f in rd: rr.append("%s>%s@%s#%d" % [f.h, f.a, f.id, int(f.w)])
		sched.append(rr)
	ok(sched == exp.sched, "جدول الدوري (38 جولة) يطابق الأصل حرفيًا")
	var badm := 0
	var idx := 0
	for rd in L.rounds:
		for f in rd:
			var r: Dictionary = E.matches.quick(f.h, f.a, {})
			var x: Array = exp.resA[idx]
			if r.hg != int(x[0]) or r.ag != int(x[1]) or not close(r.lam.h, x[2]) or not close(r.lam.a, x[3]):
				badm += 1
				if badm < 4: print("  match mismatch #", idx, " got ", r.hg, "-", r.ag, " exp ", x)
			E.league.record(L, f, r.hg, r.ag)
			idx += 1
	ok(badm == 0 and idx == 380, "380 مباراة دوري: نفس النتائج ونفس λ (%d فروق)" % badm)
	var ord: Array = E.league.sorted_(L)
	ok(ord == exp.tableOrder, "ترتيب الدوري النهائي مطابق")
	var tbad := 0
	for id in ids:
		var t: Dictionary = L.table[id]
		var et: Dictionary = exp.table[id]
		for k in ["p", "w", "d", "l", "gf", "ga", "pts"]:
			if int(t[k]) != int(et[k]): tbad += 1
	ok(tbad == 0, "أرقام جدول الترتيب مطابقة")
	ok(E.league.validate(L).is_empty() and exp.err.is_empty(), "League.validate سليم")
	# 3) إقصائيات: وقت إضافي + ترجيح
	var kbad := 0
	var k := 0
	for i in 120:
		var h: String = ids[i % 20]
		var a: String = ids[(i * 7 + 3) % 20]
		if h == a: continue
		var r: Dictionary = E.matches.quick(h, a, {"comp": "uc", "neutral": i % 3 == 0, "ko": {"prevH": 0, "prevA": 0}})
		var x: Array = exp.resB[k]
		var ph: int = r.pens.h if r.pens != null else -1
		var pa: int = r.pens.a if r.pens != null else -1
		if r.hg != int(x[0]) or r.ag != int(x[1]) or int(r.et) != int(x[2]) or ph != int(x[3]) or pa != int(x[4]):
			kbad += 1
		k += 1
	ok(kbad == 0 and k == exp.resB.size(), "%d مباراة إقصائية (وقت إضافي + ركلات ترجيح): نفس النتائج (%d فروق)" % [k, kbad])
	# 4) إحصاءات اللاعبين والإصابات + حالة المولّد النهائية
	var sbad := 0
	for row in exp.stats:
		var p: Dictionary = E.P(row[0])
		var got: Array = p.st["lg"].duplicate()
		if p.st.has("uc"): got += p.st["uc"]
		var ex: Array = row[1]
		if got.size() != ex.size(): sbad += 1; continue
		for i in ex.size():
			if not close(got[i], ex[i]): sbad += 1
		if int(E.num(p, "inj")) != int(row[2]): sbad += 1
	ok(sbad == 0, "إحصاءات %d لاعبًا (مباريات/أهداف/صناعة/تقييم/دقائق) والإصابات مطابقة" % exp.stats.size())
	ok(E.U.rng_state == int(exp.rng), "حالة مولّد العشوائية النهائية مطابقة (%d)" % E.U.rng_state)
	print("RESULT: ", "ALL PASSED" if fails == 0 else "%d FAILED" % fails)
	quit(1 if fails else 0)
