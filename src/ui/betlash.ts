// Bloklarni varaqlarga joylaydi: sig'may qolgan abzats, ro'yxat, jadval va kod keyingi varaqqa o'tadi.
const BUTUN = ".formula, .katex, .rasm, .joy, .imzo-qator, .yozuv, .toc, svg, img, tr, h2, h3, h4";
const SARLAVHA = "h2, h3, h4, .yozuv.jadval, .yozuv.listing";

export function betlarga(bloklar: globalThis.Element[], varaq: () => HTMLElement, joy: HTMLElement): HTMLElement[] {
  // O'lchash uchun varaqlar ko'rinmas holda, asl kattalikda chiziladi.
  const olchov = document.createElement("div");
  olchov.className = "olchov";
  joy.parentElement!.append(olchov);
  const betlar: HTMLElement[] = [];
  let matn!: HTMLElement;
  const yangiBet = () => {
    const bet = varaq();
    olchov.append(bet);
    betlar.push(bet);
    matn = bet.firstElementChild as HTMLElement;
  };
  const sigdi = () => matn.scrollHeight <= matn.clientHeight + 1;

  /** Tugunni ota ichiga qo'yadi. Sig'magan qismini qaytaradi, hammasi sig'sa null. */
  function qoy(t: Node, ota: Node): Node | null {
    ota.appendChild(t);
    if (sigdi()) return null;
    ota.removeChild(t);
    if (t instanceof Text) {
      const soz = t.data.split(/(?<=\s)/);
      const bolak = document.createTextNode("");
      ota.appendChild(bolak);
      let a = 0, b = soz.length - 1;
      while (a < b) {
        const o = Math.ceil((a + b) / 2);
        bolak.data = soz.slice(0, o).join("");
        if (sigdi()) a = o; else b = o - 1;
      }
      if (!a) { ota.removeChild(bolak); return t; }
      bolak.data = soz.slice(0, a).join("");
      return document.createTextNode(soz.slice(a).join(""));
    }
    if (!(t instanceof HTMLElement) || t.matches(BUTUN)) return t;
    const qobiq = t.cloneNode(false) as HTMLElement;
    ota.appendChild(qobiq);
    const bolalar = [...t.childNodes];
    for (let i = 0; i < bolalar.length; i++) {
      const qoldiq = qoy(bolalar[i], qobiq);
      if (!qoldiq) continue;
      if (!qobiq.textContent && !qobiq.querySelector("img, svg")) { ota.removeChild(qobiq); t.replaceChildren(...bolalar); return t; }
      const davom = t.cloneNode(false) as HTMLElement;
      davom.append(qoldiq, ...bolalar.slice(i + 1));
      const boshlangan = qoldiq !== bolalar[i]; // element o'rtasidan bo'lindi
      if (t.matches("p, li") || boshlangan) qobiq.classList.add("uzildi");
      if (t.matches("p, li")) davom.classList.add("davomi");
      if (t instanceof HTMLOListElement) (davom as HTMLOListElement).start = t.start + qobiq.children.length - (boshlangan ? 1 : 0);
      return davom;
    }
    return null;
  }

  yangiBet();
  for (const blok of bloklar) {
    let qoldiq: Node | null = blok.cloneNode(true);
    if (blok.matches("h2.h1, h3.ilova") && matn.childNodes.length) yangiBet();
    while (qoldiq) {
      qoldiq = qoy(qoldiq, matn);
      if (!qoldiq) break;
      if (!matn.childNodes.length) { matn.appendChild(qoldiq); break; } // bo'sh varaqqa ham sig'masa
      // Sarlavha varaq oxirida yolg'iz qolmasin.
      const eski = matn, olib: globalThis.Element[] = [];
      while (eski.lastElementChild?.matches(SARLAVHA) && eski.children.length > 1) { olib.unshift(eski.lastElementChild); eski.lastElementChild.remove(); }
      yangiBet();
      matn.append(...olib);
    }
  }
  olchov.remove();
  return betlar;
}
