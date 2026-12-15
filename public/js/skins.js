// Skins (Spielerfiguren) und Waffen-Tarnungen – gemeinsam für Server-Validierung und Client
export const SKINS = {
  wald: { name: "Woodland", desc: "Klassisches Waldtarnmuster" },
  wueste: { name: "Wüste", desc: "Sandfarbenes Tarnmuster" },
  urban: { name: "Urban", desc: "Graues Digitaltarn für die Stadt" },
  schnee: { name: "Arktis", desc: "Weiß-graues Wintertarn" },
  spezial: { name: "Spezialeinheit", desc: "Schwarze Taktik-Ausrüstung mit Sturmhaube" },
  multicam: { name: "Multicam", desc: "Modernes Mehrfarben-Tarnmuster" },
};
export const CAMOS = {
  standard: { name: "Standard", desc: "Mattschwarz" },
  wueste: { name: "Wüstentarn", desc: "Sandbraun mit Flecken" },
  wald: { name: "Waldtarn", desc: "Grün-braun gefleckt" },
  urban: { name: "Urban-Digital", desc: "Graue Pixel-Tarnung" },
  damast: { name: "Damast", desc: "Polierter Damaszener Stahl" },
};
export const SKIN_IDS = Object.keys(SKINS);
export const CAMO_IDS = Object.keys(CAMOS);
export function cleanSkin(s, bot) {
  if (SKIN_IDS.includes(s)) return s;
  return bot ? SKIN_IDS[(Math.random() * SKIN_IDS.length) | 0] : "wald";
}
export function cleanCamo(c, bot) {
  if (CAMO_IDS.includes(c)) return c;
  return bot ? CAMO_IDS[(Math.random() * 4) | 0] : "standard";
}
