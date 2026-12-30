# Kurs ishi generatori

Mavzu, fan va ismingizni kiritasiz, ilova mundarija tuzadi, matnni yozadi, haqiqiy adabiyotlarni topadi va tayyor Word faylini beradi. Brauzerda ishlaydi, hamma ma'lumot o'z kompyuteringizda qoladi.

**[Onlayn ochish →](https://hexjasur.github.io/kurs-ishi-generator/)**

![Kurs ishini ko'rish sahifasi](docs/korish.png)

| Bosh sahifa | Yangi ish |
|---|---|
| ![Bosh sahifa: API kalit kiritish va ishlar ro'yxati](docs/bosh.png) | ![Yangi ish shakli](docs/yangi-ish.png) |

Qorong'i rejimda ish sahifasi:

![Ish sahifasi: mundarija va matn, qorong'i rejim](docs/ish-qorongi.png)

*Skrinshotlardagi matn namuna uchun qo'lda yozilgan.*

## Nimalar qiladi

- **Mundarija.** AI rejani mavzuga moslab tuzadi, keyin "ilmiy rahbar" sifatida qayta tekshiradi. Siz tasdiqlaysiz, o'zgartirasiz yoki talab yozib qayta tuzdirasiz.
- **Hajm.** 35 dan 50 betgacha, odatda 40. Bir bo'lim uzun chiqsa, keyingilari qisqaradi.
- **Bir nechta AI.** Gemini, OpenRouter, Claude yoki OpenAI formatidagi boshqa xizmat. Birining limiti tugasa, keyingisi yozilgan joydan davom etadi.
- **Yo'qolmaydi.** Matn yozilayotganda har soniyada saqlanadi. Internet uzilsa yoki brauzer yopilsa, "Davom ettirish" tugmasini bosasiz.
- **Haqiqiy adabiyotlar.** Manbalar Crossref va Open Library kataloglaridan olinadi, har birining havolasi bor.
- **Ishlagan kod.** Python kodi brauzerda chindan bajariladi va natijasi ishga qo'yiladi. Python o'rnatish shart emas.
- **Ko'rish.** Butun ishni bitta sahifada o'qiysiz, u yerdan chop etasiz yoki PDF qilasiz.
- **Manbalar.** O'chirish, tahrirlash, katalogdan almashtirish. O'chirilganda matndagi havolalar o'zi qayta raqamlanadi.
- **Bo'lim tarixi.** Qayta yozish yoki tahrirdan oldingi 10 tagacha variant saqlanadi va qaytariladi.
- **Parchani qayta yozish.** Faqat tanlangan abzats AI'ga yuboriladi.
- **O'qituvchi izohlari.** AI izohlarni bo'limlarga taqsimlaydi, siz tasdiqlaysiz, keyin tuzatadi.
- **Tekshiruv hisoboti.** Hajm, manbalar, havolalar, kod va titul tekshiriladi, token sarflanmaydi.
- **Til.** O'zbek (standart), rus yoki ingliz.
- **Smeta.** Yozishdan oldin taxminiy token va narx ko'rsatiladi.
- **Namunalar.** bitta to'liq va 3 ta qisqa tayyor ish.
- **Light va dark.** Yuqoridagi tugma bilan almashadi.
- **Word.** Mundarija (titul ixtiyoriy), hoshiyalar chap 3, o'ng 1 sm, Times New Roman 14, interval 1,5, raqamlangan jadval, rasm va listinglar, Word'da tahrirlanadigan formulalar.

## BMI bo'limi

Bitiruv malakaviy ishi menyudagi **BMI** sahifasida yoziladi. Uning ro'yxati, formasi, AI qoidalari, hajmi va Word formati kurs ishidan alohida.

- **Tuzilish.** Kirish, 3 bob, har bob oxirida xulosa, umumiy xulosa, adabiyotlar va har biri yangi betdan boshlanadigan ilovalar. 60 dan 80 betgacha, kamida 30 ta manba.
- **Dasturingiz haqida.** Formada dasturingiz nima qilishini yozasiz. AI'ga shundan tashqari funksiya to'qimaslik topshiriladi.
- **Chizmalar.** Blok-sxema, arxitektura, baza sxemasi va grafiklarni ilova SVG qilib o'zi chizadi, Word'ga rasm bo'lib tushadi.
- **Skrinshot joyi.** Dastur oynasi kerak bo'lgan joyda ramka va nimani suratga olish kerakligi turadi. **Skrinshot joylari** sahifasida rasmni tanlaysiz yoki Ctrl+V bilan qo'yasiz.
- **Raqamlash.** Rasm, jadval, listing va formulalar bob bo'yicha raqamlanadi, matndagi ishoralar ham shu raqamga bog'lanadi.
- **Format.** Hoshiyalar chap 3, o'ng 1, yuqori 2, past 2,5 sm; KIRISH 3-betdan, raqam pastda o'rtada. Titulda rahbar, taqrizchi va kafedra mudiri bor.

## Onlayn ishlatish

https://hexjasur.github.io/kurs-ishi-generator/ sahifasini oching, AI kalitingizni kiriting va ishlating. Kalit va ishlar faqat shu brauzerda saqlanadi.

## O'rnatish

1. [nodejs.org](https://nodejs.org) saytidan Node.js'ning LTS versiyasini o'rnating (22.12 yoki undan yangi).
2. Shu sahifada **Code → Download ZIP** tugmasini bosing va arxivni oching.
3. Windows'da papkadagi `ishga-tushirish.bat` faylini ikki marta bosing. Birinchi safar kerakli paketlar yuklanadi, keyin brauzer o'zi ochiladi.

Mac, Linux yoki terminal orqali:

```bash
npm install
```

```bash
npm run dev
```

Manzil: http://localhost:5173. Ishlayotganda qora oynani yopmang.

## AI kalitini ulash

Birinchi ochilganda Gemini kalitini bosh sahifaning o'zida kiritsa bo'ladi. Boshqa xizmatlar uchun **Sozlamalar** sahifasida kalit kiriting va **Tekshirish** tugmasini bosing.

| Xizmat | Kalit qayerdan | Izoh |
|---|---|---|
| Gemini | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | Gmail hisobi yetadi. Bepul rejimi limitli |
| OpenRouter | [openrouter.ai/keys](https://openrouter.ai/keys) | Bepul modellari bor, kunlik limitli |
| Claude API | [platform.claude.com](https://platform.claude.com) | Alohida to'lanadi, claude.ai obunasi bu yerga o'tmaydi |
| Boshqa | Xizmatning o'z sayti | Groq, DeepSeek, Ollama va hokazo |

Model maydonida vergul bilan bir nechta model turadi: biri band yoki limiti tugagan bo'lsa, ilova keyingisiga o'tadi. Bepul Gemini kalitida Pro modellari ochiq emas.

Kamida ikkita kalit kiriting, shunda limit tugaganda yozish to'xtamaydi. Yaxshiroq sifat kerak bo'lsa, "Modellar ro'yxati" tugmasi bilan kuchliroq modelni tanlang.

Kalitlar faqat brauzeringizda turadi. Zaxira faylga ham, bu repozitoriyga ham tushmaydi.

## Ishlatish

1. **Yangi kurs ishi** (yoki **BMI → Yangi BMI**): mavzu, fan nomi, hajm va titul ma'lumotlarini kiriting. Titul ma'lumotlari keyingi safar uchun eslab qolinadi.
2. Mundarijani tekshiring va tasdiqlang.
3. Yozilishini kuzating. Istalgan bo'limni **Tahrirlash** yoki talab yozib **Qayta yozish** mumkin.
4. Skrinshot qo'yish: **Tahrirlash** rejimida Ctrl+V.
5. **Kurs ishini ko'rish**: tayyor matnni boshidan oxirigacha o'qing.
6. **Word yuklash**. Fayl ochilganda Word maydonlarni yangilashni so'raydi, **Ha (Yes)** ni bosing: mundarijadagi betlar aniq bo'ladi.

O'qituvchingiz talabi boshqacha bo'lsa, **Sozlamalar → Yozish qoidalari** bo'limida o'zgartiring. AI har safar shu matnni o'qiydi.

## Topshirishdan oldin

- Matnni to'liq o'qing. AI hisobda yoki faktda xato qilishi mumkin.
- Adabiyotlarni havolasi orqali ochib ko'ring.
- Faqat Python kodi bajariladi. Maple, C#, MATLAB kodini o'z dasturida ishga tushirib, skrinshotini qo'ying.
- Bet soni ekranda taxminiy, aniq son Word'da ko'rinadi.

## Muammo chiqsa

| Belgi | Yechim |
|---|---|
| "Limit tugadi" | Kuting, ilova o'zi davom etadi. Yoki yana bitta kalit qo'shing |
| "Port 5173 is already in use" | Ilova boshqa oynada ochiq, avval o'shani yoping |
| Ishlar ko'rinmayapti | Avvalgi brauzerda va avvalgi manzilda oching. Lokal va onlayn ishlar alohida: **Zaxira** va **Zaxiradan tiklash** bilan ko'chiring |
| Python muhiti yuklanmadi | Internetni tekshiring, keyin bo'limda "Kodni bajarish" tugmasini bosing |

Brauzer ma'lumotlarini tozalash ishlarni ham o'chiradi. Bosh sahifadagi **Hammasini zaxiralash** tugmasi barcha ishlarni bitta faylga saqlaydi. Muhim ishni **Zaxira** tugmasi bilan faylga saqlab qo'ying.

## Dasturchilar uchun

React, TypeScript va Vite, server yo'q. `master`ga push qilinganda GitHub Actions ilovani yig'ib, `gh-pages` branchiga joylaydi.

| Joy | Vazifasi |
|---|---|
| `src/kontekst/` | AI o'qiydigan qoidalar: tuzilish, uslub, belgilash |
| `src/lib/turi.ts` | Kurs ishi va BMI chegaralari |
| `src/lib/sxema.ts`, `svg.ts` | Sxemani joylashtirib chizish va AI yozgan SVG'ni tozalash |
| `src/lib/generator.ts` | Reja → manbalar → paragraflar → kirish → xulosa |
| `src/lib/ai.ts` | Provayderlar va ular orasida almashish |
| `src/lib/docx.ts`, `omml.ts` | Word fayl va formulalar |
| `src/lib/python.worker.ts` | Python'ni brauzerda bajarish (Pyodide) |

```bash
npm test
```

```bash
npm run build
```
