// Alle pixel-art. Sjaak bestaat uit losse lagen: lijf, hoofd, accessoire en handschoenen.
// De hoofden komen uit sprites/sjaak-hoofd.png (3x3 vakken, transparant, kin onderaan het vak);
// ontbreekt dat bestand, dan tekenen we hieronder tijdelijke hoofden in dezelfde indeling.
const POSE = { idle: 0, jabTell: 1, bigTell: 2, punch: 3, scoff: 4, what: 5, hit: 6, down: 7, win: 8 };
const CELL = 160;   // vak van het lijf: midden x = 80, voeten y = 146
const HEAD = 64;    // hoogte van een hoofd-vak in spelpixels
// Per houding: kin (x, y), draaiing van het hoofd en de handschoenen (x, y, straal)
const RIG = [
  { h: [80, 78, 0], L: [51, 86, 11], R: [109, 86, 11] },
  { h: [78, 77, -.05], L: [52, 90, 11], R: [122, 48, 10], finger: 1 },
  { h: [74, 80, -.08], L: [48, 90, 11], R: [138, 66, 15] },
  { h: [84, 80, .06], L: [44, 92, 11], R: [70, 100, 24] },
  { h: [80, 76, .05], L: [18, 80, 11], R: [142, 80, 11] },
  { h: [78, 79, -.12], L: [44, 108, 11], R: [119, 56, 11] },
  { h: [90, 77, .22], L: [32, 104, 11], R: [126, 98, 11] },
  { h: [80, 100, .1], L: [38, 134, 11], R: [122, 134, 11], sit: 1 },
  { h: [80, 78, 0], L: [34, 34, 11], R: [126, 34, 11] }
];

const Art = (() => {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  function pen(w, h) {
    const c = mk(w, h), x = c.getContext('2d');
    const p = {
      c, x,
      r(col, a, b, w, h) { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); },
      e(col, cx, cy, rx, ry = rx) {
        x.fillStyle = col;
        for (let y = Math.ceil(-ry); y <= ry; y++) {
          const s = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
          if (s) x.fillRect(Math.round(cx) - s, Math.round(cy) + y, s * 2, 1);
        }
      },
      l(col, ax, ay, bx, by, r) {
        const n = Math.ceil(Math.hypot(bx - ax, by - ay));
        for (let i = 0; i <= n; i++) p.e(col, ax + (bx - ax) * i / n, ay + (by - ay) * i / n, r);
      },
      outline(col) {
        const o = mk(w, h), ox = o.getContext('2d');
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ox.drawImage(c, dx, dy);
        ox.globalCompositeOperation = 'source-in';
        ox.fillStyle = col; ox.fillRect(0, 0, w, h);
        ox.globalCompositeOperation = 'source-over';
        ox.drawImage(c, 0, 0);
        return o;
      }
    };
    return p;
  }

  const SK = '#e9a878', SD = '#c47a50', HL = '#f8c9a0', GR = '#b9bcc8', RD = '#d42a35', RL = '#ff6a62', DK = '#1c1430';

  function head(p, x, y, face) {
    p.e(SD, x - 15, y + 1, 4, 5); p.e(SD, x + 15, y + 1, 4, 5);
    p.e(GR, x, y - 2, 15, 15);
    p.e(SK, x, y + 2, 14, 15);
    p.e(HL, x - 4, y - 8, 7, 4);
    p.r(GR, x - 15, y - 6, 4, 9); p.r(GR, x + 11, y - 6, 4, 9);
    const ey = y, brow = '#83869a';
    if (face === 'ko') {
      for (const s of [-6, 6]) for (let i = -2; i <= 2; i++) { p.r(DK, x + s + i, ey + i, 1, 1); p.r(DK, x + s + i, ey - i, 1, 1); }
    } else if (face === 'hit' || face === 'happy') {
      p.r(DK, x - 9, ey, 6, 2); p.r(DK, x + 3, ey, 6, 2);
    } else {
      p.r('#fff', x - 9, ey - 2, 6, 5); p.r('#fff', x + 3, ey - 2, 6, 5);
      p.r(DK, x - 6, ey - 1, 2, 3); p.r(DK, x + 4, ey - 1, 2, 3);
    }
    if (face === 'angry') { for (let i = 0; i < 7; i++) { p.r(brow, x - 10 + i, ey - 6 + i / 2, 1, 3); p.r(brow, x + 9 - i, ey - 6 + i / 2, 1, 3); } }
    else { const up = face === 'what' ? 4 : 0; p.r(brow, x - 10, ey - 5 - up, 7, 2); p.r(brow, x + 3, ey - 5, 7, 2); }
    p.e(SD, x, y + 5, 4, 3); p.e(HL, x - 1, y + 4, 2, 1);
    if (face === 'shout' || face === 'angry') { p.e('#5a1020', x, y + 12, 6, 3); p.r('#fff', x - 4, y + 9, 8, 2); }
    else if (face === 'happy') { p.e('#5a1020', x, y + 11, 7, 4); p.r('#fff', x - 6, y + 9, 12, 2); }
    else if (face === 'hit') { p.e('#5a1020', x + 4, y + 12, 5, 3); }
    else if (face === 'what') p.e('#5a1020', x, y + 12, 2, 2);
    else p.r('#7a3428', x - 5, y + 11, 10, 2);
  }

  function fallbackHeads() {
    const sheet = mk(HEAD * 3, HEAD * 3), sx = sheet.getContext('2d');
    ['idle', 'shout', 'angry', 'angry', 'shout', 'what', 'hit', 'ko', 'happy'].forEach((f, i) => {
      const p = pen(40, 40); head(p, 20, 20, f);
      sx.imageSmoothingEnabled = false;
      sx.drawImage(p.outline(DK), 1, 1, 38, 38, i % 3 * HEAD, Math.floor(i / 3) * HEAD + 2, HEAD, HEAD);
    });
    return sheet;
  }
  // Lijf met nek en armen, zonder hoofd en handschoenen
  function body(o) {
    const p = pen(CELL, CELL), dy = o.sit ? 22 : 0, W = '#f3f1ea', WS = '#cfccd6';
    if (o.sit) {
      p.l(SK, 66, 136, 40, 140, 8); p.l(SK, 94, 136, 120, 140, 8);
      p.e('#2b2b3d', 32, 138, 8, 9); p.e('#2b2b3d', 128, 138, 8, 9);
    } else {
      p.l(SD, 69, 118, 63, 134, 7); p.l(SD, 91, 118, 97, 134, 7);
      p.l(SK, 68, 118, 62, 134, 6); p.l(SK, 90, 118, 96, 134, 6);
      p.r('#fff', 55, 129, 15, 4); p.r('#fff', 90, 129, 15, 4);
      p.r('#2b2b3d', 53, 132, 18, 14); p.r('#2b2b3d', 89, 132, 18, 14);
      p.r('#4b4b66', 55, 134, 3, 8); p.r('#4b4b66', 91, 134, 3, 8);
    }
    p.l(SD, 80, 78 + dy, o.h[0], o.h[1] - 6, 10);
    p.e(SK, 80, 86 + dy, 29, 9);
    p.e(WS, 80, 100 + dy, 25, 16); p.e(W, 78, 98 + dy, 23, 16);
    p.r(W, 62, 80 + dy, 7, 14); p.r(W, 91, 80 + dy, 7, 14);
    p.e(SK, 80, 82 + dy, 11, 7);
    p.r(RD, 55, 108 + dy, 50, o.sit ? 12 : 13); p.r('#a11c28', 98, 108 + dy, 7, o.sit ? 12 : 13);
    if (!o.sit) { p.r(RD, 55, 120, 23, 6); p.r(RD, 82, 120, 23, 6); }
    p.r('#fff', 55, 106 + dy, 50, 4);
    for (const [sx, g, d] of [[54, o.L, -1], [106, o.R, 1]]) {
      const sy = 87 + dy, mx = (sx + g[0]) / 2 + d * 6, my = (sy + g[1]) / 2 + 6;
      p.l(SD, sx, sy + 2, mx, my + 2, 7); p.l(SD, mx, my + 2, g[0], g[1] + 2, 6);
      p.l(SK, sx, sy, mx, my, 6); p.l(SK, mx, my, g[0], g[1], 5);
    }
    return p.outline(DK);
  }
  function gloves(o) {
    const p = pen(CELL, CELL);
    if (o.finger) { p.r(SK, o.R[0] - 3, o.R[1] - 21, 6, 14); p.r(HL, o.R[0] - 2, o.R[1] - 20, 2, 9); }
    for (const [x, y, r] of [o.L, o.R]) {
      p.e('#a11c28', x, y, r); p.e(RD, x - 1, y - 1, r - 1); p.e(RL, x - r * .3, y - r * .4, r * .35);
    }
    return p.outline(DK);
  }

  // De speler van achteren, met kerstmuts. arms: 0 = dekking, 1 = linkse stoot, 2 = rechtse stoot
  function player(arms) {
    const p = pen(96, 190), G = '#2fa85a', GL = '#7fe09a', oy = 40;
    const up = (s, gx, gy, hit) => { p.l(SK, s, 78 + oy, gx, gy + oy, 6); p.e(G, gx, gy + oy, hit ? 9 : 10); p.e(GL, gx - 3, gy - 4 + oy, 3); };
    if (arms !== 1) up(24, 17, 48);
    if (arms !== 2) up(72, 79, 48);
    if (arms === 1) up(28, 36, -26, 1);
    if (arms === 2) up(68, 60, -26, 1);
    for (const lx of [38, 58]) { p.l(SK, lx, 150, lx + (lx < 48 ? -4 : 4), 172, 6); p.r('#7a3a1e', lx + (lx < 48 ? -11 : -3), 172, 14, 15); }
    p.e('#2456a8', 48, 90 + oy, 26, 18); p.r('#2456a8', 24, 88 + oy, 48, 34);
    p.r('#fff', 32, 74 + oy, 4, 40); p.r('#fff', 60, 74 + oy, 4, 40);
    p.r(G, 24, 142, 48, 20); p.r('#fff', 24, 140, 48, 4); p.r('#1f7a45', 47, 154, 2, 8);
    p.e(SD, 48, 64 + oy, 8, 7);
    p.e('#6b4226', 48, 50 + oy, 15, 15); p.e(SK, 32, 52 + oy, 3, 4); p.e(SK, 64, 52 + oy, 3, 4);
    p.e(RD, 48, 38 + oy, 15, 13); p.l(RD, 50, 27 + oy, 64, 34 + oy, 5); p.e(RL, 42, 31 + oy, 4, 3);
    p.r('#fff', 31, 38 + oy, 34, 7); p.r('#d5dbe8', 31, 43 + oy, 34, 2);
    p.e('#fff', 67, 38 + oy, 5);
    return p.outline(DK);
  }

  function background(W, H, feet) {
    const p = pen(W, H), rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(77);
    const hor = feet - 34;
    p.r('#14102b', 0, 0, W, H);
    for (let i = 0; i < 6; i++) p.r(['#18133a', '#1d1745', '#231b50', '#2a205a', '#332565', '#3c2a6e'][i], 0, hor * i / 6, W, hor / 6 + 1);
    // publiek, sommigen met kerstmuts
    const cols = ['#4b3a86', '#3f3076', '#564297', '#35296a'];
    for (let row = 0; row < 5; row++) for (let x = -4 + row % 2 * 8; x < W + 8; x += 16) {
      const y = hor - 92 + row * 17 + rnd() * 5, c = cols[Math.floor(rnd() * 4)];
      p.e(c, x, y + 14, 8, 9); p.e(c, x, y, 5, 6);
      if (rnd() < .4) { p.e('#a32638', x, y - 4, 5, 4); p.r('#cfc9ea', x - 5, y - 3, 10, 2); p.e('#cfc9ea', x + 5, y - 7, 2); }
    }
    // kerstboom
    for (const tx of [16, W - 16]) {
      const by = hor - 6;
      p.r('#5a3420', tx - 2, by - 6, 5, 8);
      for (let t = 0; t < 3; t++) for (let i = 0; i < 20; i++) p.r(i % 5 === 4 ? '#14663c' : '#1d8a4f', tx - (4 + i * .6 + t * 1.5), by - 58 + t * 15 + i, (4 + i * .6 + t * 1.5) * 2, 1);
      p.e('#ffd23f', tx, by - 60, 3); 
      for (let i = 0; i < 9; i++) p.e(['#ff5a5a', '#ffd23f', '#6ad1ff'][i % 3], tx - 8 + rnd() * 16, by - 42 + i * 4.4, 1);
    }
    // ring
    p.r('#2b6fc2', 0, hor, W, H - hor);
    for (let y = hor; y < H; y += 2) if (rnd() < .4) p.r('#2e76cc', rnd() * W, y, 20 + rnd() * 30, 1);
    p.r('#1d4f91', 0, hor, W, 3);
    p.e('#2562ad', W / 2, feet + 26, 74, 24); p.e('#2b6fc2', W / 2, feet + 26, 70, 21);
    for (const [i, c] of [[0, '#e33b44'], [1, '#f4f4f4'], [2, '#3f7fe0']]) { const y = hor - 50 + i * 16; p.r(c, 0, y, W, 3); p.r('rgba(0,0,0,.35)', 0, y + 3, W, 1); }
    for (const x of [0, W - 7]) { p.r('#c9252f', x, hor - 58, 7, 60); p.r('#ff6a62', x + 1, hor - 58, 2, 60); p.r('#fff', x, hor - 60, 7, 4); }
    return p.c;
  }

  // accessory: optionele laag op het hoofd, een functie (ctx) => {} met (0,0) op de kin
  const art = { heads: fallbackHeads(), body: RIG.map(body), gloves: RIG.map(gloves), accessory: null,
    player: [player(0), player(1), player(2)], background, custom: false };
  const img = new Image();
  img.onload = () => { art.heads = img; art.custom = true; };
  img.src = 'sprites/sjaak-hoofd.png?v=1';
  return art;
})();
