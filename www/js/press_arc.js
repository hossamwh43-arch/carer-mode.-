/* press_arc.js — «القصص الكبرى» (Build 41 «الصحافة الممتدة»)
 * الفكرة: الصحافة لم تعد أخبارًا منفصلة؛ لها حكايات تمتد مواسم ويُبنى كل فصل منها على ما حدث فعلًا في اللعبة:
 *   rise  صعود موهبة شابة (اكتشاف ← انطلاقة ← خطوة كبيرة ← عثرة ← قمة)        duel  سباق العرش على الكرة الذهبية بين ثنائي
 *   riv   سباق جيلك: لاعبك أمام أفضل أقرانه                                      dyn   حقبة نادٍ بطل متتالٍ ثم نهايتها
 *   fall  أزمة نادٍ كبير (كبوة ← تعمّق ← هبوط ← نهوض)                          vet   غروب مخضرم حتى الوداع
 *   me    حكايتك أنت من الوصول إلى الإرث (وفصل «حصاد» كل موسم)
 * وكل خبر يُنشر يُربط بسابقه عن الموضوع نفسه (a.rl) وبالقصة الكبرى الجارية إن كان موضوعه جزءًا منها (a.ar/a.ch).
 * للصحف «موقف» من كل قصة (sx: -3 مشكّك … +3 متحمّس) يستمر بين الفصول ويُظهر اعترافًا أو تحوّلًا عند الانقلاب.
 * قراءة فقط من اللعبة (لا يغيّر لاعبًا ولا نادٍ) ولا U.rnd هنا إطلاقًا: كل اختيار تجزئة ثابتة H()، فالحتمية والاختبارات سليمة. */
(function (G) {
  'use strict';
  const Press = G.Press, U = G.U, PG = G.PressGen, K = Press.core;
  const A = (Press.arc = {});
  const P = (id) => G.S.players[id], C = (id) => G.S.clubs[id];
  const clamp = U.clamp, H = K.H, wi = K.wi, sur = K.sur, clubName = K.clubName;
  const sur0 = (n) => String(n || '').split(/\s+/).slice(-1)[0];
  const GAP = 5, MAXCH = 12, MAXCH_ME = 20, DN_MAX = 14, LK_MAX = 240, LK_KEEP = 180;
  const store = () => Press.get().arc;
  const act = () => store().act;

  // ---------- أنواع القصص وفصولها ----------
  const TY = {
    rise: { lab: 'صعود نجم', ic: 'sprout', max: 2, kinds: ['rise0', 'rise1', 'rise2', 'rise3', 'rise4'] },
    duel: { lab: 'سباق العرش', ic: 'crown', max: 3, kinds: ['duel0', 'duel1', 'duelE'] },
    riv: { lab: 'سباق الجيل', ic: 'users', max: 1, kinds: ['riv0', 'riv1', 'rivE'] },
    dyn: { lab: 'حقبة نادٍ', ic: 'trophy', max: 4, kinds: ['dyn0', 'dyn1', 'dynE'] },
    fall: { lab: 'أزمة نادٍ', ic: 'arrowdown', max: 3, kinds: ['fall0', 'fall1', 'fall2', 'fall3'] },
    vet: { lab: 'غروب مخضرم', ic: 'old', max: 2, kinds: ['vet0', 'vet1', 'vet2', 'vetE'] },
    me: { lab: 'حكايتك', ic: 'book', max: 1, kinds: ['me0', 'me1', 'me2', 'me2i', 'me3', 'me4', 'me5', 'meS'] }
  };
  const KL = {
    rise0: 'الاكتشاف', rise1: 'الانطلاقة', rise2: 'الخطوة الكبيرة', rise3: 'العثرة', rise4: 'القمة',
    duel0: 'بداية الصراع', duel1: 'جولة جديدة', duelE: 'النهاية', riv0: 'بداية السباق', riv1: 'حصيلة الموسم', rivE: 'النهاية',
    dyn0: 'الثنائية', dyn1: 'السيطرة', dynE: 'نهاية الحقبة', fall0: 'الأزمة', fall1: 'تعمّق الأزمة', fall2: 'الهبوط', fall3: 'العودة',
    vet0: 'سؤال العمر', vet1: 'يتحدّى الزمن', vet2: 'بداية النهاية', vetE: 'الوداع',
    me0: 'الوافد', me1: 'الحكم الأول', me2: 'المنعطف', me2i: 'محنة الإصابة', me3: 'النخبة', me4: 'المجد', me5: 'الإرث', meS: 'حصاد موسم'
  };
  const FINAL = { rise4: 1, duelE: 1, rivE: 1, dynE: 1, fall3: 1, vetE: 1, me5: 1 };
  const PRI = { me: 0, riv: 1, duel: 2, rise: 3, vet: 3, dyn: 4, fall: 4 }; // عند تعدّد القصص لموضوع واحد: الأقرب لك أولًا
  A.TY = TY; A.KL = KL; A.FINAL = FINAL;
  A.kinds = () => Object.keys(KL);

  // ---------- مخزن القصص ----------
  const taken = (key) => act().some((a) => a.k === key) || store().dn.some((a) => a.k === key);
  const nAct = (ty) => act().filter((a) => a.ty === ty).length;
  function openArc(ty, key, o) {
    const s = store(), arc = Object.assign({ id: ++s.n, ty, k: key, s0: G.S.season, w0: G.S.week, lw: wi(), ch: [], sx: {}, d: { f: {}, kc: {} }, ev: 0 }, o);
    s.act.push(arc);
    return arc;
  }
  function dropArc(arc) { const s = store(), i = s.act.indexOf(arc); if (i >= 0) s.act.splice(i, 1); }
  function closeArc(arc, res) {
    const s = store();
    dropArc(arc);
    arc.res = res || 'done'; arc.s1 = G.S.season;
    arc.ch.forEach((c, j) => { if (j < arc.ch.length - 1) delete c.b; }); // الأرشيف يحتفظ بنص الفصل الأخير وحده (حجم الحفظ)
    delete arc.d.kc;
    s.dn.push(arc);
    if (s.dn.length > DN_MAX) s.dn.shift();
    s.cd[arc.k] = G.S.season;
  }

  // ---------- الاستذكار والمواقف ----------
  const RECALL = [
    'وكان عنوان «{o}» منذ {dur}: «{h}».',
    'وبذلك يكتمل فصل جديد بعد «{h}» ({o}، قبل {dur}).',
    'هذه حلقة جديدة من قصة آخر فصولها عنوان «{h}» قبل {dur}.',
    'ويأتي ذلك بعد {dur} من عنوان «{o}»: «{h}».',
    'ولمن فاته الفصل السابق (قبل {dur}): «{h}».',
    'وفي الفصل السابق، قبل {dur}، جاء عنوان «{o}»: «{h}».'
  ];
  const CONFESS = ['وفي ذلك اعتراف من «{o}» بعد مواقف متحفّظة سابقة.', 'وتبدّل لافت في لهجة «{o}» بعد شكوك سابقة.', 'وكان تحفّظ «{o}» شديدًا قبل هذا الفصل، فصار الاعتراف عنوانها اليوم.'];
  const TURN = ['وفي ذلك تحوّل واضح في موقف «{o}» بعد حماس سابق.', 'وكان حماس «{o}» سابقًا كبيرًا، فجاء هذا النقد مفاجئًا.', 'ويُلاحَظ انقلاب في نبرة «{o}» بعد مديح طويل.'];
  function durText(d) {
    if (d >= 30) return PG.cnt(Math.max(1, Math.round(d / 39)), 'موسم', 'موسمين', 'مواسم', 'موسمًا');
    return PG.cnt(Math.max(1, d), 'أسبوع', 'أسبوعين', 'أسابيع', 'أسبوعًا');
  }
  const pickOf = (arr, key) => arr[Math.floor(H(key) * arr.length) % arr.length];
  // الصحيفة ذات الموقف القوي تميل لإبقائه ما لم يكن الفصل حاسمًا (|val| ≥ 0.7)
  function stanceTone(arc, oi, val, key) {
    const sx = arc.sx[oi] || 0;
    if (Math.abs(sx) >= 2 && Math.abs(val) < 0.7 && H(key + '|stn') < 0.6) return sx > 0 ? 'p' : 'c';
    return null;
  }
  function tail(arc, prev, body, oi, tone, idx) {
    const o = Press.OUTLETS[oi], sx = arc.sx[oi] || 0, add = [];
    if (idx === 0 && prev && prev.h) {
      const po = Press.OUTLETS[prev.o] || o;
      add.push(pickOf(RECALL, 'rc|' + arc.id + '|' + arc.ch.length).replace('{o}', po.n).replace('{h}', String(prev.h).replace(/[«»]/g, '')).replace('{dur}', durText(wi() - (prev.x || wi()))));
    }
    if (sx <= -2 && tone === 'p') add.push(pickOf(CONFESS, 'cf|' + arc.id + '|' + oi + '|' + arc.ch.length).replace('{o}', o.n));
    else if (sx >= 2 && tone === 'c') add.push(pickOf(TURN, 'tn|' + arc.id + '|' + oi + '|' + arc.ch.length).replace('{o}', o.n));
    return add.length ? body + ' ' + add.join(' ') : body;
  }

  // ---------- كتابة فصل: ينشر مقالات ويسجّل الفصل في القصة ----------
  // قصّ نص الفصل المحفوظ عند آخر جملة كاملة قبل الحد (وإلا عند كلمة كاملة مع «…» وبلا علامة اقتباس معلّقة)
  const clip = (t, n) => {
    t = String(t || '');
    if (t.length <= n) return t;
    const cut = t.slice(0, n), e = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('؟ '), cut.lastIndexOf('! '), cut.lastIndexOf('.'));
    if (e >= 90) return cut.slice(0, e + 1);
    let w = cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s،:؛\-—]+$/, '');
    if ((w.match(/«/g) || []).length > (w.match(/»/g) || []).length) w = w.slice(0, w.lastIndexOf('«')).replace(/[\s،:؛\-—]+$/, '');
    return w + '…';
  };

  function chapter(arc, kind, o) {
    const S = G.S, prev = arc.ch.length ? arc.ch[arc.ch.length - 1] : null, val = o.val || 0;
    const ev = {
      kind, val, mag: o.mag || 2, pid: o.pid || null, cid: o.cid || null, user: o.user ? 1 : 0, big: o.big ? 1 : 0, ctx: o.ctx, ar: arc.id, ch: arc.ch.length + 1,
      toneFn: (oi, out, k2) => stanceTone(arc, oi, val, k2),
      post: (body, oi, tone, idx) => tail(arc, prev, body, oi, tone, idx)
    };
    const made = K.write(ev, o.n || 2, 'arc' + arc.id + 'c' + arc.ch.length);
    if (!made.length) return 0;
    const a0 = made[0];
    arc.ch.push({ s: S.season, w: S.week, x: wi(), k: kind, a: a0.id, o: a0.o, h: a0.h, b: clip(a0.b, 230) });
    const cap = arc.ty === 'me' ? MAXCH_ME : MAXCH;
    if (arc.ch.length > cap) arc.ch.splice(1, arc.ch.length - cap); // نحتفظ بالفصل الأول وآخر الفصول (حكايتك أطول القصص فتتسع أكثر)
    made.forEach((a) => { arc.sx[a.o] = clamp((arc.sx[a.o] || 0) + (a.t === 'p' ? 1 : a.t === 'c' ? -1 : 0), -3, 3); });
    arc.d.f[kind] = 1; arc.lw = wi(); arc.st = arc.ch.length;
    if (o.inbox && G.Inbox) G.Inbox.add('news', 'حكايتك: ' + a0.h, a0.b);
    return made.length;
  }

  // ---------- ربط كل خبر: بسابقه عن الموضوع نفسه وبالقصة الجارية ----------
  A.link = (a) => {
    const s = store(), subj = a.pid ? 'p' + a.pid : a.cd ? 'c' + a.cd : null;
    if (!subj) return;
    const prev = s.lk[subj];
    if (prev && prev !== a.id) a.rl = prev;
    s.lk[subj] = a.id;
    const ks = Object.keys(s.lk);
    if (ks.length > LK_MAX) { ks.sort((x, y) => s.lk[x] - s.lk[y]); for (let i = 0; i < ks.length - LK_KEEP; i++) delete s.lk[ks[i]]; }
    if (a.ar) return;
    let best = null;
    s.act.forEach((arc) => {
      const hit = (arc.pid && 'p' + arc.pid === subj) || (arc.p2 && 'p' + arc.p2 === subj) || (arc.cid && 'c' + arc.cid === subj);
      if (hit && (!best || PRI[arc.ty] < PRI[best.ty])) best = arc;
    });
    if (best) { a.ar = best.id; a.ch = 0; best.ev = (best.ev || 0) + 1; best.d.kc[a.k] = (best.d.kc[a.k] || 0) + 1; }
  };

  const people = () => { const S = G.S; return Object.keys(S.players).map((k) => S.players[k]).filter((p) => !p.user && !p.ntc && p.club && C(p.club) && !C(p.club).nt); };

  // ====================== صعود نجم ======================
  function spawnRise() {
    if (nAct('rise') >= TY.rise.max) return 0;
    const cs = people().filter((p) => p.age <= 20 && p.pot >= 80 && p.ovr >= 68 && p.ovr <= 84 && p.pot >= p.ovr + 3 && !taken('rise|' + p.id))
      .sort((a, b) => ((b.pot + b.ovr * 0.6) - (a.pot + a.ovr * 0.6)) || (String(a.id) < String(b.id) ? -1 : 1));
    if (!cs.length) return 0;
    const p = cs[Math.floor(H('rs|' + wi()) * Math.min(6, cs.length))];
    const arc = openArc('rise', 'rise|' + p.id, { pid: p.id, nm: p.n, t: 'صعود ' + sur(p) });
    arc.d.c0 = p.club; arc.d.o0 = p.ovr; arc.d.pk = p.ovr;
    const n = chapter(arc, 'rise0', { val: 0.5, mag: 2.2, pid: p.id, ctx: K.ctxFor(p), n: 2 });
    if (!n) dropArc(arc);
    return n;
  }
  function tickRise(arc) {
    const p = P(arc.pid), d = arc.d, f = d.f, S = G.S;
    if (!p) { closeArc(arc, 'quiet'); return 0; }
    d.pk = Math.max(d.pk, p.ovr);
    if (wi() - arc.lw < GAP) return 0;
    const ns = Math.max(1, S.season - arc.s0), kc = d.kc || {}, cx = (x) => K.ctxFor(p, x);
    if (S.season - arc.s0 >= 8 || p.age >= 27) { closeArc(arc, 'quiet'); return 0; }
    if (arc.ch.length >= 2 && (p.ovr >= 85 || (p.ovr >= 82 && p.age >= 23))) {
      const n = chapter(arc, 'rise4', { val: 1, mag: 3.5, pid: p.id, big: true, ctx: cx({ x: String(d.o0), n: ns }), n: 3 });
      if (n) closeArc(arc, 'done');
      return n;
    }
    if (p.club !== d.c0) { // انتقال: يُكتب فصل إن كان إلى نادٍ أكبر، ويُحدَّث النادي المرجعيّ دائمًا
      const oc = C(d.c0), nc = C(p.club), up = !!(nc && oc && (nc.rep || 0) >= (oc.rep || 0) + 2), xn = clubName(d.c0);
      d.c0 = p.club;
      if (up && (d.mv || 0) < 2) { d.mv = (d.mv || 0) + 1; return chapter(arc, 'rise2', { val: 0.4, mag: 2.4, pid: p.id, ctx: cx({ x: xn, n: ns }), n: 2 }); }
    }
    if (!f.rise3 && f.rise1 && (p.inj >= 6 || p.ovr <= d.pk - 2 || (kc.stinker || 0) + (kc.drought || 0) >= 3)) return chapter(arc, 'rise3', { val: -0.5, mag: 2.2, pid: p.id, ctx: cx({ n: ns }), n: 2 });
    if (!f.rise1 && (p.ovr >= d.o0 + 4 || (S.season > arc.s0 && p.ovr >= d.o0 + 2))) return chapter(arc, 'rise1', { val: 0.6, mag: 2.3, pid: p.id, ctx: cx({ x: String(d.o0), gp: p.ovr - d.o0, n: ns }), n: 2 });
    return 0;
  }

  // ====================== غروب مخضرم ======================
  function spawnVet() {
    if (nAct('vet') >= TY.vet.max) return 0;
    const cs = people().filter((p) => p.age >= 34 && p.ovr >= 80 && !taken('vet|' + p.id)).sort((a, b) => (b.ovr - a.ovr) || (String(a.id) < String(b.id) ? -1 : 1));
    if (!cs.length) return 0;
    const p = cs[Math.floor(H('vs|' + wi()) * Math.min(3, cs.length))];
    const arc = openArc('vet', 'vet|' + p.id, { pid: p.id, nm: p.n, t: 'شمس ' + sur(p) });
    arc.d.o0 = p.ovr;
    vetNote(arc, p);
    const n = chapter(arc, 'vet0', { val: 0.3, mag: 2, pid: p.id, ctx: K.ctxFor(p), n: 2 });
    if (!n) dropArc(arc);
    return n;
  }
  function vetNote(arc, p) { const d = arc.d, cl = C(p.club); d.cn = clubName(p.club); d.ag = p.age; d.ov = p.ovr; d.nat = K.natName(p.nat); d.lg = cl && cl.lg ? G.leagueName(cl.lg) : 'الدوري'; }
  function tickVet(arc) {
    const p = P(arc.pid), d = arc.d, f = d.f, S = G.S, ns = Math.max(1, S.season - arc.s0);
    if (!p) {
      if (d.ag >= 34) {
        const n = chapter(arc, 'vetE', { val: 0.3, mag: 2.6, pid: arc.pid, big: true, ctx: { p: sur0(d.nm), P: d.nm, c: d.cn, age: d.ag, ovr: d.ov, nat: d.nat, lg: d.lg, n: ns }, n: 3 });
        closeArc(arc, n ? 'done' : 'quiet');
        return n;
      }
      closeArc(arc, 'quiet'); return 0;
    }
    vetNote(arc, p);
    if (wi() - arc.lw < GAP) return 0;
    if (ns >= 6) { closeArc(arc, 'quiet'); return 0; }
    if (!f.vet2 && (p.ovr <= d.o0 - 4 || p.age >= 37)) return chapter(arc, 'vet2', { val: -0.3, mag: 2, pid: p.id, ctx: K.ctxFor(p, { x: String(d.o0), n: ns }), n: 2 });
    if (!f.vet1 && S.season > arc.s0 && p.ovr >= d.o0 - 3) return chapter(arc, 'vet1', { val: 0.4, mag: 1.8, pid: p.id, ctx: K.ctxFor(p, { n: ns }), n: 2 });
    return 0;
  }

  // ====================== سباق الجيل (لاعبك أمام أفضل أقرانه) ======================
  const PG_OF = { GK: 'GK', CB: 'D', LB: 'D', RB: 'D', CDM: 'M', CM: 'M', CAM: 'M', ST: 'A', LW: 'A', RW: 'A' };
  function spawnRiv() {
    const S = G.S, u = P(S.user);
    if (!u || S.phase !== 'season' || nAct('riv') >= TY.riv.max || K.stSum(u).ap < 6) return 0;
    const grp = PG_OF[u.pos];
    let best = null;
    G.World.leaguePlayers(G.World.viewLg()).forEach((p) => {
      if (p.user || p.ntc || PG_OF[p.pos] !== grp || p.age > u.age + 2 || p.age < u.age - 4 || taken('riv|' + u.id + '|' + p.id)) return;
      if (!best || p.ovr > best.ovr || (p.ovr === best.ovr && String(p.id) < String(best.id))) best = p;
    });
    if (!best || best.ovr < u.ovr - 8) return 0;
    const arc = openArc('riv', 'riv|' + u.id + '|' + best.id, { pid: u.id, p2: best.id, nm: u.n, nm2: best.n, t: 'سباق الجيل: ' + sur(u) + ' و' + sur(best) });
    arc.d.w = [0, 0]; arc.d.r = 0;
    const n = chapter(arc, 'riv0', { val: 0, mag: 1.8, pid: u.id, user: 1, ctx: K.ctxFor(u, { x: sur(best), y: clubName(best.club), o: best.ovr }), n: 2 });
    if (!n) dropArc(arc);
    return n;
  }
  function tickRiv(arc) {
    const u = P(G.S.user), r = P(arc.p2);
    if (!u || G.S.phase === 'retired') { closeArc(arc, 'quiet'); return 0; }
    if (!r) return rivChapter(arc, true);
    return 0;
  }
  const rivScore = (p) => { const s = K.stSum(p); return p.ovr + (s.g + s.a) * 0.04; };
  function rivChapter(arc, forceEnd) {
    const u = P(G.S.user), r = P(arc.p2), d = arc.d;
    if (!u) { closeArc(arc, 'quiet'); return 0; }
    if (r && !forceEnd) { const uw = rivScore(u) >= rivScore(r); d.w[uw ? 0 : 1]++; d.r++; d.lastW = uw ? 0 : 1; }
    else if (!d.r) { closeArc(arc, 'quiet'); return 0; }
    const lead = d.w[0] > d.w[1] ? 0 : d.w[1] > d.w[0] ? 1 : (d.lastW || 0);
    const un = sur(u), rn = r ? sur(r) : sur0(arc.nm2), uc = clubName(u.club), rc = r ? clubName(r.club) : 'ناديه السابق';
    const tl = lead === 0 ? d.w[0] + '-' + d.w[1] : d.w[1] + '-' + d.w[0];
    const fin = !!forceEnd || d.r >= 4 || !r;
    const ctx = { p: lead === 0 ? un : rn, x: lead === 0 ? rn : un, tl, n: Math.max(1, d.r), c: lead === 0 ? uc : rc, y: lead === 0 ? rc : uc };
    const n = chapter(arc, fin ? 'rivE' : 'riv1', { val: lead === 0 ? 0.4 : -0.3, mag: fin ? 2.2 : 1.8, pid: u.id, user: 1, ctx, n: 2 });
    if (fin && n) closeArc(arc, 'done');
    return n;
  }

  // ====================== سباق العرش (الكرة الذهبية) ======================
  A.onBD = (rec) => {
    const S = G.S, t = (rec && rec.top) || [];
    let n = 0;
    // حكايتك: المجد (الكرة الذهبية أو منصّتها)
    const me = act().find((a) => a.ty === 'me');
    if (me && !me.d.f.me4) {
      const rk = rec.winner && rec.winner.user ? 1 : rec.me && rec.me.rank <= 3 ? rec.me.rank : 0;
      if (rk) n += chapter(me, 'me4', { val: 0.9, mag: 3.5, pid: S.user, user: 1, big: true, inbox: true, ctx: K.ctxFor(P(S.user), { x: rk === 1 ? 'الكرة الذهبية' : 'المركز ' + (rk === 2 ? 'الثاني' : 'الثالث') + ' في الكرة الذهبية' }), n: 3 });
    }
    if (t.length < 2) return n;
    const a = t[0], b = t[1], key = 'duel|' + [a.id, b.id].sort().join('|');
    const top6 = t.slice(0, 6).map((x) => x.id), cur = act().find((x) => x.k === key);
    // إنهاء الثنائيات التي خرج أحد طرفيها من الستة الأوائل عامين
    act().filter((x) => x.ty === 'duel' && x !== cur).forEach((x) => {
      const d = x.d, both = top6.indexOf(x.pid) >= 0 && top6.indexOf(x.p2) >= 0;
      d.miss = both ? 0 : (d.miss || 0) + 1;
      if (d.miss >= 2 || !P(x.pid) || !P(x.p2)) n += duelEnd(x);
    });
    if (cur) {
      const d = cur.d;
      d.w[a.id] = (d.w[a.id] || 0) + 1; d.r++; d.miss = 0;
      n += chapter(cur, 'duel1', { val: 0.5, mag: 2.6, pid: a.id, ctx: { p: sur0(a.n), x: sur0(b.n), tl: (d.w[a.id] || 0) + '-' + (d.w[b.id] || 0), k: d.r, n: Math.max(1, d.r), y: rec.year, c: a.club }, n: 2 });
      if (d.r >= 7) n += duelEnd(cur);
    } else if (!taken(key) && nAct('duel') < TY.duel.max) {
      const arc = openArc('duel', key, { pid: a.id, p2: b.id, nm: a.n, nm2: b.n, t: 'سباق العرش: ' + sur0(a.n) + ' و' + sur0(b.n) });
      arc.d.w = {}; arc.d.w[a.id] = 1; arc.d.r = 1; arc.d.miss = 0;
      const k = chapter(arc, 'duel0', { val: 0.7, mag: 3, pid: a.id, ctx: { p: sur0(a.n), x: sur0(b.n), y: rec.year, c: a.club }, n: 3 });
      if (!k) dropArc(arc);
      n += k;
    }
    return n;
  };
  function duelEnd(x) {
    const d = x.d, A1 = P(x.pid), B1 = P(x.p2), w1 = d.w[x.pid] || 0, w2 = d.w[x.p2] || 0;
    let lead = w1 >= w2 ? [x.pid, x.nm] : [x.p2, x.nm2];
    if (A1 && !B1) lead = [x.pid, x.nm]; else if (B1 && !A1) lead = [x.p2, x.nm2];
    const other = lead[0] === x.pid ? [x.p2, x.nm2] : [x.pid, x.nm];
    const tl = Math.max(w1, w2) + '-' + Math.min(w1, w2);
    const n = chapter(x, 'duelE', { val: 0.2, mag: 2.4, pid: lead[0], ctx: { p: sur0(lead[1]), x: sur0(other[1]), tl, n: Math.max(1, d.r) }, n: 2 });
    closeArc(x, n ? 'done' : 'quiet');
    return n;
  }

  // ====================== حقب الأندية وأزماتها (نهاية كل موسم) ======================
  function seedStreaks(lgs) {
    const out = {};
    (G.S.hist || []).forEach((h) => { if (h.season >= G.S.season) return; lgs.forEach((lg) => { const c = h.champs && h.champs[lg]; if (!c) return; const pv = out[lg]; out[lg] = [c, pv && pv[0] === c ? pv[1] + 1 : 1]; }); });
    return out;
  }
  function seasonClubs() {
    const S = G.S, s = store();
    let n = 0, left = 3;
    const lgs = G.World.order().filter((lg) => G.LEAGUES[lg] && G.LEAGUES[lg].tier === 1 && G.World.complete(lg));
    if (!s.chm) s.chm = seedStreaks(lgs);
    lgs.forEach((lg) => {
      const ord = G.World.sortedOf(lg);
      if (!ord.length) return;
      const champ = ord[0], prev = s.chm[lg] || [null, 0], L = G.leagueName(lg), same = prev[0] === champ, streak = same ? prev[1] + 1 : 1;
      const key = 'dyn|' + lg + '|' + champ, cl = C(champ);
      if (cl && left > 0) {
        if (same && streak >= 2) {
          let arc = act().find((a) => a.k === key);
          const ctx = { c: clubName(champ), lg: L, k: streak, x: clubName(ord[1]) };
          if (!arc && nAct('dyn') < TY.dyn.max && (s.cd[key] == null || S.season - s.cd[key] >= 3)) {
            arc = openArc('dyn', key, { cid: champ, nm: cl.name, t: 'حقبة ' + cl.name });
            const k = chapter(arc, streak === 2 ? 'dyn0' : 'dyn1', { val: 0.6, mag: 3, cid: champ, ctx, big: streak >= 3, n: streak >= 3 ? 3 : 2 });
            if (!k) dropArc(arc); else { n += k; left--; }
          } else if (arc) { const k = chapter(arc, 'dyn1', { val: 0.6, mag: 2.8, cid: champ, ctx, big: streak >= 4, n: 2 }); n += k; if (k) left--; }
        } else if (!same && prev[0] && prev[1] >= 2) {
          const old = act().find((a) => a.k === 'dyn|' + lg + '|' + prev[0]);
          if (old && left > 0) { const k = chapter(old, 'dynE', { val: -0.3, mag: 3, cid: prev[0], big: true, ctx: { c: clubName(prev[0]), lg: L, k: prev[1], x: clubName(champ) }, n: 3 }); closeArc(old, k ? 'done' : 'quiet'); n += k; if (k) left--; }
        }
      }
      s.chm[lg] = [champ, streak];
    });
    // أزمات الكبار: نادٍ سمعته ≥84 يبتعد عن القمة
    lgs.forEach((lg) => {
      const ord = G.World.sortedOf(lg), size = ord.length, def = G.LEAGUES[lg], L = G.leagueName(lg);
      ord.forEach((id, i) => {
        const c = C(id);
        if (!c || (c.rep || 0) < 84 || left <= 0) return;
        const pos = i + 1, bad = pos > Math.round(size * 0.45), good = pos <= Math.round(size * 0.3), rel = !!(def.down && pos > size - def.down);
        const key = 'fall|' + id, arc = act().find((a) => a.k === key);
        const lower = def.other ? G.leagueName(def.other) : 'الدرجة الثانية';
        const ctx = { c: c.name, lg: L, rank: pos, x: lower };
        if (!arc) {
          if (!bad || nAct('fall') >= TY.fall.max || (s.cd[key] != null && S.season - s.cd[key] < 3)) return;
          const a2 = openArc('fall', key, { cid: id, nm: c.name, t: 'أزمة ' + c.name });
          a2.d.bad = 1;
          const k = chapter(a2, rel ? 'fall2' : 'fall0', { val: -0.8, mag: 2.8, cid: id, ctx, n: 2 });
          if (!k) dropArc(a2); else { n += k; left--; if (rel) { a2.d.rel = 1; a2.d.rs = S.season; } }
          return;
        }
        const d = arc.d;
        if (rel) { const k = chapter(arc, 'fall2', { val: -1, mag: 3.2, cid: id, big: true, ctx, n: 3 }); if (k) { d.rel = 1; d.rs = S.season; n += k; left--; } }
        else if (good) { const k = chapter(arc, 'fall3', { val: 0.7, mag: 2.8, cid: id, ctx: Object.assign({}, ctx, { n: Math.max(1, S.season - arc.s0) }), n: 2 }); closeArc(arc, k ? 'done' : 'quiet'); n += k; if (k) left--; }
        else if (bad) { d.bad = (d.bad || 1) + 1; const k = chapter(arc, 'fall1', { val: -0.7, mag: 2.4, cid: id, ctx: Object.assign({}, ctx, { n: d.bad }), n: 2 }); n += k; if (k) left--; }
        else { d.mid = (d.mid || 0) + 1; if (d.mid >= 2) closeArc(arc, 'quiet'); }
      });
    });
    // الأندية الهابطة: متابعة العودة (ممكن أن تعود عبر الصعود)
    act().filter((a) => a.ty === 'fall' && a.d.rel && a.d.rs < S.season).forEach((arc) => {
      const c = C(arc.cid);
      if (!c) { closeArc(arc, 'quiet'); return; }
      const def = G.LEAGUES[c.lg];
      let top = null;
      if (def && def.tier === 1) top = c.lg;
      else if (def && def.tier === 2 && G.World.complete(c.lg)) {
        const pos = G.World.sortedOf(c.lg).indexOf(arc.cid) + 1;
        if (pos > 0 && pos <= (def.up || 2)) top = Object.keys(G.LEAGUES).find((k) => G.LEAGUES[k].other === c.lg) || null;
      }
      if (top && left > 0) { const k = chapter(arc, 'fall3', { val: 0.8, mag: 3, cid: arc.cid, big: true, ctx: { c: c.name, lg: G.leagueName(top), n: Math.max(1, S.season - arc.s0) }, n: 3 }); closeArc(arc, k ? 'done' : 'quiet'); n += k; if (k) left--; }
      else if (S.season - arc.d.rs >= 4) closeArc(arc, 'quiet');
    });
    return n;
  }

  // ====================== حكايتك ======================
  const seasonSum = (row) => {
    const s = row.lg, uc = row.uc, tot = s.g + uc.g, ass = s.a + uc.a, apps = s.apps + uc.apps;
    const avg = apps ? ((s.avg * s.apps + uc.avg * uc.apps) / apps) : 0;
    return { avg, apps, k: PG.cnt(tot, 'هدف واحد', 'هدفين', 'أهداف', 'هدفًا') + ' و' + PG.cnt(ass, 'صناعة واحدة', 'صناعتين', 'صناعات', 'صناعة') + ' في ' + PG.cnt(apps, 'مباراة', 'مباراتين', 'مباريات', 'مباراة') };
  };
  function spawnMe(first) {
    const S = G.S, u = P(S.user);
    if (!u || act().some((a) => a.ty === 'me') || store().dn.some((a) => a.ty === 'me')) return null;
    return openArc('me', 'me|' + u.id, { pid: u.id, nm: u.n, t: 'حكاية ' + sur(u) });
  }
  function tickMe(arc) {
    const S = G.S, u = P(S.user), d = arc.d, f = d.f, now = wi();
    if (!u || S.phase === 'retired') return 0;
    const cx = (x) => K.ctxFor(u, x);
    if (d.mv && now - arc.lw >= 2) {
      const mv = d.mv; d.mv = 0;
      if (!d.m2w || now - d.m2w >= 20) { d.m2w = now; return chapter(arc, 'me2', { val: mv.val, mag: 2.6, pid: u.id, user: 1, ctx: cx({ x: mv.from }), n: 2 }); }
    }
    if (now - arc.lw < 3) return 0;
    if (!f.me3 && f.me0 && u.ovr >= 80) return chapter(arc, 'me3', { val: 0.8, mag: 3, pid: u.id, user: 1, big: true, inbox: true, ctx: cx(), n: 3 });
    if (u.inj >= 8 && (!d.i2w || now - d.i2w >= 40)) { d.i2w = now; return chapter(arc, 'me2i', { val: -0.4, mag: 2.2, pid: u.id, user: 1, ctx: cx({ k: u.inj }), n: 2 }); }
    return 0;
  }
  function seasonMe(row) {
    const S = G.S, u = P(S.user);
    if (!u) return 0;
    const ss = seasonSum(row);
    if (ss.apps < 5) return 0;
    let arc = act().find((a) => a.ty === 'me');
    if (!arc) { arc = spawnMe(); if (!arc) return 0; arc.d.f.me0 = 1; arc.d.f.me1 = 1; arc.d.retro = 1; } // حفظ قديم: تبدأ الحكاية من فصل الحصاد
    const f = arc.d.f, ns = Math.max(1, (u.car || []).length), tr = row.trophies || {};
    const ctx = K.ctxFor(u, { r: ss.avg.toFixed(2), k: ss.k, c: clubName(row.club), n: ns });
    const good = ss.avg >= 7.0, bad = ss.avg < 6.2, val = good ? 0.7 : bad ? -0.5 : 0.1;
    if (!f.me1) return chapter(arc, 'me1', { val, mag: 2.6, pid: u.id, user: 1, ctx, n: 3 });
    if (!f.me4 && (tr.liga || tr.d2 || tr.ucl || tr.uel)) {
      const x = tr.ucl ? 'لقب دوري أبطال أوروبا' : tr.liga ? 'لقب الدوري' : tr.uel ? 'لقب الدوري الأوروبي' : 'لقب الدرجة الثانية';
      return chapter(arc, 'me4', { val: 0.9, mag: 3.5, pid: u.id, user: 1, big: true, inbox: true, ctx: Object.assign({}, ctx, { x }), n: 3 });
    }
    return chapter(arc, 'meS', { val, mag: 2.2, pid: u.id, user: 1, ctx, n: 2 });
  }
  A.onUserMove = (info) => {
    const arc = act().find((a) => a.ty === 'me');
    if (arc) arc.d.mv = { from: clubName(info.from), val: info.byRequest ? -0.3 : info.kind === 'loan' ? 0 : 0.4 };
  };
  A.onRetire = () => {
    const S = G.S, u = P(S.user), arc = act().find((a) => a.ty === 'me');
    if (!u || !arc || arc.d.f.me5) return 0;
    const n = chapter(arc, 'me5', { val: 0.5, mag: 3.5, pid: u.id, user: 1, big: true, inbox: true, ctx: K.ctxFor(u, { n: Math.max(1, (u.car || []).length) }), n: 3 });
    closeArc(arc, n ? 'done' : 'quiet');
    return n;
  };

  // ====================== المحرّك الأسبوعي ونهاية الموسم ======================
  A.weekly = (w) => {
    const S = G.S, s = store(), u = P(S.user);
    let n = 0, budget = 2;
    const use = (k) => { if (k) { n += k; budget--; } };
    // حكايتك تبدأ بعد مباراتين في أول موسم؛ في الحفظ القديم تبدأ مع نهاية الموسم (seasonMe)
    if (u && S.phase === 'season' && (u.car || []).length <= 1 && !act().some((a) => a.ty === 'me') && !s.dn.some((a) => a.ty === 'me') && K.stSum(u).ap >= 2) {
      const arc = spawnMe();
      if (arc) { const k = chapter(arc, 'me0', { val: 0.3, mag: 2, pid: u.id, user: 1, ctx: K.ctxFor(u), n: 2 }); if (!k) dropArc(arc); use(k); }
    }
    if (budget > 0 && w % 4 === 1) use(spawnRise());
    if (budget > 0 && w % 9 === 5) use(spawnVet());
    if (budget > 0 && w === 14) use(spawnRiv());
    act().slice().forEach((arc) => {
      if (budget <= 0) return;
      const k = arc.ty === 'rise' ? tickRise(arc) : arc.ty === 'vet' ? tickVet(arc) : arc.ty === 'me' ? tickMe(arc) : arc.ty === 'riv' ? tickRiv(arc) : 0;
      use(k);
    });
    return n;
  };
  A.seasonEnd = (row) => {
    const S = G.S, s = store();
    if (s.sd === S.season) return 0;
    s.sd = S.season;
    let n = 0;
    n += seasonMe(row);
    const riv = act().find((a) => a.ty === 'riv');
    if (riv) n += rivChapter(riv, false);
    n += seasonClubs();
    return n;
  };

  // ====================== واجهة للعرض ======================
  A.list = () => { const s = store(); return { act: s.act, dn: s.dn }; };
  A.get = (id) => { const s = store(); id = Number(id); return s.act.find((a) => a.id === id) || s.dn.find((a) => a.id === id) || null; };
  // الفصول المتبقية المحتملة (تلميح «ما التالي؟»)
  A.next = (arc) => {
    const T = TY[arc.ty], f = arc.d.f, out = [];
    T.kinds.forEach((k) => { if (!f[k] && k !== 'meS' && k !== 'me2i') out.push(KL[k]); });
    return out;
  };
  A.stance = (arc) => Object.keys(arc.sx || {}).map((o) => ({ o: Number(o), v: arc.sx[o] })).filter((x) => x.v !== 0).sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
  A.byArticle = (a) => (a && a.ar ? A.get(a.ar) : null);
})(window.G = window.G || {});
