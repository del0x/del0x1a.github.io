// Evangelion UI-inspired beveled digits, without a React runtime.
(() => {
  const death = 3734726400000;
  const timer = document.getElementById("timer");
  const status = document.getElementById("clock-status");
  const ns = "http://www.w3.org/2000/svg";
  const masks = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
  const shapes = [
    "10,3 46,3 39,12 17,12",
    "49,6 53,12 53,43 46,48 40,41 40,17",
    "46,52 53,57 53,88 49,94 40,83 40,59",
    "17,88 39,88 46,97 10,97",
    "7,52 16,59 16,83 7,94 3,88 3,57",
    "7,6 16,17 16,41 10,48 3,43 3,12",
    "10,50 18,44 38,44 46,50 38,56 18,56",
  ];
  const displays = ["days", "hours", "minutes", "seconds"].map(unit => ({
    svg: timer.querySelector(`[data-unit="${unit}"]`),
    digits: [],
    value: "",
  }));
  let interval;

  function render(display, value) {
    if (display.value === value) return;
    if (display.digits.length !== value.length) {
      display.svg.replaceChildren();
      display.digits = [];
      display.svg.setAttribute("viewBox", `0 0 ${value.length * 64} 104`);
      for (let i = 0; i < value.length; i++) {
        const group = document.createElementNS(ns, "g");
        group.setAttribute("transform", `translate(${i * 64 + 9}, 2) skewX(-5)`);
        const segments = shapes.map(points => {
          const polygon = document.createElementNS(ns, "polygon");
          polygon.setAttribute("points", points);
          group.append(polygon);
          return polygon;
        });
        display.svg.append(group);
        display.digits.push(segments);
      }
    }
    for (let i = 0; i < value.length; i++) {
      const mask = masks[Number(value[i])];
      display.digits[i].forEach((segment, bit) => {
        segment.setAttribute("class", mask & (1 << bit) ? "segment-on" : "segment-off");
      });
    }
    display.value = value;
  }

  function tick() {
    const remaining = Math.max(0, Math.ceil((death - Date.now()) / 1000));
    const days = Math.floor(remaining / 86400);
    const hours = Math.floor(remaining / 3600) % 24;
    const minutes = Math.floor(remaining / 60) % 60;
    const seconds = remaining % 60;
    const values = [String(days).padStart(5, "0"), ...[hours, minutes, seconds].map(n => String(n).padStart(2, "0"))];
    displays.forEach((display, i) => render(display, values[i]));
    timer.setAttribute("aria-label", remaining
      ? `${days} days, ${hours} hours, ${minutes} minutes, ${seconds} seconds remaining`
      : "TIME HAS RUN OUT");
    status.textContent = remaining ? "INTERNAL RESERVE" : "TIME HAS RUN OUT";
    if (!remaining) clearInterval(interval);
    return remaining;
  }

  if (tick()) interval = setInterval(tick, 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
})();