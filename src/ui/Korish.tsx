// Tayyor (yoki yozilayotgan) kurs ishini boshidan oxirigacha o'qish sahifasi.
import { useMemo } from "react";
import { hujjat } from "../lib/hujjat";
import { ishYoli } from "../lib/turi";
import type { Ish } from "../lib/turlar";
import { Sahifalar } from "./Sahifalar";
import { useWord } from "./umumiy";

export function Korish({ ish }: { ish: Ish }) {
  const e = useMemo(() => hujjat(ish), [ish]);
  const { word, xabar } = useWord(ish);
  return (
    <main>
      <div className="chopsiz">
        <p><a href={"#" + ishYoli(ish)}>← Ishga qaytish</a></p>
        <h1>{ish.malumot.mavzu}</h1>
        {e.length > 0 && (
          <div className="qator">
            <button className="asosiy" onClick={() => void word()}>Word yuklash</button>
            <button onClick={() => print()}>Chop etish / PDF</button>
          </div>
        )}
        {xabar && <p className="ogoh" role="status">{xabar}</p>}
      </div>
      {e.length ? <Sahifalar elementlar={e} ish={ish} /> : <p className="xira">Hali matn yozilmagan.</p>}
    </main>
  );
}
