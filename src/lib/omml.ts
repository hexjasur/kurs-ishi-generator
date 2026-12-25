// LaTeX → MathML (KaTeX) → OMML: Word'ning o'zida tahrirlanadigan formula.
import katex from "katex";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const SHRIFT = '<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr>';
const run = (v: string, r = "") => (v ? `<m:r>${r && `<m:rPr>${r}</m:rPr>`}${SHRIFT}<m:t xml:space="preserve">${esc(v)}</m:t></m:r>` : "");
const TIK = '<m:sty m:val="p"/>';

const KATTA = /^[∫∬∭∮∑∏∐⋃⋂⨁⨂⋁⋀]$/;
/** Katta operator (integral, yig'indi) ostidagi ifoda shu belgilargacha davom etadi */
const CHEGARA = /^[=<>≤≥≠≈≡∼≅→⇒⇔↦∈,;+−-]$/;
const URGU: Record<string, string> = { "^": "\u0302", "ˆ": "\u0302", "~": "\u0303", "˜": "\u0303", "˙": "\u0307", "¨": "\u0308", "⃗": "\u20d7", "→": "\u20d7", "ˉ": "\u0304", "¯": "\u0304", "ˇ": "\u030c", "˘": "\u0306", "´": "\u0301", "`": "\u0300" };

const bolalar = (e: Element) => [...e.children];
const matni = (e: Element) => (e.textContent ?? "").replace(/[\u2061\u2062\u2063\u200b]/g, "");
/** Ortiqcha o'ramlarni ochadi: <mrow><mi/></mrow> → <mi/> */
function och(e: Element): Element {
  while (/^(mrow|mstyle|mpadded)$/.test(e.localName)) {
    const b = bolalar(e).filter((x) => x.localName !== "mo" || matni(x));
    if (b.length !== 1) break;
    e = b[0];
  }
  return e;
}
function tekis(e: Element[]): Element[] {
  return e.flatMap((x) => {
    if (!/^(mrow|mstyle|mpadded)$/.test(x.localName)) return [x];
    const b = bolalar(x);
    // Cho'ziladigan qavsli guruh butunligicha qoladi
    return b[0]?.getAttribute("fence") === "true" || b.at(-1)?.getAttribute("fence") === "true" ? [x] : tekis(b);
  });
}
const ich = (e: Element | undefined) => (e ? qator([e]) : "");
const quti = (teg: string, v: string) => `<m:${teg}>${v}</m:${teg}>`;

function qavs(e: Element): string {
  let b = bolalar(e), bosh = "", oxir = "";
  if (b[0]?.getAttribute("fence") === "true") { bosh = matni(b[0]); b = b.slice(1); }
  if (b.at(-1)?.getAttribute("fence") === "true") { oxir = matni(b.at(-1)!); b = b.slice(0, -1); }
  const t = (s: string) => esc(s.replace("∣", "|").replace("∥", "‖")).replace(/"/g, "&quot;");
  return `<m:d><m:dPr><m:begChr m:val="${t(bosh)}"/><m:endChr m:val="${t(oxir)}"/></m:dPr>${quti("e", qator(b))}</m:d>`;
}

function qator(xom: Element[]): string {
  const v = tekis(xom);
  let x = "";
  for (let i = 0; i < v.length; i++) {
    const e = v[i], asos = /^(msub|msup|msubsup|munder|mover|munderover)$/.test(e.localName) ? och(e.children[0]) : e;
    const lim = e !== asos && /^m(under|sub)$/.test(e.localName) && /^(lim|max|min|sup|inf)$/.test(matni(asos));
    if (lim || (asos.localName === "mo" && KATTA.test(matni(asos)))) {
      let j = i + 1, chuq = 0;
      for (; j < v.length; j++) {
        const s = v[j].localName === "mo" ? matni(v[j]) : "";
        if (/^[([{]$/.test(s)) chuq++;
        if (/^[)\]}]$/.test(s) && --chuq < 0) break;
        if (!chuq && j > i + 1 && CHEGARA.test(s)) break;
      }
      const ichi = qator(v.slice(i + 1, j));
      x += lim ? `<m:func><m:fName><m:limLow>${quti("e", run(matni(asos), TIK))}${quti("lim", ich(e.children[1]))}</m:limLow></m:fName>${quti("e", ichi || run("\u200b"))}</m:func>` : nary(e, matni(asos), ichi);
      i = j - 1;
    } else x += bitta(e);
  }
  return x;
}

function nary(e: Element, belgi: string, ichi: string): string {
  const n = e.localName, b = bolalar(e);
  const past = /^(msub|msubsup|munder|munderover)$/.test(n) ? b[1] : undefined;
  const ust = /^(msup|mover)$/.test(n) ? b[1] : /^(msubsup|munderover)$/.test(n) ? b[2] : undefined;
  return `<m:nary><m:naryPr><m:chr m:val="${belgi}"/><m:limLoc m:val="${n.startsWith("mu") || n === "mover" ? "undOvr" : "subSup"}"/><m:subHide m:val="${past ? 0 : 1}"/><m:supHide m:val="${ust ? 0 : 1}"/></m:naryPr>${quti("sub", ich(past))}${quti("sup", ich(ust))}${quti("e", ichi || run("\u200b"))}</m:nary>`;
}

function bitta(e: Element): string {
  const b = bolalar(e), s = matni(e);
  switch (e.localName) {
    case "mrow": return qavs(e);
    case "mi": {
      const t = e.getAttribute("mathvariant") ?? "";
      const tur: Record<string, string> = { "double-struck": "double-struck", script: "script", fraktur: "fraktur", "sans-serif": "sans-serif", monospace: "monospace" };
      if (tur[t]) return run(s, `<m:scr m:val="${tur[t]}"/>${TIK}`);
      if (t.startsWith("bold")) return run(s, `<m:sty m:val="${t === "bold" ? "b" : "bi"}"/>`);
      // Funksiya nomi (sin, lim) tik yoziladi va argumentdan ajratiladi
      if (s.length > 1) return run(s, TIK) + (e.nextElementSibling?.localName === "mo" && e.parentElement?.lastElementChild !== e.nextElementSibling && !/^\($/.test(matni(e.nextElementSibling.nextElementSibling ?? e)) ? run("\u2009") : "");
      return run(s, t === "normal" ? TIK : "");
    }
    case "mn": return run(s, (e.getAttribute("mathvariant") ?? "").startsWith("bold") ? '<m:sty m:val="b"/>' : "");
    case "mo": return run(s.replace("∣", "|"));
    case "mtext": return s.trim() ? run(e.textContent!, "<m:nor/>") : run(e.textContent!);
    case "mspace": { const k = parseFloat(e.getAttribute("width") ?? "0"); return k >= 0.8 ? run("\u2003".repeat(Math.round(k))) : k > 0.1 ? run("\u2009") : ""; }
    case "mfrac": return `<m:f>${e.getAttribute("linethickness") === "0px" ? '<m:fPr><m:type m:val="noBar"/></m:fPr>' : ""}${quti("num", ich(b[0]))}${quti("den", ich(b[1]))}</m:f>`;
    case "msqrt": return `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/>${quti("e", qator(b))}</m:rad>`;
    case "mroot": return `<m:rad>${quti("deg", ich(b[1]))}${quti("e", ich(b[0]))}</m:rad>`;
    case "msup": return `<m:sSup>${quti("e", ich(b[0]))}${quti("sup", ich(b[1]))}</m:sSup>`;
    case "msub": return `<m:sSub>${quti("e", ich(b[0]))}${quti("sub", ich(b[1]))}</m:sSub>`;
    case "msubsup": return `<m:sSubSup>${quti("e", ich(b[0]))}${quti("sub", ich(b[1]))}${quti("sup", ich(b[2]))}</m:sSubSup>`;
    case "mover": case "munder": {
      const u = matni(b[1]), ust = e.localName === "mover";
      if (/^[‾_]$/.test(u) || (u === "¯" && b[1].getAttribute("stretchy") === "true")) return `<m:bar><m:barPr><m:pos m:val="${ust ? "top" : "bot"}"/></m:barPr>${quti("e", ich(b[0]))}</m:bar>`;
      if (/^[⏞⏟]$/.test(u)) return `<m:groupChr><m:groupChrPr><m:chr m:val="${u}"/><m:pos m:val="${ust ? "top" : "bot"}"/><m:vertJc m:val="${ust ? "bot" : "top"}"/></m:groupChrPr>${quti("e", ich(b[0]))}</m:groupChr>`;
      if (ust && e.getAttribute("accent") === "true" && URGU[u]) return `<m:acc><m:accPr><m:chr m:val="${URGU[u]}"/></m:accPr>${quti("e", ich(b[0]))}</m:acc>`;
      const teg = ust ? "limUpp" : "limLow";
      return `<m:${teg}>${quti("e", ich(b[0]))}${quti("lim", ich(b[1]))}</m:${teg}>`;
    }
    case "munderover": return `<m:limUpp>${quti("e", `<m:limLow>${quti("e", ich(b[0]))}${quti("lim", ich(b[1]))}</m:limLow>`)}${quti("lim", ich(b[2]))}</m:limUpp>`;
    case "mtable": {
      const r = b.map((q) => bolalar(q)), n = Math.max(...r.map((q) => q.length)), joy = (e.getAttribute("columnalign") ?? "").split(" ");
      const ust = Array.from({ length: n }, (_, k) => `<m:mc><m:mcPr><m:count m:val="1"/><m:mcJc m:val="${joy[k] || joy.at(-1) || "center"}"/></m:mcPr></m:mc>`).join("");
      const zich = e.getAttribute("columnspacing") === "0em" ? '<m:cGpRule m:val="3"/><m:cGp m:val="0"/>' : "";
      return `<m:m><m:mPr><m:plcHide m:val="1"/>${zich}<m:mcs>${ust}</m:mcs></m:mPr>${r.map((q) => quti("mr", Array.from({ length: n }, (_, k) => quti("e", q[k] ? qator(bolalar(q[k])) : "")).join(""))).join("")}</m:m>`;
    }
    case "mphantom": case "annotation": return "";
    default: return qator(b);
  }
}

/** Formulani o'giradi. LaTeX noto'g'ri bo'lsa null qaytaradi, o'shanda u oddiy matn bo'lib yoziladi. */
export function omml(tex: string, keng = false): string | null {
  try {
    const html = katex.renderToString(tex, { output: "mathml", displayMode: keng, throwOnError: true, strict: false });
    const d = new DOMParser().parseFromString(html.match(/<math[\s\S]*<\/math>/)![0], "text/xml");
    const s = d.getElementsByTagName("semantics")[0];
    if (!s) return null;
    return `<m:oMath>${qator([s.children[0]])}</m:oMath>`;
  } catch { return null; }
}
