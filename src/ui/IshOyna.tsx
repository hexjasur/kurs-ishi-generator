import { useEffect, useMemo, useRef, useState } from "react";
import { kodBajar, qaytaYoz, rejaTuz, toxtat, yozdir } from "../lib/generator";
import { bolimBeti, bolimElementlari, hujjat, jamiBet, yangiSanoq } from "../lib/hujjat";
import { ombor } from "../lib/ombor";
import { tahlil } from "../lib/tahlil";
import { ishTuri, ishYoli } from "../lib/turi";
import type { Bolim, Ish } from "../lib/turlar";
import { chegara, skrinshotJoylari, tarixga, tiklash } from "../lib/tahrir";
import { Joylar } from "./Joylar";
import { ManbaOyna } from "./Manbalar";
import { Parchalar } from "./Parchalar";
import { Hisobot, Izohlar } from "./Tekshiruv";
import { Korinish } from "./Korinish";
import { Sahifalar } from "./Sahifalar";
import { RejaTahrir } from "./RejaTahrir";
import { HOLAT, rasmSaqla, Sanoq, useJonli, useWord } from "./umumiy";

const BELGI = { kutmoqda: "○", yozilmoqda: "◐", tayyor: "●", xato: "!" } as const;

export function IshOyna({ ish }: { ish: Ish }) {
  const jonli = useJonli()[ish.id];
  const [tanlangan, st] = useState<string>("hammasi");
  const { word, xabar: eksport } = useWord(ish);
  const asos = useRef<HTMLDivElement>(null);
  // Mundarijadan tanlangan bo'lim pastda ochiladi, shu joyga olib boriladi.
  const och = (id: string) => { st(id); requestAnimationFrame(() => asos.current?.scrollIntoView({ block: "nearest" })); };
  const yozilayotgan = ish.bolimlar.find((b) => b.holat === "yozilmoqda");
  const bet = useMemo(() => jamiBet(ish), [ish]);
  const bolim = ish.bolimlar.find((b) => b.id === tanlangan);

  // Yozilayotgan bo'lim o'zi ochiladi, lekin foydalanuvchi boshqasini tanlagan bo'lsa, tegilmaydi.
  const oxirgi = useRef("");
  useEffect(() => {
    const y = yozilayotgan?.id ?? "";
    if (y && y !== oxirgi.current && (tanlangan === "hammasi" || tanlangan === oxirgi.current)) st(y);
    if (y) oxirgi.current = y;
  }, [yozilayotgan?.id]);

  const h = jonli?.hodisa;
  const [MIN_BET, MAX_BET] = chegara(ish.malumot.bet, ishTuri(ish));
  const bmi = ishTuri(ish) === "bmi", joylar = useMemo(() => (bmi ? skrinshotJoylari(ish).length : 0), [ish]);
  return (
    <main>
      <div>
        <div>
          <h1>{ish.malumot.mavzu}</h1>
          <p className="xira">{[bmi ? "BMI" : ish.malumot.fan, ish.malumot.talaba, HOLAT[ish.holat]].filter(Boolean).join(" · ")}{bet > 0 && ` · taxminan ${bet} bet`}{ish.tokenChiqish > 0 && ` · ${Math.round((ish.tokenKirish + ish.tokenChiqish) / 1000)} ming token`}</p>
        </div>
        <div className="qator">
          {jonli ? <button className="tugma" onClick={() => toxtat(ish.id)}>To'xtatish</button>
            : ish.bolimlar.length > 0 && ish.holat !== "tayyor" ? <button className="tugma asosiy" onClick={() => void yozdir(ish.id)}>Davom ettirish</button>
            : !ish.reja && <button className="tugma asosiy" onClick={() => void rejaTuz(ish.id)}>Reja tuzish</button>}
          {ish.bolimlar.some((b) => b.matn) && <a className="tugma asosiy" href={`#${ishYoli(ish)}/korish`}>{bmi ? "BMI'ni ko'rish" : "Kurs ishini ko'rish"}</a>}
          {ish.bolimlar.some((b) => b.matn) && <button className={"tugma" + (ish.holat === "tayyor" ? " asosiy" : "")} onClick={() => void word()}>Word yuklash</button>}
        </div>
      </div>
      {eksport && <p className="ogoh" role="status">{eksport}</p>}
      {jonli && (
        <p className="jonli" role="status">
          <span className="aylana" /> {jonli.bosqich}
          {h?.tur === "ishlatildi" && <span className="xira"> · {h.provayder}</span>}
          {h?.tur === "almashdi" && <span> · {h.matn}. Keyingisiga o'tildi.</span>}
          {h?.tur === "kutilmoqda" && <span> · {h.matn}: {h.gacha && <Sanoq gacha={h.gacha} />}. Yozilgani saqlangan.</span>}
        </p>
      )}
      {!jonli && ish.jurnal.at(-1)?.matn.startsWith("Xato:") && <p className="ogoh xatoli" role="alert">{ish.jurnal.at(-1)!.matn}</p>}
      {ish.holat === "tayyor" && (bet < MIN_BET || bet > MAX_BET) && <p className="ogoh">Hajm {bet} bet, chegara {MIN_BET}–{MAX_BET}. Bo'limni “Qayta yozish” bilan {bet < MIN_BET ? "kengaytiring" : "qisqartiring"}.</p>}

      {!ish.bolimlar.length ? (ish.reja && !jonli ? <RejaTahrir key={JSON.stringify(ish.reja)} ish={ish} /> : null) : (
        <div>
          <details className="mundarija" open>
            <summary>Mundarija</summary>
            <button aria-pressed={tanlangan === "hammasi"} onClick={() => och("hammasi")}>Butun ish</button>
            {ish.bolimlar.map((b, i) => (
              <div key={b.id}>
                {b.tur === "paragraf" && b.bob !== ish.bolimlar[i - 1]?.bob && <p className="bob">{b.bob}-bob. {ish.reja!.boblar[b.bob - 1].nomi}</p>}
                <button aria-pressed={tanlangan === b.id} className={b.holat} onClick={() => och(b.id)}>
                  <span aria-label={b.holat}>{BELGI[b.holat]}</span> {b.raqam} {b.sarlavha}
                </button>
              </div>
            ))}
            <button aria-pressed={tanlangan === "manbalar"} onClick={() => och("manbalar")}>Adabiyotlar ({ish.manbalar.length})</button>
            {bmi && <button aria-pressed={tanlangan === "joylar"} onClick={() => och("joylar")}>Skrinshot joylari ({joylar})</button>}
            <button aria-pressed={tanlangan === "tekshiruv"} onClick={() => och("tekshiruv")}>Tekshiruv hisoboti</button>
            <button aria-pressed={tanlangan === "izohlar"} onClick={() => och("izohlar")}>{bmi ? "Rahbar" : "O'qituvchi"} izohlari{ish.tuzatishlar?.length ? ` (${ish.tuzatishlar.length})` : ""}</button>
            <button aria-pressed={tanlangan === "jurnal"} onClick={() => och("jurnal")}>Jurnal</button>
          </details>
          <div className="asos" ref={asos}>
            {bolim ? <BolimOyna key={bolim.id} ish={ish} b={bolim} band={!!jonli} />
              : tanlangan === "manbalar" ? <ManbaOyna ish={ish} band={!!jonli} />
              : tanlangan === "joylar" ? <Joylar ish={ish} och={och} />
              : tanlangan === "tekshiruv" ? <Hisobot ish={ish} och={och} />
              : tanlangan === "izohlar" ? <Izohlar ish={ish} band={!!jonli} />
              : tanlangan === "jurnal" ? <ul className="jurnal">{[...ish.jurnal].reverse().map((j, i) => <li key={i}><time>{new Date(j.vaqt).toLocaleTimeString("uz")}</time> {j.matn}</li>)}</ul>
              : <Butun ish={ish} />}
          </div>
        </div>
      )}
    </main>
  );
}

function Butun({ ish }: { ish: Ish }) {
  const e = useMemo(() => hujjat(ish), [ish]);
  return <Sahifalar elementlar={e} ish={ish} />;
}

function BolimOyna({ ish, b, band }: { ish: Ish; b: Bolim; band: boolean }) {
  const [matn, sm] = useState<string | null>(null);
  const [izoh, si] = useState("");
  const [parchaRejim, sp] = useState(false);
  const bmi = ishTuri(ish) === "bmi";
  const maydon = useRef<HTMLTextAreaElement>(null);
  const matnHozir = b.holat === "yozilmoqda" && b.qoralama ? b.qoralama : b.matn || b.qoralama;
  const el = useMemo(() => bolimElementlari({ ...b, matn: matnHozir.replace(/<qisqacha>[\s\S]*$/, "") }, ish, yangiSanoq(b.bob ? `${b.bob}.` : "")), [b, matnHozir, ish.rasmlar]);
  const ishgaKod = useMemo(() => tahlil(b.matn).filter((x) => x.t === "kod" && x.ishga && (!b.natijalar[x.v] || b.natijalar[x.v].xato)).length, [b]);
  const xatolar = Object.values(b.natijalar).filter((n) => n.xato);

  async function rasmQosh(f: File | undefined | null) {
    const id = await rasmSaqla(ish.id, f);
    if (!id) return;
    const joy = maydon.current?.selectionStart ?? matn!.length;
    sm((m) => `${m!.slice(0, joy)}\n\n![Rasm nomini yozing](rasm:${id})\n\n${m!.slice(joy)}`);
  }

  if (matn !== null) return (
    <div>
      <div className="qator">
        <button className="tugma asosiy" onClick={async () => { await ombor.saqla(ish.id, (i) => ({ ...i, bolimlar: i.bolimlar.map((x) => (x.id === b.id ? { ...x, matn, tarix: tarixga(x, "Qo'lda tahrirdan oldin"), qoralama: "", holat: matn.trim() ? "tayyor" : "kutmoqda", xato: "" } : x)) })); sm(null); }}>Saqlash</button>
        <button className="tugma" onClick={() => sm(null)}>Bekor qilish</button>
        <label className="tugma">Rasm qo'shish<input type="file" accept="image/*" hidden onChange={(e) => { void rasmQosh(e.target.files?.[0]); e.target.value = ""; }} /></label>
        <span className="xira">Skrinshotni Ctrl+V bilan ham qo'ysa bo'ladi.</span>
      </div>
      <textarea ref={maydon} className="tahrir" aria-label="Bo'lim matni" value={matn} onChange={(e) => sm(e.target.value)}
        onPaste={(e) => { const f = [...e.clipboardData.files].find((x) => x.type.startsWith("image/")); if (f) { e.preventDefault(); void rasmQosh(f); } }} />
    </div>
  );

  return (
    <div>
      <div className="qator oraliq">
        <span className="xira">{b.matn ? `${String(bolimBeti(b, ish)).replace(".", ",")} bet, reja: ${String(b.bet).replace(".", ",")}` : `Reja: ${String(b.bet).replace(".", ",")} bet`}</span>
        <div className="qator">
          {ishgaKod > 0 && <button className="tugma" disabled={band} onClick={() => void kodBajar(ish.id, b.id)}>Kodni bajarish ({ishgaKod})</button>}
          <button className="tugma" disabled={band} onClick={() => sm(b.matn)}>Tahrirlash</button>
          {b.matn && <button className="tugma" aria-pressed={parchaRejim} onClick={() => sp(!parchaRejim)}>{parchaRejim ? "Oddiy ko'rinish" : "Parchani qayta yozish"}</button>}
        </div>
      </div>
      {b.xato && <p className="ogoh xatoli">{b.xato}</p>}
      {xatolar.map((n, i) => <details className="ogoh" key={i}><summary>Python kodi xato berdi, natijasi ishga kirmaydi</summary><pre>{n.xato}</pre></details>)}
      {bmi && b.holat !== "yozilmoqda" && <Joylar ish={ish} bolimId={b.id} />}
      {parchaRejim && b.matn && b.holat !== "yozilmoqda" ? <Parchalar key={b.matn} ish={ish} b={b} band={band} /> : el.length ? <Korinish elementlar={el} /> : <p className="xira">{b.holat === "yozilmoqda" ? "Birinchi satrlar kutilmoqda…" : b.vazifa || "Hali yozilmagan."}</p>}
      {b.matn && (
        <form className="qator" onSubmit={(e) => { e.preventDefault(); void qaytaYoz(ish.id, b.id, izoh); si(""); }}>
          <input aria-label="Qayta yozish talabi" value={izoh} onChange={(e) => si(e.target.value)} placeholder="Nimani o'zgartirish kerak? Masalan: ko'proq misol qo'sh" />
          <button className="tugma" disabled={band}>Qayta yozish</button>
        </form>
      )}
      {!!b.tarix?.length && (
        <details className="tarix">
          <summary>Tarix ({b.tarix.length} ta eski variant)</summary>
          {b.tarix.map((v, n) => (
            <details key={v.vaqt + "-" + n}>
              <summary>{new Date(v.vaqt).toLocaleString("ru")} · {v.sabab}</summary>
              <button className="tugma" disabled={band} onClick={() => void ombor.saqla(ish.id, (i) => ({ ...i, bolimlar: i.bolimlar.map((x) => (x.id === b.id ? tiklash(x, n) : x)) }))}>Shu variantni qaytarish</button>
              <pre className="eski">{v.matn}</pre>
            </details>
          ))}
        </details>
      )}
    </div>
  );
}
