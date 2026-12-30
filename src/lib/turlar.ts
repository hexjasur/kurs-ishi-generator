import type { Til } from "./til";
import type { IshTuri } from "./turi";

export interface Malumot {
  /** Ish turi. Eski yozuvlarda yo'q: kurs ishi. */
  tur?: IshTuri;
  /** Ish yoziladigan til. Eski yozuvlarda yo'q: o'zbekcha. */
  til?: Til;
  mavzu: string;
  fan: string;
  talaba: string;
  guruh: string;
  universitet: string;
  fakultet: string;
  kafedra: string;
  yonalish: string;
  /** Kurs ishida fan o'qituvchisi, BMI'da ilmiy rahbar. */
  oqituvchi: string;
  /** Faqat BMI titulida */
  taqrizchi?: string;
  mudir?: string;
  /** BMI: talabaning o'z dasturi yoki loyihasi haqida ma'lumot. AI undan tashqari funksiyani to'qimaydi. */
  dasturTavsifi?: string;
  shahar: string;
  yil: string;
  /** Ishda ishlatiladigan dastur yoki til (Maple, Python, C#...). Bo'sh bo'lsa AI tanlaydi. */
  dastur: string;
  talablar: string;
  /** O'qituvchi bergan tayyor reja, bo'lsa. */
  tayyorReja: string;
  /** Har qatorda bitta manba. */
  manbalar: string;
  bet: number;
  format: Format;
  avto: boolean;
}

export interface Format {
  shrift: string;
  olcham: number;
  interval: number;
  qogoz: "A4" | "Letter";
  hoshiya: "muqova" | "teng" | "standart" | "qardu";
  /** Titul varag'i qo'shilsinmi. O'chiq bo'lsa, hujjat mundarijadan boshlanadi. */
  titul: boolean;
  gerb: boolean;
}

export interface RejaParagraf { nomi: string; vazifa: string; bet: number }
export interface RejaBob { nomi: string; paragraflar: RejaParagraf[] }
export interface Reja {
  boblar: RejaBob[];
  ilova: string;
  /** Faqat BMI: har biri alohida betdan boshlanadi. */
  ilovalar?: { nomi: string; vazifa: string }[];
  qidiruv: string[];
  kitoblar: { muallif: string; nomi: string }[];
}

export interface Manba { id: string; matn: string; havola: string; tur: "topilgan" | "qolda" }

export interface Natija { chiqish: string; rasmlar: string[]; xato: string; izoh: string }

/** Bo'limning oldingi varianti. */
export interface Versiya { vaqt: number; sabab: string; matn: string; qisqacha: string; natijalar: Record<string, Natija> }

/** O'qituvchi izohidan kelib chiqqan, hali bajarilmagan topshiriq. */
export interface Tuzatish { bid: string; topshiriq: string }

export type BolimTuri = "kirish" | "paragraf" | "bobxulosa" | "xulosa" | "ilova";
export type BolimHolati = "kutmoqda" | "yozilmoqda" | "tayyor" | "xato";

export interface Bolim {
  id: string;
  tur: BolimTuri;
  bob: number;
  raqam: string;
  sarlavha: string;
  vazifa: string;
  bet: number;
  matn: string;
  /** Yozish uzilib qolsa, shu yerdan davom etadi. */
  qoralama: string;
  qisqacha: string;
  holat: BolimHolati;
  xato: string;
  /** Kod matni -> ishga tushirish natijasi */
  natijalar: Record<string, Natija>;
  tarix?: Versiya[];
}

export type IshHolati = "reja-kutmoqda" | "reja-tayyor" | "yozilmoqda" | "toxtagan" | "tayyor";

export interface Ish {
  id: string;
  yaratilgan: number;
  yangilangan: number;
  holat: IshHolati;
  malumot: Malumot;
  reja: Reja | null;
  manbalar: Manba[];
  manbaIzlandi: boolean;
  bolimlar: Bolim[];
  rasmlar: Record<string, string>;
  tokenKirish: number;
  tokenChiqish: number;
  jurnal: { vaqt: number; matn: string }[];
  tuzatishlar?: Tuzatish[];
  /** AI izohlarning qaysi qismini bajara olmasligini tushuntiradi. */
  tuzatishEslatma?: string;
}

export type ProvayderTuri = "claude" | "gemini" | "openrouter" | "moslashuvchan";
export interface Provayder {
  id: string;
  tur: ProvayderTuri;
  kalit: string;
  model: string;
  manzil: string;
  yoqilgan: boolean;
  /** 1 million token narxi, dollarda. Smeta uchun; bo'sh bo'lsa narx ko'rsatilmaydi. */
  narxKirish?: number;
  narxChiqish?: number;
}

export interface Sozlama {
  provayderlar: Provayder[];
  tuzilishQoidasi: string;
  uslubQoidasi: string;
  kodniIshgaTushir: boolean;
  oxirgiMalumot: Partial<Malumot>;
  /** BMI sozlamalari kurs ishinikidan alohida saqlanadi. */
  bmiTuzilishQoidasi: string;
  oxirgiBmi: Partial<Malumot>;
}

export const yangiId = () => crypto.randomUUID();
