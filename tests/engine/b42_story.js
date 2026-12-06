// اختبار محرك Build 42 «الحكاية»: حكاية حياة متفرعة بـ14 مفترقًا و10 نهايات.
// الاستخدام: node tests/engine/b42_story.js   (يستغرق عدة دقائق: ثلاث مسيرات كاملة؛ شغّله في الخلفية محليًا)
const fs = require('fs'), path = require('path');
const { load } = require('./loader');
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++; };
const ROOT = process.env.FC_ROOT || path.resolve(__dirname, '..', '..');
const WEB = fs.existsSync(path.join(ROOT, 'index.html')) ? ROOT : path.join(ROOT, 'www');
const rd = (f) => fs.readFileSync(path.join(WEB, f), 'utf8');
const NEWG = (G, seed, o) => { G.Season.newGame(Object.assign({ name: 'حسام الموصلي', nat: 'IQ', age: 20, pos: 'ST', h: 178, w: 72, foot: 'R', look: { skin: 2, hair: 0, style: 0, beard: 0, band: 0 }, num: 9, clubId: 'ath', seed, diff: 'normal' }, o || {})); G.S.preLeft = 0; G.Season.startSeason(); };

// مسيرة: كل موسم يُحاكى بالحدث؛ المفترقات تُجاب بسياسة policy(node) ⇒ معرّف خيار أو null (تجاهل)
function career(G, nSeasons, policy, opt) {
  opt = opt || {}; const stops = [], viol = [], answers = [];
  const L = G.Story.FX_LIM;
  for (let s = 0; s < nSeasons; s++) {
    G.S.tour = 9;
    for (let i = 0; i < 90; i++) {
      if (opt.boost) { const u = G.S.players[G.S.user]; Object.keys(u.a).forEach((k) => { u.a[k] = Math.max(u.a[k], opt.boost); }); G.Players.refresh(u); G.Coach.decide(); }
      const r = G.Sim.run({ mode: 'event', autoDP: true });
      if (r.run && r.run.stop && r.run.stop.reason === 'story') stops.push({ s: G.S.season, w: G.S.week, id: G.S.story.pend.id });
      if (G.S.offers && G.S.offers.length) G.S.offers.slice().forEach((o) => G.Transfers.rejectOffer(o.id));
      if (G.S.media && G.S.media.press) { try { G.Media.skip(); } catch (e) {} }
      const sp = G.S.story && G.S.story.pend;
      if (sp && !G.Story.node(sp.id).final) {
        const act = policy(G.Story.node(sp.id));
        if (act) {
          const S = G.S, u = S.players[S.user], m = G.Media.get(), b0 = { pop: m.pop, mood: m.mood, trust: u.trust, bal: G.Money.st().bal }, rng0 = JSON.stringify(S.rng);
          const res = G.Story.answer(act);
          const m2 = G.Media.get(), b1 = { pop: m2.pop, mood: m2.mood, trust: u.trust, bal: G.Money.st().bal };
          if (!res.ok) viol.push('answer فشل ' + sp.id + '/' + act);
          if (JSON.stringify(S.rng) !== rng0) viol.push('answer غيّر حالة العشوائية ' + sp.id + '/' + act);
          const w = (u.ct && u.ct.w) || 0;
          if (Math.abs(b1.pop - b0.pop) > L.pop + 0.011) viol.push('pop ' + sp.id + '/' + act);
          if (Math.abs(b1.mood - b0.mood) > L.mood + 0.011) viol.push('mood ' + sp.id + '/' + act);
          if (Math.abs(b1.trust - b0.trust) > L.trust + 0.11) viol.push('trust ' + sp.id + '/' + act);
          if (Math.abs(b1.bal - b0.bal) > L.cash * w + 1) viol.push('cash ' + sp.id + '/' + act);
          answers.push(sp.id + ':' + act);
        }
      }
      if (G.S.phase === 'end') break;
    }
    if (G.S.intl && !G.S.intl.done) G.Intl.autoFinish();
    G.Season.rollover(); if (G.S.userExpired && G.Transfers.emergencyContract) G.Transfers.emergencyContract();
    if (G.S.phase === 'summer' && !(opt.stopSummer && s === nSeasons - 1)) { G.S.preLeft = 0; G.Season.startSeason(); }
  }
  return { stops, viol, answers };
}

// ============ 1) فحص ساكن: سلامة المحتوى والبيانات ============
{
  const { G } = load(); const D = G.StoryData, St = G.Story;
  ok(!!St && !!D && D.NODES.length === 14, 'المحتوى: 14 مفترقًا (' + (D && D.NODES.length) + ')');
  ok(D.ENDINGS.length === 10 && new Set(D.ENDINGS.map((e) => e.id)).size === 10, 'المحتوى: 10 نهايات مختلفة');
  const ids = D.NODES.map((n) => n.id);
  ok(new Set(ids).size === ids.length, 'معرّفات المفترقات فريدة');
  ok(D.NODES.filter((n) => n.final).length === 1 && D.NODES[D.NODES.length - 1].final, 'مفترق نهائي واحد وهو الأخير');
  const TOK = new Set('fn sur friend mentor love rival agent club'.split(' '));
  const artKeys = new Set([...rd('js/ui_art.js').matchAll(/\b(\w+): \['/g)].map((m) => m[1]));
  const produced = {}; // علم ← قيم يمكن أن تُسجَّل
  const addF = (f) => Object.keys(f || {}).forEach((k) => { (produced[k] = produced[k] || new Set()).add(f[k]); });
  const bad = []; let maxT = 0, maxO = 0, maxOut = 0, nTxt = 0, nOpt = 0;
  const tokOk = (t, where) => { [...String(t).matchAll(/\{(\w+)\}/g)].forEach((m) => { if (!TOK.has(m[1])) bad.push(where + ' رمز مجهول {' + m[1] + '}'); }); if (/\{|\}/.test(String(t).replace(/\{\w+\}/g, ''))) bad.push(where + ' قوس شارد'); if (/\s{2,}/.test(t)) bad.push(where + ' فراغ مزدوج'); };
  D.NODES.forEach((n) => {
    if (!artKeys.has(n.art)) bad.push(n.id + ' art=' + n.art + ' ليس في UI.art');
    if (!n.ttl || !n.ic) bad.push(n.id + ' بلا عنوان/أيقونة');
    if (!n.v || !n.v.length || n.v[n.v.length - 1].c) bad.push(n.id + ' آخر متغيّر يجب أن يكون الافتراضي بلا شرط');
    n.v.forEach((v, i) => { tokOk(v.t, n.id + '.v' + i); maxT = Math.max(maxT, v.t.length); nTxt++; });
    const oids = n.o.map((o) => o.id);
    if (new Set(oids).size !== oids.length) bad.push(n.id + ' معرّفات خيارات مكرّرة');
    if (n.o.length < 3) bad.push(n.id + ' أقل من 3 خيارات');
    n.o.forEach((o) => {
      tokOk(o.t, n.id + '.' + o.id); tokOk(o.out, n.id + '.' + o.id + '.out'); nOpt++;
      maxO = Math.max(maxO, o.t.length); maxOut = Math.max(maxOut, o.out.length);
      addF(o.f);
      const tl = Object.keys(o.tilt || {}); if (tl.some((k) => St.TILT.indexOf(k) < 0)) bad.push(n.id + '.' + o.id + ' ميل مجهول');
      if (tl.some((k) => Math.abs(o.tilt[k]) > 3)) bad.push(n.id + '.' + o.id + ' ميل أكبر من 3');
      Object.keys(o.fx || {}).forEach((k) => { if (!(k in St.FX_LIM)) bad.push(n.id + '.' + o.id + ' fx مجهول ' + k); else if (Math.abs(o.fx[k]) > St.FX_LIM[k]) bad.push(n.id + '.' + o.id + ' fx.' + k + ' يتجاوز الحد'); });
    });
    if (!n.final) { if (!n.dr || !n.dr.out) bad.push(n.id + ' بلا ردّ انجراف'); else { tokOk(n.dr.out, n.id + '.dr'); addF(n.dr.f); } }
  });
  D.INTERLUDES.forEach((x) => { tokOk(x.t, x.id); if (x.t.length > 200) bad.push(x.id + ' طويل'); });
  D.ENDINGS.forEach((e) => { tokOk(e.body, e.id); if (!artKeys.has(e.art)) bad.push(e.id + ' art=' + e.art); if (!e.hint || !e.ic) bad.push(e.id + ' بلا تلميح/أيقونة'); });
  // كل شرط علم (في المتغيّرات واللحظات) يجب أن تكون قيمته قابلة للتسجيل
  const condChecks = [];
  D.NODES.forEach((n) => n.v.forEach((v) => { if (v.c) condChecks.push([n.id, v.c]); }));
  D.INTERLUDES.forEach((x) => { if (x.c) condChecks.push([x.id, x.c]); });
  condChecks.forEach(([where, c]) => c.slice(1).forEach((val) => { if (val !== null && !(produced[c[0]] && produced[c[0]].has(val))) bad.push(where + ' شرط ' + c[0] + '=' + val + ' لا يُسجَّل أبدًا'); }));
  // كل علم يرد في أسطر الخاتمة له مصدر
  ['vow', 'friend', 'love', 'mentor', 'riv'].forEach((k) => Object.keys(k === 'riv' ? D.EPI.rival : D.EPI[k] || {}).forEach((v) => { if (v !== 'none' && !(produced[k] && produced[k].has(v))) bad.push('خاتمة ' + k + '=' + v + ' بلا مصدر'); }));
  ok(bad.length === 0, 'سلامة البيانات (رموز/فن/ميول/حدود/شروط/تغطية الأعلام)' + (bad.length ? ': ' + bad.slice(0, 8).join(' | ') : ''));
  ok(maxT <= 360 && maxO <= 100 && maxOut <= 260, 'أطوال النصوص مناسبة للشاشة: مشهد ≤' + maxT + '، خيار ≤' + maxO + '، ردّ ≤' + maxOut);
  console.log('INFO نصوص مشاهد ' + nTxt + '، خيارات ' + nOpt + '، لحظات حياة ' + D.INTERLUDES.length);
  // ممنوع العشوائية في ملفات الحكاية
  const src = (rd('js/story.js') + rd('js/story_data.js')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  ok(!/U\.rnd|Math\.random|U\.pick|U\.int\(|U\.shuffle/.test(src), 'لا U.rnd ولا Math.random في story.js/story_data.js');
  // الأسماء بلا تكرار داخل القوائم
  ['friend', 'mentor', 'love'].forEach((k) => ok(new Set(D.NAMES[k]).size === D.NAMES[k].length, 'أسماء ' + k + ' فريدة'));
  // لحظات الحياة: كل شخصية فيها مادة كافية
  const perK = {}; D.INTERLUDES.forEach((x) => { perK[x.k] = (perK[x.k] || 0) + 1; });
  ok(['dad', 'friend', 'love', 'mentor', 'rival'].every((k) => perK[k] >= 6), 'لحظات الحياة لكل شخصية ≥ 6: ' + JSON.stringify(perK));
  // لا تكرار لنص بين اللحظات
  ok(new Set(D.INTERLUDES.map((x) => x.t)).size === D.INTERLUDES.length && new Set(D.INTERLUDES.map((x) => x.id)).size === D.INTERLUDES.length, 'نصوص ومعرّفات لحظات الحياة فريدة');
}

// ============ 2) إمكانية بلوغ كل نهاية: تعداد كل المسارات (مدمجة الحالات) ============
{
  const { G } = load(); const D = G.StoryData, St = G.Story;
  // حالة مدمجة: ميل r,a,i + biz + mentor (هذه وحدها ما تقرؤه endingFor إضافةً إلى fin)
  function enumerate(skip) {
    let cur = new Map(); const key = (s) => [s.r, s.a, s.i, s.biz || '', s.mentor || ''].join('|');
    const s0 = { r: 0, a: 0, i: 0, biz: null, mentor: null }; cur.set(key(s0), { s: s0, path: [] });
    D.NODES.filter((n) => !n.final && skip.indexOf(n.id) < 0).forEach((n) => {
      const nxt = new Map();
      const choices = n.o.map((o) => ({ id: o.id, tilt: o.tilt || {}, f: o.f || {} })).concat([{ id: '~', tilt: {}, f: n.dr.f || {} }]);
      cur.forEach((v) => choices.forEach((c) => {
        const s = { r: v.s.r + (c.tilt.r || 0), a: v.s.a + (c.tilt.a || 0), i: v.s.i + (c.tilt.i || 0), biz: c.f.biz !== undefined ? c.f.biz : v.s.biz, mentor: c.f.mentor !== undefined ? c.f.mentor : v.s.mentor };
        const k = key(s); if (!nxt.has(k)) nxt.set(k, { s, path: v.path.concat(n.id + ':' + c.id) });
      }));
      cur = nxt;
    });
    const hit = {}; const fin = D.NODES[D.NODES.length - 1];
    cur.forEach((v) => fin.o.forEach((o) => {
      const t = { r: v.s.r + (o.tilt.r || 0), a: v.s.a + (o.tilt.a || 0), i: v.s.i + (o.tilt.i || 0), m: 0 };
      const f = { fin: o.f.fin, biz: v.s.biz, mentor: v.s.mentor };
      for (let lv = 0; lv <= 4; lv++) for (const clubs of [1, 4]) { const id = St.endingFor(t, f, lv, clubs); if (!hit[id]) hit[id] = { lv, clubs, path: v.path.concat('n14:' + o.id) }; }
    }));
    return { hit, states: cur.size };
  }
  const full = enumerate([]);
  const ids = D.ENDINGS.map((e) => e.id);
  ok(ids.every((id) => full.hit[id]), 'كل النهايات العشر قابلة للبلوغ بمسار كامل (' + Object.keys(full.hit).length + '/10 من ' + full.states + ' حالة)');
  ok(Object.keys(full.hit).every((id) => ids.indexOf(id) >= 0), 'endingFor لا تُرجع معرّفًا غير معرّف');
  ids.forEach((id) => { const h = full.hit[id]; if (h) console.log('INFO ' + id + ' ← إرث ' + h.lv + '، أندية ' + h.clubs + '، ' + h.path.length + ' قرارًا'); });
  // مسيرة قديمة تبدأ متأخرة (المفترقات 1–3 فاتت) وقصيرة (بلا 12 و13): كل نهاية ما زالت ممكنة؟
  const late = enumerate(['n1', 'n2', 'n3']);
  const lateMissing = ids.filter((id) => !late.hit[id]);
  ok(lateMissing.length === 0, 'بدء متأخر (بلا مفترقات الجذور الثلاثة): كل النهايات ممكنة' + (lateMissing.length ? ' — ينقص: ' + lateMissing.join(',') : ''));
  const short = enumerate(['n1', 'n2', 'n3', 'n12', 'n13']);
  const shortMissing = ids.filter((id) => !short.hit[id]);
  console.log('INFO مسيرة متأخرة وقصيرة (بلا 1–3 و12–13): ينقصها ' + (shortMissing.join(',') || 'لا شيء'));
  ok(Object.keys(short.hit).length >= 8, 'حتى المسيرة المتأخرة القصيرة تبلغ ' + Object.keys(short.hit).length + ' نهايات على الأقل');
  // الدالة صافية: نفس المدخلات ⇒ نفس المخرجات؛ وحالات حدّية
  ok(St.endingFor({ r: 5, a: 0, i: 5, m: 0 }, { fin: 'rest' }, 4, 1) === 'legend_humble', 'أسطورة + جذور + مبدأ ⇒ أسطورة بقلب الحارة');
  ok(St.endingFor({ r: 0, a: 6, i: 0, m: 0 }, { fin: 'biz' }, 4, 1) === 'legend_alone', 'أسطورة + طموح بلا جذور ⇒ ملك على العرش وحده');
  ok(St.endingFor({ r: 0, a: 3, i: -3, m: 0 }, { fin: 'stay' }, 3, 1) === 'burnout', 'نجم + طموح + مبدأ متآكل ⇒ النجم المحترق');
  ok(St.endingFor({ r: 0, a: 3, i: -3, m: 0 }, { fin: 'stay' }, 0, 1) === 'deferred', 'إرث ضعيف + طموح ⇒ حلم لم يكتمل (لا احتراق)');
  ok(St.endingFor({ r: 2, a: 0, i: 0, m: 3 }, { fin: 'rest' }, 1, 5) === 'nomad' && St.endingFor({ r: 2, a: 0, i: 0, m: 3 }, { fin: 'rest' }, 1, 2) === 'quiet', 'الرحّالة مقابل الحياة الهادئة بعدد الأندية');
  ok(St.legacyLevel(0) === 0 && St.legacyLevel(5.9) === 0 && St.legacyLevel(6) === 1 && St.legacyLevel(15) === 2 && St.legacyLevel(28) === 3 && St.legacyLevel(45) === 4, 'درجات الإرث 0–4 بعتبات 6/15/28/45');
  // أسطر الخاتمة: لا رموز متبقية، والمتصل بالأعلام صحيح
  const { G: G2 } = load(); NEWG(G2, 3); G2.Story.get();
  let leftover = 0, cnt = 0;
  [{ vow: 'home', fin: 'back' }, { vow: 'home', fin: 'biz' }, { vow: 'both', friend: 'staff', love: 'wed', mentor: 'heir', riv: 'feud' }, { vow: 'go', friend: 'lost', love: 'gone', mentor: 'missed', riv: 'cold' }, { friend: 'shop', love: 'casual', mentor: 'honored', riv: 'respect' }, { friend: 'with', love: 'wait' }, {}].forEach((f) => {
    for (let lv = 0; lv <= 4; lv++) St.epilogueLines(f, lv === 2 ? 4 : 0, lv).map(G2.Story.fill).forEach((l) => { cnt++; if (/[{}]/.test(l) || !l) leftover++; });
  });
  ok(leftover === 0 && cnt > 40, 'أسطر الخاتمة مُعبّأة بالأسماء بلا رموز متبقية (' + cnt + ' سطرًا)');
  const kept = St.epilogueLines({ vow: 'home', fin: 'back' }, 0, 1)[0], open = St.epilogueLines({ vow: 'home', fin: 'rest' }, 0, 1)[0];
  ok(kept === D.EPI.dadHome && open === D.EPI.dadHomeOpen, 'وعد البيت: يتحقق مع العودة/الأكاديمية/الجمعية ولا يُدّعى تحقّقه إن لم يحدث');
}

// ============ 3) الأهلية والتوقيت (محرك فقط) ============
{
  const { G } = load(); const St = G.Story; NEWG(G, 11);
  const base = { age: 20, ns: 0, ovr: 60, pop: 10, ti: 0, bd3: 0, inj: 0, drop: 0, wage: true };
  const e = (id, c) => St.eligibility(St.node(id), Object.assign({}, base, c));
  ok(e('n1', {}) === 'ok' && e('n1', { age: 24 }) === 'skip' && e('n1', { ns: 2 }) === 'skip', 'n1 جذور: متاح للشاب الجديد ويفوت بعد 23 سنة أو موسمين');
  ok(e('n2', { wage: false }) === 'wait' && e('n2', {}) === 'ok' && e('n2', { age: 27 }) === 'skip', 'n2 أول راتب: يتطلب عقدًا بأجر');
  ok(e('n3', {}) === 'wait' && e('n3', { ns: 1 }) === 'ok', 'n3 الغريم: بعد موسم مكتمل');
  ok(e('n5', { ns: 2, ovr: 60 }) === 'wait' && e('n5', { ns: 2, ovr: 70 }) === 'ok', 'n5 العرض الذهبي: يتطلب تقييمًا ≥ 68');
  ok(e('n6', { age: 20, ns: 3 }) === 'wait' && e('n6', { age: 22, ns: 3 }) === 'ok', 'n6 رفيقة الدرب: عمر ≥ 21');
  ok(e('n7', { age: 25, ns: 4 }) === 'wait' && e('n7', { age: 25, ns: 4, inj: 4 }) === 'ok' && e('n7', { age: 25, ns: 4, drop: 3 }) === 'ok' && e('n7', { age: 29, ns: 8 }) === 'ok', 'n7 العتمة: إصابة طويلة أو تراجع أو عمر متأخر');
  ok(e('n8', { ns: 4 }) === 'wait' && e('n8', { ns: 4, ti: 1 }) === 'ok' && e('n8', { ns: 4, bd3: 1 }) === 'ok' && e('n8', { ns: 4, ovr: 83 }) === 'ok', 'n8 ليلة المجد: لقب أو منصة الكرة الذهبية أو تقييم ≥ 82');
  ok(e('n9', { age: 26, ns: 5, pop: 30 }) === 'wait' && e('n9', { age: 26, ns: 5, pop: 50 }) === 'ok', 'n9 عرض الإمبراطورية: شعبية ≥ 45');
  ok(e('n11', { age: 26, ns: 5, ovr: 70 }) === 'wait' && e('n11', { age: 26, ns: 5, ovr: 76 }) === 'ok', 'n11 الشارة: تقييم ≥ 74');
  ok(e('n12', { age: 28, ns: 8 }) === 'wait' && e('n12', { age: 30, ns: 8 }) === 'ok' && e('n13', { age: 30, ns: 8 }) === 'ok' && e('n13', { age: 29, ns: 8 }) === 'wait', 'n12/n13 الغروب: عمر ≥ 29/30 ومواسم ≥ 6/7');
  // الخطوات الأولى: الحكاية كسولة، أول مفترق بعد فترة البدء، ولا تغيّر شيئًا قبل إجابتك
  const S = G.S; ok(!S.story, 'S.story لا يوجد قبل أول أسبوع (إنشاء كسول)');
  const before = JSON.stringify([S.players, S.clubs, S.rng, S.media || null]);
  St.get(); ok(JSON.stringify([S.players, S.clubs, S.rng, S.media || null]) === before, 'إنشاء الحكاية لا يمسّ اللاعبين ولا الأندية ولا العشوائية');
  ok(St.weekly() === null, 'لا مفترق في لحظة البدء (فترة START)');
  S.week += St.START; const r = St.weekly();
  ok(r && r.kind === 'node' && r.id === 'n1' && S.story.pend && S.story.pend.id === 'n1', 'أول مفترق «ليلة الوداع» بعد فترة البدء');
  ok(S.inbox.some((m) => m.kind === 'story' && /ليلة الوداع/.test(m.title)), 'رسالة بريد «مفترق في حكايتك» تُضاف عند الفتح');
  // نص المشهد مُعبّأ (لا رموز) ويتبدّل بالأعلام
  const tx = St.text(St.node('n1')); ok(!/[{}]/.test(tx) && tx.indexOf(S.story.cast.friend) >= 0, 'نص المشهد مُعبّأ باسم الصديق: ' + S.story.cast.friend);
  S.story.f.friend = 'with'; const t4a = St.text(St.node('n4')); S.story.f.friend = 'lost'; const t4b = St.text(St.node('n4'));
  ok(t4a !== t4b, 'متغيّرات المشهد تتبدّل بالأعلام (صديق رافقك مقابل صديق منقطع)');
  delete S.story.f.friend;
  // الإجابة: ميل + أعلام + أثر محدود + سجل
  const rng0 = JSON.stringify(S.rng), a = St.answer('vow');
  ok(a.ok && S.story.t.r === 2 && S.story.f.vow === 'home' && !S.story.pend && S.story.done.length === 1 && JSON.stringify(S.rng) === rng0, 'الإجابة تضيف الميل والعلم وتغلق المفترق دون لمس العشوائية');
  ok(St.answer('vow').ok === false, 'لا إجابة بلا مفترق جارٍ');
  // لا مفترق ثانٍ قبل الفاصل GAP
  S.week += 1; const early = St.weekly(); ok(!early || early.kind !== 'node', 'لا مفترق جديد قبل مرور ' + St.GAP + ' أسبوعًا');
  // انجراف: مفترق بلا إجابة ينتهي بعد EXP أسابيع بلا ميل وبعدّ التجاهل
  const st = S.story; st.lw = -999; S.week = Math.min(38, S.week); const n2 = St.weekly();
  ok(n2 && n2.kind === 'node', 'مفترق ثانٍ يُفتح بعد الفاصل: ' + (n2 && n2.id));
  const t0 = JSON.stringify(st.t); S.week += St.EXP; St.weekly();
  ok(!st.pend || st.pend.id !== n2.id, 'مفترق لم يُجَب عنه ينتهي بالانجراف بعد ' + St.EXP + ' أسابيع');
  const dd = st.done[st.done.length - 1];
  ok(dd.id === n2.id && dd.auto === 1 && st.ig === 1 && JSON.stringify(st.t) === t0, 'الانجراف: بلا ميل، ويُسجَّل auto ويُحصى st.ig');
}

// ============ 4) مسيرة بقرارات «أول خيار» ثم الاعتزال والخاتمة ============
let storyA = null;
{
  const { G } = load(); NEWG(G, 21);
  const t0 = Date.now();
  const r = career(G, 13, (n) => n.o[0].id, { boost: 86, stopSummer: true });
  const st = G.S.story, ids = st.done.map((d) => d.id);
  console.log('INFO مسيرة أ: ' + (Date.now() - t0) / 1000 + ' ث، العمر ' + G.S.players[G.S.user].age + '، مفترقات ' + ids.join(',') + '، لحظات حياة ' + st.iv.length + '، إيقافات ' + r.stops.length);
  ok(r.viol.length === 0, 'كل إجابة داخل حدود الأثر على اللعبة وبلا لمس للعشوائية' + (r.viol.length ? ': ' + r.viol.slice(0, 4).join(' | ') : ''));
  ok(ids.length >= 9, 'مسيرة 13 موسمًا تبلغ ' + ids.length + ' مفترقًا على الأقل من 13 (كافية لحكاية ذات معنى)');
  ok(new Set(ids).size === ids.length, 'لا مفترق يتكرّر');
  ok(r.stops.length >= 5 && r.stops.every((x) => x.id), 'المحاكاة تتوقف عند كل مفترق جديد (' + r.stops.length + ' توقفًا)');
  ok(st.iv.length >= 6, 'لحظات الحياة تتخلّل المسيرة (' + st.iv.length + ')');
  ok(new Set(st.iv.map((x) => x.id)).size >= st.iv.length * 0.9, 'لحظات الحياة قليلة التكرار: ' + new Set(st.iv.map((x) => x.id)).size + ' مختلفة من ' + st.iv.length);
  // ترتيب منطقي: لا مفترقان في أقل من GAP أسبوعًا
  let gapOk = true; for (let i = 1; i < st.done.length; i++) { const a = st.done[i - 1], b = st.done[i]; if ((b.s * 39 + b.w) - (a.s * 39 + a.w) < 4) gapOk = false; }
  ok(gapOk, 'فاصل بين المفترقات المتتالية');
  // الاعتزال (غير إجباري) ثم السؤال الأخير
  const S = G.S, u = S.players[S.user];
  ok(u.age >= 30, 'العمر عند الاعتزال ≥ 30: ' + u.age);
  const rr = G.Season.retire(); ok(rr.ok && S.phase === 'retired', 'اعتزال طبيعي');
  ok(st.pend && st.pend.id === 'n14' && !st.end, 'عند الاعتزال يُفتح «السؤال الأخير»');
  ok(S.inbox.some((m) => m.kind === 'story' && /السؤال الأخير/.test(m.title)), 'رسالة «السؤال الأخير»');
  const fin = G.Story.answer('back');
  ok(fin.ok && fin.final && st.end && G.Story.ENDINGS.some((e) => e.id === st.end.id), 'الجواب الأخير يحسم النهاية: ' + (st.end && st.end.id));
  const ep = G.Story.epilogue();
  ok(ep && ep.def.id === st.end.id && ep.lines.length >= 3 && !/[{}]/.test(ep.body + ep.lines.join('')), 'الخاتمة الكاملة: ' + ep.def.ar + ' (' + ep.lines.length + ' أسطر)');
  ok(G.Story.gallery()[st.end.id] && G.Story.gallery()[st.end.id].n === 1, 'معرض النهايات يسجّل النهاية');
  ok(G.Story.answer('back').ok === false && G.Story.weekly() === null, 'بعد النهاية لا مفترقات جديدة');
  ok(S.inbox.some((m) => m.kind === 'story' && /نهاية حكايتك/.test(m.title)), 'رسالة بريد بالنهاية');
  const sv = JSON.stringify(S.story); ok(sv.length < 6000, 'حجم S.story في الحفظ صغير: ' + sv.length + ' بايت');
  // حفظ وتحميل: الحالة تُحفظ كما هي
  G.Save.save(); const back = JSON.parse(JSON.stringify(S)); ok(JSON.stringify(back.story) === sv, 'S.story قابلة للتسلسل بلا فقد');
  storyA = { diary: G.Story.diary().length, end: st.end.id };
  ok(G.Story.diary().length === st.done.length + st.iv.length, 'اليوميات = قرارات + لحظات حياة');
  const prog = G.Story.progress(); ok(prog.total === 14 && prog.act === 5, 'التقدّم: ' + prog.done + '/14، الفصل ' + prog.act);
  ok(G.Story.castInfo().length >= 3, 'قائمة الشخصيات: ' + G.Story.castInfo().map((c) => c.name + '(' + c.st + ')').join('، '));
}

// ============ 5) مسيرة تتجاهل كل المفترقات (انجراف كامل) + الحتمية ============
{
  const run = (seed) => { const { G } = load(); NEWG(G, seed); const r = career(G, 8, () => null, { boost: 80 }); return { G, r, s: JSON.stringify(G.S.story) }; };
  const A = run(31), B = run(31);
  const st = A.G.S.story;
  ok(st.done.length >= 3 && st.done.every((d) => d.auto === 1), 'التجاهل الكامل: كل المفترقات انتهت بالانجراف (' + st.done.length + ') بلا إجابة');
  ok(st.ig === st.done.length && st.t.r === 0 && st.t.a === 0 && st.t.i === 0 && st.t.m === 0, 'الانجراف لا يميل بك إلى أي اتجاه');
  ok(A.s === B.s, 'الحتمية: مسيرتان بالبذرة والسياسة نفسها تنتجان حكاية متطابقة تمامًا');
  const Cc = run(32); ok(Cc.s !== A.s, 'بذرة مختلفة ⇒ أسماء/توقيت مختلف');
  // مسيرة متجاهلة ثم اعتزال إجباري ⇒ نهاية من أسئلة بلا ميل
  const G = A.G, S = G.S; G.Season.retire(true);
  ok(S.story.pend && S.story.pend.id === 'n14', 'اعتزال إجباري يفتح السؤال الأخير');
  G.Story.answer('rest'); ok(!!S.story.end && S.story.end.id, 'نهاية بلا قرارات سابقة: ' + S.story.end.id + ' (إرث ' + S.story.end.lv + ')');
}

// ============ 6) الحفظ القديم: بلا S.story ثم المتقاعد القديم ============
{
  const { G } = load(); NEWG(G, 41); const S = G.S;
  ok(!S.story && G.Story.pending() === null && G.Story.unseen() === 0, 'حفظ قديم بلا حكاية: pending/unseen آمنة بلا إنشاء حالة');
  ok(!S.story, 'استدعاءات القراءة لا تنشئ S.story');
  S.week = 5; G.Story.weekly(); ok(!!S.story && S.story.b === S.season * 39 + 5, 'أول أسبوع بعد التحديث ينشئ الحكاية من لحظة الحفظ');
  // متقاعد قديم: لا S.story، المرحلة retired
  const { G: H } = load(); NEWG(H, 42); const T = H.S; T.phase = 'retired'; T.retiredAt = { season: 5, age: 36, forced: false };
  ok(H.Story.weekly() === null && !T.story, 'الأسبوعي لا يعمل على متقاعد');
  ok(H.Story.ensureFinal() === true && T.story.pend.id === 'n14', 'مسيرة متقاعدة قديمة: ensureFinal يفتح «السؤال الأخير»');
  ok(H.Story.ensureFinal() === false, 'ensureFinal لا يكرّر الفتح');
  H.Story.answer('stay'); ok(!!T.story.end, 'مسيرة قديمة متقاعدة تنال خاتمتها: ' + T.story.end.id);
  // لا يُعاد فتح بعد النهاية
  ok(H.Story.ensureFinal() === false, 'لا فتح بعد النهاية');
  // قرار جارٍ عند الاعتزال يُطوى بالانجراف
  const { G: K } = load(); NEWG(K, 43); const U2 = K.S; K.Story.get(); U2.week = 6; K.Story.weekly(); const p0 = U2.story.pend.id;
  K.Season.retire(true); ok(U2.story.done.some((d) => d.id === p0 && d.why === 'retire') && U2.story.pend.id === 'n14', 'مفترق جارٍ عند الاعتزال يُطوى ثم يُفتح السؤال الأخير');
}

// ============ 6b) اختيار لحظات الحياة: لا تكرار قبل استنفاد ما يناسب الحالة ============
{
  const { G } = load(); NEWG(G, 61); const S = G.S, St = G.Story, D = G.StoryData; const st = St.get();
  st.f = { vow: 'home', friend: 'staff', love: 'wed', mentor: 'heir', riv: 'feud' }; st.b = -9999; st.lw = S.season * 39 + S.week; // مفترقات متوقفة (لا حاجة لها)
  S.story.skip = D.NODES.map((n) => n.id); // كل المفترقات منتهية ⇒ لحظات حياة فقط
  const flagOk = (c) => { if (!c) return true; const v = st.f[c[0]] == null ? null : st.f[c[0]]; return c.slice(1).indexOf(v) >= 0; };
  const pool = D.INTERLUDES.filter((x) => flagOk(x.c)); const seen = [], roles = [];
  for (let i = 0; i < pool.length; i++) {
    S.week = ((S.week + 30) % 38) + 1; S.season++; const r = St.weekly();
    if (r && r.kind === 'interlude') { seen.push(r.id); roles.push(D.INTERLUDES.find((x) => x.id === r.id).k); }
  }
  ok(seen.length === pool.length && new Set(seen).size === seen.length, 'لحظات الحياة: ' + seen.length + ' متتالية بلا تكرار (حجم المخزون ' + pool.length + ')');
  let adj = 0; for (let i = 1; i < roles.length; i++) if (roles[i] === roles[i - 1]) adj++;
  ok(adj <= 1, 'لا تتوالى لحظتان من الشخصية نفسها (إلا عند نفاد غيرها): ' + adj);
  const more = St.weekly(); S.week = ((S.week + 30) % 38) + 1; S.season++; const again = St.weekly();
  ok(again && again.kind === 'interlude', 'بعد استنفاد المخزون يُعاد تدويره ولا تتوقف الحكاية');
}

// ============ 7) المعرض (localStorage) ============
{
  const { G } = load(); NEWG(G, 51);
  ok(Object.keys(G.Story.gallery()).length === 0, 'معرض النهايات فارغ في البداية');
  G.Story.unlock('quiet'); G.Story.unlock('quiet'); G.Story.unlock('tycoon');
  const g = G.Story.gallery(); ok(g.quiet.n === 2 && g.tycoon.n === 1, 'المعرض يعدّ مرات كل نهاية');
  localStorage.setItem(G.Story.GALLERY_KEY, '{bad json'); ok(Object.keys(G.Story.gallery()).length === 0, 'معرض تالف لا يكسر اللعبة');
}

console.log(fail ? '\nFAILED: ' + fail : '\nALL PASSED');
process.exit(fail ? 1 : 0);
