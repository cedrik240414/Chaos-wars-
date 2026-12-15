# Chaos Wars

3D-Ego-Shooter im Browser: Team gegen Team im **Duell-Modus**. Jede Runde hat jeder ein Leben –
das Team, das zuerst **2 Runden** gewinnt (Best of 3), gewinnt das Match. Die Teams spawnen immer gegenüber.

Live: https://chaos-wars.cedrikve.workers.dev

## Features
- Accounts mit Name + Passwort: Münzen, gekaufte Waffen/Skins und Ausrüstung liegen auf dem Server (auf jedem Gerät anmelden)
- Admin (Account `crim`): Münzen an Spieler oder sich selbst geben, Spieler bannen/entsperren
- Automatische Updates: Nach einem Deploy lädt sich das Spiel von selbst neu (mitten im Spiel erst nach dem Match)
- Ego-Perspektive in 3D (three.js), Maus/Tastatur und Touch-Steuerung (Handy/Tablet)
- 17 Karten: **Kleinstadt**, **Hochhaus**, **Duell-Arena** und **Kreuzfeuer** (kompakte Arenen für Duelle), **Hafen**, **Bahnhof**, **Tiefgarage**, **Baustelle**, **Bauernhof**, **Bergdorf** (Winter), **Wüstenstadt**, **Einkaufszentrum**, **Burgruine**, **Forschungslabor**, Lagerhalle, Insel, Arena
- Zwei Spielmodi: **Duell** (Best of 3, ohne Respawn) und **Fahne erobern** (Capture the Flag mit Respawn – 3 Eroberungen gewinnen, 8 Minuten); Modus beim Bot-Spiel und in der Lobby wählbar
- **Autorennen**: 4 Strecken (Stadtkurs, Waldring, Wüstenpiste, Schneekurs), 4 Automodelle (Sportwagen, Muscle-Car, Rallye, Formel-Renner) in 10 Farben, Nitro, Bot-Fahrer, online in der Lobby gegen Freunde; Münzen je nach Platz
- Springen (Leertaste / ⤒) mit Sprung- und Laufanimationen; über niedrige Mauern, Autos, Zäune und Tische springen
- Münzen für Kills, gewonnene Runden und Matches – im Shop 270 Waffen (80 Haupt-, 65 Zweit-, 65 Nahkampfwaffen, 60 Extras), 62 Skins (davon 12 mit eigenem 3D-Modell) und 50 Tarnungen
- Lobby als 3D-Bühne: alle Spieler stehen mit Skin und Waffe nebeneinander
- Inventar mit 4 Plätzen, im Hauptmenü wählbar:
  Hauptwaffe (Sturmgewehr, MP, Schrotflinte, Präzisionsgewehr, Scharfschützengewehr, Maschinengewehr, Bullpup-Gewehr, Karabiner,
  Kampfgewehr, Automatik-Schrotflinte, Anti-Material-Gewehr, PDW), Zweitwaffe (Pistole, Revolver, Automatikpistole, Großkaliber-Pistole,
  Abgesägte Schrotflinte), Nahkampf (Messer, Axt, Schwert, Vorschlaghammer, Schlagstock), Extra (Granate, Aufschlaggranate, Medikit, Verband)
- Realistisches Waffenverhalten: Rückstoß, Streuung beim Laufen, Schadensabfall, Zielen über Visier/Zielfernrohr
- Skins (Woodland, Wüste, Urban, Arktis, Spezialeinheit, Multicam …) und Waffen-Tarnungen
- Skins mit eigenem Modell: Ghillie-Scharfschütze, Schwere Panzerung, Kampfpilot, Einsatzkommando, Polarforscher, Wüstennomade, Sanitäter, Schattenkrieger, Revolverheld, Raumfahrer, Kampftaucher, Offizier
- Online-Lobbys mit Code/Einladungslink; der Host stellt Teams ein (oder zufällig), wählt die Karte, fügt Bots hinzu
- 1-gegen-1-Schnellsuche
- Rangliste (Elo) für Online-Spiele ohne Bots
- Gegen Bots spielen (1v1 bis 5v5, auch offline)

## Steuerung
PC: ins Bild klicken, WASD laufen, Maus umschauen, Linksklick schießen, Rechtsklick zielen, R nachladen,
Leertaste springen, 1–4/Mausrad Inventar, G Granate/Medikit, Tab Punktestand.
Handy: irgendwo links tippen und ziehen zum Laufen (Joystick erscheint dort), rechte Seite wischen zum Umschauen, 🔥 schießen, 🎯 zielen, ⤒ springen, R nachladen,
Inventar unten antippen.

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
