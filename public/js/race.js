// Autorennen im Browser: Steuerung, eigenes Auto, Anzeige, lokales Bot-Rennen.
import { RC, TRACKS, TRACK_LIST, trackGeo, createRace, raceStep, raceSnapshot, raceResults, applyCarState, carStep, botDrive, bump, nearest } from "./racesim.js";
import { RaceView, drawTrack, carThumb, CAR_MODELS, CAR_COLORS } from "./race3d.js";

let D = null; // Abhängigkeiten aus main.js
let view = null;
let R = null; // laufendes Rennen (Client-Zustand)
const keys = new Set();
const touch = { gas: false, brake: false, left: false, right: false, nitro: false };

export function carPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem("cw_car") || "{}");
    return { car: CAR_MODELS[p.car] ? p.car : "sport", color: Number.isInteger(p.color) ? p.color % CAR_COLORS.length : 0 };
  } catch { return { car: "sport", color: 0 }; }
}
export function setCarPrefs(p) { localStorage.setItem("cw_car", JSON.stringify(p)); }

// ---------- Lokales Rennen gegen Bots ----------
export class LocalRace {
  constructor(trackId, roster, laps, handler) {
    this.local = true;
    this.trackId = trackId; this.roster = roster; this.laps = laps; this.handler = handler;
  }
  start() {
    this.r = createRace(this.trackId, this.roster, this.laps);
    this.handler({ t: "start", mode: "race", track: this.trackId, laps: this.r.laps, players: this.roster });
    this.last = performance.now(); this.acc = 0;
    this.timer = setInterval(() => {
      const now = performance.now();
      this.acc = Math.min(this.acc + (now - this.last) / 1000, 0.3);
      this.last = now;
      while (this.acc >= 0.05 && !this.r.over) { raceStep(this.r, 0.05); this.acc -= 0.05; }
      this.handler(raceSnapshot(this.r));
      if (this.r.over) {
        clearInterval(this.timer);
        this.handler({ t: "end", mode: "race", results: raceResults(this.r) });
      }
    }, 50);
  }
  send(msg) { if (msg.t === "car" && this.r) applyCarState(this.r, D.profile.id, msg); }
  close() { clearInterval(this.timer); }
}

// ---------- Start / Stop ----------
export function initRace(deps) {
  D = deps;
  const $ = D.$;
  addEventListener("keydown", (e) => {
    if (!R || e.target.tagName === "INPUT") return;
    keys.add(e.code);
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  addEventListener("blur", () => keys.clear());
  const hold = (id, key) => {
    const el = $(id), ids = new Set();
    const on = (e) => { e.preventDefault(); ids.add(e.pointerId); el.setPointerCapture?.(e.pointerId); touch[key] = true; el.classList.add("on"); D.audio(); };
    const off = (e) => { ids.delete(e.pointerId); if (!ids.size) { touch[key] = false; el.classList.remove("on"); } };
    el.addEventListener("pointerdown", on);
    for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(ev, off);
  };
  hold("rGas", "gas"); hold("rBrake", "brake"); hold("rLeft", "left"); hold("rRight", "right"); hold("rNitroBtn", "nitro");
  $("rExit").onclick = () => { if (confirm("Rennen verlassen?")) D.leave(); };
  $("rEndOk").onclick = () => { $("rEnd").classList.add("hidden"); D.afterEnd(); };
  addEventListener("resize", () => view && R && view.resize());
}

export function raceActive() { return !!R; }
// für automatische Tests
window.__race = { get R() { return R; }, touch };

export function startRace(m) {
  const $ = D.$;
  stopRace();
  if (!view) {
    try { view = new RaceView($("raceCanvas")); } catch { D.toast("3D wird von diesem Gerät nicht unterstützt"); return; }
  }
  const players = m.players.map((p, k) => ({ ...p, color: p.color ?? k }));
  view.load(m.track, players, D.profile.id);
  const G = trackGeo(m.track);
  const slot = players.findIndex((p) => p.id === D.profile.id);
  const g0 = G.grid[Math.max(0, slot) % G.grid.length];
  R = {
    track: m.track, G, laps: m.laps || TRACKS[m.track].laps, players, names: new Map(players.map((p) => [p.id, p])),
    me: { x: g0.x, y: g0.y, a: g0.a, vx: 0, vy: 0, v: 0, steer: 0, nitro: 1.5, idx: g0.idx },
    snaps: [], latest: null, phase: "count", sendT: 0, last: performance.now(), over: false, finished: false,
    wrongT: 0, shake: 0, startedAt: performance.now(), mini: null, lastCd: null,
  };
  // Minimap-Hintergrund
  const mc = $("rMini");
  R.mini = document.createElement("canvas");
  R.mini.width = mc.width; R.mini.height = mc.height;
  R.miniT = drawTrack(R.mini.getContext("2d"), m.track, mc.width, mc.height, 10, 5);
  $("rEnd").classList.add("hidden");
  $("rTouch").classList.toggle("hidden", !D.isTouch);
  $("rCenter").textContent = "";
  $("rPosOf").textContent = "/" + players.length;
  D.show("race");
  view.resize();
  D.audio();
  startEngine();
  requestAnimationFrame(frame);
}

export function stopRace() {
  R = null;
  stopEngine();
  keys.clear();
  for (const k in touch) touch[k] = false;
}

// ---------- Netz ----------
export function raceSnap(m) {
  if (!R) return;
  const cars = new Map();
  for (const c of m.c) cars.set(c[0], { id: c[0], x: c[1], y: c[2], a: c[3], v: c[4], lap: c[5], place: c[6], fin: !!c[7], finT: c[8], nb: !!c[9], vx: c[10], vy: c[11], rej: !!c[12] });
  const s = { rt: performance.now(), ph: m.ph, cd: m.cd, rtime: m.rt, laps: m.laps, cars };
  R.snaps.push(s);
  if (R.snaps.length > 30) R.snaps.shift();
  R.latest = s;
  R.phase = m.ph;
  const mine = cars.get(D.profile.id);
  if (mine && mine.rej) Object.assign(R.me, { x: mine.x, y: mine.y, a: mine.a, vx: mine.vx, vy: mine.vy }); // Server korrigiert
  if (mine && mine.fin) R.finished = true;
  if (m.ph === "count" && m.cd !== R.lastCd) { R.lastCd = m.cd; center(String(m.cd), "#fff", 900); D.sfx("tick"); }
  for (const ev of m.ev) {
    if (ev.k === "go") { center("LOS!", "#5fe08a", 900); D.sfx("start"); }
    else if (ev.k === "lap" && ev.id === D.profile.id) {
      const lap = Math.min(ev.lap, R.laps);
      center(ev.lap > R.laps ? "" : `Runde ${lap}/${R.laps}`, "#fff", 1400, `Letzte Runde: ${fmt(ev.t)}`);
      D.sfx("switch");
    } else if (ev.k === "finish") {
      const p = R.names.get(ev.id);
      if (ev.id === D.profile.id) { center("🏁 Ziel!", "#ffcc33", 2500, `Platz ${mine ? mine.place : "?"} · ${fmt(ev.t)}`); D.sfx("win"); }
      else D.feed(`🏁 ${p ? p.name : "?"} ist im Ziel (${fmt(ev.t)})`);
    }
  }
}

export function raceEnd(m) {
  if (!R) return;
  const $ = D.$;
  R.over = true;
  const res = m.results;
  const mine = res.find((r) => r.id === D.profile.id);
  const place = mine ? mine.place : 0;
  $("rEndTitle").textContent = place === 1 ? "🏆 Du hast gewonnen!" : place ? `Platz ${place} von ${res.length}` : "Rennen beendet";
  $("rEndTitle").style.color = place === 1 ? "#ffcc33" : "#fff";
  $("rEndSub").textContent = `${TRACKS[R.track].name} · ${R.laps} Runden`;
  const body = $("rEndBody");
  body.innerHTML = "";
  for (const r of res) {
    const tr = document.createElement("tr");
    if (r.id === D.profile.id) tr.className = "me";
    for (const v of [r.place + ".", r.name, r.finished ? fmt(r.time) : `Runde ${r.lap}/${R.laps}`, r.best ? fmt(r.best) : "–"]) {
      const td = document.createElement("td"); td.textContent = v; tr.appendChild(td);
    }
    body.appendChild(tr);
  }
  $("rEndCoins").textContent = "";
  if (m.coins && m.coins[D.profile.id]) {
    const c = m.coins[D.profile.id];
    $("rEndCoins").textContent = `+${c.earned} 🪙`;
    D.coinsTotal(c.total);
  } else if (D.isLocal() && mine) {
    D.api("reward", { kills: 0, rounds: place === 1 ? 2 : place <= 3 ? 1 : 0, won: place === 1, dur: (performance.now() - R.startedAt) / 1000 })
      .then((r) => { D.applyAccount(r.acc); $("rEndCoins").textContent = r.coins ? `+${r.coins} 🪙` : ""; })
      .catch(() => {});
  }
  $("rEnd").classList.remove("hidden");
  if (place !== 1) D.sfx(place <= 3 ? "win" : "lose");
}

// ---------- Anzeige ----------
function fmt(t) {
  if (t == null) return "–";
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, "0")}`;
}
function center(text, color, ms, sub) {
  const el = D.$("rCenter");
  el.innerHTML = "";
  el.append(text);
  if (sub) { const s = document.createElement("small"); s.textContent = sub; el.appendChild(s); }
  el.style.color = color;
  el.classList.remove("hidden");
  clearTimeout(center._t);
  center._t = setTimeout(() => el.classList.add("hidden"), ms);
}

function input() {
  let th = 0, st = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp") || touch.gas) th += 1;
  if (keys.has("KeyS") || keys.has("ArrowDown") || touch.brake) th -= 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft") || touch.left) st -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight") || touch.right) st += 1;
  const n = keys.has("ShiftLeft") || keys.has("ShiftRight") || keys.has("Space") || touch.nitro;
  return { th, st, n };
}

function others(now) {
  const snaps = R.snaps;
  if (!snaps.length) return [];
  const rt = now - 110;
  let a = snaps[snaps.length - 1], b = a;
  for (let i = snaps.length - 1; i > 0; i--) if (snaps[i - 1].rt <= rt) { a = snaps[i - 1]; b = snaps[i]; break; }
  const t = b === a ? 1 : Math.max(0, Math.min(1, (rt - a.rt) / (b.rt - a.rt)));
  const out = [];
  for (const cb of b.cars.values()) {
    if (cb.id === D.profile.id) continue;
    const ca = a.cars.get(cb.id) || cb;
    let da = cb.a - ca.a;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const prev = R.prevA && R.prevA.get(cb.id);
    out.push({ ...cb, x: ca.x + (cb.x - ca.x) * t, y: ca.y + (cb.y - ca.y) * t, a: ca.a + da * t, v: ca.v + (cb.v - ca.v) * t, steer: Math.max(-1, Math.min(1, da * 4)), prev });
  }
  return out;
}

function frame(now) {
  if (!R) return;
  requestAnimationFrame(frame);
  const $ = D.$;
  const dt = Math.min(0.12, (now - R.last) / 1000);
  R.last = now;
  const me = R.me, G = R.G;
  const inp = input();
  const racing = R.phase === "race" && !R.over;
  const list = others(now);
  if (racing) {
    const ctrl = R.finished ? botDrive(G, me, 0.5, dt) : inp; // nach dem Ziel fährt der Autopilot
    if (R.finished) ctrl.th = Math.min(ctrl.th, 0.4);
    const steps = Math.max(1, Math.ceil(dt / (1 / 60)));
    for (let i = 0; i < steps; i++) carStep(G, me, ctrl, dt / steps);
    for (const o of list) if (bump(me, { ...o }, false)) R.shake = Math.max(R.shake, 0.25);
    if (me.hitWall > 6) { R.shake = Math.max(R.shake, Math.min(0.6, me.hitWall / 30)); D.sfx("hurt"); }
    me.hitWall = 0;
    // falsche Richtung?
    const i = me.idx;
    const dot = Math.cos(me.a) * G.tx[i] + Math.sin(me.a) * G.ty[i];
    R.wrongT = dot < -0.3 && Math.abs(me.v) > 3 ? R.wrongT + dt : 0;
    R.sendT -= dt;
    if (R.sendT <= 0) {
      R.sendT = 0.05;
      const tr = D.transport();
      if (tr) tr.send({ t: "car", x: me.x, y: me.y, a: me.a, vx: me.vx, vy: me.vy, v: me.v, nb: me.nb });
    }
  } else me.steer += (inp.st - me.steer) * Math.min(1, dt * 9);
  R.shake *= Math.exp(-dt * 8);
  $("rWarn").classList.toggle("hidden", R.wrongT < 0.8);
  view.render({ dt, cars: [{ id: D.profile.id, ...me }, ...list], me, shake: R.shake });
  engine(me, racing);
  // HUD
  const s = R.latest;
  const mine = s && s.cars.get(D.profile.id);
  $("rSpeed").textContent = Math.round(Math.abs(me.v) * 3.6);
  $("rNitro").style.width = (me.nitro / RC.NITRO_MAX) * 100 + "%";
  $("rNitroBtn").classList.toggle("empty", me.nitro < 0.1);
  if (mine) {
    $("rPos").textContent = mine.place;
    $("rLap").textContent = `Runde ${Math.max(1, Math.min(mine.lap, R.laps))}/${R.laps}`;
    $("rTime").textContent = fmt(mine.fin ? mine.finT : s.ph === "race" ? s.rtime + (now - s.rt) / 1000 : 0);
  }
  // Minimap
  const mc = $("rMini"), ctx = mc.getContext("2d"), T = R.miniT;
  ctx.clearRect(0, 0, mc.width, mc.height);
  ctx.drawImage(R.mini, 0, 0);
  for (const o of list) { ctx.fillStyle = "#" + CAR_COLORS[(R.names.get(o.id)?.color ?? 0) % CAR_COLORS.length].toString(16).padStart(6, "0"); ctx.beginPath(); ctx.arc(T.ox + o.x * T.s, T.oy + o.y * T.s, 3.5, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#ffcc33"; ctx.strokeStyle = "#000"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(T.ox + me.x * T.s, T.oy + me.y * T.s, 5, 0, 7); ctx.fill(); ctx.stroke();
}

// ---------- Motorgeräusch ----------
let eng = null;
function startEngine() {
  const ac = D.audio();
  if (!ac || eng) return;
  try {
    const o1 = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o1.type = "sawtooth"; o2.type = "square";
    f.type = "lowpass"; f.frequency.value = 600;
    g.gain.value = 0;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(ac.destination);
    o1.start(); o2.start();
    eng = { o1, o2, f, g, ac };
  } catch {}
}
function engine(me, racing) {
  if (!eng) return;
  const v = Math.abs(me.v), gearV = 13;
  const rpm = 0.25 + ((v % gearV) / gearV) * 0.6 + Math.min(1, v / 66) * 0.25;
  const t = eng.ac.currentTime;
  eng.o1.frequency.setTargetAtTime(45 + rpm * 120, t, 0.05);
  eng.o2.frequency.setTargetAtTime(22 + rpm * 60, t, 0.05);
  eng.f.frequency.setTargetAtTime(400 + rpm * 1400 + (me.nb ? 800 : 0), t, 0.05);
  eng.g.gain.setTargetAtTime(racing || v > 1 ? 0.05 + rpm * 0.05 : 0.03, t, 0.1);
}
function stopEngine() {
  if (!eng) return;
  try { eng.g.gain.value = 0; eng.o1.stop(); eng.o2.stop(); } catch {}
  eng = null;
}

// ---------- Auswahl-Bausteine (Strecken / Autos) ----------
export function renderTrackCards(el, selected, onPick, locked) {
  el.innerHTML = "";
  for (const t of TRACK_LIST) {
    const b = document.createElement("button");
    b.className = "map-card" + (t.id === selected ? " on" : "");
    b.disabled = !!locked;
    const cv = document.createElement("canvas");
    cv.width = 220; cv.height = 140;
    const g = cv.getContext("2d");
    g.fillStyle = { stadt: "#55595e", wald: "#3f6b35", wueste: "#cdb27c", schnee: "#dfe6ec" }[t.theme];
    g.fillRect(0, 0, 220, 140);
    drawTrack(g, t.id, 220, 140, 14, 6);
    const body = document.createElement("div");
    body.className = "mc-body";
    const len = Math.round(trackGeo(t.id).len);
    body.innerHTML = `<b></b><small></small>`;
    body.querySelector("b").textContent = t.name;
    body.querySelector("small").textContent = `${t.desc} (${(len / 1000).toFixed(1)} km)`;
    b.append(cv, body);
    b.onclick = () => onPick(t.id);
    el.appendChild(b);
  }
}
export function renderCarPicker(el, pref, onChange) {
  el.innerHTML = "";
  const cars = document.createElement("div");
  cars.className = "car-pick";
  for (const id in CAR_MODELS) {
    const b = document.createElement("button");
    b.className = "car-card" + (id === pref.car ? " on" : "");
    const img = new Image();
    img.src = carThumb(id, pref.color);
    const nm = document.createElement("b");
    nm.textContent = CAR_MODELS[id].name;
    b.append(img, nm);
    b.onclick = () => onChange({ ...pref, car: id });
    cars.appendChild(b);
  }
  const sw = document.createElement("div");
  sw.className = "swatches";
  CAR_COLORS.forEach((c, i) => {
    const b = document.createElement("button");
    b.className = "sw" + (i === pref.color ? " on" : "");
    b.style.background = "#" + c.toString(16).padStart(6, "0");
    b.title = "Farbe " + (i + 1);
    b.onclick = () => onChange({ ...pref, color: i });
    sw.appendChild(b);
  });
  el.append(cars, sw);
}
