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

  // ============================================================
  // REACTOR ARC MARK VII GIGANTE — Capas cacheadas 60fps (Azul & Oro)
  // ============================================================
  const rxCanvas = document.getElementById("big-reactor-canvas");
  const waveCanvas = document.getElementById("rx-wave-canvas");
  if (!rxCanvas) return;

  const rctx = rxCanvas.getContext("2d");
  if (!rctx) return;

  const TAU = Math.PI * 2;
  let rxListening = false;
  let rxShock = 0;
  let rxSize = 0;
  let rxDpr = Math.min(window.devicePixelRatio || 1, 2);
  let rxLayers = [];
  const rxSparks = [];

  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function drawStar(c, x, y, arm, thick, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(x, y - arm);
    c.lineTo(x + thick, y - thick);
    c.lineTo(x + arm, y);
    c.lineTo(x + thick, y + thick);
    c.lineTo(x, y + arm);
    c.lineTo(x - thick, y + thick);
    c.lineTo(x - arm, y);
    c.lineTo(x - thick, y - thick);
    c.closePath();
    c.fill();
  }

  function buildReactorLayer(px, idx) {
    const off = document.createElement("canvas");
    off.width = px;
    off.height = px;
    const c = off.getContext("2d");
    if (!c) return off;

    const cx = px / 2;
    const cy = px / 2;
    const R = px * 0.475;
    const rng = makeRng(idx === 0 ? 77113 : idx === 1 ? 42891 : 99317);

    const bands = idx === 0
      ? [0.97, 0.91, 0.85, 0.78]
      : idx === 1
        ? [0.73, 0.66, 0.59, 0.51]
        : [0.46, 0.39, 0.32];

    bands.forEach((bf, bi) => {
      const r = R * bf;
      const isGoldBand = (idx === 0 && bi === 1) || (idx === 1 && bi === 2) || (idx === 2 && bi === 0);

      // Base thin ring
      c.strokeStyle = isGoldBand
        ? "rgba(255,215,0,0.28)"
        : "rgba(0,212,255,0.26)";
      c.lineWidth = Math.max(1, px * 0.0022);
      c.beginPath();
      c.arc(cx, cy, r, 0, TAU);
      c.stroke();

      // Intricate circuit arc segments
      const segCount = 12 + Math.floor(rng() * 14);
      for (let i = 0; i < segCount; i++) {
        const a0 = (i / segCount) * TAU + rng() * 0.08;
        const span = (TAU / segCount) * (0.28 + rng() * 0.48);
        const gold = rng() < (isGoldBand ? 0.58 : 0.24);
        const alpha = 0.35 + rng() * 0.6;
        c.strokeStyle = gold
          ? `rgba(255, ${198 + Math.floor(rng() * 32)}, ${40 + Math.floor(rng() * 60)}, ${alpha.toFixed(2)})`
          : `rgba(${30 + Math.floor(rng() * 70)}, ${200 + Math.floor(rng() * 55)}, 255, ${alpha.toFixed(2)})`;
        c.lineWidth = Math.max(1, px * (0.0025 + rng() * 0.0048));
        c.beginPath();
        c.arc(cx, cy, r + (rng() - 0.5) * px * 0.012, a0, a0 + span);
        c.stroke();
      }

      // Radial technical ticks
      const ticks = 48 + Math.floor(rng() * 64);
      for (let t = 0; t < ticks; t++) {
        if (rng() < 0.28) continue;
        const ang = (t / ticks) * TAU;
        const inner = r - px * (0.008 + rng() * 0.018);
        const outer = r + px * (0.006 + rng() * 0.016);
        const gold = rng() < 0.28;
        c.strokeStyle = gold
          ? `rgba(255,215,0,${(0.28 + rng() * 0.52).toFixed(2)})`
          : `rgba(0,212,255,${(0.26 + rng() * 0.56).toFixed(2)})`;
        c.lineWidth = Math.max(0.8, px * (t % 4 === 0 ? 0.003 : 0.0017));
        c.beginPath();
        c.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
        c.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
        c.stroke();
      }

      // Circuit nodes & star glints
      const nodesCount = 8 + Math.floor(rng() * 10);
      for (let n = 0; n < nodesCount; n++) {
        const ang = rng() * TAU;
        const nr = r + (rng() - 0.5) * px * 0.02;
        const nx = cx + Math.cos(ang) * nr;
        const ny = cy + Math.sin(ang) * nr;
        if (rng() < 0.35) {
          drawStar(c, nx, ny, px * 0.014, px * 0.0022, rng() < 0.4 ? "rgba(255,224,110,0.85)" : "rgba(180,248,255,0.85)");
        } else {
          c.fillStyle = rng() < 0.4 ? "rgba(255,215,0,0.88)" : "rgba(110,236,255,0.88)";
          c.beginPath();
          c.arc(nx, ny, Math.max(1.2, px * 0.0042), 0, TAU);
          c.fill();
        }
      }
    });

    // Long radial bus lines on outer/mid layers
    const spokes = idx === 0 ? 16 : idx === 1 ? 12 : 8;
    for (let s = 0; s < spokes; s++) {
      const ang = (s / spokes) * TAU + (idx * Math.PI) / 16;
      const r0 = R * (idx === 0 ? 0.72 : idx === 1 ? 0.48 : 0.27);
      const r1 = R * (idx === 0 ? 0.99 : idx === 1 ? 0.76 : 0.5);
      c.strokeStyle = s % 3 === 0 ? "rgba(255,215,0,0.42)" : "rgba(0,212,255,0.34)";
      c.lineWidth = Math.max(0.9, px * 0.0024);
      c.beginPath();
      c.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      c.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      c.stroke();
    }

    return off;
  }

  function resizeBigReactor() {
    const parent = rxCanvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const s = Math.max(120, Math.round(Math.min(rect.width, rect.height || rect.width)));
    if (s === rxSize && rxLayers.length === 3) return;
    rxSize = s;
    rxDpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.round(rxSize * rxDpr);
    rxCanvas.width = px;
    rxCanvas.height = px;
    rxCanvas.style.width = rxSize + "px";
    rxCanvas.style.height = rxSize + "px";
    rctx.setTransform(1, 0, 0, 1, 0, 0);
    rxLayers = [
      buildReactorLayer(px, 0),
      buildReactorLayer(px, 1),
      buildReactorLayer(px, 2)
    ];
  }

  function triggerBigPulse() {
    rxShock = 1;
    const px = rxCanvas.width || 600;
    const cx = px / 2;
    const cy = px / 2;
    for (let i = 0; i < 22; i++) {
      const a = (TAU * i) / 22 + Math.random() * 0.2;
      const spd = (px * 0.004) + Math.random() * (px * 0.008);
      rxSparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        gold: i % 3 === 0
      });
    }
    triggerPulse(0.5, 0.44);
  }

  function drawBigReactor(timeSec) {
    if (!rxSize || rxLayers.length < 3) return;
    const px = rxCanvas.width;
    const cx = px / 2;
    const cy = px / 2;
    const R = px * 0.475;
    const boost = rxListening ? 1.55 : 1;
    const breath = 1 + Math.sin(timeSec * 2.2) * 0.018 + rxShock * 0.04;

    rctx.clearRect(0, 0, px, px);

    // Outer ambient cyan/gold halo
    const aura = rctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.05);
    aura.addColorStop(0, rxListening ? "rgba(180,250,255,0.48)" : "rgba(0,212,255,0.34)");
    aura.addColorStop(0.45, "rgba(0,180,255,0.12)");
    aura.addColorStop(0.75, "rgba(255,215,0,0.05)");
    aura.addColorStop(1, "rgba(0,0,0,0)");
    rctx.fillStyle = aura;
    rctx.fillRect(0, 0, px, px);

    // 3 counter-rotating cached holographic layers
    const speeds = [0.085 * boost, -0.145 * boost, 0.24 * boost];
    for (let i = 0; i < 3; i++) {
      rctx.save();
      rctx.translate(cx, cy);
      rctx.rotate(timeSec * speeds[i]);
      const sc = i === 2 ? breath : 1 + rxShock * 0.015 * (3 - i);
      rctx.scale(sc, sc);
      rctx.drawImage(rxLayers[i], -cx, -cy, px, px);
      rctx.restore();
    }

    // Crisp concentric inner rings
    const innerRings = [
      { r: 0.26, lw: 0.006, col: "rgba(0,212,255,0.9)" },
      { r: 0.225, lw: 0.004, col: "rgba(255,215,0,0.75)" },
      { r: 0.19, lw: 0.006, col: "rgba(170,245,255,0.92)" },
      { r: 0.155, lw: 0.005, col: "rgba(255,255,255,0.88)" }
    ];
    innerRings.forEach((ir) => {
      rctx.strokeStyle = ir.col;
      rctx.lineWidth = Math.max(1.2, px * ir.lw);
      rctx.beginPath();
      rctx.arc(cx, cy, R * ir.r * breath, 0, TAU);
      rctx.stroke();
    });

    // Crosshair lines across core
    rctx.strokeStyle = "rgba(160,244,255,0.45)";
    rctx.lineWidth = Math.max(0.8, px * 0.0022);
    rctx.beginPath();
    rctx.moveTo(cx - R * 0.34, cy);
    rctx.lineTo(cx + R * 0.34, cy);
    rctx.moveTo(cx, cy - R * 0.34);
    rctx.lineTo(cx, cy + R * 0.34);
    rctx.stroke();

    // Glowing white-cyan plasma core
    const core = rctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.24 * breath);
    core.addColorStop(0, "#FFFFFF");
    core.addColorStop(0.28, "#ECFDFF");
    core.addColorStop(0.55, rxListening ? "#4DF0FF" : "#00D4FF");
    core.addColorStop(0.82, "rgba(0,180,255,0.35)");
    core.addColorStop(1, "rgba(0,212,255,0)");
    rctx.fillStyle = core;
    rctx.beginPath();
    rctx.arc(cx, cy, R * 0.24 * breath, 0, TAU);
    rctx.fill();

    // Shockwave ring on tap
    if (rxShock > 0.01) {
      const sr = R * (0.2 + (1 - rxShock) * 0.85);
      rctx.strokeStyle = `rgba(0,212,255,${(rxShock * 0.9).toFixed(3)})`;
      rctx.lineWidth = Math.max(1.5, px * 0.007 * rxShock);
      rctx.beginPath();
      rctx.arc(cx, cy, sr, 0, TAU);
      rctx.stroke();

      rctx.strokeStyle = `rgba(255,215,0,${(rxShock * 0.65).toFixed(3)})`;
      rctx.lineWidth = Math.max(1, px * 0.004 * rxShock);
      rctx.beginPath();
      rctx.arc(cx, cy, sr * 0.9, 0, TAU);
      rctx.stroke();

      rxShock *= 0.91;
    } else {
      rxShock = 0;
    }

    // Energy sparks
    for (let i = rxSparks.length - 1; i >= 0; i--) {
      const sp = rxSparks[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vx *= 0.95;
      sp.vy *= 0.95;
      sp.life -= 0.028;
      if (sp.life <= 0) {
        rxSparks.splice(i, 1);
        continue;
      }
      rctx.fillStyle = sp.gold
        ? `rgba(255,215,0,${sp.life.toFixed(3)})`
        : `rgba(140,245,255,${sp.life.toFixed(3)})`;
      rctx.beginPath();
      rctx.arc(sp.x, sp.y, Math.max(1.2, px * 0.006 * sp.life), 0, TAU);
      rctx.fill();
    }
  }

  // Onda de voz compacta en la barra del Reactor
  const wctx = waveCanvas ? waveCanvas.getContext("2d") : null;
  function drawWave(timeSec) {
    if (!waveCanvas || !wctx) return;
    const wdpr = Math.min(window.devicePixelRatio || 1, 2);
    const rw = waveCanvas.clientWidth || 132;
    const rh = waveCanvas.clientHeight || 28;
    if (waveCanvas.width !== Math.round(rw * wdpr) || waveCanvas.height !== Math.round(rh * wdpr)) {
      waveCanvas.width = Math.round(rw * wdpr);
      waveCanvas.height = Math.round(rh * wdpr);
    }
    wctx.setTransform(wdpr, 0, 0, wdpr, 0, 0);
    wctx.clearRect(0, 0, rw, rh);

    const mid = rh / 2;
    const bars = 28;
    const gap = rw / (bars + 2);
    const ampScale = rxListening ? 0.95 : 0.48;

    // Baseline
    wctx.strokeStyle = "rgba(0,212,255,0.28)";
    wctx.lineWidth = 1;
    wctx.beginPath();
    wctx.moveTo(0, mid);
    wctx.lineTo(rw - 10, mid);
    wctx.stroke();

    for (let i = 0; i < bars; i++) {
      const env = Math.sin((i / (bars - 1)) * Math.PI);
      const v = Math.abs(Math.sin(timeSec * (rxListening ? 6.4 : 2.8) + i * 0.52) * Math.cos(timeSec * 1.9 - i * 0.25));
      const bh = Math.max(2, (2 + v * (rh * 0.85)) * env * ampScale);
      const x = gap * (i + 1);
      wctx.strokeStyle = i % 5 === 0
        ? "rgba(255,215,0,0.88)"
        : `rgba(${rxListening ? "150,248,255" : "0,212,255"},${(0.45 + 0.5 * env).toFixed(2)})`;
      wctx.lineWidth = 2;
      wctx.lineCap = "round";
      wctx.beginPath();
      wctx.moveTo(x, mid - bh / 2);
      wctx.lineTo(x, mid + bh / 2);
      wctx.stroke();
    }

    // Small star tip on the right
    drawStar(wctx, rw - 5, mid, 4, 0.9, rxListening ? "#FFD700" : "#9FF3FF");
  }

  function reactorLoop(ms) {
    const t = ms * 0.001;
    const rxSection = document.getElementById("reactor");
    if (rxSection && !rxSection.hidden) {
      if (!rxSize) resizeBigReactor();
      drawBigReactor(t);
      drawWave(t);
    }
    if (!reduced) requestAnimationFrame(reactorLoop);
  }

  window.jarvisFX = {
    pulse: triggerPulse,
    bigPulse: triggerBigPulse,
    resizeBigReactor,
    setListening: (on) => {
      rxListening = Boolean(on);
      const strip = document.getElementById("rx-listen-strip");
      const title = document.getElementById("rx-listen-title");
      const sub = document.getElementById("rx-listen-sub");
      const vbtn = document.getElementById("btn-rx-voice");
      if (strip) strip.dataset.mode = rxListening ? "listening" : "ready";
      if (title) title.textContent = rxListening ? "Listening..." : "En línea...";
      if (sub) {
        const name = (document.querySelector(".js-user-name")?.textContent || "Jacbil").trim();
        sub.textContent = rxListening ? `escuchando, señor ${name}.` : `hable ahora, señor ${name}.`;
      }
      if (vbtn) vbtn.classList.toggle("is-listening", rxListening);
    }
  };

  window.addEventListener("resize", resizeBigReactor);
  resizeBigReactor();
  drawBigReactor(0);
  drawWave(0);
  if (!reduced) requestAnimationFrame(reactorLoop);
})();
