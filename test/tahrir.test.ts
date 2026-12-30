import { describe, expect, it } from "vitest";
import { havolaKochir, manbaOchir, parchalar, tarixga, tiklash, TARIX_SONI } from "../src/lib/tahrir";
import { hujjat } from "../src/lib/hujjat";
import { titulQatorlari } from "../src/lib/titul";
import type { Bolim, Ish } from "../src/lib/turlar";

const bolim = (y: Partial<Bolim> = {}): Bolim => ({ id: "b", tur: "paragraf", bob: 1, raqam: "1.1", sarlavha: "S", vazifa: "", bet: 1, matn: "", qoralama: "", qisqacha: "", holat: "tayyor", xato: "", natijalar: {}, ...y });

describe("parchalar", () => {
  it("kod va formula bloki ichidagi bo'sh qatorda bo'linmaydi, yozuv davomidan ajralmaydi", () => {
    const v = parchalar("### A\n\nBir.\n\nListing: K\n\n```python\na = 1\n\nb = 2\n```\n\n$$\nx\n\n+ 1\n$$\n\nIkki.");
    expect(v).toEqual(["### A\n\nBir.", "Listing: K\n\n```python\na = 1\n\nb = 2\n```", "$$\nx\n\n+ 1\n$$", "Ikki."]);
  });
});

describe("manbalar", () => {
  it("o'chirilganda havolalar qayta raqamlanadi, kod va formulaga tegilmaydi", () => {
    const f = (n: number) => (n === 2 ? null : n > 2 ? n - 1 : n);
    expect(havolaKochir("A [1]. B [2]. C [1-3]. D [3, 2]. `x[2]` $y[2]$", f)).toBe("A [1]. B. C [1, 2]. D [2]. `x[2]` $y[2]$");
  });
  it("tarixdagi variantlar ham yangilanadi", () => {
    const ish = { manbalar: [{ id: "a" }, { id: "b" }], bolimlar: [bolim({ matn: "[2]", tarix: [{ vaqt: 1, sabab: "", matn: "[1] [2]", qisqacha: "", natijalar: {} }] })] } as unknown as Ish;
    const y = manbaOchir(ish, "a");
    expect(y.manbalar.map((m) => m.id)).toEqual(["b"]);
    expect(y.bolimlar[0].matn).toBe("[1]");
    expect(y.bolimlar[0].tarix![0].matn).toBe(" [1]");
  });
});

describe("tarix", () => {
  it("eski variantni qaytaradi, hozirgisini yo'qotmaydi, sonini cheklaydi", () => {
    let b = bolim({ matn: "v0" });
    for (let n = 1; n <= TARIX_SONI + 3; n++) b = { ...b, tarix: tarixga(b, "s"), matn: "v" + n };
    expect(b.tarix).toHaveLength(TARIX_SONI);
    const y = tiklash(b, 0);
    expect(y.matn).toBe("v12");
    expect(y.tarix![0].matn).toBe("v13");
  });
});

describe("til", () => {
  const malumot: any = { mavzu: "Rows", fan: "F", talaba: "A", guruh: "1", universitet: "U", fakultet: "", kafedra: "", yonalish: "", oqituvchi: "", shahar: "Q", yil: "2026", til: "en" };
  it("sarlavha va yozuvlar tanlangan tilda, inglizcha apostrof buzilmaydi", () => {
    const ish = { malumot, reja: { boblar: [{ nomi: "Basics" }] }, manbalar: [], rasmlar: {}, bolimlar: [bolim({ sarlavha: "Intro", matn: "The dog's bone.\n\nTable: x\n\nJadval: T\n| a |\n|---|\n| 1 |" })] } as unknown as Ish;
    const e = JSON.stringify(hujjat(ish));
    expect(e).toContain("CHAPTER I. BASICS");
    expect(e).toContain("Table 1.1. T");
    expect(e).toContain("dog's");
    expect(titulQatorlari(malumot).map((q) => q.v)).toContain("COURSE PAPER");
    expect(titulQatorlari({ ...malumot, til: "ru" }).map((q) => q.v)).toContain("КУРСОВАЯ РАБОТА");
  });
});
