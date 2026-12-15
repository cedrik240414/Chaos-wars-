// Kartendefinitionen – werden von Server (Worker) und Client gemeinsam benutzt.
// Koordinaten in Spiel-Pixeln. Team 0 = Rot, Team 1 = Blau. Teams spawnen immer gegenüber.
//
// walls:  Rechtecke, blockieren Spieler und Kugeln   {x,y,w,h,kind}
// rocks:  Kreise, blockieren Spieler und Kugeln      {x,y,r,kind}
// slow:   Kreise, verlangsamen Spieler (Büsche/Wasser) {x,y,r,f,kind}
// floor:  nur Optik (Bodenmuster)
// roofs:  nur Optik, werden über den Spielern gezeichnet

function arcBuilding(cx, cy, rIn, rOut, a0, a1, parts) {
  // Gebogenes Gebäude (wie das Haupthaus auf dem Foto) als Kette aus Rechtecken
  const walls = [];
  for (let i = 0; i < parts; i++) {
    const a = a0 + (a1 - a0) * ((i + 0.5) / parts);
    const rm = (rIn + rOut) / 2;
    const x = cx + Math.cos(a) * rm;
    const y = cy + Math.sin(a) * rm;
    const segW = ((a1 - a0) / parts) * rOut * 1.08;
    const segH = rOut - rIn;
    walls.push({ x: x - segW / 2, y: y - segH / 2, w: segW, h: segH, kind: "building" });
  }
  return walls;
}

const INNENHOF = {
  id: "innenhof",
  name: "Innenhof",
  desc: "Die Hauptkarte – der Hof vom Foto: Klinkerring, Buschinsel, Feuertreppen.",
  w: 2600,
  h: 1700,
  ground: "#4a5a3c",
  plate: { x: 1300, y: 850, r: 105 },
  spawns: [
    { x: 120, y: 700, w: 220, h: 300 }, // Rot – links (beim überdachten Gang)
    { x: 2260, y: 700, w: 220, h: 300 }, // Blau – rechts (beim Notausgang)
  ],
  floor: [
    { type: "rect", x: 0, y: 0, w: 2600, h: 1700, color: "#46573a", pattern: "grass" },
    { type: "rect", x: 0, y: 760, w: 900, h: 180, color: "#a4473b", pattern: "brick" },
    { type: "rect", x: 1700, y: 760, w: 900, h: 180, color: "#a4473b", pattern: "brick" },
    { type: "rect", x: 1210, y: 1200, w: 180, h: 500, color: "#a4473b", pattern: "brick" },
    { type: "ring", x: 1300, y: 850, r1: 300, r2: 470, color: "#a94a3d", pattern: "brick" },
    { type: "circle", x: 1300, y: 850, r: 300, color: "#3b2f26", pattern: "soil" },
    { type: "circle", x: 1300, y: 850, r: 125, color: "#6d6a63" },
  ],
  walls: [
    // Gebogenes Haupthaus oben (weiß, graues Ziegeldach)
    ...arcBuilding(1300, 1500, 1170, 1420, -Math.PI * 0.74, -Math.PI * 0.26, 9),
    // Gebäude rechts mit Notausgang
    { x: 2080, y: 0, w: 520, h: 520, kind: "building" },
    { x: 2080, y: 1180, w: 520, h: 520, kind: "building" },
    // Gebäude links unten
    { x: 0, y: 1250, w: 420, h: 450, kind: "building" },
    // Feuertreppen (Metall)
    { x: 1800, y: 580, w: 240, h: 54, kind: "stairs" },
    { x: 960, y: 345, w: 220, h: 50, kind: "stairs" },
    // niedrige Mauern / Hochbeete als Deckung
    { x: 760, y: 560, w: 140, h: 36, kind: "lowwall" },
    { x: 1700, y: 1104, w: 140, h: 36, kind: "lowwall" },
    { x: 760, y: 1104, w: 140, h: 36, kind: "lowwall" },
    { x: 1700, y: 560, w: 140, h: 36, kind: "lowwall" },
    { x: 540, y: 1300, w: 260, h: 40, kind: "lowwall" },
    { x: 1800, y: 1360, w: 220, h: 40, kind: "lowwall" },
    { x: 1150, y: 1480, w: 40, h: 140, kind: "lowwall" },
    { x: 1410, y: 1480, w: 40, h: 140, kind: "lowwall" },
  ],
  rocks: [
    // Bäume (Stämme blockieren)
    { x: 260, y: 220, r: 26, kind: "tree" },
    { x: 520, y: 380, r: 24, kind: "tree" },
    { x: 140, y: 470, r: 22, kind: "tree" },
    { x: 1560, y: 520, r: 20, kind: "tree" }, // der schiefe Baum
    { x: 640, y: 1500, r: 24, kind: "tree" },
    { x: 2000, y: 1560, r: 24, kind: "tree" },
    { x: 980, y: 1180, r: 20, kind: "tree" },
    // Pfosten vom überdachten Gang links
    { x: 380, y: 560, r: 10, kind: "post" },
    { x: 380, y: 760, r: 10, kind: "post" },
    { x: 380, y: 940, r: 10, kind: "post" },
    { x: 380, y: 1140, r: 10, kind: "post" },
    { x: 620, y: 560, r: 10, kind: "post" },
    { x: 620, y: 1140, r: 10, kind: "post" },
    // Laternen
    { x: 1960, y: 700, r: 9, kind: "post" },
    { x: 1960, y: 1000, r: 9, kind: "post" },
    // Kleine Büsche am Rand als Deckung
    { x: 1030, y: 640, r: 30, kind: "shrub" },
    { x: 1570, y: 1060, r: 30, kind: "shrub" },
  ],
  slow: [
    // Die große Buschinsel um die Platte herum
    { x: 1300, y: 850, r: 300, f: 0.55, kind: "bush", inner: 125 },
  ],
  roofs: [
    { x: 360, y: 520, w: 280, h: 660, kind: "pergola" },
  ],
  lights: [
    { x: 2080, y: 430, color: "#2bff7a", label: "exit" },
    { x: 2080, y: 1270, color: "#2bff7a", label: "exit" },
  ],
};

const LAGERHALLE = {
  id: "lagerhalle",
  name: "Lagerhalle",
  desc: "Enge Gänge zwischen Kisten – perfekt für Nahkampf.",
  w: 2200,
  h: 1400,
  ground: "#55585e",
  plate: { x: 1100, y: 700, r: 95 },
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
  plate: { x: 950, y: 1150, r: 100 },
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
  desc: "Kleine Karte für schnelle 1-gegen-1-Duelle.",
  w: 1500,
  h: 1000,
  ground: "#2c2f45",
  plate: { x: 750, y: 500, r: 85 },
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

export const MAPS = { innenhof: INNENHOF, lagerhalle: LAGERHALLE, insel: INSEL, arena: ARENA };
export const MAP_LIST = [INNENHOF, LAGERHALLE, INSEL, ARENA];
export const DEFAULT_MAP = "innenhof";
