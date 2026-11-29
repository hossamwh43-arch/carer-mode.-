#!/usr/bin/env python3
"""
يُشغَّل بعد `npx cap add android` وقبل البناء. يخصّص مشروع أندرويد المولَّد:
  - الأيقونات (من www/icons/icon-512.png) بنفس أحجام ملفات القالب الموجودة
  - شاشة البداية الداكنة بدل شاشة Capacitor البيضاء
  - ألوان شريط الحالة وشريط التنقل
  - الاتجاه: يتبع تدوير الجهاز (عمودي/أفقي) مع منع إعادة إنشاء النشاط عند الدوران
  - إذن الاهتزاز (VIBRATE) لمؤثرات اللعبة
  - رقم الإصدار (versionCode) من رقم تشغيل البناء

كل تعديل معزول: إن فشل أحدها يطبع تحذيرًا ويكمل، ولا يفشل البناء بسبب أمر تجميلي.
"""
import os, re, sys, glob

BG = "#060a15"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANDROID = os.path.join(ROOT, "android")
RES = os.path.join(ANDROID, "app", "src", "main", "res")
ICON = os.path.join(ROOT, "www", "icons", "icon-512.png")
LOGO = os.path.join(ROOT, "www", "icons", "logo.webp")  # شعار اللعبة (يدعم المربع بزوايا مدوّرة أو المكدّس الطولي بخلفية شفافة)

if not os.path.isdir(ANDROID):
    sys.exit("مجلد android غير موجود: شغّل `npx cap add android` أولًا")


def step(name):
    def deco(fn):
        try:
            fn()
            print(f"[ok]   {name}")
        except Exception as e:  # noqa: BLE001
            print(f"[warn] {name}: {e!r} (تجاوز)")
        return fn
    return deco


def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()


def write(p, s):
    with open(p, "w", encoding="utf-8") as f:
        f.write(s)


@step("الأيقونات")
def icons():
    from PIL import Image, ImageDraw
    src = Image.open(ICON).convert("RGBA")
    bg = tuple(int(BG[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
    n = 0
    for p in glob.glob(os.path.join(RES, "mipmap-*", "ic_launcher*.png")):
        name = os.path.basename(p)
        size = Image.open(p).size[0]
        if name == "ic_launcher_foreground.png":
            canvas = Image.new("RGBA", (size, size), bg)
            k = int(size * 0.74)  # icon-512 يحوي الشعار بـ84% منها → الشعار ≈62% من اللوحة: داخل المنطقة الآمنة للأقنعة الدائرية والمربعة
            canvas.alpha_composite(src.resize((k, k), Image.LANCZOS), ((size - k) // 2, (size - k) // 2))
            canvas.save(p)
        elif name == "ic_launcher_round.png":
            im = src.resize((size, size), Image.LANCZOS)
            mask = Image.new("L", (size, size), 0)
            ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
            out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
            out.paste(im, (0, 0), mask)
            out.save(p)
        elif name == "ic_launcher.png":
            src.resize((size, size), Image.LANCZOS).save(p)
        else:
            continue
        n += 1
    # لون خلفية الأيقونة التكيفية
    for p in glob.glob(os.path.join(RES, "values", "*.xml")):
        s = read(p)
        if "ic_launcher_background" in s:
            s2 = re.sub(r'(name="ic_launcher_background">)#[0-9A-Fa-f]{3,8}(<)', r"\g<1>" + BG + r"\g<2>", s)
            if s2 != s:
                write(p, s2)
    if n == 0:
        raise RuntimeError("لم أجد ملفات أيقونات في القالب")


def feather(img, edge=0.16):
    """يُليّن حواف الأيقونة المربعة حتى تذوب في خلفية شاشة البداية فلا يظهر إطار مربع حولها."""
    from PIL import Image
    w, h = img.size
    px = img.load()
    for y in range(h):
        for x in range(w):
            t = min(x, w - 1 - x, y, h - 1 - y) / (min(w, h) * edge)
            t = 1.0 if t >= 1 else max(t, 0.0)
            t = t * t * (3 - 2 * t)  # smoothstep
            r, g, b, a = px[x, y]
            px[x, y] = (r, g, b, int(a * t))
    return img


@step("شاشة البداية")
def splash():
    from PIL import Image
    use_logo = os.path.exists(LOGO)
    try:
        src = Image.open(LOGO if use_logo else ICON).convert("RGBA")
    except Exception:  # صيغة WebP غير مدعومة في Pillow المثبّت: نعود للأيقونة
        use_logo = False
        src = Image.open(ICON).convert("RGBA")
    bg = tuple(int(BG[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
    n = 0
    for p in glob.glob(os.path.join(RES, "drawable*", "splash.png")):
        w, h = Image.open(p).size
        canvas = Image.new("RGBA", (w, h), bg)
        if use_logo and 0.9 <= src.width / src.height <= 1.1:
            # شعار مربع (v3.8.1: لقطة احتفال بإطار): 62% من الضلع الأقصر، بزوايا مدوّرة كما في شاشة البداية داخل اللعبة
            from PIL import ImageDraw
            k = int(min(w, h) * 0.62)
            logo = src.resize((k, k), Image.LANCZOS)
            mask = Image.new("L", (k * 4, k * 4), 0)
            ImageDraw.Draw(mask).rounded_rectangle((0, 0, k * 4 - 1, k * 4 - 1), radius=int(k * 4 * 0.1), fill=255)
            logo.putalpha(mask.resize((k, k), Image.LANCZOS))
            canvas.alpha_composite(logo, ((w - k) // 2, (h - k) // 2))
        elif use_logo:
            # الشعار الكامل: لا يتجاوز ارتفاعه 62% من الارتفاع ولا عرضه 78% من الضلع الأقصر
            kh = min(int(h * 0.62), int(min(w, h) * 0.78 * src.height / src.width))
            kw = int(kh * src.width / src.height)
            canvas.alpha_composite(src.resize((kw, kh), Image.LANCZOS), ((w - kw) // 2, (h - kh) // 2))
        else:
            k = int(min(w, h) * 0.38)
            canvas.alpha_composite(feather(src.resize((k, k), Image.LANCZOS)), ((w - k) // 2, (h - k) // 2))
        canvas.save(p)
        n += 1
    if n == 0:
        raise RuntimeError("لم أجد splash.png")


@step("ألوان شريط الحالة والتنقل")
def bars():
    for p in glob.glob(os.path.join(RES, "values", "*.xml")):
        s = read(p)
        o = s
        s = re.sub(r'(name="colorPrimaryDark">)#[0-9A-Fa-f]{3,8}(<)', r"\g<1>" + BG + r"\g<2>", s)
        s = re.sub(r'(name="colorPrimary">)#[0-9A-Fa-f]{3,8}(<)', r"\g<1>" + BG + r"\g<2>", s)
        if 'name="AppTheme.NoActionBar"' in s and "android:navigationBarColor" not in s:
            s = re.sub(
                r'(<style\s+name="AppTheme\.NoActionBar"[^>]*>)',
                r'\1\n        <item name="android:statusBarColor">' + BG +
                '</item>\n        <item name="android:navigationBarColor">' + BG + '</item>',
                s, count=1)
        if s != o:
            write(p, s)


@step("الاتجاه (يتبع تدوير الجهاز)")
def orient():
    # Build 37: التخطيط الأفقي مدعوم. fullUser = يتبع إعداد «التدوير التلقائي» للمستخدم (عمودي/أفقي/معكوس) بدل قفل العمودي.
    p = os.path.join(ANDROID, "app", "src", "main", "AndroidManifest.xml")
    s = read(p)
    m = re.search(r"<activity\b[^>]*>", s)
    if not m:
        raise RuntimeError("لم أجد <activity>")
    tag = m.group(0)
    new = tag
    if "screenOrientation" in new:
        new = re.sub(r'android:screenOrientation="[^"]*"', 'android:screenOrientation="fullUser"', new)
    else:
        new = new.replace("<activity", '<activity\n            android:screenOrientation="fullUser"', 1)
    # الدوران يجب ألا يعيد إنشاء النشاط (يُعاد تحميل الصفحة ويضيع مسار الشاشة): نتأكد أن configChanges تشمل الاتجاه والحجم
    need = ["orientation", "screenSize", "smallestScreenSize", "screenLayout", "keyboardHidden"]
    cc = re.search(r'android:configChanges="([^"]*)"', new)
    if cc:
        have = cc.group(1).split("|")
        add = [n for n in need if n not in have]
        if add:
            new = new.replace(cc.group(0), 'android:configChanges="' + "|".join(have + add) + '"', 1)
    else:
        new = new.replace("<activity", '<activity\n            android:configChanges="' + "|".join(need) + '"', 1)
    if new != tag:
        write(p, s.replace(tag, new, 1))


@step("إذن الاهتزاز")
def vibrate():
    # navigator.vibrate داخل WebView يحتاج إذن VIBRATE في المانيفست (يتجاهله النظام بصمت إن غاب)
    p = os.path.join(ANDROID, "app", "src", "main", "AndroidManifest.xml")
    s = read(p)
    if "android.permission.VIBRATE" in s:
        return
    perm = '    <uses-permission android:name="android.permission.VIBRATE" />\n'
    if "</manifest>" not in s:
        raise RuntimeError("لم أجد </manifest>")
    write(p, s.replace("</manifest>", perm + "</manifest>", 1))


@step("رقم الإصدار")
def version():
    run = os.environ.get("RUN_NUMBER", "1")
    p = os.path.join(ANDROID, "app", "build.gradle")
    s = read(p)
    s2 = re.sub(r"versionCode\s+\d+", f"versionCode {int(run)}", s, count=1)
    s2 = re.sub(r'versionName\s+"[^"]*"', f'versionName "1.0.{int(run)}"', s2, count=1)
    if s2 != s:
        write(p, s2)
