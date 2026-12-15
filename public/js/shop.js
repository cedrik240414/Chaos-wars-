// Münzen & Shop (wird im Browser gespeichert)
export const PRICES = {
  ar: 0, pistol: 0, knife: 0, grenade: 0,
  smg: 250, shotgun: 300, dmr: 450, sniper: 500, lmg: 600,
  revolver: 200, axe: 150, medkit: 150,
  // Skins
  "skin:wald": 0, "skin:wueste": 150, "skin:urban": 200, "skin:schnee": 250, "skin:multicam": 400, "skin:spezial": 600,
  // Waffen-Tarnungen
  "camo:standard": 0, "camo:wueste": 100, "camo:wald": 100, "camo:urban": 150, "camo:damast": 800,
};
// Belohnungen [online, gegen Bots]
export const REWARDS = { kill: [25, 10], round: [20, 8], match: [75, 25] };

export function getCoins() {
  return Number(localStorage.getItem("cw_coins") || 0);
}
export function addCoins(n) {
  const c = Math.max(0, getCoins() + n);
  localStorage.setItem("cw_coins", String(c));
  return c;
}
function owned() {
  try { return new Set(JSON.parse(localStorage.getItem("cw_owned") || "[]")); } catch { return new Set(); }
}
export function isOwned(key) {
  return (PRICES[key] || 0) === 0 || owned().has(key);
}
export function buy(key) {
  if (isOwned(key)) return true;
  const price = PRICES[key] || 0;
  if (getCoins() < price) return false;
  addCoins(-price);
  const o = owned();
  o.add(key);
  localStorage.setItem("cw_owned", JSON.stringify([...o]));
  return true;
}
