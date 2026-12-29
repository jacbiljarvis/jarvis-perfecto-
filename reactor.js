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
  // REACTOR ARC MARK VII GIGANTE — Engine exacto de la referencia
  // Capas cacheadas de circuitos ortogonales azules/dorados + mini reactor + onda 46 barras
  // ============================================================
  const rxSection = document.getElementById("reactor");
  const rxCanvas = document.getElementById("big-reactor-canvas");
  const rxTrigger = document.getElementById("big-reactor-trigger");
  const rxMiniCanvas = document.getElementById("rx-mini-arc-canvas");
  const rxWaveCanvas = document.getElementById("rx-wave-canvas");
  if (!rxSection || !rxCanvas || !rxTrigger) return;

  const rctx = rxCanvas.getContext("2d", { alpha: true });
  if (!rctx) return;

  const TAU = Math.PI * 2;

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

  function buildRefRingLayer(sizePx, layerDpr, layerIndex) {
    const off = document.createElement("canvas");
    off.width = sizePx;
    off.height = sizePx;
    const c = off.getContext("2d");
    if (!c) return off;

    const center = sizePx * 0.5;
    const R = sizePx * 0.485;
    const rng = makeRng(7007 + layerIndex * 1931);

    c.lineCap = "butt";
    c.lineJoin = "miter";

    const addArc = (r, a0, a1, lw, color) => {
      c.strokeStyle = color;
      c.lineWidth = lw * layerDpr;
      c.beginPath();
      c.arc(center, center, r * R, a0, a1);
      c.stroke();
    };

    const addTicks = (r0, r1, count, lw, prob, color, altGold = false) => {
      c.lineWidth = lw * layerDpr;
      for (let i = 0; i < count; i++) {
        if (rng() > prob) continue;
        const a = (i / count) * TAU;
        const cos = Math.cos(a), sin = Math.sin(a);
        const lenMod = 0.6 + rng() * 0.8;
        const rr1 = r0 + (r1 - r0) * lenMod;
        c.strokeStyle = altGold && rng() < 0.34
          ? `rgba(224, 176, 98, ${0.42 + rng() * 0.46})`
          : color;
        c.beginPath();
        c.moveTo(center + cos * r0 * R, center + sin * r0 * R);
        c.lineTo(center + cos * rr1 * R, center + sin * rr1 * R);
        c.stroke();
      }
    };

    const addCircuits = (rStart, rEnd, count, isGoldBias) => {
      for (let i = 0; i < count; i++) {
        const a = rng() * TAU;
        const midR = rStart + (rEnd - rStart) * (0.3 + rng() * 0.45);
        const bend = (rng() < 0.5 ? 1 : -1) * (0.04 + rng() * 0.14);
        const isGold = rng() < isGoldBias;
        const alpha = 0.28 + rng() * 0.52;
        c.strokeStyle = isGold
          ? `rgba(232, 184, 102, ${alpha})`
          : `rgba(82, 206, 255, ${alpha})`;
        c.lineWidth = (0.55 + rng() * 0.65) * layerDpr;
        c.beginPath();
        c.moveTo(center + Math.cos(a) * rStart * R, center + Math.sin(a) * rStart * R);
        c.lineTo(center + Math.cos(a) * midR * R, center + Math.sin(a) * midR * R);
        c.lineTo(center + Math.cos(a + bend) * midR * R, center + Math.sin(a + bend) * midR * R);
        c.lineTo(center + Math.cos(a + bend) * rEnd * R, center + Math.sin(a + bend) * rEnd * R);
        c.stroke();

        if (rng() < 0.65) {
          const nx = center + Math.cos(a + bend) * rEnd * R;
          const ny = center + Math.sin(a + bend) * rEnd * R;
          c.fillStyle = isGold
            ? `rgba(255, 224, 152, ${Math.min(1, alpha + 0.25)})`
            : `rgba(195, 244, 255, ${Math.min(1, alpha + 0.28)})`;
          c.beginPath();
          c.arc(nx, ny, (0.9 + rng() * 1.1) * layerDpr, 0, TAU);
          c.fill();
        }
      }
    };

    if (layerIndex === 0) {
      const bands = [0.975, 0.945, 0.915, 0.878, 0.84, 0.805, 0.768];
      for (const r of bands) {
        addArc(r, 0, TAU, 0.5, "rgba(48, 130, 198, 0.16)");
        const segs = 7 + Math.floor(rng() * 10);
        for (let i = 0; i < segs; i++) {
          const a0 = rng() * TAU;
          const span = 0.08 + rng() * 0.58;
          const roll = rng();
          if (roll < 0.34) {
            addArc(r, a0, a0 + span, 0.9 + rng() * 0.8, `rgba(218, 168, 86, ${0.34 + rng() * 0.44})`);
          } else if (roll < 0.52) {
            addArc(r, a0, a0 + span * 0.55, 3.2, `rgba(0, 178, 255, ${0.22 + rng() * 0.18})`);
            addArc(r, a0, a0 + span * 0.55, 1.35, `rgba(145, 236, 255, ${0.7 + rng() * 0.28})`);
          } else {
            addArc(r, a0, a0 + span, 0.75 + rng() * 0.9, `rgba(54, 184, 255, ${0.3 + rng() * 0.42})`);
          }
        }
      }
      const heroArcs = [
        [0.915, 0.06, 0.62, "cyan"],
        [0.878, 0.1, 0.54, "cyan"],
        [0.915, 3.28, 3.84, "cyan"],
        [0.84, 3.35, 3.74, "cyan"],
        [0.805, 1.05, 1.65, "gold"],
        [0.878, 4.3, 4.95, "gold"]
      ];
      for (const [r, a0, a1, tone] of heroArcs) {
        if (tone === "cyan") {
          addArc(r, a0, a1, 5.2, "rgba(0, 165, 255, 0.26)");
          addArc(r, a0, a1, 2.2, "rgba(72, 224, 255, 0.85)");
          addArc(r, a0 + 0.04, a1 - 0.04, 0.8, "rgba(235, 252, 255, 0.95)");
        } else {
          addArc(r, a0, a1, 3.4, "rgba(180, 128, 48, 0.24)");
          addArc(r, a0, a1, 1.15, "rgba(242, 196, 118, 0.78)");
        }
      }
      addTicks(0.922, 0.968, 220, 0.7, 0.68, "rgba(110, 212, 255, 0.58)", true);
      addTicks(0.812, 0.87, 180, 0.65, 0.55, "rgba(76, 196, 255, 0.45)", true);
      addCircuits(0.76, 0.95, 58, 0.42);
    } else if (layerIndex === 1) {
      const bands = [0.745, 0.71, 0.678, 0.642, 0.608, 0.576];
      for (const r of bands) {
        addArc(r, 0, TAU, 0.5, "rgba(38, 126, 200, 0.2)");
        const segs = 9 + Math.floor(rng() * 12);
        for (let i = 0; i < segs; i++) {
          const a0 = rng() * TAU;
          const span = 0.06 + rng() * 0.45;
          const roll = rng();
          if (roll < 0.36) {
            addArc(r, a0, a0 + span, 0.85 + rng() * 0.9, `rgba(222, 174, 92, ${0.36 + rng() * 0.46})`);
          } else if (roll < 0.55) {
            addArc(r, a0, a0 + span, 2.8, "rgba(0, 172, 255, 0.25)");
            addArc(r, a0, a0 + span, 1.1, "rgba(155, 238, 255, 0.85)");
          } else {
            addArc(r, a0, a0 + span, 0.7 + rng() * 0.85, `rgba(48, 186, 255, ${0.34 + rng() * 0.48})`);
          }
        }
      }
      c.save();
      c.setLineDash([2.2 * layerDpr, 3.8 * layerDpr]);
      addArc(0.728, 0, TAU, 1.0, "rgba(116, 214, 255, 0.48)");
      c.setLineDash([1.5 * layerDpr, 5.2 * layerDpr]);
      addArc(0.66, 0, TAU, 1.1, "rgba(232, 186, 108, 0.52)");
      c.setLineDash([6 * layerDpr, 4 * layerDpr, 1.5 * layerDpr, 4 * layerDpr]);
      addArc(0.592, 0, TAU, 0.95, "rgba(96, 216, 255, 0.55)");
      c.restore();

      addTicks(0.682, 0.742, 190, 0.7, 0.62, "rgba(108, 214, 255, 0.58)", true);
      addTicks(0.578, 0.638, 160, 0.68, 0.58, "rgba(96, 210, 255, 0.52)", true);
      addCircuits(0.56, 0.755, 76, 0.38);

      for (let i = 0; i < 42; i++) {
        const r = 0.585 + rng() * 0.155;
        const a = rng() * TAU;
        const span = 0.02 + rng() * 0.065;
        const gold = rng() < 0.3;
        addArc(
          r, a, a + span,
          2.2 + rng() * 1.4,
          gold ? `rgba(236, 192, 114, ${0.42 + rng() * 0.34})` : `rgba(82, 218, 255, ${0.48 + rng() * 0.42})`
        );
      }
    } else {
      const bands = [0.548, 0.515, 0.482, 0.448, 0.415, 0.382, 0.35, 0.318];
      for (const r of bands) {
        addArc(r, 0, TAU, 0.6, "rgba(48, 172, 255, 0.28)");
        const segs = 10 + Math.floor(rng() * 10);
        for (let i = 0; i < segs; i++) {
          const a0 = rng() * TAU;
          const span = 0.07 + rng() * 0.52;
          const roll = rng();
          if (roll < 0.2) {
            addArc(r, a0, a0 + span, 0.9, `rgba(226, 182, 102, ${0.38 + rng() * 0.4})`);
          } else if (roll < 0.58) {
            addArc(r, a0, a0 + span, 3.0, "rgba(0, 178, 255, 0.26)");
            addArc(r, a0, a0 + span, 1.25, `rgba(170, 240, 255, ${0.7 + rng() * 0.28})`);
          } else {
            addArc(r, a0, a0 + span, 0.85, `rgba(68, 206, 255, ${0.42 + rng() * 0.44})`);
          }
        }
      }
      addTicks(0.322, 0.412, 144, 0.85, 0.84, "rgba(155, 235, 255, 0.72)", false);
      addTicks(0.45, 0.542, 128, 0.72, 0.65, "rgba(102, 212, 255, 0.56)", true);
      addCircuits(0.33, 0.55, 48, 0.22);

      addArc(0.382, 0, TAU, 3.6, "rgba(0, 195, 255, 0.28)");
      addArc(0.382, 0, TAU, 1.35, "rgba(218, 249, 255, 0.92)");
      addArc(0.318, 0, TAU, 4.4, "rgba(0, 205, 255, 0.34)");
      addArc(0.318, 0, TAU, 1.6, "rgba(240, 253, 255, 0.95)");
    }

    return off;
  }

  // Mini reactor en el dock curvo inferior
  let drawMini = null;
  if (rxMiniCanvas) {
    const mctx = rxMiniCanvas.getContext("2d");
    if (mctx) {
      const mSize = 128;
      rxMiniCanvas.width = mSize;
      rxMiniCanvas.height = mSize;
      const mc = mSize * 0.5;
      drawMini = (t) => {
        mctx.clearRect(0, 0, mSize, mSize);
        const g = mctx.createRadialGradient(mc, mc, 2, mc, mc, mc * 0.95);
        g.addColorStop(0, "rgba(255, 255, 255, 1)");
        g.addColorStop(0.22, "rgba(125, 234, 255, 0.92)");
        g.addColorStop(0.48, "rgba(0, 152, 255, 0.42)");
        g.addColorStop(0.8, "rgba(0, 62, 165, 0.16)");
        g.addColorStop(1, "rgba(0, 20, 60, 0)");
        mctx.fillStyle = g;
        mctx.beginPath();
        mctx.arc(mc, mc, mc * 0.95, 0, TAU);
        mctx.fill();

        const rings = [
          { r: 0.84, rot: t * 0.18, dash: [10, 4, 3, 4], col: "rgba(96, 214, 255, 0.72)", lw: 1.6 },
          { r: 0.7, rot: -t * 0.28, dash: [6, 3], col: "rgba(232, 186, 106, 0.75)", lw: 1.4 },
          { r: 0.56, rot: t * 0.4, dash: [12, 5], col: "rgba(148, 236, 255, 0.88)", lw: 1.8 },
          { r: 0.4, rot: -t * 0.5, dash: [4, 2], col: "rgba(225, 250, 255, 0.95)", lw: 1.8 }
        ];
        for (const rg of rings) {
          mctx.save();
          mctx.translate(mc, mc);
          mctx.rotate(rg.rot);
          mctx.setLineDash(rg.dash);
          mctx.strokeStyle = rg.col;
          mctx.lineWidth = rg.lw;
          mctx.beginPath();
          mctx.arc(0, 0, mc * rg.r, 0, TAU);
          mctx.stroke();
          mctx.restore();
        }
        mctx.fillStyle = "#ffffff";
        mctx.beginPath();
        mctx.arc(mc, mc, mc * 0.2, 0, TAU);
        mctx.fill();
        mctx.strokeStyle = "rgba(170, 240, 255, 0.9)";
        mctx.lineWidth = 1.6;
        mctx.beginPath();
        mctx.arc(mc, mc, mc * 0.28, 0, TAU);
        mctx.stroke();
      };
      drawMini(0);
    }
  }

  // Onda de 46 barras simétrica blanca y cian
  const wctx = rxWaveCanvas ? rxWaveCanvas.getContext("2d") : null;
  let ww = 0, wh = 0, wdpr = 1;
  function resizeWave() {
    if (!rxWaveCanvas) return;
    const rect = rxWaveCanvas.getBoundingClientRect();
    wdpr = Math.min(window.devicePixelRatio || 1, 2);
    ww = Math.max(80, rect.width || 160);
    wh = Math.max(24, rect.height || 38);
    rxWaveCanvas.width = Math.round(ww * wdpr);
    rxWaveCanvas.height = Math.round(wh * wdpr);
  }

  function drawWave(t, level) {
    if (!rxWaveCanvas || !wctx || ww <= 0) return;
    wctx.save();
    wctx.setTransform(wdpr, 0, 0, wdpr, 0, 0);
    wctx.clearRect(0, 0, ww, wh);

    const midY = wh * 0.5;
    const lineGrad = wctx.createLinearGradient(0, midY, ww, midY);
    lineGrad.addColorStop(0, "rgba(0, 195, 255, 0)");
    lineGrad.addColorStop(0.25, "rgba(68, 214, 255, 0.5)");
    lineGrad.addColorStop(0.65, "rgba(170, 240, 255, 0.8)");
    lineGrad.addColorStop(1, "rgba(68, 214, 255, 0.12)");
    wctx.strokeStyle = lineGrad;
    wctx.lineWidth = 1;
    wctx.beginPath();
    wctx.moveTo(0, midY);
    wctx.lineTo(ww - 8, midY);
    wctx.stroke();

    const bars = 46;
    const usableW = ww - 14;
    const step = usableW / bars;
    for (let i = 0; i < bars; i++) {
      const u = i / (bars - 1);
      const env = Math.sin(u * Math.PI) * (0.45 + 0.55 * Math.exp(-Math.pow((u - 0.52) / 0.24, 2)));
      const hOsc = Math.abs(Math.sin(t * 5.2 + i * 0.48)) * 0.6 +
                   Math.abs(Math.sin(t * 9.6 - i * 0.82)) * 0.4;
      const barH = Math.max(1.4, (env * hOsc * (0.34 + level * 0.92)) * (wh * 0.9));
      const x = i * step + step * 0.5;
      const alpha = 0.28 + env * 0.68 * (0.62 + level * 0.38);

      wctx.strokeStyle = barH > wh * 0.42
        ? `rgba(218, 250, 255, ${Math.min(1, alpha + 0.15)})`
        : `rgba(48, 204, 255, ${alpha})`;
      wctx.lineWidth = Math.max(1.1, step * 0.46);
      wctx.lineCap = "round";
      wctx.beginPath();
      wctx.moveTo(x, midY - barH * 0.5);
      wctx.lineTo(x, midY + barH * 0.5);
      wctx.stroke();
    }

    drawStar(wctx, ww - 5, midY, 4.2, 0.9, "rgba(210, 248, 255, 0.98)");
    wctx.restore();
  }

  let rxDpr = Math.min(window.devicePixelRatio || 1, 2);
  let vw = 0, vh = 0, cx = 0, cy = 0, baseR = 175;
  let rxLayers = [];
  let layerCssSize = 0;
  let rafId = null;
  let lastTime = performance.now();
  let elapsed = 0;
  let mode = "listening";
  let rot0 = 0, rot1 = 0, rot2 = 0;
  let touchGlow = 0;

  const MODE_META = {
    idle: { title: "Standby", subPrefix: "tap mic to speak, sir, ", speed: 0.45, wave: 0.25, glow: 0.72 },
    listening: { title: "Listening...", subPrefix: "speak now, sir, ", speed: 0.85, wave: 0.62, glow: 0.92 },
    thinking: { title: "Processing...", subPrefix: "analyzing request, sir, ", speed: 1.65, wave: 0.78, glow: 0.98 },
    speaking: { title: "Speaking...", subPrefix: "responding to you, sir, ", speed: 1.45, wave: 1.0, glow: 1.0 }
  };

  let smoothSpeed = MODE_META.listening.speed;
  let smoothWave = MODE_META.listening.wave;
  let smoothGlow = MODE_META.listening.glow;

  const motes = Array.from({ length: 48 }, (_, i) => ({
    angle: Math.random() * TAU,
    r: 0.28 + Math.random() * 0.76,
    speed: (0.04 + Math.random() * 0.08) * (i % 2 === 0 ? 1 : -1),
    size: 0.7 + Math.random() * 1.1,
    phase: Math.random() * TAU,
    gold: i % 4 === 0
  }));

  function syncModeUI() {
    const m = MODE_META[mode] || MODE_META.listening;
    const bar = document.getElementById("rx-listen-bar");
    const title = document.getElementById("rx-listen-title");
    const sub = document.getElementById("rx-listen-sub");
    const vbtn = document.getElementById("btn-rx-voice");
    const name = (document.querySelector(".js-user-name")?.textContent || "Jacbil").trim();
    if (bar) bar.dataset.mode = mode;
    if (title) title.textContent = m.title;
    if (sub) sub.textContent = `${m.subPrefix}${name}.`;
    if (vbtn) vbtn.classList.toggle("is-listening", mode === "speaking" || mode === "thinking");
  }

  function rebuildLayers() {
    const targetCss = Math.max(280, Math.round(baseR * 2.25));
    if (Math.abs(targetCss - layerCssSize) < 18 && rxLayers.length === 3) return;
    layerCssSize = targetCss;
    const px = Math.min(960, Math.round(targetCss * rxDpr));
    rxLayers = [
      buildRefRingLayer(px, rxDpr, 0),
      buildRefRingLayer(px, rxDpr, 1),
      buildRefRingLayer(px, rxDpr, 2)
    ];
  }

  function resizeBigReactor() {
    rxDpr = Math.min(window.devicePixelRatio || 1, 2);
    const sRect = rxSection.getBoundingClientRect();
    vw = Math.max(1, Math.round(sRect.width));
    vh = Math.max(1, Math.round(sRect.height));
    rxCanvas.width = Math.round(vw * rxDpr);
    rxCanvas.height = Math.round(vh * rxDpr);
    rxCanvas.style.width = `${vw}px`;
    rxCanvas.style.height = `${vh}px`;

    const tRect = rxTrigger.getBoundingClientRect();
    if (tRect.width > 0 && tRect.height > 0) {
      cx = (tRect.left - sRect.left) + tRect.width * 0.5;
      cy = (tRect.top - sRect.top) + tRect.height * 0.5;
      baseR = Math.min(tRect.width, tRect.height) * 0.5;
    } else {
      cx = vw * 0.5;
      cy = vh * 0.4;
      baseR = Math.min(vw * 0.46, vh * 0.23);
    }
    rebuildLayers();
    resizeWave();
  }

  function drawFrame(now) {
    if (rxSection.hidden || document.hidden) {
      rafId = null;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    if (!reduced) elapsed += dt;

    const sRect = rxSection.getBoundingClientRect();
    const tRect = rxTrigger.getBoundingClientRect();
    if (tRect.width > 0 && sRect.width > 0) {
      cx = (tRect.left - sRect.left) + tRect.width * 0.5;
      cy = (tRect.top - sRect.top) + tRect.height * 0.5;
      baseR = Math.min(tRect.width, tRect.height) * 0.5;
    }

    const meta = MODE_META[mode] || MODE_META.listening;
    const ease = 1 - Math.exp(-dt * 4.5);
    smoothSpeed += (meta.speed - smoothSpeed) * ease;
    smoothWave += (meta.wave - smoothWave) * ease;
    smoothGlow += (meta.glow - smoothGlow) * ease;
    touchGlow = Math.max(0, touchGlow - dt * 1.9);

    if (!reduced) {
      rot0 += dt * 0.032 * smoothSpeed;
      rot1 -= dt * 0.058 * smoothSpeed;
      rot2 += dt * 0.088 * smoothSpeed;
    }

    const breath = reduced ? 0 : Math.sin(elapsed * (mode === "speaking" ? 6.2 : 1.85)) * (mode === "speaking" ? 0.025 : 0.01);
    const R = baseR * (1 + breath + touchGlow * 0.022);
    const drawSize = R * 2.12;

    rctx.save();
    rctx.setTransform(rxDpr, 0, 0, rxDpr, 0, 0);
    rctx.clearRect(0, 0, vw, vh);
    rctx.globalCompositeOperation = "lighter";

    // 1) Resplandor atmosférico azul profundo contenido
    const auraR = R * 1.18;
    const aura = rctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, auraR);
    aura.addColorStop(0, `rgba(92, 224, 255, ${0.32 * smoothGlow + touchGlow * 0.16})`);
    aura.addColorStop(0.28, `rgba(0, 146, 255, ${0.22 * smoothGlow})`);
    aura.addColorStop(0.62, `rgba(0, 58, 152, ${0.09 * smoothGlow})`);
    aura.addColorStop(1, "rgba(0, 12, 34, 0)");
    rctx.fillStyle = aura;
    rctx.beginPath();
    rctx.arc(cx, cy, auraR, 0, TAU);
    rctx.fill();

    // 2) Líneas de mira holográficas horizontal y vertical
    const crossSpan = Math.min(vw * 0.495, R * 1.09);
    const chGrad = rctx.createLinearGradient(cx - crossSpan, cy, cx + crossSpan, cy);
    chGrad.addColorStop(0, "rgba(0, 195, 255, 0)");
    chGrad.addColorStop(0.18, "rgba(62, 206, 255, 0.36)");
    chGrad.addColorStop(0.5, "rgba(195, 245, 255, 0.65)");
    chGrad.addColorStop(0.82, "rgba(62, 206, 255, 0.36)");
    chGrad.addColorStop(1, "rgba(0, 195, 255, 0)");
    rctx.strokeStyle = chGrad;
    rctx.lineWidth = 0.85;
    rctx.beginPath();
    rctx.moveTo(cx - crossSpan, cy);
    rctx.lineTo(cx + crossSpan, cy);
    rctx.stroke();

    const cvGrad = rctx.createLinearGradient(cx, cy - R * 1.06, cx, cy + R * 1.06);
    cvGrad.addColorStop(0, "rgba(0, 195, 255, 0)");
    cvGrad.addColorStop(0.2, "rgba(56, 196, 255, 0.24)");
    cvGrad.addColorStop(0.5, "rgba(165, 236, 255, 0.46)");
    cvGrad.addColorStop(0.8, "rgba(56, 196, 255, 0.24)");
    cvGrad.addColorStop(1, "rgba(0, 195, 255, 0)");
    rctx.strokeStyle = cvGrad;
    rctx.beginPath();
    rctx.moveTo(cx, cy - R * 1.06);
    rctx.lineTo(cx, cy + R * 1.06);
    rctx.stroke();

    // 3) 3 capas cacheadas de circuitos ortogonales azules/dorados
    if (rxLayers.length === 3) {
      const rots = [rot0, rot1, rot2];
      for (let i = 0; i < 3; i++) {
        rctx.save();
        rctx.translate(cx, cy);
        rctx.rotate(rots[i]);
        rctx.globalAlpha = Math.min(1, 0.84 + smoothGlow * 0.14 + touchGlow * 0.12);
        rctx.drawImage(rxLayers[i], -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
        rctx.restore();
      }
    }

    // 4) Micro-partículas sutiles sobre los anillos
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      if (!reduced) m.angle += m.speed * dt * smoothSpeed;
      const tw = 0.35 + 0.65 * Math.sin(elapsed * 2.6 + m.phase);
      const mx = cx + Math.cos(m.angle) * R * m.r;
      const my = cy + Math.sin(m.angle) * R * m.r;
      rctx.fillStyle = m.gold
        ? `rgba(246, 206, 128, ${tw * 0.55})`
        : `rgba(182, 242, 255, ${tw * 0.65})`;
      rctx.beginPath();
      rctx.arc(mx, my, m.size, 0, TAU);
      rctx.fill();
    }

    // 5) Núcleo blanco brillante + 5 anillos cristalinos concéntricos
    const coreOuter = R * (0.3 + touchGlow * 0.03);
    const coreGrad = rctx.createRadialGradient(cx, cy, 0, cx, cy, coreOuter);
    coreGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
    coreGrad.addColorStop(0.24, "rgba(248, 254, 255, 0.98)");
    coreGrad.addColorStop(0.42, `rgba(140, 232, 255, ${0.82 * smoothGlow + touchGlow * 0.16})`);
    coreGrad.addColorStop(0.68, `rgba(0, 156, 255, ${0.46 * smoothGlow})`);
    coreGrad.addColorStop(1, "rgba(0, 62, 180, 0)");
    rctx.fillStyle = coreGrad;
    rctx.beginPath();
    rctx.arc(cx, cy, coreOuter, 0, TAU);
    rctx.fill();

    const innerRings = [
      { r: 0.285, lw: 1.5, a: 0.72 },
      { r: 0.245, lw: 1.0, a: 0.85 },
      { r: 0.205, lw: 2.2, a: 0.92 },
      { r: 0.162, lw: 1.2, a: 0.95 },
      { r: 0.118, lw: 1.6, a: 1.0 }
    ];
    for (const ir of innerRings) {
      rctx.strokeStyle = `rgba(218, 250, 255, ${ir.a * Math.min(1, smoothGlow + 0.12)})`;
      rctx.lineWidth = ir.lw;
      rctx.beginPath();
      rctx.arc(cx, cy, R * ir.r, 0, TAU);
      rctx.stroke();
    }

    rctx.fillStyle = "#ffffff";
    rctx.beginPath();
    rctx.arc(cx, cy, R * (0.088 + (mode === "speaking" ? Math.abs(Math.sin(elapsed * 11)) * 0.015 : 0)), 0, TAU);
    rctx.fill();

    // Destellos sutiles en los ejes
    drawStar(rctx, cx - R * 0.92, cy, 6.5, 0.85, "rgba(135, 232, 255, 0.72)");
    drawStar(rctx, cx + R * 0.92, cy, 6.5, 0.85, "rgba(135, 232, 255, 0.72)");
    drawStar(rctx, cx, cy - R * 0.92, 5.2, 0.72, "rgba(135, 232, 255, 0.56)");

    rctx.restore();

    drawMini?.(elapsed);
    drawWave(elapsed, smoothWave + touchGlow * 0.35);

    rafId = requestAnimationFrame(drawFrame);
  }

  function ensureRunning() {
    resizeBigReactor();
    if (!rxSection.hidden && !document.hidden && !rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(drawFrame);
    }
  }

  window.jarvisFX = {
    pulse: triggerPulse,
    bigPulse: () => {
      touchGlow = 1.0;
      ensureRunning();
    },
    resizeBigReactor: ensureRunning,
    setListening: (on) => {
      mode = on ? "speaking" : "listening";
      syncModeUI();
      ensureRunning();
    },
    setMode: (m) => {
      mode = MODE_META[m] ? m : "listening";
      syncModeUI();
      ensureRunning();
    }
  };

  window.addEventListener("resize", ensureRunning, { passive: true });
  document.addEventListener("visibilitychange", ensureRunning);
  syncModeUI();
  ensureRunning();
})();
