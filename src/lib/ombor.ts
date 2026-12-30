// Hamma ma'lumot shu brauzerning IndexedDB bazasida. Serverga hech narsa yuborilmaydi (AI va manba qidiruvidan tashqari).
import { openDB } from "idb";
import tuzilish from "../kontekst/tuzilish.md?raw";
import bmiTuzilish from "../kontekst/bmi-tuzilish.md?raw";
import uslub from "../kontekst/uslub.md?raw";
import { PROVAYDER } from "./ai";
import type { Ish, Provayder, ProvayderTuri, Sozlama } from "./turlar";

let ochilgan: ReturnType<typeof openDB> | undefined;
const baza = () => (ochilgan ??= openDB("kurs-ishi", 1, { upgrade(d) { d.createObjectStore("ishlar", { keyPath: "id" }); d.createObjectStore("sozlama"); } }));

const prov = (tur: ProvayderTuri): Provayder => ({ id: tur, tur, kalit: "", model: PROVAYDER[tur].model, manzil: "", yoqilgan: true, ...PROVAYDER[tur].narx });
export const ASL_QOIDA = { tuzilishQoidasi: tuzilish, uslubQoidasi: uslub, bmiTuzilishQoidasi: bmiTuzilish };
const ASL: Sozlama = { provayderlar: (["gemini", "openrouter"] as const).map(prov), ...ASL_QOIDA, kodniIshgaTushir: true, oxirgiMalumot: {}, oxirgiBmi: {} };

type Tinglovchi = () => void;
const tinglovchilar = new Set<Tinglovchi>();
let holat: { ishlar: Ish[]; sozlama: Sozlama; tayyor: boolean } = { ishlar: [], sozlama: ASL, tayyor: false };
const xabar = (y: Partial<typeof holat>) => { holat = { ...holat, ...y }; tinglovchilar.forEach((t) => t()); };

export const ombor = {
  obuna: (t: Tinglovchi) => { tinglovchilar.add(t); return () => { tinglovchilar.delete(t); }; },
  holat: () => holat,
  ish: (id: string) => holat.ishlar.find((i) => i.id === id),

  async yukla() {
    const d = await baza();
    const [ishlar, s] = await Promise.all([d.getAll("ishlar") as Promise<Ish[]>, d.get("sozlama", "asosiy") as Promise<Sozlama | undefined>]);
    // Sahifa yozish paytida yopilgan bo'lsa, ish "to'xtagan" bo'lib ochiladi va davom ettiriladi.
    for (const i of ishlar) {
      if (i.holat === "yozilmoqda") i.holat = "toxtagan";
      for (const b of i.bolimlar) if (b.holat === "yozilmoqda") b.holat = "kutmoqda";
    }
    // Olib tashlangan provayderlar (Claude API, OpenAI formati) eski sozlamalarda qolgan bo'lishi mumkin.
    if (s) s.provayderlar = s.provayderlar.filter((p) => p.tur in PROVAYDER);
    // Eski standart: bitta modelga tayanish. U band bo'lsa, ish to'xtab qolardi.
    for (const p of s?.provayderlar ?? []) if (p.tur === "gemini" && p.model === "gemini-flash-latest") p.model = PROVAYDER.gemini.model;
    // openrouter/free har so'rovda tasodifiy model beradi, o'zbekchasi yaroqsizlari ham tushadi.
    for (const p of s?.provayderlar ?? []) if (p.tur === "openrouter" && p.model === "openrouter/free") p.model = PROVAYDER.openrouter.model;
    // Narx maydoni keyin qo'shilgan: eski sozlamalarga standart qiymat beriladi.
    for (const p of s?.provayderlar ?? []) if (p.narxKirish === undefined && p.model === PROVAYDER[p.tur].model) Object.assign(p, PROVAYDER[p.tur].narx);
    xabar({ ishlar: ishlar.sort((a, b) => b.yaratilgan - a.yaratilgan), sozlama: { ...ASL, ...s }, tayyor: true });
    navigator.storage?.persist?.().catch(() => {});
  },

  /** Xotirada darhol, bazada shu zahoti yangilaydi. */
  async saqla(id: string, ozgar: (i: Ish) => Ish) {
    const eski = this.ish(id);
    if (!eski) return;
    const yangi = { ...ozgar(eski), yangilangan: Date.now() };
    xabar({ ishlar: holat.ishlar.map((i) => (i.id === id ? yangi : i)) });
    await (await baza()).put("ishlar", yangi);
  },
  async qosh(i: Ish) { xabar({ ishlar: [i, ...holat.ishlar.filter((x) => x.id !== i.id)] }); await (await baza()).put("ishlar", i); },
  async ochir(id: string) { xabar({ ishlar: holat.ishlar.filter((i) => i.id !== id) }); await (await baza()).delete("ishlar", id); },
  async sozla(y: Partial<Sozlama>) { const s = { ...holat.sozlama, ...y }; xabar({ sozlama: s }); await (await baza()).put("sozlama", s, "asosiy"); },
};
