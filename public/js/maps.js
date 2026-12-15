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

// ---------------- Duell-Arena (kompakte Arena im Stil von Duell-Shootern) ----------------
const DUELL = (() => {
  const W = 2400, H = 1500;
  const m = {
    id: "duell", name: "Duell-Arena", desc: "Kompakte, symmetrische Arena mit Deckungsblöcken – gemacht für schnelle Duelle.",
    w: W, h: H, ground: "#c9ccd1",
    spawns: [{ x: 60, y: 600, w: 180, h: 300 }, { x: W - 240, y: 600, w: 180, h: 300 }],
    floor: [
      { type: "rect", x: 0, y: 0, w: W, h: H, color: "#c9ccd1", pattern: "tiles" },
      { type: "rect", x: 0, y: 0, w: 420, h: H, color: "#d9b9bb", pattern: "tiles" },
      { type: "rect", x: W - 420, y: 0, w: 420, h: H, color: "#b9c8db", pattern: "tiles" },
      { type: "ring", x: W / 2, y: H / 2, r1: 150, r2: 166, color: "#f2f3f5" },
      { type: "rect", x: W / 2 - 4, y: 0, w: 8, h: H, color: "#f2f3f5" },
    ],
    walls: [], rocks: [], slow: [], roofs: [], lights: [],
  };
  mirror(m, [
    // Mitte: hoher Block + niedrige Blöcke
    [W / 2 - 70, H / 2 - 70, 140, 140, "block", true],
    [W / 2 - 40, 230, 80, 220, "blocklow", true], [W / 2 - 40, H - 450, 80, 220, "blocklow", true],
    // Flanken
    [520, 180, 220, 70, "block"], [520, H - 250, 220, 70, "block"],
    [760, 560, 70, 380, "block"], [980, 300, 160, 70, "blocklow"], [980, H - 370, 160, 70, "blocklow"],
    [440, 520, 70, 120, "blocklow"], [440, H - 640, 70, 120, "blocklow"],
    [880, 80, 70, 160, "block"], [880, H - 240, 70, 160, "block"],
    [300, 260, 120, 60, "block"], [300, H - 320, 120, 60, "block"],
  ]);
  mirrorRocks(m, [[1060, 750, 26, "pillar"]]);
  return m;
})();

// ---------------- Kreuzfeuer (Arena mit Gängen) ----------------
const KREUZ = (() => {
  const W = 2600, H = 1800;
  const m = {
    id: "kreuz", name: "Kreuzfeuer", desc: "Arena mit drei Gängen und einem Turm in der Mitte – wähle deinen Weg.",
    w: W, h: H, ground: "#4b4f57",
    spawns: [{ x: 60, y: 750, w: 180, h: 300 }, { x: W - 240, y: 750, w: 180, h: 300 }],
    floor: [
      { type: "rect", x: 0, y: 0, w: W, h: H, color: "#4b4f57", pattern: "tiles" },
      { type: "rect", x: 0, y: 820, w: W, h: 160, color: "#5d626b", pattern: "tiles" },
      { type: "rect", x: 0, y: 0, w: W, h: 70, color: "#c9a227", pattern: "hazard" },
      { type: "rect", x: 0, y: H - 70, w: W, h: 70, color: "#c9a227", pattern: "hazard" },
    ],
    walls: [], rocks: [], slow: [], roofs: [], lights: [],
  };
  mirror(m, [
    [W / 2 - 110, H / 2 - 110, 220, 220, "block", true],
    // Gangwände
    [420, 520, 640, 60, "wall"], [420, 1220, 640, 60, "wall"],
    [1240, 360, 120, 60, "wall", true], [1240, 1380, 120, 60, "wall", true],
    // Deckung im oberen und unteren Gang
    [560, 240, 90, 90, "block"], [880, 330, 160, 60, "blocklow"], [560, H - 330, 90, 90, "block"], [880, H - 390, 160, 60, "blocklow"],
    // Mittelgang
    [520, 860, 80, 80, "blocklow"], [820, 760, 60, 280, "block"],
    [300, 600, 60, 160, "blocklow"], [300, 1040, 60, 160, "blocklow"],
  ]);
  mirrorRocks(m, [[1080, 180, 24, "barrel"], [1080, H - 180, 24, "barrel"]]);
  return m;
})();

// ---------------- Hafen ----------------
const HAFEN = (() => {
  const W = 3400, H = 2400;
  const m = {
    id: "hafen", name: "Hafen", desc: "Containerhafen mit Kränen, Stapeln und engen Gassen zwischen den Containern.",
    w: W, h: H, ground: "#6b6e72",
    spawns: [{ x: 70, y: 1000, w: 240, h: 400 }, { x: W - 310, y: 1000, w: 240, h: 400 }],
    floor: [
      { type: "rect", x: 0, y: 0, w: W, h: H, color: "#6b6e72", pattern: "road" },
      { type: "rect", x: 0, y: 0, w: W, h: 160, color: "#2d6f8f", pattern: "tiles" },
      { type: "rect", x: 0, y: 160, w: W, h: 30, color: "#c9a227", pattern: "hazard" },
      { type: "rect", x: 0, y: 1130, w: W, h: 140, color: "#55585c", pattern: "road" },
    ],
    walls: [{ x: 0, y: 0, w: W, h: 150, kind: "water" }], rocks: [], slow: [], roofs: [], lights: [],
  };
  mirror(m, [
    // Containerreihen
    [380, 360, 300, 110, "container"], [380, 600, 300, 110, "container"], [380, 1560, 300, 110, "container"], [380, 1800, 300, 110, "container"],
    [820, 300, 110, 300, "container"], [820, 1800, 110, 300, "container"],
    [1080, 520, 300, 110, "container"], [1080, 1770, 300, 110, "container"],
    [1080, 900, 110, 220, "container"], [1080, 1280, 110, 220, "container"],
    [W / 2 - 150, 700, 300, 110, "container", true], [W / 2 - 150, 1590, 300, 110, "container", true],
    [W / 2 - 55, 1000, 110, 110, "crate", true], [W / 2 - 55, 1290, 110, 110, "crate", true],
    // Paletten & Absperrungen
    [640, 1150, 160, 40, "lowwall"], [640, 1250, 160, 40, "lowwall"],
    [180, 2150, 200, 120, "crate"], [1400, 2150, 140, 110, "crate"],
    // Lagerschuppen unten
    [700, 2200, 600, 200, "building"],
  ]);
  mirrorRocks(m, [
    [560, 250, 28, "pillar"], [1300, 250, 28, "pillar"],
    [980, 1000, 22, "barrel"], [980, 1400, 22, "barrel"], [1500, 1200, 22, "barrel"],
    [250, 900, 9, "post"], [250, 1500, 9, "post"],
  ]);
  return m;
})();

// ---------------- Bahnhof ----------------
const BAHNHOF = (() => {
  const W = 3200, H = 2100;
  const m = {
    id: "bahnhof", name: "Bahnhof", desc: "Bahnsteige, abgestellte Züge und eine Unterführung – lange Sichtlinien entlang der Gleise.",
    w: W, h: H, ground: "#7d7a74",
    spawns: [{ x: 70, y: 880, w: 220, h: 340 }, { x: W - 290, y: 880, w: 220, h: 340 }],
    floor: [
      { type: "rect", x: 0, y: 0, w: W, h: H, color: "#8c8880", pattern: "tiles" },
      { type: "rect", x: 300, y: 300, w: W - 600, h: 180, color: "#5a534a", pattern: "soil" },
      { type: "rect", x: 300, y: 1620, w: W - 600, h: 180, color: "#5a534a", pattern: "soil" },
      { type: "rect", x: 300, y: 660, w: W - 600, h: 30, color: "#f0f0ea" },
      { type: "rect", x: 300, y: 1410, w: W - 600, h: 30, color: "#f0f0ea" },
    ],
    walls: [], rocks: [], slow: [], roofs: [], lights: [],
  };
  mirror(m, [
    // Züge auf den Gleisen (mit Lücken zum Durchlaufen)
    [360, 320, 620, 140, "train"], [1200, 320, 380, 140, "train"],
    [360, 1640, 620, 140, "train"], [1200, 1640, 380, 140, "train"],
    // Bahnsteigkanten / Bänke
    [520, 760, 160, 40, "lowwall"], [940, 760, 160, 40, "lowwall"], [520, 1300, 160, 40, "lowwall"], [940, 1300, 160, 40, "lowwall"],
    // Kioske und Treppenhäuser
    [1260, 840, 160, 120, "stall"], [1260, 1140, 160, 120, "stall"],
    [W / 2 - 160, 920, 320, 260, "concrete", true],
    [80, 120, 400, 120, "building"], [80, 1860, 400, 120, "building"],
  ]);
  mirrorRocks(m, [
    [740, 980, 30, "column"], [740, 1120, 30, "column"], [1140, 980, 30, "column"], [1140, 1120, 30, "column"],
    [1460, 760, 9, "post"], [1460, 1340, 9, "post"],
  ]);
  return m;
})();

// ---------------- Tiefgarage ----------------
const TIEFGARAGE = (() => {
  const W = 2800, H = 1900;
  const m = {
    id: "tiefgarage", name: "Tiefgarage", desc: "Dunkles Parkdeck mit Betonsäulen und geparkten Autos – Deckung überall.",
    w: W, h: H, ground: "#3d3f43", indoor: true,
    spawns: [{ x: 60, y: 780, w: 200, h: 340 }, { x: W - 260, y: 780, w: 200, h: 340 }],
    floor: [
      { type: "rect", x: 0, y: 0, w: W, h: H, color: "#45474b", pattern: "road" },
      { type: "rect", x: 0, y: 860, w: W, h: 180, color: "#3a3c40", pattern: "road" },
      { type: "rect", x: 0, y: 300, w: W, h: 10, color: "#d9d9d0" },
      { type: "rect", x: 0, y: 1590, w: W, h: 10, color: "#d9d9d0" },
    ],
    walls: [], rocks: [], slow: [], roofs: [], lights: [],
  };
  mirror(m, [
    // geparkte Autos (über die kann man springen)
    [420, 80, 90, 170, "car"], [620, 80, 90, 170, "car"], [1020, 80, 90, 170, "car"],
    [520, 1650, 90, 170, "car"], [820, 1650, 90, 170, "car"], [1120, 1650, 90, 170, "car"],
    [700, 560, 170, 90, "car"], [700, 1250, 170, 90, "car"],
    // Betonwände der Rampen
    [1000, 440, 300, 60, "concrete"], [1000, 1400, 300, 60, "concrete"],
    [W / 2 - 60, 640, 120, 620, "concrete", true],
    [300, 520, 60, 200, "lowwall"], [300, 1180, 60, 200, "lowwall"],
  ]);
  mirrorRocks(m, [
    [460, 420, 26, "column"], [460, 1480, 26, "column"], [900, 420, 26, "column"], [900, 1480, 26, "column"],
    [1240, 760, 26, "column"], [1240, 1140, 26, "column"], [620, 950, 22, "barrel"],
  ]);
  return m;
})();

// ---------------- Baustelle ----------------
const BAUSTELLE = (() => {
  const W = 3000, H = 2200;
  const m = {
    id: "baustelle", name: "Baustelle", desc: "Rohbau, Baucontainer, Sandhaufen und Betonteile – viel Deckung auf offenem Gelände.",
    w: W, h: H, ground: "#8a7354",
    spawns: [{ x: 60, y: 900, w: 220, h: 400 }, { x: W - 280, y: 900, w: 220, h: 400 }],
    floor: [
      { type: "rect", x: 0, y: 0, w: W, h: H, color: "#8a7354", pattern: "soil" },
      { type: "rect", x: 0, y: 1020, w: W, h: 160, color: "#55585c", pattern: "road" },
      { type: "rect", x: W / 2 - 400, y: 300, w: 800, h: 520, color: "#9a9a96", pattern: "tiles" },
      { type: "rect", x: W / 2 - 400, y: 1380, w: 800, h: 520, color: "#9a9a96", pattern: "tiles" },
    ],
    walls: [], rocks: [], slow: [], roofs: [], lights: [],
  };
  mirror(m, [
    // Rohbau: Betonwände mit Öffnungen
    [W / 2 - 400, 300, 300, 40, "concrete"], [W / 2 - 400, 300, 40, 520, "concrete"], [W / 2 - 400, 780, 260, 40, "concrete"],
    [W / 2 - 400, 1380, 300, 40, "concrete"], [W / 2 - 400, 1380, 40, 520, "concrete"], [W / 2 - 400, 1860, 260, 40, "concrete"],
    // Baucontainer
    [300, 200, 280, 110, "container"], [300, 1890, 280, 110, "container"],
    // Betonteile & Paletten
    [560, 640, 180, 60, "lowwall"], [560, 1500, 180, 60, "lowwall"], [820, 950, 60, 60, "blocklow"], [820, 1190, 60, 60, "blocklow"],
    [980, 520, 120, 120, "crate"], [980, 1560, 120, 120, "crate"],
    [200, 640, 90, 90, "crate"], [200, 1470, 90, 90, "crate"],
    [1200, 1060, 160, 80, "car"],
  ]);
  mirrorRocks(m, [
    [W / 2, H / 2 - 260, 60, "rock", true], [W / 2, H / 2 + 260, 60, "rock", true],
    [700, 360, 50, "rock"], [700, 1840, 50, "rock"],
    [1180, 860, 22, "barrel"], [1180, 1340, 22, "barrel"], [430, 1100, 9, "post"],
  ]);
  return m;
})();

export const MAPS = { kleinstadt: KLEINSTADT, hochhaus: HOCHHAUS, duell: DUELL, kreuz: KREUZ, hafen: HAFEN, bahnhof: BAHNHOF, tiefgarage: TIEFGARAGE, baustelle: BAUSTELLE, lagerhalle: LAGERHALLE, insel: INSEL, arena: ARENA };
export const MAP_LIST = Object.values(MAPS);
export const DEFAULT_MAP = "kleinstadt";
// Begehbare niedrige Hindernisse, über die man springen kann
export const JUMPABLE = new Set(["lowwall", "car", "fence", "desk", "sofa", "blocklow"]);
