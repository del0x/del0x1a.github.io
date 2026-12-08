// Header mark: a tiny dithered sun whose corona shimmers slowly.
// Clicking it pauses or resumes all motion (shared with the homepage solar system).
(() => {
  const button = document.querySelector('.sun-mark');
  const canvas = document.getElementById('sun-mark');
  if (!button || !canvas) return;

  const STORAGE_KEY = 'motionPaused';
  const ctx = canvas.getContext('2d');
  const S = canvas.width;
  const C = S / 2;
  const frame = ctx.createImageData(S, S);
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  const threshold = (x, y) => BAYER[((y & 3) << 2) | (x & 3)];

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

  let ink = [0, 0, 0];
  let accent = [155, 92, 255];
  let t = 0;

  function render() {
    const data = frame.data;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const dx = x + 0.5 - C;
        const dy = y + 0.5 - C;
        const r = Math.hypot(dx, dy);
        let rgb = null;
        if (r <= 4.5) {
          rgb = accent;
        } else if (r <= 5.5) {
          rgb = ink;
        } else if (r <= 11.5) {
          const falloff = 1 - (r - 5.5) / 6;
          const shimmer = 0.68 + 0.32 * Math.sin(7 * Math.atan2(dy, dx) + t * 0.9);
          if (falloff ** 1.5 * shimmer > threshold(x, y) * 0.95) rgb = accent;
        }
        const o = (y * S + x) * 4;
        if (rgb) {
          data[o] = rgb[0];
          data[o + 1] = rgb[1];
          data[o + 2] = rgb[2];
          data[o + 3] = 255;
        } else {
          data[o + 3] = 0;
        }
      }
    }
    ctx.putImageData(frame, 0, 0);
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isPaused = () => reducedMotion || sessionStorage.getItem(STORAGE_KEY) === 'true';
  const syncPressed = () => button.setAttribute('aria-pressed', String(isPaused()));

  function refreshTheme() {
    ink = readColor('--ink');
    accent = readColor('--accent');
    render();
  }

  button.addEventListener('click', () => {
    sessionStorage.setItem(STORAGE_KEY, String(sessionStorage.getItem(STORAGE_KEY) !== 'true'));
    syncPressed();
  });

  const FRAME_MS = 1000 / 12;
  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    if (isPaused() || now - last < FRAME_MS) return;
    t += Math.min((now - last) / 1000, 0.25);
    last = now;
    render();
  }

  new MutationObserver(refreshTheme).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', refreshTheme);

  syncPressed();
  refreshTheme();
  requestAnimationFrame(loop);
})();
