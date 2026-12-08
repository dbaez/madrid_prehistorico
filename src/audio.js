// Sonido ambiente generado en el momento, sin ficheros (funciona sin conexión).
// Hoy: rumor de la ciudad, viento y pájaros del parque. Hace 14 Ma: viento seco, chicharras,
// agua de la charca cerca de la orilla, aves y, junto a la fauna, algún sonido suelto.
// Todo es ambientación: no hay registro de cómo sonaban estos animales (ver la ficha).

const rand = (a, b) => a + Math.random() * (b - a);

export function makeAmbience() {
  let ctx = null, master = null, on = true, ready = false;
  const L = {};                 // capas: nodos de ganancia de cada una
  const level = {};             // nivel deseado de cada capa (0…1)
  const timers = [];

  function noiseBuffer(kind) {
    const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b = 0, p0 = 0, p1 = 0, p2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') { b = (b + 0.02 * w) / 1.02; d[i] = b * 3.5; }
      else if (kind === 'pink') { p0 = 0.99765 * p0 + w * 0.099; p1 = 0.963 * p1 + w * 0.2965; p2 = 0.57 * p2 + w * 1.0527; d[i] = (p0 + p1 + p2 + w * 0.1848) * 0.11; }
      else d[i] = w;
    }
    return buf;
  }
  function loop(buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 2); return s; }
  function layer(name) { const g = ctx.createGain(); g.gain.value = 0; g.connect(master); L[name] = g; level[name] = 0; return g; }
  function every(min, max, fn) {
    const tick = () => { if (ctx && on) fn(); timers.push(setTimeout(tick, rand(min, max) * 1000)); };
    timers.push(setTimeout(tick, rand(min, max) * 1000));
  }
  // nota corta con envolvente: frecuencia que barre de f0 a f1
  function tone(dest, f0, f1, t0, dur, vol, type = 'sine', pan = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
    o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    p.pan.value = pan;
    o.connect(g).connect(p).connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function burst(dest, buf, freq, q, t0, dur, vol, pan = 0) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; p.pan.value = pan;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f).connect(g).connect(p).connect(dest); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  }

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor();
    master = ctx.createGain(); master.gain.value = 0.9;
    master.connect(comp).connect(ctx.destination);
    const white = noiseBuffer('white'), pink = noiseBuffer('pink'), brown = noiseBuffer('brown');

    // viento: ruido marrón con filtro que se abre y se cierra en rachas
    {
      const g = layer('wind'), f = ctx.createBiquadFilter(), gust = ctx.createGain();
      f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 0.6;
      loop(brown).connect(f).connect(gust).connect(g);
      const hiss = ctx.createBiquadFilter(); hiss.type = 'bandpass'; hiss.frequency.value = 2200; hiss.Q.value = 0.5;
      const hg = ctx.createGain(); hg.gain.value = 0.05; loop(pink).connect(hiss).connect(hg).connect(gust);
      every(2.5, 6, () => {
        const t = ctx.currentTime, d = rand(2, 5);
        gust.gain.setTargetAtTime(rand(0.45, 1.1), t, d * 0.4);
        f.frequency.setTargetAtTime(rand(280, 900), t, d * 0.4);
      });
    }
    // ciudad: rumor grave y lejano
    { const g = layer('city'), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160; loop(brown).connect(f).connect(g); }
    // pájaros del parque (gorriones y mirlos, aproximados)
    {
      const g = layer('birdsNow');
      every(0.6, 2.2, () => {
        const t = ctx.currentTime, pan = rand(-0.8, 0.8);
        if (Math.random() < 0.7) for (let i = 0, n = 2 + (Math.random() * 4 | 0); i < n; i++) tone(g, rand(3800, 5200), rand(3000, 4200), t + i * 0.11, 0.07, 0.05, 'sine', pan);
        else for (let i = 0; i < 4; i++) tone(g, rand(1500, 2400), rand(1800, 2800), t + i * 0.22, 0.18, 0.035, 'sine', pan);
      });
    }
    // chicharras: ruido agudo pulsado, dos voces a cada lado que crecen y menguan
    {
      const g = layer('insects');
      for (const [fq, pan, rate] of [[5600, -0.6, 42], [6300, 0.55, 47], [4900, 0.1, 38]]) {
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fq; f.Q.value = 7;
        const am = ctx.createGain(); am.gain.value = 0.5;
        const lfo = ctx.createOscillator(); lfo.frequency.value = rate; const lg = ctx.createGain(); lg.gain.value = 0.5;
        lfo.connect(lg).connect(am.gain); lfo.start();
        const swell = ctx.createGain(); swell.gain.value = 0.5;
        const sl = ctx.createOscillator(); sl.frequency.value = rand(0.05, 0.11); const sg = ctx.createGain(); sg.gain.value = 0.45;
        sl.connect(sg).connect(swell.gain); sl.start();
        const p = ctx.createStereoPanner(); p.pan.value = pan;
        const v = ctx.createGain(); v.gain.value = 0.55;
        loop(white).connect(f).connect(am).connect(swell).connect(v).connect(p).connect(g);
      }
      // grillos sueltos
      every(1.5, 4, () => { const t = ctx.currentTime, pan = rand(-1, 1); for (let i = 0; i < 3; i++) tone(g, 4400, 4300, t + i * 0.06, 0.03, 0.03, 'sine', pan); });
    }
    // agua de la charca: chapoteo suave en la orilla
    {
      const g = layer('water'), f = ctx.createBiquadFilter(), lap = ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.8;
      loop(pink).connect(f).connect(lap).connect(g);
      every(0.5, 1.6, () => { const t = ctx.currentTime; lap.gain.setTargetAtTime(rand(0.1, 0.9), t, rand(0.15, 0.5)); f.frequency.setTargetAtTime(rand(450, 1100), t, 0.3); });
      every(1.2, 4, () => burst(g, white, rand(1200, 2600), 3, ctx.currentTime, rand(0.08, 0.2), 0.12, rand(-0.6, 0.6)));
    }
    // aves del Mioceno: silbidos de rapaz y reclamos de limícolas (inventados)
    {
      const g = layer('birdsMio');
      every(4, 11, () => {
        const t = ctx.currentTime, pan = rand(-0.8, 0.8);
        if (Math.random() < 0.4) { tone(g, 2600, 1700, t, 0.55, 0.05, 'sine', pan); tone(g, 2500, 1600, t + 0.7, 0.5, 0.035, 'sine', pan); }
        else for (let i = 0, n = 3 + (Math.random() * 4 | 0); i < n; i++) tone(g, 3100, 2900, t + i * 0.15, 0.08, 0.04, 'triangle', pan);
      });
    }
    // fauna cercana: retumbo grave del mastodonte y resoplido del caballo (por analogía con los actuales)
    {
      const gm = layer('mast'), gh = layer('horse');
      every(9, 20, () => {
        const t = ctx.currentTime, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), e = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(34, t); o.frequency.linearRampToValueAtTime(27, t + 2.2);
        f.type = 'lowpass'; f.frequency.value = 160;
        e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.5, t + 0.6); e.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
        o.connect(f).connect(e).connect(gm); o.start(t); o.stop(t + 2.5);
      });
      every(6, 15, () => { const t = ctx.currentTime; burst(gh, white, 900, 1.2, t, 0.35, 0.35, rand(-0.4, 0.4)); burst(gh, white, 700, 1.5, t + 0.45, 0.25, 0.2); });
    }
    ready = true;
  }

  // Se llama desde un toque o clic: los navegadores solo dejan arrancar el audio así
  function unlock() {
    if (!on) return;
    if (!ctx) build();
    if (ctx.state !== 'running') ctx.resume();
  }
  function setOn(v) {
    on = v;
    if (v) unlock();
    if (ctx) master.gain.setTargetAtTime(v ? 0.9 : 0, ctx.currentTime, 0.2);
  }
  function duck(v) { if (ctx && on) master.gain.setTargetAtTime(v ? 0.35 : 0.9, ctx.currentTime, 0.3); }

  // m: niveles de cada capa (0…1), calculados en main.js a partir de la época, la estación y la cámara
  let lastT = 0;
  function update(m, now) {
    if (!ready || now - lastT < 0.15) return;
    lastT = now;
    const vol = { wind: 0.22, city: 0.35, birdsNow: 0.8, insects: 0.16, water: 0.4, birdsMio: 0.8, mast: 0.9, horse: 0.5 };
    for (const k in m) if (L[k]) L[k].gain.setTargetAtTime(Math.max(0, m[k]) * vol[k], ctx.currentTime, 0.6);
  }
  return { unlock, setOn, isOn: () => on, duck, update };
}
