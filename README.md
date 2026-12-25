# Faltenwurf

Partyspiel für ein bis acht Leute im Browser, gemacht für das Handy. Alle behandeln gleichzeitig denselben hässlichen Kunden. Jeder Makel, den du sauber entfernst, fliegt einem Mitspieler ins Gesicht.

**Spielen:** https://aiconsultai.github.io/faltenwurf/

![Vorschau](docs/bilder/vorschau.jpg)

## So läuft eine Runde

1. **Behandlung** (60 s): Finger, Wachs, Botox, Absauger, Filler, Hammer, Maske, Zahnbürste. Jedes Werkzeug hat seine eigene Geste. Drei perfekte Griffe hintereinander werfen doppelt. Fliegt etwas auf dich zu: antippen, dann fliegt es weiter. Der Kunde zappelt, niest, der Strom fällt aus, Fliegen kommen, der Stuhl dreht durch.
2. **Kapselflug** (bis 58 s): Durch Darm, Arterie oder Nase fliegen, Keime abschießen, Engstellen ausweichen. Ab „Approbiert“ wechselt unterwegs die Regel.
3. **Große OP** (78 s): Alle operieren gleichzeitig: halbes Gesicht, Schädel oder Brust. In der Bahn schneiden, Rippen kurbeln, zwischen den Herzschlägen zugreifen, Fundstücke herausfädeln, Herz im Takt massieren. Auf dem Zettel steht, was zu tun ist („Durchtrenne den M. corrugator supercilii“). Wer die Struktur kennt, bekommt mehr Punkte als wer auf den Hinweis wartet. Jeder richtige Griff spritzt einem Gegner Blut auf die Linse. Falscher Griff an ein Gefäß: Finger drauf und halten. Danach zunähen. Lässt sich im Wartezimmer abschalten.
4. **Schminktisch** (40 s): Farbe, Perücken, Kram.
5. **Enthüllung und Abstimmung**: schönstes und irrstes Gesicht zählen gleich viel. Danach kommt die Rechnung.

Vier Schwierigkeiten: Praktikum, Approbiert, Chefarzt, Halbgott.

Einen Spiegel antippen legt fest, wer alles abbekommt. Sonst trifft es, wer vorn liegt.

**Tastatur:** Im Flug lenken Pfeile oder Maus, Leertaste oder Klick schießt. 1 bis 8 Werkzeug, Pfeile oder WASD bewegen, Leertaste halten, C springt zum nächsten Makel, Q und E drehen den Kopf, Esc Einstellungen.

Alle Köpfe sind gerechnete Fantasiefiguren. Es gibt keinen Foto-Upload und keine Konten. Die Anatomie ist vereinfacht und kein Lehrbuch.

## Selbst betreiben

```sh
node server/local.mjs        # im WLAN, ohne Pakete; zeigt die Adresse für die Handys
npx wrangler deploy          # Cloudflare: statische Dateien plus ein Durable Object je Raum
```

Auf GitHub Pages läuft die Seite ohne eigenen Server. Die Geräte verbinden sich direkt (WebRTC), der öffentliche Vermittler von PeerJS hilft nur beim Finden. In sehr strengen Firmennetzen kann das scheitern, dann hilft der eigene Server.

## Aufbau

Kein Build-Schritt. `docs/` wird ausgeliefert, wie es ist.

| Datei | Aufgabe |
|---|---|
| `js/form.js`, `ofen.js` | Köpfe als Distanzfeld, daraus das Netz; rechnet im Worker |
| `js/kopf.js`, `shader.js` | Haut, Augen, Haare, Muskeln, Gehirn |
| `js/gesicht.js` | Zustand eines Gesichts, gepackt in unter 150 Zeichen |
| `js/hand.js` | die acht Werkzeuge |
| `js/anatomie.js`, `op.js` | Lage der Strukturen, Aufträge, Ablauf der OP |
| `js/schminke.js`, `dinge.js`, `tuch.js` | Farbe, Perücken und Werkzeuge, fallender Stoff |
| `js/partie.js`, `ki.js` | Ablauf und Computergegner; läuft nur beim Gastgeber |
| `js/netz.js` | WebSocket, WebRTC oder Claude-Raum hinter einer Schnittstelle |
| `js/buehne.js`, `spiel.js`, `landung.js` | Bild, Spieloberfläche, Titelseite |

Jedes Gerät rechnet sein eigenes Gesicht und veröffentlicht nur den neuesten Stand. Der Gastgeber führt Uhr, Punkte und Computergegner.

```sh
npm test                     # Regeln, Anatomie, Netz, Versionskürzel
npm run test:browser         # ein Laptop und zwei Handys spielen eine Partie (braucht Playwright)
npm run version:setzen       # vor jedem Commit an docs/
```

Fremde Teile: [three.js](https://threejs.org) und [PeerJS](https://peerjs.com) (MIT), Schriften Shrikhand und Sofia Sans (OFL).
