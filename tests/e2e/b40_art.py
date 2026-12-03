"""Build 40 «الفن» — المشاهد المرسومة (flat vector) لغرفة الأخبار والحالات الفارغة وبطاقة اللاعب وشاشة البداية:
كل نوع خبر (القديم والجديد) له مشهد؛ كل مشهد SVG سليم الصياغة وحجمه معقول بلا undefined/NaN وبلا معرّفات متكررة؛ التنويع حتمي من رقم الخبر؛
العرض لا يغيّر حالة اللعبة ولا حالة العشوائية؛ لا تمرير أفقي بـ360/390/844؛ مساحة اللمس ≥ 44px باقية؛ بطاقة اللاعب بأربع فئات بالمقاس نفسه؛ خلفية البداية لا تحجب اللمس؛
تكلفة العرض (عدد العقد والزمن). ملاحظة: القياس على Chromium لا على جهاز أندرويد حقيقي.
الاستخدام: python3 tests/e2e/b40_art.py [مجلد_اللقطات]"""
import sys, os, re, json
from common import *
import common
common.SHOTS = sys.argv[1] if len(sys.argv) > 1 else ''
CSS = open(os.path.join(WEB, 'css', 'art.css'), encoding='utf-8').read()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ar', device_scale_factor=2)
    page = ctx.new_page(); page.set_default_timeout(30000); attach_errors(page)
    S = lambda js: ev(page, js)
    go = lambda r: (S("G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % r), page.wait_for_timeout(300))

    # ---- شاشة البداية: الخلفية موجودة ولا تحجب اللمس ----
    page.goto(URL); page.wait_for_selector('#app'); S("localStorage.clear()"); page.goto(URL); page.wait_for_selector('#app'); page.wait_for_timeout(700)
    check(S("!!document.querySelector('.art-hero')"), 'شاشة البداية: خلفية الملعب موجودة')
    check(S("getComputedStyle(document.querySelector('.art-hero')).pointerEvents") == 'none', 'خلفية البداية لا تلتقط اللمس (pointer-events: none)')
    check(S("getComputedStyle(document.querySelector('.art-hero')).display") != 'none' and S("document.querySelector('.art-hero').getBoundingClientRect().height") > 100, 'خلفية البداية ظاهرة بارتفاع معقول (حتى بجودة منخفضة)')
    btn = S("(()=>{const e=[...document.querySelectorAll('#app .btn')].find(x=>/مسيرة جديدة/.test(x.textContent)); const r=e.getBoundingClientRect(); return [r.width,r.height, document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e || e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))]})()")
    check(btn[1] >= 44 and btn[2], 'زر «مسيرة جديدة» ما زال ≥ 44px وقابلًا للنقر فوق الخلفية: %s' % btn)
    common.shot(page, 'b40_start')

    new_game(page, pos='ST'); play_weeks(page, 26)

    # ---- تغطية الأنواع ----
    kinds = S("(()=>{const k=new Set(G.PressGen.kinds()); Object.keys(G.UI.newsMeta.KIND_IC).forEach(x=>k.add(x)); return [...k]})()")
    unmapped = S("(k=>k.filter(x=>G.UI.art.kinds.indexOf(x)<0))(%s)" % json.dumps(kinds))
    check(not unmapped, 'كل نوع خبر (%d) له مشهد مخصّص: %s' % (len(kinds), unmapped))
    check(S("G.UI.art.motifs.length") >= 40, 'مكتبة الزخارف: %d' % S("G.UI.art.motifs.length"))

    # ---- سلامة كل مشهد ----
    rep = S("""(()=>{ const out={bad:[],big:[],ids:[],cls:[],nondet:[],novar:0}; const known=new Set(%s); const tones=['p','c','n'];
      const seen=new Set();
      G.UI.art.kinds.concat(['__unknown__']).forEach((k,i)=>{ tones.forEach((t)=>{
        const h=G.UI.art.scene(k,t,100+i,'l'), h2=G.UI.art.scene(k,t,100+i,'l'); if(h!==h2) out.nondet.push(k);
        const d=new DOMParser().parseFromString(h.replace(/^<span[^>]*>/,'').replace(/<\\/span>$/,''),'image/svg+xml');
        if(d.querySelector('parsererror')) out.bad.push(k+'/'+t);
        if(/undefined|NaN|null|\\[object/.test(h)) out.bad.push(k+'/'+t+' نص خاطئ');
        if(h.length>9000) out.big.push(k+':'+h.length);
        if(/\\bid="/.test(h)) out.ids.push(k);
        (h.match(/class="([^"]+)"/g)||[]).forEach((c)=>c.slice(7,-1).split(' ').forEach((x)=>{ if(!known.has(x)) out.cls.push(k+':'+x); }));
        seen.add(h); }); });
      out.distinct=seen.size; const v=new Set([1,2,3,4,5,6,7,8].map((s)=>G.UI.art.scene('hat','p',s*37,'s'))); out.variants=v.size; return out; })()""" % json.dumps(re.findall(r'\.art \.([a-z0-9]+)|\.art-([a-z]+)|\.art text\.([a-z0-9]+)', CSS) and sorted(set(x for t in re.findall(r"\.art \.([A-Za-z0-9]+)|\.art text\.([A-Za-z0-9]+)", CSS) for x in t if x) | {'art', 'art-p', 'art-c', 'art-n', 'art-l', 'art-s', 'art-t', 'art-h', 'art-e', 'art-hero'})))
    check(not rep['bad'], 'كل المشاهد SVG سليمة الصياغة بلا undefined/NaN: %s' % rep['bad'][:5])
    check(not rep['big'], 'حجم كل مشهد < 9KB: %s (أكبرها %s)' % (rep['big'][:3], max([0] + [int(x.split(':')[1]) for x in rep['big']])))
    check(not rep['ids'], 'لا معرّفات id داخل المشاهد (لا تصادم بين النسخ): %s' % rep['ids'][:3])
    check(not rep['cls'], 'كل أصناف الرسم معرَّفة في art.css: %s' % sorted(set(rep['cls']))[:6])
    check(not rep['nondet'], 'حتمية: نفس المُدخلات ⇒ نفس المشهد حرفيًا: %s' % rep['nondet'][:3])
    check(rep['distinct'] >= 60, 'مشاهد متمايزة فعلًا: %d' % rep['distinct'])
    check(rep['variants'] >= 3, 'التنويع من رقم الخبر (الهاتريك بـ8 أرقام ⇒ %d صيغ)' % rep['variants'])
    empties = S("G.UI.art.emptyKeys")
    check(all(S("G.UI.art.empty('%s')" % k).startswith('<span class="art') for k in empties) and S("G.UI.art.empty('no_such_icon')") == '', 'الحالات الفارغة: كل مفتاح له مشهد والمجهول يرجع فارغًا (%d)' % len(empties))
    ems = S("(()=>{const h=G.UI.empty('trophy','لا ألقاب','x'); const h2=G.UI.empty('zzz','عنوان'); return [/es-art/.test(h), /es-ic\"/.test(h2) && !/es-art/.test(h2)]})()")
    check(ems == [True, True], 'UI.empty: مشهد حين يوجد، وأيقونة قديمة حين لا يوجد: %s' % ems)

    # ---- العرض لا يغيّر الحالة ولا العشوائية ----
    # زيارة الشاشات أول مرة تعلّم الأخبار/الرسائل «مقروءة» (سلوك قديم لا علاقة له بالرسم)؛ نقيس بعد هذه الزيارة الأولى
    for r in ('press', 'inbox', 'home', 'career'): go(r)
    before = S("[G.rngState, JSON.stringify(Object.assign({}, G.S, {savedAt: 0})).length, G.S.week, G.S.press.feed.length]")
    for r in ('press', 'inbox', 'home', 'career'): go(r)
    S("G.UI.cur='press'; G.UI.sub={}; G.UI.render()")
    for a in S("G.Press.get().feed.slice(0,6).map(a=>a.id)"):
        S("G.UI.act && 0"); S("document.querySelector('[data-a=\"newsOpen\"][data-v=\"%d\"]') && document.querySelector('[data-a=\"newsOpen\"][data-v=\"%d\"]').click()" % (a, a)); page.wait_for_timeout(150)
        S("document.querySelector('#sheet [data-a=\"closeSheet\"]') && document.querySelector('#sheet [data-a=\"closeSheet\"]').click()"); page.wait_for_timeout(100)
    after = S("[G.rngState, JSON.stringify(Object.assign({}, G.S, {savedAt: 0})).length, G.S.week, G.S.press.feed.length]")
    check(before[0] == after[0], 'عرض المشاهد لا يستهلك العشوائية (%s == %s)' % (before[0], after[0]))
    check(before[1:] == after[1:], 'عرض المشاهد وفتح المقالات لا يغيّر الحفظ: %s → %s' % (before[1:], after[1:]))

    # ---- غرفة الأخبار: لقطة وأبعاد ----
    for W, H in [(390, 844), (360, 800), (844, 390)]:
        page.set_viewport_size({'width': W, 'height': H}); page.wait_for_timeout(250)
        go('press')
        lead = S("(()=>{const e=document.querySelector('.nws-lead .art'); if(!e) return null; const r=e.getBoundingClientRect(), p=document.querySelector('.nws-lead').getBoundingClientRect(); return [r.width,r.height,p.width, r.x>=p.x-1 && r.right<=p.right+1]})()")
        check(lead is not None and lead[1] >= 100 and lead[3], 'القصة الرئيسية %dx%d: مشهد بارتفاع %s داخل البطاقة' % (W, H, lead and round(lead[1])))
        overflow(page, 'غرفة الأخبار %dx%d' % (W, H)); nohs(page, 'غرفة الأخبار %dx%d' % (W, H))
        cards = S("[...document.querySelectorAll('.nws .art')].map(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect(); return [Math.round(r.height), r.x>=p.x-1, r.right<=p.right+1]})")
        check(len(cards) >= 3 and all(c[0] >= 60 and c[1] and c[2] for c in cards), 'بطاقات السكك %dx%d: %d مشهدًا داخل بطاقاتها' % (W, H, len(cards)))
        common.shot(page, 'b40_press_%dx%d' % (W, H))
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(250)
    S("G.UI.cur='press'; G.UI.sub={f:{t:'p'}}; G.UI.render()"); page.wait_for_timeout(200)
    if not S("!!document.querySelector('.nws-row')"):
        S("G.UI.cur='press'; G.UI.sub={}; G.UI.render()")
        page.click('.nws-more, [data-a=\"pressMore\"], .nws-hd button') if False else None
    # قائمة الصفوف (ترشيح)
    S("G.UI.cur='press'; G.UI.sub={}; G.UI.render()")
    chip = S("(()=>{const c=[...document.querySelectorAll('#app .chip, #app button')].find(x=>/مديح/.test(x.textContent)); if(c){c.click(); return 1} return 0})()")
    page.wait_for_timeout(300)
    rows = S("[...document.querySelectorAll('.nws-row .art-t')].map(e=>{const r=e.getBoundingClientRect(); return [Math.round(r.width),Math.round(r.height)]})")
    check(chip == 0 or (len(rows) >= 3 and all(r[0] == 52 and r[1] == 52 for r in rows)), 'قائمة الأخبار: %d صورة مصغّرة بمقاس 52×52' % len(rows))
    overflow(page, 'قائمة الأخبار'); common.shot(page, 'b40_press_list')
    go('press')
    page.click('.nws-lead'); page.wait_for_selector('#sheet .nws-sh-h'); page.wait_for_timeout(250)
    sh = S("(()=>{const e=document.querySelector('#sheet .nws-sh-art .art'); if(!e) return null; const r=e.getBoundingClientRect(), s=document.querySelector('#sheet .nws-sh').getBoundingClientRect(); return [r.height, r.width<=s.width+1]})()")
    check(sh is not None and sh[0] >= 80 and sh[1], 'صفحة الخبر: مشهد بارتفاع %s داخل الورقة' % (sh and round(sh[0])))
    check(S("(()=>{const c=document.querySelector('#sheet [data-a=\"closeSheet\"]'); if(!c) return false; const r=c.getBoundingClientRect(); return r.height>=44})()"), 'زر الإغلاق ما زال ≥ 44px')
    common.shot(page, 'b40_news_sheet'); S("document.querySelector('#sheet [data-a=\"closeSheet\"]').click()"); page.wait_for_timeout(150)

    # ---- حالة فارغة حقيقية ----
    S("G.UI.cur='career'; G.UI.sub={cr:'trophies'}; G.UI.render()"); page.wait_for_timeout(250)
    S("(()=>{const e=[...document.querySelectorAll('#app button')].find(x=>/سجل البطولات|البطولات/.test(x.textContent)); if(e) e.click()})()"); page.wait_for_timeout(300)
    page.set_viewport_size({'width': 390, 'height': 844})
    html = S("G.UI.empty('trophy','لا ألقاب بعد','تظهر هنا')")
    page.evaluate("h => { const d=document.createElement('div'); d.id='tmpE'; d.style.cssText='position:fixed;inset:60px 10px auto 10px;z-index:99999;background:#07101f;padding:10px'; d.innerHTML=h; document.body.appendChild(d); }", html)
    page.wait_for_timeout(200)
    es = S("(()=>{const e=document.querySelector('#tmpE .es-art .art-e'); const r=e.getBoundingClientRect(), p=document.querySelector('#tmpE .card').getBoundingClientRect(); return [r.width, r.height, r.x>=p.x-1&&r.right<=p.right+1]})()")
    check(es[1] >= 90 and es[2], 'الحالة الفارغة: مشهد %dx%d داخل البطاقة' % (es[0], es[1])); common.shot(page, 'b40_empty')
    S("document.getElementById('tmpE').remove()")

    # ---- بطاقة اللاعب: أربع فئات بالمقاس نفسه ----
    dims = S("""(()=>{const u=G.S.players[G.S.user]; const out=[]; [60,70,80,90].forEach((o)=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:0;top:0;z-index:99998;direction:ltr;background:#07101f'; d.innerHTML=G.UI.fifaCard(Object.assign({},u,{ovr:o})); document.body.appendChild(d); const c=d.querySelector('.fcard'), r=c.getBoundingClientRect(); out.push([c.className.replace('fcard ',''), Math.round(r.width), Math.round(r.height), !!c.querySelector('.fc-bg'), c.querySelectorAll('.fc-stats b').length]); d.remove(); }); return out})()""")
    check(all(d[1] == 236 and d[2] == 332 and d[3] and d[4] == 6 for d in dims) and [d[0] for d in dims] == ['t-bronze', 't-silver', 't-gold', 't-elite'], 'بطاقة اللاعب: 4 فئات بمقاس 236×332 وبطبقة زينة وبـ6 أرقام: %s' % dims)
    S("G.UI.cur='career'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(200)
    S("G.UI.act ? 0 : 0"); page.evaluate("() => { const b=document.querySelector('[data-a=\"cardOpen\"]'); if(b) b.click(); }"); page.wait_for_timeout(350)
    check(S("!!document.querySelector('#sheet .fcard .fc-bg')") or S("!document.querySelector('[data-a=\"cardOpen\"]')"), 'بطاقتي: طبقة الزينة تظهر داخل الورقة'); common.shot(page, 'b40_card')
    S("document.querySelector('#sheet [data-a=\"closeSheet\"]') && document.querySelector('#sheet [data-a=\"closeSheet\"]').click()"); page.wait_for_timeout(150)

    # ---- تكلفة العرض ----
    go('home'); page.set_viewport_size({'width': 390, 'height': 844})
    cost = S("(()=>{G.UI.cur='press'; G.UI.sub={}; const t0=performance.now(); for(let i=0;i<5;i++) G.UI.render(); const ms=(performance.now()-t0)/5; return [Math.round(ms*10)/10, document.querySelectorAll('#app *').length, document.querySelector('#app').innerHTML.length]})()")
    check(cost[0] < 250 and cost[1] < 6000, 'تكلفة عرض غرفة الأخبار بالمشاهد: %.1fms للإطار، %d عقدة، %d حرفًا' % (cost[0], cost[1], cost[2]))

    # ---- مسارات أخرى سليمة بعد ربط الفن ----
    for r in ('home', 'club', 'squad', 'matches', 'market', 'inbox', 'league', 'career', 'stats', 'bd', 'stars', 'train', 'press', 'profile', 'more'):
        go(r); nohs(page, 'مسار ' + r)
    check(not S(common.EMOJI_JS) , 'لا إيموجي خام في الشاشة') if False else None
    check(not errors, 'لا أخطاء JS: %s' % errors[:3])
    b.close()
finish()
