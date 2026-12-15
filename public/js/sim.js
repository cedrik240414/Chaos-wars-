// Gemeinsame Spiel-Simulation (läuft auf dem Server autoritativ und im Client für Training/Vorhersage)
import { MAPS, DEFAULT_MAP, JUMPABLE } from "./maps.js";

export const C = {
  TICK: 1 / 30,
  SPEED: 230,
  RADIUS: 18,
  HP: 100,
  BULLET_SPEED: 1500,
  RESPAWN: 3,
  SPAWN_SHIELD: 0,
  ROUNDS_TO_WIN: 2, // Best of 3
  ROUND_TIME: 150, // Sekunden pro Runde
  PRE_ROUND: 3,
  POST_ROUND: 4,
  GRAVITY: 2300,
  JUMP_V: 640,
  REGEN_DELAY: 999,
  REGEN: 0, // keine Heilung innerhalb einer Runde (nur Medikit)
  // Fahnen-Modus
  CTF_CAPS: 3, // Eroberungen zum Sieg
  CTF_TIME: 480, // 8 Minuten
  CTF_RESPAWN: 4,
  FLAG_R: 46, // Aufheb-Radius
  FLAG_RETURN: 20, // fallengelassene Fahne kehrt nach x s zurück
};
export const MODES = {
  duell: { name: "Duell", desc: "3 Runden – wer ausgeschaltet ist, wartet bis zur nächsten Runde" },
  ctf: { name: "Fahne erobern", desc: "Hol die gegnerische Fahne zu deiner Basis – mit Respawn" },
  race: { name: "Autorennen", desc: "Wer zuerst alle Runden schafft, gewinnt" },
};
export function cleanMode(m) { return MODES[m] ? m : "duell"; }

// Waffen. dmg = Schaden pro Kugel, cd = Zeit zwischen Schüssen, spread = Streuung (rad) aus der Hüfte,
// ads = Streuung beim Zielen, bloom = zusätzliche Streuung pro Schuss (Rückstoß), falloff = [ab, bis, minFaktor]
export const WEAPONS = {
  ar: { name: "Sturmgewehr", short: "AR", slot: 0, auto: true, dmg: 21, cd: 0.095, mag: 30, reload: 2.1, speed: 1700, life: 0.75,
    spread: 0.045, ads: 0.008, bloom: 0.012, moveSpread: 0.04, falloff: [550, 1100, 0.65], speedMul: 0.95, pellets: 1, zoom: 1.35 },
  smg: { name: "Maschinenpistole", short: "MP", slot: 0, auto: true, dmg: 17, cd: 0.066, mag: 32, reload: 1.7, speed: 1400, life: 0.55,
    spread: 0.05, ads: 0.02, bloom: 0.008, moveSpread: 0.015, falloff: [280, 650, 0.5], speedMul: 1.05, pellets: 1, zoom: 1.25 },
  shotgun: { name: "Schrotflinte", short: "SG", slot: 0, auto: false, dmg: 15, cd: 0.8, mag: 6, reload: 2.4, speed: 1300, life: 0.36,
    spread: 0.12, ads: 0.08, bloom: 0, moveSpread: 0.02, falloff: [150, 380, 0.35], speedMul: 0.97, pellets: 8, zoom: 1.15 },
  sniper: { name: "Scharfschützengewehr", short: "SR", slot: 0, auto: false, dmg: 100, cd: 1.35, mag: 5, reload: 2.8, speed: 3600, life: 1.0,
    spread: 0.11, ads: 0.0, bloom: 0.05, moveSpread: 0.08, falloff: [9999, 9999, 1], speedMul: 0.9, pellets: 1, zoom: 4 },
  lmg: { name: "Maschinengewehr", short: "MG", slot: 0, auto: true, dmg: 20, cd: 0.085, mag: 75, reload: 4.0, speed: 1600, life: 0.8,
    spread: 0.06, ads: 0.02, bloom: 0.006, moveSpread: 0.05, falloff: [600, 1200, 0.7], speedMul: 0.85, pellets: 1, zoom: 1.3 },
  dmr: { name: "Präzisionsgewehr", short: "DMR", slot: 0, auto: false, dmg: 48, cd: 0.32, mag: 10, reload: 2.4, speed: 2600, life: 0.9,
    spread: 0.06, ads: 0.003, bloom: 0.03, moveSpread: 0.05, falloff: [900, 1600, 0.8], speedMul: 0.93, pellets: 1, zoom: 2.2 },
  pistol: { name: "Pistole", short: "P", slot: 1, auto: false, dmg: 28, cd: 0.18, mag: 12, reload: 1.4, speed: 1400, life: 0.6,
    spread: 0.03, ads: 0.01, bloom: 0.015, moveSpread: 0.02, falloff: [350, 800, 0.6], speedMul: 1.0, pellets: 1, zoom: 1.2 },
  revolver: { name: "Revolver", short: "RV", slot: 1, auto: false, dmg: 48, cd: 0.5, mag: 6, reload: 2.2, speed: 1800, life: 0.7,
    spread: 0.035, ads: 0.004, bloom: 0.04, moveSpread: 0.03, falloff: [500, 1000, 0.7], speedMul: 1.0, pellets: 1, zoom: 1.3 },
  knife: { name: "Messer", short: "M", slot: 2, melee: true, dmg: 55, cd: 0.55, range: 78, speedMul: 1.15, zoom: 1 },
  axe: { name: "Axt", short: "AX", slot: 2, melee: true, dmg: 80, cd: 0.95, range: 90, speedMul: 1.06, zoom: 1 },
  grenade: { name: "Granate", short: "G", slot: 3, util: true, count: 2, cd: 1.0, radius: 160, dmg: 95, fuse: 1.5, speedMul: 1, zoom: 1 },
  medkit: { name: "Medikit", short: "+", slot: 3, util: true, count: 2, cd: 1.2, heal: 60, speedMul: 1, zoom: 1 },
};
export const SLOT_NAMES = ["Hauptwaffe", "Zweitwaffe", "Nahkampf", "Extra"];
// Weitere Grundwaffen mit eigenen 3D-Modellen
const NEW_BASES = {
  bullpup: { name: "Bullpup-Gewehr", short: "AR", slot: 0, auto: true, dmg: 20, cd: 0.088, mag: 30, reload: 2.3, speed: 1750, life: 0.75,
    spread: 0.042, ads: 0.007, bloom: 0.011, moveSpread: 0.038, falloff: [560, 1120, 0.65], speedMul: 0.98, pellets: 1, zoom: 1.45 },
  carbine: { name: "Karabiner", short: "DMR", slot: 0, auto: false, dmg: 34, cd: 0.22, mag: 15, reload: 2.0, speed: 2200, life: 0.85,
    spread: 0.05, ads: 0.005, bloom: 0.02, moveSpread: 0.045, falloff: [700, 1400, 0.75], speedMul: 0.96, pellets: 1, zoom: 1.6 },
  battle: { name: "Kampfgewehr", short: "AR", slot: 0, auto: true, dmg: 30, cd: 0.12, mag: 20, reload: 2.5, speed: 2000, life: 0.85,
    spread: 0.055, ads: 0.01, bloom: 0.02, moveSpread: 0.05, falloff: [650, 1300, 0.7], speedMul: 0.92, pellets: 1, zoom: 1.45 },
  autoshotgun: { name: "Automatik-Schrotflinte", short: "SG", slot: 0, auto: true, dmg: 11, cd: 0.26, mag: 10, reload: 2.8, speed: 1300, life: 0.34,
    spread: 0.13, ads: 0.09, bloom: 0.01, moveSpread: 0.02, falloff: [140, 340, 0.3], speedMul: 0.95, pellets: 7, zoom: 1.15 },
  antimat: { name: "Anti-Material-Gewehr", short: "SR", slot: 0, auto: false, dmg: 150, cd: 1.9, mag: 4, reload: 3.4, speed: 4200, life: 1.0,
    spread: 0.14, ads: 0.0, bloom: 0.06, moveSpread: 0.1, falloff: [9999, 9999, 1], speedMul: 0.82, pellets: 1, zoom: 5 },
  pdw: { name: "PDW", short: "MP", slot: 0, auto: true, dmg: 15, cd: 0.058, mag: 40, reload: 1.9, speed: 1450, life: 0.5,
    spread: 0.055, ads: 0.022, bloom: 0.007, moveSpread: 0.012, falloff: [260, 600, 0.5], speedMul: 1.06, pellets: 1, zoom: 1.25 },
  mpistol: { name: "Automatikpistole", short: "P", slot: 1, auto: true, dmg: 14, cd: 0.07, mag: 20, reload: 1.6, speed: 1300, life: 0.45,
    spread: 0.06, ads: 0.03, bloom: 0.01, moveSpread: 0.02, falloff: [220, 520, 0.5], speedMul: 1.0, pellets: 1, zoom: 1.15 },
  magnum: { name: "Großkaliber-Pistole", short: "P", slot: 1, auto: false, dmg: 55, cd: 0.45, mag: 7, reload: 1.9, speed: 1900, life: 0.7,
    spread: 0.04, ads: 0.006, bloom: 0.05, moveSpread: 0.035, falloff: [480, 950, 0.7], speedMul: 0.99, pellets: 1, zoom: 1.3 },
  sawedoff: { name: "Abgesägte Schrotflinte", short: "SG", slot: 1, auto: false, dmg: 14, cd: 0.35, mag: 2, reload: 1.8, speed: 1200, life: 0.28,
    spread: 0.16, ads: 0.12, bloom: 0, moveSpread: 0.02, falloff: [120, 280, 0.3], speedMul: 1.0, pellets: 9, zoom: 1.1 },
  sword: { name: "Schwert", short: "SW", slot: 2, melee: true, dmg: 70, cd: 0.75, range: 100, speedMul: 1.08, zoom: 1 },
  hammer: { name: "Vorschlaghammer", short: "VH", slot: 2, melee: true, dmg: 100, cd: 1.25, range: 92, speedMul: 0.98, zoom: 1 },
  baton: { name: "Schlagstock", short: "SS", slot: 2, melee: true, dmg: 40, cd: 0.4, range: 80, speedMul: 1.18, zoom: 1 },
  impact: { name: "Aufschlaggranate", short: "AG", slot: 3, util: true, count: 2, cd: 1.0, radius: 140, dmg: 85, fuse: 0.35, speedMul: 1, zoom: 1 },
  bandage: { name: "Verband", short: "V", slot: 3, util: true, count: 4, cd: 0.9, heal: 30, speedMul: 1, zoom: 1 },
};

// ---------- Waffen-Varianten: 50 pro Inventarplatz ----------
// Jede Variante basiert auf einem Grundmodell, hat einen eigenen Namen und leicht andere Werte.
for (const id in WEAPONS) { WEAPONS[id].base = id; WEAPONS[id].tier = 0; }
for (const id in NEW_BASES) { WEAPONS[id] = { ...NEW_BASES[id], base: id, tier: 1 }; }
const MELEE_KINDS = {
  knife: ["Kampfmesser", "Bajonett", "Karambit", "Machete", "Dolch", "Klappmesser"],
  axe: ["Kriegsbeil", "Tomahawk", "Spaten", "Brecheisen", "Feueraxt", "Hammer"],
  sword: ["Schwert", "Säbel", "Langschwert", "Krummsäbel"],
  hammer: ["Vorschlaghammer", "Kriegshammer", "Streitkolben"],
  baton: ["Schlagstock", "Teleskopstab", "Tonfa"],
};
const SERIES = ["Falke", "Wolf", "Adler", "Luchs", "Kobra", "Viper", "Bison", "Puma", "Jaguar", "Fuchs", "Orkan", "Taifun", "Habicht",
  "Bussard", "Greif", "Lanze", "Speer", "Titan", "Atlas", "Nova", "Zenit", "Phantom", "Schatten", "Polar", "Granit", "Onyx", "Kobalt",
  "Chrom", "Rubin", "Saphir", "Jade", "Obsidian", "Echo", "Delta", "Sierra", "Tango", "Bravo", "Kilo", "Oscar", "Rapier", "Mamba",
  "Skorpion", "Hornisse", "Marder", "Dachs", "Elch", "Rabe", "Sperber", "Kondor", "Merkur"];
const TRAITS = {
  schwer: { label: "Schwer", dmg: 1.12, cd: 1.1, speedMul: -0.03 },
  leicht: { label: "Leicht", dmg: 0.93, speedMul: 0.04, reload: 0.92 },
  schnell: { label: "Schnellfeuer", cd: 0.88, spread: 1.12, bloom: 1.15 },
  praezise: { label: "Präzise", spread: 0.78, ads: 0.7, bloom: 0.8, cd: 1.04 },
  magazin: { label: "Großmagazin", mag: 1.45, reload: 1.18 },
  taktisch: { label: "Taktisch", reload: 0.8, moveSpread: 0.8 },
  weit: { label: "Weitreichend", falloff: 1.25, speed: 1.15, dmg: 0.97 },
  kompakt: { label: "Kompakt", speedMul: 0.03, falloff: 0.85, cd: 0.95 },
};
const TRAIT_IDS = Object.keys(TRAITS);
function applyTrait(w, t) {
  for (const k in t) {
    if (k === "label") continue;
    if (k === "speedMul") w.speedMul = Math.round((w.speedMul + t[k]) * 100) / 100;
    else if (k === "falloff") w.falloff = [w.falloff[0] * t[k], w.falloff[1] * t[k], w.falloff[2]];
    else if (k === "mag") w.mag = Math.max(2, Math.round(w.mag * t[k]));
    else if (w[k] !== undefined) w[k] = w[k] * t[k];
  }
}
function makeVariants(slotBases, total, tierAdd = 0) {
  const ids = [...slotBases];
  let n = 0;
  while (ids.length < total) {
    const base = slotBases[n % slotBases.length];
    const b = WEAPONS[base];
    const tier = 1 + tierAdd + Math.floor(n / slotBases.length / 2); // höhere Stufe = etwas stärker und teurer
    const w = { ...b, base, tier };
    const name = SERIES[n % SERIES.length];
    if (b.melee) {
      const kinds = MELEE_KINDS[base] || [b.name];
      w.name = `${kinds[n % kinds.length]} ${name}`;
      const f = 1 + ((n * 37) % 11 - 5) / 50;
      w.dmg = Math.round(b.dmg * f * (1 + tier * 0.01));
      w.cd = b.cd * (2 - f);
      w.range = Math.round(b.range * (1 + ((n * 13) % 7 - 3) / 40));
      w.speedMul = Math.round((b.speedMul + ((n * 7) % 5 - 2) / 100) * 100) / 100;
    } else if (b.util) {
      if (b.radius) {
        const kinds = base === "impact" ? ["Aufschlaggranate", "Kontaktgranate"] : ["Splittergranate", "Sprenggranate", "Handgranate", "Stielgranate", "Gewehrgranate"];
        w.name = `${kinds[n % kinds.length]} ${name}`;
        w.radius = Math.round(b.radius * (0.85 + ((n * 17) % 7) / 20));
        w.dmg = Math.round(b.dmg * (1.12 - ((n * 17) % 7) / 30));
        w.fuse = Math.round((1.1 + ((n * 5) % 6) / 10) * 10) / 10;
        w.count = 2 + (tier >= 6 && n % 3 === 0 ? 1 : 0);
      } else {
        const kinds = base === "bandage" ? ["Verband", "Druckverband", "Wundpflaster"] : ["Verbandspack", "Sanitätstasche", "Erste-Hilfe-Set", "Notfallkit", "Feldlazarett"];
        w.name = `${kinds[n % kinds.length]} ${name}`;
        w.heal = Math.round(b.heal * (0.85 + ((n * 11) % 7) / 20));
        w.count = 2 + (tier >= 6 && n % 3 === 0 ? 1 : 0);
        w.cd = b.cd * (1.15 - ((n * 11) % 7) / 20);
      }
    } else {
      const t1 = TRAIT_IDS[n % TRAIT_IDS.length], t2 = TRAIT_IDS[(n * 3 + 1) % TRAIT_IDS.length];
      applyTrait(w, TRAITS[t1]);
      if (tier >= 3 && t2 !== t1) applyTrait(w, TRAITS[t2]);
      w.dmg = Math.round(w.dmg * (1 + tier * 0.008) * 10) / 10;
      w.name = `${b.name} ${name}`;
      w.traits = tier >= 3 && t2 !== t1 ? [TRAITS[t1].label, TRAITS[t2].label] : [TRAITS[t1].label];
    }
    const id = `${base}_${n + 1}`;
    WEAPONS[id] = w;
    ids.push(id);
    n++;
  }
  return ids;
}
// erst die bisherigen 50 (IDs bleiben gleich, gekaufte Waffen bleiben erhalten), dann die neuen Modelle mit je 4 Varianten
const more = (bases) => makeVariants(bases, bases.length * 5, 2);
export const PRIMARIES = [...makeVariants(["ar", "smg", "shotgun", "sniper", "lmg", "dmr"], 50), ...more(["bullpup", "carbine", "battle", "autoshotgun", "antimat", "pdw"])];
export const SLOT_CHOICES = [
  PRIMARIES,
  [...makeVariants(["pistol", "revolver"], 50), ...more(["mpistol", "magnum", "sawedoff"])],
  [...makeVariants(["knife", "axe"], 50), ...more(["sword", "hammer", "baton"])],
  [...makeVariants(["grenade", "medkit"], 50), ...more(["impact", "bandage"])],
];
export const WEAPON_IDS = Object.keys(WEAPONS);
export function cleanLoadout(lo, bot) {
  const pick = (i) => SLOT_CHOICES[i][(Math.random() * SLOT_CHOICES[i].length) | 0];
  const arr = Array.isArray(lo) ? lo : typeof lo === "string" ? lo.split(",") : [];
  return SLOT_CHOICES.map((choices, i) => (choices.includes(arr[i]) ? arr[i] : bot ? pick(i) : choices[0]));
}

export function moveMul(p) {
  const w = WEAPONS[p.weapons ? p.weapons[p.slot] : "ar"];
  return (w.speedMul || 1) * (p.ads && !w.melee ? 0.65 : 1);
}

export const TEAM_NAMES = ["Rot", "Blau"];
export const TEAM_COLORS = ["#ff4d5e", "#3ea0ff"];

export function getMap(id) {
  return MAPS[id] || MAPS[DEFAULT_MAP];
}

function rand(a, b) {
  return a + Math.random() * (b - a);
}

export function createGame(mapId, roster, mode = "duell") {
  const map = getMap(mapId);
  mode = cleanMode(mode);
  const g = {
    map, mode,
    mapId: map.id,
    time: 0,
    players: new Map(),
    bullets: [],
    grenades: [],
    nextBullet: 1,
    phase: "pre", // pre (Countdown) | live | post (Rundenende)
    phaseT: C.PRE_ROUND,
    round: 1,
    roundTime: C.ROUND_TIME,
    score: [0, 0],
    roundWinner: -1,
    winner: -1,
    over: false,
    events: [],
  };
  if (mode === "ctf") {
    g.roundTime = C.CTF_TIME;
    g.flags = map.spawns.map((sp, team) => {
      const home = flagHome(map, team);
      return { team, home, x: home.x, y: home.y, carrier: null, dropT: 0, state: 0 }; // 0 Basis, 1 getragen, 2 liegt
    });
  }
  for (const p of roster) addPlayer(g, p);
  return g;
}

export function addPlayer(g, { id, name, team, bot = false, skill = 0.6, loadout, skin, camo }) {
  const p = {
    id, name, team, bot, skill,
    x: 0, y: 0, a: team === 0 ? 0 : Math.PI,
    hp: C.HP, alive: true, respawn: 0, shield: 0,
    weapons: cleanLoadout(loadout, bot), slot: 0, ammo: {}, reload: 0, cd: 0, switchT: 0, bloom: 0, prevS: false, ads: false,
    lastHit: -99, kills: 0, deaths: 0, dmgDone: 0,
    z: 0, vz: 0, prevJ: false,
    input: { mx: 0, my: 0, a: 0, s: false, r: false, w: 0, z: false, j: false },
    ai: { t: 0, tx: 0, ty: 0, strafe: 1 },
  };
  spawn(g, p);
  // wer mitten in einer Runde dazukommt, wartet auf die nächste Runde
  if (g.phase !== "pre" && g.mode !== "ctf") p.alive = false;
  g.players.set(id, p);
  return p;
}

export function removePlayer(g, id) {
  const p = g.players.get(id);
  if (p && g.flags) dropFlag(g, p);
  g.players.delete(id);
}

// ---------- Fahnen ----------
// Fahne steht in der Basis: Mitte der Spawnzone, etwas zur Kartenmitte gerückt
export function flagHome(map, team) {
  const s = map.spawns[team];
  const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
  const dx = map.w / 2 - cx, dy = map.h / 2 - cy, d = Math.hypot(dx, dy) || 1;
  let x = cx + (dx / d) * Math.min(s.w, s.h) * 0.25, y = cy + (dy / d) * Math.min(s.w, s.h) * 0.25;
  return { x: Math.round(x), y: Math.round(y) };
}
function dropFlag(g, p) {
  for (const f of g.flags) {
    if (f.carrier !== p.id) continue;
    f.carrier = null;
    f.state = 2;
    f.dropT = C.FLAG_RETURN;
    f.x = p.x; f.y = p.y;
    g.events.push({ k: "fdrop", team: f.team, id: p.id });
  }
}
function returnFlag(g, f, byId) {
  f.carrier = null; f.state = 0; f.x = f.home.x; f.y = f.home.y; f.dropT = 0;
  g.events.push({ k: "fret", team: f.team, id: byId || null });
}
function flagStep(g, dt) {
  for (const f of g.flags) {
    if (f.state === 1) {
      const c = g.players.get(f.carrier);
      if (!c || !c.alive) { if (c) dropFlag(g, c); else returnFlag(g, f); continue; }
      f.x = c.x; f.y = c.y;
      // Eroberung: Träger erreicht die eigene Basis, während die eigene Fahne dort steht
      const own = g.flags[c.team];
      if (own.state === 0 && Math.hypot(c.x - own.home.x, c.y - own.home.y) < C.FLAG_R + 20) {
        g.score[c.team]++;
        c.caps = (c.caps || 0) + 1;
        g.events.push({ k: "fcap", team: c.team, id: c.id, score: g.score.slice() });
        returnFlag(g, f, null);
        if (g.score[c.team] >= C.CTF_CAPS) {
          g.over = true; g.winner = c.team;
          g.events.push({ k: "win", team: g.winner });
          return;
        }
      }
      continue;
    }
    if (f.state === 2) {
      f.dropT -= dt;
      if (f.dropT <= 0) { returnFlag(g, f, null); continue; }
    }
    for (const p of g.players.values()) {
      if (!p.alive || Math.hypot(p.x - f.x, p.y - f.y) > C.FLAG_R) continue;
      if (p.team === f.team) {
        if (f.state === 2) { returnFlag(g, f, p.id); break; } // eigene Fahne zurückbringen
      } else if (!g.flags.some((o) => o.carrier === p.id)) {
        f.state = 1; f.carrier = p.id; f.x = p.x; f.y = p.y;
        g.events.push({ k: "ftake", team: f.team, id: p.id });
        break;
      }
    }
  }
}

function spawn(g, p) {
  const s = g.map.spawns[p.team];
  for (let i = 0; i < 30; i++) {
    p.x = rand(s.x + C.RADIUS, s.x + s.w - C.RADIUS);
    p.y = rand(s.y + C.RADIUS, s.y + s.h - C.RADIUS);
    if (!collides(g.map, p.x, p.y, C.RADIUS)) break;
  }
  p.a = Math.atan2(g.map.h / 2 - p.y, g.map.w / 2 - p.x);
  p.input.a = p.a;
  p.hp = C.HP;
  p.z = 0; p.vz = 0;
  p.alive = true;
  p.shield = C.SPAWN_SHIELD;
  for (const w of p.weapons) p.ammo[w] = WEAPONS[w].mag || WEAPONS[w].count || 0;
  p.slot = 0;
  p.reload = 0;
  p.bloom = 0;
}

// ---------- Kollision ----------
function circleRect(x, y, r, w) {
  const cx = Math.max(w.x, Math.min(x, w.x + w.w));
  const cy = Math.max(w.y, Math.min(y, w.y + w.h));
  const dx = x - cx, dy = y - cy;
  return dx * dx + dy * dy < r * r;
}

export function collides(map, x, y, r) {
  if (x < r || y < r || x > map.w - r || y > map.h - r) return true;
  for (const w of map.walls) if (circleRect(x, y, r, w)) return true;
  for (const o of map.rocks) {
    const dx = x - o.x, dy = y - o.y, rr = r + o.r;
    if (dx * dx + dy * dy < rr * rr) return true;
  }
  return false;
}

function pushOut(map, p, r) {
  for (let iter = 0; iter < 3; iter++) {
    for (const w of map.walls) {
      if ((p.z || 0) > 45 && JUMPABLE.has(w.kind)) continue; // drüberspringen
      const cx = Math.max(w.x, Math.min(p.x, w.x + w.w));
      const cy = Math.max(w.y, Math.min(p.y, w.y + w.h));
      let dx = p.x - cx, dy = p.y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2);
        p.x += (dx / d) * (r - d);
        p.y += (dy / d) * (r - d);
      } else {
        // Mittelpunkt im Rechteck: kürzeste Achse raus
        const l = p.x - w.x, rt = w.x + w.w - p.x, t = p.y - w.y, b = w.y + w.h - p.y;
        const m = Math.min(l, rt, t, b);
        if (m === l) p.x = w.x - r; else if (m === rt) p.x = w.x + w.w + r;
        else if (m === t) p.y = w.y - r; else p.y = w.y + w.h + r;
      }
    }
    for (const o of map.rocks) {
      const dx = p.x - o.x, dy = p.y - o.y, rr = r + o.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr) continue;
      const d = Math.sqrt(d2) || 1;
      p.x = o.x + (dx / d) * rr;
      p.y = o.y + (dy / d) * rr;
    }
    p.x = Math.max(r, Math.min(map.w - r, p.x));
    p.y = Math.max(r, Math.min(map.h - r, p.y));
  }
}

export function speedFactor(map, x, y) {
  let f = 1;
  for (const s of map.slow) {
    const dx = x - s.x, dy = y - s.y, d2 = dx * dx + dy * dy;
    if (d2 < s.r * s.r && !(s.inner && d2 < s.inner * s.inner)) f = Math.min(f, s.f);
  }
  return f;
}

// Bewegt einen Spieler (auch für Client-Vorhersage benutzt)
// Springen (für Server und Client-Vorhersage)
export function jumpStep(p, jump, dt) {
  if (jump && !p.prevJ && (p.z || 0) <= 0) p.vz = C.JUMP_V;
  p.prevJ = jump;
  if ((p.z || 0) > 0 || p.vz > 0) {
    p.vz -= C.GRAVITY * dt;
    p.z = (p.z || 0) + p.vz * dt;
    if (p.z <= 0) { p.z = 0; p.vz = 0; }
  }
}

export function movePlayer(map, p, mx, my, dt, mul = 1) {
  const len = Math.hypot(mx, my);
  if (len > 1) { mx /= len; my /= len; }
  const sp = C.SPEED * mul * speedFactor(map, p.x, p.y);
  p.x += mx * sp * dt;
  p.y += my * sp * dt;
  pushOut(map, p, C.RADIUS);
}

function pointBlocked(map, x, y) {
  if (x < 0 || y < 0 || x > map.w || y > map.h) return true;
  for (const w of map.walls) if (x > w.x && x < w.x + w.w && y > w.y && y < w.y + w.h) return true;
  for (const o of map.rocks) {
    const dx = x - o.x, dy = y - o.y;
    if (dx * dx + dy * dy < o.r * o.r) return true;
  }
  return false;
}

export function lineOfSight(map, x1, y1, x2, y2) {
  const d = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.ceil(d / 14);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (pointBlocked(map, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return false;
  }
  return true;
}

function segCircle(x1, y1, x2, y2, cx, cy, r) {
  const dx = x2 - x1, dy = y2 - y1;
  const l2 = dx * dx + dy * dy || 1;
  let t = ((cx - x1) * dx + (cy - y1) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  const px = x1 + dx * t - cx, py = y1 + dy * t - cy;
  return px * px + py * py < r * r;
}

// ---------- Bots ----------
// Wegfindung: Flussfeld (Breitensuche) vom Ziel aus, pro Zielzelle zwischengespeichert
const FLOW_CELL = 30;
const freeCache = new Map();
const flowCache = new Map();
function freeGrid(map) {
  let f = freeCache.get(map.id);
  if (f) return f;
  const cols = Math.ceil(map.w / FLOW_CELL), rows = Math.ceil(map.h / FLOW_CELL);
  const free = new Uint8Array(cols * rows);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++)
    free[y * cols + x] = collides(map, (x + 0.5) * FLOW_CELL, (y + 0.5) * FLOW_CELL, C.RADIUS + 3) ? 0 : 1;
  f = { cols, rows, free };
  freeCache.set(map.id, f);
  return f;
}
function flowField(map, tx, ty) {
  const { cols, rows, free } = freeGrid(map);
  const cx = Math.max(0, Math.min(cols - 1, Math.floor(tx / FLOW_CELL)));
  const cy = Math.max(0, Math.min(rows - 1, Math.floor(ty / FLOW_CELL)));
  const key = map.id + ":" + cx + ":" + cy;
  let f = flowCache.get(key);
  if (f) return f;
  const dist = new Int32Array(cols * rows).fill(-1);
  const q = [];
  for (let r = 0; r <= 3 && !q.length; r++)
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      const i = y * cols + x;
      if (free[i] && dist[i] < 0) { dist[i] = 0; q.push(i); }
    }
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % cols, y = (i / cols) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const j = ny * cols + nx;
      if (!free[j] || dist[j] >= 0) continue;
      if (dx && dy && (!free[y * cols + nx] || !free[ny * cols + x])) continue;
      dist[j] = dist[i] + 1;
      q.push(j);
    }
  }
  f = { cols, rows, dist };
  if (flowCache.size > 300) flowCache.delete(flowCache.keys().next().value);
  flowCache.set(key, f);
  return f;
}
function flowDir(map, x, y, tx, ty) {
  const f = flowField(map, tx, ty);
  const cx = Math.floor(x / FLOW_CELL), cy = Math.floor(y / FLOW_CELL);
  let best = null, bd = 1e9;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const nx = cx + dx, ny = cy + dy;
    if (nx < 0 || ny < 0 || nx >= f.cols || ny >= f.rows) continue;
    const d = f.dist[ny * f.cols + nx];
    if (d < 0) continue;
    const score = d + (dx || dy ? 0 : 0.5);
    if (score < bd) { bd = score; best = [(nx + 0.5) * FLOW_CELL, (ny + 0.5) * FLOW_CELL]; }
  }
  if (!best) return [tx - x, ty - y];
  return [best[0] - x, best[1] - y];
}

function botThink(g, p, dt) {
  const ai = p.ai;
  const map = g.map;
  ai.t -= dt;
  // nächster sichtbarer Gegner + nächster Gegner überhaupt (zum Hinlaufen)
  let target = null, best = 1e9, hunt = null, huntD = 1e9;
  const range = WEAPONS[p.weapons[0]].short === "SR" ? 1400 : 900;
  for (const o of g.players.values()) {
    if (o.team === p.team || !o.alive) continue;
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (d < huntD) { huntD = d; hunt = o; }
    if (d < range && d < best && lineOfSight(map, p.x, p.y, o.x, o.y)) { best = d; target = o; }
  }
  if (ai.t <= 0) {
    ai.t = rand(0.6, 1.6);
    ai.strafe = Math.random() < 0.5 ? -1 : 1;
  }
  let mx = 0, my = 0;
  let goal = hunt, carrying = false;
  if (g.flags) {
    // Fahnen-Modus: Ziel je nach Lage und Rolle
    const own = g.flags[p.team], enemy = g.flags[1 - p.team];
    if (ai.role === undefined) {
      // in Teams ab 3 Spielern verteidigt jeder dritte Bot die Basis
      const mates = [...g.players.values()].filter((o) => o.team === p.team);
      ai.role = mates.length >= 3 && mates.indexOf(p) % 3 === 1 ? "def" : "att";
    }
    carrying = enemy.carrier === p.id;
    if (carrying) goal = own.state === 0 ? own.home : own; // heimbringen (oder eigene Fahne jagen)
    else if (own.state !== 0 && (ai.role === "def" || Math.hypot(own.x - p.x, own.y - p.y) < 700)) goal = own; // eigene Fahne retten
    else if (ai.role === "att") {
      if (enemy.state === 1) { const c = g.players.get(enemy.carrier); goal = c ? { x: c.x + 60, y: c.y + 40 } : enemy; } // Träger begleiten
      else {
        // über verschiedene Wege flankieren (links / Mitte / rechts), dann auf die Fahne
        const ax = enemy.home.x - own.home.x, ay = enemy.home.y - own.home.y, al = Math.hypot(ax, ay) || 1;
        const prog = ((p.x - own.home.x) * ax + (p.y - own.home.y) * ay) / (al * al);
        if (ai.lane === undefined || p.respawnedAt !== ai.laneFor) { ai.lane = [-1, 1, 0][Math.floor(Math.random() * 3)]; ai.laneFor = p.respawnedAt; }
        if (prog < 0.62 && ai.lane) {
          const span = Math.min(g.map.w, g.map.h) * 0.36;
          const wx = own.home.x + ax * 0.66 - (ay / al) * span * ai.lane, wy = own.home.y + ay * 0.66 + (ax / al) * span * ai.lane;
          goal = { x: Math.max(60, Math.min(g.map.w - 60, wx)), y: Math.max(60, Math.min(g.map.h - 60, wy)) };
        } else goal = enemy;
      }
    } else {
      const h = own.home;
      goal = hunt && Math.hypot(hunt.x - h.x, hunt.y - h.y) < 900 ? hunt : { x: h.x + Math.cos(g.time * 0.3 + p.x) * 160, y: h.y + Math.sin(g.time * 0.3) * 160 };
    }
  }
  if (goal && (!target || best > 380 || (g.flags && goal !== hunt))) {
    [mx, my] = flowDir(map, p.x, p.y, goal.x, goal.y);
    const dl = Math.hypot(mx, my) || 1;
    if (Math.hypot(goal.x - p.x, goal.y - p.y) < 25 && goal !== hunt) { mx = 0; my = 0; }
    else { mx /= dl; my /= dl; }
  }
  p.input.j = !!target && Math.random() < 0.02;
  if (target) {
    // seitwärts ausweichen beim Schießen
    const ta = Math.atan2(target.y - p.y, target.x - p.x);
    const sx = Math.cos(ta + Math.PI / 2) * ai.strafe, sy = Math.sin(ta + Math.PI / 2) * ai.strafe;
    mx = mx * 0.6 + sx * 0.7; my = my * 0.6 + sy * 0.7;
    // Waffenwahl: Messer im Nahkampf, sonst Hauptwaffe (Pistole wenn leer)
    const prim = WEAPONS[p.weapons[0]];
    p.input.w = best < 75 ? 2 : p.ammo[p.weapons[0]] > 0 || p.reload > 0 ? 0 : 1;
    if (prim.short === "SR" && best < 200) p.input.w = 1;
    p.input.z = p.input.w === 0 && (prim.short === "SR" || prim.short === "AR") && best > 300;
    const util = p.weapons[3];
    if (WEAPONS[util].radius && p.ammo[util] > 0 && best > 220 && best < 520 && (ai.nade || Math.random() < 0.01)) {
      ai.nade = (ai.nade || 0) + 1;
      p.input.w = 3;
      if (ai.nade > 12) ai.nade = 0;
    }
    // Zielen mit Vorhalt und Ungenauigkeit
    const lead = best / C.BULLET_SPEED;
    const tv = target.input;
    const tx = target.x + (tv.mx || 0) * C.SPEED * lead * p.skill;
    const ty = target.y + (tv.my || 0) * C.SPEED * lead * p.skill;
    const err = (1 - p.skill) * 0.35;
    p.input.a = Math.atan2(ty - p.y, tx - p.x) + rand(-err, err);
    const cur = WEAPONS[p.weapons[p.input.w]];
    p.input.s = cur.auto || cur.melee ? true : !p.prevS;
  } else {
    p.input.a = Math.atan2(my || 0.0001, mx || 1);
    p.input.s = false;
    p.input.z = false;
    p.input.w = 0;
    if (WEAPONS[p.weapons[3]].heal && p.ammo[p.weapons[3]] > 0 && p.hp < 45) { p.input.w = 3; p.input.s = !p.prevS; }
  }
  // stecken geblieben? springen
  if (ai.lx !== undefined && Math.hypot(p.x - ai.lx, p.y - ai.ly) < 0.5 && (mx || my)) p.input.j = true;
  ai.lx = p.x; ai.ly = p.y;
  p.input.mx = mx; p.input.my = my;
  p.input.r = (p.ammo[p.weapons[p.slot]] || 0) === 0;
}

// ---------- Haupt-Schritt ----------
export function setInput(g, id, inp) {
  const p = g.players.get(id);
  if (!p || p.bot) return;
  p.input.mx = clampNum(inp.mx, -1, 1);
  p.input.my = clampNum(inp.my, -1, 1);
  p.input.a = Number.isFinite(inp.a) ? inp.a : p.input.a;
  p.input.s = !!inp.s;
  p.input.r = !!inp.r;
  p.input.z = !!inp.z;
  p.input.w = inp.w === 1 || inp.w === 2 || inp.w === 3 ? inp.w : 0;
  p.input.j = !!inp.j;
  if (Number.isFinite(inp.seq)) p.seq = inp.seq;
}
function clampNum(v, a, b) {
  v = Number(v);
  if (!Number.isFinite(v)) return 0;
  return Math.max(a, Math.min(b, v));
}

function damage(g, victim, attackerId, dmg, x, y, wid) {
  if (victim.shield > 0) return;
  victim.hp -= dmg;
  victim.lastHit = g.time;
  const att = g.players.get(attackerId);
  if (att && att !== victim) att.dmgDone += dmg;
  g.events.push({ k: "hit", id: victim.id, by: attackerId, x: Math.round(x), y: Math.round(y), d: Math.round(dmg) });
  if (victim.hp <= 0) {
    victim.alive = false;
    victim.hp = 0;
    victim.deaths++;
    victim.respawn = g.mode === "ctf" ? C.CTF_RESPAWN : 0;
    if (g.flags) dropFlag(g, victim);
    const killer = g.players.get(attackerId);
    if (killer && killer !== victim) killer.kills++;
    g.events.push({ k: "kill", a: attackerId, b: victim.id, x: Math.round(victim.x), y: Math.round(victim.y), w: wid || (killer ? killer.weapons[killer.slot] : "") });
  }
}

function fire(g, p, wid) {
  const w = WEAPONS[wid];
  const map = g.map;
  p.shield = 0; // Angreifen hebt Spawnschutz auf
  if (w.melee) {
    g.events.push({ k: "slash", id: p.id });
    for (const o of g.players.values()) {
      if (!o.alive || o.team === p.team) continue;
      const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy);
      if (d > w.range + C.RADIUS) continue;
      let da = Math.atan2(dy, dx) - p.a;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      if (Math.abs(da) < 0.8 && lineOfSight(map, p.x, p.y, o.x, o.y)) { damage(g, o, p.id, w.dmg, o.x, o.y); break; }
    }
    return;
  }
  if (w.util) {
    p.ammo[wid]--;
    if (w.heal) {
      p.hp = Math.min(C.HP, p.hp + w.heal);
      g.events.push({ k: "heal", id: p.id });
    } else {
      g.grenades.push({
        id: g.nextBullet++, owner: p.id, team: p.team, x: p.x + Math.cos(p.a) * 26, y: p.y + Math.sin(p.a) * 26,
        vx: Math.cos(p.a) * 720, vy: Math.sin(p.a) * 720, t: w.fuse, wid,
      });
      g.events.push({ k: "throw", id: p.id });
    }
    return;
  }
  p.ammo[wid]--;
  const moving = Math.hypot(p.input.mx, p.input.my) > 0.1;
  const spread = (p.ads ? w.ads : w.spread) + p.bloom + (moving ? w.moveSpread : 0);
  p.bloom = Math.min(0.12, p.bloom + w.bloom);
  const bx = p.x + Math.cos(p.a) * (C.RADIUS + 4);
  const by = p.y + Math.sin(p.a) * (C.RADIUS + 4);
  g.events.push({ k: "shot", id: p.id, w: wid });
  if (pointBlocked(map, bx, by)) return;
  for (let i = 0; i < w.pellets; i++) {
    const a = p.a + (Math.random() - 0.5) * 2 * spread * (w.pellets > 1 ? Math.random() : 1);
    g.bullets.push({
      id: g.nextBullet++, owner: p.id, team: p.team, x: bx, y: by, w: wid, dist: 0,
      vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, life: w.life,
    });
  }
}

function teamAlive(g) {
  const a = [0, 0], n = [0, 0], hp = [0, 0];
  for (const p of g.players.values()) {
    n[p.team]++;
    if (p.alive) { a[p.team]++; hp[p.team] += p.hp; }
  }
  return { a, n, hp };
}

function endRound(g, winner) {
  g.phase = "post";
  g.phaseT = C.POST_ROUND;
  g.roundWinner = winner;
  if (winner >= 0) g.score[winner]++;
  g.events.push({ k: "round", winner, score: g.score.slice(), round: g.round });
}

function nextRound(g) {
  if (g.score[0] >= C.ROUNDS_TO_WIN || g.score[1] >= C.ROUNDS_TO_WIN) {
    g.over = true;
    g.winner = g.score[0] >= C.ROUNDS_TO_WIN ? 0 : 1;
    g.events.push({ k: "win", team: g.winner });
    return;
  }
  g.round++;
  g.phase = "pre";
  g.phaseT = C.PRE_ROUND;
  g.roundTime = C.ROUND_TIME;
  g.roundWinner = -1;
  g.bullets = [];
  g.grenades = [];
  for (const p of g.players.values()) spawn(g, p);
  g.events.push({ k: "newround", round: g.round });
}

// Für den Server: Match beenden, wenn ein Team leer ist
export function forfeit(g, winner) {
  g.over = true;
  g.winner = winner;
}

export function step(g, dt) {
  if (g.over) return;
  g.time += dt;
  const map = g.map;
  if (g.phase === "pre") {
    g.phaseT -= dt;
    if (g.phaseT <= 0) { g.phase = "live"; g.events.push({ k: "go" }); }
  } else if (g.phase === "post") {
    g.phaseT -= dt;
    if (g.phaseT <= 0) { nextRound(g); if (g.over) return; }
  } else {
    g.roundTime -= dt;
  }
  const frozen = g.phase === "pre";
  for (const p of g.players.values()) {
    if (!p.alive) {
      if (g.mode === "ctf" && !frozen) {
        p.respawn -= dt;
        if (p.respawn <= 0) { spawn(g, p); p.shield = 1.5; p.respawnedAt = g.time; g.events.push({ k: "respawn", id: p.id }); }
      }
      continue;
    }
    if (p.bot && !frozen) botThink(g, p, dt);
    const inp = p.input;
    if (frozen) {
      p.a = inp.a;
      continue;
    }
    // Waffenwechsel
    if (inp.w !== p.slot) {
      p.slot = inp.w;
      p.switchT = 0.4;
      p.reload = 0;
      p.ads = false;
    }
    const wid = p.weapons[p.slot];
    const w = WEAPONS[wid];
    p.ads = !!inp.z && !w.melee && !w.util && p.switchT <= 0 && p.reload <= 0;
    jumpStep(p, inp.j, dt);
    movePlayer(map, p, inp.mx, inp.my, dt, moveMul(p));
    p.a = inp.a;
    p.shield = Math.max(0, p.shield - dt);
    p.cd -= dt;
    p.switchT = Math.max(0, p.switchT - dt);
    p.bloom = Math.max(0, p.bloom - dt * 0.25);
    if (!w.melee && !w.util) {
      if (p.reload > 0) {
        p.reload -= dt;
        if (p.reload <= 0) { p.reload = 0; p.ammo[wid] = w.mag; }
      } else if ((inp.r && p.ammo[wid] < w.mag) || p.ammo[wid] <= 0) {
        p.reload = w.reload;
        p.ads = false;
      }
    }
    const trigger = inp.s && (w.auto || w.melee || !p.prevS);
    if (trigger && p.cd <= 0 && p.switchT <= 0 && p.reload <= 0 && (w.melee || p.ammo[wid] > 0)) {
      if (w.util && w.heal && p.hp >= C.HP) { p.prevS = inp.s; continue; }
      p.cd = w.cd;
      fire(g, p, wid);
    }
    p.prevS = inp.s;
    if (g.time - p.lastHit > C.REGEN_DELAY && p.hp < C.HP) p.hp = Math.min(C.HP, p.hp + C.REGEN * dt);
  }

  // Kugeln
  const alive = [];
  for (const b of g.bullets) {
    const w = WEAPONS[b.w];
    const stepLen = Math.hypot(b.vx, b.vy) * dt;
    const sub = Math.max(2, Math.ceil(stepLen / 12));
    let dead = false;
    for (let s = 0; s < sub && !dead; s++) {
      const ox = b.x, oy = b.y;
      b.x += (b.vx * dt) / sub;
      b.y += (b.vy * dt) / sub;
      b.dist += stepLen / sub;
      if (pointBlocked(map, b.x, b.y)) { dead = true; g.events.push({ k: "spark", x: Math.round(b.x), y: Math.round(b.y) }); break; }
      for (const p of g.players.values()) {
        if (!p.alive || p.team === b.team) continue;
        if (segCircle(ox, oy, b.x, b.y, p.x, p.y, C.RADIUS + 3)) {
          dead = true;
          const [f0, f1, fm] = w.falloff;
          const t = Math.max(0, Math.min(1, (b.dist - f0) / (f1 - f0)));
          damage(g, p, b.owner, w.dmg * (1 - t * (1 - fm)), b.x, b.y, b.w);
          break;
        }
      }
    }
    b.life -= dt;
    if (!dead && b.life > 0) alive.push(b);
  }
  g.bullets = alive;

  // Granaten
  const gl = [];
  for (const gr of g.grenades) {
    gr.t -= dt;
    const nx = gr.x + gr.vx * dt, ny = gr.y + gr.vy * dt;
    if (pointBlocked(map, nx, gr.y)) gr.vx *= -0.4; else gr.x = nx;
    if (pointBlocked(map, gr.x, ny)) gr.vy *= -0.4; else gr.y = ny;
    const fr = Math.exp(-dt * 2.2);
    gr.vx *= fr; gr.vy *= fr;
    if (gr.t > 0) { gl.push(gr); continue; }
    const w = WEAPONS[gr.wid] || WEAPONS.grenade;
    g.events.push({ k: "boom", x: Math.round(gr.x), y: Math.round(gr.y) });
    for (const p of g.players.values()) {
      if (!p.alive || (p.team === gr.team && p.id !== gr.owner)) continue;
      const d = Math.hypot(p.x - gr.x, p.y - gr.y);
      if (d > w.radius || !lineOfSight(map, gr.x, gr.y, p.x, p.y)) continue;
      const dmg = w.dmg * (1 - d / w.radius) * (p.id === gr.owner ? 0.5 : 1);
      if (dmg > 3) damage(g, p, gr.owner, dmg, p.x, p.y, gr.wid || "grenade");
    }
  }
  g.grenades = gl;

  if (g.mode === "ctf") {
    if (g.phase === "live") {
      flagStep(g, dt);
      if (!g.over && g.roundTime <= 0) {
        g.over = true;
        g.winner = g.score[0] === g.score[1] ? -1 : g.score[0] > g.score[1] ? 0 : 1;
        g.events.push({ k: "win", team: g.winner });
      }
    }
    return;
  }
  // Rundenende prüfen
  if (g.phase === "live") {
    const { a, n, hp } = teamAlive(g);
    if (n[0] && n[1]) {
      if (!a[0] && !a[1]) endRound(g, -1);
      else if (!a[0]) endRound(g, 1);
      else if (!a[1]) endRound(g, 0);
      else if (g.roundTime <= 0) {
        // Zeit abgelaufen: mehr Überlebende, dann mehr Leben
        const w = a[0] !== a[1] ? (a[0] > a[1] ? 0 : 1) : hp[0] !== hp[1] ? (hp[0] > hp[1] ? 0 : 1) : -1;
        endRound(g, w);
      }
    }
  }
}

export function snapshot(g) {
  const r = (v) => Math.round(v);
  return {
    t: "snap",
    time: Math.round(g.time * 10) / 10,
    ph: g.phase,
    pt: Math.ceil(g.phaseT),
    rd: g.round,
    sc: g.score,
    rt: Math.max(0, Math.ceil(g.roundTime)),
    p: [...g.players.values()].map((p) => [
      p.id, r(p.x), r(p.y), Math.round(p.a * 100) / 100, Math.ceil(p.hp), p.alive ? 1 : 0,
      p.team, p.ammo[p.weapons[p.slot]] || 0, p.reload > 0 ? 1 : 0, p.shield > 0 ? 1 : 0, p.kills, p.deaths,
      p.alive ? 0 : Math.ceil(p.respawn), p.seq || 0, WEAPON_IDS.indexOf(p.weapons[p.slot]), p.ads ? 1 : 0,
      WEAPON_IDS.indexOf(p.weapons[0]), p.switchT > 0 ? 1 : 0, p.slot, p.ammo[p.weapons[3]] || 0, Math.round(p.z || 0),
    ]),
    b: g.bullets.map((b) => [b.id, r(b.x), r(b.y), r(b.vx), r(b.vy), b.team, WEAPON_IDS.indexOf(b.w)]),
    gr: g.grenades.map((q) => [q.id, r(q.x), r(q.y), Math.round(q.t * 10) / 10]),
    fl: g.flags ? g.flags.map((f) => [r(f.x), r(f.y), f.state, f.carrier, f.state === 2 ? Math.ceil(f.dropT) : 0]) : undefined,
    mode: g.mode,
    ev: g.events.splice(0),
  };
}

export function results(g) {
  return [...g.players.values()].map((p) => ({
    id: p.id, name: p.name, team: p.team, bot: p.bot,
    kills: p.kills, deaths: p.deaths, dmg: Math.round(p.dmgDone), caps: p.caps || 0,
  }));
}
