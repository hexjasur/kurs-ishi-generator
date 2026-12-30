import type { Format } from "../lib/turlar";
import { Maydon } from "./umumiy";

const HOSHIYA_NOMI: Record<Format["hoshiya"], string> = {
  qardu: "Chap 3, o'ng 1, yuqori 2, past 2,5 sm (BMI)", muqova: "Chap 3, o'ng 1, yuqori va past 2,5 sm",
  teng: "Hamma tomondan 2,54 sm", standart: "Chap 3, o'ng 1,5, yuqori va past 2 sm",
};

export function FormatTanlov({ f, qoy, hoshiyalar }: { f: Format; qoy: (y: Partial<Format>) => void; hoshiyalar: Format["hoshiya"][] }) {
  return (
    <details>
      <summary>Format: {f.shrift} {f.olcham}, interval {String(f.interval).replace(".", ",")}, {f.qogoz}</summary>
      <div className="tur2">
        <Maydon nom="Shrift"><select value={f.shrift} onChange={(e) => qoy({ shrift: e.target.value })}>{["Times New Roman", "Arial", "Calibri"].map((s) => <option key={s}>{s}</option>)}</select></Maydon>
        <Maydon nom="Shrift o'lchami"><select value={f.olcham} onChange={(e) => qoy({ olcham: +e.target.value })}>{[12, 13, 14].map((s) => <option key={s}>{s}</option>)}</select></Maydon>
        <Maydon nom="Qator oralig'i"><select value={f.interval} onChange={(e) => qoy({ interval: +e.target.value })}>{[1, 1.15, 1.5, 2].map((s) => <option key={s} value={s}>{String(s).replace(".", ",")}</option>)}</select></Maydon>
        <Maydon nom="Qog'oz"><select value={f.qogoz} onChange={(e) => qoy({ qogoz: e.target.value as Format["qogoz"] })}><option>A4</option><option>Letter</option></select></Maydon>
        <Maydon nom="Hoshiyalar"><select value={f.hoshiya} onChange={(e) => qoy({ hoshiya: e.target.value as Format["hoshiya"] })}>{hoshiyalar.map((h) => <option key={h} value={h}>{HOSHIYA_NOMI[h]}</option>)}</select></Maydon>
        <label className="belgilash"><input type="checkbox" checked={f.titul} onChange={(e) => qoy({ titul: e.target.checked })} /> Titul varag'i qo'shilsin</label>
        <label className="belgilash"><input type="checkbox" checked={f.gerb} onChange={(e) => qoy({ gerb: e.target.checked })} /> Titulda gerb bo'lsin</label>
      </div>
    </details>
  );
}
