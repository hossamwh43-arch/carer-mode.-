/* ui_train.js — التدريب (تركيز/شدة)، إنفاق نقاط التطوير على السمات، قرارات المدرب والمنافسة، وتغيير المركز */
(function (G) {
  'use strict';
  const UI = G.UI, U = G.U, esc = UI.esc;
  const me = () => G.S.players[G.S.user];
  const T = () => G.Training;

  function levelCard(p) {
    const need = T().need(p.lvl), pct = Math.round(U.clamp(p.xp / need * 100, 0, 100));
    return '<div class="card lv-hero"><div class="lv-ring" style="--p:' + pct + '"><b>' + p.lvl + '</b><small>المستوى</small></div>' +
      '<div class="lv-side"><div class="lv-xp"><span class="sm mut">الخبرة</span><span class="lv-xpn"><b>' + Math.round(p.xp) + '</b> / ' + need + '</span></div>' + UI.bar(p.xp / need * 100, 'blue') +
      '<div class="lv-dp ' + (p.dp ? 'on' : '') + '">' + UI.ico('bolt') + '<b>' + p.dp + '</b> نقاط تطوير متاحة</div></div>' +
      '<div class="lv-note">' + UI.more('', 'تأتي الخبرة من التدريب الأسبوعي ومن المباريات (الأداء الجيد والدقائق الأكثر = خبرة أكثر).', 'كيف تُكتسب الخبرة؟') + '</div></div>';
  }

  // بطاقة الزخم والتألق: سلسلة المباريات، الزخم المؤقت، وبيئة النجوم
  function growthCard(p) {
    const gi = G.Growth ? G.Growth.info(p) : null;
    if (!gi) return '';
    const dots = [];
    const filled = gi.hot ? gi.need : gi.streak % gi.need;
    for (let i = 0; i < gi.need; i++) dots.push('<span class="lv-dot' + (i < filled ? ' on' : '') + '"></span>');
    let h = '<div class="card"><div class="row sb"><h3 style="margin:0">🔥 الزخم والتألق</h3>' + (gi.hot ? '<span class="pill y">نشط ×' + G.Growth.HOT_XP + '</span>' : '') + '</div>' +
      '<div class="lv-dots">' + dots.join('') + '<span class="sm mut"> ' + gi.streak + ' مباريات متتالية متألقة</span></div>' +
      '<div class="sm mut" style="margin:6px 0 8px">' + UI.more('تألّق بتقييم ' + gi.thr.toFixed(1) + '+ في ' + gi.need + ' مباريات متتالية لتنال مكافأة خبرة.', 'يُشترط لعب 30 دقيقة فأكثر في كل مباراة. المكافأة: +1 مستوى خبرة وتحسّن سماتك الأهم، وتتضاعف خبرتك ما دام تألقك مستمرًا. لحظات التألق (هاتريك، نجم المباراة، تقييم 9+) ترفع تقييمك مؤقتًا، والجوائز الفردية في نهاية الموسم تُرقّي مستواك.') + '</div>';
    h += '<div class="lv-tiles"><div class="trt"><small>زخم التألق</small><b class="' + (gi.glow ? 'gold' : '') + '">' + (gi.glow ? '+' + gi.glow : '—') + '</b><em>' + (gi.glow ? gi.left + ' مباريات' : 'غير نشط') + '</em></div>' +
      '<div class="trt"><small>بيئة الفريق</small><b>' + (gi.T ? Math.round(gi.T) : '—') + '</b><em>أفضل 8 زملاء</em></div>' +
      '<div class="trt ' + (gi.xpPct ? 'hi' : '') + '"><small>مضاعف الخبرة</small><b class="' + (gi.xpPct ? 'pos' : '') + '">×' + (1 + gi.xpPct / 100).toFixed(2) + '</b><em>إجمالي</em></div></div>';
    if (gi.syn > 0.02) h += '<div class="sm" style="margin-top:4px">' + UI.more('<span class="pos">أثر زملاء الطراز الرفيع · خبرة +' + gi.mentorPct + '٪</span>', '<div class="kv"><span>أثر زملاء الطراز الرفيع</span><span class="pos">خبرة +' + gi.mentorPct + '٪</span></div><div class="kv"><span>أثره على أدائك</span><span class="pos">تقييم +' + gi.perfRating.toFixed(2) + ' · سمات اللحظات +' + gi.perfAttr + '</span></div>' + (gi.stars.length ? '<div class="sm mut">أبرزهم: ' + gi.stars.map(esc).join('، ') + '</div>' : ''), 'التفاصيل') + '</div>';
    else h += '<div class="sm mut">' + UI.more('', 'الانتقال إلى فريق يضم نجومًا كبارًا (متوسط أفضل 8 زملاء 72 فأكثر) يرفع أداءك ويزيد خبرتك لأنك تحتكّ بهم يوميًا.', 'كيف يؤثر زملاء النجوم؟') + '</div>';
    h += '</div>';
    return h;
  }

  // اللياقة بطبقتيها: الأساس البدني (بطيء) والجاهزية (تنخفض بالمباريات وتتعافى بالراحة) — كلاهما أرقام اللاعب الفعلية
  function fitCard(p) {
    const f = G.Stamina.info(p), ceil = Math.round(G.Stamina.ceil(p, G.S.training && G.S.training.intensity));
    return '<div class="card fitc"><h3>🔋 لياقتك البدنية</h3>' +
      '<div class="kv"><span>اللياقة الأساسية</span><span>' + f.cond + ' — ' + f.condLabel + '</span></div>' + UI.bar(f.cond, f.cond < 55 ? 'red' : f.cond < 70 ? 'gold' : '') +
      '<div class="kv" style="margin-top:8px"><span>الجاهزية الآن</span><span>' + f.fit + '% — ' + f.label + '</span></div>' + UI.bar(f.fit, f.fit < 50 ? 'red' : f.fit < 75 ? 'gold' : '') +
      '<div class="sm" style="margin-top:8px">' + UI.more('', 'الأساس يتغيّر ببطء بحسب سمتك البدنية وعمرك وتدريبك ودقائقك، والجاهزية تهبط بعد المباراة وتتعافى بالراحة حتى سقف ≈' + ceil + '% بشدتك الحالية. الإرهاق داخل المباراة مؤقت ويبدأ من جاهزيتك ولا يتراكم.', 'كيف تُحسب؟') + '</div></div>';
  }

  // Build 38: أيقونة لكل تركيز تدريبي (كانت أزرارًا نصية متطابقة)
  const FOCUS_IC = { balanced: 'sliders', pac: 'bolt', sho: 'target', pas: 'pass', dri: 'zig', phy: 'dumbbell', def: 'shield', iq: 'brain', gk: 'glove' };

  function trainTab(p) {
    const S = G.S, t = S.training, I = T().INTENSITY;
    const keys = T().relevant(p);
    const focusList = T().FOCUS.filter((f) => f.id === 'balanced' || keys.indexOf(f.id) >= 0 || (p.pos !== 'GK' && f.id !== 'gk'));
    let h = levelCard(p) + growthCard(p) + '<div class="card"><h3>🎯 تركيز التدريب</h3><div class="chips foc">' +
      focusList.map((f) => '<button class="chip ' + (t.focus === f.id ? 'on' : '') + '" data-a="setFocus" data-v="' + f.id + '">' + (FOCUS_IC[f.id] ? UI.ico(FOCUS_IC[f.id]) : '') + f.ar + '</button>').join('') + '</div>';
    if (t.focus !== 'balanced') {
      const pr = p.prog && p.prog[t.focus] ? p.prog[t.focus] : 0;
      h += '<div class="row sb sm" style="margin-top:10px"><span>تقدّم ' + G.Players.ATTR_AR[t.focus] + '</span><span>' + Math.round(pr) + '%</span></div>' + UI.bar(pr, 'gold') + '<div class="sm" style="margin-top:6px">' + UI.more('', 'عند 100% ترتفع السمة تلقائيًا نقطة واحدة (ضمن سقف الموسم وإمكاناتك).', 'كيف يعمل؟') + '</div>';
    } else h += '<div class="sm" style="margin-top:8px">' + UI.more('يوزّع التقدّم على أهم 3 سمات لمركزك', 'عند وصول تقدّم أي سمة إلى 100% ترتفع نقطة واحدة تلقائيًا (ضمن سقف الموسم وإمكاناتك).', 'المزيد') + '</div>';
    const inj = t.intensity === 'heavy' ? 'مرتفع' : t.intensity === 'normal' ? 'متوسط' : 'منخفض';
    h += '</div><div class="card"><h3>💪 شدة التدريب</h3><div class="seg3">' +
      Object.keys(I).map((k) => '<button class="chip ' + (t.intensity === k ? 'on' : '') + '" data-a="setIntensity" data-v="' + k + '">' + I[k].ar + '</button>').join('') + '</div>' +
      '<div class="lv-tiles four"><div class="trt"><small>الخبرة الأسبوعية</small><b>×' + I[t.intensity].xp + '</b></div><div class="trt"><small>تعافي أسبوعي</small><b>' + Math.round(G.Stamina.recRate(p, t.intensity, p.inj > 0) * 100) + '%</b></div>' +
      '<div class="trt ' + (t.intensity === 'heavy' ? 'warn' : '') + '"><small>خطر الإصابة</small><b class="sm-b">' + inj + '</b></div><div class="trt"><small>مرافق ' + esc(UI.cname(p.club)) + '</small><b>×' + T().facility(p.club).toFixed(2) + '</b></div></div></div>';
    h += fitCard(p);
    h += '<div class="notice">' + UI.more('⚠️ التطور تدريجي بالتصميم', 'حدّ أقصى ' + T().seasonCap(p.age) + ' نقاط لكل سمة في الموسم بعمر ' + p.age + '، ولا تتجاوز السمة حدّ إمكاناتك.', 'التفاصيل') + '</div>';
    return h;
  }

  function attrRow(p, k) {
    const c = T().canSpend(p, k), g = p.gain[k] || 0, cap = T().seasonCap(p.age), v = p.a[k];
    const rel = (G.Players.OVR_W[p.pos][k] || 0);
    return '<div class="attr"><div class="nm"><div>' + G.Players.ATTR_AR[k] + (rel >= 0.2 ? ' <span class="pill g">أساسية</span>' : '') + '</div><div class="sm mut">هذا الموسم +' + g + ' / ' + cap + (c.ok ? ' · التكلفة ' + c.cost : c.reason ? ' · ' + c.reason : '') + '</div>' + UI.bar(v, v >= 80 ? 'gold' : '') + '</div>' +
      '<div class="v">' + v + '</div><button class="plus" data-a="spendAttr" data-v="' + k + '"' + (c.ok ? '' : ' disabled') + '>+</button></div>';
  }
  function attrsTab(p) {
    const keys = G.Players.ATTRS.filter((k) => (k === 'gk' ? p.pos === 'GK' : p.pos === 'GK' ? !!G.Players.OVR_W.GK[k] : true));
    const rel = T().relevant(p).filter((k) => keys.indexOf(k) >= 0).sort((a, b) => G.Players.OVR_W[p.pos][b] - G.Players.OVR_W[p.pos][a]);
    const oth = keys.filter((k) => rel.indexOf(k) < 0);
    return '<div class="card"><div class="row sb"><div><div class="sm mut">التقييم العام</div><div class="ovr ' + UI.tierCls(p) + '">' + p.ovr + '</div></div><div class="stat" style="min-width:110px"><b class="' + (p.dp ? 'gold' : '') + '">' + p.dp + '</b><small>نقاط تطوير متاحة</small></div></div></div>' +
      '<div class="card">' + UI.radar(p) + '</div>' +
      '<div class="card"><h4>السمات المؤثرة في مركزك (' + G.POS_AR[p.pos] + ')</h4>' + rel.map((k) => attrRow(p, k)).join('') + '</div>' +
      (oth.length ? '<div class="card"><h4>سمات أخرى</h4>' + oth.map((k) => attrRow(p, k)).join('') + '</div>' : '') +
      '<p class="sm mut">تكلفة النقطة: 1 للسمة تحت 65، 2 حتى 80، 3 فوق 80.</p>';
  }

  function coachTab(p) {
    const comp = G.Coach.competitors(p), info = p.roleInfo || {};
    let h = '<div class="card"><div class="row sb"><h3 style="margin:0">قرار المدرب</h3>' + UI.rolePill(p.role) + '</div><p class="mut">' + esc(info.text || '') + '</p>' +
      '<div class="kv"><span>ثقة المدرب</span><span>' + Math.round(p.trust) + ' — ' + G.Coach.trustLabel(p.trust) + '</span></div>' + UI.bar(p.trust, p.trust < 30 ? 'red' : '') +
      '<div class="kv" style="margin-top:6px"><span>تقييم المدرب لأدائك</span><span>' + G.Coach.evaluation(p) + '</span></div>' +
      '<div class="kv"><span>الجاهزية</span><span>' + Math.round(p.fit) + '%</span></div><div class="kv"><span>اللياقة الأساسية</span><span>' + Math.round(G.Stamina.cond(p)) + '</span></div>' +
      (info.diff != null && info.diff > -90 ? '<div class="kv"><span>فارقك عن أضعف أساسي في مركزك</span><b class="' + (info.diff >= 0 ? 'pos' : 'neg') + ' ltr">' + (info.diff > 0 ? '+' : '') + info.diff + '</b></div>' : '') +
      '<div style="margin-top:8px"><div class="sm mut" style="margin-bottom:4px">آخر التقييمات</div>' + UI.formDots(p.form) + '</div></div>';
    h += '<div class="card"><h4>المنافسون على مركزك</h4>' + (comp.length ? '<table class="t"><tr><th class="l">اللاعب</th><th>المركز</th><th>العمر</th><th>التقييم</th><th>فارق</th></tr>' +
      comp.map((q) => { const d = p.ovr - q.ovr; return '<tr><td class="l">' + esc(q.n) + '</td><td>' + q.pos + '</td><td>' + q.age + '</td><td><b>' + q.ovr + '</b></td><td class="ltr ' + (d >= 0 ? 'pos' : 'neg') + '">' + (d > 0 ? '+' : '') + d + '</td></tr>'; }).join('') + '</table>' : '<div class="mut">لا منافسين مباشرين.</div>') + '</div>';
    h += '<div class="notice">' + UI.more('كيف تكسب مكانك في التشكيلة؟', 'ارفع تقييمك، اجتهد في الدقائق القليلة (تقييم فوق 6.5 يرفع ثقة المدرب)، حافظ على اللياقة، وفكّر في الإعارة إن طالت فترة الجلوس.', 'النصائح') + '</div>';
    return h;
  }

  function posTab(p) {
    const opts = G.Coach.positionOptions(p);
    return '<div class="card"><div class="kv"><span>مركزك الحالي</span><b>' + G.POS_AR[p.pos] + ' (' + p.pos + ')</b></div><div class="kv"><span>تقييمك فيه</span><b>' + p.ovr + '</b></div></div>' +
      '<div class="card"><h4>المراكز البديلة (بحسب سماتك الحالية)</h4>' + opts.map((o) => '<div class="row sb" style="padding:7px 0;border-bottom:1px solid rgba(36,50,79,.5)"><span class="grow"><b>' + G.POS_AR[o.pos] + '</b> <span class="mut sm">' + o.pos + '</span></span><span class="ovr sm">' + o.ovr + '</span>' +
        (o.ok ? '<button class="btn sm" data-a="posAsk" data-v="' + o.pos + '">تغيير</button>' : '<span class="pill r">غير مناسب</span>') + '</div>').join('') + '</div>' +
      '<div class="sm mut">' + UI.more('', 'يُسمح بالتغيير إذا كان انخفاض التقييم ≤ 4. التغيير يكلّفك قليلًا من ثقة المدرب، وقد يمنحك فرص لعب أكثر إن كان المركز الجديد أقل ازدحامًا في ناديك.', 'شروط تغيير المركز') + '</div>';
  }

  UI.screens.train = () => {
    const p = me();
    const tabs = UI.tabs('tr', [['train', 'التدريب'], ['attrs', 'السمات'], ['coach', 'المدرب'], ['pos', 'المركز']], 'train');
    const t = UI.curTab('tr', 'train');
    return tabs + (t === 'train' ? trainTab(p) : t === 'attrs' ? attrsTab(p) : t === 'coach' ? coachTab(p) : posTab(p));
  };

  UI.on('setFocus', (v) => { G.S.training.focus = v; G.Save.save(); });
  UI.on('setIntensity', (v) => { G.S.training.intensity = v; G.Save.save(); });
  UI.on('spendAttr', (k) => {
    const p = me(), r = T().spend(p, k);
    if (!r.ok) { UI.toast(r.reason); return; }
    G.Coach.decide();
    G.Save.save();
    UI.toast(G.Players.ATTR_AR[k] + ' ← ' + p.a[k] + ' · التقييم ' + p.ovr + (r.delta ? ' (+' + r.delta + ')' : ''));
    UI.fx('coin');
  });
  UI.on('posAsk', (pos) => {
    UI.confirm('تغيير المركز إلى ' + G.POS_AR[pos] + '؟', 'سيتغير تقييمك وتُعاد قراءة موقعك في التشكيلة. تنخفض ثقة المدرب قليلًا.', () => {
      const r = G.Coach.changePosition(me(), pos);
      if (r.ok) { G.Coach.decide(); G.Save.save(); }
      UI.toast(r.msg); UI.render();
    }, 'تغيير');
    return false;
  });
})(window.G = window.G || {});
