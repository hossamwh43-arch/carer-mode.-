// يصدّر جداول البيانات (الثوابت فقط) من اللعبة الأصلية إلى JSON ليقرأها Godot. لا يعدّل الأصل.
const fs = require('fs'), path = require('path');
const { load } = require(require('fs').existsSync(__dirname+'/../../tests/engine/loader.js') ? '../../tests/engine/loader' : '../../football-career/tests/engine/loader');
const { G } = load();
const out = {}; let skipped = [];
for (const k of Object.keys(G)) {
  if (!/^[A-Z][A-Z0-9_]*$/.test(k)) continue;
  const v = G[k];
  if (typeof v === 'function') { skipped.push(k); continue; }
  try { out[k] = JSON.parse(JSON.stringify(v)); } catch (e) { skipped.push(k); }
}
fs.mkdirSync(path.join(__dirname, '..', 'data'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'data', 'game_data.json'), JSON.stringify(out));
const sz = fs.statSync(path.join(__dirname, '..', 'data', 'game_data.json')).size;
console.log('keys', Object.keys(out).length, 'bytes', sz, 'skipped', skipped.join(','));
console.log(Object.keys(out).map(k => k + ':' + (Array.isArray(out[k]) ? out[k].length : typeof out[k] === 'object' ? Object.keys(out[k]).length : typeof out[k])).join(' '));

// ثوابت المعايرة (تُقرأ من الأصل مباشرة كي لا نكتبها يدويًا فتنزلق)
const tun = { TRAITS_DEFS: G.Traits.DEFS, TRAITS_CAP: G.Traits.CAP, INJ: G.Injury.TUNE, MOM: G.Moments.TUNE, SYN_RATING: G.Growth.SYN_RATING };
fs.writeFileSync(path.join(__dirname, '..', 'data', 'tunables.json'), JSON.stringify(tun));
console.log('tunables ok');
