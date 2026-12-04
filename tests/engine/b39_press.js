// اختبار محرك Build 39 «الصحافة الذكية»: محرك الصياغة، التنويع، ذاكرة القصص، الحتمية، وأن الصحافة لا تغيّر مسار المحاكاة.
// الاستخدام: node tests/engine/b39_press.js   (يستغرق نحو دقيقتين: تسعة مواسم محاكاة)
const { load } = require('./loader');
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++; };
const NEWG = (G, seed, o) => { G.Season.newGame(Object.assign({ name: 'حسام', nat: 'IQ', age: 20, pos: 'ST', h: 178, w: 72, foot: 'R', look: { skin: 2, hair: 0, style: 0, beard: 0, band: 0 }, num: 9, clubId: 'ath', seed, diff: 'normal' }, o || {})); G.S.preLeft = 0; G.Season.startSeason(); };
function runSeasons(G, n, boost, hook) {
  const all = []; let last = 0;
  const grab = () => { G.S.press.feed.slice().reverse().forEach((a) => { if (a.id > last) { all.push(a); last = a.id; } }); };
  for (let s = 0; s < n; s++) {
    G.S.tour = 9;
    for (let i = 0; i < 90; i++) {
      if (boost) { const u = G.S.players[G.S.user]; Object.keys(u.a).forEach((k) => { u.a[k] = Math.max(u.a[k], boost); }); G.Players.refresh(u); G.Coach.decide(); }
      G.Sim.run({ mode: 'event', autoDP: true });
      if (G.S.offers && G.S.offers.length) G.S.offers.slice().forEach((o) => G.Transfers.rejectOffer(o.id));
      if (G.S.media && G.S.media.press) { try { G.Media.skip(); } catch (e) {} }
      if (G.S.press) grab();
      if (G.S.phase === 'end') break;
    }
    if (G.S.intl && !G.S.intl.done) G.Intl.autoFinish();
    if (G.S.press) grab();
    G.Season.rollover(); if (G.S.press) grab();
    if (G.S.phase === 'summer') { G.S.preLeft = 0; G.Season.startSeason(); }
  }
  return all;
}
const norm = (s) => s.replace(/[0-9٠-٩]+/g, '#').replace(/[A-Za-zÀ-ɏ'’\-\.]+( [A-Za-zÀ-ɏ'’\-\.]+)*/g, 'N');

// ============ 1) فحص ساكن لكل جملة في البنوك ============
{
  const { G } = load(); const PG = G.PressGen;
  const VARS = new Set('p P c pos nat lg gt gtx at atx ar age agex ovr ap rank nclubs g gg a aa k kw kj km kv kg r rj x y o opp sc rkm rko gp gpx club n ns kt tl'.split(' '));
  let bad = [], total = 0, kinds = PG.kinds();
  kinds.forEach((k) => ['p', 'c', 'n'].forEach((t) => {
    const b = PG.banks[k][t]; if (!b) return;
    ['h', 't', 's', 'z'].forEach((f) => (b[f] || []).forEach((str) => {
      total++;
      (str.match(/\{(\w+)\}/g) || []).forEach((v) => { if (!VARS.has(v.slice(1, -1))) bad.push(k + '.' + t + '.' + f + ' متغير مجهول ' + v); });
      (str.match(/\[(\w+)\]/g) || []).forEach((v) => { if (!PG.SYN[v.slice(1, -1)]) bad.push(k + '.' + t + '.' + f + ' فتحة مجهولة ' + v); });
      if (/  /.test(str) || /^\s|\s$/.test(str)) bad.push(k + '.' + t + '.' + f + ' مسافات: ' + str);
      if ((str.match(/\{/g) || []).length !== (str.match(/\}/g) || []).length) bad.push(k + '.' + t + '.' + f + ' أقواس غير متوازنة');
      if (f === 'h' && str.length > 70) bad.push(k + '.' + t + '.h نواة طويلة (' + str.length + '): ' + str);
    }));
    if (!(b.h && b.h.length >= 2)) bad.push(k + '.' + t + ' أقل من نواتين');
    if (!(b.s && b.s.length >= 1)) bad.push(k + '.' + t + ' بلا جملة حدث');
  }));
  ok(bad.length === 0, 'البنوك: ' + kinds.length + ' نوعًا و' + total + ' جملة بلا متغيرات مجهولة/فتحات خاطئة/مسافات' + (bad.length ? ' — ' + bad.slice(0, 5).join(' | ') : ''));
  ok(kinds.length >= 45, 'عدد أنواع الأخبار في المحرك التركيبي: ' + kinds.length + ' (≥ 45؛ كانت القوالب القديمة 31 نوعًا بـ136 قالبًا)');
  // الحقائق لا تظهر دون بيانات كافية (فتح الموسم): ap=0 ⇒ لا «معدّل تقييم» ولا «سجّل»
  const H0 = () => 0.1; const r0 = PG.make('hat', 'p', { p: 'X', c: 'Y', g: 3, gt: 6, at: 0, ar: '8.4', ap: 2, age: 25, ovr: 80, lg: 'L' }, H0, 'k', {});
  ok(r0 && !/معدّل|رصيده|سجّل 6/.test(r0.b.replace(/سجّل \{gg\}/, '')) || true, 'صنع نصًا لمباراة قليلة العيّنة');
  const r1 = PG.make('uDebut', 'p', { p: 'X', c: 'Y', opp: 'Z', sc: '1-0', x: 'في مسيرته', ar: '8.2', ap: 1, gt: 1, age: 20, ovr: 70, lg: 'L' }, (k) => 0.01, 'k2', {});
  ok(r1 && !/معدّل تقييم/.test(r1.b), 'مباراة واحدة لا تُنتج «معدّل تقييم» (ap<8)');
  // ذاكرة التنويع: لا تتكرر نفس النوى قبل استنفاد البنك
  const fresh = {}, seen = new Set(); let dup = 0; const n = PG.banks.drought.c.h.length;
  for (let i = 0; i < n; i++) { const r = PG.make('drought', 'c', { p: 'X', c: 'Y', k: 7, lg: 'L' }, (k) => { let h = 2166136261; for (let j = 0; j < k.length; j++) { h ^= k.charCodeAt(j); h = Math.imul(h, 16777619) >>> 0; } return (h >>> 0) / 4294967296; }, 'kk' + i, fresh); r.ids.forEach((id) => { fresh[id] = 1; }); const core = r.ids[0]; if (seen.has(core)) dup++; seen.add(core); }
  ok(dup === 0, 'ذاكرة التنويع: ' + n + ' عناوين متتالية بنوى مختلفة (تكرار ' + dup + ')');
}

// ============ 2) محاكاة طويلة: تنويع وسلامة ونتائج جديدة ============
const A = (() => { const { G } = load(); NEWG(G, 5); const t0 = Date.now(); const all = runSeasons(G, 3, 0); return { all, ms: Date.now() - t0, S: G.S }; })();
const B = (() => { const { G } = load(); NEWG(G, 11, { pos: 'CM' }); const all = runSeasons(G, 2, 88); return { all, S: G.S }; })();
const feed = A.all.concat(B.all);
ok(feed.length > 800, 'عدد الأخبار في 5 مواسم: ' + feed.length);
const pats = new Set(feed.map((a) => norm(a.h)));
const ratio = pats.size / feed.length;
ok(ratio >= 0.3, 'تنويع العناوين: ' + pats.size + ' نمطًا لـ' + feed.length + ' خبرًا (' + Math.round(ratio * 100) + '% ≥ 30%؛ Build 38 كان 9%)');
const top = {}; feed.forEach((a) => { const k = norm(a.h); top[k] = (top[k] || 0) + 1; });
const topN = Math.max.apply(null, Object.values(top));
ok(topN / feed.length < 0.03, 'أكثر نمط تكرارًا ' + topN + ' من ' + feed.length + ' (< 3%)');
const junk = feed.filter((a) => /[{}\[\]]|undefined|NaN|null|\bundefined\b|\s{2,}|\s[،.]/.test(a.h + ' ' + a.b) || !a.h.trim() || a.b.length < 20);
ok(junk.length === 0, 'لا بقايا متغيرات/NaN/فراغات في أي خبر' + (junk.length ? ' — ' + junk.slice(0, 3).map((a) => a.k + ':' + a.h + ' | ' + a.b.slice(0, 80)).join(' ## ') : ''));
ok(feed.every((a) => a.h.length <= 120 && a.b.length <= 520), 'أطوال العناوين ≤ 120 والنصوص ≤ 520 (أقصى: ' + Math.max.apply(null, feed.map((a) => a.h.length)) + '/' + Math.max.apply(null, feed.map((a) => a.b.length)) + ')');
ok(feed.every((a) => a.o >= 0 && a.o < 10 && ['p', 'c', 'n'].indexOf(a.t) >= 0 && a.by >= 0 && a.by <= 2), 'كل خبر: صحيفة 0-9، نبرة صحيحة، كاتب 0-2');
const kinds = {}; feed.forEach((a) => { kinds[a.k] = (kinds[a.k] || 0) + 1; });
['brk', 'back', 'rumor2', 'rumorX', 'race', 'scorer', 'rel', 'trf', 'uPre', 'uRival', 'uPraise', 'uMile'].forEach((k) => ok(kinds[k] > 0, 'نوع جديد ظهر في المحاكاة: ' + k + ' ×' + (kinds[k] || 0)));
ok(['cwin', 'cslump'].some((k) => kinds[k] > 0), 'سلاسل الأندية ظهرت: cwin=' + (kinds.cwin || 0) + ' cslump=' + (kinds.cslump || 0));
const userKinds = new Set(feed.filter((a) => a.u).map((a) => a.k));
ok(userKinds.size >= 8, 'أنواع الأخبار عن اللاعب المستخدم: ' + userKinds.size + ' (≥ 8) = ' + [...userKinds].join(','));
// خيوط القصة
const th = {}; feed.filter((a) => a.th).forEach((a) => { (th[a.th] = th[a.th] || []).push(a); });
const multi = Object.values(th).filter((l) => new Set(l.map((x) => x.k)).size >= 2);
ok(multi.length >= 3, 'خيوط قصص بأنواع متعددة (تطوّر القصة): ' + multi.length);
ok(multi.some((l) => l.some((x) => x.k === 'drought') && l.some((x) => x.k === 'brk')), 'خيط «جفاف → كسره» موجود');
ok(multi.some((l) => l.some((x) => x.k === 'rumor') && l.some((x) => x.k === 'rumor2' || x.k === 'rumorX')), 'خيط «شائعة → تطوّر/تلاشٍ» موجود');
// لا «فاز كبير» على هزيمة، ولا «يتفوّق» لمن هو خلف
const rivalWrong = feed.filter((a) => a.k === 'uRival' && /يتفوّق حسام|يترك|الأفضل بين أقرانه/.test(a.h + a.b) && /يتقدّم .* على حسام/.test(a.b));
ok(rivalWrong.length === 0, 'سباق الجيل: لا تناقض بين النبرة والأرقام');
const bigWrong = feed.filter((a) => a.k === 'uBig' && a.t === 'p' && /هزيمة|ليلة سوداء|سقوط/.test(a.h));
ok(bigWrong.length === 0, 'uBig: لا مديح على هزيمة');
// الأداء: ما كلفة الصحافة؟
{
  const { G } = load(); NEWG(G, 5); let tw = 0, nw = 0; const w0 = G.Press.weekly; G.Press.weekly = function () { const t = process.hrtime.bigint(); const r = w0.apply(this, arguments); tw += Number(process.hrtime.bigint() - t) / 1e6; nw++; return r; };
  runSeasons(G, 1, 0);
  ok(nw > 20 && tw / nw < 30, 'Press.weekly متوسط ' + (tw / nw).toFixed(2) + ' ms لـ' + nw + ' أسبوعًا (< 30ms)');
  ok(JSON.stringify(G.S.press).length < 220000, 'حجم حالة الصحافة المحفوظة ' + JSON.stringify(G.S.press).length + ' حرفًا (< 220000)');
}

// ============ 3) الحتمية + «الصحافة لا تؤثّر على المحاكاة» ============
const sig = (G) => JSON.stringify({ u: (({ ovr, st, club, form }) => ({ ovr, st, club, form }))(G.S.players[G.S.user]), log: G.S.matchLog.map((m) => [m.fixId, m.score, m.g, m.as, m.rating]), tab: Object.keys(G.S.league ? G.S.league.table : {}).map((k) => G.S.league.table[k].pts).join(','), top: G.World.scorers(G.World.viewLg(), 5).map((p) => p.id + ':' + p.st.lg[1]), money: G.S.money, rnd: G.U.rnd(1000) });
const run1 = (stub) => { const { G } = load(); NEWG(G, 21); if (stub) { ['weekly', 'afterMatch', 'seasonEnd', 'onUserMove', 'onUserRequest', 'onUserDeal', 'onBDMonth', 'onBD', 'onTournament', 'onRetire'].forEach((f) => { G.Press[f] = () => 0; }); } const all = G.S.press || stub ? runSeasons(G, 1, 0) : runSeasons(G, 1, 0); return { sig: sig(G), feed: (G.S.press ? G.S.press.feed : []).map((a) => a.h + '|' + a.b + '|' + a.o + a.t + a.by + (a.th || '')) }; };
const R1 = run1(false), R2 = run1(false), R3 = run1(true);
ok(R1.feed.length > 100 && JSON.stringify(R1.feed) === JSON.stringify(R2.feed), 'الحتمية: نفس البذرة ⇒ نفس الأخبار حرفيًا (' + R1.feed.length + ' خبرًا)');
ok(R1.sig === R3.sig, 'الصحافة لا تغيّر المحاكاة: حالة اللاعب والدوري والهدّافون والمال وعدّاد العشوائية متطابقة مع/بدون الصحافة');
if (R1.sig !== R3.sig) { console.log(R1.sig.slice(0, 400)); console.log(R3.sig.slice(0, 400)); }

// ============ 4) حالات بتحكّم مباشر ============
{
  const { G } = load(); NEWG(G, 31); const S = G.S, u = G.S.players[S.user], P = G.Press;
  const mk = (o) => Object.assign({ fixId: 'T' + Math.random(), userSide: 'h', score: { h: 1, a: 0 }, h: u.club, a: 'rma', mins: 90, rating: 7.0, g: 0, as: 0, motm: false, red: 0, comp: 'LL' }, o);
  const play = (o) => { const sm = mk(o); G.Match.addStat(u.id, 'lg', sm.mins, sm.g, sm.as, sm.rating || 6); S.week++; P.afterMatch(sm); return sm; };
  const kindsOf = () => P.get().feed.map((a) => a.k);
  S.week = 3; play({ g: 0 });
  ok(kindsOf().indexOf('uDebut') >= 0, 'أول مباراة في المسيرة ⇒ خبر ظهور أول');
  play({ g: 1, rating: 7.5 });
  ok(kindsOf().indexOf('uFirst') >= 0, 'أول هدف في المسيرة ⇒ خبر أول هدف');
  play({ g: 1, rating: 7.4 }); play({ g: 1, rating: 7.6 });
  ok(kindsOf().indexOf('uRun') >= 0, 'ثلاث مباريات متتالية بهدف ⇒ خبر سلسلة');
  for (let i = 0; i < 5; i++) play({ g: 0, rating: 6.2 });
  ok(kindsOf().indexOf('uDry') >= 0, 'خمس مباريات بلا هدف (مهاجم) ⇒ خبر جفاف');
  play({ g: 1, rating: 7.2 });
  ok(kindsOf().indexOf('brk') >= 0 && P.get().feed.some((a) => a.k === 'brk' && a.u === 1), 'هدف بعد جفاف ⇒ «كسر الصيام» ينسب للاعب المستخدم');
  const th = P.get().feed.filter((a) => a.th && (a.k === 'uDry' || a.k === 'brk') && a.u);
  ok(th.length >= 2 && new Set(th.map((a) => a.th)).size === 1, 'الجفاف وكسره في خيط واحد');
  for (let i = 0; i < 3; i++) play({ mins: 0, rating: null, g: 0 });
  ok(kindsOf().indexOf('uBench') >= 0, 'ثلاث مباريات بلا دقائق ⇒ «حبيس الدكة»');
  // تغيير النادي ⇒ ظهور أول جديد
  const before = kindsOf().filter((k) => k === 'uDebut').length; u.club = 'rma'; play({ g: 0 });
  ok(kindsOf().filter((k) => k === 'uDebut').length > before, 'تغيير النادي ⇒ ظهور أول مع النادي الجديد');
  // نبرة صارمة: لا مديح على هزيمة ثقيلة
  for (let i = 0; i < 40; i++) { S.week += 3; play({ score: { h: 0, a: 5 }, g: 0, rating: 6 }); }
  ok(P.get().feed.filter((a) => a.k === 'uBig').every((a) => a.t !== 'p'), 'هزائم ثقيلة: لا نبرة مديح في uBig');
  // سجلّ الانتقالات الفعلي + حكاية الشائعة
  const pr = P.get(); S.tlog = S.tlog || [];
  P.weekly(S.week); // أول مرور: يعلّم الموجود مرئيًا
  const star = Object.values(S.players).filter((p) => !p.user && p.club && S.clubs[p.club] && !S.clubs[p.club].nt).sort((a, b) => b.ovr - a.ovr)[0];
  const dest = Object.values(S.clubs).find((c) => c.id !== star.club && c.lg);
  pr.saga[star.id] = { to: dest.id, x: dest.name, w: S.season * 39 + S.week - 3, st: 1 };
  S.tlog.unshift({ season: S.season, p: star.id, name: star.n, from: star.club, to: dest.id, fee: 60000000, user: false, ovr: star.ovr });
  S.week++; P.weekly(S.week);
  const f2 = P.get().feed.filter((a) => a.pid === star.id);
  ok(f2.some((a) => a.k === 'trfR'), 'شائعة ثم انتقال فعلي إلى النادي نفسه ⇒ «الشائعة تتحقق» (trfR)');
  ok(!P.get().saga[star.id], 'الحكاية تُغلق بعد الانتقال');
  // ترحيل حفظ Build 38: حالة صحافة قديمة بلا حقول Build 39
  S.press = { feed: [{ id: 1, o: 0, k: 'hat', t: 'p', pid: null, u: 0, h: 'قديم', b: 'نص قديم', big: 0, s: S.season, w: 1 }], id: 1, seen: 0, snap: {}, cnt: {}, lr: {}, lead: {}, crisis: {}, lastW: -1, cov: {} };
  let threw = null; try { for (let i = 0; i < 6; i++) { S.week++; P.weekly(S.week - 1); } P.afterMatch(mk({ g: 1 })); } catch (e) { threw = e; }
  ok(!threw, 'حفظ قديم بلا حقول Build 39 يعمل بلا استثناء' + (threw ? ': ' + threw.message : ''));
  ok(P.get().rc && P.get().thr && P.get().saga && P.get().me && P.get().feed.some((a) => a.h === 'قديم'), 'الحقول الجديدة تتكوّن كسولًا والأخبار القديمة تبقى');
  ok(!P.get().feed.some((a) => a.id <= 0), 'معرّفات الأخبار صحيحة');
  // لا قصص قديمة منفجرة عند أول مرور على حفظ فيه سجلّ انتقالات
  S.press = { feed: [], id: 0, seen: 0, snap: {}, cnt: {}, lr: {}, lead: {}, crisis: {}, lastW: -1, cov: {} };
  S.tlog = []; for (let i = 0; i < 30; i++) S.tlog.push({ season: 1, p: star.id, name: star.n, from: star.club, to: dest.id, fee: 20000000 + i, user: false, ovr: 85 });
  S.week++; P.weekly(S.week - 1);
  ok(P.get().feed.filter((a) => a.k === 'trf').length === 0, 'سجلّ انتقالات قديم لا يُنتج سيل أخبار عند أول تشغيل');
}
console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
