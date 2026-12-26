// Chiptune-geluidjes en Jingle Bells, alles met WebAudio.
const Sound = (() => {
  let ac = null, master = null, timer = null, step = 0, nextT = 0, tempo = 1;
  let muted = false;
  try { muted = localStorage.getItem('vs_mute') === '1'; } catch {}

  function unlock() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ac.destination);
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }
  function tone(f, t, len, type, vol, slide) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + len + 0.02);
  }
  let noiseBuf;
  function noise(t, len, vol, freq) {
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + len);
  }
  const fx = {
    hit: t => { noise(t, 0.12, 0.9, 1800); tone(220, t, 0.12, 'square', 0.3, 70); },
    block: t => tone(150, t, 0.06, 'square', 0.18, 110),
    swish: t => noise(t, 0.16, 0.25, 5000),
    dodge: t => { tone(660, t, 0.07, 'square', 0.15); tone(990, t + 0.07, 0.1, 'square', 0.15); },
    ouch: t => { noise(t, 0.3, 1, 700); tone(130, t, 0.35, 'sawtooth', 0.4, 40); },
    ko: t => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * 0.1, 0.16, 'square', 0.22)),
    lose: t => [392, 370, 349, 330, 262].forEach((f, i) => tone(f, t + i * 0.2, 0.26, 'square', 0.22)),
    bell: t => [0, 0.22, 0.44].forEach(d => { tone(1320, t + d, 0.4, 'triangle', 0.5); tone(2640, t + d, 0.3, 'sine', 0.2); }),
    tick: t => tone(880, t, 0.05, 'square', 0.12),
    // Mompelstemmetje bij een tekstballon
    talk: t => { for (let i = 0; i < 5; i++) tone(110 + Math.random() * 90, t + i * 0.07, 0.07, 'sawtooth', 0.2); }
  };
  function play(name) { if (ac && ac.state === 'running' && !muted) fx[name](ac.currentTime + 0.005); }

  // Jingle Bells (publiek domein): [halve toon t.o.v. C5, aantal achtsten]
  const E = 4, D = 2, C = 0, F = 5, G = 7;
  const tune = [[E,2],[E,2],[E,4],[E,2],[E,2],[E,4],[E,2],[G,2],[C,3],[D,1],[E,8],
    [F,2],[F,2],[F,3],[F,1],[F,2],[E,2],[E,2],[E,1],[E,1],[E,2],[D,2],[D,2],[E,2],[D,4],[G,4],
    [E,2],[E,2],[E,4],[E,2],[E,2],[E,4],[E,2],[G,2],[C,3],[D,1],[E,8],
    [F,2],[F,2],[F,3],[F,1],[F,2],[E,2],[E,2],[E,1],[E,1],[G,2],[G,2],[F,2],[D,2],[C,8]];
  const lead = []; tune.forEach(([n, l]) => { lead.push([n, l]); for (let i = 1; i < l; i++) lead.push(null); });
  const chords = [0,0,0,0,5,0,2,7, 0,0,0,0,5,0,7,0];
  function schedule() {
    if (!ac || ac.state !== 'running') return;
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.2) {
      const e = 0.155 / tempo, i = step % lead.length;
      if (lead[i]) tone(523.25 * 2 ** (lead[i][0] / 12), nextT, Math.min(lead[i][1], 3) * e, 'square', 0.07);
      const root = 130.8 * 2 ** (chords[Math.floor(i / 8)] / 12);
      if (i % 2 === 0) tone(i % 4 ? root * 1.5 : root, nextT, e * 1.4, 'triangle', 0.2);
      if (i % 4 === 2) noise(nextT, 0.05, 0.1, 9000);
      nextT += e; step++;
    }
  }
  return {
    unlock, play,
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem('vs_mute', muted ? '1' : '0'); } catch {}
      if (master) master.gain.value = muted ? 0 : 0.5;
    },
    music(on, speed = 1) {
      tempo = speed;
      if (on && !timer) { step = 0; nextT = 0; timer = setInterval(schedule, 60); }
      if (!on && timer) { clearInterval(timer); timer = null; }
    }
  };
})();
