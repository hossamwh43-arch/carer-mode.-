extends Node
# util.gd — منقول حرفيًا من js/util.js (مولّد mulberry32 + دوال عامة) بحيث يعطي نفس التسلسل بنفس البذرة.
# كل العمليات على 32 بتًا بلا إشارة؛ أعداد GDScript 64 بتًا فنقنّع بـ 0xFFFFFFFF بعد كل ضرب/جمع.
const M32 := 0xFFFFFFFF
var rng_state: int = 0x9e3779b9

func seed_rng(s: int) -> void:
	rng_state = (s & M32) if (s & M32) != 0 else 1

func _imul(a: int, b: int) -> int:
	return ((a & M32) * (b & M32)) & M32

func rnd() -> float:
	rng_state = (rng_state + 0x6d2b79f5) & M32
	var t: int = rng_state
	t = _imul(t ^ (t >> 15), t | 1)
	t = (t ^ ((t + _imul(t ^ (t >> 7), t | 61)) & M32)) & M32
	return float((t ^ (t >> 14)) & M32) / 4294967296.0

func int_range(a: int, b: int) -> int:
	return a + int(floor(rnd() * (b - a + 1)))

func chance(p: float) -> bool:
	return rnd() < p

func pick(arr: Array):
	return arr[int(floor(rnd() * arr.size()))]

func gauss() -> float:
	var u := 0.0
	var v := 0.0
	while u == 0.0:
		u = rnd()
	while v == 0.0:
		v = rnd()
	return sqrt(-2.0 * log(u)) * cos(2.0 * PI * v)

func shuffle(a: Array) -> Array:
	var i := a.size() - 1
	while i > 0:
		var j := int(floor(rnd() * (i + 1)))
		var t = a[i]
		a[i] = a[j]
		a[j] = t
		i -= 1
	return a

func poisson(l: float) -> int:
	var L := exp(-l)
	var k := 0
	var p := 1.0
	while true:
		k += 1
		p *= rnd()
		if not (p > L and k < 30):
			break
	return k - 1

# wf: Callable يعيد الوزن
func wpick(items: Array, wf: Callable):
	var tot := 0.0
	var ws := []
	for x in items:
		var w: float = max(0.0, float(wf.call(x)))
		tot += w
		ws.append(w)
	if tot <= 0:
		return items[int(floor(rnd() * items.size()))] if items.size() > 0 else null
	var r := rnd() * tot
	for i in items.size():
		r -= ws[i]
		if r <= 0:
			return items[i]
	return items[items.size() - 1]

func money(v: float) -> String:
	var n := int(round(v))
	var neg := "-" if n < 0 else ""
	n = abs(n)
	if n >= 1000000000:
		return neg + "%.2f مليار €" % (n / 1e9)
	if n >= 1000000:
		var s := ("%.0f" % (n / 1e6)) if n >= 100000000 else ("%.1f" % (n / 1e6))
		if s.ends_with(".0"):
			s = s.substr(0, s.length() - 2)
		return neg + s + " م€"
	if n >= 1000:
		return neg + str(int(round(n / 1e3))) + " ألف €"
	return neg + str(n) + " €"
