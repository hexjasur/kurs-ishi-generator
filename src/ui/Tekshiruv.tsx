import { useMemo, useState } from "react";
import { izohTahlil, tuzatishBajar } from "../lib/generator";
import { ombor } from "../lib/ombor";
import { hisobot } from "../lib/tahrir";
import type { Ish } from "../lib/turlar";

const BELGI = { xato: "✗", ogoh: "!", yaxshi: "✓" } as const;

export function Hisobot({ ish, och }: { ish: Ish; och: (id: string) => void }) {
  const v = useMemo(() => hisobot(ish), [ish]);
  const soni = (h: string) => v.filter((x) => x.holat === h).length;
  return (
    <div>
      <h2>Tekshiruv hisoboti</h2>
      <p className="xira">{soni("xato")} ta xato, {soni("ogoh")} ta ogohlantirish. Token sarflanmaydi.</p>
      <ul className="hisobot">{v.map((x, i) => (
        <li key={i} className={x.holat}><b aria-label={x.holat}>{BELGI[x.holat]}</b> <span>{x.matn}</span> {x.bolim && <button onClick={() => och(x.bolim!)}>Ochish</button>}</li>
      ))}</ul>
    </div>
  );
}

export function Izohlar({ ish, band }: { ish: Ish; band: boolean }) {
  const [izoh, si] = useState("");
  const t = ish.tuzatishlar ?? [], kim = ish.malumot.tur === "bmi" ? "Ilmiy rahbar" : "O'qituvchi";
  const ozgar = (bid: string, topshiriq: string | null) => void ombor.saqla(ish.id, (i) => ({
    ...i, tuzatishlar: i.tuzatishlar?.flatMap((x) => (x.bid !== bid ? [x] : topshiriq === null ? [] : [{ bid, topshiriq }])),
  }));
  return (
    <div>
      <h2>{kim} izohlari bo'yicha tuzatish</h2>
      <p className="xira">Izohlarni yozing. AI avval qaysi bo'limda nima qilishini ko'rsatadi, siz tasdiqlagandan keyingina matn o'zgaradi. Eski variant bo'lim tarixida qoladi.</p>
      <textarea aria-label={`${kim} izohlari`} rows={5} value={izoh} onChange={(e) => si(e.target.value)} placeholder={"Masalan:\n1. Ikkinchi bobda amaliy misol kam.\n2. Xulosada natijalar aniq yozilmagan."} />
      <button className="tugma" disabled={band || !izoh.trim() || !ish.bolimlar.some((b) => b.matn)} onClick={() => void izohTahlil(ish.id, izoh)}>Izohlarni tahlil qilish</button>
      {ish.tuzatishEslatma && <p className="ogoh">{ish.tuzatishEslatma}</p>}
      {t.length > 0 && (
        <>
          {t.map((x) => {
            const b = ish.bolimlar.find((b) => b.id === x.bid);
            return (
              <fieldset key={x.bid}>
                <div className="qator oraliq"><b>{b?.raqam} {b?.sarlavha}</b><button className="xavfli" disabled={band} onClick={() => ozgar(x.bid, null)}>Olib tashlash</button></div>
                <textarea aria-label="Topshiriq" rows={2} value={x.topshiriq} disabled={band} onChange={(e) => ozgar(x.bid, e.target.value)} />
              </fieldset>
            );
          })}
          <button className="tugma asosiy" disabled={band} onClick={() => void tuzatishBajar(ish.id)}>Tuzatishlarni bajarish ({t.length})</button>
        </>
      )}
    </div>
  );
}
