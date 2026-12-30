import { afterEach, describe, expect, it, vi } from "vitest";
import { ichkiAjrat, tahlil, tutuq } from "../src/lib/tahlil";
import { grafikOqi, grafikSvg, ifoda } from "../src/lib/grafik";
import { AIZanjir, butunQism, jsonOl, type Hodisa } from "../src/lib/ai";
import { crossrefMatn, oxshash, qoldaManbalar } from "../src/lib/manbalar";
import { havolaTekshir, manbaToldir, qisqachaAjrat, rejaTekshir } from "../src/lib/generator";
import { docxYasa } from "../src/lib/docx";
import JSZip from "jszip";
import { omml } from "../src/lib/omml";
import type { Provayder } from "../src/lib/turlar";

describe("matn tahlili", () => {
  it("bloklarni ajratadi va nomni keyingi jadval yoki kodga beradi", () => {
    const b = tahlil("### Nom\nBir\nikki\n\nJadval: T\n| a | b |\n|---|---|\n| $|x|$ | `c|d` |\n\nListing: K\n```python\nprint(1)\n```\n$$\nx^2\n$$\n1. bir\n2. ikki\n- uch");
    expect(b.map((x) => x.t)).toEqual(["sarlavha", "abzats", "jadval", "kod", "formula", "royxat", "royxat"]);
    expect(b[2]).toMatchObject({ nom: "T" });
    expect((b[2] as any).v[1]).toEqual([[{ t: "formula", v: "|x|" }], [{ t: "kod", v: "c|d" }]]);
    expect(b[3]).toMatchObject({ nom: "K", ishga: true, v: "print(1)" });
  });
  it("tutuq belgisini to'g'rilaydi, formula va kodga tegmaydi", () => {
    expect(tutuq("o'zbek, ma'no, G`alaba")).toBe("o‘zbek, ma’no, G‘alaba");
    expect(ichkiAjrat("bo'lsa $f'(x)$ va `o'q`")).toEqual([{ t: "matn", v: "bo‘lsa " }, { t: "formula", v: "f'(x)" }, { t: "matn", v: " va " }, { t: "kod", v: "o'q" }]);
  });
  it("AI unutgan qavsni yopadi, nomdagi kod belgisini olib tashlaydi", () => {
    expect(ichkiAjrat("$\\frac{s}{s^2+1$")).toEqual([{ t: "formula", v: "\\frac{s}{s^2+1}" }]);
    expect(ichkiAjrat("$\\{f$")).toEqual([{ t: "formula", v: "\\{f" }]);
    expect(tahlil("Listing: `laplace` buyrug'i\n```maple\nx;\n```")[0]).toMatchObject({ nom: "laplace buyrug‘i", ishga: false });
  });
  it("yopilmagan blokda osilib qolmaydi", () => {
    expect(tahlil("```maple\nrestart;")).toHaveLength(1);
    expect(tahlil("$$ x + 1")).toHaveLength(1);
    expect(tahlil("| a |\nmatn")).toBeDefined();
  });
});

describe("grafik", () => {
  it("ifodani hisoblaydi", () => {
    expect(ifoda("2+3*x^2")(2)).toBe(14);
    expect(ifoda("-x^2")(3)).toBe(-9);
    expect(ifoda("exp(-2*t)*sin(pi/2)")(0)).toBe(1);
    expect(ifoda("2^-1")(0)).toBe(0.5);
  });
  it("begona kodni rad etadi", () => {
    for (const s of ["alert(1)", "x;y", "constructor", "sin x", "(1", "2 x"]) expect(() => ifoda(s)(1), s).toThrow();
    expect(grafikOqi("{buzuq")).toBeNull();
  });
  it("uzilishli funksiyada ham cheksiz son yozmaydi", () => {
    const g = grafikOqi('{"nom":"g","oraliq":[-1,1],"chiziqlar":[{"nomi":"1/x","ifoda":"1/x"}]}')!;
    expect(grafikSvg(g)).not.toMatch(/NaN|Infinity/);
  });
});

describe("yordamchilar", () => {
  it("JSON'ni ortiqcha gap ichidan oladi", () => {
    expect(jsonOl('Mana:\n```json\n{"a":[1]}\n```\nBo\'ldi')).toEqual({ a: [1] });
    expect(jsonOl('javob {"a":1} tamom')).toEqual({ a: 1 });
    expect(() => jsonOl("yo'q")).toThrow();
  });
  it("yarim matnni butun abzatsda kesadi", () => {
    expect(butunQism("bir\n\nikki yar")).toBe("bir");
    expect(butunQism("bir\n\nListing: K\n```py\na\n\nb")).toBe("bir");
  });
  it("manbani rasmiylashtiradi", () => {
    expect(crossrefMatn({ title: ["A <i>B</i>"], issued: { "date-parts": [[2006]] }, author: [{ family: "Abate", given: "Joseph" }], "container-title": ["J"], volume: "18", page: "1-2", DOI: "10.1/x" }))
      .toBe("Abate J. A B // J. 2006. Vol. 18. P. 1-2. DOI: 10.1/x");
    expect(crossrefMatn({ title: ["T"], issued: { "date-parts": [[2002]] }, author: [{ family: "D$rquot$Amore", given: "L." }, { family: "ABELL", given: "MARTHA L." }] })).toBe("D’Amore L., Abell M.L. T — 2002.");
    expect(crossrefMatn({ title: ["Muallifsiz"] })).toBeNull();
    expect(oxshash("The Laplace Transform", "Laplace transform theory")).toBeGreaterThan(0.6);
    expect(qoldaManbalar("1. Bir\n\n- Ikki https://a.uz").map((m) => m.matn)).toEqual(["Bir", "Ikki https://a.uz"]);
  });
  it("LaTeX formulani Word formulasiga o'giradi", () => {
    for (const f of ["\\frac{a}{b}", "\\int_0^\\infty e^{-st} f(t)\\,dt", "\\sum_{k=1}^{n} a_k", "\\lim_{x\\to 0} f(x)", "\\begin{cases} 1, & x>0 \\\\ 0, & x<0 \\end{cases}", "\\sqrt[3]{x}", "|x| < 1", "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}"]) {
      const x = omml(f);
      expect(x, f).toMatch(/^<m:oMath>/);
      expect(new DOMParser().parseFromString(`<r xmlns:m="m" xmlns:w="w">${x}</r>`, "text/xml").querySelector("parsererror"), f).toBeNull();
    }
    expect(omml("\\frac{")).toBeNull();
    // Integral ostidagi ifoda bo'sh katak bo'lib qolmaydi, tizim qavsi cho'ziladi
    expect(omml("\\int_0^1 f\\,dx = 1")).toMatch(/<m:e><m:r>.*f<\/m:t>.*<\/m:e><\/m:nary>.*=/);
    expect(omml("\\begin{cases}1\\\\0\\end{cases}")).toContain('<m:begChr m:val="{"/><m:endChr m:val=""/>');
  });
});

describe("reja", () => {
  it("raqam va BOB so'zini nomdan olib tashlaydi, betlarni jami hajmga moslaydi", () => {
    const b = (n: string) => ({ nomi: n, paragraflar: [{ nomi: "1.1. Bir", bet: 2 }, { nomi: "2 o'lchovli integral", bet: 4 }] });
    const r = rejaTekshir({ boblar: [b("I-BOB. Nazariya"), b("2-bob: Amaliyot")] }, 40);
    expect(r.boblar.map((x) => x.nomi)).toEqual(["Nazariya", "Amaliyot"]);
    expect(r.boblar[0].paragraflar.map((x) => x.nomi)).toEqual(["Bir", "2 o'lchovli integral"]);
    const jami = r.boblar.flatMap((x) => x.paragraflar).reduce((a, p) => a + p.bet, 0);
    expect(Math.abs(jami - 32)).toBeLessThanOrEqual(1);
  });
  it("yo'q manbaga havolani olib tashlaydi, kodga tegmaydi", () => {
    expect(havolaTekshir("Bor [1, 2]. Yo'q [9]. `a[9]` $x[9]$", 3)).toBe("Bor [1, 2]. Yo'q. `a[9]` $x[9]$");
    expect(qisqachaAjrat("matn\n<qisqacha>q</qisqacha>")).toEqual({ matn: "matn", qisqacha: "q" });
    expect(qisqachaAjrat("matn\n<qisxacha>q</qisxacha>")).toEqual({ matn: "matn", qisqacha: "q" });
  });
});

describe("AI zanjiri", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  const p = (tur: Provayder["tur"]): Provayder => ({ id: tur, tur, kalit: "k", model: "m", manzil: "https://" + tur, yoqilgan: true });
  const oqim = (q: string[], uz = false) => new Response(new ReadableStream({ async start(c) { for (const x of q) { c.enqueue(new TextEncoder().encode(`data: ${x}\n\n`)); await new Promise((r) => setTimeout(r, 1)); } if (uz) c.error(new Error("uzildi")); else c.close(); } }));
  const oa = (s: string, f: string | null = null) => JSON.stringify({ choices: [{ delta: { content: s }, finish_reason: f }] });
  const sora = (z: AIZanjir, h: Hodisa[] = []) => z.sora({ tizim: "t", matn: "savol", signal: new AbortController().signal }, (x) => h.push(x));

  it("limitda keyingisiga o'tadi, uzilsa yozilgan joydan davom etadi", async () => {
    const tanalar: string[] = [];
    let n = 0;
    vi.stubGlobal("fetch", async (u: string, i: RequestInit) => {
      tanalar.push(String(i.body));
      if (u.startsWith("https://gemini")) return new Response('{"error":{"message":"quota","details":[{"retryDelay": "600s"}]}}', { status: 429 });
      return ++n === 1 ? oqim([oa("Birinchi abzats.\n\nIkkin")], true) : oqim([oa("Ikkinchi abzats.", "stop")]);
    });
    const h: Hodisa[] = [];
    const j = await sora(new AIZanjir(() => [p("gemini"), p("openrouter"), { ...p("openrouter"), id: "ikkinchi" }]), h);
    expect(j.matn).toBe("Birinchi abzats.\n\nIkkinchi abzats.");
    expect(tanalar[2]).toContain("Birinchi abzats.");
    expect(h.filter((x) => x.tur === "almashdi")).toHaveLength(2);
  });
  it("hamma kalit yaroqsiz bo'lsa, kutmasdan xato beradi", async () => {
    vi.stubGlobal("fetch", async () => new Response('{"error":{"message":"bad key"}}', { status: 401 }));
    await expect(sora(new AIZanjir(() => [p("gemini"), p("openrouter")]))).rejects.toThrow(/bad key/);
  });
  it("bitta kalitdagi modellar navbat bilan ishlaydi, bepul rejimda yo'q modelni kutmaydi", async () => {
    const m: string[] = [];
    vi.stubGlobal("fetch", async (_: string, i: RequestInit) => {
      m.push(JSON.parse(String(i.body)).model);
      return m.length === 1 ? new Response('{"error":{"message":"Quota exceeded, limit: 0, model: a"}}', { status: 429 }) : oqim([oa("ha", "stop")]);
    });
    const z = new AIZanjir(() => [{ ...p("openrouter"), model: "a, b" }]);
    expect((await sora(z)).matn).toBe("ha");
    await sora(z);
    expect(m).toEqual(["a", "b", "b"]);
  });
  it("OpenRouter: matnda qisqa o'ylaydi, rejada to'liq; kunlik limitda uzoq kutadi", async () => {
    const t: any[] = [];
    vi.stubGlobal("fetch", async (_: string, i: RequestInit) => { t.push(JSON.parse(String(i.body))); return t.length === 3 ? new Response('{"error":{"message":"Rate limit exceeded: free-models-per-day"}}', { status: 429 }) : oqim([oa("ha", "stop")]); });
    const z = new AIZanjir(() => [{ ...p("openrouter"), model: "a, b" }]), signal = new AbortController().signal, h: Hodisa[] = [];
    await sora(z);
    await z.sora({ tizim: "t", matn: "reja", json: true, signal }, () => {});
    await sora(z, h);
    expect(t.map((x) => x.reasoning?.effort)).toEqual(["low", undefined, "low", "low"]);
    expect(h.find((x) => x.tur === "almashdi")!.matn).toMatch(/Bugungi limit tugadi/);
  });
  it("hammasi band bo'lsa kutib, keyin davom etadi", async () => {
    let n = 0;
    vi.stubGlobal("fetch", async () => (++n === 1 ? new Response("{}", { status: 429, headers: { "retry-after": "1" } }) : oqim([oa("ha", "stop")])));
    const h: Hodisa[] = [];
    expect((await sora(new AIZanjir(() => [p("openrouter")]), h)).matn).toBe("ha");
    expect(h.some((x) => x.tur === "kutilmoqda")).toBe(true);
  });
});

describe("qo'llanma formati", () => {
  const ish = (titul: boolean): any => ({
    malumot: { mavzu: "M", fan: "F", talaba: "Ali", guruh: "", universitet: "U", fakultet: "Fizika-matematika", kafedra: "Amaliy matematika", yonalish: "", oqituvchi: "", shahar: "Q", yil: "2026",
      format: { shrift: "Times New Roman", olcham: 14, interval: 1.5, qogoz: "A4", hoshiya: "muqova", titul, gerb: false } },
    reja: null, manbalar: [], rasmlar: {},
    bolimlar: [{ tur: "kirish", matn: "Matn.", natijalar: {}, sarlavha: "Kirish", bob: 0 }],
  });
  const xml = async (titul: boolean) => (await JSZip.loadAsync(await docxYasa(ish(titul), async () => { throw new Error("rasm yo'q"); }))).file("word/document.xml")!.async("string");

  it("hoshiyalar chap 3, o'ng 1, yuqori va past 2,5 sm", async () => {
    expect(await xml(false)).toContain('w:top="1418" w:right="567" w:bottom="1418" w:left="1700"');
  });
  it("titulsiz hujjat mundarijadan boshlanadi, titulda kafedra bor", async () => {
    const yoq = await xml(false), bor = await xml(true);
    expect(yoq).not.toContain("KURS ISHI");
    expect(yoq).not.toContain("<w:titlePg/>");
    expect(bor).toContain("AMALIY MATEMATIKA KAFEDRASI");
  });
  it("manbalar kerakli songacha to'ldiriladi", () => {
    expect(manbaToldir(["a", "b", "c", "d"], [3], 3)).toEqual({ royxat: ["c", "a", "b"], qoshildi: 2 });
    expect(manbaToldir(["a", "b"], [1, 2], 1).qoshildi).toBe(0);
  });
});
