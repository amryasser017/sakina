# سكينة

احكي اللي جواك، ولاقي آية قريبة من اللي أنت فيه.

## التشغيل على Vercel
ضيف في **Settings > Environment Variables**، وبعدها اعمل Redeploy:

| الاسم | القيمة |
|---|---|
| `ANTHROPIC_API_KEY` | مفتاح Claude API |
| `ACCESS_CODE` | كود دخول من اختيارك (طويل ومش سهل يتخمن) |

حط حد صرف شهري في حساب Claude API. عدّاد الرسايل اللي في الكود بيقلل الاستخدام الزايد، لكنه مش سقف مضمون.

## التشغيل على جهازك
```bash
npm install
cp .env.example .env.local   # واملا القيمتين
npm run dev
```
`npm test` للاختبارات.

## المحتوى
- `data/topics.json`: المواضيع، وآيات كل موضوع، وكلمات البحث في الأحاديث. **ده الملف اللي يتراجع مع أهل العلم.** بعد تعديله: `npm run data:quran`.
- `data/ayat.json`: بيتولّد لوحده، ما تعدلوش بإيدك. النص من مجمع الملك فهد والشرح من التفسير الميسّر، عن طريق [quran-api](https://github.com/fawazahmed0/quran-api)، وحروفه متقارنة مع [quran-json](https://github.com/risan/quran-json) (CC BY 4.0).
- الأحاديث بتيجي وقت التشغيل من API موقع HadeethEnc.com، البخاري ومسلم بس، وبتتخزن أسبوع. للفحص: `/api/hadith-check?topic=الكدب`.

تفاصيل القرارات في `docs/superpowers/specs`.
