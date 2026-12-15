// Autorennen: Strecken, Fahrphysik, Runden, Bot-Fahrer.
// Gemeinsam für Server (Lobby) und Browser (Bot-Rennen + eigenes Auto).
// Einheiten: Meter und Sekunden. Strecke liegt in der x/y-Ebene (y = später z in 3D).

export const RC = {
  WIDTH: 15, // Streckenbreite
  WALL: 9, // Abstand Streckenrand → Leitplanke
  MAXV: 52, // ~187 km/h
  NITRO_V: 66, // ~238 km/h
  NITRO_MAX: 3, // Sekunden Nitro
  NITRO_REFILL: 0.12, // pro Sekunde
  ACCEL: 15,
  BRAKE: 32,
  REV: 12,
  CAR_R: 1.6, // Kollisionsradius
  COUNTDOWN: 3,
  SECTORS: 8,
  AFTER_FINISH: 25, // Sekunden nach dem Ersten, dann ist Schluss
  MAX_TIME: 420,
};

// Kontrollpunkte (geschlossene Kurve, im Uhrzeigersinn egal). Start/Ziel bei Punkt 0.
export const TRACKS = {
  stadtkurs: {
    id: "stadtkurs", name: "Stadtkurs", desc: "Schnelle Geraden zwischen Hochhäusern und eine enge Schikane.",
    theme: "stadt", laps: 3,
    pts: [[0, 0], [160, 0], [260, 0], [330, 25], [355, 90], [330, 150], [270, 170], [235, 210], [250, 265], [215, 320],
      [140, 330], [60, 330], [-20, 320], [-70, 270], [-60, 215], [-110, 175], [-150, 120], [-130, 50], [-70, 8]],
  },
  waldring: {
    id: "waldring", name: "Waldring", desc: "Flüssige Kurven durch dichten Tannenwald.",
    theme: "wald", laps: 3,
    pts: [[0, 0], [120, -20], [230, 10], [300, 80], [290, 170], [220, 210], [150, 180], [90, 210], [70, 290], [0, 340],
      [-110, 330], [-180, 260], [-170, 170], [-110, 120], [-150, 60], [-110, 10]],
  },
  wuestenpiste: {
    id: "wuestenpiste", name: "Wüstenpiste", desc: "Lange Vollgas-Geraden und eine Haarnadelkurve im Sand.",
    theme: "wueste", laps: 3,
    pts: [[0, 0], [200, 0], [380, 0], [450, 40], [460, 110], [410, 150], [300, 150], [250, 190], [280, 250], [250, 300],
      [120, 310], [-20, 300], [-90, 250], [-95, 170], [-60, 120], [-120, 80], [-100, 20]],
  },
  schneekurs: {
    id: "schneekurs", name: "Schneekurs", desc: "Winterstrecke mit Kehren durch ein verschneites Bergdorf.",
    theme: "schnee", laps: 3,
    pts: [[0, 0], [140, 0], [230, 40], [240, 120], [180, 160], [110, 140], [70, 190], [120, 250], [210, 260], [260, 320],
      [200, 380], [60, 380], [-40, 340], [-60, 250], [-20, 180], [-80, 120], [-90, 50], [-50, 10]],
  },
};
export const TRACK_LIST = Object.values(TRACKS);
export const DEFAULT_TRACK = "stadtkurs";
export function cleanTrack(id) { return TRACKS[id] ? id : DEFAULT_TRACK; }

// ---------- Streckengeometrie (Catmull-Rom, gleichmäßig abgetastet) ----------
const geoCache = {};
export function trackGeo(id) {
  id = cleanTrack(id);
  if (geoCache[id]) return geoCache[id];
  const P = TRACKS[id].pts;
  const n = P.length;
  const dense = [];
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    for (let k = 0; k < 40; k++) {
      const t = k / 40, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      dense.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  // gleichmäßig alle STEP Meter
  const STEP = 2;
  let total = 0;
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1], b = dense[i % dense.length];
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
    cum.push(total);
  }
  const N = Math.floor(total / STEP);
  const x = new Float32Array(N), y = new Float32Array(N), tx = new Float32Array(N), ty = new Float32Array(N);
  let j = 0;
  for (let i = 0; i < N; i++) {
    const s = (i / N) * total;
    while (cum[j + 1] < s) j++;
    const a = dense[j], b = dense[(j + 1) % dense.length];
    const u = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
    x[i] = a[0] + (b[0] - a[0]) * u;
    y[i] = a[1] + (b[1] - a[1]) * u;
  }
  for (let i = 0; i < N; i++) {
    const a = (i - 1 + N) % N, b = (i + 1) % N;
    const dx = x[b] - x[a], dy = y[b] - y[a], l = Math.hypot(dx, dy) || 1;
    tx[i] = dx / l; ty[i] = dy / l;
  }
  // Kurvenradius → sichere Geschwindigkeit für Bots (mit Bremsweg rückwärts verteilt)
  const vSafe = new Float32Array(N);
  const W = 6;
  for (let i = 0; i < N; i++) {
    const a = (i - W + N) % N, b = (i + W) % N;
    let da = Math.atan2(ty[b], tx[b]) - Math.atan2(ty[a], tx[a]);
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const r = (2 * W * STEP) / Math.max(1e-3, Math.abs(da));
    vSafe[i] = Math.max(12, Math.min(RC.MAXV, (r - 7) / turnK));
  }
  for (let pass = 0; pass < 3; pass++)
    for (let i = N - 1; i >= 0; i--) {
      const nx = vSafe[(i + 1) % N];
      vSafe[i] = Math.min(vSafe[i], Math.sqrt(nx * nx + 2 * 20 * STEP));
    }
  // Startaufstellung: hinter der Linie, versetzt in zwei Reihen
  const grid = [];
  for (let k = 0; k < 12; k++) {
    const back = 10 + k * 7;
    const i = (N - Math.round(back / STEP)) % N;
    const side = (k % 2 ? 1 : -1) * 3.6;
    grid.push({ x: x[i] - ty[i] * side, y: y[i] + tx[i] * side, a: Math.atan2(ty[0], tx[0]), idx: i });
  }
  // Begrenzung für Kamera/Minimap
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (let i = 0; i < N; i++) { minX = Math.min(minX, x[i]); maxX = Math.max(maxX, x[i]); minY = Math.min(minY, y[i]); maxY = Math.max(maxY, y[i]); }
  return (geoCache[id] = { id, N, STEP, len: total, x, y, tx, ty, vSafe, grid, box: { minX, minY, maxX, maxY } });
}

// nächster Streckenpunkt (lokal suchen, wenn ein alter Index bekannt ist)
export function nearest(G, px, py, hint = -1, win = 40) {
  let best = -1, bd = 1e18;
  if (hint >= 0) {
    for (let k = -win; k <= win; k++) {
      const i = (hint + k + G.N) % G.N;
      const d = (G.x[i] - px) ** 2 + (G.y[i] - py) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    if (bd < 40 * 40) return best;
  }
  for (let i = 0; i < G.N; i += 2) {
    const d = (G.x[i] - px) ** 2 + (G.y[i] - py) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
// seitlicher Abstand zur Mittellinie (vorzeichenbehaftet)
export function lateral(G, i, px, py) {
  return (px - G.x[i]) * -G.ty[i] + (py - G.y[i]) * G.tx[i];
}

// ---------- Fahrphysik (Arcade) ----------
const turnK = 0.85; // Wenderadius = 7 + v * turnK
export function newCar(G, slot) {
  const g = G.grid[slot % G.grid.length];
  return { x: g.x, y: g.y, a: g.a, vx: 0, vy: 0, v: 0, steer: 0, nitro: 1.5, nb: false, idx: g.idx, off: false, drift: 0 };
}
// inp: { th: -1..1 (Gas/Bremse), st: -1..1 (Lenkung), n: Nitro }
export function carStep(G, car, inp, dt) {
  const ca = Math.cos(car.a), sa = Math.sin(car.a);
  let f = car.vx * ca + car.vy * sa; // vorwärts
  let l = -car.vx * sa + car.vy * ca; // seitwärts
  car.idx = nearest(G, car.x, car.y, car.idx);
  const lat = lateral(G, car.idx, car.x, car.y);
  const half = RC.WIDTH / 2;
  car.off = Math.abs(lat) > half + 0.8;
  const nitroOn = !!inp.n && car.nitro > 0.05 && f > 5 && !car.off;
  car.nb = nitroOn;
  if (nitroOn) car.nitro = Math.max(0, car.nitro - dt);
  else car.nitro = Math.min(RC.NITRO_MAX, car.nitro + RC.NITRO_REFILL * dt);
  const maxV = (nitroOn ? RC.NITRO_V : RC.MAXV) * (car.off ? 0.5 : 1) * (car.maxMul || 1);
  const th = Math.max(-1, Math.min(1, inp.th || 0));
  if (th > 0) {
    if (f < 0) f += RC.BRAKE * th * dt;
    else f += (RC.ACCEL * (1 - Math.min(1, f / maxV)) + (nitroOn ? 14 : 2)) * th * dt;
  } else if (th < 0) {
    if (f > 0.5) f += RC.BRAKE * th * dt;
    else f = Math.max(-RC.REV, f + RC.ACCEL * 0.6 * th * dt);
  } else {
    f -= Math.sign(f) * Math.min(Math.abs(f), 3 * dt); // ausrollen
  }
  if (f > maxV) f -= Math.min(f - maxV, (car.off ? 30 : 10) * dt);
  f -= f * 0.02 * dt; // Luftwiderstand
  // Lenkung: weich nachführen
  const st = Math.max(-1, Math.min(1, inp.st || 0));
  car.steer += (st - car.steer) * Math.min(1, dt * 9);
  const R = 7 + Math.abs(f) * turnK;
  const yaw = (car.steer * f) / R;
  car.a += yaw * dt;
  // Seitenführung (wenig Grip = Drift)
  const grip = car.off ? 3 : th < 0 && Math.abs(car.steer) > 0.6 && f > 25 ? 2.2 : 7;
  l += -f * yaw * dt * 0.35; // leichtes Ausbrechen in schnellen Kurven
  l *= Math.exp(-grip * dt);
  car.drift = Math.abs(l);
  const na = car.a, nc = Math.cos(na), ns = Math.sin(na);
  car.vx = nc * f - ns * l;
  car.vy = ns * f + nc * l;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.v = f;
  // Leitplanke
  const i2 = nearest(G, car.x, car.y, car.idx);
  const lat2 = lateral(G, i2, car.x, car.y);
  const lim = half + RC.WALL;
  if (Math.abs(lat2) > lim) {
    const s = Math.sign(lat2), nx = -G.ty[i2] * s, ny = G.tx[i2] * s;
    const over = Math.abs(lat2) - lim;
    car.x -= nx * over; car.y -= ny * over;
    const vn = car.vx * nx + car.vy * ny;
    if (vn > 0) { car.vx -= nx * vn * 1.4; car.vy -= ny * vn * 1.4; }
    car.vx *= 0.93; car.vy *= 0.93;
    car.hitWall = Math.max(car.hitWall || 0, vn);
  }
  car.idx = i2;
}
// zwei Autos auseinanderschieben
export function bump(a, b, moveB = true) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
  const min = RC.CAR_R * 2;
  if (d >= min || d < 1e-4) return false;
  const nx = dx / d, ny = dy / d, push = (min - d) / (moveB ? 2 : 1);
  a.x -= nx * push; a.y -= ny * push;
  if (moveB) { b.x += nx * push; b.y += ny * push; }
  const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (rel < 0) {
    const imp = rel * 0.5;
    a.vx += nx * imp; a.vy += ny * imp;
    if (moveB) { b.vx -= nx * imp; b.vy -= ny * imp; }
  }
  return true;
}

// ---------- Bot-Fahrer ----------
export function botDrive(G, car, skill, dt, lane = 0) {
  const look = Math.round((8 + Math.max(0, car.v) * 0.45) / G.STEP);
  const i = (car.idx + look) % G.N;
  const tx = G.x[i] - G.ty[i] * lane, ty = G.y[i] + G.tx[i] * lane;
  let da = Math.atan2(ty - car.y, tx - car.x) - car.a;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;
  // vorausschauend: niedrigste sichere Geschwindigkeit der nächsten ~35 m
  let vt = 999;
  for (let k = 0; k < 35 / G.STEP; k += 2) vt = Math.min(vt, G.vSafe[(car.idx + k) % G.N]);
  vt *= 0.86 + skill * 0.16;
  const th = Math.abs(da) > 1.6 ? -1 : car.v > vt + 2 ? -1 : car.v > vt ? 0 : 1;
  const st = Math.max(-1, Math.min(1, da * 2.6));
  const n = skill > 0.5 && car.v > 30 && vt > RC.MAXV - 1 && Math.abs(da) < 0.06;
  return { th, st, n };
}

// ---------- Rennen ----------
export function createRace(trackId, roster, laps) {
  const G = trackGeo(trackId);
  const r = {
    trackId: G.id, G, laps: Math.max(1, Math.min(5, laps || TRACKS[G.id].laps)),
    time: 0, phase: "count", cd: RC.COUNTDOWN, startT: 0, firstFinish: 0,
    cars: new Map(), over: false, events: [], order: [],
  };
  roster.forEach((p, k) => addRacer(r, p, k));
  return r;
}
export function addRacer(r, p, slot) {
  const car = newCar(r.G, slot);
  Object.assign(car, {
    id: p.id, name: p.name, bot: !!p.bot, skill: p.skill || 0.6, model: p.car || "sport", color: p.color || 0,
    lap: 0, sec: RC.SECTORS, prog: 0, finished: false, finT: 0, lapStart: 0, best: 0, lastT: 0, place: slot + 1,
    lane: ((slot % 3) - 1) * 2.4, inp: { th: 0, st: 0, n: false },
  });
  r.cars.set(p.id, car);
}
export function removeRacer(r, id) { r.cars.delete(id); }

// Fortschritt (Sektoren in Reihenfolge, Runde beim Überqueren der Linie)
function progress(r, car) {
  const G = r.G;
  const sec = Math.floor((car.idx / G.N) * RC.SECTORS);
  if (car.sec < RC.SECTORS && sec === car.sec) car.sec++;
  if (car.sec >= RC.SECTORS && sec === 0) {
    car.lap++;
    car.sec = 1;
    if (car.lap > 1) {
      const lt = r.time - car.lapStart;
      if (!car.best || lt < car.best) car.best = lt;
      r.events.push({ k: "lap", id: car.id, lap: car.lap, t: Math.round(lt * 100) / 100 });
    }
    car.lapStart = r.time;
    if (car.lap > r.laps && !car.finished) {
      car.finished = true;
      car.finT = r.time - r.startT;
      if (!r.firstFinish) r.firstFinish = r.time;
      r.events.push({ k: "finish", id: car.id, t: Math.round(car.finT * 100) / 100 });
    }
  }
  const s = car.idx * G.STEP;
  // vor dem ersten Überqueren zählt die Strecke "vor der Linie" negativ
  car.prog = car.finished ? 1e9 - car.finT : car.lap * G.len + (car.lap === 0 ? s - G.len : s);
}

// Zustand vom Client übernehmen (eigene Autos werden im Browser simuliert) – mit Plausibilitätsprüfung
export function applyCarState(r, id, st) {
  const car = r.cars.get(id);
  if (!car || car.bot || car.finished) return;
  const n = (v) => (Number.isFinite(+v) ? +v : NaN);
  const x = n(st.x), y = n(st.y), a = n(st.a), vx = n(st.vx), vy = n(st.vy);
  if ([x, y, a, vx, vy].some(Number.isNaN)) return;
  if (r.phase === "count") return;
  const dt = Math.max(0.05, r.time - (car.lastT || r.time - 0.05));
  const maxD = RC.NITRO_V * 1.35 * dt + 4;
  if (Math.hypot(x - car.x, y - car.y) > maxD || Math.hypot(vx, vy) > RC.NITRO_V * 1.2) { car.reject = (car.reject || 0) + 1; return; }
  const i = nearest(r.G, x, y, car.idx);
  if (Math.abs(lateral(r.G, i, x, y)) > RC.WIDTH / 2 + RC.WALL + 3) return;
  Object.assign(car, { x, y, a, vx, vy, idx: i, v: n(st.v) || 0, nb: !!st.nb, lastT: r.time, reject: 0 });
}

export function raceStep(r, dt) {
  if (r.over) return;
  r.time += dt;
  if (r.phase === "count") {
    r.cd -= dt;
    if (r.cd <= 0) { r.phase = "race"; r.startT = r.time; for (const c of r.cars.values()) c.lapStart = r.time; r.events.push({ k: "go" }); }
    return;
  }
  const cars = [...r.cars.values()];
  for (const c of cars) {
    if (!c.bot) continue;
    if (c.finished) { // nach dem Ziel ausrollen
      carStep(r.G, c, { th: 0, st: botDrive(r.G, c, c.skill, dt, c.lane).st, n: false }, dt);
      continue;
    }
    // Abstand halten: Spur wechseln, wenn jemand direkt vor einem fährt
    c.inp = botDrive(r.G, c, c.skill, dt, c.lane);
    // Gummiband: weit hinter dem Führenden etwas schneller
    c.maxMul = 1;
    carStep(r.G, c, c.inp, dt);
  }
  // Kollisionen (Bots weichen aus, Menschen werden im eigenen Browser geschoben)
  for (let i = 0; i < cars.length; i++)
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j];
      if (a.bot && b.bot) bump(a, b, true);
      else if (a.bot && !b.bot) bump(a, b, false); // nur den Bot verschieben
      else if (!a.bot && b.bot) bump(b, a, false);
    }
  for (const c of cars) progress(r, c);
  // Platzierung
  r.order = cars.sort((a, b) => b.prog - a.prog).map((c) => c.id);
  r.order.forEach((id, k) => (r.cars.get(id).place = k + 1));
  // Ende
  const humans = cars.filter((c) => !c.bot);
  const allHumansDone = humans.length > 0 && humans.every((c) => c.finished);
  if (allHumansDone || cars.every((c) => c.finished) || (r.firstFinish && r.time - r.firstFinish > RC.AFTER_FINISH) || r.time > RC.MAX_TIME) {
    r.over = true;
    r.events.push({ k: "over" });
  }
}

export function raceSnapshot(r) {
  const R2 = (v) => Math.round(v * 100) / 100;
  return {
    t: "rsnap",
    time: R2(r.time), ph: r.phase, cd: Math.ceil(r.cd), laps: r.laps,
    rt: r.phase === "race" ? R2(r.time - r.startT) : 0,
    c: [...r.cars.values()].map((c) => [c.id, R2(c.x), R2(c.y), R2(c.a), R2(c.v), c.lap, c.place, c.finished ? 1 : 0, R2(c.finT), c.nb ? 1 : 0, R2(c.vx), R2(c.vy), c.reject > 2 ? 1 : 0]),
    ev: r.events.splice(0),
  };
}

export function raceResults(r) {
  const cars = [...r.cars.values()].sort((a, b) => b.prog - a.prog);
  return cars.map((c, k) => ({
    id: c.id, name: c.name, bot: c.bot, place: k + 1, finished: c.finished,
    time: c.finished ? Math.round(c.finT * 100) / 100 : null, best: c.best ? Math.round(c.best * 100) / 100 : null, lap: Math.min(c.lap, r.laps),
  }));
}

// Münzen je Platz (Index = Platz-1); mit Bots im Rennen gibt es weniger
export const RACE_COINS = [[120, 80, 60, 40, 30, 25, 20, 20], [45, 30, 22, 15, 12, 10, 8, 8]];
export function raceCoins(place, bots) {
  const t = RACE_COINS[bots ? 1 : 0];
  return t[Math.min(t.length - 1, place - 1)];
}
