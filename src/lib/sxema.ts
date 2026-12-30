// Blok-sxema, arxitektura va baza sxemalari. AI faqat tugun va bog'larni beradi, joylashuvni shu yerdagi kod hisoblaydi:
// qatlamlarga ajratish → tartiblash → koordinata → to'g'ri burchakli chiziqlar.
export type Shakl = "boshi" | "amal" | "shart" | "malumot" | "baza" | "jadval";
export interface Tugun { id: string; matn: string; shakl: Shakl; maydonlar: string[] }
export interface Bog { dan: string; ga: string; yozuv: string }
export interface Sxema { nom: string; yonalish: "past" | "ong"; tugunlar: Tugun[]; boglar: Bog[] }

const SHAKL: Shakl[] = ["boshi", "amal", "shart", "malumot", "baza", "jadval"];

export function sxemaOqi(json: string): Sxema | null {
  try {
    const s = JSON.parse(json);
    const bor = new Set<string>();
    const tugunlar: Tugun[] = (Array.isArray(s.tugunlar) ? s.tugunlar : []).flatMap((t: any) => {
      const id = String(t?.id ?? ""), matn = String(t?.matn ?? t?.nomi ?? "").trim();
      if (!id || !matn || bor.has(id)) return [];
      bor.add(id);
      const maydonlar = (Array.isArray(t.maydonlar) ? t.maydonlar : []).map(String).slice(0, 14);
      return [{ id, matn, shakl: maydonlar.length ? "jadval" : SHAKL.includes(t.shakl) && t.shakl !== "jadval" ? t.shakl : "amal", maydonlar }];
    });
    const boglar: Bog[] = (Array.isArray(s.boglar) ? s.boglar : []).map((b: any) => (Array.isArray(b) ? { dan: String(b[0]), ga: String(b[1]), yozuv: String(b[2] ?? "") } : { dan: String(b?.dan), ga: String(b?.ga), yozuv: String(b?.yozuv ?? "") }))
      .filter((b: Bog) => bor.has(b.dan) && bor.has(b.ga) && b.dan !== b.ga);
    // Baza jadvali yolg'iz yoki bog'siz ham ma'noli, oddiy sxemada esa kamida ikki tugun va bog' kerak.
    const jadvallar = tugunlar.length > 0 && tugunlar.every((t) => t.shakl === "jadval");
    if (tugunlar.length > 30 || (!jadvallar && (tugunlar.length < 2 || !boglar.length))) return null;
    return { nom: String(s.nom ?? "Sxema"), yonalish: s.yonalish === "ong" ? "ong" : "past", tugunlar, boglar };
  } catch { return null; }
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const F = 20, QATOR = 25;
/** Times New Roman'da matn enining taxmini (px) */
const eni = (s: string, f = F) => [...s].reduce((a, c) => a + (/[MWmw@ШЩЖЮшщжю]/.test(c) ? 0.82 : /\p{Lu}/u.test(c) ? 0.7 : /[iljtfr.,:;'’‘ ()|]/.test(c) ? 0.31 : 0.5), 0) * f;
function ora(s: string, max: number): string[] {
  const v: string[] = [];
  for (const w of s.split(/\s+/)) { const o = v.at(-1); if (o !== undefined && eni(`${o} ${w}`) <= max) v[v.length - 1] = `${o} ${w}`; else v.push(w); }
  return v;
}

interface Joy { t?: Tugun; w: number; h: number; qator: string[]; qat: number; c: number; m: number; kir: Joy[]; chiq: Joy[] }
type Nuqta = [number, number];
interface Kesma { a: number; b: number; manba: Joy; nishon: Joy; iz: number }

function olcham(t: Tugun): Pick<Joy, "w" | "h" | "qator"> {
  if (t.shakl === "jadval") {
    const w = Math.max(eni(t.matn) * 1.1, ...t.maydonlar.map((m) => eni(m, 18))) + 32;
    return { w: Math.max(150, w), h: 36 + t.maydonlar.length * 24 + 10, qator: [t.matn] };
  }
  const qator = ora(t.matn, t.shakl === "shart" ? 150 : 210);
  const tw = Math.max(...qator.map((q) => eni(q))), th = qator.length * QATOR;
  if (t.shakl === "shart") { const w = Math.max(150, tw * 1.55 + 40); return { w, h: Math.max(84, th / (1 - tw / w) + 14), qator }; }
  return { w: Math.max(120, tw + (t.shakl === "malumot" ? 66 : 36)), h: th + (t.shakl === "baza" ? 46 : 26), qator };
}

/** Sxemani berilgan yo'nalishda joylashtirib chizadi. c: qatlam bo'ylab, m: qatlamlar yo'nalishida. */
function chiz(s: Sxema, yon: boolean): { ich: string; w: number; h: number } {
  const joylar = new Map(s.tugunlar.map((t) => [t.id, { t, ...olcham(t), qat: 0, c: 0, m: 0, kir: [], chiq: [] } as Joy]));
  const sc = (j: Joy) => (j.t ? (yon ? j.h : j.w) : 14), sm = (j: Joy) => (j.t ? (yon ? j.w : j.h) : 0);

  // 1. Orqaga qaytuvchi bog'lar (sikl) ajratiladi, qolganidan eng uzun yo'l bo'yicha qatlam chiqadi.
  const chiqish = new Map<Joy, { b: Bog; ga: Joy }[]>([...joylar.values()].map((j) => [j, []]));
  for (const b of s.boglar) chiqish.get(joylar.get(b.dan)!)!.push({ b, ga: joylar.get(b.ga)! });
  const holat = new Map<Joy, 1 | 2>(), tartib: Joy[] = [], orqa: { b: Bog; u: Joy; v: Joy }[] = [], old: { b: Bog; u: Joy; v: Joy }[] = [];
  const kez = (u: Joy) => {
    holat.set(u, 1);
    for (const { b, ga } of chiqish.get(u)!) {
      if (holat.get(ga) === 1) { orqa.push({ b, u, v: ga }); continue; }
      old.push({ b, u, v: ga });
      if (!holat.has(ga)) kez(ga);
    }
    holat.set(u, 2); tartib.unshift(u);
  };
  const kirishli = new Set(s.boglar.map((b) => b.ga));
  for (const j of [...[...joylar.values()].filter((j) => !kirishli.has(j.t!.id)), ...joylar.values()]) if (!holat.has(j)) kez(j);
  for (const u of tartib) for (const o of old) if (o.u === u) o.v.qat = Math.max(o.v.qat, u.qat + 1);

  // 2. Uzun bog'lar oraliq (ko'rinmas) nuqtalar orqali o'tadi, shunda chiziq boshqa tugun ustidan kesmaydi.
  const qatlam: Joy[][] = Array.from({ length: Math.max(...[...joylar.values()].map((j) => j.qat)) + 1 }, () => []);
  for (const t of s.tugunlar) { const j = joylar.get(t.id)!; qatlam[j.qat].push(j); }
  const zanjir = old.map(({ b, u, v }) => {
    const y = [u];
    for (let q = u.qat + 1; q < v.qat; q++) { const d: Joy = { w: 0, h: 0, qator: [], qat: q, c: 0, m: 0, kir: [], chiq: [] }; qatlam[q].push(d); y.push(d); }
    y.push(v);
    for (let i = 1; i < y.length; i++) { y[i - 1].chiq.push(y[i]); y[i].kir.push(y[i - 1]); }
    return { b, y };
  });

  // 3. Kesishishni kamaytirish uchun qatlam ichida qo'shnilarning o'rtacha o'rniga qarab tartiblanadi.
  const orni = new Map<Joy, number>();
  const raqamla = () => qatlam.forEach((q) => q.forEach((j, i) => orni.set(j, i)));
  const orta = (v: number[], z: number) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : z);
  raqamla();
  for (let n = 0; n < 8; n++) {
    const pastga = n % 2 === 0;
    for (const q of pastga ? qatlam.slice(1) : [...qatlam].reverse().slice(1)) {
      const k = new Map(q.map((j) => [j, orta((pastga ? j.kir : j.chiq).map((x) => orni.get(x)!), orni.get(j)!)]));
      q.sort((a, b) => k.get(a)! - k.get(b)!);
      q.forEach((j, i) => orni.set(j, i));
    }
  }

  // 4. Koordinatalar: har tugun qo'shnilari o'rtasiga intiladi, lekin oradagi masofa saqlanadi.
  const oraliq = (a: Joy, b: Joy) => (sc(a) + sc(b)) / 2 + (a.t && b.t ? 44 : 26);
  for (const q of qatlam) q.forEach((j, i) => { j.c = i ? q[i - 1].c + oraliq(q[i - 1], j) : 0; });
  for (const q of qatlam) { const o = (q[0].c + q.at(-1)!.c) / 2; for (const j of q) j.c -= o; }
  for (let n = 0; n < 40; n++) for (const q of n % 2 ? [...qatlam].reverse() : qatlam) {
    const d = q.map((j) => orta([...j.kir, ...j.chiq].map((x) => x.c), j.c));
    const l: number[] = [], r: number[] = [];
    q.forEach((j, i) => { l[i] = i ? Math.max(d[i], l[i - 1] + oraliq(q[i - 1], j)) : d[i]; });
    for (let i = q.length - 1; i >= 0; i--) r[i] = i < q.length - 1 ? Math.min(d[i], r[i + 1] - oraliq(q[i], q[i + 1])) : d[i];
    q.forEach((j, i) => { j.c = (l[i] + r[i]) / 2; });
  }
  // Deyarli bir chiziqda turganlar aniq to'g'rilanadi, aks holda bog'larda mayda siniqlar qoladi.

  for (const q of qatlam) for (const j of [...q].sort((a, b) => Number(!!a.t) - Number(!!b.t))) {
    for (const p of [...j.kir].sort((a, b) => Math.abs(a.c - j.c) - Math.abs(b.c - j.c))) {
      const i = q.indexOf(j), d = p.c - j.c;

      if (Math.abs(d) > 45 || (i && p.c - q[i - 1].c < oraliq(q[i - 1], j)) || (i < q.length - 1 && q[i + 1].c - p.c < oraliq(j, q[i + 1]))) continue;
      j.c = p.c;
      break;
    }
  }

  // 5. Bog'larning chiqish joyi: shartning ikkinchi javobi yon burchakdan, sikl esa sxema chetidagi yo'lakdan o'tadi.
  const chek = (j: Joy, d: 1 | -1) => j.c + (d * sc(j)) / 2;
  const bosh = (j: Joy, d: 1 | -1) => !qatlam[j.qat].some((x) => x.t && x !== j && d * (x.c - j.c) > 0);
  const band = new Set<string>();
  const yonBand = (j: Joy, d: 1 | -1) => `${j.t!.id}:${d}`;
  const kesmalar: Kesma[][] = qatlam.map(() => []); // kesmalar[q]: q va q+1 qatlam orasidagi ko'ndalang bo'laklar
  const tepaKesma: Kesma[] = [];
  const qosh = (q: number, a: number, b: number, manba: Joy, nishon: Joy) => { const k = { a, b, manba, nishon, iz: 0 }; (q < 0 ? tepaKesma : kesmalar[q]).push(k); return k; };
  const yolak = { 1: 0, "-1": 0 };
  const orqaYol = orqa.map(({ b, u, v }) => {
    const ball = (d: 1 | -1) => Number(bosh(u, d) && !band.has(yonBand(u, d))) + Number(bosh(v, d) && !band.has(yonBand(v, d)));
    const d: 1 | -1 = ball(-1) > ball(1) ? -1 : 1;
    const uYon = bosh(u, d) && !band.has(yonBand(u, d)), vYon = bosh(v, d) && !band.has(yonBand(v, d));
    if (uYon) band.add(yonBand(u, d));
    if (vYon) band.add(yonBand(v, d));
    const n = yolak[d]++;
    return { b, u, v, d, n, ku: uYon ? null : qosh(u.qat, u.c + 14, d * 1e6, u, v), kv: vYon ? null : qosh(v.qat - 1, d * 1e6, v.c + 14, u, v) };
  });
  const oldYol = zanjir.map(({ b, y }) => {
    const [u, keyin] = y, d: 1 | -1 = keyin.c > u.c ? 1 : -1;
    const yonga = u.t!.shakl === "shart" && !band.has(yonBand(u, d)) && d * (keyin.c - chek(u, d)) > 6 &&
      !qatlam[u.qat].some((x) => x.t && x !== u && d * (x.c - u.c) > 0 && d * (chek(x, -d as 1 | -1) - 8 - keyin.c) < 0);
    if (yonga) band.add(yonBand(u, d));
    return { b, y, d, yonga, k: y.slice(1).map((v, i) => (i === 0 && yonga) || Math.abs(v.c - y[i].c) < 1 ? null : qosh(y[i].qat, y[i].c, v.c, y[i], v)) };
  });

  // 6. Bir oraliqdagi ko'ndalang bo'laklar ustma-ust tushmasligi uchun alohida izlarga ajratiladi.
  const izla = (v: Kesma[]) => {
    const qoyilgan: Kesma[] = [], yolda = new Set<Kesma>();
    const qoy = (k: Kesma) => {
      if (qoyilgan.includes(k) || yolda.has(k)) return;
      yolda.add(k);
      const oldin = v.filter((p) => p !== k && p.manba !== k.manba && Math.abs(p.a - k.b) < 12);
      oldin.forEach(qoy);
      let t = Math.max(0, ...oldin.filter((p) => qoyilgan.includes(p)).map((p) => p.iz + 1));
      const [a, b] = [Math.min(k.a, k.b), Math.max(k.a, k.b)];
      while (qoyilgan.some((p) => p.iz === t && p.manba !== k.manba && p.nishon !== k.nishon && Math.min(p.a, p.b) < b + 8 && Math.max(p.a, p.b) > a - 8)) t++;
      k.iz = t; qoyilgan.push(k);
    };
    [...v].sort((p, q) => Math.abs(p.a - p.b) - Math.abs(q.a - q.b)).forEach(qoy);
    return v.length ? Math.max(...v.map((k) => k.iz)) + 1 : 0;
  };
  const IZ = 16;
  const yozuvEn = (q: number) => Math.max(0, ...oldYol.filter((o) => o.b.yozuv && o.y[0].qat <= q && o.y.at(-1)!.qat > q).map((o) => (yon ? eni(o.b.yozuv, 18) + 20 : 24)));
  let m = izla(tepaKesma) * IZ;
  const izBosh: number[] = [], qBosh: number[] = [], qOxir: number[] = [];
  const tepaBosh = 0;
  if (m) m += 20;
  qatlam.forEach((q, i) => {
    const qalin = Math.max(...q.map(sm));
    qBosh[i] = m; qOxir[i] = m + qalin;
    for (const j of q) j.m = m + qalin / 2;
    const iz = izla(kesmalar[i]);
    izBosh[i] = m + qalin + 22 + (yozuvEn(i) ? yozuvEn(i) - (yon ? 10 : 6) : 0);
    m = izBosh[i] + Math.max(0, iz - 1) * IZ + 28;
  });
  const izM = (q: number, k: Kesma) => (q < 0 ? tepaBosh : izBosh[q]) + k.iz * IZ;
  const cmin = Math.min(...qatlam.flat().map((j) => chek(j, -1))), cmax = Math.max(...qatlam.flat().map((j) => chek(j, 1)));

  // 7. Chizish. nq() (c, m) juftlikni ekrandagi (x, y) ga o'tkazadi.
  const nq = ([c, k]: Nuqta): Nuqta => (yon ? [k, c] : [c, k]);
  const chegara = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
  const keng = (x: number, y: number) => { chegara.x1 = Math.min(chegara.x1, x); chegara.x2 = Math.max(chegara.x2, x); chegara.y1 = Math.min(chegara.y1, y); chegara.y2 = Math.max(chegara.y2, y); };
  const r1 = (n: number) => Number(n.toFixed(1));
  let chiziq = "", yozuv = "", shakl = "";
  const yol = (v: Nuqta[]) => {
    const n = v.map(nq).filter((p, i, a) => !i || Math.abs(p[0] - a[i - 1][0]) + Math.abs(p[1] - a[i - 1][1]) > 0.5);
    n.forEach(([x, y]) => keng(x, y));
    const [x, y] = n.at(-1)!, [px, py] = n.at(-2)!, u = Math.atan2(y - py, x - px);
    const uch = [[-13, -5.5], [-13, 5.5]].map(([a, b]) => `${r1(x + a * Math.cos(u) - b * Math.sin(u))},${r1(y + a * Math.sin(u) + b * Math.cos(u))}`);
    chiziq += `<polyline points="${n.map((p) => p.map(r1).join(",")).join(" ")}" fill="none" stroke="#333" stroke-width="1.8"/><polygon points="${r1(x)},${r1(y)} ${uch.join(" ")}" fill="#333"/>`;
  };
  const belgi = (v: string, x: number, y: number, joy: "start" | "end" | "middle" = "start") => {
    if (!v) return;
    const w = eni(v, 18), x0 = joy === "start" ? x : joy === "end" ? x - w : x - w / 2;
    keng(x0, y - 16); keng(x0 + w, y + 4);
    yozuv += `<rect x="${r1(x0 - 2)}" y="${r1(y - 15)}" width="${r1(w + 4)}" height="19" fill="#fff"/><text x="${r1(x)}" y="${r1(y)}" font-size="18" font-style="italic" text-anchor="${joy}">${esc(v)}</text>`;
  };
  const pastki = (j: Joy) => j.m + sm(j) / 2, tepa = (j: Joy) => j.m - sm(j) / 2;

  for (const { b, y, d, yonga, k } of oldYol) {
    const u = y[0], v = y.at(-1)!;
    const n: Nuqta[] = yonga ? [[chek(u, d), u.m], [y[1].c, u.m]] : [[u.c, pastki(u)]];
    k.forEach((ks, i) => { if (ks) { const im = izM(y[i].qat, ks); n.push([ks.a, im], [ks.b, im]); } });
    n.push([v.c, tepa(v)]);
    yol(n);
    if (!b.yozuv) continue;
    const koplab = oldYol.filter((o) => o.y[0] === u && !o.yonga).length > 1;
    if (yonga) { const [x, yy] = nq([chek(u, d), u.m]); if (yon) belgi(b.yozuv, x + 8, yy + (d > 0 ? 20 : -8)); else belgi(b.yozuv, x + d * 6, yy - 8, d > 0 ? "start" : "end"); }
    else if (koplab) { const [x, yy] = nq([v.c, tepa(v)]); if (yon) belgi(b.yozuv, x - 16, yy - 7, "end"); else belgi(b.yozuv, x + 9, yy - 12); }
    else { const [x, yy] = nq([u.c, pastki(u)]); if (yon) belgi(b.yozuv, x + 8, yy - 7); else belgi(b.yozuv, x + 9, yy + 19); }
  }
  for (const { b, u, v, d, n, ku, kv } of orqaYol) {
    const lc = (d > 0 ? cmax : cmin) + d * (30 + n * 18);
    const p: Nuqta[] = ku ? [[u.c + 14, pastki(u)], [u.c + 14, izM(u.qat, ku)], [lc, izM(u.qat, ku)]] : [[chek(u, d), u.m], [lc, u.m]];
    if (kv) p.push([lc, izM(v.qat - 1, kv)], [v.c + 14, izM(v.qat - 1, kv)], [v.c + 14, tepa(v)]); else p.push([lc, v.m], [chek(v, d), v.m]);
    yol(p);
    const [x, y] = nq(ku ? [u.c + 14, pastki(u)] : [chek(u, d), u.m]);
    if (yon) belgi(b.yozuv, x + 8, y + (ku ? -7 : d > 0 ? 20 : -8)); else belgi(b.yozuv, x + (ku ? 8 : d * 6), y + (ku ? 19 : -8), ku || d > 0 ? "start" : "end");
  }

  for (const j of joylar.values()) {
    const [x, y] = nq([j.c, j.m]), { w, h } = j, l = x - w / 2, t = y - h / 2, S = 'stroke="#333" stroke-width="1.8"';
    keng(l, t); keng(l + w, t + h);
    const q = (pts: number[][]) => `<polygon points="${pts.map((p) => p.map(r1).join(",")).join(" ")}"`;
    if (j.t!.shakl === "jadval") {
      shakl += `<rect x="${r1(l)}" y="${r1(t)}" width="${r1(w)}" height="${h}" fill="#fff" ${S}/><rect x="${r1(l)}" y="${r1(t)}" width="${r1(w)}" height="36" fill="#dfe9f5" ${S}/><text x="${r1(x)}" y="${r1(t + 25)}" text-anchor="middle" font-weight="700">${esc(j.t!.matn)}</text>` +
        j.t!.maydonlar.map((f, i) => `<text x="${r1(l + 12)}" y="${r1(t + 36 + 21 + i * 24)}" font-size="18">${esc(f)}</text>`).join("");
      continue;
    }
    const tana = {
      boshi: () => `<rect x="${r1(l)}" y="${r1(t)}" width="${r1(w)}" height="${h}" rx="${h / 2}" fill="#dfe9f5" ${S}/>`,
      amal: () => `<rect x="${r1(l)}" y="${r1(t)}" width="${r1(w)}" height="${h}" fill="#fff" ${S}/>`,
      shart: () => `${q([[x, t], [l + w, y], [x, t + h], [l, y]])} fill="#fdf3dc" ${S}/>`,
      malumot: () => `${q([[l + 18, t], [l + w, t], [l + w - 18, t + h], [l, t + h]])} fill="#e9f4ea" ${S}/>`,
      baza: () => `<path d="M${r1(l)} ${r1(t + 11)}a${r1(w / 2)} 11 0 0 1 ${r1(w)} 0v${r1(h - 22)}a${r1(w / 2)} 11 0 0 1 ${r1(-w)} 0z" fill="#efeaf7" ${S}/><path d="M${r1(l)} ${r1(t + 11)}a${r1(w / 2)} 11 0 0 0 ${r1(w)} 0" fill="none" ${S}/>`,
    }[j.t!.shakl]();
    const y0 = y - (j.qator.length * QATOR) / 2 + 18 + (j.t!.shakl === "baza" ? 9 : 0);
    shakl += tana + j.qator.map((v, i) => `<text x="${r1(x)}" y="${r1(y0 + i * QATOR)}" text-anchor="middle">${esc(v)}</text>`).join("");
  }
  const P = 14, w = chegara.x2 - chegara.x1 + 2 * P, h = chegara.y2 - chegara.y1 + 2 * P;
  return { ich: `<g transform="translate(${r1(P - chegara.x1)} ${r1(P - chegara.y1)})">${chiziq}${shakl}${yozuv}</g>`, w, h };
}

/** Tor sxema shu enda chiziladi: varaqda yozuvi taxminan 11-12 pt chiqadi. */
export const SXEMA_EN = 760;
export function sxemaSvg(s: Sxema): string {
  let c = chiz(s, s.yonalish === "ong");
  // Yotiq sxema A4 eniga sig'may maydalashib ketsa, tik chiziladi.
  if (s.yonalish === "ong" && c.w > 1150) { const t = chiz(s, false); if (t.w < c.w) c = t; }
  const W = Math.max(SXEMA_EN, Math.ceil(c.w)), H = Math.ceil(c.h);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Times New Roman, serif" font-size="${F}"><rect width="${W}" height="${H}" fill="#fff"/><g transform="translate(${Math.round((W - c.w) / 2)} 0)">${c.ich}</g></svg>`;
}
