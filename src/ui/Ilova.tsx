import { Bosh } from "./Bosh";
import { Yangi } from "./Yangi";
import { IshOyna } from "./IshOyna";
import { SozlamaOyna } from "./SozlamaOyna";
import { useOmbor, useYol } from "./umumiy";

export function Ilova() {
  const yol = useYol();
  const { tayyor, ishlar } = useOmbor();
  const ishId = yol.match(/^\/ish\/(.+)$/)?.[1];
  const ish = ishlar.find((i) => i.id === ishId);
  const menyu = [["/", "Ishlarim"], ["/yangi", "Yangi ish"], ["/sozlama", "Sozlamalar"]];
  return (
    <>
      <header className="tepa">
        <a className="logo" href="#/">Kurs ishi generatori</a>
        <nav>{menyu.map(([y, n]) => <a key={y} href={"#" + y} aria-current={yol === y ? "page" : undefined}>{n}</a>)}</nav>
      </header>
      {!tayyor ? <main className="tor"><p>Yuklanmoqda…</p></main>
        : yol === "/yangi" ? <Yangi />
        : yol === "/sozlama" ? <SozlamaOyna />
        : ish ? <IshOyna key={ish.id} ish={ish} />
        : <Bosh />}
    </>
  );
}
