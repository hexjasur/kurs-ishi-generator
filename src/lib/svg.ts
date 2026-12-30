// AI yozgan SVG chizmani xavfsiz holga keltiradi: faqat chizish elementlari qoladi, skript va tashqi havolalar o'tmaydi.
export const SVG_EN = 900;

const ELEMENT = new Set("svg g path line polyline polygon rect circle ellipse text tspan".split(" "));
const ATRIBUT = new Set(("d x y x1 y1 x2 y2 cx cy r rx ry dx dy width height points transform fill fill-opacity fill-rule stroke stroke-width stroke-dasharray " +
  "stroke-linecap stroke-linejoin stroke-opacity opacity font-size font-weight font-style text-anchor dominant-baseline").split(" "));
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function yoz(e: globalThis.Element): string {
  const nom = e.localName;
  if (!ELEMENT.has(nom)) return "";
  const a = [...e.attributes].filter((x) => ATRIBUT.has(x.name) && !/url\s*\(|javascript:/i.test(x.value)).map((x) => ` ${x.name}="${esc(x.value)}"`).join("");
  const ich = [...e.childNodes].map((x) => (x.nodeType === 3 ? (nom === "text" || nom === "tspan" ? esc(x.textContent ?? "") : "") : x.nodeType === 1 ? yoz(x as globalThis.Element) : "")).join("");
  return `<${nom}${a}>${ich}</${nom}>`;
}

/** Yaroqsiz yoki bo'sh chizma uchun null. Eni doim 900, bo'yi viewBox nisbatidan chiqadi. */
export function svgTozala(manba: string): string | null {
  const m = manba.match(/<svg[\s\S]*<\/svg>/i)?.[0];
  if (!m) return null;
  const h = new DOMParser().parseFromString(/\sxmlns=/.test(m) ? m : m.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"'), "image/svg+xml");
  const s = h.documentElement;
  if (h.querySelector("parsererror") || s.localName !== "svg") return null;
  let [x, y, w, b] = (s.getAttribute("viewBox") ?? "").trim().split(/[\s,]+/).map(Number);
  if (!(w > 0 && b > 0)) { x = y = 0; w = parseFloat(s.getAttribute("width") ?? ""); b = parseFloat(s.getAttribute("height") ?? ""); }
  if (!(w > 0 && b > 0) || ![x, y].every(Number.isFinite) || b / w > 3 || w / b > 12) return null;
  const ich = [...s.children].map(yoz).join("");
  if (!ich) return null;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${b}" width="${SVG_EN}" height="${Math.round((SVG_EN * b) / w)}" font-family="Times New Roman, serif"><rect x="${x}" y="${y}" width="${w}" height="${b}" fill="#fff"/>${ich}</svg>`;
}

export function svgOlcham(svg: string): { en: number; boy: number } {
  const bosh = svg.slice(0, svg.indexOf(">"));
  const ol = (k: string) => Number(bosh.match(new RegExp(`\\s${k}="([\\d.]+)"`))?.[1]);
  return { en: ol("width") || SVG_EN, boy: ol("height") || 520 };
}
