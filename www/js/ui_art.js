/* ui_art.js — Build 40 «الفن»: مشاهد مسطّحة (flat vector) أصلية لكل نوع خبر وللحالات الفارغة ولخلفية البطاقة والبداية.
   كل الرسوم أصلية وعامة (أشكال هندسية: كرة، شباك، قميص، درع، كؤوس من ui_trophy_art) — لا نسخ لأعمال أو شعارات أو لاعبين حقيقيين.
   طبقة عرض فقط: لا تقرأ ولا تكتب حالة اللعبة، ولا تستهلك U.rnd (التنويع بين الأخبار بتجزئة من رقم الخبر فقط).
   UI.art.scene(kind, tone, seed, size) ← <span class="art"> جاهز · UI.art.empty(ic) ← مشهد حالة فارغة أو '' · UI.art.cardBg(tier) ← طبقة البطاقة · UI.art.hero() ← خلفية البداية */
(function (G) {
  'use strict';
  const UI = G.UI;
  const r1 = (n) => Math.round(n * 10) / 10;
  const hs = (s, i) => { let x = ((s | 0) * 2654435761 + (i | 0) * 40503) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };

  // ---------- أشكال أساسية ----------
  const star = (x, y, r, cls) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r; p.push(r1(x + Math.cos(a) * rr) + ' ' + r1(y + Math.sin(a) * rr)); } return '<path class="' + cls + '" d="M' + p.join('L') + 'Z"/>'; };
  const ball = (x, y, r, cls) => {
    const pts = [], sp = []; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; pts.push(r1(x + Math.cos(a) * r * 0.42) + ' ' + r1(y + Math.sin(a) * r * 0.42)); sp.push('M' + r1(x + Math.cos(a) * r * 0.42) + ' ' + r1(y + Math.sin(a) * r * 0.42) + 'L' + r1(x + Math.cos(a) * r * 0.92) + ' ' + r1(y + Math.sin(a) * r * 0.92)); }
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" class="' + (cls || 'l') + '"/><path class="k" d="M' + pts.join('L') + 'Z"/><path class="sk" stroke-width="' + r1(r * 0.1) + '" d="' + sp.join('') + '"/>';
  };
  const net = (x, y, w, h, step) => { let d = ''; step = step || 8; for (let i = step; i < w; i += step) d += 'M' + (x + i) + ' ' + y + 'V' + (y + h); for (let j = step; j < h; j += step) d += 'M' + x + ' ' + (y + j) + 'H' + (x + w); return '<path class="net" d="' + d + '"/>'; };
  const goal = (x, y, w, h) => net(x, y, w, h) + '<path class="sl" stroke-width="3" stroke-linejoin="round" d="M' + x + ' ' + (y + h) + 'V' + y + 'H' + (x + w) + 'V' + (y + h) + '"/>';
  const shield = (x, y, s, cls) => '<path class="' + cls + '" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0-22L18-16V4C18 16 9 22 0 26C-9 22-18 16-18 4V-16Z"/>';
  const jersey = (x, y, s, cls, num) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path class="' + cls + '" d="M-16-20L-8-24Q0-17 8-24L16-20L27-8L19 1L14-5V24H-14V-5L-19 1L-27-8Z"/><path class="kk" d="M-8-24Q0-17 8-24L6-27Q0-21-6-27Z"/>' + (num != null ? '<text class="k2" y="12" text-anchor="middle" font-size="22">' + num + '</text>' : '') + '</g>';
  const person = (x, y, s, cls, flip) => '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -s : s) + ' ' + s + ')"><circle cy="-17" r="6" class="' + cls + '"/><path class="' + cls + '" d="M-7-9H7L9 9H-9Z"/><path class="' + cls + 's" stroke-width="4" stroke-linecap="round" d="M-5 9L-8 26M5 9L9 24"/></g>';
  const cloud = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" class="cld"><circle cx="-18" cy="4" r="12"/><circle cx="2" cy="-6" r="17"/><circle cx="22" cy="4" r="12"/><rect x="-30" y="4" width="64" height="12" rx="6"/></g>';
  const hourglass = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path class="g" d="M-12-22H12V-18C12-8 3-3 0 0C3 3 12 8 12 18V22H-12V18C-12 8-3 3 0 0C-3-3-12-8-12-18Z" opacity=".95"/><path class="k" d="M-7-17H7C6-10 2-6 0-4C-2-6-6-10-7-17Z" opacity=".5"/><path class="l" d="M-8 17C-6 10-2 7 0 6C2 7 6 10 8 17Z"/><rect class="l" x="-15" y="-25" width="30" height="4" rx="2"/><rect class="l" x="-15" y="21" width="30" height="4" rx="2"/></g>';
  const flame = (x, y, s, cls) => '<path class="' + cls + '" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0-30C4-20 14-14 14 0C14 10 8 17 0 17C-8 17-14 10-14 0C-14-8-9-10-7-16C-4-12-2-12 0-30Z"/>';
  const trophy = (name, x, y, w) => '<svg x="' + (x - w / 2) + '" y="' + (y - w * 0.55) + '" width="' + w + '" height="' + r1(w * 1.09) + '" viewBox="0 0 64 70"><use href="#tr-' + name + '"/></svg>';
  const bolt = (x, y, s, cls) => '<path class="' + cls + '" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M4-26L-12 2H-2L-6 26L14-6H3Z"/>';
  const rays = (x, y, r0, r1_, n, cls, op) => { let d = ''; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n; d += 'M' + r1(x + Math.cos(a) * r0) + ' ' + r1(y + Math.sin(a) * r0) + 'L' + r1(x + Math.cos(a) * r1_) + ' ' + r1(y + Math.sin(a) * r1_); } return '<path class="' + cls + '" stroke-width="3" stroke-linecap="round" opacity="' + (op || 0.35) + '" d="' + d + '"/>'; };

  // ---------- الزخارف (مركزها 0،0 وحجمها ≈ 130×80) ----------
  const M = {
    goalBall: (s) => goal(-46, -34, 92, 62) + ball(s % 2 ? -10 : 12, 6, 12) + '<path class="sa" stroke-width="3" stroke-linecap="round" opacity=".7" d="M' + (s % 2 ? -34 : 36) + ' 22L' + (s % 2 ? -22 : 25) + ' 14"/>',
    brace: (s) => goal(-50, -22, 100, 60) + ball(-16, 16, 11) + ball(18, 8, 11) + '<text class="g" y="-28" text-anchor="middle" font-size="24">2</text>',
    hat: (s) => goal(-54, -18, 108, 56) + ball(-30, 22, 11) + ball(0, 14, 11) + ball(30, 22, 11) + '<text class="g" y="-24" text-anchor="middle" font-size="28">3</text>',
    assist: (s) => person(-48, 4, 1.2, 'l') + person(48, 4, 1.2, 'a', true) + '<path class="sg" stroke-width="3" stroke-dasharray="5 6" stroke-linecap="round" d="M-34-18Q0-56 36-18"/>' + ball(0, -40, 9) + '<path class="g" d="M36-18L28-24L26-14Z"/>',
    spot: (s) => '<path class="g" opacity=".16" d="M-8-54H8L38 34H-38Z"/><rect class="m" x="-30" y="26" width="60" height="10" rx="3"/><rect class="l" x="-22" y="16" width="44" height="12" rx="3"/>' + star(0, -8, 28, 'g') + star(-44, -26, 6, 'l') + star(46, -14, 5, 'l') + star(-38, 10, 4, 'g'),
    storm: (s) => cloud(0, -6, 1.3) + '<path class="sa" stroke-width="3" stroke-linecap="round" opacity=".8" d="M-26 16L-30 28M-10 18L-14 32M6 16L2 30M22 18L18 32"/>' + ball(0, 40, 10, 'm'),
    thunder: (s) => cloud(0, -8, 1.3) + bolt(4, 24, 1.05, 'g') + '<path class="sa" stroke-width="3" stroke-linecap="round" opacity=".7" d="M-30 16L-34 30M34 16L30 30"/>',
    dry: (s) => goal(-50, -34, 80, 56) + hourglass(52, -2, 1.2) + '<path class="sl" opacity=".5" stroke-width="2" stroke-linecap="round" d="M-60 34L-36 28L-24 36L-6 29L12 38L30 30"/>',
    flames: (s) => '<rect class="a" x="-54" y="14" width="26" height="14" rx="3" opacity=".9"/><rect class="a" x="-22" y="4" width="26" height="24" rx="3" opacity=".9"/><rect class="a" x="10" y="-8" width="26" height="36" rx="3" opacity=".9"/>' + flame(-41, 4, 0.8, 'g') + flame(-9, -8, 1, 'g') + flame(23, -10, 1.05, 'r') + flame(23, -6, 0.6, 'g'),
    medic: (s) => '<rect class="l" x="-30" y="-34" width="60" height="60" rx="14"/><path class="r" d="M-7-26H7V-12H21V2H7V16H-7V2H-21V-12H-7Z"/><rect class="g" x="-44" y="12" width="88" height="14" rx="7" transform="rotate(-24)" opacity=".95"/><circle class="k" cx="-9" cy="23" r="1.6" opacity=".4"/>',
    back: (s) => M.medic(s) + '<circle class="gr" cx="34" cy="-30" r="14"/><path class="sl" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M27-30L32-24L41-36"/>',
    giants: (s) => shield(-34, 4, 2.2, 'm') + '<path class="kk" transform="translate(-34 4) scale(2.2)" d="M0-14L9-11V3C9 9 5 12 0 15C-5 12-9 9-9 3V-11Z" opacity=".5"/>' + shield(38, -8, 1.1, 'g') + bolt(38, -8, 0.5, 'k') + bolt(4, 6, 0.9, 'a') + star(38, -40, 7, 'l'),
    fest: (s) => ball(0, 4, 26) + (() => { let o = ''; const C = ['g', 'a', 'r', 'l']; for (let i = 0; i < 16; i++) { const a = hs(s, i) * 6.28, d = 34 + hs(s, i + 20) * 22; o += '<rect class="' + C[i % 4] + '" x="' + r1(Math.cos(a) * d * 1.5) + '" y="' + r1(Math.sin(a) * d * 0.85) + '" width="7" height="4" rx="1" transform="rotate(' + Math.round(hs(s, i + 40) * 180) + ' ' + r1(Math.cos(a) * d * 1.5) + ' ' + r1(Math.sin(a) * d * 0.85) + ')"/>'; } return o; })(),
    podium: (s) => '<rect class="m" x="-54" y="-2" width="34" height="30" rx="3"/><rect class="g" x="-17" y="-18" width="34" height="46" rx="3"/><rect class="m" x="20" y="8" width="34" height="20" rx="3" opacity=".8"/><text class="k2" x="-37" y="20" text-anchor="middle" font-size="18">2</text><text class="k2" x="0" y="12" text-anchor="middle" font-size="22">1</text><text class="k2" x="37" y="24" text-anchor="middle" font-size="16">3</text>' + '<path class="g" d="M-12-24L-8-38L0-30L8-38L12-24Z"/><circle class="l" cx="0" cy="-42" r="3"/>',
    down: (s) => '<rect class="l" x="-52" y="-30" width="104" height="9" rx="3" opacity=".5"/><rect class="l" x="-52" y="-16" width="104" height="9" rx="3" opacity=".35"/><rect class="r" x="-52" y="12" width="104" height="9" rx="3" opacity=".85"/><rect class="r" x="-52" y="26" width="104" height="9" rx="3" opacity=".6"/><path class="r" d="M-14-6H14V10H26L0 34L-26 10H-14Z" opacity=".95"/>',
    ucl: (s) => ball(0, 2, 24) + (() => { let o = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; o += star(r1(Math.cos(a) * 46), r1(2 + Math.sin(a) * 40), 7, 'g'); } return o; })(),
    cup: (s, n) => rays(0, 0, 50, 84, 14, 'sg', 0.3) + trophy(n || 'ucl', 0, 2, 92),
    rumor: (s) => '<path class="l" d="M-52-34H20Q28-34 28-26V-8Q28 0 20 0H-6L-20 12L-18 0H-52Q-60 0-60-8V-26Q-60-34-52-34Z" opacity=".95"/><text class="k2" x="-16" y="-6" text-anchor="middle" font-size="44">؟</text><circle class="m" cx="40" cy="2" r="13"/><path class="m" d="M16 40Q18 16 40 16Q62 16 64 40Z"/>',
    swap: (s) => shield(-46, 0, 1.5, 'l') + shield(46, 0, 1.5, 'a') + '<path class="g" d="M-18-14H12V-22L30-8L12 6V-2H-18Z"/><path class="g" d="M18 14H-12V6L-30 20L-12 34V26H18Z" opacity=".85"/>',
    swapX: (s) => M.swap(s) + '<circle class="r" cx="0" cy="-36" r="9"/><text class="l" x="0" y="-31" text-anchor="middle" font-size="14">!</text>',
    deal: (s) => jersey(-40, 4, 1.5, 'l', 9) + jersey(40, 4, 1.5, 'a', 10) + '<circle class="gr" cx="0" cy="-2" r="15"/><path class="sl" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M-8-2L-2 5L9-8"/>',
    sprout: (s) => ball(0, 16, 22) + '<path class="sg" stroke-width="3.4" stroke-linecap="round" d="M0-6V-26"/><path class="gr" d="M0-22C-16-26-24-36-22-44C-8-44 0-36 0-22Z"/><path class="gr" d="M0-26C14-28 22-38 22-44C8-46 0-40 0-26Z" opacity=".8"/>' + star(40, -24, 6, 'g') + star(-42, -10, 4, 'l'),
    laurel: (s) => trophy('ac', 0, 2, 100),
    gem: (s) => rays(0, 0, 48, 84, 16, 'sg', 0.32) + trophy('bd', 0, 2, 88),
    globe: (s) => rays(0, 0, 50, 84, 14, 'sa', 0.3) + trophy('wc', 0, 2, 90),
    boot: (s) => rays(0, 0, 50, 84, 14, 'sg', 0.28) + trophy('scorer', 0, 2, 92),
    medal: (s) => rays(0, 0, 44, 80, 12, 'sg', 0.3) + trophy('player', 0, 2, 84) + star(-48, -24, 5, 'g') + star(50, -14, 6, 'l'),
    calendar: (s) => '<rect class="l" x="-34" y="-34" width="68" height="64" rx="8"/><rect class="r" x="-34" y="-34" width="68" height="16" rx="8"/><rect class="r" x="-34" y="-26" width="68" height="8"/><circle class="k" cx="-18" cy="-37" r="3.4"/><circle class="k" cx="18" cy="-37" r="3.4"/>' + (() => { let o = ''; for (let i = 0; i < 12; i++) o += '<rect class="' + (i === 6 ? 'a' : 'm') + '" x="' + (-26 + (i % 4) * 14) + '" y="' + (-10 + Math.floor(i / 4) * 14) + '" width="10" height="9" rx="2" opacity="' + (i === 6 ? 1 : 0.55) + '"/>'; return o; })() + ball(40, 24, 12),
    bench: (s) => '<rect class="m" x="-52" y="12" width="104" height="9" rx="3"/><rect class="m" x="-46" y="21" width="7" height="14"/><rect class="m" x="39" y="21" width="7" height="14"/>' + '<circle class="l" cx="-10" cy="-18" r="9"/><path class="a" d="M-24-6H4L6 12H-26Z"/><path class="ls" stroke-width="6" stroke-linecap="round" d="M-18 12V26M-2 12V26"/><circle class="g" cx="40" cy="-8" r="13" opacity=".95"/><path class="sk" stroke-width="3" stroke-linecap="round" d="M40-8V-16M40-8L46-4"/>',
    versus: (s) => shield(-44, 0, 1.7, 'l') + shield(44, 0, 1.7, 'a') + '<text class="g" x="0" y="9" text-anchor="middle" font-size="28">VS</text>',
    rival: (s) => person(-46, 2, 1.3, 'l') + person(46, 2, 1.3, 'a', true) + bolt(0, -2, 1.3, 'g') + '<path class="sl" opacity=".5" stroke-width="2.4" stroke-linecap="round" d="M-20-30L-6-24M20-30L6-24"/>',
    card: (s) => '<rect class="r" x="-22" y="-36" width="44" height="64" rx="6" transform="rotate(' + (s % 2 ? 10 : -10) + ')"/><circle class="l" cx="-44" cy="14" r="15"/><circle class="k" cx="-44" cy="14" r="5" opacity=".6"/><rect class="l" x="-44" y="-2" width="22" height="7" rx="3"/>',
    door: (s) => '<rect class="m" x="-26" y="-38" width="52" height="68" rx="4"/><rect class="k" x="-20" y="-32" width="40" height="62" rx="2" opacity=".55"/><circle class="g" cx="12" cy="0" r="3"/><path class="g" d="M32-8H50V-16L66 0L50 16V8H32Z" transform="translate(-8 0)"/>',
    debut: (s) => jersey(-20, 2, 1.9, 'a', 1) + ball(42, 20, 14) + star(44, -26, 8, 'g') + star(-58, -22, 5, 'l'),
    big: (s) => rays(0, 0, 30, 60, 14, 'sg', 0.28) + bolt(0, 2, 1.8, 'g') + star(-48, -22, 6, 'l') + star(48, 16, 6, 'l'),
    news: (s) => '<rect class="l" x="-40" y="-34" width="80" height="64" rx="6"/><rect class="a" x="-32" y="-26" width="64" height="14" rx="3"/><path class="sk" opacity=".45" stroke-width="3" stroke-linecap="round" d="M-32-2H32M-32 8H32M-32 18H6"/>' + ball(44, 22, 14),
    // حالات فارغة
    eNews: (s) => '<rect class="l" x="-38" y="-32" width="76" height="62" rx="6" opacity=".16"/><path class="sl" stroke-width="3" stroke-dasharray="5 6" opacity=".55" stroke-linecap="round" d="M-30-20H30M-30-6H30M-30 8H30M-30 22H6"/>' + ball(46, 22, 12, 'm'),
    eTrophy: (s) => rays(0, 0, 38, 60, 12, 'sl', 0.12) + '<g opacity=".3">' + trophy('liga', 0, 2, 84) + '</g><path class="sl" stroke-width="3" stroke-dasharray="4 6" opacity=".4" d="M-34 36H34"/>',
    eMail: (s) => '<rect class="l" x="-42" y="-24" width="84" height="54" rx="8" opacity=".16"/><path class="sl" stroke-width="3" stroke-linejoin="round" opacity=".55" d="M-42-20L0 10L42-20"/>',
    eCheck: (s) => '<circle class="gr" cx="0" cy="0" r="30" opacity=".22"/><path class="sl" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" d="M-14 2L-4 12L16-12"/>',
    eSun: (s) => '<circle class="g" cx="0" cy="-4" r="20"/>' + rays(0, -4, 28, 44, 12, 'sg', 0.5),
    eClip: (s) => '<rect class="l" x="-32" y="-34" width="64" height="68" rx="8" opacity=".16"/><rect class="m" x="-14" y="-40" width="28" height="12" rx="4"/><path class="sl" stroke-width="3" stroke-dasharray="4 6" opacity=".5" stroke-linecap="round" d="M-20-12H20M-20 2H20M-20 16H8"/>',
    eClub: (s) => shield(0, 0, 2.2, 'l').replace('class="l"', 'class="l" opacity=".16"') + '<path class="sl" stroke-width="3" stroke-dasharray="5 6" opacity=".45" transform="translate(0 0) scale(2.2)" d="M0-22L18-16V4C18 16 9 22 0 26C-9 22-18 16-18 4V-16Z"/>'
  };

  // نوع الخبر ← (زخرفة، معامل). الأنواع غير المذكورة ترجع إلى «news».
  const MAP = {
    hat: ['hat'], uHat: ['hat'], brace: ['brace'], brk: ['goalBall'], uFirst: ['goalBall'], scorer: ['boot'], assist: ['assist'],
    star: ['spot'], uPraise: ['spot'], uMotm: ['spot'], stinker: ['storm'], uCrit: ['storm'], crisis: ['thunder'], cslump: ['storm'],
    drought: ['dry'], uDry: ['dry'], streak: ['flames'], uRun: ['flames'], cwin: ['flames'],
    injury: ['medic'], uInj: ['medic'], back: ['back'], uBack: ['back'], upset: ['giants'], fest: ['fest'], leader: ['podium'], race: ['podium'], rel: ['down'],
    ucl: ['ucl'], uclwin: ['cup', 'ucl'], tourwin: ['cup', 'wc'], tourup: ['globe'], uTitle: ['cup', 'liga'], bdm: ['gem'], bdc: ['gem'], uMile: ['medal'],
    rumor: ['rumor'], rumor2: ['swap'], rumorX: ['swapX'], trf: ['swap'], trfR: ['deal'], uMove: ['swap'], uDeal: ['deal'], uRel: ['deal'], uReq: ['door'],
    young: ['sprout'], veteran: ['laurel'], uSeason: ['calendar'], uBench: ['bench'], uPre: ['versus'], uRival: ['rival'], uBig: ['big'], uRed: ['card'], uDebut: ['debut'],
    // Build 41: فصول القصص الكبرى
    rise0: ['sprout'], rise1: ['sprout'], rise2: ['swap'], rise3: ['storm'], rise4: ['gem'], duel0: ['gem'], duel1: ['rival'], duelE: ['rival'], riv0: ['versus'], riv1: ['versus'], rivE: ['versus'],
    dyn0: ['cup'], dyn1: ['cup', 'liga'], dynE: ['down'], fall0: ['thunder'], fall1: ['thunder'], fall2: ['down'], fall3: ['back'], vet0: ['laurel'], vet1: ['laurel'], vet2: ['calendar'], vetE: ['laurel'],
    me0: ['debut'], me1: ['calendar'], me2: ['swap'], me2i: ['medic'], me3: ['spot'], me4: ['cup'], me5: ['laurel'], meS: ['calendar']
  };
  const EMPTY = { news: 'eNews', mail: 'eMail', trophy: 'eTrophy', trophy2: 'eTrophy', ball: 'eNews', check2: 'eCheck', sun: 'eSun', clipboard: 'eClip', club: 'eClub', book: 'eClip' };

  // ---------- الخلفية المشتركة ----------
  const backdrop = (s, size) => {
    let o = '';
    for (let i = 0; i < 9; i++) o += '<circle class="l" cx="' + Math.round(hs(s, i) * 320) + '" cy="' + Math.round(hs(s, i + 9) * 46) + '" r="' + (hs(s, i + 18) > 0.7 ? 1.6 : 1) + '" opacity=".55"/>';
    const two = hs(s, 70) > 0.4;
    const tower = (x) => '<rect class="k" x="' + (x - 2) + '" y="34" width="4" height="52" opacity=".8"/><rect class="l" x="' + (x - 11) + '" y="24" width="22" height="11" rx="2" opacity=".95"/><path class="g" opacity=".09" d="M' + (x - 10) + ' 35L' + (x - 70) + ' 88H' + (x + 70) + 'L' + (x + 10) + ' 35Z"/>';
    o += tower(34) + (two ? tower(286) : '');
    o += '<path class="k" opacity=".6" d="M0 84L44 74L120 70H200L276 74L320 84V120H0Z"/><path class="k" opacity=".35" d="M0 90L60 82H260L320 90V120H0Z"/>';
    let crowd = ''; for (let i = 0; i < 26; i++) crowd += '<circle class="' + (hs(s, i + 100) > 0.5 ? 'a' : 'g') + '" cx="' + (14 + i * 11.6 + hs(s, i + 130) * 4) + '" cy="' + (80 + hs(s, i + 160) * 6) + '" r="1.5" opacity=".5"/>';
    o += crowd + '<rect class="p" x="0" y="100" width="320" height="20"/><path class="l" opacity=".07" d="M0 100H320V104H0ZM0 110H320V114H0Z"/>';
    return o;
  };

  const TONES = { p: 'p', c: 'c', n: 'n' };
  const sceneBody = (kind, s) => { const m = MAP[kind] || ['news']; return M[m[0]](s, m[1]); };

  UI.art = {
    kinds: Object.keys(MAP), motifs: Object.keys(M), emptyKeys: Object.keys(EMPTY),
    // size: 'l' (قصة رئيسية) | 's' (بطاقة) | 't' (مصغّرة) | 'h' (صفحة الخبر)
    scene: (kind, tone, seed, size) => {
      const s = (seed | 0) % 997, t = TONES[tone] || 'n', dx = Math.round((hs(s, 99) - 0.5) * 16);
      return '<span class="art art-' + t + ' art-' + (size || 's') + '" aria-hidden="true"><svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" focusable="false">' + backdrop(s, size) + '<g transform="translate(' + (160 + dx) + ' 52) scale(1.06)">' + sceneBody(kind, s) + '</g></svg></span>';
    },
    empty: (ic) => {
      const m = EMPTY[ic]; if (!m) return '';
      return '<span class="art art-n art-e" aria-hidden="true"><svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" focusable="false">' + backdrop(7, 'e') + '<g transform="translate(160 52) scale(1.06)">' + M[m](7) + '</g></svg></span>';
    },
    hero: () => '<span class="art art-n art-hero" aria-hidden="true"><svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" focusable="false">' + backdrop(11, 'h') + '</svg></span>',
    // طبقة بطاقة اللاعب حسب الفئة (زينة فوق خلفية الفئة)
    cardBg: (tier) => {
      let o = '';
      if (tier === 'elite') { for (let i = 0; i < 7; i++) o += star(Math.round(30 + hs(3, i) * 180), Math.round(20 + hs(3, i + 9) * 150), 3 + hs(3, i + 20) * 4, 'cw'); o += '<path class="cw" opacity=".1" d="M118 150L30 40L118 70L206 40Z"/>'; }
      else if (tier === 'gold') { o += '<circle cx="118" cy="80" r="86" class="cw" opacity=".16"/><circle cx="118" cy="80" r="56" class="cw" opacity=".16"/>' + rays(118, 80, 86, 150, 18, 'cwl', 0.2); }
      else if (tier === 'silver') { for (let i = 0; i < 9; i++) o += '<path class="cwl" opacity=".24" stroke-width="10" d="M' + (-20 + i * 36) + ' 190L' + (60 + i * 36) + ' 0"/>'; }
      else { o += '<path class="cwl" opacity=".16" stroke-width="3" d="M-10 70Q60 20 118 74T250 64M-10 100Q60 50 118 104T250 94M-10 130Q60 80 118 134T250 124"/>'; }
      return '<svg class="fc-bg" viewBox="0 0 236 332" aria-hidden="true" focusable="false">' + o + '</svg>';
    }
  };
})(window.G = window.G || {});
