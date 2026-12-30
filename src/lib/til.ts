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

export const tilQoidasi = (til: Til) => TIL[til].korsatma &&
  `## Ish tili (eng muhim qoida)\nKurs ishining BUTUN matnini ${TIL[til].korsatma} tilida yoz: bob va paragraf nomlari, reja, jadval, listing, grafik yozuvlari, kod izohlari va <qisqacha> ham. Yuqoridagi o'zbek tiliga oid talablar o'rniga shu tilning ilmiy uslubiga amal qil. Kirish tarkibidagi qalin yozuvlarni ham shu tilga tarjima qil. Faqat "Jadval:", "Listing:", "Rasm:" belgi so'zlari va JSON kalitlari o'zgarmaydi.`;
