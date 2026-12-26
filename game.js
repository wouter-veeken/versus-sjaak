const $ = id => document.getElementById(id);
const stage = $('stage'), canvas = $('game'), ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MAXHP = 6;
const RANKS = [[0, 'Rang: SPRUITJE'], [1500, 'Rang: OLIEBOL'], [4000, 'Rang: ROLLADE'], [8000, 'Rang: GOURMETKAMPIOEN'], [14000, 'Rang: BAAS VAN VENRAY']];

let W = 180, H = 360, K = 2, feet = 240, bg = null;
function resize() {
  const vw = innerWidth, vh = innerHeight, w = Math.min(vw, vh * 0.62);
  stage.style.width = w + 'px';
  H = Math.round(W * vh / w);
  K = Math.max(1, Math.ceil(w * Math.min(devicePixelRatio || 1, 3) / W));
  canvas.width = W * K; canvas.height = H * K;
  feet = Math.round(H * 0.785);
  bg = Art.background(W, H, feet);
}
addEventListener('resize', resize); resize();

const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- Spelstatus ----------
const S = { mode: 'title', t: 0, dur: 0 };             // Sjaak
const P = { hp: MAXHP, dodge: 0, dir: 0, dodgeT: 0, punchT: 0, arm: 1, hurt: 0 }; // speler (tijden in ms, aftellend)
const G = { on: false, paused: false, score: 0, round: 1, hp: 1, maxHp: 1, clock: 0, shake: 0, stop: 0, flash: 0, combo: 0, blocks: 0,
  sinceOpen: 0, tut: 0, tutPunch: false, bubble: null, banner: null, fx: [], roundT: 0 };

const speed = () => Math.min(1 + 0.17 * (G.round - 1), 2.5);
function go(mode, dur, extra) { Object.assign(S, { mode, t: 0, dur, hits: 0, done: false, flinch: 0, guard: 0 }, extra); }
function say(text, ms = 1100) { G.bubble = { text, t: ms }; Sound.play('talk'); }
function banner(text, ms, sub) { G.banner = { text, sub, t: ms, full: ms }; }
function pop(text, x, y, col = '#fff') { G.fx.push({ text, x, y, vx: 0, vy: -0.03, t: 750, col }); }
function sparks(x, y, n, cols) { for (let i = 0; i < n; i++) G.fx.push({ x, y, vx: rand(-.12, .12), vy: rand(-.16, .04), g: .0003, t: rand(250, 550), col: pick(cols), s: pick([2, 3, 4]) }); }
function add(n) { G.score = Math.min(999999, G.score + Math.round(n)); }

function newRound() {
  G.maxHp = G.hp = Math.min(12 + 3 * G.round, 33);
  G.sinceOpen = 0; G.blocks = 0; G.roundT = 0;
  go('intro', 1500, { pose: POSE.idle });
  banner('RONDE ' + G.round, 1400, G.round === 1 ? 'Versla Sjaak!' : 'Sjaak wordt sneller');
  Sound.play('bell'); Sound.music(true, 0.9 + G.round * 0.1);
}
function startGame() {
  Sound.unlock();
  // Elke beurt is er misschien een nieuwe speler, dus de uitleg komt telkens terug
  Object.assign(G, { on: true, paused: false, tut: 0, tutPunch: false, score: 0, round: 1, combo: 0, fx: [], bubble: null, stop: 0, shake: 0, flash: 0 });
  Object.assign(P, { hp: MAXHP, dodge: 0, punchT: 0, hurt: 0, dodgeT: 0 });
  show(null); newRound();
}
function idle(ms) { go('idle', ms ?? rand(700, 1300) / speed(), { pose: POSE.idle }); }
function tell() {
  const r = Math.random();
  let kind = r < 0.55 ? 'jab' : 'big';
  if (G.round >= 2 && r > 0.8) kind = 'fake';
  if (G.tut < 2) kind = G.tut ? 'big' : 'jab';
  const sp = speed();
  if (kind === 'jab') { go('tell', Math.max(480, 850 / sp), { kind, pose: POSE.jabTell }); say('Luuster!'); }
  if (kind === 'big') { go('tell', Math.max(560, 1100 / sp), { kind, pose: POSE.bigTell }); say("Pas d'r op!"); }
  // Treuzelstoot: wie te vroeg wegduikt, krijgt hem alsnog
  if (kind === 'fake') { go('tell', rand(1300, 2100) / sp, { kind, pose: POSE.bigTell }); say('Maar maar maar...', 1900 / sp); }
  // De eerste twee stoten komen van twee kanten, daarna willekeurig
  S.flip = G.tut === 1 ? !G.lastFlip : Math.random() < 0.5;
  G.lastFlip = S.flip;
}
// Vuist rechts in beeld: naar links wegduiken, en andersom
const safeDir = () => S.flip ? 1 : -1;
function open(kind, ms) {
  G.sinceOpen = 0;
  go('open', ms / Math.sqrt(speed()), { kind, pose: kind === 'what' ? POSE.what : POSE.scoff, cap: kind === 'what' ? 7 : 5 });
  say(kind === 'what' ? 'Wablief?' : 'Maaar jong!', 1200);
}
function strikeLands() {
  S.done = true;
  const dodging = P.dodgeT > 0;
  if (dodging && P.dir === safeDir()) {
    const perfect = P.age < 230;
    add((perfect ? 200 : 100) * G.round);
    pop(perfect ? 'PERFECT!' : 'ONTWEKEN!', W / 2 + P.dir * 30, feet - 10, perfect ? '#ffd23f' : '#8fe388');
    Sound.play('dodge'); S.evaded = true; G.tut++;
    return;
  }
  P.hp = Math.max(0, P.hp - (S.kind === 'jab' ? 1 : 2));
  P.hurt = 420; G.shake = 320; G.flash = 160; G.stop = 70; G.combo = 0;
  S.evaded = false;
  if (dodging) { P.dodgeT = 0; pop('VERKEERDE KANT!', W / 2, feet - 10, '#ff8a80'); }
  Sound.play('ouch'); navigator.vibrate?.(120);
  sparks(W / 2, feet + 22, 14, ['#ffd23f', '#fff', '#ff6a62']);
  if (P.hp === 0) lose();
}
function lose() {
  go('win', 2600, { pose: POSE.idle }); G.bubble = null;
  Sound.music(false); setTimeout(() => Sound.play('lose'), 250);
}
function knockout() {
  const bonus = 1000 * G.round + Math.max(0, Math.round(30 - G.roundT / 1000)) * 50;
  add(bonus); G.stop = 180; G.shake = 400;
  go('down', 3300, { pose: POSE.down }); G.bubble = null;
  banner('KNOCK-OUT!', 1700, '+' + bonus);
  Sound.play('ko'); navigator.vibrate?.([60, 40, 120]);
  sparks(W / 2, feet - 60, 34, ['#ffd23f', '#ff5a5a', '#6ad1ff', '#8fe388', '#fff']);
}

// ---------- Besturing ----------
function punch() {
  if (!G.on || G.paused || P.hp <= 0 || P.punchT > 90 || P.hurt > 200) return;
  if (P.dodgeT > 0) { if (S.mode !== 'open') return; P.dodgeT = 0; }
  if (S.mode === 'intro' || S.mode === 'down') return;
  P.punchT = 210; P.arm = 3 - P.arm;
  const x = W / 2 + (P.arm === 1 ? -9 : 9), y = feet - 98;
  if (S.mode === 'open') {
    G.tutPunch = true; S.hits++; G.hp--; G.combo++; S.flinch = 150; S.flip = P.arm === 1;
    const pts = (S.kind === 'what' ? 100 : 50) * G.round + Math.min(G.combo, 20) * 5;
    add(pts); pop('+' + pts, x + rand(-26, 26), y - 12, S.kind === 'what' ? '#ffd23f' : '#fff');
    sparks(x, y, 9, ['#fff', '#ffd23f']);
    G.stop = 35; G.shake = Math.max(G.shake, 90);
    Sound.play('hit'); navigator.vibrate?.(20);
    if (G.hp <= 0) knockout();
    else if (S.hits >= S.cap) idle();
  } else if (S.mode === 'idle' || S.mode === 'tell') {
    S.guard = 260; Sound.play('block'); pop('BLOK', x, y + 16, '#b9b2e6'); G.combo = 0;
    if (S.mode === 'idle' && ++G.blocks >= 4) { G.blocks = 0; tell(); }   // wild rammen lokt een stoot uit
  }
}
function dodge(dir) {
  if (!G.on || G.paused || P.hp <= 0 || P.dodgeT > 0 || P.rest > 0 || P.hurt > 250) return;
  P.dir = dir; P.dodgeT = 480; P.age = 0; P.punchT = 0;
  Sound.play('swish');
}
const touches = new Map();
stage.addEventListener('pointerdown', e => {
  if (!G.on || G.paused || e.target.closest('button')) return;
  e.preventDefault(); Sound.unlock();
  touches.set(e.pointerId, { x: e.clientX });
});
addEventListener('pointermove', e => {
  const t = touches.get(e.pointerId);
  if (t && Math.abs(e.clientX - t.x) > 22) { touches.delete(e.pointerId); dodge(Math.sign(e.clientX - t.x)); }
});
addEventListener('pointerup', e => { if (touches.delete(e.pointerId)) punch(); });
addEventListener('pointercancel', e => touches.delete(e.pointerId));
stage.addEventListener('touchmove', e => { if (G.on) e.preventDefault(); }, { passive: false });
stage.addEventListener('contextmenu', e => { if (!e.target.closest('input')) e.preventDefault(); });
addEventListener('keydown', e => {
  if (e.repeat || !G.on) return;
  if (e.key === 'ArrowLeft') dodge(-1);
  else if (e.key === 'ArrowRight') dodge(1);
  else if (e.key === ' ' || e.key === 'ArrowUp') { if (!G.paused) { e.preventDefault(); punch(); } }
});

// ---------- Spelverloop ----------
function update(dt) {
  G.clock += dt;
  if (G.bubble && (G.bubble.t -= dt) <= 0) G.bubble = null;
  if (G.banner && (G.banner.t -= dt) <= 0) G.banner = null;
  for (const f of G.fx) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.g) f.vy += f.g * dt; }
  G.fx = G.fx.filter(f => f.t > 0);
  G.shake = Math.max(0, G.shake - dt); G.flash = Math.max(0, G.flash - dt);
  if (!G.on) {
    S.t += dt;
    if (S.t > 3200 && !$('title').hidden) {
      S.t = 0; S.n = ((S.n ?? -1) + 1) % 5;
      const [text, pose] = [['Luuster!', POSE.jabTell], ['Maaar jong!', POSE.scoff], ['Wablief?', POSE.what], ["Pas d'r op!", POSE.bigTell], ['Jaaaa...', POSE.idle]][S.n];
      S.pose = pose; G.bubble = { text, t: 2200 };
    } else if (S.t > 2200) S.pose = POSE.idle;
    return;
  }
  if (G.stop > 0) { G.stop -= dt; return; }
  P.rest = Math.max(0, (P.rest || 0) - dt);
  P.punchT = Math.max(0, P.punchT - dt); P.hurt = Math.max(0, P.hurt - dt);
  if (P.dodgeT > 0) { P.age += dt; P.dodgeT -= dt; if (P.dodgeT <= 0) { P.dodgeT = 0; P.rest = 110; } }
  S.t += dt; S.flinch = Math.max(0, (S.flinch || 0) - dt); S.guard = Math.max(0, (S.guard || 0) - dt); G.roundT += dt;

  if (S.mode === 'intro' && S.t > S.dur) idle(400);
  else if (S.mode === 'idle' && S.t > S.dur) {
    if (G.tut >= 2 && G.sinceOpen >= 2 && Math.random() < 0.45) open(pick(['what', 'scoff']), 1300);
    else { G.sinceOpen++; tell(); }
  } else if (S.mode === 'tell') {
    // Eerste twee stoten: wacht tot de speler de goede kant op veegt
    const learning = G.tut < 2;
    if (learning && P.dodgeT > 0 && P.dir !== safeDir() && !S.wrong) { S.wrong = true; pop('ANDERE KANT!', W / 2, feet - 10, '#ff8a80'); }
    if (P.dodgeT <= 0) S.wrong = false;
    if (learning ? P.dodgeT > 0 && P.dir === safeDir() && S.t > 300 : S.t > S.dur) go('strike', 400, { kind: S.kind, pose: POSE.punch });
    else if (learning) G.bubble = { text: S.kind === 'jab' ? 'Luuster!' : "Pas d'r op!", t: 300 };
    if (S.mode === 'strike') Sound.play('swish');
  } else if (S.mode === 'strike') {
    if (!S.done && S.t > 130) strikeLands();
    if (S.mode === 'strike' && S.t > S.dur) {
      if (S.evaded) open(S.kind === 'jab' ? 'scoff' : 'what', S.kind === 'jab' ? 1500 : 1800);
      else { say(pick(['Jaaaa...', 'Maaar jong!']), 800); idle(900); }
    }
  } else if (S.mode === 'open') {
    if (!G.tutPunch) { if (S.t > S.dur - 50) S.t = S.dur - 50; }
    else if (S.t > S.dur) { if (!S.hits) say('Jaaaa...', 900); idle(); }
  } else if (S.mode === 'down') {
    const n = Math.floor((S.t - 1500) / 450);
    if (n >= 0 && n < 3 && S.count !== n) { S.count = n; banner(String(n + 1), 430); Sound.play('tick'); }
    if (S.t > 2850 && S.pose === POSE.down) { S.pose = POSE.scoff; say(pick(['Maar maar maar...', 'Maaar jong!']), 1100); }
    if (S.t > S.dur) { S.count = -1; G.round++; P.hp = Math.min(MAXHP, P.hp + 2); newRound(); }
  } else if (S.mode === 'win') {
    if (S.t > 500 && S.pose !== POSE.win) { S.pose = POSE.win; say('Maaar jong!', 2000); }
    if (S.t > S.dur) gameOver();
  }
}

// ---------- Tekenen ----------
function text(s, x, y, size, col = '#fff', align = 'center', edge = '#14102b') {
  ctx.font = `${size}px PS2P, monospace`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (edge) { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, size / 4); ctx.strokeStyle = edge; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function shadow(x, y, w) { ctx.fillStyle = 'rgba(10,8,40,.35)'; ctx.beginPath(); ctx.ellipse(x, y, w, w / 6, 0, 0, 7); ctx.fill(); }
// De pompon slingert mee met zijn bewegingen; bij een knock-out vliegt de muts af en landt hij scheef
const Hat = { a: 0, v: 0, x: 0, t: 0 };
function hat(x, flip) {
  const dt = Math.min(40, G.clock - Hat.t) / 1000, dx = x - Hat.x;
  Hat.t = G.clock; Hat.x = x;
  if (dt > 0) {
    Hat.v += (Math.max(-9, Math.min(9, dx)) * 1.6 - Hat.a * 90 * dt - Hat.v * 4 * dt);
    Hat.a = Math.max(-0.9, Math.min(0.7, Hat.a + Hat.v * dt));
  }
  let lift = 0, tilt = 0;
  if (S.flinch > 0) lift = 7 * Math.sin(S.flinch / 150 * Math.PI);
  if (S.mode === 'down') {
    const k = Math.min(1, S.t / 1100);
    lift = 52 * Math.sin(k * Math.PI); tilt = k * (Math.PI * 2 + 0.22);
    if (S.t > 2850) tilt = 0.08;
  }
  if (flip) ctx.scale(-1, 1);   // de pompon blijft altijd aan dezelfde kant hangen
  Art.drawHat(ctx, Hat.a, lift, flip ? -tilt : tilt);
}
// Op het titelscherm staat Sjaak lager, zodat zijn tekstballon onder de titel past
const lower = () => $('title').hidden ? 0 : 21;
function drawSjaak() {
  const pose = S.flinch > 0 ? POSE.hit : S.pose ?? POSE.idle;
  const cw = Art.heads.naturalWidth / 3, base = RIG[pose];
  // Stoot: eerst halverwege, dan vol in beeld, en weer terug
  const rig = base.half && (S.t < 80 || S.t > 330) ? { ...base, R: base.half } : base;
  let x = W / 2, y = feet + lower(), sc = 1;
  const wob = Math.sin(G.clock / 260);
  if (S.mode === 'idle' || S.mode === 'title' || S.mode === 'intro') { x += Math.sin(G.clock / 520) * 5; y += Math.round(Math.abs(wob) * -2); }
  const side = S.flip ? -1 : 1;
  if (S.mode === 'tell') { x += side * 7 * Math.min(1, S.t / 150) + Math.sin(G.clock / 18) * (S.kind === 'jab' ? 0.6 : 1.4); y -= 3; sc = 0.98; }
  if (S.mode === 'strike') { const k = Math.min(1, S.t / 130); y += 22 * k; x += side * 7 * (1 - k); sc = 1 + 0.22 * k; }
  if (S.flinch > 0) { x += S.flip ? 5 : -5; y -= 2; }
  if (pose === POSE.win) y -= Math.abs(Math.sin(G.clock / 170)) * 9;
  shadow(W / 2 + (x - W / 2), feet + lower() + 1, 32);
  const flip = (S.mode === 'tell' || S.mode === 'strike' || S.flinch > 0) && S.flip;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y)); ctx.scale(flip ? -sc : sc, sc);
  if (S.guard > 200) ctx.translate(0, -2);
  const block = S.guard > 0, inBody = f => { ctx.save(); ctx.scale(BODY, BODY); ctx.translate(-80, -FLOOR); f(ctx, rig, block); ctx.restore(); };
  if (!Body.ready || !cw) { ctx.restore(); return; }
  inBody(Body.back);
  ctx.save();
  ctx.translate((rig.h[0] - 80) * BODY, (rig.h[1] - FLOOR) * BODY);
  ctx.rotate(rig.h[2] + (S.mode === 'idle' ? wob * 0.03 : 0));
  ctx.drawImage(Art.heads, pose % 3 * cw, Math.floor(pose / 3) * cw, cw, cw, -HEAD / 2, -CHIN, HEAD, HEAD);
  hat(x, flip);
  ctx.restore();
  inBody(Body.front);
  ctx.restore();
  // Uitroepteken boven de vuist die eraan komt
  if (S.mode === 'tell') {
    const [gx, gy] = rig.R.g, up = Math.abs(Math.sin(G.clock / 90)) * 3;
    text('!', Math.max(8, Math.min(W - 8, x + side * ((gx - 80) * BODY + 11))), y + (gy - 40 - FLOOR) * BODY - up, 13, '#ffd23f', 'center', '#b3202a');
  }
  if (pose === POSE.down) for (let i = 0; i < 4; i++) {
    const a = G.clock / 300 + i * Math.PI / 2;
    text('★', x + Math.cos(a) * 42, feet - 128 + Math.sin(a) * 6, 9, '#ffd23f');
  }
}
function drawPlayer() {
  let x = W / 2, y = H + 6, rot = 0;
  y += Math.sin(G.clock / 230) * 1.5;
  if (P.dodgeT > 0) { const k = Math.sin(Math.min(1, Math.min(P.age / 90, P.dodgeT / 130)) * Math.PI / 2); x += P.dir * 52 * k; y += 10 * k; rot = P.dir * 0.28 * k; }
  if (P.hurt > 0) { y += 8; x += Math.sin(G.clock / 20) * 3; }
  if (S.mode === 'win') y += Math.min(80, S.t / 7);
  const arm = P.punchT > 70 ? P.arm : 0;
  if (arm) y = Math.min(y, feet + 8 + 6 * (P.punchT < 110));   // uitval: handschoen raakt het gezicht
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if (P.hurt > 0 && Math.floor(P.hurt / 60) % 2) ctx.globalAlpha = 0.5;
  ctx.drawImage(Art.player[arm], -48, -112);
  ctx.restore();
}
function bubble() {
  const s = G.bubble.text; let size = 11;
  ctx.font = `${size}px PS2P, monospace`;
  let w = ctx.measureText(s).width;
  if (w > W - 30) { size = size * (W - 30) / w; w = W - 30; }
  const y = Math.max(32 + inset, feet - 207 + lower()), h = 22, x = (W - w) / 2 - 9;
  ctx.fillStyle = '#14102b'; ctx.fillRect(x - 2, y, w + 22, h); ctx.fillRect(x, y - 2, w + 18, h + 4);
  ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w + 18, h);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = '#14102b'; ctx.fillRect(W / 2 + 8 - 2, y + h + i, 14 - i * 2, 1.2); ctx.fillStyle = '#fff'; ctx.fillRect(W / 2 + 8, y + h + i - 1, Math.max(0, 10 - i * 2), 1.2); }
  text(s, W / 2, y + h / 2 + 1, size, '#14102b', 'center', null);
}
function bar(x, y, w, frac, col) {
  ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, w + 2, 9);
  ctx.fillStyle = '#3a1020'; ctx.fillRect(x, y, w, 7);
  ctx.fillStyle = col; ctx.fillRect(x, y, Math.round(w * Math.max(0, frac)), 7);
}
let inset = 0;
function hud() {
  const y = 9 + inset;
  text('JIJ', 7, y, 7, '#8fe388', 'left'); text('SJAAK', W - 7, y, 7, '#ff8a80', 'right');
  bar(8, y + 7, 54, P.hp / MAXHP, P.hp <= 2 ? '#ff4b4b' : '#47c96b');
  bar(W - 62, y + 7, 54, G.hp / G.maxHp, '#ff9d2e');
  text('R' + G.round, W / 2, y - 1, 7, '#fff'); text(String(G.score), W / 2, y + 11, 8, '#ffd23f');
}
// Pijl uit blokjes, want het lettertype heeft er geen
function arrow(x, y, dir, u, col) {
  for (const [c, o] of [['#14102b', 1], [col, 0]]) {
    ctx.fillStyle = c;
    const r = (a, b, w, h) => ctx.fillRect(x + (dir > 0 ? a : -a - w) * u - o, y + b * u - o, w * u + 2 * o, h * u + 2 * o);
    r(-4, -1, 5, 2); for (let i = 0; i < 4; i++) r(i, i - 4, 1, 8 - 2 * i);
  }
}
function hint(a, b, dir) {
  const y = feet + 14, blink = Math.floor(G.clock / 250) % 2;
  ctx.fillStyle = 'rgba(20,16,43,.9)'; ctx.fillRect(8, y - 14, W - 16, 38);
  text(a, W / 2, y - 1, 13, blink ? '#ffd23f' : '#fff'); text(b, W / 2, y + 15, 7, '#fff');
  if (dir) arrow(W / 2 + dir * (52 + blink * 3), y - 2, dir, 2, '#ffd23f');
}
function draw() {
  ctx.setTransform(K, 0, 0, K, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.save();
  if (G.shake > 0 && !calm) ctx.translate(rand(-1, 1) * G.shake / 70, rand(-1, 1) * G.shake / 70);
  ctx.drawImage(bg, 0, 0);
  // kerstlampjes en sneeuw
  const ly = 34 + inset + (H > 340 ? 14 : 4);
  ctx.fillStyle = '#0e3d25';
  for (let x = 0; x < W; x += 2) ctx.fillRect(x, ly + Math.abs(Math.sin(x / 57 * Math.PI)) * 10, 2, 1);
  for (let i = 0; i < 16; i++) {
    const x = 6 + i * 11.4, on = (i + Math.floor(G.clock / 450)) % 3;
    ctx.fillStyle = on ? ['#ff5a5a', '#ffd23f', '#6ad1ff', '#8fe388'][i % 4] : '#4a4270';
    ctx.fillRect(x, ly + Math.abs(Math.sin(x / 57 * Math.PI)) * 10 + 1, 3, 4);
  }
  ctx.fillStyle = 'rgba(255,255,255,.65)';
  for (let i = 0; i < 24; i++) { const d = 1 + i % 2; ctx.fillRect((i * 47 + Math.sin(G.clock / 900 + i) * 7) % W, (i * 71 + G.clock * .012 * d) % (feet - 34), d, d); }
  drawSjaak();
  if (G.on) drawPlayer();
  for (const f of G.fx) {
    if (f.text) text(f.text, Math.max(30, Math.min(W - 30, f.x)), f.y, 8, f.col);
    else { ctx.fillStyle = f.col; ctx.fillRect(f.x, f.y, f.s, f.s); }
  }
  if (G.bubble && (G.on || !$('title').hidden)) bubble();
  ctx.restore();
  if (G.flash > 0) { ctx.fillStyle = `rgba(255,40,40,${G.flash / 400})`; ctx.fillRect(0, 0, W, H); }
  if (!G.on) return;
  hud();
  if (S.mode === 'tell' && S.t > 150) {
    if (G.tut < 2) hint('VEEG', 'weg van zijn vuist', safeDir());
    else if (G.round === 1) {   // in ronde 1 wijst een pijl nog de goede kant op
      arrow(W / 2 + safeDir() * (62 + Math.sin(G.clock / 80) * 5), feet + 30, safeDir(), 4, '#ffd23f');
    }
  }
  if (S.mode === 'open' && !G.tutPunch) hint('TIK TIK TIK!', 'nu kun je hem raken');
  if (G.banner) {
    const b = G.banner, y = feet - 34, long = b.text.length > 8;
    const z = 1 + Math.max(0, 1 - (b.full - b.t) / 130) * 0.8;
    ctx.save(); ctx.translate(W / 2, y); ctx.scale(z, z);
    text(b.text, 0, 0, b.text.length === 1 ? 44 : long ? 16 : 20, '#ffd23f', 'center', '#b3202a');
    if (b.sub) text(b.sub, 0, 22, 8, '#fff');
    ctx.restore();
  }
}
let last = 0;
function frame(now) {
  const dt = Math.min(50, now - last); last = now;
  if (!G.paused) update(dt);
  draw();
  requestAnimationFrame(frame);
}

// ---------- Schermen ----------
function show(id) {
  for (const s of ['title', 'over', 'scores', 'pause']) $(s).hidden = s !== id;
  stage.classList.toggle('playing', id === null);
  touches.clear();
}
let shownAt = 0;
function gameOver() {
  G.on = false; G.bubble = null; G.banner = null; S.t = 0;
  $('overScore').textContent = G.score;
  $('overRank').textContent = RANKS.filter(r => G.score >= r[0]).pop()[1];
  $('name').value = '';
  // Eerdere spelers hoeven alleen op hun naam te tikken
  $('names').replaceChildren(...[...Scores.all()].sort((a, b) => b.at - a.at).slice(0, 12).map(e => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = e.name; b.onclick = () => save(e.name);
    return b;
  }));
  shownAt = performance.now(); show('over');
}
function showScores(mine) {
  show('scores');
  $('list').replaceChildren(...Scores.all().map((e, i) => {
    const li = document.createElement('li');
    for (const [c, v] of [['r', i + 1 + '.'], ['n', e.name], ['s', e.score]]) { const s = document.createElement('span'); s.className = c; s.textContent = v; li.append(s); }
    if (e === mine) li.className = 'me';
    return li;
  }));
  $('scoreNote').hidden = Scores.all().length > 0;
  $('list').querySelector('.me')?.scrollIntoView({ block: 'nearest' });
}
function save(name) {
  if (performance.now() - shownAt < 500) return;   // laatste tik uit het gevecht telt niet
  $('name').blur();
  showScores(Scores.save(name, G.score));
}
$('start').onclick = $('again').onclick = startGame;
$('showScores').onclick = () => { Sound.unlock(); showScores(); };
$('skip').onclick = () => { if (performance.now() - shownAt > 500) showScores(); };
$('home').onclick = () => { Object.assign(S, { mode: 'title', t: 0, pose: POSE.idle }); show('title'); };
$('saveForm').onsubmit = e => {
  e.preventDefault();
  const name = $('name').value.trim().slice(0, 12);
  if (!name) { $('name').value = ''; $('name').focus(); return; }
  save(name);
};
const paintMute = () => { $('mute').classList.toggle('off', Sound.muted); $('mute').setAttribute('aria-pressed', Sound.muted); };
$('mute').onclick = () => { Sound.unlock(); Sound.toggle(); paintMute(); };
paintMute();
document.addEventListener('visibilitychange', () => {
  if (document.hidden && G.on && !G.paused) { G.paused = true; Sound.music(false); show('pause'); }
});
$('resume').onclick = () => { Sound.unlock(); G.paused = false; show(null); if (S.mode !== 'win') Sound.music(true, 0.9 + G.round * 0.1); };

// Ruimte voor de notch
const probe = document.createElement('div');
probe.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-top)';
document.body.append(probe);
const measure = () => { inset = probe.offsetHeight * W / stage.clientWidth; };
addEventListener('resize', measure); measure();

requestAnimationFrame(frame);
