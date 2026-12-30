import { useState } from "react";
import { Bosh } from "./Bosh";
import { Yangi } from "./Yangi";
import { IshOyna } from "./IshOyna";
import { Korish } from "./Korish";
import { SozlamaOyna } from "./SozlamaOyna";
import { Namuna, Namunalar } from "./Namunalar";
import { useOmbor, useYol } from "./umumiy";

function Rejim() {
  const [r, sr] = useState(() => document.documentElement.dataset.rejim ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  return (
    <button onClick={() => {
      const y = r === "dark" ? "light" : "dark";
      document.documentElement.dataset.rejim = y;
      localStorage.setItem("rejim", y);
      sr(y);
    }}>{r === "dark" ? "Yorug' rejim" : "Qorong'i rejim"}</button>
  );
}

export function Ilova() {
  const yol = useYol();
  const { tayyor, ishlar } = useOmbor();
  const [, ishId, korish] = yol.match(/^\/ish\/([^/]+)(\/korish)?$/) ?? [];
  const ish = ishlar.find((i) => i.id === ishId);
  const namuna = yol.match(/^\/namuna\/([\w-]+)$/)?.[1];
  const menyu = [["/", "Ishlarim"], ["/yangi", "Yangi ish"], ["/namunalar", "Namunalar"], ["/sozlama", "Sozlamalar"]];
  return (
    <div className="sahifa">
      <header className="tepa">
        <div className="qator oraliq">
          <a className="logo" href="#/">Kurs ishi generatori</a>
          <a className="muallif" href="https://github.com/hexjasur/kurs-ishi-generator" target="_blank" rel="noreferrer">hexjasur</a>
        </div>
        <nav>
          {menyu.map(([y, n]) => <a key={y} href={"#" + y} aria-current={yol === y ? "page" : undefined}>{n}</a>)}
          <Rejim />
        </nav>
      </header>
      {!tayyor ? <main><p>Yuklanmoqda…</p></main>
        : yol === "/yangi" ? <Yangi />
        : yol === "/sozlama" ? <SozlamaOyna />
        : yol === "/namunalar" ? <Namunalar />
        : namuna ? <Namuna key={namuna} nom={namuna} />
        : ish ? (korish ? <Korish key={ish.id} ish={ish} /> : <IshOyna key={ish.id} ish={ish} />)
        : <Bosh />}
      <footer className="ostki">Reklamasiz. Ro'yxatdan o'tish shart emas. Ishlaringiz faqat shu brauzerda saqlanadi.</footer>
    </div>
  );
}
