// Bo'limni parchalab ko'rsatadi: bittasini tanlab, faqat shuni qayta yozdirish mumkin.
import { useMemo, useState } from "react";
import { parchaYoz } from "../lib/generator";
import { bolimElementlari } from "../lib/hujjat";
import { parchalar } from "../lib/tahrir";
import type { Bolim, Ish } from "../lib/turlar";
import { Korinish } from "./Korinish";

export function Parchalar({ ish, b, band }: { ish: Ish; b: Bolim; band: boolean }) {
  const [tanlangan, st] = useState(-1);
  const [izoh, si] = useState("");
  const v = useMemo(() => {
    // Jadval va listing raqamlari parchalar bo'ylab davom etadi.
    const sanoq = { bob: b.bob ? `${b.bob}.` : "", jadval: 0, listing: 0, rasm: 0 };
    return parchalar(b.matn).map((matn) => ({ matn, el: bolimElementlari({ ...b, sarlavha: "", matn }, ish, sanoq) }));
  }, [b, ish.rasmlar]);
  return (
    <div>
      <p className="xira">Qayta yoziladigan parchani bosing. AI'ga faqat shu parcha yuboriladi, shuning uchun token kam ketadi.</p>
      {v.map((p, n) => (
        <div key={n}>
          <div role="button" tabIndex={0} aria-pressed={tanlangan === n} className="parcha" onClick={() => st(n)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); st(n); } }}>
            {p.el.length ? <Korinish elementlar={p.el} /> : <pre>{p.matn}</pre>}
          </div>
          {tanlangan === n && (
            <form className="qator" onSubmit={(e) => { e.preventDefault(); void parchaYoz(ish.id, b.id, n, p.matn, izoh); st(-1); si(""); }}>
              <input autoFocus aria-label="Parcha bo'yicha talab" value={izoh} onChange={(e) => si(e.target.value)} placeholder="Nimani o'zgartirish kerak? Masalan: soddaroq tushuntir" />
              <button className="tugma asosiy" disabled={band}>Parchani qayta yozish</button>
            </form>
          )}
        </div>
      ))}
    </div>
  );
}
