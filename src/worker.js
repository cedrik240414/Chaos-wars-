// Chaos Wars – Cloudflare Worker: Lobbys, Spielserver, 1v1-Schnellsuche und Rangliste
import { createGame, addPlayer, removePlayer, setInput, step, snapshot, results, cleanLoadout, cleanMode } from "../public/js/sim.js";
import { MAPS, DEFAULT_MAP } from "../public/js/maps.js";
import { cleanSkin, cleanCamo } from "../public/js/skins.js";
import STATIC, { VERSION } from "./static-assets.js";
import { Accounts, ownsItem, accountId } from "./accounts.js";
import { REWARDS } from "../public/js/shop.js";
import { createRace, raceStep, raceSnapshot, raceResults, applyCarState, removeRacer, cleanTrack, DEFAULT_TRACK, raceCoins } from "../public/js/racesim.js";
const CAR_IDS = ["sport", "muscle", "rally", "formel"];
export { Accounts };

const accounts = (env) => env.ACCOUNTS.get(env.ACCOUNTS.idFromName("global"));
const ACCOUNT_ROUTES = new Set(["register", "login", "me", "logout", "prefs", "buy", "reward", "admin/users", "admin/coins", "admin/ban"]);

const decoded = new Map();
function serveStatic(path) {
  if (path === "/" || path === "") path = "/index.html";
  const f = STATIC[path];
  if (!f) return new Response("Nicht gefunden", { status: 404 });
  let body = decoded.get(path);
  if (!body) {
    const bin = atob(f.b);
    body = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) body[i] = bin.charCodeAt(i);
    decoded.set(path, body);
  }
  const cache = path.startsWith("/vendor/") || path.startsWith("/assets/") ? "public, max-age=86400" : "no-cache";
  return new Response(body, { headers: { "content-type": f.t, "cache-control": cache } });
}

const TICK_MS = 50; // 20 Ticks pro Sekunde
const MAX_PLAYERS = 12;
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function newCode(n = 5) {
  let s = "";
  const r = crypto.getRandomValues(new Uint8Array(n));
  for (const b of r) s += CODE_CHARS[b % CODE_CHARS.length];
  return s;
}
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
function cleanName(n) {
  n = String(n || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 16);
  return n || "Spieler";
}
function cleanId(id) {
  id = String(id || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
  return id.length >= 8 ? id : null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/health") return json({ ok: true, version: VERSION });
    if (path === "/api/version") return json({ version: VERSION });

    let am = path.match(/^\/api\/account\/([a-z]+(?:\/[a-z]+)?)$/);
    if (am && ACCOUNT_ROUTES.has(am[1])) {
      if (request.method !== "POST") return json({ error: "POST erwartet" }, 405);
      const body = await request.text();
      if (body.length > 4000) return json({ error: "Zu groß" }, 413);
      return accounts(env).fetch("https://acc/" + am[1], { method: "POST", body });
    }

    if (path === "/api/lobby" && request.method === "POST") {
      return json({ code: newCode() });
    }

    let m = path.match(/^\/api\/lobby\/([A-Z0-9]{4,8})\/ws$/);
    if (m) {
      if (request.headers.get("Upgrade") !== "websocket") return json({ error: "WebSocket erwartet" }, 426);
      const code = m[1];
      const stub = env.LOBBY.get(env.LOBBY.idFromName(code));
      const u = new URL(request.url);
      u.searchParams.set("code", code);
      return stub.fetch(new Request(u.toString(), request));
    }

    if (path === "/api/queue/ws") {
      if (request.headers.get("Upgrade") !== "websocket") return json({ error: "WebSocket erwartet" }, 426);
      const stub = env.MATCH.get(env.MATCH.idFromName("global-1v1"));
      return stub.fetch(request);
    }

    if (path === "/api/leaderboard") {
      // alle Accounts anzeigen, auch ohne gewertete Spiele (Start bei 1000 Punkten)
      const stub = env.LEADERBOARD.get(env.LEADERBOARD.idFromName("global"));
      const [top, list] = await Promise.all([
        stub.fetch("https://lb/all").then((r) => r.json()),
        accounts(env).fetch("https://acc/list", { method: "POST", body: "{}" }).then((r) => r.json()),
      ]);
      const stats = new Map(top.players.map((p) => [p.id, p]));
      const players = list.users.map((u) => {
        const s = stats.get(u.id);
        return s ? { ...s, name: u.name } : { id: u.id, name: u.name, rating: 1000, wins: 0, losses: 0, kills: 0, deaths: 0, games: 0 };
      });
      players.sort((a, b) => b.rating - a.rating || b.wins - a.wins || b.games - a.games || a.name.localeCompare(b.name));
      return json({ players: players.slice(0, 200), total: players.length });
    }

    m = path.match(/^\/api\/player\/([a-zA-Z0-9_-]{8,40})$/);
    if (m) {
      const stub = env.LEADERBOARD.get(env.LEADERBOARD.idFromName("global"));
      return stub.fetch("https://lb/player/" + m[1]);
    }

    if (path.startsWith("/api/")) return json({ error: "Nicht gefunden" }, 404);
    return serveStatic(path);
  },
};

// ======================================================================
// Lobby + Spielraum (ein Durable Object pro Lobby-Code)
// ======================================================================
export class Lobby {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.code = "";
    this.members = new Map(); // id -> {id,name,team,bot,ws,skill}
    this.hostId = null;
    this.mapId = DEFAULT_MAP;
    this.randomTeams = false;
    this.mode = "duell";
    this.trackId = DEFAULT_TRACK;
    this.race = null;
    this.phase = "lobby"; // lobby | countdown | game | end
    this.game = null;
    this.timer = null;
    this.countdown = 0;
    this.matchmade = false;
    this.botCounter = 0;
  }

  async fetch(request) {
    const url = new URL(request.url);
    this.code = url.searchParams.get("code") || this.code;
    // Anmeldung über den Account-Token
    let auth = null;
    try {
      const r = await accounts(this.env).fetch("https://acc/auth", { method: "POST", body: JSON.stringify({ token: url.searchParams.get("tk") || "" }) });
      auth = await r.json();
    } catch {}
    const acc = auth && auth.acc;
    const id = acc ? acc.id : null;
    const name = acc ? acc.name : "";
    const owned = new Set(acc ? acc.owned : []);
    let loadout = cleanLoadout(url.searchParams.get("lo") || "", false);
    loadout = loadout.map((w, i) => (ownsItem(owned, w) ? w : cleanLoadout("", false)[i]));
    let skin = cleanSkin(url.searchParams.get("sk"), false);
    if (!ownsItem(owned, "skin:" + skin)) skin = "wald";
    let camo = cleanCamo(url.searchParams.get("cm"), false);
    if (!ownsItem(owned, "camo:" + camo)) camo = "standard";
    if (id && url.searchParams.get("mm") === "1" && this.members.size === 0) {
      this.matchmade = true;
      const duelMaps = ["duell", "kreuz", "arena", "lagerhalle", "tiefgarage", "labor", "duell"];
      this.mapId = duelMaps[Math.floor(Math.random() * duelMaps.length)];
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();

    if (!id) {
      server.send(JSON.stringify({ t: "error", msg: (auth && auth.error) || "Bitte neu anmelden" }));
      server.close(1008, "auth");
      return new Response(null, { status: 101, webSocket: client });
    }
    const humans = [...this.members.values()].filter((x) => !x.bot);
    if (this.members.size >= MAX_PLAYERS && !this.members.has(id)) {
      server.send(JSON.stringify({ t: "error", msg: "Lobby ist voll" }));
      server.close(1008, "full");
      return new Response(null, { status: 101, webSocket: client });
    }
    if (this.matchmade && humans.length >= 2 && !this.members.has(id)) {
      server.send(JSON.stringify({ t: "error", msg: "Dieses Duell ist schon voll" }));
      server.close(1008, "full");
      return new Response(null, { status: 101, webSocket: client });
    }

    let mem = this.members.get(id);
    if (mem) {
      try { mem.ws && mem.ws.close(1000, "neue Verbindung"); } catch {}
      mem.ws = server;
      mem.name = name;
      mem.loadout = loadout;
      mem.skin = skin;
      mem.camo = camo;
      mem.owned = owned;
      mem.lower = auth.lower;
      mem.token = url.searchParams.get("tk");
    } else {
      mem = { id, name, team: this.smallerTeam(), bot: false, ws: server, loadout, skin, camo, owned, lower: auth.lower, token: url.searchParams.get("tk") };
      this.members.set(id, mem);
      if (this.game && !this.game.over) {
        addPlayer(this.game, mem);
      }
    }
    if (!this.hostId || !this.members.has(this.hostId) || this.members.get(this.hostId).bot) this.hostId = id;

    server.addEventListener("message", (e) => this.onMessage(mem, server, e.data));
    const bye = () => this.onClose(mem, server);
    server.addEventListener("close", bye);
    server.addEventListener("error", bye);

    this.broadcastLobby();
    if (this.game || (this.race && this.race.cars.has(id))) {
      server.send(JSON.stringify(this.startMsg()));
    }
    if (this.matchmade && this.phase === "lobby" && this.humanCount() === 2) this.startCountdown();
    return new Response(null, { status: 101, webSocket: client });
  }

  humanCount() {
    return [...this.members.values()].filter((m) => !m.bot).length;
  }

  smallerTeam() {
    const c = [0, 0];
    for (const m of this.members.values()) c[m.team]++;
    return c[0] <= c[1] ? 0 : 1;
  }

  lobbyMsg() {
    return {
      t: "lobby",
      code: this.code,
      hostId: this.hostId,
      map: this.mapId,
      mode: this.mode,
      track: this.trackId,
      randomTeams: this.randomTeams,
      phase: this.phase,
      matchmade: this.matchmade,
      countdown: this.countdown,
      ranked: this.mode !== "race" && this.isRanked(),
      players: [...this.members.values()].map((m) => ({ id: m.id, name: m.name, team: m.team, bot: m.bot, skin: m.skin, camo: m.camo, w: m.loadout ? m.loadout[0] : "ar", car: m.car, color: m.color })),
    };
  }

  isRanked() {
    const teams = [0, 0];
    for (const m of this.members.values()) {
      if (m.bot) return false;
      teams[m.team]++;
    }
    return teams[0] > 0 && teams[1] > 0;
  }

  broadcast(obj) {
    const s = JSON.stringify(obj);
    for (const m of this.members.values()) {
      if (m.ws) {
        try { m.ws.send(s); } catch {}
      }
    }
  }

  broadcastLobby() {
    this.broadcast(this.lobbyMsg());
  }

  onMessage(mem, ws, raw) {
    if (mem.ws !== ws) return;
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    const isHost = mem.id === this.hostId;

    switch (msg.t) {
      case "car":
        if (this.race && this.phase === "game") applyCarState(this.race, mem.id, msg);
        break;
      case "carcfg":
        if (CAR_IDS.includes(msg.car)) mem.car = msg.car;
        if (Number.isInteger(msg.color) && msg.color >= 0 && msg.color < 10) mem.color = msg.color;
        this.broadcastLobby();
        break;
      case "track":
        if (!isHost || this.phase !== "lobby") return;
        this.trackId = cleanTrack(msg.track);
        this.broadcastLobby();
        break;
      case "input":
        if (this.game && this.phase === "game") setInput(this.game, mem.id, msg);
        break;
      case "loadout":
        this.applyLoadout(mem, msg);
        break;
      case "ping":
        ws.send(JSON.stringify({ t: "pong", c: msg.c }));
        break;
      case "chat": {
        const text = String(msg.text || "").replace(/[\u0000-\u001f]/g, "").slice(0, 120).trim();
        if (text) this.broadcast({ t: "chat", from: mem.name, team: mem.team, text });
        break;
      }
      case "setTeam": {
        if (!isHost || this.phase !== "lobby" || this.matchmade) return;
        const target = this.members.get(String(msg.id));
        if (target && (msg.team === 0 || msg.team === 1)) target.team = msg.team;
        this.broadcastLobby();
        break;
      }
      case "shuffle":
        if (!isHost || this.phase !== "lobby" || this.matchmade) return;
        this.shuffleTeams();
        this.broadcastLobby();
        break;
      case "randomTeams":
        if (!isHost || this.matchmade) return;
        this.randomTeams = !!msg.on;
        this.broadcastLobby();
        break;
      case "mode":
        if (!isHost || this.phase !== "lobby" || this.matchmade) return;
        this.mode = cleanMode(msg.mode);
        this.broadcastLobby();
        break;
      case "map":
        if (!isHost || this.phase !== "lobby" || this.matchmade) return;
        if (MAPS[msg.map]) this.mapId = msg.map;
        this.broadcastLobby();
        break;
      case "addBot": {
        if (!isHost || this.phase !== "lobby" || this.matchmade) return;
        if (this.members.size >= MAX_PLAYERS) return;
        const team = msg.team === 0 || msg.team === 1 ? msg.team : this.smallerTeam();
        const bid = "bot" + ++this.botCounter + "-" + newCode(4);
        const names = ["Blitz", "Rakete", "Ninja", "Panzer", "Falke", "Viper", "Kobra", "Tornado", "Wolf", "Titan"];
        const lvl = ["leicht", "mittel", "schwer"].includes(msg.level) ? msg.level : "mittel";
        const skill = { leicht: 0.35, mittel: 0.6, schwer: 0.88 }[lvl];
        this.members.set(bid, {
          id: bid, name: "🤖 " + names[this.botCounter % names.length] + (lvl === "schwer" ? "+" : ""),
          team, bot: true, ws: null, skill, skin: cleanSkin(null, true), camo: cleanCamo(null, true),
          car: CAR_IDS[Math.floor(Math.random() * 4)], color: Math.floor(Math.random() * 10),
        });
        this.broadcastLobby();
        break;
      }
      case "kick": {
        if (!isHost || this.phase !== "lobby") return;
        const target = this.members.get(String(msg.id));
        if (!target || target.id === mem.id) return;
        this.members.delete(target.id);
        if (target.ws) {
          try {
            target.ws.send(JSON.stringify({ t: "kicked" }));
            target.ws.close(1000, "kicked");
          } catch {}
        }
        this.broadcastLobby();
        break;
      }
      case "start":
        if (!isHost || this.phase !== "lobby") return;
        if (this.members.size < 2) {
          ws.send(JSON.stringify({ t: "error", msg: "Mindestens 2 Spieler (oder Bots) nötig" }));
          return;
        }
        if (this.mode === "race") { this.startCountdown(); break; }
        if (this.randomTeams) this.shuffleTeams();
        {
          const c = [0, 0];
          for (const m of this.members.values()) c[m.team]++;
          if (!c[0] || !c[1]) {
            ws.send(JSON.stringify({ t: "error", msg: "Beide Teams brauchen mindestens einen Spieler" }));
            return;
          }
        }
        this.startCountdown();
        break;
      case "backToLobby":
        if (!isHost || this.phase === "lobby") return;
        this.stopGame();
        break;
    }
  }

  async applyLoadout(mem, msg) {
    const lo = cleanLoadout(msg.lo, false);
    const sk = cleanSkin(msg.skin, false), cm = cleanCamo(msg.camo, false);
    const ok = () => lo.every((w) => ownsItem(mem.owned, w)) && ownsItem(mem.owned, "skin:" + sk) && ownsItem(mem.owned, "camo:" + cm);
    if (!ok() && mem.token) {
      // evtl. gerade gekauft: Besitz neu laden
      try {
        const r = await accounts(this.env).fetch("https://acc/auth", { method: "POST", body: JSON.stringify({ token: mem.token }) });
        const a = await r.json();
        if (a.acc) mem.owned = new Set(a.acc.owned);
      } catch {}
    }
    if (lo.every((w) => ownsItem(mem.owned, w))) mem.loadout = lo;
    if (ownsItem(mem.owned, "skin:" + sk)) mem.skin = sk;
    if (ownsItem(mem.owned, "camo:" + cm)) mem.camo = cm;
    this.broadcastLobby();
  }

  shuffleTeams() {
    const list = [...this.members.values()];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    list.forEach((m, i) => (m.team = i % 2));
  }

  startCountdown() {
    this.phase = "countdown";
    this.countdown = 3;
    this.broadcastLobby();
    this.clearTimer();
    this.timer = setInterval(() => {
      this.countdown--;
      if (this.countdown <= 0) {
        this.clearTimer();
        this.startGame();
      } else this.broadcastLobby();
    }, 1000);
  }

  startMsg() {
    if (this.race) {
      return { t: "start", mode: "race", track: this.race.trackId, laps: this.race.laps,
        players: [...this.race.cars.values()].map((c) => ({ id: c.id, name: c.name, bot: c.bot, car: c.model, color: c.color })) };
    }
    return {
      t: "start",
      map: this.mapId,
      mode: this.mode,
      ranked: this.ranked,
      players: [...this.members.values()].map((m) => ({ id: m.id, name: m.name, team: m.team, bot: m.bot, loadout: m.loadout, skin: m.skin, camo: m.camo })),
    };
  }

  startGame() {
    if (this.mode === "race") {
      this.ranked = false;
      this.phase = "game";
      this.game = null;
      const list = [...this.members.values()].sort(() => Math.random() - 0.5);
      this.race = createRace(this.trackId, list.map((m, k) => ({ id: m.id, name: m.name, bot: m.bot, skill: m.skill, car: m.car || "sport", color: m.color ?? k })), 3);
      this.broadcast(this.startMsg());
      this.broadcastLobby();
      this.clearTimer();
      this.timer = setInterval(() => this.raceTick(), TICK_MS);
      return;
    }
    this.ranked = this.isRanked();
    this.phase = "game";
    this.game = createGame(this.mapId, [...this.members.values()].map((m) => ({
      id: m.id, name: m.name, team: m.team, bot: m.bot, skill: m.skill, loadout: m.loadout,
    })), this.mode);
    this.broadcast(this.startMsg());
    this.broadcastLobby();
    this.clearTimer();
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  raceTick() {
    const r = this.race;
    if (!r) return;
    raceStep(r, TICK_MS / 1000);
    this.broadcast(raceSnapshot(r));
    if (r.over) this.endRace();
  }

  async endRace() {
    this.clearTimer();
    this.phase = "end";
    const res = raceResults(this.race);
    const bots = res.some((p) => p.bot);
    let coins = null;
    try {
      const awards = [], earned = {};
      for (const p of res) {
        const mem = this.members.get(p.id);
        if (p.bot || !mem || !mem.lower) continue;
        const n = raceCoins(p.place, bots);
        earned[p.id] = n;
        awards.push({ lower: mem.lower, coins: n });
      }
      const r = await accounts(this.env).fetch("https://acc/award", { method: "POST", body: JSON.stringify({ awards }) });
      const totals = await r.json();
      coins = {};
      for (const id in earned) coins[id] = { earned: earned[id], total: totals[id] };
    } catch {}
    this.broadcast({ t: "end", mode: "race", results: res, coins });
    this.broadcastLobby();
    this.timer = setTimeout(() => this.stopGame(), 12000);
  }

  tick() {
    const g = this.game;
    if (!g) return;
    step(g, TICK_MS / 1000);
    // Spiel nach 15 Minuten notfalls beenden: Team mit mehr Fortschritt gewinnt
    if (!g.over && g.time > 1200) {
      g.over = true;
      g.winner = g.score[0] >= g.score[1] ? 0 : 1;
    }
    this.broadcast(snapshot(g));
    if (g.over) this.endGame();
  }

  async endGame() {
    this.clearTimer();
    this.phase = "end";
    const g = this.game;
    const res = results(g);
    let ratings = null;
    if (this.ranked && g.winner >= 0) {
      try {
        const stub = this.env.LEADERBOARD.get(this.env.LEADERBOARD.idFromName("global"));
        const r = await stub.fetch("https://lb/report", {
          method: "POST",
          body: JSON.stringify({ winner: g.winner, players: res.filter((p) => !p.bot) }),
        });
        ratings = await r.json();
      } catch (e) {
        ratings = null;
      }
    }
    // Münzen gutschreiben (mit Bots in der Lobby gibt es die Bot-Sätze)
    let coins = null;
    try {
      const R = res.some((p) => p.bot) ? 1 : 0;
      const awards = [];
      const earned = {};
      for (const p of res) {
        const mem = this.members.get(p.id);
        if (p.bot || !mem || !mem.lower) continue;
        const n = p.kills * REWARDS.kill[R] + (g.score[p.team] || 0) * REWARDS.round[R] + (p.team === g.winner ? REWARDS.match[R] : 0);
        earned[p.id] = n;
        awards.push({ lower: mem.lower, coins: n });
      }
      const r = await accounts(this.env).fetch("https://acc/award", { method: "POST", body: JSON.stringify({ awards }) });
      const totals = await r.json();
      coins = {};
      for (const id in earned) coins[id] = { earned: earned[id], total: totals[id] };
    } catch {}
    this.broadcast({ t: "end", winner: g.winner, results: res, ratings, score: g.score, ranked: this.ranked, coins });
    this.broadcastLobby();
    // nach 10 Sekunden zurück in die Lobby
    this.timer = setTimeout(() => this.stopGame(), 10000);
  }

  stopGame() {
    this.clearTimer();
    this.game = null;
    this.race = null;
    this.phase = "lobby";
    this.countdown = 0;
    this.broadcast({ t: "toLobby" });
    this.broadcastLobby();
  }

  clearTimer() {
    if (this.timer) {
      clearInterval(this.timer);
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  onClose(mem, ws) {
    if (mem.ws !== ws) return; // bereits neu verbunden
    mem.ws = null;
    this.members.delete(mem.id);
    if (this.game) removePlayer(this.game, mem.id);
    if (this.race) removeRacer(this.race, mem.id);
    const humans = [...this.members.values()].filter((m) => !m.bot);
    if (humans.length === 0) {
      // Niemand mehr da: alles aufräumen
      this.clearTimer();
      this.members.clear();
      this.game = null;
      this.race = null;
      this.phase = "lobby";
      this.hostId = null;
      return;
    }
    if (this.hostId === mem.id) this.hostId = humans[0].id;
    if (this.game && this.phase === "game") {
      // Wenn ein Team leer ist, gewinnt das andere
      const c = [0, 0];
      for (const p of this.game.players.values()) c[p.team]++;
      if (!c[0] || !c[1]) {
        this.game.over = true;
        this.game.winner = c[0] ? 0 : 1;
      }
    }
    if (this.phase === "countdown" && this.matchmade) {
      this.clearTimer();
      this.phase = "lobby";
    }
    this.broadcastLobby();
  }
}

// ======================================================================
// 1-gegen-1 Schnellsuche
// ======================================================================
export class Matchmaker {
  constructor(state, env) {
    this.queue = []; // {id, name, ws}
  }
  async fetch(request) {
    const url = new URL(request.url);
    const id = cleanId(url.searchParams.get("id"));
    const name = cleanName(url.searchParams.get("name"));
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    if (!id) {
      server.close(1008, "bad id");
      return new Response(null, { status: 101, webSocket: client });
    }
    this.queue = this.queue.filter((q) => q.id !== id && q.ws.readyState === 1);
    const entry = { id, name, ws: server };
    const remove = () => (this.queue = this.queue.filter((q) => q !== entry));
    server.addEventListener("close", remove);
    server.addEventListener("error", remove);

    const other = this.queue.shift();
    if (other) {
      const code = newCode(6);
      for (const e of [other, entry]) {
        try {
          e.ws.send(JSON.stringify({ t: "match", code, vs: e === other ? name : other.name }));
          e.ws.close(1000, "match");
        } catch {}
      }
    } else {
      this.queue.push(entry);
      server.send(JSON.stringify({ t: "waiting" }));
    }
    return new Response(null, { status: 101, webSocket: client });
  }
}

// ======================================================================
// Rangliste (Elo-Wertung)
// ======================================================================
export class Leaderboard {
  constructor(state, env) {
    this.state = state;
  }
  async fetch(request) {
    const url = new URL(request.url);
    const st = this.state.storage;
    if (url.pathname === "/all") {
      const all = await st.list({ prefix: "p:" });
      return json({ players: [...all.values()] });
    }
    if (url.pathname === "/top") {
      const all = await st.list({ prefix: "p:" });
      const list = [...all.values()].sort((a, b) => b.rating - a.rating).slice(0, 100);
      return json({ players: list });
    }
    if (url.pathname.startsWith("/player/")) {
      const p = await st.get("p:" + url.pathname.slice(8));
      return json({ player: p || null });
    }
    if (url.pathname === "/report" && request.method === "POST") {
      const { winner, players } = await request.json();
      const stats = {};
      for (const p of players) {
        stats[p.id] = (await st.get("p:" + p.id)) || {
          id: p.id, name: p.name, rating: 1000, wins: 0, losses: 0, kills: 0, deaths: 0, games: 0,
        };
      }
      const avg = [0, 1].map((t) => {
        const ps = players.filter((p) => p.team === t);
        return ps.reduce((s, p) => s + stats[p.id].rating, 0) / (ps.length || 1);
      });
      const changes = {};
      for (const p of players) {
        const s = stats[p.id];
        const me = avg[p.team], them = avg[1 - p.team];
        const expected = 1 / (1 + Math.pow(10, (them - me) / 400));
        const score = p.team === winner ? 1 : 0;
        const delta = Math.round(32 * (score - expected));
        s.rating = Math.max(0, s.rating + delta);
        s.name = p.name;
        s.games++;
        if (score) s.wins++; else s.losses++;
        s.kills += p.kills;
        s.deaths += p.deaths;
        s.updated = Date.now();
        changes[p.id] = { delta, rating: s.rating };
        await st.put("p:" + p.id, s);
      }
      return json(changes);
    }
    return json({ error: "?" }, 404);
  }
}
