/* sw.js — Service Worker بسيط: يخزّن ملفات اللعبة للعمل بدون إنترنت (PWA) */
const VER = 'fcc-v43'; // ارفع الرقم عند إضافة/تغيير ملفات ليُحدَّث المخزَّن لدى المستخدمين
const FILES = [
  './', 'index.html', 'manifest.json', 'css/style.css', 'css/premium.css', 'css/landscape.css', 'css/polish.css', 'css/art.css', 'css/arcs.css', 'css/story.css', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'css/fonts/barlow-700.woff',
  'css/fonts/barlow-800.woff', 'css/fonts/barlow-800i.woff', 'css/fonts/kufi.woff', 'css/fonts/plex-400.woff', 'css/fonts/plex-500.woff',
  'css/fonts/plex-700.woff', 'js/util.js', 'js/data.js', 'js/data_world.js', 'js/data_nations.js', 'js/data_players.js', 'js/save.js', 'js/players.js', 'js/league.js', 'js/world.js', 'js/cups.js', 'js/trophies.js', 'js/lineup.js', 'js/coach.js', 'js/match.js',
  'js/live.js', 'js/stadium_core.js', 'js/moments.js', 'js/ucl.js', 'js/intl.js', 'js/bd.js', 'js/world_rank.js', 'js/traits.js', 'js/director.js', 'js/injury.js', 'js/money.js', 'js/press_gen.js', 'js/press_bank.js', 'js/press_bank_u.js', 'js/press_bank_a.js', 'js/press.js', 'js/press_arc.js', 'js/story_data.js', 'js/story.js', 'js/stamina.js', 'js/diag.js', 'js/training.js', 'js/growth.js', 'js/locker.js', 'icons/logo.webp', 'icons/bg-stadium.svg', 'js/transfers.js', 'js/agent.js', 'js/media_q.js', 'js/media.js', 'js/season.js', 'js/sim.js', 'js/ui_core.js',
  'js/ui_icons.js', 'js/ui_avatar.js', 'js/audio.js', 'js/ui_fx.js', 'js/ui_charts.js', 'js/ui_card.js', 'js/ui_kit.js', 'js/ui_clubmgmt.js', 'js/ui_feel.js', 'js/ui_scenes.js', 'js/ui_media.js', 'js/ui_guide.js', 'js/ui_start.js',
  'js/ui_home.js', 'js/ui_league.js', 'js/ui_intl.js', 'js/ui_bd.js', 'js/ui_worldrank.js', 'js/ui_traits.js', 'js/ui_director.js', 'js/ui_news.js', 'js/ui_arcs.js', 'js/ui_story.js', 'js/ui_art.js', 'js/ui_money.js', 'js/ui_stadium.js', 'js/ui_match.js', 'js/ui_train.js', 'js/ui_market.js', 'js/ui_agent.js', 'js/ui_career.js', 'js/ui_nav.js', 'js/ui_profile.js', 'js/ui_center.js', 'js/ui_trophy_art.js', 'js/ui_cups.js', 'js/ui_sim.js', 'js/main.js'
];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(VER).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VER).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// الشبكة أولًا مع الرجوع للذاكرة المؤقتة (حتى تصل التحديثات عند توفر الإنترنت).
// v4: لا نخزّن إلا الاستجابات الناجحة من نفس الأصل (لا نُسمّم الذاكرة بصفحة 404)، ونتجاهل نص الاستعلام عند الرجوع
// للذاكرة، وأي تنقّل بلا إنترنت يعود لـindex.html المخزَّنة.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then((r) => {
      if (r && r.ok && r.type === 'basic') { const cp = r.clone(); caches.open(VER).then((c) => c.put(req, cp)).catch(() => {}); }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((m) => m || (req.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});
