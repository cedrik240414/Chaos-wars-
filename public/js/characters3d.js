// Realistische Soldatenfiguren aus Grundformen mit Tarnmuster-Texturen.
// Blickrichtung des Modells: +X. Höhe ca. 128 px (≈ 1,78 m).
import * as THREE from "../vendor/three.min.js";
import { SKINS, CAMOS } from "./skins.js";

const PATTERNS = {
  wald: { base: "#5a5f3c", spots: ["#2f3a22", "#6b5a3a", "#1f1f18"], style: "blob" },
  wueste: { base: "#c2a878", spots: ["#9c8058", "#d8c49a", "#7a6248"], style: "blob" },
  urban: { base: "#7d8186", spots: ["#55595e", "#a3a7ab", "#3c3f43"], style: "pixel" },
  schnee: { base: "#e4e7ea", spots: ["#b8bec4", "#8f969c", "#ffffff"], style: "blob" },
  spezial: { base: "#25272a", spots: ["#1b1c1e", "#303236"], style: "pixel" },
  multicam: { base: "#8b8462", spots: ["#5d6440", "#a6936a", "#4a3d2c", "#c9b98d"], style: "blob" },
  // Waffen
  c_wueste: { base: "#b89c6c", spots: ["#8e7350", "#d4bf92"], style: "blob" },
  c_wald: { base: "#4f5636", spots: ["#2b3320", "#6b5c3c", "#1d1d16"], style: "blob" },
  c_urban: { base: "#6c7075", spots: ["#45494d", "#9a9ea2", "#2f3134"], style: "pixel" },
  c_damast: { base: "#7d8287", spots: ["#b6bbc0", "#4f5357"], style: "wave" },
};
const texCache = {};
export function camoTexture(id) {
  if (texCache[id]) return texCache[id];
  const extra = id.startsWith("c_") ? CAMOS[id.slice(2)] : SKINS[id];
  const p = PATTERNS[id] || (extra && extra.pattern) || PATTERNS.wald;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = p.base;
  g.fillRect(0, 0, 256, 256);
  let seed = [...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0;
  const R = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  if (p.style === "blob") {
    for (let i = 0; i < 70; i++) {
      g.fillStyle = p.spots[i % p.spots.length];
      const x = R() * 256, y = R() * 256;
      g.beginPath();
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2, r = 8 + R() * 18;
        const px = x + Math.cos(a) * r * 1.6, py = y + Math.sin(a) * r;
        k ? g.lineTo(px, py) : g.moveTo(px, py);
      }
      g.closePath();
      g.fill();
    }
  } else if (p.style === "pixel") {
    for (let i = 0; i < 500; i++) {
      g.fillStyle = p.spots[(R() * p.spots.length) | 0];
      g.fillRect(((R() * 32) | 0) * 8, ((R() * 32) | 0) * 8, 8 * (1 + ((R() * 3) | 0)), 8);
    }
  } else {
    for (let y = 0; y < 256; y += 3) {
      g.strokeStyle = p.spots[(y / 3) % 2];
      g.lineWidth = 1.5;
      g.beginPath();
      for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + Math.sin(x * 0.06 + y * 0.1) * 6);
      g.stroke();
    }
  }
  // Stoffstruktur
  for (let i = 0; i < 3000; i++) {
    g.fillStyle = `rgba(0,0,0,${R() * 0.08})`;
    g.fillRect(R() * 256, R() * 256, 2, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  texCache[id] = t;
  return t;
}

const matCache = {};
function mat(key, make) {
  return matCache[key] || (matCache[key] = make());
}

export function skinMaterials(skin) {
  const camo = mat("camo_" + skin, () => new THREE.MeshStandardMaterial({ map: camoTexture(skin), roughness: 0.95 }));
  const special = skin === "spezial";
  const vestCol = { wald: 0x4b5034, wueste: 0xa48c64, urban: 0x4d5155, schnee: 0xcfd3d6, spezial: 0x1c1d1f, multicam: 0x7a7354 }[skin] || (SKINS[skin] && SKINS[skin].vest) || 0x4b5034;
  return {
    camo,
    vest: mat("vest_" + skin, () => new THREE.MeshStandardMaterial({ color: vestCol, roughness: 0.85 })),
    pouch: mat("pouch_" + skin, () => new THREE.MeshStandardMaterial({ color: new THREE.Color(vestCol).multiplyScalar(0.8), roughness: 0.9 })),
    boot: mat("boot", () => new THREE.MeshStandardMaterial({ color: 0x2a2219, roughness: 0.7 })),
    glove: mat("glove", () => new THREE.MeshStandardMaterial({ color: 0x1e1e1c, roughness: 0.9 })),
    skin: mat(special ? "balaclava" : "skin", () => new THREE.MeshStandardMaterial({ color: special ? 0x161616 : 0xc89474, roughness: 0.8 })),
    helmet: mat("helmet_" + skin, () => new THREE.MeshStandardMaterial({ map: camoTexture(skin), roughness: 0.7, color: 0xdddddd })),
    goggle: mat("goggle", () => new THREE.MeshStandardMaterial({ color: 0x111418, metalness: 0.6, roughness: 0.15 })),
  };
}

function part(parent, geo, m, x, y, z) {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// ---- Skins mit eigenem Modell ----
function col(hex, o = {}) {
  const key = "col_" + hex + "_" + JSON.stringify(o);
  return mat(key, () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.8, ...o }));
}
const MODEL_FLAGS = {
  ghillie: { noHelmet: true, noVest: true, noPack: true },
  panzer: { noHelmet: true },
  pilot: { noHelmet: true, noVest: true, noPack: true },
  einsatz: { noHelmet: true },
  polar: { noHelmet: true, noVest: true },
  nomade: { noHelmet: true, noVest: true, noPack: true },
  sani: { noHelmet: true, noPack: true },
  schatten: { noHelmet: true, noVest: true, noPack: true },
  revolverheld: { noHelmet: true, noVest: true, noPack: true },
  raumfahrer: { noHelmet: true, noVest: true, noPack: true },
  taucher: { noHelmet: true, noVest: true, noPack: true },
  offizier: { noHelmet: true, noVest: true, noPack: true },
};
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const S = (r, ws = 14, hs = 10) => new THREE.SphereGeometry(r, ws, hs);
const Cy = (rt, rb, h, n = 12) => new THREE.CylinderGeometry(rt, rb, h, n);
const halfS = (r) => new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }
// Brustgurte über Kreuz
function straps(g, m) {
  part(g, B(2.5, 34, 4), m, 11.5, 87, 0).rotation.x = 0.55;
  part(g, B(2.5, 34, 4), m, 11.5, 87, 0).rotation.x = -0.55;
}
function cross(parent, x, y, z, size, ry = 0) {
  const red = col(0xc4231c);
  const c = new THREE.Group();
  c.position.set(x, y, z);
  c.rotation.y = ry;
  part(c, B(0.8, size, size * 0.32), red, 0, 0, 0);
  part(c, B(0.8, size * 0.32, size), red, 0, 0, 0);
  parent.add(c);
}
const MODELS = {
  ghillie({ g, head, arms, M, team }) {
    const leaf = [col(0x3d4a22, { roughness: 1 }), col(0x56592c, { roughness: 1 }), col(0x2a331a, { roughness: 1 }), col(0x6b6236, { roughness: 1 })];
    part(head, S(11.5), M.camo, -0.8, 2, 0).scale.set(1.05, 0.95, 1); // Kapuze
    part(head, B(3, 3, 12), M.goggle, 8.6, 3, 0).visible = true;
    part(head, new THREE.TorusGeometry(11, 1.3, 6, 20), team, -0.8, 1, 0).rotation.x = Math.PI / 2;
    part(g, B(22, 32, 30), M.camo, -1, 86, 0); // Umhang-Körper
    const R = rng(77);
    for (let i = 0; i < 34; i++) {
      const onHead = i < 12;
      const parent = onHead ? head : g;
      const len = 7 + R() * 10;
      const strand = part(parent, B(1.6 + R() * 2, len, 3 + R() * 3), leaf[i % 4],
        onHead ? -4 - R() * 7 : -12 + R() * 16, onHead ? 4 + R() * 7 - len / 3 : 74 + R() * 30, (R() - 0.5) * (onHead ? 20 : 30));
      strand.rotation.set((R() - 0.5) * 1.2, R() * 3, (R() - 0.5) * 0.8);
    }
    for (const sh of arms) for (let i = 0; i < 4; i++) {
      const s = part(sh, B(2, 9, 4), leaf[(i + 1) % 4], -3, -4 - i * 7, (i % 2 ? 1 : -1) * 3);
      s.rotation.z = 0.4;
    }
  },
  panzer({ g, head, arms, legs, M, team }) {
    const plate = col(0x2b2e32, { metalness: 0.45, roughness: 0.5 });
    part(g, B(28, 34, 34), plate, 1, 88, 0); // dicke Platten
    part(g, B(4, 20, 22), plate, 15.5, 88, 0);
    part(g, B(16, 10, 30), plate, 2, 70, 0); // Tiefschutz
    part(head, S(12.2, 16, 12), plate, -0.3, 1.5, 0).scale.set(1.08, 1.05, 1);
    part(head, B(4, 6, 16), col(0x0b0e12, { metalness: 0.8, roughness: 0.1 }), 10.8, 2.5, 0); // Visier
    part(head, B(3, 5, 12), plate, 10.5, -5, 0); // Kinnschutz
    part(head, new THREE.TorusGeometry(12, 1.3, 6, 20), team, -0.3, 4, 0).rotation.x = Math.PI / 2;
    for (const sh of arms) part(sh, S(8, 12, 8), plate, 0, 0, 0).scale.set(1.2, 0.8, 1.1); // Schulterpanzer
    for (const hip of legs) part(hip, B(10, 18, 12), plate, 3, -14, 0); // Oberschenkelplatten
    for (const hip of legs) part(hip.userData.knee, B(8, 14, 10), plate, 3.5, -10, 0); // Schienbeinschutz
  },
  pilot({ g, head, M, team }) {
    const shell = col(0xd9dcd2, { roughness: 0.45 });
    part(head, S(11.8, 16, 12), shell, -0.6, 2, 0).scale.set(1.05, 1, 1);
    part(head, new THREE.SphereGeometry(12.2, 16, 8, -0.9, 1.8, 0.6, 1.0), col(0x2a1c0a, { metalness: 0.9, roughness: 0.05 }), -0.6, 2, 0); // getöntes Visier
    part(head, Cy(4, 5, 7), col(0x4a5040), 9.5, -4.5, 0).rotation.z = Math.PI / 2; // Atemmaske
    const hose = part(head, Cy(1.3, 1.3, 16), col(0x222222), 6, -11, 3);
    hose.rotation.x = 0.4;
    part(head, B(16, 3, 3), team, -1, 10, 0); // Streifen (Team)
    straps(g, col(0x2a2c24));
    part(g, B(8, 6, 8), col(0x3b3f33), 12, 76, 0); // Gurtschloss
    part(g, B(8, 22, 20), col(0x4a5242), -14, 84, 0); // Fallschirmpaket
  },
  einsatz({ g, head, M, team }) {
    const black = col(0x15161a, { roughness: 0.55 });
    part(head, halfS(11.6), black, -0.5, 1.5, 0).scale.set(1.08, 1.05, 1.02);
    part(head, B(10, 3, 22.6), black, -0.5, 1, 0); // Helmrand
    const shield = part(head, new THREE.SphereGeometry(12.3, 16, 8, -1.0, 2.0, 0.55, 1.35), col(0x9fc4dd, { transparent: true, opacity: 0.35, metalness: 0.3, roughness: 0.05 }), -0.5, 1.5, 0);
    shield.renderOrder = 2;
    part(head, new THREE.TorusGeometry(11.3, 1.2, 6, 20), team, -0.5, 4, 0).rotation.x = Math.PI / 2;
    part(g, B(2, 5, 18), col(0xd8d8d8), 13.2, 88, 0); // Schriftzug-Feld
    part(g, B(10, 8, 12), black, 8, 66, -14); // Holster
  },
  polar({ g, head, arms, M, team }) {
    const parka = col(0xb8322a, { roughness: 0.9 });
    const fur = col(0xe9e1d2, { roughness: 1 });
    part(g, Cy(13, 15, 34, 14), parka, 0, 84, 0).scale.set(1, 1, 1.35); // Parka
    part(g, Cy(15.5, 16, 10, 14), parka, 0, 66, 0).scale.set(1, 1, 1.3);
    part(g, B(2, 30, 3), col(0x222222), 14.5, 82, 0); // Reißverschluss
    part(head, S(12, 16, 12), parka, -2, 1.5, 0); // Kapuze
    const ring = part(head, new THREE.TorusGeometry(8.5, 3, 8, 18), fur, 6.5, 0, 0); // Fellrand
    ring.rotation.y = Math.PI / 2;
    part(head, B(3, 4.5, 13), col(0xe07a1c, { metalness: 0.6, roughness: 0.15 }), 9, 3, 0); // Skibrille
    part(head, B(2, 2, 22), team, 5, 7, 0);
    for (const sh of arms) part(sh, Cy(6, 6, 14), parka, 0, -9, 0);
    part(g, B(3, 6, 30), team, 0, 99, 0); // Team-Kragen
  },
  nomade({ g, head, arms, M, team }) {
    const cloth = col(0xd8c7a3, { roughness: 1 });
    const cloth2 = col(0xa0402e, { roughness: 1 });
    const leather = col(0x5a3c22);
    part(head, S(11, 16, 12), cloth, -0.5, 2.5, 0).scale.set(1.05, 1, 1.05); // Kopftuch
    part(head, B(6, 8, 15), cloth2, 7.5, -3.5, 0); // Gesichtstuch
    part(head, B(3, 3, 12.5), M.goggle, 8.6, 3, 0);
    part(head, new THREE.TorusGeometry(10.7, 1.6, 6, 20), team, -0.5, 6, 0).rotation.x = Math.PI / 2; // Kordel (Team)
    const tail = part(head, B(3, 16, 9), cloth, -10, -8, 0);
    tail.rotation.z = -0.2;
    const cape = part(g, B(3, 46, 30), cloth2, -14, 80, 0); // Umhang
    cape.rotation.z = -0.12;
    straps(g, leather);
    part(g, B(19, 5, 28), leather, 0, 69, 0);
    for (const z of [-6, 6]) part(g, B(5, 7, 5), leather, 11, 70, z);
  },
  sani({ g, head, M, team }) {
    const white = col(0xeceeee, { roughness: 0.5 });
    part(head, halfS(11.2), white, -0.5, 2, 0).scale.set(1.08, 0.95, 1);
    part(head, new THREE.TorusGeometry(10.8, 1.4, 6, 20), team, -0.5, 2.2, 0).rotation.x = Math.PI / 2;
    cross(head, -0.5, 9, 11.3, 6, Math.PI / 2);
    cross(head, -0.5, 9, -11.3, 6, Math.PI / 2);
    cross(head, 10.5, 7, 0, 5);
    part(head, B(3, 4, 14), M.goggle, 8.3, 4.5, 0);
    cross(g, 13.4, 88, 0, 12);
    const bag = new THREE.Group();
    bag.position.set(-4, 70, -15);
    part(bag, B(12, 12, 8), white, 0, 0, 0);
    cross(bag, 0, 0, -4.3, 7, Math.PI / 2);
    g.add(bag);
    part(g, B(12, 20, 18), white, -15, 88, 0); // Sani-Rucksack
    cross(g, -21.3, 90, 0, 10);
  },
  schatten({ g, head, arms, M, team }) {
    const wrap = col(0x17171d, { roughness: 1 });
    part(head, S(10.2, 16, 12), wrap, -0.3, 1, 0).scale.set(1.05, 1.15, 0.98);
    part(head, B(2, 2.4, 11), M.skin, 9.6, 3, 0); // Augenschlitz
    part(head, new THREE.TorusGeometry(10, 1.5, 6, 20), team, -0.3, 6, 0).rotation.x = Math.PI / 2; // Stirnband
    for (const z of [-2, 2]) {
      const t = part(head, B(1.5, 12, 3), team, -11.5, 0, z);
      t.rotation.z = -0.5 + z * 0.08;
    }
    part(g, B(22, 30, 28), wrap, 0, 87, 0);
    part(g, B(20, 5, 29), col(0x5a1d2a), 0, 70, 0); // Schärpe
    const sword = new THREE.Group();
    sword.position.set(-14, 90, 0);
    sword.rotation.x = 0.7;
    part(sword, B(2, 46, 4), col(0x222226), 0, 0, 0); // Scheide
    part(sword, B(2.4, 12, 2.4), col(0x6b2a2a), 0, 29, 0); // Griff
    part(sword, B(3, 2, 8), col(0xb08a3a, { metalness: 0.7, roughness: 0.3 }), 0, 23, 0);
    g.add(sword);
  },
  revolverheld({ g, head, legs, M, team }) {
    const hat = col(0x5b3e24, { roughness: 0.9 });
    const coat = col(0x4a3523, { roughness: 0.95 });
    part(head, Cy(17, 17, 1.4, 20), hat, -0.5, 8, 0); // Krempe
    part(head, Cy(8.5, 10, 9, 16), hat, -0.5, 13, 0);
    part(head, Cy(10.1, 10.1, 2.2, 16), team, -0.5, 9.8, 0); // Hutband (Team)
    part(head, B(7, 7, 15), col(0xa3261e, { roughness: 1 }), 6.5, -4.5, 0); // Halstuch
    part(g, B(24, 32, 30), coat, 0, 87, 0); // Mantel
    for (const z of [-7, 7]) part(g, B(2, 28, 7), col(0x3a2a1b), 12.2, 87, z * 1.1); // Revers
    const tail = part(g, B(4, 40, 28), coat, -11, 50, 0); // Mantelschoß
    tail.rotation.z = -0.08;
    part(g, B(19, 5, 28), col(0x2a1c10), 0, 69, 0); // Patronengurt
    for (let i = -3; i <= 3; i++) part(g, B(1.5, 3.5, 1.5), col(0xc9a13b, { metalness: 0.8, roughness: 0.3 }), 9.8, 69, i * 3.3);
    part(g, B(8, 12, 5), col(0x2a1c10), 4, 63, 15.5); // Holster
  },
  raumfahrer({ g, head, arms, M, team }) {
    const suit = col(0xeceef1, { roughness: 0.6 });
    part(g, B(24, 30, 30), suit, 0, 88, 0);
    part(g, B(4, 10, 14), col(0x2c3440), 12.5, 86, 0); // Steuerpanel
    for (const [z, c] of [[-4, 0x3ad15a], [0, 0xe8c12a], [4, 0xd13a3a]]) part(g, B(1, 2, 2), col(c, { emissive: c, emissiveIntensity: 0.6 }), 14.6, 88, z);
    part(g, B(14, 30, 26), suit, -17, 90, 0); // Lebenserhaltung
    part(g, B(2, 6, 18), team, -24.2, 96, 0);
    for (const z of [-7, 7]) part(g, Cy(3, 3, 22), col(0x9aa3ad, { metalness: 0.7, roughness: 0.3 }), -24, 86, z);
    part(head, Cy(10, 11, 4, 16), col(0xb7bec7, { metalness: 0.7, roughness: 0.3 }), 0, -9, 0); // Halsring
    const glass = part(head, S(14, 20, 16), col(0xbfe2ff, { transparent: true, opacity: 0.25, metalness: 0.4, roughness: 0.02 }), 0, 1.5, 0);
    glass.renderOrder = 2;
    part(head, new THREE.SphereGeometry(14.3, 16, 8, -0.8, 1.6, 0.35, 0.8), col(0xd4a52a, { metalness: 1, roughness: 0.1, transparent: true, opacity: 0.75 }), 0, 1.5, 0); // Goldvisier
    part(head, new THREE.TorusGeometry(13.9, 1, 6, 24), team, 0, -4, 0).rotation.x = Math.PI / 2;
    for (const sh of arms) part(sh, Cy(6, 6, 3), team, 0, -2, 0);
  },
  taucher({ g, head, M, team }) {
    const neo = col(0x111417, { roughness: 0.4 });
    part(head, S(10.2, 16, 12), neo, -0.4, 1.2, 0).scale.set(1.05, 1.12, 0.98); // Neoprenhaube
    part(head, B(5, 8, 15), col(0x1b1f24), 8.4, 2.5, 0); // Maskenrahmen
    part(head, B(1, 6, 12), col(0x9ad0ea, { transparent: true, opacity: 0.55, metalness: 0.4, roughness: 0.05 }), 11, 2.5, 0);
    part(head, Cy(1.4, 1.4, 22), col(0xe0c21c), 3, 8, 8.5); // Schnorchel
    part(head, B(2, 3, 22), team, -1, 7, 0);
    part(g, B(22, 30, 28), neo, 0, 87, 0);
    part(g, B(2, 30, 3), team, 11.5, 87, 0);
    straps(g, col(0x2a2d30));
    part(g, Cy(7, 7, 34, 14), col(0xe0c21c, { metalness: 0.5, roughness: 0.35 }), -17, 88, 0); // Pressluftflasche
    part(g, S(7, 12, 8), col(0xe0c21c, { metalness: 0.5, roughness: 0.35 }), -17, 105, 0);
    part(g, Cy(2.5, 2.5, 5), col(0x9aa3ad, { metalness: 0.8 }), -17, 112, 0);
    part(g, B(19, 5, 28), col(0x2a2d30), 0, 69, 0);
    for (const z of [-9, 0, 9]) part(g, B(5, 5, 5), col(0x5a5f66, { metalness: 0.6 }), 9, 69, z); // Bleigewichte
  },
  offizier({ g, head, arms, M, team }) {
    const uni = col(0x46523a, { roughness: 0.8 });
    const gold = col(0xd2a83a, { metalness: 0.85, roughness: 0.3 });
    part(g, B(23, 30, 29), uni, 0, 88, 0); // Uniformjacke
    part(g, B(19, 5, 28), col(0x2a1c10, { roughness: 0.4 }), 0, 69, 0); // Koppel
    part(g, B(2, 4, 5), gold, 10.5, 69, 0);
    for (let i = 0; i < 4; i++) part(g, B(1.2, 1.4, 1.4), gold, 11.8, 78 + i * 5, 0); // Knöpfe
    for (const [z, c] of [[-10, 0xc4231c], [-7, 0x2a5bd1], [-4, 0xe8c12a]]) part(g, B(1, 3, 2.6), col(c), 11.9, 96, z); // Ordensspange
    part(g, S(1.8, 8, 6), gold, 12, 91, -7);
    part(head, Cy(11, 10, 5, 18), uni, -0.5, 8.5, 0).scale.set(1.05, 1, 1); // Schirmmütze
    part(head, Cy(11.8, 11.8, 2, 18), col(0x26301e), -0.5, 11.5, 0);
    part(head, Cy(10.3, 10.3, 2, 18), team, -0.5, 7, 0); // Mützenband (Team)
    const visor = part(head, new THREE.CylinderGeometry(6, 6, 1, 14, 1, false, 0, Math.PI), col(0x111111, { roughness: 0.2 }), 7, 6.2, 0);
    visor.scale.set(1.2, 1, 1.7);
    part(head, S(1.6, 8, 6), gold, 10.5, 9.5, 0); // Abzeichen
    for (const sh of arms) part(sh, B(10, 2, 5), gold, 0, 1, 0); // Schulterstücke
  },
};

// Liefert { group, legs:[l,r], arms:[l,r], gunHolder }
export function buildSoldier(skin, teamColor) {
  const M = skinMaterials(skin);
  const team = mat("team_" + teamColor, () => new THREE.MeshStandardMaterial({ color: teamColor, emissive: teamColor, emissiveIntensity: 0.35, roughness: 0.6 }));
  const g = new THREE.Group();

  // Beine (Drehpunkt an der Hüfte)
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(0, 62, side * 8);
    part(hip, new THREE.CapsuleGeometry(6.2, 22, 4, 8), M.camo, 0, -15, 0); // Oberschenkel
    const knee = new THREE.Group();
    knee.position.set(0, -31, 0);
    part(knee, new THREE.CapsuleGeometry(5.4, 20, 4, 8), M.camo, 0, -12, 0); // Unterschenkel
    part(knee, new THREE.BoxGeometry(17, 8, 11), M.boot, 3, -27, 0); // Stiefel
    part(knee, new THREE.BoxGeometry(5, 6, 9), M.pouch, 5.5, 0, 0); // Knieschoner
    hip.add(knee);
    hip.userData.knee = knee;
    g.add(hip);
    legs.push(hip);
  }
  // Becken + Gürtel
  part(g, new THREE.BoxGeometry(17, 12, 26), M.camo, 0, 64, 0);
  part(g, new THREE.BoxGeometry(18, 4, 27), M.boot, 0, 69, 0);
  // Oberkörper
  part(g, new THREE.CapsuleGeometry(11, 18, 4, 10), M.camo, 0, 86, 0).scale.set(1, 1, 1.35);
  const model = (SKINS[skin] && SKINS[skin].model) || null;
  const F = MODEL_FLAGS[model] || {};
  // Plattenträger-Weste mit Magazintaschen
  if (!F.noVest) {
    part(g, new THREE.BoxGeometry(24, 30, 30), M.vest, 0.5, 88, 0);
    for (const z of [-8, 0, 8]) part(g, new THREE.BoxGeometry(5, 9, 6.5), M.pouch, 13, 80, z);
  }
  part(g, new THREE.BoxGeometry(4, 6, 12), team, F.noVest ? 11 : 13, 96, 0); // Team-Patch vorne
  if (!F.noPack) part(g, new THREE.BoxGeometry(12, 26, 22), M.pouch, -16, 88, 0); // Rucksack
  // Hals + Kopf
  part(g, new THREE.CylinderGeometry(5, 5.5, 8, 10), M.skin, 0, 103, 0);
  const head = new THREE.Group();
  head.position.set(0, 113, 0);
  part(head, new THREE.SphereGeometry(9, 16, 12), M.skin, 0, 0, 0).scale.set(1.05, 1.15, 0.95);
  if (!F.noHelmet) {
    part(head, new THREE.SphereGeometry(11.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.helmet, -0.5, 2, 0).scale.set(1.08, 0.95, 1);
    part(head, new THREE.TorusGeometry(10.8, 1.4, 6, 20), team, -0.5, 2.2, 0).rotation.x = Math.PI / 2; // Helmband (Team)
    part(head, new THREE.BoxGeometry(3, 4, 14), M.goggle, 8.3, 4.5, 0); // Brille
    part(head, new THREE.BoxGeometry(4, 3, 4), M.pouch, 2, 12, 0); // NVG-Halterung
  }
  g.add(head);

  // Arme in Anschlag-Haltung (Waffe vorne)
  const arms = [];
  for (const side of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(0, 96, side * 15);
    const upper = part(sh, new THREE.CapsuleGeometry(4.6, 16, 4, 8), M.camo, 0, -11, 0);
    const elbow = new THREE.Group();
    elbow.position.set(0, -22, 0);
    part(elbow, new THREE.CapsuleGeometry(4, 15, 4, 8), M.camo, 0, -9, 0);
    part(elbow, new THREE.SphereGeometry(4.2, 8, 6), M.glove, 0, -21, 0);
    sh.add(elbow);
    part(sh, new THREE.BoxGeometry(6, 3, 7), team, 0, -6, side * 0.5); // Armbinde (Team)
    // Haltung: rechte Hand am Griff, linke am Handschutz
    if (side === 1) { sh.rotation.set(0.25, 0, 0.9); elbow.rotation.set(-0.35, 0, 0.9); }
    else { sh.rotation.set(-0.45, 0, 1.15); elbow.rotation.set(0.6, 0, 0.5); }
    g.add(sh);
    arms.push(sh);
  }
  if (model && MODELS[model]) MODELS[model]({ g, head, arms, legs, M, team, skin });
  const gunHolder = new THREE.Group();
  gunHolder.position.set(18, 80, 5);
  g.add(gunHolder);
  g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  return { group: g, legs, arms, head, gunHolder };
}

// Ego-Ansicht: Ärmel im Skin-Tarnmuster
export function sleeveMaterial(skin) {
  return skinMaterials(skin).camo;
}
