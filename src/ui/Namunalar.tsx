// Tayyor namunalar: public/namunalar/ ichidagi oddiy zaxira (JSON) fayllar.
import { useEffect, useMemo, useState } from "react";
import { hujjat } from "../lib/hujjat";
import { ombor } from "../lib/ombor";
import { TIL } from "../lib/til";
import { ishYoli } from "../lib/turi";
import { yangiId, type Ish } from "../lib/turlar";
import { Sahifalar } from "./Sahifalar";
import { ot, useWord } from "./umumiy";

interface Royxat { nom: string; mavzu: string; fan: string; bet: number }
const manzil = (f: string) => new URL(`namunalar/${f}.json`, document.baseURI).href;

function useJson<T>(nom: string) {
  const [v, sv] = useState<T>();
  const [xato, sx] = useState("");
  useEffect(() => {
    fetch(manzil(nom)).then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then(sv).catch(() => sx("Namuna yuklanmadi."));
  }, [nom]);
  return { v, xato };
}

export function Namunalar() {
  const { v, xato } = useJson<Royxat[]>("royxat");
  return (
    <main>
      <h1>Namunalar</h1>
      <p className="xira">Shu ilovada yaratilgan ishlar: bitta to'liq va uchta qisqa (13–15 betli). Ko'ring, Word yoki JSON ko'rinishida yuklab oling. Matnni AI yozgan, faktlarni tekshirib oling.</p>
      {xato && <p className="ogoh xatoli">{xato}</p>}
      <ul className="ishlar">
        {v?.map((n) => (
          <li key={n.nom}>
            <div className="nomi"><a href={"#/namuna/" + n.nom}><strong>{n.mavzu}</strong></a><span className="xira">{n.fan} · taxminan {n.bet} bet</span></div>
            <a className="tugma" href={"#/namuna/" + n.nom}>Ko'rish</a>
            <a className="tugma" href={manzil(n.nom)} download={n.nom + ".json"}>JSON</a>
          </li>
        ))}
      </ul>
    </main>
  );
}

export function Namuna({ nom }: { nom: string }) {
  const { v, xato } = useJson<Ish>(nom);
  return v ? <Ochilgan ish={v} nom={nom} /> : <main><p>{xato || "Yuklanmoqda…"}</p></main>;
}

function Ochilgan({ ish, nom }: { ish: Ish; nom: string }) {
  const e = useMemo(() => hujjat(ish), [ish]);
  const { word, xabar } = useWord(ish);
  async function nusxa() {
    const id = yangiId();
    await ombor.qosh({ ...ish, id, yaratilgan: Date.now() });
    ot(ishYoli({ ...ish, id }));
  }
  return (
    <main>
      <div className="chopsiz">
        <p><a href="#/namunalar">← Namunalar</a></p>
        <h1>{ish.malumot.mavzu}</h1>
        <p className="xira">{ish.malumot.fan} · {TIL[ish.malumot.til ?? "uz"].nomi}</p>
        <div className="qator">
          <button className="asosiy" onClick={() => void word()}>Word yuklash</button>
          <a className="tugma" href={manzil(nom)} download={nom + ".json"}>JSON yuklab olish</a>
          <button onClick={() => void nusxa()}>Ishlarimga nusxalash</button>
          <button onClick={() => print()}>Chop etish / PDF</button>
        </div>
        {xabar && <p className="ogoh" role="status">{xabar}</p>}
      </div>
      <Sahifalar elementlar={e} ish={ish} />
    </main>
  );
}
