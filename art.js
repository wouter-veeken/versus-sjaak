// Alle pixel-art. Sjaak bestaat uit losse lagen: lijf, hoofd, accessoire en handschoenen.
// De hoofden komen uit sprites/sjaak-hoofd.png (3x3 vakken in de volgorde van POSE).
const POSE = { idle: 0, jabTell: 1, bigTell: 2, punch: 3, scoff: 4, what: 5, hit: 6, down: 7, win: 8 };
const HEAD = 100;   // hoogte van een hoofd-vak in spelpixels, bewust veel te groot voor zijn lijf
const CHIN = 94;    // hoogte van de kin binnen dat vak
const FLOOR = 152;  // vloer in het vak van het lijf
const BODY = 0.86;  // schaal van lijf en handschoenen
// Per houding: kin h (x, y, draaiing) en per arm (L/R = plek in beeld) de elleboog e, handschoen g en het
// beeld van de handschoen (view, zie PART in body.js; spiegelen voor de juiste hand gaat vanzelf).
// front = onderarm voor het hoofd langs, z = vergroting, fist = breedte van een vuist naar de speler toe,
// half = de arm halverwege de stoot, block = waar de armen heen gaan als hij een stoot blokt.
// De stoot komt altijd van R (rechts in beeld); voor links spiegelt het spel de hele houding.
const RIG = (() => {
  // Dekking: handpalmen naar zijn gezicht, dus wij zien de pinkzijde.
  // Regel: bij een geheven arm met de elleboog naar buiten steekt de duim nooit naar buiten (dus geen gloveUit)
  const guardL = { e: [50, 107], g: [58, 74], front: 1, view: 'glovePink' }, guardR = { e: [110, 107], g: [102, 74], front: 1, view: 'glovePink' };
  const upL = { e: [51, 98], g: [65, 46], front: 1, z: 1.15, view: 'glovePink' }, upR = { e: [109, 98], g: [95, 46], front: 1, z: 1.15, view: 'glovePink' };
  return [
    { h: [80, 78, 0], L: guardL, R: guardR, block: { L: upL, R: upR } },
    { h: [75, 77, -.05], L: guardL, R: { e: [124, 90], g: [137, 42], z: 1.1, view: 'glovePink' }, block: { L: upL } },
    { h: [68, 80, -.08], L: guardL, R: { e: [120, 98], g: [143, 60], z: 1.5, view: 'glovePink' }, block: { L: upL } },
    { h: [74, 78, -.06], L: { e: [46, 102], g: [36, 78], view: 'glovePink' }, R: { e: [112, 98], g: [106, 102], fist: 62, view: 'vuist' },
      half: { e: [106, 90], g: [123, 104], fist: 50, view: 'stoot' } },
    { h: [80, 76, .05], L: { e: [44, 97], g: [15, 78], view: 'gloveIn' }, R: { e: [116, 97], g: [145, 78], view: 'gloveIn' } },
    { h: [75, 79, -.12], L: { e: [48, 103], g: [38, 132], view: 'gloveUit' }, R: { e: [121, 100], g: [131, 54], view: 'glovePink' } },
    { h: [88, 77, .2], L: { e: [44, 98], g: [22, 112], view: 'gloveDuim' }, R: { e: [115, 100], g: [139, 112], view: 'gloveDuim' } },
    { h: [80, 97, .1], L: { e: [44, 118], g: [31, 138], view: 'gloveUit' }, R: { e: [116, 118], g: [129, 138], view: 'gloveUit' }, sit: 1 },
    { h: [80, 78, 0], L: { e: [41, 78], g: [22, 30], view: 'gloveIn' }, R: { e: [119, 78], g: [138, 30], view: 'gloveIn' } }
  ];
})();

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

  // De speler van achteren, met groene muts. arms: 0 = dekking, 1 = linkse stoot, 2 = rechtse stoot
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
    p.e('#1f8f4d', 48, 38 + oy, 15, 13); p.l('#1f8f4d', 50, 27 + oy, 64, 34 + oy, 5); p.e('#5fd08a', 42, 31 + oy, 4, 3);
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

  const heads = new Image(), hat = new Image();
  heads.src = 'sprites/sjaak-hoofd.png?v=3';
  hat.src = 'sprites/kerstmuts.png?v=1';
  // Kerstmuts op het hoofd, met (0,0) op de kin; links in de sheet de muts, rechts de slip met pompon.
  // swing = uitslag van de pompon, lift = hoe hoog de muts loskomt, tilt = hoe scheef hij staat
  function drawHat(ctx, swing, lift, tilt) {
    const u = HEAD / 112, top = -CHIN;
    ctx.save();
    ctx.translate(0, top + 20 * u - lift); ctx.rotate(tilt); ctx.scale(u, u); ctx.translate(-56, -20);
    ctx.save(); ctx.translate(88, -2); ctx.rotate(swing); ctx.drawImage(hat, 102, 0, 36, 52, -8, -8, 36, 52); ctx.restore();
    ctx.drawImage(hat, 0, 0, 100, 56, 10, -20, 100, 56);
    ctx.restore();
  }
  return { heads, drawHat, player: [player(0), player(1), player(2)], background };
})();
