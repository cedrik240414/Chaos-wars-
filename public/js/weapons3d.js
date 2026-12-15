// Realistisch aufgebaute Waffenmodelle aus einfachen Formen. Lauf zeigt nach -Z.
// Einheit: Spiel-Pixel (ca. 72 px = 1 m).
import * as THREE from "../vendor/three.min.js";
import { camoTexture, sleeveMaterial } from "./characters3d.js";
import { WEAPONS } from "./sim.js";
import { CAMOS } from "./skins.js";

const M = {};
function mats() {
  if (M.steel) return M;
  M.steel = new THREE.MeshStandardMaterial({ color: 0x4a4e55, metalness: 0.45, roughness: 0.42 });
  M.dark = new THREE.MeshStandardMaterial({ color: 0x26282c, metalness: 0.3, roughness: 0.6 });
  M.poly = new THREE.MeshStandardMaterial({ color: 0x3d3f3a, metalness: 0.05, roughness: 0.75 });
  M.tan = new THREE.MeshStandardMaterial({ color: 0x8b7a5a, metalness: 0.1, roughness: 0.8 });
  M.olive = new THREE.MeshStandardMaterial({ color: 0x4d5536, metalness: 0.1, roughness: 0.75 });
  M.wood = new THREE.MeshStandardMaterial({ color: 0x6b4122, metalness: 0.05, roughness: 0.6 });
  M.chrome = new THREE.MeshStandardMaterial({ color: 0xc4c8cc, metalness: 0.6, roughness: 0.25 });
  M.brass = new THREE.MeshStandardMaterial({ color: 0xb08d3a, metalness: 0.8, roughness: 0.35 });
  M.glass = new THREE.MeshStandardMaterial({ color: 0x5ac8ff, metalness: 0.2, roughness: 0.05, emissive: 0x0a3550 });
  M.red = new THREE.MeshBasicMaterial({ color: 0xff2020 });
  M.glove = new THREE.MeshStandardMaterial({ color: 0x2c2a26, roughness: 0.9 });
  M.sleeve = new THREE.MeshStandardMaterial({ color: 0x4a4f3c, roughness: 0.9 });
  M.green = new THREE.MeshStandardMaterial({ color: 0x3c4a2a, roughness: 0.7 });
  M.white = new THREE.MeshStandardMaterial({ color: 0xf0f0ec, roughness: 0.6 });
  return M;
}

function box(g, w, h, d, mat, x = 0, y = 0, z = 0, rx = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.x = rx;
  g.add(m);
  return m;
}
function cyl(g, r1, r2, len, mat, x = 0, y = 0, z = 0, seg = 12, axis = "z") {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg), mat);
  m.position.set(x, y, z);
  if (axis === "z") m.rotation.x = Math.PI / 2;
  if (axis === "x") m.rotation.z = Math.PI / 2;
  g.add(m);
  return m;
}

// Liefert { group, muzzle: Vector3, sightY } – sightY = Höhe der Visierlinie über dem Ursprung
export function buildWeapon(id, camo = "standard") {
  // Varianten: Grundmodell, etwas längerer/kürzerer Lauf je nach Variante
  const W = WEAPONS[id];
  if (W && W.base && W.base !== id) {
    const r = buildWeapon(W.base, camo);
    const n = Number(id.split("_")[1]) || 0;
    const len = 0.9 + ((n * 7) % 5) * 0.05;
    r.group.scale.z = len;
    r.muzzle.z *= len;
    return r;
  }
  const m = mats();
  const g = new THREE.Group();
  let muzzle = new THREE.Vector3(0, 0, -40), sightY = 3;
  switch (id) {
    case "ar": {
      box(g, 4.2, 5, 22, m.steel, 0, 0, -2); // Gehäuse
      box(g, 4.6, 4.6, 17, m.poly, 0, 0.2, -20); // Handschutz
      for (let i = 0; i < 6; i++) box(g, 4.8, 0.6, 1.2, m.dark, 0, 2.7, -13 - i * 2.6); // Picatinny
      cyl(g, 0.8, 0.8, 14, m.steel, 0, 0.6, -34);
      box(g, 1.8, 1.8, 3, m.dark, 0, 0.6, -41); // Mündungsbremse
      box(g, 3.4, 9, 4.2, m.poly, 0, -6.2, -7, 0.18); // Magazin
      box(g, 3.2, 6, 3.4, m.poly, 0, -12, -5.3, 0.35);
      box(g, 3, 7, 3.4, m.poly, 0, -5, 5, -0.28); // Griff
      box(g, 3.6, 3, 12, m.poly, 0, -0.4, 14); // Schaft
      box(g, 3.8, 6.4, 3, m.poly, 0, -1.4, 20);
      box(g, 3.4, 3.2, 6, m.dark, 0, 4.2, -3); // Rotpunktvisier
      box(g, 2.6, 2.4, 0.3, m.glass, 0, 4.6, -6.1);
      const dot = box(g, 0.25, 0.25, 0.2, m.red, 0, 4.6, -3);
      sightY = 4.6; muzzle.set(0, 0.6, -43);
      break;
    }
    case "smg": {
      box(g, 4, 5, 16, m.steel, 0, 0, -4);
      box(g, 4.2, 4.2, 7, m.poly, 0, 0, -15);
      cyl(g, 0.7, 0.7, 6, m.steel, 0, 0.5, -21);
      cyl(g, 1.4, 1.4, 6, m.dark, 0, 0.5, -26); // Schalldämpfer
      box(g, 2.6, 11, 3, m.poly, 0, -7.5, -8, 0.05); // langes Magazin
      box(g, 3, 6.5, 3.2, m.poly, 0, -5, 3, -0.25);
      box(g, 1, 1, 12, m.steel, 1.4, -0.5, 9); // Klappschaft
      box(g, 1, 1, 12, m.steel, -1.4, -0.5, 9);
      box(g, 3.6, 5, 1.2, m.steel, 0, -1, 15);
      box(g, 0.8, 2, 1, m.steel, 0, 3.4, -14); // Kimme/Korn
      box(g, 2.4, 1.6, 1, m.steel, 0, 3.2, 2);
      sightY = 3.9; muzzle.set(0, 0.5, -29.5);
      break;
    }
    case "shotgun": {
      box(g, 4, 5, 16, m.steel, 0, 0, -1);
      cyl(g, 1.1, 1.1, 36, m.steel, 0, 1.4, -26); // Lauf
      cyl(g, 1.1, 1.1, 26, m.dark, 0, -1.4, -21); // Röhrenmagazin
      cyl(g, 2.2, 2.2, 10, m.wood, 0, -1.4, -18); // Pumpe
      box(g, 3, 6.5, 3.2, m.wood, 0, -5, 6, -0.4);
      box(g, 3.4, 4, 16, m.wood, 0, -1.8, 14, -0.12); // Holzschaft
      box(g, 3.6, 6.5, 2, m.dark, 0, -2.8, 22, -0.12);
      cyl(g, 0.5, 0.5, 1.2, m.brass, 0, 3, -42, 8, "y"); // Perlkorn
      sightY = 3.4; muzzle.set(0, 1.4, -44);
      break;
    }
    case "sniper": {
      box(g, 3.8, 4.6, 22, m.steel, 0, 0, -2);
      cyl(g, 1, 0.85, 44, m.steel, 0, 0.6, -35); // langer Lauf
      box(g, 2.4, 2.4, 4, m.dark, 0, 0.6, -58);
      cyl(g, 2.3, 2.3, 20, m.dark, 0, 6.2, -3); // Zielfernrohr
      cyl(g, 3.2, 2.3, 5, m.dark, 0, 6.2, -15);
      cyl(g, 2.9, 2.3, 4, m.dark, 0, 6.2, 8.5);
      cyl(g, 2.8, 2.8, 0.3, m.glass, 0, 6.2, -17.6);
      box(g, 1.5, 3, 2, m.dark, 0, 3.4, -9); box(g, 1.5, 3, 2, m.dark, 0, 3.4, 3);
      cyl(g, 0.6, 0.6, 5, m.chrome, 3.5, 1.5, 4, 8, "x"); // Kammerstängel
      box(g, 4.2, 6, 30, m.olive, 0, -2.4, 4); // Schaft
      box(g, 4.4, 8, 4, m.olive, 0, -3.4, 20);
      box(g, 3, 7, 3.6, m.olive, 0, -6.5, 6, -0.3);
      box(g, 3, 5, 4, m.dark, 0, -5, -6); // Magazin
      cyl(g, 0.5, 0.5, 9, m.dark, 1.5, -5, -26, 6, "y"); // Zweibein
      cyl(g, 0.5, 0.5, 9, m.dark, -1.5, -5, -26, 6, "y");
      sightY = 6.2; muzzle.set(0, 0.6, -60);
      break;
    }
    case "lmg": {
      box(g, 5, 6.5, 26, m.steel, 0, 0, -2); // Gehäuse
      box(g, 5.4, 2, 14, m.dark, 0, 3.8, -4); // Deckel
      cyl(g, 1.3, 1.3, 26, m.steel, 0, 0.6, -28); // schwerer Lauf
      box(g, 3.5, 3.5, 4, m.dark, 0, 0.6, -42);
      box(g, 1.2, 4, 1.2, m.dark, 0, 2.8, -36); // Tragegriff
      box(g, 1.2, 1.2, 10, m.dark, 0, 5, -33);
      box(g, 9, 9, 9, m.olive, -1, -6, -4); // Munitionskasten
      box(g, 1.5, 3, 4, m.brass, 2.5, 0, -9); // Gurt
      box(g, 3, 7, 3.4, m.poly, 0, -5.5, 5, -0.28);
      box(g, 4, 4, 13, m.poly, 0, -0.5, 16);
      box(g, 4.2, 7, 3, m.poly, 0, -1.6, 23);
      cyl(g, 0.5, 0.5, 10, m.dark, 1.6, -5, -32, 6, "y"); // Zweibein
      cyl(g, 0.5, 0.5, 10, m.dark, -1.6, -5, -32, 6, "y");
      box(g, 0.8, 2.2, 1, m.dark, 0, 6, 2);
      sightY = 6.2; muzzle.set(0, 0.6, -44);
      break;
    }
    case "dmr": {
      box(g, 4, 5, 22, m.steel, 0, 0, -2);
      box(g, 4.4, 4.4, 18, m.tan, 0, 0.2, -20); // Handschutz
      cyl(g, 0.9, 0.9, 20, m.steel, 0, 0.6, -36);
      box(g, 2, 2, 4, m.dark, 0, 0.6, -47);
      box(g, 3.2, 7, 4.2, m.dark, 0, -5.4, -6, 0.1); // gerades 10er-Magazin
      box(g, 3, 7, 3.4, m.tan, 0, -5, 5, -0.28);
      box(g, 3.8, 4.4, 14, m.tan, 0, -0.6, 15);
      box(g, 4, 7, 3, m.tan, 0, -1.6, 22);
      cyl(g, 1.8, 1.8, 14, m.dark, 0, 5.4, -3); // Zielfernrohr (kurz)
      cyl(g, 2.4, 1.8, 3.5, m.dark, 0, 5.4, -11);
      cyl(g, 2.2, 2.2, 0.3, m.glass, 0, 5.4, -12.8);
      box(g, 1.4, 2.6, 2, m.dark, 0, 3.2, -6); box(g, 1.4, 2.6, 2, m.dark, 0, 3.2, 1);
      sightY = 5.4; muzzle.set(0, 0.6, -49);
      break;
    }
    case "pistol": {
      box(g, 3, 3.6, 16, m.steel, 0, 1.6, -5); // Schlitten
      for (let i = 0; i < 5; i++) box(g, 3.1, 2.6, 0.4, m.dark, 0, 1.8, 0.5 + i * 0.8);
      box(g, 2.8, 2.2, 12, m.poly, 0, -1, -6); // Rahmen
      box(g, 2.8, 8, 4, m.poly, 0, -5, 1.5, -0.22); // Griff
      box(g, 0.8, 2.6, 3.5, m.poly, 0, -2.8, -3.2); // Abzugsbügel
      box(g, 0.6, 1, 0.8, m.dark, 0, 3.8, -12); box(g, 2.2, 1, 0.8, m.dark, 0, 3.8, 2);
      sightY = 4.3; muzzle.set(0, 1.6, -14);
      break;
    }
    case "revolver": {
      cyl(g, 1, 1, 16, m.chrome, 0, 1.6, -11); // Lauf
      box(g, 1.4, 1.2, 14, m.chrome, 0, 2.8, -11); // Laufschiene
      cyl(g, 2.6, 2.6, 4.4, m.chrome, 0, 0.6, -1.5, 6); // Trommel
      box(g, 3, 5, 7, m.chrome, 0, 0.8, 2.5);
      box(g, 3, 8, 3.8, m.wood, 0, -4.6, 5, -0.4); // Holzgriff
      box(g, 0.8, 1.6, 0.6, m.chrome, 0, 3.8, -18.5);
      sightY = 4.2; muzzle.set(0, 1.6, -19.5);
      break;
    }
    case "knife": {
      box(g, 0.5, 3.2, 15, m.chrome, 0, 0.6, -10); // Klinge
      box(g, 0.6, 1.2, 15, m.steel, 0, 2.2, -10);
      box(g, 3.6, 1.2, 1.2, m.steel, 0, 0, -2); // Parierstange
      box(g, 2.4, 2.8, 10, m.dark, 0, 0, 4); // Griff
      muzzle.set(0, 0, -18);
      break;
    }
    case "axe": {
      box(g, 2.6, 2.6, 34, m.wood, 0, 0, -6); // Stiel
      box(g, 1.2, 9, 8, m.steel, 0, 3, -22); // Kopf
      box(g, 0.6, 12, 2, m.chrome, 0, 3, -26.5); // Schneide
      muzzle.set(0, 0, -26);
      break;
    }
    case "grenade": {
      const s = new THREE.Mesh(new THREE.SphereGeometry(4, 14, 10), m.green);
      s.scale.set(1, 1.2, 1);
      g.add(s);
      box(g, 1.6, 3, 1.6, m.steel, 0, 5, 0);
      box(g, 1, 0.8, 7, m.steel, 0, 5, 3); // Bügel
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.3, 6, 12), m.chrome);
      ring.position.set(1.8, 5.5, -1);
      g.add(ring);
      muzzle.set(0, 0, -5);
      break;
    }
    case "bullpup": {
      // Magazin hinter dem Griff, kompakter langer Körper, Tragegriff-Optik
      box(g, 4.6, 7, 30, m.olive, 0, 0, 2); // Gehäuse
      box(g, 4.2, 4, 10, m.olive, 0, 0.6, -17); // Vorderteil
      cyl(g, 0.8, 0.8, 12, m.steel, 0, 0.8, -28);
      box(g, 2, 2, 3, m.dark, 0, 0.8, -35);
      box(g, 3.6, 10, 4.4, m.poly, 0, -7, 10, 0.12); // Magazin hinten
      box(g, 3, 7, 3.4, m.poly, 0, -6, -6, -0.25); // Griff vorne
      box(g, 3.8, 3, 6, m.olive, 0, -4.5, -10); // Abzugsschutz
      box(g, 4, 8, 3, m.poly, 0, -1, 17.5); // Schaftkappe
      box(g, 2.4, 3, 12, m.dark, 0, 5, -4); // Optik-Träger
      cyl(g, 1.8, 1.8, 9, m.dark, 0, 6.8, -4); // Optik
      cyl(g, 1.7, 1.7, 0.3, m.glass, 0, 6.8, -8.6);
      sightY = 6.8; muzzle.set(0, 0.8, -37);
      break;
    }
    case "carbine": {
      // klassischer Karabiner mit Holzschaft
      box(g, 3.6, 4.4, 16, m.steel, 0, 0.6, -2);
      cyl(g, 0.8, 0.8, 30, m.steel, 0, 1.2, -24);
      box(g, 3.8, 4.6, 34, m.wood, 0, -0.6, -8); // Holzvorderschaft
      box(g, 3.6, 5, 16, m.wood, 0, -1.8, 15, -0.14); // Kolben
      box(g, 3.8, 7, 2, m.dark, 0, -3, 23, -0.14);
      box(g, 2.8, 6, 3, m.dark, 0, -4.5, -3, 0.1); // kurzes Magazin
      box(g, 0.6, 2.4, 0.8, m.steel, 0, 3.3, -36); // Korn
      box(g, 2, 1.6, 1.4, m.steel, 0, 3.2, 1); // Kimme
      cyl(g, 0.5, 0.5, 4, m.chrome, 2.8, 1.8, 3, 8, "x"); // Spannhebel
      sightY = 3.8; muzzle.set(0, 1.2, -39);
      break;
    }
    case "battle": {
      // schweres Kampfgewehr mit großem Magazin und Zweibein
      box(g, 4.6, 6, 24, m.steel, 0, 0, -2);
      box(g, 5, 5.4, 18, m.tan, 0, 0, -21); // Handschutz
      for (let i = 0; i < 5; i++) box(g, 5.2, 0.6, 1.2, m.dark, 0, 3, -14 - i * 3);
      cyl(g, 0.95, 0.95, 14, m.steel, 0, 0.6, -36);
      box(g, 2.4, 2.4, 4, m.dark, 0, 0.6, -44); // Feuerdämpfer
      box(g, 3.6, 10, 5, m.poly, 0, -7, -8, 0.12); // Magazin
      box(g, 3, 7, 3.4, m.poly, 0, -5, 5, -0.28);
      box(g, 4, 6, 14, m.tan, 0, -1, 16); // Schaft
      box(g, 3.4, 3.6, 7, m.dark, 0, 4.6, -3); // Optik
      cyl(g, 1.6, 1.6, 0.3, m.glass, 0, 4.8, -6.7);
      cyl(g, 0.45, 0.45, 9, m.dark, 1.6, -5, -26, 6, "y");
      cyl(g, 0.45, 0.45, 9, m.dark, -1.6, -5, -26, 6, "y");
      sightY = 4.8; muzzle.set(0, 0.6, -46);
      break;
    }
    case "autoshotgun": {
      // Automatik-Schrotflinte mit Trommelmagazin
      box(g, 4.4, 6, 20, m.dark, 0, 0, -2);
      cyl(g, 1.3, 1.3, 22, m.steel, 0, 1.4, -22);
      box(g, 4.6, 4.6, 14, m.poly, 0, -0.6, -18);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 4, 18), m.poly);
      drum.rotation.z = Math.PI / 2; drum.position.set(0, -7, -6); g.add(drum); // Trommel
      box(g, 3, 7, 3.4, m.poly, 0, -5.5, 6, -0.3);
      box(g, 3.8, 5, 14, m.poly, 0, -1, 15);
      box(g, 4, 7, 2, m.dark, 0, -1.6, 22);
      box(g, 2.6, 1.4, 1.4, m.red, 0, 3.4, -31); // Leuchtkorn
      sightY = 3.8; muzzle.set(0, 1.4, -34);
      break;
    }
    case "antimat": {
      // großes Anti-Material-Gewehr mit Mündungsbremse
      box(g, 5, 6, 30, m.dark, 0, 0, 0);
      cyl(g, 1.4, 1.2, 50, m.steel, 0, 0.8, -40);
      box(g, 5, 3.4, 7, m.steel, 0, 0.8, -67); // Mündungsbremse
      box(g, 5.4, 1, 6, m.dark, 0, 0.8, -67);
      cyl(g, 3, 3, 24, m.dark, 0, 8, -2); // großes Zielfernrohr
      cyl(g, 4, 3, 6, m.dark, 0, 8, -16);
      cyl(g, 3.6, 3, 4, m.dark, 0, 8, 12);
      cyl(g, 3.6, 3.6, 0.3, m.glass, 0, 8, -19.2);
      box(g, 2, 4, 2.4, m.dark, 0, 4.5, -8); box(g, 2, 4, 2.4, m.dark, 0, 4.5, 5);
      box(g, 4, 12, 5, m.dark, 0, -8, -6); // Magazin
      box(g, 3.2, 8, 3.8, m.poly, 0, -6.5, 8, -0.3);
      box(g, 4.4, 8, 18, m.poly, 0, -1.5, 22); // Schaft
      box(g, 4.6, 10, 2.4, m.dark, 0, -2, 31);
      cyl(g, 0.7, 0.7, 12, m.dark, 2, -6, -32, 6, "y"); // Zweibein
      cyl(g, 0.7, 0.7, 12, m.dark, -2, -6, -32, 6, "y");
      sightY = 8; muzzle.set(0, 0.8, -71);
      break;
    }
    case "pdw": {
      // sehr kompakte PDW mit Magazin im Griff-Bereich oben
      box(g, 4.6, 7, 20, m.poly, 0, 0, -2);
      box(g, 3.6, 1.4, 16, m.dark, 0, 4.2, -4); // Magazin oben
      cyl(g, 0.8, 0.8, 6, m.steel, 0, 0.6, -15);
      box(g, 3, 7, 3.4, m.poly, 0, -6, 1, -0.2);
      box(g, 3, 5, 3, m.poly, 0, -5, -8); // vorderer Griff
      box(g, 4, 6, 3, m.poly, 0, -0.5, 9.5); // Schaftkappe
      box(g, 3, 2.6, 4, m.dark, 0, 6.4, -2); // Rotpunkt
      box(g, 2.2, 2, 0.3, m.glass, 0, 6.8, -4.1);
      sightY = 6.8; muzzle.set(0, 0.6, -18.5);
      break;
    }
    case "mpistol": {
      // Automatikpistole mit langem Magazin und Mündungskompensator
      box(g, 3, 3.6, 15, m.dark, 0, 1.6, -5);
      box(g, 3.2, 3, 4, m.steel, 0, 1.6, -14); // Kompensator
      box(g, 2.8, 2.2, 11, m.poly, 0, -1, -5);
      box(g, 2.8, 8, 4, m.poly, 0, -5, 1.5, -0.22);
      box(g, 2.4, 7, 3, m.dark, 0, -11, 2.8, -0.22); // langes Magazin
      box(g, 0.8, 2.6, 3.5, m.poly, 0, -2.8, -3.2);
      box(g, 0.6, 1, 0.8, m.dark, 0, 3.8, -11); box(g, 2.2, 1, 0.8, m.dark, 0, 3.8, 2);
      sightY = 4.3; muzzle.set(0, 1.6, -16.5);
      break;
    }
    case "magnum": {
      // große, kantige Pistole
      box(g, 3.6, 4.6, 20, m.chrome, 0, 1.8, -6); // Schlitten
      box(g, 3.4, 1.2, 17, m.chrome, 0, 4.6, -6); // Schiene
      for (let i = 0; i < 6; i++) box(g, 3.7, 3, 0.4, m.steel, 0, 2, 0.5 + i * 0.8);
      box(g, 3.4, 2.6, 14, m.steel, 0, -1.2, -6);
      box(g, 3.2, 9, 4.6, m.dark, 0, -5.6, 2, -0.2); // Griff
      box(g, 0.9, 3, 4, m.steel, 0, -3, -3.5);
      box(g, 0.7, 1.4, 0.8, m.dark, 0, 5.6, -15); box(g, 2.4, 1.2, 0.8, m.dark, 0, 5.5, 2.5);
      sightY = 6; muzzle.set(0, 1.8, -16.5);
      break;
    }
    case "sawedoff": {
      // abgesägte Doppelflinte
      cyl(g, 1.3, 1.3, 16, m.steel, 0.9, 1.4, -12);
      cyl(g, 1.3, 1.3, 16, m.steel, -0.9, 1.4, -12);
      box(g, 3.6, 3, 9, m.wood, 0, -0.8, -9); // Vorderschaft
      box(g, 3.4, 4.4, 6, m.steel, 0, 0.8, -1); // Verschluss
      box(g, 3, 8, 4, m.wood, 0, -4.4, 4, -0.5); // Pistolengriff
      cyl(g, 0.5, 0.5, 2, m.chrome, 0, 3.6, 1, 6, "x"); // Hähne
      sightY = 3.6; muzzle.set(0, 1.4, -20.5);
      break;
    }
    case "sword": {
      box(g, 0.6, 5, 40, m.chrome, 0, 0, -26); // Klinge
      box(g, 0.7, 1.4, 40, m.steel, 0, 0, -26); // Hohlkehle
      box(g, 0.6, 2.6, 4, m.chrome, 0, 0, -47.5); // Spitze
      box(g, 2, 11, 2, m.brass, 0, 0, -5); // Parierstange
      box(g, 2.6, 2.6, 10, m.dark, 0, 0, 1); // Griff
      const pom = new THREE.Mesh(new THREE.SphereGeometry(1.8, 10, 8), m.brass);
      pom.position.set(0, 0, 7); g.add(pom); // Knauf
      muzzle.set(0, 0, -48);
      break;
    }
    case "hammer": {
      cyl(g, 1.3, 1.3, 40, m.wood, 0, 0, -8); // Stiel
      box(g, 7, 17, 8, m.steel, 0, 0, -30); // Kopf (quer zum Stiel)
      box(g, 2.8, 2.8, 8, m.dark, 0, 0, 10); // Griffband
      muzzle.set(0, 0, -34);
      break;
    }
    case "baton": {
      cyl(g, 1.1, 1.3, 30, m.dark, 0, 0, -10);
      cyl(g, 1.4, 1.4, 9, m.poly, 0, 0, 7); // Griff
      cyl(g, 0.8, 0.8, 6, m.dark, 0, -3, 4, 6, "y"); // Quergriff (Tonfa)
      muzzle.set(0, 0, -25);
      break;
    }
    case "impact": {
      // Aufschlaggranate: Zylinder mit Kontaktzünder
      cyl(g, 3.6, 3.6, 9, m.olive, 0, 0, 0, 14, "y");
      cyl(g, 3.8, 3.8, 1.2, m.brass, 0, 3, 0, 14, "y");
      cyl(g, 1.8, 2.4, 3, m.red, 0, 6, 0, 12, "y"); // Zünderkappe
      muzzle.set(0, 0, -5);
      break;
    }
    case "bandage": {
      cyl(g, 4, 4, 6, m.white, 0, 0, -3, 16, "y"); // Rolle
      box(g, 0.6, 5, 4, m.white, 0, -1, -7.5);
      box(g, 0.6, 3.4, 1, M.red, 4.05, 0, -3); // rotes Kreuz
      box(g, 0.6, 1, 3.4, M.red, 4.05, 0, -3);
      box(g, 0.6, 3.4, 1, M.red, -4.05, 0, -3);
      box(g, 0.6, 1, 3.4, M.red, -4.05, 0, -3);
      muzzle.set(0, 0, -8);
      break;
    }
    case "medkit": {
      box(g, 12, 9, 6, m.white, 0, 0, -4);
      box(g, 8, 2.2, 6.2, M.red, 0, 0, -4);
      box(g, 2.2, 6.2, 6.2, M.red, 0, 0, -4);
      box(g, 6, 1, 1.5, m.dark, 0, 5, -4);
      muzzle.set(0, 0, -8);
      break;
    }
  }
  if (camo && camo !== "standard") {
    const cm = camoMat(camo);
    const targets = CAMOS[camo] && CAMOS[camo].metal ? [m.steel, m.poly, m.olive] : [m.poly, m.olive, m.tan];
    g.traverse((o) => { if (o.isMesh && targets.includes(o.material)) o.material = cm; });
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group: g, muzzle, sightY };
}

const camoMats = {};
function camoMat(camo) {
  if (!camoMats[camo]) {
    const t = camoTexture("c_" + camo).clone();
    t.needsUpdate = true;
    t.repeat.set(0.35, 0.35);
    const metal = CAMOS[camo] && CAMOS[camo].metal;
    camoMats[camo] = new THREE.MeshStandardMaterial({ map: t, metalness: metal ? 0.7 : 0.1, roughness: metal ? 0.3 : 0.7 });
  }
  return camoMats[camo];
}

// Unterarme + Handschuhe für die Ego-Ansicht
export function buildArms(skin = "wald") {
  const m = mats();
  m.sleeve = sleeveMaterial(skin);
  const g = new THREE.Group();
  const r = new THREE.Group();
  box(r, 5, 5, 26, m.sleeve, 0, 0, 13);
  box(r, 4.6, 4.6, 6, m.glove, 0, 0, -1);
  r.position.set(1.5, -7.5, 6);
  r.rotation.set(0.25, -0.15, 0);
  const l = new THREE.Group();
  box(l, 5, 5, 28, m.sleeve, 0, 0, 14);
  box(l, 4.6, 4.6, 6, m.glove, 0, 0, -1);
  l.position.set(-3.5, -4, -15);
  l.rotation.set(0.15, 0.55, 0);
  g.add(r, l);
  g.userData = { right: r, left: l };
  return g;
}
