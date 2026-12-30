// Adabiyotlar AI xotirasidan emas, haqiqiy kataloglardan olinadi: Crossref (maqolalar) va Open Library (kitoblar).
import { yangiId, type Manba, type Reja } from "./turlar";

const soz = (s: string) => new Set(s.toLowerCase().normalize("NFKD").match(/[\p{L}\p{N}]{3,}/gu) ?? []);
/** a so'zlarining qancha qismi b da uchraydi (0..1) */
export function oxshash(a: string, b: string): number {
  const x = soz(a), y = soz(b);
  if (!x.size) return 0;
  return [...x].filter((s) => y.has(s)).length / x.size;
}
const toza = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\$[rl]quot\$/g, "’").replace(/\s+/g, " ").trim();

/** Katalogda ba'zi familiyalar bosh harflarda turadi: ABELL → Abell */
const familiya = (s: string) => (/^\p{Lu}{4,}$/u.test(s) ? s[0] + s.slice(1).toLowerCase() : s);

/** Bepul kataloglar ba'zan ulanishni uzadi yoki tez-tez so'rovni rad etadi, shuning uchun uch marta urinadi. */
async function json(url: string, signal: AbortSignal) {
  for (let n = 0; ; n++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (n >= 2 || signal.aborted) throw e;
      await new Promise((ok) => setTimeout(ok, 1500 * (n + 1)));
    }
  }
}

export function crossrefMatn(m: any): string | null {
  const nom = toza(m.title?.[0] ?? ""), yil = m.issued?.["date-parts"]?.[0]?.[0];
  const mual = (m.author ?? []).filter((a: any) => a.family).map((a: any) => `${familiya(toza(a.family))} ${(a.given ?? "").split(/[\s.-]+/).filter(Boolean).map((g: string) => g[0].toUpperCase() + ".").join("")}`.trim());
  if (!nom || !yil || !mual.length) return null;
  const kim = mual.length > 3 ? `${mual.slice(0, 3).join(", ")} et al.` : mual.join(", ");
  const jurnal = toza(m["container-title"]?.[0] ?? "");
  const joy = jurnal ? ` // ${jurnal}. ${yil}.` : ` — ${m.publisher ? toza(m.publisher) + ", " : ""}${yil}.`;
  return `${kim.replace(/\.$/, "")}. ${nom.replace(/\.$/, "")}${joy}${m.volume ? ` Vol. ${m.volume}` : ""}${m.issue ? `, No. ${m.issue}` : ""}${m.volume || m.issue ? "." : ""}${m.page ? ` P. ${m.page}.` : ""}${m.DOI ? ` DOI: ${m.DOI}` : ""}`;
}

const kitobMatn = (d: any) => `${d.author_name.slice(0, 3).join(", ")}. ${d.title}. — ${d.publisher?.[0] ? d.publisher[0] + ", " : ""}${d.first_publish_year}.`;

/** Bir vaqtda ko'pi bilan uchta so'rov: tez, lekin bepul kataloglarni qiynamaydi. */
async function parallel<T>(v: T[], f: (x: T) => Promise<void>) {
  const navbat = [...v];
  await Promise.all([1, 2, 3].map(async () => { for (let x = navbat.shift(); x !== undefined; x = navbat.shift()) await f(x); }));
}

export async function manbaIzla(reja: Reja, signal: AbortSignal, xabar: (s: string) => void, soni = { kitob: 14, maqola: 8 }): Promise<Manba[]> {
  const topildi = new Map<string, Manba>();
  const qosh = (matn: string, havola: string) => {
    const k = matn.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").slice(0, 70);
    if (!topildi.has(k)) topildi.set(k, { id: yangiId(), matn, havola, tur: "topilgan" });
  };
  const xato = { kitob: 0, maqola: 0 };
  // Katalogda kitobning quyi sarlavhasi ko'pincha yozilmaydi, shuning uchun o'xshashlik ikki tomonga tekshiriladi.
  await parallel(reja.kitoblar.slice(0, soni.kitob), async (k) => {
    try {
      const muallif = k.muallif.split(",")[0].replace(/\b\p{Lu}\./gu, "").trim();
      const j = await json(`https://openlibrary.org/search.json?${new URLSearchParams({ title: k.nomi, author: muallif, limit: "3", fields: "title,author_name,first_publish_year,publisher,key" })}`, signal);
      const d = j.docs?.find((d: any) => d.author_name?.length && d.first_publish_year && Math.max(oxshash(k.nomi, d.title), oxshash(d.title, k.nomi)) >= 0.6 && oxshash(muallif, d.author_name.join(" ")) > 0);
      if (d) qosh(kitobMatn(d), `https://openlibrary.org${d.key}`);
    } catch { xato.kitob++; }
  });
  await parallel(reja.qidiruv.slice(0, soni.maqola), async (s) => {
    try {
      const j = await json(`https://api.crossref.org/works?${new URLSearchParams({ "query.bibliographic": s, rows: "12", select: "title,author,issued,container-title,publisher,DOI,volume,issue,page,type" })}`, signal);
      for (const m of j.message.items) {
        const matn = crossrefMatn(m);
        if (matn && oxshash(s, m.title[0]) >= 0.3) qosh(matn, `https://doi.org/${m.DOI}`);
      }
    } catch { xato.maqola++; }
  });
  if (signal.aborted) return [];
  if (xato.kitob) xabar(`Open Library: ${xato.kitob} ta so'rov javobsiz qoldi`);
  if (xato.maqola) xabar(`Crossref: ${xato.maqola} ta so'rov javobsiz qoldi`);
  return [...topildi.values()];
}

export const qoldaManbalar = (matn: string): Manba[] =>
  matn.split("\n").map((q) => q.replace(/^\s*(?:\d+[.)]|[-•])\s*/, "").trim()).filter(Boolean)
    .map((q) => ({ id: yangiId(), matn: q, havola: q.match(/https?:\/\/\S+/)?.[0] ?? "", tur: "qolda" }));

/** Manbani almashtirish uchun: bitta so'rov bo'yicha ikkala katalogdan qidiradi. */
export async function katalogIzla(sorov: string, signal: AbortSignal): Promise<Manba[]> {
  const [maqola, kitob] = await Promise.allSettled([
    json(`https://api.crossref.org/works?${new URLSearchParams({ "query.bibliographic": sorov, rows: "8", select: "title,author,issued,container-title,publisher,DOI,volume,issue,page,type" })}`, signal),
    json(`https://openlibrary.org/search.json?${new URLSearchParams({ q: sorov, limit: "8", fields: "title,author_name,first_publish_year,publisher,key" })}`, signal),
  ]);
  if (maqola.status === "rejected" && kitob.status === "rejected") throw new Error("Kataloglar javob bermadi, birozdan keyin urinib ko'ring.");
  const v: Manba[] = [];
  if (kitob.status === "fulfilled") for (const d of kitob.value.docs ?? []) {
    if (d.author_name?.length && d.first_publish_year) v.push({ id: yangiId(), matn: kitobMatn(d), havola: `https://openlibrary.org${d.key}`, tur: "topilgan" });
  }
  if (maqola.status === "fulfilled") for (const m of maqola.value.message.items) {
    const matn = crossrefMatn(m);
    if (matn) v.push({ id: yangiId(), matn, havola: `https://doi.org/${m.DOI}`, tur: "topilgan" });
  }
  return v;
}
