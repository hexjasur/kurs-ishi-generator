import { useState } from "react";
import { betTaqsimla, rejaTuz, tasdiqla, yozdir } from "../lib/generator";
import { ishTuri } from "../lib/turi";
import type { Ish, Reja, RejaParagraf } from "../lib/turlar";
import { Smeta } from "./Smeta";

export function RejaTahrir({ ish }: { ish: Ish }) {
  const [r, sr] = useState<Reja>(ish.reja!);
  const [izoh, si] = useState("");
  const tur = ishTuri(ish), bmi = tur === "bmi", ilovalar = r.ilovalar ?? [];
  const ilova = (i: number, y: { nomi?: string; vazifa?: string } | null) => sr((e) => ({ ...e, ilovalar: (e.ilovalar ?? []).flatMap((x, k) => (k !== i ? [x] : y ? [{ ...x, ...y }] : [])) }));
  const bob = (i: number, f: (b: Reja["boblar"][0]) => Reja["boblar"][0]) => sr((e) => ({ ...e, boblar: e.boblar.map((b, k) => (k === i ? f(b) : b)) }));
  const par = (i: number, j: number, y: Partial<RejaParagraf>) => bob(i, (b) => ({ ...b, paragraflar: b.paragraflar.map((p, k) => (k === j ? { ...p, ...y } : p)) }));
  const sur = <T,>(v: T[], i: number, d: number) => { const y = [...v]; [y[i], y[i + d]] = [y[i + d], y[i]]; return y; };
  const bobSur = (i: number, d: number) => sr((e) => ({ ...e, boblar: sur(e.boblar, i, d) }));
  /** Bob chetidagi paragraf qo'shni bobga o'tadi. */
  const parSur = (i: number, j: number, d: number) => sr((e) => {
    const boblar = e.boblar.map((b) => ({ ...b, paragraflar: [...b.paragraflar] }));
    const v = boblar[i].paragraflar;
    if (v[j + d]) boblar[i].paragraflar = sur(v, j, d);
    else {
      const [p] = v.splice(j, 1);
      boblar[i + d].paragraflar.splice(d < 0 ? boblar[i + d].paragraflar.length : 0, 0, p);
    }
    return { ...e, boblar: boblar.filter((b) => b.paragraflar.length) };
  });
  const toza: Reja = { ...r, boblar: r.boblar.map((b) => ({ ...b, paragraflar: b.paragraflar.filter((p) => p.nomi.trim()) })).filter((b) => b.nomi.trim() && b.paragraflar.length), ...(bmi && { ilovalar: ilovalar.filter((x) => x.nomi.trim()) }) };

  return (
    <section className="reja">
      <h2>Mundarijani tekshiring</h2>
      <p className="xira">Shu yerda nom, tartib va hajmni o'zgartiring. Tasdiqlaganingizdan keyin matn yozila boshlaydi.{bmi && " Kirish, har bob oxiridagi xulosa, umumiy xulosa va adabiyotlarni ilova o'zi qo'shadi."}</p>
      {r.boblar.map((b, i) => (
        <fieldset key={i}>
          <div className="qator">
            <b>{i + 1}-bob</b>
            <input aria-label={`${i + 1}-bob nomi`} value={b.nomi} onChange={(e) => bob(i, (x) => ({ ...x, nomi: e.target.value }))} />
            <button aria-label={`${i + 1}-bobni yuqoriga`} title="Bobni yuqoriga" onClick={() => bobSur(i, -1)} disabled={!i}>↑</button>
            <button aria-label={`${i + 1}-bobni pastga`} title="Bobni pastga" onClick={() => bobSur(i, 1)} disabled={i === r.boblar.length - 1}>↓</button>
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
              <span className="surish">
                <button aria-label="Paragrafni yuqoriga" title="Yuqoriga" onClick={() => parSur(i, j, -1)} disabled={!i && !j}>↑</button>
                <button aria-label="Paragrafni pastga" title="Pastga" onClick={() => parSur(i, j, 1)} disabled={i === r.boblar.length - 1 && j === b.paragraflar.length - 1}>↓</button>
              <button className="xavfli" title="Paragrafni o'chirish" onClick={() => bob(i, (x) => ({ ...x, paragraflar: x.paragraflar.filter((_, k) => k !== j) }))} disabled={b.paragraflar.length < 2}>✕</button>
              </span>
            </div>
          ))}
          <button onClick={() => bob(i, (x) => ({ ...x, paragraflar: [...x.paragraflar, { nomi: "", vazifa: "", bet: 3 }] }))}>+ Paragraf</button>
        </fieldset>
      ))}
      <div className="qator">
        {r.boblar.length < 5 && <button onClick={() => sr((e) => ({ ...e, boblar: [...e.boblar, { nomi: "", paragraflar: [{ nomi: "", vazifa: "", bet: 3 }, { nomi: "", vazifa: "", bet: 3 }] }] }))}>+ Bob</button>}
        {!bmi && <label className="belgilash"><input type="checkbox" checked={!!r.ilova} onChange={(e) => sr((x) => ({ ...x, ilova: e.target.checked ? "To'liq dastur kodi" : "" }))} /> Ilova bo'lsin</label>}
      </div>
      {bmi && (
        <fieldset>
          <b>Ilovalar</b>
          {ilovalar.map((x, i) => (
            <div className="paragraf ilova" key={i}>
              <span>{i + 1}</span>
              <div>
                <input aria-label={`${i + 1}-ilova nomi`} value={x.nomi} onChange={(e) => ilova(i, { nomi: e.target.value })} />
                <textarea aria-label="Ilovada nima bo'ladi" rows={2} value={x.vazifa} onChange={(e) => ilova(i, { vazifa: e.target.value })} />
              </div>
              <button className="xavfli" title="Ilovani o'chirish" onClick={() => ilova(i, null)}>✕</button>
            </div>
          ))}
          {ilovalar.length < 4 && <button onClick={() => sr((e) => ({ ...e, ilovalar: [...(e.ilovalar ?? []), { nomi: "", vazifa: "" }] }))}>+ Ilova</button>}
        </fieldset>
      )}
      <Smeta tur={tur} bet={ish.malumot.bet} bolimSoni={toza.boblar.flatMap((b) => b.paragraflar).length + 2 + (bmi ? toza.boblar.length + (toza.ilovalar?.length ?? 0) : 0)} />
      <div className="qator">
        <button className="tugma asosiy katta" onClick={async () => { await tasdiqla(ish.id, betTaqsimla(toza, ish.malumot.bet, tur)); void yozdir(ish.id); }} disabled={!toza.boblar.length}>Tasdiqlash va yozish</button>
      </div>
      <form className="qator" onSubmit={(e) => { e.preventDefault(); void rejaTuz(ish.id, izoh); }}>
        <input aria-label="Reja bo'yicha talab" value={izoh} onChange={(e) => si(e.target.value)} placeholder={`Yoki AI'ga ayting: masalan, 3-bobda ${bmi ? "foydalanuvchilar so'rovnomasi" : "RLC zanjiri"} ham bo'lsin`} />
        <button className="tugma">Qayta tuzish</button>
      </form>
    </section>
  );
}
