extends RefCounted
# Match — منقول من js/match.js (المحاكاة السريعة، التقييم، ركلات الترجيح)
var e
const W_SCORE := {"ST": 8.0, "LW": 6.0, "RW": 6.0, "CAM": 5.0, "CM": 2.5, "CDM": 1.0, "LB": 1.0, "RB": 1.0, "CB": 1.4, "GK": 0.02}
const W_ASSIST := {"CAM": 7.0, "LW": 6.0, "RW": 6.0, "CM": 4.0, "LB": 3.0, "RB": 3.0, "ST": 2.5, "CDM": 2.0, "CB": 0.7, "GK": 0.05}
const POS_OFF := {"att": -0.05, "mid": 0.0, "def": 0.35, "gk": 0.3}

func _init(eng) -> void:
	e = eng

# Moments.ovrK
func ovr_k(u: Dictionary) -> float:
	return e.clamp_f(1.0 + (float(u.ovr) - 80.0) * 0.015, 0.8, 1.3)

func uw(p: Dictionary, k: String) -> float:
	if e.flag(p, "user"):
		return float(e.TUN.MOM[k]) * ovr_k(p)
	return 1.0

func scorer_weight(p: Dictionary, slot: String) -> float:
	return float(W_SCORE.get(slot, 1.0)) * pow(maxf(20.0, float(p.a.sho)) / 65.0, 1.5) * e.lineup.tr_mult(p, "g") * uw(p, "base")

func assist_weight(p: Dictionary, slot: String) -> float:
	return float(W_ASSIST.get(slot, 1.0)) * pow(maxf(20.0, float(p.a.pas)) / 65.0, 1.5) * e.lineup.tr_mult(p, "a") * uw(p, "baseA")

func pick_scorer(lst: Array):
	return e.U.wpick(lst, func(x): return scorer_weight(e.P(x.id), x.slot))

func pick_assist(lst: Array, except_id):
	var f: Array = []
	for x in lst:
		if x.id != except_id:
			f.append(x)
	return e.U.wpick(f, func(x): return assist_weight(e.P(x.id), x.slot))

func inj_weeks() -> int:
	var r: float = e.U.rnd()
	if r < 0.55:
		return e.U.int_range(1, 2)
	if r < 0.88:
		return e.U.int_range(3, 6)
	return e.U.int_range(7, 16)

func rating(pos: String, o: Dictionary) -> float:
	var r: float = 6.45 + e.U.gauss() * 0.3
	if o.mins < 20:
		r = 6.3 + e.U.gauss() * 0.15
	else:
		r += 0.3 if o.res == "w" else (-0.3 if o.res == "l" else 0.0)
	r += float(o.get("g", 0)) * 0.95 + float(o.get("a", 0)) * 0.6 + float(o.get("sot", 0)) * 0.06 - float(o.get("big", 0)) * 0.22
	r += float(o.get("momOk", 0)) * 0.16 - float(o.get("momBad", 0)) * 0.14
	var g: String = e.D.POS_GROUP[pos]
	r += float(POS_OFF.get(g, 0.0))
	if o.mins >= 45:
		if o.get("cs", false):
			r += 0.55 if g == "gk" else (0.4 if g == "def" else (0.12 if g == "mid" else 0.0))
		elif o.get("conc", 0) > 1 and (g == "gk" or g == "def"):
			r -= 0.18 * (o.conc - 1)
	if g == "gk":
		r += float(o.get("saves", 0)) * 0.12
	r -= float(o.get("yel", 0)) * 0.25 + float(o.get("red", 0)) * 1.6 + float(o.get("pen", 0)) * 0.3
	return e.clamp_f(e.jsround(r * 10.0) / 10.0, 3.0, 10.0)

func add_stat(pid, comp: String, mins: float, g: float, a: float, rating_: float) -> void:
	var p = e.P(pid)
	if p == null or mins <= 0.0:
		return
	if not p.st.has(comp):
		p.st[comp] = [0, 0, 0, 0, 0]
	var s: Array = p.st[comp]
	s[0] += 1; s[1] += g; s[2] += a; s[3] += rating_; s[4] += mins

func shootout(h_gk: float, a_gk: float) -> Dictionary:
	var ph: float = e.clamp_f(0.76 - (a_gk - 75.0) * 0.002, 0.6, 0.88)
	var pa: float = e.clamp_f(0.76 - (h_gk - 75.0) * 0.002, 0.6, 0.88)
	var h := 0
	var a := 0
	for i in range(1, 6):
		if e.U.rnd() < ph: h += 1
		if e.U.rnd() < pa: a += 1
		if h > a + (5 - i) or a > h + (5 - i):
			break
	while h == a:
		if e.U.rnd() < ph: h += 1
		if e.U.rnd() < pa: a += 1
	return {"h": h, "a": a}

func _on_pitch(L: Dictionary, plan: Dictionary, s: String, t: float) -> Array:
	var lst: Array = []
	for x in L[s].xi:
		lst.append({"id": x.id, "slot": x.slot})
	for pe in plan[s]:
		if pe.t < t:
			for i in lst.size():
				if lst[i].id == pe.out:
					lst[i] = {"id": pe.inn, "slot": pe.slot}
					break
	return lst

func _assign_goals(L: Dictionary, plan: Dictionary, goals: Dictionary, ast: Dictionary, s: String, n: int, t_max: int) -> void:
	for i in n:
		var t: int = e.U.int_range(91, 120) if t_max == 120 else e.U.int_range(1, 90)
		var lst: Array = _on_pitch(L, plan, s, t)
		var sc = pick_scorer(lst)
		if sc == null:
			continue
		goals[sc.id] = goals.get(sc.id, 0) + 1
		if e.U.rnd() < 0.72:
			var asx = pick_assist(lst, sc.id)
			if asx != null:
				ast[asx.id] = ast.get(asx.id, 0) + 1

# ctx: comp, neutral, ko: {prevH, prevA}
func quick(hid: String, aid: String, ctx: Dictionary = {}) -> Dictionary:
	var comp: String = str(ctx.get("comp", "lg"))
	var GRP: Dictionary = e.D.POS_GROUP
	var L := {}
	L["h"] = e.lineup.for_club(hid, {"noise": 1.2})
	L["a"] = e.lineup.for_club(aid, {"noise": 1.2})
	var R := {"h": e.lineup.ratings(L.h.xi), "a": e.lineup.ratings(L.a.xi)}
	var neutral: bool = e.flag(ctx, "neutral")
	var lam := {"h": e.lineup.lambda_(R.h, R.a, null if neutral else true), "a": e.lineup.lambda_(R.a, R.h, null if neutral else false)}
	var hg: int = e.U.poisson(lam.h)
	var ag: int = e.U.poisson(lam.a)
	var sides := ["h", "a"]
	var plan := {}
	for s in sides:
		var cand: Array = []
		for x in L[s].xi:
			if x.slot != "GK":
				cand.append(x)
		var outs: Array = e.U.shuffle(cand).slice(0, 3)
		var pl: Array = []
		for x in outs:
			var g = GRP.get(x.slot)
			var inn = null
			for bid in L[s].bench:
				var b = e.P(bid)
				if b != null and b.pos != "GK" and (GRP.get(b.pos) == g or g == null):
					inn = b
					break
			if inn != null:
				pl.append({"out": x.id, "inn": inn.id, "slot": x.slot, "t": e.U.int_range(58, 84)})
		var seen := {}
		var pl2: Array = []
		for pe in pl:
			if not seen.has(pe.inn):
				seen[pe.inn] = true
				pl2.append(pe)
		plan[s] = pl2
	var mins := {}
	var goals := {}
	var ast := {}
	for s in sides:
		for x in L[s].xi:
			mins[x.id] = 90
		for pe in plan[s]:
			mins[pe.out] = pe.t
			mins[pe.inn] = 90 - pe.t
	_assign_goals(L, plan, goals, ast, "h", hg, 90)
	_assign_goals(L, plan, goals, ast, "a", ag, 90)
	var pens = null
	var et := false
	var ko = ctx.get("ko")
	if ko != null and ko.prevH + hg == ko.prevA + ag:
		et = true
		var eh: int = e.U.poisson(lam.h * 0.33)
		var ea: int = e.U.poisson(lam.a * 0.33)
		_assign_goals(L, plan, goals, ast, "h", eh, 120)
		_assign_goals(L, plan, goals, ast, "a", ea, 120)
		hg += eh
		ag += ea
		for s in sides:
			for x in L[s].xi:
				if mins[x.id] == 90:
					mins[x.id] = 120
		if ko.prevH + hg == ko.prevA + ag:
			pens = shootout(R.h.gk, R.a.gk)
	var res := {"h": "w" if hg > ag else ("l" if hg < ag else "d"), "a": "w" if ag > hg else ("l" if ag < hg else "d")}
	var conc := {"h": ag, "a": hg}
	var T: Dictionary = e.TUN.INJ
	for s in sides:
		var all: Array = []
		for x in L[s].xi:
			all.append(x)
		for pe in plan[s]:
			all.append({"id": pe.inn, "slot": pe.slot})
		for x in all:
			var p = e.P(x.id)
			if p == null or not (mins.get(x.id, 0) > 0):
				continue
			var g: int = goals.get(x.id, 0)
			var a: int = ast.get(x.id, 0)
			var r: float = rating(p.pos, {"mins": mins[x.id], "res": res[s], "g": g, "a": a, "cs": conc[s] == 0, "conc": conc[s]})
			add_stat(x.id, comp, mins[x.id], g, a, r)
			if not e.flag(p, "user") and e.U.rnd() < float(T.aiPerMatch) * (1.0 + maxf(0.0, float(p.age) - float(T.ageFrom)) * float(T.agePer)) * (float(mins[x.id]) / 90.0):
				p.inj = inj_weeks()
	return {"hg": hg, "ag": ag, "et": et, "pens": pens, "lam": lam}
