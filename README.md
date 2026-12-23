# ALLIN FPL — واجهة فانتازي عربية (قراءة فقط)

موقع ثابت (HTML/CSS/JS) بيعرض بيانات فريق الفانتازي بالعربي: لوحة التحكم، فريقي، مركز اللاعبين،
الانتقالات (محاكاة)، المباريات، الدوريات، ذكاء الكابتن.

## قراءة فقط
لا تسجيل دخول، ولا إدخال بيانات حساب، ولا أي كتابة على FPL. كل أزرار التنفيذ بتفتح موقع FPL الرسمي
(`أكمل في FPL`). مفيش أي endpoint كتابة في الكود.

## ليه في مجلد `data/`؟
FPL API ما بيرجّعش `Access-Control-Allow-Origin`، فالمتصفح على `github.io` ما يقدرش يطلبه مباشرة.
لذلك `scripts/refresh.mjs` بيجيب البيانات من الـAPI العام ويكتبها JSON محلي، والموقع بيقرأ منها
(نفس الأصل، بدون CORS).

```bash
node scripts/refresh.mjs      # تحديث اللقطة
python3 -m http.server 8000   # تشغيل محلي
```

`.github/workflows/refresh-data.yml` بيشغّل التحديث كل ١٥ دقيقة وي commits الناتج.

## الفريق المعروض
`config.json` → `entry_id`. غيّره لرقم فريقك ثم شغّل `node scripts/refresh.mjs`.
الموقع بيعرض فريق واحد (اللي في الإعداد) لأن أي جلب مباشر للمتصفح محجوب بـCORS.

## النشر على GitHub Pages
1. ارفع محتويات المجلد على ريبو `allin-fpl`.
2. Settings → Pages → Source: `Deploy from a branch` → `main` / `/ (root)`.
3. الرابط: `https://<user>.github.io/allin-fpl/`

## مصادر البيانات
- `fantasy.premierleague.com/api` — bootstrap-static, fixtures, event/{gw}/live, entry, picks, history, transfers, leagues-classic.
- `footballapi.pulselive.com` — Match Centre (لقطة في `data/matchcentre.json`).

## غير متاح من المصدر العام
عدد الانتقالات المجانية، التعليق النصي المباشر، وأي بيانات تحتاج تسجيل دخول.
