/* Liquid glass for Chromium: a per-panel SVG displacement map that bends the backdrop at the edges (convex-lens refraction). */
(() => {
  window.liquidGlass = () => {};
  if (!document.documentElement.classList.contains('refract')) return;
  const NS = 'http://www.w3.org/2000/svg', defs = document.querySelector('#lg defs'), cv = document.createElement('canvas');
  let n = 0;
  function map(w, h, r, bez) {
    const k = .5, cw = Math.max(2, Math.round(w * k)), ch = Math.max(2, Math.round(h * k));
    cv.width = cw; cv.height = ch;
    const c = cv.getContext('2d'), img = c.createImageData(cw, ch), d = img.data, R = r * k, B = bez * k, hx = cw / 2, hy = ch / 2, ix = hx - R, iy = hy - R;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const px = x + .5 - hx, py = y + .5 - hy, qx = Math.abs(px) - ix, qy = Math.abs(py) - iy;
      const depth = -(Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - R);
      let vr = 128, vg = 128;
      if (depth < B) {
        const t = 1 - Math.max(0, depth) / B, m = t * t * t;
        let nx, ny;
        if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; nx = qx / l * Math.sign(px); ny = qy / l * Math.sign(py); }
        else if (qx > qy) { nx = Math.sign(px); ny = 0; } else { nx = 0; ny = Math.sign(py); }
        vr = 128 - nx * m * 127; vg = 128 - ny * m * 127;
      }
      const o = (y * cw + x) * 4; d[o] = vr; d[o + 1] = vg; d[o + 2] = 128; d[o + 3] = 255;
    }
    c.putImageData(img, 0, 0); return cv.toDataURL();
  }
  function build(el) {
    const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return;
    const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 28, w / 2, h / 2), bez = Math.min(r * .95, 30);
    let f = el._lg;
    if (!f) {
      f = el._lg = document.createElementNS(NS, 'filter'); f.id = 'lg' + (++n);
      f.setAttribute('color-interpolation-filters', 'sRGB'); f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('primitiveUnits', 'userSpaceOnUse');
      f.innerHTML = '<feImage preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" xChannelSelector="R" yChannelSelector="G"/>';
      defs.appendChild(f);
      el.style.backdropFilter = `blur(2px) url(#${f.id}) saturate(185%) brightness(1.08)`;
    }
    f.setAttribute('x', 0); f.setAttribute('y', 0); f.setAttribute('width', w); f.setAttribute('height', h);
    const im = f.firstChild; im.setAttribute('x', 0); im.setAttribute('y', 0); im.setAttribute('width', w); im.setAttribute('height', h);
    im.setAttribute('href', map(w, h, r, bez));
    f.lastChild.setAttribute('scale', Math.min(64, bez * 2.4));
  }
  const timers = new WeakMap();
  const ro = new ResizeObserver(es => es.forEach(e => { clearTimeout(timers.get(e.target)); timers.set(e.target, setTimeout(() => build(e.target), 80)); }));
  document.querySelectorAll('.glass').forEach(el => ro.observe(el));
  window.liquidGlass = el => ro.observe(el);
})();
