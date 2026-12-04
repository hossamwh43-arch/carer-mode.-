/* ui_arcs.js — واجهة «القصص الكبرى» (Build 41 «الصحافة الممتدة»): عرض فقط، لا يغيّر حالة اللعبة ولا العشوائية.
   • شريط «القصص الكبرى» في الصفحة الأولى لغرفة الأخبار (بطاقة لكل قصة جارية)؛
   • شاشة القصة: فصولها عبر المواسم من الأقدم إلى الأحدث، مواقف الصحف منها، وما ينتظر بعدها؛
   • أرشيف القصص (الجارية والمكتملة)؛ • داخل قارئ الخبر: شارة القصة الكبرى والأخبار السابقة عن الموضوع نفسه. */
(function (G) {
  'use strict';
  const UI = G.UI, esc = UI.esc;
  const AR = () => (G.Press && G.Press.arc) || null;
  const lab = (s) => G.Season.label(s);
  const TONE = { p: 'nt-p', c: 'nt-c', n: 'nt-n' };
  const wkOf = (c) => (c.w >= 40 ? lab(c.s) + ' · نهاية الموسم' : c.s === G.S.season ? 'الأسبوع ' + c.w : lab(c.s) + ' · أسبوع ' + c.w);
  const feed = () => (G.Press ? G.Press.get().feed : []);
  const seasons = (arc) => G.PressGen.cnt(Math.max(1, (arc.s1 || G.S.season) - arc.s0 + 1), 'موسم', 'موسمين', 'مواسم', 'موسمًا');
  const state = (arc) => (!arc.res ? 'جارية' : arc.res === 'done' ? 'اكتملت' : 'أُغلقت');
  const ic = (arc) => UI.ico(AR().TY[arc.ty].ic);
  const stLab = (v) => (v >= 2 ? 'متحمّسة' : v === 1 ? 'تميل للمديح' : v <= -2 ? 'مشكّكة' : 'تميل للنقد');

  function card(arc, base) {
    const A = AR(), T = A.TY[arc.ty], last = arc.ch[arc.ch.length - 1], n = arc.ch.length, isNew = last.a > base;
    let dots = ''; for (let i = 0; i < Math.min(n, 10); i++) dots += '<i' + (i === Math.min(n, 10) - 1 ? ' class="on"' : '') + '></i>';
    const sc = UI.art ? UI.art.scene(last.k, 'n', arc.id, 's') : '';
    return '<button class="arc-c ac-' + arc.ty + '" data-a="arcOpen" data-v="' + arc.id + '">' + sc +
      '<span class="arc-top"><span class="arc-ic">' + UI.ico(T.ic) + '</span><span>' + T.lab + '</span>' + (isNew ? '<em class="arc-new">جديد</em>' : '') + '</span>' +
      '<b class="arc-t">' + esc(arc.t) + '</b><span class="arc-h">' + esc(last.h) + '</span>' +
      '<span class="arc-f"><span class="arc-dots" aria-label="' + n + ' فصول">' + dots + '</span><small>' + esc(A.KL[last.k] || '') + ' · ' + esc(wkOf(last)) + '</small></span></button>';
  }

  UI.arcRail = () => {
    const A = AR();
    if (!A) return '';
    const L = A.list(), act = L.act.filter((a) => a.ch.length).slice().sort((a, b) => ((b.ty === 'me') - (a.ty === 'me')) || (b.lw - a.lw));
    if (!act.length && !L.dn.length) return '';
    const base = UI._pressBase == null ? 0 : UI._pressBase;
    return '<section class="nws-rail arc-rail"><header><span class="nws-rt-i">' + UI.ico('book') + '</span><b>القصص الكبرى</b><span class="mut sm">' + act.length + ' جارية</span>' +
      '<button class="arc-all" data-a="arcAll">الأرشيف ' + UI.ico('arrowl') + '</button></header>' +
      (act.length ? '<div class="nws-track">' + act.slice(0, 8).map((a) => card(a, base)).join('') + '</div>' : '<p class="sm mut arc-none">لا قصص جارية الآن؛ تُفتح قصص جديدة مع مرور المواسم.</p>') + '</section>';
  };

  function chapterRow(arc, c, i) {
    const A = AR(), o = G.Press.OUTLETS[c.o], art = feed().find((x) => x.id === c.a);
    return '<div class="arc-ch' + (A.FINAL[c.k] ? ' fin' : '') + '"><i></i><div class="arc-chb"><small>' + (i + 1) + ' · ' + esc(A.KL[c.k] || '') + ' · ' + esc(wkOf(c)) + (o ? ' · ' + esc(o.n) : '') + '</small>' +
      '<b>' + esc(c.h) + '</b>' + (c.b ? '<p>' + esc(c.b) + '</p>' : '') +
      (art ? '<button class="chip arc-read" data-a="newsOpen" data-v="' + art.id + '">اقرأ الخبر</button>' : '') + '</div></div>';
  }

  UI.on('arcOpen', (id) => {
    const A = AR(), arc = A && A.get(id);
    if (!arc) return false;
    const T = A.TY[arc.ty], sx = A.stance(arc).slice(0, 6), nx = arc.res ? [] : A.next(arc);
    UI.sheet('<div class="arc-sh ac-' + arc.ty + '"><div class="arc-sh-head"><span class="arc-ic big">' + UI.ico(T.ic) + '</span><div><small>' + T.lab + ' · ' + state(arc) + '</small><h3>' + esc(arc.t) + '</h3></div></div>' +
      '<p class="sm mut arc-meta">بدأت في ' + lab(arc.s0) + ' · ' + arc.ch.length + ' فصول · ' + seasons(arc) + (arc.ev ? ' · ' + arc.ev + ' خبرًا مرتبطًا' : '') + '</p>' +
      (sx.length ? '<div class="arc-sx-w"><small>مواقف الصحف من القصة</small><div>' + sx.map((x) => { const o = G.Press.OUTLETS[x.o]; return '<span class="arc-sx ' + (x.v > 0 ? 'sx-p' : 'sx-c') + '">' + esc(o.n) + ' · ' + stLab(x.v) + '</span>'; }).join('') + '</div></div>' : '') +
      '<div class="arc-tl">' + arc.ch.map((c, i) => chapterRow(arc, c, i)).join('') + '</div>' +
      (nx.length ? '<p class="sm arc-next"><b>ما التالي؟</b> قد تتجه القصة إلى: ' + esc(nx.join(' · ')) + '. تُبنى الفصول على ما يحدث فعلًا في اللعبة.</p>' : '') +
      '<p class="sm mut">القصص مُحاكاة والصحف خيالية؛ الفصول تعتمد على نتائج اللعبة الحقيقية.</p><button class="btn pri" data-a="closeSheet">إغلاق</button></div>');
    return false;
  });

  UI.on('arcAll', () => {
    const A = AR(), L = A.list(), all = L.act.filter((a) => a.ch.length).concat(L.dn.slice().reverse());
    const row = (a) => '<button class="arc-row ac-' + a.ty + '" data-a="arcOpen" data-v="' + a.id + '"><span class="arc-ic">' + ic(a) + '</span><span class="arc-rt"><b>' + esc(a.t) + '</b><small>' + A.TY[a.ty].lab + ' · ' + state(a) + ' · ' + a.ch.length + ' فصول · ' + seasons(a) + '</small></span></button>';
    UI.sheet('<div class="arc-sh"><h3>أرشيف القصص الكبرى</h3>' + (all.length ? '<div class="arc-list">' + all.map(row).join('') + '</div>' : '<p class="mut">لا قصص بعد.</p>') + '<button class="btn" data-a="arcChapters">كل أخبار الفصول</button><button class="btn" data-a="closeSheet">إغلاق</button></div>');
    return false;
  });

  UI.on('arcChapters', () => { UI.closeSheet(); UI.sub.pressR = 'ar'; UI.sub.pressN = 20; window.scrollTo(0, 0); });

  // داخل قارئ الخبر: شارة القصة الكبرى وسلسلة الأخبار السابقة عن الموضوع نفسه (من الأحدث إلى الأقدم، حتى ثلاثة)
  UI.arcBits = (a) => {
    const A = AR();
    if (!A) return '';
    let h = '';
    const arc = a.ar ? A.get(a.ar) : null;
    if (arc) h += '<button class="arc-chip ac-' + arc.ty + '" data-a="arcOpen" data-v="' + arc.id + '"><span class="arc-ic">' + ic(arc) + '</span><span class="arc-cb"><small>' + (a.ch > 0 ? 'الفصل ' + a.ch + ' من قصة كبرى' : 'جزء من قصة كبرى') + '</small><b>' + esc(arc.t) + '</b></span>' + UI.ico('arrowl') + '</button>';
    const f = feed(), chain = [];
    let cur = a;
    for (let i = 0; i < 3 && cur && cur.rl; i++) { const p = f.find((x) => x.id === cur.rl); if (!p) break; chain.push(p); cur = p; }
    if (chain.length) h += '<div class="nws-th arc-prev"><h4>' + UI.ico('refresh') + ' سبق هذا الخبر</h4>' + chain.map((x) => '<button class="nws-thr" data-a="newsOpen" data-v="' + x.id + '"><i class="' + TONE[x.t] + '"></i><span>' + esc(x.h) + '</span><small>' + esc(x.s === G.S.season ? 'الأسبوع ' + x.w : lab(x.s) + ' · أسبوع ' + x.w) + '</small></button>').join('') + '</div>';
    return h;
  };
})(window.G = window.G || {});
