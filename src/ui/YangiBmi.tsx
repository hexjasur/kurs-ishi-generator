// Yangi BMI formasi. Kurs ishi formasidan alohida: maydonlari, chegaralari va eslab qolinadigan ma'lumotlari boshqa.
import { useState } from "react";
import { yangiIsh } from "../lib/generator";
import { ombor } from "../lib/ombor";
import { TIL, type Til } from "../lib/til";
import { TUR } from "../lib/turi";
import type { Format, Malumot } from "../lib/turlar";
import { FormatTanlov } from "./FormatTanlov";
import { Smeta } from "./Smeta";
import { Maydon, ot, useOmbor } from "./umumiy";

const Q = TUR.bmi;
const ASL: Malumot = {
  tur: "bmi", mavzu: "", fan: "", talaba: "", guruh: "", universitet: "Qarshi davlat universiteti", fakultet: "", kafedra: "", yonalish: "",
  oqituvchi: "", taqrizchi: "", mudir: "", dasturTavsifi: "", shahar: "Qarshi", yil: String(new Date().getFullYear()), dastur: "", talablar: "", tayyorReja: "", manbalar: "", bet: Q.bet, avto: false, til: "uz",
  format: { shrift: "Times New Roman", olcham: 14, interval: 1.5, qogoz: "A4", hoshiya: "qardu", titul: true, gerb: false },
};
type Matn = "talaba" | "guruh" | "universitet" | "fakultet" | "kafedra" | "yonalish" | "oqituvchi" | "taqrizchi" | "mudir" | "shahar" | "yil" | "dastur";

export function YangiBmi() {
  const { sozlama } = useOmbor();
  const [m, sm] = useState<Malumot>(() => ({ ...ASL, ...sozlama.oxirgiBmi, tur: "bmi", format: { ...ASL.format, ...sozlama.oxirgiBmi.format } }));
  const qoy = (y: Partial<Malumot>) => sm((e) => ({ ...e, ...y }));
  const matn = (k: Matn, q: { placeholder?: string; required?: boolean } = {}) => <input name={k} value={m[k] ?? ""} onChange={(e) => qoy({ [k]: e.target.value })} {...q} />;

  async function yubor(e: React.FormEvent) {
    e.preventDefault();
    const { mavzu: _m, til: _til, dastur: _d, dasturTavsifi: _dt, talablar: _t, tayyorReja: _r, manbalar: _n, ...eslab } = m;
    await ombor.sozla({ oxirgiBmi: eslab });
    ot("/bmi/" + (await yangiIsh({ ...m, mavzu: m.mavzu.trim().replace(/^["“«]|["”»]$/g, "") })));
  }

  return (
    <main>
      <p><a href="#/bmi">← BMI ishlarim</a></p>
      <h1>Yangi bitiruv malakaviy ishi</h1>
      <form onSubmit={yubor}>
        <Maydon nom="Mavzu"><textarea name="mavzu" rows={2} required value={m.mavzu} onChange={(e) => qoy({ mavzu: e.target.value })} placeholder="Talabalar davomatini hisobga oluvchi veb-tizim ishlab chiqish" /></Maydon>
        <Maydon nom="Dasturingiz yoki loyihangiz haqida" izoh="Nima qiladi, qanday sahifa va funksiyalari bor, nimada yozilgan, qanday sinalgan. AI bu yerda yo'q narsani to'qimaydi. Dastur oynalari uchun skrinshot joyi qoldiriladi, sxema va grafiklarni ilova o'zi chizadi.">
          <textarea name="dasturTavsifi" rows={6} value={m.dasturTavsifi} onChange={(e) => qoy({ dasturTavsifi: e.target.value })} placeholder={"Next.js va PostgreSQL'da yozilgan veb-tizim.\nSahifalar: kirish, guruhlar, davomat jurnali, hisobot.\nHisobotni Excel'ga chiqaradi."} />
        </Maydon>
        <div className="tur2">
          <Maydon nom="Texnologiya yoki muhit" izoh="Bo'sh qolsa, AI mavzuga qarab tanlaydi.">{matn("dastur", { placeholder: "Next.js, TypeScript, PostgreSQL" })}</Maydon>
          <Maydon nom="Ish tili"><select name="til" value={m.til ?? "uz"} onChange={(e) => qoy({ til: e.target.value as Til })}>{Object.entries(TIL).map(([k, t]) => <option key={k} value={k}>{t.nomi}</option>)}</select></Maydon>
        </div>
        <Maydon nom={`Hajmi: ${m.bet} bet`}><input type="range" name="bet" min={Q.minBet} max={Q.maxBet} value={m.bet} onChange={(e) => qoy({ bet: +e.target.value })} /></Maydon>

        <h2>Titul varag'i</h2>
        <div className="tur2">
          <Maydon nom="Familiya, ism, sharif">{matn("talaba", { required: true })}</Maydon>
          <Maydon nom="Guruh">{matn("guruh", { placeholder: "023-40" })}</Maydon>
          <Maydon nom="Universitet">{matn("universitet")}</Maydon>
          <Maydon nom="Fakultet">{matn("fakultet", { placeholder: "Fizika-matematika" })}</Maydon>
          <Maydon nom="Kafedra">{matn("kafedra", { placeholder: "Amaliy matematika" })}</Maydon>
          <Maydon nom="Ta'lim yo'nalishi">{matn("yonalish", { placeholder: "Amaliy matematika" })}</Maydon>
          <Maydon nom="Ilmiy rahbar" izoh="Bo'sh qolsa, chiziq qoldiriladi.">{matn("oqituvchi", { placeholder: "dots. A. Aliyev" })}</Maydon>
          <Maydon nom="Taqrizchi">{matn("taqrizchi")}</Maydon>
          <Maydon nom="Kafedra mudiri">{matn("mudir")}</Maydon>
          <Maydon nom="Shahar">{matn("shahar")}</Maydon>
          <Maydon nom="Yil">{matn("yil")}</Maydon>
        </div>

        <details>
          <summary>Reja, adabiyotlar va talablar (ixtiyoriy)</summary>
          <Maydon nom="Rahbar tasdiqlagan reja" izoh="Kiritilsa, boblar nomi aynan saqlanadi."><textarea name="tayyorReja" rows={6} value={m.tayyorReja} onChange={(e) => qoy({ tayyorReja: e.target.value })} /></Maydon>
          <Maydon nom="Majburiy adabiyotlar" izoh={`Har qatorda bittadan. Qolganini ilova kataloglardan qidiradi, jami kamida ${Q.minManba} ta bo'ladi.`}><textarea rows={4} value={m.manbalar} onChange={(e) => qoy({ manbalar: e.target.value })} /></Maydon>
          <Maydon nom="Qo'shimcha talablar"><textarea rows={3} value={m.talablar} onChange={(e) => qoy({ talablar: e.target.value })} placeholder="Masalan: III bobda ikki usul aniqligi taqqoslansin" /></Maydon>
        </details>
        <FormatTanlov f={m.format} qoy={(y: Partial<Format>) => sm((e) => ({ ...e, format: { ...e.format, ...y } }))} hoshiyalar={["qardu", "muqova", "standart", "teng"]} />
        <label className="belgilash"><input type="checkbox" name="avto" checked={m.avto} onChange={(e) => qoy({ avto: e.target.checked })} /> Rejani so'ramasdan, darhol oxirigacha yozsin</label>
        <Smeta bet={m.bet} tur="bmi" />
        <button className="tugma asosiy katta">Reja tuzish</button>
      </form>
    </main>
  );
}
