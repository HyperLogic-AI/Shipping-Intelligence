/* Sound effects (synthesised with WebAudio, no files) + accent colour system */
(() => {
  const root = document.documentElement;
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  /* ---------- sound ---------- */
  let ctx, master, verb, on = store.get('si_snd', '1') === '1';
  const last = {};
  const gate = (k, ms) => { const n = performance.now(); if (last[k] && n - last[k] < ms) return false; last[k] = n; return true; };
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); master = ctx.createGain(); master.gain.value = .55; master.connect(comp); comp.connect(ctx.destination);
    const len = ctx.sampleRate * 1.4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    const conv = ctx.createConvolver(); conv.buffer = buf; verb = ctx.createGain(); verb.gain.value = .35; verb.connect(conv); conv.connect(master);
  }
  const ok = () => on && ctx && ctx.state === 'running';
  function tone(f, o = {}) {
    const { t = 0, a = .004, d = .14, v = .14, type = 'sine', f2, wet = .4 } = o, T = ctx.currentTime + t;
    const osc = ctx.createOscillator(), g = ctx.createGain(), s = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(f, T); if (f2) osc.frequency.exponentialRampToValueAtTime(f2, T + a + d);
    g.gain.setValueAtTime(.0001, T); g.gain.exponentialRampToValueAtTime(v, T + a); g.gain.exponentialRampToValueAtTime(.0001, T + a + d);
    s.gain.value = wet; osc.connect(g); g.connect(master); g.connect(s); s.connect(verb); osc.start(T); osc.stop(T + a + d + .05);
  }
  function swish(dur, f0, f1, v) {
    const T = ctx.currentTime, n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = buf; bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(f0, T); bp.frequency.exponentialRampToValueAtTime(f1, T + dur);
    g.gain.setValueAtTime(.0001, T); g.gain.exponentialRampToValueAtTime(v, T + dur * .4); g.gain.exponentialRampToValueAtTime(.0001, T + dur);
    src.connect(bp); bp.connect(g); g.connect(master); src.start(T);
  }
  const sfx = window.sfx = {
    tap() { if (!ok() || !gate('tap', 40)) return; tone(1500, { f2: 700, d: .07, v: .16, wet: .15 }); tone(3000, { d: .03, v: .04, wet: 0 }); },
    hover() { if (!ok() || !gate('hov', 90)) return; tone(2600, { d: .03, v: .03, wet: .1 }); },
    tab() { if (!ok()) return; swish(.28, 500, 2600, .09); tone(520, { f2: 780, d: .16, v: .12 }); tone(1040, { t: .05, f2: 1560, d: .2, v: .05 }); },
    open() { if (!ok()) return; swish(.25, 300, 1800, .05); tone(480, { f2: 760, d: .18, v: .09 }); },
    close() { if (!ok()) return; tone(760, { f2: 420, d: .14, v: .07 }); },
    select() { if (!ok()) return; tone(880, { d: .12, v: .1 }); tone(1318.5, { t: .07, d: .22, v: .1 }); },
    accent() { if (!ok() || !gate('acc', 120)) return; [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, { t: i * .055, d: .35, v: .07, type: 'triangle' })); swish(.4, 600, 3200, .04); },
    result(level) { if (!ok() || !gate('res', 250)) return; (level === 'high' ? [392, 466.2] : level === 'medium' ? [523.25, 659.25] : [659.25, 987.77, 1318.5]).forEach((f, i) => tone(f, { t: i * .09, d: .5, v: .07, wet: .6 })); },
    toggle() { on = !on; store.set('si_snd', on ? '1' : '0'); if (on) { init(); setTimeout(() => { if (ok()) { tone(784, { d: .2, v: .1 }); tone(1175, { t: .08, d: .3, v: .1 }); } }, 30); } return on; },
    get on() { return on; }
  };
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, init, { passive: true }));
  document.addEventListener('pointerover', e => {
    const t = e.target.closest && e.target.closest('.opt-btn,.preset-btn,.tab,.icon-btn,.dd-item,.sw');
    if (t && !t.contains(e.relatedTarget)) sfx.hover();
  });
  document.addEventListener('click', e => {
    const c = e.target.closest && e.target.closest('.tab,.opt-btn,.preset-btn,.mode-btn,.dd-btn,.dd-item,#accBtn');
    if (!c) return;
    if (c.matches('.tab')) sfx.tab();
    else if (c.matches('.dd-btn')) setTimeout(() => c.getAttribute('aria-expanded') === 'true' ? sfx.open() : sfx.close(), 0);
    else if (c.matches('.dd-item')) sfx.select();
    else sfx.tap();
  });

  /* ---------- sound toggle ---------- */
  const snd = document.getElementById('sndBtn');
  const paintSnd = () => { snd.classList.toggle('off', !on); snd.setAttribute('aria-pressed', on); };
  snd.addEventListener('click', () => { sfx.toggle(); paintSnd(); }); paintSnd();

  /* ---------- accent colour ---------- */
  const DEFAULTS = ['#5aa9ff', '#3ee0b0', '#9b7bff', '#ff6fa5', '#ff9a4a', '#b6e85a', '#ff5a5a'];
  let sw; try { sw = JSON.parse(store.get('si_sw', 'null')); } catch (e) {}
  if (!Array.isArray(sw) || !sw.length) sw = DEFAULTS.slice();
  let accent = store.get('si_acc', sw[0]), pickIdx = 0;
  const box = document.getElementById('swatches'), pop = document.getElementById('accPop'), accBtn = document.getElementById('accBtn');
  const picker = document.createElement('input'); picker.type = 'color'; picker.tabIndex = -1; picker.setAttribute('aria-hidden', 'true');
  picker.style.cssText = 'position:fixed;opacity:0;pointer-events:none;width:1px;height:1px'; document.body.appendChild(picker);

  function apply(hex) {
    const rgb = hexRgb(hex), l = mixc(rgb, [255, 255, 255], .45).map(v => v | 0);
    root.style.setProperty('--acc', rgb.join(',')); root.style.setProperty('--acc-l', l.join(','));
    window.__acc = rgb; window.dispatchEvent(new Event('accentchange'));
  }
  window.accentPalette = n => {
    const [r, g, b] = (window.__acc || hexRgb(accent)).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    const l0 = (mx + mn) / 2, s0 = d ? d / (1 - Math.abs(2 * l0 - 1)) : 0;
    const s = Math.min(.9, Math.max(.55, s0)) * 100, l = Math.min(.68, Math.max(.55, l0)) * 100;
    return [0, 28, -28, 56, -56, 84].slice(0, n).map(o => `hsl(${Math.round((h + o + 360) % 360)} ${s.toFixed(0)}% ${l.toFixed(0)}%)`);
  };
  const save = () => { store.set('si_sw', JSON.stringify(sw)); store.set('si_acc', accent); };
  function render() {
    box.innerHTML = '';
    sw.forEach((c, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sw' + (c.toLowerCase() === accent.toLowerCase() ? ' active' : '');
      b.style.setProperty('--c', c); b.dataset.i = i; b.setAttribute('aria-label', 'Accent color ' + c); box.appendChild(b);
    });
    if (sw.length < 12) { const a = document.createElement('button'); a.type = 'button'; a.className = 'sw add'; a.dataset.i = 'new'; a.setAttribute('aria-label', 'Add custom color'); box.appendChild(a); }
  }
  function openPicker(i) {
    pickIdx = i; const el = box.querySelector(`[data-i="${i}"]`);
    if (el) { const r = el.getBoundingClientRect(); picker.style.left = r.left + 'px'; picker.style.top = r.bottom + 'px'; }
    picker.value = sw[i]; try { picker.showPicker(); } catch (e) { picker.click(); }
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('.sw'); if (!b) return;
    if (b.dataset.i === 'new') { sw.push(accent); render(); openPicker(sw.length - 1); return; }
    const i = +b.dataset.i;
    if (sw[i].toLowerCase() === accent.toLowerCase()) return openPicker(i);   // tap the selected colour again to edit it
    accent = sw[i]; apply(accent); save(); render(); sfx.accent();
  });
  picker.addEventListener('input', () => { sw[pickIdx] = picker.value; accent = picker.value; apply(accent); render(); });
  picker.addEventListener('change', () => { save(); sfx.accent(); });
  document.getElementById('accReset').addEventListener('click', () => { sw = DEFAULTS.slice(); accent = sw[0]; apply(accent); save(); render(); sfx.accent(); });
  const setPop = v => { pop.classList.toggle('open', v); accBtn.setAttribute('aria-expanded', v); };
  accBtn.addEventListener('click', e => { e.stopPropagation(); const v = !pop.classList.contains('open'); setPop(v); v ? sfx.open() : sfx.close(); });
  document.addEventListener('click', e => { if (!pop.contains(e.target) && e.target !== picker) setPop(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setPop(false); });

  /* ---------- themes ---------- */
  const THEMES = {
    skyline: { name: 'Skyline', acc: '#5aa9ff', p: 'linear-gradient(180deg,#1f6fd6,#8fd0ff)' },
    aurora: { name: 'Aurora', acc: '#3ee0b0', p: 'linear-gradient(180deg,#10788c,#96ebd7)', keys: [[0, [16,120,140], [150,235,215]], [.3, [20,110,150], [255,235,170]], [.5, [30,80,120], [120,220,170]], [.68, [10,40,70], [40,110,110]], [1, [3,12,30], [8,50,60]]] },
    sunset: { name: 'Blush', acc: '#ff6fa5', p: 'linear-gradient(180deg,#ff786e,#ffaa78)', keys: [[0, [255,120,110], [255,175,125]], [.3, [240,100,120], [255,185,130]], [.5, [170,70,130], [255,130,110]], [.68, [70,35,100], [170,70,120]], [1, [20,8,40], [60,20,70]]] },
    midnight: { name: 'Midnight', acc: '#9b7bff', p: 'linear-gradient(180deg,#04061a,#0e1b45)', min: .82 },
    neon: { name: 'Neon', acc: '#38e1ff', p: 'linear-gradient(180deg,#281470,#ff50be)', keys: [[0, [40,20,110], [255,80,190]], [.3, [30,10,90], [255,60,170]], [.5, [20,5,70], [200,40,160]], [.68, [10,5,50], [110,30,140]], [1, [3,2,20], [20,10,60]]] },
    terminal: { name: 'Terminal', acc: '#00ff66', mode: 'terminal', p: '#000' }
  };
  let theme = store.get('si_theme', 'skyline'); if (!THEMES[theme]) theme = 'skyline';
  const themeBox = document.getElementById('themes');
  function renderThemes() {
    themeBox.innerHTML = '';
    Object.entries(THEMES).forEach(([id, T]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'th' + (id === theme ? ' active' : ''); b.dataset.id = id;
      b.innerHTML = `<i class="${id === 'terminal' ? 'term' : ''}" style="background:${T.p}"></i><span>${T.name}</span>`; themeBox.appendChild(b);
    });
  }
  function setTheme(id, keepAccent) {
    theme = id; const T = THEMES[id];
    window.__sky = { keys: T.keys || null, min: T.min || 0, mode: T.mode || 'sky' };
    root.classList.toggle('theme-terminal', T.mode === 'terminal');
    if (!keepAccent) { accent = T.acc; apply(accent); }
    store.set('si_theme', id); save(); renderThemes(); render();
    window.dispatchEvent(new Event('themechange'));
  }
  themeBox.addEventListener('click', e => { const b = e.target.closest('.th'); if (!b || b.dataset.id === theme) return; setTheme(b.dataset.id); sfx.accent(); });
  apply(accent); render(); setTheme(theme, true);
})();
