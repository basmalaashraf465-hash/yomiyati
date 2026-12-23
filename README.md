# يومياتي — النسخة المنشورة (static + Supabase)

نفس واجهة الملف الواحد، بس البيانات بتتحفظ على Supabase وبتفتح من أي جهاز.

## الملفات
- `index.html` — الواجهة
- `styles.css`, `app.js` — التصميم والمنطق
- `store-local.js` — وضع التخزين على الجهاز (localStorage)
- `store-cloud.js` — وضع Supabase (دخول + مزامنة)
- `config.js` — مكان مفاتيح Supabase (فاضي دلوقتي)
- `supabase/schema.sql` — الجداول والصلاحيات
- `vercel.json` — إعداد بسيط للاستضافة

## خطوات التشغيل
1. **Supabase**: مشروع جديد (الخطة المجانية كفاية).
2. **SQL Editor → New query**: الصق `supabase/schema.sql` كله واضغط Run.
3. **Authentication → Providers → Email**: فعّله. وقت التجربة اقفل "Confirm email".
4. **Settings → API**: انسخ `Project URL` و `anon public key` وحطهم في `config.js`:
   ```js
   window.APP_CONFIG = {
     SUPABASE_URL: 'https://xxxx.supabase.co',
     SUPABASE_ANON_KEY: 'eyJhbGci...'
   };
   ```
5. **تجربة محلية**: `python3 -m http.server 8000` وافتح `http://localhost:8000`.
6. **Vercel**: ارفع الفولدر على GitHub، Vercel → Add New → Project → Framework: **Other**، Build Command فاضية، Output Directory `.` → Deploy.

## الوحدات الثمانية
| # | الوحدة | فيها إيه |
|---|---|---|
| 1 | المكتبة | كتب: اسم، مؤلف، تصنيف، لينك PDF، حالة، نسبة تقدم، بحث |
| 2 | الدراسة | جدول الامتحانات بعدّاد الأيام، المحاضرات (خلّصتي كام من كام)، بنوك الأسئلة |
| 3 | القرآن | خطة يومية، تسجيل حفظ/مراجعة، سلسلة الأيام، إجمالي الأسبوع |
| 4 | التمارين | وزن/طول/سن/هدف/مكان → BMI وهدف سعرات، خطة أسبوع، مكتبة تمارين بلينك فيديو |
| 5 | الأكل | وجبات النهاردة والسعرات مقابل الهدف |
| 6 | العادات | عاداتك، تشييك يومي، شبكة آخر ٧ أيام |
| 7 | الأهداف | أهداف الشهر + مراجعة أسبوعية (مشي كويس / وقفني / خطة الأسبوع الجاي) |
| 8 | الإنجازات | شهادات وإنجازات بلينك وملاحظة |

كمان: الرئيسية بتجمع اليوم كله، و«الجداول» فيها جدول يومي (وزن، ماء، نوم، سعرات، تمرين).

## الجداول
| جدول | الوحدة |
|---|---|
| `profiles` | الإعدادات (رقم واحد لكل حساب) |
| `books` | المكتبة |
| `exams`, `lectures`, `question_banks` | الدراسة |
| `quran_log` | القرآن |
| `exercises`, `day_logs` | التمارين / الجدول اليومي |
| `meals` | الأكل |
| `habits`, `habit_log` | العادات |
| `goals`, `reviews` | الأهداف والمراجعة |
| `achievements` | الإنجازات |

كل جدول عليه Row Level Security: أي حساب بيشوف ويكتب صفوفه بس (`auth.uid() = user_id`).

## ملاحظات أمان
- `anon key` مكتوب في الفرونت إند وده طبيعي في Supabase؛ الحماية الحقيقية من RLS.
- **عمرك ما تحطي `service_role` key في الملفات دي.**
- لو عايزة تقفلي التسجيل بعد ما تعملي حسابك: Authentication → Sign In / Providers → اقفلي "Allow new users to sign up".

## نقل بياناتها من الملف الواحد
الملف الواحد: الإعدادات → «نزّلي نسخة من بياناتك» → JSON.
النسخة المنشورة: سجّلي دخول → الإعدادات → «استوردي نسخة محفوظة».

## لسه جاي
- صورة جهاز في الجيم → اسم التمرين وطريقة أدائه: المكان جاهز في مكتبة التمارين (اسم، عضلة، طريقة، لينك فيديو)، والتعرّف على الصور نفسه لسه مش مبني.

## التطوير
المصدر في `/workspace/src`: `styles.css`, `body.html`, `app-1-core.js` … `app-4-events.js`, `store-local.js`, `store-cloud.js`, `schema.sql`.
`python3 /workspace/build.py` بيبني `dist/yomiyati.html` (ملف واحد) و`dist/deploy/` (نسخة السحابة) من نفس المصدر.
