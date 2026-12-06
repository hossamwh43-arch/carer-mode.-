/* ui_story.js — واجهة «الحكاية» (Build 42): بطاقة الرئيسية، شاشة «حكايتي» (يوميات · شخصيات · نهايات)، ورقة المفترق، ورقة النتيجة، وورقة الخاتمة.
   عرض فقط: لا تغيّر حالة اللعبة إلا حين تجيب أنت (G.Story.answer). القراءة آمنة على الحفظ القديم (لا تنشئ S.story). */
(function (G) {
  'use strict';
  const UI = G.UI, esc = UI.esc, U = G.U;
  const St = () => G.Story, S = () => G.S;
  const ordA = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس'];
  const wi = () => S().season * 39 + S().week;
  const lab = (s) => G.Season.label(s);
  const when = (s, w) => (s === S().season ? 'الأسبوع ' + w : lab(s) + ' · أسبوع ' + w);
  const actLine = (node) => 'الفصل ' + ordA[node.act - 1] + ' · ' + G.StoryData.ACTS[node.act - 1].ar;
  const weeksAr = (n) => (n <= 0 ? 'أقل من أسبوع' : n === 1 ? 'أسبوع' : n === 2 ? 'أسبوعين' : n <= 10 ? n + ' أسابيع' : n + ' أسبوعًا');
  const clip = (t, n) => { t = String(t); if (t.length <= n) return t; const c = t.slice(0, n), k = Math.max(c.lastIndexOf('،'), c.lastIndexOf('.'), c.lastIndexOf(' ')); return c.slice(0, k > n * 0.6 ? k : n) + '…'; };
  const FX = { pop: ['megaphone', 'الشعبية'], mood: ['mic', 'الصحافة'], trust: ['clipboard', 'ثقة المدرب'], lock: ['handshake', 'انسجام الفريق'], cash: ['gem', 'المال'] };
  const fxi = (k) => UI.ico(FX[k][0]);
  const TILT = { r: 'الجذور', a: 'الطموح', i: 'المبدأ', m: 'المال' };
  const ENDTONE = { burnout: 'c', deferred: 'c', quiet: 'n', nomad: 'n' };

  const hasEnd = () => !!(S().story && S().story.end);
  const pendNode = () => (S().story && S().story.pend ? St().node(S().story.pend.id) : null);
  const leftW = () => (S().story && S().story.pend ? Math.max(0, St().EXP - (wi() - S().story.pend.w0)) : 0);

  // ---------- بطاقة الرئيسية / السجل ----------
  UI.storyCard = () => {
    const s = S(); if (!s || !G.Story) return '';
    const st = s.story, node = pendNode();
    if (s.phase === 'retired') {
      if (hasEnd()) {
        const def = St().ending(st.end.id);
        return '<section class="card stc stc-end"><div class="stc-top"><span class="stc-ic">' + UI.ico(def.ic) + '</span><small>خاتمة حكايتك</small></div><b class="stc-t">' + esc(def.ar) + '</b>' +
          '<p class="stc-p">' + esc(clip(St().fill(def.body), 130)) + '</p><div class="stc-f"><button class="btn pri" data-a="storyEnd">' + UI.ico('book') + ' اقرأ الخاتمة</button><button class="btn" data-a="go" data-v="story">حكايتي</button></div></section>';
      }
      return '<section class="card stc stc-fin"><div class="stc-top"><span class="stc-ic">' + UI.ico('door') + '</span><small>الفصل الأخير من حكايتك</small></div><b class="stc-t">السؤال الأخير: وماذا بعد؟</b>' +
        '<p class="stc-p">علّقتَ الحذاء، وبقي فصل واحد تكتبه بنفسك. قرارك الأخير مع إرثك وقراراتك السابقة يحسم نهاية حكايتك من بين عشر نهايات.</p>' +
        '<div class="stc-f"><button class="btn gold" data-a="storyOpen">' + UI.ico('book') + ' اختر فصلك الأخير</button></div></section>';
    }
    if (node && !node.final) {
      const sc = UI.art ? UI.art.scene(node.art, 'n', st.pend.w0, 's') : '';
      return '<section class="card stc">' + sc + '<div class="stc-top"><span class="stc-ic">' + UI.ico(node.ic) + '</span><small>مفترق في حكايتك · ' + esc(actLine(node)) + '</small></div>' +
        '<b class="stc-t">' + esc(node.ttl) + '</b><p class="stc-p">' + esc(clip(St().text(node), 118)) + '</p>' +
        '<div class="stc-f"><button class="btn gold" data-a="storyOpen">' + UI.ico('book') + ' افتح المفترق</button><small class="mut">إن لم تقرّر ينتهي بالصمت بعد ' + weeksAr(leftW()) + '</small></div></section>';
    }
    if (st && St().unseen() > 0 && st.iv.length) {
      const last = st.iv[st.iv.length - 1], def = G.StoryData.INTERLUDES.find((x) => x.id === last.id);
      if (def && wi() - (last.s * 39 + last.w) <= 12) {
        return '<section class="card stc stc-i"><div class="stc-top"><span class="stc-ic">' + UI.ico('book') + '</span><small>من حكايتك</small></div><p class="stc-q">' + esc(St().fill(def.t)) + '</p>' +
          '<div class="stc-f"><button class="chip" data-a="go" data-v="story">حكايتي ' + UI.ico('arrowl') + '</button></div></section>';
      }
    }
    return '';
  };

  // ---------- ورقة المفترق ----------
  function fxTags(o) {
    const k = Object.keys(o.fx || {}).filter((x) => FX[x]);
    if (!k.length) return '';
    return '<span class="stq-fx">' + k.map((x) => {
      if (x === 'cash') {
        const u = S().players[S().user], w = (u.ct && u.ct.w) || 0, d = Math.round(w * o.fx.cash);
        return '<em class="' + (d < 0 ? 'dn' : 'up') + '">' + fxi('cash') + ' ' + (d < 0 ? 'يكلّفك ≈ ' : 'يدرّ ≈ ') + U.money(Math.abs(d)) + '</em>';
      }
      return '<em>' + fxi(x) + ' ' + FX[x][1] + '</em>';
    }).join('') + '</span>';
  }
  function nodeSheet() {
    const st = St().get(), node = St().pending();
    if (!node) return '<h3>' + UI.ico('book') + ' حكايتي</h3><div class="mut">لا يوجد مفترق ينتظر قرارك الآن.</div><button class="btn" data-a="closeSheet">إغلاق</button>';
    const opts = St().options(node), n = G.StoryData.NODES.indexOf(node) + 1;
    let h = '<div class="stq">' + (UI.art ? UI.art.scene(node.art, node.final ? 'p' : 'n', st.pend.w0, 'h') : '') +
      '<small class="stq-act">' + esc(actLine(node)) + (node.final ? ' · الختام' : ' · مفترق ' + n + ' من ' + (G.StoryData.NODES.length - 1)) + '</small>' +
      '<h3>' + UI.ico(node.ic) + ' ' + esc(node.ttl) + '</h3><p class="stq-t">' + esc(St().text(node)) + '</p>';
    opts.forEach((o) => { h += '<button class="popt stq-o" data-a="storyPick" data-v="' + o.id + '"><span class="pt">' + esc(o.t) + '</span>' + fxTags(o) + '</button>'; });
    h += node.final
      ? '<p class="sm mut stq-n">هذا قرارك الأخير: يُحسم به ختام حكايتك، ولا يمكن الرجوع عنه.</p>'
      : '<p class="sm mut stq-n">لا يوجد خيار «صحيح»: كل قرار يميل بحكايتك نحو نهاية مختلفة، ويترك أثرًا صغيرًا ومحدودًا في اللعبة كما هو مبيّن. إن لم تقرّر ينتهي المفترق بالصمت بعد ' + weeksAr(leftW()) + '.</p>';
    return h + '<button class="btn" data-a="closeSheet">لاحقًا</button></div>';
  }
  UI.on('storyOpen', () => {
    if (!G.Story) return false;
    St().ensureFinal();
    if (!St().pending()) { UI.toast(hasEnd() ? 'حكايتك اكتملت' : 'لا يوجد مفترق ينتظر قرارك'); return false; }
    UI.sheetRender(nodeSheet); return false;
  });

  // ---------- ورقة النتيجة ----------
  function outSheet(r) {
    const chips = Object.keys(r.fx || {}).filter((k) => FX[k]).map((k) => {
      const v = r.fx[k], up = v > 0, txt = k === 'cash' ? (up ? '+' : '−') + U.money(Math.abs(v)) : (up ? 'ارتفع' : 'انخفض');
      return '<span class="stq-chip ' + (up ? 'up' : 'dn') + '">' + fxi(k) + ' ' + FX[k][1] + ' · ' + txt + '</span>';
    }).join('');
    let h = '<div class="stq stq-out"><small class="stq-act">' + esc(actLine(r.node)) + '</small><h3>' + UI.ico(r.node.ic) + ' ' + esc(r.node.ttl) + '</h3>' +
      '<div class="stq-pick"><small>اخترتَ</small><b>' + esc(r.opt.t) + '</b></div><p class="stq-t">' + esc(r.opt.out) + '</p>' + (chips ? '<div class="stq-chips">' + chips + '</div>' : '');
    h += r.final
      ? '<button class="btn gold" data-a="storyEnd">' + UI.ico('book') + ' اقرأ خاتمة حكايتك</button>'
      : '<p class="sm mut stq-n">دُوِّن هذا في يوميات «حكايتي»، وسيتغيّر به نصّ المشاهد القادمة.</p><button class="btn pri" data-a="closeSheet">تابع</button><button class="btn" data-a="menuGo" data-v="story">' + UI.ico('book') + ' حكايتي</button>';
    return h + '</div>';
  }
  UI.on('storyPick', (id) => {
    const r = St().answer(id);
    if (!r.ok) { UI.toast(r.msg || 'تعذّر الحفظ'); return false; }
    if (UI.fx) UI.fx(r.final ? 'fanfare' : 'ping');
    UI.render();
    UI.sheetRender(() => outSheet(r));
    return false;
  });

  // ---------- ورقة الخاتمة ----------
  function endSheet() {
    const st = S().story, ep = St().epilogue();
    if (!ep) return '<h3>' + UI.ico('book') + ' حكايتي</h3><div class="mut">لم تكتمل الحكاية بعد.</div><button class="btn" data-a="closeSheet">إغلاق</button>';
    const g = St().gallery(), n = Object.keys(g).filter((k) => St().ending(k)).length, total = G.StoryData.ENDINGS.length;
    return '<div class="stq stq-end">' + (UI.art ? UI.art.scene(ep.def.art, ENDTONE[ep.def.id] || 'p', st.end.s, 'h') : '') +
      '<small class="stq-act">نهاية حكايتك</small><h3>' + UI.ico(ep.def.ic) + ' ' + esc(ep.def.ar) + '</h3>' +
      '<p class="stq-body">' + esc(ep.body) + '</p>' + ep.lines.map((l) => '<p class="stq-ln">' + esc(l) + '</p>').join('') +
      '<div class="stq-meta"><span class="pill y">إرثك: ' + esc(St().EPI_LG_AR[st.end.lv]) + '</span><span class="pill">اعتزلتَ بعمر ' + st.end.age + '</span><span class="pill b">نهايات فتحتَها: ' + n + ' من ' + total + '</span></div>' +
      '<p class="sm mut stq-n">لكل مسيرة حكايتها: ابدأ مسيرة جديدة بقرارات مختلفة لتكتشف نهايات أخرى. تُحفظ النهايات المفتوحة على هذا الجهاز.</p>' +
      '<button class="btn pri" data-a="menuGo" data-v="story">' + UI.ico('book') + ' حكايتي ومعرض النهايات</button><button class="btn" data-a="closeSheet">إغلاق</button></div>';
  }
  UI.on('storyEnd', () => { if (!hasEnd()) { UI.toast('لم تكتمل الحكاية بعد'); return false; } UI.sheetRender(endSheet); return false; });

  // ---------- اليوميات ----------
  function entry(e) {
    if (e.k === 'i') return '<div class="stx-e i"><i></i><div><small>' + esc(when(e.s, e.w)) + '</small><p>' + esc(e.t) + '</p></div></div>';
    if (e.k === 'x') return '<div class="stx-e x"><i></i><div><small>' + esc(when(e.s, e.w)) + ' · ' + esc(e.ttl) + '</small><b>لم تقرّر</b><p>' + esc(e.t) + '</p></div></div>';
    return '<div class="stx-e d"><i></i><div><small>' + esc(when(e.s, e.w)) + ' · ' + esc(e.ttl) + '</small><b>اخترتَ: ' + esc(e.opt) + '</b><p>' + esc(e.t) + '</p></div></div>';
  }
  UI.on('storyDiary', () => {
    const L = St().diary();
    UI.sheet('<div class="stq"><h3>' + UI.ico('book') + ' يوميات حكايتي</h3><p class="sm mut">كل ما مرّ بك: قرارات ولحظات حياة، الأحدث أولًا.</p><div class="stx-tl">' + L.map(entry).join('') + '</div><button class="btn pri" data-a="closeSheet">إغلاق</button></div>');
    return false;
  });

  // ---------- الشاشة ----------
  function hero() {
    const s = S(), st = St().get(), pr = St().progress(), D = G.StoryData;
    const acts = D.ACTS.map((a) => '<li class="' + (a.n < pr.act || (st.end && a.n <= 5) ? 'done' : a.n === pr.act ? 'on' : '') + '"><i></i><span>' + esc(a.ar) + '</span></li>').join('');
    const pct = Math.round((Math.min(pr.done, pr.total - 1) / (pr.total - 1)) * 100);
    const lead = st.end ? 'اكتملت حكايتك' : s.phase === 'retired' ? 'الفصل الأخير' : 'الفصل ' + ordA[pr.act - 1] + ' · ' + D.ACTS[pr.act - 1].ar;
    const sub = st.end ? 'نهايتك: ' + esc(St().ending(st.end.id).ar)
      : 'مرّ بك ' + Math.min(pr.done, pr.total - 1) + ' من ' + (pr.total - 1) + ' مفترقًا' + (st.ig ? '، وتركتَ ' + st.ig + ' منها بلا قرار' : '') + '. المفترقات تأتيك في موعدها من مسيرتك: عمرك ونتائجك وشهرتك.';
    return '<div class="card hl stx-hero"><small>' + lead + '</small><h2>حكايتي</h2><ol class="stx-acts">' + acts + '</ol><div class="stx-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div><p class="sm mut">' + sub + '</p></div>';
  }
  function tilts() {
    const st = St().get(), t = st.t, any = st.done.some((d) => !d.auto);
    if (!any) return '';
    const row = (k) => { const v = t[k] || 0, w = Math.max(0, Math.min(100, Math.round((v / 10) * 100))); return '<div class="stx-t"><span>' + TILT[k] + '</span><div class="stx-tb"><i style="width:' + w + '%"></i></div><b class="num">' + v + '</b></div>'; };
    return '<div class="card"><h4>ميول قراراتك</h4>' + St().TILT.map(row).join('') +
      '<p class="sm mut" style="margin:8px 0 0">هذه ما تقوله قراراتك عنك. لا تحدّد النهاية وحدها: يحسمها أيضًا إرثك الكروي وقرارك الأخير بعد الاعتزال.</p></div>';
  }
  function tabNow() {
    const L = St().diary();
    let h = hero() + UI.storyCard();
    h += tilts();
    h += '<h4 class="stx-h">اليوميات</h4>';
    if (!L.length) h += '<div class="card stx-empty"><p class="mut sm">لم تبدأ الأحداث بعد. مع مرور الأسابيع تصلك لحظات من حياتك ومفترقات تحتاج قرارك: الأهل، والصديق، والمعلّم، ومن تحب، والغريم.</p></div>';
    else h += '<div class="stx-tl">' + L.slice(0, 8).map(entry).join('') + '</div>' + (L.length > 8 ? '<button class="btn" data-a="storyDiary">عرض كل اليوميات (' + L.length + ')</button>' : '');
    return h;
  }
  function tabCast() {
    const C = St().castInfo(), ICO = { dad: 'home', friend: 'users', mentor: 'book', love: 'user', rival: 'flame' };
    return '<div class="stx-cast">' + C.map((c) => '<div class="card stx-c"><span class="stx-ci">' + UI.ico(ICO[c.k]) + '</span><div><small>' + esc(c.role) + '</small><b>' + esc(c.name) + '</b><em>' + esc(c.st) + '</em></div></div>').join('') + '</div>' +
      '<p class="sm mut">أسماء الشخصيات تُختار لمسيرتك وحدها، وتتغيّر حالتها بقراراتك. تظهر رفيقة الدرب والغريم حين تلتقيهما في الحكاية.</p>';
  }
  function tabEnds() {
    const g = St().gallery(), E = G.StoryData.ENDINGS, cur = S().story && S().story.end ? S().story.end.id : null;
    const open = E.filter((e) => g[e.id]).length;
    return '<div class="card"><h4>معرض النهايات</h4><p class="sm mut" style="margin:0">فتحتَ ' + open + ' من ' + E.length + ' نهايات عبر كل مسيراتك على هذا الجهاز. النهاية تتحدد بقراراتك المفصلية وإرثك الكروي وقرارك الأخير.</p></div>' +
      '<div class="stx-ends">' + E.map((e) => {
        const u = g[e.id];
        return u ? '<div class="stx-n on' + (cur === e.id ? ' cur' : '') + '"><span class="stx-ni">' + UI.ico(e.ic) + '</span><b>' + esc(e.ar) + '</b><small>' + (cur === e.id ? 'نهاية هذه المسيرة' : 'فتحتَها ' + u.n + (u.n === 1 ? ' مرة' : u.n === 2 ? ' مرتين' : ' مرات')) + '</small></div>'
          : '<div class="stx-n"><span class="stx-ni">' + UI.ico('hourglass') + '</span><b>نهاية مخفية</b><small>' + esc(e.hint) + '</small></div>';
      }).join('') + '</div>';
  }
  UI.screens.story = () => {
    if (!G.Story) return '<div class="card mut">الحكاية غير متاحة.</div>';
    const tab = UI.curTab('st', 'now');
    const st = S().story;
    if (!st && S().phase === 'retired') {
      return UI.tabs('st', [['now', 'حكايتي'], ['cast', 'الشخصيات'], ['ends', 'النهايات']], 'now') + (tab === 'ends' ? tabEnds() : UI.storyCard() + '<div class="card stx-empty"><p class="mut sm">هذه مسيرة اعتزلتَ فيها قبل إضافة «الحكاية». اختم حكايتك الآن بالسؤال الأخير لتنال نهايتها.</p></div>');
    }
    if (!st) {
      return UI.tabs('st', [['now', 'حكايتي'], ['cast', 'الشخصيات'], ['ends', 'النهايات']], 'now') + (tab === 'ends' ? tabEnds() : '<div class="card stx-empty"><h3>' + UI.ico('book') + ' حكايتي</h3><p class="mut sm">تبدأ حكايتك مع أول أسبوع تلعبه: أهلك وصديق طفولتك ومعلّمك الأول ومن ستحب والغريم، وقرارات مفصلية يرسم كل منها نهاية مختلفة.</p></div>');
    }
    const h = UI.tabs('st', [['now', 'حكايتي'], ['cast', 'الشخصيات'], ['ends', 'النهايات']], 'now') + (tab === 'cast' ? tabCast() : tab === 'ends' ? tabEnds() : tabNow());
    if (tab === 'now' && St().unseen() > 0) St().markSeen();
    return h;
  };
  UI.titles.story = 'حكايتي';
})(window.G = window.G || {});
