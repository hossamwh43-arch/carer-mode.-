// اختبار محرك Build 41 «الصحافة الممتدة»: القصص الكبرى متعددة المواسم وربط كل خبر بسابقه.
// الاستخدام: node tests/engine/b41_arcs.js   (يستغرق 3–5 دقائق: عدة تشغيلات بعدة مواسم؛ شغّله في الخلفية محليًا)
const fs = require('fs'), path = require('path');
const { load } = require('./loader');
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++; };
const ROOT = process.env.FC_ROOT || path.resolve(__dirname, '..', '..');
const WEB = fs.existsSync(path.join(ROOT, 'index.html')) ? ROOT : path.join(ROOT, 'www');
const NEWG = (G, seed, o) => { G.Season.newGame(Object.assign({ name: 'حسام الموصلي', nat: 'IQ', age: 20, pos: 'ST', h: 178, w: 72, foot: 'R', look: { skin: 2, hair: 0, style: 0, beard: 0, band: 0 }, num: 9, clubId: 'ath', seed, diff: 'normal' }, o || {})); G.S.preLeft = 0; G.Season.startSeason(); };
function runSeasons(G, n, boost, opt) {
  opt = opt || {}; const all = []; let last = 0;
  const grab = () => { if (!G.S.press) return; G.S.press.feed.slice().reverse().forEach((a) => { if (a.id > last) { all.push(a); last = a.id; } }); };
  for (let s = 0; s < n; s++) {
    G.S.tour = 9;
    for (let i = 0; i < 90; i++) {
      if (boost) { const u = G.S.players[G.S.user]; Object.keys(u.a).forEach((k) => { u.a[k] = Math.max(u.a[k], boost); }); G.Players.refresh(u); G.Coach.decide(); }
      G.Sim.run({ mode: 'event', autoDP: true });
      if (G.S.offers && G.S.offers.length) G.S.offers.slice().forEach((o) => G.Transfers.rejectOffer(o.id));
      if (G.S.media && G.S.media.press) { try { G.Media.skip(); } catch (e) {} }
      grab();
      if (G.S.phase === 'end') break;
    }
    if (G.S.intl && !G.S.intl.done) G.Intl.autoFinish();
    grab();
    G.Season.rollover(); if (G.S.userExpired && G.Transfers.emergencyContract) G.Transfers.emergencyContract(); grab();
    if (opt.afterSeason) opt.afterSeason(s);
    if (G.S.phase === 'summer') { G.S.preLeft = 0; G.Season.startSeason(); }
  }
  return all;
}

// ============ 1) فحص ساكن: البنوك والمصدر ============
{
  const { G } = load(); const PG = G.PressGen, A = G.Press.arc;
  ok(!!A && typeof A.weekly === 'function' && typeof A.seasonEnd === 'function' && typeof A.link === 'function', 'Press.arc موجود بواجهته الكاملة');
  const VARS = new Set('p P c pos nat lg gt gtx at atx ar age agex ovr ap rank nclubs g gg a aa k kw kj km kv kg r rj x y o opp sc rkm rko gp gpx club n ns kt tl'.split(' '));
  const kinds = A.kinds(); let bad = [], total = 0;
  ok(kinds.length === 30, 'أنواع فصول القصص الكبرى: ' + kinds.length + ' (30 فصلًا مختلفًا)');
  kinds.forEach((k) => {
    if (!PG.banks[k]) { bad.push(k + ' بلا بنك'); return; }
    ['p', 'c', 'n'].forEach((t) => {
      const b = PG.banks[k][t]; if (!b) { bad.push(k + '.' + t + ' بلا نبرة'); return; }
      ['h', 't', 's', 'z'].forEach((f) => (b[f] || []).forEach((str) => {
        total++;
        (str.match(/\{(\w+)\}/g) || []).forEach((v) => { if (!VARS.has(v.slice(1, -1))) bad.push(k + '.' + t + '.' + f + ' متغير مجهول ' + v); });
        (str.match(/\[(\w+)\]/g) || []).forEach((v) => { if (!PG.SYN[v.slice(1, -1)]) bad.push(k + '.' + t + '.' + f + ' فتحة مجهولة ' + v); });
        if (/  /.test(str) || /^\s|\s$/.test(str)) bad.push(k + '.' + t + '.' + f + ' مسافات: ' + str);
        if (f === 'h' && (str.length > 70 || /[«»]/.test(str))) bad.push(k + '.' + t + '.h طويل/اقتباس: ' + str);
      }));
      if (!(b.h && b.h.length >= 3)) bad.push(k + '.' + t + ' أقل من 3 عناوين');
      if (!(b.s && b.s.length >= 2)) bad.push(k + '.' + t + ' أقل من جملتي حدث');
    });
  });
  ok(bad.length === 0, 'بنوك القصص: ' + total + ' جملة بنبرات الثلاث لكل فصل بلا متغيرات/فتحات/مسافات خاطئة' + (bad.length ? ' — ' + bad.slice(0, 6).join(' | ') : ''));
  ok(total >= 400, 'حجم البنك ≥ 400 جملة: ' + total);
  const types = Object.keys(A.TY);
  ok(types.length === 7 && types.every((t) => A.TY[t].kinds.every((k) => A.KL[k])), 'أنواع القصص 7 ولكل فصل تسمية مرحلة');
  const src = ['press_arc.js', 'press_bank_a.js'].map((f) => fs.readFileSync(path.join(WEB, 'js', f), 'utf8')).join('\n');
  ok(!/U\.rnd|Math\.random/.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'لا استدعاء U.rnd أو Math.random في ملفات القصص (الحتمية وعدم المساس بعدّاد العشوائية)');
}

// ============ 2) محاكاة طويلة: عدة قصص تمتد عدة مواسم ============
const T0 = Date.now();
// نلتقط كل خبر لحظة نشره (عبر غلاف على Press.arc.link) كي لا يضيع شيء بين لقطات الخلاصة المقصوصة
const RA = (() => { const { G } = load(); const caps = [], l0 = G.Press.arc.link; G.Press.arc.link = (a) => { const r = l0(a); caps.push(a); return r; }; NEWG(G, 5); runSeasons(G, 9, 0); return { G, all: caps, S: G.S }; })();
const S5 = RA.S, pr5 = S5.press, arc5 = pr5.arc, all5 = RA.all;
console.log('(' + ((Date.now() - T0) / 1000).toFixed(0) + 's)');
{
  const A = RA.G.Press.arc, L = A.list(), arcs = L.act.concat(L.dn);
  ok(!(S5.errors || []).some((e) => /arc|press/i.test(JSON.stringify(e))), 'لا أخطاء مسجّلة من الصحافة/القصص في 9 مواسم' + ((S5.errors || []).length ? ' — ' + JSON.stringify(S5.errors.slice(0, 2)) : ''));
  ok(arc5.n >= 12, 'عدد القصص المفتوحة عبر 9 مواسم: ' + arc5.n + ' (≥ 12)');
  const ty = new Set(arcs.map((a) => a.ty));
  ok(ty.size >= 5, 'أنواع قصص مختلفة ظهرت: ' + [...ty].join(',') + ' (≥ 5 من 7)');
  const span = (a) => new Set(a.ch.map((c) => c.s)).size;
  const long = arcs.filter((a) => span(a) >= 3);
  ok(long.length >= 3, 'قصص تمتد ≥ 3 مواسم: ' + long.length + ' — ' + long.slice(0, 4).map((a) => a.ty + ':' + a.t + '(' + span(a) + ')').join(' | '));
  ok(arcs.some((a) => span(a) >= 5), 'وقصة تمتد ≥ 5 مواسم (أطولها ' + Math.max.apply(null, arcs.map(span)) + ')');
  ok(arcs.every((a) => a.ch.length >= 1 || !a.res), 'لا قصة مؤرشفة بلا فصل');
  // سلامة البنية
  ok(arcs.every((a) => a.ch.every((c, i) => i === 0 || c.x >= a.ch[i - 1].x)), 'فصول كل قصة مرتّبة زمنيًا');
  ok(arcs.every((a) => a.ch.length <= (a.ty === 'me' ? 20 : 12)), 'حدّ الفصول: ≤ 12 (و20 لحكايتك): أقصى ' + Math.max.apply(null, arcs.map((a) => a.ch.length)));
  ok(arcs.every((a) => Object.keys(a.sx).every((o) => a.sx[o] >= -3 && a.sx[o] <= 3)), 'مواقف الصحف من القصص ضمن [-3, +3]');
  ok(arcs.every((a) => a.ch.every((c) => typeof c.h === 'string' && c.h.length >= 8 && !/[{}\[\]]|undefined|NaN/.test(c.h + (c.b || '')))), 'كل فصل بعنوان نظيف بلا متغيرات خام');
  ok(arcs.every((a) => a.ch.every((c) => !c.b || c.b.length <= 231)), 'نص الفصل المحفوظ ≤ 230 حرفًا');
  ok(arcs.every((a) => a.ch.every((c) => !c.b || !/…$/.test(c.b) || (c.b.match(/«/g) || []).length === (c.b.match(/»/g) || []).length)), 'القصّ لا يترك علامة اقتباس معلّقة');
  const cnt = {}; L.act.forEach((a) => { cnt[a.ty] = (cnt[a.ty] || 0) + 1; });
  ok(Object.keys(cnt).every((t) => cnt[t] <= A.TY[t].max), 'حدّ القصص الجارية لكل نوع: ' + JSON.stringify(cnt));
  ok(L.dn.length <= 14, 'أرشيف القصص ≤ 14: ' + L.dn.length);
  ok(L.act.filter((a) => a.ty === 'me').length + L.dn.filter((a) => a.ty === 'me').length === 1, 'حكاية واحدة للاعب المستخدم');
  const me = arcs.find((a) => a.ty === 'me');
  ok(me && me.ch.some((c) => c.k === 'me0') && me.ch.some((c) => c.k === 'me1' || c.k === 'meS'), 'حكايتك: فصل الوصول وفصول الحصاد (' + (me ? me.ch.map((c) => c.k).join(',') : '-') + ')');
  const f = {}; arcs.forEach((a) => a.ch.forEach((c) => { f[c.k] = (f[c.k] || 0) + 1; }));
  ok(Object.keys(f).length >= 12, 'تنوّع الفصول التي ظهرت: ' + Object.keys(f).length + ' نوعًا (≥ 12)');
  const aj = JSON.stringify(arc5).length;
  ok(aj < 80000, 'حجم حالة القصص ' + aj + ' حرفًا (< 80000)');
  ok(JSON.stringify(pr5).length < 260000, 'حجم حالة الصحافة كلها ' + JSON.stringify(pr5).length + ' (< 260000)');
  // ربط الأخبار
  const byId = new Map(all5.map((a) => [a.id, a]));
  const rl = all5.filter((a) => a.rl);
  ok(rl.length > 500 && rl.every((a) => a.rl < a.id), 'أخبار مرتبطة بسابقها: ' + rl.length + ' وكلها تشير إلى خبر أقدم');
  ok(rl.every((a) => byId.has(a.rl)), 'كل رابط «سبق» يشير إلى خبر موجود فعلًا');
  const sameSubj = rl.filter((a) => { const p = byId.get(a.rl); return p && ((a.pid && p.pid === a.pid) || (a.cd && p.cd === a.cd) || (a.pid && p.cd === undefined && p.pid === a.pid)); });
  ok(sameSubj.length / rl.length > 0.98, 'الرابط يجمع خبرين عن الموضوع نفسه (لاعب/نادٍ): ' + Math.round(sameSubj.length / rl.length * 100) + '%');
  const subj = all5.filter((a) => a.pid || a.cd);
  const linkedShare = subj.filter((a) => a.rl || a.ar).length / subj.length;
  ok(linkedShare >= 0.7, 'حصة الأخبار ذات الموضوع المرتبطة بسابق/قصة: ' + Math.round(linkedShare * 100) + '% (≥ 70%)');
  const withAr = all5.filter((a) => a.ar);
  ok(withAr.length > 100 && withAr.every((a) => a.ar >= 1 && a.ar <= arc5.n), 'أخبار مرتبطة بقصة كبرى: ' + withAr.length + ' ومعرّفاتها ضمن المفتوحة');
  const alive = withAr.filter((a) => A.get(a.ar));
  ok(alive.length / withAr.length > 0.6, 'معظم الأخبار المرتبطة تشير إلى قصة ما زالت في الأرشيف/الجارية: ' + alive.length + '/' + withAr.length);
  const chA = all5.filter((a) => a.ch > 0);
  ok(chA.length >= 30 && chA.every((a) => a.ar && A.TY), 'مقالات الفصول (ch>0) تحمل معرّف القصة: ' + chA.length);
  // سلامة نصوص كل الأخبار
  const junk = all5.filter((a) => /[{}\[\]]|undefined|NaN|null/.test(a.h + ' ' + a.b) || /\s{2,}|\s[،.]/.test(a.h + ' ' + a.b));
  ok(junk.length === 0, 'لا بقايا متغيرات/فراغات في ' + all5.length + ' خبرًا' + (junk.length ? ' — ' + junk.slice(0, 3).map((a) => a.k + ':' + a.h).join(' ## ') : ''));
  ok(all5.every((a) => a.h.length <= 120 && a.b.length <= 620), 'أطوال العناوين ≤ 120 والنصوص ≤ 620 (أقصى ' + Math.max.apply(null, all5.map((a) => a.h.length)) + '/' + Math.max.apply(null, all5.map((a) => a.b.length)) + ')');
  const lal = all5.filter((a) => /(^|[\s«(])لال(?!ت|ك|ه|ع)[ء-ي]/.test(a.h + ' ' + a.b));
  ok(lal.length === 0, 'قاعدة «لـ + ال → لل» («للموصلي» لا «لالموصلي»)' + (lal.length ? ' — ' + lal.slice(0, 2).map((a) => a.h).join(' ## ') : ''));
  // أخبار الفصول تُعرض بتنويع (لا تكرار حرفي للعنوان داخل القصة الواحدة)
  const dupInArc = arcs.filter((a) => new Set(a.ch.map((c) => c.h)).size < a.ch.length);
  ok(dupInArc.length === 0, 'لا عنوان مكرر حرفيًا داخل القصة الواحدة (' + dupInArc.length + ')');
  // فصول الخاتمة تُغلق القصة
  ok(L.dn.every((a) => a.ch.length && (a.res === 'done' || a.res === 'quiet' || a.res)), 'كل قصة مؤرشفة لها نتيجة');
  // مواقف الصحف تتغير بين المواسم (اعتراف/تحوّل) — نبحث عن قصة فيها نبرتان مختلفتان
  const mixed = arcs.filter((a) => a.sx && Object.values(a.sx).some((v) => v > 0) && Object.values(a.sx).some((v) => v < 0));
  ok(mixed.length >= 2, 'الصحف تختلف في موقفها من القصة نفسها: ' + mixed.length + ' قصة بمواقف متباينة');
  const tails = all5.filter((a) => a.ch > 0 && /سبق|كنا|كتبنا|وصفناه|قلنا|ذكّرنا|الفصل السابق|عدنا|تراجعنا|اعتراف|نعترف|نصحّح|أخطأنا|أصبنا/.test(a.b));
  ok(tails.length >= 8, 'ذيول التذكير/الاعتراف/التحوّل تظهر في فصول لاحقة: ' + tails.length);
}

// ============ 3) الحتمية + «القصص لا تؤثّر على المحاكاة» ============
const sig = (G) => JSON.stringify({ u: (({ ovr, st, club, form }) => ({ ovr, st, club, form }))(G.S.players[G.S.user]), log: G.S.matchLog.map((m) => [m.fixId, m.score, m.g, m.as, m.rating]), tab: Object.keys(G.S.league ? G.S.league.table : {}).map((k) => G.S.league.table[k].pts).join(','), top: G.World.scorers(G.World.viewLg(), 5).map((p) => p.id + ':' + p.st.lg[1]), money: G.S.money, rnd: G.U.rnd(1000) });
const run1 = (stub, seasons) => {
  const { G } = load(); NEWG(G, 21);
  if (stub) { ['link', 'weekly', 'seasonEnd', 'onBD', 'onUserMove', 'onRetire'].forEach((f) => { G.Press.arc[f] = () => 0; }); }
  runSeasons(G, seasons, 0);
  return { sig: sig(G), arc: JSON.stringify(G.S.press.arc), feed: G.S.press.feed.map((a) => a.h + '|' + a.b + '|' + a.o + a.t + (a.rl || '') + (a.ar || '') + (a.ch || '')) };
};
{
  const R1 = run1(false, 3), R2 = run1(false, 3), R3 = run1(true, 3);
  ok(R1.arc.length > 2000 && R1.arc === R2.arc && JSON.stringify(R1.feed) === JSON.stringify(R2.feed), 'الحتمية: نفس البذرة ⇒ نفس القصص والأخبار والروابط حرفيًا (' + R1.arc.length + ' حرفًا)');
  ok(R1.sig === R3.sig, 'القصص لا تغيّر المحاكاة: اللاعب والمباريات والدوري والهدّافون والمال وعدّاد العشوائية متطابقة مع/بدون محرك القصص');
  if (R1.sig !== R3.sig) { console.log(R1.sig.slice(0, 300)); console.log(R3.sig.slice(0, 300)); }
  ok(R3.arc.indexOf('"act":[]') >= 0 || JSON.parse(R3.arc).act.length === 0, 'مع تعطيل المحرك لا تُنشأ قصص (المقارنة سليمة)');
}

// ============ 4) ترحيل الحفظ القديم (بلا حقل arc) ============
{
  const { G } = load(); NEWG(G, 9);
  const FN = ['link', 'weekly', 'seasonEnd', 'onBD', 'onUserMove', 'onRetire'], orig = {};
  FN.forEach((f) => { orig[f] = G.Press.arc[f]; G.Press.arc[f] = () => 0; });
  runSeasons(G, 2, 0); // موسمان بلا محرك القصص = حفظ من Build 40 (لا arc ولا a.rl)
  delete G.S.press.arc; G.S.press.feed.forEach((a) => { delete a.rl; delete a.ar; delete a.ch; });
  const A0 = JSON.stringify(G.S.press.feed.map((a) => [a.id, a.h, a.b])), before = G.S.press.id;
  FN.forEach((f) => { G.Press.arc[f] = orig[f]; });
  let threw = null;
  try { G.S.week++; G.Press.weekly(G.S.week - 1); } catch (e) { threw = e; }
  const oldNow = G.S.press.feed.filter((a) => a.id <= before);
  ok(oldNow.length > 20 && oldNow.every((a) => !a.rl && !a.ar && !a.ch) && JSON.stringify(oldNow.map((a) => [a.id, a.h, a.b])) === JSON.stringify(JSON.parse(A0).filter((r) => oldNow.some((a) => a.id === r[0]))), 'الأخبار القديمة بقيت كما هي نصًا وبلا روابط بعد أول تشغيل (' + oldNow.length + ')');
  try { runSeasons(G, 3, 0); } catch (e) { threw = e; }
  ok(!threw, 'حفظ Build 40 بلا حقل arc يكمل 3 مواسم بلا استثناء' + (threw ? ': ' + threw.stack.split('\n').slice(0, 3).join(' | ') : ''));
  const pr = G.S.press;
  ok(pr.arc && Array.isArray(pr.arc.act) && pr.arc.n >= 3, 'حقل arc يُنشأ كسولًا ويبدأ القصص (n=' + (pr.arc ? pr.arc.n : '-') + ')');
  const me = pr.arc.act.concat(pr.arc.dn).find((a) => a.ty === 'me');
  ok(me && me.ch.length >= 1, 'حكاية اللاعب تبدأ بأثر رجعي في الحفظ القديم: ' + (me ? me.ch.map((c) => c.k).join(',') : '-'));
  ok(!(G.S.errors || []).some((e) => /arc/i.test(JSON.stringify(e))), 'لا أخطاء قصص في الحفظ المرحَّل');
  ['feed', 'id', 'seen', 'cnt', 'lr', 'rc', 'thr', 'saga', 'me'].forEach((k) => ok(pr[k] !== undefined, 'الحقل القديم S.press.' + k + ' ما زال موجودًا'));
}

// ============ 5) حالات بتحكّم مباشر: لاعب محذوف، نادٍ يهبط، اعتزال ============
{
  const { G } = load(); NEWG(G, 31); const S = G.S, A = G.Press.arc;
  const people = Object.values(S.players).filter((p) => !p.user && p.club);
  const star = people.sort((a, b) => b.ovr - a.ovr)[0];
  // قصة مخضرم يختفي لاعبها (اعتزال) ⇒ فصل وداع دون استثناء
  star.age = 36;
  const s = G.Press.get().arc;
  s.act.push({ id: ++s.n, ty: 'vet', k: 'vet|' + star.id, pid: star.id, t: 'غروب ' + star.n.split(' ').pop(), s0: S.season, w0: S.week, lw: 0, ch: [], sx: {}, d: { f: {}, kc: {} }, ev: 0 });
  let threw = null; try { delete S.players[star.id]; for (let i = 0; i < 12; i++) { S.week++; G.Press.weekly(S.week - 1); } } catch (e) { threw = e; }
  ok(!threw, 'قصة لاعب محذوف (اعتزل) لا ترمي استثناء' + (threw ? ': ' + threw.message : ''));
  ok(A.list().act.every((a) => a.ty !== 'vet' || !a.pid || S.players[a.pid]), 'لا قصة جارية تشير للاعب غير موجود');
  // الاعتزال الفعلي للمستخدم ⇒ فصل الإرث ويُغلق
  const u = S.players[S.user]; const me = A.list().act.find((a) => a.ty === 'me');
  threw = null; try { for (let i = 0; i < 12; i++) { S.week++; G.Press.weekly(S.week - 1); } G.Press.onRetire(); } catch (e) { threw = e; }
  ok(!threw, 'Press.onRetire لا يرمي استثناء');
  const m2 = A.list().act.concat(A.list().dn).find((a) => a.ty === 'me');
  ok(!m2 || A.list().act.indexOf(m2) < 0 || !m2.d.f.me5, 'بعد الاعتزال تُغلق حكاية اللاعب إن وُجد فصل الإرث' + (m2 ? ' (res=' + m2.res + ')' : ''));
  ok(!(S.errors || []).some((e) => /arc/i.test(JSON.stringify(e))), 'لا أخطاء قصص مسجّلة');
  // get() بمعرّف غريب
  ok(A.get(99999) === null && A.get('abc') === null, 'get(معرّف مجهول) ⇒ null');
}

console.log(fail ? 'FAILED ' + fail : 'ALL PASS'); process.exit(fail ? 1 : 0);
