// A slowly rotating, ordered-dithered solar system drawn at low resolution.
(() => {
  const canvas = document.getElementById('solar');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const CX = W / 2;
  const CY = H / 2;
  const TILT = 0.38;
  const DEPTH = Math.sqrt(1 - TILT * TILT);
  const TAU = Math.PI * 2;
  const CLEAR = 0, INK = 1, ACCENT = 2, COOL = 3, DIM = 4;

  const buf = new Uint8Array(W * H);
  const frame = ctx.createImageData(W, H);
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  const threshold = (x, y) => BAYER[((y & 3) << 2) | (x & 3)];
  const clamp01 = v => Math.max(0, Math.min(1, v));

  function put(x, y, color) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && x < W && y >= 0 && y < H) buf[y * W + x] = color;
  }

  const PLANETS = [
    { rx: 24, r: 1.6, phase: 0.6 },
    { rx: 33, r: 2.6, phase: 4.1 },
    { rx: 43, r: 3.0, phase: 2.4, color: ACCENT, moon: true },
    { rx: 53, r: 2.2, phase: 5.4 },
    { rx: 68, r: 6.0, phase: 1.3, bands: 0.2 },
    { rx: 84, r: 4.4, phase: 3.3, bands: 0.1, ring: true },
    { rx: 95, r: 3.0, phase: 0.2, color: COOL },
    { rx: 104, r: 3.0, phase: 2.0, color: COOL },
  ].map(p => ({ ...p, period: 36 * Math.pow(p.rx / 24, 1.5) }));

  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const STARS = Array.from({ length: 80 }, () => ({
    x: Math.floor(rand() * W),
    y: Math.floor(rand() * H),
    k: Math.floor(rand() * 5),
  }));

  function drawRing(cx, cy, front) {
    const rx = 9.5;
    const ry = 2.6;
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if ((dy >= 0) !== front) continue;
        const e = (dx / rx) ** 2 + (dy / ry) ** 2;
        if (e <= 1 && e >= 0.42 && !(e > 0.66 && e < 0.72) && ((x + y) & 1) === 0) put(x, y, INK);
      }
    }
  }

  function drawBody(cx, cy, r, angle, color, bands) {
    // Light travels from the sun to the planet in its tilted orbital plane.
    let lx = -Math.cos(angle);
    let ly = -Math.sin(angle) * TILT;
    let lz = -Math.sin(angle) * DEPTH;
    const length = Math.hypot(lx, ly, lz);
    lx /= length;
    ly /= length;
    lz /= length;

    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) {
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const d = Math.hypot(dx, dy);
        if (d > r + 0.3) continue;
        buf[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))] = CLEAR;
        if (d > r - 0.8) {
          put(x, y, color);
          continue;
        }
        const nx = dx / r;
        const ny = dy / r;
        const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        let dark = 1 - clamp01(nx * lx + ny * ly + nz * lz);
        if (bands) dark += bands * Math.sin(ny * 8 + 1);
        if (dark > threshold(x, y)) put(x, y, color);
      }
    }
  }

  function drawSun(t) {
    for (let y = Math.floor(CY - 22); y <= Math.ceil(CY + 22); y++) {
      for (let x = Math.floor(CX - 22); x <= Math.ceil(CX + 22); x++) {
        const dx = x + 0.5 - CX;
        const dy = y + 0.5 - CY;
        const r = Math.hypot(dx, dy);
        if (r <= 8) put(x, y, ACCENT);
        else if (r <= 9) put(x, y, INK);
        else if (r <= 21) {
          const falloff = 1 - (r - 9) / 12;
          const shimmer = 0.68 + 0.32 * Math.sin(7 * Math.atan2(dy, dx) + t * 0.35);
          if (falloff ** 1.6 * shimmer > threshold(x, y) * 0.95) put(x, y, ACCENT);
        }
      }
    }
  }

  function drawPlanet(p, t) {
    const angle = p.phase + (TAU * t) / p.period;
    const x = CX + p.rx * Math.cos(angle);
    const y = CY + p.rx * TILT * Math.sin(angle);
    if (p.ring) drawRing(x, y, false);
    drawBody(x, y, p.r, angle, p.color || INK, p.bands);
    if (p.ring) drawRing(x, y, true);
    if (p.moon) {
      const moonAngle = (TAU * t) / 9;
      put(x + 7 * Math.cos(moonAngle), y + 2.8 * Math.sin(moonAngle), INK);
      put(x + 7 * Math.cos(moonAngle) + 1, y + 2.8 * Math.sin(moonAngle), INK);
    }
  }

  function paintScene(t) {
    buf.fill(CLEAR);
    for (const star of STARS) {
      if ((star.k + Math.floor(t / 3)) % 5 !== 0) put(star.x, star.y, star.k % 2 ? INK : DIM);
    }
    for (const p of PLANETS) {
      for (let s = 0; s < 1440; s += 4) {
        const a = (s / 1440) * TAU;
        put(CX + p.rx * Math.cos(a), CY + p.rx * TILT * Math.sin(a), DIM);
      }
    }
    const angleOf = p => p.phase + (TAU * t) / p.period;
    PLANETS.filter(p => Math.sin(angleOf(p)) < 0).forEach(p => drawPlanet(p, t));
    drawSun(t);
    PLANETS.filter(p => Math.sin(angleOf(p)) >= 0).forEach(p => drawPlanet(p, t));
  }

  const probe = document.createElement('canvas');
  probe.width = probe.height = 1;
  const probeCtx = probe.getContext('2d', { willReadFrequently: true });
  function readColor(name) {
    probeCtx.clearRect(0, 0, 1, 1);
    probeCtx.fillStyle = getComputedStyle(document.body).getPropertyValue(name).trim() || '#000';
    probeCtx.fillRect(0, 0, 1, 1);
    const d = probeCtx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  }

  let palette = [null, [0, 0, 0], [155, 92, 255], [92, 214, 230], [120, 120, 120]];
  let t = 20;

  function render() {
    paintScene(t);
    const data = frame.data;
    for (let i = 0; i < buf.length; i++) {
      const color = buf[i];
      const o = i * 4;
      if (color === CLEAR) {
        data[o + 3] = 0;
      } else {
        const rgb = palette[color];
        data[o] = rgb[0];
        data[o + 1] = rgb[1];
        data[o + 2] = rgb[2];
        data[o + 3] = 255;
      }
    }
    ctx.putImageData(frame, 0, 0);
  }

  function refreshTheme() {
    palette = [null, readColor('--ink'), readColor('--accent'), readColor('--cool'), readColor('--dim')];
    render();
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isPaused = () => reducedMotion || sessionStorage.getItem('motionPaused') === 'true';
  const FRAME_MS = 1000 / 12;
  let visible = true;
  let last = performance.now();

  function loop(now) {
    requestAnimationFrame(loop);
    if (!visible || isPaused() || now - last < FRAME_MS) return;
    t += Math.min((now - last) / 1000, 0.25);
    last = now;
    render();
  }

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(canvas);
  new MutationObserver(refreshTheme).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', refreshTheme);

  refreshTheme();
  requestAnimationFrame(loop);
})();
