/* =========================================================
   CodeBuddy Hero — interactive ecosystem
   - Draws SVG connection lines from the core to each card
   - Animates traveling light particles along active connection
   - Cycles a highlighted card every few seconds
   - Subtle mouse parallax on the ecosystem
   - Background canvas particles
   ========================================================= */
(() => {
  const ecosystem = document.getElementById("ecosystem");
  const linesSvg  = document.getElementById("lines");
  const core      = document.getElementById("core");
  const canvas    = document.getElementById("particles");
  const cards     = Array.from(document.querySelectorAll(".card"));
  if (!ecosystem || !linesSvg || !core || !canvas) return;
  const SVG_NS = "http://www.w3.org/2000/svg";
  let bounds, coreCenter;
  const lineByKey = new Map();
  /* ---------------- Layout / lines ---------------- */
  function centerOf(el) {
    const b = el.getBoundingClientRect();
    const p = ecosystem.getBoundingClientRect();
    return { x: b.left - p.left + b.width / 2, y: b.top - p.top + b.height / 2 };
  }
  function buildLines() {
    bounds = ecosystem.getBoundingClientRect();
    linesSvg.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
    linesSvg.innerHTML = "";
    lineByKey.clear();
    coreCenter = centerOf(core);
    cards.forEach((card) => {
      const c = centerOf(card);
      const key = card.dataset.key;
      // subtle curved path using a quadratic control point
      const mx = (coreCenter.x + c.x) / 2;
      const my = (coreCenter.y + c.y) / 2;
      const dx = c.x - coreCenter.x;
      const dy = c.y - coreCenter.y;
      const off = 40;
      const cx = mx + (-dy / Math.hypot(dx, dy)) * off * 0.3;
      const cy = my + (dx / Math.hypot(dx, dy)) * off * 0.3;
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", `M ${coreCenter.x} ${coreCenter.y} Q ${cx} ${cy} ${c.x} ${c.y}`);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "rgba(34,192,122,0.18)");
      path.setAttribute("stroke-width", "1");
      path.setAttribute("stroke-linecap", "round");
      linesSvg.appendChild(path);
      // dot travelling along the path when active
      const dot = document.createElementNS(SVG_NS, "circle");
      dot.setAttribute("r", "3");
      dot.setAttribute("fill", "#7bf0b8");
      dot.setAttribute("opacity", "0");
      dot.style.filter = "drop-shadow(0 0 6px rgba(123,240,184,0.9))";
      linesSvg.appendChild(dot);
      lineByKey.set(key, { path, dot });
    });
  }
  /* ---------------- Cycle active card ---------------- */
  const cycleOrder = [
    "crm", "booking", "payments", "customers",
    "projects", "manufacturing", "analytics",
    "dashboards", "invoices", "inventory",
    "mobile", "workflow"
  ];
  let cycleIdx = 0;
  let travelRAF = null;
  function activate(key) {
    cards.forEach((c) => c.classList.toggle("is-active", c.dataset.key === key));
    lineByKey.forEach((v, k) => {
      const active = k === key;
      v.path.setAttribute("stroke", active ? "rgba(34,192,122,0.9)" : "rgba(34,192,122,0.18)");
      v.path.setAttribute("stroke-width", active ? "1.6" : "1");
    });
    travelLight(key);
  }
  function travelLight(key) {
    const entry = lineByKey.get(key);
    if (!entry) return;
    const { path, dot } = entry;
    const total = path.getTotalLength();
    const start = performance.now();
    const duration = 1100;
    cancelAnimationFrame(travelRAF);
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const p = path.getPointAtLength(eased * total);
      dot.setAttribute("cx", p.x);
      dot.setAttribute("cy", p.y);
      dot.setAttribute("opacity", (1 - Math.pow(t, 2)).toFixed(3));
      if (t < 1) travelRAF = requestAnimationFrame(tick);
    }
    travelRAF = requestAnimationFrame(tick);
  }
  let cycleTimer;
  function startCycle() {
    clearInterval(cycleTimer);
    activate(cycleOrder[cycleIdx]);
    cycleTimer = setInterval(() => {
      cycleIdx = (cycleIdx + 1) % cycleOrder.length;
      activate(cycleOrder[cycleIdx]);
    }, 2400);
  }
  // Hover locks the highlight briefly
  cards.forEach((card) => {
    card.addEventListener("mouseenter", () => {
      clearInterval(cycleTimer);
      activate(card.dataset.key);
    });
    card.addEventListener("mouseleave", () => {
      cycleIdx = cycleOrder.indexOf(card.dataset.key);
      if (cycleIdx < 0) cycleIdx = 0;
      startCycle();
    });
  });
  /* ---------------- Parallax ---------------- */
  let mx = 0, my = 0, tx = 0, ty = 0;
  ecosystem.addEventListener("mousemove", (e) => {
    const r = ecosystem.getBoundingClientRect();
    mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    my = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  ecosystem.addEventListener("mouseleave", () => { mx = 0; my = 0; });
  function parallaxLoop() {
    tx += (mx - tx) * 0.06;
    ty += (my - ty) * 0.06;
    cards.forEach((card, i) => {
      const depth = 6 + (i % 4) * 2;
      card.style.setProperty("--px", `${tx * depth}px`);
      card.style.setProperty("--py", `${ty * depth}px`);
      card.style.translate = `${tx * depth}px ${ty * depth}px`;
    });
    core.style.translate = `${tx * -4}px ${ty * -4}px`;
    requestAnimationFrame(parallaxLoop);
  }
  parallaxLoop();
  /* ---------------- Background canvas particles ---------------- */
  const ctx = canvas.getContext("2d");
  let particles = [];
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  function sizeCanvas() {
    const r = ecosystem.getBoundingClientRect();
    canvas.width = r.width * dpr;
    canvas.height = r.height * dpr;
    canvas.style.width = r.width + "px";
    canvas.style.height = r.height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function seedParticles() {
    const r = ecosystem.getBoundingClientRect();
    const count = Math.min(70, Math.floor((r.width * r.height) / 14000));
    particles = new Array(count).fill(0).map(() => ({
      x: Math.random() * r.width,
      y: Math.random() * r.height,
      r: Math.random() * 1.4 + 0.3,
      vx: (Math.random() - 0.5) * 0.15,
      vy: (Math.random() - 0.5) * 0.15,
      a: Math.random() * 0.5 + 0.15,
    }));
  }
  function drawParticles() {
    const r = ecosystem.getBoundingClientRect();
    ctx.clearRect(0, 0, r.width, r.height);
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = r.width; if (p.x > r.width) p.x = 0;
      if (p.y < 0) p.y = r.height; if (p.y > r.height) p.y = 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(123, 240, 184, ${p.a})`;
      ctx.fill();
    }
    requestAnimationFrame(drawParticles);
  }
  /* ---------------- Init & resize ---------------- */
  function init() {
    sizeCanvas();
    seedParticles();
    buildLines();
    startCycle();
    drawParticles();
  }
  let rTO;
  window.addEventListener("resize", () => {
    clearTimeout(rTO);
    rTO = setTimeout(() => {
      sizeCanvas();
      seedParticles();
      buildLines();
      activate(cycleOrder[cycleIdx]);
    }, 120);
  });
  // Wait for fonts to settle so layout is stable
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(init);
  } else {
    window.addEventListener("load", init);
  }
})();
