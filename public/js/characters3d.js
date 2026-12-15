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
  // Plattenträger-Weste mit Magazintaschen
  part(g, new THREE.BoxGeometry(24, 30, 30), M.vest, 0.5, 88, 0);
  for (const z of [-8, 0, 8]) part(g, new THREE.BoxGeometry(5, 9, 6.5), M.pouch, 13, 80, z);
  part(g, new THREE.BoxGeometry(4, 6, 12), team, 13, 96, 0); // Team-Patch vorne
  part(g, new THREE.BoxGeometry(12, 26, 22), M.pouch, -16, 88, 0); // Rucksack
  // Hals + Kopf
  part(g, new THREE.CylinderGeometry(5, 5.5, 8, 10), M.skin, 0, 103, 0);
  const head = new THREE.Group();
  head.position.set(0, 113, 0);
  part(head, new THREE.SphereGeometry(9, 16, 12), M.skin, 0, 0, 0).scale.set(1.05, 1.15, 0.95);
  part(head, new THREE.SphereGeometry(11.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.helmet, -0.5, 2, 0).scale.set(1.08, 0.95, 1);
  part(head, new THREE.TorusGeometry(10.8, 1.4, 6, 20), team, -0.5, 2.2, 0).rotation.x = Math.PI / 2; // Helmband (Team)
  part(head, new THREE.BoxGeometry(3, 4, 14), M.goggle, 8.3, 4.5, 0); // Brille
  part(head, new THREE.BoxGeometry(4, 3, 4), M.pouch, 2, 12, 0); // NVG-Halterung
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
