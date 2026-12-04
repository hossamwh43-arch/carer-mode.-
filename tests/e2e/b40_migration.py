"""حفظ من Build 39 المنشور يُفتح في Build 40 («الفن») دون فقد: نفس التقدّم والأخبار القديمة بنصوصها وحالة الصحافة حرفيًا،
المشاهد المرسومة تظهر للأخبار القديمة، أخبار جديدة تُكتب بعد اللعب، موسم كامل وإعادة تحميل، عموديًا وأفقيًا.
الاستخدام: python3 tests/e2e/b40_migration.py /مسار/إلى/نسخة_Build_39/www"""
import sys, os, json
from common import *
OLD = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else '/tmp/rg/b39/www'
OLD_URL = 'file://' + os.path.join(OLD, 'index.html')
SEASON_JS = """(()=>{const T=G.Transfers;G.S.tour=9;for(let i=0;i<90;i++){const r=G.Sim.run({mode:'event',autoDP:true});if(G.S.offers&&G.S.offers.length)G.S.offers.slice().forEach(o=>T.rejectOffer(o.id));if(G.S.media&&G.S.media.press){try{G.Media.skip()}catch(e){}}if(G.S.phase==='end')break;}
if(G.S.intl&&!G.S.intl.done)G.Intl.autoFinish();const rr=G.Season.rollover();if(G.S.phase==='summer'){G.S.preLeft=0;G.Season.startSeason();}return rr.ok})()"""
STATE = '({w:G.S.week,ovr:G.S.players[G.S.user].ovr,apps:G.S.matchLog.length,sw:G.S.season,club:G.S.players[G.S.user].club,pl:Object.keys(G.S.players).length,bal:G.Money?G.Money.st().bal:0})'
ROUTES = ['home', 'club', 'squad', 'more', 'money', 'ucl', 'settings', 'matches', 'market', 'inbox', 'league', 'career', 'stats', 'bd', 'worldrank', 'stars', 'train', 'press', 'profile']
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    c1 = b.new_context(viewport={'width': 390, 'height': 844}, locale='ar'); old = c1.new_page(); old.set_default_timeout(30000)
    old.goto(OLD_URL); old.wait_for_selector('#app'); ev(old, 'localStorage.clear()'); old.goto(OLD_URL); old.wait_for_selector('#app')
    ev(old, "G.Season.newGame({name:'حسام',nat:'IQ',age:19,pos:'ST',h:178,w:72,foot:'R',look:{skin:2,hair:0,style:0,beard:0,band:0},num:9,clubId:'ath',seed:12,diff:'normal'}); G.S.tour=9; G.S.preLeft=0; G.Season.startSeason(); G.UI.cur='home'; G.UI.render()")
    play_weeks(old, 24)
    ev(old, "G.Save.save(true)")
    snap = {k: v for k, v in ev(old, 'Object.assign({}, localStorage)').items()}
    st = ev(old, STATE)
    feed_old = ev(old, "G.Press.get().feed.map(a=>a.h)")
    ids_old = ev(old, "G.Press.get().feed.map(a=>a.id)")
    unread_old = ev(old, "G.Press.unread()")
    print('قديم (Build 39): ', st, '· أخبار:', len(feed_old))
    check(len(feed_old) > 20, 'الحفظ القديم فيه أخبار كافية: %d' % len(feed_old))
    check(ev(old, 'typeof G.UI.art') == 'undefined' and ev(old, "G.BUILD") == 'Build 39', 'النسخة القديمة (39): بلا مكتبة مشاهد')
    press_old = ev(old, "JSON.stringify(G.S.press)")
    c1.close()
    c2 = b.new_context(viewport={'width': 390, 'height': 844}, locale='ar'); page = c2.new_page(); page.set_default_timeout(30000); attach_errors(page)
    page.goto(URL); page.wait_for_selector('#app')
    page.evaluate("d => { localStorage.clear(); for (const k in d) localStorage.setItem(k, d[k]); }", snap)
    page.goto(URL); page.wait_for_selector('.cine, #app'); page.wait_for_timeout(700)
    now = ev(page, STATE)
    check(all(now[k] == st[k] for k in now), 'نفس التقدّم واللاعبين والرصيد بعد التحميل: %s' % now)
    check(float(ev(page, 'G.VERSION')) >= 4.12 and ev(page, 'G.BUILD').startswith('Build'), 'النسخة الجديدة: %s / %s (≥ 4.12)' % (ev(page, 'G.VERSION'), ev(page, 'G.BUILD')))
    feed_new = ev(page, "G.Press.get().feed.map(a=>a.h)")
    check(feed_new == feed_old, 'كل الأخبار القديمة محفوظة بنصوصها كما هي (%d)' % len(feed_new))
    # Build 41 يضيف الحقل arc كسولًا (قصص كبرى) فنقارن كل ما عداه: الفن لا يلمس S.press
    check(ev(page, "(()=>{const p=Object.assign({},G.S.press); delete p.arc; return JSON.stringify(p)})()") == press_old, 'حالة الصحافة (S.press) مطابقة حرفيًا لما حُفظ في Build 39 (الفن لا يلمسها؛ الحقل arc اللاحق مستثنى)')
    check(ev(page, 'typeof G.UI.art') == 'object', 'مكتبة المشاهد محمّلة في النسخة الجديدة')
    check(ev(page, "G.Press.unread()") == unread_old, 'عدّاد غير المقروء كما كان: %d' % unread_old)
    # غرفة الأخبار تفتح القديم بلا خطأ
    for W, H in [(390, 844), (844, 390)]:
        page.set_viewport_size({'width': W, 'height': H}); page.wait_for_timeout(250)
        ev(page, "G.UI.cur='press'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(250)
        nohs(page, 'غرفة الأخبار %dx%d' % (W, H)); overflow(page, 'غرفة الأخبار %dx%d' % (W, H))
        check(page.query_selector('.nws-lead') is not None, 'الصفحة الأولى تُرسم من الأخبار القديمة %dx%d' % (W, H))
        check(page.query_selector('.nws-lead .art') is not None and len(page.query_selector_all('.nws .art')) >= 3, 'مشاهد مرسومة للأخبار المحفوظة قبل التحديث %dx%d' % (W, H))
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(250)
    page.click('.nws-lead'); page.wait_for_selector('#sheet .nws-sh-h'); page.wait_for_timeout(200)
    check(page.query_selector('#sheet .nws-sh-art .art') is not None, 'خبر قديم: صفحة الخبر فيها مشهد')
    page.click('#sheet [data-a="closeSheet"]'); page.wait_for_timeout(150)
    # لعب جديد: أخبار بالمحرك الجديد
    play_weeks(page, 2)
    # الأرشيف نافذة متحركة بسقف 150 (كان كذلك في Build 38 أيضًا): بعد أسبوعين تبقى الأخبار القديمة إلى جانب الجديدة،
    # وبعد 12 أسبوعًا تُزاح القديمة طبيعيًا (قِيس في Node: Build 38 يزيح كل القديم بعد 12 أسبوعًا أيضًا)
    IDS = json.dumps(ids_old)
    check(ev(page, "(ids=>G.Press.get().feed.some(a=>ids.includes(a.id)))(%s)" % IDS) and ev(page, "(ids=>G.Press.get().feed.some(a=>!ids.includes(a.id)))(%s)" % IDS), 'بعد أسبوعين: الأخبار القديمة والجديدة معًا في الأرشيف')
    play_weeks(page, 10)
    check(ev(page, "G.Press.get().feed.length") <= 150, 'سقف الأرشيف 150 محترم بعد 12 أسبوعًا: %d' % ev(page, "G.Press.get().feed.length"))
    nf = ev(page, "(ids=>G.Press.get().feed.filter(a=>!ids.includes(a.id)).length)(%s)" % IDS)
    check(nf >= 10, 'أخبار جديدة بعد اللعب: %d' % nf)
    check(ev(page, "(ids=>new Set(G.Press.get().feed.filter(a=>!ids.includes(a.id)).map(a=>a.k)).size)(%s)" % IDS) >= 6, 'أنواع متعدّدة من الأخبار الجديدة')
    ev(page, "G.UI.cur='press'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(250)
    check(len(page.query_selector_all('.art')) >= 5 and not ev(page, "[...document.querySelectorAll('.art svg')].some(s=>s.getBoundingClientRect().width<20)"), 'مشاهد الأخبار القديمة والجديدة مرسومة بأحجام سليمة')
    # كل المسارات
    for r in ROUTES:
        ev(page, "G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % r); page.wait_for_timeout(150)
        nohs(page, 'عمودي ' + r); overflow(page, 'عمودي ' + r)
    page.set_viewport_size({'width': 844, 'height': 390}); page.wait_for_timeout(300)
    for r in ROUTES:
        ev(page, "G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % r); page.wait_for_timeout(150)
        nohs(page, 'أفقي ' + r); overflow(page, 'أفقي ' + r)
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(300)
    ok = ev(page, SEASON_JS); check(ok is True, 'موسم كامل + rollover على الحفظ المرحَّل')
    ev(page, "G.UI.closeScene && G.UI.closeScene()"); ev(page, "G.UI.cur='press'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(300)
    nohs(page, 'الأخبار بعد الموسم')
    check(ev(page, "G.Press.get().feed.length") > 20, 'الأخبار بعد موسم كامل: %d' % ev(page, "G.Press.get().feed.length"))
    ev(page, 'G.Save.save(true)'); before = ev(page, '({s:G.S.season,ph:G.S.phase,pl:Object.keys(G.S.players).length,f:G.Press.get().feed.length,id:G.Press.get().id,rc:G.Press.get().rc.length})')
    page.reload(); page.wait_for_selector('#app'); page.wait_for_timeout(700)
    after = ev(page, '({s:G.S.season,ph:G.S.phase,pl:Object.keys(G.S.players).length,f:G.Press.get().feed.length,id:G.Press.get().id,rc:G.Press.get().rc.length})')
    check(after == before and before['s'] == st['sw'] + 1, 'إعادة التحميل بعد الموسم تُرجع الحالة والأخبار نفسها (%s)' % after)
    check(not errors, 'لا أخطاء JS: %s' % errors[:3])
    b.close()
finish()
