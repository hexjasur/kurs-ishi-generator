import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { docxYasa } from "../src/lib/docx";
import { betTaqsimla, oxirgiXulosasiz, rejaTekshir } from "../src/lib/generator";
import { hujjat, jamiBet, type Element } from "../src/lib/hujjat";
import { ASL_QOIDA } from "../src/lib/ombor";
import { svgOlcham, svgTozala } from "../src/lib/svg";
import { sxemaOqi, sxemaSvg } from "../src/lib/sxema";
import { oddiyMatn, tahlil } from "../src/lib/tahlil";
import { chegara, hisobot, ishoraTola, joyToldir, kerakManba, skrinshotJoylari } from "../src/lib/tahrir";
import { titulQatorlari } from "../src/lib/titul";
import { ishTuri, ishYoli } from "../src/lib/turi";
import type { Bolim, Ish } from "../src/lib/turlar";

const b = (y: Partial<Bolim>): Bolim => ({ id: y.raqam || y.tur!, tur: "paragraf", bob: 0, raqam: "", sarlavha: "S", vazifa: "", bet: 1, matn: "Matn.", qoralama: "", qisqacha: "", holat: "tayyor", xato: "", natijalar: {}, ...y });
const JOY = "[Skrinshot: Bosh sahifa | Menyu ko'rinsin]";
const SXEMA = '```sxema\n{"nom":"Algoritm","tugunlar":[{"id":"a","matn":"Boshlash","shakl":"boshi"},{"id":"b","matn":"Tugash","shakl":"boshi"}],"boglar":[["a","b"]]}\n```';
const ish = (tur: "bmi" | "kurs", matn = ""): Ish => ({
  id: "i", yaratilgan: 0, yangilangan: 0, holat: "tayyor", manbaIzlandi: true, tokenKirish: 0, tokenChiqish: 0, jurnal: [], rasmlar: {},
  malumot: { tur, mavzu: "Davomat tizimi", fan: "", talaba: "Ali Valiyev", guruh: "023-40", universitet: "Qarshi davlat universiteti", fakultet: "Fizika-matematika", kafedra: "Amaliy matematika", yonalish: "Amaliy matematika", oqituvchi: "dots. A. Aliyev", taqrizchi: "", mudir: "", shahar: "Qarshi", yil: "2027", dastur: "", talablar: "", tayyorReja: "", manbalar: "", bet: 70, avto: false,
    format: { shrift: "Times New Roman", olcham: 14, interval: 1.5, qogoz: "A4", hoshiya: "qardu", titul: true, gerb: false } },
  reja: { boblar: [1, 2, 3].map((n) => ({ nomi: `Bob ${n}`, paragraflar: [] })), ilova: "", qidiruv: [], kitoblar: [] },
  manbalar: [{ id: "m", matn: "Manba", havola: "", tur: "qolda" }],
  bolimlar: [b({ tur: "kirish", sarlavha: "Kirish" }), b({ bob: 1, raqam: "1.1", matn }), b({ tur: "bobxulosa", bob: 1, sarlavha: "I bob bo'yicha xulosa" }), b({ bob: 2, raqam: "2.1" }), b({ tur: "xulosa", sarlavha: "Xulosa" }), b({ tur: "ilova", id: "i1", sarlavha: "Kod" }), b({ tur: "ilova", id: "i2", sarlavha: "Jadval" })],
});
const matnlar = (e: Element[]) => e.flatMap((x) => (x.t === "abzats" ? [oddiyMatn(x.v)] : x.t === "h1" || x.t === "h2" || x.t === "yozuv" || x.t === "nom" ? [x.v] : []));

describe("BMI va kurs ishi ajratilgan", () => {
  it("turi yozilmagan eski ish kurs ishi hisoblanadi, chegaralari o'zgarmagan", () => {
    expect(ishTuri({ malumot: {} })).toBe("kurs");
    expect(ishYoli({ id: "x", malumot: {} })).toBe("/ish/x");
    expect(ishYoli({ id: "x", malumot: { tur: "bmi" } })).toBe("/bmi/x");
    expect([chegara(40), kerakManba(40)]).toEqual([[35, 50], 20]);
    expect([chegara(70, "bmi"), kerakManba(70, "bmi")]).toEqual([[60, 80], 30]);
  });
  it("AI qoidalari alohida, BMI qoidasida kurs ishi shablonidan foydalanilmaydi", () => {
    expect(ASL_QOIDA.bmiTuzilishQoidasi).toContain("bob bo'yicha xulosa");
    expect(ASL_QOIDA.tuzilishQoidasi).not.toContain("BMI");
  });
  it("titul: BMI'da rahbar, taqrizchi va himoya ustuni bor, kurs ishida yo'q", () => {
    const x = JSON.stringify(titulQatorlari(ish("bmi").malumot)), k = JSON.stringify(titulQatorlari(ish("kurs").malumot));
    for (const s of ["BITIRUV MALAKAVIY ISHI", "Himoyaga qo‘yildi", "Taqrizchi:", "Kafedra mudiri:"]) { expect(x).toContain(s); expect(k).not.toContain(s); }
    expect(x).not.toContain("KURS ISHI");
  });
});

describe("BMI rejasi", () => {
  const xom = { boblar: [1, 2, 3].map((n) => ({ nomi: `B${n}`, paragraflar: [{ nomi: "A a", bet: 4 }, { nomi: "B b", bet: 4 }, { nomi: "C c", bet: 4 }] })), ilova: "eski", ilovalar: [{ nomi: "1-ilova. Kod", vazifa: "v" }] };
  it("uch bob talab qiladi, ilovalarni o'qiydi, betni umumiy hajmga moslaydi", () => {
    const r = rejaTekshir(xom, 70, "bmi", 3);
    expect(r.ilovalar).toEqual([{ nomi: "Kod", vazifa: "v" }]);
    expect(r.ilova).toBe("");
    const jami = r.boblar.flatMap((x) => x.paragraflar).reduce((a, p) => a + p.bet, 0);
    expect(Math.abs(jami - (70 - 10 - 3 * 0.7 - 3))).toBeLessThanOrEqual(2.5);
    expect(() => rejaTekshir({ ...xom, boblar: xom.boblar.slice(0, 2) }, 70, "bmi", 3)).toThrow(/3 ta bob/);
    expect(rejaTekshir(xom, 40)).not.toHaveProperty("ilovalar");
    expect(betTaqsimla(r, 80, "bmi").boblar[0].paragraflar[0].bet).toBeGreaterThan(r.boblar[0].paragraflar[0].bet);
  });
});

describe("BMI hujjati", () => {
  const e = hujjat(ish("bmi", `Sxema {keyingi rasm}da, formula {keyingi formula}, jadval {keyingi jadval}da.\n\n${SXEMA}\n\n$$x^2$$\n\nOldin {oldingi rasm}.\n\n${JOY}`));
  it("sarlavhalar, bob xulosasi, adabiyotlar va alohida ilovalar", () => {
    const m = matnlar(e);
    for (const s of ["I BOB. BOB 1", "I bob bo‘yicha xulosa", "FOYDALANILGAN ADABIYOTLAR RO‘YXATI", "ILOVALAR", "1-ilova", "2-ilova", "Kod"]) expect(m).toContain(s);
    expect(e.some((x) => x.t === "imzo")).toBe(true);
    expect(jamiBet(ish("bmi"))).toBeGreaterThanOrEqual(10);
  });
  it("ishoralar raqamga aylanadi, yo'q raqam to'qilmaydi", () => {
    const m = matnlar(e);
    expect(m).toContain("Sxema 1.1-rasmda, formula (1.1) formula, jadval quyidagi jadvalda.");
    expect(m).toContain("Oldin 1.1-rasm.");
    expect(m).toContain("1.2-rasm. Bosh sahifa");
    expect(e.find((x) => x.t === "formula")).toMatchObject({ raqam: "(1.1)" });
  });
  it("kurs ishida formula raqamlanmaydi va sarlavhalar eskicha", () => {
    const k = hujjat(ish("kurs", "$$x^2$$"));
    expect(k.find((x) => x.t === "formula")).not.toHaveProperty("raqam");
    expect(matnlar(k)).toContain("I-BOB. BOB 1");
    expect(k.some((x) => x.t === "imzo" || x.t === "nom")).toBe(false);
  });
  it("Word: qardu hoshiyasi, raqamsiz titul va mundarija, skrinshot ramkasi", async () => {
    const f = ish("bmi", `$$x$$\n\n${JOY}`);
    const z = await JSZip.loadAsync(await docxYasa(f, async () => { throw new Error("rasm yo'q"); }));
    const x = await z.file("word/document.xml")!.async("string"), futer = await z.file("word/footer1.xml")!.async("string");
    expect(new DOMParser().parseFromString(x, "text/xml").querySelector("parsererror")).toBeNull();
    expect(x).toContain('w:top="1134" w:right="567" w:bottom="1418" w:left="1700"');
    expect(x.match(/<w:sectPr>/g)).toHaveLength(2);
    expect(x.match(/<w:footerReference/g)).toHaveLength(1);
    expect(x).toContain("SKRINSHOT UCHUN JOY");
    expect(x).toContain("(1.1)");
    expect(futer).toContain('<w:jc w:val="center"/>');
    f.malumot.format.titul = false;
    expect(await (await JSZip.loadAsync(await docxYasa(f, async () => { throw new Error(); }))).file("word/document.xml")!.async("string")).toContain('<w:pgNumType w:start="2"/>');
  });
});

describe("skrinshot joyi", () => {
  it("rasmga almashadi yoki o'chadi, qolgan matnga tegilmaydi", () => {
    const f = ish("bmi", `Bir.\n\n${JOY}\n\nIkki.`), [j] = skrinshotJoylari(f);
    expect(j).toMatchObject({ nom: "Bosh sahifa", izoh: "Menyu ko‘rinsin", manba: JOY });
    expect(joyToldir(j.bolim.matn, j.manba, { id: "r1", nom: j.nom })).toBe("Bir.\n\n![Bosh sahifa](rasm:r1)\n\nIkki.");
    expect(joyToldir(j.bolim.matn, j.manba)).toBe("Bir.\n\nIkki.");
  });
  it("hisobotda to'ldirilmagan joy, buzuq chizma va tilga olinmagan rasm ko'rinadi", () => {
    const h = hisobot(ish("bmi", `${JOY}\n\n\`\`\`sxema\n{buzuq\n\`\`\``)).map((x) => x.matn).join("\n");
    expect(h).toContain("Skrinshot kutilmoqda: 1.1");
    expect(h).toContain("Chizma o'qilmadi");
    expect(h).toContain("Matnda tilga olinmagan: 1.1-rasm");
    expect(h).toContain("Kirishda yetishmaydi");
    expect(hisobot(ish("kurs")).map((x) => x.matn).join()).not.toMatch(/Skrinshot|Kirishda/);
  });
});

describe("chizmalar", () => {
  it("sxema: sikl va uzun bog'larda ham hamma tugun chiziladi, koordinatalar chekli", () => {
    const s = sxemaOqi('{"nom":"N","tugunlar":[{"id":"a","matn":"A"},{"id":"b","matn":"B?","shakl":"shart"},{"id":"c","matn":"C <1>"},{"id":"d","matn":"Jadval","maydonlar":["id: int"]}],"boglar":[["a","b"],["b","c","ha"],["b","a","yo\'q"],["c","d"],["a","d"],["d","yoq"]]}')!;
    expect(s.boglar).toHaveLength(5);
    for (const yonalish of ["past", "ong"] as const) {
      const v = sxemaSvg({ ...s, yonalish });
      expect(v).not.toMatch(/NaN|Infinity|undefined/);
      expect(v.match(/<polyline/g)).toHaveLength(5);
      expect(v).toContain("C &lt;1&gt;");
      expect(new DOMParser().parseFromString(v, "image/svg+xml").querySelector("parsererror")).toBeNull();
    }
    expect(sxemaOqi('{"tugunlar":[{"id":"a","matn":"A"}],"boglar":[]}')).toBeNull();
    expect(sxemaSvg(sxemaOqi('{"nom":"J","tugunlar":[{"id":"a","matn":"talabalar","maydonlar":["id: int (PK)"]}]}')!)).toContain("id: int (PK)");
  });
  it("SVG'dan skript, hodisa va tashqi havola olib tashlanadi", () => {
    const v = svgTozala('<svg viewBox="0 0 200 100" onload="x()"><script>alert(1)</script><rect width="10" height="5" onclick="x()" fill="url(http://a)"/><image href="http://a"/><foreignObject><b>x</b></foreignObject><text x="1" y="2">A &amp; B</text></svg>')!;
    expect(v).not.toMatch(/script|onload|onclick|image|foreignObject|http:\/\/a|url\(/);
    expect(v).toContain("A &amp; B");
    expect(svgOlcham(v)).toEqual({ en: 900, boy: 450 });
    expect(svgTozala("<svg><rect/></svg>")).toBeNull();
    expect(tahlil('Rasm: Chizma nomi\n\n```svg\n<svg viewBox="0 0 9 5"><path d="M0 0"/></svg>\n```')[0]).toMatchObject({ t: "svg", nom: "Chizma nomi" });
  });
  it("tilga olinmagan rasm va jadvalga ishora qo'shiladi", () => {
    const sx = "```sxema\n{}\n```", jd = "Jadval: N\n| a |\n|---|\n| b |";
    expect(ishoraTola(`Birinchi.\n\n${sx}\n\nUmumiysi {keyingi rasm}da.\n\n${sx}`)).toBe(`Birinchi ({keyingi rasm}).\n\n${sx}\n\nUmumiysi {keyingi rasm}da.\n\n${sx}`);
    expect(ishoraTola(`Tarkibi quyidagi sxemada berilgan.\n\n${sx}\n\nKeyingi jadvalda va keyingi jadvallarda \`keyingi rasm\`.\n\n${jd}`)).toBe(`Tarkibi {keyingi rasm}da berilgan.\n\n${sx}\n\n{keyingi jadval}da va keyingi jadvallarda \`keyingi rasm\`.\n\n${jd}`);
    const bor = `### S\n\n${jd}\n\n{oldingi jadval}dan ko'rinadi.`; // ishora keyin turibdi
    expect(ishoraTola(bor)).toBe(bor);
    expect(ishoraTola(`Oyna:\n\n[Skrinshot: Jurnal | izoh]\n[Skrinshot: Hisobot | izoh]`)).toBe(`Oyna ({keyingi rasm}):\n\n[Skrinshot: Jurnal | izoh]\n[Skrinshot: Hisobot | izoh]`);
  });
  it("paragraf oxiridagi ortiqcha xulosa olib tashlanadi, o'rtadagisi qoladi", () => {
    expect(oxirgiXulosasiz("### A\nmatn\n\n### Xulosa\n\nBir gap.\n\nIkki gap.")).toBe("### A\nmatn");
    for (const s of ["### Xulosa\nmatn\n\n### B\nmatn", "matn\n### Xulosa chiqarish qoidalari\nmatn", "matn\n### Xulosa\n```sxema\n{}\n```"]) expect(oxirgiXulosasiz(s)).toBe(s);
  });
});
