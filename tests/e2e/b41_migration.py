"""حفظ من Build 40 المنشور يُفتح في Build 41 («الصحافة الممتدة») دون فقد: نفس التقدّم والأخبار القديمة بنصوصها،
S.press مطابقة حرفيًا ما عدا الحقل الجديد arc (يُنشأ كسولًا)، الأخبار القديمة بلا روابط وتُفتح كما كانت، تبدأ القصص مع اللعب،
موسم كامل وإعادة تحميل (القصص تُحفظ وتعود)، ثم موسمان إضافيان بلا أخطاء، عموديًا وأفقيًا. (Chromium فقط — لا جهاز أندرويد حقيقي.)
الاستخدام: python3 tests/e2e/b41_migration.py /مسار/إلى/نسخة_Build_40/www"""
import sys, os, json
from common import *
OLD = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else '/tmp/rg/b40/www'
OLD_URL = 'file://' + os.path.join(OLD, 'index.html')
SEASON_JS = """(()=>{const T=G.Transfers;G.S.tour=9;for(let i=0;i<90;i++){const r=G.Sim.run({mode:'event',autoDP:true});if(G.S.offers&&G.S.offers.length)G.S.offers.slice().forEach(o=>T.rejectOffer(o.id));if(G.S.media&&G.S.media.press){try{G.Media.skip()}catch(e){}}if(G.S.phase==='end')break;}
if(G.S.intl&&!G.S.intl.done)G.Intl.autoFinish();const rr=G.Season.rollover();if(G.S.userExpired&&T.emergencyContract)T.emergencyContract();if(G.S.phase==='summer'){G.S.preLeft=0;G.Season.startSeason();}return rr.ok})()"""
STATE = '({w:G.S.week,ovr:G.S.players[G.S.user].ovr,apps:G.S.matchLog.length,sw:G.S.season,club:G.S.players[G.S.user].club,pl:Object.keys(G.S.players).length,bal:G.Money?G.Money.st().bal:0})'
ROUTES = ['home', 'club', 'squad', 'more', 'money', 'ucl', 'settings', 'matches', 'market', 'inbox', 'league', 'career', 'stats', 'bd', 'worldrank', 'stars', 'train', 'press', 'profile']
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    c1 = b.new_context(viewport={'width': 390, 'height': 844}, locale='ar'); old = c1.new_page(); old.set_default_timeout(60000)
    old.goto(OLD_URL); old.wait_for_selector('#app'); ev(old, 'localStorage.clear()'); old.goto(OLD_URL); old.wait_for_selector('#app')
    ev(old, "G.Season.newGame({name:'حسام',nat:'IQ',age:19,pos:'ST',h:178,w:72,foot:'R',look:{skin:2,hair:0,style:0,beard:0,band:0},num:9,clubId:'ath',seed:12,diff:'normal'}); G.S.tour=9; G.S.preLeft=0; G.Season.startSeason(); G.UI.cur='home'; G.UI.render()")
    play_weeks(old, 24)
    ev(old, "G.Save.save(true)")
    snap = {k: v for k, v in ev(old, 'Object.assign({}, localStorage)').items()}
    st = ev(old, STATE)
    feed_old = ev(old, "G.Press.get().feed.map(a=>a.h)")
    ids_old = ev(old, "G.Press.get().feed.map(a=>a.id)")
    unread_old = ev(old, "G.Press.unread()")
    print('قديم (Build 40): ', st, '· أخبار:', len(feed_old), '·', ev(old, 'G.BUILD'))
    check(len(feed_old) > 20, 'الحفظ القديم فيه أخبار كافية: %d' % len(feed_old))
    check(ev(old, 'typeof G.Press.arc') == 'undefined' and ev(old, "G.BUILD") == 'Build 40', 'النسخة القديمة (40): بلا محرك القصص')
    press_old = ev(old, "JSON.stringify(G.S.press)")
    c1.close()
    c2 = b.new_context(viewport={'width': 390, 'height': 844}, locale='ar'); page = c2.new_page(); page.set_default_timeout(90000); attach_errors(page)
    page.goto(URL); page.wait_for_selector('#app')
    page.evaluate("d => { localStorage.clear(); for (const k in d) localStorage.setItem(k, d[k]); }", snap)
    page.goto(URL); page.wait_for_selector('.cine, #app'); page.wait_for_timeout(700)
    now = ev(page, STATE)
    check(all(now[k] == st[k] for k in now), 'نفس التقدّم واللاعبين والرصيد بعد التحميل: %s' % now)
    check(float(ev(page, 'G.VERSION')) >= 4.13 and ev(page, 'G.BUILD').startswith('Build'), 'النسخة الجديدة: %s / %s (≥ 4.13)' % (ev(page, 'G.VERSION'), ev(page, 'G.BUILD')))
    feed_new = ev(page, "G.Press.get().feed.map(a=>a.h)")
    check(feed_new == feed_old, 'كل الأخبار القديمة محفوظة بنصوصها كما هي (%d)' % len(feed_new))
    check(ev(page, "(()=>{const p=Object.assign({},G.S.press); delete p.arc; return JSON.stringify(p)})()") == press_old, 'حالة الصحافة (S.press) مطابقة حرفيًا لما حُفظ في Build 40 ما عدا الحقل الجديد arc')
    check(ev(page, "G.S.press.arc") is not None and ev(page, "G.S.press.arc.n") == 0 and ev(page, "G.S.press.arc.act.length") == 0, 'الحقل arc يُنشأ كسولًا فارغًا (لا قصص مفتعلة عند الفتح)')
    check(ev(page, "G.Press.get().feed.every(a=>!a.rl&&!a.ar&&!a.ch)"), 'الأخبار القديمة بلا روابط (لا نخترع ماضيًا)')
    check(ev(page, "G.Press.unread()") == unread_old, 'عدّاد غير المقروء كما كان: %d' % unread_old)
    # غرفة الأخبار تفتح القديم بلا خطأ (بلا شريط قصص بعد)
    for W, H in [(390, 844), (844, 390)]:
        page.set_viewport_size({'width': W, 'height': H}); page.wait_for_timeout(250)
        ev(page, "G.UI.cur='press'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(250)
        nohs(page, 'غرفة الأخبار %dx%d' % (W, H)); overflow(page, 'غرفة الأخبار %dx%d' % (W, H))
        check(page.query_selector('.nws-lead') is not None, 'الصفحة الأولى تُرسم من الأخبار القديمة %dx%d' % (W, H))
        check(page.query_selector('.nws-lead .art') is not None, 'مشاهد Build 40 ما زالت تعمل للأخبار القديمة %dx%d' % (W, H))
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(250)
    page.click('.nws-lead'); page.wait_for_selector('#sheet .nws-sh-h'); page.wait_for_timeout(200)
    check(page.query_selector('#sheet .arc-chip') is None and page.query_selector('#sheet .arc-prev') is None, 'خبر قديم: بلا شارة قصة ولا «سبق» ويُفتح بسلام')
    page.click('#sheet [data-a="closeSheet"]'); page.wait_for_timeout(150)
    # لعب جديد: أسبوعان ثم حتى نهاية الموسم
    play_weeks(page, 2)
    IDS = json.dumps(ids_old)
    check(ev(page, "(ids=>G.Press.get().feed.some(a=>ids.includes(a.id)))(%s)" % IDS) and ev(page, "(ids=>G.Press.get().feed.some(a=>!ids.includes(a.id)))(%s)" % IDS), 'بعد أسبوعين: الأخبار القديمة والجديدة معًا في الأرشيف')
    check(ev(page, "(ids=>G.Press.get().feed.filter(a=>ids.includes(a.id)).every(a=>!a.rl&&!a.ar&&!a.ch))(%s)" % IDS), 'اللعب لا يضيف روابط على الأخبار القديمة')
    check(ev(page, "G.Press.arc.list().act.length") >= 1, 'القصص تبدأ مع اللعب: %s' % ev(page, "G.Press.arc.list().act.map(a=>a.ty).join(',')"))
    # كل المسارات
    for r in ROUTES:
        ev(page, "G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % r); page.wait_for_timeout(120)
        nohs(page, 'عمودي ' + r); overflow(page, 'عمودي ' + r)
    page.set_viewport_size({'width': 844, 'height': 390}); page.wait_for_timeout(300)
    for r in ROUTES:
        ev(page, "G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % r); page.wait_for_timeout(120)
        nohs(page, 'أفقي ' + r); overflow(page, 'أفقي ' + r)
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(300)
    ok = ev(page, SEASON_JS); check(ok is True, 'موسم كامل + rollover على الحفظ المرحَّل')
    ev(page, "G.UI.closeScene && G.UI.closeScene()"); ev(page, "G.UI.cur='press'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(300)
    nohs(page, 'الأخبار بعد الموسم')
    # حكايتك تبدأ حين يلعب اللاعب فعلًا (≥ 2 مباراتين)؛ لاعب بقي على الدكة طوال الموسم لا تُفتعل له حكاية مديح
    check(ev(page, "G.Press.arc.list().act.length") >= 2, 'بعد موسم كامل: قصص جارية: %s' % ev(page, "G.Press.arc.list().act.map(a=>a.ty+':'+a.ch.length).join(',')"))
    check(len(page.query_selector_all('.arc-rail .arc-c')) >= 2, 'شريط القصص الكبرى يظهر مع القصص الجارية: %d' % len(page.query_selector_all('.arc-rail .arc-c')))
    ev(page, 'G.Save.save(true)')
    before = ev(page, '({s:G.S.season,ph:G.S.phase,pl:Object.keys(G.S.players).length,f:G.Press.get().feed.length,id:G.Press.get().id,arc:JSON.stringify(G.Press.get().arc)})')
    page.reload(); page.wait_for_selector('#app'); page.wait_for_timeout(700)
    after = ev(page, '({s:G.S.season,ph:G.S.phase,pl:Object.keys(G.S.players).length,f:G.Press.get().feed.length,id:G.Press.get().id,arc:JSON.stringify(G.Press.get().arc)})')
    check(after == before and before['s'] == st['sw'] + 1, 'إعادة التحميل بعد الموسم تُرجع الحالة والأخبار والقصص نفسها (%d حرفًا من القصص)' % len(after['arc']))
    ev(page, "G.UI.cur='press'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(300)
    page.query_selector('.arc-rail .arc-c').click(); page.wait_for_selector('#sheet .arc-sh'); page.wait_for_timeout(200)
    check(len(page.query_selector_all('#sheet .arc-ch')) >= 1, 'شاشة القصة تعمل بعد إعادة التحميل')
    page.click('#sheet [data-a="closeSheet"]'); page.wait_for_timeout(150)
    # موسمان إضافيان بلا أخطاء
    for i in range(2):
        ok = ev(page, SEASON_JS); check(ok is True, 'موسم إضافي %d على الحفظ المرحَّل' % (i + 1))
    ev(page, "G.UI.closeScene && G.UI.closeScene()"); ev(page, "G.UI.cur='press'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(300)
    nohs(page, 'الأخبار بعد 3 مواسم'); overflow(page, 'الأخبار بعد 3 مواسم')
    check(ev(page, "(()=>{const s=new Set(); G.Press.arc.list().act.concat(G.Press.arc.list().dn).forEach(a=>a.ch.forEach(c=>s.add(c.s))); return s.size})()") >= 3, 'القصص تمتد عبر ≥ 3 مواسم على الحفظ المرحَّل')
    apps = ev(page, "(G.S.players[G.S.user].car||[]).reduce((n,r)=>n+((r.lg&&r.lg.apps)||0),0)+G.Press.core.stSum(G.S.players[G.S.user]).ap")
    check(ev(page, "G.Press.arc.list().act.concat(G.Press.arc.list().dn).some(a=>a.ty==='me')") or apps < 5, 'بعد 3 مواسم: حكايتك موجودة (أو لم يلعب اللاعب ما يكفي: %d مباراة)' % apps)
    check(not ev(page, "(G.S.errors||[]).length"), 'لا أخطاء مسجّلة في S.errors: %s' % ev(page, "JSON.stringify((G.S.errors||[]).slice(0,2))"))
    check(not errors, 'لا أخطاء JS: %s' % errors[:3])
    b.close()
finish()
