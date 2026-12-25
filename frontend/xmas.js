"use strict";

// Christmas decorations: falling snow, Santa's fly-past and the countdown. The looks live in xmas.css.
// Like retro.js, nothing here touches the conversion flow.
(() => {
  const STORE_OFF = "ocrdesk.xmasOff";
  const PIXEL = 3; // screen pixels per snow pixel
  const FRAME_MS = 50; // 20 fps, plenty for 1998
  const AREA_PER_FLAKE = 1100; // in snow pixels
  const MAX_PILE = 6; // snow pixels lying on top of the taskbar
  const FIRST_SANTA_MS = 4000;
  const SANTA_GAP_MS = [45000, 90000];

  const root = document.documentElement;
  const toggle = document.querySelector("#xmas-toggle");
  const sleeps = document.querySelector("#xmas-sleeps");
  const taskbar = document.querySelector("#taskbar");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const isOn = () => root.classList.contains("xmas");

  // ---------- snow

  const canvas = document.createElement("canvas");
  canvas.className = "snow xmas-only";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  let flakes = [];
  let pile = [];
  let raf = 0;
  let last = 0;

  const newFlake = (y) => ({
    x: Math.random() * canvas.width,
    y,
    speed: 0.25 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
    big: Math.random() < 0.3,
  });

  function resize() {
    const w = Math.ceil(innerWidth / PIXEL);
    const h = Math.ceil((innerHeight - taskbar.offsetHeight) / PIXEL);
    if (w === canvas.width && h === canvas.height) return;
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = `${w * PIXEL}px`;
    canvas.style.height = `${h * PIXEL}px`;
    // Anchor to the taskbar, so rounding up to whole snow pixels overflows at the top.
    canvas.style.top = `${innerHeight - taskbar.offsetHeight - h * PIXEL}px`;
    pile = Array.from({ length: w }, (_, x) => pile[x] ?? 1);
    flakes = Array.from({ length: Math.round((w * h) / AREA_PER_FLAKE) }, () => newFlake(Math.random() * h));
    draw();
  }

  // A flake lands on the lowest of the columns around it, which keeps the drifts smooth.
  function land(x) {
    let low = x;
    for (const c of [x - 1, x + 1]) if (pile[c] < pile[low]) low = c;
    if (pile[low] < MAX_PILE) pile[low] += 1;
  }

  function step() {
    for (const f of flakes) {
      f.y += f.speed;
      f.phase += 0.05;
      f.x = (f.x + Math.sin(f.phase) * 0.25 + canvas.width) % canvas.width;
      const col = Math.floor(f.x);
      if (f.y >= canvas.height - pile[col]) {
        land(col);
        Object.assign(f, newFlake(-3));
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff";
    for (const f of flakes) {
      const x = Math.floor(f.x);
      const y = Math.floor(f.y);
      if (f.big) {
        ctx.fillRect(x - 1, y, 3, 1);
        ctx.fillRect(x, y - 1, 1, 3);
      } else {
        ctx.fillRect(x, y, 1, 1);
      }
    }
    pile.forEach((h, x) => ctx.fillRect(x, canvas.height - h, 1, h));
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < FRAME_MS || document.body.classList.contains("viewer-open")) return;
    last = now;
    step();
    draw();
  }

  // ---------- Santa

  let santaTimer = 0;

  function scheduleSanta(delay) {
    clearTimeout(santaTimer);
    const [lo, hi] = SANTA_GAP_MS;
    santaTimer = setTimeout(flySanta, delay ?? lo + Math.random() * (hi - lo));
  }

  function flySanta() {
    scheduleSanta();
    if (document.hidden || document.body.classList.contains("viewer-open") || document.querySelector(".santa")) return;
    const santa = document.createElement("div");
    santa.className = "santa xmas-only";
    santa.dataset.retro = "santa"; // retro.js opens his pop-up when he is clicked
    santa.setAttribute("aria-hidden", "true");
    for (const name of ["sleigh", "deer", "deer", "rudolph"]) {
      const part = document.createElement("i");
      part.className = name;
      santa.append(part);
    }
    santa.style.top = `${20 + Math.random() * Math.min(160, innerHeight / 4)}px`;
    santa.addEventListener("animationend", (e) => { if (e.target === santa) santa.remove(); });
    document.body.append(santa);
  }

  // ---------- countdown

  function countdown() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let xmas = new Date(now.getFullYear(), 11, 25);
    if (today > xmas) xmas = new Date(now.getFullYear() + 1, 11, 25);
    const days = Math.round((xmas - today) / 86400000); // rounded: daylight saving shifts the hour
    sleeps.textContent = days === 0 ? "IT'S TODAY!!!" : `${days} ${days === 1 ? "SLEEP" : "SLEEPS"} TO GO`;
  }

  // ---------- on/off

  function sync() {
    toggle.setAttribute("aria-checked", String(isOn()));
    cancelAnimationFrame(raf);
    clearTimeout(santaTimer);
    if (isOn() && !calm.matches) {
      raf = requestAnimationFrame(frame);
      scheduleSanta(FIRST_SANTA_MS);
    } else {
      document.querySelector(".santa")?.remove();
    }
  }

  toggle.addEventListener("click", () => {
    root.classList.toggle("xmas");
    try { localStorage.setItem(STORE_OFF, JSON.stringify(!isOn())); } catch { /* private mode etc. */ }
    sync();
  });

  try { if (localStorage.getItem(STORE_OFF) === "true") root.classList.remove("xmas"); } catch { /* private mode etc. */ }
  document.body.append(canvas);
  resize();
  addEventListener("resize", resize);
  calm.addEventListener("change", sync);
  countdown();
  setInterval(countdown, 60000);
  sync();
})();
