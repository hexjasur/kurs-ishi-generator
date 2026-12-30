// Kurs ishi yoziladigan til: hujjatdagi barcha tayyor sarlavha va yozuvlar shu yerdan olinadi.
export type Til = "uz" | "ru" | "en";

export interface TilYozuv {
  nomi: string;
  kirish: string; xulosa: string; ilova: string; adabiyot: string; mundarija: string;
  bob: (rim: string, nom: string) => string;
  jadval: (n: string) => string; listing: (n: string) => string; rasm: (n: string) => string;
  natija: string; grafik: string;
  /** AI'ga qo'shimcha ko'rsatma. O'zbekcha uchun bo'sh: qoidalar o'zi o'zbekcha. */
  korsatma: string;
}

export const TIL: Record<Til, TilYozuv> = {
  uz: {
    nomi: "O'zbek", kirish: "Kirish", xulosa: "Xulosa", ilova: "Ilova", adabiyot: "Foydalanilgan adabiyotlar", mundarija: "Mundarija",
    bob: (r, n) => `${r}-BOB. ${n}`, jadval: (n) => `${n}-jadval`, listing: (n) => `${n}-listing`, rasm: (n) => `${n}-rasm`,
    natija: "Dastur natijasi:", grafik: "Dastur chizgan grafik", korsatma: "",
  },
  ru: {
    nomi: "Русский", kirish: "Введение", xulosa: "Заключение", ilova: "Приложение", adabiyot: "Список использованной литературы", mundarija: "Содержание",
    bob: (r, n) => `ГЛАВА ${r}. ${n}`, jadval: (n) => `Таблица ${n}`, listing: (n) => `Листинг ${n}`, rasm: (n) => `Рисунок ${n}`,
    natija: "Результат программы:", grafik: "График, построенный программой",
    korsatma: "russkiy (rus)",
  },
  en: {
    nomi: "English", kirish: "Introduction", xulosa: "Conclusion", ilova: "Appendix", adabiyot: "References", mundarija: "Contents",
    bob: (r, n) => `CHAPTER ${r}. ${n}`, jadval: (n) => `Table ${n}`, listing: (n) => `Listing ${n}`, rasm: (n) => `Figure ${n}`,
    natija: "Program output:", grafik: "Chart produced by the program",
    korsatma: "English (ingliz)",
  },
};

type Raqamli = "rasm" | "jadval" | "listing" | "formula";
/** Faqat BMI hujjatida uchraydigan yozuvlar. */
export const TIL_BMI: Record<Til, {
  bob: (rim: string, nom: string) => string; bobXulosa: (rim: string) => string; adabiyot: string;
  ilovalar: string; ilova: (n: number) => string; bitiruvchi: string; sana: string; skrinshot: string;
  /** Matndagi {keyingi rasm} / {oldingi rasm} o'rniga; raqam topilmasa, umumiy so'z */
  havola: (tur: Raqamli, n: string) => string; havolasiz: (tur: Raqamli, keyingi: boolean) => string;
}> = {
  uz: {
    bob: (r, n) => `${r} BOB. ${n}`, bobXulosa: (r) => `${r} bob bo'yicha xulosa`, adabiyot: "Foydalanilgan adabiyotlar ro'yxati",
    ilovalar: "Ilovalar", ilova: (n) => `${n}-ilova`, bitiruvchi: "Bitiruvchi", sana: "20__-yil", skrinshot: "SKRINSHOT UCHUN JOY",
    havola: (t, n) => (t === "formula" ? `(${n}) formula` : `${n}-${t}`), havolasiz: (t, k) => `${k ? "quyidagi" : "yuqoridagi"} ${t}`,
  },
  ru: {
    bob: (r, n) => `ГЛАВА ${r}. ${n}`, bobXulosa: (r) => `Выводы по главе ${r}`, adabiyot: "Список использованной литературы",
    ilovalar: "Приложения", ilova: (n) => `Приложение ${n}`, bitiruvchi: "Выпускник", sana: "20__ г.", skrinshot: "МЕСТО ДЛЯ СКРИНШОТА",
    havola: (t, n) => ({ rasm: `рис. ${n}`, jadval: `табл. ${n}`, listing: `листинг ${n}`, formula: `формула (${n})` })[t],
    havolasiz: (t, k) => `${{ rasm: "рисунок", jadval: "таблица", listing: "листинг", formula: "формула" }[t]} ${k ? "ниже" : "выше"}`,
  },
  en: {
    bob: (r, n) => `CHAPTER ${r}. ${n}`, bobXulosa: (r) => `Conclusions to Chapter ${r}`, adabiyot: "References",
    ilovalar: "Appendices", ilova: (n) => `Appendix ${n}`, bitiruvchi: "Graduate", sana: "20__", skrinshot: "PLACE FOR A SCREENSHOT",
    havola: (t, n) => ({ rasm: `Figure ${n}`, jadval: `Table ${n}`, listing: `Listing ${n}`, formula: `formula (${n})` })[t],
    havolasiz: (t, k) => `the ${{ rasm: "figure", jadval: "table", listing: "listing", formula: "formula" }[t]} ${k ? "below" : "above"}`,
  },
};

export const tilQoidasi = (til: Til, ish = "Kurs ishi") => TIL[til].korsatma &&
  `## Ish tili (eng muhim qoida)\n${ish}ning BUTUN matnini ${TIL[til].korsatma} tilida yoz: bob va paragraf nomlari, reja, jadval, listing, grafik yozuvlari, kod izohlari va <qisqacha> ham. Yuqoridagi o'zbek tiliga oid talablar o'rniga shu tilning ilmiy uslubiga amal qil. Kirish tarkibidagi qalin yozuvlarni ham shu tilga tarjima qil. Faqat "Jadval:", "Listing:", "Rasm:"${ish === "Kurs ishi" ? "" : ', "[Skrinshot: ...]", "{keyingi rasm}"'} belgi so'zlari va JSON kalitlari o'zgarmaydi.`;
