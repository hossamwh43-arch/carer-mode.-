"""Build 38 «الأيقونات والأزرار» — طبقة عرض فقط (css/polish.css + تعديلات صغيرة في ui_icons/ui_nav/ui_train/util):
رقم إصدار واحد، كل الأيقونات داخل صندوقها، المصافحة مرسومة، ألوان فئات «المزيد» بتباين كافٍ، أيقونات التدريب، نقاط الفورمة بأشكال،
الزر الثانوي/المعطّل/حالة الضغط، ومساحة اللمس الفعلية ≥ 44px لكل أنواع التحكم. (Chromium فقط — ليس جهاز أندرويد حقيقيًا.)
الاستخدام: python3 tests/e2e/b38_polish.py"""
import re
from common import *

ROUTES = ['home', 'profile', 'squad', 'matches', 'league', 'club', 'facilities', 'market', 'inbox', 'career', 'stats', 'trophies', 'bd',
          'worldrank', 'stars', 'mgrs', 'train', 'press', 'money', 'ucl', 'more', 'settings', 'story']
# Build 42: يُمرَّر كل عنصر من #app إلى منتصف الشاشة قبل القياس، لأن شريط التنقل الثابت يحجب عند تمرير 0 الجزء السفلي من آخر صف بلاطات (قياس مشروع للمس الفعلي لا لموضع التمرير الأول)
HIT_JS = r"""(()=>{ const out=[]; const els=[...document.querySelectorAll('#app [data-a],#app button,.bottomnav button,.topbar button')]; const seen=new Set();
 els.forEach(e=>{ if(e.closest('#app')&&!e.closest('.bottomnav,.topbar')&&getComputedStyle(e).position!=='fixed') e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); if(r.width<2||r.height<2) return; if(getComputedStyle(e).visibility==='hidden') return;
   const cx=r.left+r.width/2, cy=r.top+r.height/2; if(cy<60||cy>innerHeight-70||cx<0||cx>innerWidth) return;
   const hit=(x,y)=>{const t=document.elementFromPoint(x,y); return t&&(t===e||e.contains(t))}; if(!hit(cx,cy)) return;
   let up=0,dn=0; while(up<30&&hit(cx,cy-up-1)) up++; while(dn<30&&hit(cx,cy+dn+1)) dn++;
   const key=(e.className||e.tagName)+'|'+Math.round(r.height); if(seen.has(key)) return; seen.add(key); out.push({c:String(e.className||e.tagName).slice(0,30), hit:up+dn+1}); }); return out;})()"""
LUM_JS = """(()=>{ const lum=(c)=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
 const parse=(s)=>{const m=s.match(/[\\d.]+/g).map(Number);return {r:m[0],g:m[1],b:m[2],a:m.length>3?m[3]:1}};
 const out=[]; document.querySelectorAll('#app .tile').forEach(t=>{ const ic=t.querySelector('.tl-ic'); if(!ic) return; const cs=getComputedStyle(ic); const fg=parse(cs.color); const bgc=parse(cs.backgroundColor); const tb=parse(getComputedStyle(t).backgroundColor);
   const bg=[0,1,2].map(i=>[bgc.r,bgc.g,bgc.b][i]*bgc.a+[tb.r,tb.g,tb.b][i]*(1-bgc.a)); const l1=lum([fg.r,fg.g,fg.b]), l2=lum(bg); const cr=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
   out.push({tone:t.getAttribute('data-tone'), color:cs.color, cr:Math.round(cr*10)/10}); }); return out;})()"""

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ar')
    page = ctx.new_page(); page.set_default_timeout(30000); attach_errors(page)
    new_game(page); play_weeks(page, 10)

    # 1) رقم إصدار واحد
    check(float(ev(page, 'G.VERSION')) >= 4.10 and ev(page, 'G.BUILD').startswith('Build '), 'مصدر واحد للإصدار: %s / %s' % (ev(page, 'G.VERSION'), ev(page, 'G.BUILD')))
    ev(page, "G.UI.cur='more'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(200)
    foot = ev(page, "document.querySelector('.more-foot').innerText")
    check(ev(page, 'G.VERSION') in foot and ev(page, 'G.BUILD') in foot and '3.4' not in foot, 'تذييل «المزيد» يعرض الإصدار الحالي: %s' % foot.replace('\n', ' ')[-48:])
    check(ev(page, 'G.BUILD') in ev(page, 'G.Diag.text()') and 'Build 25' not in ev(page, 'G.Diag.text()'), 'تقرير التشخيص يذكر الإصدار الحالي لا Build 25')

    # 2) الأيقونات: كلها ضمن صندوقها 24×24 وغير فارغة، والمصافحة مرسومة
    r = ev(page, """(()=>{const names=G.UI.icons; const bad=[]; const ns='http://www.w3.org/2000/svg'; const host=document.createElementNS(ns,'svg'); host.setAttribute('width','0'); host.setAttribute('height','0'); host.style.cssText='position:absolute'; document.body.appendChild(host);
      names.forEach(n=>{const sym=document.getElementById('i-'+n); if(!sym){bad.push(n+':مفقود');return} const g=document.createElementNS(ns,'g'); g.innerHTML=sym.innerHTML; host.appendChild(g); const bb=g.getBBox(); host.removeChild(g);
        if(!(bb.width>3&&bb.height>3)) bad.push(n+':فارغ'); else if(bb.x<-0.6||bb.y<-0.6||bb.x+bb.width>24.6||bb.y+bb.height>24.6) bad.push(n+':خارج الصندوق '+[bb.x,bb.y,bb.width,bb.height].map(v=>Math.round(v*10)/10)); });
      host.remove(); return {n:names.length,bad}})()""")
    check(r['n'] >= 100 and not r['bad'], 'كل أيقونات الرموز (%d) غير فارغة وضمن 24×24 %s' % (r['n'], r['bad'][:4]))
    hs = ev(page, "document.getElementById('i-handshake').children.length")
    check(hs >= 6, 'أيقونة المصافحة بعدة مسارات (%d) لا شريطًا واحدًا' % hs)
    check(ev(page, "G.UI.ico('handshake','').indexOf('i-handshake')>=0") and ev(page, "(()=>{const s=document.createElement('span'); s.textContent='🤝'; document.body.appendChild(s); G.UI.iconize(s); const ok=s.innerHTML.indexOf('i-handshake')>=0; s.remove(); return ok})()"), 'الإيموجي 🤝 يتحوّل إلى أيقونة المصافحة')

    # 3) ألوان فئات «المزيد»
    tiles = ev(page, LUM_JS)
    tones = set(t['tone'] for t in tiles if t['tone']); cols = set(t['color'] for t in tiles)
    check(len(tiles) >= 12 and len(tones) >= 4 and len(cols) >= 4, 'بلاطات «المزيد»: %d بلاطة، %d فئة لونية، %d لونًا مختلفًا' % (len(tiles), len(tones), len(cols)))
    worst = min(t['cr'] for t in tiles)
    check(worst >= 3.0, 'تباين الأيقونة مع خلفية البلاطة ≥ 3:1 (الأسوأ %.1f)' % worst)
    check(ev(page, "document.querySelectorAll('.tile[data-tone=\"gold\"]').length") >= 3, 'فئة الإنجازات (ذهبي) فيها ≥ 3 بلاطات')

    # 4) أيقونات تركيز التدريب + الوظيفة سليمة
    ev(page, "G.UI.cur='train'; G.UI.sub={tr:'train'}; G.UI.render()"); page.wait_for_timeout(250)
    nc = ev(page, "document.querySelectorAll('.foc .chip').length"); ni = ev(page, "document.querySelectorAll('.foc .chip .ic').length")
    check(nc >= 7 and ni == nc, 'كل أزرار تركيز التدريب بأيقونة (%d/%d)' % (ni, nc))
    first_other = ev(page, "(()=>{const c=[...document.querySelectorAll('.foc .chip')].find(x=>!x.classList.contains('on')); return c?c.getAttribute('data-v'):null})()")
    page.click('.foc .chip:not(.on)'); page.wait_for_timeout(250)
    check(ev(page, 'G.S.training.focus') == first_other, 'النقر على تركيز تدريبي يغيّره فعلًا (%s)' % first_other)
    check(ev(page, "(()=>{const o=document.querySelector('.foc .chip.on'); return o && o.getAttribute('data-v')})()") == first_other, 'الشريحة المختارة تُعلَّم «on» بعد إعادة الرسم')
    nohs(page, 'التدريب'); overflow(page, 'التدريب')

    # 5) نقاط الفورمة بأشكال
    ev(page, "G.UI.cur='league'; G.UI.sub={}; G.UI.render()"); page.wait_for_timeout(250)
    sh = ev(page, """(()=>{const g=(c)=>{const e=document.querySelector('.f5 i.'+c); if(!e) return null; const r=e.getBoundingClientRect(), cs=getComputedStyle(e); return {w:Math.round(r.width),h:Math.round(r.height),bg:cs.backgroundColor,bw:cs.borderTopWidth,br:cs.borderTopLeftRadius}}; return {w:g('w'),d:g('d'),l:g('l')}})()""")
    if sh['w'] and sh['d'] and sh['l']:
        check(sh['w']['w'] == sh['w']['h'] and sh['d']['w'] > sh['d']['h'] + 4 and sh['l']['w'] == sh['l']['h'], 'فوز دائرة، تعادل شرطة، خسارة حلقة: %s' % sh)
        check(sh['l']['bg'] in ('rgba(0, 0, 0, 0)', 'transparent') and sh['l']['bw'] == '2px', 'الخسارة حلقة مفرغة بحدّ 2px')
    else:
        print('  (ملاحظة: لا نتائج مختلطة كافية في الفورمة هذا الأسبوع) ', sh)
        # نُنشئ العناصر الثلاثة اصطناعيًا للتحقق من CSS نفسه
        sh = ev(page, """(()=>{const h=document.createElement('div'); h.className='f5'; h.innerHTML='<i class="w"></i><i class="d"></i><i class="l"></i>'; document.getElementById('app').appendChild(h); const g=(c)=>{const e=h.querySelector('i.'+c); const r=e.getBoundingClientRect(), cs=getComputedStyle(e); return {w:Math.round(r.width),h:Math.round(r.height),bg:cs.backgroundColor,bw:cs.borderTopWidth}}; const o={w:g('w'),d:g('d'),l:g('l')}; h.remove(); return o})()""")
        check(sh['w']['w'] == sh['w']['h'] and sh['d']['w'] > sh['d']['h'] + 4 and sh['l']['w'] == sh['l']['h'] and sh['l']['bw'] == '2px', 'فوز دائرة، تعادل شرطة، خسارة حلقة (CSS مباشر): %s' % sh)
    nohs(page, 'الدوري'); overflow(page, 'الدوري')

    # 6) الأزرار: الثانوي، المعطّل، الضغط
    r = ev(page, """(()=>{const host=document.getElementById('app'); const mk=(cls,dis)=>{const b=document.createElement('button'); b.className='btn '+cls; b.textContent='x'; if(dis) b.disabled=true; host.appendChild(b); return b};
      const sec=mk(''), pri=mk('pri'), dis=mk('',true); const cs=(e)=>getComputedStyle(e); const o={secShadow:cs(sec).boxShadow, secBorder:cs(sec).borderTopColor, priBg:cs(pri).backgroundImage.slice(0,24), disOp:+cs(dis).opacity, disShadow:cs(dis).boxShadow, disPE:cs(dis).pointerEvents};
      [sec,pri,dis].forEach(e=>e.remove()); return o})()""")
    check('inset' in r['secShadow'] and r['secBorder'] == 'rgba(255, 255, 255, 0.17)', 'الزر الثانوي مرتفع (ظل داخلي وحدّ أوضح: %s)' % r['secBorder'])
    check('gradient' in r['priBg'], 'الزر الأساسي pri لم يتغيّر')
    check(r['disOp'] <= 0.5 and r['disShadow'] == 'none' and r['disPE'] == 'none', 'الزر المعطّل باهت بلا ظل ولا يستجيب (%s / %s)' % (r['disOp'], r['disPE']))
    ev(page, "G.UI.cur='train'; G.UI.sub={tr:'train'}; G.UI.render()"); page.wait_for_timeout(250)
    def pressed(q):
        ev(page, "document.documentElement.setAttribute('data-q','%s')" % q); page.wait_for_timeout(100)
        box = page.query_selector('.foc .chip:not(.on)').bounding_box()
        page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2); page.mouse.down(); page.wait_for_timeout(260)
        o = ev(page, "(()=>{const e=document.querySelector('.foc .chip:not(.on)'); const c=getComputedStyle(e); return {t:c.transform, f:c.filter, d:c.transitionDuration}})()")
        page.mouse.move(5, 5); page.mouse.up(); page.wait_for_timeout(120)
        return o
    hi = pressed('high'); lo = pressed('low'); ev(page, "document.documentElement.setAttribute('data-q','high')")
    check(hi['t'] not in ('none', '') and 'brightness' in hi['f'], 'الشريحة تتصغّر وتسطع عند الضغط (جودة عالية): %s' % hi['t'][:28])
    check(lo['t'] not in ('none', '') and lo['d'].startswith('0s'), 'الجودة المنخفضة: نفس الاستجابة الفورية بلا انتقال متحرّك (%s)' % lo['d'])

    # 7) خط الأيقونات الصغيرة
    sw = ev(page, "(()=>{const h=document.createElement('div'); h.className='tri'; h.innerHTML=G.UI.ico('bolt',''); document.getElementById('app').appendChild(h); const v=getComputedStyle(h.querySelector('.ic')).getPropertyValue('--ic-sw').trim(); h.remove(); return v})()")
    check(sw == '2.3', 'أيقونات السمات الصغيرة بخط أسمك (--ic-sw=%s)' % sw)

    # 8) مساحة اللمس الفعلية ≥ 44px (بقياس elementFromPoint) على 22 شاشة
    worst = []
    for rt in ROUTES:
        ev(page, "G.UI.cur='%s'; G.UI.sub={}; G.UI.render(); window.scrollTo(0,0)" % rt); page.wait_for_timeout(150)
        nohs(page, 'شاشة ' + rt); overflow(page, 'شاشة ' + rt)
        for d in ev(page, HIT_JS):
            if d['hit'] < 44: worst.append((rt, d))
    check(not worst, 'كل أنواع التحكم مساحة لمسها الفعلية ≥ 44px: %s' % worst[:3])
    # 9) الأفقي: «المزيد» والتدريب والدوري بلا تمرير أفقي بعد التغييرات
    page.set_viewport_size({'width': 844, 'height': 390}); page.wait_for_timeout(300)
    for rt in ['more', 'train', 'league', 'settings']:
        ev(page, "G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % rt); page.wait_for_timeout(200)
        nohs(page, 'أفقي ' + rt); overflow(page, 'أفقي ' + rt)
    page.set_viewport_size({'width': 360, 'height': 740}); page.wait_for_timeout(300)
    for rt in ['more', 'train', 'league', 'settings', 'matches']:
        ev(page, "G.UI.cur='%s'; G.UI.sub={}; G.UI.render()" % rt); page.wait_for_timeout(200)
        nohs(page, '360 ' + rt); overflow(page, '360 ' + rt)
    # 10) ملفات الحزمة
    sw_js = open(os.path.join(WEB, 'sw.js'), encoding='utf-8').read(); idx = open(os.path.join(WEB, 'index.html'), encoding='utf-8').read()
    check("'css/polish.css'" in sw_js and re.search(r"VER = 'fcc-v\d+'", sw_js) is not None, 'sw.js: رقم إصدار ويخزّن polish.css')
    check(idx.index('css/polish.css') > idx.index('css/landscape.css'), 'polish.css بعد landscape.css في index.html')
    check(not errors, 'لا أخطاء JS: %s' % errors[:3])
    b.close()
finish()
