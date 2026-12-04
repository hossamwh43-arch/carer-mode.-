/* press_gen.js — محرك صياغة الأخبار (Build 39 «الصحافة الذكية»)
 * بدل قالب جاهز واحد لكل خبر: العنوان = «نواة» + «ذيل» اختياري، والنص = جملة الحدث + معلومة من الواقع + خاتمة،
 * وفي كل جملة «فتحات مترادفة» [win] [night] … تُحلّ بتجزئة ثابتة ⇒ آلاف التوليفات المختلفة من بنوك صغيرة.
 * «الحقائق» جمل تُشتق من بيانات اللاعب/النادي الحالية (أهداف الموسم، الصناعات، التقييم، السن، ترتيب النادي) فيصير الخبر مرتبطًا بالواقع.
 * قاعدة ذهبية: لا U.rnd هنا إطلاقًا — كل اختيار دالة H(مفتاح) الثابتة التي يمرّرها press.js. الملف بلا حالة؛
 * «ذاكرة التنويع» (ما استُعمل مؤخرًا) يحتفظ بها press.js في S.press.rc ويمرّرها هنا كمجموعة. */
(function (G) {
  'use strict';
  const PG = (G.PressGen = {});
  const B = {}, CAT = {};
  PG.banks = B;
  // تسجيل بنك نوع خبر: tones = { p:{h,t,s,z}, c:{…}, n:{…} }، cat = P لاعب | C نادٍ/دوري | N بلا حقائق
  PG.add = (kind, tones, cat) => { B[kind] = Object.assign(B[kind] || {}, tones); CAT[kind] = cat || CAT[kind] || 'N'; };
  PG.has = (kind, tone) => !!(B[kind] && B[kind][tone] && B[kind][tone].h && B[kind][tone].h.length);
  PG.tones = (kind) => ['p', 'c', 'n'].filter((t) => PG.has(kind, t));
  PG.kinds = () => Object.keys(B);

  // ---------- المترادفات: [اسم] ⇒ بديل بحسب التجزئة (كل بديل صالح نحويًا بصيغة المذكر المفرد) ----------
  const SYN = {
    win: ['يُسقط', 'يهزم', 'يتغلّب على', 'يتفوّق على', 'يُحرج', 'يقهر', 'ينتصر على'],
    night: ['ليلة', 'أمسية', 'مباراة', 'جولة'],
    gr: ['استثنائية', 'ساحرة', 'لا تُنسى', 'مدوّية', 'خارقة'],
    bad: ['كارثية', 'باهتة', 'مخيّبة', 'سوداء', 'ثقيلة'],
    shake: ['يهزّ الشباك', 'يوقّع على أهدافه', 'يمطر المرمى بالأهداف', 'يفتك بالدفاعات'],
    hot: ['يشتعل', 'يتوهّج', 'يلتهب', 'يحلّق'],
    cold: ['يخبو', 'يتعثّر', 'يتراجع', 'يتلعثم'],
    fans: ['الجماهير', 'المدرّجات', 'الأنصار', 'عشّاق الفريق'],
    crit: ['النقّاد', 'المحللون', 'الخبراء', 'المتابعون'],
    ever: ['هذا الموسم', 'في هذه المرحلة', 'حتى الآن', 'في الأسابيع الأخيرة'],
    sc: ['يحسم', 'يخطف', 'ينتزع', 'يقتنص']
  };
  PG.SYN = SYN;

  // ---------- الخواتيم المشتركة (للنبرة) ----------
  const Z = {
    p: ['ويبدو أن الأفضل لم يأتِ بعد.', 'والمتابعون يترقّبون المزيد من هذا الأداء.', 'وهو ما يمنح الفريق دفعة معنوية كبيرة.', 'وتبقى الاستمرارية هي الاختبار الحقيقي.', 'ويستحق ما قيل عنه من إشادة.', 'وكل المؤشرات تقول إنه في طريقه إلى الأفضل.'],
    c: ['والأسئلة بعد هذا المشهد أكثر من الإجابات.', 'والحكم الحقيقي يأتي مع الأيام.', 'والوقت ليس في صالحه إن استمر الحال هكذا.', 'ويرى كثيرون أن المراجعة لم تعد خيارًا بل ضرورة.', 'والمطلوب ردّ فعل سريع قبل أن يتحوّل الأمر إلى أزمة.', 'والنقد جزء من الطريق إلى الأفضل.'],
    n: ['والأسابيع المقبلة كفيلة بكشف الصورة كاملة.', 'وتبقى المتابعة هي سيّدة الموقف.', 'وننتظر ما ستحمله الجولات القادمة.', 'والأرقام وحدها لا تروي القصة كاملة.', 'ولكل حدث ما بعده، فلننتظر.', 'والمشهد مفتوح على كل الاحتمالات.']
  };

  // ---------- أدوات النصوص العربية: العدّ والمعدود ----------
  const cnt = (n, one, two, pl, sg) => (n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? n + ' ' + pl : n + ' ' + sg);
  const derive = (c) => {
    const d = Object.assign({}, c);
    if (c.gt != null) d.gtx = cnt(c.gt, 'هدف واحد', 'هدفين', 'أهداف', 'هدفًا');
    if (c.at != null) d.atx = cnt(c.at, 'تمريرة حاسمة', 'تمريرتين حاسمتين', 'تمريرات حاسمة', 'تمريرة حاسمة');
    if (c.age != null) d.agex = cnt(c.age, 'عام', 'عامين', 'أعوام', 'عامًا');
    if (c.g != null && d.gg == null) d.gg = cnt(c.g, 'هدف', 'هدفين', 'أهداف', 'هدفًا');
    if (typeof c.a === 'number') d.aa = cnt(c.a, 'تمريرة حاسمة', 'تمريرتين حاسمتين', 'تمريرات حاسمة', 'تمريرة حاسمة');
    if (typeof c.k === 'number') { d.kw = cnt(c.k, 'أسبوع', 'أسبوعين', 'أسابيع', 'أسبوعًا'); d.kj = cnt(c.k, 'جولة', 'جولتين', 'جولات', 'جولة'); d.km = cnt(c.k, 'مباراة', 'مباراتين', 'مباريات', 'مباراة'); d.kv = cnt(c.k, 'انتصار', 'انتصارين', 'انتصارات', 'انتصارًا'); }
    if (typeof c.gp === 'number') d.gpx = cnt(c.gp, 'نقطة واحدة', 'نقطتين', 'نقاط', 'نقطة');
    if (typeof c.k === 'number') d.kg = cnt(c.k, 'هدف', 'هدفين', 'أهداف', 'هدفًا');
    if (typeof c.r === 'number') d.rj = cnt(c.r, 'جولة', 'جولتين', 'جولات', 'جولة');
    // Build 41 (القصص الكبرى): عدّاد المواسم n ⇒ ns، وعدّاد الألقاب المتتالية k ⇒ kt
    if (typeof c.n === 'number') d.ns = cnt(c.n, 'موسم', 'موسمين', 'مواسم', 'موسمًا');
    if (typeof c.k === 'number') d.kt = cnt(c.k, 'لقب واحد', 'لقبين', 'ألقاب', 'لقبًا');
    return d;
  };
  PG.derive = derive;
  PG.cnt = cnt;

  // ---------- الحقائق: جمل مشتقة من الواقع (كلٌّ بشرطها) ----------
  const FP = [
    [(c) => c.gt >= 4 && c.ap >= 5, ['وقد سجّل {gtx} هذا الموسم.', 'ورصيده التهديفي بلغ {gtx} حتى الآن.', 'ويملك في سجلّه {gtx} هذا الموسم.']],
    [(c) => c.at >= 3, ['وصنع {atx} لزملائه هذا الموسم.', 'ولديه في سجلّه {atx} حتى الآن.']],
    [(c) => c.ar && Number(c.ar) >= 7.2 && c.ap >= 8, ['ومعدّل تقييمه {ar} من الأعلى في {lg}.', 'وبمعدّل تقييم {ar} يُعدّ من أنضج لاعبي {lg} هذا الموسم.']],
    [(c) => c.age != null && c.age <= 21, ['ولا يتجاوز عمره {agex}، ما يضاعف الحديث عن مستقبله.', 'وهو في {agex} فقط، والطريق أمامه طويل.']],
    [(c) => c.age != null && c.age >= 33, ['ورغم بلوغه {agex} ما زال يقدّم ما يُدهش.', 'وفي {agex} يواصل تحدّي الزمن.']],
    [(c) => c.ovr >= 88, ['ويحمل تصنيفًا عامًا يبلغ {ovr} ضمن نخبة العالم.']],
    [(c) => c.rank && c.rank <= 3, ['وفريقه {c} يتنافس في القمة (المركز {rank}).', 'ويقف ناديه {c} في المركز {rank} من جدول {lg}.']],
    [(c) => c.rank && c.nclubs && c.rank >= c.nclubs - 3, ['وفريقه {c} يعاني في المركز {rank}.', 'ويقبع ناديه {c} في المركز {rank} من {lg}.']],
    [(c) => c.rank && c.nclubs && c.rank > 3 && c.rank < c.nclubs - 3, ['ويحتل ناديه {c} المركز {rank} في {lg}.']],
    [(c) => c.nat && c.ovr >= 80, ['ويمثّل منتخب {nat} بين الكبار.']]
  ];
  const FC = [
    [(c) => c.rkc && c.rko, ['ويحتل الفائز المركز {rko} بينما يقف الخاسر في المركز {rkc}.']],
    [(c) => c.lg, ['والنتيجة تعيد خلط الأوراق في {lg}.', 'وتتجه الأنظار في {lg} إلى ما بعد هذه المفاجأة.']]
  ];
  // معاينة مباراتك: أخطر لاعبي الخصم وفارق الترتيب
  const FU = [
    [(c) => c.x && c.y >= 3, ['وأخطر لاعبي {opp} هو {x} برصيد {y} أهداف هذا الموسم.', 'ويحذّر المدرب من {x} أخطر هدّافي {opp} ({y} أهداف).']],
    [(c) => c.rkm && c.rko && c.rko < c.rkm - 3, ['ويتفوّق {opp} في الترتيب بفارق ملحوظ، ما يجعل المباراة اختبارًا حقيقيًا.']],
    [(c) => c.rkm && c.rko && c.rko > c.rkm + 3, ['ويتقدّم فريقك في الترتيب، لكن لا مكان للتراخي أمام خصم يملك ما يخسره.']]
  ];
  const facts = (cat, c, H, key) => {
    const pool = cat === 'P' ? FP : cat === 'C' ? FC : cat === 'U' ? FU.concat(FP) : [];
    const ok = pool.filter((f) => { try { return f[0](c); } catch (e) { return false; } });
    if (!ok.length) return null;
    const f = ok[Math.floor(H(key + '|f') * ok.length) % ok.length];
    return f[1][Math.floor(H(key + '|fv') * f[1].length) % f[1].length];
  };

  // ---------- الاختيار مع «ذاكرة التنويع»: يتجنب ما استُعمل مؤخرًا ما أمكن ----------
  const choose = (arr, H, key, fresh, id) => {
    if (!arr || !arr.length) return null;
    const n = arr.length, s = Math.floor(H(key) * n) % n;
    for (let i = 0; i < n; i++) { const j = (s + i) % n; if (!fresh || !fresh[id + j]) return { v: arr[j], id: id + j }; }
    return { v: arr[s], id: id + s };
  };
  const slots = (s, H, key) => { let i = 0; return String(s).replace(/\[(\w+)\]/g, (m, k) => { const a = SYN[k]; if (!a) return ''; return a[Math.floor(H(key + '|' + k + (i++)) * a.length) % a.length]; }); };
  const SEPS = [': ', ' — ', '… '];
  const joinHead = (core, tail, H, key) => {
    if (!tail) return core;
    if (/^و/.test(tail)) return core + ' ' + tail;
    return core + SEPS[Math.floor(H(key + '|sep') * SEPS.length) % SEPS.length] + tail;
  };

  // الواجهة: يصنع {h, b, ids} لنوع ونبرة وسياق، أو null إن لم يوجد بنك
  PG.make = (kind, tone, ctx0, H, key, fresh) => {
    const bank = B[kind] && B[kind][tone];
    if (!bank || !bank.h || !bank.h.length) return null;
    const ctx = derive(ctx0), ids = [];
    const take = (arr, salt, id) => { const r = choose(arr, H, key + '|' + salt, fresh, kind + tone + id); if (r) ids.push(r.id); return r ? r.v : null; };
    const core = take(bank.h, 'h', 'h');
    const tail = bank.t && bank.t.length && H(key + '|tt') < 0.62 ? take(bank.t, 't', 't') : null;
    const s1 = take(bank.s, 's', 's');
    const fact = H(key + '|fq') < 0.78 ? facts(CAT[kind] || 'N', ctx, H, key) : null;
    const zs = bank.zo ? (bank.z || []) : (bank.z || []).concat(Z[tone] || []); // zo: خواتيم هذا البنك فقط (الخواتيم العامة لا تناسب كل نوع)
    const zc = H(key + '|zq') < 0.8 ? take(zs, 'z', 'z') : null;
    const head = joinHead(slots(core, H, key + '|hs'), tail ? slots(tail, H, key + '|ts') : null, H, key);
    const body = [s1 ? slots(s1, H, key + '|ss') : '', fact || '', zc ? slots(zc, H, key + '|zs') : ''].filter(Boolean).join(' ');
    return { h: head, b: body, ids, ctx };
  };
  // ملاحظة: الإسناد النهائي للمتغيّرات {…} يتم في press.js عبر fill() بعد استدعاء make ثم تمرير النتيجة له.
})(window.G = window.G || {});
