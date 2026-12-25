import type { Natija } from "./turlar";

export class PythonYoq extends Error {}
let ishchi: Worker | null = null;
let navbat: Promise<unknown> = Promise.resolve();
const YUKLASH = 180_000, BAJARISH = 60_000, UZUN = 6000;

/** Kodni bajaradi. Cheksiz sikl bo'lsa, BAJARISH muddatidan keyin to'xtatadi. */
export function pythonBajar(kod: string): Promise<Natija> {
  const ish = () => new Promise<Natija>((ok, yoq) => {
    ishchi ??= new Worker(new URL("./python.worker.ts", import.meta.url), { type: "module" });
    const w = ishchi;
    const oldir = () => { w.terminate(); ishchi = null; };
    let t = setTimeout(() => { oldir(); yoq(new PythonYoq("Python muhiti yuklanmadi (internet sekin yoki yo'q)")); }, YUKLASH);
    w.onerror = () => { clearTimeout(t); oldir(); yoq(new PythonYoq("Python muhiti ishga tushmadi")); };
    w.onmessage = ({ data }) => {
      clearTimeout(t);
      if (data.tur === "boshlandi") {
        t = setTimeout(() => { oldir(); ok({ chiqish: "", rasmlar: [], xato: `Kod ${BAJARISH / 1000} soniyada tugamadi`, izoh: "" }); }, BAJARISH);
        return;
      }
      if (data.yuklanmadi) { oldir(); yoq(new PythonYoq("Python muhiti yuklanmadi: " + data.xato)); return; }
      const c: string = data.chiqish;
      ok({ chiqish: c.length > UZUN ? c.slice(0, UZUN) + "\n..." : c, rasmlar: data.rasmlar, xato: data.xato, izoh: "" });
    };
    w.postMessage({ kod, manzil: (globalThis as any).PYODIDE_MANZIL });
  });
  const v = navbat.then(ish, ish);
  navbat = v.catch(() => {});
  return v;
}
