import { useState } from "react";
import { katalogIzla, qoldaManbalar } from "../lib/manbalar";
import { ombor } from "../lib/ombor";
import { havolalar, manbaOchir } from "../lib/tahrir";
import type { Ish, Manba } from "../lib/turlar";

export function ManbaOyna({ ish, band }: { ish: Ish; band: boolean }) {
  const [matn, sm] = useState("");
  return (
    <div>
      <p className="xira">Manbalar Crossref va Open Library kataloglaridan topilgan. Topshirishdan oldin havolasini ochib tekshiring. Manba o'chirilsa, matndagi [n] havolalar o'zi qayta raqamlanadi.</p>
      <ol className="manbalar">{ish.manbalar.map((m, n) => <Bitta key={m.id} ish={ish} m={m} n={n + 1} band={band} />)}</ol>
      <textarea aria-label="Yangi manbalar" rows={4} value={matn} onChange={(e) => sm(e.target.value)} placeholder="Yangi manbalar, har qatorda bittadan" />
      <button className="tugma" disabled={band || !matn.trim()} onClick={() => { void ombor.saqla(ish.id, (i) => ({ ...i, manbalar: [...i.manbalar, ...qoldaManbalar(matn)] })); sm(""); }}>Qo'shish</button>
    </div>
  );
}

function Bitta({ ish, m, n, band }: { ish: Ish; m: Manba; n: number; band: boolean }) {
  const [rejim, sr] = useState<"" | "tahrir" | "almashtir">("");
  const [matn, sm] = useState(m.matn);
  const [havola, sh] = useState(m.havola);
  const [sorov, ss] = useState(() => ish.malumot.mavzu);
  const [natija, sn] = useState<Manba[]>([]);
  const [xabar, sx] = useState("");
  const almashtir = (y: Pick<Manba, "matn" | "havola" | "tur">) => {
    void ombor.saqla(ish.id, (i) => ({ ...i, manbalar: i.manbalar.map((x) => (x.id === m.id ? { ...x, ...y } : x)) }));
    sr("");
  };
  const qayerda = () => ish.bolimlar.filter((b) => havolalar(b.matn).has(n)).map((b) => b.raqam || b.sarlavha);

  async function izla(e: React.FormEvent) {
    e.preventDefault();
    sx("Qidirilmoqda…"); sn([]);
    try {
      const v = await katalogIzla(sorov, AbortSignal.timeout(60_000));
      sn(v); sx(v.length ? "" : "Hech narsa topilmadi. So'rovni inglizcha yozib ko'ring.");
    } catch (x) { sx((x as Error).message); }
  }

  return (
    <li>
      {m.matn} {m.havola && <a href={m.havola} target="_blank" rel="noreferrer">Ochish</a>}
      <div className="qator kichik">
        <button disabled={band} onClick={() => { sm(m.matn); sh(m.havola); sr(rejim === "tahrir" ? "" : "tahrir"); }}>Tahrirlash</button>
        <button disabled={band} onClick={() => sr(rejim === "almashtir" ? "" : "almashtir")}>Almashtirish</button>
        <button className="xavfli" disabled={band} onClick={() => {
          const q = qayerda();
          if (confirm(`[${n}] manba o'chirilsinmi?${q.length ? ` Unga havola qilingan bo'limlar: ${q.join(", ")}. Havola olib tashlanadi.` : ""}`)) void ombor.saqla(ish.id, (i) => manbaOchir(i, m.id));
        }}>O'chirish</button>
      </div>
      {rejim === "tahrir" && (
        <form onSubmit={(e) => { e.preventDefault(); almashtir({ matn: matn.trim(), havola: havola.trim(), tur: "qolda" }); }}>
          <textarea aria-label="Manba matni" rows={3} value={matn} onChange={(e) => sm(e.target.value)} />
          <div className="qator"><input aria-label="Havola" placeholder="https://..." value={havola} onChange={(e) => sh(e.target.value)} /><button disabled={!matn.trim()}>Saqlash</button></div>
        </form>
      )}
      {rejim === "almashtir" && (
        <div className="ogoh">
          <form className="qator" onSubmit={izla}><input aria-label="Qidiruv so'rovi" value={sorov} onChange={(e) => ss(e.target.value)} /><button disabled={!sorov.trim()}>Qidirish</button></form>
          {qayerda().length > 0 && <p className="xira">Bu manbaga {qayerda().join(", ")} bo'limida havola bor: yangisi ham shu mazmunga mos bo'lsin.</p>}
          {xabar && <p role="status">{xabar}</p>}
          <ul>{natija.map((x) => <li key={x.id}>{x.matn} <a href={x.havola} target="_blank" rel="noreferrer">Ochish</a> <button onClick={() => almashtir(x)}>Shuni qo'yish</button></li>)}</ul>
        </div>
      )}
    </li>
  );
}
