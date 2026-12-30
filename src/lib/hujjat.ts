// Ishni yagona, raqamlangan elementlar ro'yxatiga yig'adi.
// Ko'rinish, Word eksport va bet hisoblash — uchalasi shu ro'yxatdan foydalanadi.
import type { Bolim, Format, Ish } from "./turlar";
import { ichkiAjrat, oddiyMatn, tahlil, tutuq, type Ichki } from "./tahlil";
import { GRAFIK_BOY, GRAFIK_EN, grafikSvg, type Grafik } from "./grafik";
import { sxemaSvg } from "./sxema";
import { svgOlcham } from "./svg";
import { TIL, TIL_BMI, type Til } from "./til";
import type { IshTuri } from "./turi";

export type Element =
  /** varaq: sarlavha butun varaqda yolg'iz turadi (BMI: ILOVALAR) */
  | { t: "h1"; v: string; yangiBet: boolean; varaq?: boolean }
  /** ilova: o'ng chetda, yangi betdan (BMI: 1-ilova) */
  | { t: "h2"; v: string; ilova?: boolean }
  | { t: "h3"; v: Ichki[] }
  | { t: "abzats"; v: Ichki[] }
  | { t: "royxat"; tartibli: boolean; v: Ichki[][] }
  | { t: "jadval"; v: Ichki[][][] }
  | { t: "kod"; v: string; til: string }
  | { t: "formula"; v: string; raqam?: string }
  | { t: "joy"; nom: string; izoh: string; yozuv: string }
  | { t: "nom"; v: string }
  | { t: "imzo"; chap: string; ong: string }
  | { t: "svg"; v: string }
  | { t: "rasm"; v: string }
  | { t: "yozuv"; v: string; joy: "jadval" | "listing" | "rasm"; n: string }
  | { t: "manbalar"; v: string[] };

const RIM = ["", "I", "II", "III", "IV", "V", "VI"];
export const bobNomi = (n: number, nom: string, til: Til = "uz") => TIL[til].bob(RIM[n], tutuq(nom, til).toUpperCase());

export interface Sanoq { bob: string; jadval: number; listing: number; rasm: number; formula: number }
export const yangiSanoq = (bob = ""): Sanoq => ({ bob, jadval: 0, listing: 0, rasm: 0, formula: 0 });
type Tur = "rasm" | "jadval" | "listing" | "formula";
// Model "rasm" o'rniga sxema, skrinshot yoki grafik deb ham yozadi: hammasi rasm sanog'ida.
const ISHORA = /\{(keyingi|oldingi) (rasm|jadval|listing|formula|sxema|skrinshot|grafik|chizma|diagramma)\}/gi;

export function bolimElementlari(b: Bolim, ish: Pick<Ish, "rasmlar"> & { malumot?: { til?: Til; tur?: IshTuri } }, s: Sanoq): Element[] {
  const til = ish.malumot?.til ?? "uz", y = TIL[til];
  const bmi = ish.malumot?.tur === "bmi", yb = TIL_BMI[til];
  const e: Element[] = [];
  // {keyingi rasm} kabi ishoralar avval raqamga bog'lanadi, bo'lim oxirida shunday raqam haqiqatan borligi tekshirilib, matnga aylanadi.
  const ishora = (v: Ichki[]): Ichki[] => v.map((i) => (i.t === "matn" && i.v.includes("{") ? { ...i, v: i.v.replace(ISHORA, (_, k: string, x: string) => { const t = (/^(jadval|listing|formula)$/i.test(x) ? x.toLowerCase() : "rasm") as Tur, k1 = /^k/i.test(k) ? 1 : 0; return `\u0001${t}:${s[t] + k1}:${k1}\u0001`; }) } : i));
  const yech = (v: Ichki[]): Ichki[] => v.map((i) => (i.t === "matn" && i.v.includes("\u0001") ? { ...i, v: i.v.replace(/\u0001(\w+):(\d+):(\d)\u0001/g, (_, t: Tur, n: string, k: string) => (+n >= 1 && +n <= s[t] ? yb.havola(t, s.bob + n) : yb.havolasiz(t, k === "1"))) } : i));
  const yozuv = (joy: "jadval" | "listing" | "rasm", nom: string): Element => { const n = `${s.bob}${++s[joy]}`; return { t: "yozuv", joy, n, v: `${y[joy](n)}. ${nom}` }; };
  const rasmYozuv = (nom: string) => e.push(yozuv("rasm", tutuq(nom, til)));
  // AI bo'lim nomini matn boshida takrorlab qo'ysa ("Xulosa", "Ilova: ..."), tashlab yuboriladi.
  const toza = (v: string) => tutuq(v, til).toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").replace(/^\d+/, "");
  const ortiqcha = (v: string) => toza(v) === toza(b.sarlavha) || (b.tur === "ilova" && /^\s*(ilova|приложение|appendix)/i.test(v) && v.length < 250);
  for (const xom of tahlil(b.matn, til)) {
    const x = xom.t === "sarlavha" || xom.t === "abzats" ? { ...xom, v: ishora(xom.v) } : xom.t === "royxat" ? { ...xom, v: xom.v.map(ishora) } : xom.t === "jadval" ? { ...xom, v: xom.v.map((r) => r.map(ishora)) } : xom;
    switch (x.t) {
      case "sarlavha": {
        if (!e.length && ortiqcha(oddiyMatn(x.v))) break;
        e.push({ t: "h3", v: x.v });
        break;
      }
      case "abzats": if (e.length || !ortiqcha(oddiyMatn(x.v))) e.push({ t: "abzats", v: x.v }); break;
      case "royxat": e.push(x); break;
      case "formula": e.push(bmi && b.tur === "paragraf" ? { ...x, raqam: `(${s.bob}${++s.formula})` } : x); break;
      case "jadval":
        e.push(yozuv("jadval", x.nom), { t: "jadval", v: x.v });
        break;
      case "sxema": e.push({ t: "svg", v: sxemaSvg(x.s) }); rasmYozuv(x.s.nom); break;
      case "svg": e.push({ t: "svg", v: x.v }); rasmYozuv(x.nom); break;
      case "joy": e.push({ t: "joy", nom: x.nom, izoh: x.izoh, yozuv: yb.skrinshot }); rasmYozuv(x.nom); break;
      case "grafik": e.push({ t: "svg", v: grafikSvg(x.g as Grafik, til) }); rasmYozuv(x.g.nom); break;
      case "rasm":
        if (ish.rasmlar[x.id]) { e.push({ t: "rasm", v: ish.rasmlar[x.id] }); rasmYozuv(x.nom); }
        break;
      case "kod": {
        if (x.nom) e.push(yozuv("listing", x.nom));
        e.push({ t: "kod", v: x.v, til: x.til });
        const n = b.natijalar[x.v];
        if (n && !n.xato) {
          if (n.chiqish.trim()) {
            e.push({ t: "abzats", v: ichkiAjrat(`**${y.natija}**`, til) }, { t: "kod", v: n.chiqish.trimEnd(), til: "natija" });
          }
          for (const r of n.rasmlar) { e.push({ t: "rasm", v: r }); rasmYozuv(x.nom ? `${x.nom}: ${y.grafik.toLowerCase()}` : y.grafik); }
          if (n.izoh) for (const a of n.izoh.split(/\n{2,}/)) e.push({ t: "abzats", v: ichkiAjrat(a.trim(), til) });
        }
      }
    }
  }
  return e.map((x) => (x.t === "h3" || x.t === "abzats" ? { ...x, v: yech(x.v) } : x.t === "royxat" ? { ...x, v: x.v.map(yech) } : x.t === "jadval" ? { ...x, v: x.v.map((r) => r.map(yech)) } : x));
}

/** BMI hujjati: bob xulosalari, "N BOB" sarlavhalari, imzo va alohida betli ilovalar bilan. */
function bmiHujjat(ish: Ish): Element[] {
  const e: Element[] = [], til = ish.malumot.til ?? "uz", y = TIL[til], yb = TIL_BMI[til];
  const katta = (s: string) => tutuq(s, til).toUpperCase();
  const qosh = (b: Bolim, s: Sanoq) => { for (const x of bolimElementlari(b, ish, s)) e.push(x); };
  const bir = (...tur: Bolim["tur"][]) => ish.bolimlar.filter((b) => tur.includes(b.tur));
  for (const b of bir("kirish")) { e.push({ t: "h1", v: katta(y.kirish), yangiBet: true }); qosh(b, yangiSanoq()); }
  let joriy = 0, sanoq = yangiSanoq();
  for (const b of bir("paragraf", "bobxulosa")) {
    if (b.bob !== joriy) {
      joriy = b.bob; sanoq = yangiSanoq(`${joriy}.`);
      e.push({ t: "h1", v: yb.bob(RIM[joriy], katta(ish.reja?.boblar[joriy - 1]?.nomi ?? "")), yangiBet: true });
    }
    e.push({ t: "h2", v: tutuq(b.raqam ? `${b.raqam}. ${b.sarlavha}` : b.sarlavha, til) });
    qosh(b, sanoq);
  }
  for (const b of bir("xulosa")) {
    e.push({ t: "h1", v: katta(y.xulosa), yangiBet: true }); qosh(b, yangiSanoq());
    if (b.matn) e.push({ t: "imzo", chap: `«___» __________ ${yb.sana}`, ong: `${yb.bitiruvchi}: ______________ ${tutuq(ish.malumot.talaba, til)}` });
  }
  if (ish.manbalar.length) e.push({ t: "h1", v: katta(yb.adabiyot), yangiBet: true }, { t: "manbalar", v: ish.manbalar.map((m) => m.matn) });
  const ilovalar = bir("ilova");
  if (ilovalar.length) e.push({ t: "h1", v: katta(yb.ilovalar), yangiBet: true, varaq: true });
  sanoq = yangiSanoq("I.");
  ilovalar.forEach((b, i) => {
    e.push({ t: "h2", v: yb.ilova(i + 1), ilova: true }, { t: "nom", v: tutuq(b.sarlavha, til) });
    qosh(b, sanoq);
  });
  return e;
}

export function hujjat(ish: Ish): Element[] {
  if (ish.malumot.tur === "bmi") return bmiHujjat(ish);
  const e: Element[] = [];
  const til = ish.malumot.til ?? "uz", y = TIL[til];
  const bir = (tur: Bolim["tur"]) => ish.bolimlar.filter((b) => b.tur === tur);
  const qosh = (b: Bolim, s: Sanoq) => { for (const x of bolimElementlari(b, ish, s)) e.push(x); };
  const yangi = yangiSanoq;
  for (const b of bir("kirish")) { e.push({ t: "h1", v: y.kirish.toUpperCase(), yangiBet: true }); qosh(b, yangi("")); }
  let joriy = 0, sanoq = yangi("");
  for (const b of bir("paragraf")) {
    if (b.bob !== joriy) {
      joriy = b.bob; sanoq = yangi(`${joriy}.`);
      e.push({ t: "h1", v: bobNomi(joriy, ish.reja?.boblar[joriy - 1]?.nomi ?? "", til), yangiBet: true });
    }
    e.push({ t: "h2", v: `${b.raqam}. ${tutuq(b.sarlavha, til).toUpperCase()}` });
    qosh(b, sanoq);
  }
  for (const b of bir("xulosa")) { e.push({ t: "h1", v: y.xulosa.toUpperCase(), yangiBet: true }); qosh(b, yangi("")); }
  if (ish.manbalar.length) {
    e.push({ t: "h1", v: y.adabiyot.toUpperCase(), yangiBet: true }, { t: "manbalar", v: ish.manbalar.map((m) => m.matn) });
  }
  for (const b of bir("ilova")) { e.push({ t: "h1", v: y.ilova.toUpperCase(), yangiBet: true }); qosh(b, yangi("I.")); }
  return e;
}

export const QOGOZ = { A4: [595.3, 841.9], Letter: [612, 792] } as const;
/** chap, o'ng, yuqori, past (pt) */
export const HOSHIYA = { muqova: [85, 28.35, 70.9, 70.9], teng: [72, 72, 72, 72], standart: [85, 42.5, 56.7, 56.7], qardu: [85, 28.35, 56.7, 70.9] } as const;
/** Skrinshot uchun qoldiriladigan ramka balandligi (pt) */
export const JOY_BOY = 210;
/** Chizmaning varaqdagi eng katta balandligi (pt). Grafik va rasmlarga 380, tik blok-sxemalarga ko'proq joy kerak. */
export const RASM_BOY = 380, SXEMA_BOY = 540;

/** Betlar sonini taxminlaydi. Aniq son Word'da ma'lum bo'ladi, farq odatda 1-3 bet. */
export function betHisob(elementlar: Element[], f: Format): { bet: number; sarlavhaBeti: number[] } {
  const [w, h] = QOGOZ[f.qogoz], [ch, ong, yu, pa] = HOSHIYA[f.hoshiya];
  const en = w - ch - ong, boy = h - yu - pa;
  const satr = f.olcham * 1.15 * f.interval;
  const belgi = en / (f.olcham * 0.455);
  const satrlar = (n: number, sigim = belgi) => Math.max(1, Math.ceil(n / sigim));
  let y = 0, bet = 1;
  const sarlavhaBeti: number[] = [];
  const oqim = (n: number) => { y += n; while (y > boy) { y -= boy; bet++; } };
  const butun = (n: number) => { const k = Math.min(n, boy); if (y + k > boy) { bet++; y = 0; } y += k; };
  elementlar.forEach((e, i) => {
    switch (e.t) {
      case "h1":
        if (e.yangiBet && (i > 0 || y > 0)) { bet++; y = 0; }
        sarlavhaBeti.push(bet);
        oqim(satrlar(e.v.length * 1.35) * satr + 12);
        if (e.varaq) y = boy;
        break;
      case "h2":
        if (y + satr * 3 > boy || (e.ilova && y > 0)) { bet++; y = 0; }
        sarlavhaBeti.push(bet);
        oqim(satrlar(e.v.length * 1.1) * satr + 20);
        break;
      case "h3": butun(satr * 2 + 12); y -= satr; break;
      case "abzats": oqim(satrlar(oddiyMatn(e.v).length + 6) * satr); break;
      case "royxat": for (const q of e.v) oqim(satrlar(oddiyMatn(q).length, belgi * 0.88) * satr); break;
      case "manbalar": for (const q of e.v) oqim(satrlar(q.length, belgi * 0.92) * satr); break;
      case "formula": butun(satr * (/\\frac|\\int|\\sum|\\begin/.test(e.v) ? 1.9 : 1.1)); break;
      case "yozuv": oqim(satr + 6); break;
      case "kod": for (const q of e.v.split("\n")) oqim(satrlar(q.length, en / 6) * 11.4); y += 12; break;
      case "jadval": {
        const n = e.v[0].length;
        for (const r of e.v) butun(Math.max(...r.map((k) => satrlar(oddiyMatn(k).length, (en / n - 11) / 5.6))) * 16 + 2);
        y += 8;
        break;
      }
      case "joy": butun(JOY_BOY + 10); break;
      case "nom": oqim(satrlar(e.v.length * 1.1) * satr + 8); break;
      case "imzo": oqim(satr + 24); break;
      case "svg": {
        const o = svgOlcham(e.v);
        butun(o.en === GRAFIK_EN && o.boy === GRAFIK_BOY ? en * 0.56 : Math.min(SXEMA_BOY, (en * 0.92 * o.boy) / o.en) + 8);
        break;
      }
      case "rasm": butun(en * 0.56); break;
    }
  });
  return { bet, sarlavhaBeti };
}

/** Mundarija (va titul) bilan birga taxminiy umumiy bet soni. */
export const jamiBet = (ish: Ish) => {
  const e = hujjat(ish);
  // Mundarija va (yoqilgan bo'lsa) titul
  return e.length ? betHisob(e, ish.malumot.format).bet + (ish.malumot.format.titul ? 2 : 1) : 0;
};
export const bolimBeti = (b: Bolim, ish: Ish) => {
  const e = bolimElementlari(b, ish, yangiSanoq());
  if (!e.length) return 0;
  // Bir bet ichidagi ulushni ham bilish uchun elementlar 10 marta takrorlanib, o'rtachasi olinadi.
  const kop = Array.from({ length: 10 }, () => e).flat();
  return Math.round(betHisob(kop, ish.malumot.format).bet) / 10;
};
