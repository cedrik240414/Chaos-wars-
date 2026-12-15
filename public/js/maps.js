// Kartendefinitionen – werden von Server (Worker) und Client gemeinsam benutzt.
// Koordinaten in Spiel-Pixeln. Team 0 = Rot, Team 1 = Blau. Teams spawnen immer gegenüber.
//
// walls:  Rechtecke, blockieren Spieler und Kugeln   {x,y,w,h,kind}
// rocks:  Kreise, blockieren Spieler und Kugeln      {x,y,r,kind}
// slow:   Kreise, verlangsamen Spieler (Büsche/Wasser) {x,y,r,f,kind}
// floor:  nur Optik (Bodenmuster)
// roofs:  nur Optik, werden über den Spielern gezeichnet

const LAGERHALLE = {
  id: "lagerhalle",
  name: "Lagerhalle",
  desc: "Enge Gänge zwischen Kisten – perfekt für Nahkampf.",
  w: 2200,
  h: 1400,
  ground: "#55585e",
  spawns: [
    { x: 80, y: 560, w: 200, h: 280 },
    { x: 1920, y: 560, w: 200, h: 280 },
  ],
  floor: [
    { type: "rect", x: 0, y: 0, w: 2200, h: 1400, color: "#5b5e64", pattern: "tiles" },
    { type: "rect", x: 0, y: 640, w: 2200, h: 120, color: "#c9a227", pattern: "hazard" },
    { type: "circle", x: 1100, y: 700, r: 115, color: "#3d4046" },
  ],
  walls: [],
  rocks: [
    { x: 1100, y: 330, r: 34, kind: "barrel" },
    { x: 1100, y: 1070, r: 34, kind: "barrel" },
    { x: 560, y: 700, r: 30, kind: "barrel" },
    { x: 1640, y: 700, r: 30, kind: "barrel" },
  ],
  slow: [],
  roofs: [],
  lights: [],
};
// symmetrische Kistenstapel
(function () {
  const half = [
    [380, 200, 120, 120], [380, 1080, 120, 120], [650, 380, 90, 200], [650, 820, 90, 200],
    [820, 120, 200, 90], [820, 1190, 200, 90], [880, 520, 90, 90], [880, 790, 90, 90],
    [250, 420, 60, 60], [250, 920, 60, 60], [500, 600, 60, 60], [500, 740, 60, 60],
  ];
  for (const [x, y, w, h] of half) {
    LAGERHALLE.walls.push({ x, y, w, h, kind: "crate" });
    LAGERHALLE.walls.push({ x: 2200 - x - w, y, w, h, kind: "crate" });
  }
  LAGERHALLE.walls.push({ x: 1040, y: 0, w: 120, h: 180, kind: "wall" });
  LAGERHALLE.walls.push({ x: 1040, y: 1220, w: 120, h: 180, kind: "wall" });
})();

const INSEL = {
  id: "insel",
  name: "Insel",
  desc: "Offene Sandinsel mit Wasser, Felsen und Palmen – Teams spawnen oben und unten.",
  w: 1900,
  h: 2300,
  ground: "#d8c48d",
  spawns: [
    { x: 800, y: 90, w: 300, h: 200 },
    { x: 800, y: 2010, w: 300, h: 200 },
  ],
  floor: [
    { type: "rect", x: 0, y: 0, w: 1900, h: 2300, color: "#d6c28a", pattern: "sand" },
    { type: "circle", x: 950, y: 1150, r: 125, color: "#8b7d5a" },
  ],
  walls: [
    { x: 300, y: 700, w: 300, h: 50, kind: "wood" },
    { x: 1300, y: 1550, w: 300, h: 50, kind: "wood" },
    { x: 1300, y: 700, w: 300, h: 50, kind: "wood" },
    { x: 300, y: 1550, w: 300, h: 50, kind: "wood" },
    { x: 925, y: 520, w: 50, h: 220, kind: "wood" },
    { x: 925, y: 1560, w: 50, h: 220, kind: "wood" },
  ],
  rocks: [
    { x: 700, y: 1000, r: 55, kind: "rock" },
    { x: 1200, y: 1300, r: 55, kind: "rock" },
    { x: 1200, y: 1000, r: 40, kind: "rock" },
    { x: 700, y: 1300, r: 40, kind: "rock" },
    { x: 300, y: 400, r: 22, kind: "palm" },
    { x: 1600, y: 1900, r: 22, kind: "palm" },
    { x: 1600, y: 400, r: 22, kind: "palm" },
    { x: 300, y: 1900, r: 22, kind: "palm" },
    { x: 500, y: 1150, r: 22, kind: "palm" },
    { x: 1400, y: 1150, r: 22, kind: "palm" },
  ],
  slow: [
    { x: 200, y: 1150, r: 190, f: 0.45, kind: "water" },
    { x: 1700, y: 1150, r: 190, f: 0.45, kind: "water" },
    { x: 950, y: 850, r: 90, f: 0.45, kind: "water" },
    { x: 950, y: 1450, r: 90, f: 0.45, kind: "water" },
  ],
  roofs: [],
  lights: [],
};

const ARENA = {
  id: "arena",
  name: "Arena (klein)",
  desc: "Kompakte Neon-Arena für schnelle 1-gegen-1-Duelle.",
  w: 1500,
  h: 1000,
  ground: "#2c2f45",
  spawns: [
    { x: 60, y: 400, w: 150, h: 200 },
    { x: 1290, y: 400, w: 150, h: 200 },
  ],
  floor: [
    { type: "rect", x: 0, y: 0, w: 1500, h: 1000, color: "#2a2d43", pattern: "tiles" },
    { type: "ring", x: 750, y: 500, r1: 100, r2: 112, color: "#7c5cff" },
  ],
  walls: [
    { x: 380, y: 180, w: 40, h: 220, kind: "neon" },
    { x: 380, y: 600, w: 40, h: 220, kind: "neon" },
    { x: 1080, y: 180, w: 40, h: 220, kind: "neon" },
    { x: 1080, y: 600, w: 40, h: 220, kind: "neon" },
    { x: 650, y: 140, w: 200, h: 40, kind: "neon" },
    { x: 650, y: 820, w: 200, h: 40, kind: "neon" },
  ],
  rocks: [
    { x: 560, y: 500, r: 30, kind: "pillar" },
    { x: 940, y: 500, r: 30, kind: "pillar" },
  ],
  slow: [],
  roofs: [],
  lights: [],
};

// Karten vergrößern: Positionen und Wände wachsen, Spielfiguren/Bäume/Fässer behalten ihre Größe
function scaleMap(m, k) {
  m.w = Math.round(m.w * k); m.h = Math.round(m.h * k);
  const sr = (o) => { o.x *= k; o.y *= k; if (o.w) o.w *= k; if (o.h) o.h *= k; };
  m.spawns.forEach(sr);
  m.walls.forEach(sr);
  m.rocks.forEach((o) => { o.x *= k; o.y *= k; });
  m.slow.forEach((o) => { o.x *= k; o.y *= k; o.r *= k; });
  m.floor.forEach((f) => { sr(f); if (f.r) f.r *= k; if (f.r1) { f.r1 *= k; f.r2 *= k; } });
  return m;
}
scaleMap(LAGERHALLE, 1.45);
scaleMap(INSEL, 1.4);
scaleMap(ARENA, 1.5);

// Hilfsfunktion: Objekt links platzieren und rechts gespiegelt (faire Karten)
function mirror(m, list) {
  for (const o of list) {
    const [x, y, w, h, kind] = o;
    m.walls.push({ x, y, w, h, kind });
    if (!o[5]) m.walls.push({ x: m.w - x - w, y, w, h, kind });
  }
}
function mirrorRocks(m, list) {
  for (const [x, y, r, kind, center] of list) {
    m.rocks.push({ x, y, r, kind });
    if (!center) m.rocks.push({ x: m.w - x, y, r, kind });
  }
}

// ---------------- Kleinstadt ----------------
const KLEINSTADT = (() => {
  const W = 3600, H = 2600;
  const m = {
    id: "kleinstadt", name: "Kleinstadt", desc: "Große Karte: Fachwerkhäuser, Kirche, Marktplatz mit Brunnen, Gärten und Hauptstraße.",
    w: W, h: H, ground: "#4d6b3a",
    spawns: [{ x: 70, y: 1110, w: 260, h: 380 }, { x: W - 330, y: 1110, w: 260, h: 380 }],
    floor: [
      { type: "rect", x: 0, y: 0, w: W, h: H, color: "#4d6b3a", pattern: "grass" },
      { type: "rect", x: 0, y: 1150, w: W, h: 300, color: "#9a958c", pattern: "cobble" },
      { type: "rect", x: 0, y: 1200, w: W, h: 200, color: "#3c3e42", pattern: "road" },
      { type: "rect", x: 1380, y: 760, w: 840, h: 1080, color: "#9d968a", pattern: "cobble" },
      { type: "rect", x: 1720, y: 0, w: 160, h: 760, color: "#9d968a", pattern: "cobble" },
      { type: "rect", x: 1720, y: 1840, w: 160, h: 760, color: "#9d968a", pattern: "cobble" },
      { type: "rect", x: 700, y: 0, w: 120, h: 1150, color: "#8f8a80", pattern: "cobble" },
      { type: "rect", x: 2780, y: 0, w: 120, h: 1150, color: "#8f8a80", pattern: "cobble" },
      { type: "rect", x: 700, y: 1450, w: 120, h: 1150, color: "#8f8a80", pattern: "cobble" },
      { type: "rect", x: 2780, y: 1450, w: 120, h: 1150, color: "#8f8a80", pattern: "cobble" },
    ],
    walls: [], rocks: [], slow: [], roofs: [], lights: [],
  };
  mirror(m, [
    // Wohnhäuser
    [260, 640, 340, 300, "house"], [940, 600, 330, 340, "house"], [260, 1700, 340, 300, "house"], [940, 1680, 330, 340, "house"],
    [180, 120, 300, 260, "house"], [960, 120, 300, 280, "house"], [180, 2220, 300, 260, "house"], [960, 2200, 300, 280, "house"],
    // Kirche + Turm (Mitte oben), Rathaus (Mitte unten)
    [1600, 150, 400, 400, "church", true], [1730, 550, 140, 140, "tower", true], [1580, 2060, 440, 360, "house", true],
    // Gartenzäune
    [250, 980, 360, 14, "fence"], [250, 1600, 360, 14, "fence"], [930, 980, 360, 14, "fence"], [930, 1600, 360, 14, "fence"],
    [150, 440, 14, 160, "fence"], [150, 2000, 14, 160, "fence"],
    // Hecken
    [520, 440, 160, 40, "hedge"], [520, 2120, 160, 40, "hedge"], [1300, 380, 40, 200, "hedge"], [1300, 2020, 40, 200, "hedge"],
    // Marktstände
    [1450, 880, 150, 90, "stall"], [1450, 1630, 150, 90, "stall"],
    // geparkte Autos
    [520, 1215, 170, 80, "car"], [1120, 1305, 170, 80, "car"],
    // Bushaltestelle / Mauern
    [1240, 1110, 120, 30, "lowwall"], [1240, 1460, 120, 30, "lowwall"],
  ]);
  mirrorRocks(m, [
    [W / 2, H / 2, 75, "fountain", true],
    [640, 260, 24, "tree"], [640, 2340, 24, "tree"], [1450, 640, 22, "tree"], [1450, 1960, 22, "tree"],
    [400, 1060, 20, "tree"], [400, 1540, 20, "tree"], [1170, 1060, 20, "tree"], [1170, 1540, 20, "tree"],
    [870, 1180, 9, "post"], [870, 1420, 9, "post"], [1650, 1180, 9, "post"], [1650, 1420, 9, "post"],
    [1600, 1010, 22, "barrel"], [1600, 1590, 22, "barrel"],
  ]);
  return m;
})();

// ---------------- Hochhaus (Büroetage im 40. Stock) ----------------
const HOCHHAUS = (() => {
  const W = 3000, H = 2000;
  const m = {
    id: "hochhaus", name: "Hochhaus", desc: "Büroetage im 40. Stock: Schreibtische, Glasbüros, Aufzugskern – mit Blick über die Skyline.",
    w: W, h: H, ground: "#59606b", indoor: true,
    spawns: [{ x: 70, y: 780, w: 240, h: 440 }, { x: W - 310, y: 780, w: 240, h: 440 }],
    floor: [
      { type: "rect", x: 0, y: 0, w: W, h: H, color: "#59606b", pattern: "carpet" },
      { type: "rect", x: 360, y: 900, w: W - 720, h: 200, color: "#8c8f94", pattern: "tiles" },
      { type: "rect", x: 1300, y: 620, w: 400, h: 760, color: "#8c8f94", pattern: "tiles" },
    ],
    walls: [], rocks: [], slow: [], roofs: [], lights: [],
  };
  mirror(m, [
    // Aufzugs- und Treppenkern in der Mitte
    [1360, 760, 280, 480, "concrete", true],
    [1380, 560, 240, 60, "rack", true], [1380, 1380, 240, 60, "rack", true],
    // Glasbüros oben/unten
    [420, 560, 300, 14, "glasswall"], [880, 80, 14, 340, "glasswall"], [420, 1426, 300, 14, "glasswall"], [880, 1580, 14, 340, "glasswall"],
    [1100, 80, 14, 300, "glasswall"], [1100, 1620, 14, 300, "glasswall"],
    // Besprechungstische
    [560, 220, 180, 90, "desk"], [560, 1690, 180, 90, "desk"],
    // Großraumbüro: Schreibtischreihen
    [500, 700, 170, 70, "desk"], [500, 1230, 170, 70, "desk"], [780, 700, 170, 70, "desk"], [780, 1230, 170, 70, "desk"],
    [1030, 560, 70, 170, "desk"], [1030, 1270, 70, 170, "desk"],
    // Lounge
    [1180, 250, 160, 60, "sofa"], [1180, 1690, 160, 60, "sofa"],
    // Kopierer / Schränke
    [400, 80, 120, 50, "rack"], [400, 1870, 120, 50, "rack"],
  ]);
  mirrorRocks(m, [
    [650, 1000, 30, "column"], [1150, 1000, 30, "column"],
    [700, 450, 30, "column"], [700, 1550, 30, "column"], [1200, 450, 30, "column"], [1200, 1550, 30, "column"],
    [340, 560, 22, "shrub"], [340, 1440, 22, "shrub"], [1290, 1000, 20, "shrub"],
  ]);
  return m;
})();

export const MAPS = { kleinstadt: KLEINSTADT, hochhaus: HOCHHAUS, lagerhalle: LAGERHALLE, insel: INSEL, arena: ARENA };
export const MAP_LIST = [KLEINSTADT, HOCHHAUS, LAGERHALLE, INSEL, ARENA];
export const DEFAULT_MAP = "kleinstadt";
// Begehbare niedrige Hindernisse, über die man springen kann
export const JUMPABLE = new Set(["lowwall", "car", "fence", "desk", "sofa"]);
