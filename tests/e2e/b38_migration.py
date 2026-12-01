"""حفظ من Build 37 المنشور يُفتح في Build 38 («الأيقونات والأزرار») دون فقد: نفس التقدّم، كل الشاشات تُرسم عموديًا وأفقيًا بلا خطأ أو تمرير أفقي،
تفضيل الملعب المحفوظ (مفعَّل/معطَّل) لا يُمسّ لكنه معلَّق عرضًا، المباراة تُلعب وتنتهي، الدوران لا يكسر شيئًا، موسم كامل يمرّ. (Chromium فقط — ليس جهاز أندرويد حقيقيًا.)
الاستخدام: python3 tests/e2e/b38_migration.py /مسار/إلى/نسخة_Build_37/www"""
import sys, os, json
from common import *
OLD = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else '/tmp/rg/b37/www'
OLD_URL = 'file://' + os.path.join(OLD, 'index.html')
SEASON_JS = """(()=>{const T=G.Transfers;G.S.tour=9;for(let i=0;i<90;i++){const r=G.Sim.run({mode:'event',autoDP:true});if(G.S.offers&&G.S.offers.length)G.S.offers.slice().forEach(o=>T.rejectOffer(o.id));if(G.S.phase==='end'||G.S.phase==='retired')break;if(r&&r.stop==='match'&&G.S.active)G.Season.finishActive&&G.Season.finishActive();}
if(G.S.intl&&!G.S.intl.done)G.Intl.autoFinish();const rr=G.Season.rollover();if(G.S.phase==='summer'){G.S.preLeft=0;G.Season.startSeason();}return rr.ok})()"""
STATE = '({w:G.S.week,ovr:G.S.players[G.S.user].ovr,apps:G.S.matchLog.length,sw:G.S.season,club:G.S.players[G.S.user].club,pl:Object.keys(G.S.players).length,bal:G.Money?G.Money.st().bal:0})'
ROUTES = ['home', 'club', 'squad', 'facilities', 'more', 'money', 'ucl', 'settings', 'matches', 'market', 'inbox', 'league', 'career', 'stats', 'bd', 'worldrank', 'stars', 'mgrs', 'train', 'press', 'profile']
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    c1 = b.new_context(viewport={'width': 390, 'height': 844}, locale='ar'); old = c1.new_page(); old.set_default_timeout(30000)
    old.goto(OLD_URL); old.wait_for_selector('#app'); ev(old, 'localStorage.clear()'); old.goto(OLD_URL); old.wait_for_selector('#app')
    ev(old, "G.Season.newGame({name:'حسام',nat:'IQ',age:19,pos:'CM',h:178,w:72,foot:'R',look:{skin:2,hair:0,style:0,beard:0,band:0},num:8,clubId:'ath',seed:12,diff:'normal'}); G.S.tour=9; G.S.preLeft=0; G.Season.startSeason()")
    play_weeks(old, 20)
    ev(old, "G.S.training.focus='sho'; G.UI.prefs.stage=true; G.UI.prefs.quality='high'; G.UI.savePrefs(); G.Save.save(true)")
    snap = {k: v for k, v in ev(old, 'Object.assign({}, localStorage)').items()}
    st = ev(old, STATE)
    print('قديم (Build 37):', st)
    check(ev(old, 'typeof G.UI.stageSuspended') == 'function' and ev(old, 'typeof G.VERSION') == 'undefined', 'النسخة القديمة (37): فيها تعليق الملعب وبلا مصدر إصدار')
    check(ev(old, "!document.querySelector('link[href*=\"polish.css\"]')") and ev(old, "!!document.querySelector('link[href*=\"landscape.css\"]')"), 'النسخة القديمة بلا polish.css وفيها landscape.css')
    c1.close()
    c2 = b.new_context(viewport={'width': 390, 'height': 844}, locale='ar'); page = c2.new_page(); page.set_default_timeout(30000); attach_errors(page)
    page.goto(URL); page.wait_for_selector('#app')
    page.evaluate("d => { localStorage.clear(); for (const k in d) localStorage.setItem(k, d[k]); }", snap)
    page.goto(URL); page.wait_for_selector('.cine, #app'); page.wait_for_timeout(700)
    now = ev(page, STATE)
    check(all(now[k] == st[k] for k in now), 'نفس التقدّم واللاعبين والرصيد بعد التحميل: %s' % now)
    check(ev(page, 'G.Save.slot') == 1, 'الحفظ القديم في الخانة 1')
    check(ev(page, 'G.S.training.focus') == 'sho', 'تركيز التدريب المحفوظ كما هو (sho)')
    check(float(ev(page, 'G.VERSION')) >= 4.10 and ev(page, "!!document.querySelector('link[href*=\"polish.css\"]')"), 'النسخة الجديدة: الإصدار 4.10 وpolish.css محمّل')
    check(ev(page, "G.UI.stageSuspended()") is True and ev(page, "G.UI.prefs.stage") is True, 'تفضيل الملعب المحفوظ (مفعَّل) لم يُمسّ لكن العرض معلَّق')
    check(ev(page, "JSON.parse(localStorage.getItem('fcc_prefs_v1')).stage") is True, 'التفضيل في التخزين كما هو (يعود الملعب لاحقًا بإعداد المستخدم نفسه)')
        # عمودي: كل المسارات
    nb = ev(page, "(()=>{const r=document.querySelector('.bottomnav').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width)]})()")
    check(nb[0] > 700 and nb[1] == 390, 'العمودي: الشريط السفلي كما كان %s' % nb)
    for r in ROUTES:
        ev(page, "G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % r); page.wait_for_timeout(150)
        nohs(page, 'عمودي ' + r); overflow(page, 'عمودي ' + r)
    # أفقي: كل المسارات على الحفظ القديم
    for (W, H) in [(844, 390), (1024, 768)]:
        page.set_viewport_size({'width': W, 'height': H}); page.wait_for_timeout(300)
        check(ev(page, "document.documentElement.classList.contains('has-rail')") or ev(page, "G.UI.cur") in ('match',), 'أفقي %dx%d: شريط جانبي' % (W, H))
        for r in ROUTES:
            ev(page, "G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % r); page.wait_for_timeout(150)
            nohs(page, 'أفقي %dx%d %s' % (W, H, r)); overflow(page, 'أفقي %dx%d %s' % (W, H, r))
    page.set_viewport_size({'width': 844, 'height': 390}); page.wait_for_timeout(300)
    # مباراة مباشرة أفقيًا على الحفظ القديم (والتفضيل stage=true): لا Canvas، تتقدّم، تنتهي
    ev(page, "G.UI.cur='matches'; G.UI.render()"); page.wait_for_timeout(250)
    if page.query_selector('[data-a="playMatch"][data-v2="i"]'):
        page.click('[data-a="playMatch"][data-v2="i"]'); page.wait_for_selector('#mvHead .mv-hero', timeout=8000); page.wait_for_timeout(1200)
        check(page.query_selector('canvas') is None, 'المباراة المباشرة: لا Canvas رغم تفضيل stage=true القديم')
        m0 = ev(page, "G.S.active.m.i"); page.wait_for_timeout(2200)
        check(ev(page, "G.S.active ? G.S.active.m.i : 999") > m0, 'المباراة تتقدّم أفقيًا')
        page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(500)
        check(ev(page, "G.UI.cur") == 'match' and page.query_selector('#mvHead .mv-hero') is not None, 'الدوران أثناء المباراة لا يقطعها')
        page.click('[data-a="mvFinish"]'); page.wait_for_timeout(400)
        if page.query_selector('#sheet [data-a="yes"]'): page.click('#sheet [data-a="yes"]')
        for _ in range(40):
            if ev(page, "G.S.active") is None: break
            page.wait_for_timeout(300)
        page.wait_for_timeout(500)
        check(ev(page, "G.S.active") is None and ev(page, "!!G.S.lastMatch"), 'المباراة تنتهي وتُسجَّل')
    else:
        print('  (لا مباراة مباشرة متاحة هذا الأسبوع — تجاوز)')
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(300)
    ok = ev(page, SEASON_JS); check(ok is True, 'موسم كامل + rollover على الحفظ المرحَّل')
    ev(page, "G.UI.closeScene && G.UI.closeScene()"); ev(page, "G.UI.cur='home'; G.UI.render()"); page.wait_for_timeout(300)
    for r in ['home', 'facilities', 'league', 'career']:
        ev(page, "G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % r); page.wait_for_timeout(180)
        nohs(page, 'بعد الموسم ' + r)
    ev(page, 'G.Save.save(true)'); before = ev(page, '({s:G.S.season,ph:G.S.phase,pl:Object.keys(G.S.players).length})')
    page.reload(); page.wait_for_selector('#app'); page.wait_for_timeout(700)
    after = ev(page, '({s:G.S.season,ph:G.S.phase,pl:Object.keys(G.S.players).length})')
    check(after == before and before['s'] == st['sw'] + 1, 'إعادة التحميل بعد الموسم تُرجع الحالة نفسها (%s) وانتقل الموسم' % after)
    check(ev(page, "G.UI.prefs.stage") is True, 'تفضيل الملعب ما زال محفوظًا بعد موسم كامل وإعادة تحميل')
    check(not errors, 'لا أخطاء JS: %s' % errors[:3])
    b.close()
finish()
