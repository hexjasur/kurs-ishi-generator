import { useState } from "react";
import { PROVAYDER } from "../lib/ai";
import { zanjir } from "../lib/generator";
import { ombor } from "../lib/ombor";
import { ishTuri, ishYoli, TUR, type IshTuri } from "../lib/turi";
import { yangiId, type Ish } from "../lib/turlar";
import { toxtat } from "../lib/generator";
import { faylNomi, ot, HOLAT, useJonli, useOmbor, yuklabBer } from "./umumiy";

const MATN: Record<IshTuri, { sarlavha: string; yangi: string; yangiYol: string; bosh: string; zaxira: string }> = {
  kurs: { sarlavha: "Kurs ishlarim", yangi: "Yangi kurs ishi", yangiYol: "#/yangi", bosh: "Hali kurs ishi yo'q. “Yangi kurs ishi” tugmasini bosib, mavzuni kiriting.", zaxira: "kurs_ishlari" },
  bmi: { sarlavha: "Bitiruv malakaviy ishlarim", yangi: "Yangi BMI", yangiYol: "#/bmi/yangi", bosh: "Hali BMI yo'q. “Yangi BMI” tugmasini bosib, mavzu va dasturingiz haqida yozing.", zaxira: "bmi" },
};

/** Ishlar ro'yxati. Kurs ishlari va BMI alohida sahifalarda turadi. */
export function Bosh({ tur }: { tur: IshTuri }) {
  const { ishlar: hammasi, sozlama } = useOmbor();
  const y = MATN[tur], ishlar = hammasi.filter((i) => ishTuri(i) === tur);
  const jonli = useJonli();
  const kalitBor = sozlama.provayderlar.some((p) => p.yoqilgan && p.kalit);

  async function tikla(f: File | undefined) {
    if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      const v: Ish[] = Array.isArray(j) ? j : [j];
      if (!v.every((i) => i?.malumot?.mavzu && Array.isArray(i.bolimlar))) throw new Error();
      for (const i of v) await ombor.qosh({ ...i, id: ombor.ish(i.id) ? yangiId() : i.id, holat: i.holat === "yozilmoqda" ? "toxtagan" : i.holat });
      // Boshqa turdagi zaxira o'z bo'limiga tushadi, foydalanuvchi uni qidirib qolmasin.
      if (v.length && v.every((i) => ishTuri(i) !== tur)) ot(TUR[ishTuri(v[0])].yol);
    } catch { alert("Bu fayl zaxira nusxaga o'xshamaydi."); }
  }

  return (
    <main>
      <div className="qator oraliq">
        <h1>{y.sarlavha}</h1>
        <a className="tugma asosiy" href={y.yangiYol}>{y.yangi}</a>
      </div>
      {!kalitBor && <Kalit />}
      {!ishlar.length && <p className="xira">{y.bosh}</p>}
      <ul className="ishlar">
        {ishlar.map((i) => {
          const t = i.bolimlar.filter((b) => b.holat === "tayyor").length;
          return (
            <li key={i.id}>
              <div className="nomi">
                <a href={"#" + ishYoli(i)}><strong>{i.malumot.mavzu}</strong></a>
                <span className="xira">{[i.malumot.fan, i.malumot.talaba, i.malumot.guruh].filter(Boolean).join(" · ")}</span>
                <span className="xira">Sarflangan token: {(i.tokenKirish + i.tokenChiqish).toLocaleString("ru")}{i.tokenKirish + i.tokenChiqish > 0 && ` (kirish ${i.tokenKirish.toLocaleString("ru")}, chiqish ${i.tokenChiqish.toLocaleString("ru")})`}</span>
              </div>
              <span className="xira">{jonli[i.id] ? "Ishlayapti" : HOLAT[i.holat]}{i.bolimlar.length > 0 && i.holat !== "tayyor" && ` ${t}/${i.bolimlar.length}`}</span>
              {i.bolimlar.some((b) => b.matn) && <a className="tugma" href={`#${ishYoli(i)}/korish`}>Ko'rish</a>}
              <button title="Zaxira nusxani faylga saqlash" onClick={() => yuklabBer(JSON.stringify(i), faylNomi(i.malumot.mavzu) + ".json", "application/json")}>Zaxira</button>
              <button className="xavfli" onClick={() => { if (confirm(`“${i.malumot.mavzu}” butunlay o'chirilsinmi?`)) { toxtat(i.id); void ombor.ochir(i.id); } }}>O'chirish</button>
            </li>
          );
        })}
      </ul>
      {ishlar.length > 0 && <button onClick={() => yuklabBer(JSON.stringify(ishlar), `${y.zaxira}_${new Date().toISOString().slice(0, 10)}.json`, "application/json")}>Hammasini zaxiralash ({ishlar.length})</button>}{" "}
      <label className="tugma">Zaxiradan tiklash<input type="file" accept=".json" hidden onChange={(e) => { void tikla(e.target.files?.[0]); e.target.value = ""; }} /></label>
    </main>
  );
}

/** Birinchi ochilishda kalitni shu yerning o'zida kiritish. */
function Kalit() {
  const { sozlama } = useOmbor();
  const [k, sk] = useState("");
  function saqla(e: React.FormEvent) {
    e.preventDefault();
    zanjir.tozala();
    void ombor.sozla({ provayderlar: sozlama.provayderlar.map((p) => (p.tur === "gemini" ? { ...p, kalit: k.trim(), yoqilgan: true } : p)) });
  }
  return (
    <form className="ogoh" onSubmit={saqla}>
      <b>Boshlash uchun Gemini API kalitini kiriting.</b> <a href={PROVAYDER.gemini.kalitJoyi} target="_blank" rel="noreferrer">Kalit olish</a>
      <div className="qator">
        <input type="password" autoComplete="off" aria-label="Gemini API kalit" value={k} onChange={(e) => sk(e.target.value)} />
        <button disabled={!k.trim()}>Saqlash</button>
      </div>
      <div className="xira">Kalit faqat shu brauzerda saqlanadi. Boshqa xizmatlar <a href="#/sozlama">Sozlamalarda</a>.</div>
    </form>
  );
}
