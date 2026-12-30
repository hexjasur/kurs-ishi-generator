// AI yozgan belgilangan matnni (Markdown'ning kichik qismi) bloklarga ajratadi.
import { grafikOqi, type Grafik } from "./grafik";
import { sxemaOqi, type Sxema } from "./sxema";
import { svgTozala } from "./svg";

export type Ichki =
  | { t: "matn"; v: string; q?: boolean; k?: boolean }
  | { t: "kod"; v: string }
  | { t: "formula"; v: string };

export type Blok =
  | { t: "sarlavha"; v: Ichki[] }
  | { t: "abzats"; v: Ichki[] }
  | { t: "royxat"; tartibli: boolean; v: Ichki[][] }
  | { t: "jadval"; nom: string; v: Ichki[][][] }
  | { t: "kod"; nom: string; til: string; ishga: boolean; v: string }
  | { t: "formula"; v: string }
  | { t: "grafik"; g: Grafik }
  | { t: "rasm"; nom: string; id: string }
  | { t: "sxema"; s: Sxema }
  | { t: "svg"; nom: string; v: string }
  /** Skrinshot uchun bo'sh joy. manba: matndagi asl qator, rasm qo'yilganda shu almashtiriladi. */
  | { t: "joy"; nom: string; izoh: string; manba: string }
  /** O'qib bo'lmagan chizma: hujjatga tushmaydi, tekshiruvda ko'rinadi. */
  | { t: "buzuq"; til: string; v: string };

/** O'zbekcha tutuq belgilarini bir xil qiladi: o‘, g‘ va ma’no. */
export function tutuq(s: string, til = "uz"): string {
  if (til !== "uz") return s; // inglizcha "o'clock" yoki "dog's" buzilmasin
  return s
    .replace(/([OoGg])['`‘’ʻʼ´]/g, "$1‘")
    .replace(/(\p{L})['`´ʻʼ](?=\p{L})/gu, "$1’");
}

/** AI ba'zan oxirgi yopuvchi qavsni unutadi: \frac{a}{b → \frac{a}{b} */
export function qavsTuzat(f: string): string {
  const s = f.replace(/\\[{}\\]/g, "");
  const kam = (s.match(/{/g)?.length ?? 0) - (s.match(/}/g)?.length ?? 0);
  return kam > 0 ? f + "}".repeat(kam) : f;
}

export function ichkiAjrat(s: string, til = "uz"): Ichki[] {
  const natija: Ichki[] = [];
  // Tartib muhim: avval kod va formula, ularning ichidagi * va ' belgilari matn emas.
  const re = /`([^`]+)`|\$([^$\n]+?)\$|\\\((.+?)\\\)|\*\*(.+?)\*\*|\*([^*\s][^*]*?)\*/g;
  let oxir = 0;
  const matn = (v: string, q?: boolean, k?: boolean) => {
    if (v) natija.push({ t: "matn", v: tutuq(v, til), ...(q && { q }), ...(k && { k }) });
  };
  for (const m of s.matchAll(re)) {
    matn(s.slice(oxir, m.index));
    if (m[1] !== undefined) natija.push({ t: "kod", v: m[1] });
    else if (m[2] !== undefined || m[3] !== undefined) natija.push({ t: "formula", v: qavsTuzat((m[2] ?? m[3]).trim()) });
    else {
      const qalin = m[4] !== undefined;
      for (const i of ichkiAjrat(m[4] ?? m[5], til)) {
        natija.push(i.t === "matn" ? { ...i, ...(qalin ? { q: true } : { k: true }) } : i);
      }
    }
    oxir = m.index + m[0].length;
  }
  matn(s.slice(oxir));
  return natija;
}

export const oddiyMatn = (v: Ichki[]) => v.map((i) => i.v).join("");

/** Jadval qatorini | bo'yicha bo'ladi, lekin formula va kod ichidagi | ga tegmaydi. */
function katakAjrat(qator: string): string[] {
  const kataklar: string[] = [];
  let joriy = "", formula = false, kod = false;
  const s = qator.trim().replace(/^\|/, "").replace(/\|$/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "\\" && s[i + 1] === "|") { joriy += formula ? "\\|" : "|"; i++; continue; }
    if (c === "$" && !kod) formula = !formula;
    if (c === "`" && !formula) kod = !kod;
    if (c === "|" && !formula && !kod) { kataklar.push(joriy.trim()); joriy = ""; } else joriy += c;
  }
  kataklar.push(joriy.trim());
  return kataklar;
}

const BLOK_BOSHI = /^(#{1,6}\s|```|\$\$|\\\[|\s*[-*•]\s+|\s*\d+[.)]\s+|\||(?:Jadval|Listing|Rasm):|!\[|\[Skrinshot:)/;

export function tahlil(manba: string, til = "uz"): Blok[] {
  const ich = (s: string) => ichkiAjrat(s, til);
  const q = manba.replace(/\r/g, "").split("\n");
  const b: Blok[] = [];
  let nom = "";
  const nomOl = (zaxira: string) => { const n = nom || zaxira; nom = ""; return n; };
  let i = 0;
  while (i < q.length) {
    const s = q[i];
    let m: RegExpMatchArray | null;
    if (!s.trim()) { i++; continue; }

    if ((m = s.match(/^\s*(```+)\s*([\w#+-]*)\s*(.*)$/))) {
      const tana: string[] = [];
      for (i++; i < q.length && !q[i].trim().startsWith(m[1]); i++) tana.push(q[i]);
      i++;
      const til = m[2].toLowerCase();
      const v = tana.join("\n").replace(/^\n+|\s+$/g, "");
      if (til === "grafik") {
        const g = grafikOqi(v);
        b.push(g ? { t: "grafik", g } : { t: "buzuq", til, v });
        nom = "";
      } else if (til === "sxema") {
        const s = sxemaOqi(v);
        b.push(s ? { t: "sxema", s } : { t: "buzuq", til, v });
        nom = "";
      } else if (til === "svg") {
        const s = svgTozala(v);
        b.push(s ? { t: "svg", nom: nomOl("Chizma"), v: s } : { t: "buzuq", til, v });
        nom = "";
      } else if (v) b.push({ t: "kod", nom: nomOl(""), til, ishga: til === "python" && /\bprint\s*\(|\bplt\./.test(v), v });
      continue;
    }
    if ((m = s.match(/^\s*(\$\$|\\\[)(.*)$/))) {
      const yop = m[1] === "$$" ? "$$" : "\\]";
      let v = m[2];
      while (!v.includes(yop) && i + 1 < q.length) v += "\n" + q[++i];
      const [f, qoldiq] = v.split(yop);
      i++;
      if (f.trim()) b.push({ t: "formula", v: qavsTuzat(f.trim()) });
      if (qoldiq?.trim().length > 1) b.push({ t: "abzats", v: ich(qoldiq.trim()) });
      continue;
    }
    if ((m = s.match(/^\s*\*{0,2}(Jadval|Listing|Rasm):\*{0,2}\s*(.+?)\*{0,2}\s*$/))) { nom = tutuq(m[2].replace(/`/g, ""), til); i++; continue; }
    if ((m = s.match(/^\s*!\[(.*?)\]\(rasm:([\w-]+)\)\s*$/))) {
      b.push({ t: "rasm", nom: tutuq(m[1], til) || nomOl("Rasm"), id: m[2] }); nom = ""; i++; continue;
    }
    if ((m = s.match(/^\s*\[Skrinshot:\s*([^|\]]+?)\s*(?:\|\s*(.*?))?\s*\]\s*$/))) {
      b.push({ t: "joy", nom: tutuq(m[1].replace(/[`*]/g, ""), til), izoh: tutuq(m[2] ?? "", til), manba: s }); nom = ""; i++; continue;
    }
    if ((m = s.match(/^#{1,6}\s+(.+?)\s*#*$/))) { b.push({ t: "sarlavha", v: ich(m[1].replace(/\*\*/g, "")) }); i++; continue; }
    if (s.trim().startsWith("|") && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(q[i + 1] ?? "")) {
      const qatorlar = [katakAjrat(s)];
      for (i += 2; i < q.length && q[i].trim().startsWith("|"); i++) qatorlar.push(katakAjrat(q[i]));
      const n = qatorlar[0].length;
      b.push({
        t: "jadval", nom: nomOl("Ma’lumotlar"),
        v: qatorlar.map((r) => Array.from({ length: n }, (_, k) => ich(r[k] ?? ""))),
      });
      continue;
    }
    if ((m = s.match(/^\s*(?:([-*•])|(\d+)[.)])\s+(.*)$/))) {
      const tartibli = m[2] !== undefined;
      const naqsh = tartibli ? /^\s*\d+[.)]\s+(.*)$/ : /^\s*[-*•]\s+(.*)$/;
      const v: string[] = [];
      while (i < q.length) {
        const e = q[i].match(naqsh);
        if (e) { v.push(e[1]); i++; }
        else if (q[i].trim() && /^\s+/.test(q[i]) && !BLOK_BOSHI.test(q[i].trim())) { v[v.length - 1] += " " + q[i].trim(); i++; }
        else if (!q[i].trim() && naqsh.test(q[i + 1] ?? "")) i++;
        else break;
      }
      b.push({ t: "royxat", tartibli, v: v.map(ich) });
      continue;
    }
    let abz = s.trim();
    for (i++; i < q.length && q[i].trim() && !BLOK_BOSHI.test(q[i]); i++) abz += " " + q[i].trim();
    if (!/^(-{3,}|\*{3,})$/.test(abz)) b.push({ t: "abzats", v: ich(abz) });
  }
  return b;
}
