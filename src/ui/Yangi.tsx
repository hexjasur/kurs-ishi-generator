import { useState } from "react";
import { MAX_BET, MIN_BET, yangiIsh } from "../lib/generator";
import { ombor } from "../lib/ombor";
import type { Format, Malumot } from "../lib/turlar";
import { Maydon, ot, useOmbor } from "./umumiy";
import { Smeta } from "./Smeta";
import { TIL, type Til } from "../lib/til";

const ASL: Malumot = {
  mavzu: "", fan: "", talaba: "", guruh: "", universitet: "Qarshi davlat universiteti", fakultet: "Fizika-matematika", kafedra: "Amaliy matematika", yonalish: "", oqituvchi: "",
  shahar: "Qarshi", yil: String(new Date().getFullYear()), dastur: "", talablar: "", tayyorReja: "", manbalar: "", bet: 40, avto: false, til: "uz",
  format: { shrift: "Times New Roman", olcham: 14, interval: 1.5, qogoz: "A4", hoshiya: "muqova", titul: false, gerb: true },
};

export function Yangi() {
  const { sozlama } = useOmbor();
  const [m, sm] = useState<Malumot>(() => {
    const eski = sozlama.oxirgiMalumot, format = { ...ASL.format, ...eski.format };
    // "titul" sozlamasi yo'q eski yozuvlarda hoshiya yangi standartga o'tadi.
    if (eski.format && !("titul" in eski.format)) format.hoshiya = "muqova";
    return { ...ASL, ...eski, fakultet: eski.fakultet || ASL.fakultet, bet: Math.max(MIN_BET, eski.bet ?? ASL.bet), format };
  });
  const qoy = (y: Partial<Malumot>) => sm((e) => ({ ...e, ...y }));
  const fqoy = (y: Partial<Format>) => sm((e) => ({ ...e, format: { ...e.format, ...y } }));
  const matn = (k: "mavzu" | "fan" | "talaba" | "guruh" | "universitet" | "fakultet" | "kafedra" | "yonalish" | "oqituvchi" | "shahar" | "yil" | "dastur", q: { placeholder?: string; required?: boolean } = {}) =>
    <input name={k} value={m[k]} onChange={(e) => qoy({ [k]: e.target.value })} {...q} />;

  async function yubor(e: React.FormEvent) {
    e.preventDefault();
    // Mavzuga tegishli bo'lmagan maydonlar keyingi safar uchun eslab qolinadi.
    const { mavzu: _m, til: _til, dastur: _d, talablar: _t, tayyorReja: _r, manbalar: _n, ...eslab } = m;
    await ombor.sozla({ oxirgiMalumot: eslab });
    ot("/ish/" + (await yangiIsh({ ...m, mavzu: m.mavzu.trim().replace(/^["“]|["”]$/g, "") })));
  }

  return (
    <main>
      <h1>Yangi ish</h1>
      <form onSubmit={yubor}>
        <Maydon nom="Mavzu"><textarea name="mavzu" rows={2} required value={m.mavzu} onChange={(e) => qoy({ mavzu: e.target.value })} placeholder="Maple tizimida Laplas integral almashtirishlari va tatbiqlari" /></Maydon>
        <div className="tur2">
          <Maydon nom="Fan nomi">{matn("fan", { required: true, placeholder: "Kompyuterli matematik tizimlar" })}</Maydon>
          <Maydon nom="Dastur yoki til" izoh="Bo'sh qolsa, AI mavzuga qarab tanlaydi.">{matn("dastur", { placeholder: "Maple va Python" })}</Maydon>
        </div>
        <Maydon nom="Ish tili" izoh="Kurs ishining matni, sarlavhalari va titul varag'i shu tilda bo'ladi.">
          <select name="til" value={m.til ?? "uz"} onChange={(e) => qoy({ til: e.target.value as Til })}>{Object.entries(TIL).map(([k, t]) => <option key={k} value={k}>{t.nomi}</option>)}</select>
        </Maydon>
        <Maydon nom={`Hajmi: ${m.bet} bet`}>
          <input type="range" name="bet" min={MIN_BET} max={MAX_BET} value={m.bet} onChange={(e) => qoy({ bet: +e.target.value })} />
        </Maydon>

        <h2>Titul varag'i</h2>
        <div className="tur2">
          <Maydon nom="Familiya, ism, sharif">{matn("talaba", { required: m.format.titul })}</Maydon>
          <Maydon nom="Guruh">{matn("guruh", { placeholder: "023-40" })}</Maydon>
          <Maydon nom="Universitet">{matn("universitet")}</Maydon>
          <Maydon nom="Fakultet">{matn("fakultet", { placeholder: "Fizika-matematika" })}</Maydon>
          <Maydon nom="Kafedra">{matn("kafedra", { placeholder: "Amaliy matematika" })}</Maydon>
          <Maydon nom="Yo'nalish">{matn("yonalish", { placeholder: "Amaliy matematika" })}</Maydon>
          <Maydon nom="O'qituvchi" izoh="Bo'sh qolsa, chiziq qoldiriladi.">{matn("oqituvchi")}</Maydon>
          <Maydon nom="Shahar">{matn("shahar")}</Maydon>
          <Maydon nom="Yil">{matn("yil")}</Maydon>
        </div>

        <details>
          <summary>Reja, adabiyotlar va talablar (ixtiyoriy)</summary>
          <Maydon nom="O'qituvchi bergan reja" izoh="Kiritilsa, boblar nomi aynan saqlanadi."><textarea rows={5} value={m.tayyorReja} onChange={(e) => qoy({ tayyorReja: e.target.value })} /></Maydon>
          <Maydon nom="Majburiy adabiyotlar" izoh="Har qatorda bittadan. Qolganini ilova kataloglardan qidiradi."><textarea rows={4} value={m.manbalar} onChange={(e) => qoy({ manbalar: e.target.value })} /></Maydon>
          <Maydon nom="Qo'shimcha talablar"><textarea rows={3} value={m.talablar} onChange={(e) => qoy({ talablar: e.target.value })} placeholder="Masalan: ko'proq amaliy misol, isbotlar kam" /></Maydon>
        </details>
        <details>
          <summary>Format: {m.format.shrift} {m.format.olcham}, interval {String(m.format.interval).replace(".", ",")}, {m.format.qogoz}</summary>
          <div className="tur2">
            <Maydon nom="Shrift"><select value={m.format.shrift} onChange={(e) => fqoy({ shrift: e.target.value })}>{["Times New Roman", "Arial", "Calibri"].map((s) => <option key={s}>{s}</option>)}</select></Maydon>
            <Maydon nom="Shrift o'lchami"><select value={m.format.olcham} onChange={(e) => fqoy({ olcham: +e.target.value })}>{[12, 13, 14].map((s) => <option key={s}>{s}</option>)}</select></Maydon>
            <Maydon nom="Qator oralig'i"><select value={m.format.interval} onChange={(e) => fqoy({ interval: +e.target.value })}>{[1, 1.15, 1.5, 2].map((s) => <option key={s} value={s}>{String(s).replace(".", ",")}</option>)}</select></Maydon>
            <Maydon nom="Qog'oz"><select value={m.format.qogoz} onChange={(e) => fqoy({ qogoz: e.target.value as Format["qogoz"] })}><option>A4</option><option>Letter</option></select></Maydon>
            <Maydon nom="Hoshiyalar"><select value={m.format.hoshiya} onChange={(e) => fqoy({ hoshiya: e.target.value as Format["hoshiya"] })}><option value="muqova">Chap 3, o'ng 1, yuqori va past 2,5 sm</option><option value="teng">Hamma tomondan 2,54 sm</option><option value="standart">Chap 3, o'ng 1,5, yuqori va past 2 sm</option></select></Maydon>
            <label className="belgilash"><input type="checkbox" checked={m.format.titul} onChange={(e) => fqoy({ titul: e.target.checked })} /> Titul varag'i qo'shilsin</label>
            <label className="belgilash"><input type="checkbox" checked={m.format.gerb} onChange={(e) => fqoy({ gerb: e.target.checked })} /> Titulda gerb bo'lsin</label>
          </div>
        </details>
        <label className="belgilash"><input type="checkbox" name="avto" checked={m.avto} onChange={(e) => qoy({ avto: e.target.checked })} /> Rejani so'ramasdan, darhol oxirigacha yozsin</label>
        <Smeta bet={m.bet} />
        <button className="tugma asosiy katta">Reja tuzish</button>
      </form>
    </main>
  );
}
