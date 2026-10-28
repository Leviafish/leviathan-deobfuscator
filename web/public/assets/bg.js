(() => {
  const canvas = document.getElementById("bg");
  if (!canvas) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const ctx = canvas.getContext("2d", { alpha: true });
  const PERF = window.PERF || { lite: false, mobile: false, dpr: () => 1, fps: 30 };

  let W = 0, H = 0, dpr = 1, running = true, last = 0, nodes = [], pulses = [];
  const pointer = { x: -9999, y: -9999 };

  const CFG = PERF.lite
    ? { density: 14000, maxDist: 120, speed: 0.22, nodeR: 1.1, linkAlpha: 0.11, pulses: false }
    : { density: 9000, maxDist: 150, speed: 0.35, nodeR: 1.4, linkAlpha: 0.14, pulses: true };

  function resize() {
    W = innerWidth; H = innerHeight;
    dpr = PERF.dpr(W, H, PERF.lite ? 1.15 : 1.6);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(110, Math.floor((W * H) / CFG.density));
    nodes = new Array(count).fill(0).map(() => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * CFG.speed,
      vy: (Math.random() - 0.5) * CFG.speed,
      r: CFG.nodeR * (0.6 + Math.random() * 0.8),
    }));
  }

  function spawnPulse() {
    if (!CFG.pulses || pulses.length > 4) return;
    pulses.push({ x: Math.random() * W, y: Math.random() * H, r: 0, a: 0.5 });
  }

  function tick(t) {
    if (!running) { last = t; requestAnimationFrame(tick); return; }
    const interval = 1000 / PERF.fps;
    if (t - last < interval) { requestAnimationFrame(tick); return; }
    const dt = Math.min(3, (t - last) / interval);
    last = t;

    ctx.clearRect(0, 0, W, H);

    for (const p of pulses) {
      p.r += 2.2 * dt; p.a *= 0.985;
      if (p.a < 0.02) { p.dead = true; continue; }
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, "rgba(139,92,246,0)");
      g.addColorStop(0.75, "rgba(139,92,246," + (p.a * 0.06).toFixed(4) + ")");
      g.addColorStop(1, "rgba(139,92,246,0)");
      ctx.fillStyle = g;
      ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    pulses = pulses.filter((p) => !p.dead);
    if (CFG.pulses && Math.random() < 0.012) spawnPulse();

    for (const n of nodes) {
      n.x += n.vx * dt; n.y += n.vy * dt;
      if (n.x < -20) n.x = W + 20; else if (n.x > W + 20) n.x = -20;
      if (n.y < -20) n.y = H + 20; else if (n.y > H + 20) n.y = -20;
      const dx = n.x - pointer.x, dy = n.y - pointer.y;
      const pd = dx * dx + dy * dy;
      if (pd < 120 * 120) {
        const f = (120 - Math.sqrt(pd)) / 120;
        n.x += (dx / (Math.sqrt(pd) + 0.01)) * f * 1.4 * dt;
        n.y += (dy / (Math.sqrt(pd) + 0.01)) * f * 1.4 * dt;
      }
    }

    const maxD = CFG.maxDist, maxD2 = maxD * maxD;
    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < maxD2) {
          const alpha = (1 - Math.sqrt(d2) / maxD) * CFG.linkAlpha;
          ctx.strokeStyle = "rgba(139,92,246," + alpha.toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }

    for (const n of nodes) {
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, 6.2832);
      ctx.fillStyle = "rgba(103,232,249,0.5)";
      ctx.fill();
    }

    requestAnimationFrame(tick);
  }

  addEventListener("resize", resize, { passive: true });
  addEventListener("pointermove", (e) => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
  addEventListener("pointerleave", () => { pointer.x = pointer.y = -9999; }, { passive: true });
  document.addEventListener("visibilitychange", () => { running = !document.hidden; });

  resize();
  requestAnimationFrame(tick);
})();
