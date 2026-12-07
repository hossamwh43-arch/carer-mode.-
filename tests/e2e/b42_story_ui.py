"""Build 42 «الحكاية» — الواجهة: بطاقة المفترق في الرئيسية، ورقة القرار بخياراتها وأثرها المبيَّن، ورقة النتيجة، شاشة «حكايتي»
(اليوميات · الشخصيات · معرض النهايات)، توقّف المحاكاة عند المفترق، لحظات الحياة، الاعتزال والسؤال الأخير وورقة الخاتمة،
حفظ النهاية وإعادة التحميل، الحفظ القديم المتقاعد بلا S.story، بلا تمرير أفقي ولا رموز خام ولا أخطاء، أهداف اللمس ≥ 44px،
والعرض لا يستهلك العشوائية. عموديًا وأفقيًا. (Chromium فقط — لا جهاز أندرويد حقيقي.)
الاستخدام: python3 tests/e2e/b42_story_ui.py [مجلد_اللقطات] [العرض=390]"""
import sys, os, json
from common import *
import common
common.SHOTS = sys.argv[1] if len(sys.argv) > 1 else ''
VW = int(sys.argv[2]) if len(sys.argv) > 2 else 390

def tap_ok(page, sel, label, minh=44):
    els = page.query_selector_all(sel)
    bad = [round(e.bounding_box()['height']) for e in els if e.bounding_box() and e.bounding_box()['height'] < minh - 0.5]
    check(len(els) > 0 and not bad, '%s: أهداف اللمس ≥ %dpx (%d عنصرًا%s)' % (label, minh, len(els), (' · أصغر ' + str(min(bad))) if bad else ''))

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': VW, 'height': 844}, locale='ar', device_scale_factor=2)
    page = ctx.new_page(); page.set_default_timeout(90000); attach_errors(page)
    new_game(page, pos='ST', age=19)
    S = lambda js: ev(page, js)
    go = lambda r: (S("G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % r), page.wait_for_timeout(250))
    check(float(S('G.VERSION')) >= 4.14 and S('G.BUILD').startswith('Build'), 'الإصدار ≥ 4.14 (%s / %s)' % (S('G.VERSION'), S('G.BUILD')))
    check(S("typeof G.UI.storyCard") == 'function' and S("typeof G.UI.screens.story") == 'function' and S("typeof G.Story.answer") == 'function', 'واجهة الحكاية ومحركها محمّلان')

    # ---- 1) قبل أول أسبوع: لا حالة، شاشة تمهيدية، معرض مخفي ----
    check(S("!G.S.story"), 'لا S.story قبل أول أسبوع')
    rng0 = S("JSON.stringify(G.S.rng)")
    go('story'); nohs(page, 'حكايتي قبل البدء'); overflow(page, 'حكايتي قبل البدء')
    check('تبدأ حكايتك' in txt(page), 'شاشة تمهيدية قبل أول أسبوع')
    check(S("!G.S.story"), 'فتح الشاشة لا ينشئ حالة (قراءة فقط)')
    S("G.UI.sub.st='ends'; G.UI.render()"); page.wait_for_timeout(200)
    check(len(page.query_selector_all('.stx-n')) == 10 and len(page.query_selector_all('.stx-n.on')) == 0, 'معرض النهايات: 10 خانات كلها مخفية في البداية')
    check('نهاية مخفية' in txt(page), 'الخانات المخفية بتلميح بلا كشف الاسم')
    nohs(page, 'معرض النهايات'); overflow(page, 'معرض النهايات')
    check(S("JSON.stringify(G.S.rng)") == rng0, 'عرض الحكاية لا يستهلك العشوائية')

    # ---- 2) أول مفترق: بطاقة الرئيسية ----
    play_weeks(page, 4)
    check(S("!!(G.S.story && G.S.story.pend && G.S.story.pend.id==='n1')"), 'بعد 4 أسابيع يفتح «ليلة الوداع»')
    go('home'); nohs(page, 'الرئيسية'); overflow(page, 'الرئيسية بمفترق')
    check(len(page.query_selector_all('.stc')) == 1 and 'ليلة الوداع' in page.inner_text('.stc'), 'بطاقة المفترق في الرئيسية')
    check(not S(common.EMOJI_JS), 'لا رموز خام في الرئيسية مع البطاقة')
    tap_ok(page, '.stc [data-a="storyOpen"]', 'زر افتح المفترق')
    check('ينتهي بالصمت' in page.inner_text('.stc'), 'البطاقة تذكر مهلة الصمت')
    check(S("G.S.inbox.some(m=>m.kind==='story')"), 'رسالة الصندوق «مفترق في حكايتك»')
    go('inbox'); check('مفترق في حكايتك' in txt(page), 'الصندوق يعرض رسالة الحكاية'); nohs(page, 'الصندوق'); overflow(page, 'الصندوق')
    go('more'); check(len(page.query_selector_all('.tile[data-v="story"]')) == 1, 'بلاطة «حكايتي» في المزيد')
    check('!' in page.inner_text('.tile[data-v="story"]'), 'شارة «!» على البلاطة مع مفترق جارٍ')
    go('home')
    shot(page, 'b42_home_card')

    # ---- 3) ورقة المفترق ----
    rng1 = S("JSON.stringify(G.S.rng)")
    page.click('.stc [data-a="storyOpen"]'); page.wait_for_selector('#sheet .stq'); page.wait_for_timeout(250)
    check(len(page.query_selector_all('#sheet .stq-o')) == 3, 'ثلاثة خيارات في المفترق الأول')
    sh = page.inner_text('#sheet')
    check('ليلة الوداع' in sh and 'الفصل الأول' in sh and 'مفترق 1 من 13' in sh and S("G.S.story.cast.friend") in sh, 'الورقة: عنوان وفصل وعدّاد واسم الصديق المُعبّأ')
    check('{' not in sh and '}' not in sh, 'لا رموز {..} شاردة في نص المشهد')
    check(S("JSON.stringify(G.S.rng)") == rng1, 'فتح الورقة لا يستهلك العشوائية')
    check(page.evaluate("() => { const s = document.getElementById('sheet'); return s.scrollWidth <= s.clientWidth + 1 }"), 'ورقة المفترق بلا تمرير أفقي')
    tap_ok(page, '#sheet .stq-o', 'خيارات المفترق'); tap_ok(page, '#sheet .stq .btn', 'زر لاحقًا')
    shot(page, 'b42_sheet_node')
    page.click('#sheet [data-a="closeSheet"]'); page.wait_for_timeout(200)
    check(S("!!G.S.story.pend") and S("G.S.story.done.length") == 0, '«لاحقًا» يغلق الورقة والمفترق ما زال ينتظر')
    # إعادة الفتح ثم الإجابة
    page.click('.stc [data-a="storyOpen"]'); page.wait_for_selector('#sheet .stq-o'); page.wait_for_timeout(200)
    page.click('#sheet .stq-o[data-v="both"]'); page.wait_for_selector('#sheet .stq-out'); page.wait_for_timeout(250)
    out = page.inner_text('#sheet')
    check('اخترتَ' in out and 'سآخذ الحارة معي' in out and 'نصف الطريق' in out, 'ورقة النتيجة: الخيار والردّ')
    check(S("G.S.story.done.length") == 1 and S("G.S.story.pend") is None and S("G.S.story.f.vow") == 'both' and S("G.S.story.f.friend") == 'with', 'الإجابة سُجّلت: ميل وأعلام وإغلاق المفترق')
    check(S("G.S.story.t.r") == 1 and S("G.S.story.t.i") == 1, 'الميل: جذور +1 ومبدأ +1')
    tap_ok(page, '#sheet .stq .btn', 'أزرار ورقة النتيجة')
    shot(page, 'b42_sheet_out')
    page.click('#sheet [data-a="menuGo"][data-v="story"]'); page.wait_for_timeout(300)
    check(S("G.UI.cur") == 'story', 'زر «حكايتي» يفتح الشاشة')
    check(len(page.query_selector_all('.stc')) == 0, 'لا بطاقة مفترق بعد الإجابة')

    # ---- 4) شاشة حكايتي ----
    nohs(page, 'حكايتي'); overflow(page, 'حكايتي')
    t = txt(page)
    check('الفصل الأول' in t and 'ميول قراراتك' in t and 'اخترتَ' in t and 'ليلة الوداع' in t, 'الشاشة: الفصل، ميول القرارات، اليوميات')
    check(len(page.query_selector_all('.stx-acts li')) == 5 and len(page.query_selector_all('.stx-e.d')) == 1, 'خمسة فصول ويومية قرار واحدة')
    check(not S(common.EMOJI_JS), 'لا رموز خام في حكايتي')
    check(len(page.query_selector_all('.tabs .tab')) == 3, 'ثلاثة تبويبات في حكايتي (منطقة اللمس موسّعة بالتصميم العام)')
    shot(page, 'b42_story_now', True)
    S("G.UI.sub.st='cast'; G.UI.render()"); page.wait_for_timeout(200)
    names = [e.inner_text() for e in page.query_selector_all('.stx-c b')]
    check(len(names) == 3 and 'أبوك' in names and S("G.S.story.cast.friend") in names and S("G.S.story.cast.mentor") in names, 'الشخصيات: أبوك والصديق والمعلّم %s' % names)
    check('حملتَ الحارة معك' in page.inner_text('.stx-cast') and 'رفيق التجارب' in page.inner_text('.stx-cast'), 'حالة الشخصيات تعكس القرار')
    nohs(page, 'الشخصيات'); overflow(page, 'الشخصيات'); shot(page, 'b42_story_cast', True)
    S("G.UI.sub.st='ends'; G.UI.render()"); page.wait_for_timeout(200)
    nohs(page, 'النهايات'); overflow(page, 'النهايات')

    # ---- 5) أثر القرار المبيَّن والمحدود: مفترق «أول راتب» (يكلّف مالًا) ----
    S("G.Money.st().bal = 400000; G.S.story.pend = {id:'n2', s:G.S.season, w:G.S.week, w0:G.S.season*39+G.S.week}; G.UI.cur='home'; G.UI.render()"); page.wait_for_timeout(250)
    page.click('.stc [data-a="storyOpen"]'); page.wait_for_selector('#sheet .stq-o'); page.wait_for_timeout(200)
    check('يكلّفك' in page.inner_text('#sheet .stq-o[data-v="home"]'), 'الخيار الذي يكلّف مالًا يبيّن التكلفة قبل القرار')
    check('الشعبية' in page.inner_text('#sheet .stq-o[data-v="watch"]'), 'الخيار الذي يمسّ الشعبية يبيّنها')
    bal0 = S("G.Money.st().bal")
    page.click('#sheet .stq-o[data-v="home"]'); page.wait_for_selector('#sheet .stq-out'); page.wait_for_timeout(250)
    bal1 = S("G.Money.st().bal"); w = S("G.S.players[G.S.user].ct.w")
    check(0 < bal0 - bal1 <= 3 * w + 1, 'الرصيد نقص بقدر ≤ 3 أسابيع راتب (%d من %d)' % (bal0 - bal1, w))
    check(len(page.query_selector_all('#sheet .stq-chip.dn')) >= 1 and 'المال' in page.inner_text('#sheet .stq-chips'), 'ورقة النتيجة تعرض أثر المال')
    page.click('#sheet [data-a="closeSheet"]'); page.wait_for_timeout(200)

    # ---- 6) لحظة حياة: بطاقة صغيرة وتُسحب بعد الاطلاع ----
    S("G.S.story.iv.push({id:'d1', s:G.S.season, w:G.S.week, n:99}); G.S.story.seen = G.S.story.iv.length-1; G.UI.cur='home'; G.UI.render()"); page.wait_for_timeout(250)
    check(len(page.query_selector_all('.stc.stc-i')) == 1 and 'أكلتَ جيدًا' in page.inner_text('.stc.stc-i'), 'بطاقة «من حكايتك» للحظة حياة جديدة')
    nohs(page, 'بطاقة اللحظة'); overflow(page, 'بطاقة اللحظة')
    go('story'); go('home')
    check(len(page.query_selector_all('.stc.stc-i')) == 0, 'البطاقة تختفي بعد زيارة حكايتي')

    # ---- 6ب) وضع حكايتي: المحاكاة ممنوعة افتراضيًا (الأسابيع والموسم والنتيجة الفورية) ومفتاح الإعدادات يعيدها ----
    S("G.UI.prefs.storyNoSim=true; G.UI.cur='home'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(250)
    check(S("G.UI.simLocked()") is True, 'المنع مفعّل افتراضيًا')
    check(page.query_selector('.simcard.sim-lock') is not None and page.query_selector('[data-a="simOpen"]') is None and page.query_selector('[data-a="simGo"]') is None, 'الرئيسية: بطاقة «وضع حكايتي» بدل أزرار المحاكاة')
    nohs(page, 'بطاقة المنع'); overflow(page, 'بطاقة المنع')
    go('matches')
    check(page.query_selector('[data-a="playMatch"][data-v2="s"]') is None and page.query_selector('.mcta [data-a="playMatch"][data-v2="i"]') is not None, 'مركز المباريات: لا «نتيجة فورية» وزر اللعب التفاعلي باقٍ')
    wk = S("G.S.week"); S("G.UI.acts.simGo('weeks', 1)"); page.wait_for_timeout(400)
    check(S("G.S.week") == wk and not S("!!G.UI._sim"), 'استدعاء المحاكاة مباشرة لا يقدّم الأسابيع')
    pm = S("G.S.matchLog.length"); S("G.UI.acts.playMatch(G.Season.pending().id, 's')"); page.wait_for_timeout(300)
    check(S("G.S.matchLog.length") == pm and S("!!G.Season.pending()"), 'استدعاء النتيجة الفورية مباشرة لا يلعب المباراة')
    go('settings')
    check(page.query_selector('[data-a="prefToggle"][data-v="storyNoSim"].on') is not None, 'الإعدادات: مفتاح «منع المحاكاة» مفعّل')
    page.click('[data-a="prefToggle"][data-v="storyNoSim"]'); page.wait_for_timeout(250)
    check(S("G.UI.prefs.storyNoSim") is False, 'المفتاح يُطفئ المنع')
    go('home')
    check(page.query_selector('[data-a="simOpen"]') is not None, 'بعد الإطفاء ترجع أزرار المحاكاة')
    go('matches')
    check(page.query_selector('.mcta [data-a="playMatch"][data-v2="s"]') is not None, 'وترجع «نتيجة فورية»')
    go('settings'); page.click('[data-a="prefToggle"][data-v="storyNoSim"]'); page.wait_for_timeout(250); go('home')
    check(S("G.UI.simLocked()") is True and page.query_selector('.simcard.sim-lock') is not None, 'ويعود المنع عند إعادة التفعيل')
    S("G.UI.prefs.storyNoSim=false")

    # ---- 7) المحاكاة (إن فُعّلت) تتوقف عند المفترق الجديد كقاعدة توقف عادية، ولا تتوقف في «بلا توقف» ----
    S("G.S.story.done = G.S.story.done.filter(d=>d.id!=='n2'); G.S.story.lw = -999; G.S.story.li = G.S.season*39+G.S.week; G.UI.cur='home'; G.UI.render()")
    S("G.UI.simStart({mode:'event', weeks:38, rules:{story:true}, autoDP:false, rest:true})")
    page.wait_for_function("() => !G.UI._sim", timeout=60000); page.wait_for_timeout(500)
    check(S("G.S.simReport && G.S.simReport.stop && G.S.simReport.stop.reason") == 'story' or 'مفترق جديد في حكايتك' in txt(page), 'محاكاة الموسم كاملًا تتوقف عند مفترق جديد')
    check(S("G.UI.cur") == 'simreport' and page.query_selector('[data-a="storyOpen"]') is not None, 'تقرير المحاكاة يعرض زر فتح المفترق')
    check(S("!!G.S.story.pend"), 'المفترق الجديد مفتوح بانتظار قرارك')
    nohs(page, 'تقرير المحاكاة'); overflow(page, 'تقرير المحاكاة')
    page.click('[data-a="storyOpen"]'); page.wait_for_selector('#sheet .stq-o'); page.wait_for_timeout(200)
    page.click('#sheet [data-a="closeSheet"]'); page.wait_for_timeout(150)

    # ---- 8) أفقي: كل شاشات الحكاية والورقة ----
    page.set_viewport_size({'width': 844, 'height': 390}); page.wait_for_timeout(300)
    for r in ['home', 'story', 'more', 'inbox']:
        go(r); nohs(page, 'أفقي ' + r); overflow(page, 'أفقي ' + r)
    for tab in ['cast', 'ends']:
        S("G.UI.cur='story'; G.UI.sub.st='%s'; G.UI.render()" % tab); page.wait_for_timeout(200); nohs(page, 'أفقي ' + tab); overflow(page, 'أفقي ' + tab)
    S("G.UI.cur='home'; G.UI.render()"); page.wait_for_timeout(200)
    page.click('.stc [data-a="storyOpen"]'); page.wait_for_selector('#sheet .stq-o'); page.wait_for_timeout(250)
    check(page.evaluate("() => { const s = document.getElementById('sheet'); return s.scrollWidth <= s.clientWidth + 1 }"), 'ورقة المفترق أفقيًا بلا تمرير أفقي')
    page.click('#sheet [data-a="closeSheet"]'); page.wait_for_timeout(150)
    page.set_viewport_size({'width': VW, 'height': 844}); page.wait_for_timeout(300)

    # ---- 9) الاعتزال والسؤال الأخير والخاتمة ----
    S("G.S.story.pend = null; G.Season.retire(true); G.UI.cur='career'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(300)
    check(S("G.S.phase") == 'retired' and S("G.S.story.pend && G.S.story.pend.id") == 'n14', 'الاعتزال يفتح السؤال الأخير')
    check(len(page.query_selector_all('.stc.stc-fin')) == 1 and 'السؤال الأخير' in page.inner_text('.stc-fin'), 'سجل المتقاعد يعرض بطاقة «السؤال الأخير»')
    nohs(page, 'سجل المتقاعد'); overflow(page, 'سجل المتقاعد'); tap_ok(page, '.stc-fin [data-a="storyOpen"]', 'زر اختر فصلك الأخير')
    check(not page.evaluate("() => (document.querySelector('.stc-fin').textContent.match(/[\\u{1F300}-\\u{1FAFF}\\u2600-\\u27BF]/gu)||[]).join('')"), 'لا رموز خام في بطاقة السؤال الأخير')
    go('more'); check(len(page.query_selector_all('.tile[data-v="story"]')) == 1, 'بلاطة حكايتي متاحة بعد الاعتزال')
    go('career')
    page.click('.stc-fin [data-a="storyOpen"]'); page.wait_for_selector('#sheet .stq-o'); page.wait_for_timeout(250)
    check(len(page.query_selector_all('#sheet .stq-o')) == 4 and 'الختام' in page.inner_text('#sheet') and 'لا يمكن الرجوع' in page.inner_text('#sheet'), 'السؤال الأخير: أربعة خيارات وتنبيه بأنه نهائي')
    shot(page, 'b42_sheet_final')
    page.click('#sheet .stq-o[data-v="back"]'); page.wait_for_selector('#sheet .stq-out'); page.wait_for_timeout(250)
    endid = S("G.S.story.end && G.S.story.end.id")
    check(bool(endid) and S("G.Story.ENDINGS.some(e=>e.id==='%s')" % endid), 'القرار الأخير يحسم النهاية: %s' % endid)
    check(S("G.Story.gallery()['%s'].n" % endid) == 1, 'معرض النهايات يسجّل النهاية')
    page.click('#sheet [data-a="storyEnd"]'); page.wait_for_selector('#sheet .stq-end'); page.wait_for_timeout(300)
    ed = page.inner_text('#sheet')
    check(S("G.Story.ending('%s').ar" % endid) in ed and 'نهاية حكايتك' in ed and 'نهايات فتحتَها: 1 من 10' in ed and 'إرثك' in ed, 'ورقة الخاتمة: العنوان والإرث وعدّاد المعرض')
    check('{' not in ed and '}' not in ed and len(page.query_selector_all('#sheet .stq-ln')) >= 3, 'الخاتمة بلا رموز شاردة وبأسطر الشخصيات')
    check(S("G.S.story.cast.friend") in ed or S("G.S.story.cast.mentor") in ed, 'الخاتمة تذكر شخصيات حكايتك بأسمائها')
    check(page.evaluate("() => { const s = document.getElementById('sheet'); return s.scrollWidth <= s.clientWidth + 1 }"), 'ورقة الخاتمة بلا تمرير أفقي')
    shot(page, 'b42_sheet_end')
    page.click('#sheet [data-a="menuGo"][data-v="story"]'); page.wait_for_timeout(300)
    check(len(page.query_selector_all('.stc.stc-end')) == 1 and S("G.Story.ending('%s').ar" % endid) in page.inner_text('.stc-end'), 'حكايتي تعرض بطاقة الخاتمة')
    check('اكتملت حكايتك' in txt(page), 'الشاشة تعلن اكتمال الحكاية')
    nohs(page, 'حكايتي بعد النهاية'); overflow(page, 'حكايتي بعد النهاية')
    S("G.UI.sub.st='ends'; G.UI.render()"); page.wait_for_timeout(200)
    check(len(page.query_selector_all('.stx-n.on')) == 1 and len(page.query_selector_all('.stx-n.on.cur')) == 1 and 'نهاية هذه المسيرة' in page.inner_text('.stx-n.cur'), 'المعرض: نهاية واحدة مفتوحة وموسومة بنهاية هذه المسيرة')
    shot(page, 'b42_story_ends', True)

    # ---- 10) الحفظ وإعادة التحميل: النهاية والمعرض يعودان ----
    S("G.Save.save(true)"); page.reload(); page.wait_for_selector('#app'); page.wait_for_timeout(800)
    check(S("G.S && G.S.story && G.S.story.end && G.S.story.end.id") == endid, 'النهاية تُحفظ وتعود بعد إعادة التحميل')
    S("G.UI.cur='career'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(250)
    check(len(page.query_selector_all('.stc.stc-end')) == 1, 'بطاقة الخاتمة تعود بعد التحميل')
    check(S("G.Story.gallery()['%s'].n" % endid) == 1, 'المعرض باقٍ في التخزين المحلي')
    nohs(page, 'بعد إعادة التحميل')

    # ---- 11) متقاعد قديم بلا S.story (قبل Build 42) ----
    S("delete G.S.story; G.UI.cur='career'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(250)
    check(S("!G.S.story"), 'العرض لا ينشئ حالة لمسيرة متقاعدة قديمة')
    check(len(page.query_selector_all('.stc.stc-fin')) == 1, 'المتقاعد القديم يرى بطاقة «اختر فصلك الأخير»')
    go('story'); nohs(page, 'حكايتي متقاعد قديم'); overflow(page, 'حكايتي متقاعد قديم')
    check('قبل إضافة «الحكاية»' in txt(page), 'تنويه صريح بأن المسيرة اعتزلت قبل الحكاية')
    check(S("!G.S.story"), 'فتح شاشة حكايتي للمتقاعد القديم لا ينشئ حالة')
    go('career'); page.click('.stc-fin [data-a="storyOpen"]'); page.wait_for_selector('#sheet .stq-o'); page.wait_for_timeout(250)
    check(S("G.S.story && G.S.story.pend && G.S.story.pend.id") == 'n14', 'الضغط ينشئ الحكاية ويفتح السؤال الأخير')
    page.click('#sheet .stq-o[data-v="rest"]'); page.wait_for_selector('#sheet .stq-out'); page.wait_for_timeout(250)
    check(bool(S("G.S.story.end && G.S.story.end.id")), 'المتقاعد القديم ينال خاتمته: %s' % S("G.S.story.end.id"))
    check(S("G.Story.gallery()['%s'].n" % S("G.S.story.end.id")) >= 1, 'وتُسجَّل في المعرض')
    page.click('#sheet [data-a="storyEnd"]'); page.wait_for_selector('#sheet .stq-end'); page.wait_for_timeout(250)
    check(len(page.query_selector_all('#sheet .stq-ln')) >= 2, 'خاتمة المتقاعد القديم بأسطرها')

    check(not errors, 'لا أخطاء كونسول: %s' % errors[:3])
    b.close()
finish()
