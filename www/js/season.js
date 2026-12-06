/* season.js — منسّق المواسم: لعبة جديدة، التقويم، المباريات، الأسابيع، الجوائز، التجديد والاعتزال */
(function (G) {
  'use strict';
  const U = G.U, P = (id) => G.S.players[id], C = (id) => G.S.clubs[id];
  const Season = (G.Season = {});
  const LAST_WEEK = 39, WINTER_OPEN = 19, WINTER_CLOSE = 22;
  const DIFFS = G.DIFF_ORDER;

  Season.WINTER_OPEN = WINTER_OPEN; Season.WINTER_CLOSE = WINTER_CLOSE; Season.LAST_WEEK = LAST_WEEK;
  Season.label = (season) => { const y = G.CONFIG.startYear + season - 1; return y + '/' + String(y + 1).slice(2); };
  Season.userClub = () => C(P(G.S.user).club);
  Season.ligaIds = () => G.World.members(G.World.viewLg());
  Season.userInLiga = () => !!(G.S.league && G.S.league.table[P(G.S.user).club]); // هل يلعب نادي المستخدم في دوري محاكى هذا الموسم
  Season.userInUcl = () => !!(G.S.ucl && G.S.ucl.teams.indexOf(P(G.S.user).club) >= 0);
  Season.userInUel = () => !!(G.S.uel && G.S.uel.teams.indexOf(P(G.S.user).club) >= 0);
  // البطولة القارية التي يلعبها نادي اللاعب هذا الموسم: { k:'ucl'|'uel', mod, st, name, champ } أو null
  Season.euroOf = (clubId) => {
    const S = G.S, id = clubId || (S.user && P(S.user) ? P(S.user).club : null);
    if (S.ucl && S.ucl.teams.indexOf(id) >= 0) return { k: 'ucl', mod: G.Ucl, st: S.ucl, name: 'دوري أبطال أوروبا', short: 'دوري الأبطال', champ: 'بطل أوروبا' };
    if (S.uel && S.uel.teams.indexOf(id) >= 0) return { k: 'uel', mod: G.Uel, st: S.uel, name: 'الدوري الأوروبي', short: 'الدوري الأوروبي', champ: 'بطل الدوري الأوروبي' };
    return null;
  };
  Season.euroMod = (fix) => (fix && fix.comp === 'UEL' ? G.Uel : G.Ucl);

  // ---------- لعبة جديدة ----------
  // opts: name, nat, age, pos, h, w, foot, look, num, clubId, seed?, diff? (easy|normal|hard|legend)
  Season.newGame = (opts) => {
    U.seed(opts.seed || (Date.now() & 0x7fffffff));
    G.S = {
      v: 1, ver: G.CONFIG.saveVer, others: null, lgId: null, diff: DIFFS.indexOf(opts.diff) >= 0 ? opts.diff : 'normal', tour: 0, nextId: 1, season: 1, year: G.CONFIG.startYear, week: 0, phase: 'summer', user: null, clubs: {}, players: {}, free: [],
      league: null, ucl: null, uclTeams: [], uclHistory: [], inbox: [], offers: [], tlog: [], training: { focus: 'balanced', intensity: 'normal' },
      window: { open: true, kind: 'summer' }, matchLog: [], hist: [], errors: [], preLeft: 3, active: null, created: Date.now()
    };
    G.S.seed = G.rngState; // بذرة المسيرة (تُشتق منها «صدفة» الإعلام الثابتة دون استهلاك U.rnd)
    G.Players.initWorld();
    G.Players.createUser(opts);
    G.S.uclTeams = G.Ucl.qualify(null);
    G.S.uelTeams = G.Uel.qualify(null, G.S.uclTeams);
    G.Coach.decide();
    if (G.Media) G.Media.get();
    G.Inbox.add('news', 'مرحبًا في مسيرتك!', 'بدأتَ مسيرتك مع ' + G.C(opts.clubId).name + '. اكسب مكانك بالأداء والتدريب ثم ابدأ الموسم.');
    G.Save.save();
    return G.S;
  };

  // ---------- بدء الموسم ----------
  Season.canStart = () => {
    const S = G.S;
    if (S.userExpired) return { ok: false, msg: 'انتهى عقدك: جدّد أو وقّع مع نادٍ جديد أولًا' };
    return { ok: true };
  };
  Season.startSeason = () => {
    const S = G.S, c = Season.canStart();
    if (!c.ok) return c;
    if (S.phase !== 'summer') return { ok: false, msg: 'الموسم قيد التقدم' };
    Object.keys(S.clubs).forEach((id) => { if (!S.clubs[id].light) G.Transfers.fixSquad(S.clubs[id]); });
    if (G.Traits) G.safe(() => G.Traits.refreshAll(), 'traits'); // Build 28: قدرات النجوم (حتمية، بلا عشوائية)
    if (G.Director) G.safe(() => G.Director.init(), 'director'); // Build 28: مدير فني لكل نادٍ (حتمي)
    if (G.WorldRank) G.safe(() => G.WorldRank.init(), 'crkInit'); // Build 28: سمعة البداية لتقدير نوافذ التصنيف (قراءة فقط)
    G.World.startSeason(S.season); // جداول كل الدوريات (دوري المستخدم كاملًا والبقية مضغوطة)
    S.ucl = G.Ucl.setup(S.season, S.uclTeams);
    S.uel = S.uelTeams && S.uelTeams.length ? G.Uel.setup(S.season, S.uelTeams) : null; // Build 29: الدوري الأوروبي (حفظ قديم بلا uelTeams يبدأه من الموسم القادم)
    if (G.Cups) G.Cups.startSeason(S.season); // الكؤوس المحلية والسوبر (الأسبوع 1)
    S.week = 1; S.phase = 'season'; S.window = { open: false, kind: 'none' };
    S.offers = []; S.transferRequest = false; S.check = null; S.active = null;
    G.Coach.decide();
    G.Inbox.add('news', 'انطلاق موسم ' + Season.label(S.season), 'انطلق الموسم! ' + (Season.userInUcl() ? 'فريقك يشارك في دوري أبطال أوروبا.' : ''));
    G.Save.save();
    return { ok: true };
  };

  // التدريب في فترة الإعداد (3 أسابيع كحد أقصى)
  Season.preseason = () => {
    const S = G.S;
    if (S.phase !== 'summer' || S.preLeft <= 0) return null;
    S.preLeft--;
    if (G.Transfers.weekly) G.safe(() => { G.Transfers.weekly(); if (S.preLeft > 0) G.Transfers.generateOffers(0.8); }, 'tweekly'); // السوق الصيفي حيّ طوال فترة الإعداد
    const res = G.Training.week();
    const p = P(S.user);
    G.Stamina.preseason(p);
    G.Save.save();
    return res;
  };

  // ---------- مباريات اللاعب ----------
  Season.findFix = (id) => {
    const S = G.S;
    for (const rd of (S.league ? S.league.rounds : [])) for (const f of rd) if (f.id === id) return f;
    if (G.Cups && (id.indexOf('CUP') === 0 || id.indexOf('SUP') === 0)) return G.Cups.findFix(id);
    const uf = (S.ucl ? G.Ucl.allFixtures().find((f) => f.id === id) : null) || (S.uel && id.indexOf('UEL') === 0 ? G.Uel.allFixtures().find((f) => f.id === id) : null);
    return uf || (S.intl && G.Intl ? G.Intl.findFix(id) : null);
  };
  Season.userFixtures = (week) => {
    const S = G.S, club = P(S.user).club, out = [];
    if (G.Cups) G.Cups.userFixtures(week).forEach((f) => out.push(f)); // السوبر والكأس أولًا ثم الأبطال ثم الدوري
    if (S.ucl) G.Ucl.fixturesForWeek(week).forEach((f) => { if (f.h === club || f.a === club) out.push(f); });
    if (S.uel) G.Uel.fixturesForWeek(week).forEach((f) => { if (f.h === club || f.a === club) out.push(f); });
    if (S.league) G.League.roundFixtures(week).forEach((f) => { if (f.h === club || f.a === club) out.push(f); });
    return out;
  };
  Season.pending = () => {
    if (G.S.phase !== 'season') return null;
    return Season.userFixtures(G.S.week).find((f) => !f.played) || null;
  };
  Season.nextFixture = () => { // أقرب مباراة غير ملعوبة للاعب (للعرض)
    const S = G.S;
    for (let w = S.week; w <= LAST_WEEK; w++) { const f = Season.userFixtures(w).find((x) => !x.played); if (f) return Object.assign({}, f, { w }); }
    return null;
  };

  const optsFor = (fix) => (fix.comp === 'UCL' || fix.comp === 'UEL'
    ? { comp: 'uc', neutral: !!fix.neutral, ko: Season.euroMod(fix).koCtx(fix) }
    : fix.comp === 'CUP' || fix.comp === 'SUP' ? { comp: 'cp', neutral: !!fix.neutral, ko: { prevH: 0, prevA: 0 } }
      : { comp: 'lg' });

  Season.startMatch = (fixId) => {
    const S = G.S, fix = Season.findFix(fixId);
    if (!fix || fix.played) return null;
    if (fix.comp === 'NT') G.Intl.prepare(fix); else { if (fix.comp === 'CUP' || fix.comp === 'SUP') { G.World.ensureSquad(fix.h); G.World.ensureSquad(fix.a); } G.Coach.decide(); }
    const m = G.Live.create(fix, fix.comp === 'NT' ? G.Intl.matchOpts(fix) : optsFor(fix));
    S.active = { fixId, m };
    G.Save.save();
    return m;
  };

  // يحاكي كل مباريات الأسبوع ما عدا مباريات نادي اللاعب
  Season.simAIWeek = (week) => {
    const S = G.S, club = P(S.user).club;
    if (S.league) {
      G.League.roundFixtures(week).forEach((f) => {
        if (f.played || f.h === club || f.a === club) return;
        const sc = G.World.simMatch(f.h, f.a);
        G.League.record(f, sc[0], sc[1]);
      });
    }
    G.World.simWeek(week); // بقية دوريات العالم
    if (S.ucl) G.Ucl.fixturesForWeek(week).forEach((f) => {
      if (f.played || f.h === club || f.a === club) return;
      G.Ucl.simFixture(f);
    });
    if (S.uel) G.Uel.fixturesForWeek(week).forEach((f) => {
      if (f.played || f.h === club || f.a === club) return;
      G.Uel.simFixture(f);
    });
    if (G.Cups) G.Cups.simWeek(week, club); // الكؤوس المحلية والسوبر (بقية الأندية)
  };

  // اعتماد نتيجة مباراة المستخدم بعد انتهائها
  Season.commitUser = (m) => {
    const S = G.S, u = P(S.user), fix = Season.findFix(m.id);
    if (!fix) throw new Error('المباراة غير موجودة');
    if (fix.played) { S.active = null; return null; } // منع التكرار
    if (!m.done) throw new Error('المباراة لم تنتهِ');
    const res = m.result, comp = m.comp;
    const isNT = fix.comp === 'NT';
    if (fix.comp === 'LL') G.League.record(fix, m.score.h, m.score.a);
    else if (fix.comp === 'CUP' || fix.comp === 'SUP') G.Cups.record(fix, m.score.h, m.score.a, m.pens);
    else if (!isNT) Season.euroMod(fix).record(fix, m.score.h, m.score.a, m.pens); // مباريات المنتخب تُسجَّل في Intl.afterUserMatch
    // إحصائيات الجميع
    Object.keys(res.ratings).forEach((id) => {
      const ps = m.ps[id];
      G.Match.addStat(id, comp, res.mins[id], ps.g, ps.a, res.ratings[id]);
      const p = P(id);
      if (!p) return;
      if (ps.inj && !p.user) p.inj = Math.max(p.inj || 0, ps.inj);
      if (!p.user && ps.red) p.susp = Math.max(p.susp || 0, ps.direct ? 2 : 1);
    });
    // اللاعب المستخدم
    const ps = m.ps[u.id], mins = res.mins[u.id] || 0, rating = res.ratings[u.id];
    const my = m.side, other = my === 'h' ? 'a' : 'h';
    const summary = { fixId: fix.id, comp: fix.comp, season: S.season, week: S.week, h: m.h, a: m.a, score: m.score, pens: m.pens, mins, rating: rating || null, g: ps.g, as: ps.a, sh: ps.sh, sot: ps.sot, pas: ps.pas, pasOk: ps.pasOk, dr: ps.dr, drOk: ps.drOk, tk: ps.tk, tkOk: ps.tkOk, yel: ps.yel, red: ps.red, big: ps.big || 0, saves: ps.saves || 0, motm: res.motm === u.id, state: m.uState, userSide: my, et: !!m.et,
      events: m.ev.filter((e) => ['goal', 'red', 'yellow', 'inj', 'et', 'pens', 'sub'].indexOf(e.k) >= 0).slice(0, 40).map((e) => ({ lab: e.lab, k: e.k, txt: e.txt, me: e.p === u.id || e.p2 === u.id ? 1 : 0, s: e.s === my ? 1 : e.s ? 2 : 0 })) }; // me/s: للتمييز في تقرير المباراة فقط (s: 1 فريقك، 2 الخصم)
    if (mins > 0) {
      G.Stamina.afterMatch(u, mins); // جاهزية تنخفض بحسب الدقائق والجهد والأساس البدني (لا خصم ثابت)
      u.form.push(rating); if (u.form.length > 10) u.form.shift();
      G.Training.addXP(u, G.Training.matchXP(rating, mins) * (G.Growth ? G.Growth.xpMult(u) : 1)); // الزخم والزملاء النجوم يزيدان الخبرة
      u.cards.y += ps.yel; u.cards.r += ps.red;
      u.yel += ps.yel;
      if (ps.g >= 3) u.hattricks = (u.hattricks || 0) + 1;
      if (res.motm === u.id) u.motmN = (u.motmN || 0) + 1;
      u.maxRating = Math.max(u.maxRating || 0, rating || 0);
      u.maxOvr = Math.max(u.maxOvr || 0, u.ovr);
      if (u.yel >= 5) { u.susp = Math.max(u.susp, 1); u.yel = 0; summary.ban5 = true; }
      if (ps.red) u.susp = Math.max(u.susp, ps.direct ? U.int(2, 3) : 1);
    } else if (u.susp > 0) u.susp--; // أنهى مباراة إيقاف
    if (ps.inj) { const iw = Math.max(1, Math.round(ps.inj * G.diff().injLen)); u.inj = Math.max(u.inj, iw); summary.inj = iw; G.Injury.onUser(u, u.inj, 'match'); G.Inbox.add('injury', 'إصابة: ' + u.injInfo.name, 'أصبتَ في المباراة وستغيب ' + iw + ' أسبوعًا تقريبًا.' + (u.inj >= 3 ? ' اختر خطة التعافي من مركز القرارات.' : '')); }
    if (G.Growth && mins > 0) { summary.gro = G.safe(() => G.Growth.afterMatch(u, summary, ps), 'growth') || null; }
    if (G.Locker && !isNT && mins > 0) G.safe(() => G.Locker.after(u, summary, ps), 'locker'); // علاقة الزملاء
    if (!isNT) G.Coach.afterMatch(u, rating || 6.4, mins, !!m.uTired); // ثقة مدرب النادي لا تتأثر بمباريات المنتخب
    u.trainingMinutes = 0;
    S.matchLog.unshift(summary); if (S.matchLog.length > 60) S.matchLog.length = 60;
    S.lastMatch = summary;
    S.active = null;
    G.Players.refresh(u);
    if (G.Media) G.safe(() => G.Media.afterMatch(summary), 'media');
    if (G.Agent) G.safe(() => G.Agent.payMatch(summary), 'agent');
    if (G.Press) G.safe(() => G.Press.afterMatch(summary), 'press');
    if (fix.comp === 'CUP' || fix.comp === 'SUP') G.Cups.afterUser(fix, summary);
    if (isNT) G.Intl.afterUserMatch(fix, m);
    else { Season.simAIWeek(S.week); G.Ucl.advanceAll(); G.Uel.advanceAll(); if (G.Cups) G.Cups.advanceAll(); Season.validateAll(); }
    G.Save.save();
    return summary;
  };

  Season.simUserMatch = (fixId) => {
    const m = Season.startMatch(fixId);
    if (!m) return null;
    G.Live.simulate(m);
    return Season.commitUser(m);
  };

  Season.validateAll = () => {
    const S = G.S;
    let errs = [];
    if (S.league) errs = errs.concat(G.League.validate());
    if (S.ucl) errs = errs.concat(G.Ucl.validate());
    if (S.uel) errs = errs.concat(G.Uel.validate());
    if (G.Cups) errs = errs.concat(G.Cups.validate());
    if (errs.length && S.league) { G.League.rebuild(); errs = G.League.validate().concat(S.ucl ? G.Ucl.validate() : []).concat(S.uel ? G.Uel.validate() : []).concat(G.Cups ? G.Cups.validate() : []); }
    S.check = { ok: errs.length === 0, errs, t: Date.now() };
    return S.check;
  };

  // ---------- إنهاء الأسبوع ----------
  Season.advanceWeek = () => {
    const S = G.S;
    if (S.phase !== 'season') return { ok: false, msg: 'لا يوجد أسبوع نشط' };
    if (S.active) return { ok: false, msg: 'لديك مباراة جارية — أنهِها أولًا' };
    const pend = Season.pending();
    if (pend) return { ok: false, msg: 'لم تُلعب مباراة هذا الأسبوع بعد' };
    const u = P(S.user), w = S.week;
    const playedThisWeek = Season.userFixtures(w).length;
    Season.simAIWeek(w);
    G.Ucl.advanceAll(); G.Uel.advanceAll();
    if (G.Cups) G.Cups.advanceAll();
    Season.validateAll();
    const tr = G.Training.week();
    // الإصابات والإيقافات
    const uInjBefore = u.inj || 0;
    Object.keys(S.players).forEach((id) => { const p = S.players[id]; if (p.inj > 0) p.inj--; });
    G.Injury.tick(u, uInjBefore);
    if (u.susp > 0 && playedThisWeek === 0) { /* يبقى الإيقاف حتى مباراة قادمة */ }
    Object.keys(S.players).forEach((id) => { const p = S.players[id]; if (!p.user && p.susp > 0) p.susp--; });
    if (tr.attrUps.length) G.Inbox.add('training', 'تطور من التدريب', 'تحسّنت سماتك: ' + tr.attrUps.map((k) => G.Players.ATTR_AR[k]).join('، ') + '.');
    if (tr.ups) G.Inbox.add('training', 'مستوى جديد', 'ارتقيتَ إلى مستوى جديد وحصلتَ على ' + tr.ups + ' نقطة تطوير. أنفقها من صفحة التدريب.');
    if (tr.injured) { G.Injury.onUser(u, u.inj, 'training'); G.Inbox.add('injury', 'إصابة تدريب: ' + u.injInfo.name, 'أصبتَ أثناء التدريب المكثف — عليك الراحة.'); }
    // انتقال الأسبوع
    S.week++;
    const msgs = [];
    if (S.week === WINTER_OPEN) {
      S.window = { open: true, kind: 'winter' };
      G.Transfers.aiWindow('winter');
      G.Transfers.generateOffers(1.3); G.Transfers.generateLoanOffers();
      G.Inbox.add('news', 'فتح سوق الانتقالات الشتوي', 'تُفتح النافذة حتى الأسبوع ' + (WINTER_CLOSE - 1) + '. تفقّد عروضك.');
    } else if (S.window && S.window.open && S.window.kind === 'winter') {
      if (S.week >= WINTER_CLOSE) { S.window = { open: false, kind: 'none' }; S.offers = []; G.Inbox.add('news', 'إغلاق السوق', 'أُغلقت نافذة الانتقالات الشتوية.'); }
      else G.Transfers.generateOffers(1);
    }
    if (S.offers.length) S.offers = S.offers.filter((o) => o.expires == null || o.expires >= S.week || o.type === 'free');
    if (G.Transfers.weekly) G.safe(() => G.Transfers.weekly(), 'tweekly');
    u.trust = U.clamp(u.trust + (50 - u.trust) * 0.04, 0, 100); // ميل بطيء نحو الحياد
    if (G.Locker) G.safe(() => G.Locker.weekly(), 'locker');
    u.val = G.Players.value(u);
    if (G.Media) G.safe(() => G.Media.weekly(), 'media');
    if (G.Money) G.safe(() => G.Money.week(), 'money');
    if (G.BD) G.safe(() => G.BD.weekly(S.week - 1), 'bd');
    if (G.Press) G.safe(() => G.Press.weekly(S.week - 1), 'press');
    if (G.Story) G.safe(() => G.Story.weekly(), 'story');
    if (S.week > LAST_WEEK) { Season.endSeason(); }
    else G.Coach.decide();
    G.Save.save();
    return { ok: true, training: tr };
  };

  // وضع التشغيل التلقائي للأسبوع (يحاكي مباريات المستخدم بدلًا منه)
  Season.autoWeek = () => {
    const S = G.S;
    if (S.active) { G.Live.simulate(S.active.m); Season.commitUser(S.active.m); }
    let g = 0, f;
    while ((f = Season.pending()) && g++ < 4) Season.simUserMatch(f.id);
    return Season.advanceWeek();
  };

  // ---------- الإحصائيات والجوائز ----------
  Season.statOf = (p, comp) => { const s = p.st[comp] || [0, 0, 0, 0, 0]; return { apps: s[0], g: s[1], a: s[2], avg: s[0] ? s[3] / s[0] : 0, min: s[4] }; };

  Season.awards = () => {
    const S = G.S, everyone = Object.values(S.players).filter((p) => p.club);
    const inL = {}; S.league.clubs.forEach((id) => { inL[id] = true; });
    const all = everyone.filter((p) => inL[p.club]); // جوائز الدوري تخص لاعبي دوري المستخدم؛ أما أفضل لاعب في الأبطال فعالمي
    const pick = (list, score, minApps, comp) => {
      const cand = list.filter((p) => p.st[comp][0] >= minApps);
      cand.sort((a, b) => score(b) - score(a));
      return cand[0] || null;
    };
    const lg = (p) => Season.statOf(p, 'lg');
    const uc = (p) => Season.statOf(p, 'uc');
    const champ = G.League.sorted()[0];
    const pos = (id) => G.League.position(id);
    const best = pick(all, (p) => lg(p).avg + (lg(p).g + lg(p).a) * 0.03 + (21 - pos(p.club)) * 0.02, 22, 'lg');
    const scorer = pick(all, (p) => lg(p).g + lg(p).a * 0.001 - lg(p).min * 1e-6, 1, 'lg');
    const assist = pick(all, (p) => lg(p).a + lg(p).g * 0.001, 1, 'lg');
    const ex = S.ucl ? S.ucl.exit : {};
    const bonus = { winner: 1.0, final: 0.6, sf: 0.4, qf: 0.2 };
    const inUcl = {}; (S.ucl ? S.ucl.teams : []).forEach((id) => { inUcl[id] = true; });
    const uclBest = pick(everyone.filter((p) => inUcl[p.club]), (p) => uc(p).avg + (uc(p).g + uc(p).a) * 0.05 + (bonus[ex[p.club]] || 0), 4, 'uc');
    const young = pick(all.filter((p) => p.age <= 21), (p) => lg(p).avg + (lg(p).g + lg(p).a) * 0.03, 12, 'lg');
    const mk = (type, p, val) => (p ? { type, pid: p.id, name: p.n, club: p.club, value: val, user: !!p.user } : null);
    const out = [
      mk('player', best, best && lg(best).avg.toFixed(2)), mk('scorer', scorer, scorer && lg(scorer).g),
      mk('assist', assist, assist && lg(assist).a), mk('ucl', uclBest, uclBest && uc(uclBest).avg.toFixed(2)),
      mk('young', young, young && lg(young).avg.toFixed(2))
    ].filter(Boolean);
    return { list: out, champion: champ };
  };
  Season.AWARD_AR = { player: 'أفضل لاعب في الموسم', scorer: 'هداف الدوري', assist: 'أفضل صانع أهداف', ucl: 'أفضل لاعب في دوري الأبطال', young: 'أفضل لاعب شاب' };

  // ---------- نهاية الموسم ----------
  Season.endSeason = () => {
    const S = G.S, u = P(S.user);
    G.Ucl.advanceAll(); G.Uel.advanceAll();
    if (G.Cups) { G.Cups.advanceAll(); G.safe(() => G.Cups.onSeasonEnd(), 'cups'); } // أبطال الكؤوس والسوبر يُؤرشفون قبل تصفير الموسم
    const aw = Season.awards();
    const table = G.League.sorted();
    const ucl = S.ucl, uel = S.uel;
    const lgS = Season.statOf(u, 'lg'), ucS = Season.statOf(u, 'uc');
    const uClub = u.club;
    const lgId = S.league.lg || 'ESP1', lgTop = (G.LEAGUES[lgId] || G.LEAGUES.ESP1).tier === 1;
    const champ = aw.champion === uClub && lgS.apps >= 10 && !!C(uClub).lg;
    const trophies = { liga: lgTop && champ, d2: !lgTop && champ, ucl: !!(ucl && ucl.winner === uClub && ucS.apps >= 3), uel: !!(uel && uel.winner === uClub && ucS.apps >= 3) };
    const TR = G.Trophies;
    if (TR) { // سجل البطولات: الدوري والأبطال (الكأس والسوبر يُسجَّلان لحظة حسمهما في cups.js) + وصافة الدوري والأبطال
      const pos2 = G.League.sorted().indexOf(uClub) + 1;
      if (trophies.liga) TR.add(u, 'liga', { c: uClub, x: lgId }); if (trophies.d2) TR.add(u, 'd2', { c: uClub, x: lgId });
      if (trophies.ucl) TR.add(u, 'ucl', { c: uClub });
      else if (ucl && ucl.exit && ucl.exit[uClub] === 'final' && ucS.apps >= 3) TR.add(u, 'ucl', { c: uClub, r: 'f' });
      if (trophies.uel) TR.add(u, 'uel', { c: uClub });
      else if (uel && uel.exit && uel.exit[uClub] === 'final' && ucS.apps >= 3) TR.add(u, 'uel', { c: uClub, r: 'f' });
      if (!champ && pos2 === 2 && lgS.apps >= 10 && !u.parentPays && !!C(uClub).lg) TR.add(u, lgTop ? 'liga' : 'd2', { c: uClub, x: lgId, r: 'f' });
      trophies.cup = TR.won(u, S.season, 'cup'); trophies.sup = TR.won(u, S.season, 'sup');
    }
    const mine = aw.list.filter((a) => a.user).map((a) => a.type);
    const row = {
      season: S.season, label: Season.label(S.season), club: uClub, lgId, age: u.age, ovrStart: S.seasonStartOvr || u.ovr, ovrEnd: u.ovr,
      lg: lgS, uc: ucS, cp: Season.statOf(u, 'cp'), pos: G.League.sorted().indexOf(uClub) + 1, trophies, awards: mine, loan: !!u.parentPays,
      ucExit: ucl && ucl.exit && ucl.exit[uClub] ? ucl.exit[uClub] : uel && uel.exit && uel.exit[uClub] ? uel.exit[uClub] : null, ucK: uel && uel.teams.indexOf(uClub) >= 0 ? 'UEL' : (ucl && ucl.teams.indexOf(uClub) >= 0 ? 'UCL' : null), val: u.val, wage: u.ct.w
    };
    u.car.push(row);
    mine.forEach((t) => u.awards.push({ season: S.season, type: t }));
    if (G.Growth && mine.length) G.safe(() => G.Growth.onAwards(u, mine), 'growth');
    u.trophies = u.trophies || { liga: 0, ucl: 0 };
    if (trophies.liga) u.trophies.liga++;
    if (trophies.d2) u.trophies.d2 = (u.trophies.d2 || 0) + 1;
    if (trophies.ucl) u.trophies.ucl++;
    if (trophies.uel) u.trophies.uel = (u.trophies.uel || 0) + 1;
    S.hist.push({ season: S.season, label: row.label, lgId, champs: G.World.champions(), top3: (() => { const o = {}; G.World.order().forEach((lg) => { if (G.World.complete(lg)) o[lg] = G.World.sortedOf(lg).slice(0, 3); }); return o; })(), champion: aw.champion, uclWinner: ucl ? ucl.winner : null, scorer: aw.list.find((a) => a.type === 'scorer') || null, awards: aw.list });
    if (ucl) { S.uclHistory.push({ season: S.season, winner: ucl.winner, exit: ucl.exit }); }
    if (uel) { (S.uelHistory = S.uelHistory || []).push({ season: S.season, winner: uel.winner, exit: uel.exit }); }
    if (G.Media) G.safe(() => G.Media.seasonEnd(row), 'media');
    if (G.Money) G.safe(() => G.Money.seasonEnd(), 'money');
    S.summary = { row, awards: aw.list, champion: aw.champion, table: table.map((id) => ({ id, ...S.league.table[id] })), uclWinner: ucl ? ucl.winner : null, uelWinner: uel ? uel.winner : null };
    if (G.Press) G.safe(() => G.Press.seasonEnd(row), 'press');
    mine.forEach((t) => G.Inbox.add('award', 'جائزة: ' + Season.AWARD_AR[t], 'فزتَ بجائزة ' + Season.AWARD_AR[t] + ' لموسم ' + row.label + '! 🏆'));
    if (trophies.liga) G.Inbox.add('award', 'بطل الدوري!', 'توّجتَ مع ' + C(uClub).name + ' بلقب ' + G.leagueName(lgId) + '.');
    if (trophies.d2) G.Inbox.add('award', 'بطل الدرجة الثانية!', 'توّجتَ مع ' + C(uClub).name + ' بلقب ' + G.leagueName(lgId) + ' وصعد الفريق إلى الدوري الأعلى.');
    if (trophies.ucl) G.Inbox.add('award', 'بطل أوروبا!', 'توّجتَ مع ' + C(uClub).name + ' بلقب دوري أبطال أوروبا! 🌟');
    if (trophies.uel) G.Inbox.add('award', 'بطل الدوري الأوروبي!', 'توّجتَ مع ' + C(uClub).name + ' بلقب الدوري الأوروبي! 🏅');
    S.phase = 'end';
    S.window = { open: false, kind: 'none' };
    if (G.BD) G.safe(() => G.BD.seasonEnd(), 'bd');         // إغلاق موسم الكرة الذهبية (حُسم الدوري والأبطال)
    if (G.Intl) G.safe(() => G.Intl.onSeasonEnd(), 'intl'); // كأس العالم/آسيا في صيف نهاية الموسم عند حلول موعدها
    if (G.BD) G.safe(() => G.BD.tryFinalize(), 'bd');       // الحفل فورًا إن لم تكن هناك بطولة منتخبات معلّقة
    G.Save.save();
  };

  // الألقاب: المفتاح، الرمز، الاسم (liga/d2 يُعرَضان باسم الدوري الفعلي)
  Season.TROPHY_DEFS = [['liga', '🥇', 'بطل الدوري'], ['d2', '🥈', 'بطل الدرجة الثانية'], ['cup', '🏆', 'الكأس المحلية'], ['sup', '🛡️', 'السوبر'], ['ucl', '🌟', 'دوري أبطال أوروبا'], ['uel', '🏅', 'الدوري الأوروبي'], ['wc', '🌍', 'كأس العالم'], ['ac', '🏅', 'كأس آسيا'], ['bd', '👑', 'الكرة الذهبية']];
  Season.trophyTotal = (t) => ['liga', 'd2', 'cup', 'sup', 'ucl', 'wc', 'ac'].reduce((s, k) => s + ((t || {})[k] || 0), 0);
  Season.canRetire = () => P(G.S.user).age >= 30;
  // v4: نهاية المسيرة — الجسد يتراجع بعد 35، العروض تضعف بعد 36، ومن يُنهي موسمًا بعمر retireForcedAge يعتزل (لا لاعب بعمر 49)
  Season.RETIRE = { hint: 35, soft: 38, forced: (G.CONFIG && G.CONFIG.retireForcedAge) || 41 };
  Season.retirePlan = () => {
    const a = P(G.S.user).age, R = Season.RETIRE;
    return { age: a, stage: a >= R.forced ? 3 : a >= R.soft ? 2 : a >= R.hint ? 1 : 0, forcedAge: R.forced, lastSeason: a >= R.forced, seasonsLeft: Math.max(0, R.forced - a) };
  };
  // الإرث: أرقام المسيرة الحقيقية فقط؛ الدرجة صيغة معلنة (لا حظّ ولا تجميل)
  Season.legacy = () => {
    const u = P(G.S.user), tot = Season.careerTotals(), car = u.car || [], tr = u.trophies || {};
    const bd = u.bdCar || [], bdWins = bd.filter((x) => x.r === 1).length, bdTop3 = bd.filter((x) => x.r <= 3).length;
    const peak = Math.max(u.ovr, u.maxOvr || 0, ...car.map((r) => r.ovrEnd || 0));
    const clubs = Object.keys((u.hist || []).reduce((o, h) => { if (h.club) o[h.club] = 1; if (h.from) o[h.from] = 1; return o; }, {})).length || 1;
    const titles = (tr.liga || 0) * 3 + (tr.d2 || 0) * 1 + (tr.ucl || 0) * 5 + (tr.uel || 0) * 2.5 + (tr.cup || 0) * 1.5 + (tr.sup || 0) * 0.5 + (tr.wc || 0) * 6 + (tr.ac || 0) * 3;
    const score = Math.round((titles + bdWins * 8 + (bdTop3 - bdWins) * 2 + tot.g / 50 + tot.a / 80 + Math.max(0, peak - 78) * 0.6 + car.length / 6) * 10) / 10;
    const tier = score >= 45 ? ['👑', 'أسطورة اللعبة'] : score >= 28 ? ['🌟', 'نجم عالمي'] : score >= 15 ? ['⭐', 'لاعب كبير'] : score >= 6 ? ['🎽', 'لاعب محترف جيد'] : ['🧢', 'لاعب عادي'];
    return { score, icon: tier[0], tier: tier[1], peak, bdWins, bdTop3, clubs, titles: tot.titles, goals: tot.g, assists: tot.a, apps: tot.apps, seasons: car.length, nt: tot.nt };
  };
  Season.retire = (forced) => {
    const S = G.S, u = P(S.user);
    if (!forced) {
      if (!Season.canRetire()) return { ok: false, msg: 'لا يمكنك الاعتزال قبل سن 30' };
      if (S.phase === 'season') return { ok: false, msg: 'الاعتزال متاح في نهاية الموسم أو في الصيف فقط' };
    }
    S.phase = 'retired';
    S.retiredAt = { season: S.season, age: u.age, forced: !!forced };
    if (G.Press && G.Press.onRetire) G.safe(() => G.Press.onRetire(), 'press');
    if (G.Story && G.Story.onRetire) G.safe(() => G.Story.onRetire(), 'story');
    G.Save.save();
    return { ok: true };
  };

  // ---------- الانتقال للموسم التالي ----------
  Season.rollover = () => {
    const S = G.S;
    if (S.phase !== 'end') return { ok: false, msg: 'الموسم لم ينتهِ بعد' };
    if (S.intl && !S.intl.done) return { ok: false, msg: 'بطولة المنتخبات لم تنتهِ بعد — العبها أو حاكِها أولًا' };
    if (G.BD) G.safe(() => G.BD.tryFinalize(), 'bd'); // أمان: الحفل لا يضيع إن لم يُجرَ بعد
    if (G.Intl) G.Intl.archive();
    if (G.WorldRank) G.safe(() => G.WorldRank.archive(S.year, S.season), 'worldrank'); // Build 26: أرشفة التصنيف العالمي (قراءة فقط)
    if (G.Director) G.safe(() => G.Director.review(S.season), 'director'); // Build 28: إقالة/تقاعد وتعيين مديرين (حتمي بلا عشوائية؛ قبل تصفير الجداول)
    const u = P(S.user);
    if (u.age >= Season.RETIRE.forced) { // v4: الموسم الأخير الإجباري — تنتهي المسيرة بدل موسم جديد
      G.Inbox.add('news', 'اعتزال ' + u.n, 'أنهى ' + u.n + ' موسمه الأخير بعمر ' + u.age + ' عامًا وأعلن اعتزاله بعد مسيرة ' + (u.car || []).length + ' مواسم.');
      Season.retire(true);
      return { ok: true, retired: true, forced: true };
    }
    const lgAvg = Season.statOf(u, 'lg'), ucAvg = Season.statOf(u, 'uc'), cpAvg = Season.statOf(u, 'cp');
    const info = { apps: lgAvg.apps + ucAvg.apps + cpAvg.apps };
    const tot = info.apps;
    info.avg = tot ? (lgAvg.avg * lgAvg.apps + ucAvg.avg * ucAvg.apps + cpAvg.avg * cpAvg.apps) / tot : 6.4;
    // 1) النمو
    Object.keys(S.players).forEach((id) => { const p = S.players[id]; if (!p.user) G.Training.growAI(p); });
    const gr = G.Training.growUser(u, info);
    // 2) العمر والاعتزال والعقود
    Object.keys(S.players).forEach((id) => { S.players[id].age++; });
    G.Transfers.retireOld();
    if (G.Traits) G.safe(() => G.Traits.refreshAll(), 'traits'); // بعد النمو والعمر: تظهر قدرات النجوم الجدد وتزول من المتراجعين
    const expired = G.Transfers.rollContracts();
    G.Transfers.seasonFinance();
    if (G.Agent) G.safe(() => G.Agent.seasonEnd(), 'agent');
    // 3) تصفير الإحصاءات
    G.safe(() => G.World.clubDynamics(), 'repDyn'); // v4: سمعة الأندية تتحرك بنتائج الموسم (قبل الصعود/الهبوط)
    const orders = G.World.uclOrders(); // ترتيب الدوريات الكبرى لتحديد مقاعد الأبطال
    const moves = G.World.promoRel();   // الصعود والهبوط (بعد حفظ الترتيب)
    S.lastMoves = moves;
    Object.keys(S.players).forEach((id) => {
      const p = S.players[id];
      p.st = { lg: [0, 0, 0, 0, 0], uc: [0, 0, 0, 0, 0], nt: [0, 0, 0, 0, 0] };
      p.yel = 0; p.susp = 0; p.inj = Math.max(0, (p.inj || 0) - 6);
      G.Players.refresh(p);
    });
    G.Stamina.summerRest(u); u.form = []; u.gain = {}; u.prog = {}; // راحة الصيف: جاهزية ≥88 وتغيّر الأساس البدني بالعمر
    if (G.Growth) G.Growth.newSeason(u);
    // 4) التأهل لدوري الأبطال للموسم القادم
    S.uclTeams = G.Ucl.qualify(orders);
    S.uelTeams = G.Uel.qualify(orders, S.uclTeams); // Build 29
    moves.forEach((m) => {
      const mine = C(u.club) ? u.club : null;
      if (m.rel.indexOf(mine) >= 0) G.Inbox.add('news', 'هبوط ناديك', C(mine).name + ' هبط إلى ' + G.leagueName(m.low) + '. يمكنك البقاء لقيادة العودة أو البحث عن نادٍ أكبر في نافذة الصيف.');
      if (m.pro.indexOf(mine) >= 0) G.Inbox.add('news', 'صعود ناديك!', C(mine).name + ' صعد إلى ' + G.leagueName(m.top) + '. تحدٍّ جديد أمامك.');
    });
    // 5) نافذة الصيف وانتقالات الذكاء الاصطناعي
    S.season++; S.year++; S.week = 0; S.phase = 'summer'; S.preLeft = 3;
    S.window = { open: true, kind: 'summer' }; S.offers = []; S.transferRequest = false;
    S.league = null; S.others = null; S.ucl = null; S.uel = null; S.cups = null; S.active = null; S.lastMatch = null;
    G.World.lightenAll(); // أندية الدرجة الثانية خارج دوريك تعود خفيفة (تُباع نجومها) ليبقى الحفظ صغيرًا
    G.Transfers.aiWindow('summer');
    Object.keys(S.clubs).forEach((id) => G.Transfers.fixSquad(S.clubs[id]));
    G.World.pruneFree();
    G.Players.refresh(u);
    S.seasonStartOvr = u.ovr;
    // 6) رسائل المستخدم
    G.Inbox.add('news', 'ملخص تطورك', 'تقييمك ' + gr.from + ' ← ' + gr.to + '. ' + (gr.note ? gr.note + '.' : '') + ' عمرك الآن ' + u.age + '.');
    S.userExpired = !!expired;
    if (expired) {
      G.Transfers.freeAgentOffers();
      G.Inbox.add('contract', 'انتهى عقدك', 'انتهى عقدك مع ' + C(u.club).name + '. اختر بين التجديد أو التوقيع مع نادٍ جديد كلاعب حر.');
    } else {
      G.Transfers.generateOffers(1.5); G.Transfers.generateLoanOffers();
    }
    G.Coach.decide();
    G.Save.save();
    return { ok: true, growth: gr, expired };
  };


  // مجاميع المسيرة
  Season.careerTotals = () => {
    const u = P(G.S.user), t = { apps: 0, g: 0, a: 0, seasons: u.car.length, liga: 0, ucl: 0, avgSum: 0, avgN: 0 };
    u.car.forEach((r) => {
      t.apps += r.lg.apps + r.uc.apps; t.g += r.lg.g + r.uc.g; t.a += r.lg.a + r.uc.a;
      if (r.cp) { t.apps += r.cp.apps; t.g += r.cp.g; t.a += r.cp.a; if (r.cp.apps) { t.avgSum += r.cp.avg * r.cp.apps; t.avgN += r.cp.apps; } }
      if (r.lg.apps) { t.avgSum += r.lg.avg * r.lg.apps; t.avgN += r.lg.apps; }
      if (r.uc.apps) { t.avgSum += r.uc.avg * r.uc.apps; t.avgN += r.uc.apps; }
    });
    const cur = Season.statOf(u, 'lg'), cu = Season.statOf(u, 'uc'), cc = Season.statOf(u, 'cp');
    t.apps += cur.apps + cu.apps; t.g += cur.g + cu.g; t.a += cur.a + cu.a;
    t.apps += cc.apps; t.g += cc.g; t.a += cc.a; if (cc.apps) { t.avgSum += cc.avg * cc.apps; t.avgN += cc.apps; }
    t.nt = { apps: 0, g: 0, a: 0 };
    (u.ntCar || []).forEach((e) => { t.nt.apps += e.apps; t.nt.g += e.g; t.nt.a += e.a; if (e.apps) { t.avgSum += e.avg * e.apps; t.avgN += e.apps; } });
    t.apps += t.nt.apps; t.g += t.nt.g; t.a += t.nt.a;
    t.avg = t.avgN ? t.avgSum / t.avgN : 0;
    t.liga = (u.trophies || {}).liga || 0; t.ucl = (u.trophies || {}).ucl || 0; t.titles = Season.trophyTotal(u.trophies);
    return t;
  };
})(window.G = window.G || {});
