// Skrinshot joylari: AI ko'ra olmaydigan dastur oynalari uchun qoldirilgan o'rinlar. Rasm shu yerdan qo'yiladi.
import { useState } from "react";
import { ombor } from "../lib/ombor";
import { joyToldir, skrinshotJoylari, tarixga, type Joy } from "../lib/tahrir";
import type { Ish } from "../lib/turlar";
import { rasmSaqla } from "./umumiy";

export function Joylar({ ish, bolimId, och }: { ish: Ish; bolimId?: string; och?: (id: string) => void }) {
  const v = skrinshotJoylari(ish).filter((j) => !bolimId || j.bolim.id === bolimId);
  if (!v.length) return bolimId ? null : <p className="xira">Bo'sh skrinshot joyi yo'q.</p>;
  return (
    <section className="joylar">
      <h2>Skrinshot joylari ({v.length})</h2>
      <p className="xira">Dasturingizni oching, ko'rsatilgan oynani suratga oling va rasmni shu yerga qo'ying. Rasm raqami va nomi o'zi yoziladi.</p>
      {v.map((j, n) => <Bitta key={j.bolim.id + j.manba + n} ish={ish} j={j} och={och} />)}
    </section>
  );
}

function Bitta({ ish, j, och }: { ish: Ish; j: Joy; och?: (id: string) => void }) {
  const [xato, sx] = useState("");
  const band = j.bolim.holat === "yozilmoqda";
  const yangila = (sabab: string, rasm?: { id: string; nom: string }) => ombor.saqla(ish.id, (i) => ({
    ...i, bolimlar: i.bolimlar.map((b) => (b.id === j.bolim.id ? { ...b, matn: joyToldir(b.matn, j.manba, rasm), tarix: tarixga(b, sabab) } : b)),
  }));
  async function qoy(f: File | undefined | null) {
    if (band) return;
    try {
      const id = await rasmSaqla(ish.id, f);
      if (id) await yangila("Skrinshot qo'yishdan oldin", { id, nom: j.nom }); else sx("Bu rasm fayli emas.");
    } catch { sx("Rasm ochilmadi, boshqa faylni tanlang."); }
  }
  return (
    <fieldset disabled={band} tabIndex={0} aria-label={`Skrinshot joyi: ${j.nom}`}
      onPaste={(e) => { const f = [...e.clipboardData.files].find((x) => x.type.startsWith("image/")); if (f) { e.preventDefault(); void qoy(f); } }}
      onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void qoy(e.dataTransfer.files[0]); }}>
      <b>{j.nom}</b>
      {j.izoh && <p className="xira">{j.izoh}</p>}
      <div className="qator">
        <label className="tugma asosiy">Rasm tanlash<input type="file" accept="image/*" hidden onChange={(e) => { void qoy(e.target.files?.[0]); e.target.value = ""; }} /></label>
        <span className="xira">yoki shu ramkani bosib Ctrl+V</span>
        {och && <button onClick={() => och(j.bolim.id)}>{j.bolim.raqam || j.bolim.sarlavha}</button>}
        <button className="xavfli" onClick={() => void yangila("Skrinshot joyini o'chirishdan oldin")}>Kerak emas</button>
      </div>
      {xato && <p className="xatoli" role="alert">{xato}</p>}
    </fieldset>
  );
}
