import { useState } from "react";
import { Bosh } from "./Bosh";
import { Yangi } from "./Yangi";
import { YangiBmi } from "./YangiBmi";
import { IshOyna } from "./IshOyna";
import { Korish } from "./Korish";
import { SozlamaOyna } from "./SozlamaOyna";
import { Namuna, Namunalar } from "./Namunalar";
import { ishTuri } from "../lib/turi";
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
  const [, ishId, korish] = yol.match(/^\/(?:ish|bmi)\/([^/]+)(\/korish)?$/) ?? [];
  const ish = ishlar.find((i) => i.id === ishId);
  const namuna = yol.match(/^\/namuna\/([\w-]+)$/)?.[1];
  const bmi = ish ? ishTuri(ish) === "bmi" : /^\/bmi(\/|$)/.test(yol);
  // Ochiq ish qaysi bo'limga tegishli bo'lsa, menyuda o'sha belgilanadi.
  const joriy = bmi ? "/bmi" : ish ? "/" : yol;
  const menyu = [["/", "Kurs ishlari"], ["/yangi", "Yangi kurs ishi"], ["/bmi", "BMI"], ["/namunalar", "Namunalar"], ["/sozlama", "Sozlamalar"]];
  return (
    <div className="sahifa">
      <header className="tepa">
        <div className="qator oraliq">
          <a className="logo" href="#/">Kurs ishi generatori</a>
          <a className="muallif" href="https://github.com/hexjasur/kurs-ishi-generator" target="_blank" rel="noreferrer">hexjasur</a>
        </div>
        <nav>
          {menyu.map(([y, n]) => <a key={y} href={"#" + y} aria-current={joriy === y ? "page" : undefined}>{n}</a>)}
          <Rejim />
        </nav>
      </header>
      {!tayyor ? <main><p>Yuklanmoqda…</p></main>
        : yol === "/yangi" ? <Yangi />
        : yol === "/bmi/yangi" ? <YangiBmi />
        : yol === "/sozlama" ? <SozlamaOyna />
        : yol === "/namunalar" ? <Namunalar />
        : namuna ? <Namuna key={namuna} nom={namuna} />
        : ish ? (korish ? <Korish key={ish.id} ish={ish} /> : <IshOyna key={ish.id} ish={ish} />)
        : <Bosh key={bmi ? "bmi" : "kurs"} tur={bmi ? "bmi" : "kurs"} />}
      <footer className="ostki">Reklamasiz. Ro'yxatdan o'tish shart emas. Ishlaringiz faqat shu brauzerda saqlanadi.</footer>
    </div>
  );
}
