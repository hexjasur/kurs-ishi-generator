// Grafikni AI emas, kod chizadi: AI faqat ifodani beradi, nuqtalar shu yerda hisoblanadi.
export interface Grafik {
  nom: string; x: string; y: string; tur: "chiziq" | "ustun";
  oraliq: [number, number];
  chiziqlar: { nomi: string; ifoda?: string; nuqtalar?: [number | string, number][] }[];
}

const FN: Record<string, (a: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, exp: Math.exp, ln: Math.log, log: Math.log,
  log10: Math.log10, log2: Math.log2, sqrt: Math.sqrt, abs: Math.abs, sign: Math.sign, floor: Math.floor, ceil: Math.ceil,
  heaviside: (a) => (a >= 0 ? 1 : 0),
};
const KONST: Record<string, number> = { pi: Math.PI, e: Math.E };

/** Xavfsiz ifoda tahlilchisi (eval ishlatilmaydi). O'zgaruvchi: x yoki t. */
export function ifoda(matn: string): (x: number) => number {
  const tok = matn.replace(/\*\*/g, "^").match(/\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+|[A-Za-z_]\w*|[-+*/^()]/g) ?? [];
  if (tok.join("") !== matn.replace(/\*\*/g, "^").replace(/\s+/g, "")) throw new Error("Ifodada noma'lum belgi: " + matn);
  let i = 0;
  type F = (x: number) => number;
  const kut = (c: string) => { if (tok[i++] !== c) throw new Error("Ifodada xato: " + matn); };
  const yig = (): F => {
    let a = kop();
    while (tok[i] === "+" || tok[i] === "-") { const am = tok[i++], l = a, r = kop(); a = am === "+" ? (x) => l(x) + r(x) : (x) => l(x) - r(x); }
    return a;
  };
  const kop = (): F => {
    let a = ishora();
    while (tok[i] === "*" || tok[i] === "/") { const am = tok[i++], l = a, r = ishora(); a = am === "*" ? (x) => l(x) * r(x) : (x) => l(x) / r(x); }
    return a;
  };
  const ishora = (): F => {
    if (tok[i] === "-") { i++; const a = ishora(); return (x) => -a(x); }
    if (tok[i] === "+") { i++; return ishora(); }
    return daraja();
  };
  const daraja = (): F => {
    const a = atom();
    if (tok[i] === "^") { i++; const b = ishora(); return (x) => a(x) ** b(x); }
    return a;
  };
  const atom = (): F => {
    const c = tok[i++];
    if (c === undefined) throw new Error("Ifoda tugallanmagan: " + matn);
    if (c === "(") { const a = yig(); kut(")"); return a; }
    if (/^[\d.]/.test(c)) { const n = Number(c); return () => n; }
    if (c === "x" || c === "t") return (x) => x;
    if (Object.hasOwn(KONST, c)) { const n = KONST[c]; return () => n; }
    if (Object.hasOwn(FN, c)) { const f = FN[c]; kut("("); const a = yig(); kut(")"); return (x) => f(a(x)); }
    throw new Error("Noma'lum nom: " + c);
  };
  const f = yig();
  if (i !== tok.length) throw new Error("Ifodada ortiqcha qism: " + matn);
  return f;
}

export function grafikOqi(json: string): Grafik | null {
  try {
    const g = JSON.parse(json);
    const chiziqlar = (Array.isArray(g.chiziqlar) ? g.chiziqlar : []).filter((c: Grafik["chiziqlar"][0]) => {
      if (typeof c?.ifoda === "string") { ifoda(c.ifoda); return true; }
      return Array.isArray(c?.nuqtalar) && c.nuqtalar.length > 0 &&
        c.nuqtalar.every((n) => Array.isArray(n) && Number.isFinite(Number(n[1])));
    });
    if (!chiziqlar.length) return null;
    const o = Array.isArray(g.oraliq) ? g.oraliq.map(Number) : [0, 10];
    const oraliq: [number, number] = Number.isFinite(o[0]) && Number.isFinite(o[1]) && o[0] < o[1] ? [o[0], o[1]] : [0, 10];
    return { nom: String(g.nom ?? "Grafik"), x: String(g.x ?? "x"), y: String(g.y ?? "y"), tur: g.tur === "ustun" ? "ustun" : "chiziq", oraliq, chiziqlar };
  } catch { return null; }
}

const RANG = ["#1f5fa8", "#c2410c", "#15803d", "#7e22ce", "#525252"];
const CHIZIQ = ["", "8 5", "2 4", "10 4 2 4", "14 6"];
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function qadamlar(a: number, b: number, n = 6): number[] {
  const xom = (b - a) / n, d = 10 ** Math.floor(Math.log10(xom));
  const q = [1, 2, 5, 10].map((k) => k * d).find((k) => k >= xom)!;
  const v: number[] = [];
  for (let k = Math.ceil(a / q - 1e-9); k * q <= b + q * 1e-9; k++) v.push(k * q);
  return v;
}

export const GRAFIK_EN = 900, GRAFIK_BOY = 520;

export function grafikSvg(g: Grafik, til = "uz"): string {
  const son = (v: number) => { const s = Number(v.toPrecision(6)).toString(); return til === "en" ? s : s.replace(".", ","); };
  const W = GRAFIK_EN, H = GRAFIK_BOY, L = 85, R = 25, T = 25 + 26 * Math.ceil(g.chiziqlar.length / 2), B = 70;
  const ustun = g.tur === "ustun";
  const toifa = ustun ? [...new Set(g.chiziqlar.flatMap((c) => (c.nuqtalar ?? []).map((n) => String(n[0]))))] : [];
  let [xa, xb] = g.oraliq;
  const sonli = g.chiziqlar.flatMap((c) => (c.ifoda ? [] : (c.nuqtalar ?? []).map((n) => Number(n[0])))).filter(Number.isFinite);
  if (!ustun && sonli.length && !g.chiziqlar.some((c) => c.ifoda)) { xa = Math.min(...sonli); xb = Math.max(...sonli); if (xa === xb) xb = xa + 1; }
  const qator = g.chiziqlar.map((c) => {
    if (c.ifoda) { const f = ifoda(c.ifoda); return Array.from({ length: 401 }, (_, i) => { const x = xa + ((xb - xa) * i) / 400; return [x, f(x)] as [number, number]; }); }
    return (c.nuqtalar ?? []).map((n) => [ustun ? toifa.indexOf(String(n[0])) : Number(n[0]), Number(n[1])] as [number, number]);
  });
  const ylar = qator.flat().map((n) => n[1]).filter(Number.isFinite).sort((a, b) => a - b);
  // Uzilish nuqtalari (masalan 1/x) o'qni cho'zib yubormasligi uchun chekkalar kesiladi.
  const kes = ylar.length > 100 ? Math.floor(ylar.length * 0.01) : 0;
  let ya = ylar[kes] ?? 0, yb = ylar[ylar.length - 1 - kes] ?? 1;
  if (kes && ylar.at(-1)! - ylar[0] < 4 * (yb - ya)) { ya = ylar[0]; yb = ylar.at(-1)!; }
  if (ustun) { ya = Math.min(0, ya); yb = Math.max(0, yb); }
  if (ya === yb) { ya -= 1; yb += 1; }
  const zaxira = (yb - ya) * 0.06;
  if (!(ustun && ya === 0)) ya -= zaxira;
  yb += zaxira;
  const X = (x: number) => L + ((x - xa) / (xb - xa)) * (W - L - R);
  const Y = (y: number) => H - B - ((y - ya) / (yb - ya)) * (H - T - B);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Times New Roman, serif" font-size="20"><rect width="${W}" height="${H}" fill="#fff"/><clipPath id="k"><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/></clipPath>`;
  for (const y of qadamlar(ya, yb)) s += `<line x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}" stroke="#ddd"/><text x="${L - 9}" y="${Y(y) + 6}" text-anchor="end">${son(y)}</text>`;
  if (ustun) {
    const en = (W - L - R) / toifa.length, u = (en * 0.7) / qator.length;
    toifa.forEach((n, i) => { s += `<text x="${L + en * (i + 0.5)}" y="${H - B + 26}" text-anchor="middle">${esc(n)}</text>`; });
    qator.forEach((q, k) => q.forEach(([i, y]) => { s += `<rect x="${L + en * (i + 0.15) + u * k}" y="${Math.min(Y(y), Y(0))}" width="${u - 2}" height="${Math.abs(Y(y) - Y(0))}" fill="${RANG[k % 5]}"/>`; }));
  } else {
    for (const x of qadamlar(xa, xb, 8)) s += `<line y1="${T}" y2="${H - B}" x1="${X(x)}" x2="${X(x)}" stroke="#eee"/><text x="${X(x)}" y="${H - B + 26}" text-anchor="middle">${son(x)}</text>`;
    s += `<g clip-path="url(#k)">`;
    qator.forEach((q, k) => {
      let d = "", qalam = false, oldY = 0;
      for (const [x, y] of q) {
        if (!Number.isFinite(y) || (qalam && Math.abs(y - oldY) > (yb - ya) * 2)) { qalam = false; if (!Number.isFinite(y)) continue; }
        d += `${qalam ? "L" : "M"}${X(x).toFixed(1)} ${Y(Math.max(ya - 9 * (yb - ya), Math.min(yb + 9 * (yb - ya), y))).toFixed(1)}`; qalam = true; oldY = y;
      }
      s += `<path d="${d}" fill="none" stroke="${RANG[k % 5]}" stroke-width="3" stroke-dasharray="${CHIZIQ[k % 5]}"/>`;
      if (!g.chiziqlar[k].ifoda && q.length < 40) for (const [x, y] of q) s += `<circle cx="${X(x)}" cy="${Y(y)}" r="5" fill="${RANG[k % 5]}"/>`;
    });
    s += "</g>";
  }
  if (ya < 0 && yb > 0) s += `<line x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}" stroke="#333"/>`;
  s += `<rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="none" stroke="#333"/>`;
  g.chiziqlar.forEach((c, k) => {
    const x = L + (k % 2) * 400, y = 26 + 26 * Math.floor(k / 2);
    s += `<line x1="${x}" x2="${x + 42}" y1="${y - 6}" y2="${y - 6}" stroke="${RANG[k % 5]}" stroke-width="${ustun ? 12 : 3}" stroke-dasharray="${ustun ? "" : CHIZIQ[k % 5]}"/><text x="${x + 52}" y="${y}">${esc(c.nomi ?? "")}</text>`;
  });
  s += `<text x="${(L + W - R) / 2}" y="${H - 12}" text-anchor="middle" font-style="italic">${esc(g.x)}</text><text transform="translate(22 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle" font-style="italic">${esc(g.y)}</text></svg>`;
  return s;
}
