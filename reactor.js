// J.A.R.V.I.S. — Motor ambiental de partículas holográficas, red neural y pulso 3D del reactor
(() => {
  const canvas = document.getElementById("hud-canvas");
  const shell = document.getElementById("app-shell");
  if (!canvas || !shell) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  let w = 0;
  let h = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let particles = [];
  let pulses = [];
  let nodes = [];

  function resize() {
    const rect = shell.getBoundingClientRect();
    w = Math.max(1, Math.round(rect.width));
    h = Math.max(1, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initEntities() {
    particles = Array.from({ length: 62 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.24,
      vy: -0.08 - Math.random() * 0.24,
      r: 0.7 + Math.random() * 1.9,
      gold: i % 3 === 0,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.025
    }));

    nodes = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.14,
      vy: (Math.random() - 0.5) * 0.14,
      gold: i % 4 === 0
    }));
  }

  function triggerPulse(normX = 0.78, normY = 0.16) {
    pulses.push({
      x: w * normX,
      y: h * normY,
      r: 12,
      maxR: Math.max(w, h) * 0.65,
      alpha: 0.78
    });

    for (let i = 0; i < 14; i++) {
      const ang = (Math.PI * 2 * i) / 14 + Math.random() * 0.2;
      const spd = 1.4 + Math.random() * 2.2;
      pulses.push({
        isSpark: true,
        x: w * normX,
        y: h * normY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1,
        gold: i % 2 === 0
      });
    }
  }

  window.jarvisFX = { pulse: triggerPulse };

  function frame() {
    ctx.clearRect(0, 0, w, h);
    const isLight = document.body.classList.contains("theme-light");
    const alphaScale = isLight ? 0.45 : 1;

    // Red neural sutil de fondo
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      a.x += a.vx;
      a.y += a.vy;
      if (a.x < 0 || a.x > w) a.vx *= -1;
      if (a.y < 0 || a.y > h) a.vy *= -1;

      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 118) {
          const op = (1 - dist / 118) * 0.16 * alphaScale;
          ctx.strokeStyle = a.gold
            ? `rgba(255,215,0,${op.toFixed(3)})`
            : `rgba(0,212,255,${op.toFixed(3)})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // Partículas flotantes azul eléctrico y dorado
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.phase += p.speed;
      if (p.y < -8) {
        p.y = h + 8;
        p.x = Math.random() * w;
      }
      if (p.x < -8) p.x = w + 8;
      if (p.x > w + 8) p.x = -8;

      const glow = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(p.phase))) * alphaScale;
      ctx.fillStyle = p.gold
        ? `rgba(255,215,0,${(glow * 0.78).toFixed(3)})`
        : `rgba(0,212,255,${(glow * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ondas y chispas de pulso al tocar el reactor
    for (let i = pulses.length - 1; i >= 0; i--) {
      const pu = pulses[i];
      if (pu.isSpark) {
        pu.x += pu.vx;
        pu.y += pu.vy;
        pu.vx *= 0.96;
        pu.vy *= 0.96;
        pu.life -= 0.025;
        if (pu.life <= 0) {
          pulses.splice(i, 1);
          continue;
        }
        ctx.fillStyle = pu.gold
          ? `rgba(255,215,0,${pu.life.toFixed(3)})`
          : `rgba(0,212,255,${pu.life.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pu.x, pu.y, 1.8 * pu.life + 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        pu.r += 7.5;
        pu.alpha -= 0.02;
        if (pu.alpha <= 0 || pu.r > pu.maxR) {
          pulses.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(0,212,255,${pu.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pu.x, pu.y, pu.r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255,215,0,${(pu.alpha * 0.55).toFixed(3)})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(pu.x, pu.y, pu.r * 0.86, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    if (!reduced) requestAnimationFrame(frame);
  }

  // Inclinación 3D sutil del reactor MK VII al mover el puntero
  const stage3d = document.querySelector(".arc-stage-3d");
  shell.addEventListener("pointermove", (e) => {
    if (!stage3d || reduced) return;
    const rect = shell.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    stage3d.style.transform = `rotateX(${(14 - ny * 22).toFixed(1)}deg) rotateY(${(-12 + nx * 24).toFixed(1)}deg)`;
  });

  shell.addEventListener("pointerleave", () => {
    if (stage3d) stage3d.style.transform = "rotateX(14deg) rotateY(-12deg)";
  });

  resize();
  initEntities();
  frame();
  window.addEventListener("resize", () => {
    resize();
    initEntities();
  });
})();
