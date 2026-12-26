// Sjaaks lijf: losse onderdelen uit sprites/sjaak-lijf.png, per houding met gewrichten aan elkaar gezet.
// Alles rekent in het vak van RIG (art.js): midden x = 80, vloer y = 152, kin rond y = 77.
const Body = (() => {
  const sheet = new Image();
  sheet.src = 'sprites/sjaak-lijf.png?v=4';
  // hand = welke hand van Sjaak het plaatje is (R = zijn rechter). Sjaak kijkt ons aan, dus zijn rechterhand
  // zit LINKS in beeld (arm 'L'). Draaien verandert de hand nooit, alleen spiegelen; zie mirrored().
  // x, w, h = plek in de sheet; a en b = bovenste en onderste gewricht; s = schaal
  const PART = {
    romp: { x: 0, w: 76, h: 109, a: [38, 7], b: [38, 109], s: 0.6 },
    bovenarm: { x: 78, w: 20, h: 37, a: [11, 9], b: [7, 34], s: 0.62 },
    onderIn: { x: 100, w: 22, h: 52, a: [11, 6], b: [11, 48], s: 0.56 },
    onderUit: { x: 124, w: 22, h: 52, a: [11, 6], b: [11, 48], s: 0.56 },
    gloveIn: { x: 148, w: 40, h: 53, a: [19, 48], b: [19, 16], s: 0.74, hand: 'R' },
    gloveUit: { x: 190, w: 40, h: 53, a: [19, 48], b: [19, 16], s: 0.74, hand: 'L' },
    vuist: { x: 232, w: 109, h: 92, a: [54, 46], b: [54, 47], s: 1, hand: 'R' },
    gloveDuim: { x: 343, w: 35, h: 53, a: [18, 48], b: [18, 16], s: 0.74, hand: 'R' },
    stoot: { x: 380, w: 102, h: 95, a: [42, 55], b: [82, 20], s: 1, hand: 'R' },
    glovePink: { x: 484, w: 35, h: 53, a: [18, 48], b: [18, 16], s: 0.74, hand: 'L' }
  };
  const EDGE = '#4a1028', SHOULDER = { L: [61.5, 86.5], R: [98.5, 86.5] };

  // Kuit met schoen, zelf getekend tot er een echt been is
  const leg = document.createElement('canvas'); leg.width = 40; leg.height = 44;
  {
    const c = leg.getContext('2d'), r = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    r(EDGE, 10, 0, 20, 24); r('#f98a50', 12, 0, 16, 22); r('#ffa864', 14, 0, 6, 16); r('#d8603c', 25, 0, 3, 22);
    r(EDGE, 9, 12, 22, 14); r('#f3ead2', 11, 14, 18, 10); r('#c9b3a6', 25, 14, 4, 10); r('#d42030', 11, 16, 18, 2);
    r(EDGE, 8, 24, 24, 20); r(EDGE, 4, 32, 32, 12); r(EDGE, 6, 29, 28, 3);
    r('#2c2436', 10, 26, 20, 16); r('#2c2436', 6, 33, 28, 7); r('#5a5070', 10, 28, 4, 9); r('#857a9c', 9, 34, 4, 2);
    r('#f3ead2', 16, 28, 8, 2); r('#f3ead2', 16, 32, 8, 2); r('#c9b3a6', 6, 40, 28, 2);
  }

  // Onderdeel met gewricht a op (x, y), wijzend naar (tx, ty); len = gewenste afstand tussen de gewrichten
  function limb(ctx, p, x, y, tx, ty, mirror, len) {
    const own = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]) * p.s;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(Math.atan2(x - tx, ty - y));
    if (mirror) ctx.scale(-1, 1);
    ctx.scale(p.s, p.s * (len ? len / own : 1));
    ctx.rotate(Math.atan2(p.b[0] - p.a[0], p.b[1] - p.a[1]));
    ctx.drawImage(sheet, p.x, 0, p.w, p.h, -p.a[0], -p.a[1], p.w, p.h);
    ctx.restore();
  }
  const mirrored = (p, arm) => p.hand !== (arm === 'L' ? 'R' : 'L');
  // Pols: het punt op de lijn elleboog-handschoen waar de manchet begint
  function wrist(e, g, size) {
    const d = Math.hypot(g[0] - e[0], g[1] - e[1]) || 1, k = Math.max(0.35, 1 - 21 * size / d);
    return [e[0] + (g[0] - e[0]) * k, e[1] + (g[1] - e[1]) * k];
  }
  function forearm(ctx, a, k) {
    const w = wrist(a.e, a.g, a.z || 1), p = a.view === 'gloveIn' ? PART.onderIn : PART.onderUit;
    limb(ctx, p, ...a.e, ...w, k === 'R', Math.hypot(w[0] - a.e[0], w[1] - a.e[1]) + 4);
  }
  return {
    get ready() { return sheet.naturalWidth > 0; },
    // Alles achter het hoofd
    back(ctx, o, block) {
      const dy = o.sit ? 19 : 0, t = PART.romp;
      for (const m of [-1, 1]) {
        ctx.save();
        if (o.sit) { ctx.translate(80 + m * 15, 141); ctx.rotate(-m * 1.35); } else ctx.translate(80 + m * 10.5, 133);
        ctx.scale(m * 0.52, 0.52);
        ctx.drawImage(leg, -20, 0, 40, o.sit ? 44 : 38);
        ctx.restore();
      }
      ctx.drawImage(sheet, t.x, 0, t.w, t.h, 80 - t.a[0] * t.s, 76 + dy - t.a[1] * t.s, t.w * t.s, t.h * t.s);
      for (const k of ['L', 'R']) {
        const a = block && o.block?.[k] || o[k], [sx, sy] = SHOULDER[k];
        limb(ctx, PART.bovenarm, sx, sy + dy, ...a.e, k === 'R', Math.hypot(a.e[0] - sx, a.e[1] - sy - dy));
        if (!a.front) forearm(ctx, a, k);
      }
    },
    // Alles voor het hoofd
    front(ctx, o, block) {
      for (const k of ['L', 'R']) {
        const a = block && o.block?.[k] || o[k];
        if (a.front) forearm(ctx, a, k);
        if (a.fist) {
          const p = PART[a.view], s = a.fist / p.w;
          ctx.save(); ctx.translate(...a.g); ctx.scale(mirrored(p, k) ? -s : s, s);
          ctx.drawImage(sheet, p.x, 0, p.w, p.h, -p.a[0], -p.a[1], p.w, p.h);
          ctx.restore();
          continue;
        }
        const z = a.z || 1, part = PART[a.view], w = wrist(a.e, a.g, z);
        limb(ctx, { ...part, s: part.s * z }, ...w, ...a.g, mirrored(part, k));
      }
    }
  };
})();
