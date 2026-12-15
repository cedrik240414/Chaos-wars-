// Gemeinsame Spiel-Simulation (läuft auf dem Server autoritativ und im Client für Training/Vorhersage)
import { MAPS, DEFAULT_MAP } from "./maps.js";

export const C = {
  TICK: 1 / 30,
  SPEED: 230,
  RADIUS: 18,
  HP: 100,
  BULLET_SPEED: 1500,
  RESPAWN: 3,
  SPAWN_SHIELD: 1.5,
  CAPTURE_TIME: 50, // Sekunden auf der Platte bis zum Sieg
  REGEN_DELAY: 4,
  REGEN: 12, // HP pro Sekunde nach REGEN_DELAY ohne Schaden
};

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
export const WEAPON_IDS = Object.keys(WEAPONS);
export const PRIMARIES = ["ar", "smg", "shotgun", "sniper"];
export const SLOT_CHOICES = [PRIMARIES, ["pistol", "revolver"], ["knife", "axe"], ["grenade", "medkit"]];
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

export function createGame(mapId, roster) {
  const map = getMap(mapId);
  const g = {
    map,
    mapId: map.id,
    time: 0,
    players: new Map(),
    bullets: [],
    grenades: [],
    nextBullet: 1,
    progress: [0, 0],
    holder: -1, // -1 frei, 0/1 Team hält, 2 umkämpft
    winner: -1,
    over: false,
    events: [],
  };
  for (const p of roster) addPlayer(g, p);
  return g;
}

export function addPlayer(g, { id, name, team, bot = false, skill = 0.6, loadout }) {
  const p = {
    id, name, team, bot, skill,
    x: 0, y: 0, a: team === 0 ? 0 : Math.PI,
    hp: C.HP, alive: true, respawn: 0, shield: 0,
    weapons: cleanLoadout(loadout, bot), slot: 0, ammo: {}, reload: 0, cd: 0, switchT: 0, bloom: 0, prevS: false, ads: false,
    lastHit: -99, kills: 0, deaths: 0, plateTime: 0,
    input: { mx: 0, my: 0, a: 0, s: false, r: false, w: 0, z: false },
    ai: { t: 0, tx: 0, ty: 0, strafe: 1 },
  };
  spawn(g, p);
  g.players.set(id, p);
  return p;
}

export function removePlayer(g, id) {
  g.players.delete(id);
}

function spawn(g, p) {
  const s = g.map.spawns[p.team];
  for (let i = 0; i < 30; i++) {
    p.x = rand(s.x + C.RADIUS, s.x + s.w - C.RADIUS);
    p.y = rand(s.y + C.RADIUS, s.y + s.h - C.RADIUS);
    if (!collides(g.map, p.x, p.y, C.RADIUS)) break;
  }
  p.a = Math.atan2(g.map.plate.y - p.y, g.map.plate.x - p.x);
  p.hp = C.HP;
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
// Wegfindung: Flussfeld (Breitensuche) von der Platte aus, einmal pro Karte berechnet
const FLOW_CELL = 30;
const flowCache = new Map();
function flowField(map) {
  let f = flowCache.get(map.id);
  if (f) return f;
  const cols = Math.ceil(map.w / FLOW_CELL), rows = Math.ceil(map.h / FLOW_CELL);
  const dist = new Int32Array(cols * rows).fill(-1);
  const free = new Uint8Array(cols * rows);
  const q = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const cx = (x + 0.5) * FLOW_CELL, cy = (y + 0.5) * FLOW_CELL;
    const i = y * cols + x;
    free[i] = collides(map, cx, cy, C.RADIUS + 3) ? 0 : 1;
    if (free[i] && Math.hypot(cx - map.plate.x, cy - map.plate.y) < map.plate.r * 0.6) { dist[i] = 0; q.push(i); }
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
  flowCache.set(map.id, f);
  return f;
}
function flowDir(map, x, y) {
  const f = flowField(map);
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
  if (!best) return [map.plate.x - x, map.plate.y - y];
  return [best[0] - x, best[1] - y];
}

function botThink(g, p, dt) {
  const ai = p.ai;
  const map = g.map;
  ai.t -= dt;
  // nächster sichtbarer Gegner
  let target = null, best = 1e9;
  for (const o of g.players.values()) {
    if (o.team === p.team || !o.alive) continue;
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (d < 750 && d < best && lineOfSight(map, p.x, p.y, o.x, o.y)) { best = d; target = o; }
  }
  if (ai.t <= 0) {
    ai.t = rand(0.6, 1.6);
    ai.strafe = Math.random() < 0.5 ? -1 : 1;
    const pl = map.plate;
    const ang = Math.random() * Math.PI * 2;
    const rr = Math.random() * pl.r * 0.7;
    ai.tx = pl.x + Math.cos(ang) * rr;
    ai.ty = pl.y + Math.sin(ang) * rr;
  }
  let mx, my;
  const farFromPlate = Math.hypot(map.plate.x - p.x, map.plate.y - p.y) > map.plate.r * 0.8;
  if (farFromPlate) [mx, my] = flowDir(map, p.x, p.y);
  else { mx = ai.tx - p.x; my = ai.ty - p.y; }
  const dl = Math.hypot(mx, my) || 1;
  mx /= dl; my /= dl;
  if (!farFromPlate && dl < 20) { mx = 0; my = 0; }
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
    if (util === "grenade" && p.ammo.grenade > 0 && best > 220 && best < 520 && (ai.nade || Math.random() < 0.01)) {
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
    if (p.weapons[3] === "medkit" && p.ammo.medkit > 0 && p.hp < 45) { p.input.w = 3; p.input.s = !p.prevS; }
  }
  // stecken geblieben? neues Ziel
  if (ai.lx !== undefined && Math.hypot(p.x - ai.lx, p.y - ai.ly) < 0.5 && (mx || my)) ai.t = 0;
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
  g.events.push({ k: "hit", id: victim.id, by: attackerId, x: Math.round(x), y: Math.round(y), d: Math.round(dmg) });
  if (victim.hp <= 0) {
    victim.alive = false;
    victim.hp = 0;
    victim.deaths++;
    victim.respawn = C.RESPAWN;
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
    if (wid === "medkit") {
      p.hp = Math.min(C.HP, p.hp + w.heal);
      g.events.push({ k: "heal", id: p.id });
    } else {
      g.grenades.push({
        id: g.nextBullet++, owner: p.id, team: p.team, x: p.x + Math.cos(p.a) * 26, y: p.y + Math.sin(p.a) * 26,
        vx: Math.cos(p.a) * 720, vy: Math.sin(p.a) * 720, t: w.fuse,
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

export function step(g, dt) {
  if (g.over) return;
  g.time += dt;
  const map = g.map;
  for (const p of g.players.values()) {
    if (!p.alive) {
      p.respawn -= dt;
      if (p.respawn <= 0) spawn(g, p);
      continue;
    }
    if (p.bot) botThink(g, p, dt);
    const inp = p.input;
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
      if (w.util && wid === "medkit" && p.hp >= C.HP) { p.prevS = inp.s; continue; }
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
    const w = WEAPONS.grenade;
    g.events.push({ k: "boom", x: Math.round(gr.x), y: Math.round(gr.y) });
    for (const p of g.players.values()) {
      if (!p.alive || (p.team === gr.team && p.id !== gr.owner)) continue;
      const d = Math.hypot(p.x - gr.x, p.y - gr.y);
      if (d > w.radius || !lineOfSight(map, gr.x, gr.y, p.x, p.y)) continue;
      const dmg = w.dmg * (1 - d / w.radius) * (p.id === gr.owner ? 0.5 : 1);
      if (dmg > 3) damage(g, p, gr.owner, dmg, p.x, p.y, "grenade");
    }
  }
  g.grenades = gl;

  // Platte in der Mitte
  const pl = map.plate;
  const on = [0, 0];
  for (const p of g.players.values()) {
    if (!p.alive) continue;
    if (Math.hypot(p.x - pl.x, p.y - pl.y) < pl.r) { on[p.team]++; p.onPlate = true; } else p.onPlate = false;
  }
  if (on[0] && on[1]) g.holder = 2;
  else if (on[0] || on[1]) {
    const t = on[0] ? 0 : 1;
    g.holder = t;
    g.progress[t] = Math.min(C.CAPTURE_TIME, g.progress[t] + dt);
    for (const p of g.players.values()) if (p.onPlate && p.team === t) p.plateTime += dt;
    if (g.progress[t] >= C.CAPTURE_TIME) {
      g.over = true;
      g.winner = t;
      g.events.push({ k: "win", team: t });
    }
  } else g.holder = -1;
}

export function snapshot(g) {
  const r = (v) => Math.round(v);
  return {
    t: "snap",
    time: Math.round(g.time * 10) / 10,
    pr: [Math.round(g.progress[0] * 10) / 10, Math.round(g.progress[1] * 10) / 10],
    h: g.holder,
    p: [...g.players.values()].map((p) => [
      p.id, r(p.x), r(p.y), Math.round(p.a * 100) / 100, Math.ceil(p.hp), p.alive ? 1 : 0,
      p.team, p.ammo[p.weapons[p.slot]] || 0, p.reload > 0 ? 1 : 0, p.shield > 0 ? 1 : 0, p.kills, p.deaths,
      p.alive ? 0 : Math.ceil(p.respawn), p.seq || 0, WEAPON_IDS.indexOf(p.weapons[p.slot]), p.ads ? 1 : 0,
      WEAPON_IDS.indexOf(p.weapons[0]), p.switchT > 0 ? 1 : 0, p.slot, p.ammo[p.weapons[3]] || 0,
    ]),
    b: g.bullets.map((b) => [b.id, r(b.x), r(b.y), r(b.vx), r(b.vy), b.team, WEAPON_IDS.indexOf(b.w)]),
    gr: g.grenades.map((q) => [q.id, r(q.x), r(q.y), Math.round(q.t * 10) / 10]),
    ev: g.events.splice(0),
  };
}

export function results(g) {
  return [...g.players.values()].map((p) => ({
    id: p.id, name: p.name, team: p.team, bot: p.bot,
    kills: p.kills, deaths: p.deaths, plateTime: Math.round(p.plateTime),
  }));
}
