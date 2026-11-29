"""Build 37: التخطيط الأفقي (شريط جانبي، أعمدة، نوافذ وسطية، مباراة بعمودين) والعودة للعمودي دون تغيير. على عدة مقاسات.
(Chromium فقط — ليس جهاز أندرويد حقيقيًا، ولا نتوء/سلوك دوران حقيقي؛ حواف الأمان تُحاكى بمتغيّرات CSS.) الاستخدام: python3 tests/e2e/b37_landscape.py"""
from common import *
ROUTES = ['home', 'profile', 'career', 'trophies', 'market', 'stats', 'settings', 'matches', 'league', 'cup', 'ucl', 'intl', 'club', 'squad', 'train', 'more', 'press', 'inbox', 'bd', 'worldrank', 'facilities']
SIZES = [(844, 390), (740, 360), (915, 412), (1024, 768), (1280, 720)]
RECT = "(s)=>{const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); return {l:Math.round(r.left),r:Math.round(r.right),t:Math.round(r.top),b:Math.round(r.bottom),w:Math.round(r.width),h:Math.round(r.height)}}"
def rect(page, sel): return page.evaluate("(%s)(%r)" % (RECT, sel))
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ar'); page = ctx.new_page(); page.set_default_timeout(30000); attach_errors(page)
    new_game(page, club='ath', pos='CM', age=21, seed=12); play_weeks(page, 8)
    print('— العمودي كما كان')
    ev(page, "G.UI.cur='home'; G.UI.render()"); page.wait_for_timeout(250)
    nb = rect(page, '.bottomnav'); check(nb and nb['t'] > 700 and nb['w'] == 390 and nb['h'] < 90, 'العمودي: الشريط السفلي أسفل الشاشة بكامل العرض %s' % nb)
    check(ev(page, "getComputedStyle(document.getElementById('app')).columnCount") == 'auto', 'العمودي: لا أعمدة')
    wk = ev(page, "G.S.week")
    for (W, H) in SIZES:
        print('— أفقي %dx%d' % (W, H))
        page.set_viewport_size({'width': W, 'height': H}); page.wait_for_timeout(300)
        ev(page, "G.UI.cur='home'; G.UI.render()"); page.wait_for_timeout(300)
        nb = rect(page, '.bottomnav'); tb = rect(page, '#topbar')
        check(nb and nb['h'] >= H - 2 and nb['r'] >= W - 1 and 70 <= nb['w'] <= 90, 'الشريط الجانبي على يمين الشاشة بكامل الارتفاع %s' % nb)
        check(tb and tb['r'] <= nb['l'] + 1 and tb['h'] <= 52, 'الشريط العلوي نحيف ويبدأ قبل الشريط الجانبي %s' % tb)
        btn = ev(page, "[...document.querySelectorAll('.bottomnav button')].map(e=>Math.round(e.getBoundingClientRect().height))")
        check(len(btn) == 5 and min(btn) >= 44, 'أزرار التنقل ≥ 44px (%s)' % btn)
        check(ev(page, "document.documentElement.classList.contains('has-rail')"), 'html.has-rail')
        for r in ROUTES:
            ev(page, "G.UI.cur='%s'; G.UI.sub={}; G.UI.render(); window.scrollTo(0,0)" % r); page.wait_for_timeout(180)
            ov = ev(page, "[document.documentElement.scrollWidth, innerWidth]")
            a = rect(page, '#app > *:not(.sw)')
            first = ev(page, "(()=>{const e=document.querySelector('#app > *'); if(!e) return null; const r=e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.right), Math.round(r.left)]})()")
            check(ov[0] <= ov[1] + 1, '%s @%dx%d: لا تمرير أفقي (%s)' % (r, W, H, ov))
            if first:
                check(first[0] >= tb['b'] - 14 and first[1] <= nb['l'] + 2 and first[2] >= -2, '%s: المحتوى لا يختبئ تحت الشريطين %s' % (r, first))
        # أعمدة: شاشة بطاقات صغيرة تصير عمودين على الأقل، وشاشة جدول عمودًا واحدًا
        ev(page, "G.UI.cur='stats'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(200)
        xs = ev(page, "new Set([...document.querySelectorAll('#app > .card')].map(e=>Math.round(e.getBoundingClientRect().left))).size")
        check(xs >= 2, 'شاشة الإحصاءات: %d أعمدة (≥2)' % xs)
        ev(page, "G.UI.cur='league'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(200)
        w1 = rect(page, '#app'); c1 = ev(page, "new Set([...document.querySelectorAll('#app > .card')].map(e=>Math.round(e.getBoundingClientRect().left))).size")
        check(c1 == 1 and ev(page, "document.getElementById('app').dataset.cols") == '1', 'شاشة الترتيب: عمود واحد')
        # نافذة منبثقة: داخل الشاشة، متمركزة، قابلة للتمرير
        ev(page, "G.UI.sheet('<h3>اختبار</h3>' + '<p>سطر طويل</p>'.repeat(60) + '<button class=\"btn\" data-a=\"closeSheet\">إغلاق</button>')"); page.wait_for_timeout(300)
        sh = rect(page, '#sheet')
        check(sh and sh['t'] >= 0 and sh['b'] <= H and sh['h'] >= 100 and abs((sh['l'] + sh['r']) / 2 - W / 2) < 40, 'النافذة داخل الشاشة ومتمركزة %s' % sh)
        check(ev(page, "(()=>{const s=document.getElementById('sheet'); return s.scrollHeight>s.clientHeight})()"), 'النافذة الطويلة تتمرر داخليًا')
        ev(page, "G.UI.closeSheet()"); page.wait_for_timeout(150)
    # شاشة المباراة (حجم الهاتف الأفقي الأصغر)
    print('— المباراة المباشرة أفقيًا')
    page.set_viewport_size({'width': 844, 'height': 390}); page.wait_for_timeout(200)
    ev(page, "G.UI.cur='matches'; G.UI.render()"); page.wait_for_timeout(200)
    page.click('[data-a="playMatch"][data-v2="i"]'); page.wait_for_selector('#mvHead .mv-hero', timeout=8000); page.wait_for_timeout(900)
    hd = rect(page, '#mvHead'); fd = rect(page, '#mvFeedCard'); ct = rect(page, '#mvCtl')
    check(hd and fd and fd['l'] != hd['l'] and abs(fd['t'] - hd['t']) < 40, 'الحالة والسجل في عمودين جنبًا إلى جنب (%s | %s)' % (hd, fd))
    check(fd and fd['r'] <= 844 and fd['l'] >= 0 and hd['l'] >= 0 and hd['r'] <= 844, 'لا خروج أفقي في المباراة')
    check(fd and fd['b'] <= 390 + 2, 'بطاقة السجل داخل الشاشة بالارتفاع (%s)' % fd)
    check(ev(page, "document.documentElement.scrollWidth") <= 845, 'المباراة: لا تمرير أفقي')
    page.evaluate("document.querySelector('[data-a=\"mvSpeed\"]').scrollIntoView({block:'center'})"); page.wait_for_timeout(200)
    check(rect(page, '[data-a="mvSpeed"]') is not None and rect(page, '[data-a="mvFinish"]') is not None, 'أزرار التحكم موجودة وقابلة للوصول بالتمرير')
    m0 = ev(page, "G.S.active.m.i"); page.wait_for_timeout(2500)
    check(ev(page, "G.S.active.m.i") > m0, 'المباراة تتقدّم أفقيًا (%s→%s)' % (m0, ev(page, "G.S.active.m.i")))
    # دوران أثناء المباراة: لا كسر ولا إعادة تشغيل للمؤقّت
    m1 = ev(page, "G.S.active.m.i"); page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(600)
    check(ev(page, "G.S.active.m.i") >= m1 and page.query_selector('#mvHead .mv-hero') is not None and ev(page, "G.UI.cur") == 'match', 'الدوران أثناء المباراة لا يقطعها')
    check(ev(page, "getComputedStyle(document.getElementById('app')).display") != 'grid', 'وعاد التخطيط العمودي للمباراة')
    page.click('[data-a="mvFinish"]'); page.wait_for_timeout(400)
    if page.query_selector('#sheet [data-a="yes"]'): page.click('#sheet [data-a="yes"]')
    for _ in range(40):
        if ev(page, "G.S.active") is None: break
        page.wait_for_timeout(300)
    page.wait_for_timeout(500)
    # الدوران بين الاتجاهين على شاشة عادية يحافظ على الحالة ويعيد الشريط السفلي
    print('— الدوران')
    ev(page, "G.UI.cur='home'; G.UI.render()"); page.wait_for_timeout(200)
    page.set_viewport_size({'width': 844, 'height': 390}); page.wait_for_timeout(500)
    check(ev(page, "document.documentElement.classList.contains('has-rail')") and rect(page, '.bottomnav')['h'] >= 388, 'بعد الدوران للأفقي: شريط جانبي')
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(500)
    nb = rect(page, '.bottomnav'); check(nb['t'] > 700 and nb['w'] == 390, 'بعد الرجوع للعمودي: الشريط السفلي كما كان %s' % nb)
    check(ev(page, "G.S.week") >= wk and ev(page, "G.UI.cur") == 'home', 'الحالة محفوظة بعد الدوران')
    # حواف الأمان (محاكاة): نتوء 48px على الجانبين
    print('— حواف الأمان (محاكاة)')
    page.set_viewport_size({'width': 844, 'height': 390}); page.wait_for_timeout(300)
    ev(page, "const s=document.createElement('style'); s.id='sf'; s.textContent=':root{--safe-ls:48px;--safe-rs:48px;--safe-t:0px;--safe-b:12px}'; document.head.appendChild(s); G.UI.cur='profile'; G.UI.render()"); page.wait_for_timeout(300)
    nb = rect(page, '.bottomnav'); a0 = ev(page, "(()=>{const r=document.querySelector('#app > *:not(.sw)').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]})()")
    check(nb['w'] >= 76 + 48 - 2, 'الشريط الجانبي يتسع لحافة الأمان (%s)' % nb['w'])
    check(a0[0] >= 48 - 2 and a0[1] <= nb['l'] + 2, 'المحتوى بعيد عن حافة الأمان اليسرى %s' % a0)
    check(not errors, 'لا أخطاء JS: %s' % errors[:3])
    b.close()
finish()
