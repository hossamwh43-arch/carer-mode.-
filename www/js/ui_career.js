/* ui_career.js — مسيرتي (جدول المواسم والأندية)، الإحصائيات والإنجازات والجوائز، والإعدادات (تصدير/استيراد/إعادة ضبط) */
(function (G) {
  'use strict';
  const UI = G.UI, U = G.U, esc = UI.esc;
  const me = () => G.S.players[G.S.user];

  // الرسائل («صندوقي») انتقلت إلى ui_news.js

  // ---------- مسيرتي ----------
  const trophyIcons = (t) => G.Season.TROPHY_DEFS.filter((d) => (t || {})[d[0]]).map((d) => d[1]).join('');
  function profileCard(p) {
    const tot = G.Season.careerTotals();
    return '<div class="card hl"><div class="row">' + UI.avatar(p.look, p.club, 78, p.n) + '<div class="grow"><h3 style="margin:0">' + esc(p.n) + '</h3><div class="mut sm">' + UI.natName(p.nat) + ' · ' + G.POS_AR[p.pos] + ' · ' + p.age + ' سنة</div><div class="mut sm">' + p.h + ' سم · ' + p.w + ' كغ · القدم ' + (p.foot === 'R' ? 'اليمنى' : 'اليسرى') + '</div><div>' + UI.clubTag(p.club, 20) + ' <span class="mut sm">#' + p.num + '</span></div></div><div class="ovr ' + UI.tierCls(p) + '">' + p.ovr + '</div></div>' +
      '<div class="grid3" style="margin-top:12px"><div class="stat"><b>' + tot.apps + '</b><small>مباراة</small></div><div class="stat"><b>' + tot.g + '</b><small>هدف</small></div><div class="stat"><b>' + tot.a + '</b><small>صناعة</small></div>' +
      '<div class="stat"><b>' + (tot.avg ? tot.avg.toFixed(2) : '—') + '</b><small>متوسط التقييم</small></div><div class="stat"><b>' + tot.seasons + '</b><small>مواسم كاملة</small></div><div class="stat"><b>' + tot.titles + '</b><small>ألقاب</small></div></div></div>';
  }

  // خلية المنتخب في جدول المواسم: بطولة السنة التي تنتهي بهذا الموسم (إن شارك اللاعب فيها)
  function ntCell(p, r) {
    const y = G.Intl ? G.Intl.endYear(r.season) : 0, e = (p.ntCar || []).find((x) => x.y === y);
    return e && e.q ? (e.apps || 0) + '/' + e.g + '/' + e.a : '<span class="mut">—</span>';
  }
  function seasonsTable(p) {
    const rows = p.car.slice();
    const cur = { season: G.S.season, label: G.Season.label(G.S.season) + ' ⏳', club: p.club, age: p.age, ovrStart: G.S.seasonStartOvr || p.ovr, ovrEnd: p.ovr, lg: G.Season.statOf(p, 'lg'), uc: G.Season.statOf(p, 'uc'), cp: G.Season.statOf(p, 'cp'), pos: G.S.league ? G.League.position(p.club) : 0, trophies: {} };
    if (G.S.phase !== 'retired' && G.S.phase !== 'end') rows.push(cur);
    if (!rows.length) return '<div class="card mut c">ستظهر مواسمك هنا.</div>';
    // بطاقة لكل موسم (v4): لا جدول عريض ولا تمرير أفقي على أي عرض
    const cell = (lab, v) => '<div class="ssn-c"><span class="ssn-l">' + lab + '</span><b class="ssn-v">' + v + '</b></div>';
    const trio = (x) => x ? '<i><small>م</small>' + (x.apps || 0) + '</i><i><small>ه</small>' + (x.g || 0) + '</i><i><small>ص</small>' + (x.a || 0) + '</i>' : '<span class="mut">—</span>';
    const nt = (r) => { const y = G.Intl ? G.Intl.endYear(r.season) : 0, e = (p.ntCar || []).find((q) => q.y === y); return e && e.q ? trio({ apps: e.apps, g: e.g, a: e.a }) : '<span class="mut">—</span>'; };
    return rows.slice().reverse().map((r) => {
        const tr = trophyIcons(r.trophies || {}) + ((r.awards || []).length ? '🎖️' : '');
        return '<div class="card ssn' + (r === cur ? ' now' : '') + '"><div class="ssn-h"><b class="ssn-s">' + r.label + '</b><span class="ssn-cl">' + esc(UI.cname(r.club)) + (r.loan ? ' · إعارة' : '') + '</span>' + (tr ? '<span class="ssn-tr">' + tr + '</span>' : '') + '</div>' +
          '<div class="ssn-m"><span>عمر <b>' + r.age + '</b></span><span>التقييم <b>' + r.ovrStart + '→' + r.ovrEnd + '</b></span>' + (r.pos ? '<span>المركز <b>' + r.pos + '</b></span>' : '') + '</div>' +
          '<div class="ssn-g">' + cell('الدوري', trio(r.lg)) + cell(r.ucK === 'UEL' ? 'الأوروبي' : 'الأبطال', trio(r.uc)) + cell('الكأس', r.cp ? trio(r.cp) : '<span class="mut">—</span>') + cell('المنتخب', nt(r)) + '</div></div>';
      }).join('');
  }

  UI.legacyCard = () => {
    const L = G.Season.legacy(), ra = G.S.retiredAt || {};
    const k = (l, v) => '<div class="stat"><b>' + v + '</b><small>' + l + '</small></div>';
    return '<div class="card"><h3>' + L.icon + ' إرثك: ' + L.tier + '</h3><div class="grid3">' + k('مباراة', L.apps) + k('هدف', L.goals) + k('صناعة', L.assists) + k('لقب', L.titles) + k('أعلى تقييم', L.peak) + k('نوادٍ', L.clubs) + '</div>' +
      (L.bdWins || L.bdTop3 ? '<div class="kv" style="margin-top:8px"><span>🏅 الكرة الذهبية</span><b>' + (L.bdWins ? L.bdWins + ' فوز · ' : '') + 'بين الثلاثة الأوائل ' + L.bdTop3 + ' مرة</b></div>' : '') +
      (ra.forced ? '<div class="sm mut" style="margin-top:8px">اعتزال إجباري ببلوغ الموسم الأخير المسموح.</div>' : '') +
      '<p class="sm mut" style="margin:10px 0 0">درجة الإرث ' + L.score + ' = الألقاب (دوري×3، أبطال×5، كأس×1.5، منتخب…) + الكرة الذهبية×8 + أهدافك/50 + صناعاتك/80 + ما فوق 78 من أعلى تقييم×0.6 + المواسم/6. تُحسب من أرقامك الفعلية فقط.</p></div>';
  };

  UI.screens.career = () => {
    const S = G.S, p = me();
    let h = '';
    if (S.phase === 'retired') {
      const tot = G.Season.careerTotals();
      h += '<div class="card hl c"><div style="font-size:46px">🏁</div><h2>اعتزلتَ كرة القدم</h2><p class="mut">في الموسم ' + G.Season.label(S.retiredAt.season) + ' بعمر ' + S.retiredAt.age + ' سنة بعد ' + (tot.seasons === 1 ? 'موسم واحد' : tot.seasons === 2 ? 'موسمين' : tot.seasons + (tot.seasons <= 10 ? ' مواسم' : ' موسمًا')) + '، ' + tot.apps + ' مباراة و' + tot.g + ' هدفًا.</p><button class="btn pri" data-a="newCareer">✨ ابدأ مسيرة جديدة</button></div>' + (UI.legacyCard ? UI.legacyCard() : '');
      h += UI.storyCard ? UI.storyCard() : '';
    }
    h += UI.fifaCard(p) + profileCard(p) + '<div class="card"><h4>🕸️ مخطط سماتك</h4>' + UI.radar(p) + '</div>' + (UI.mediaCard ? UI.mediaCard() : '') + UI.careerCharts(p) + '<h4 style="margin:6px 2px">مسيرتي موسمًا بموسم</h4>' + seasonsTable(p);
    return h;
  };

  // ---------- الإحصائيات والإنجازات ----------
  function achievements(p) {
    const tot = G.Season.careerTotals(), car = p.car || [];
    const uclG = car.reduce((s, r) => s + r.uc.g, 0) + G.Season.statOf(p, 'uc').g;
    const cupG = car.reduce((s, r) => s + (r.cp ? r.cp.g : 0), 0) + G.Season.statOf(p, 'cp').g;
    const maxOvr = Math.max(p.ovr, p.maxOvr || 0, ...car.map((r) => r.ovrEnd));
    const A = [
      ['⚽', 'أول هدف', tot.g >= 1], ['🔟', '10 أهداف في مسيرتك', tot.g >= 10], ['🎯', '25 هدفًا', tot.g >= 25], ['🔥', '50 هدفًا', tot.g >= 50], ['💯', '100 هدف', tot.g >= 100],
      ['🅰️', '10 صناعات', tot.a >= 10], ['🤝', '50 صناعة', tot.a >= 50],
      ['👕', '25 مباراة', tot.apps >= 25], ['🏟️', '100 مباراة', tot.apps >= 100], ['🧓', '250 مباراة', tot.apps >= 250],
      ['🎩', 'هاتريك', (p.hattricks || 0) >= 1], ['⭐', 'نجم المباراة', (p.motmN || 0) >= 1], ['🌟', 'تقييم مباراة 9.0+', (p.maxRating || 0) >= 9],
      ['🌍', 'أول هدف في دوري الأبطال', uclG >= 1], ['🥇', 'بطل الدوري', ((p.trophies || {}).liga > 0)], ['🥈', 'بطل الدرجة الثانية', ((p.trophies || {}).d2 > 0)], ['🎯', 'أول هدف في الكأس المحلية', cupG >= 1], ['🏆', 'بطل الكأس المحلية', ((p.trophies || {}).cup > 0)], ['🛡️', 'بطل السوبر', ((p.trophies || {}).sup > 0)], ['🏆', 'بطل أوروبا', (p.trophies || {}).ucl > 0],
      ['🎖️', 'جائزة موسمية', (p.awards || []).length > 0],
      ['🏆', 'الكرة الذهبية', (p.trophies || {}).bd > 0], ['🎖️', 'ضمن أفضل 10 في الكرة الذهبية', (p.bdCar || []).some((e) => e.r <= 10)], ['🌍', 'أول ظهور مع المنتخب', tot.nt.apps >= 1 || G.Season.statOf(p, 'nt').apps >= 1], ['⚽', 'هدف في كأس العالم', (p.ntCar || []).some((e) => e.t === 'WC' && e.g > 0)], ['🏆', 'بطل كأس العالم', (p.trophies || {}).wc > 0], ['🥇', 'بطل كأس آسيا', (p.trophies || {}).ac > 0],
      ['📈', 'تقييم 70', maxOvr >= 70], ['🚀', 'تقييم 75', maxOvr >= 75], ['👑', 'تقييم 80', maxOvr >= 80], ['💎', 'تقييم 85', maxOvr >= 85], ['🐐', 'تقييم 90', maxOvr >= 90]
    ];
    return A;
  }
  UI.achievements = achievements;

  function currentTab(p) {
    const S = G.S, lg = G.Season.statOf(p, 'lg'), uc = G.Season.statOf(p, 'uc'), nt = G.Season.statOf(p, 'nt');
    const row = (n, s) => '<div class="card"><h4>' + n + '</h4><div class="grid3"><div class="stat"><b>' + s.apps + '</b><small>مباريات</small></div><div class="stat"><b>' + s.g + '</b><small>أهداف</small></div><div class="stat"><b>' + s.a + '</b><small>صناعة</small></div><div class="stat"><b>' + (s.apps ? s.avg.toFixed(2) : '—') + '</b><small>متوسط التقييم</small></div><div class="stat"><b>' + s.min + '</b><small>دقائق</small></div><div class="stat"><b>' + (s.apps ? (s.g / s.apps).toFixed(2) : '—') + '</b><small>أهداف/مباراة</small></div></div></div>';
    let h = row(G.leagueName(S.league ? S.league.lg : G.World.viewLg()) + ' — ' + G.Season.label(S.season), lg) + row('دوري أبطال أوروبا — ' + G.Season.label(S.season), uc) + (nt.apps ? row((S.intl ? S.intl.name : 'المنتخب الوطني'), nt) : '') +
      '<div class="card"><h4>الانضباط</h4><div class="kv"><span>إنذارات (المسيرة)</span><b>🟨 ' + p.cards.y + '</b></div><div class="kv"><span>طرد (المسيرة)</span><b>🟥 ' + p.cards.r + '</b></div><div class="kv"><span>إنذارات حالية نحو الإيقاف</span><span>' + p.yel + ' / 5</span></div></div>';
    const log = (S.matchLog || []).slice(0, 12);
    if (log.length) h += '<div class="card"><h4>آخر مبارياتك</h4><table class="t"><tr><th class="l">المباراة</th><th>النتيجة</th><th>دق</th><th>⚽🅰️</th><th>تقييم</th></tr>' + log.map((m) => {
      const opp = m.userSide === 'h' ? m.a : m.h, gf = m.userSide === 'h' ? m.score.h : m.score.a, ga = m.userSide === 'h' ? m.score.a : m.score.h;
      return '<tr><td class="l sm">' + (m.comp === 'LL' ? 'د' : m.comp === 'NT' ? 'م' : m.comp === 'CUP' ? 'ك' : m.comp === 'SUP' ? 'س' : 'أ') + ' · ' + esc(UI.cname(opp)) + '</td><td class="ltr ' + (gf > ga ? 'pos' : gf < ga ? 'neg' : '') + '">' + gf + '-' + ga + '</td><td>' + m.mins + '</td><td>' + m.g + '/' + m.as + '</td><td>' + (m.rating ? m.rating.toFixed(1) : '—') + '</td></tr>';
    }).join('') + '</table></div>';
    return h;
  }

  function achTab(p) {
    const A = achievements(p), done = A.filter((x) => x[2]).length;
    const t = p.trophies || {};
    let h = '<div class="card"><div class="row sb"><b>الألقاب</b><span class="pill y">' + G.Season.trophyTotal(t) + '</span></div>' + G.Season.TROPHY_DEFS.map((d) => '<div class="kv"><span>' + d[1] + ' ' + d[2] + '</span><b>' + (t[d[0]] || 0) + '</b></div>').join('') + '</div>';
    h += '<button class="btn" style="margin-bottom:12px" data-a="go" data-v="trophies">' + UI.ico('trophy') + ' سجل البطولات الكامل</button>';
    h += '<div class="card"><div class="row sb"><b>الإنجازات</b><span class="pill g">' + done + ' / ' + A.length + '</span></div>' + UI.bar(done / A.length * 100, 'gold') + '<div class="grid2" style="margin-top:10px">' +
      A.map((x) => '<div class="stat" style="' + (x[2] ? 'border:1px solid var(--gold)' : 'opacity:.4') + ';text-align:center"><b>' + x[0] + '</b><small>' + x[1] + '</small></div>').join('') + '</div></div>';
    if ((p.awards || []).length) h += '<div class="card"><h4>جوائزي الفردية</h4>' + p.awards.slice().reverse().map((a) => '<div class="kv"><span>' + G.Season.label(a.season) + '</span><span>🎖️ ' + G.Season.AWARD_AR[a.type] + '</span></div>').join('') + '</div>';
    return h;
  }

  // أبطال الكأس والسوبر في دوري المستخدم لذلك الموسم (من أرشيف cupHist)
  function cupLines(h) {
    const e = (G.S.cupHist || []).find((x) => x.season === h.season), cn = G.Cups && G.Cups.userCountry ? G.Cups.userCountry() : null;
    if (!e || !cn || !e.cup || !e.cup[cn]) return '';
    return '<div class="kv"><span>🏆 ' + esc(G.cupName(cn, true)) + '</span><b>' + esc(UI.cname(e.cup[cn])) + '</b></div>' + (e.sup && e.sup[cn] ? '<div class="kv"><span>🛡️ ' + esc(G.supName(cn, true)) + '</span><b>' + esc(UI.cname(e.sup[cn])) + '</b></div>' : '');
  }

  function histTab() {
    const hist = G.S.hist || [];
    if (!hist.length) return '<div class="card mut c">ستظهر نتائج المواسم المكتملة هنا.</div>';
    return hist.slice().reverse().map((h) => '<div class="card"><h4>موسم ' + h.label + '</h4><div class="kv"><span>🥇 بطل الدوري</span><b>' + esc(UI.cname(h.champion)) + '</b></div>' + (h.uclWinner ? '<div class="kv"><span>🌟 بطل أوروبا</span><b>' + esc(UI.cname(h.uclWinner)) + '</b></div>' : '') + cupLines(h) +
      (h.awards || []).map((a) => '<div class="kv"><span>' + G.Season.AWARD_AR[a.type] + '</span><span' + (a.user ? ' class="gold b"' : '') + '>' + esc(a.name) + ' <span class="mut sm">(' + esc(UI.cname(a.club)) + ' · ' + a.value + ')</span></span></div>').join('') + '</div>').join('');
  }

  UI.screens.stats = () => {
    const p = me();
    const tabs = UI.tabs('st', [['cur', 'هذا الموسم'], ['ach', 'الإنجازات'], ['hist', 'سجل المواسم']], 'cur');
    const t = UI.curTab('st', 'cur');
    return tabs + (t === 'cur' ? currentTab(p) : t === 'ach' ? achTab(p) : histTab());
  };

  // ---------- الإعدادات ----------
  UI.screens.settings = () => {
    const S = G.S;
    let h = '<div class="card"><h3>💾 الحفظ</h3><p class="sm mut">اللعبة تحفظ تلقائيًا بعد كل مباراة وأسبوع وقرار، وعند إغلاق الصفحة. آخر حفظ: ' + (S.savedAt ? new Date(S.savedAt).toLocaleString('ar') : '—') + (G.Save.lastJson ? ' · الحجم ' + Math.round(G.Save.lastJson.length / 1024) + ' ك.ب' : '') + '</p>' + (G.lastSaveError ? '<p class="sm" style="color:var(--red)">⚠️ آخر محاولة حفظ فشلت (' + esc(G.lastSaveError) + '). صدّر المسيرة الآن.</p>' : '') +
      '<button class="btn pri" data-a="saveNow">💾 احفظ الآن</button><button class="btn" data-a="exportSave">📤 تصدير الحفظ (نسخ النص)</button><button class="btn" data-a="importSheet">📥 استيراد حفظ</button></div>';
    if (UI.diffCard) h += UI.diffCard();
    h += '<div class="card"><h3>📘 دليل اللعبة</h3><p class="sm mut">شرح مختصر لأهم أجزاء اللعبة.</p><button class="btn" data-a="tourOpen">افتح الدليل</button></div>';
    const P = UI.prefs;
    const tgl = (k, on, title, sub) => '<div class="setrow"><div>' + title + '<small>' + sub + '</small></div><button class="tgl ' + (on ? 'on' : '') + '" data-a="prefToggle" data-v="' + k + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + title + '"></button></div>';
    h += '<div class="card"><h3>🎬 عرض المباراة</h3>' +
      (UI.stageSuspended && UI.stageSuspended()
        ? '<div class="setrow"><div>الملعب المرئي (رسوم متحركة)<small>معلَّق مؤقتًا: المباراة تعمل بالوضع الخفيف (نتيجة وقرارات وسجل أحداث نصي) وأخفّ على الهاتف. الشيفرة محفوظة وتُعاد لاحقًا.</small></div><span class="pill">معلَّق</span></div>'
        : tgl('stage', P.stage !== false, 'الملعب المرئي (رسوم متحركة)', 'أوقفه إن شعرت ببطء أو سخونة: تبقى المباراة كاملة بأحداثها ونتيجتها بدون رسم الملعب')) + '</div>';
    const qp = UI.qualityPref ? UI.qualityPref() : 'auto', qn = { auto: 'تلقائي (' + (UI.quality && UI.quality() === 'low' ? 'منخفضة على جهازك' : 'عالية على جهازك') + ')', high: 'عالية', low: 'منخفضة' };
    h += '<div class="card"><h3>✨ جودة الرسوميات والحركة</h3><p class="sm mut">المنخفضة تُلغي الحركات والعدّادات والصدى الصوتي وتخفّف الجهد على الهاتف. الحالي: ' + qn[qp] + '</p><div class="chips" role="radiogroup">' +
      ['auto', 'high', 'low'].map((k) => '<button class="chip ' + (qp === k ? 'on' : '') + '" data-a="qualitySet" data-v="' + k + '" role="radio" aria-checked="' + (qp === k) + '">' + ({ auto: 'تلقائي', high: 'عالية', low: 'منخفضة' })[k] + '</button>').join('') + '</div></div>';
    h += '<div class="card"><h3>🎞️ المشاهد السينمائية</h3>' + tgl('scenes', P.scenes !== false, 'مشاهد اللحظات الكبيرة', 'توقيع العقد، رفع الألقاب، الكرة الذهبية، المؤتمر الصحفي، نفق المباريات الكبرى، وداع الاعتزال — قابلة للتخطّي بنقرة') + '</div>';
    h += '<div class="card"><h3>' + UI.ico('book') + ' وضع حكايتي</h3>' + tgl('storyNoSim', P.storyNoSim !== false, 'منع المحاكاة', 'مفعّل: لا محاكاة للأسابيع ولا للموسم ولا نتيجة فورية — تلعب مبارياتك بنفسك لتعيش قصتك. أطفئه لإعادة المحاكاة.') + '</div>';
    h += '<div class="card"><h3>🔊 الصوت والاهتزاز</h3>' +
      tgl('sound', P.sound !== false, 'المؤثرات الصوتية', 'صافرات وجمهور وأهداف — تُولَّد داخل اللعبة بلا ملفات') +
      tgl('uiSound', P.uiSound !== false, 'أصوات الواجهة', 'نقرات خفيفة عند الأزرار والتبويبات وفتح النوافذ') +
      tgl('haptics', P.haptics !== false, 'الاهتزاز', 'عند الأهداف والبطاقات ولحظات القرار (الهواتف التي تدعمه)') +
      '<button class="btn sm" data-a="fxTest">🎧 جرّب المؤثرات</button></div>';
    if (G.Diag) {
      const r = G.Diag.collect(), pf = r.perf.length ? r.perf[r.perf.length - 1] : null, gr = pf ? G.Diag.grade(pf.fps, pf.avgMs, pf.qDrop) : null;
      h += '<div class="card diagc"><h3>' + UI.ico('chart') + ' التشخيص (أداء جهازك الفعلي)</h3><p class="sm mut">أرقام حقيقية من هاتفك: تُسجَّل أثناء مبارياتك وتساعدني على إصلاح ما يظهر عندك فقط. لا تُرسَل لأي جهة — تنسخها وترسلها بنفسك.</p>' +
        '<div class="kv"><span>آخر مباراة بالملعب المرئي</span><b>' + (pf ? pf.fps + ' إطار/ث · ' + (gr.k === 'great' ? 'ممتاز' : gr.k === 'ok' ? 'جيد' : 'ثقيل') : 'لم تُلعب بعد') + '</b></div>' +
        '<div class="kv"><span>الشاشة والنافذة</span><b class="ltr">' + esc(r.device.screen) + ' · ' + esc(r.device.viewport) + '</b></div>' +
        '<div class="kv"><span>الحفظ</span><b class="ltr">' + (r.save.gameKB == null ? '—' : r.save.gameKB + ' KB') + (r.save.failures ? ' · إخفاقات ' + r.save.failures : '') + '</b></div>' +
        '<div class="kv"><span>أخطاء مسجّلة</span><b>' + r.errors.length + '</b></div>' +
        '<div id="benchOut" class="sm mut" aria-live="polite"></div>' +
        '<button class="btn" data-a="benchRun">' + UI.ico('bolt') + ' اختبار أداء الجهاز (3 ثوانٍ)</button><button class="btn" data-a="diagCopy">' + UI.ico('clipboard') + ' نسخ تقرير التشخيص</button></div>';
    }
    h += '<div class="card"><h3>🧪 سلامة البيانات</h3><button class="btn" data-a="validateNow">فحص الجداول والنتائج</button>' + (S.check ? '<p class="sm ' + (S.check.ok ? 'pos' : 'neg') + '">آخر فحص: ' + (S.check.ok ? 'سليم ✔️' : S.check.errs.length + ' ملاحظات (أُصلحت تلقائيًا)') + '</p>' : '') + '</div>';
    h += '<div class="card"><h3>🔄 المسيرة</h3><p class="sm mut">أنت الآن في الخانة <b>' + G.Save.slot + '</b> من ' + G.Save.SLOTS + '.</p><button class="btn" data-a="slotsOpen">🗂️ خانات الحفظ (تبديل أو متابعة مسيرة أخرى)</button><button class="btn" data-a="newCareer">✨ بدء مسيرة جديدة (اختر الخانة)</button><button class="btn red" data-a="wipeAsk">🗑️ حذف هذه الخانة</button></div>';
    h += '<div class="card"><h3>ℹ️ عن البيانات</h3><p class="sm mut">أسماء الأندية والمنتخبات حقيقية (موسم 2025/26 كمرجع) والتقييمات والقيم تقريبية وقابلة للتعديل من <span class="ltr">js/data.js</span> و<span class="ltr">js/data_world.js</span>. أسماء اللاعبين حقيقية (نحو 4,800 لاعب في 212 نادٍ من تشكيلات 2026) لكن مراكزهم وتقييماتهم وأعمارهم تقديرات مني وليست بيانات رسمية، ويُكمَل النقص بأسماء مولَّدة؛ وليست مرخّصة رسميًا فهي للاستخدام الشخصي فقط. المسابقات: الدوريات الخمسة الكبرى ودرجاتها الثانية، دوري أبطال أوروبا، كأس العالم وكأس آسيا، والكرة الذهبية.</p></div>';
    if (S.errors && S.errors.length) h += '<div class="card"><h4>سجل الأخطاء (للدعم)</h4>' + S.errors.slice(-6).reverse().map((e) => '<div class="sm mut ltr">' + esc(e.label) + ': ' + esc(e.msg) + '</div>').join('') + '</div>';
    return h;
  };

  UI.on('prefToggle', (k) => {
    if (k !== 'sound' && k !== 'haptics' && k !== 'stage' && k !== 'uiSound' && k !== 'scenes' && k !== 'storyNoSim') return false;
    UI.prefs[k] = UI.prefs[k] === false; // الافتراضي مفعّل: غير المعرَّف أو true يصبح false، وfalse يصبح true
    UI.savePrefs();
    if (k === 'sound' && UI.prefs.sound === false && G.Audio) G.Audio.crowd(false);
    if (k === 'stage' && UI.prefs.stage === false && UI.stadium && UI.stadium.destroy) UI.stadium.destroy();
    if (UI.prefs[k]) UI.fx(k === 'sound' ? 'ping' : 'done');
  });
  UI.on('qualitySet', (v) => { if (v !== 'auto' && v !== 'high' && v !== 'low') return false; UI.prefs.quality = v; UI.savePrefs(); if (UI.applyQuality) UI.applyQuality(); UI.snd('ping'); });
  UI.on('fxTest', () => { UI.fx('goalMe'); UI.banner('me', '⚽ هدف!', 'هكذا تبدو المؤثرات'); return false; });
  UI.on('saveNow', () => { UI.toast(G.Save.save(true) ? 'تم الحفظ ✔️' : 'تعذّر الحفظ (قد يكون التخزين ممتلئًا أو معطّلًا)'); });
  UI.on('exportSave', () => {
    const txt = G.Save.exportText();
    const ok = (navigator.clipboard && navigator.clipboard.writeText) ? navigator.clipboard.writeText(txt).then(() => UI.toast('نُسخ نص الحفظ'), () => showText(txt)) : (showText(txt), null);
    return false;
  });
  function showText(txt) {
    UI.sheet('<h3>نص الحفظ</h3><p class="sm mut">انسخه كاملًا واحتفظ به.</p><textarea id="expTxt" rows="8" readonly style="width:100%;background:var(--card2);color:var(--txt);border:1px solid var(--line);border-radius:var(--r-m);padding:8px;direction:ltr">' + esc(txt) + '</textarea><button class="btn" data-a="closeSheet">إغلاق</button>');
    const t = document.getElementById('expTxt'); if (t) { t.focus(); t.select(); }
  }
  UI.on('benchRun', () => {
    const out = document.getElementById('benchOut'); if (out) out.textContent = 'يجري القياس…';
    G.Diag.bench((b) => {
      UI.benchLast = b;
      const o = document.getElementById('benchOut');
      if (o) o.innerHTML = b.ok ? '<b>' + b.fps + ' إطار/ث</b> (أدنى ' + b.fpsLow + ') · رسم ' + b.avgMs + 'ms — ' + esc(b.grade.t) + '<br><span class="mut">اختبار تقريبي بمشهد شبيه بالملعب لا بالملعب نفسه.</span>' : 'تعذّر القياس: ' + esc(b.err);
    });
    return false;
  });
  UI.on('diagCopy', () => {
    const txt = G.Diag.text({ bench: UI.benchLast });
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => UI.toast('نُسخ تقرير التشخيص'), () => showText(txt));
    else showText(txt);
    return false;
  });
  UI.on('validateNow', () => { const c = G.Season.validateAll(); G.Save.save(); UI.toast(c.ok ? 'كل شيء سليم ✔️' : 'وُجدت ' + c.errs.length + ' ملاحظات وأُصلحت'); });
  UI.on('newCareer', () => { G.Save.save(true); UI.sheetRender(() => UI.slotsSheet('new')); return false; });
  UI.on('wipeAsk', () => {
    UI.confirm('حذف هذه الخانة؟', 'سيُحذف الحفظ والنسخة الاحتياطية في الخانة ' + G.Save.slot + ' نهائيًا. لا يمكن التراجع. الخانات الأخرى لا تتأثر.', () => { G.Save.reset(); UI.wz = null; UI.cur = 'home'; UI.render(); }, 'احذف');
    return false;
  });
})(window.G = window.G || {});
