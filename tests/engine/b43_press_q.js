// اختبار Build 43: منطق أسئلة المؤتمرات الصحفية — كل سؤال له أجوبته الخاصة، ولا يظهر إلا بالحالة التي تناسبه، بلا متغيرات خام، حتمي، ويعمل مع مؤتمرات الحفظ القديم.
// الاستخدام: node tests/engine/b43_press_q.js   (نحو دقيقة: مواسم محاكاة قصيرة في آخره)
const { load } = require('./loader');
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++; };
const { G } = load();
G.Season.newGame({ name: 'حسام', nat: 'IQ', age: 20, pos: 'ST', h: 178, w: 72, foot: 'R', look: { skin: 2, hair: 0, style: 0, beard: 0, band: 0 }, num: 9, clubId: 'ath', seed: 12, diff: 'normal' });
const M = G.Media, Q = G.MediaQ, S = G.S, opp = Object.keys(S.clubs).find((c) => S.clubs[c].lg && c !== S.players[S.user].club);
const KINDS = Object.keys(M.KINDS);

// 1) البنية: كل نوع له أطر، لكل إطار 3 أجوبة مختلفة غير فارغة، ولكل نوع إطار بلا شرط على الأقل
ok(KINDS.length >= 10 && KINDS.every((k) => Array.isArray(Q[k]) && Q[k].length >= 4), 'كل نوع (%d) له ≥ 4 أطر: %s'.replace('%d', KINDS.length).replace('%s', KINDS.map((k) => Q[k].length).join(',')));
ok(KINDS.every((k) => Q[k].every((f) => f.a.length === 3 && new Set(f.a).size === 3 && f.a.every((t) => t.length >= 8))), 'لكل إطار 3 أجوبة مختلفة غير فارغة');
ok(KINDS.every((k) => Q[k].some((f) => !f.w)), 'لكل نوع إطار عام بلا شرط (حفظ قديم/سياق ناقص)');
ok(KINDS.every((k) => new Set(Q[k].map((f) => f.q)).size >= Q[k].length - 1), 'لا أسئلة مكررة داخل النوع');

// 2) مصفوفة سياقات: لا متغيرات خام، وكل إطار ينتخب ويجد دائمًا سؤالًا وخيارات
const ctxs = [];
for (const res of ['w', 'd', 'l']) for (const comp of ['LL', 'UCL', 'UEL', 'NT']) for (const g of [0, 1, 3, 4]) for (const r of [5.2, 6.8, 8.6]) {
  const sc = res === 'w' ? '2-1' : res === 'l' ? '0-2' : '1-1';
  ctxs.push({ opp, oppName: 'Girona', g, as: g ? 1 : 0, r, sc, res, stage: comp === 'LL' ? null : 'qf', comp, n: g ? 4 : 0, ms: g ? 'هدفك رقم 10 في مسيرتك' : '' });
}
let bad = [], cnt = 0, texts = new Map();
KINDS.forEach((k) => ctxs.forEach((ctx) => { for (let v = 0; v < 12; v++) {
  const pr = { id: 1, w: 1, s: S.season, kind: k, fixId: 'x', v, o: v, ctx }; const q = M.question(pr), ops = M.options(pr); cnt++;
  if (/[{}]/.test(q) || q.length < 10 || /\s{2,}/.test(q) || /\(\s*\)/.test(q)) bad.push(k + ':' + q);
  if (ops.length !== 3 || ops.some((o) => /[{}]/.test(o.ar) || o.ar.length < 8 || !o.ok || o.risk < 0)) bad.push(k + ':opts:' + v);
  texts.set(k + '|' + q, ops.map((o) => o.ar).join('|'));
} }));
ok(!bad.length, 'لا متغيرات خام/أسئلة معطوبة في %d توليفة: %s'.replace('%d', cnt).replace('%s', bad.slice(0, 3).join(' ; ')));
// الجواب يخصّ السؤال: نفس السؤال دائمًا بنفس الأجوبة (الإطار نفسه)
{ const per = new Map(); let mix = 0;
  texts.forEach((a, key) => { const q = key; if (per.has(q) && per.get(q) !== a) mix++; per.set(q, a); });
  ok(mix === 0, 'كل سؤال يقترن بأجوبته الخاصة دائمًا (لا خلط أجوبة بين الأطر)'); }

// 3) المنطق بحسب الحالة
const qsFor = (kind, ctx) => { const set = new Set(); for (let v = 0; v < 60; v++) set.add(M.question({ id: 1, w: 1, s: S.season, kind, fixId: 'x', v, o: v, ctx })); return [...set]; };
const base = (o) => Object.assign({ opp, oppName: 'Girona', g: 1, as: 0, r: 7, sc: '1-1', res: 'd', stage: 'qf', comp: 'UCL', n: 0, ms: '' }, o);
let viol = [];
KINDS.forEach((k) => {
  qsFor(k, base({ res: 'w', sc: '2-0' })).forEach((q) => { if (/خسرتم|خسارة/.test(q) && k !== 'red') viol.push('فوز+خسارة ' + k + ': ' + q); if (/تعادلتم/.test(q)) viol.push('فوز+تعادل ' + q); });
  qsFor(k, base({ res: 'l', sc: '0-2' })).forEach((q) => { if (/فزتم|فوز /.test(q)) viol.push('خسارة+فوز ' + k + ': ' + q); if (/تعادلتم/.test(q)) viol.push('خسارة+تعادل ' + q); });
  qsFor(k, base({ res: 'd', sc: '1-1' })).forEach((q) => { if (/فزتم|خسرتم|خسارة/.test(q) && k !== 'red') viol.push('تعادل+فوز/خسارة ' + k + ': ' + q); });
});
ok(!viol.length, 'لا يظهر سؤال يناقض نتيجة المباراة: %s'.replace('%s', viol.slice(0, 3).join(' ; ')));
{ const nt = qsFor('big', base({ comp: 'NT', stage: 'qf' })).join('|'), uel = qsFor('big', base({ comp: 'UEL' })).join('|'), ucl = qsFor('big', base({ comp: 'UCL' })).join('|');
  ok(!/دوري الأبطال|الدوري الأوروبي/.test(nt) && /البطولة|المنتخب/.test(nt), 'مباراة منتخب: لا ذكر لدوري الأبطال ولا لنادٍ');
  ok(!/دوري الأبطال/.test(uel) && /الدوري الأوروبي/.test(uel), 'الدوري الأوروبي: لا ذكر لدوري الأبطال');
  ok(/دوري الأبطال/.test(ucl) && !/الدوري الأوروبي/.test(ucl), 'دوري الأبطال: يُذكر اسمه الصحيح'); }
ok(qsFor('big', base({ comp: 'UCL', stage: 'sf' })).every((q) => /نصف النهائي|الأنظار على/.test(q)), 'سؤال المرحلة يذكر المرحلة الفعلية (نصف النهائي)');
ok(qsFor('hat', base({ g: 3, res: 'w' })).some((q) => /وفوز/.test(q)) && !qsFor('hat', base({ g: 3, res: 'l' })).some((q) => /وفوز/.test(q)), 'هاتريك: صياغة الفوز لا تظهر مع الخسارة');
ok(qsFor('hat', base({ g: 3 })).every((q) => !/\{g\}|4 أهداف في مباراة/.test(q)) && qsFor('hat', base({ g: 4 })).some((q) => /4 أهداف/.test(q)), 'هاتريك: إطار الأربعة أهداف لا يظهر إلا بأربعة');
ok(qsFor('star', base({ g: 0, as: 0, res: 'w' })).every((q) => !/ساهمتَ مباشرةً/.test(q)) && qsFor('star', base({ g: 0, as: 1 })).some((q) => /ساهمتَ مباشرةً/.test(q)), 'نجم المباراة: «ساهمتَ مباشرةً» فقط مع هدف/صناعة');
ok(qsFor('mile', base({ ms: 'هدفك الأول في مسيرتك' })).some((q) => q.includes('هدفك الأول في مسيرتك')) && qsFor('mile', base({ ms: '' })).every((q) => !/\{ms\}|وصلتَ إلى محطة جديدة: /.test(q)), 'المحطة تُذكر بنصّها الفعلي ولا يظهر إطار المحطة بدونها');
ok(qsFor('run', base({ n: 5 })).some((q) => /5 مباريات متتالية/.test(q)) && qsFor('run', base({ n: 0 })).every((q) => !/متتالية/.test(q)), 'السلسلة تُذكر بعددها الفعلي');
ok(qsFor('flop', base({ res: 'l' })).some((q) => /خسرتم/.test(q)) && qsFor('flop', base({ res: 'w' })).every((q) => !/خسرتم/.test(q)), 'أداء ضعيف: سؤال الخسارة لا يظهر مع الفوز');
ok(qsFor('big', base({ r: 8 })).some((q) => /أداؤك الشخصي/.test(q)), 'سؤال الأداء الشخصي موجود');
{ const persona = (r) => { const a = new Set(); for (let v = 0; v < 40; v++) { const pr = { id: 1, w: 1, s: S.season, kind: 'big', fixId: 'x', v, o: v, ctx: base({ r }) }; if (/أداؤك الشخصي/.test(M.question(pr))) M.options(pr).forEach((o) => a.add(o.ar)); } return [...a].join('|'); };
  ok(!/لم أقدّم أفضل ما عندي/.test(persona(8)) && /لم أقدّم أفضل ما عندي/.test(persona(5.5)), 'جواب «لم أقدّم أفضل ما عندي» لا يقترن بتقييم مرتفع ويظهر بالمنخفض'); }

// 4) كل إطار قابل للبلوغ (يوجد سياق وv يختاره)
{ let unreached = [];
  KINDS.forEach((k) => Q[k].forEach((f) => { let hit = false;
    for (const ctx of ctxs) { for (let v = 0; v < 12 && !hit; v++) { const pr = { id: 1, w: 1, s: S.season, kind: k, fixId: 'x', v, o: v, ctx }; if (M.options(pr)[0].ar.length && M.question(pr) === M.question(Object.assign({}, pr)) && M.options(pr).map((o) => o.ar).join('|') === f.a.map((t) => t.replace(/\{club\}/g, G.S.clubs[S.players[S.user].club].name).replace(/\{tour\}/g, ctx.comp === 'UEL' ? 'الدوري الأوروبي' : ctx.comp === 'NT' ? 'البطولة' : 'دوري الأبطال')).join('|')) hit = true; } if (hit) break; }
    if (!hit) unreached.push(k + ': ' + f.q); }));
  ok(!unreached.length, 'كل الإطارات قابلة للظهور: %s'.replace('%s', unreached.slice(0, 3).join(' ; '))); }

// 5) حتمية + مؤتمر قديم بلا res/n/ms
{ const pr = { id: 1, w: 1, s: S.season, kind: 'big', fixId: 'x', v: 7, o: 3, ctx: base({}) };
  ok(M.question(pr) === M.question(pr) && JSON.stringify(M.options(pr)) === JSON.stringify(M.options(pr)), 'حتمي: نفس المؤتمر نفس السؤال والخيارات');
  const old = { id: 1, w: 1, s: S.season, kind: 'mile', fixId: 't', v: 1, o: 2, ctx: { opp: null, oppName: 'Girona', g: 1, as: 0, r: 8, sc: '2-0', comp: 'LL' } };
  ok(!/[{}]/.test(M.question(old)) && M.options(old).length === 3, 'مؤتمر من حفظ قديم (بلا res/ms/n) يعمل');
  const old2 = { id: 1, w: 1, s: S.season, kind: 'hat', fixId: 't', v: 2, o: 2, ctx: { opp, oppName: 'Girona', g: 3, as: 0, r: 9, sc: '1-4', comp: 'LL' } };
  const qs = new Set(); for (let v = 0; v < 40; v++) qs.add(M.question(Object.assign({}, old2, { v })));
  ok([...qs].every((q) => !/وفوز/.test(q)), 'الحفظ القديم: النتيجة تُستنتج من «sc» (خسارة 1-4 لا تُسمّى فوزًا)'); }

// 6) مؤتمرات حقيقية من محاكاة: السياق يسجّل النتيجة والسلسلة والمحطة، والسؤال متّسق مع المباراة
{
  G.Season.newGame({ name: 'حسام', nat: 'IQ', age: 20, pos: 'ST', h: 178, w: 72, foot: 'R', look: { skin: 2, hair: 0, style: 0, beard: 0, band: 0 }, num: 9, clubId: 'ath', seed: 7, diff: 'normal' });
  const seen = []; let wrong = [];
  for (let s = 0; s < 3; s++) {
    G.S.tour = 9;
    for (let i = 0; i < 90; i++) {
      const u = G.S.players[G.S.user]; Object.keys(u.a).forEach((k) => { u.a[k] = Math.max(u.a[k], 84); }); G.Players.refresh(u); G.Coach.decide();
      G.Sim.run({ mode: 'event', autoDP: true, rules: {} });
      const pr = G.S.media && G.S.media.press;
      if (pr && !seen.includes(pr.id + '|' + pr.s)) {
        seen.push(pr.id + '|' + pr.s); const c = pr.ctx, q = G.Media.question(pr), m = /^(\d+)-(\d+)$/.exec(c.sc);
        const res = +m[1] > +m[2] ? 'w' : +m[1] < +m[2] ? 'l' : 'd';
        if (c.res !== res) wrong.push('res ' + c.sc + ' ' + c.res);
        if (/[{}]/.test(q)) wrong.push('raw ' + q);
        if (res === 'l' && /فزتم/.test(q)) wrong.push('فوز في خسارة: ' + q);
        if (res === 'w' && /خسرتم|تعادلتم/.test(q)) wrong.push('خسارة في فوز: ' + q);
        if (pr.kind === 'mile' && !c.ms) wrong.push('mile بلا ms');
        if (pr.kind === 'run' && !(c.n >= 3)) wrong.push('run بلا n');
        if (pr.kind === 'big' && c.comp === 'NT' && /دوري الأبطال/.test(q)) wrong.push('NT: ' + q);
      }
      if (G.S.media && G.S.media.press) { try { G.Media.skip(); } catch (e) {} }
      if (G.S.offers && G.S.offers.length) G.S.offers.slice().forEach((o) => G.Transfers.rejectOffer(o.id));
      if (G.S.phase === 'end') break;
    }
    if (G.S.intl && !G.S.intl.done) G.Intl.autoFinish();
    G.Season.rollover(); if (G.S.phase === 'summer') { G.S.preLeft = 0; G.Season.startSeason(); }
  }
  ok(seen.length >= 15, 'مؤتمرات حقيقية من 3 مواسم: %d'.replace('%d', seen.length));
  ok(!wrong.length, 'كل مؤتمر حقيقي متّسق مع مباراته: %s'.replace('%s', wrong.slice(0, 3).join(' ; ')));
}
console.log(fail ? '\nFAILED: ' + fail : '\nALL PASSED'); process.exit(fail ? 1 : 0);
