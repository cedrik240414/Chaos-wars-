// Münzen & Shop – Preise/Belohnungen (auch vom Server benutzt) und der angemeldete Account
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
