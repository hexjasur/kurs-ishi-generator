// Kurs ishini Word'dagidek alohida, raqamlangan varaqlarga bo'lib ko'rsatadi.
import { useLayoutEffect, useRef } from "react";
import { HOSHIYA, QOGOZ, type Element } from "../lib/hujjat";
import type { Ish } from "../lib/turlar";
import { TIL } from "../lib/til";
import { titulQatorlari } from "../lib/titul";
import { Korinish } from "./Korinish";
import { betlarga } from "./betlash";

export function Sahifalar({ elementlar, ish }: { elementlar: Element[]; ish: Ish }) {
  const manba = useRef<HTMLDivElement>(null);
  const chiqish = useRef<HTMLDivElement>(null);
  const m = ish.malumot, f = m.format;
  const [w, h] = QOGOZ[f.qogoz], [chap, ong, yuqori, past] = HOSHIYA[f.hoshiya];

  useLayoutEffect(() => {
    const joy = chiqish.current!;
    const olcha = () => joy.style.setProperty("--masshtab", String(Math.min(1, joy.clientWidth / ((w * 4) / 3 + 2))));
    const kuzat = new ResizeObserver(olcha);
    kuzat.observe(joy);
    let bekor = false;
    const rasmlar = [...manba.current!.querySelectorAll("img")].map((i) => i.decode().catch(() => {}));
    void Promise.all([document.fonts.ready, ...rasmlar]).then(() => {
      if (bekor) return;
      const varaq = () => {
        const bet = document.createElement("section");
        bet.className = "bet varaq";
        bet.style.cssText = `width:${w}pt;height:${h}pt;padding:${yuqori}pt ${ong}pt ${past}pt ${chap}pt;font-family:"${f.shrift}",serif;font-size:${f.olcham}pt;line-height:${1.15 * f.interval}`;
        const matn = document.createElement("div");
        matn.className = "matn";
        matn.style.height = `${h - yuqori - past}pt`;
        bet.append(matn);
        return bet;
      };
      const titul: HTMLElement[] = [];
      if (f.titul) {
        const bet = varaq();
        bet.classList.add("titul");
        for (const q of titulQatorlari(m)) {
          const p = document.createElement("div");
          p.textContent = q.v;
          if (q.olcham) p.style.fontSize = `${q.olcham}pt`;
          if (q.imzo) p.className = "imzo";
          if (q.keyin && q.keyin > 6) p.style.marginBottom = `${q.keyin}pt`;
          if (q.oxirgi) p.className = "oxirgi";
          bet.firstElementChild!.append(p);
        }
        titul.push(bet);
      }
      const asosiy = betlarga([...manba.current!.querySelector("article")!.children], varaq, joy);
      // Mundarija: avval necha varaq egallashi aniqlanadi, keyin bet raqamlari yoziladi.
      const sarlavhalar = asosiy.flatMap((bet, i) => [...bet.querySelectorAll("h2.h1, h3.h2")].map((s) => ({ s, i })));
      const qatorlar = sarlavhalar.map(({ s }) => {
        const q = document.createElement("div");
        q.className = "toc " + (s.classList.contains("h1") ? "bosh" : "ichki");
        q.innerHTML = "<div><span></span></div><b>00</b>";
        q.querySelector("span")!.textContent = s.textContent;
        return q;
      });
      const nom = document.createElement("h2");
      nom.className = "h1";
      nom.textContent = TIL[m.til ?? "uz"].mundarija.toUpperCase();
      const mundarija = betlarga([nom, ...qatorlar], varaq, joy);
      const oldin = titul.length + mundarija.length;
      mundarija.flatMap((b) => [...b.querySelectorAll(".toc b")]).forEach((b, k) => { b.textContent = String(oldin + sarlavhalar[k].i + 1); });
      const hammasi = [...titul, ...mundarija, ...asosiy];
      hammasi.forEach((bet, i) => {
        if (f.titul && i === 0) return; // titulga raqam qo'yilmaydi
        const r = document.createElement("div");
        r.className = "raqam";
        r.textContent = String(i + 1);
        bet.append(r);
      });
      joy.replaceChildren(...hammasi);
      olcha();
    });
    return () => { bekor = true; kuzat.disconnect(); };
  }, [elementlar, m]);

  return (
    <>
      <style>{`@media print { @page { size: ${f.qogoz}; margin: 0; } }`}</style>
      <div ref={manba} hidden><Korinish elementlar={elementlar} /></div>
      <div ref={chiqish} className="betlar" />
    </>
  );
}
