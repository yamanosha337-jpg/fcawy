# FC Hub 27

🔗 **Live site / الموقع:** https://fcawy.yamanosha337.workers.dev

موقع مساعد للاعبي **FC Mobile 27**: قاعدة لاعبين، مقارنة بين الكروت، أكواد الـ Redeem، حاسبة OVR، تسريبات وأخبار، وكوتش ذكي بيحلل تشكيلتك.

A companion site for **FC Mobile 27**: player database, card comparison, redeem codes, OVR calculator, leaks and news, and an AI coach that reviews your squad.

## المزايا / Features

- **اللاعبين والمقارنة**: بحث وفلترة ومقارنة بين الكروت.
- **الأكواد**: أحدث أكواد الـ Redeem مع زرار نسخ والذهاب لصفحة الاسترداد.
- **الكوتش الذكي**: بيحلل صورة التشكيلة، وبيقارن اللاعبين عند نفس الرانك، ويبحث في قاعدة اللاعبين والجايدات.
- **حاسبة OVR** وحاسبة الميزانية.
- **تسريبات وأخبار**.
- عربي (RTL) وإنجليزي، وقابل للتثبيت على الشاشة الرئيسية (PWA).

## التقنيات / Tech

TanStack Start + React + Tailwind CSS، والذكاء الاصطناعي عبر Gemini API، ومستضاف على Cloudflare Workers.

## التشغيل محلياً / Run locally

```sh
npm install
npm run dev
```

## النشر / Deploy

الموقع بيتبني وينزل على Cloudflare تلقائياً مع كل تعديل على فرع `main`.

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

### متغيرات البيئة / Environment variables

حطها في إعدادات Cloudflare (Variables and Secrets)، **وماتحطهاش في الكود أبداً**:

| الاسم | الوصف |
| --- | --- |
| `GEMINI_API_KEYS` | مفاتيح Gemini مفصولة بفاصلة (Secret). بتشتغل كاحتياطي لو الزائر معندوش مفتاح خاص بيه. |
| `COACH_MODELS` | (اختياري) ترتيب نماذج الكوتش، مثال: `gemini-3.5-flash,gemini-3.6-flash` |
| `COACH_THINKING` | (اختياري) `low` أو `medium` أو `high`. الافتراضي `medium`. |

كمان أي زائر يقدر يضيف مفاتيحه من إعدادات الكوتش جوا الموقع، وبتتحفظ في متصفحه بس.

<details>
<summary>فكرة المشروع الأصلية</summary>

عندي فكرة تطبيق يساعد لاعبين fc mobile 27 من حيث كل شئ مقارنة اللاعبين ،الاكواد،اسعار اللاعبين ،ونموذج ذكاء اصطناعي يساعدهم في شوية اسألة فلازم النموذج ده يبقا على دراية بكل شي وممكن يرفعوله صورة تشكيلتهم فيقولهم هما محتاجين ايه تغييرات من حيث اللاعبين فلازم يكون ال ai بيفهم في ال ovr وعارف التحديثات وانهي لاعيبه تقدر تجاري ال division طبعا التطبيق يبعت اشعارات كل ما يكون في جديد من ناحية كود جديد من الموقع ده : https://www.fcmobileforum.com/fcmobile-redeem-codes ويبقا فيه زرار redeem لما يدوس عليه يوديه صفحةhttps://redeem.fcm.ea.com/ عشان يحط الكود بس قبل ما يروح للصفحة زرار redeem يكون بينسخ الكود الاول وبالنسبة للاعبين والمقارنات والصور والطاقات والمبالغ :https://renderz.app/ عندك اي اسألة او اضافات +المفروض اي تحديث جديد في المواقع اللي بعتهالك يتبعت بيه رسالة للمستخدم من التطبيق باستخدام خاصية FCM + يكون في التطبيق تبويب اسمه تسريبات او leaks اي بوست الاكاوت ده ينزله يظهر هناك https://x.com/MadridistaaFC سواء صورة او gif او فيديو او نص "يعني يبقا عبارة عن واجهة تعرض الاكاونت ده بس من غير دخول منصات اخرى" اي سؤال؟خلي اني لما اختار لاعب يبقا في زرار مقارنة لتسريع ةتسهيل العملية وخلي في ميزة زي renderz اني اطور اللاعب واخلي طقاته ماكس ولازم تخلي بالك عشان لينك موقع الاكواد اتغير بقا https://fcmobileforum.com/fcmobile-redeem-codes  وعايز يبقا في تبويب جديد يبقا عبارة عن زي فييد  اخبار تانية من مثلا https://www.facebook.com/profile.php?id=61583435510082 و الحساب ده https://www.facebook.com/FCSUPER1 و الجروب ده https://www.facebook.com/groups/2624821117667745 بس خليني في بوستات الفيس بوك اقدر اشوف التعليقات والثامنيلز بتوع  https://www.youtube.com/@Piyush_GamingFC/shorts وتحت كل ثامنيل اللينك بتاع الفيديوهات ...... وده كمان مصدر تاني عشان تحديثات اللاعبين https://fcmobileforum.com/shardiq  وخلي في تبويب الكوتش زرار اسمه  ovr calculator فيه كل مزايا دي https://fcmobileforum.com/ovr-calculator واحسن كمان

</details>

---

بدأ المشروع على [Lovable](https://lovable.dev).
