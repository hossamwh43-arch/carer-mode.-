extends SceneTree
# تكافؤ util.gd مع util.js على نفس البذور: يجب أن تتطابق كل القيم (حتى 1e-12 للأعداد الحقيقية).
var fails := 0
func ok(c: bool, m: String) -> void:
	print(("OK   " if c else "FAIL ") + m)
	if not c: fails += 1
func close(a: float, b: float) -> bool:
	return absf(a - b) <= 1e-12 * maxf(1.0, absf(b))
func _init() -> void:
	var U = load("res://scripts/util.gd").new()
	var f := FileAccess.open("res://tests/expected_rng.json", FileAccess.READ)
	var exp: Dictionary = JSON.parse_string(f.get_as_text())
	for sk in exp.seeds.keys():
		var e: Dictionary = exp.seeds[sk]
		var s := int(sk)
		U.seed_rng(s); var bad := 0
		for v in e.rnd: if not close(U.rnd(), v): bad += 1
		ok(bad == 0, "seed %s: rnd ×%d" % [sk, e.rnd.size()])
		U.seed_rng(s); bad = 0
		for v in e.int: if U.int_range(3, 99) != int(v): bad += 1
		ok(bad == 0, "seed %s: int ×%d" % [sk, e.int.size()])
		U.seed_rng(s); bad = 0
		for v in e.gauss: if not close(U.gauss(), v): bad += 1
		ok(bad == 0, "seed %s: gauss ×%d" % [sk, e.gauss.size()])
		U.seed_rng(s); bad = 0
		for v in e.poisson: if U.poisson(1.3) != int(v): bad += 1
		ok(bad == 0, "seed %s: poisson ×%d" % [sk, e.poisson.size()])
		U.seed_rng(s); bad = 0
		for v in e.chance: if (1 if U.chance(0.37) else 0) != int(v): bad += 1
		ok(bad == 0, "seed %s: chance ×%d" % [sk, e.chance.size()])
		U.seed_rng(s); var a := range(40); U.shuffle(a)
		ok(JSON.stringify(a) == JSON.stringify(e.shuffle).replace(".0", ""), "seed %s: shuffle" % sk)
		U.seed_rng(s); bad = 0; var names := ["a", "b", "c", "d", "e"]
		for v in e.pick: if U.pick(names) != v: bad += 1
		ok(bad == 0, "seed %s: pick" % sk)
		U.seed_rng(s); bad = 0
		for v in e.wpick: if int(U.wpick([1, 2, 3, 4, 5], func(x): return x * x)) != int(v): bad += 1
		ok(bad == 0, "seed %s: wpick" % sk)
	for p in exp.money:
		ok(U.money(float(p[0])) == p[1], "money(%s) = %s" % [p[0], p[1]])
	print("\nFAILED: %d" % fails if fails else "\nALL PASSED")
	quit(1 if fails else 0)
