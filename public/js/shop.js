// Münzen & Shop – Preise/Belohnungen (auch vom Server benutzt) und der angemeldete Account
export const PRICES = {
  ar: 0, pistol: 0, knife: 0, grenade: 0,
  smg: 250, shotgun: 300, dmr: 450, sniper: 500, lmg: 600,
  revolver: 200, axe: 150, medkit: 150,
  bullpup: 350, carbine: 300, battle: 550, autoshotgun: 650, antimat: 900, pdw: 400,
  mpistol: 300, magnum: 400, sawedoff: 350, sword: 300, hammer: 350, baton: 100, impact: 200, bandage: 100,
  // Skins
  "skin:wald": 0, "skin:wueste": 150, "skin:urban": 200, "skin:schnee": 250, "skin:multicam": 400, "skin:spezial": 600,
  // Waffen-Tarnungen
  "camo:standard": 0, "camo:wueste": 100, "camo:wald": 100, "camo:urban": 150, "camo:damast": 800,
};
// Preise für Varianten, Skins und Tarnungen (gestaffelt nach Stufe)
import { WEAPONS } from "./sim.js";
import { SKINS, CAMOS } from "./skins.js";
const round50 = (n) => Math.round(n / 50) * 50;
for (const id in WEAPONS) {
  const w = WEAPONS[id];
  if (id in PRICES || !w.tier) continue;
  const basePrice = Math.max(PRICES[w.base] || 0, w.melee || w.util ? 100 : 200);
  PRICES[id] = round50(basePrice + w.tier * (w.slot === 0 ? 120 : 70));
}
for (const id in SKINS) if (!(("skin:" + id) in PRICES)) PRICES["skin:" + id] = round50(150 + SKINS[id].tier * 35);
for (const id in CAMOS) if (!(("camo:" + id) in PRICES)) PRICES["camo:" + id] = round50(100 + CAMOS[id].tier * 40);
// Belohnungen [online, gegen Bots]
export const REWARDS = { kill: [25, 10], round: [20, 8], match: [75, 25] };

// Der Account liegt auf dem Server; hier nur die zuletzt geladene Kopie
export const account = { acc: null, bonus: 0 };
export function setAccount(acc) {
  account.acc = acc;
  account.bonus = 0;
}
export function getCoins() {
  return (account.acc ? account.acc.coins : 0) + account.bonus;
}
// Anzeige im Spiel sofort erhöhen – der Server schreibt die Münzen selbst gut
export function addCoinsPreview(n) {
  account.bonus += n;
}
export function isOwned(key) {
  return (PRICES[key] || 0) === 0 || !!(account.acc && account.acc.owned.includes(key));
}
