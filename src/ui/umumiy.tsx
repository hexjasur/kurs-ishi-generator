import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { ombor } from "../lib/ombor";
import { jonliHolat } from "../lib/generator";
import { docxYasa, rasmYukla } from "../lib/docx";
import { yangiId, type Ish } from "../lib/turlar";

export const useOmbor = () => useSyncExternalStore(ombor.obuna, ombor.holat);
export const useJonli = () => useSyncExternalStore(jonliHolat.obuna, jonliHolat.holat);

export function useYol(): string {
  return useSyncExternalStore((f) => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, () => location.hash.slice(1) || "/");
}
export const ot = (y: string) => { location.hash = y; };

export function Maydon({ nom, izoh, children }: { nom: string; izoh?: string; children: ReactNode }) {
  return <label className="maydon"><span>{nom}</span>{children}{izoh && <small>{izoh}</small>}</label>;
}

/** Fayldagi rasmni ishga qo'shadi (PNG yoki JPEG'ga o'tkazib) va id'sini qaytaradi. */
export async function rasmSaqla(ishId: string, f: File | undefined | null): Promise<string | null> {
  if (!f?.type.startsWith("image/")) return null;
  const d = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.readAsDataURL(f); });
  // Har qanday rasm turi (webp, bmp) PNG yoki JPEG'ga o'tkaziladi, Word faqat shularni aniq ochadi.
  const x = await rasmYukla(d);
  let s = ""; for (const k of x.malumot) s += String.fromCharCode(k);
  const id = yangiId();
  await ombor.saqla(ishId, (i) => ({ ...i, rasmlar: { ...i.rasmlar, [id]: `data:image/${x.kengaytma};base64,${btoa(s)}` } }));
  return id;
}

export const HOLAT: Record<Ish["holat"], string> = {
  "reja-kutmoqda": "Reja yo'q", "reja-tayyor": "Reja tasdiqlanishi kerak", yozilmoqda: "Yozilmoqda", toxtagan: "To'xtagan", tayyor: "Tayyor",
};

export function Sanoq({ gacha }: { gacha: number }) {
  const [h, sh] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => sh(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.round((gacha - h) / 1000));
  return <b>{Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}</b>;
}

export function yuklabBer(malumot: BlobPart, nom: string, tur: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([malumot], { type: tur }));
  a.download = nom;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
export const faylNomi = (s: string) => s.replace(/['`‘’ʻʼ"“”]/g, "").replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 60).replace(/^_|_$/g, "");

export function useWord(ish: Ish) {
  const [xabar, sx] = useState("");
  async function word() {
    sx("Yig'ilmoqda…");
    try {
      const gerb = ish.malumot.format.gerb ? await rasmYukla(new URL("gerb.png", document.baseURI).href) : undefined;
      const f = await docxYasa(ish, rasmYukla, gerb);
      yuklabBer(f as BlobPart, `${[ish.malumot.tur === "bmi" && "BMI", faylNomi(ish.malumot.talaba), faylNomi(ish.malumot.mavzu)].filter(Boolean).join("_")}.docx`, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
      sx("");
    } catch (e) { sx("Word fayl yig'ilmadi: " + (e as Error).message); }
  }
  return { word, xabar };
}
