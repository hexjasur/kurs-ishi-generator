import { useState } from "react";
import { betTaqsimla, rejaTuz, tasdiqla, yozdir } from "../lib/generator";
import type { Ish, Reja, RejaParagraf } from "../lib/turlar";

export function RejaTahrir({ ish }: { ish: Ish }) {
  const [r, sr] = useState<Reja>(ish.reja!);
  const [izoh, si] = useState("");
  const bob = (i: number, f: (b: Reja["boblar"][0]) => Reja["boblar"][0]) => sr((e) => ({ ...e, boblar: e.boblar.map((b, k) => (k === i ? f(b) : b)) }));
  const par = (i: number, j: number, y: Partial<RejaParagraf>) => bob(i, (b) => ({ ...b, paragraflar: b.paragraflar.map((p, k) => (k === j ? { ...p, ...y } : p)) }));
  const toza: Reja = { ...r, boblar: r.boblar.map((b) => ({ ...b, paragraflar: b.paragraflar.filter((p) => p.nomi.trim()) })).filter((b) => b.nomi.trim() && b.paragraflar.length) };

  return (
    <section className="reja">
      <h2>Mundarijani tekshiring</h2>
      <p className="xira">Shu yerda nom, tartib va hajmni o'zgartiring. Tasdiqlaganingizdan keyin matn yozila boshlaydi.</p>
      {r.boblar.map((b, i) => (
        <fieldset key={i}>
          <div className="qator">
            <b>{i + 1}-bob</b>
            <input aria-label={`${i + 1}-bob nomi`} value={b.nomi} onChange={(e) => bob(i, (x) => ({ ...x, nomi: e.target.value }))} />
            <button className="xavfli" onClick={() => sr((e) => ({ ...e, boblar: e.boblar.filter((_, k) => k !== i) }))} disabled={r.boblar.length < 2}>O'chirish</button>
          </div>
          {b.paragraflar.map((p, j) => (
            <div className="paragraf" key={j}>
              <span>{i + 1}.{j + 1}</span>
              <div>
                <input aria-label="Paragraf nomi" value={p.nomi} onChange={(e) => par(i, j, { nomi: e.target.value })} />
                <textarea aria-label="Nimalar yoziladi" rows={2} value={p.vazifa} onChange={(e) => par(i, j, { vazifa: e.target.value })} />
              </div>
              <input aria-label="Bet" type="number" min={1} max={12} step={0.5} value={p.bet} onChange={(e) => par(i, j, { bet: Math.max(1, +e.target.value || 1) })} />
              <button className="xavfli" title="Paragrafni o'chirish" onClick={() => bob(i, (x) => ({ ...x, paragraflar: x.paragraflar.filter((_, k) => k !== j) }))} disabled={b.paragraflar.length < 2}>✕</button>
            </div>
          ))}
          <button onClick={() => bob(i, (x) => ({ ...x, paragraflar: [...x.paragraflar, { nomi: "", vazifa: "", bet: 3 }] }))}>+ Paragraf</button>
        </fieldset>
      ))}
      <div className="qator">
        {r.boblar.length < 5 && <button onClick={() => sr((e) => ({ ...e, boblar: [...e.boblar, { nomi: "", paragraflar: [{ nomi: "", vazifa: "", bet: 3 }, { nomi: "", vazifa: "", bet: 3 }] }] }))}>+ Bob</button>}
        <label className="belgilash"><input type="checkbox" checked={!!r.ilova} onChange={(e) => sr((x) => ({ ...x, ilova: e.target.checked ? "To'liq dastur kodi" : "" }))} /> Ilova bo'lsin</label>
      </div>
      <div className="qator">
        <button className="tugma asosiy katta" onClick={async () => { await tasdiqla(ish.id, betTaqsimla(toza, ish.malumot.bet)); void yozdir(ish.id); }} disabled={!toza.boblar.length}>Tasdiqlash va yozish</button>
      </div>
      <form className="qator" onSubmit={(e) => { e.preventDefault(); void rejaTuz(ish.id, izoh); }}>
        <input aria-label="Reja bo'yicha talab" value={izoh} onChange={(e) => si(e.target.value)} placeholder="Yoki AI'ga ayting: masalan, 3-bobda RLC zanjiri ham bo'lsin" />
        <button className="tugma">Qayta tuzish</button>
      </form>
    </section>
  );
}
