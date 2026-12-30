// AI provayderlar zanjiri. Biri ishlamasa (limit, tarmoq, kalit), keyingisi davom ettiradi.
import Anthropic from "@anthropic-ai/sdk";
import type { Provayder, ProvayderTuri } from "./turlar";

export type XatoTuri = "kalit" | "model" | "limit" | "server" | "tarmoq" | "rad" | "sorov";
export class AIXato extends Error {
  tur: XatoTuri; kutish: number;
  constructor(tur: XatoTuri, xabar: string, kutish = 0) { super(xabar); this.name = "AIXato"; this.tur = tur; this.kutish = kutish; }
}
export class ToxtatildiXato extends Error { constructor() { super("To'xtatildi"); this.name = "ToxtatildiXato"; } }

export const PROVAYDER: Record<ProvayderTuri, { nomi: string; manzil: string; model: string; kalitJoyi: string; izoh: string; narx?: { narxKirish: number; narxChiqish: number } }> = {
  gemini: { nomi: "Google Gemini", manzil: "https://generativelanguage.googleapis.com", model: "gemini-4-hydrogen, gemini-flash-latest, gemini-3.8-flash, gemini-3.6-flash, gemini-flash-lite-latest", kalitJoyi: "https://aistudio.google.com/apikey", izoh: "Gmail hisobi bilan kalit olinadi, limitli bepul rejimi bor." },
  openrouter: { nomi: "OpenRouter", manzil: "https://openrouter.ai/api/v1", model: "openrouter/free", kalitJoyi: "https://openrouter.ai/settings/keys", izoh: "Bitta kalit bilan ko'p model. “:free” bilan tugagan modellar bepul, lekin kunlik limiti bor.", narx: { narxKirish: 0, narxChiqish: 0 } },
  claude: { nomi: "Claude API", manzil: "https://api.anthropic.com", model: "claude-opus-5-6", kalitJoyi: "https://platform.claude.com/settings/keys", izoh: "Alohida to'lanadi, claude.ai obunasi bu yerda ishlamaydi.", narx: { narxKirish: 4, narxChiqish: 20 } },
  moslashuvchan: { nomi: "Boshqa (OpenAI formatida)", manzil: "", model: "", kalitJoyi: "", izoh: "Groq, DeepSeek, Ollama va OpenAI formatidagi boshqa xizmatlar." },
};

interface Sorov { tizim: string; matn: string; json?: boolean; signal: AbortSignal; oqim?: (jami: string) => void; boshi?: string }
interface Javob { matn: string; tugadi: boolean; kirish: number; chiqish: number }

const BIRINCHI = 45_000; // Gemini odatda birinchi belgini tez beradi, kechiksa model band
const JIMLIK = 90_000; // shuncha vaqt hech narsa kelmasa, aloqa uzilgan hisoblanadi
const MAX_TOKEN = 32_000;

function httpXato(holat: number, tana: string, bosh?: Headers): AIXato {
  let xabar = tana.slice(0, 300);
  try { const j = JSON.parse(tana); const e = (Array.isArray(j) ? j[0] : j).error; xabar = e?.message ?? xabar; } catch { /* matn holicha qoladi */ }
  const kutish = Number(bosh?.get("retry-after")) || Number(tana.match(/"retryDelay":\s*"([\d.]+)s"/)?.[1]) || 0;
  if (holat === 401 || holat === 403 || /api key not valid|invalid.*api.?key/i.test(xabar)) return new AIXato("kalit", `Kalit qabul qilinmadi: ${xabar}`);
  if (holat === 402 || /credit balance/i.test(xabar)) return new AIXato("kalit", `Hisobda mablag' yetarli emas: ${xabar}`);
  if (holat === 404) return new AIXato("model", `Model topilmadi: ${xabar}`);
  // "limit: 0" bepul rejimda bu model umuman yo'qligini bildiradi, kutish foydasiz
  if (holat === 429 && /limit: 0\b/.test(xabar)) return new AIXato("model", "Bu model bepul kalitda ochiq emas");
  if (holat === 429 && /PerDay/i.test(tana)) return new AIXato("limit", "Bugungi limit tugadi", Math.max(kutish, 1800));
  if (holat === 429) return new AIXato("limit", `Limit tugadi: ${xabar}`, kutish);
  if (holat === 408 || holat >= 500) return new AIXato("server", `Server xatosi (${holat}): ${xabar}`, kutish);
  return new AIXato("sorov", `So'rov rad etildi (${holat}): ${xabar}`);
}

async function* sse(url: string, init: RequestInit): AsyncGenerator<any> {
  const r = await fetch(url, init);
  if (!r.ok) throw httpXato(r.status, await r.text(), r.headers);
  const o = r.body!.pipeThrough(new TextDecoderStream()).getReader();
  let bufer = "";
  try {
    for (;;) {
      const { done, value } = await o.read();
      bufer += value ?? "";
      const q = bufer.split(/\r?\n/);
      bufer = done ? "" : q.pop()!;
      for (const s of q) {
        if (!s.startsWith("data:")) continue;
        const v = s.slice(5).trim();
        if (v && v !== "[DONE]") yield JSON.parse(v);
      }
      if (done) return;
    }
  } finally { o.cancel().catch(() => {}); }
}

async function gemini(p: Provayder, s: Sorov, belgi: () => void): Promise<Javob> {
  const j: Javob = { matn: "", tugadi: false, kirish: 0, chiqish: 0 };
  const url = `${p.manzil || PROVAYDER.gemini.manzil}/v1beta/models/${encodeURIComponent(p.model.replace(/^models\//, ""))}:streamGenerateContent?alt=sse`;
  const tana = {
    systemInstruction: { parts: [{ text: s.tizim }] },
    contents: [{ role: "user", parts: [{ text: s.matn }] }],
    generationConfig: {
      maxOutputTokens: MAX_TOKEN,
      // Model o'ylayotganini bildirib turadi: shunda osilib qolgan so'rovni uzoq o'ylashdan ajratsa bo'ladi
      thinkingConfig: { includeThoughts: true },
      ...(s.json && { responseMimeType: "application/json" }),
    },
  };
  for await (const e of sse(url, { method: "POST", signal: s.signal, headers: { "content-type": "application/json", "x-goog-api-key": p.kalit }, body: JSON.stringify(tana) })) {
    belgi();
    if (e.error) throw httpXato(e.error.code ?? 500, JSON.stringify(e));
    if (e.promptFeedback?.blockReason) throw new AIXato("rad", `Gemini so'rovni rad etdi: ${e.promptFeedback.blockReason}`);
    const n = e.candidates?.[0];
    for (const q of n?.content?.parts ?? []) if (q.text && !q.thought) j.matn += q.text;
    if (e.usageMetadata) { j.kirish = e.usageMetadata.promptTokenCount ?? 0; j.chiqish = (e.usageMetadata.candidatesTokenCount ?? 0) + (e.usageMetadata.thoughtsTokenCount ?? 0); }
    if (n?.finishReason === "STOP") j.tugadi = true;
    else if (n?.finishReason && n.finishReason !== "MAX_TOKENS") throw new AIXato("rad", `Gemini javobni to'xtatdi: ${n.finishReason}`);
    s.oqim?.(j.matn);
  }
  return j;
}

async function openai(p: Provayder, s: Sorov, belgi: () => void): Promise<Javob> {
  const j: Javob = { matn: "", tugadi: false, kirish: 0, chiqish: 0 };
  const manzil = (p.manzil || PROVAYDER[p.tur].manzil).replace(/\/+$/, "");
  const tana = { model: p.model, stream: true, stream_options: { include_usage: true }, messages: [{ role: "system", content: s.tizim }, { role: "user", content: s.matn }] };
  for await (const e of sse(`${manzil}/chat/completions`, { method: "POST", signal: s.signal, headers: { "content-type": "application/json", ...(p.kalit && { authorization: `Bearer ${p.kalit}` }) }, body: JSON.stringify(tana) })) {
    belgi();
    if (e.error) throw httpXato(Number(e.error.code) || 500, JSON.stringify(e));
    const n = e.choices?.[0];
    j.matn += n?.delta?.content ?? "";
    if (e.usage) { j.kirish = e.usage.prompt_tokens ?? 0; j.chiqish = e.usage.completion_tokens ?? 0; }
    if (n?.finish_reason === "stop") j.tugadi = true;
    if (n?.finish_reason === "content_filter") throw new AIXato("rad", "Provayder javobni filtrladi");
    if (n?.finish_reason === "error") throw new AIXato("server", "Provayder yozish o'rtasida xato berdi");
    s.oqim?.(j.matn);
  }
  return j;
}

const claudeMijoz = (p: Provayder) =>
  // Ilova faqat egasining kompyuterida ishlaydi va kalit uning o'ziniki, shuning uchun brauzerdan chaqirish joiz.
  new Anthropic({ apiKey: p.kalit, baseURL: p.manzil || undefined, dangerouslyAllowBrowser: true, maxRetries: 0 });

async function claude(p: Provayder, s: Sorov, belgi: () => void): Promise<Javob> {
  const j: Javob = { matn: "", tugadi: false, kirish: 0, chiqish: 0 };
  try {
    const oqim = claudeMijoz(p).messages.stream({
      model: p.model, max_tokens: MAX_TOKEN,
      system: [{ type: "text", text: s.tizim, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: s.matn }],
    }, { signal: s.signal });
    oqim.on("streamEvent", belgi);
    oqim.on("text", (d) => { j.matn += d; s.oqim?.(j.matn); });
    const x = await oqim.finalMessage();
    if (x.stop_reason === "refusal") throw new AIXato("rad", "Claude so'rovni rad etdi");
    j.tugadi = x.stop_reason === "end_turn";
    j.kirish = x.usage.input_tokens + (x.usage.cache_read_input_tokens ?? 0) + (x.usage.cache_creation_input_tokens ?? 0);
    j.chiqish = x.usage.output_tokens;
    return j;
  } catch (e) {
    if (e instanceof Anthropic.APIUserAbortError || e instanceof AIXato) throw e;
    if (e instanceof Anthropic.APIConnectionError) throw new AIXato("tarmoq", "Claude serveriga ulanib bo'lmadi");
    if (e instanceof Anthropic.APIError) throw httpXato(e.status ?? 500, JSON.stringify(e.error ?? { error: { message: e.message } }), e.headers);
    throw e;
  }
}

async function bitta(p: Provayder, s: Sorov): Promise<Javob> {
  const ich = new AbortController();
  let jim = false, taymer = 0 as unknown as ReturnType<typeof setTimeout>;
  const belgi = (ms = JIMLIK) => { clearTimeout(taymer); taymer = setTimeout(() => { jim = true; ich.abort(); }, ms); };
  const uz = () => ich.abort();
  s.signal.addEventListener("abort", uz);
  if (s.signal.aborted) ich.abort();
  belgi(p.tur === "gemini" ? BIRINCHI : JIMLIK);
  try {
    const fn = p.tur === "gemini" ? gemini : p.tur === "claude" ? claude : openai;
    const j = await fn(p, { ...s, signal: ich.signal }, () => belgi());
    if (!j.matn.trim()) throw new AIXato("server", "Bo'sh javob keldi");
    return j;
  } catch (e) {
    if (s.signal.aborted) throw new ToxtatildiXato();
    if (e instanceof AIXato) throw e;
    throw jim ? new AIXato("tarmoq", "Uzoq vaqt javob kelmadi", 300) : new AIXato("tarmoq", `Aloqa uzildi: ${(e as Error).message}`);
  } finally { clearTimeout(taymer); s.signal.removeEventListener("abort", uz); }
}

export const kut = (ms: number, signal: AbortSignal) => new Promise<void>((ok, yoq) => {
  if (signal.aborted) return yoq(new ToxtatildiXato());
  const t = setTimeout(() => { signal.removeEventListener("abort", uz); ok(); }, ms);
  const uz = () => { clearTimeout(t); yoq(new ToxtatildiXato()); };
  signal.addEventListener("abort", uz, { once: true });
});

/** Yarim yozilgan matnni oxirgi butun abzatsgacha qirqadi (ochiq kod bloki bo'lsa, undan oldingacha). */
export function butunQism(s: string): string {
  let v = s.slice(0, Math.max(0, s.lastIndexOf("\n\n")));
  if ((v.match(/^\s*```/gm)?.length ?? 0) % 2) v = v.slice(0, v.lastIndexOf("```"));
  if ((v.match(/\$\$/g)?.length ?? 0) % 2) v = v.slice(0, v.lastIndexOf("$$"));
  return v.replace(/\n(?:Jadval|Listing|Rasm):[^\n]*\s*$/, "").trimEnd();
}

/** Model maydonida vergul bilan bir nechta model yozilishi mumkin: har biri alohida navbat va limitga ega. */
export const yoyish = (p: Provayder): Provayder[] => p.model.split(",").map((m) => m.trim()).filter(Boolean).map((model) => ({ ...p, id: `${p.id}|${model}`, model }));

interface Dam { gacha: number; ketma: number }
export interface Hodisa { tur: "ishlatildi" | "almashdi" | "kutilmoqda"; matn: string; provayder?: string; gacha?: number }

export class AIZanjir {
  private dam = new Map<string, Dam>();
  private olish: () => Provayder[];
  constructor(olish: () => Provayder[]) { this.olish = olish; }

  /** Sozlama o'zgarganda (yangi kalit va h.k.) eski taqiqlar bekor bo'ladi. */
  tozala() { this.dam.clear(); }

  /**
   * Javob to'liq kelguncha urinadi. Yozish o'rtasida uzilsa, keyingi provayder
   * yozilgan joydan davom etadi. Hammasi band bo'lsa, eng yaqin muddatni kutadi.
   */
  async sora(s: Sorov, hodisa: (h: Hodisa) => void): Promise<Javob> {
    const jami: Javob = { matn: s.boshi ?? "", tugadi: false, kirish: 0, chiqish: 0 };
    let kesildi = 0, sorovXato = 0;
    const xatolar = new Map<string, string>();
    for (;;) {
      const bor = this.olish().filter((p) => p.yoqilgan && (p.kalit || p.tur === "moslashuvchan")).flatMap(yoyish);
      if (!bor.length) throw new AIXato("kalit", "Birorta ham AI provayder ulanmagan. Sozlamalarda kalit kiriting.");
      const hozir = Date.now();
      const p = bor.find((b) => (this.dam.get(b.id)?.gacha ?? 0) <= hozir);
      if (!p) {
        const muddat = Math.min(...bor.map((b) => this.dam.get(b.id)!.gacha));
        if (muddat === Infinity) throw new AIXato("kalit", "Hech bir provayder ishlamadi. " + [...xatolar.values()].join(" | "));
        hodisa({ tur: "kutilmoqda", matn: "Hamma provayder band, limit ochilishi kutilmoqda", gacha: muddat });
        await kut(Math.max(500, muddat - hozir), s.signal);
        continue;
      }
      const nom = `${PROVAYDER[p.tur].nomi} (${p.model})`;
      const boshi = jami.matn;
      const matn = boshi
        ? `${s.matn}\n\n---\nJavobning bir qismi yozib bo'lingan, u quyida. Uni takrorlama va izoh berma: aynan to'xtagan joydan davom ettirib, faqat davomini yoz.\n<yozilgan>\n${boshi}\n</yozilgan>`
        : s.matn;
      const ulash = (v: string) => (boshi ? `${boshi}\n\n${v.replace(/^\s*<yozilgan>\s*/, "").trimStart()}` : v);
      let songgi = "";
      hodisa({ tur: "ishlatildi", matn: nom, provayder: nom });
      try {
        const j = await bitta(p, { ...s, matn, oqim: (v) => { songgi = v; s.oqim?.(ulash(v)); } });
        this.dam.delete(p.id);
        jami.kirish += j.kirish; jami.chiqish += j.chiqish;
        if (j.tugadi || s.json || ++kesildi > 4) return { ...jami, matn: ulash(j.matn), tugadi: j.tugadi };
        jami.matn = butunQism(ulash(j.matn)) || boshi;
      } catch (e) {
        if (!(e instanceof AIXato)) throw e;
        if (!s.json) { const b = butunQism(ulash(songgi)); if (b.length > jami.matn.length) jami.matn = b; }
        const ketma = (this.dam.get(p.id)?.ketma ?? 0) + 1;
        const doimiy = e.tur === "kalit" || e.tur === "model";
        if (e.tur === "sorov" || e.tur === "rad") {
          // Bu xato provayderga emas, so'rovga tegishli bo'lishi mumkin: hammasi rad etsa, cheksiz aylanmaymiz.
          if (++sorovXato >= bor.length * 2) throw e;
        }
        // Boshqa bo'sh model bor bo'lsa, band modelga shoshilib qaytilmaydi: har qaytish vaqt yo'qotadi.
        const boshqa = bor.some((b) => b.id !== p.id && (this.dam.get(b.id)?.gacha ?? 0) <= Date.now());
        const soniya = e.kutish || (e.tur === "limit" ? Math.min(900, 30 * 2 ** (ketma - 1)) : Math.min(300, (boshqa ? 60 : 5) * 3 ** (ketma - 1)));
        this.dam.set(p.id, { gacha: doimiy ? Infinity : Date.now() + soniya * 1000, ketma });
        // Kalit yaroqsiz bo'lsa, shu provayderning boshqa modellarini sinash befoyda
        if (e.tur === "kalit") for (const b of bor) if (b.tur === p.tur && b.kalit === p.kalit) this.dam.set(b.id, { gacha: Infinity, ketma });
        xatolar.set(p.id, `${nom}: ${e.message}`);
        hodisa({ tur: "almashdi", matn: `${nom}: ${e.message}` });
      }
    }
  }
}

/** Har bir modelni alohida sinaydi. Birortasi ishlasa, kalit yaroqli. */
export async function sinab(p: Provayder): Promise<string> {
  const v = await Promise.all(yoyish(p).map(async (b) => {
    try { await bitta(b, { tizim: "Qisqa javob ber.", matn: "Faqat “tayyor” so'zini yoz.", signal: AbortSignal.timeout(40_000) }); return { ok: true, matn: `${b.model}: ishlayapti` }; }
    catch (e) { return { ok: false, matn: `${b.model}: ${e instanceof ToxtatildiXato ? "javob bermadi" : (e as Error).message.slice(0, 120)}` }; }
  }));
  const matn = v.map((x) => x.matn).join("\n");
  if (!v.some((x) => x.ok)) throw new Error(matn || "model yozilmagan");
  return matn;
}

export async function modellar(p: Provayder): Promise<string[]> {
  if (p.tur === "claude") {
    const v: string[] = [];
    for await (const m of claudeMijoz(p).models.list()) v.push(m.id);
    return v;
  }
  if (p.tur === "gemini") {
    const r = await fetch(`${p.manzil || PROVAYDER.gemini.manzil}/v1beta/models?pageSize=1000`, { headers: { "x-goog-api-key": p.kalit } });
    if (!r.ok) throw httpXato(r.status, await r.text());
    return (await r.json()).models.filter((m: any) => m.supportedGenerationMethods?.includes("generateContent")).map((m: any) => m.name.replace("models/", ""));
  }
  const r = await fetch(`${(p.manzil || PROVAYDER[p.tur].manzil).replace(/\/+$/, "")}/models`, { headers: p.kalit ? { authorization: `Bearer ${p.kalit}` } : {} });
  if (!r.ok) throw httpXato(r.status, await r.text());
  const ids: string[] = (await r.json()).data.map((m: any) => m.id);
  return p.tur === "openrouter" ? ["openrouter/free", ...ids.filter((i) => i.endsWith(":free")).sort(), ...ids.filter((i) => !i.endsWith(":free")).sort()] : ids.sort();
}

/** AI javobidan JSON'ni ajratib oladi: ```json bloki yoki ortiqcha gap bo'lsa ham. */
export function jsonOl(s: string): any {
  const t = s.replace(/^[\s\S]*?```(?:json)?\s*\n/, "").replace(/\n\s*```[\s\S]*$/, "");
  for (const v of [s, t]) {
    try { return JSON.parse(v); } catch { /* keyingi usul */ }
    const a = v.search(/[{[]/), b = Math.max(v.lastIndexOf("}"), v.lastIndexOf("]"));
    if (a >= 0 && b > a) try { return JSON.parse(v.slice(a, b + 1)); } catch { /* keyingi usul */ }
  }
  throw new Error("AI javobida JSON topilmadi");
}
