// Titul varag'i qatorlari. Word fayl ham, ko'rish sahifasi ham shu ro'yxatdan chiziladi.
import { tutuq } from "./tahlil";
import type { Malumot } from "./turlar";

export interface TitulQator { v: string; q?: boolean; olcham?: number; oldin?: number; keyin?: number; imzo?: boolean; oxirgi?: boolean }

export function titulQatorlari(m: Malumot): TitulQator[] {
  const til = m.til ?? "uz";
  const t = (s: string) => tutuq(s, til);
  const x: TitulQator[] = [];
  const q = (v: string, s: Omit<TitulQator, "v"> = {}) => x.push({ v, ...s });
  const kesim = (s: string, re: RegExp) => t(s).replace(re, "");
  const fak = kesim(m.fakultet, /\s*(fakulteti|факультет|faculty)$/i), kaf = kesim(m.kafedra, /\s*(kafedrasi|кафедра|department)$/i);
  const yon = kesim(m.yonalish, /\s*yo[‘']?nalishi$/i), guruh = m.guruh.replace(/[\s-]*(guruh|группа|group).*$/i, "");
  const talaba = t(m.talaba), imzo = { imzo: true };

  q({ uz: "O‘ZBEKISTON RESPUBLIKASI OLIY TA’LIM, FAN VA INNOVATSIYALAR VAZIRLIGI", ru: "МИНИСТЕРСТВО ВЫСШЕГО ОБРАЗОВАНИЯ, НАУКИ И ИННОВАЦИЙ РЕСПУБЛИКИ УЗБЕКИСТАН", en: "MINISTRY OF HIGHER EDUCATION, SCIENCE AND INNOVATION OF THE REPUBLIC OF UZBEKISTAN" }[til], { q: true, oldin: 6 });
  if (m.universitet) q(t(m.universitet).toUpperCase(), { q: true });
  if (fak) q({ uz: `${fak.toUpperCase()} FAKULTETI`, ru: `ФАКУЛЬТЕТ: ${fak.toUpperCase()}`, en: `FACULTY OF ${fak.toUpperCase()}` }[til], { q: true });
  if (kaf) q({ uz: `${kaf.toUpperCase()} KAFEDRASI`, ru: `КАФЕДРА: ${kaf.toUpperCase()}`, en: `DEPARTMENT OF ${kaf.toUpperCase()}` }[til], { q: true });
  if (yon) q({ uz: `${yon} yo‘nalishi`, ru: `Направление: ${yon}`, en: `Programme: ${yon}` }[til]);
  if (guruh) q({ uz: `${guruh}-guruh talabasi`, ru: `Студент группы ${guruh}`, en: `Student of group ${guruh}` }[til]);
  if (talaba) q(talaba.toUpperCase(), { q: true });
  q({ uz: `ning “${t(m.fan)}” fanidan tayyorlagan`, ru: `по дисциплине «${t(m.fan)}»`, en: `for the course “${t(m.fan)}”` }[til], { keyin: 16 });
  q({ uz: "KURS ISHI", ru: "КУРСОВАЯ РАБОТА", en: "COURSE PAPER" }[til], { q: true, olcham: 36, keyin: 14 });
  q({ uz: `Mavzu: “${t(m.mavzu)}”`, ru: `Тема: «${t(m.mavzu)}»`, en: `Topic: “${t(m.mavzu)}”` }[til], { q: true, olcham: 16, keyin: 34 });
  q(`${{ uz: "Bajardi", ru: "Выполнил(а)", en: "Prepared by" }[til]}: __________ ${talaba}`, imzo);
  q(`${{ uz: "Qabul qildi", ru: "Принял(а)", en: "Checked by" }[til]}: __________ ${t(m.oqituvchi)}`, imzo);
  q(`${t(m.shahar)} – ${m.yil}`, { q: true, oxirgi: true });
  return x;
}
