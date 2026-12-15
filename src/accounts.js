// Accounts: Anmeldung mit Passwort, Münzen, Käufe, Ausrüstung und Admin-Funktionen
import { PRICES, REWARDS } from "../public/js/shop.js";
import { cleanLoadout } from "../public/js/sim.js";
import { cleanSkin, cleanCamo } from "../public/js/skins.js";

export const OWNER_ADMIN = "crim"; // dieser Account ist immer Admin
const SESSION_DAYS = 120;
const MAX_COINS = 10_000_000;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
const err = (msg, status = 400) => json({ error: msg }, status);
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
function fromHex(h) {
  const a = new Uint8Array(h.length / 2);
  for (let i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16);
  return a;
}
async function hashPass(pass, saltHex) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: fromHex(saltHex), iterations: 100000 }, key, 256);
  return hex(bits);
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
export const NAME_RE = /^[A-Za-z0-9_-]{3,16}$/;
export const accountId = (lower) => "acct_" + lower;
const isAdmin = (u) => u.lower === OWNER_ADMIN || !!u.admin;
const ownedSet = (u) => new Set(u.owned || []);
export function ownsItem(owned, key) {
  return (PRICES[key] || 0) === 0 || owned.has(key);
}
function pub(u) {
  return {
    id: accountId(u.lower), name: u.name, coins: u.coins, owned: u.owned || [],
    lo: u.lo || null, skin: u.skin || null, camo: u.camo || null, admin: isAdmin(u),
  };
}

export class Accounts {
  constructor(state) {
    this.st = state.storage;
    this.fails = new Map(); // lower -> {n, t}
  }
  getUser(lower) { return this.st.get("u:" + lower); }
  putUser(u) { return this.st.put("u:" + u.lower, u); }

  async newSession(u) {
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    await this.st.put("s:" + token, { lower: u.lower, exp: Date.now() + SESSION_DAYS * 864e5 });
    return token;
  }
  async userFromToken(token) {
    if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) return null;
    const s = await this.st.get("s:" + token);
    if (!s || s.exp < Date.now()) return null;
    const u = await this.getUser(s.lower);
    return u || null;
  }

  async fetch(request) {
    const path = new URL(request.url).pathname;
    let b = {};
    try { b = await request.json(); } catch {}

    if (path === "/register") {
      const name = String(b.name || "").trim();
      const pass = String(b.pass || "");
      if (!NAME_RE.test(name)) return err("Name: 3–16 Zeichen, nur Buchstaben, Zahlen, _ und -");
      if (pass.length < 4 || pass.length > 100) return err("Passwort: mindestens 4 Zeichen");
      const lower = name.toLowerCase();
      if (await this.getUser(lower)) return err("Diesen Namen gibt es schon – bitte anmelden oder anderen Namen wählen");
      const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
      // Münzen & Käufe von diesem Gerät übernehmen (begrenzt)
      const owned = (Array.isArray(b.owned) ? b.owned : []).filter((k) => typeof k === "string" && k in PRICES).slice(0, 50);
      const coins = Math.max(0, Math.min(2000, Math.floor(Number(b.coins) || 0)));
      const u = { name, lower, salt, hash: await hashPass(pass, salt), coins, owned: [...new Set(owned)], created: Date.now(), banned: false };
      await this.putUser(u);
      return json({ token: await this.newSession(u), acc: pub(u) });
    }

    if (path === "/login") {
      const lower = String(b.name || "").trim().toLowerCase();
      const pass = String(b.pass || "");
      const f = this.fails.get(lower);
      if (f && f.n >= 8 && Date.now() - f.t < 10 * 60e3) return err("Zu viele Fehlversuche – warte 10 Minuten", 429);
      const u = NAME_RE.test(lower) ? await this.getUser(lower) : null;
      if (!u || !safeEqual(await hashPass(pass, u.salt), u.hash)) {
        const g = f && Date.now() - f.t < 10 * 60e3 ? f : { n: 0, t: Date.now() };
        g.n++;
        this.fails.set(lower, g);
        return err("Name oder Passwort falsch", 401);
      }
      this.fails.delete(lower);
      if (u.banned) return err("🚫 Dieser Account ist gesperrt", 403);
      u.last = Date.now();
      await this.putUser(u);
      return json({ token: await this.newSession(u), acc: pub(u) });
    }

    // interner Aufruf vom Spielserver: Belohnungen gutschreiben
    if (path === "/award") {
      const out = {};
      for (const a of b.awards || []) {
        const u = await this.getUser(String(a.lower));
        if (!u) continue;
        u.coins = Math.min(MAX_COINS, u.coins + Math.max(0, Math.floor(a.coins) || 0));
        await this.putUser(u);
        out[accountId(u.lower)] = u.coins;
      }
      return json(out);
    }

    // interner Aufruf: alle Accounts für die Rangliste
    if (path === "/list") {
      const all = await this.st.list({ prefix: "u:" });
      return json({ users: [...all.values()].filter((x) => !x.banned).map((x) => ({ id: accountId(x.lower), name: x.name })) });
    }

    // ab hier: angemeldet
    const u = await this.userFromToken(b.token);
    if (!u) return err("Bitte neu anmelden", 401);
    if (u.banned) return err("🚫 Dieser Account ist gesperrt", 403);

    switch (path) {
      case "/me":
      case "/auth":
        return json({ acc: pub(u), lower: u.lower });
      case "/logout":
        await this.st.delete("s:" + b.token);
        return json({ ok: true });
      case "/prefs": {
        const owned = ownedSet(u);
        const lo = cleanLoadout(b.lo, false);
        u.lo = lo.map((w) => (ownsItem(owned, w) ? w : null)).every(Boolean) ? lo : u.lo;
        const skin = cleanSkin(b.skin, false), camo = cleanCamo(b.camo, false);
        if (ownsItem(owned, "skin:" + skin)) u.skin = skin;
        if (ownsItem(owned, "camo:" + camo)) u.camo = camo;
        await this.putUser(u);
        return json({ acc: pub(u) });
      }
      case "/buy": {
        const key = String(b.item || "");
        if (!(key in PRICES)) return err("Gibt es nicht");
        const owned = ownedSet(u);
        if (ownsItem(owned, key)) return json({ acc: pub(u) });
        if (u.coins < PRICES[key]) return err("Zu wenig Münzen");
        u.coins -= PRICES[key];
        owned.add(key);
        u.owned = [...owned];
        await this.putUser(u);
        return json({ acc: pub(u) });
      }
      case "/reward": {
        // Bot-Spiel (läuft im Browser): Belohnung mit Obergrenzen
        const now = Date.now();
        const dur = Math.max(0, Math.min(1800, Number(b.dur) || 0));
        if (dur < 10 || (u.lastReward && now - u.lastReward < dur * 800)) return json({ acc: pub(u), coins: 0 });
        const R = 1; // Bot-Sätze
        const kills = Math.max(0, Math.min(25, Math.floor(dur / 2), Math.floor(Number(b.kills) || 0)));
        const rounds = Math.max(0, Math.min(2, Math.floor(Number(b.rounds) || 0)));
        const coins = kills * REWARDS.kill[R] + rounds * REWARDS.round[R] + (b.won && rounds >= 2 ? REWARDS.match[R] : 0);
        u.coins = Math.min(MAX_COINS, u.coins + coins);
        u.lastReward = now;
        await this.putUser(u);
        return json({ acc: pub(u), coins });
      }
    }

    // ---------- Admin ----------
    if (path.startsWith("/admin/")) {
      if (!isAdmin(u)) return err("Nur für Admins", 403);
      if (path === "/admin/users") {
        const q = String(b.q || "").toLowerCase().trim();
        const all = await this.st.list({ prefix: "u:" });
        const list = [...all.values()]
          .filter((x) => !q || x.lower.includes(q))
          .sort((a, c) => (c.last || c.created || 0) - (a.last || a.created || 0))
          .slice(0, 100)
          .map((x) => ({ name: x.name, coins: x.coins, banned: !!x.banned, admin: isAdmin(x), created: x.created, last: x.last || null }));
        return json({ users: list, total: all.size });
      }
      const t = await this.getUser(String(b.target || "").toLowerCase());
      if (!t) return err("Spieler nicht gefunden", 404);
      if (path === "/admin/coins") {
        const amount = Math.floor(Number(b.amount) || 0);
        if (!amount || Math.abs(amount) > 1_000_000) return err("Ungültiger Betrag");
        t.coins = Math.max(0, Math.min(MAX_COINS, t.coins + amount));
        await this.putUser(t);
        return json({ ok: true, user: { name: t.name, coins: t.coins, banned: !!t.banned, admin: isAdmin(t) }, me: pub(t.lower === u.lower ? t : u) });
      }
      if (path === "/admin/ban") {
        if (t.lower === OWNER_ADMIN || t.lower === u.lower) return err("Diesen Account kann man nicht sperren");
        if (isAdmin(t) && u.lower !== OWNER_ADMIN) return err("Admins kann nur crim sperren");
        t.banned = !!b.ban;
        await this.putUser(t);
        return json({ ok: true, user: { name: t.name, coins: t.coins, banned: t.banned, admin: isAdmin(t) } });
      }
    }
    return err("Nicht gefunden", 404);
  }
}
