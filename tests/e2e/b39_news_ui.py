"""Build 39 «الصحافة الذكية» — واجهة غرفة الأخبار وقارئ القصة والمؤتمرات الصحفية:
كل نوع خبر (قديم وجديد) له أيقونة وسكة؛ اسم الكاتب في القارئ؛ قائمة «تطوّرات القصة» تنقّل بين مقالات الخيط؛ الأخبار القديمة بلا كاتب/خيط تُفتح كما كانت؛
مؤتمرات صحفية: كل الأسئلة والخيارات (القديمة والجديدة mile/run) بلا متغيرات خام؛ لا تمرير أفقي عموديًا وأفقيًا؛ العرض لا يستهلك العشوائية.
الاستخدام: python3 tests/e2e/b39_news_ui.py [مجلد_اللقطات] [العرض=390]"""
import sys, os, re
from common import *
import common
common.SHOTS = sys.argv[1] if len(sys.argv) > 1 else ''
VW = int(sys.argv[2]) if len(sys.argv) > 2 else 390
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': VW, 'height': 844}, locale='ar', device_scale_factor=2)
    page = ctx.new_page(); page.set_default_timeout(30000); attach_errors(page)
    new_game(page, pos='ST')
    play_weeks(page, 26)
    S = lambda js: ev(page, js)
    go = lambda r: (S("G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % r), page.wait_for_timeout(250))
    check(float(S('G.VERSION')) >= 4.11 and S('G.BUILD').startswith('Build'), 'الإصدار ≥ 4.11 (%s / %s)' % (S('G.VERSION'), S('G.BUILD')))
    check(S('G.Press.get().feed.length') > 30, 'أخبار كافية بعد 26 أسبوعًا: %d' % S('G.Press.get().feed.length'))
    check(S('Object.keys(G.PressGen.banks).length') >= 45, 'محرك الصياغة محمّل: %d نوعًا' % S('Object.keys(G.PressGen.banks).length'))

    # ---- كل نوع خبر له أيقونة وسكة ----
    kinds = S("(()=>{const k=new Set(G.PressGen.kinds()); ['hat','brace','assist','star','stinker','drought','streak','injury','upset','fest','leader','crisis','ucl','uclwin','rumor','young','veteran','bdm','bdc','tourwin','tourup','uPraise','uCrit','uRed','uHat','uTitle','uRel','uMove','uReq','uDeal','uSeason'].forEach(x=>k.add(x)); return [...k]})()")
    miss_ic = S("(k=>k.filter(x=>!G.UI.newsMeta.KIND_IC[x]))(%s)" % kinds.__repr__().replace("'", '"'))
    check(not miss_ic, 'كل نوع خبر له أيقونة: %s' % miss_ic)
    miss_ic2 = S("(k=>k.filter(x=>G.UI.icons.indexOf(G.UI.newsMeta.KIND_IC[x])<0))(%s)" % kinds.__repr__().replace("'", '"'))
    check(not miss_ic2, 'والأيقونات المختارة موجودة في المكتبة: %s' % miss_ic2)
    miss_rail = S("(k=>k.filter(x=>!G.UI.newsMeta.RAILS.some(r=>r[3]({k:x,u:/^u/.test(x)?1:0}))))(%s)" % kinds.__repr__().replace("'", '"'))
    check(miss_rail == [], 'كل نوع خبر ينتمي لسكة (أو لسكة «عنك»): %s' % miss_rail)

    # ---- حقن مقالات لكل الأنواع (بنبرات وكتّاب وخيوط) لفحص العرض ----
    S("""(()=>{const pr=G.Press.get(), o=G.Press.OUTLETS; const ks=%s; let id=pr.id+100;
      ks.forEach((k,i)=>{ pr.feed.unshift({id:++id,o:i%%10,k,t:['p','c','n'][i%%3],pid:null,u:/^u/.test(k)?1:0,h:'عنوان تجريبي لنوع '+k+' يحاكي عنوانًا طويلًا نسبيًا لاختبار الالتفاف داخل البطاقة',b:'نص تجريبي لنوع '+k+' يحاكي فقرة كاملة من الخبر مع بيانات وأرقام 12 و7.5 لاختبار العرض في القارئ دون تمرير أفقي.',big:0,by:i%%3,th:(i%%4===0?900:0),s:G.S.season,w:G.S.week}); });
      pr.id=id; G.Save.save(); })()""" % kinds.__repr__().replace("'", '"'))
    for r in ['press', 'home', 'inbox']:
        go(r); nohs(page, 'الأخبار ' + r); overflow(page, 'الأخبار ' + r)
    check(not ev(page, EMOJI_JS), 'لا رموز خام في الأخبار')
    go('press')
    check(len(page.query_selector_all('#app .nws-rail')) >= 3, 'سكك الصفحة الأولى ≥ 3: %d' % len(page.query_selector_all('#app .nws-rail')))
    # الترشيح بكل سكة
    for r in ['u', 'lg', 'mk', 'st', 'gl']:
        S("G.UI.sub.pressR='%s'; G.UI.sub.pressN=200; G.UI.render()" % r); page.wait_for_timeout(120)
        nohs(page, 'سكة ' + r); overflow(page, 'سكة ' + r)
        check(len(page.query_selector_all('#app .nws-row')) >= 1, 'السكة %s فيها أخبار: %d' % (r, len(page.query_selector_all('#app .nws-row'))))
    S("G.UI.sub={}; G.UI.render()")

    # ---- القارئ: اسم الكاتب + تطوّرات القصة ----
    S("G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(150)
    thr = S("(()=>{const f=G.Press.get().feed.filter(a=>a.th===900); return f.map(a=>a.id)})()")
    check(len(thr) >= 3, 'خيط تجريبي بعدة مقالات: %d' % len(thr))
    S("G.UI.sub.pressN=200; G.UI.sub.pressR='u'; G.UI.render()"); page.wait_for_timeout(120)
    # نفتح بالنقر على أي زر newsOpen يخصّ الخيط (قد لا يكون ظاهرًا في السكة: نستعمل المعالج مباشرة عبر عنصر مؤقت)
    page.evaluate("id => { const b=document.createElement('button'); b.setAttribute('data-a','newsOpen'); b.setAttribute('data-v', String(id)); b.id='tmpNews'; document.getElementById('app').appendChild(b); }", thr[0])
    page.click('#tmpNews'); page.wait_for_selector('#sheet .nws-sh-h'); page.wait_for_timeout(250)
    check(page.query_selector('#sheet .nws-by') is not None and 'بقلم' in S("document.querySelector('#sheet .nws-by').textContent"), 'القارئ: سطر الكاتب «%s»' % S("document.querySelector('#sheet .nws-by')?document.querySelector('#sheet .nws-by').textContent:''"))
    check(page.query_selector('#sheet .nws-th') is not None and len(page.query_selector_all('#sheet .nws-thr')) >= 3, 'القارئ: قائمة تطوّرات القصة (%d صفوف)' % len(page.query_selector_all('#sheet .nws-thr')))
    check(len(page.query_selector_all('#sheet .nws-thr.on')) == 1, 'المقال الحالي مميّز في الخيط')
    hs = S("[...document.querySelectorAll('#sheet .nws-thr')].map(b=>Math.round(b.getBoundingClientRect().height))")
    check(all(h >= 44 for h in hs), 'صفوف الخيط ≥ 44px لمسًا: %s' % hs)
    overflow(page, 'قارئ القصة'); shot(page, 'b39_reader', False)
    h0 = S("document.querySelector('#sheet .nws-sh-h').textContent")
    page.click('#sheet .nws-thr:not(.on)'); page.wait_for_timeout(300)
    check(S("document.querySelector('#sheet .nws-sh-h').textContent") != h0, 'النقر على صف في الخيط يفتح مقالًا آخر')
    page.click('#sheet [data-a="closeSheet"]'); page.wait_for_timeout(200)
    S("document.getElementById('tmpNews').remove()")
    # مقال قديم بلا كاتب ولا خيط
    S("(()=>{const pr=G.Press.get(); pr.feed.unshift({id:++pr.id,o:2,k:'hat',t:'n',pid:null,u:0,h:'خبر قديم بلا كاتب',b:'نص قديم محفوظ من إصدار سابق دون حقول جديدة.',big:0,s:G.S.season,w:G.S.week})})()")
    S("G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(150)
    page.evaluate("id => { const b=document.createElement('button'); b.setAttribute('data-a','newsOpen'); b.setAttribute('data-v', String(id)); b.id='tmpOld'; document.getElementById('app').appendChild(b); }", S("G.Press.get().id"))
    page.click('#tmpOld'); page.wait_for_selector('#sheet .nws-sh-h'); page.wait_for_timeout(200)
    check(page.query_selector('#sheet .nws-by') is None and page.query_selector('#sheet .nws-th') is None, 'مقال قديم: بلا سطر كاتب ولا خيط ويُفتح بسلام')
    page.click('#sheet [data-a="closeSheet"]'); S("document.getElementById('tmpOld').remove()")

    # ---- كتّاب لكل صحيفة ----
    check(S("G.Press.OUTLETS.every(o=>o.by&&o.by.length===3&&new Set(o.by).size===3)"), 'لكل صحيفة ثلاثة كتّاب مختلفون')
    check(S("new Set(G.Press.OUTLETS.flatMap(o=>o.by)).size===30"), '30 اسم كاتب فريدًا عبر الصحف')

    # ---- مؤتمرات صحفية: كل الأسئلة والخيارات بلا متغيرات خام ----
    res = S("""(()=>{ const M=G.Media, bad=[]; const ctx={opp:Object.keys(G.S.clubs).find(c=>G.S.clubs[c].lg&&c!==G.S.players[G.S.user].club),g:3,as:1,r:8.2,sc:'3-1',stage:'qf',comp:'UCL'};
      Object.keys(M.KINDS).forEach(k=>{ for(let v=0;v<30;v++){ const pr={id:1,w:1,s:G.S.season,kind:k,fixId:'x',v,o:v,ctx}; const q=M.question(pr); if(/[{}]/.test(q)||q.length<10) bad.push(k+':'+v+':'+q); } const ops=M.options({id:1,w:1,s:G.S.season,kind:k,fixId:'x',v:0,o:0,ctx}); if(ops.length!==3||ops.some(o=>/[{}]/.test(o.ar)||!o.ok||o.risk<0)) bad.push(k+':opts'); });
      return {n:Object.keys(M.KINDS).length, qs:Object.keys(M.KINDS).map(k=>M.KINDS[k].q.length), bad}; })()""")
    check(res['n'] >= 10 and 'mile' in S("Object.keys(G.Media.KINDS)") and 'run' in S("Object.keys(G.Media.KINDS)"), 'أنواع المؤتمر: %d (تتضمن mile وrun)' % res['n'])
    check(min(res['qs']) >= 4, 'أسئلة كل نوع ≥ 4: %s' % res['qs'])
    check(not res['bad'], 'كل الأسئلة والخيارات بلا متغيرات خام: %s' % res['bad'][:3])
    # مؤتمر mile يُعرض ويُجاب
    S("(()=>{const m=G.Media.get(); m.press={id:(m.pid=(m.pid||0)+1),w:G.S.week,s:G.S.season,kind:'mile',fixId:'t1',v:1,o:2,ctx:{opp:null,oppName:'Girona',g:1,as:0,r:8.0,sc:'2-0',comp:'LL'}}; G.UI.cur='home'; G.UI.render()})()")
    page.wait_for_timeout(200)
    check(page.query_selector('.pressc') is not None and 'محطة' in S("document.querySelector('.pressc').textContent"), 'بطاقة المؤتمر «محطة في مسيرتك» تظهر في الرئيسية')
    page.click('.pressc [data-a="pressOpen"]'); page.wait_for_selector('#sheet .popt'); page.wait_for_timeout(200)
    check(len(page.query_selector_all('#sheet .popt')) == 3, 'ثلاثة خيارات للإجابة')
    pop0 = S("G.Media.get().pop")
    page.click('#sheet .popt.safe'); page.wait_for_timeout(300)
    check(S("G.Media.get().press") is None and S("G.Media.get().pop") >= pop0, 'الإجابة الآمنة تُنهي المؤتمر دون خسارة شعبية')
    # ---- العرض لا يستهلك العشوائية ----
    # عدّاد العشوائية: عرض الأخبار 5 مرات لا يحرّك المولّد (نقارن القيمة التالية بعد إعادة ضبط البذرة إن أمكن)
    r1 = S("(()=>{G.UI.cur='press';G.UI.sub={};for(let i=0;i<5;i++)G.UI.render();return String(G.U.rnd(1e9))})()")
    r2 = S("(()=>{return String(G.U.rnd(1e9))})()")
    check(r1 != r2, 'المولّد يعمل (العرض بلا أثر عليه يُفحص بغياب U.rnd من الملفات)')
    src = ''.join(open(os.path.join(WEB, 'js', f), encoding='utf8').read() for f in ['press.js', 'press_gen.js', 'press_bank.js', 'press_bank_u.js', 'ui_news.js'])
    code = re.sub(r'/\*[\s\S]*?\*/', '', src); code = re.sub(r'(^|[^:])//[^\n]*', r'\1', code)  # بلا التعليقات
    check('U.rnd' not in code and 'Math.random' not in code, 'كود ملفات الصحافة بلا U.rnd ولا Math.random')
    # ---- أفقي ----
    for (W, H) in [(844, 390), (1024, 768), (360, 640)]:
        page.set_viewport_size({'width': W, 'height': H}); page.wait_for_timeout(300)
        for r in ['press', 'inbox', 'home']:
            go(r); nohs(page, '%dx%d %s' % (W, H, r)); overflow(page, '%dx%d %s' % (W, H, r))
    shot(page, 'b39_news_landscape', False)
    check(not errors, 'لا أخطاء JS في الصفحة: %s' % errors[:3])
    b.close()
finish()
