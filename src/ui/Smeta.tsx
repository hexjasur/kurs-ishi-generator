import { smeta } from "../lib/tahrir";
import { PROVAYDER } from "../lib/ai";
import type { IshTuri } from "../lib/turi";
import { useOmbor } from "./umumiy";

const ming = (n: number) => Math.round(n / 1000).toLocaleString("ru");
const dollar = (n: number) => "$" + (n < 0.1 ? n.toFixed(3) : n.toFixed(2)).replace(".", ",");

/** Yozishni boshlashdan oldin taxminiy token va pul sarfi. */
export function Smeta({ bet, bolimSoni, tur }: { bet: number; bolimSoni?: number; tur?: IshTuri }) {
  const { sozlama } = useOmbor();
  const s = smeta(bet, bolimSoni, tur), jami = s.kirish + s.chiqish;
  const p = sozlama.provayderlar.find((p) => p.yoqilgan && p.kalit);
  const narx = p && p.narxKirish !== undefined && p.narxChiqish !== undefined ? (s.kirish * p.narxKirish + s.chiqish * p.narxChiqish) / 1e6 : null;
  return (
    <p className="ogoh">
      <b>Taxminiy sarf:</b> {ming(jami * 0.8)}–{ming(jami * 1.4)} ming token.{" "}
      {!p ? "Narx kalit kiritilgach ko'rinadi." : narx === null ? <>{PROVAYDER[p.tur].nomi}: bepul rejimda 0; pullik bo'lsa, narxni <a href="#/sozlama">Sozlamalarda</a> yozing.</>
        : narx === 0 ? `${PROVAYDER[p.tur].nomi}: bepul.` : `${PROVAYDER[p.tur].nomi}: taxminan ${dollar(narx * 0.8)}–${dollar(narx * 1.4)}.`}
    </p>
  );
}
