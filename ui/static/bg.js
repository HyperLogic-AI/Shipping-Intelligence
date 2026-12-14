(() => {
  const root = document.documentElement;
  if (window.chrome || (navigator.userAgentData && navigator.userAgentData.brands.some(b => /Chromium/.test(b.brand)))) root.classList.add('refract');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.getElementById('sky'), cx = cv.getContext('2d');
  let W, H, stars = [], clouds = [], edges = new Map(), cur = 0, tgt = 0;
  // [progress, top colour, bottom colour] — day, golden hour, sunset, dusk, night
  const KEY = [[0, [31,111,214], [143,208,255]], [.3, [44,112,205], [255,201,138]], [.5, [62,58,140], [255,122,107]], [.68, [26,31,77], [106,76,147]], [1, [4,6,26], [14,27,69]]];
  const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  function palette(p) {
    const K = (window.__sky && window.__sky.keys) || KEY;
    for (let i = 1; i < K.length; i++) if (p <= K[i][0]) {
      const k0 = K[i - 1], k1 = K[i], t = sm(0, 1, (p - k0[0]) / (k1[0] - k0[0]));
      return [mix(k0[1], k1[1], t), mix(k0[2], k1[2], t)];
    }
    const e = K[K.length - 1]; return [e[1], e[2]];
  }
  // Terminal theme: dim matrix rain instead of the sky
  const CH = '01アイウエオカキクケコサシスセソタチツテトナニヌネノ{}[]<>/\$#%&*+=:;';
  let drops = [], rainT = 0, rainReady = false;
  function rain(t) {
    const fs = 16, cols = Math.ceil(W / fs);
    if (!rainReady || drops.length !== cols) { drops = Array.from({ length: cols }, () => Math.random() * -60 | 0); cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H); rainReady = true; }
    if (t - rainT < (reduce ? 400 : 60)) return; rainT = t;
    cx.fillStyle = 'rgba(0,0,0,.12)'; cx.fillRect(0, 0, W, H); cx.font = fs + 'px monospace';
    const a = window.__acc || [0, 255, 102], hd = mix(a, [255, 255, 255], .6);
    for (let i = 0; i < cols; i++) {
      const y = drops[i] * fs;
      if (y > 0) { cx.fillStyle = rgb(hd, .95); cx.fillText(CH[Math.random() * CH.length | 0], i * fs, y); cx.fillStyle = rgb(a, .7); cx.fillText(CH[Math.random() * CH.length | 0], i * fs, y - fs); }
      drops[i]++; if (y > H && Math.random() > .975) drops[i] = Math.random() * -20 | 0;
    }
  }
  function resize() {
    const d = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.max(60, Math.min(230, W * H / 8500));
    stars = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H * .82, r: .4 + Math.random() * 1.3, ph: Math.random() * 6.28, vx: (Math.random() - .5) * .03, vy: (Math.random() - .5) * .03 }));
    clouds = Array.from({ length: 7 }, () => ({ x: Math.random() * W, y: H * (.08 + Math.random() * .5), s: .6 + Math.random() * 1.1, v: .08 + Math.random() * .14 }));
    edges.clear(); rainReady = false;
  }
  const scrollP = () => { const m = root.scrollHeight - innerHeight; tgt = m > 0 ? Math.min(1, scrollY / m) : 0; };
  // Constellations: stars randomly link to a neighbour, then fade apart again.
  function link() {
    const T = window.__sky || {};
    if (T.mode === 'terminal' || sm(.3, .6, (T.min || 0) + (1 - (T.min || 0)) * cur) < .15) return;
    const now = performance.now(), live = [...edges.values()].filter(e => e.t);
    if (Math.random() < .6 && live.length < stars.length * .3) {
      const i = Math.random() * stars.length | 0, s = stars[i];
      const near = stars.map((o, j) => [j, Math.hypot(o.x - s.x, o.y - s.y)]).filter(([j, d]) => j !== i && d < 200 && !edges.has(Math.min(i, j) + '-' + Math.max(i, j)));
      if (near.length) { const j = near[Math.random() * near.length | 0][0]; edges.set(Math.min(i, j) + '-' + Math.max(i, j), { i, j, g: 0, h: 0, t: 1, born: now, pulse: 0, fired: 0 }); }
    } else {
      const old = live.filter(e => now - e.born > 2200);
      if (old.length) old[Math.random() * old.length | 0].t = 0;
    }
  }
  if (!reduce) setInterval(link, 320);
  function cloud(c, col, a) {
    for (let k = 0; k < 5; k++) {
      const x = c.x + k * 46 * c.s, y = c.y + Math.sin(k * 1.7) * 12 * c.s, r = (60 + (k % 3) * 22) * c.s;
      const g = cx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgb(col, a)); g.addColorStop(1, rgb(col, 0));
      cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  function frame(t) {
    cur += (tgt - cur) * (reduce ? 1 : .07);
    const T = window.__sky || {};
    if (T.mode === 'terminal') {
      rain(t); root.style.setProperty('--night', '0'); root.style.setProperty('--hero', Math.min(1, scrollY / (H * .75)).toFixed(3));
      requestAnimationFrame(frame); return;
    }
    rainReady = false;
    const mn = T.min || 0, p = mn + (1 - mn) * cur, [top, bot] = palette(p), night = sm(.5, .85, p);
    const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rgb(top)); g.addColorStop(1, rgb(bot));
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    // sun
    const sa = 1 - sm(.5, .68, p);
    if (sa > .01) {
      const sx = W * (.72 - .35 * p), sy = H * (.22 + .95 * sm(0, .66, p)), c = mix([255,246,220], [255,140,70], sm(.15, .55, p));
      const gl = cx.createRadialGradient(sx, sy, 0, sx, sy, 300); gl.addColorStop(0, rgb(c, .55 * sa)); gl.addColorStop(1, rgb(c, 0));
      cx.fillStyle = gl; cx.fillRect(sx - 300, sy - 300, 600, 600);
      cx.fillStyle = rgb(c, sa); cx.beginPath(); cx.arc(sx, sy, 46, 0, 6.283); cx.fill();
    }
    // clouds
    const ca = .8 * (1 - sm(.38, .62, p));
    if (ca > .01) { const cc = mix([255,255,255], [255,205,185], sm(.2, .5, p)); clouds.forEach(c => { c.x += reduce ? 0 : c.v; if (c.x > W + 100) c.x = -380 * c.s; cloud(c, cc, ca); }); }
    // moon
    const ma = sm(.5, .75, p);
    if (ma > .01) {
      const mx = W * (.78 - .12 * sm(.5, 1, p)), my = H * (1.1 - .88 * sm(.5, .95, p));
      const gl = cx.createRadialGradient(mx, my, 0, mx, my, 240); gl.addColorStop(0, `rgba(190,210,255,${.35 * ma})`); gl.addColorStop(1, 'rgba(190,210,255,0)');
      cx.fillStyle = gl; cx.fillRect(mx - 240, my - 240, 480, 480);
      const mg = cx.createRadialGradient(mx - 10, my - 10, 4, mx, my, 38); mg.addColorStop(0, `rgba(255,253,240,${ma})`); mg.addColorStop(1, `rgba(214,220,235,${ma})`);
      cx.fillStyle = mg; cx.beginPath(); cx.arc(mx, my, 36, 0, 6.283); cx.fill();
      cx.fillStyle = `rgba(120,130,160,${.18 * ma})`; [[-10, -8, 7], [9, 6, 9], [-4, 14, 5]].forEach(([dx, dy, r]) => { cx.beginPath(); cx.arc(mx + dx, my + dy, r, 0, 6.283); cx.fill(); });
    }
    // stars + constellations (appear from golden hour on, so sunset has stars too)
    const stA = sm(.3, .6, p);
    if (stA > .01) {
      stars.forEach(s => {
        if (!reduce) { s.x += s.vx; s.y += s.vy; if (s.x < 0) s.x = W; if (s.x > W) s.x = 0; if (s.y < 0 || s.y > H * .82) s.vy *= -1; }
        const tw = reduce ? 1 : .6 + .4 * Math.sin(t * .0021 + s.ph);
        cx.fillStyle = `rgba(255,255,255,${stA * tw})`; cx.beginPath(); cx.arc(s.x, s.y, s.r + .25, 0, 6.283); cx.fill();
      });
      cx.lineWidth = 1; cx.lineCap = 'round';
      const LC = mix([235, 242, 255], window.__acc || [215, 230, 255], .4);
      edges.forEach((e, k) => {
        if (e.t) e.g += (1 - e.g) * .045 + .002; else e.h += (1 - e.h) * .05 + .004;
        if (e.h > .985) return edges.delete(k);
        const a = stars[e.i], c = stars[e.j];
        const x0 = a.x + (c.x - a.x) * e.h, y0 = a.y + (c.y - a.y) * e.h, x1 = a.x + (c.x - a.x) * e.g, y1 = a.y + (c.y - a.y) * e.g;
        cx.strokeStyle = rgb(LC, .6 * stA); cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke();
        if (e.g < .97 && e.t) { cx.fillStyle = `rgba(255,255,255,${stA})`; cx.beginPath(); cx.arc(x1, y1, 2.2, 0, 6.283); cx.fill(); }
        if (e.g > .97 && !e.fired) { e.fired = 1; e.pulse = 1; }
        const life = 1 - e.h; cx.fillStyle = `rgba(255,255,255,${stA * life})`;
        [[a, 1], [c, e.g]].forEach(([s, v]) => { cx.beginPath(); cx.arc(s.x, s.y, s.r + 1 * v, 0, 6.283); cx.fill(); });
        if (e.pulse > .02) { e.pulse *= .93; cx.strokeStyle = `rgba(255,255,255,${e.pulse * .6 * stA})`; cx.beginPath(); cx.arc(c.x, c.y, c.r + (1 - e.pulse) * 16, 0, 6.283); cx.stroke(); }
      });
    }
    root.style.setProperty('--night', night.toFixed(3));
    root.style.setProperty('--hero', Math.min(1, scrollY / (H * .75)).toFixed(3));
    requestAnimationFrame(frame);
  }
  addEventListener('resize', () => { resize(); scrollP(); }); addEventListener('scroll', scrollP, { passive: true });
  resize(); scrollP(); requestAnimationFrame(frame);
})();
