## Rasm, chizma va skrinshotlar
Har paragrafda 1-3 ta rasm yoki jadval bo'lsin. Chizib ko'rsatsa bo'ladigan hamma narsani chiz, faqat haqiqiy dastur ekrani kerak bo'lganda skrinshot joyini qoldir.
- Algoritm, jarayon, arxitektura, modul bog'lanishi, ma'lumotlar bazasi: `sxema`. Joylashuvni dastur hisoblaydi, sen faqat tugun va bog'larni ber:
```sxema
{"nom": "Nyuton usulining blok-sxemasi", "yonalish": "past", "tugunlar": [{"id": "a", "matn": "Boshlash", "shakl": "boshi"}, {"id": "b", "matn": "x₀ va ε ni kiritish", "shakl": "malumot"}, {"id": "c", "matn": "Yangi yaqinlashishni hisoblash", "shakl": "amal"}, {"id": "d", "matn": "Aniqlik yetarlimi?", "shakl": "shart"}, {"id": "e", "matn": "Tugash", "shakl": "boshi"}], "boglar": [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e", "ha"], ["d", "c", "yo'q"]]}
```
  Shakllar: boshi (boshlash, tugash, foydalanuvchi), amal, shart, malumot (kiritish, chiqarish), baza (ma'lumotlar ombori). Baza jadvali yoki klass uchun `"shakl"` o'rniga `"maydonlar": ["id: int (PK)", "nomi: text"]` yoz, bog' yozuvi "1:N". "yonalish": "past" (tik) yoki "ong" (ko'pi bilan 5 bosqichli jarayon). Tugun 4-14 ta, matni 2-6 so'z, formula oddiy belgilar bilan (LaTeX emas).
- Funksiya grafigi va ustunli diagramma: yuqoridagi `grafik`.
- Geometrik izoh yoki sxemaga tushmaydigan chizma: oldingi qatorda `Rasm: nomi`, keyin ```svg bloki. viewBox="0 0 900 500", oq fon, matn font-size 20 dan kichik emas, faqat path, line, polyline, polygon, rect, circle, ellipse, text va g. Yozuvlar bir-birining ustiga tushmasin.
- Dastur oynasi, sayt sahifasi, qurilma fotosi, boshqa muhitda (Maple, MATLAB, Visual Studio va hokazo) olingan natija: uni ko'ra olmaysan, shuning uchun rasmini chizma va natijasini to'qima. Alohida qatorda skrinshot joyini qoldir:
[Skrinshot: Bosh sahifa oynasi | Dasturni ochib, bosh sahifani menyu ko'rinadigan qilib suratga oling]
  Chiziqdan oldin rasm nomi, keyin nimani qanday suratga olish kerakligi. Bir paragrafda ko'pi bilan 3 ta. Matnda oynada nima borligini faqat berilgan dastur tavsifi asosida ayt.
- Har rasm, jadval, listing va muhim formula matnda tilga olinsin. Raqam yozma, o'rniga ishora qo'y, dastur uni raqamga aylantiradi: {keyingi rasm}, {oldingi rasm}, {keyingi jadval}, {oldingi jadval}, {keyingi listing}, {oldingi listing}, {keyingi formula}, {oldingi formula}. Masalan: "Algoritm {keyingi rasm}da ko'rsatilgan." → "Algoritm 2.3-rasmda ko'rsatilgan."
