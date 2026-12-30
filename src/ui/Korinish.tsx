import { memo, useMemo, type ReactNode } from "react";
import katex from "katex";
import { JOY_BOY, type Element } from "../lib/hujjat";
import { svgOlcham } from "../lib/svg";
import { GRAFIK_BOY } from "../lib/grafik";
import type { Ichki } from "../lib/tahlil";
import { kodBolaklari } from "../lib/docx";

const formula = (v: string, keng: boolean) => <span dangerouslySetInnerHTML={{ __html: katex.renderToString(v, { displayMode: keng, throwOnError: false, strict: false }) }} />;

function I({ v }: { v: Ichki[] }): ReactNode {
  return v.map((i, k) => {
    if (i.t === "kod") return <code key={k}>{i.v}</code>;
    if (i.t === "formula") return <span key={k}>{formula(i.v, false)}</span>;
    let x: ReactNode = i.v;
    if (i.k) x = <em>{x}</em>;
    if (i.q) x = <strong>{x}</strong>;
    return <span key={k}>{x}</span>;
  });
}

const Bir = memo(function Bir({ e }: { e: Element }) {
  switch (e.t) {
    case "h1": return <h2 className={e.varaq ? "h1 yolgiz" : "h1"}>{e.v}</h2>;
    case "h2": return <h3 className={e.ilova ? "h2 ilova" : "h2"}>{e.v}</h3>;
    case "nom": return <p className="nom">{e.v}</p>;
    case "imzo": return <p className="imzo-qator"><span>{e.chap}</span> <span>{e.ong}</span></p>;
    case "joy": return <div className="joy" style={{ minHeight: `${JOY_BOY}pt` }}><b>{e.yozuv}</b>{e.izoh && <i>{e.izoh}</i>}</div>;
    case "h3": return <h4><I v={e.v} /></h4>;
    case "abzats": return <p><I v={e.v} /></p>;
    case "royxat": { const T = e.tartibli ? "ol" : "ul"; return <T>{e.v.map((q, i) => <li key={i}><I v={q} /></li>)}</T>; }
    case "manbalar": return <ol>{e.v.map((q, i) => <li key={i}>{q}</li>)}</ol>;
    case "formula": return <div className={e.raqam ? "formula raqamli" : "formula"}>{formula(e.v, true)}{e.raqam && <span>{e.raqam}</span>}</div>;
    case "yozuv": return <p className={"yozuv " + e.joy}>{e.v}</p>;
    case "kod": return <pre>{kodBolaklari(e.v, e.til).map((b, i) => <span key={i} style={b.rang ? { color: "#" + b.rang } : undefined}>{b.v}</span>)}</pre>;
    case "jadval": return <div className="aylan"><table><thead><tr>{e.v[0].map((k, i) => <th key={i}><I v={k} /></th>)}</tr></thead><tbody>{e.v.slice(1).map((r, i) => <tr key={i}>{r.map((k, j) => <td key={j}><I v={k} /></td>)}</tr>)}</tbody></table></div>;
    case "svg": return <div className={svgOlcham(e.v).boy === GRAFIK_BOY ? "rasm" : "rasm sxema"} dangerouslySetInnerHTML={{ __html: e.v }} />;
    case "rasm": return <div className="rasm"><img src={e.v} alt="" /></div>;
  }
});

export function Korinish({ elementlar }: { elementlar: Element[] }) {
  // Bir xil mazmunli element qayta chizilmasligi uchun kalit sifatida o'rni ishlatiladi.
  return useMemo(() => <article className="varaq">{elementlar.map((e, i) => <Bir key={i} e={e} />)}</article>, [elementlar]);
}
