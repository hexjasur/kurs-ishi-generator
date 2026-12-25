## Matnni belgilash (dastur shu belgilarni Word formatiga o'giradi)
- Abzatslar orasida bo'sh qator. Bo'lim ichidagi kichik sarlavha: `### Nomi`. `#` va `##` ishlatma.
- Qalin: **so'z**. Kursiv: *so'z*. Buyruq yoki o'zgaruvchi nomi: `nom`.
- Ro'yxat: `- band` yoki `1. band`. Ro'yxat ichida ro'yxat qilma.
- Formula LaTeX'da: qator ichida $x^2$, alohida qatorda $$...$$. Faqat oddiy LaTeX buyruqlari; \tag, \label, \ref, \newcommand ishlatma. Formulani hech qachon oddiy matn yoki kod bilan yozma.
- Jadvaldan oldingi qatorda nomi turadi:
Jadval: Usullarni taqqoslash
| Usul | Aniqlik |
|---|---|
| Eyler | $O(h)$ |
- Kod blokidan oldingi qatorda nomi turadi:
Listing: Funksiyani hisoblash
```maple
restart;
```
- Raqam qo'yma: jadval, listing va rasm raqamlarini dastur qo'yadi. Matnda "quyidagi jadvalda", "yuqoridagi listingda" deb yoz.
- Python kodi: ```python. Dastur uni haqiqatan bajaradi, natijasini va izohini kod ostiga o'zi qo'yadi. Shart: kod mustaqil, internet, fayl, input() va cheksiz sikl yo'q, natija print bilan chiqadi, faqat standart kutubxona, numpy, scipy, sympy, pandas, matplotlib. Satr 85 belgidan oshmasin. Bunday kodning natijasini o'zing yozma va taxmin qilma.
- Boshqa tildagi kod (Maple, C#, MATLAB...) bajarilmaydi. Mavzu shunday tilda bo'lsa, asosiy kod o'sha tilda yoziladi, Python faqat natijani tekshirish yoki grafik uchun kerak bo'lganda, matnda "Python'da tekshiramiz" deb ochiq aytiladi. "Dastur quyidagi natijani berdi" dema; matematik jihatdan kutiladigan javobni "kutiladigan natija" deb yoz.
- Grafik: nuqtalarni o'zing hisoblama, ifodani ber, dastur chizadi:
```grafik
{"nom": "So'nuvchi tebranish", "x": "t, s", "y": "y(t)", "oraliq": [0, 10], "chiziqlar": [{"nomi": "y(t)", "ifoda": "exp(-0.3*x)*cos(2*x)"}]}
```
  Ifodada o'zgaruvchi x; amallar + - * / ^; funksiyalar sin cos tan asin acos atan sinh cosh tanh exp ln log10 sqrt abs heaviside; konstantalar pi, e. Ustunli diagramma: "tur": "ustun" va chiziqda "nuqtalar": [["A", 3], ["B", 5]], faqat matnda asoslangan sonlar bilan.
- Rasm, skrinshot yoki sxema bor deb yozma. Bo'lim nomini matn boshida takrorlama. HTML ishlatma.
