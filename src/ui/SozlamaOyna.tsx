import { useState } from "react";
import { modellar, PROVAYDER, sinab } from "../lib/ai";
import { zanjir } from "../lib/generator";
import { ASL_QOIDA, ombor } from "../lib/ombor";
import type { Provayder } from "../lib/turlar";
import { Maydon, useOmbor } from "./umumiy";

export function SozlamaOyna() {
  const { sozlama: s } = useOmbor();
  const saqla = (v: Provayder[]) => { zanjir.tozala(); void ombor.sozla({ provayderlar: v }); };
  const kochir = (i: number, d: number) => { const v = [...s.provayderlar]; [v[i], v[i + d]] = [v[i + d], v[i]]; saqla(v); };
  return (
    <main>
      <h1>Sozlamalar</h1>
      <h2>AI provayderlar</h2>
      <p className="xira">Ilova yuqoridagisidan boshlaydi. Limit tugasa yoki xato chiqsa, keyingisi yozilgan joydan davom etadi. Kalitlar faqat shu brauzerda saqlanadi.</p>
      {s.provayderlar.map((p, i) => (
        <Prov key={p.id} p={p} tartib={i + 1} ozgar={(y) => saqla(s.provayderlar.map((x) => (x.id === p.id ? { ...x, ...y } : x)))}
          yuqori={i > 0 ? () => kochir(i, -1) : undefined} past={i < s.provayderlar.length - 1 ? () => kochir(i, 1) : undefined} />
      ))}
      <h2>Kod</h2>
      <label className="belgilash"><input type="checkbox" checked={s.kodniIshgaTushir} onChange={(e) => void ombor.sozla({ kodniIshgaTushir: e.target.checked })} /> Python kodini bajarib, haqiqiy natijasini ishga qo'ysin</label>
      <h2>Yozish qoidalari</h2>
      <p className="xira">AI har safar shu matnni o'qib, ish qanday yozilishini tushunadi. O'qituvchi yoki rahbaringiz talabi boshqacha bo'lsa, shu yerda o'zgartiring. Kurs ishi va BMI tuzilishi alohida, til va uslub umumiy.</p>
      <Qoida nom="Kurs ishi: tuzilish va mazmun" k="tuzilishQoidasi" />
      <Qoida nom="BMI: tuzilish va mazmun" k="bmiTuzilishQoidasi" />
      <Qoida nom="Til va uslub" k="uslubQoidasi" />
    </main>
  );
}

function Qoida({ nom, k }: { nom: string; k: keyof typeof ASL_QOIDA }) {
  const { sozlama } = useOmbor();
  const [v, sv] = useState(sozlama[k]);
  return (
    <details>
      <summary>{nom}{sozlama[k] !== ASL_QOIDA[k] && " (o'zgartirilgan)"}</summary>
      <textarea aria-label={nom} rows={18} value={v} onChange={(e) => sv(e.target.value)} />
      <div className="qator">
        <button className="tugma asosiy" disabled={v === sozlama[k]} onClick={() => void ombor.sozla({ [k]: v })}>Saqlash</button>
        <button className="tugma" onClick={() => { sv(ASL_QOIDA[k]); void ombor.sozla({ [k]: ASL_QOIDA[k] }); }}>Aslini qaytarish</button>
      </div>
    </details>
  );
}

function Prov({ p, tartib, ozgar, yuqori, past }: { p: Provayder; tartib: number; ozgar: (y: Partial<Provayder>) => void; yuqori?: () => void; past?: () => void }) {
  const t = PROVAYDER[p.tur];
  const [royxat, sr] = useState<string[]>([]);
  const [xabar, sx] = useState("");
  const bajar = async (nom: string, f: () => Promise<string>) => { sx(nom); try { sx(await f()); } catch (e) { sx("Xato: " + (e as Error).message); } };
  return (
    <fieldset className="prov">
      <div className="qator oraliq">
        <label className="belgilash"><input type="checkbox" checked={p.yoqilgan} onChange={(e) => ozgar({ yoqilgan: e.target.checked })} /> <b>{tartib}. {t.nomi}</b></label>
        <span className="qator">
          <button onClick={yuqori} disabled={!yuqori} aria-label="Yuqoriga">↑</button>
          <button onClick={past} disabled={!past} aria-label="Pastga">↓</button>
        </span>
      </div>
      <p className="xira">{t.izoh} {t.kalitJoyi && <a href={t.kalitJoyi} target="_blank" rel="noreferrer">Kalit olish</a>}</p>
      <div className="tur2">
        <Maydon nom="API kalit"><input type="password" autoComplete="off" name={"kalit-" + p.tur} value={p.kalit} onChange={(e) => ozgar({ kalit: e.target.value.trim() })} /></Maydon>
        <Maydon nom="Model" izoh="Vergul bilan bir nechta yozsa bo'ladi: biri band bo'lsa, keyingisi ishlaydi."><input name={"model-" + p.tur} value={p.model} onChange={(e) => ozgar({ model: e.target.value.trimStart() })} /></Maydon>
      </div>
      <div className="tur2">
        {([["narxKirish", "Narx: 1 mln kirish tokeni, $"], ["narxChiqish", "Narx: 1 mln chiqish tokeni, $"]] as const).map(([k, nom]) => (
          <Maydon key={k} nom={nom}><input type="number" min={0} step="any" value={p[k] ?? ""} placeholder="ixtiyoriy" onChange={(e) => ozgar({ [k]: e.target.value === "" ? undefined : Math.max(0, +e.target.value) })} /></Maydon>
        ))}
      </div>
      {p.tur === "moslashuvchan" && <Maydon nom="Manzil (base URL)"><input value={p.manzil} placeholder="https://api.groq.com/openai/v1" onChange={(e) => ozgar({ manzil: e.target.value.trim() })} /></Maydon>}
      <div className="qator">
        <button className="tugma" onClick={() => void bajar("Tekshirilmoqda…", () => sinab(p))}>Tekshirish</button>
        <button className="tugma" onClick={() => void bajar("Yuklanmoqda…", async () => { const m = await modellar(p); sr(m); return `${m.length} ta model topildi. Ro'yxatdan qo'shing.`; })}>Modellar ro'yxati</button>
        {royxat.length > 0 && (
          <select aria-label="Model qo'shish" value="" onChange={(e) => ozgar({ model: [...p.model.split(",").map((x) => x.trim()).filter((x) => x && x !== e.target.value), e.target.value].join(", ") })}>
            <option value="">Model qo'shish…</option>
            {royxat.map((m) => <option key={m}>{m}</option>)}
          </select>
        )}
      </div>
      {xabar && <p role="status" className="xabar">{xabar}</p>}
    </fieldset>
  );
}
