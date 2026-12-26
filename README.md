# Versus Sjaak

Een klein kerst-boksspel voor op de telefoon. Veeg opzij om te ontwijken, tik om te slaan.

Geen build-stap: open `index.html` via een webserver, bijvoorbeeld `python3 -m http.server`.

- `sprites/sjaak-hoofd.png`: Sjaaks hoofd in 3x3 vakken met transparante achtergrond. Ontbreekt het bestand, dan tekent `art.js` tijdelijke hoofden. Lijf en handschoenen zijn losse lagen in `art.js`.
- Highscores staan op de telefoon zelf (localStorage), één lijst voor iedereen die erop speelt.

Verhoog `?v=` in `index.html` na een wijziging, zodat telefoons de nieuwe versie laden.
