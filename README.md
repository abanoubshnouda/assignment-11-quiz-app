# QuizMaster — TypeScript + OOP

لعبة كويز زي `quiz-master-route.vercel.app`، بس مكتوبة من الأول بـ **TypeScript** ومبنية بـ **OOP**: كل حاجة كلاس ليه مسؤولية واحدة.

## التشغيل

**أسهل طريقة:** افتح `index.html` بدبل كليك. الملفات متجمّعة في `dist/quizmaster.js` فمش محتاج سيرفر ولا npm.

**لو هتعدّل الكود:**

```bash
npm install
npm run build     # typecheck + bundle إلى dist/quizmaster.js
npm run watch     # يعيد البناء تلقائيًا أثناء التعديل
npm run serve     # سيرفر محلي على http://localhost:5173
```

## شكل المشروع

```
index.html            الصفحة: مفيش فيها غير <main id="app"> والسكريبت
css/style.css         كل الشكل (variables في الأول، ثم shell، ثم شاشة الإعداد، السؤال، النتيجة)
src/
  main.ts             نقطة البداية: يبني QuizApp ويشغّله
  QuizApp.ts          الكنترولر: بيمسك الشاشات والجلسة والـ timer
  types.ts            الـ interfaces والـ types المشتركة
  config.ts           كل الأرقام والإعدادات (وقت السؤال، عدد الجولات، الأقسام، المفاتيح)
  core/
    DomHelpers.ts     escape / decode للـ HTML + element lookup
    CountdownTimer.ts timer لكل جولة (بيمسك الـ interval بنفسه)
    SoundManager.ts   أصوات Web Audio من غير أي ملفات صوت
  models/
    Question.ts       سؤال واحد: فك الـ entities، خلط الإجابات، فحص الإجابة
    QuizSession.ts    حالة اللعب: الجولة الحالية، السكور، الـ streak، النسبة
    HighScoreStore.ts الليدربورد في localStorage
  services/
    TriviaApiClient.ts كل حاجة ليها علاقة بالـ API: بناء الـ URL، أكواد الأخطاء، تحويل الـ JSON لـ Question
  components/
    CustomSelect.ts   الدروب داون المخصص
    NumberStepper.ts  خانة الأرقام بـ up/down
  views/
    View.ts           الكلاس الأساسي لكل الشاشات (abstract)
    SetupView.ts      شاشة الإعداد
    QuestionView.ts   شاشة السؤال
    ResultView.ts     شاشة النتيجة + الليدربورد
    StatusViews.ts    شاشة التحميل وشاشة الخطأ
```

## الـ OOP فين بالظبط

- **Inheritance:** `View<TModel>` كلاس abstract فيه `template()` و `afterRender()`. كل الشاشات (`SetupView`, `QuestionView`, `ResultView`, `LoadingView`, `ErrorView`) بتورث منه، فالرسم والتنظيف والبحث عن العناصر مكتوبين مرة واحدة.
- **Encapsulation:** كل البيانات `private` وبتتقرأ بـ getters (`QuizSession.score`, `Question.options`). مفيش كلاس بيلعب في بيانات كلاس تاني.
- **Single responsibility:** `Question` بيعرف السؤال بس، `QuizSession` بيعرف الحسابات بس، `TriviaApiClient` بيعرف الشبكة بس، والـ views بترسم بس. مفيش DOM جوه الـ models.
- **Polymorphism:** `LoadingView` و `ErrorView` الاتنين `View`، والـ `QuizApp` بيتعامل معاهم بنفس الطريقة.
- **Composition + dependency injection:** `QuizApp` بياخد `TriviaApiClient` و `HighScoreStore` من بره، فتقدر تبدّلهم في الاختبار.
- **Custom error class:** `TriviaApiError` بيحمل `code` من الـ API.
- **Singleton:** `SoundManager.shared` عشان ميتعملش أكتر من AudioContext.

## تعديلات سريعة

| عايز تغيّر | المكان |
| --- | --- |
| وقت السؤال (15 ثانية) والتحذير | `src/config.ts` → `APP.timer` |
| أقل/أكثر عدد جولات والافتراضي | `src/config.ts` → `APP.rounds` |
| الأقسام (category ids) | `src/config.ts` → `CATEGORIES` |
| مستويات الصعوبة | `src/config.ts` → `DIFFICULTIES` |
| الألوان والخطوط | `css/style.css` → `:root` في الأول |
| عدد نتايج الليدربورد | `src/config.ts` → `APP.storage.maxEntries` |

بعد أي تعديل في `src/` شغّل `npm run build` (أو `npm run watch`).

## ملاحظات

- الأسئلة جاية من [Open Trivia Database](https://opentdb.com) عن طريق `https://opentdb.com/api.php`.
- الليدربورد متخزن في `localStorage` على المتصفح، فبيتمسح لو مسحت بيانات الموقع.
- الكيبورد: `1`–`4` للاختيار، `Enter` في خانة الجولات يبدأ اللعب.
- في `prefers-reduced-motion` الأنيميشن بيتقفل تلقائيًا.
