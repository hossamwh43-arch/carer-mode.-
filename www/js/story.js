/* story.js — «الحكاية» (Build 42): حكاية حياة تتخلّل المسيرة بنهايات متعددة تحدّدها قرارات مفصلية متفرعة.
 * الفكرة: لكل مسيرة أبطال حولك (أبوك، صديق الطفولة، المعلّم، رفيقة الدرب، الغريم) و14 مفترق قرار تظهر في موعدها من مسيرتك الحقيقية
 *   (عمرك، مواسمك، تقييمك، شعبيتك، ألقابك، عثراتك). كل قرار يميل بك نحو الجذور (r) أو الطموح (a) أو المبدأ (i) أو المال (m) ويُسجّل أعلامًا
 *   تغيّر نص المشاهد اللاحقة. عند الاعتزال يأتي «السؤال الأخير» وتُحسَم النهاية (من 10) بدالة صافية endingFor(ميل، أعلام، درجة الإرث، عدد الأندية).
 * قواعد ثابتة:
 *   • لا U.rnd ولا Math.random هنا إطلاقًا: كل اختيار تجزئة ثابتة h01(بذرة|مفتاح) فلا تتأثر نتائج المباريات ولا تسلسل أرقامها العشوائية.
 *   • الحالة S.story تُنشأ كسولًا عند أول أسبوع، فالحفظ القديم (حتى المتقاعد) يُحمَّل كما هو وتبدأ حكايته من لحظته.
 *   • الحكاية لا تغيّر شيئًا من اللعبة إلا بإجابتك: أثر القرار صغير ومحدود (fx: شعبية ±2، علاقة الصحافة ±3، ثقة المدرب ±2، انسجام الفريق ±3، مال حتى ±6 أسابيع راتب).
 *   • قرار مفترق لا يُجاب عنه ينتهي بعد EXP أسابيع بـ«الانجراف» (صمت: بلا ميل، ويُحصى في st.ig) ولا يعطّل المسيرة.
 * الواجهة في ui_story.js. */
(function (G) {
  'use strict';
  const U = G.U, D = G.StoryData;
  const Story = (G.Story = {});
  const P = (id) => G.S.players[id], C = (id) => G.S.clubs[id];
  const clamp = U.clamp, r2 = (v) => Math.round(v * 100) / 100;
  const wi = () => G.S.season * 39 + G.S.week;

  const EXP = 5;        // أسابيع انتظار القرار قبل الانجراف
  const GAP = 14;       // أدنى فاصل (أسابيع) بين نهاية مفترق وبداية التالي
  const START = 2;      // أسابيع بعد بدء الحكاية قبل أول مفترق
  const INT_GAP = 30;   // أدنى فاصل بين لحظتي حياة
  const INT_AFTER = 4;  // أدنى فاصل بين مفترق ولحظة حياة
  const IV_KEEP = 40, IU_KEEP = 60;
  Story.EXP = EXP; Story.GAP = GAP; Story.START = START; Story.INT_GAP = INT_GAP;
  Story.NODES = D.NODES; Story.ENDINGS = D.ENDINGS; Story.ACTS = D.ACTS;
  Story.TILT = ['r', 'a', 'i', 'm'];
  Story.TILT_AR = { r: 'الجذور', a: 'الطموح', i: 'المبدأ', m: 'المال' };
  // حدود أثر القرار على اللعبة (يتحقق منها الاختبار على كل خيار)
  Story.FX_LIM = { pop: 2, mood: 3, trust: 2, lock: 3, cash: 6 };
  Story.GALLERY_KEY = 'fc_story_endings';

  // ---------- تجزئة ثابتة (بلا U.rnd) ----------
  function h01(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }
  const seedOf = () => String(G.S.seed != null ? G.S.seed : (G.S.created || 0));
  const pickH = (arr, key) => arr[Math.floor(h01(seedOf() + '|st|' + key) * arr.length) % arr.length];

  const byId = (id) => D.NODES.find((n) => n.id === id) || null;
  Story.node = byId;
  Story.ending = (id) => D.ENDINGS.find((e) => e.id === id) || null;

  // ---------- الحالة ----------
  Story.get = () => {
    const S = G.S;
    if (!S.story) {
      const u = P(S.user);
      S.story = {
        v: 1, b: wi(), a0: u ? u.age : 0, n: 0,
        t: { r: 0, a: 0, i: 0, m: 0 }, f: {}, done: [], skip: [], pend: null, iv: [], iu: [], lw: wi() - GAP, li: wi(), lk: '', ig: 0, seen: 0,
        cast: { friend: pickH(D.NAMES.friend, 'friend'), mentor: pickH(D.NAMES.mentor, 'mentor'), love: pickH(D.NAMES.love, 'love') },
        rv: null, end: null
      };
    }
    return S.story;
  };
  const isDone = (st, id) => st.done.some((d) => d.id === id);
  const isSkip = (st, id) => st.skip.indexOf(id) >= 0;

  // الغريم: أفضل لاعب في عمرك (±4) من غير المستخدم، يُثبَّت اسمه عند أول طلب
  function rivalOf() {
    const S = G.S, st = Story.get();
    if (st.rv) return st.rv;
    const u = P(S.user); let best = null;
    Object.keys(S.players).forEach((id) => {
      const p = S.players[id];
      if (!p || p.user || p.id === S.user || p.club == null || Math.abs(p.age - u.age) > 4) return;
      if (!best || p.ovr > best.ovr || (p.ovr === best.ovr && String(p.id) < String(best.id))) best = p;
    });
    st.rv = best ? { id: best.id, n: String(best.n).split(/\s+/).slice(-1)[0] } : { id: null, n: 'غريمك القديم' };
    return st.rv;
  }
  function tokens() {
    const S = G.S, u = P(S.user), st = Story.get(), nm = String(u.n || '').split(/\s+/);
    return {
      fn: nm[0] || '', sur: nm[nm.length - 1] || '', friend: st.cast.friend, mentor: st.cast.mentor, love: st.cast.love,
      rival: rivalOf().n, agent: S.ag && S.ag.name ? S.ag.name : 'وكيل أعمالك', club: (C(u.club) || {}).name || 'ناديك'
    };
  }
  Story.fill = (t) => { const k = tokens(); return String(t == null ? '' : t).replace(/\{(\w+)\}/g, (m, x) => (k[x] != null ? k[x] : '')); };

  // شرط علم: c = [اسم، قيمة…] وnull يطابق غياب العلم
  const flagOk = (f, c) => { if (!c) return true; const v = f[c[0]] == null ? null : f[c[0]]; return c.slice(1).indexOf(v) >= 0; };
  Story.text = (node) => { const f = Story.get().f; const v = node.v.find((x) => flagOk(f, x.c)) || node.v[node.v.length - 1]; return Story.fill(v.t); };
  Story.options = (node) => node.o.map((o) => Object.assign({}, o, { t: Story.fill(o.t), out: Story.fill(o.out) }));

  // ---------- سياق الأهلية ----------
  function ctx() {
    const S = G.S, u = P(S.user), car = u.car || [];
    const pop = S.media ? S.media.pop : (G.Media ? G.Media.target() : 0);
    const tr = u.trophies || {};
    const ti = ['liga', 'd2', 'ucl', 'uel', 'cup', 'wc', 'ac'].reduce((s, k) => s + (tr[k] || 0), 0);
    const bd3 = (u.bdCar || []).filter((x) => x.r <= 3).length;
    return { age: u.age, ns: car.length, ovr: u.ovr, pop, ti, bd3, inj: u.inj || 0, drop: (u.maxOvr || u.ovr) - u.ovr, wage: u.ct && u.ct.w > 0 && !S.userExpired };
  }
  const NEED = {
    wage: (c) => !!c.wage,
    low: (c) => c.inj >= 3 || c.drop >= 3 || c.age >= 28,
    glory: (c) => c.ti >= 1 || c.bd3 >= 1 || c.ovr >= 82
  };
  // 'skip' إن فات موعده نهائيًا، 'wait' إن لم يحن بعد، 'ok' إن صار مؤهلًا
  Story.eligibility = (n, c) => {
    const w = n.w || {};
    if (w.amax != null && c.age > w.amax) return 'skip';
    if (w.nsmax != null && c.ns > w.nsmax) return 'skip';
    if (w.amin != null && c.age < w.amin) return 'wait';
    if (w.nsmin != null && c.ns < w.nsmin) return 'wait';
    if (w.ovr != null && c.ovr < w.ovr) return 'wait';
    if (w.pop != null && c.pop < w.pop) return 'wait';
    if (w.need && !NEED[w.need](c)) return 'wait';
    return 'ok';
  };
  function nextNode(st, c) {
    for (const n of D.NODES) {
      if (n.final || isDone(st, n.id) || isSkip(st, n.id)) continue;
      const e = Story.eligibility(n, c);
      if (e === 'skip') { st.skip.push(n.id); continue; }
      if (e === 'ok') return n;
    }
    return null;
  }

  // ---------- فتح مفترق / الانجراف / الإجابة ----------
  function logIn(st, node) {
    if (G.Inbox) G.Inbox.add('story', 'مفترق في حكايتك: ' + node.ttl, Story.text(node).slice(0, 140) + '…', { node: node.id });
  }
  function open(st, node) {
    st.pend = { id: node.id, s: G.S.season, w: G.S.week, w0: wi() };
    logIn(st, node);
  }
  function applyTilt(st, tilt) { Object.keys(tilt || {}).forEach((k) => { st.t[k] = (st.t[k] || 0) + tilt[k]; }); }
  function applyFlags(st, f) { Object.keys(f || {}).forEach((k) => { st.f[k] = f[k]; }); }
  // أثر صغير محدود؛ لا يمسّ إلا ما يشير إليه fx (الاختبار يتحقق من الحدود)
  function applyFx(fx) {
    const S = G.S, u = P(S.user), out = {};
    if (!fx) return out;
    if ((fx.pop || fx.mood) && G.Media) {
      const m = G.Media.get();
      if (fx.pop) { m.pop = r2(clamp(m.pop + fx.pop, 0, 100)); out.pop = fx.pop; }
      if (fx.mood) { m.mood = r2(clamp(m.mood + fx.mood, -40, 40)); out.mood = fx.mood; }
    }
    if (fx.trust) { u.trust = clamp(Math.round((u.trust + fx.trust) * 10) / 10, 0, 100); out.trust = fx.trust; }
    if (fx.lock && G.Locker) { G.Locker.add(fx.lock, 'مشهد من حكايتك'); out.lock = fx.lock; }
    if (fx.cash && G.Money) {
      const w = (u.ct && u.ct.w) || 0, m = G.Money.st();
      let d = Math.round(w * fx.cash);
      if (d < 0) d = -Math.min(-d, Math.max(0, m.bal)); // لا ديون بسبب الحكاية
      if (d) {
        m.bal = Math.max(0, Math.round(m.bal + d));
        m.log.unshift({ s: S.season, w: S.week, t: (d > 0 ? 'دخل من قرار في حكايتك: ' : 'أنفقتَ من حكايتك: ') + U.money(Math.abs(d)) });
        if (m.log.length > 20) m.log.length = 20;
        out.cash = d;
      }
    }
    return out;
  }

  function drift(st, why) {
    const node = byId(st.pend.id);
    if (!node || node.final) return;
    applyFlags(st, node.dr && node.dr.f);
    st.ig++;
    st.done.push({ id: node.id, o: '~', s: G.S.season, w: G.S.week, n: ++st.n, auto: 1, why: why || 'exp' });
    st.pend = null; st.lw = wi();
  }

  Story.pending = () => { const st = G.S && G.S.story; return st && st.pend ? byId(st.pend.id) : null; };

  Story.answer = (optId) => {
    const S = G.S, st = Story.get();
    if (!st.pend) return { ok: false, msg: 'لا يوجد مفترق ينتظر قرارك' };
    const node = byId(st.pend.id), opt = node && node.o.find((x) => x.id === optId);
    if (!opt) return { ok: false, msg: 'خيار غير صالح' };
    applyTilt(st, opt.tilt); applyFlags(st, opt.f);
    const fx = applyFx(opt.fx);
    st.done.push({ id: node.id, o: opt.id, s: S.season, w: S.week, n: ++st.n });
    st.pend = null; st.lw = wi(); st.seen = st.iv.length;
    const res = { ok: true, node, opt: Story.options(node).find((x) => x.id === optId), fx, final: !!node.final };
    if (node.final) res.end = finish(st);
    G.Save.save();
    return res;
  };

  // ---------- النهاية ----------
  // ميل [r,a,i,m] + أعلام + درجة الإرث (0–4) + عدد الأندية ⇒ معرّف النهاية. صافية بلا حالة ولا عشوائية.
  Story.endingFor = (t, f, lv, clubs) => {
    const fin = f.fin, T = t || {};
    if (lv >= 2 && (T.i || 0) <= -2 && (T.a || 0) >= 3) return 'burnout';
    if (lv === 0 && (T.a || 0) >= 3) return 'deferred';
    if (lv >= 3 && (T.i || 0) >= 4 && (T.r || 0) >= 4) return 'legend_humble';
    if (lv >= 3 && (T.a || 0) >= 5 && (T.r || 0) <= 2) return 'legend_alone';
    if (f.biz === 'charity' && (fin === 'biz' || fin === 'rest')) return 'foundation';
    if (fin === 'biz') return 'tycoon';
    if (fin === 'stay' || (fin === 'back' && f.mentor === 'heir')) return 'mentor';
    if (fin === 'back') return 'homecoming';
    if (fin === 'rest' && clubs >= 4) return 'nomad';
    return 'quiet';
  };
  Story.legacyLevel = (score) => (score >= 45 ? 4 : score >= 28 ? 3 : score >= 15 ? 2 : score >= 6 ? 1 : 0);
  Story.EPI_LG_AR = ['لاعب عادي', 'محترف جيد', 'لاعب كبير', 'نجم عالمي', 'أسطورة'];

  // أسطر الخاتمة المتصلة بالشخصيات (دالة صافية من الأعلام)
  Story.epilogueLines = (f, ig, lv) => {
    const E = D.EPI, L = [];
    const kept = f.fin === 'back' || f.home === 'academy' || f.biz === 'charity';
    L.push(f.vow === 'home' ? (kept ? E.dadHome : E.dadHomeOpen) : f.vow === 'both' ? E.dadBoth : f.vow === 'go' ? E.dadGo : E.dad);
    if (f.friend && E.friend[f.friend]) L.push(E.friend[f.friend]);
    if (f.love && E.love[f.love]) L.push(E.love[f.love]);
    if (f.mentor && E.mentor[f.mentor]) L.push(E.mentor[f.mentor]);
    if (f.riv && E.rival[f.riv]) L.push(E.rival[f.riv]);
    if (ig >= 3) L.push(E.ig);
    L.push(E.lg[lv]);
    return L;
  };
  function finish(st) {
    const S = G.S, u = P(S.user);
    const lg = G.Season.legacy(), lv = Story.legacyLevel(lg.score);
    const id = Story.endingFor(st.t, st.f, lv, lg.clubs);
    st.end = { id, s: S.season, age: u.age, lv, score: lg.score, clubs: lg.clubs, t: Object.assign({}, st.t), ig: st.ig, seq: st.n };
    const def = Story.ending(id);
    if (G.Inbox) G.Inbox.add('story', 'نهاية حكايتك: ' + def.ar, 'اكتمل الفصل الأخير من حكايتك: «' + def.ar + '».', { end: id });
    Story.unlock(id);
    return st.end;
  }
  // النص الكامل للنهاية (مُعبّأ بالأسماء)
  Story.epilogue = () => {
    const st = Story.get(); if (!st.end) return null;
    const def = Story.ending(st.end.id);
    return { def, body: Story.fill(def.body), lines: Story.epilogueLines(st.f, st.end.ig, st.end.lv).map(Story.fill) };
  };

  // معرض النهايات (عبر كل المسيرات) في localStorage؛ لا يدخل في الحفظ
  Story.gallery = () => {
    try { const o = JSON.parse(localStorage.getItem(Story.GALLERY_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
  };
  Story.unlock = (id) => {
    try {
      const g = Story.gallery(), x = g[id] || { n: 0 };
      x.n++; x.last = G.S ? G.S.season : 0; g[id] = x;
      localStorage.setItem(Story.GALLERY_KEY, JSON.stringify(g));
    } catch (e) { /* التخزين غير متاح: لا يؤثر على اللعبة */ }
  };

  // ---------- لحظات الحياة ----------
  function interlude(st) {
    const k = String(wi());
    const ok = (x) => flagOk(st.f, x.c) && (x.k !== 'rival' || st.f.riv) && st.iu.indexOf(x.id) < 0;
    let pool = D.INTERLUDES.filter(ok);
    if (!pool.length) { st.iu = []; pool = D.INTERLUDES.filter(ok); }
    if (!pool.length) return null;
    // اختيار الشخصية: الأوفر مخزونًا أولًا (بعد استبعاد من سبقت لتوّها) كي لا تطغى شخصية على غيرها؛ والسطر بتجزئة ثابتة
    const by = {}; pool.forEach((x) => { (by[x.k] = by[x.k] || []).push(x); });
    let roles = Object.keys(by).sort(); const rest = roles.filter((r) => r !== st.lk); if (rest.length) roles = rest;
    const role = roles.map((r) => ({ r, sc: by[r].length + h01(seedOf() + '|ivr|' + k + '|' + r) * 0.9 })).sort((a, b) => b.sc - a.sc || (a.r < b.r ? -1 : 1))[0].r;
    const x = by[role][Math.floor(h01(seedOf() + '|iv|' + k) * by[role].length) % by[role].length];
    st.iu.push(x.id); if (st.iu.length > IU_KEEP) st.iu.shift();
    st.iv.push({ id: x.id, s: G.S.season, w: G.S.week, n: ++st.n });
    if (st.iv.length > IV_KEEP) { st.iv.shift(); st.seen = Math.max(0, st.seen - 1); }
    st.lk = x.k; st.li = wi();
    return x;
  }

  // ---------- الخطافات ----------
  Story.weekly = () => {
    const S = G.S;
    if (!S.user || S.phase === 'retired') return null;
    const st = Story.get();
    if (st.end) return null;
    if (st.pend) {
      if (byId(st.pend.id).final) return null;
      if (wi() - st.pend.w0 >= EXP) drift(st, 'exp'); else return null;
    }
    if (wi() - st.b < START) return null;
    const c = ctx();
    if (wi() - st.lw >= GAP) {
      const n = nextNode(st, c);
      if (n) { open(st, n); return { kind: 'node', id: n.id }; }
    }
    if (wi() - st.li >= INT_GAP && wi() - st.lw >= INT_AFTER) {
      const x = interlude(st);
      if (x) return { kind: 'interlude', id: x.id };
    }
    return null;
  };
  // الاعتزال: يُطوى أي مفترق جارٍ ويُفتح «السؤال الأخير»
  Story.onRetire = () => {
    const st = Story.get();
    if (st.end) return;
    if (st.pend && !byId(st.pend.id).final) drift(st, 'retire');
    if (!st.pend) open(st, byId('n14'));
  };
  // مسيرة متقاعدة قديمة (قبل Build 42) أو لم يُفتح سؤالها بعد
  Story.ensureFinal = () => {
    const S = G.S;
    if (!S || !S.user || S.phase !== 'retired') return false;
    const st = Story.get();
    if (st.end) return false;
    if (!st.pend) { open(st, byId('n14')); return true; }
    return false;
  };

  // ---------- عرض للواجهة ----------
  Story.progress = () => {
    const st = Story.get();
    const dec = st.done.filter((d) => !d.auto).length, all = D.NODES.length;
    const cur = st.end ? 5 : st.pend ? byId(st.pend.id).act : (st.done.length ? byId(st.done[st.done.length - 1].id).act : 1);
    return { done: st.done.length, answered: dec, total: all, act: cur, acts: D.ACTS.length, left: Math.max(0, all - st.done.length - st.skip.filter((id) => !isDone(st, id)).length) };
  };
  // اليوميات: قرارات + لحظات حياة، الأحدث أولًا
  Story.diary = () => {
    const st = Story.get(), L = [];
    st.done.forEach((d) => {
      const node = byId(d.id); if (!node) return;
      const opt = d.auto ? null : node.o.find((x) => x.id === d.o);
      L.push({ k: d.auto ? 'x' : 'd', n: d.n, s: d.s, w: d.w, ttl: node.ttl, opt: opt ? Story.fill(opt.t) : '', t: Story.fill(opt ? opt.out : (node.dr ? node.dr.out : '')), act: node.act, ic: node.ic });
    });
    st.iv.forEach((x) => { const def = D.INTERLUDES.find((y) => y.id === x.id); if (def) L.push({ k: 'i', n: x.n, s: x.s, w: x.w, ttl: '', t: Story.fill(def.t), role: def.k }); });
    return L.sort((a, b) => b.n - a.n);
  };
  Story.unseen = () => { const st = G.S && G.S.story; return st ? Math.max(0, st.iv.length - (st.seen || 0)) : 0; };
  Story.markSeen = () => { const st = Story.get(); st.seen = st.iv.length; };
  Story.castInfo = () => {
    const st = Story.get(), f = st.f;
    const ST = {
      dad: { home: 'وعدتَه بالبيت', go: 'سافرتَ بصمت', both: 'حملتَ الحارة معك', none: 'ينتظر أخبارك' },
      friend: { with: 'رفيق التجارب', staff: 'يعمل معك', shop: 'صاحب دكان بدعمك', lost: 'انقطعت الصلة' },
      mentor: { heir: 'تعهّدتَ بأكاديميته', honored: 'كرّمته', missed: 'غبتَ عن وداعه' },
      love: { wed: 'خطيبتك', wait: 'تنتظرك', casual: 'علاقة خفيفة', gone: 'ابتعدت' },
      rival: { respect: 'احترام متبادل', feud: 'عداوة مشتعلة', cold: 'برود وصمت' }
    };
    const out = [{ k: 'dad', name: 'أبوك', role: 'الجذور', st: ST.dad[f.vow] || 'ينتظر أخبارك' }];
    out.push({ k: 'friend', name: st.cast.friend, role: 'صديق الطفولة', st: ST.friend[f.friend] || 'من الحارة' });
    out.push({ k: 'mentor', name: st.cast.mentor, role: 'المعلّم الأول', st: ST.mentor[f.mentor] || 'اكتشف موهبتك' });
    if (f.love) out.push({ k: 'love', name: st.cast.love, role: 'رفيقة الدرب', st: ST.love[f.love] });
    if (f.riv) out.push({ k: 'rival', name: rivalOf().n, role: 'الغريم', st: ST.rival[f.riv] });
    return out;
  };
})(window.G = window.G || {});
