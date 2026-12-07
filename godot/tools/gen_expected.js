// يولّد القيم المرجعية من محرك JS الأصلي (الأصل) لاختبار التكافؤ مع GDScript.
const path = require('path');
const { load } = require(require('fs').existsSync(__dirname+'/../../tests/engine/loader.js') ? '../../tests/engine/loader' : '../../football-career/tests/engine/loader');
const { G } = load(); const U = G.U, out = { seeds: {} };
[1, 12, 7, 2026, 4294967295, 123456789].forEach((s) => {
  U.seed(s); const r = { rnd: [], int: [], gauss: [], poisson: [], chance: [], shuffle: null, pick: null, wpick: [] };
  for (let i = 0; i < 500; i++) r.rnd.push(U.rnd());
  U.seed(s); for (let i = 0; i < 200; i++) r.int.push(U.int(3, 99));
  U.seed(s); for (let i = 0; i < 200; i++) r.gauss.push(U.gauss());
  U.seed(s); for (let i = 0; i < 200; i++) r.poisson.push(U.poisson(1.3));
  U.seed(s); for (let i = 0; i < 200; i++) r.chance.push(U.chance(0.37) ? 1 : 0);
  U.seed(s); r.shuffle = U.shuffle(Array.from({ length: 40 }, (_, i) => i));
  U.seed(s); r.pick = Array.from({ length: 50 }, () => U.pick(['a', 'b', 'c', 'd', 'e']));
  U.seed(s); r.wpick = Array.from({ length: 80 }, () => U.wpick([1, 2, 3, 4, 5], (x) => x * x));
  out.seeds[s] = r;
});
out.money = [0, 999, 1000, 54321, 999999, 1000000, 2500000, 99999999, 100000000, 123456789, 1e9, 2.5e9, -4500000, -800].map((v) => [v, U.money(v)]);
require('fs').writeFileSync(path.join(__dirname, '..', 'tests', 'expected_rng.json'), JSON.stringify(out));
console.log('ok', Object.keys(out.seeds).length, 'seeds');
