// يولّد لقطة حالة + نتائج مرجعية من محرك JS الأصلي لاختبار تكافؤ محرك GDScript (الدوري + التشكيلة + المباراة السريعة + الترجيح).
const fs = require('fs'), path = require('path');
const { load } = require(require('fs').existsSync(__dirname+'/../../tests/engine/loader.js') ? '../../tests/engine/loader' : '../../football-career/tests/engine/loader');
const { G } = load();
G.Season.newGame({ name: 'حسام', nat: 'IQ', age: 20, pos: 'ST', h: 178, w: 72, foot: 'R', look: { skin: 2, hair: 0, style: 0, beard: 0, band: 0 }, num: 9, clubId: 'ath', seed: 12, diff: 'normal' });
const S = G.S, U = G.U;
const ids = Object.keys(S.clubs).filter((id) => S.clubs[id].lg === 'ESP1');
const snap = { user: S.user, season: S.season, clubs: S.clubs, players: S.players };
const sdir = path.join(__dirname, '..', 'tests');
fs.writeFileSync(path.join(__dirname, '..', 'data', 'state_s12.json'), JSON.stringify(snap));
// التشكيلات تُحسب على اللقطة النظيفة (قبل المحاكاة) لأن المحاكاة تغيّر الإصابات
const lineups = ids.map((id) => { const l = G.Lineup.forClub(id, { noise: 0 }); const r = G.Lineup.ratings(l.xi); return [id, l.xi.map((x) => x.id + ':' + x.slot), l.bench, r.A, r.D, r.M, r.gk]; });
U.seed(777);
const L = G.League.make(ids, 2026, 'ESP1');
G.S.league = L;
const sched = L.rounds.map((rd) => rd.map((f) => f.h + '>' + f.a + '@' + f.id + '#' + f.w));
const resA = [];
L.rounds.forEach((rd) => rd.forEach((f) => { const r = G.Match.quick(f.h, f.a, {}); G.League.record(f, r.hg, r.ag); resA.push([r.hg, r.ag, r.lam.h, r.lam.a]); }));
const tableOrder = G.League.sorted(L);
const err = G.League.validate(L);
const resB = [];
for (let i = 0; i < 120; i++) {
  const h = ids[i % 20], a = ids[(i * 7 + 3) % 20]; if (h === a) continue;
  const r = G.Match.quick(h, a, { comp: 'uc', neutral: i % 3 === 0, ko: { prevH: 0, prevA: 0 } });
  resB.push([r.hg, r.ag, r.et ? 1 : 0, r.pens ? r.pens.h : -1, r.pens ? r.pens.a : -1]);
}
const stats = [];
ids.forEach((id) => S.clubs[id].squad.forEach((pid) => { const p = S.players[pid]; stats.push([pid, p.st.lg.concat(p.st.uc || []), p.inj || 0]); }));
fs.writeFileSync(path.join(sdir, 'expected_engine.json'), JSON.stringify({ ids, sched, resA, tableOrder, table: L.table, err, resB, stats, lineups, rng: G.rngState }));
console.log('ok', ids.length, 'fixtures', resA.length, 'ko', resB.length, 'pens', resB.filter((x) => x[3] >= 0).length, 'et', resB.filter((x) => x[2]).length, 'errs', err.length, 'rng', G.rngState);
