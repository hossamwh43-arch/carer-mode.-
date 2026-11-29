"""Build 37: خطوة «الاتجاه» في scripts/prepare_android.py — تتبع تدوير الجهاز (fullUser) وتضمن configChanges.
لا تحتاج متصفحًا ولا أندرويد: تشغّل السكربت على مانيفست تجريبي (قالب Capacitor، قفل عمودي قديم، بلا configChanges) وتفحص الناتج.
الاستخدام: python3 tests/e2e/b37_android_orient.py   (هذا لا يثبت سلوك الدوران على جهاز حقيقي — فقط أن المانيفست المولَّد صحيح)"""
import os, re, shutil, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPT = os.path.abspath(os.path.join(HERE, '..', '..', 'scripts', 'prepare_android.py'))
fails = []
def check(c, m):
    if not c: fails.append(m)
    print(('  ok   ' if c else '  FAIL ') + m)
TEMPLATES = {
    'قالب Capacitor (configChanges موجودة)': '<manifest xmlns:android="x"><application><activity android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode" android:name=".MainActivity" android:exported="true"></activity></application></manifest>',
    'قفل عمودي قديم': '<manifest xmlns:android="x"><application><activity android:screenOrientation="portrait" android:configChanges="orientation|screenSize" android:name=".MainActivity"></activity></application></manifest>',
    'بلا configChanges': '<manifest xmlns:android="x"><application><activity android:name=".MainActivity"></activity></application></manifest>',
}
for name, mf in TEMPLATES.items():
    print('—', name)
    d = tempfile.mkdtemp(prefix='orient_')
    try:
        os.makedirs(os.path.join(d, 'scripts')); os.makedirs(os.path.join(d, 'android', 'app', 'src', 'main'))
        shutil.copy(SCRIPT, os.path.join(d, 'scripts', 'prepare_android.py'))
        mp = os.path.join(d, 'android', 'app', 'src', 'main', 'AndroidManifest.xml')
        open(mp, 'w', encoding='utf-8').write(mf)
        for run in (1, 2):  # مرتين: يجب أن تكون الخطوة متساوية الأثر (idempotent)
            out = subprocess.run([sys.executable, '-I', os.path.join(d, 'scripts', 'prepare_android.py')], capture_output=True, text=True, cwd=d)
            s = open(mp, encoding='utf-8').read()
            act = re.search(r'<activity\b[^>]*>', s).group(0)
            check('[ok]   الاتجاه (يتبع تدوير الجهاز)' in out.stdout, 'تشغيل %d: الخطوة نجحت بلا تحذير' % run)
            check('screenOrientation="fullUser"' in act and 'portrait' not in act, 'تشغيل %d: fullUser وبلا portrait' % run)
            cc = re.search(r'configChanges="([^"]*)"', act)
            have = cc.group(1).split('|') if cc else []
            check(all(k in have for k in ('orientation', 'screenSize', 'smallestScreenSize', 'screenLayout')), 'تشغيل %d: configChanges تشمل orientation|screenSize|smallestScreenSize|screenLayout (%s)' % (run, '|'.join(have)))
            check(act.count('screenOrientation') == 1 and act.count('configChanges') == 1, 'تشغيل %d: لا تكرار للسمات' % run)
            check('android.permission.VIBRATE' in s, 'تشغيل %d: إذن الاهتزاز لا يزال يُضاف' % run)
    finally:
        shutil.rmtree(d, ignore_errors=True)
print('b37_android_orient.py: %d فشل' % len(fails)); sys.exit(1 if fails else 0)
