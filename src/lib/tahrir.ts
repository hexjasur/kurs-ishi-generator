// Tayyor ish ustidagi amallar: parchalar, havolalarni qayta raqamlash, bo'lim tarixi, tekshiruv va smeta.
import { bolimBeti, hujjat, jamiBet } from "./hujjat";
import { oddiyMatn, tahlil } from "./tahlil";
import { TIL_BMI } from "./til";
import { ishTuri, TUR, type IshTuri } from "./turi";
import type { Bolim, Ish, Versiya } from "./turlar";

export const MIN_BET = TUR.kurs.minBet, MAX_BET = TUR.kurs.maxBet, MIN_MANBA = TUR.kurs.minManba;
/** Kichik hajmli (namuna) ishlarga talab ham mos kamayadi. */
export const kerakManba = (bet: number, tur: IshTuri = "kurs") => (bet < TUR[tur].minBet ? 8 : TUR[tur].minManba);
export const chegara = (bet: number, tur: IshTuri = "kurs"): [number, number] => (bet < TUR[tur].minBet ? [Math.round(bet * 0.75), Math.round(bet * 1.35)] : [TUR[tur].minBet, TUR[tur].maxBet]);

/** Matnni bo'sh qatorlar bo'yicha parchalarga bo'ladi. Kod va formula bloki, hamda sarlavha-yozuv o'z davomidan ajralmaydi. */
export function parchalar(matn: string): string[] {
  const v: string[] = [];
  let joriy: string[] = [], kod = false, formula = false;
  const yop = () => { if (joriy.length) v.push(joriy.join("\n")); joriy = []; };
  for (const q of matn.replace(/\r/g, "").split("\n")) {
    if (/^\s*```/.test(q)) kod = !kod;
    else if (!kod) {
      if ((q.match(/\$\$/g)?.length ?? 0) % 2) formula = !formula;
      else if (/^\s*\\\[/.test(q) && !q.includes("\\]")) formula = true;
      else if (formula && q.includes("\\]")) formula = false;
    }
    if (!q.trim() && !kod && !formula) yop(); else joriy.push(q);
  }
  yop();
  const b: string[] = [];
  let oldi = "";
  for (const p of v) {
    if (!p.includes("\n") && /^\s*(#{1,6}\s|\*{0,2}(Jadval|Listing|Rasm):)/.test(p)) { oldi += p + "\n\n"; continue; }
    b.push(oldi + p); oldi = "";
  }
  if (oldi) b.push(oldi.trim());
  return b;
}

const HIMOYA = /(```[\s\S]*?```|`[^`]*`|\$\$[\s\S]*?\$\$|\$[^$\n]*\$)/;
const HAVOLA = /(\s?)\[(\d{1,3}(?:\s*[,;–-]\s*\d{1,3})*)\](?!\()/g;

/** "1, 3-5" → [1,3,4,5] */
const raqamlar = (s: string) => s.split(/\s*[,;]\s*/).flatMap((q) => {
  const [a, b = a] = q.split(/\s*[–-]\s*/).map(Number);
  return Array.from({ length: Math.max(1, Math.min(b - a + 1, 60)) }, (_, i) => a + i);
});

/** Matndagi [n] havolalarni yangi raqamlarga o'tkazadi; null qaytgani o'chiriladi. Kod va formulaga tegmaydi. */
export function havolaKochir(s: string, f: (n: number) => number | null): string {
  return s.split(HIMOYA).map((q, i) => (i % 2 ? q : q.replace(HAVOLA, (_, b: string, r: string) => {
    const y = [...new Set(raqamlar(r).map(f).filter((n): n is number => n !== null))];
    return y.length ? `${b}[${y.join(", ")}]` : "";
  }))).join("");
}

export const havolalar = (s: string) => new Set(s.split(HIMOYA).filter((_, i) => !(i % 2)).flatMap((q) => [...q.matchAll(HAVOLA)].flatMap((m) => raqamlar(m[2]))));

/** Manbani o'chiradi va barcha bo'limlardagi (tarixdagilarini ham) havolalarni qayta raqamlaydi. */
export function manbaOchir(ish: Ish, manbaId: string): Ish {
  const k = ish.manbalar.findIndex((m) => m.id === manbaId) + 1;
  if (!k) return ish;
  const f = (s: string) => havolaKochir(s, (n) => (n === k ? null : n > k ? n - 1 : n));
  return {
    ...ish, manbalar: ish.manbalar.filter((m) => m.id !== manbaId),
    bolimlar: ish.bolimlar.map((b) => ({ ...b, matn: f(b.matn), qoralama: f(b.qoralama), qisqacha: f(b.qisqacha), tarix: b.tarix?.map((v) => ({ ...v, matn: f(v.matn), qisqacha: f(v.qisqacha) })) })),
  };
}

export const TARIX_SONI = 10;
/** Bo'limning hozirgi holatini tarixga qo'shib, yangi tarixni qaytaradi. Eng yangisi boshida. */
export function tarixga(b: Bolim, sabab: string): Versiya[] {
  const t = b.tarix ?? [];
  if (!b.matn.trim() || t[0]?.matn === b.matn) return t;
  return [{ vaqt: Date.now(), sabab, matn: b.matn, qisqacha: b.qisqacha, natijalar: b.natijalar }, ...t].slice(0, TARIX_SONI);
}

/** Eski variantni qaytaradi; hozirgisi tarixga tushadi, shuning uchun yo'qolmaydi. */
export function tiklash(b: Bolim, n: number): Bolim {
  const v = b.tarix?.[n];
  if (!v) return b;
  const tarix = tarixga({ ...b, tarix: b.tarix!.filter((_, i) => i !== n) }, "Tiklashdan oldingi variant");
  return { ...b, matn: v.matn, qisqacha: v.qisqacha, natijalar: v.natijalar, tarix, qoralama: "", holat: "tayyor", xato: "" };
}

export interface Joy { bolim: Bolim; nom: string; izoh: string; manba: string }
/** Hali rasm qo'yilmagan skrinshot joylari. */
export const skrinshotJoylari = (ish: Ish): Joy[] =>
  ish.bolimlar.flatMap((bolim) => tahlil(bolim.matn, ish.malumot.til).flatMap((x) => (x.t === "joy" ? [{ bolim, nom: x.nom, izoh: x.izoh, manba: x.manba }] : [])));

/** Skrinshot joyini rasm bilan almashtiradi. rasmId bo'lmasa, joy o'chiriladi. */
export function joyToldir(matn: string, manba: string, rasm?: { id: string; nom: string }): string {
  const n = matn.split("\n"), k = n.findIndex((q) => q.replace(/\r$/, "") === manba);
  if (k < 0) return matn;
  if (rasm) n[k] = `![${rasm.nom.replace(/[[\]]/g, "")}](rasm:${rasm.id})`; else n.splice(k, 1);
  return n.join("\n").replace(/\n{3,}/g, "\n\n");
}

/** BMI'ga xos tekshiruvlar: tuzilish, skrinshot joylari, rasm va jadvallarga matnda ishora. */
/**
 * Matnda tilga olinmagan rasm va jadvalga ishora qo'shadi: undan oldingi abzats oxiriga "({keyingi rasm})" yoziladi.
 * "Quyidagi sxemada" kabi raqamsiz iboralar ham ishoraga aylanadi. Kod va formulaga tegilmaydi.
 */
export function ishoraTola(s: string): string {
  const q = s.split(HIMOYA).map((x, i) => (i % 2 ? x : x.replace(/(?<![{\p{L}])(keyingi|quyidagi|oldingi|yuqoridagi)\s+(jadval|rasm|sxema|listing|grafik|diagramma)(?=(?:da|dan|ga|ni|ning)?(?![\p{L}'’ʻ]))/giu,
    (_, k: string, t: string) => `{${/^[kq]/i.test(k) ? "keyingi" : "oldingi"} ${/^(jadval|listing)$/i.test(t) ? t.toLowerCase() : "rasm"}}`))).join("").split("\n");
  const narsa: { t: "rasm" | "jadval"; bosh: number; oxir: number }[] = [], abzats: number[] = [];
  for (let n = 0; n < q.length; n++) {
    const v = q[n].trim(), bosh = n;
    if (/^Rasm:/i.test(v)) { let k = n + 1; while (k < q.length && !q[k].trim()) k++; if (/^```/.test(q[k]?.trim() ?? "")) n = k; }
    const f = q[n].trim().match(/^```(\w*)/);
    if (f) {
      while (++n < q.length && !/^```\s*$/.test(q[n].trim()));
      if (/^(sxema|svg|grafik)$/.test(f[1])) narsa.push({ t: "rasm", bosh, oxir: n });
    } else if (/^\[(Skrinshot|Rasm)\s*:/i.test(v)) narsa.push({ t: "rasm", bosh, oxir: n });
    else if (/^Jadval:/i.test(v)) narsa.push({ t: "jadval", bosh, oxir: n });
    else if (v.startsWith("$$")) { if (!/^\$\$.+\$\$/.test(v)) while (++n < q.length && !q[n].includes("$$")); }
    else if (/^[\p{L}\p{N}*`"“«(\[{$]/u.test(v) && !/^(Listing:|\d+[.)]\s)/i.test(v)) abzats.push(n);
  }
  for (const [n, x] of narsa.entries()) {
    const oldin = narsa.slice(0, n).findLast((y) => y.t === x.t)?.oxir ?? -1, keyin = narsa.slice(n + 1).find((y) => y.t === x.t)?.bosh ?? q.length;
    const bor = (a: number, b: number, k: string) => abzats.some((m) => m > a && m < b && q[m].includes(`{${k} ${x.t}}`));
    if (bor(oldin, x.bosh, "keyingi") || bor(x.oxir, keyin, "oldingi")) continue;
    const joy = abzats.findLast((m) => m < x.bosh);
    if (joy !== undefined && joy > oldin) q[joy] = q[joy].trimEnd().replace(/([.:;!?]?)$/, (_, b: string) => ` ({keyingi ${x.t}})${b || "."}`);
  }
  return q.join("\n");
}

function bmiHisobot(ish: Ish, q: (holat: Bandi["holat"], matn: string, bolim?: string) => void) {
  const m = ish.malumot, boblar = ish.reja?.boblar.length ?? 0;
  if (boblar && boblar !== 3) q("ogoh", `Boblar soni ${boblar} ta, odatda 3 ta bo'ladi.`);
  const kirish = ish.bolimlar.find((b) => b.tur === "kirish");
  if (kirish?.matn && (m.til ?? "uz") === "uz") {
    const kichik = kirish.matn.toLowerCase();
    const yoq = ([["dolzarb", "dolzarbligi"], ["o.?rganilganlik", "o'rganilganlik darajasi"], ["obyekt", "obyekti"], ["predmet", "predmeti"], ["vazifa", "maqsad va vazifalari"], ["metod", "metodlari"], ["ahamiyat", "amaliy ahamiyati"], ["tuzilish", "tuzilishi"]] as const).filter(([k]) => !new RegExp(k).test(kichik)).map(([, n]) => n);
    q(yoq.length ? "xato" : "yaxshi", yoq.length ? `Kirishda yetishmaydi: ${yoq.join(", ")}.` : "Kirishning barcha majburiy qismlari bor.", yoq.length ? kirish.id : undefined);
  }
  const joylar = skrinshotJoylari(ish);
  for (const b of new Set(joylar.map((j) => j.bolim))) q("ogoh", `Skrinshot kutilmoqda: ${b.raqam || b.sarlavha} (${joylar.filter((j) => j.bolim === b).map((j) => j.nom).join("; ")}).`, b.id);
  for (const b of ish.bolimlar) if (tahlil(b.matn).some((x) => x.t === "buzuq")) q("xato", `Chizma o'qilmadi, hujjatga tushmaydi: ${b.raqam || b.sarlavha}. Bo'limni tahrirlang yoki qayta yozing.`, b.id);
  const bloklar = ish.bolimlar.map((b) => ({ b, x: tahlil(b.matn) }));
  if (m.dasturTavsifi && ish.bolimlar.every((b) => b.holat === "tayyor") && !bloklar.some(({ x }) => x.some((y) => y.t === "joy" || y.t === "rasm"))) q("ogoh", "Dastur oynalarining birorta ham rasmi yo'q. Kerakli paragrafni tahrirlab, [Skrinshot: nom | izoh] qatorini qo'shing.");
  const kodli = bloklar.filter(({ b, x }) => (b.bob > 1 || b.tur === "ilova") && x.some((y) => y.t === "kod")).map(({ b }) => b.raqam || b.sarlavha);
  if (kodli.length) q("ogoh", `Kodni AI yozgan: ${kodli.join(", ")}. O'z dasturingizdagi kod bilan solishtiring yoki almashtiring.`);
  const e = hujjat(ish);
  const matn = e.map((x) => (x.t === "abzats" ? oddiyMatn(x.v) : x.t === "royxat" ? x.v.map(oddiyMatn).join(" ") : "")).join(" ");
  const yozuvlar = e.flatMap((x) => (x.t === "yozuv" && x.joy !== "listing" && !x.n.startsWith("I.") ? // ilovadagilarga ishora shart emas
    [TIL_BMI[m.til ?? "uz"].havola(x.joy, x.n)] : []));
  const tilgaOlinmagan = yozuvlar.filter((y) => !new RegExp(`(?<![\\d.])${y.replace(/[.()]/g, "\\$&")}(?!\\d)`, "i").test(matn));
  if (yozuvlar.length) q(tilgaOlinmagan.length ? "ogoh" : "yaxshi", tilgaOlinmagan.length ? `Matnda tilga olinmagan: ${tilgaOlinmagan.join(", ")}.` : `Hamma rasm va jadvalga matnda ishora bor (${yozuvlar.length} ta).`);
}

export interface Bandi { holat: "yaxshi" | "ogoh" | "xato"; matn: string; bolim?: string }

/** Topshirishdan oldingi tekshiruv. AI ishlatilmaydi, token sarflanmaydi. */
export function hisobot(ish: Ish): Bandi[] {
  const x: Bandi[] = [], m = ish.malumot;
  const q = (holat: Bandi["holat"], matn: string, bolim?: string) => x.push({ holat, matn, bolim });
  const nom = (b: Bolim) => (b.raqam ? `${b.raqam}. ${b.sarlavha}` : b.sarlavha);
  const tur = ishTuri(ish), bmi = tur === "bmi";
  const bet = jamiBet(ish), [kam, kop] = chegara(m.bet, tur);
  q(bet < kam || bet > kop ? "xato" : "yaxshi", `Hajm: taxminan ${bet} bet (chegara ${kam}–${kop}).`);

  const tayyormas = ish.bolimlar.filter((b) => b.holat !== "tayyor" || !b.matn.trim());
  if (!tayyormas.length && ish.bolimlar.length) q("yaxshi", `Hamma bo'lim yozilgan (${ish.bolimlar.length} ta).`);
  for (const b of tayyormas) q("xato", `Yozilmagan: ${nom(b)}.`, b.id);
  if (ish.tuzatishlar?.length) q("ogoh", `${ish.tuzatishlar.length} ta ${bmi ? "rahbar" : "o'qituvchi"} izohi hali bajarilmagan.`);

  const kerak = kerakManba(m.bet, tur);
  q(ish.manbalar.length < kerak ? "xato" : "yaxshi", `Adabiyotlar: ${ish.manbalar.length} ta (kamida ${kerak} ta).`);
  const havolasiz = ish.manbalar.filter((s) => !s.havola).length;
  if (havolasiz) q("ogoh", `${havolasiz} ta manbaning havolasi yo'q, mavjudligini o'zingiz tekshiring.`);
  const ishlatilgan = havolalar(ish.bolimlar.map((b) => b.matn).join("\n\n"));
  const ishlatilmagan = ish.manbalar.map((_, i) => i + 1).filter((n) => !ishlatilgan.has(n));
  if (ish.manbalar.length) q(ishlatilmagan.length ? "ogoh" : "yaxshi", ishlatilmagan.length ? `Matnda havola qilinmagan manbalar: ${ishlatilmagan.join(", ")}.` : "Hamma manbaga matnda havola bor.");
  const yoq = [...ishlatilgan].filter((n) => n < 1 || n > ish.manbalar.length);
  if (yoq.length) q("xato", `Ro'yxatda yo'q manbaga havola: ${yoq.map((n) => `[${n}]`).join(", ")}.`);

  let kodXato = false;
  for (const b of ish.bolimlar) {
    if (b.tur === "paragraf" && b.matn && bolimBeti(b, ish) < b.bet * 0.6) q("ogoh", `Qisqa chiqqan: ${nom(b)}.`, b.id);
    for (const k of tahlil(b.matn)) {
      if (k.t !== "kod" || !k.ishga) continue;
      const n = b.natijalar[k.v];
      if (!n) { kodXato = true; q("ogoh", `Kod hali bajarilmagan: ${nom(b)}.`, b.id); }
      else if (n.xato) { kodXato = true; q("xato", `Kod xato bergan: ${nom(b)}.`, b.id); }
    }
    if (/!\[Rasm nomini yozing\]/.test(b.matn)) q("ogoh", `Rasm nomi yozilmagan: ${nom(b)}.`, b.id);
  }
  if (!kodXato && ish.bolimlar.some((b) => Object.keys(b.natijalar).length)) q("yaxshi", "Python kodlari xatosiz bajarilgan.");

  if (bmi) bmiHisobot(ish, q);
  if (m.format.titul) {
    const maydon: [keyof typeof m, string][] = [["talaba", "F.I.Sh."], ["guruh", "guruh"], ["universitet", "universitet"], ["oqituvchi", bmi ? "ilmiy rahbar" : "o'qituvchi"], ...(bmi ? [["taqrizchi", "taqrizchi"], ["mudir", "kafedra mudiri"]] as [keyof typeof m, string][] : [])];
    const bosh = maydon.filter(([k]) => !String(m[k] ?? "").trim()).map(([, n]) => n);
    q(bosh.length ? "ogoh" : "yaxshi", bosh.length ? `Titul varag'ida bo'sh: ${bosh.join(", ")}.` : "Titul ma'lumotlari to'liq.");
  }
  const tartib = { xato: 0, ogoh: 1, yaxshi: 2 };
  return x.sort((a, b) => tartib[a.holat] - tartib[b.holat]);
}

// Bir so'rovga ketadigan o'rtacha token: qoidalar, reja, manbalar ro'yxati va oldingi bo'limlar bayoni.
export const SMETA = { kirishSorov: 6500, kirishDoimiy: 14000, chiqishBet: 1100, chiqishDoimiy: 2000 };

/** Yozishni boshlashdan oldingi taxminiy token sarfi. */
export function smeta(bet: number, bolimSoni?: number, tur: IshTuri = "kurs"): { kirish: number; chiqish: number } {
  // BMI'da bob xulosalari va ilovalar qo'shiladi, manbalar ro'yxati va qoidalar ham uzunroq.
  bolimSoni ??= Math.max(4, Math.round((bet - 8) / (tur === "bmi" ? 5.5 : 3.5))) + (tur === "bmi" ? 7 : 2);
  const manbali = tur === "bmi" ? 1.4 : bet < MIN_BET ? 0.6 : 1;
  return {
    kirish: Math.round((SMETA.kirishDoimiy + bolimSoni * SMETA.kirishSorov * 1.2) * manbali),
    chiqish: Math.round(SMETA.chiqishDoimiy + bet * SMETA.chiqishBet),
  };
}
