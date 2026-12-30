// Ish turlari: kurs ishi va bitiruv malakaviy ishi (BMI). Ikkalasining chegaralari, nomi va manzili shu yerda ajratiladi.
export type IshTuri = "kurs" | "bmi";

export interface TurQoida {
  /** AI so'rovlarida va ekranda ishlatiladigan nom */
  nomi: string;
  /** Ishlar ro'yxati sahifasi */
  yol: string;
  minBet: number; maxBet: number; bet: number; minManba: number;
  /** Boblardan tashqari qismlarga ketadigan betlar */
  doimiy: { titulMundarija: number; kirish: number; xulosa: number; adabiyot: number };
  /** Har bir bob oxiridagi xulosa hajmi (0: bunday bo'lim yo'q) */
  bobXulosa: number;
  /** Bitta ilova hajmi */
  ilova: number;
  /** Kataloglarga yuboriladigan so'rovlar soni */
  kitob: number; maqola: number;
}

export const TUR: Record<IshTuri, TurQoida> = {
  kurs: { nomi: "kurs ishi", yol: "/", minBet: 35, maxBet: 50, bet: 40, minManba: 20, doimiy: { titulMundarija: 2, kirish: 2.5, xulosa: 1.5, adabiyot: 2 }, bobXulosa: 0, ilova: 3, kitob: 14, maqola: 8 },
  bmi: { nomi: "bitiruv malakaviy ishi", yol: "/bmi", minBet: 60, maxBet: 80, bet: 70, minManba: 30, doimiy: { titulMundarija: 2, kirish: 3, xulosa: 2, adabiyot: 3 }, bobXulosa: 0.7, ilova: 2, kitob: 20, maqola: 10 },
};

/** Eski yozuvlarda tur yo'q: ular kurs ishi. */
export const ishTuri = (i: { malumot?: { tur?: IshTuri } }): IshTuri => i.malumot?.tur ?? "kurs";
export const ishYoli = (i: { id: string; malumot: { tur?: IshTuri } }) => `/${ishTuri(i) === "bmi" ? "bmi" : "ish"}/${i.id}`;
