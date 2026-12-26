# Sjaak Attaack

Een klein kerst-boksspel voor op de telefoon. Veeg opzij om te ontwijken, tik om te slaan.

Geen build-stap: open `index.html` via een webserver, bijvoorbeeld `python3 -m http.server`.

- `sprites/sjaak-hoofd.png`: Sjaaks hoofd in 3x3 vakken met transparante achtergrond, in de volgorde van `POSE` in `art.js`. 
- `sprites/kerstmuts.png`: zijn muts, met de slip en pompon als los deel dat slingert.
- `sprites/sjaak-lijf.png`: romp, armen en handschoenen. `body.js` zet ze met gewrichten aan elkaar, de houdingen staan in `RIG`.
- Highscores staan op de telefoon zelf (localStorage), één lijst voor iedereen die erop speelt.

Verhoog `?v=` in `index.html` na een wijziging, zodat telefoons de nieuwe versie laden.
