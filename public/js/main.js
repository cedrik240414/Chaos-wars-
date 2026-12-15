// Chaos Wars – Client: Menüs, Lobby, Netzwerk, Steuerung, Darstellung
import {
  C, TEAM_NAMES, TEAM_COLORS, WEAPONS, WEAPON_IDS, SLOT_CHOICES, SLOT_NAMES, cleanLoadout,
  getMap, movePlayer, jumpStep, createGame, setInput, step, snapshot, results, MODES, flagHome,
} from "./sim.js";
import { MAP_LIST, DEFAULT_MAP } from "./maps.js";
import { buildMapLayer, drawMapPreview } from "./render.js";
import { World } from "./world3d.js";
import { LobbyStage } from "./lobby3d.js";
import { initRace, startRace, stopRace, raceSnap, raceEnd, raceActive, LocalRace, renderTrackCards, renderCarPicker, carPrefs, setCarPrefs } from "./race.js";
import { DEFAULT_TRACK } from "./racesim.js";
import { weaponThumb } from "./thumbs.js";
import { SKINS, CAMOS, SKIN_IDS, CAMO_IDS, cleanSkin, cleanCamo } from "./skins.js";
import { PRICES, REWARDS, account, setAccount, getCoins, addCoinsPreview, isOwned } from "./shop.js";

const $ = (id) => document.getElementById(id);
const TICK = 0.05;
const API = (window.CHAOS_SERVER || "").replace(/\/$/, "");

// ---------------- Account ----------------
let myVersion = null, updateReady = false, stage = null;
const profile = { id: "", name: "" };
function myName() { return profile.name; }
async function api(route, body = {}) {
  const r = await fetch(API + "/api/account/" + route, {
    method: "POST",
    body: JSON.stringify({ ...body, token: localStorage.getItem("cw_token") || "" }),
  });
  let data = {};
  try { data = await r.json(); } catch {}
  if (!r.ok) {
    const e = new Error(data.error || "Server nicht erreichbar");
    e.status = r.status;
    throw e;
  }
  return data;
}

// ---------------- Bildschirme ----------------
const screens = ["login", "menu", "training", "lobby", "queue", "board", "help", "loadout", "admin", "raceSetup", "race"];
function show(name) {
  if (updateReady && !game && !raceActive() && (name === "menu" || name === "training" || name === "raceSetup")) { location.reload(); return; }
  if (name === "menu" && account.acc) refreshAccount();
  for (const s of screens) $(s).classList.toggle("hidden", s !== name);
  if (stage) name === "lobby" ? stage.start() : stage.stop();
  $("hud").classList.toggle("hidden", name !== "game");
  if (name !== "game") $("endScreen").classList.add("hidden");
}
function toast(msg, ms = 2800) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.add("hidden"), ms);
}
document.querySelectorAll("[data-back]").forEach((b) => b.addEventListener("click", () => show("menu")));
$("btnHelp").onclick = () => show("help");

// iOS ignoriert user-scalable=no: Doppeltipp- und Pinch-Zoom selbst verhindern
for (const ev of ["gesturestart", "gesturechange", "gestureend"]) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });
let lastTouchEnd = 0;
document.addEventListener("touchend", (e) => {
  const now = Date.now();
  const tag = e.target && e.target.tagName;
  if (now - lastTouchEnd < 350 && tag !== "INPUT" && tag !== "SELECT" && tag !== "TEXTAREA") e.preventDefault();
  lastTouchEnd = now;
}, { passive: false });
document.addEventListener("touchmove", (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

const isTouch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
if (isTouch) document.body.classList.add("touch");

// ---------------- Server-Status ----------------
let online = false;
async function checkServer() {
  try {
    const r = await fetch(API + "/api/health", { cache: "no-store" });
    online = r.ok && (await r.json()).ok;
  } catch { online = false; }
  for (const id of ["btnCreate", "btnJoin", "btnQuick", "btnBoard"]) $(id).disabled = !online;
  $("serverStatus").textContent = online
    ? "🟢 Online-Server verbunden"
    : "🔴 Kein Online-Server erreichbar – du kannst gegen Bots spielen.";
}
checkServer();

// Einladungslink ?lobby=CODE
const params = new URLSearchParams(location.search);
if (params.get("lobby")) $("codeInput").value = params.get("lobby").toUpperCase();

// ---------------- Kartenauswahl ----------------
function renderMapCards(container, selected, onPick, locked) {
  if (!container._built) {
    container.innerHTML = "";
    for (const m of MAP_LIST) {
      const b = document.createElement("button");
      b.className = "map-card" + (m.id === DEFAULT_MAP ? " main" : "");
      b.dataset.map = m.id;
      const cv = document.createElement("canvas");
      b.appendChild(cv);
      const body = document.createElement("div");
      body.className = "mc-body";
      body.innerHTML = `<b></b><small></small>`;
      body.querySelector("b").textContent = m.name;
      body.querySelector("small").textContent = m.desc;
      b.appendChild(body);
      container.appendChild(b);
      drawMapPreview(cv, m);
      b.addEventListener("click", () => container._onPick && container._onPick(m.id));
    }
    container._built = true;
  }
  container._onPick = locked ? null : onPick;
  for (const b of container.children) {
    b.classList.toggle("on", b.dataset.map === selected);
    b.classList.toggle("locked", !!locked);
  }
}

// ---------------- Waffen & Inventar ----------------
let myLoadout = cleanLoadout("", false);
let mySkin = "wald";
let myCamo = "standard";
function sendLook() {
  if (transport && !transport.local) transport.send({ t: "loadout", lo: myLoadout, skin: mySkin, camo: myCamo });
  clearTimeout(sendLook._t);
  sendLook._t = setTimeout(() => api("prefs", { lo: myLoadout, skin: mySkin, camo: myCamo }).catch(() => {}), 600);
}
let loadoutReturn = "menu";
function showCoins() {
  const c = getCoins();
  for (const id of ["coinsMenu", "coinsShop"]) $(id).textContent = c;
}
// Account übernehmen (nach Anmeldung oder Kauf)
function applyAccount(acc, prefs) {
  setAccount(acc);
  profile.id = acc.id;
  profile.name = acc.name;
  if (prefs) {
    if (acc.lo) myLoadout = cleanLoadout(acc.lo, false);
    if (acc.skin) mySkin = cleanSkin(acc.skin, false);
    if (acc.camo) myCamo = cleanCamo(acc.camo, false);
  }
  myLoadout = myLoadout.map((w, i) => (isOwned(w) ? w : SLOT_CHOICES[i][0]));
  if (!isOwned("skin:" + mySkin)) mySkin = "wald";
  if (!isOwned("camo:" + myCamo)) myCamo = "standard";
  $("accName").textContent = acc.name;
  $("accAdmin").classList.toggle("hidden", !acc.admin);
  $("btnAdmin").classList.toggle("hidden", !acc.admin);
  showCoins();
  loadoutSummary();
}
function loadoutSummary() {
  $("loadoutSummary").textContent = myLoadout.map((w) => WEAPONS[w].name).join(", ") + " · " + SKINS[mySkin].name;
}
function statBar(label, v) {
  return `<div class="stat"><span>${label}</span><i style="--v:${Math.round(Math.max(0.04, Math.min(1, v)) * 100)}%"></i></div>`;
}
function weaponStats(w) {
  const W = WEAPONS[w];
  if (W.melee) return statBar("Schaden", W.dmg / 100) + statBar("Tempo", 0.55 / W.cd) + statBar("Laufen", (W.speedMul - 0.8) / 0.4);
  if (W.util) return W.radius ? statBar("Schaden", W.dmg / 100) + statBar("Radius", W.radius / 200) + statBar("Anzahl", W.count / 3) : statBar("Heilung", W.heal / 100) + statBar("Anzahl", W.count / 3);
  const dps = (W.dmg * W.pellets) / W.cd;
  return statBar("Schaden", (W.dmg * W.pellets) / 110) + statBar("Feuerrate", 0.066 / W.cd) + statBar("Reichweite", Math.min(1, W.falloff[1] / 1300) * (W.life > 0.5 ? 1 : 0.5)) +
    statBar("Genauigkeit", 1 - W.ads * 8 - W.spread * 2) + statBar("Magazin", W.mag / 32) + statBar("DPS", dps / 340);
}
async function tryBuy(key, name) {
  const price = PRICES[key] || 0;
  if (getCoins() < price) { toast(`Zu wenig Münzen: ${name} kostet ${price} 🪙 (du hast ${getCoins()})`); return false; }
  if (!confirm(`${name} für ${price} Münzen kaufen?`)) return false;
  try {
    const r = await api("buy", { item: key });
    applyAccount(r.acc);
  } catch (e) { toast("❌ " + e.message); return false; }
  toast(`✅ ${name} gekauft!`);
  sfx("kill");
  return true;
}
// Vorschaubilder erst rendern, wenn sie sichtbar werden (bei 300 Sachen wichtig)
const thumbObserver = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting || !e.target._make) continue;
    const img = e.target._make();
    e.target._make = null;
    thumbObserver.unobserve(e.target);
    if (img) e.target.appendChild(img);
  }
}, { rootMargin: "200px" }) : null;
function lazyThumb(make, cls = "") {
  const d = document.createElement("div");
  d.className = "thumb " + cls;
  if (thumbObserver) { d._make = make; thumbObserver.observe(d); }
  else { const img = make(); if (img) d.appendChild(img); }
  return d;
}
let shopTab = 0, shopFilter = "alle";
const SHOP_TABS = [...SLOT_NAMES.map((n, i) => ({ name: n, slot: i })), { name: "Skins", key: "skin" }, { name: "Tarnungen", key: "camo" }];
function renderLoadout() {
  showCoins();
  const box = $("loadoutSlots");
  box.innerHTML = "";
  // Reiter
  const tabs = document.createElement("div");
  tabs.className = "seg shop-tabs";
  SHOP_TABS.forEach((t, i) => {
    const b = document.createElement("button");
    b.textContent = t.name;
    b.className = i === shopTab ? "on" : "";
    b.onclick = () => { shopTab = i; renderLoadout(); };
    tabs.appendChild(b);
  });
  box.appendChild(tabs);
  const filt = document.createElement("div");
  filt.className = "seg shop-filter";
  for (const [k, label] of [["alle", "Alle"], ["besitz", "Meine"], ["kaufen", "Zu kaufen"]]) {
    const b = document.createElement("button");
    b.textContent = label;
    b.className = k === shopFilter ? "on" : "";
    b.onclick = () => { shopFilter = k; renderLoadout(); };
    filt.appendChild(b);
  }
  box.appendChild(filt);
  const tab = SHOP_TABS[shopTab];
  const opts = document.createElement("div");
  opts.className = "lo-opts";
  const keep = (own) => shopFilter === "alle" || (shopFilter === "besitz" ? own : !own);
  const sortByPrice = (a, b) => (PRICES[a] || 0) - (PRICES[b] || 0);
  if (tab.slot !== undefined) {
    const slot = tab.slot;
    const list = [...SLOT_CHOICES[slot]].sort(sortByPrice);
    for (const w of list) {
      const own = isOwned(w);
      if (!keep(own)) continue;
      const W = WEAPONS[w];
      const b = document.createElement("button");
      b.className = "lo-opt" + (myLoadout[slot] === w ? " on" : "") + (own ? "" : " locked");
      b.appendChild(lazyThumb(() => weaponThumb(w, myCamo)));
      const t = document.createElement("div");
      t.innerHTML = `<b></b><small class="muted traits"></small>${weaponStats(w)}${own ? "" : `<span class="price">${PRICES[w]} 🪙</span>`}`;
      t.querySelector("b").textContent = (own ? "" : "🔒 ") + W.name;
      t.querySelector(".traits").textContent = W.traits ? W.traits.join(" · ") : W.tier ? "" : "Standard";
      b.appendChild(t);
      b.onclick = async () => {
        if (!own && !(await tryBuy(w, W.name))) return;
        myLoadout[slot] = w;
        loadoutSummary();
        renderLoadout();
        sendLook();
      };
      opts.appendChild(b);
    }
  } else {
    const isSkin = tab.key === "skin";
    const ids = (isSkin ? SKIN_IDS : CAMO_IDS).map((id) => tab.key + ":" + id).sort(sortByPrice).map((k) => k.split(":")[1]);
    const table = isSkin ? SKINS : CAMOS;
    const cur = isSkin ? mySkin : myCamo;
    for (const id of ids) {
      const key = tab.key + ":" + id;
      const own = isOwned(key);
      if (!keep(own)) continue;
      const b = document.createElement("button");
      b.className = "lo-opt" + (cur === id ? " on" : "") + (own ? "" : " locked");
      b.appendChild(lazyThumb(() => (isSkin ? weaponThumb("ar", myCamo, id) : weaponThumb("ar", id)), isSkin ? "tall" : ""));
      const t = document.createElement("div");
      t.innerHTML = `<b></b><small class="muted"></small>${own ? "" : `<br><span class="price">${PRICES[key]} 🪙</span>`}`;
      t.querySelector("b").textContent = (own ? "" : "🔒 ") + table[id].name;
      t.querySelector("small").textContent = table[id].desc;
      b.appendChild(t);
      b.onclick = async () => {
        if (!own && !(await tryBuy(key, table[id].name))) return;
        if (isSkin) mySkin = id; else myCamo = id;
        loadoutSummary(); renderLoadout(); sendLook();
      };
      opts.appendChild(b);
    }
  }
  if (!opts.children.length) opts.innerHTML = '<p class="muted">Hier ist nichts.</p>';
  box.appendChild(opts);
}
$("btnLoadout").onclick = () => { loadoutReturn = "menu"; renderLoadout(); show("loadout"); };
$("btnLobbyLoadout").onclick = () => { loadoutReturn = "lobby"; renderLoadout(); show("loadout"); };
$("btnLoadoutDone").onclick = () => show(loadoutReturn);

// ---------------- Training gegen Bots ----------------
const training = { size: 1, level: "mittel", map: DEFAULT_MAP, mode: "duell" };
function segInit(id, key) {
  $(id).addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    for (const x of $(id).children) x.classList.toggle("on", x === b);
    training[key] = key === "size" ? Number(b.dataset.v) : b.dataset.v;
  });
}
segInit("trSize", "size");
segInit("trLevel", "level");
segInit("trMode", "mode");
const modeDesc = () => ($("trModeDesc").textContent = MODES[training.mode].desc);
$("trMode").addEventListener("click", modeDesc);
modeDesc();
$("lobbyMode").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b && transport && !b.disabled) transport.send({ t: "mode", mode: b.dataset.v });
});
$("btnTraining").onclick = () => {
  myName();
  show("training");
  const pick = (id) => { training.map = id; renderMapCards($("trMaps"), training.map, pick); };
  renderMapCards($("trMaps"), training.map, pick);
};
$("btnTrStart").onclick = () => {
  const name = myName();
  const skill = { leicht: 0.35, mittel: 0.6, schwer: 0.88 }[training.level];
  const botNames = ["Blitz", "Rakete", "Ninja", "Panzer", "Falke", "Viper", "Kobra", "Tornado", "Wolf", "Titan"];
  const roster = [{ id: profile.id, name, team: 0, loadout: myLoadout, skin: mySkin, camo: myCamo }];
  let n = 0;
  for (let t = 0; t < 2; t++) {
    const count = t === 0 ? training.size - 1 : training.size;
    for (let i = 0; i < count; i++) roster.push({ id: "bot" + n, name: "🤖 " + botNames[n++ % 10], team: t, bot: true, skill, skin: cleanSkin(null, true), camo: cleanCamo(null, true) });
  }
  transport = new LocalServer(training.map, roster, handleServerMsg, training.mode);
  transport.start();
};

// Lokaler "Server" für Bot-Spiele – liefert dieselben Nachrichten wie der Online-Server
class LocalServer {
  constructor(mapId, roster, handler, mode) {
    this.local = true;
    this.mode = mode || "duell";
    this.mapId = mapId;
    this.roster = roster;
    this.handler = handler;
    this.timer = null;
  }
  start() {
    this.game = createGame(this.mapId, this.roster, this.mode);
    this.handler({ t: "start", map: this.mapId, mode: this.mode, ranked: false, players: this.roster });
    this.acc = 0;
    this.last = performance.now();
    this.timer = setInterval(() => {
      // bei langsamen Frames Ticks nachholen, damit die Zeit stimmt
      const now = performance.now();
      this.acc = Math.min(this.acc + (now - this.last) / 1000, TICK * 6);
      this.last = now;
      if (this.acc < TICK) return;
      while (this.acc >= TICK && !this.game.over) { step(this.game, TICK); this.acc -= TICK; }
      this.handler(snapshot(this.game));
      if (this.game.over) {
        clearInterval(this.timer);
        this.handler({ t: "end", winner: this.game.winner, results: results(this.game), score: this.game.score, ranked: false });
      }
    }, TICK * 1000);
  }
  send(msg) {
    if (msg.t === "input" && this.game) setInput(this.game, profile.id, msg);
  }
  close() {
    clearInterval(this.timer);
  }
}

// ---------------- Online-Lobby ----------------
let transport = null; // WebSocket-Wrapper oder LocalServer
let lobby = null; // letzter Lobbyzustand
let leaving = false;

class NetLobby {
  constructor(code, mm) {
    this.code = code;
    const proto = location.protocol === "https:" ? "wss" : "ws";
    const base = API ? API.replace(/^http/, "ws") : `${proto}://${location.host}`;
    const q = new URLSearchParams({ tk: localStorage.getItem("cw_token") || "", lo: myLoadout.join(","), sk: mySkin, cm: myCamo });
    if (mm) q.set("mm", "1");
    this.ws = new WebSocket(`${base}/api/lobby/${code}/ws?${q}`);
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.t === "lobby" && !this.joined) { this.joined = true; this.send({ t: "carcfg", ...carPrefs() }); }
      if (m.t === "error" && !this.joined) this.lastError = m.msg;
      handleServerMsg(m);
    };
    this.ws.onclose = () => {
      if (transport !== this) return;
      transport = null;
      stopGame();
      if (raceActive()) stopRace();
      if (!leaving) {
        const why = this.lastError;
        toast(why ? "❌ " + why : "Verbindung zur Lobby getrennt", 4000);
        if (why === "Bitte neu anmelden") logout("Bitte melde dich neu an");
        else show("menu");
      }
    };
    this.ws.onerror = () => {};
    this.pingTimer = setInterval(() => this.send({ t: "ping", c: performance.now() }), 2000);
  }
  send(msg) {
    if (this.ws.readyState === 1) this.ws.send(JSON.stringify(msg));
  }
  close() {
    clearInterval(this.pingTimer);
    try { this.ws.close(); } catch {}
  }
}

function joinLobby(code, mm = false) {
  leaving = false;
  if (transport) transport.close();
  code = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length < 4) return toast("Bitte gültigen Lobby-Code eingeben");
  myName();
  lobby = null;
  transport = new NetLobby(code, mm);
  $("chatLog").innerHTML = "";
  $("lobbyCode").textContent = code;
  history.replaceState(null, "", "?lobby=" + code);
  show("lobby");
}

$("btnCreate").onclick = async () => {
  try {
    const r = await fetch(API + "/api/lobby", { method: "POST" });
    const { code } = await r.json();
    joinLobby(code);
  } catch { toast("Server nicht erreichbar"); }
};
$("btnJoin").onclick = () => joinLobby($("codeInput").value);
$("codeInput").addEventListener("keydown", (e) => e.key === "Enter" && joinLobby($("codeInput").value));
$("btnLeave").onclick = () => leaveLobby();
function leaveLobby() {
  leaving = true;
  if (transport) transport.close();
  transport = null;
  stopGame();
  stopRace();
  history.replaceState(null, "", location.pathname);
  show("menu");
}

$("btnInvite").onclick = async () => {
  const url = `${location.origin}${location.pathname}?lobby=${lobby ? lobby.code : ""}`;
  const text = `Komm in meine Chaos-Wars-Lobby! Code: ${lobby ? lobby.code : ""}`;
  if (navigator.share) {
    try { await navigator.share({ title: "Chaos Wars", text, url }); return; } catch {}
  }
  try {
    await navigator.clipboard.writeText(url);
    toast("Einladungslink kopiert – schick ihn deinen Freunden!");
  } catch {
    prompt("Diesen Link verschicken:", url);
  }
};

document.querySelectorAll("[data-addbot]").forEach((b) =>
  b.addEventListener("click", () => transport && transport.send({ t: "addBot", team: Number(b.dataset.addbot), level: $("botLevel").value }))
);
$("btnShuffle").onclick = () => transport && transport.send({ t: "shuffle" });
$("chkRandom").onchange = (e) => transport && transport.send({ t: "randomTeams", on: e.target.checked });
$("btnStart").onclick = () => transport && transport.send({ t: "start" });
$("chatForm").onsubmit = (e) => {
  e.preventDefault();
  const v = $("chatInput").value.trim();
  if (v && transport) transport.send({ t: "chat", text: v });
  $("chatInput").value = "";
};

function renderLobby(L) {
  lobby = L;
  if (!stage) {
    try { stage = new LobbyStage($("lobbyStage"), $("stageTags")); } catch { stage = false; }
  }
  if (stage) {
    stage.setPlayers(L.players, profile.id, L.hostId);
    if (!$("lobby").classList.contains("hidden")) stage.start();
  }
  const isHost = L.hostId === profile.id;
  document.body.classList.toggle("is-host", isHost && !L.matchmade);
  $("lobbyCode").textContent = L.code;
  const host = L.players.find((p) => p.id === L.hostId);
  $("lobbyInfo").textContent =
    (L.matchmade ? "⚔️ 1-gegen-1 Duell · " : "") +
    `Host: ${host ? host.name : "–"} · ${L.players.length} Spieler · ` +
    (L.ranked ? "🏆 zählt für die Rangliste" : "nicht gewertet (Bots oder ein Team leer)");
  for (const t of [0, 1]) {
    const ul = $("team" + t);
    ul.innerHTML = "";
    for (const p of L.players.filter((x) => x.team === t)) {
      const li = document.createElement("li");
      const nm = document.createElement("span");
      nm.className = "nm" + (p.id === profile.id ? " me" : "");
      nm.textContent = (p.id === L.hostId ? "👑 " : "") + p.name + (p.id === profile.id ? " (Du)" : "");
      li.appendChild(nm);
      if (isHost && !L.matchmade && L.phase === "lobby") {
        const mv = document.createElement("button");
        mv.textContent = t === 0 ? "→ Blau" : "← Rot";
        mv.onclick = () => transport.send({ t: "setTeam", id: p.id, team: 1 - t });
        li.appendChild(mv);
        if (p.id !== profile.id) {
          const k = document.createElement("button");
          k.textContent = "✖";
          k.title = "Entfernen";
          k.onclick = () => transport.send({ t: "kick", id: p.id });
          li.appendChild(k);
        }
      }
      ul.appendChild(li);
    }
  }
  $("chkRandom").checked = L.randomTeams;
  for (const b of $("lobbyMode").children) {
    b.classList.toggle("on", b.dataset.v === (L.mode || "duell"));
    b.disabled = !isHost || L.matchmade || L.phase !== "lobby";
  }
  const raceMode = L.mode === "race";
  $("lobbyFight").classList.toggle("hidden", raceMode);
  $("lobbyRace").classList.toggle("hidden", !raceMode);
  document.querySelector("#lobby .teams").classList.toggle("race-teams", raceMode);
  if (raceMode) {
    const lockT = !isHost || L.phase !== "lobby";
    const key = (L.track || DEFAULT_TRACK) + lockT;
    if ($("lobbyTracks")._k !== key) { $("lobbyTracks")._k = key; renderTrackCards($("lobbyTracks"), L.track || DEFAULT_TRACK, (id) => transport.send({ t: "track", track: id }), lockT); }
    if (!$("lobbyCar")._built) { $("lobbyCar")._built = true; drawLobbyCar(); }
  } else renderMapCards($("lobbyMaps"), L.map, (id) => transport.send({ t: "map", map: id }), !isHost || L.matchmade || L.phase !== "lobby");
  $("btnStart").textContent = raceMode ? "🏁 Rennen starten" : "▶ Spiel starten";
  $("countdown").textContent = L.phase === "countdown" ? `Start in ${L.countdown}…` : L.phase === "game" ? "Spiel läuft…" : "";
  $("btnStart").disabled = L.phase !== "lobby";
  $("waitHost").textContent = L.matchmade
    ? L.players.length < 2 ? "Warte auf deinen Gegner…" : "Duell startet gleich…"
    : "Warte bis der Host startet…";
}

function drawLobbyCar() {
  renderCarPicker($("lobbyCar"), carPrefs(), (p) => {
    setCarPrefs(p);
    if (transport && !transport.local) transport.send({ t: "carcfg", ...p });
    drawLobbyCar();
  });
}

// ---------------- Autorennen (gegen Bots) ----------------
const raceCfg = { track: DEFAULT_TRACK, bots: 5, level: "mittel", laps: 3 };
function raceSeg(id, key, num) {
  $(id).addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    for (const x of $(id).children) x.classList.toggle("on", x === b);
    raceCfg[key] = num ? Number(b.dataset.v) : b.dataset.v;
  });
}
raceSeg("rsBots", "bots", true);
raceSeg("rsLevel", "level");
raceSeg("rsLaps", "laps", true);
function drawRaceSetup() {
  const pick = (id) => { raceCfg.track = id; renderTrackCards($("rsTracks"), raceCfg.track, pick); };
  renderTrackCards($("rsTracks"), raceCfg.track, pick);
  const car = () => renderCarPicker($("rsCar"), carPrefs(), (p) => { setCarPrefs(p); car(); });
  car();
}
$("btnRace").onclick = () => { show("raceSetup"); drawRaceSetup(); };
$("btnRsStart").onclick = () => {
  ensureAudio();
  const me = carPrefs();
  const skill = { leicht: 0.3, mittel: 0.6, schwer: 0.92 }[raceCfg.level];
  const names = ["Blitz", "Rakete", "Turbo", "Falke", "Viper", "Kobra", "Tornado", "Komet"];
  const models = ["sport", "muscle", "rally", "formel"];
  const roster = [];
  for (let i = 0; i < raceCfg.bots; i++) {
    roster.push({ id: "bot" + i, name: "🤖 " + names[i % names.length], bot: true, skill: Math.min(0.98, skill + (Math.random() - 0.5) * 0.15), car: models[(i + 1) % 4], color: (me.color + 1 + i) % 10 });
  }
  // Startplatz: in der Mitte des Feldes
  roster.splice(Math.floor(raceCfg.bots / 2), 0, { id: profile.id, name: myName(), car: me.car, color: me.color });
  if (transport) transport.close();
  transport = new LocalRace(raceCfg.track, roster, raceCfg.laps, handleServerMsg);
  transport.start();
};

initRace({
  $, show, toast, sfx, api, applyAccount, profile, isTouch,
  transport: () => transport,
  isLocal: () => !!(transport && transport.local),
  audio: () => { ensureAudio(); return actx; },
  feed: (t) => toast(t, 1800),
  coinsTotal: (total) => { if (account.acc && total != null) { account.acc.coins = total; account.bonus = 0; showCoins(); } },
  leave: () => {
    if (transport && transport.local) { transport.close(); transport = null; stopRace(); show("raceSetup"); }
    else leaveLobby();
  },
  afterEnd: () => {
    if (transport && transport.local) { transport.close(); transport = null; stopRace(); show("raceSetup"); drawRaceSetup(); }
    else { stopRace(); show("lobby"); }
  },
});

// ---------------- 1v1 Schnellsuche ----------------
let queueWs = null, queueTimer = null;
$("btnQuick").onclick = () => {
  const name = myName();
  const proto = location.protocol === "https:" ? "wss" : "ws";
  const base = API ? API.replace(/^http/, "ws") : `${proto}://${location.host}`;
  queueWs = new WebSocket(`${base}/api/queue/ws?${new URLSearchParams({ id: profile.id, name })}`);
  const t0 = Date.now();
  show("queue");
  queueTimer = setInterval(() => ($("queueTime").textContent = Math.floor((Date.now() - t0) / 1000) + " s"), 500);
  queueWs.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === "match") {
      cancelQueue(true);
      toast(`Gegner gefunden: ${m.vs}`);
      joinLobby(m.code, true);
    }
  };
  queueWs.onclose = () => {
    if (queueWs) { cancelQueue(); toast("Suche abgebrochen"); show("menu"); }
  };
};
function cancelQueue(silent) {
  clearInterval(queueTimer);
  const w = queueWs;
  queueWs = null;
  if (w) try { w.close(); } catch {}
  if (!silent) show("menu");
}
$("btnQueueCancel").onclick = () => cancelQueue();

// ---------------- Rangliste ----------------
$("btnBoard").onclick = async () => {
  show("board");
  $("boardBody").innerHTML = `<tr><td colspan="6" class="muted">Lade…</td></tr>`;
  $("myStats").innerHTML = "";
  try {
    const [top, me] = await Promise.all([
      fetch(API + "/api/leaderboard").then((r) => r.json()),
      fetch(API + "/api/player/" + profile.id).then((r) => r.json()),
    ]);
    const body = $("boardBody");
    body.innerHTML = "";
    if (!top.players.length) body.innerHTML = `<tr><td colspan="6" class="muted">Noch keine Spieler.</td></tr>`;
    top.players.forEach((p, i) => {
      const tr = document.createElement("tr");
      if (p.id === profile.id) tr.className = "me";
      const kd = (p.kills / Math.max(1, p.deaths)).toFixed(2);
      for (const v of [i + 1, p.name, p.rating, p.wins, p.losses, kd]) {
        const td = document.createElement("td");
        td.textContent = v;
        tr.appendChild(td);
      }
      body.appendChild(tr);
    });
    const p = top.players.find((x) => x.id === profile.id) || me.player;
    if (p) {
      const rank = top.players.findIndex((x) => x.id === profile.id) + 1;
      $("myStats").innerHTML = "";
      for (const [k, v] of [["Platz", rank || "–"], ["Punkte", p.rating], ["Siege", p.wins], ["Spiele", p.games], ["Kills", p.kills]]) {
        const d = document.createElement("div");
        d.innerHTML = `<b></b>`;
        d.querySelector("b").textContent = v;
        d.append(k);
        $("myStats").appendChild(d);
      }
    }
  } catch {
    $("boardBody").innerHTML = `<tr><td colspan="6">Rangliste nicht erreichbar.</td></tr>`;
  }
};

// ---------------- Nachrichten vom Server ----------------
function handleServerMsg(m) {
  switch (m.t) {
    case "lobby":
      renderLobby(m);
      if (game) for (const p of m.players) game.names.set(p.id, { ...(game.names.get(p.id) || {}), ...p });
      break;
    case "start":
      if (m.mode === "race") { stopGame(); startRace(m); }
      else startGame(m);
      break;
    case "rsnap":
      raceSnap(m);
      break;
    case "snap":
      if (game) onSnap(m);
      break;
    case "end":
      if (m.mode === "race") raceEnd(m);
      else onEnd(m);
      break;
    case "toLobby":
      stopGame();
      if (raceActive()) { stopRace(); $("rEnd").classList.add("hidden"); }
      if (transport && !transport.local) show("lobby");
      break;
    case "chat": {
      const d = document.createElement("div");
      const b = document.createElement("b");
      b.style.color = TEAM_COLORS[m.team];
      b.textContent = m.from + ": ";
      d.append(b, m.text);
      $("chatLog").appendChild(d);
      $("chatLog").scrollTop = 1e9;
      if (game) addFeed(`${m.from}: ${m.text}`);
      break;
    }
    case "kicked":
      leaving = true;
      toast("Du wurdest aus der Lobby entfernt");
      show("menu");
      break;
    case "error":
      toast(m.msg);
      break;
    case "pong":
      ping = Math.round(performance.now() - m.c);
      break;
  }
}
let ping = 0;
// ======================================================================
// Spiel (3D, Ego-Perspektive)
// ======================================================================
const canvas = $("game");
const mini = $("minimap");
const mctx = mini.getContext("2d");
let world = null;
let game = null;
const RECOIL = { ar: 0.014, smg: 0.009, shotgun: 0.06, sniper: 0.1, pistol: 0.025, revolver: 0.055 };

function startGame(m) {
  stopGame();
  const map = getMap(m.map);
  if (!world) {
    try { world = new World(canvas); window.__world = world; } catch (e) { toast("3D wird von diesem Gerät nicht unterstützt (WebGL fehlt)"); return; }
  }
  world.load(map, { skin: mySkin, camo: myCamo });
  world.resize();
  const names = new Map(m.players.map((p) => [p.id, p]));
  const meInfo = names.get(profile.id);
  game = {
    startedAt: performance.now(),
    map, names,
    miniLayer: buildMapLayer(map, 180 / Math.max(map.w, map.h * 1.5)),
    snaps: [], base: null, disp: null, pending: [], seq: 0, latest: null,
    time: 0, ranked: m.ranked, over: false, mode: m.mode || "duell", flags: null,
    yaw: 0, pitch: 0, yawInit: false, wasAlive: false,
    slot: 0, lastSlot: 1, utilReturn: null,
    recoilKick: 0, shake: 0, moving: false,
    myWeapons: cleanLoadout(meInfo && meInfo.loadout ? meInfo.loadout : myLoadout, false),
    flagHomes: [flagHome(map, 0), flagHome(map, 1)],
    meState: null,
  };
  $("endScreen").classList.add("hidden");
  $("killfeed").innerHTML = "";
  $("scoreboard").classList.add("hidden");
  $("touch").classList.toggle("hidden", !isTouch);
  touchState.ads = false;
  $("btnAds").classList.remove("on");
  show("game");
  buildInvbar();
  updatePointerHint();
  inputTimer = setInterval(sendInput, TICK * 1000);
  lastFrame = performance.now();
  requestAnimationFrame(frame);
  sfx("start");
}

function stopGame() {
  clearInterval(inputTimer);
  game = null;
  $("hud").classList.add("hidden");
  if (document.pointerLockElement) document.exitPointerLock();
}

function parseSnap(m) {
  const players = new Map();
  for (const a of m.p) {
    const info = game.names.get(a[0]);
    players.set(a[0], {
      id: a[0], x: a[1], y: a[2], a: a[3], hp: a[4], alive: !!a[5], team: a[6], ammo: a[7],
      reloading: !!a[8], shield: !!a[9], kills: a[10], deaths: a[11], respawn: a[12], seq: a[13],
      weapon: WEAPON_IDS[a[14]], ads: !!a[15], switching: !!a[17], slot: a[18], util: a[19], z: a[20] || 0,
      name: info ? info.name : "Spieler", bot: info ? info.bot : false,
      skin: info && info.skin ? info.skin : "wald", camo: info && info.camo ? info.camo : "standard",
    });
  }
  const flags = m.fl ? m.fl.map((f, team) => ({ team, x: f[0], y: f[1], state: f[2], carrier: f[3], back: f[4] })) : null;
  return { rt: performance.now(), time: m.time, ph: m.ph, pt: m.pt, rd: m.rd, sc: m.sc, rtime: m.rt, players, bullets: m.b, grenades: m.gr || [], flags };
}

function onSnap(m) {
  const s = parseSnap(m);
  game.snaps.push(s);
  if (game.snaps.length > 30) game.snaps.shift();
  game.latest = s;
  const me = s.players.get(profile.id);
  if (me) {
    game.meState = me;
    game.pending = game.pending.filter((i) => i.seq > me.seq);
    game.base = { x: me.x, y: me.y };
    if (!game.disp || !me.alive) game.disp = { x: me.x, y: me.y };
    if ((me.alive && !game.wasAlive) || !game.yawInit || game.resetView) {
      // nach Spawn / neuer Runde Richtung Kartenmitte schauen
      game.resetView = false;
      game.disp = { x: me.x, y: me.y };
      game.jump = { z: 0, vz: 0, prevJ: false };
      game.yaw = Math.atan2(game.map.h / 2 - me.y, game.map.w / 2 - me.x);
      game.pitch = 0;
      game.yawInit = true;
      game.slot = 0;
    }
    game.wasAlive = me.alive;
  }
  for (const ev of m.ev) handleEvent(ev, s);
  updateHud(s);
}

function handleEvent(ev, s) {
  const me = s.players.get(profile.id);
  const near = (x, y, d = 1100) => me && Math.hypot(x - me.x, y - me.y) < d;
  switch (ev.k) {
    case "shot": {
      if (ev.id === profile.id) {
        world.shoot(ev.w);
        game.recoilKick += RECOIL[ev.w] || 0.02;
        sfx("shot_" + ev.w);
      } else {
        const p = s.players.get(ev.id);
        if (!p) break;
        world.burst(p.x + Math.cos(p.a) * 40, p.y + Math.sin(p.a) * 40, 80, 0xffd36b, 3, 90, 0.08, 4);
        if (near(p.x, p.y)) sfx("far_" + ev.w, Math.hypot(p.x - me.x, p.y - me.y));
      }
      break;
    }
    case "slash":
      if (ev.id === profile.id) { world.shoot("knife"); sfx("swish"); }
      break;
    case "throw":
    case "heal":
      if (ev.id === profile.id) {
        world.shoot("grenade");
        sfx(ev.k === "heal" ? "heal" : "swish");
        game.utilReturn = performance.now() + 450;
      }
      break;
    case "spark":
      world.burst(ev.x, ev.y, 78, 0xd0d0d0, 5, 150, 0.3, 3);
      break;
    case "hit":
      world.burst(ev.x, ev.y, 80, 0xc8102e, 9, 180, 0.45, 4);
      if (ev.id === profile.id) {
        game.shake = 6;
        const f = $("dmgflash");
        f.style.transition = "none"; f.style.opacity = Math.min(1, 0.3 + ev.d / 60);
        requestAnimationFrame(() => { f.style.transition = "opacity .5s"; f.style.opacity = 0; });
        sfx("hurt");
      }
      if (ev.by === profile.id && ev.id !== profile.id) { hitmarker(false); sfx("tick"); }
      break;
    case "kill": {
      const a = s.players.get(ev.a), b = s.players.get(ev.b);
      if (b) world.burst(ev.x, ev.y, 60, TEAM_COLORS[b.team], 24, 260, 0.8, 6);
      const wn = WEAPONS[ev.w] ? WEAPONS[ev.w].name : "";
      if (a && b) addFeed(`<span style="color:${TEAM_COLORS[a.team]}">${esc(a.name)}</span> <small>[${esc(wn)}]</small> <span style="color:${TEAM_COLORS[b.team]}">${esc(b.name)}</span>`, true);
      if (ev.a === profile.id && ev.b !== profile.id) { hitmarker(true); sfx("kill"); reward("kill", "Kill"); }
      break;
    }
    case "round": {
      const myTeam = me ? me.team : -1;
      if (ev.winner === -1) banner("Unentschieden", `Stand ${ev.score[0]} : ${ev.score[1]}`, "#ffcc33");
      else {
        banner(`Team ${TEAM_NAMES[ev.winner]} gewinnt die Runde`, `Stand ${ev.score[0]} : ${ev.score[1]}`, TEAM_COLORS[ev.winner]);
        if (ev.winner === myTeam) reward("round", "Runde gewonnen");
      }
      sfx(ev.winner === myTeam ? "win" : "lose");
      break;
    }
    case "newround":
      game.resetView = true;
      break;
    case "respawn":
      if (ev.id === profile.id) game.resetView = true;
      break;
    case "ftake": case "fdrop": case "fret": case "fcap": {
      const myTeam = me ? me.team : 0;
      const p = ev.id ? s.players.get(ev.id) : null;
      const who = p ? `<span style="color:${TEAM_COLORS[p.team]}">${esc(p.name)}</span>` : "";
      const fl = `<span style="color:${TEAM_COLORS[ev.team]}">🚩 Fahne ${TEAM_NAMES[ev.team]}</span>`;
      const mine = ev.team === myTeam; // eigene Fahne betroffen?
      if (ev.k === "ftake") {
        addFeed(`${who} hat die ${fl}!`, true);
        if (ev.id === profile.id) banner("🚩 Du hast die Fahne!", "Bring sie zu deiner Basis", TEAM_COLORS[ev.team], 2200);
        else if (mine) banner("⚠️ Eure Fahne wurde geklaut!", "Holt sie zurück!", TEAM_COLORS[ev.team], 2000);
        sfx(mine ? "lose" : "start");
      } else if (ev.k === "fdrop") {
        addFeed(`${fl} wurde fallen gelassen`, true);
      } else if (ev.k === "fret") {
        addFeed(`${fl} ist zurück in der Basis`, true);
        if (ev.id === profile.id) reward("kill", "Fahne zurückgebracht");
      } else {
        addFeed(`${who} hat die Fahne erobert!`, true);
        const ours = ev.team === myTeam;
        banner(ours ? "🚩 Fahne erobert!" : "Gegner hat eine Fahne erobert", `Stand ${ev.score[0]} : ${ev.score[1]}`, TEAM_COLORS[ev.team], 2600);
        if (ours) reward("round", ev.id === profile.id ? "Fahne erobert" : "Team hat erobert");
        sfx(ours ? "win" : "lose");
      }
      break;
    }
    case "go":
      banner("LOS!", "", "#5fe08a", 900);
      sfx("start");
      break;
    case "boom":
      world.explode(ev.x, ev.y);
      if (near(ev.x, ev.y, 1500)) { sfx("boom"); game.shake = Math.max(game.shake, near(ev.x, ev.y, 400) ? 14 : 5); }
      break;
  }
}
function reward(kind, label) {
  const bots = transport && (transport.local || (lobby && lobby.players.some((p) => p.bot)));
  const n = REWARDS[kind][bots ? 1 : 0];
  addCoinsPreview(n);
  game.earned = (game.earned || 0) + n;
  const d = document.createElement("div");
  d.className = "coinpop";
  d.textContent = `+${n} 🪙 ${label}`;
  $("hud").appendChild(d);
  setTimeout(() => d.remove(), 1700);
}
function banner(title, sub, color, ms = 2600) {
  const b = $("banner");
  b.innerHTML = "";
  b.append(title);
  if (sub) { const s = document.createElement("small"); s.textContent = sub; b.appendChild(s); }
  b.style.color = color || "#fff";
  b.classList.remove("hidden");
  clearTimeout(banner._t);
  banner._t = setTimeout(() => b.classList.add("hidden"), ms);
}
function hitmarker(kill) {
  const h = $("hitmarker");
  h.classList.remove("hidden");
  h.classList.toggle("kill", kill);
  clearTimeout(hitmarker._t);
  hitmarker._t = setTimeout(() => h.classList.add("hidden"), kill ? 450 : 160);
}
function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}
function addFeed(html, isHtml) {
  const d = document.createElement("div");
  if (isHtml) d.innerHTML = html; else d.textContent = html;
  $("killfeed").prepend(d);
  while ($("killfeed").children.length > 6) $("killfeed").lastChild.remove();
  setTimeout(() => d.remove(), 5000);
}

function buildInvbar() {
  const bar = $("invbar");
  bar.innerHTML = "";
  game.myWeapons.forEach((w, i) => {
    const b = document.createElement("button");
    b.innerHTML = `<small>${i + 1}</small><b></b>`;
    b.querySelector("b").textContent = WEAPONS[w].name;
    b.addEventListener("pointerdown", (e) => { e.stopPropagation(); selectSlot(i); });
    bar.appendChild(b);
  });
}
function selectSlot(i) {
  if (!game || i === game.slot) return;
  const w = WEAPONS[game.myWeapons[i]];
  if (w.util && game.meState && game.meState.util <= 0) { toast(`Keine ${w.name} mehr`, 1200); return; }
  game.lastSlot = game.slot;
  game.slot = i;
  sfx("switch");
}

function updateHud(s) {
  $("score0").textContent = s.sc[0];
  $("score1").textContent = s.sc[1];
  const ctf = game.mode === "ctf";
  $("roundLbl").textContent = ctf ? "🚩 Fahnen" : "Runde " + s.rd;
  const sec = s.ph === "live" ? s.rtime : 0;
  $("roundTime").textContent = s.ph === "pre" ? "Gleich geht's los" : s.ph === "post" ? "Rundenende" : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  for (const t of [0, 1]) {
    const list = [...s.players.values()].filter((p) => p.team === t);
    $("pips" + t).innerHTML = list.map((p) => `<i class="${p.alive ? "" : "dead"}"></i>`).join("");
  }
  if (s.ph === "pre" && s.pt > 0 && game.lastPt !== s.pt) {
    banner(ctf ? "Fahne erobern" : `Runde ${s.rd}`, ctf ? `Start in ${s.pt}… · 3 Eroberungen gewinnen` : `Start in ${s.pt}…`, "#fff", 1100);
    sfx("tick");
  }
  game.lastPt = s.ph === "pre" ? s.pt : null;
  const me = s.players.get(profile.id);
  if (me) {
    $("hpFill").style.width = me.hp + "%";
    $("hpText").textContent = Math.max(0, me.hp);
    const w = WEAPONS[me.weapon] || {};
    $("weaponName").textContent = w.name || "";
    $("ammo").textContent = w.melee ? "∞" : w.util ? `${me.util}×` : me.reloading ? "Lädt nach…" : `${me.ammo} / ${w.mag}`;
    const r = $("respawn");
    r.classList.toggle("hidden", me.alive);
    if (!me.alive) r.innerHTML = ctf ? `💀 Ausgeschaltet<br><small>Respawn in ${Math.max(1, me.respawn)} s</small>` : `💀 Ausgeschaltet<br><small>Du schaust bis zur nächsten Runde zu</small>`;
    const fi = $("flagInfo");
    const fls = s.flags;
    if (ctf && fls) {
      const own = fls[me.team], enemy = fls[1 - me.team];
      let t = "";
      if (enemy.carrier === profile.id) t = own.state === 0 ? "🚩 Du trägst die Fahne – lauf zu deiner Basis!" : "🚩 Du trägst die Fahne – eure eigene Fahne muss erst zurück!";
      else if (own.state === 1) t = "⚠️ Eure Fahne wurde geklaut!";
      else if (own.state === 2) t = `⚠️ Eure Fahne liegt am Boden – berühren zum Zurückbringen (${own.back} s)`;
      else if (enemy.state === 1) t = "✅ Euer Team trägt die gegnerische Fahne";
      fi.textContent = t;
      fi.classList.toggle("hidden", !t);
    } else fi.classList.add("hidden");
    const btns = $("invbar").children;
    for (let i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("on", i === game.slot);
      btns[i].classList.toggle("empty", i === 3 && me.util <= 0);
      const wn = WEAPONS[game.myWeapons[i]];
      btns[i].querySelector("b").textContent = wn.name + (i === 3 ? ` ×${me.util}` : "");
    }
  }
  if (!$("scoreboard").classList.contains("hidden")) renderScoreboard();
}

function renderScoreboard() {
  const s = game && game.latest;
  if (!s) return;
  let html = `<table class="tbl"><thead><tr><th>Spieler</th><th>Waffe</th><th>Kills</th><th>Tode</th></tr></thead><tbody>`;
  for (const t of [0, 1]) {
    const list = [...s.players.values()].filter((p) => p.team === t).sort((a, b) => b.kills - a.kills);
    for (const p of list)
      html += `<tr class="${p.id === profile.id ? "me" : ""}"><td class="t${t}">${esc(p.name)}</td><td>${esc((WEAPONS[p.weapon] || {}).name || "")}</td><td>${p.kills}</td><td>${p.deaths}</td></tr>`;
  }
  html += `</tbody></table><p class="muted small">Ping: ${transport && transport.local ? "lokal" : ping + " ms"}</p>`;
  $("scoreboard").innerHTML = html;
}
$("btnScore").onclick = () => { $("scoreboard").classList.toggle("hidden"); renderScoreboard(); };
$("btnExit").onclick = () => {
  if (document.pointerLockElement) document.exitPointerLock();
  if (!confirm("Spiel verlassen?")) return;
  if (transport && transport.local) { transport.close(); transport = null; stopGame(); show("menu"); }
  else leaveLobby();
};

function onEnd(m) {
  if (document.pointerLockElement) document.exitPointerLock();
  const mine = m.results.find((r) => r.id === profile.id);
  const myTeam = mine ? mine.team : -1;
  const ctf = game && game.mode === "ctf";
  const sc = m.score || [0, 0];
  if (m.winner < 0) {
    $("endTitle").textContent = "Unentschieden!";
    $("endTitle").style.color = "#ffcc33";
    $("endSub").textContent = `Endstand ${sc[0]} : ${sc[1]}`;
  } else {
    $("endTitle").textContent = `Team ${TEAM_NAMES[m.winner]} gewinnt!` + (myTeam === m.winner ? " 🎉" : "");
    $("endTitle").style.color = TEAM_COLORS[m.winner];
    $("endSub").textContent = (ctf ? "Fahnen " : "Endstand ") + `${sc[0]} : ${sc[1]} – ` + (myTeam === -1 ? "" : myTeam === m.winner ? (ctf ? "Ihr habt die meisten Fahnen erobert!" : "Ihr habt das Duell gewonnen!") : "Diesmal hat es nicht gereicht.");
  }
  $("endCol5").textContent = ctf ? "Fahnen" : "Schaden";
  if (game && myTeam === m.winner) reward("match", "Match gewonnen");
  $("endCoins").textContent = game && game.earned ? `+${game.earned} 🪙` : "";
  showCoins();
  // Münzen vom Server bestätigen lassen
  if (transport && transport.local && mine) {
    api("reward", { kills: mine.kills, rounds: sc[myTeam] || 0, won: myTeam === m.winner, dur: (performance.now() - (game.startedAt || 0)) / 1000 })
      .then((r) => { applyAccount(r.acc); $("endCoins").textContent = r.coins ? `+${r.coins} 🪙` : ""; })
      .catch(() => {});
  } else if (m.coins && m.coins[profile.id]) {
    const c = m.coins[profile.id];
    $("endCoins").textContent = `+${c.earned} 🪙`;
    if (account.acc && c.total != null) { account.acc.coins = c.total; account.bonus = 0; showCoins(); }
  }
  const body = $("endBody");
  body.innerHTML = "";
  const sorted = [...m.results].sort((a, b) => a.team - b.team || b.kills - a.kills);
  for (const r of sorted) {
    const tr = document.createElement("tr");
    if (r.id === profile.id) tr.className = "me";
    const ch = m.ratings && m.ratings[r.id];
    const cells = [r.name, TEAM_NAMES[r.team], r.kills, r.deaths, ctf ? r.caps || 0 : r.dmg, ch ? `${ch.rating} (${ch.delta >= 0 ? "+" : ""}${ch.delta})` : "–"];
    cells.forEach((v, i) => {
      const td = document.createElement("td");
      td.textContent = v;
      if (i === 1) td.className = "t" + r.team;
      if (i === 5 && ch) td.className = ch.delta >= 0 ? "plus" : "minus";
      tr.appendChild(td);
    });
    body.appendChild(tr);
  }
  $("endNote").textContent = m.ranked ? "🏆 Gewertet für die Rangliste" : transport && transport.local ? "Bot-Spiel – nicht gewertet" : "Nicht gewertet";
  $("endScreen").classList.remove("hidden");
  sfx(myTeam === m.winner ? "win" : "lose");
  if (game) game.over = true;
  updatePointerHint();
}
$("btnEndOk").onclick = () => {
  $("endScreen").classList.add("hidden");
  if (transport && transport.local) {
    transport.close();
    transport = null;
    stopGame();
    show("training");
  } else {
    stopGame();
    show("lobby");
  }
};

// ---------------- Eingabe ----------------
const keys = new Set();
const mouse = { down: false, ads: false, latch: false };
const touchState = { mx: 0, my: 0, fire: false, ads: false, reload: false, latch: false, jump: false };
let inputTimer = null;
const SENS = () => Number(localStorage.getItem("cw_sens") || 1);

function updatePointerHint() {
  const show = !isTouch && game && !game.over && !document.pointerLockElement;
  $("clickToPlay").classList.toggle("hidden", !show);
}
document.addEventListener("pointerlockchange", () => {
  if (!document.pointerLockElement) { mouse.down = false; mouse.ads = false; }
  updatePointerHint();
});
canvas.addEventListener("click", () => {
  ensureAudio();
  if (!isTouch && game && !game.over && !document.pointerLockElement) {
    const r = canvas.requestPointerLock && canvas.requestPointerLock();
    if (r && r.catch) r.catch(() => {});
  }
});
$("clickToPlay").style.pointerEvents = "auto";
$("clickToPlay").addEventListener("click", () => canvas.click());

addEventListener("keydown", (e) => {
  if (!game || e.target.tagName === "INPUT") return;
  keys.add(e.code);
  if (e.code === "Space") e.preventDefault();
  if (e.code === "Tab") { e.preventDefault(); $("scoreboard").classList.remove("hidden"); renderScoreboard(); }
  if (/^Digit[1-4]$/.test(e.code)) selectSlot(Number(e.code.slice(5)) - 1);
  if (e.code === "KeyQ") selectSlot(game.lastSlot);
  if (e.code === "KeyG" || e.code === "KeyF") {
    // Schnell-Granate / Medikit
    if (game.meState && game.meState.util > 0) {
      const back = game.slot === 3 ? game.lastSlot : game.slot;
      selectSlot(3);
      game.lastSlot = back;
      setTimeout(() => { if (game) mouse.latch = true; }, 420);
    }
  }
});
addEventListener("keyup", (e) => {
  keys.delete(e.code);
  if (e.code === "Tab" && game) $("scoreboard").classList.add("hidden");
});
addEventListener("blur", () => { keys.clear(); mouse.down = false; mouse.ads = false; });
document.addEventListener("mousemove", (e) => {
  if (!game || !document.pointerLockElement) return;
  const w = WEAPONS[game.myWeapons[game.slot]];
  const z = mouse.ads ? w.zoom || 1 : 1;
  const k = (0.0022 * SENS()) / z;
  game.yaw += e.movementX * k;
  game.pitch = Math.max(-1.2, Math.min(1.2, game.pitch - e.movementY * k));
});
canvas.addEventListener("mousedown", (e) => {
  if (!document.pointerLockElement) return;
  if (e.button === 0) { mouse.down = true; mouse.latch = true; }
  if (e.button === 2) mouse.ads = true;
});
addEventListener("mouseup", (e) => {
  if (e.button === 0) mouse.down = false;
  if (e.button === 2) mouse.ads = false;
});
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener("wheel", (e) => {
  if (!game || !document.pointerLockElement) return;
  const dir = e.deltaY > 0 ? 1 : -1;
  let i = game.slot;
  for (let k = 0; k < 4; k++) {
    i = (i + dir + 4) % 4;
    if (i !== 3 || (game.meState && game.meState.util > 0)) break;
  }
  selectSlot(i);
}, { passive: true });

// ----- Touch -----
// Schwebender Joystick: erscheint dort, wo man auf der linken Seite hintippt
function floatingStick(pad, el, onMove) {
  const knob = el.querySelector(".knob");
  let pid = null, cx = 0, cy = 0;
  const rad = 65;
  const upd = (e) => {
    let dx = (e.clientX - cx) / rad, dy = (e.clientY - cy) / rad;
    const l = Math.hypot(dx, dy);
    if (l > 1) { dx /= l; dy /= l; }
    knob.style.transform = `translate(${dx * rad * 0.6}px, ${dy * rad * 0.6}px)`;
    onMove(dx, dy);
  };
  pad.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (pid !== null) return;
    pid = e.pointerId;
    pad.setPointerCapture(pid);
    ensureAudio();
    const hud = $("touch").getBoundingClientRect();
    cx = e.clientX; cy = e.clientY;
    el.style.left = cx - hud.left - rad + "px";
    el.style.top = cy - hud.top - rad + "px";
    el.style.bottom = "auto";
    el.classList.add("on");
    upd(e);
  });
  pad.addEventListener("pointermove", (e) => e.pointerId === pid && upd(e));
  const end = (e) => {
    if (e.pointerId !== pid) return;
    pid = null;
    knob.style.transform = "";
    el.classList.remove("on");
    onMove(0, 0);
  };
  pad.addEventListener("pointerup", end);
  pad.addEventListener("pointercancel", end);
}
floatingStick($("movePad"), $("stickL"), (x, y) => { touchState.mx = x; touchState.my = y; });

// Wischen zum Umschauen (auch auf dem Feuerknopf möglich)
function lookArea(el, onDown, onUp) {
  const last = new Map();
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    ensureAudio();
    el.setPointerCapture(e.pointerId);
    last.set(e.pointerId, [e.clientX, e.clientY]);
    onDown && onDown();
  });
  el.addEventListener("pointermove", (e) => {
    const l = last.get(e.pointerId);
    if (!l || !game) return;
    const dx = e.clientX - l[0], dy = e.clientY - l[1];
    last.set(e.pointerId, [e.clientX, e.clientY]);
    const w = WEAPONS[game.myWeapons[game.slot]];
    const z = touchState.ads ? w.zoom || 1 : 1;
    const k = (0.0062 * SENS()) / z;
    game.yaw += dx * k;
    game.pitch = Math.max(-1.2, Math.min(1.2, game.pitch - dy * k * 0.8));
  });
  const end = (e) => {
    if (!last.has(e.pointerId)) return;
    last.delete(e.pointerId);
    if (!last.size) onUp && onUp();
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
}
lookArea($("lookPad"));
lookArea($("btnFire"), () => { touchState.fire = true; touchState.latch = true; }, () => { touchState.fire = false; });
$("btnAds").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  touchState.ads = !touchState.ads;
  $("btnAds").classList.toggle("on", touchState.ads);
});
$("btnReload").addEventListener("pointerdown", (e) => { e.preventDefault(); touchState.reload = true; });
$("btnJump").addEventListener("pointerdown", (e) => { e.preventDefault(); touchState.jump = true; });
for (const ev of ["pointerup", "pointercancel", "pointerleave"]) $("btnJump").addEventListener(ev, () => { touchState.jump = false; });

function currentInput() {
  let fw = 0, st = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp")) fw += 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) fw -= 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) st -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) st += 1;
  if (touchState.mx || touchState.my) { st = touchState.mx; fw = -touchState.my; }
  const l = Math.hypot(fw, st);
  if (l > 1) { fw /= l; st /= l; }
  const y = game.yaw;
  const mx = Math.cos(y) * fw - Math.sin(y) * st;
  const my = Math.sin(y) * fw + Math.cos(y) * st;
  const ads = mouse.ads || touchState.ads;
  const s = mouse.down || mouse.latch || touchState.fire || touchState.latch;
  const j = keys.has("Space") || touchState.jump;
  return { mx, my, a: y, s, r: keys.has("KeyR") || touchState.reload, z: ads, w: game.slot, j };
}

function sendInput() {
  if (!game || !transport || game.over) return;
  // nach Granate/Medikit automatisch zurück zur vorherigen Waffe
  if (game.utilReturn && performance.now() > game.utilReturn) {
    game.utilReturn = null;
    if (game.slot === 3) { const b = game.lastSlot === 3 ? 0 : game.lastSlot; game.slot = b; }
  }
  const inp = currentInput();
  mouse.latch = false;
  touchState.latch = false;
  touchState.reload = false;
  inp.seq = ++game.seq;
  inp.t = "input";
  transport.send(inp);
  const me = game.meState;
  const frozen = game.latest && game.latest.ph === "pre";
  if (me && me.alive && !frozen) {
    const w = WEAPONS[game.myWeapons[game.slot]];
    const mul = (w.speedMul || 1) * (inp.z && !w.melee && !w.util && !me.reloading ? 0.65 : 1);
    game.pending.push({ seq: inp.seq, mx: inp.mx, my: inp.my, mul, z: game.jump ? game.jump.z : 0 });
  }
  if (game.pending.length > 40) game.pending.shift();
}

function resize() {
  if (world) world.resize();
}
addEventListener("resize", resize);

// ---------------- Render-Schleife ----------------
let lastFrame = 0;
function interpPlayers(now) {
  const snaps = game.snaps;
  if (!snaps.length) return [];
  const rt = now - 110;
  let a = snaps[snaps.length - 1], b = a;
  for (let i = snaps.length - 1; i > 0; i--) {
    if (snaps[i - 1].rt <= rt) { a = snaps[i - 1]; b = snaps[i]; break; }
  }
  const t = b === a ? 1 : Math.max(0, Math.min(1, (rt - a.rt) / (b.rt - a.rt)));
  const out = [];
  for (const pb of b.players.values()) {
    const pa = a.players.get(pb.id);
    if (!pa || !pa.alive || !pb.alive || Math.hypot(pa.x - pb.x, pa.y - pb.y) > 150) { out.push({ ...pb }); continue; }
    let da = pb.a - pa.a;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    out.push({ ...pb, x: pa.x + (pb.x - pa.x) * t, y: pa.y + (pb.y - pa.y) * t, a: pa.a + da * t });
  }
  return out;
}

function frame(now) {
  if (!game) return;
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  game.time += dt;
  const map = game.map;
  const s = game.latest;
  const me = game.meState;

  // eigene Position vorhersagen
  if (me && me.alive && game.base) {
    const pred = { x: game.base.x, y: game.base.y };
    for (const i of game.pending) { pred.z = i.z; movePlayer(map, pred, i.mx, i.my, TICK, i.mul); }
    if (!game.disp || Math.hypot(pred.x - game.disp.x, pred.y - game.disp.y) > 220) game.disp = pred;
    else {
      const k = 1 - Math.exp(-dt * 22);
      game.disp.x += (pred.x - game.disp.x) * k;
      game.disp.y += (pred.y - game.disp.y) * k;
    }
  }
  const inp = currentInput();
  game.moving = Math.hypot(inp.mx, inp.my) > 0.1;
  // Sprung lokal vorhersagen (für die Kamera)
  if (!game.jump) game.jump = { z: 0, vz: 0, prevJ: false };
  if (me && me.alive && s && s.ph !== "pre") jumpStep(game.jump, inp.j, dt);
  else game.jump.z = 0;
  const players = interpPlayers(now);

  // Zielhilfe auf Touch-Geräten
  if (isTouch && me && me.alive && game.disp && (touchState.fire || touchState.ads)) {
    let best = null, bd = 0.08;
    for (const p of players) {
      if (!p.alive || p.team === me.team) continue;
      const d = Math.hypot(p.x - game.disp.x, p.y - game.disp.y);
      if (d > 1200) continue;
      let da = Math.atan2(p.y - game.disp.y, p.x - game.disp.x) - game.yaw;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      if (Math.abs(da) < bd) { bd = Math.abs(da); best = da; }
    }
    if (best !== null) game.yaw += best * Math.min(1, dt * 5);
  }

  game.recoilKick *= Math.exp(-dt * 7);
  game.shake *= Math.exp(-dt * 10);

  // Kugeln vom letzten Snapshot aus weiterbewegen
  const bullets = [];
  if (s) {
    const age = (now - s.rt) / 1000;
    for (const b of s.bullets) bullets.push({ x: b[1] + b[3] * age, y: b[2] + b[4] * age, vx: b[3], vy: b[4], team: b[5] });
  }
  const curW = game.myWeapons[game.slot];
  const ads = !!inp.z && me && !me.reloading && !WEAPONS[curW].melee && !WEAPONS[curW].util;
  const focus = me && me.alive && game.disp ? game.disp : me || { x: map.w / 2, y: map.h / 2 };
  // Tot: einem lebenden Teamkollegen (sonst irgendwem) zuschauen
  let spectate = null;
  if (me && !me.alive) {
    const mates = players.filter((p) => p.alive && p.team === me.team);
    const t = mates[0] || players.find((p) => p.alive);
    if (t) spectate = { x: t.x, y: t.y, yaw: t.a, dead: true };
    else spectate = { x: me.x, y: me.y, yaw: game.yaw, dead: true };
  }
  world.render({
    dt, time: game.time,
    players, bullets, grenades: s ? s.grenades.map((g) => ({ x: g[1], y: g[2] })) : [],
    flags: s && s.flags ? s.flags.map((f) => {
      const c = f.state === 1 ? players.find((p) => p.id === f.carrier) : null;
      const mine = f.carrier === profile.id && me && me.alive && game.disp;
      return { ...f, x: mine ? game.disp.x : c ? c.x : f.x, y: mine ? game.disp.y : c ? c.y : f.y, home: game.flagHomes[f.team], mineCarry: !!mine };
    }) : null,
    meId: profile.id,
    cam: spectate || { x: focus.x, y: focus.y, z: game.jump.z, yaw: game.yaw, pitch: game.pitch, dead: !me || !me.alive, moving: game.moving && game.jump.z <= 0 },
    weapon: curW, reloading: me && me.reloading, ads,
    recoilKick: game.recoilKick, shake: game.shake,
  });

  // Fadenkreuz & Zielfernrohr
  const W = WEAPONS[curW];
  const ch = $("crosshair");
  const sniperScope = ads && (W.zoom || 1) >= 3;
  $("scope").classList.toggle("hidden", !sniperScope);
  ch.classList.toggle("melee", !!(W.melee || W.util));
  ch.style.display = sniperScope || (ads && !W.melee) ? "none" : "";
  if (!W.melee && !W.util) {
    const spread = W.spread + (game.moving ? W.moveSpread : 0) + game.recoilKick * 0.6;
    ch.style.setProperty("--g", Math.round(4 + spread * 260) + "px");
  }
  if (ads && !sniperScope) { ch.style.display = ""; ch.style.setProperty("--g", "2px"); }

  drawMinimap(players, focus);
}

function drawMinimap(players, focus) {
  const map = game.map;
  const s = Math.min(mini.width / map.w, mini.height / map.h);
  mctx.clearRect(0, 0, mini.width, mini.height);
  const ox = (mini.width - map.w * s) / 2, oy = (mini.height - map.h * s) / 2;
  mctx.drawImage(game.miniLayer, ox, oy, map.w * s, map.h * s);
  const me = game.meState;
  const myTeam = me ? me.team : 0;
  for (const p of players) {
    if (!p.alive || p.id === profile.id) continue;
    if (p.team !== myTeam && (!me || Math.hypot(p.x - focus.x, p.y - focus.y) > 650)) continue;
    mctx.fillStyle = TEAM_COLORS[p.team];
    mctx.beginPath(); mctx.arc(ox + p.x * s, oy + p.y * s, 3, 0, Math.PI * 2); mctx.fill();
  }
  // Fahnen
  const fl = game.latest && game.latest.flags;
  if (fl) for (const f of fl) {
    const h = game.flagHomes[f.team];
    mctx.strokeStyle = TEAM_COLORS[f.team]; mctx.lineWidth = 1.5;
    mctx.beginPath(); mctx.arc(ox + h.x * s, oy + h.y * s, 6, 0, Math.PI * 2); mctx.stroke();
    let fx = f.x, fy = f.y;
    if (f.state === 1) { const c = players.find((p) => p.id === f.carrier); if (c) { fx = c.x; fy = c.y; } }
    const X = ox + fx * s, Y = oy + fy * s;
    mctx.fillStyle = "#222"; mctx.fillRect(X - 1, Y - 9, 2, 10);
    mctx.fillStyle = TEAM_COLORS[f.team];
    mctx.beginPath(); mctx.moveTo(X + 1, Y - 9); mctx.lineTo(X + 9, Y - 6); mctx.lineTo(X + 1, Y - 3); mctx.fill();
  }
  // eigener Pfeil
  const x = ox + focus.x * s, y = oy + focus.y * s, a = game.yaw;
  mctx.fillStyle = "#ffcc33";
  mctx.beginPath();
  mctx.moveTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7);
  mctx.lineTo(x + Math.cos(a + 2.5) * 5, y + Math.sin(a + 2.5) * 5);
  mctx.lineTo(x + Math.cos(a - 2.5) * 5, y + Math.sin(a - 2.5) * 5);
  mctx.fill();
}

// ---------------- Sound (synthetisch: Rauschen + Bass für realistische Schüsse) ----------------
let actx = null, noiseBuf = null;
function ensureAudio() {
  if (!actx) {
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      noiseBuf = actx.createBuffer(1, actx.sampleRate * 1.5, actx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch {}
  }
  if (actx && actx.state === "suspended") actx.resume();
}
document.addEventListener("pointerdown", ensureAudio, { once: true });
document.addEventListener("keydown", ensureAudio, { once: true });

function noise(t, dur, freq, vol, q = 0.8, type = "lowpass") {
  const src = actx.createBufferSource();
  src.buffer = noiseBuf;
  const f = actx.createBiquadFilter();
  f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  f.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.25), t + dur);
  const g = actx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(actx.destination);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.05);
}
function tone(t, type, f0, f1, vol, dur) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(actx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
const GUN_SND = {
  ar: [0.16, 2600, 0.55, 110], smg: [0.11, 3200, 0.4, 140], shotgun: [0.35, 1800, 0.8, 70],
  sniper: [0.6, 2200, 0.9, 55], pistol: [0.13, 3000, 0.45, 150], revolver: [0.28, 2200, 0.7, 90],
};
function sfx(kind, dist = 0) {
  if (!actx || !noiseBuf) return;
  const t = actx.currentTime;
  if (kind.startsWith("shot_") || kind.startsWith("far_")) {
    const far = kind.startsWith("far_");
    const g = GUN_SND[kind.split("_")[1]];
    if (!g) return;
    const att = far ? Math.max(0.05, 0.5 * (1 - dist / 1300)) : 1;
    noise(t, g[0], far ? g[1] * 0.5 : g[1], g[2] * att);
    tone(t, "sine", g[3], 35, 0.5 * g[2] * att, g[0] * 0.8);
    if (!far && (kind === "shot_shotgun" || kind === "shot_sniper")) {
      // Repetiergeräusch
      noise(t + 0.38, 0.05, 4000, 0.12, 4, "bandpass");
      noise(t + 0.5, 0.05, 3000, 0.12, 4, "bandpass");
    }
    return;
  }
  switch (kind) {
    case "round": {
      const myTeam = me ? me.team : -1;
      if (ev.winner === -1) banner("Unentschieden", `Stand ${ev.score[0]} : ${ev.score[1]}`, "#ffcc33");
      else {
        banner(`Team ${TEAM_NAMES[ev.winner]} gewinnt die Runde`, `Stand ${ev.score[0]} : ${ev.score[1]}`, TEAM_COLORS[ev.winner]);
        if (ev.winner === myTeam) reward("round", "Runde gewonnen");
      }
      sfx(ev.winner === myTeam ? "win" : "lose");
      break;
    }
    case "newround":
      game.resetView = true;
      break;
    case "go":
      banner("LOS!", "", "#5fe08a", 900);
      sfx("start");
      break;
    case "boom": noise(t, 1.2, 900, 1.0); tone(t, "sine", 80, 25, 0.9, 0.9); break;
    case "swish": noise(t, 0.18, 2500, 0.25, 2, "bandpass"); break;
    case "tick": tone(t, "square", 1800, 1600, 0.05, 0.04); break;
    case "hurt": tone(t, "sawtooth", 180, 80, 0.12, 0.15); break;
    case "kill": tone(t, "triangle", 700, 1300, 0.15, 0.18); tone(t + 0.09, "triangle", 1000, 1700, 0.12, 0.2); break;
    case "switch": noise(t, 0.06, 3500, 0.12, 3, "bandpass"); break;
    case "heal": tone(t, "sine", 500, 900, 0.15, 0.4); break;
    case "start": tone(t, "triangle", 300, 900, 0.1, 0.35); break;
    case "win": tone(t, "triangle", 400, 1400, 0.15, 0.8); break;
    case "lose": tone(t, "sawtooth", 300, 90, 0.1, 0.8); break;
  }
}

show("menu");

// ---------------- Anmeldung ----------------
let refreshing = false;
async function refreshAccount() {
  if (refreshing) return;
  refreshing = true;
  try { applyAccount((await api("me")).acc); } catch (e) { if (e.status === 401 || e.status === 403) logout(e.message); }
  refreshing = false;
}
function logout(msg) {
  const tk = localStorage.getItem("cw_token");
  if (tk && !msg) api("logout").catch(() => {});
  localStorage.removeItem("cw_token");
  setAccount(null);
  if (transport) { leaving = true; transport.close(); transport = null; }
  stopGame();
  setRegMode(false);
  show("login");
  if (msg) $("loginMsg").textContent = msg;
}
async function doLogin(register) {
  const name = $("loginName").value.trim();
  const pass = $("loginPass").value;
  $("loginMsg").textContent = "";
  if (!name || !pass) { $("loginMsg").textContent = "Bitte Name und Passwort eingeben"; return; }
  if (register && pass !== $("loginPass2").value) { $("loginMsg").textContent = "Die Passwörter sind nicht gleich"; return; }
  $("btnLogin").disabled = $("btnRegister").disabled = true;
  try {
    const body = { name, pass };
    if (register) {
      // Münzen und Käufe von früher (auf diesem Gerät) übernehmen
      body.coins = Number(localStorage.getItem("cw_coins") || 0);
      try { body.owned = JSON.parse(localStorage.getItem("cw_owned") || "[]"); } catch {}
    }
    const r = await fetch(API + "/api/account/" + (register ? "register" : "login"), { method: "POST", body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || "Server nicht erreichbar");
    localStorage.setItem("cw_token", d.token);
    if (register) { localStorage.removeItem("cw_coins"); localStorage.removeItem("cw_owned"); }
    $("loginPass").value = $("loginPass2").value = "";
    applyAccount(d.acc, true);
    show("menu");
    toast(register ? `Willkommen, ${d.acc.name}! Dein Account ist erstellt.` : `Willkommen zurück, ${d.acc.name}!`);
  } catch (e) {
    $("loginMsg").textContent = e.message;
  }
  $("btnLogin").disabled = $("btnRegister").disabled = false;
}
let regMode = false;
function setRegMode(on) {
  regMode = on;
  $("loginPass2Row").classList.toggle("hidden", !on);
  $("loginTitle").textContent = on ? "Account erstellen" : "Anmelden";
  $("btnLogin").classList.toggle("hidden", on);
  $("btnRegister").classList.toggle("hidden", !on);
  $("loginSwitch").textContent = on ? "Ich habe schon einen Account" : "Neu hier? Account erstellen";
  $("loginMsg").textContent = "";
}
$("loginSwitch").onclick = () => setRegMode(!regMode);
$("btnLogin").onclick = () => doLogin(false);
$("btnRegister").onclick = () => doLogin(true);
for (const id of ["loginName", "loginPass", "loginPass2"]) $(id).addEventListener("keydown", (e) => { if (e.key === "Enter") doLogin(regMode); });
$("btnLogout").onclick = () => { if (confirm("Abmelden?")) logout(); };

(async function boot() {
  if (!localStorage.getItem("cw_token")) { show("login"); return; }
  try {
    applyAccount((await api("me")).acc, true);
    show("menu");
  } catch (e) {
    if (e.status === 401 || e.status === 403) logout(e.message === "Bitte neu anmelden" ? "" : e.message);
    else { show("login"); $("loginMsg").textContent = "Server nicht erreichbar – bitte später nochmal versuchen"; }
  }
})();

// ---------------- Admin ----------------
async function loadAdmin() {
  const box = $("adminList");
  box.innerHTML = '<p class="muted">Lädt…</p>';
  try {
    const r = await api("admin/users", { q: $("adminSearch").value });
    $("adminCount").textContent = `${r.total} Accounts`;
    box.innerHTML = "";
    for (const u of r.users) box.appendChild(adminRow(u));
    if (!r.users.length) box.innerHTML = '<p class="muted">Keine Spieler gefunden</p>';
  } catch (e) { box.innerHTML = ""; toast("❌ " + e.message); }
}
function adminRow(u) {
  const row = document.createElement("div");
  row.className = "admin-row" + (u.banned ? " banned" : "");
  const info = document.createElement("div");
  info.className = "admin-info";
  const nm = document.createElement("b");
  nm.textContent = u.name + (u.admin ? " 🛡️" : "") + (u.banned ? " · gesperrt" : "");
  const sub = document.createElement("small");
  sub.className = "muted";
  sub.textContent = `🪙 ${u.coins}` + (u.last ? ` · zuletzt ${new Date(u.last).toLocaleDateString("de-DE")}` : "");
  info.append(nm, sub);
  const act = document.createElement("div");
  act.className = "admin-act";
  const amt = document.createElement("input");
  amt.type = "number"; amt.placeholder = "Münzen"; amt.value = "500";
  const give = document.createElement("button");
  give.className = "btn small"; give.textContent = "Geben";
  give.onclick = async () => {
    const n = Math.floor(Number(amt.value));
    if (!n) return;
    try {
      const r = await api("admin/coins", { target: u.name, amount: n });
      if (r.me) applyAccount(r.me);
      row.replaceWith(adminRow(r.user));
      toast(`${n > 0 ? "+" : ""}${n} 🪙 für ${u.name}`);
    } catch (e) { toast("❌ " + e.message); }
  };
  const ban = document.createElement("button");
  ban.className = "btn small " + (u.banned ? "" : "danger");
  ban.textContent = u.banned ? "Entsperren" : "Bannen";
  ban.onclick = async () => {
    if (!u.banned && !confirm(`${u.name} wirklich bannen?`)) return;
    try {
      const r = await api("admin/ban", { target: u.name, ban: !u.banned });
      row.replaceWith(adminRow(r.user));
      toast(r.user.banned ? `🚫 ${u.name} ist gesperrt` : `✅ ${u.name} ist entsperrt`);
    } catch (e) { toast("❌ " + e.message); }
  };
  act.append(amt, give);
  if (u.name.toLowerCase() !== profile.name.toLowerCase()) act.append(ban);
  row.append(info, act);
  return row;
}
$("btnAdmin").onclick = () => { show("admin"); loadAdmin(); };
$("adminSearch").addEventListener("input", () => { clearTimeout(loadAdmin._t); loadAdmin._t = setTimeout(loadAdmin, 300); });

// ---------------- Automatische Updates ----------------
async function checkVersion() {
  try {
    const r = await fetch(API + "/api/version", { cache: "no-store" });
    const v = (await r.json()).version;
    if (!myVersion) { myVersion = v; return; }
    if (v && v !== myVersion && !updateReady) {
      updateReady = true;
      if (!game && !transport) { toast("🔄 Neues Update – wird geladen…", 1500); setTimeout(() => location.reload(), 1200); }
      else toast("🔄 Ein Update ist da – es wird nach dem Spiel geladen", 4000);
    }
  } catch {}
}
checkVersion();
setInterval(checkVersion, 30000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkVersion(); });
