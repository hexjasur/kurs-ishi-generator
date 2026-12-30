// Kurs ishini bosqichma-bosqich yozadigan jarayon. Har qadam darhol bazaga yoziladi,
// shuning uchun istalgan joyda uzilsa, qolgan joyidan davom etadi.
import belgilash from "../kontekst/belgilash.md?raw";
import bmiChizma from "../kontekst/bmi-chizma.md?raw";
import { AIZanjir, jsonOl, ToxtatildiXato, type Hodisa } from "./ai";
import { bolimBeti, jamiBet } from "./hujjat";
import { chegara, ishoraTola, kerakManba, parchalar, tarixga } from "./tahrir";
import { TIL, TIL_BMI, tilQoidasi } from "./til";
import { ishTuri, TUR, type IshTuri } from "./turi";
import { manbaIzla, qoldaManbalar } from "./manbalar";
import { ombor } from "./ombor";
import { pythonBajar, PythonYoq } from "./python";
import { tahlil } from "./tahlil";
import { yangiId, type Bolim, type Ish, type Malumot, type Manba, type Reja } from "./turlar";

export { MAX_BET, MIN_BET, MIN_MANBA } from "./tahrir";
const SOZ_BET = 235; // TNR 14, 1,5 interval: bir betga taxminan shuncha so'z
/** Titul, mundarija, kirish, xulosa va adabiyotlarga ketadigan betlar */
const doimiyJami = (tur: IshTuri) => Object.values(TUR[tur].doimiy).reduce((a, b) => a + b, 0);
const RIM = ["", "I", "II", "III", "IV", "V", "VI"];
/** AI so'rovida ishning nomi: "Kurs ishi" yoki "Bitiruv malakaviy ishi" */
const ishNomi = (i: Ish) => { const n = TUR[ishTuri(i)].nomi; return n[0].toUpperCase() + n.slice(1); };

export const zanjir = new AIZanjir(() => ombor.holat().sozlama.provayderlar);
const ishlayotgan = new Map<string, AbortController>();

export type Jonli = { bosqich: string; hodisa?: Hodisa };
let jonli: Record<string, Jonli> = {};
const tinglovchilar = new Set<() => void>();
export const jonliHolat = { obuna: (t: () => void) => { tinglovchilar.add(t); return () => { tinglovchilar.delete(t); }; }, holat: () => jonli };
function jonliYoz(id: string, y: Partial<Jonli> | null) {
  const { [id]: eski, ...qolgan } = jonli;
  jonli = y ? { ...qolgan, [id]: { ...(eski ?? { bosqich: "" }), ...y } } : qolgan;
  tinglovchilar.forEach((t) => t());
}

const jurnal = (id: string, matn: string) => ombor.saqla(id, (i) => ({ ...i, jurnal: [...i.jurnal, { vaqt: Date.now(), matn }].slice(-200) }));
const bolimYoz = (id: string, bid: string, y: Partial<Bolim>) => ombor.saqla(id, (i) => ({ ...i, bolimlar: i.bolimlar.map((b) => (b.id === bid ? { ...b, ...y } : b)) }));

function tizim(id: string, tahrir = false): string {
  const s = ombor.holat().sozlama, i = ombor.ish(id)!, bmi = ishTuri(i) === "bmi";
  // Parchani tahrirlashda tuzilish qoidasi kerak emas: shu bilan token tejaladi.
  return [!tahrir && (bmi ? s.bmiTuzilishQoidasi : s.tuzilishQoidasi), s.uslubQoidasi, belgilash, bmi ? bmiChizma : "- Rasm, skrinshot yoki sxema bor deb yozma.", tilQoidasi(i.malumot.til ?? "uz", ishNomi(i))].filter(Boolean).join("\n\n");
}

async function sora(id: string, signal: AbortSignal, matn: string, q: { json?: boolean; tahrir?: boolean; boshi?: string; oqim?: (v: string) => void } = {}): Promise<string> {
  const j = await zanjir.sora({ tizim: tizim(id, q.tahrir), matn, signal, ...q }, (h) => {
    jonliYoz(id, { hodisa: h });
    // Band model har bir necha soniyada qayta sinaladi: bir xil xabar jurnalni to'ldirmasin.
    if (h.tur === "almashdi" && !ombor.ish(id)?.jurnal.slice(-6).some((x) => x.matn === h.matn)) void jurnal(id, h.matn);
  });
  await ombor.saqla(id, (i) => ({ ...i, tokenKirish: i.tokenKirish + j.kirish, tokenChiqish: i.tokenChiqish + j.chiqish }));
  return j.matn;
}

async function soraJson<T>(id: string, signal: AbortSignal, matn: string, tekshir: (v: any) => T): Promise<T> {
  let izoh = "";
  for (let n = 0; ; n++) {
    const j = await sora(id, signal, matn + izoh, { json: true });
    try { return tekshir(jsonOl(j)); } catch (e) {
      if (n >= 3) throw new Error(`AI to'g'ri formatda javob bermadi: ${(e as Error).message}`);
      izoh = `\n\nOldingi javob yaroqsiz edi (${(e as Error).message}). Faqat to'g'ri JSON qaytar.`;
    }
  }
}

function malumotMatni(m: Malumot): string {
  return [
    `Mavzu: ${m.mavzu}`, m.fan && `Fan: ${m.fan}`, m.yonalish && `Ta'lim yo'nalishi: ${m.yonalish}`,
    m.dastur && `Ishlatiladigan dastur yoki til: ${m.dastur}`,
    m.tur === "bmi" && (m.dasturTavsifi ? `Talabaning o'z dasturi yoki loyihasi (faqat shunga tayan, bu yerda yo'q funksiya, son yoki natijani to'qima):\n${m.dasturTavsifi}` : "Talabaning dasturi haqida ma'lumot berilmagan: uni loyiha darajasida tasvirla, mavjud bo'lmagan natija va sonlarni to'qima."),
    m.talablar && `Qo'shimcha talablar: ${m.talablar}`,
  ].filter(Boolean).join("\n");
}

// ---------------- Reja ----------------
export function rejaTekshir(v: any, jami: number, tur: IshTuri = "kurs", kamBob = 2): Reja {
  const toza = (s: unknown) => String(s ?? "").replace(/^\s*(?:(?:[IVX]+|\d+)\s*[-–.]?\s*BOB\b[.:]?|(?:ГЛАВА|CHAPTER)\s*(?:[IVX]+|\d+)[.:]?|\d+(?:\.\d+)+\.?|\d+\.(?=\s))\s*/i, "").replace(/\s*\.$/, "").trim();
  const boblar = (Array.isArray(v?.boblar) ? v.boblar : []).slice(0, 5).map((b: any) => ({
    nomi: toza(b?.nomi),
    paragraflar: (Array.isArray(b?.paragraflar) ? b.paragraflar : []).slice(0, 6)
      .map((p: any) => ({ nomi: toza(p?.nomi), vazifa: String(p?.vazifa ?? ""), bet: Math.min(9, Math.max(1, Number(p?.bet) || 3)) }))
      .filter((p: any) => p.nomi),
  })).filter((b: any) => b.nomi && b.paragraflar.length);
  if (boblar.length < kamBob) throw new Error(`kamida ${kamBob} ta bob bo'lishi kerak`);
  if (boblar.some((b: any) => b.paragraflar.length < 2)) throw new Error("har bobda kamida 2 ta paragraf bo'lishi kerak");
  const reja: Reja = {
    boblar, ilova: tur === "kurs" && typeof v.ilova === "string" ? v.ilova.trim() : "",
    ...(tur === "bmi" && { ilovalar: (Array.isArray(v.ilovalar) ? v.ilovalar : []).map((x: any) => ({ nomi: String(x?.nomi ?? "").replace(/^\s*\d+\s*-?\s*ilova[.:]?\s*/i, "").trim(), vazifa: String(x?.vazifa ?? "") })).filter((x: any) => x.nomi).slice(0, 4) }),
    qidiruv: (Array.isArray(v.qidiruv) ? v.qidiruv : []).map(String).filter(Boolean),
    kitoblar: (Array.isArray(v.kitoblar) ? v.kitoblar : []).filter((k: any) => k?.nomi && k?.muallif).map((k: any) => ({ nomi: String(k.nomi), muallif: String(k.muallif) })),
  };
  return betTaqsimla(reja, jami, tur);
}

export function betTaqsimla(reja: Reja, jami: number, tur: IshTuri = "kurs"): Reja {
  const q = TUR[tur], n = reja.ilovalar?.length ?? 0;
  const bor = jami - doimiyJami(tur) - (reja.ilova ? q.ilova : 0) - reja.boblar.length * q.bobXulosa - (n && 1 + n * q.ilova);
  const hozir = reja.boblar.flatMap((b) => b.paragraflar).reduce((a, p) => a + p.bet, 0);
  return { ...reja, boblar: reja.boblar.map((b) => ({ ...b, paragraflar: b.paragraflar.map((p) => ({ ...p, bet: Math.max(1, Math.round((p.bet * bor * 2) / hozir) / 2) })) })) };
}

const REJA_SHAKL = `{"boblar":[{"nomi":"bob nomi raqamsiz","paragraflar":[{"nomi":"paragraf nomi raqamsiz","vazifa":"nimalar yoziladi: tushunchalar, formulalar, misollar, jadval, kod yoki grafiklar (2-4 gap)","bet":4}]}],"ilova":"ilovada nima bo'lishi yoki bo'sh satr","qidiruv":["ingliz tilida 6-8 ta ilmiy maqola qidiruv so'rovi, har biri 3-6 so'z"],"kitoblar":[{"muallif":"Familiya","nomi":"kitobning asl to'liq nomi"}]}`;

const BMI_REJA_SHAKL = REJA_SHAKL.replace(/"ilova":"[^"]*"/, `"ilovalar":[{"nomi":"ilova nomi raqamsiz","vazifa":"ilovada nima bo'ladi"}]`).replace("6-8 ta", "8-10 ta");

export async function rejaTuz(id: string, izoh = "") {
  await yugur(id, "reja-kutmoqda", async (signal) => {
    const i = ombor.ish(id)!, m = i.malumot, tur = ishTuri(i), bmi = tur === "bmi", nom = ishNomi(i);
    const shakl = bmi ? BMI_REJA_SHAKL : REJA_SHAKL;
    jonliYoz(id, { bosqich: "Reja tuzilmoqda" });
    const kichik = bmi ? "\nAynan 3 ta bob, har birida 3-4 ta paragraf, 1-3 ta ilova. Kirish, bob xulosalari va xulosani rejaga yozma: ularni dastur qo'shadi." : m.bet < TUR.kurs.minBet ? "\nHajm kichik: aynan 2 ta bob, har birida 2 ta paragraf, ilovasiz." : "";
    const shart = `${malumotMatni(m)}\nUmumiy hajm: ${m.bet} bet, shundan asosiy boblarga ${Math.round(m.bet - doimiyJami(tur))} bet.${kichik}`;
    const tayyor = m.tayyorReja && `\n\n${bmi ? "Ilmiy rahbar tasdiqlagan" : "O'qituvchi bergan"} reja. Boblar va paragraflar nomini aynan saqla, faqat vazifa va hajmni to'ldir:\n${m.tayyorReja}`;
    const eski = izoh && i.reja ? `\n\nHozirgi reja:\n${JSON.stringify({ boblar: i.reja.boblar, ...(bmi && { ilovalar: i.reja.ilovalar }) })}\n\nFoydalanuvchi talabi, shunga mos o'zgartir: ${izoh}` : "";
    const oqi = (v: any) => rejaTekshir(v, m.bet, tur, bmi && !m.tayyorReja ? 3 : 2);
    let reja = await soraJson(id, signal, `${nom} rejasini tuz.\n\n${shart}${tayyor}${eski}\n\nAvval mavzudagi har bir muhim so'z nimani talab qilishini o'yla, keyin rejani tuz. "kitoblar"ga mavzu bo'yicha haqiqatan mavjudligiga ishonching komil bo'lgan ${bmi ? "16-20" : "10-14"} ta darslik yoki monografiya yoz (ular katalogdan tekshiriladi).\n\nFaqat JSON qaytar:\n${shakl}`, oqi);
    if (!m.tayyorReja) {
      jonliYoz(id, { bosqich: "Mundarija mavzuga mosligi tekshirilmoqda" });
      reja = await soraJson(id, signal, `Sen talabchan ilmiy rahbarsan. ${nom} rejasini tekshirib, kamchiligini tuzat.\n\n${shart}${izoh && `\nFoydalanuvchi talabi: ${izoh}`}\n\nReja:\n${JSON.stringify(reja)}\n\nTekshir: mavzudagi har bir muhim tushuncha qamralganmi; sarlavhalar umumiy emas, mavzuga xosmi; takror yoki ortiqcha paragraf yo'qmi; tartib nazariyadan amaliyotga boradimi; sarlavhalar imlosi to'g'rimi; vazifalar yetarlicha aniqmi${bmi ? "; II va III boblarda talabaning o'z natijasi va uning sinovi bormi" : ""}. Yaxshi joylarini o'zgartirma.\n\nTuzatilgan to'liq rejani shu shaklda, faqat JSON qilib qaytar:\n${shakl}`, oqi);
    }
    await ombor.saqla(id, (x) => ({ ...x, reja, holat: "reja-tayyor", bolimlar: [], manbalar: [], manbaIzlandi: false }));
    if (m.avto) { await tasdiqla(id, reja); await yozish(id, signal); }
  });
}

/** Reja tasdiqlangach, bo'limlar ro'yxati yaratiladi. */
export async function tasdiqla(id: string, reja: Reja) {
  const m = ombor.ish(id)!.malumot, y = TIL[m.til ?? "uz"], yb = TIL_BMI[m.til ?? "uz"], tur = m.tur ?? "kurs", q = TUR[tur], bmi = tur === "bmi";
  const b = (tur: Bolim["tur"], sarlavha: string, vazifa: string, bet: number, bob = 0, raqam = ""): Bolim =>
    ({ id: yangiId(), tur, bob, raqam, sarlavha, vazifa, bet, matn: "", qoralama: "", qisqacha: "", holat: "kutmoqda", xato: "", natijalar: {} });
  const bolimlar = [
    b("kirish", y.kirish, "", q.doimiy.kirish),
    ...reja.boblar.flatMap((x, bi) => [
      ...x.paragraflar.map((p, pi) => b("paragraf", p.nomi, p.vazifa, p.bet, bi + 1, `${bi + 1}.${pi + 1}`)),
      ...(bmi ? [b("bobxulosa", yb.bobXulosa(RIM[bi + 1]), "", q.bobXulosa, bi + 1)] : []),
    ]),
    b("xulosa", y.xulosa, "", q.doimiy.xulosa),
    ...(bmi ? (reja.ilovalar ?? []).map((x) => b("ilova", x.nomi, x.vazifa, q.ilova)) : reja.ilova ? [b("ilova", y.ilova, reja.ilova, q.ilova)] : []),
  ];
  await ombor.saqla(id, (i) => ({ ...i, reja, bolimlar }));
}

// ---------------- Manbalar ----------------
/** AI tanlagani kerakli sondan kam bo'lsa, qolgan topilganlar bilan to'ldiradi. */
export function manbaToldir<T>(topildi: T[], tanlangan: number[], kerak: number): { royxat: T[]; qoshildi: number } {
  const royxat = tanlangan.map((n) => topildi[n - 1]);
  const qoshimcha = topildi.filter((_, i) => !tanlangan.includes(i + 1)).slice(0, Math.max(0, kerak - royxat.length));
  return { royxat: [...royxat, ...qoshimcha], qoshildi: qoshimcha.length };
}

async function manbalarniTop(id: string, signal: AbortSignal) {
  const i = ombor.ish(id)!, tur = ishTuri(i);
  jonliYoz(id, { bosqich: "Adabiyotlar kataloglardan qidirilmoqda" });
  const qolda = qoldaManbalar(i.malumot.manbalar);
  const xabarlar: string[] = [];
  let topildi = await manbaIzla(i.reja!, signal, (s) => xabarlar.push(s), TUR[tur]);
  if (signal.aborted) throw new ToxtatildiXato();
  if (topildi.length) {
    jonliYoz(id, { bosqich: "Mavzuga mos adabiyotlar saralanmoqda" });
    const jamiKerak = kerakManba(i.malumot.bet, tur);
    const kerak = Math.max(0, jamiKerak - qolda.length);
    const tanlangan = await soraJson(id, signal, `Mavzu: ${i.malumot.mavzu}${i.malumot.fan && `\nFan: ${i.malumot.fan}`}\n\nQuyidagi manbalardan mavzuga eng aloqadorlarini tanla: ${kerak} ta, eng moslari oldinda. Darsliklarni afzal ko'r, aloqasizini olma.\n\n${topildi.map((m, n) => `${n + 1}. ${m.matn}`).join("\n")}\n\nFaqat JSON: {"tanlangan":[1,2]}`, (v) => {
      if (!Array.isArray(v?.tanlangan)) throw new Error("tanlangan ro'yxati yo'q");
      return [...new Set<number>(v.tanlangan.map(Number))].filter((n) => topildi[n - 1]).slice(0, kerak);
    });
    const { royxat, qoshildi } = manbaToldir(topildi, tanlangan, kerak);
    if (qoshildi) xabarlar.push(`${qoshildi} ta manba ${jamiKerak} taga yetkazish uchun avtomatik qo'shildi, mavzuga mosligini tekshiring.`);
    topildi = royxat;
  }
  // O'zbek va ingliz ishlarida lotin manbalar oldinda, rus ishida kirill manbalar.
  const kiril = (m: Manba) => /^\p{Script=Cyrillic}/u.test(m.matn) !== (i.malumot.til === "ru");
  const manbalar = [...qolda, ...topildi].sort((a, b) => Number(kiril(a)) - Number(kiril(b)) || a.matn.localeCompare(b.matn));
  await ombor.saqla(id, (x) => ({ ...x, manbalar, manbaIzlandi: true }));
  for (const x of xabarlar) await jurnal(id, x);
  const min = kerakManba(i.malumot.bet, tur);
  await jurnal(id, manbalar.length < min ? `Atigi ${manbalar.length} ta manba topildi, kamida ${min} ta kerak. Adabiyotlar bo'limida o'zingiz qo'shing.` : `${manbalar.length} ta manba tayyor.`);
}

// ---------------- Bo'lim yozish ----------------
function rejaMatni(i: Ish) {
  return i.reja!.boblar.map((b, bi) => `${bi + 1}-bob. ${b.nomi}\n${b.paragraflar.map((p, pi) => `  ${bi + 1}.${pi + 1}. ${p.nomi}`).join("\n")}`).join("\n");
}

// Sinovda ko'rilgan: model oyna o'rniga sxema chizib qo'yadi va o'zi to'qigan kodni talabaniki deb yozadi.
const BMI_AMALIY = `\nDasturning sahifasi, oynasi yoki ekrandagi natijasi haqida yozsang, har asosiy oyna uchun alohida qatorda [Skrinshot: rasm nomi | nimani qanday suratga olish] joyini qoldir (1-3 ta). Sxema, jadval yoki kod uning o'rnini bosmaydi.\nDastur tavsifida yo'q fayl nomi, manzil, kutubxona, funksiya va sonni dasturda bor deb yozma. Kod bersang, matnda uni "yechimning soddalashtirilgan ko'rinishi" deb atab o't. Bu ko'rsatmaning o'zi, talaba va "haqiqiy kod" haqida matnda hech narsa yozma.`;

function bolimSorovi(i: Ish, b: Bolim, bet: number, izoh: string): string {
  const bmi = ishTuri(i) === "bmi";
  const oldingi = i.bolimlar.filter((x) => x.id !== b.id && x.qisqacha && x.tur === "paragraf" && (b.tur !== "bobxulosa" || x.bob === b.bob));
  const soz = Math.round(bet * SOZ_BET);
  const vazifa = b.tur === "kirish" ? "Kirish qismini yoz. Tarkibi va tartibi qoidadagidek. Boblar mazmuni yuqoridagi qisqacha bayonlarga mos bo'lsin."
    : b.tur === "xulosa" ? "Xulosa qismini yoz. Faqat ishda haqiqatan bor natijalarga tayan."
    : b.tur === "bobxulosa" ? `"${b.sarlavha}" qismini yoz. Yuqoridagi shu bob paragraflari bayoniga tayan, sarlavha qo'yma.`
    : b.tur === "ilova" && bmi ? `"${b.sarlavha}" nomli ilovani yoz: ${b.vazifa}\nKirish va xulosa so'zlarisiz, darhol mazmunga o't. Talabaning haqiqiy kodi senda yo'q: kod bersang, mavzudagi algoritmni to'liq va ishlaydigan qilib yoz.`
    : b.tur === "ilova" ? `Ilovani yoz: ${b.vazifa}`
    : `${b.raqam}-paragrafni yoz: "${b.sarlavha}".\nMazmuni: ${b.vazifa}\nBu kirish emas: dolzarblik, obyekt, predmet, maqsad, vazifalar va ishning tuzilishi haqida yozma. Birinchi gapdanoq mazmunga o't. Matnni 2-5 ta "###" sarlavhaga bo'l, oxirida umumiy xulosa yozma.${bmi ? " Paragrafda kamida bitta chizma (sxema, grafik, svg), jadval yoki skrinshot joyi bo'lsin va matnda unga ishora qil." : ""}${bmi && b.bob > 1 ? BMI_AMALIY : ""}`;
  // BMI xulosasi Kirishdagi vazifalarga birma-bir javob beradi, shuning uchun Kirish matni va bob xulosalari ham beriladi.
  const asos = bmi && b.tur === "xulosa" ? i.bolimlar.filter((x) => x.matn && (x.tur === "kirish" || x.tur === "bobxulosa")).map((x) => `### ${x.sarlavha}\n${x.matn}`).join("\n\n") : "";
  return [
    malumotMatni(i.malumot),
    `\nIsh rejasi:\n${rejaMatni(i)}`,
    i.manbalar.length ? `\nManbalar (faqat shularga havola qil):\n${i.manbalar.map((m, n) => `[${n + 1}] ${m.matn}`).join("\n")}` : "\nManbalar ro'yxati yo'q, havola qo'yma.",
    oldingi.length ? `\nYozib bo'lingan paragraflar (takrorlama, belgilash va atamalarni shularga moslashtir):\n${oldingi.map((x) => `${x.raqam}. ${x.qisqacha}`).join("\n")}` : "",
    asos && `\nIshning Kirish qismi va bob xulosalari:\n${asos}`,
    `\nVazifa. ${vazifa}`,
    `Hajmi: taxminan ${soz} so'z (${bet} bet). Kod, jadval va formulalar ham shu hajmga kiradi. Hajmni takror bilan emas, misol, isbot va tahlil bilan to'ldir.`,
    izoh && `Foydalanuvchi talabi: ${izoh}`,
    `\nFaqat bo'lim matnini yoz. Eng oxirida keyingi bo'limlar uchun 2-4 gaplik bayon qoldir: nima yozildi, qaysi belgilash, misol va kodlar ishlatildi. Shakli: <qisqacha>...</qisqacha>`,
  ].filter(Boolean).join("\n");
}

export function qisqachaAjrat(s: string): { matn: string; qisqacha: string } {
  // Kuchsizroq model tegni "qisxacha" kabi xato yozadi: tanilmasa, xizmat yozuvi ish matnida qolib ketadi.
  const m = s.match(/<qis\p{L}{1,4}cha>([\s\S]*?)(?:<\/qis\p{L}{1,4}cha>|$)/iu);
  return { matn: s.replace(/<qis\p{L}{1,4}cha>[\s\S]*?(?:<\/qis\p{L}{1,4}cha>|$)/giu, "").trim(), qisqacha: m?.[1].trim() ?? "" };
}

/** Paragraf oxiridagi "Xulosa" sarlavhali qismni olib tashlaydi: BMI'da har bobning o'z xulosasi bor. */
export const oxirgiXulosasiz = (s: string) =>
  s.replace(/\n#{2,4}[ \t]*(?:(?:umumiy|qisqacha|qisqa)\s+)?(?:xulosa(?:lar)?|заключение|выводы?|conclusions?)[ \t]*[.:]?[ \t]*\n(?:(?!\n#{2,4}\s|```)[\s\S])*$/iu, "").trimEnd();

/** Ro'yxatda yo'q raqamga qilingan havolalarni olib tashlaydi. Kod va formulaga tegmaydi. */
export function havolaTekshir(s: string, soni: number): string {
  return s.split(/(```[\s\S]*?```|`[^`]*`|\$\$[\s\S]*?\$\$|\$[^$\n]*\$)/).map((q, i) => i % 2 ? q :
    q.replace(/\s?\[(\d{1,3}(?:\s*[,;–-]\s*\d{1,3})*)\](?!\()/g, (h, r: string) => r.split(/\D+/).every((n) => +n >= 1 && +n <= soni) ? h : "")).join("");
}

async function bolimniYoz(id: string, bid: string, signal: AbortSignal, izoh = "") {
  const ol = () => { const i = ombor.ish(id)!; return { i, b: i.bolimlar.find((x) => x.id === bid)! }; };
  let { i, b } = ol();
  const nom = b.raqam ? `${b.raqam}. ${b.sarlavha}` : b.sarlavha;
  jonliYoz(id, { bosqich: `Yozilmoqda: ${nom}` });
  await bolimYoz(id, bid, { holat: "yozilmoqda", xato: "" });

  // Qoralama har soniyada saqlanadi: brauzer yopilsa ham yozilgani yo'qolmaydi.
  let songgi = Date.now();
  const oqim = (v: string) => { if (Date.now() - songgi > 1000) { songgi = Date.now(); void bolimYoz(id, bid, { qoralama: v }); } };
  const bet = betMaqsad(i, b);
  const xom = await sora(id, signal, bolimSorovi(i, b, bet, izoh), { boshi: b.qoralama || undefined, oqim });
  const toza = (s: string) => { const v = havolaTekshir(s, i.manbalar.length); return ishTuri(i) === "bmi" && b.tur === "paragraf" ? oxirgiXulosasiz(v) : v; };
  let { matn, qisqacha } = qisqachaAjrat(xom);
  matn = toza(matn);

  // Hajm yetmasa, to'ldiriladi (ko'pi bilan ikki marta).
  if (b.tur === "paragraf") for (let n = 0; n < 2; n++) {
    const bor = bolimBeti({ ...b, matn }, i);
    if (bor >= bet * 0.8) break;
    jonliYoz(id, { bosqich: `To'ldirilmoqda: ${nom}` });
    await bolimYoz(id, bid, { qoralama: matn });
    const q = qisqachaAjrat(await sora(id, signal, `${bolimSorovi(i, b, bet, izoh)}\n\n---\nQuyidagi matn yozilgan, lekin hajmi yetarli emas. Uni qayta yozma, davomiga qo'yiladigan yangi qism yoz (taxminan ${Math.round((bet - bor) * SOZ_BET)} so'z): yangi misol, isbot, taqqoslash yoki tahlil. Bor fikrlarni takrorlama.\n\n${matn}`));
    if (!q.matn) break;
    matn += "\n\n" + toza(q.matn);
    if (q.qisqacha) qisqacha = `${qisqacha} ${q.qisqacha}`.trim();
  }
  if (!qisqacha) qisqacha = `${b.sarlavha}: ${b.vazifa}`;
  if (ishTuri(i) === "bmi") { matn = await chizmaTuzat(id, matn, signal); if (b.tur === "paragraf" && (i.malumot.til ?? "uz") === "uz") matn = ishoraTola(matn); }
  await bolimYoz(id, bid, { matn, qisqacha, qoralama: "", natijalar: {}, tarix: tarixga(b, izoh ? `Qayta yozishdan oldin: ${izoh}` : "Qayta yozishdan oldin") });
  await kodlarniBajar(id, bid, signal);
  await bolimYoz(id, bid, { holat: "tayyor" });
}

/** O'qib bo'lmagan sxema, grafik yoki SVG blokini AI'ga bir marta tuzattiradi. Tuzalmasa, tekshiruv hisobotida ko'rinadi. */
async function chizmaTuzat(id: string, matn: string, signal: AbortSignal): Promise<string> {
  for (const x of tahlil(matn).filter((x) => x.t === "buzuq").slice(0, 4)) {
    jonliYoz(id, { bosqich: "Chizma tuzatilmoqda" });
    const j = await sora(id, signal, `Quyidagi \`${x.til}\` bloki yaroqsiz: ${x.til === "svg" ? "SVG to'g'ri XML bo'lishi va viewBox'ga ega bo'lishi kerak" : "JSON shakli qoidadagidek to'g'ri bo'lishi kerak"}. Mazmunini o'zgartirmay tuzat.\n\n\`\`\`${x.til}\n${x.v}\n\`\`\`\n\nFaqat tuzatilgan blokni \`\`\`${x.til} ichida qaytar.`, { tahrir: true });
    const yangi = j.match(new RegExp("```" + x.til + "\\s*\\n([\\s\\S]*?)```"))?.[1].trim();
    if (yangi && !tahlil("```" + x.til + "\n" + yangi + "\n```").some((y) => y.t === "buzuq")) matn = matn.replace(x.v, () => yangi);
  }
  return matn;
}

/** Qolgan hajmni qolgan bo'limlarga taqsimlaydi: oldingilari uzun chiqsa, keyingilari qisqaradi va aksincha. */
export function betMaqsad(i: Ish, b: Bolim): number {
  if (b.tur !== "paragraf") return b.bet;
  const par = i.bolimlar.filter((x) => x.tur === "paragraf");
  const tayyor = par.filter((x) => x.id !== b.id && x.matn);
  const qolgan = par.filter((x) => x.id === b.id || !x.matn);
  const farq = tayyor.reduce((a, x) => a + x.bet - bolimBeti(x, i), 0);
  const k = 1 + farq / qolgan.reduce((a, x) => a + x.bet, 0);
  return Math.max(1, Math.round(b.bet * Math.min(1.5, Math.max(0.6, k)) * 2) / 2);
}

export async function kodlarniBajar(id: string, bid: string, signal: AbortSignal) {
  if (!ombor.holat().sozlama.kodniIshgaTushir) return;
  const ol = () => ombor.ish(id)!.bolimlar.find((x) => x.id === bid)!;
  const kodlar = tahlil(ol().matn).flatMap((x) => (x.t === "kod" && x.ishga ? [x.v] : []));
  for (let kod of kodlar) {
    if (ol().natijalar[kod] && !ol().natijalar[kod].xato) continue;
    jonliYoz(id, { bosqich: "Python kodi bajarilmoqda", hodisa: undefined });
    let n;
    try {
      n = await pythonBajar(kod);
      for (let u = 0; n.xato && u < 2; u++) {
        if (signal.aborted) throw new ToxtatildiXato();
        jonliYoz(id, { bosqich: "Koddagi xato tuzatilmoqda" });
        const j = await sora(id, signal, `Quyidagi Python kodi xato berdi. Vazifasini o'zgartirmay tuzat.\n\n\`\`\`python\n${kod}\n\`\`\`\n\nXato:\n${n.xato}\n\nFaqat tuzatilgan to'liq kodni bitta \`\`\`python blokida qaytar.`);
        const yangi = tahlil(j).find((x) => x.t === "kod");
        if (yangi?.t !== "kod") break;
        const eski = kod; kod = yangi.v;
        await bolimYoz(id, bid, { matn: ol().matn.replace(eski, () => kod) });
        n = await pythonBajar(kod);
      }
    } catch (e) {
      if (!(e instanceof PythonYoq)) throw e;
      await jurnal(id, `${e.message}. Kod natijasiz qoldi, keyinroq “Kodni bajarish” tugmasini bosing.`);
      return;
    }
    if (signal.aborted) throw new ToxtatildiXato();
    if (n.xato) await jurnal(id, `${ol().raqam || ol().sarlavha}: kod xatosi tuzatilmadi, qo'lda ko'ring.`);
    else if (n.chiqish.trim()) {
      jonliYoz(id, { bosqich: "Natija izohlanmoqda" });
      n.izoh = qisqachaAjrat(await sora(id, signal, `${ishNomi(ombor.ish(id)!)}ning "${ol().sarlavha}" bo'limidagi dastur bajarildi. Natijani 3-6 gapda tahlil qil: aniq sonlarga tayan, nima ko'rinishini ayt. Sarlavha, kod va kirish so'zisiz, faqat bitta abzats.\n\nKod:\n${kod}\n\nNatija:\n${n.chiqish}`)).matn.replace(/\n+/g, " ");
    }
    const natija = n, kalit = kod;
    await ombor.saqla(id, (i) => ({ ...i, bolimlar: i.bolimlar.map((b) => (b.id === bid ? { ...b, natijalar: { ...b.natijalar, [kalit]: natija } } : b)) }));
  }
}

async function yozish(id: string, signal: AbortSignal) {
  await ombor.saqla(id, (i) => ({ ...i, holat: "yozilmoqda" }));
  if (!ombor.ish(id)!.manbaIzlandi) await manbalarniTop(id, signal);
  // Kirish va xulosa boblar tayyor bo'lgach yoziladi, shunda ular ishning haqiqiy mazmuniga mos chiqadi.
  const tartib = { paragraf: 0, bobxulosa: 0, ilova: 1, kirish: 2, xulosa: 3 };
  const navbat = [...ombor.ish(id)!.bolimlar].sort((a, b) => tartib[a.tur] - tartib[b.tur]);
  for (const { id: bid } of navbat) {
    const b = ombor.ish(id)!.bolimlar.find((x) => x.id === bid)!;
    if (b.holat === "tayyor") continue;
    // Matn yozilgan, faqat kodni bajarish qolgan bo'lsa, qayta yozilmaydi.
    if (b.matn && !b.qoralama) { await kodlarniBajar(id, bid, signal); await bolimYoz(id, bid, { holat: "tayyor" }); } else await bolimniYoz(id, bid, signal);
  }
  await ombor.saqla(id, (i) => ({ ...i, holat: "tayyor" }));
  const b = jamiBet(ombor.ish(id)!), [kam, kop] = chegara(ombor.ish(id)!.malumot.bet, ishTuri(ombor.ish(id)!));
  await jurnal(id, `Ish tayyor: taxminan ${b} bet.${b < kam ? " Hajm kam, kerakli bo'limni “Qayta yozish” bilan kengaytiring." : b > kop ? " Hajm ko'p, biror bo'limni qisqartiring." : ""}`);
}

// ---------------- Boshqaruv ----------------
/** Bitta ish bir vaqtda faqat bir marta yuradi, hatto ilova ikki oynada ochiq bo'lsa ham. */
async function yugur(id: string, xatoHolati: Ish["holat"], vazifa: (s: AbortSignal) => Promise<void>, holatSaqlansin = false) {
  if (ishlayotgan.has(id)) return;
  const nazorat = new AbortController();
  ishlayotgan.set(id, nazorat);
  jonliYoz(id, { bosqich: "Boshlanmoqda" });
  const oldingi = ombor.ish(id)?.holat ?? xatoHolati;
  try {
    await navigator.locks.request(`ish-${id}`, { ifAvailable: true }, async (qulf) => {
      if (!qulf) throw new Error("Bu ish boshqa oynada yozilmoqda.");
      await vazifa(nazorat.signal);
    });
  } catch (e) {
    const toxtadi = e instanceof ToxtatildiXato;
    const xato = toxtadi ? "" : (e as Error).message;
    await ombor.saqla(id, (i) => ({
      ...i, holat: holatSaqlansin ? oldingi : i.bolimlar.length ? "toxtagan" : i.reja ? "reja-tayyor" : xatoHolati,
      bolimlar: i.bolimlar.map((b) => (b.holat === "yozilmoqda" ? { ...b, holat: xato ? "xato" : "kutmoqda", xato } : b)),
    }));
    await jurnal(id, toxtadi ? "To'xtatildi." : `Xato: ${xato}`);
  } finally { ishlayotgan.delete(id); jonliYoz(id, null); }
}

export const toxtat = (id: string) => ishlayotgan.get(id)?.abort();
export const yozdir = (id: string) => yugur(id, "toxtagan", (s) => yozish(id, s));
export const qaytaYoz = (id: string, bid: string, izoh: string) => yugur(id, "toxtagan", async (s) => {
  const oldin = ombor.ish(id)!.holat;
  await bolimYoz(id, bid, { qoralama: "" });
  await bolimniYoz(id, bid, s, izoh);
  await ombor.saqla(id, (i) => ({ ...i, holat: i.bolimlar.every((b) => b.holat === "tayyor") ? "tayyor" : oldin === "tayyor" ? "toxtagan" : oldin }));
});
export const kodBajar = (id: string, bid: string) => yugur(id, "toxtagan", (s) => kodlarniBajar(id, bid, s));

export async function yangiIsh(malumot: Malumot): Promise<string> {
  const ish: Ish = { id: yangiId(), yaratilgan: Date.now(), yangilangan: Date.now(), holat: "reja-kutmoqda", malumot, reja: null, manbalar: [], manbaIzlandi: false, bolimlar: [], rasmlar: {}, tokenKirish: 0, tokenChiqish: 0, jurnal: [] };
  await ombor.qosh(ish);
  void rejaTuz(ish.id);
  return ish.id;
}

// ---------------- Parcha va o'qituvchi izohlari ----------------
const bolimOl = (id: string, bid: string) => ombor.ish(id)!.bolimlar.find((b) => b.id === bid)!;

/** Faqat bitta parchani qayta yozadi: AI'ga butun bo'lim emas, shu parcha yuboriladi. */
export const parchaYoz = (id: string, bid: string, n: number, parcha: string, izoh: string) => yugur(id, "toxtagan", async (signal) => {
  const i = ombor.ish(id)!, b = bolimOl(id, bid), v = parchalar(b.matn);
  if (v[n] !== parcha) throw new Error("Bo'lim matni o'zgargan, parchani qaytadan tanlang.");
  jonliYoz(id, { bosqich: "Parcha qayta yozilmoqda" });
  const javob = await sora(id, signal, [
    `Mavzu: ${i.malumot.mavzu}\nBo'lim: ${b.sarlavha}`,
    v[n - 1] && `\nOldingi parcha (o'zgartirilmaydi):\n${v[n - 1].slice(-500)}`,
    `\nQayta yoziladigan parcha:\n<parcha>\n${parcha}\n</parcha>`,
    v[n + 1] && `\nKeyingi parcha (o'zgartirilmaydi):\n${v[n + 1].slice(0, 500)}`,
    `\nTalab: ${izoh || "aniqroq va ravonroq qilib qayta yoz"}`,
    "\nFaqat <parcha> o'rniga qo'yiladigan yangi matnni yoz, teglarsiz va izohsiz. Havolalar [n] va rasm belgilarini saqla.",
  ].filter(Boolean).join("\n"), { tahrir: true });
  const yangi = havolaTekshir(javob.replace(/<\/?parcha>/g, "").trim(), i.manbalar.length);
  if (!yangi) throw new Error("AI bo'sh javob qaytardi");
  v[n] = yangi;
  await bolimYoz(id, bid, { matn: v.join("\n\n"), tarix: tarixga(b, "Parchani qayta yozishdan oldin") });
  await kodlarniBajar(id, bid, signal);
}, true);

/** Izohlarni o'qib, qaysi bo'limda nima qilish kerakligini aniqlaydi. Matn hali o'zgarmaydi. */
export const izohTahlil = (id: string, izoh: string) => yugur(id, "toxtagan", async (signal) => {
  const i = ombor.ish(id)!, yozilgan = i.bolimlar.filter((b) => b.matn);
  jonliYoz(id, { bosqich: "Izohlar bo'limlarga taqsimlanmoqda" });
  const r = await soraJson(id, signal, `Mavzu: ${i.malumot.mavzu}\n\n${ishNomi(i)}ning bo'limlari:\n${yozilgan.map((b, n) => `${n + 1}. ${b.raqam} ${b.sarlavha} — ${b.qisqacha.slice(0, 300)}`).join("\n")}\n\nO'qituvchi izohlari:\n${izoh}\n\nHar bir izohni bajarish uchun qaysi bo'limni qanday o'zgartirish kerakligini aniqla. Faqat izoh tegishli bo'limlarni ol. Matnni o'zgartirib bo'lmaydigan izohlarni (titul, format, yangi bob, manbalar ro'yxati) "eslatma"ga yoz: dastur ularni o'zi bajarmaydi, shuning uchun foydalanuvchi qo'lda qilishi kerakligini ayt.\n\nFaqat JSON: {"ozgarishlar":[{"bolim":1,"topshiriq":"nima qilinadi"}],"eslatma":""}`, (v) => {
    if (!Array.isArray(v?.ozgarishlar)) throw new Error("ozgarishlar ro'yxati yo'q");
    const birga = new Map<string, string>();
    for (const o of v.ozgarishlar) {
      const b = yozilgan[Number(o?.bolim) - 1];
      if (b && o.topshiriq) birga.set(b.id, [birga.get(b.id), String(o.topshiriq)].filter(Boolean).join(" "));
    }
    return { tuzatishlar: [...birga].map(([bid, topshiriq]) => ({ bid, topshiriq })), eslatma: String(v.eslatma ?? "") };
  });
  await ombor.saqla(id, (x) => ({ ...x, tuzatishlar: r.tuzatishlar, tuzatishEslatma: r.eslatma || (r.tuzatishlar.length ? "" : "Izohlarga mos bo'lim topilmadi.") }));
}, true);

/** Kutayotgan topshiriqlarni birma-bir bajaradi. Uzilsa, bajarilmaganlari ro'yxatda qoladi. */
export const tuzatishBajar = (id: string) => yugur(id, "toxtagan", async (signal) => {
  for (const t of [...(ombor.ish(id)!.tuzatishlar ?? [])]) {
    const i = ombor.ish(id)!, b = i.bolimlar.find((x) => x.id === t.bid);
    if (b?.matn) {
      jonliYoz(id, { bosqich: `Izoh bo'yicha tuzatilmoqda: ${b.raqam} ${b.sarlavha}` });
      const javob = await sora(id, signal, `${malumotMatni(i.malumot)}\n\nBo'lim: ${b.raqam} ${b.sarlavha}\nManbalar soni: ${i.manbalar.length}.\n\nHozirgi matn:\n${b.matn}\n\nO'qituvchi izohi bo'yicha topshiriq: ${t.topshiriq}\n\nShu topshiriqni bajarib, bo'limning TO'LIQ matnini qaytar. Izoh tegmagan joylarni o'zgartirma; havolalar [n], rasm belgilari va jadvallarni saqla. Eng oxirida <qisqacha>2-4 gaplik bayon</qisqacha>.`, { tahrir: true });
      const { matn, qisqacha } = qisqachaAjrat(javob);
      await bolimYoz(id, t.bid, { matn: havolaTekshir(matn, i.manbalar.length), qisqacha: qisqacha || b.qisqacha, tarix: tarixga(b, `Izohdan oldin: ${t.topshiriq}`) });
      await kodlarniBajar(id, t.bid, signal);
    }
    await ombor.saqla(id, (x) => ({ ...x, tuzatishlar: x.tuzatishlar?.filter((y) => y.bid !== t.bid) }));
  }
  await jurnal(id, "O'qituvchi izohlari bajarildi.");
}, true);
