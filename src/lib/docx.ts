// Word (.docx) faylni to'g'ridan-to'g'ri OOXML ko'rinishida yig'adi.
// Shuning uchun format (shrift, interval, mundarija, formulalar) AI'ga bog'liq emas va token sarflamaydi.
import JSZip from "jszip";
import { omml } from "./omml";
import type { Ish } from "./turlar";
import type { Ichki } from "./tahlil";
import { tutuq } from "./tahlil";
import { TIL } from "./til";
import { titulQatorlari } from "./titul";
import { betHisob, HOSHIYA, hujjat, JOY_BOY, QOGOZ, RASM_BOY, SXEMA_BOY, type Element } from "./hujjat";
import { GRAFIK_BOY } from "./grafik";
import { svgOlcham } from "./svg";

export interface Rasm { malumot: Uint8Array; en: number; boy: number; kengaytma: "png" | "jpeg" }

const esc = (s: string) =>
  // eslint-disable-next-line no-control-regex
  s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const tw = (pt: number) => Math.round(pt * 20);

interface RunSozlama { q?: boolean; k?: boolean; olcham?: number; shrift?: string; rang?: string }
function run(v: string, s: RunSozlama = {}): string {
  const p = (s.shrift ? `<w:rFonts w:ascii="${s.shrift}" w:hAnsi="${s.shrift}" w:cs="${s.shrift}"/>` : "") +
    (s.q ? "<w:b/>" : "") + (s.k ? "<w:i/>" : "") + (s.rang ? `<w:color w:val="${s.rang}"/>` : "") +
    (s.olcham ? `<w:sz w:val="${s.olcham * 2}"/><w:szCs w:val="${s.olcham * 2}"/>` : "");
  return `<w:r>${p && `<w:rPr>${p}</w:rPr>`}<w:t xml:space="preserve">${esc(v)}</w:t></w:r>`;
}
const ichki = (v: Ichki[], olcham: number, s: RunSozlama = {}) => v.map((i) => {
  if (i.t === "kod") return run(i.v, { shrift: "Courier New", olcham: olcham - 2 });
  if (i.t === "formula") return omml(i.v) ?? run(i.v, { ...s, k: true });
  return run(i.v, { ...s, q: s.q || i.q, k: s.k || i.k });
}).join("");
const abz = (uslub: string, ich: string, qosh = "") => `<w:p><w:pPr><w:pStyle w:val="${uslub}"/>${qosh}</w:pPr>${ich}</w:p>`;

const KALIT: Record<string, string> = {
  python: "def class return import from for in while if else elif as with raise try except lambda not and or True False None",
  maple: "proc end local global return if then elif else fi do od for from to while restart with assuming assume",
  csharp: "using namespace public private static void class int double string bool new return if else for foreach while var true false null",
  sql: "SELECT FROM WHERE INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE JOIN ON GROUP BY ORDER AS AND OR NOT NULL PRIMARY KEY",
};
const UMUMIY = "function end for while if else elseif return const let var int double float void class public static new import include true false";

export function kodBolaklari(kod: string, til: string): { v: string; rang?: string }[] {
  if (til === "natija") return [{ v: kod }];
  const izoh = /^(python|maple|r|ruby|bash|sh|yaml)$/.test(til) ? "#[^\\n]*" : til === "matlab" ? "%[^\\n]*" : til === "sql" ? "--[^\\n]*" : "\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/";
  const re = new RegExp(`(${izoh})|("""[\\s\\S]*?"""|"[^"\\n]*"|'[^'\\n]*')|\\b([A-Za-z_]\\w*)\\b`, "g");
  const kalit = new Set((KALIT[til] ?? UMUMIY).split(" "));
  const b: { v: string; rang?: string }[] = [];
  let o = 0;
  for (const m of kod.matchAll(re)) {
    const rang = m[1] ? "2E7D32" : m[2] ? "A31515" : kalit.has(m[3]) ? "0000CC" : "";
    if (!rang) continue;
    if (m.index > o) b.push({ v: kod.slice(o, m.index) });
    b.push({ v: m[0], rang });
    o = m.index + m[0].length;
  }
  if (o < kod.length) b.push({ v: kod.slice(o) });
  return b;
}

const kodXml = (kod: string, til: string) => abz("Kod", kodBolaklari(kod, til).map(({ v, rang }) => {
  const p = rang ? `<w:rPr><w:color w:val="${rang}"/></w:rPr>` : "";
  return `<w:r>${p}${v.split("\n").map((q) => (q ? `<w:t xml:space="preserve">${esc(q)}</w:t>` : "")).join("<w:br/>")}</w:r>`;
}).join(""), kod.split("\n").length <= 25 ? "<w:keepLines/>" : ""); // uzun kod sahifalarga bo'linadi, qisqasi bo'linmaydi

function jadvalXml(v: Ichki[][][], en: number): string {
  const n = v[0].length;
  const uz = v[0].map((_, k) => Math.min(42, Math.max(7, ...v.map((r) => r[k].map((i) => i.v).join("").length))));
  const jami = uz.reduce((a, b) => a + b, 0), W = tw(en);
  const enlar = uz.map((u) => Math.floor((W * u) / jami));
  enlar[n - 1] += W - enlar.reduce((a, b) => a + b, 0);
  const chet = ["top", "left", "bottom", "right", "insideH", "insideV"].map((t) => `<w:${t} w:val="single" w:sz="4" w:space="0" w:color="000000"/>`).join("");
  return `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>${chet}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${enlar.map((w) => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${v.map((r, ri) =>
    `<w:tr><w:trPr><w:cantSplit/>${ri ? "" : "<w:tblHeader/>"}</w:trPr>${r.map((k, ki) =>
      `<w:tc><w:tcPr><w:tcW w:w="${enlar[ki]}" w:type="dxa"/>${ri ? "" : '<w:shd w:val="clear" w:color="auto" w:fill="E7ECF3"/>'}<w:vAlign w:val="center"/></w:tcPr>${abz("Katak", ichki(k, 12, { q: !ri }), ri < v.length - 1 && (v.length <= 10 || !ri) ? "<w:keepNext/>" : "")}</w:tc>`).join("")}</w:tr>`).join("")}</w:tbl><w:p><w:pPr><w:pStyle w:val="Katak"/><w:spacing w:line="160" w:lineRule="exact"/></w:pPr></w:p>`;
}

/** Chegarasiz ikki ustunli jadval: raqamlangan formula va BMI tituli uchun. */
const juftXml = (enlar: [number, number], chap: string, ong: string, tik: "top" | "center" = "top") =>
  `<w:tbl><w:tblPr><w:tblW w:w="${enlar[0] + enlar[1]}" w:type="dxa"/><w:jc w:val="center"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${enlar.map((w) => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>${[chap, ong].map((v, i) => `<w:tc><w:tcPr><w:tcW w:w="${enlar[i]}" w:type="dxa"/><w:vAlign w:val="${tik}"/></w:tcPr>${v}</w:tc>`).join("")}</w:tr></w:tbl>`;
const ajratgich = '<w:p><w:pPr><w:pStyle w:val="Katak"/><w:spacing w:before="0" w:after="0" w:line="40" w:lineRule="exact"/></w:pPr></w:p>';

/** Skrinshot uchun uzuq chiziqli ramka: ichida nimani suratga olish kerakligi yoziladi. */
const joyXml = (e: Extract<Element, { t: "joy" }>, en: number) => {
  const W = tw(en * 0.92), p = (v: string, s: RunSozlama) => abz("Katak", run(v, s), `<w:keepNext/><w:spacing w:before="60" w:after="60"/><w:jc w:val="center"/>`);
  return `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>${["top", "left", "bottom", "right"].map((t) => `<w:${t} w:val="dashed" w:sz="8" w:space="0" w:color="7F7F7F"/>`).join("")}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="${W}"/></w:tblGrid><w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${tw(JOY_BOY)}" w:hRule="atLeast"/></w:trPr><w:tc><w:tcPr><w:tcW w:w="${W}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F7F7F7"/><w:vAlign w:val="center"/></w:tcPr>${p(e.yozuv, { q: true, rang: "7F7F7F" })}${e.izoh ? p(e.izoh, { k: true, rang: "7F7F7F" }) : ""}</w:tc></w:tr></w:tbl>`;
};

/** @param rasmYukla SVG yoki dataURL'ni PNG/JPEG baytlarga o'giradi (brauzerda canvas orqali). */
export async function docxYasa(ish: Ish, rasmYukla: (manba: string) => Promise<Rasm>, gerb?: Rasm): Promise<Uint8Array> {
  const f = ish.malumot.format, m = ish.malumot, bmi = m.tur === "bmi";
  const [qw, qh] = QOGOZ[f.qogoz], [ch, ong, yu, pa] = HOSHIYA[f.hoshiya];
  const en = qw - ch - ong;
  const media: Rasm[] = [];
  const rasmXml = (r: Rasm, maxEn: number, maxBoy = RASM_BOY) => {
    media.push(r);
    const id = media.length, k = Math.min(maxEn / r.en, maxBoy / r.boy);
    const cx = Math.round(r.en * k * 12700), cy = Math.round(r.boy * k * 12700);
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Rasm ${id}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="Rasm ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rasm${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  };

  const el = hujjat(ish);
  const { sarlavhaBeti } = betHisob(el, f);

  // --- Titul ---
  const t = (v: string, s: RunSozlama = {}, oldin = 0, keyin = 6) =>
    abz("Titul", run(v, s), `<w:spacing w:before="${tw(oldin)}" w:after="${tw(keyin)}"/>`);
  let x = "";
  if (f.titul) {
    if (f.gerb && gerb) x += abz("Titul", rasmXml(gerb, 400, 110));
    for (const q of titulQatorlari(m)) {
      if (q.juft) {
        const [chap, ong] = q.juft.map((v) => v.map((s) => abz("Titul", run(s), '<w:spacing w:before="0" w:after="60"/><w:jc w:val="left"/>')).join(""));
        x += juftXml([Math.round(tw(en) * 0.46), tw(en) - Math.round(tw(en) * 0.46)], chap, ong);
      } else if (q.imzo) x += abz("Titul", run(q.v), '<w:ind w:left="2300"/><w:jc w:val="left"/>');
      else x += t(q.v, { q: q.q, olcham: q.olcham }, q.oxirgi ? (bmi ? Math.max(20, 215 - 25 * Math.ceil(m.mavzu.length / 38) - (f.gerb && gerb ? 115 : 0)) : f.gerb && gerb ? 110 : 190) : (q.oldin ?? 0), q.oxirgi ? 0 : (q.keyin ?? 6));
    }
  }
  // Asosiy matndan oldingi betlar. BMI'da titul fayldan tashqarida bo'lsa ham 1-bet sanaladi: KIRISH 3-betdan boshlanadi.
  const oldBet = f.titul || bmi ? 2 : 1;

  // --- Mundarija: maydon (field), Word o'zi aniq betlarni qo'yadi; ichida taxminiy betlar turadi ---
  x += abz("MundarijaNomi", run(TIL[m.til ?? "uz"].mundarija.toUpperCase()));
  const sarlavhalar = el.filter((e): e is Extract<Element, { t: "h1" | "h2" }> => e.t === "h1" || e.t === "h2");
  sarlavhalar.forEach((s, i) => {
    const bosh = i ? "" : '<w:r><w:fldChar w:fldCharType="begin" w:dirty="true"/></w:r><w:r><w:instrText xml:space="preserve"> TOC \\o "1-2" \\h \\z \\u </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>';
    const oxir = i === sarlavhalar.length - 1 ? '<w:r><w:fldChar w:fldCharType="end"/></w:r>' : "";
    x += abz(s.t === "h1" ? "TOC1" : "TOC2", `${bosh}<w:hyperlink w:anchor="_Toc${1000 + i}" w:history="1">${run(s.v)}<w:r><w:tab/></w:r>${run(String(sarlavhaBeti[i] + oldBet))}</w:hyperlink>${oxir}`);
  });

  const PGSZ = `<w:pgSz w:w="${tw(qw)}" w:h="${tw(qh)}"/><w:pgMar w:top="${tw(yu)}" w:right="${tw(ong)}" w:bottom="${tw(pa)}" w:left="${tw(ch)}" w:header="708" w:footer="560" w:gutter="0"/>`;
  // BMI'da titul va mundarija alohida bo'lim (section): ularda bet raqami chiqmaydi.
  if (bmi) x += `<w:p><w:pPr><w:pStyle w:val="Katak"/><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:sectPr>${PGSZ}${f.titul ? "" : '<w:pgNumType w:start="2"/>'}</w:sectPr></w:pPr></w:p>`;

  // --- Asosiy matn ---
  let sn = 0, royxatId = 2;
  const royxatlar: number[] = [];
  const xatchop = (v: string) => { const i = sn++; return `<w:bookmarkStart w:id="${i}" w:name="_Toc${1000 + i}"/>${run(v)}<w:bookmarkEnd w:id="${i}"/>`; };
  const tartibli = (qatorlar: string[]) => {
    const id = ++royxatId; royxatlar.push(id);
    return qatorlar.map((q) => abz("Royxat", q, `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${id}"/></w:numPr>`)).join("");
  };
  for (const e of el) {
    switch (e.t) {
      case "h1":
        // Varaq boshidagi "oldin" oralig'ini Word hisobga olmaydi, shuning uchun o'rtaga bo'sh abzats bilan tushiriladi.
        if (e.varaq) x += abz("Normal", "", `<w:pageBreakBefore/><w:spacing w:before="0" w:after="${tw((qh - yu - pa) * 0.4)}"/>`);
        x += abz("Heading1", xatchop(e.v), e.varaq ? '<w:pageBreakBefore w:val="0"/>' : "");
        break;
      case "h2": x += abz("Heading2", xatchop(e.v), e.ilova ? '<w:pageBreakBefore/><w:spacing w:before="0"/><w:jc w:val="right"/>' : ""); break;
      case "nom": x += abz("Normal", run(e.v, { q: true }), '<w:keepNext/><w:spacing w:after="160"/><w:ind w:firstLine="0"/><w:jc w:val="center"/>'); break;
      case "imzo": x += abz("Normal", `${run(e.chap)}<w:r><w:tab/></w:r>${run(e.ong)}`, `<w:tabs><w:tab w:val="right" w:pos="${tw(en)}"/></w:tabs><w:spacing w:before="480"/><w:ind w:firstLine="0"/><w:jc w:val="left"/>`); break;
      case "joy": x += joyXml(e, en); break;
      case "h3": x += abz("Heading3", ichki(e.v, f.olcham)); break;
      case "abzats": {
        const davomi = /^(bu yerda|bunda|bu erda|где|where)(?!\p{L})/iu.test(e.v[0]?.v ?? "");
        x += abz("Normal", ichki(e.v, f.olcham), davomi ? '<w:ind w:firstLine="0"/>' : e.v[0]?.v === TIL[m.til ?? "uz"].natija ? "<w:keepNext/>" : "");
        break;
      }
      case "royxat":
        x += e.tartibli ? tartibli(e.v.map((q) => ichki(q, f.olcham)))
          : e.v.map((q) => abz("Royxat", ichki(q, f.olcham), '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>')).join("");
        break;
      case "manbalar": x += tartibli(e.v.map((q) => run(q))); break;
      case "formula": {
        const o = omml(e.v, true);
        const fx = abz("Formula", o ? `<m:oMathPara>${o}</m:oMathPara>` : run(e.v, { k: true }));
        x += e.raqam ? juftXml([tw(en) - 900, 900], fx, abz("Formula", run(e.raqam), '<w:jc w:val="right"/>'), "center") + ajratgich : fx;
        break;
      }
      case "yozuv": x += abz({ jadval: "JadvalNomi", listing: "ListingNomi", rasm: "RasmNomi" }[e.joy], run(e.v)); break;
      case "kod": x += kodXml(e.v, e.til); break;
      case "jadval": x += jadvalXml(e.v, en); break;
      case "svg": x += abz("Rasm", rasmXml(await rasmYukla(e.v), en * 0.92, svgOlcham(e.v).boy === GRAFIK_BOY ? RASM_BOY : SXEMA_BOY)); break;
      case "rasm": x += abz("Rasm", rasmXml(await rasmYukla(e.v), en * 0.92)); break;
    }
  }

  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
  const BOSH = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const document = `${BOSH}<w:document ${NS}><w:body>${x}<w:sectPr><w:footerReference w:type="default" r:id="futer"/>${PGSZ}${f.titul && !bmi ? "<w:titlePg/>" : ""}</w:sectPr></w:body></w:document>`;

  const L = Math.round(240 * f.interval);
  const uslub = (id: string, nom: string, p: string, r = "", asos = "Normal") =>
    `<w:style w:type="paragraph" w:styleId="${id}"${/^(Heading|TOC|Normal)/.test(id) ? "" : ' w:customStyle="1"'}><w:name w:val="${nom}"/>${id === "Normal" ? "" : `<w:basedOn w:val="${asos}"/>`}<w:qFormat/><w:pPr>${p}</w:pPr><w:rPr>${r}</w:rPr></w:style>`;
  const sp = (old: number, key: number, l = L) => `<w:spacing w:before="${tw(old)}" w:after="${tw(key)}" w:line="${l}" w:lineRule="auto"/>`;
  const nol = '<w:ind w:left="0" w:firstLine="0"/>';
  const KB = '<w:b/><w:color w:val="000000"/>';
  const tabl = `<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="${tw(en)}"/></w:tabs>`;
  const styles = `${BOSH}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${esc(f.shrift)}" w:hAnsi="${esc(f.shrift)}" w:cs="${esc(f.shrift)}" w:eastAsia="${esc(f.shrift)}"/><w:sz w:val="${f.olcham * 2}"/><w:szCs w:val="${f.olcham * 2}"/><w:lang w:val="${{ uz: "uz-Latn-UZ", ru: "ru-RU", en: "en-US" }[m.til ?? "uz"]}"/></w:rPr></w:rPrDefault></w:docDefaults>` +
    uslub("Normal", "Normal", `${sp(0, 0)}<w:ind w:firstLine="709"/><w:jc w:val="both"/>`) +
    uslub("Heading1", "heading 1", `<w:keepNext/><w:pageBreakBefore/>${sp(0, 12)}${nol}<w:jc w:val="center"/><w:outlineLvl w:val="0"/>`, KB) +
    uslub("Heading2", "heading 2", `<w:keepNext/>${sp(12, 8)}${nol}<w:jc w:val="center"/><w:outlineLvl w:val="1"/>`, KB) +
    uslub("Heading3", "heading 3", `<w:keepNext/>${sp(8, 4)}<w:jc w:val="left"/><w:outlineLvl w:val="2"/>`, KB) +
    uslub("TOC1", "toc 1", `${tabl}${sp(0, 2, 300)}<w:ind w:left="0" w:right="567" w:firstLine="0"/><w:jc w:val="left"/>`, "<w:b/>") +
    uslub("TOC2", "toc 2", `${tabl}${sp(0, 2, 300)}<w:ind w:left="964" w:right="567" w:hanging="624"/><w:jc w:val="left"/>`) +
    uslub("Titul", "Titul", `${sp(0, 6, 276)}${nol}<w:jc w:val="center"/>`) +
    uslub("MundarijaNomi", "Mundarija nomi", `<w:pageBreakBefore/>${sp(0, 10)}${nol}<w:jc w:val="center"/>`, "<w:b/>") +
    uslub("Royxat", "Royxat", `${sp(0, 0)}<w:jc w:val="both"/>`) +
    uslub("Formula", "Formula", `${sp(0, 0)}${nol}<w:jc w:val="center"/>`) +
    uslub("Rasm", "Rasm", `<w:keepNext/>${sp(6, 0, 240)}${nol}<w:jc w:val="center"/>`) +
    uslub("RasmNomi", "Rasm nomi", `${sp(bmi ? 4 : 2, bmi ? 10 : 8, bmi ? 240 : L)}${nol}<w:jc w:val="center"/>`, bmi ? '<w:sz w:val="26"/><w:szCs w:val="26"/>' : "<w:i/>") +
    uslub("JadvalNomi", "Jadval nomi", `<w:keepNext/>${bmi ? sp(8, 5, 240) : sp(6, 2)}${nol}<w:jc w:val="${bmi ? "center" : "right"}"/>`, bmi ? '<w:b/><w:sz w:val="26"/><w:szCs w:val="26"/>' : "<w:i/>") +
    uslub("ListingNomi", "Listing nomi", `<w:keepNext/>${sp(8, 4, 276)}${nol}<w:jc w:val="left"/>`, bmi ? '<w:i/><w:sz w:val="26"/><w:szCs w:val="26"/>' : "<w:b/>") +
    uslub("Katak", "Katak", `${sp(1, 1, 240)}${nol}<w:jc w:val="left"/>`, '<w:sz w:val="24"/><w:szCs w:val="24"/>') +
    uslub("Kod", "Kod", `<w:pBdr>${["top", "left", "bottom", "right"].map((k) => `<w:${k} w:val="single" w:sz="4" w:space="4" w:color="BFBFBF"/>`).join("")}</w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="F7F7F7"/>${sp(0, 8, 240)}${nol}<w:jc w:val="left"/>`, '<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:cs="Courier New"/><w:noProof/><w:sz w:val="20"/><w:szCs w:val="20"/>') +
    "</w:styles>";

  const daraja = (id: number, fmt: string, matn: string, shrift = "") =>
    `<w:abstractNum w:abstractNumId="${id}"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${matn}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="1069" w:hanging="${id ? 480 : 360}"/></w:pPr>${shrift}</w:lvl></w:abstractNum>`;
  const numbering = `${BOSH}<w:numbering ${NS}>${daraja(0, "bullet", bmi ? "–" : "•")}${daraja(1, "decimal", "%1.")}<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>${royxatlar.map((id) => `<w:num w:numId="${id}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`).join("")}</w:numbering>`;

  const z = new JSZip();
  // Papka yozuvlari yaratilmasin: ayrim Word versiyalari bunday faylni rad etadi.
  const qosh = (nom: string, v: string | Uint8Array) => z.file(nom, v, { createFolders: false });
  qosh("[Content_Types].xml", `${BOSH}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>${[["document", "document.main"], ["styles", "styles"], ["numbering", "numbering"], ["settings", "settings"], ["footer1", "footer"]].map(([n, c]) => `<Override PartName="/word/${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${c}+xml"/>`).join("")}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
  qosh("_rels/.rels", `${BOSH}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${REL}/officeDocument" Target="word/document.xml"/><Relationship Id="r2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
  qosh("docProps/core.xml", `${BOSH}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(tutuq(m.mavzu, m.til))}</dc:title><dc:creator>${esc(tutuq(m.talaba, m.til))}</dc:creator></cp:coreProperties>`);
  qosh("word/document.xml", document);
  qosh("word/styles.xml", styles);
  qosh("word/numbering.xml", numbering);
  qosh("word/settings.xml", `${BOSH}<w:settings ${NS}><w:defaultTabStop w:val="709"/><w:updateFields w:val="true"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`);
  qosh("word/footer1.xml", `${BOSH}<w:ftr ${NS}><w:p><w:pPr><w:ind w:firstLine="0"/><w:jc w:val="${bmi ? "center" : "right"}"/></w:pPr><w:fldSimple w:instr=" PAGE "><w:r><w:t>1</w:t></w:r></w:fldSimple></w:p></w:ftr>`);
  qosh("word/_rels/document.xml.rels", `${BOSH}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${["styles", "numbering", "settings"].map((n) => `<Relationship Id="${n}" Type="${REL}/${n}" Target="${n}.xml"/>`).join("")}<Relationship Id="futer" Type="${REL}/footer" Target="footer1.xml"/>${media.map((r, i) => `<Relationship Id="rasm${i + 1}" Type="${REL}/image" Target="media/rasm${i + 1}.${r.kengaytma}"/>`).join("")}</Relationships>`);
  media.forEach((r, i) => qosh(`word/media/rasm${i + 1}.${r.kengaytma}`, r.malumot));
  return z.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}

/** Brauzerda SVG yoki dataURL -> PNG/JPEG. */
export async function rasmYukla(manba: string): Promise<Rasm> {
  const svg = manba.startsWith("<svg");
  const jpeg = manba.startsWith("data:image/jpeg");
  const img = new Image();
  img.src = svg ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(manba) : manba;
  await img.decode();
  const k = svg ? 2 : 1, { en, boy } = svg ? svgOlcham(manba) : { en: img.naturalWidth, boy: img.naturalHeight };
  const c = document.createElement("canvas");
  c.width = en * k; c.height = boy * k;
  const x = c.getContext("2d")!;
  if (jpeg) { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); }
  x.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob>((ok, yoq) => c.toBlob((b) => (b ? ok(b) : yoq(new Error("Rasm o'girilmadi"))), jpeg ? "image/jpeg" : "image/png", 0.9));
  return { malumot: new Uint8Array(await blob.arrayBuffer()), en, boy, kengaytma: jpeg ? "jpeg" : "png" };
}
