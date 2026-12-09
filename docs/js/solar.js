// A dithered solar system driven by a tiny rolling cat.
(() => {
  const canvas = document.getElementById('solar');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const CX = W / 2;
  const CY = 62;
  const TILT = 0.38;
  const DEPTH = Math.sqrt(1 - TILT * TILT);
  const TAU = Math.PI * 2;
  const CLEAR = 0, INK = 1, ACCENT = 2, COOL = 3, DIM = 4, BACKGROUND = 5;

  const buf = new Uint8Array(W * H);
  const frame = ctx.createImageData(W, H);
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  const threshold = (x, y) => BAYER[((y & 3) << 2) | (x & 3)];
  const clamp01 = v => Math.max(0, Math.min(1, v));

  // The original cat-roll.gif has twelve 150 ms frames. Its sprite strip lets
  // the cat, drive belt, and planets share the same pausable clock.
  const CAT_FRAMES = 12;
  const TILE_W = 24, TILE_H = 18;
  // A cat lying flat like a loaf, drawn directly in palette codes:
  // o outline, F dithered fur, e eye, w white fur, p nose.
  const REST_CAT = [".............o......o.", "............oFo....oFo", "............oooooooooo", "............oFFFFFFFFo", ".ooooooooooooFeFFFFeFo", ".oFFFFFFFFFFFFFwppwFFo", "ooFFFFFFFFFFFFFFwwFFFo", "ooFFFFFFFFFFFFFFFFFFFo", "ooFFFFFFFFFFFFFFFFFFFo", ".oFFFFFFFFFFFFFwwwwwwo", ".ooooooooooooooooooooo"];
  const CAT_FRAME_SECONDS = 0.15;
  const CAT_CYCLE = CAT_FRAMES * CAT_FRAME_SECONDS;
  const cat = new Image();
  const catSprite = document.createElement('canvas');
  catSprite.width = (CAT_FRAMES + 1) * TILE_W;
  catSprite.height = TILE_H;
  const catCtx = catSprite.getContext('2d');
  let catPixels;
  let catMask;

  function tintCat() {
    if (!catPixels) return;
    const data = catPixels.data;
    for (let i = 0; i < catMask.length; i++) {
      const color = catMask[i];
      const o = i * 4;
      data[o + 3] = color === CLEAR ? 0 : 255;
      if (color === CLEAR) continue;
      const rgb = palette[color];
      data[o] = rgb[0];
      data[o + 1] = rgb[1];
      data[o + 2] = rgb[2];
    }
    catCtx.putImageData(catPixels, 0, 0);
  }

  function prepareCat() {
    catCtx.drawImage(cat, 0, 0);
    catPixels = catCtx.getImageData(0, 0, catSprite.width, catSprite.height);
    const data = catPixels.data;
    catMask = new Uint8Array(catSprite.width * catSprite.height);
    for (let y = 0; y < catSprite.height; y++) {
      for (let x = 0; x < catSprite.width; x++) {
        const i = y * catSprite.width + x;
        const o = i * 4;
        if (data[o + 3] < 128) continue;
        const r = data[o], g = data[o + 1], b = data[o + 2];
        const edge = data[o - 1] < 128 || data[o + 7] < 128
          || data[o - catSprite.width * 4 + 3] < 128
          || data[o + catSprite.width * 4 + 3] < 128;
        const shade = 0.9 - 0.85 * (r + g + b) / 765;
        catMask[i] = r > g * 1.25 && r > b * 1.1 ? ACCENT
          : edge || shade > threshold(x, y) ? INK : BACKGROUND;
      }
    }
    const restX = CAT_FRAMES * TILE_W + 1, restY = TILE_H - REST_CAT.length;
    REST_CAT.forEach((row, ry) => [...row].forEach((c, rx) => {
      if (c === '.') return;
      const x = restX + rx, y = restY + ry;
      catMask[y * catSprite.width + x] = c === 'p' ? ACCENT
        : c === 'w' ? BACKGROUND
        : c === 'F' ? (0.7 > threshold(x, y) ? INK : CLEAR) : INK;
    }));
    tintCat();
    render();
  }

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

  function drawCatDrive(time) {
    if (!catPixels) return;
    const x = 180, y = 132, radius = 15;
    const angle = -TAU * time / CAT_CYCLE;

    ctx.strokeStyle = `rgb(${palette[DIM].join(',')})`;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(CX, CY + 10);
    ctx.lineTo(CX, y);
    ctx.moveTo(CX, y - 5);
    ctx.lineTo(x, y - radius);
    ctx.moveTo(CX, y + 5);
    ctx.lineTo(x, y + radius);
    ctx.stroke();

    // Moving belt teeth make the connection to the sun's axle visible.
    ctx.strokeStyle = `rgb(${palette[ACCENT].join(',')})`;
    ctx.setLineDash([2, 6]);
    ctx.lineDashOffset = -time / CAT_CYCLE * 24;
    ctx.beginPath();
    ctx.moveTo(CX, y - 5);
    ctx.lineTo(x, y - radius);
    ctx.lineTo(x, y + radius);
    ctx.lineTo(CX, y + 5);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = `rgb(${palette[INK].join(',')})`;
    ctx.globalAlpha = 0.08;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = `rgb(${palette[INK].join(',')})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.moveTo(CX + 5, y);
    ctx.arc(CX, y, 5, 0, TAU);
    for (let spoke = 0; spoke < 6; spoke++) {
      const a = angle + spoke * TAU / 6;
      ctx.moveTo(x + (radius - 3) * Math.cos(a), y + (radius - 3) * Math.sin(a));
      ctx.lineTo(x + radius * Math.cos(a), y + radius * Math.sin(a));
    }
    ctx.moveTo(CX - 4 * Math.cos(angle), y - 4 * Math.sin(angle));
    ctx.lineTo(CX + 4 * Math.cos(angle), y + 4 * Math.sin(angle));
    ctx.stroke();

    const paused = isPaused();
    const catFrame = paused ? CAT_FRAMES : Math.floor(time / CAT_FRAME_SECONDS) % CAT_FRAMES;
    if (paused) {
      // The resting cat lies on a short floor inside the wheel.
      ctx.strokeStyle = `rgb(${palette[INK].join(',')})`;
      ctx.beginPath();
      ctx.moveTo(x - 11, y + 9.5);
      ctx.lineTo(x + 11, y + 9.5);
      ctx.stroke();
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(catSprite, catFrame * TILE_W, 0, TILE_W, TILE_H, x - TILE_W / 2, y - TILE_H / 2, TILE_W, TILE_H);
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

  let palette;
  let t = 0;

  function render() {
    // Each roll gives the orbit a gentle push without ever reversing it.
    paintScene(20 + 2 * t - 0.18 * Math.sin(TAU * t / CAT_CYCLE));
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
    drawCatDrive(t);
  }

  function refreshTheme() {
    palette = [null, readColor('--ink'), readColor('--accent'), readColor('--cool'), readColor('--dim'), readColor('--bg')];
    tintCat();
    render();
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isPaused = () => reducedMotion.matches || sessionStorage.getItem('motionPaused') === 'true';
  const catButton = document.querySelector('.cat-toggle');
  const sunButton = document.querySelector('.sun-mark');
  function syncMotion() {
    const paused = isPaused();
    catButton.setAttribute('aria-pressed', String(paused));
    catButton.setAttribute('aria-label', paused ? 'Resume galaxy rotation' : 'Pause galaxy rotation');
    catButton.title = paused ? 'Wake the cat' : 'Let the cat rest';
    render();
  }
  catButton.addEventListener('click', () => sunButton.click());
  new MutationObserver(syncMotion).observe(sunButton, { attributes: true, attributeFilter: ['aria-pressed'] });
  reducedMotion.addEventListener('change', syncMotion);
  const FRAME_MS = 1000 / 12;
  let visible = true;
  let last = performance.now();

  function loop(now) {
    requestAnimationFrame(loop);
    if (!visible || isPaused()) {
      last = now;
      return;
    }
    if (now - last < FRAME_MS) return;
    t += Math.min((now - last) / 1000, 0.25);
    last = now;
    render();
  }

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(canvas);
  new MutationObserver(refreshTheme).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', refreshTheme);
  cat.addEventListener('load', prepareCat);
  cat.src = new URL('../images/cat-roll-sprite.png?v=pixel-3', document.currentScript.src).href;

  refreshTheme();
  syncMotion();
  requestAnimationFrame(loop);
})();
