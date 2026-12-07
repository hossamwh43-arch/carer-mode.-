"""حفظ من Build 41 المنشور يُفتح في Build 42 («الحكاية») دون فقد: نفس التقدّم واللاعبين والرصيد، الأخبار والقصص الصحفية القديمة (S.press) مطابقة حرفيًا،
صندوق الرسائل القديم بنصوصه، S.story غائبة عند الفتح (القراءة لا تنشئها) وتُنشأ كسولًا مع أول أسبوع، المفترق الأول يأتي مع اللعب وتجيب عنه فيتغيّر الوضع بحدود معروفة،
كل المسارات (ومنها «حكايتي») عموديًا وأفقيًا بلا أخطاء، موسم كامل + إعادة تحميل (الحكاية تعود كما هي) + موسمان إضافيان، ثم اعتزال → «السؤال الأخير» → خاتمة،
وحفظ قديم متقاعد أصلًا (قبل الحكاية) يحصل على سؤاله الأخير. (Chromium فقط — لا جهاز أندرويد حقيقي.)
الاستخدام: python3 tests/e2e/b42_migration.py /مسار/إلى/نسخة_Build_41/www"""
import sys, os, json
from common import *
OLD = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else '/tmp/rg/b41/www'
OLD_URL = 'file://' + os.path.join(OLD, 'index.html')
SEASON_JS = """(()=>{const T=G.Transfers;G.S.tour=9;for(let i=0;i<90;i++){const r=G.Sim.run({mode:'event',autoDP:true});if(G.S.offers&&G.S.offers.length)G.S.offers.slice().forEach(o=>T.rejectOffer(o.id));if(G.S.media&&G.S.media.press){try{G.Media.skip()}catch(e){}}if(G.S.phase==='end')break;}
if(G.S.intl&&!G.S.intl.done)G.Intl.autoFinish();const rr=G.Season.rollover();if(G.S.userExpired&&T.emergencyContract)T.emergencyContract();if(G.S.phase==='summer'){G.S.preLeft=0;G.Season.startSeason();}return rr.ok})()"""
# موسم يتجاوز مفترقات الحكاية: يجيب عن أي مفترق مفتوح بأول خيار (سياسة ثابتة) كي لا يتراكم مفترق معلّق يوقف المحاكاة
ANSWER_JS = "(()=>{let n=0;while(G.S.story&&G.S.story.pend&&!G.Story.node(G.S.story.pend.id).final&&n<3){const o=G.Story.options(G.Story.node(G.S.story.pend.id));if(!o.length)break;G.Story.answer(o[0].id);n++}return n})()"
STATE = '({w:G.S.week,ovr:G.S.players[G.S.user].ovr,apps:G.S.matchLog.length,sw:G.S.season,club:G.S.players[G.S.user].club,pl:Object.keys(G.S.players).length,bal:G.Money?G.Money.st().bal:0})'
ROUTES = ['home', 'club', 'squad', 'more', 'money', 'ucl', 'settings', 'matches', 'market', 'inbox', 'league', 'career', 'stats', 'bd', 'worldrank', 'stars', 'train', 'press', 'profile', 'story']
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    c1 = b.new_context(viewport={'width': 390, 'height': 844}, locale='ar'); old = c1.new_page(); old.set_default_timeout(60000)
    old.goto(OLD_URL); old.wait_for_selector('#app'); ev(old, 'localStorage.clear()'); old.goto(OLD_URL); old.wait_for_selector('#app')
    ev(old, "G.Season.newGame({name:'حسام',nat:'IQ',age:19,pos:'ST',h:178,w:72,foot:'R',look:{skin:2,hair:0,style:0,beard:0,band:0},num:9,clubId:'ath',seed:12,diff:'normal'}); G.S.tour=9; G.S.preLeft=0; G.Season.startSeason(); G.UI.cur='home'; G.UI.render()")
    play_weeks(old, 24)
    ev(old, "G.Save.save(true)")
    snap = {k: v for k, v in ev(old, 'Object.assign({}, localStorage)').items()}
    st = ev(old, STATE)
    press_old = ev(old, "JSON.stringify(G.S.press)")
    feed_old = ev(old, "G.Press.get().feed.map(a=>a.h)")
    inbox_old = ev(old, "JSON.stringify((G.S.inbox||[]).map(m=>[m.id,m.kind,m.title]))")
    msgid_old = ev(old, "G.S.msgId")
    root_old = ev(old, "JSON.stringify(Object.keys(G.S).sort())")
    print('قديم:', st, '·', ev(old, 'G.BUILD'), '· رسائل:', len(json.loads(inbox_old)), '· أخبار:', len(feed_old))
    check(ev(old, 'typeof G.Story') == 'undefined' and ev(old, 'G.BUILD') == 'Build 41', 'النسخة القديمة (41): بلا محرك الحكاية')
    # حفظ قديم ثانٍ: مسيرة متقاعدة في Build 41 (قبل الحكاية)
    ev(old, "G.Season.retire(true)"); old.wait_for_timeout(200)
    check(ev(old, "G.S.phase") == 'retired', 'القديم: الاعتزال نجح في Build 41')
    ev(old, "G.Save.save(true)")
    snap_ret = {k: v for k, v in ev(old, 'Object.assign({}, localStorage)').items()}
    c1.close()

    c2 = b.new_context(viewport={'width': 390, 'height': 844}, locale='ar'); page = c2.new_page(); page.set_default_timeout(90000); attach_errors(page)
    page.goto(URL); page.wait_for_selector('#app')
    page.evaluate("d => { localStorage.clear(); for (const k in d) localStorage.setItem(k, d[k]); }", snap)
    page.goto(URL); page.wait_for_selector('.cine, #app'); page.wait_for_timeout(700)
    now = ev(page, STATE)
    check(all(now[k] == st[k] for k in now), 'نفس التقدّم واللاعبين والرصيد بعد التحميل: %s' % now)
    check(float(ev(page, 'G.VERSION')) >= 4.14 and ev(page, 'G.BUILD').startswith('Build 4'), 'النسخة الجديدة: %s / %s (≥ 4.14)' % (ev(page, 'G.VERSION'), ev(page, 'G.BUILD')))
    check(ev(page, "JSON.stringify(G.S.press)") == press_old, 'حالة الصحافة (S.press) مطابقة حرفيًا للمحفوظ في Build 41')
    check(ev(page, "G.Press.get().feed.map(a=>a.h)") == feed_old, 'كل الأخبار القديمة بنصوصها (%d)' % len(feed_old))
    check(ev(page, "JSON.stringify((G.S.inbox||[]).map(m=>[m.id,m.kind,m.title]))") == inbox_old, 'صندوق الرسائل القديم بنصوصه كما هو (%d رسالة)' % len(json.loads(inbox_old)))
    check(ev(page, "G.S.msgId") == msgid_old, 'عدّاد الرسائل لم يتحرّك عند الفتح')
    root_new = json.loads(ev(page, "JSON.stringify(Object.keys(G.S).sort())")); extra = sorted(set(root_new) - set(json.loads(root_old))); lost = sorted(set(json.loads(root_old)) - set(root_new))
    check(not lost and 'story' not in root_new, 'S.story غائبة عند الفتح (لا نخترع ماضيًا) ولا مفتاح جذري قديم مفقود؛ الجديد من ترحيل الإصدارات السابقة فقط: %s' % extra)
    check(ev(page, "G.Story.pending()") is None and ev(page, "G.Story.unseen()") == 0 and ev(page, "typeof G.S.story") == 'undefined', 'قراءة الحكاية (pending/unseen) لا تنشئ الحالة')
    # الرئيسية وشاشة حكايتي تُرسمان على الحفظ القديم بلا إنشاء S.story
    for W, H in [(390, 844), (844, 390)]:
        page.set_viewport_size({'width': W, 'height': H}); page.wait_for_timeout(250)
        ev(page, "G.UI.cur='home'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(200)
        nohs(page, 'الرئيسية %dx%d' % (W, H)); overflow(page, 'الرئيسية %dx%d' % (W, H))
        ev(page, "G.UI.cur='story'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(250)
        nohs(page, 'حكايتي %dx%d' % (W, H)); overflow(page, 'حكايتي %dx%d' % (W, H))
        check(page.query_selector('.stx-empty') is not None and page.query_selector('.stx-hero') is None, 'شاشة حكايتي تُرسم حالةً فارغة صادقة على الحفظ القديم (بلا ماضٍ مُختلَق) %dx%d' % (W, H))
    check(ev(page, "typeof G.S.story") == 'undefined', 'رسم الشاشات لا ينشئ S.story')
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(250)
    ev(page, "G.UI.cur='home'; G.UI.render()")
    # لعب جديد: S.story تُنشأ كسولًا مع أول أسبوع، والمفترق الأول يأتي خلال موسم
    play_weeks(page, 1)
    check(ev(page, "typeof G.S.story") == 'object' and ev(page, "G.S.story.n") == 0, 'S.story تُنشأ كسولًا مع أول أسبوع بلا مفترق فوري')
    weeks, g = 1, 0
    while not ev(page, "!!G.Story.pending()") and g < 40:
        play_weeks(page, 1); g += 1
    check(ev(page, "!!G.Story.pending()") or ev(page, "G.S.story.done.length") >= 1, 'المفترق الأول يظهر خلال %d أسبوعًا: %s' % (g + 1, ev(page, "G.S.story.pend&&G.S.story.pend.id")))
    if ev(page, "!!G.Story.pending()"):
        ev(page, "G.UI.cur='home'; G.UI.render()"); page.wait_for_timeout(200)
        check(page.query_selector('.stc') is not None, 'بطاقة المفترق تظهر على الرئيسية للحفظ المرحَّل')
        before = ev(page, STATE)
        page.click('[data-a="storyOpen"]'); page.wait_for_selector('#sheet .stq'); page.wait_for_timeout(200)
        check(len(page.query_selector_all('#sheet .stq-o')) >= 2, 'ورقة المفترق فيها خيارات')
        page.click('#sheet .stq-o'); page.wait_for_timeout(300)
        check(page.query_selector('#sheet .stq-chip, #sheet .stq-body, #sheet .stq-t') is not None, 'نتيجة القرار تظهر')
        page.click('#sheet [data-a="closeSheet"]'); page.wait_for_timeout(150)
        after = ev(page, STATE)
        check(after['ovr'] == before['ovr'] and after['pl'] == before['pl'] and after['sw'] == before['sw'], 'الإجابة لا تمسّ التقدّم ولا اللاعبين')
        check(ev(page, "G.S.story.done.length") == 1 and ev(page, "G.S.story.pend") is None, 'المفترق سُجّل كمنجَز')
    # كل المسارات
    for r in ROUTES:
        ev(page, "G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % r); page.wait_for_timeout(120)
        nohs(page, 'عمودي ' + r); overflow(page, 'عمودي ' + r)
    page.set_viewport_size({'width': 844, 'height': 390}); page.wait_for_timeout(300)
    for r in ROUTES:
        ev(page, "G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % r); page.wait_for_timeout(120)
        nohs(page, 'أفقي ' + r); overflow(page, 'أفقي ' + r)
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(300)
    ev(page, ANSWER_JS)
    ok = ev(page, SEASON_JS); check(ok is True, 'موسم كامل + rollover على الحفظ المرحَّل')
    ev(page, ANSWER_JS)
    ev(page, "G.UI.closeScene && G.UI.closeScene()"); ev(page, "G.UI.cur='story'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(300)
    nohs(page, 'حكايتي بعد الموسم'); overflow(page, 'حكايتي بعد الموسم')
    n1 = ev(page, "G.S.story.done.length + G.S.story.iv.length + G.S.story.skip.length")
    check(n1 >= 1, 'الحكاية تتقدّم عبر موسم كامل على الحفظ المرحَّل: مفترقات %d، فواصل %d' % (ev(page, "G.S.story.done.length"), ev(page, "G.S.story.iv.length")))
    ev(page, 'G.Save.save(true)')
    SS = '({s:G.S.season,ph:G.S.phase,pl:Object.keys(G.S.players).length,st:JSON.stringify(G.S.story)})'
    before = ev(page, SS)
    page.reload(); page.wait_for_selector('#app'); page.wait_for_timeout(700)
    after = ev(page, SS)
    check(after == before and before['s'] == st['sw'] + 1, 'إعادة التحميل تُرجع الموسم والحكاية نفسها (%d حرفًا)' % len(after['st']))
    for i in range(2):
        ev(page, ANSWER_JS)
        ok = ev(page, SEASON_JS); check(ok is True, 'موسم إضافي %d على الحفظ المرحَّل' % (i + 1))
    ev(page, ANSWER_JS)
    ev(page, "G.UI.closeScene && G.UI.closeScene()")
    for r in ('home', 'story', 'inbox', 'more'):
        ev(page, "G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % r); page.wait_for_timeout(200)
        nohs(page, 'بعد 3 مواسم ' + r); overflow(page, 'بعد 3 مواسم ' + r)
    check(ev(page, "G.S.story.done.length") >= 3, 'بعد 3 مواسم: ≥ 3 مفترقات مُنجزة (%d) — عبر أعمار مختلفة' % ev(page, "G.S.story.done.length"))
    check(ev(page, "G.S.story.cast.friend&&G.S.story.cast.mentor&&G.S.story.cast.love&&1") == 1, 'الشخصيات مثبّتة: %s' % ev(page, "JSON.stringify(G.S.story.cast)"))
    check(ev(page, "(G.S.inbox||[]).some(m=>m.kind==='story')"), 'رسائل الحكاية تصل صندوق الوارد')
    # اعتزال → السؤال الأخير → خاتمة
    ev(page, "G.S.story.pend = null; G.Season.retire(true); G.UI.cur='career'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(300)
    check(ev(page, "G.S.phase") == 'retired' and ev(page, "G.S.story.pend&&G.S.story.pend.id") == 'n14', 'الاعتزال يفتح «السؤال الأخير»')
    check(page.query_selector('.stc-fin') is not None, 'بطاقة السؤال الأخير تظهر في شاشة المسيرة المتقاعدة')
    page.click('.stc-fin [data-a="storyOpen"]'); page.wait_for_selector('#sheet .stq'); page.wait_for_timeout(200)
    page.click('#sheet .stq-o'); page.wait_for_timeout(400)
    check(ev(page, "!!G.S.story.end") and ev(page, "!!G.Story.ending(G.S.story.end.id)"), 'الإجابة تُنهي الحكاية بنهاية معرّفة: %s' % ev(page, "G.S.story.end&&G.S.story.end.id"))
    check(page.query_selector('#sheet [data-a="storyEnd"]') is not None, 'ورقة النتيجة فيها زر «اقرأ الخاتمة»')
    page.click('#sheet [data-a="storyEnd"]'); page.wait_for_selector('#sheet .stq-end'); page.wait_for_timeout(250)
    check(len(page.query_selector_all('#sheet .stq-ln')) >= 1, 'ورقة الخاتمة تظهر بسطور خاتمة الشخصيات')
    page.click('#sheet [data-a="closeSheet"]'); page.wait_for_timeout(200)
    nohs(page, 'بعد الخاتمة'); overflow(page, 'بعد الخاتمة')
    check(not ev(page, "(G.S.errors||[]).length"), 'لا أخطاء مسجّلة في S.errors: %s' % ev(page, "JSON.stringify((G.S.errors||[]).slice(0,2))"))
    check(not errors, 'لا أخطاء JS: %s' % errors[:3])
    c2.close()

    # ===== حفظ قديم متقاعد أصلًا (قبل الحكاية) =====
    c3 = b.new_context(viewport={'width': 390, 'height': 844}, locale='ar'); pg = c3.new_page(); pg.set_default_timeout(60000); errs3 = []
    pg.on('pageerror', lambda e: errs3.append(str(e))); pg.on('console', lambda m: errs3.append(m.text) if m.type == 'error' else None)
    pg.goto(URL); pg.wait_for_selector('#app')
    pg.evaluate("d => { localStorage.clear(); for (const k in d) localStorage.setItem(k, d[k]); }", snap_ret)
    pg.goto(URL); pg.wait_for_selector('#app'); pg.wait_for_timeout(700)
    check(ev(pg, "G.S.phase") == 'retired' and ev(pg, "typeof G.S.story") == 'undefined', 'الحفظ القديم المتقاعد يُفتح كما كان بلا S.story')
    ev(pg, "G.UI.cur='career'; G.UI.sub={}; G.UI.render()"); pg.wait_for_timeout(300)
    nohs(pg, 'مسيرة متقاعدة قديمة'); overflow(pg, 'مسيرة متقاعدة قديمة')
    ev(pg, "G.Story.ensureFinal()"); ev(pg, "G.UI.render()"); pg.wait_for_timeout(250)
    check(ev(pg, "G.S.story.pend&&G.S.story.pend.id") == 'n14' and pg.query_selector('.stc-fin') is not None, 'مسيرة متقاعدة قبل الحكاية تحصل على «السؤال الأخير»')
    pg.click('.stc-fin [data-a="storyOpen"]'); pg.wait_for_selector('#sheet .stq'); pg.wait_for_timeout(200)
    pg.click('#sheet .stq-o'); pg.wait_for_timeout(400)
    check(ev(pg, "!!G.S.story.end"), 'والإجابة تُنتج خاتمة لمسيرة قديمة: %s' % ev(pg, "G.S.story.end&&G.S.story.end.id"))
    ev(pg, "G.UI.cur='story'; G.UI.sub={}; G.UI.render()"); pg.wait_for_timeout(250)
    nohs(pg, 'حكايتي لمتقاعد قديم'); overflow(pg, 'حكايتي لمتقاعد قديم')
    check(not errs3, 'لا أخطاء JS في المسيرة المتقاعدة القديمة: %s' % errs3[:3])
    b.close()
finish()
