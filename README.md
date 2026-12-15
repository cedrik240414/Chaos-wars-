# Chaos Wars

3D-Ego-Shooter im Browser: Team gegen Team. In der Mitte der Karte liegt eine Platte –
das Team, das sie zuerst **50 Sekunden** hält, gewinnt. Die Teams spawnen immer gegenüber.

## Features
- Ego-Perspektive in 3D (three.js), Maus/Tastatur und Touch-Steuerung (Handy/Tablet)
- 4 Karten: **Innenhof** (Hauptkarte nach dem Foto), Lagerhalle, Insel, Arena (klein, für 1 gegen 1)
- Inventar mit 4 Plätzen, im Hauptmenü wählbar:
  Hauptwaffe (Sturmgewehr, MP, Schrotflinte, Scharfschützengewehr), Zweitwaffe (Pistole, Revolver),
  Nahkampf (Messer, Axt), Extra (Granate, Medikit)
- Realistisches Waffenverhalten: Rückstoß, Streuung beim Laufen, Schadensabfall, Zielen über Visier/Zielfernrohr
- Skins (Woodland, Wüste, Urban, Arktis, Spezialeinheit, Multicam) und Waffen-Tarnungen
- Online-Lobbys mit Code/Einladungslink; der Host stellt Teams ein (oder zufällig), wählt die Karte, fügt Bots hinzu
- 1-gegen-1-Schnellsuche
- Rangliste (Elo) für Online-Spiele ohne Bots
- Gegen Bots spielen (1v1 bis 5v5, auch offline)

## Steuerung
PC: ins Bild klicken, WASD laufen, Maus umschauen, Linksklick schießen, Rechtsklick zielen, R nachladen,
1–4/Mausrad Inventar, G Granate/Medikit, Tab Punktestand.
Handy: linker Stick laufen, rechte Seite wischen zum Umschauen, 🔥 schießen, 🎯 zielen, R nachladen.

## Lokal starten
```
npm install
npm run dev      # http://localhost:8787
```

## Online stellen (Cloudflare Workers + Durable Objects)
```
npx wrangler login        # oder CLOUDFLARE_API_TOKEN setzen
npm run deploy
```
Der Token braucht die Rechte „Workers Scripts: Edit“ (und für die erste Anmeldung „Account: Read“).
