"""Build 41 «الصحافة الممتدة» — واجهة القصص الكبرى: شريط «القصص الكبرى» في غرفة الأخبار، شاشة القصة بفصولها عبر المواسم،
الأرشيف، شارة القصة داخل قارئ الخبر وسلسلة «سبق هذا الخبر»، الأخبار القديمة بلا روابط تُفتح كما كانت، بلا تمرير أفقي،
أهداف اللمس ≥ 44px، عرض بلا استهلاك للعشوائية، عموديًا وأفقيًا. (Chromium فقط — لا جهاز أندرويد حقيقي.)
الاستخدام: python3 tests/e2e/b41_arcs_ui.py [مجلد_اللقطات] [العرض=390]"""
import sys, os, re
from common import *
import common
common.SHOTS = sys.argv[1] if len(sys.argv) > 1 else ''
VW = int(sys.argv[2]) if len(sys.argv) > 2 else 390
SIM = """(()=>{const N=%d;
 for (let s=0;s<N;s++){ G.S.tour=9;
  for (let i=0;i<90;i++){ G.Sim.run({mode:'event',autoDP:true});
    if (G.S.offers&&G.S.offers.length) G.S.offers.slice().forEach(o=>G.Transfers.rejectOffer(o.id));
    if (G.S.media&&G.S.media.press){ try{G.Media.skip()}catch(e){} }
    if (G.S.phase==='end') break; }
  if (G.S.intl&&!G.S.intl.done) G.Intl.autoFinish();
  G.Season.rollover(); if (G.S.userExpired&&G.Transfers.emergencyContract) G.Transfers.emergencyContract();
  if (G.S.phase==='summer'){ G.S.preLeft=0; G.Season.startSeason(); } }
 return G.S.press.arc.act.length+'/'+G.S.press.arc.dn.length; })()"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': VW, 'height': 844}, locale='ar', device_scale_factor=2)
    page = ctx.new_page(); page.set_default_timeout(90000); attach_errors(page)
    new_game(page, pos='ST', age=20)
    S = lambda js: ev(page, js)
    go = lambda r: (S("G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % r), page.wait_for_timeout(250))
    check(float(S('G.VERSION')) >= 4.13 and S('G.BUILD').startswith('Build'), 'الإصدار ≥ 4.13 (%s / %s)' % (S('G.VERSION'), S('G.BUILD')))
    check(S("typeof G.UI.arcRail")=='function' and S("typeof G.UI.arcBits")=='function' and S("typeof G.Press.arc")=='object', 'واجهة القصص ومحركها محمّلان')

    # ---- 1) حالة فارغة: لا شريط ولا خطأ قبل وجود قصص ----
    go('press')
    check(len(page.query_selector_all('.arc-rail')) == 0 or S("G.Press.arc.list().act.length") > 0, 'بلا قصص: لا شريط فارغ مزعج')
    nohs(page, 'الأخبار بلا قصص'); overflow(page, 'الأخبار بلا قصص')

    # ---- 2) بعد 5 مواسم: قصص كثيرة ----
    r = S(SIM % 5); print('  قصص جارية/مؤرشفة:', r)
    arcs = S("G.Press.arc.list().act.length")
    check(arcs >= 4, 'قصص جارية بعد 5 مواسم: %d' % arcs)
    go('press'); nohs(page, 'غرفة الأخبار'); overflow(page, 'غرفة الأخبار')
    check(len(page.query_selector_all('.arc-rail')) == 1, 'شريط «القصص الكبرى» في الصفحة الأولى')
    cards = page.query_selector_all('.arc-rail .arc-c')
    check(len(cards) >= 3 and len(cards) <= 8, 'بطاقات القصص: %d (3–8)' % len(cards))
    hs = S("[...document.querySelectorAll('.arc-c')].map(b=>Math.round(b.getBoundingClientRect().height))")
    check(all(h >= 120 for h in hs), 'بطاقات القصص بارتفاع كافٍ: %s' % hs)
    check(S("document.querySelector('.arc-c').getBoundingClientRect().width") <= VW, 'بطاقة القصة لا تتجاوز عرض الشاشة')
    check(page.query_selector('.arc-rail .arc-c .art') is not None, 'بطاقة القصة فيها مشهد مرسوم')
    types = S("[...document.querySelectorAll('.arc-c')].map(b=>b.className.match(/ac-(\\w+)/)[1])")
    check(len(set(types)) >= 3, 'أنواع قصص مختلفة في الشريط: %s' % sorted(set(types)))
    check(S("document.querySelector('.arc-c').closest('.nws-track') !== null"), 'البطاقات داخل مسار أفقي قابل للتمرير')
    check(not ev(page, EMOJI_JS), 'لا رموز تعبيرية خام في غرفة الأخبار')
    el = page.query_selector('.arc-rail'); el.scroll_into_view_if_needed(); page.wait_for_timeout(200); shot(page, 'b41_rail', False)
    # حكايتك أولًا في الشريط
    check(S("document.querySelector('.arc-c').className.includes('ac-me')") or S("G.Press.arc.list().act.every(a=>a.ty!=='me')"), 'حكايتك أولًا في الشريط إن وُجدت')
    check(S("[...document.querySelectorAll('.nws-rail b')].every(b=>b.textContent!=='فصول القصص الكبرى')"), 'الصفحة الأولى بلا سكة فصول مكررة (شريط القصص يغني عنها)')
    ratio = S('document.documentElement.scrollHeight / innerHeight'); check(ratio < 3.6, 'ارتفاع غرفة الأخبار بعد 5 مواسم معقول (%.1f شاشة)' % ratio)
    check(page.query_selector('.arc-rail .nws-all') is None and page.query_selector('.arc-rail .arc-all') is not None, 'زر الأرشيف بصنف خاص لا يختلط بزر «عرض الكل»')
    # سكة «فصول القصص الكبرى» ضمن سكك الأخبار
    check(S("G.UI.newsMeta.RAILS.some(r=>r[0]==='ar')"), 'سكة «فصول القصص الكبرى» معرّفة')
    S("G.UI.sub.pressR='ar'; G.UI.sub.pressN=200; G.UI.render()"); page.wait_for_timeout(200)
    check(len(page.query_selector_all('#app .nws-row')) >= 5, 'سكة القصص الكبرى فيها فصول: %d' % len(page.query_selector_all('#app .nws-row')))
    nohs(page, 'سكة القصص'); overflow(page, 'سكة القصص')
    S("G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(200)

    # ---- 3) شاشة القصة ----
    page.query_selector('.arc-rail .arc-c').click(); page.wait_for_selector('#sheet .arc-sh'); page.wait_for_timeout(300)
    check(page.query_selector('#sheet .arc-sh h3') is not None and len(S("document.querySelector('#sheet .arc-sh h3').textContent")) > 3, 'عنوان القصة: «%s»' % S("document.querySelector('#sheet .arc-sh h3').textContent"))
    nch = len(page.query_selector_all('#sheet .arc-ch'))
    check(nch >= 1, 'فصول القصة في خط زمني: %d' % nch)
    check(all('...' not in t for t in S("[...document.querySelectorAll('#sheet .arc-chb')].map(b=>b.textContent)")), 'لا نقاط ثلاث ASCII في الفصول')
    check(not re.search(r'[{}\[\]]|undefined|NaN', S("document.getElementById('sheet').innerText")), 'شاشة القصة بلا متغيرات خام')
    overflow(page, 'شاشة القصة'); nohs(page, 'شاشة القصة'); shot(page, 'b41_arc_sheet', False)
    check(not ev(page, EMOJI_JS) , 'لا رموز تعبيرية خام في شاشة القصة')
    check(S("document.querySelector('#sheet .arc-meta').textContent").count('مواسم') + S("document.querySelector('#sheet .arc-meta').textContent").count('موسم') >= 1, 'سطر البيانات يذكر عدد المواسم')
    rd = page.query_selector('#sheet .arc-read')
    if rd:
        check(S("document.querySelector('#sheet .arc-read').getBoundingClientRect().height") >= 44, 'زر «اقرأ الخبر» ≥ 44px')
        rd.click(); page.wait_for_selector('#sheet .nws-sh-h'); page.wait_for_timeout(300)
        chip = page.query_selector('#sheet .arc-chip')
        check(chip is not None, 'قارئ الخبر: شارة «جزء من قصة كبرى»')
        if chip:
            check(S("document.querySelector('#sheet .arc-chip').getBoundingClientRect().height") >= 44, 'الشارة ≥ 44px')
            overflow(page, 'قارئ فصل'); shot(page, 'b41_reader_chip', False)
            t = S("document.querySelector('#sheet .arc-chip b').textContent"); chip.click(); page.wait_for_selector('#sheet .arc-sh'); page.wait_for_timeout(250)
            check(S("document.querySelector('#sheet .arc-sh h3').textContent") == t, 'النقر على الشارة يعيد إلى شاشة القصة نفسها')
    page.click('#sheet [data-a="closeSheet"]'); page.wait_for_timeout(200)

    # ---- 4) الأرشيف ----
    page.click('.arc-rail [data-a="arcAll"]'); page.wait_for_selector('#sheet .arc-list'); page.wait_for_timeout(250)
    n_rows = len(page.query_selector_all('#sheet .arc-row')); n_exp = S("G.Press.arc.list().act.filter(a=>a.ch.length).length+G.Press.arc.list().dn.length")
    check(n_rows == n_exp and n_rows >= 6, 'الأرشيف: %d صفًّا = جارية + مؤرشفة (%d)' % (n_rows, n_exp))
    hs = S("[...document.querySelectorAll('#sheet .arc-row')].map(b=>Math.round(b.getBoundingClientRect().height))")
    check(all(h >= 44 for h in hs), 'صفوف الأرشيف ≥ 44px لمسًا (أدنى %d)' % min(hs))
    check(any('اكتملت' in t or 'أُغلقت' in t for t in S("[...document.querySelectorAll('#sheet .arc-row small')].map(b=>b.textContent)")), 'الأرشيف يعرض قصصًا مكتملة')
    overflow(page, 'أرشيف القصص'); shot(page, 'b41_archive', False)
    page.click('#sheet [data-a="arcChapters"]'); page.wait_for_selector('.nws-res'); page.wait_for_timeout(250)
    check(len(page.query_selector_all('.nws-list .nws-row')) >= 3 and 'القصص' in S("document.querySelector('.nws-res b').textContent"), 'زر «كل أخبار الفصول» يفتح سكة الفصول: %d' % len(page.query_selector_all('.nws-list .nws-row')))
    S("G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(200)
    page.click('.arc-rail [data-a="arcAll"]'); page.wait_for_selector('#sheet .arc-list'); page.wait_for_timeout(250)
    # قصة مؤرشفة تُفتح (فصولها بلا نصوص عدا الأخير)
    dn = S("G.Press.arc.list().dn.length")
    if dn:
        row = [r for r in page.query_selector_all('#sheet .arc-row') if 'اكتملت' in r.inner_text() or 'أُغلقت' in r.inner_text()][0]
        row.click(); page.wait_for_selector('#sheet .arc-sh'); page.wait_for_timeout(250)
        check(len(page.query_selector_all('#sheet .arc-ch')) >= 1 and 'اكتملت' in S("document.querySelector('#sheet .arc-sh-head small').textContent") or 'أُغلقت' in S("document.querySelector('#sheet .arc-sh-head small').textContent"), 'قصة مؤرشفة تُفتح بفصولها')
        check(S("document.querySelector('#sheet .arc-next')") is None, 'القصة المكتملة بلا «ما التالي؟»')
        overflow(page, 'قصة مؤرشفة')
    page.click('#sheet [data-a="closeSheet"]'); page.wait_for_timeout(200)

    # ---- 5) سلسلة «سبق هذا الخبر» ----
    ids = S("(()=>{const f=G.Press.get().feed; return f.filter(a=>a.rl&&f.some(x=>x.id===a.rl)).slice(0,1).map(a=>a.id)})()")
    check(len(ids) == 1, 'يوجد خبر في الأرشيف له سابق موجود')
    if ids:
        S("G.UI.sub.pressN=200; G.UI.render()")
        page.evaluate("id => { const b=document.createElement('button'); b.setAttribute('data-a','newsOpen'); b.setAttribute('data-v', String(id)); b.id='tmpN'; document.getElementById('app').appendChild(b); }", ids[0])
        page.click('#tmpN'); page.wait_for_selector('#sheet .nws-sh-h'); page.wait_for_timeout(300)
        check(page.query_selector('#sheet .arc-prev') is not None, 'قارئ الخبر: «سبق هذا الخبر»')
        h0 = S("document.querySelector('#sheet .nws-sh-h').textContent")
        hs = S("[...document.querySelectorAll('#sheet .arc-prev .nws-thr')].map(b=>Math.round(b.getBoundingClientRect().height))")
        check(hs and all(h >= 44 for h in hs), 'صفوف «سبق» ≥ 44px: %s' % hs)
        page.click('#sheet .arc-prev .nws-thr'); page.wait_for_timeout(300)
        check(S("document.querySelector('#sheet .nws-sh-h').textContent") != h0, 'النقر على خبر سابق يفتحه')
        overflow(page, 'سبق هذا الخبر')
        page.click('#sheet [data-a="closeSheet"]'); page.wait_for_timeout(200); S("document.getElementById('tmpN').remove()")

    # ---- 6) متانة: قصة بمعرّف مجهول، خبر قديم بلا روابط، قصة بلاعب غير موجود ----
    S("G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(150)
    page.evaluate("() => { const b=document.createElement('button'); b.setAttribute('data-a','arcOpen'); b.setAttribute('data-v','99999'); b.id='tmpA'; document.getElementById('app').appendChild(b); }")
    page.click('#tmpA'); page.wait_for_timeout(250)
    check(page.query_selector('#sheet .arc-sh') is None, 'معرّف قصة مجهول لا يفتح شيئًا ولا يرمي')
    S("document.getElementById('tmpA').remove()")
    S("(()=>{const pr=G.Press.get(); pr.feed.unshift({id:++pr.id,o:2,k:'hat',t:'n',pid:null,u:0,h:'خبر قديم بلا روابط',b:'نص قديم محفوظ من إصدار سابق دون حقول القصص.',big:0,s:G.S.season,w:G.S.week})})()")
    page.evaluate("id => { const b=document.createElement('button'); b.setAttribute('data-a','newsOpen'); b.setAttribute('data-v', String(id)); b.id='tmpO'; document.getElementById('app').appendChild(b); }", S("G.Press.get().id"))
    page.click('#tmpO'); page.wait_for_selector('#sheet .nws-sh-h'); page.wait_for_timeout(250)
    check(page.query_selector('#sheet .arc-chip') is None and page.query_selector('#sheet .arc-prev') is None, 'خبر قديم: بلا شارة قصة ولا «سبق» ويُفتح بسلام')
    page.click('#sheet [data-a="closeSheet"]'); S("document.getElementById('tmpO').remove()")
    # حفظ قديم بلا arc: الشريط يختفي ولا ينهار
    S("(()=>{const a=G.S.press.arc; G.S.press.__arc=a; delete G.S.press.arc;})()")
    go('press'); nohs(page, 'أخبار بلا حقل arc'); overflow(page, 'أخبار بلا حقل arc')
    check(S("!!G.S.press.arc"), 'الحقل arc يُنشأ كسولًا عند فتح غرفة الأخبار')
    S("(()=>{G.S.press.arc=G.S.press.__arc; delete G.S.press.__arc;})()"); go('press')

    # ---- 7) العرض لا يستهلك العشوائية ولا يغيّر الحالة ----
    snap = S("JSON.stringify({a:G.S.press.arc, f:G.S.press.feed.length, s:G.S.season, w:G.S.week})")
    r1 = S("(()=>{G.UI.cur='press';G.UI.sub={};for(let i=0;i<4;i++)G.UI.render();const id=G.Press.arc.list().act[0].id;G.UI.sub={};return String(G.U.rnd(1e9))})()")
    S("(()=>{document.body.insertAdjacentHTML('beforeend','<button id=tA data-a=arcOpen data-v='+G.Press.arc.list().act[0].id+'></button>')})()")
    S("document.getElementById('tA').click()"); page.wait_for_selector('#sheet .arc-sh'); page.click('#sheet [data-a="closeSheet"]'); page.wait_for_timeout(150); S("document.getElementById('tA').remove()")
    check(S("JSON.stringify({a:G.S.press.arc, f:G.S.press.feed.length, s:G.S.season, w:G.S.week})") == snap, 'فتح الشريط والقصص لا يغيّر حالة القصص ولا الأخبار ولا الأسبوع')
    src = ''.join(open(os.path.join(WEB, 'js', f), encoding='utf8').read() for f in ['press_arc.js', 'press_bank_a.js', 'ui_arcs.js'])
    code = re.sub(r'/\*[\s\S]*?\*/', '', src); code = re.sub(r'(^|[^:])//[^\n]*', r'\1', code)
    check('U.rnd' not in code and 'Math.random' not in code, 'ملفات القصص والواجهة بلا U.rnd ولا Math.random')
    check(os.path.exists(os.path.join(WEB, 'css', 'arcs.css')) and 'css/arcs.css' in open(os.path.join(WEB, 'sw.js'), encoding='utf8').read() and 'js/ui_arcs.js' in open(os.path.join(WEB, 'sw.js'), encoding='utf8').read() and 'js/press_arc.js' in open(os.path.join(WEB, 'sw.js'), encoding='utf8').read() and 'js/press_bank_a.js' in open(os.path.join(WEB, 'sw.js'), encoding='utf8').read(), 'ملفات Build 41 كلها في كاش الـService Worker')

    # ---- 8) أحجام مختلفة (عمودي وأفقي) ----
    for (W, H) in [(360, 640), (390, 844), (844, 390), (1024, 768)]:
        page.set_viewport_size({'width': W, 'height': H}); page.wait_for_timeout(300)
        go('press'); nohs(page, '%dx%d الأخبار' % (W, H)); overflow(page, '%dx%d الأخبار' % (W, H))
        page.query_selector('.arc-rail .arc-c').click(); page.wait_for_selector('#sheet .arc-sh'); page.wait_for_timeout(250)
        overflow(page, '%dx%d شاشة القصة' % (W, H)); nohs(page, '%dx%d شاشة القصة' % (W, H))
        okh = S("(()=>{const s=document.querySelector('#sheet .arc-sh').closest('#sheet')||document.getElementById('sheet'); const r=s.getBoundingClientRect(); return r.height<=innerHeight+1})()")
        check(okh, '%dx%d الورقة داخل الشاشة' % (W, H))
        page.click('#sheet [data-a="closeSheet"]'); page.wait_for_timeout(200)
        if W == 844: shot(page, 'b41_landscape', False)
    check(not errors, 'لا أخطاء JS في الصفحة: %s' % errors[:3])
    check(not S("(G.S.errors||[]).length"), 'لا أخطاء مسجّلة في S.errors: %s' % S("JSON.stringify((G.S.errors||[]).slice(0,2))"))
    b.close()
finish()
