(() => {
  "use strict";
  // The lit grid behind the panels and the accent cursor trail.
  // prefs.js owns the preferences; this file only follows its root attributes.
  const root = document.documentElement;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  // Size and grid pitch of the wallpaper images, so beams run on their lines.
  const WALLPAPER = { width: 1344, height: 756, grid: 42 };
  let accent = "";
  const alpha = value => Math.round(Math.max(0, Math.min(1, value)) * 255).toString(16).padStart(2, "0");

  function layer(tag, name) {
    const node = document.createElement(tag);
    if (name) node.setAttribute(name, "");
    node.setAttribute("aria-hidden", "true");
    return node;
  }
  function fit(canvas, sharpness) {
    const ratio = Math.min(devicePixelRatio || 1, sharpness);
    const width = Math.round(innerWidth * ratio), height = Math.round(innerHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    const context = canvas.getContext("2d");
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, innerWidth, innerHeight);
    return context;
  }

  // Light beams and drifting particles, drawn at the display's refresh rate. Every
  // drawing repaints the full window, so it stops while the page is out of sight or,
  // if that setting is off, not focused.
  const backdrop = layer("div", "data-g24-backdrop");
  const scene = layer("canvas");
  backdrop.append(scene);
  let sceneFrame = 0, lastTime = 0;
  // The wallpaper is centered and scaled to cover, like CSS background-size.
  function gridLine(size, imageSize) {
    const scale = Math.max(innerWidth / WALLPAPER.width, innerHeight / WALLPAPER.height);
    const step = WALLPAPER.grid * scale, start = (size - imageSize * scale) / 2;
    const first = Math.ceil(-start / step), last = Math.floor((size - start) / step);
    return start + (first + Math.floor(Math.random() * (last - first + 1))) * step;
  }
  function spawnBeam(anywhere) {
    const horizontal = Math.random() > 0.45, direction = Math.random() > 0.5 ? 1 : -1;
    const span = horizontal ? innerWidth : innerHeight;
    return { horizontal, direction, length: 90 + Math.random() * 140, speed: 1.6 + Math.random() * 2.4, alpha: 0.28 + Math.random() * 0.42,
      line: horizontal ? gridLine(innerHeight, WALLPAPER.height) : gridLine(innerWidth, WALLPAPER.width),
      head: anywhere ? Math.random() * span : direction > 0 ? 0 : span };
  }
  let beams = [], particles = [];
  function populate() {
    beams = Array.from({ length: 11 }, () => spawnBeam(true));
    particles = Array.from({ length: 36 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      vx: (Math.random() - 0.5) * 0.35, vy: -0.15 - Math.random() * 0.4, size: 1.2 + Math.random() * 1.8, phase: Math.random() * 6.28 }));
  }
  function drawScene(time) {
    sceneFrame = requestAnimationFrame(drawScene);
    paint(time);
  }
  function paint(time) {
    const step = Math.max(0, Math.min(3, (time - lastTime) / 16.7));
    lastTime = time;
    const context = fit(scene, 1);
    beams.forEach((beam, index) => {
      beam.head += beam.speed * beam.direction * step;
      const tail = beam.head - beam.length * beam.direction;
      const at = position => beam.horizontal ? [position, beam.line] : [beam.line, position];
      const gradient = context.createLinearGradient(...at(tail), ...at(beam.head));
      gradient.addColorStop(0, accent + "00");
      gradient.addColorStop(1, accent + alpha(beam.alpha));
      context.strokeStyle = gradient;
      context.lineWidth = 1.5;
      context.beginPath(); context.moveTo(...at(tail)); context.lineTo(...at(beam.head)); context.stroke();
      const [x, y] = at(beam.head);
      context.fillStyle = accent + alpha(beam.alpha + 0.35);
      context.fillRect(x - 1.5, y - 1.5, 3, 3);
      const span = beam.horizontal ? innerWidth : innerHeight;
      if (beam.direction > 0 ? tail > span : tail < 0) beams[index] = spawnBeam(false);
    });
    for (const particle of particles) {
      particle.x = (particle.x + particle.vx * step + innerWidth) % innerWidth;
      particle.y = (particle.y + particle.vy * step + innerHeight) % innerHeight;
      particle.phase += 0.025 * step;
      context.fillStyle = accent + alpha(0.42 + 0.22 * Math.sin(particle.phase));
      context.fillRect(particle.x, particle.y, particle.size, particle.size);
    }
  }

  // Accent pointer trail and click ripples. The loop stops once they fade.
  const trail = layer("canvas", "data-g24-trail");
  let points = [], ripples = [], trailFrame = 0, trailTime = 0;
  function drawTrail(time) {
    const step = Math.max(0, Math.min(3, (time - trailTime) / 16.7));
    trailTime = time;
    const context = fit(trail, 2);
    points = points.filter(point => (point.life -= 0.055 * step) > 0);
    ripples = ripples.filter(ripple => (ripple.life -= 0.055 * step) > 0);
    context.lineCap = "round";
    for (let index = 1; index < points.length; index++) {
      const from = points[index - 1], to = points[index], weight = index / points.length;
      for (const [width, strength] of [[10, 0.26], [3.2, 0.85]]) {
        context.strokeStyle = accent + alpha(weight * to.life * strength);
        context.lineWidth = Math.max(1, weight * width);
        context.beginPath(); context.moveTo(from.x, from.y); context.lineTo(to.x, to.y); context.stroke();
      }
    }
    for (const ripple of ripples) {
      const radius = 4 + (1 - ripple.life) * 47;
      context.strokeStyle = accent + alpha(ripple.life * 0.85);
      context.lineWidth = 1.4;
      context.strokeRect(ripple.x - radius, ripple.y - radius, radius * 2, radius * 2);
    }
    trailFrame = points.length || ripples.length ? requestAnimationFrame(drawTrail) : 0;
  }
  function track(list, event) {
    if (!trail.isConnected || event.pointerType !== "mouse") return;
    list.push({ x: event.clientX, y: event.clientY, life: 1 });
    if (points.length > 26) points.shift();
    if (!trailFrame) { trailTime = performance.now(); trailFrame = requestAnimationFrame(drawTrail); }
  }
  addEventListener("pointermove", event => track(points, event), { passive: true, capture: true });
  addEventListener("pointerdown", event => track(ripples, event), { passive: true, capture: true });

  // Both layers sit beside <body>, outside the page Gmail renders and replaces.
  function place(node, wanted) {
    if (!wanted) node.remove();
    else if (!node.isConnected) root.append(node);
  }
  function sync() {
    // Without an accent the stylesheet has not arrived yet; load runs this again.
    const active = root.hasAttribute("data-g24") && accent !== "";
    const animate = active && root.hasAttribute("data-g24-motion") && !reducedMotion.matches;
    place(backdrop, active);
    place(trail, active && root.hasAttribute("data-g24-cursor") && !reducedMotion.matches);
    scene.hidden = !animate;
    const visible = animate && !document.hidden;
    const running = visible && (root.hasAttribute("data-g24-unfocused") || document.hasFocus());
    backdrop.toggleAttribute("data-paused", !running);
    if (visible && !beams.length) populate();
    if (!running) {
      // A hidden page holds its next frame back; left alone, it would start a second loop.
      cancelAnimationFrame(sceneFrame); sceneFrame = 0;
      // Hold a still frame, so the lights are there and in the current accent.
      if (visible) { lastTime = performance.now(); paint(lastTime); }
    } else if (!sceneFrame) {
      lastTime = performance.now();
      sceneFrame = requestAnimationFrame(drawScene);
    }
  }
  function restyle() {
    const value = getComputedStyle(root).getPropertyValue("--g24-accent").trim();
    if (/^#[0-9a-f]{6}$/i.test(value) && value !== accent) {
      accent = value;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 28 28"><path d="M2 2v22l6.5-5.8L13 26l3.4-1.8-4.5-7.7H21z" fill="#0c0c0c" stroke="${accent}" stroke-width="1.8"/><path d="M4.5 6.2v12.2l3.9-3.6h6.8z" fill="${accent}" opacity=".26"/></svg>`;
      root.style.setProperty("--g24-pointer", `url("data:image/svg+xml,${encodeURIComponent(svg)}") 2 2, auto`);
    }
    sync();
  }
  new MutationObserver(restyle).observe(root, { attributes: true,
    attributeFilter: ["data-g24", "data-g24-accent", "data-g24-motion", "data-g24-unfocused", "data-g24-cursor"] });
  addEventListener("focus", sync);
  addEventListener("blur", sync);
  document.addEventListener("visibilitychange", sync);
  addEventListener("resize", () => { if (beams.length) { populate(); sync(); } });
  reducedMotion.addEventListener("change", sync);
  addEventListener("load", restyle);
  restyle();
})();
