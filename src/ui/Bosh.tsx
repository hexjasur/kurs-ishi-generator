import { ombor } from "../lib/ombor";
import { yangiId, type Ish } from "../lib/turlar";
import { toxtat } from "../lib/generator";
import { faylNomi, HOLAT, useJonli, useOmbor, yuklabBer } from "./umumiy";

export function Bosh() {
  const { ishlar, sozlama } = useOmbor();
  const jonli = useJonli();
  const kalitBor = sozlama.provayderlar.some((p) => p.yoqilgan && p.kalit);

  async function tikla(f: File | undefined) {
    if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      const v: Ish[] = Array.isArray(j) ? j : [j];
      if (!v.every((i) => i?.malumot?.mavzu && Array.isArray(i.bolimlar))) throw new Error();
      for (const i of v) await ombor.qosh({ ...i, id: ombor.ish(i.id) ? yangiId() : i.id, holat: i.holat === "yozilmoqda" ? "toxtagan" : i.holat });
    } catch { alert("Bu fayl zaxira nusxaga o'xshamaydi."); }
  }

  return (
    <main className="tor">
      <div className="qator oraliq">
        <h1>Ishlarim</h1>
        <a className="tugma asosiy" href="#/yangi">Yangi ish</a>
      </div>
      {!kalitBor && <p className="ogoh">AI hali ulanmagan. <a href="#/sozlama">Sozlamalarda</a> kamida bitta kalit kiriting. Gemini kaliti Gmail hisobi bilan olinadi.</p>}
      {!ishlar.length && <p className="xira">Hali ish yo'q. “Yangi ish” tugmasini bosib, mavzuni kiriting.</p>}
      <ul className="ishlar">
        {ishlar.map((i) => {
          const t = i.bolimlar.filter((b) => b.holat === "tayyor").length;
          return (
            <li key={i.id}>
              <a href={"#/ish/" + i.id}>
                <strong>{i.malumot.mavzu}</strong>
                <span className="xira">{[i.malumot.fan, i.malumot.talaba, i.malumot.guruh].filter(Boolean).join(" · ")}</span>
              </a>
              <span className={"belgi " + i.holat}>{jonli[i.id] ? "Ishlayapti" : HOLAT[i.holat]}{i.bolimlar.length > 0 && i.holat !== "tayyor" && ` ${t}/${i.bolimlar.length}`}</span>
              <button title="Zaxira nusxani faylga saqlash" onClick={() => yuklabBer(JSON.stringify(i), faylNomi(i.malumot.mavzu) + ".json", "application/json")}>Zaxira</button>
              <button className="xavfli" onClick={() => { if (confirm(`“${i.malumot.mavzu}” butunlay o'chirilsinmi?`)) { toxtat(i.id); void ombor.ochir(i.id); } }}>O'chirish</button>
            </li>
          );
        })}
      </ul>
      <label className="tugma">Zaxiradan tiklash<input type="file" accept=".json" hidden onChange={(e) => { void tikla(e.target.files?.[0]); e.target.value = ""; }} /></label>
    </main>
  );
}
