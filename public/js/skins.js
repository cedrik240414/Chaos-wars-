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
  damast: { name: "Damast", desc: "Polierter Damaszener Stahl", metal: true },
};

// ---------- Weitere Skins und Tarnungen (je 50) ----------
function hsl(h, s, l) {
  h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return "#" + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, "0")).join("");
}
function palette(h, sat, l) {
  return { base: hsl(h, sat, l), spots: [hsl(h + 8, sat, l - 16), hsl(h - 25, sat * 0.8, l + 9), hsl(h, sat * 0.5, l - 27)] };
}
// [id, Name, Farbton, Sättigung, Helligkeit, Muster]
const MORE_SKINS = [
  ["dschungel", "Dschungel", 95, 35, 30, "blob"], ["tundra", "Tundra", 200, 8, 70, "blob"], ["savanne", "Savanne", 42, 35, 55, "blob"],
  ["bergwald", "Bergwald", 110, 20, 32, "blob"], ["steppe", "Steppe", 50, 25, 48, "pixel"], ["marine", "Marine", 215, 30, 28, "pixel"],
  ["gletscher", "Gletscher", 195, 18, 78, "pixel"], ["vulkan", "Vulkan", 10, 15, 22, "blob"], ["herbst", "Herbstwald", 28, 40, 38, "blob"],
  ["sumpf", "Sumpf", 75, 25, 28, "blob"], ["kiesel", "Kiesel", 35, 8, 55, "pixel"], ["asche", "Asche", 0, 3, 40, "pixel"],
  ["mitternacht", "Mitternacht", 225, 25, 16, "pixel"], ["taiga", "Taiga", 130, 18, 30, "blob"], ["canyon", "Canyon", 18, 40, 42, "blob"],
  ["ozean", "Ozean", 205, 35, 35, "pixel"], ["nebel", "Nebel", 210, 6, 62, "blob"], ["daemmerung", "Dämmerung", 260, 12, 30, "blob"],
  ["lehm", "Lehm", 25, 30, 45, "blob"], ["beton", "Beton", 0, 2, 52, "pixel"], ["kupfer", "Kupfer", 22, 45, 40, "pixel"],
  ["pinie", "Pinie", 120, 25, 26, "blob"], ["basalt", "Basalt", 220, 6, 24, "pixel"], ["moor", "Moor", 60, 20, 24, "blob"],
  ["heide", "Heide", 300, 10, 38, "blob"], ["duenen", "Dünen", 40, 40, 62, "blob"], ["feld", "Feldgrau", 90, 8, 42, "blob"],
  ["schlamm", "Schlamm", 32, 25, 30, "blob"], ["felsen", "Felsen", 30, 6, 45, "pixel"], ["frost", "Frost", 200, 15, 85, "pixel"],
  ["eiche", "Eiche", 35, 30, 32, "blob"], ["birke", "Birke", 55, 8, 72, "blob"], ["oase", "Oase", 80, 30, 45, "blob"],
  ["schiefer", "Schiefer", 210, 10, 35, "pixel"], ["rost", "Rost", 15, 45, 35, "pixel"], ["khaki", "Khaki", 48, 28, 50, "blob"],
  ["oliv", "Oliv-Uni", 70, 25, 33, "pixel"], ["nachtwald", "Nachtwald", 140, 20, 18, "blob"], ["sandsturm", "Sandsturm", 38, 30, 58, "pixel"],
  ["stahl", "Stahlgrau", 210, 8, 45, "pixel"], ["torf", "Torf", 25, 20, 22, "blob"], ["moos", "Moos", 85, 30, 36, "blob"],
  ["polarnacht", "Polarnacht", 220, 15, 30, "pixel"], ["wuestenfuchs", "Wüstenfuchs", 30, 40, 52, "blob"],
];
MORE_SKINS.forEach(([id, name, h, sat, l, style], i) => {
  SKINS[id] = { name, desc: style === "pixel" ? "Digitales Tarnmuster" : "Geflecktes Tarnmuster", pattern: { ...palette(h, sat, l), style }, vest: hsl(h, sat * 0.7, l - 6), tier: i };
});
// Skins mit eigenem 3D-Modell (andere Kleidung, Kopfbedeckung und Ausrüstung)
// [id, Name, Beschreibung, Modell, Grundfarbe, Flecken, Musterstil, Westenfarbe]
const MODEL_SKINS = [
  ["ghillie", "Ghillie-Scharfschütze", "Tarnanzug aus Laub und Fasern", "ghillie", "#4c5a2e", ["#323d1c", "#6b6a34", "#26301a"], "blob", "#3d4a24"],
  ["panzer", "Schwere Panzerung", "Massive Schutzplatten und Visierhelm", "panzer", "#3b3e42", ["#2a2c30", "#4d5156"], "pixel", "#2d3034"],
  ["pilot", "Kampfpilot", "Fliegerkombi, Visierhelm und Atemmaske", "pilot", "#5d6650", ["#525a46", "#68715a"], "wave", "#4a5240"],
  ["einsatz", "Einsatzkommando", "Schwarze Einsatzkleidung mit Schutzschild-Visier", "einsatz", "#1d1f23", ["#16171a", "#26292d"], "pixel", "#121316"],
  ["polar", "Polarforscher", "Dicker Parka mit Fellkapuze", "polar", "#e8eaec", ["#d2d6da", "#f6f7f8"], "blob", "#c9372c"],
  ["nomade", "Wüstennomade", "Kopftuch, Umhang und Lederriemen", "nomade", "#c7ab7d", ["#b0936a", "#dac39b"], "wave", "#7a5a3a"],
  ["sani", "Sanitäter", "Weißer Helm mit rotem Kreuz und Notfalltasche", "sani", "#6f7458", ["#5a5f46", "#82876a"], "blob", "#e8e8e8"],
  ["schatten", "Schattenkrieger", "Dunkle Stoffwicklung, Stirnband und Klinge", "schatten", "#1b1b22", ["#24242e", "#121217"], "wave", "#2a1f2f"],
  ["revolverheld", "Revolverheld", "Hut, Halstuch und langer Mantel", "revolverheld", "#6b4a2e", ["#5a3d25", "#7a5838"], "wave", "#3b2a1c"],
  ["raumfahrer", "Raumfahrer", "Druckanzug mit Glashelm und Lebenserhaltung", "raumfahrer", "#e9ebee", ["#d4d8dc", "#f7f8fa"], "pixel", "#d8dce0"],
  ["taucher", "Kampftaucher", "Neoprenanzug, Tauchmaske und Pressluftflasche", "taucher", "#15191d", ["#1d2328", "#0e1114"], "wave", "#22303a"],
  ["offizier", "Offizier", "Ausgehuniform mit Schirmmütze und Orden", "offizier", "#3f4a35", ["#3a4431", "#45503a"], "wave", "#3a4431"],
];
MODEL_SKINS.forEach(([id, name, desc, model, base, spots, style, vest], i) => {
  SKINS[id] = { name, desc: desc + " (eigenes Modell)", model, pattern: { base, spots, style }, vest, tier: 30 + i * 2 };
});
const MORE_CAMOS = [
  ["oliv", "Oliv-Fleck", 75, 25, 32, "blob"], ["sand", "Sand-Digital", 40, 35, 55, "pixel"], ["schnee", "Schnee", 200, 10, 82, "blob"],
  ["nacht", "Nacht-Digital", 225, 20, 18, "pixel"], ["herbst", "Herbstlaub", 25, 45, 38, "blob"], ["marine", "Marine", 215, 35, 30, "pixel"],
  ["tiger", "Tigerstreifen", 85, 25, 30, "wave"], ["savanne", "Savanne", 45, 35, 50, "blob"], ["arktis", "Arktis-Digital", 200, 12, 75, "pixel"],
  ["dschungel", "Dschungel", 100, 40, 28, "blob"], ["rost", "Rost", 15, 50, 32, "blob"], ["schiefer", "Schiefer", 210, 8, 32, "pixel"],
  ["moor", "Moor", 60, 20, 25, "blob"], ["canyon", "Canyon", 18, 40, 40, "wave"], ["gletscher", "Gletscher", 195, 25, 70, "wave"],
  ["asche", "Asche", 0, 3, 38, "pixel"], ["lehm", "Lehm", 25, 30, 45, "blob"], ["pinie", "Pinie", 125, 25, 26, "pixel"],
  ["duene", "Düne", 38, 40, 62, "wave"], ["kiesel", "Kiesel", 30, 8, 50, "pixel"], ["feld", "Feldgrau", 90, 8, 40, "blob"],
  ["taiga", "Taiga", 135, 20, 30, "blob"], ["vulkan", "Vulkangestein", 8, 12, 20, "pixel"], ["sumpf", "Sumpf", 70, 30, 26, "wave"],
  ["nebel", "Nebel", 210, 6, 60, "blob"], ["ozean", "Ozean", 205, 40, 32, "wave"], ["birke", "Birke", 50, 6, 75, "wave"],
  ["holz", "Walnussholz", 25, 40, 25, "wave"], ["carbon", "Carbon", 220, 5, 15, "pixel"], ["beton", "Beton", 0, 2, 55, "pixel"],
  ["steppe", "Steppe", 50, 25, 45, "pixel"], ["khaki", "Khaki", 48, 28, 50, "blob"], ["torf", "Torf", 25, 20, 22, "blob"],
  ["frost", "Frost", 195, 20, 85, "pixel"], ["eiche", "Eiche", 32, 35, 30, "wave"], ["moos", "Moos", 85, 30, 34, "blob"],
  ["daemmerung", "Dämmerung", 260, 12, 30, "wave"], ["polar", "Polarnacht", 220, 15, 28, "pixel"],
];
MORE_CAMOS.forEach(([id, name, h, sat, l, style], i) => {
  CAMOS[id] = { name, desc: style === "wave" ? "Gemasertes Muster" : style === "pixel" ? "Digitales Muster" : "Geflecktes Muster", pattern: { ...palette(h, sat, l), style }, tier: i };
});
// Metall-Oberflächen
for (const [id, name, base, spot, i] of [
  ["bronze", "Bronze", "#8c6a3a", "#b08d5a", 0], ["silber", "Silber", "#9da3a8", "#d0d4d8", 1], ["kupfer", "Kupfer", "#a8603a", "#d08a5e", 2],
  ["titan", "Titan", "#6c7178", "#8d9399", 3], ["chrom", "Chrom", "#b8bcc0", "#eef0f2", 4], ["brueniert", "Brüniert", "#2a2f38", "#454c58", 5],
  ["gold", "Gold", "#b8902e", "#e6c45a", 6],
]) CAMOS[id] = { name, desc: "Polierte Metalloberfläche", pattern: { base, spots: [spot, base], style: "wave" }, metal: true, tier: 40 + i };

export const SKIN_IDS = Object.keys(SKINS);
export const CAMO_IDS = Object.keys(CAMOS);
export function cleanSkin(s, bot) {
  if (SKIN_IDS.includes(s)) return s;
  return bot ? SKIN_IDS[(Math.random() * SKIN_IDS.length) | 0] : "wald";
}
export function cleanCamo(c, bot) {
  if (CAMO_IDS.includes(c)) return c;
  return bot ? CAMO_IDS[(Math.random() * CAMO_IDS.length) | 0] : "standard";
}
