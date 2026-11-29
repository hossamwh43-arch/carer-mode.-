"""Build 37: الملعب المرئي (Canvas) «معلَّق» مؤقتًا بطلب المستخدم — لا Canvas ولا زر ولا بطاقة «وضع خفيف»، والمباراة نفسها كاملة (نتيجة/قرارات/سجل/سرعة/إنهاء)،
وبطاقة الإعدادات توضّح التعليق، والشيفرة محفوظة وتعود بمفتاح المطوّر. (Chromium فقط — ليس جهاز أندرويد حقيقيًا.)"""
from common import *
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ar'); page = ctx.new_page(); page.set_default_timeout(30000); attach_errors(page)
    new_game(page, club='ath', pos='CM', age=21, seed=12); play_weeks(page, 2)
    check(ev(page, "G.UI.stageSuspended()") is True, 'الملعب المرئي معلَّق افتراضيًا')
    check(ev(page, "typeof G.UI.stadium.mount") == 'function' and ev(page, "typeof G.UI.stadium.update") == 'function', 'شيفرة الملعب محفوظة وغير محذوفة')
    ev(page, "G.UI.cur='settings'; G.UI.render()"); page.wait_for_timeout(200)
    check(page.query_selector('[data-a="prefToggle"][data-v="stage"]') is None and 'معلَّق مؤقتًا' in ev(page, "document.getElementById('app').innerText"), 'الإعدادات: لا مفتاح، وملاحظة «معلَّق مؤقتًا»')
    ev(page, "G.UI.cur='matches'; G.UI.render()"); page.wait_for_timeout(200)
    page.click('[data-a="playMatch"][data-v2="i"]'); page.wait_for_selector('#mvHead .mv-hero, .mv-hero', timeout=8000); page.wait_for_timeout(1200)
    check(page.query_selector('canvas') is None and page.query_selector('#mvStage') is None, 'لا Canvas ولا حاوية ملعب أثناء المباراة')
    check(page.query_selector('[data-a="mvStage"]') is None and page.query_selector('.stg-off') is None, 'لا زر تشغيل/إيقاف ولا بطاقة «وضع خفيف»')
    check(page.query_selector('[data-a="mvSpeed"]') is not None and page.query_selector('[data-a="mvFinish"]') is not None and page.query_selector('#mvFeed') is not None, 'أزرار السرعة والإنهاء وسجل الأحداث موجودة')
    m0 = ev(page, "G.S.active.m.i"); page.wait_for_timeout(2500)
    check(ev(page, "G.S.active ? G.S.active.m.i : 999") > m0, 'المباراة تتقدّم دقائقها دون ملعب (%s→%s)' % (m0, ev(page, "G.S.active ? G.S.active.m.i : 999")))
    ev(page, "G.UI.stadium.stats && G.UI.stadium.stats()")
    check(ev(page, "(G.UI.stadium.stats()||{}).frames||0") == 0, 'حلقة الرسم لم تبدأ (لا إطارات)')
    page.click('[data-a="mvFinish"]'); page.wait_for_timeout(500)
    if page.query_selector('#sheet [data-a="yes"]'): page.click('#sheet [data-a="yes"]')
    for _ in range(40):
        if ev(page, "G.S.active") is None: break
        page.wait_for_timeout(300)
    page.wait_for_timeout(600)
    check(ev(page, "!!G.S.lastMatch") and ev(page, "G.S.active") is None, 'المباراة تنتهي وتُسجَّل نتيجتها')
    check(not errors, 'لا أخطاء JS: %s' % errors[:3])
    # إعادة التفعيل بمفتاح المطوّر
    ev(page, "G.UI.prefs.stageDev=true"); check(ev(page, "G.UI.stageSuspended()") is False, 'مفتاح المطوّر يعيد الملعب (للاختبارات)')
    b.close()
finish()
