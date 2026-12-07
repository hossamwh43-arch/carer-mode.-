extends RefCounted
# Lineup — منقول من js/lineup.js (+ posPenalty من players.js، وTraits.teamLift/mult من traits.js)
var e
const PRI := {"GK": 0, "CB": 1, "ST": 2, "LB": 3, "RB": 3, "CDM": 4, "CAM": 5, "CM": 6, "LW": 7, "RW": 7}
const GRP := {"GK": "gk", "LB": "def", "RB": "def", "CB": "def", "CDM": "mid", "CM": "mid", "CAM": "mid", "LW": "att", "RW": "att", "ST": "att"}
const SIM := {
	"ST-LW": 5, "ST-RW": 5, "ST-CAM": 5, "LW-RW": 4, "LW-CAM": 4, "RW-CAM": 4, "CAM-CM": 3, "CM-CDM": 3, "CAM-CDM": 7,
	"LB-RB": 5, "CB-CDM": 6, "CB-LB": 8, "CB-RB": 8, "CM-LW": 7, "CM-RW": 7, "LB-LW": 8, "RB-RW": 8, "CDM-LB": 8,
	"CDM-RB": 8, "CM-ST": 9, "CM-LB": 9, "CM-RB": 9, "LW-LB": 8, "RW-RB": 8}

func _init(eng) -> void:
	e = eng

func pos_penalty(from: String, slot: String) -> int:
	if from == slot:
		return 0
	if from == "GK" or slot == "GK":
		return 60
	var k1 := from + "-" + slot
	if SIM.has(k1):
		return SIM[k1]
	var k2 := slot + "-" + from
	if SIM.has(k2):
		return SIM[k2]
	return 15

# ---- Traits ----
func tr_mult(p: Dictionary, k: String) -> float:
	var tr = p.get("tr")
	if tr == null or tr.is_empty():
		return 1.0
	var defs: Dictionary = e.TUN.TRAITS_DEFS
	var m := 1.0
	for id in tr:
		var d = defs.get(id)
		if d != null and d.has(k) and float(d[k]) != 0.0:
			m *= float(d[k])
	var cap: float = float(e.TUN.TRAITS_CAP[k])
	return cap if m > cap else m

func tr_team_lift(xi: Array) -> Dictionary:
	var A := 0.0
	var M := 0.0
	var Dd := 0.0
	var defs: Dictionary = e.TUN.TRAITS_DEFS
	for x in xi:
		var p = e.P(x.id)
		var tr = p.get("tr") if p != null else null
		if tr == null:
			continue
		for id in tr:
			var d = defs.get(id)
			if d != null:
				A += e.num(d, "tA"); M += e.num(d, "tM"); Dd += e.num(d, "tD")
	var C: Dictionary = e.TUN.TRAITS_CAP
	return {"A": minf(A, float(C.tA)), "M": minf(M, float(C.tM)), "D": minf(Dd, float(C.tD))}

# ---- Growth.glowOf ----
func glow_of(p: Dictionary) -> float:
	var g = p.get("gro")
	if g != null and e.num(g, "left") > 0.0:
		return e.num(g, "glow")
	return 0.0

func avail(p) -> bool:
	return p != null and not e.flag(p, "inj") and not e.flag(p, "susp")

func eff(p: Dictionary, slot: String) -> float:
	var g := glow_of(p) if e.flag(p, "user") else 0.0
	return float(p.ovr) + g - float(pos_penalty(p.pos, slot))

func slots(club: Dictionary) -> Array:
	var F: Dictionary = e.D.FORMATIONS
	return F.get(club.get("form"), F["4-3-3"])

func best(pool: Array, sl: Array, noise: float):
	var order: Array = []
	for i in sl.size():
		order.append({"s": sl[i], "i": i})
	order = e.stable_sort(order, func(a, b): return PRI[a.s] - PRI[b.s])
	var used := {}
	var xi: Array = []
	xi.resize(sl.size())
	for o in order:
		var bp = null
		var bs := -1e9
		for p in pool:
			if used.has(p.id):
				continue
			var sc: float = eff(p, o.s)
			if noise != 0.0:
				sc += (e.U.rnd() * 2.0 - 1.0) * noise
			if sc > bs:
				bs = sc
				bp = p
		if bp == null:
			return null
		used[bp.id] = true
		xi[o.i] = {"id": bp.id, "slot": o.s}
	return xi

func bench(pool: Array, xi: Array, size: int) -> Array:
	var in_xi := {}
	for x in xi:
		in_xi[x.id] = true
	var rest: Array = []
	for p in pool:
		if not in_xi.has(p.id):
			rest.append(p)
	rest = e.stable_sort(rest, func(a, b): return int(sign(float(b.ovr) - float(a.ovr))))
	var out: Array = []
	for p in rest:
		if p.pos == "GK":
			out.append(p.id)
			break
	var need := {"def": 2, "mid": 2, "att": 2}
	for p in rest:
		var g: String = GRP[p.pos]
		if g != "gk" and need[g] > 0 and out.size() < size:
			out.append(p.id)
			need[g] -= 1
	for p in rest:
		if out.size() < size and not out.has(p.id) and p.pos != "GK":
			out.append(p.id)
	return out.slice(0, size)

func for_club(club_id: String, opts: Dictionary = {}) -> Dictionary:
	var club: Dictionary = e.C(club_id)
	var all: Array = []
	for id in club.squad:
		var pp = e.P(id)
		if pp != null:
			all.append(pp)
	var user = null
	for p in all:
		if e.flag(p, "user"):
			user = p
			break
	var pool: Array = []
	for p in all:
		if not e.flag(p, "user") and avail(p):
			pool.append(p)
	if pool.size() < 14:
		var extra: Array = []
		for p in all:
			if not e.flag(p, "user") and not avail(p):
				extra.append(p)
		extra = e.stable_sort(extra, func(a, b): return int(sign(e.num(a, "inj") - e.num(b, "inj"))))
		pool = pool + extra.slice(0, 14 - pool.size())
	var sl := slots(club)
	var noise: float = float(opts["noise"]) if opts.has("noise") and opts["noise"] != null else 1.2
	var xi = best(pool, sl, noise)
	if xi == null:
		var pl2: Array = []
		for p in all:
			if not e.flag(p, "inj") or e.flag(p, "user"):
				pl2.append(p)
		xi = best(pl2, sl, 0.0)
		if xi == null:
			xi = []
	var bn: Array = bench(pool, xi, 7)
	if user != null and avail(user):
		var role: String = str(opts.get("role", user.get("role", "bench")))
		var as_starter: bool = role == "starter" or (role == "rotation" and e.flag(opts, "rotStart"))
		if as_starter and not xi.is_empty():
			var bi := -1
			var bs := 1e9
			for i in xi.size():
				var inc = e.P(xi[i].id)
				var key: float = pos_penalty(user.pos, xi[i].slot) * 100.0 + eff(inc, xi[i].slot)
				if key < bs:
					bs = key
					bi = i
			var old = xi[bi]
			xi[bi] = {"id": user.id, "slot": xi[bi].slot}
			bn = ([old.id] + bn).slice(0, 7)
		elif role != "out":
			bn = bn.slice(0, 6) + [user.id]
			var nb: Array = [user.id]
			for i in bn:
				if i != user.id:
					nb.append(i)
			bn = nb.slice(0, 7)
	return {"clubId": club_id, "formation": club.get("form"), "xi": xi, "bench": bn}

func ratings(xi: Array) -> Dictionary:
	var g := {"gk": [], "def": [], "mid": [], "att": []}
	for x in xi:
		var p: Dictionary = e.P(x.id)
		var ef: float = eff(p, x.slot)
		if e.flag(p, "user") and p.get("fit") != null and float(p.fit) < 70.0:
			ef -= (70.0 - float(p.fit)) * 0.1
		g[GRP[x.slot]].append(ef)
		if x.slot == "CAM":
			g["att"].append(ef - 3.0)
		if x.slot == "CDM":
			g["def"].append(ef - 4.0)
	var gk: float = e.avg(g.gk) if not g.gk.is_empty() else 40.0
	var df: float = e.avg(g.def) if not g.def.is_empty() else 55.0
	var md: float = e.avg(g.mid) if not g.mid.is_empty() else 55.0
	var at: float = e.avg(g.att) if not g.att.is_empty() else 55.0
	var A: float = 0.55 * at + 0.30 * md + 0.15 * df
	var Dd: float = 0.45 * df + 0.20 * md + 0.35 * gk
	var missing := 11 - xi.size()
	if missing > 0:
		A -= 3.0 * missing
		Dd -= 3.0 * missing
	var M := md
	var tl := tr_team_lift(xi)
	A += tl.A + 0.3 * tl.M
	Dd += tl.D
	M += tl.M
	return {"A": A, "D": Dd, "M": M, "gk": gk}

# home: null (محايد) | true | false
func lambda_(rA: Dictionary, rB: Dictionary, home) -> float:
	var hk := 1.0
	if typeof(home) == TYPE_BOOL:
		hk = 1.10 if home else 0.92
	var base: float = 1.26 * hk
	return e.clamp_f(base * exp(0.042 * (rA.A - rB.D)) * exp(0.012 * (rA.M - rB.M)), 0.12, 5.5)
