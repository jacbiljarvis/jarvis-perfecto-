// REACTOR DEL FUTURO — Explosión controlada de energía con físicas de resorte
(() => {
  const TAU = Math.PI * 2;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  function initReactor() {
    const canvas = document.getElementById("reactor-canvas");
    const trigger = document.getElementById("reactor-trigger");
    const inicio = document.getElementById("inicio");
    if (!canvas || !trigger || !inicio) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    let vw = 0;
    let vh = 0;
    let cx = 0;
    let cy = 0;
    let baseR = 120;
    let rafId = null;
    let lastTime = performance.now();
    let elapsed = 0;
    let audioCtx = null;

    // Estado de explosión interactiva
    let corePulse = 0;
    let corePulseVel = 0;
    let explodeWave = 0;
    const shockwaves = [];
    const burstSparks = [];

    // 164 líneas radiales finas (explosión controlada de energía)
    const RAY_COUNT = 164;
    const rays = Array.from({ length: RAY_COUNT }, (_, i) => {
      const baseAngle = (i / RAY_COUNT) * TAU;
      // Variación orgánica en grupos armónicos para efecto cinematográfico
      const waveA = Math.sin(baseAngle * 6) * 0.14;
      const waveB = Math.cos(baseAngle * 13 + 0.7) * 0.1;
      const waveC = Math.sin(baseAngle * 23 - 1.1) * 0.06;
      const isHero = i % 7 === 0 || (i % 11 === 3 && Math.random() > 0.25);
      const rand = Math.random();

      return {
        angle: baseAngle + (Math.random() - 0.5) * 0.01,
        innerFactor: 0.22 + Math.random() * 0.03,
        lengthFactor: Math.max(0.18, 0.31 + waveA + waveB + waveC + (isHero ? 0.26 + rand * 0.22 : rand * 0.19)),
        width: isHero ? 1.5 + rand * 0.45 : 0.72 + rand * 0.55,
        alphaBase: isHero ? 0.88 + rand * 0.12 : 0.38 + rand * 0.44,
        phase: Math.random() * TAU,
        speed: 0.8 + Math.random() * 1.4,
        isHero,
        // Física de resorte individual
        disp: 0,
        vel: 0,
        flash: 0,
        delay: 0,
        pendingImpulse: 0,
        tintShift: Math.random()
      };
    });

    // Pequeñas marcas internas de ingeniería de precisión
    const TICK_COUNT = 60;
    const ticks = Array.from({ length: TICK_COUNT }, (_, i) => ({
      angle: (i / TICK_COUNT) * TAU,
      major: i % 5 === 0,
      phase: Math.random() * TAU
    }));

    // 84 partículas de luz azul flotando (chispas ambientales)
    const AMBIENT_SPARKS = 84;
    const ambientSparks = [];
    function spawnAmbientSpark(randomLife = false) {
      const angle = Math.random() * TAU;
      const startDist = 0.26 + Math.random() * 0.75;
      const maxLife = 3.2 + Math.random() * 4.8;
      return {
        angle,
        dist: randomLife ? startDist * (0.4 + Math.random() * 1.2) : 0.23 + Math.random() * 0.18,
        speedDist: 0.07 + Math.random() * 0.19,
        swirl: (Math.random() - 0.5) * 0.28,
        size: Math.random() < 0.22 ? 1.7 + Math.random() * 1.8 : 0.65 + Math.random() * 1.25,
        life: randomLife ? Math.random() * maxLife : 0,
        maxLife,
        twinklePhase: Math.random() * TAU,
        twinkleSpeed: 2.2 + Math.random() * 3.8,
        whiteMix: Math.random()
      };
    }
    for (let i = 0; i < AMBIENT_SPARKS; i++) {
      ambientSparks.push(spawnAmbientSpark(true));
    }

    // Sonido sutil y elegante al tocar (solo si está activo el sonido)
    function playPulseSound() {
      try {
        const sVal = localStorage.getItem("jp_sonido");
        if (sVal === "0") return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === "suspended") audioCtx.resume();

        const now = audioCtx.currentTime;
        // Pulso grave suave
        const oscLow = audioCtx.createOscillator();
        const gainLow = audioCtx.createGain();
        oscLow.type = "sine";
        oscLow.frequency.setValueAtTime(118, now);
        oscLow.frequency.exponentialRampToValueAtTime(46, now + 0.42);
        gainLow.gain.setValueAtTime(0.001, now);
        gainLow.gain.linearRampToValueAtTime(0.085, now + 0.025);
        gainLow.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);
        oscLow.connect(gainLow).connect(audioCtx.destination);
        oscLow.start(now);
        oscLow.stop(now + 0.6);

        // Destello cristalino etéreo
        const oscHigh = audioCtx.createOscillator();
        const gainHigh = audioCtx.createGain();
        oscHigh.type = "triangle";
        oscHigh.frequency.setValueAtTime(620, now);
        oscHigh.frequency.exponentialRampToValueAtTime(1480, now + 0.28);
        gainHigh.gain.setValueAtTime(0.001, now);
        gainHigh.gain.linearRampToValueAtTime(0.022, now + 0.02);
        gainHigh.gain.exponentialRampToValueAtTime(0.0005, now + 0.45);
        oscHigh.connect(gainHigh).connect(audioCtx.destination);
        oscHigh.start(now);
        oscHigh.stop(now + 0.5);
      } catch (_) {
        // Silencioso si el navegador bloquea audio
      }
    }

    // Disparar explosión hacia afuera con retorno elástico
    function triggerExplosion() {
      explodeWave = 1;
      corePulseVel += 7.8;

      // Vibración sutil tipo Apple Haptics
      try {
        if (localStorage.getItem("jp_vibra") !== "0") {
          navigator.vibrate?.([14, 24, 10]);
        }
      } catch (_) {}

      playPulseSound();

      // Dos ondas expansivas ultrafinas
      shockwaves.push(
        { radius: 0.22, speed: 2.35, alpha: 0.85, width: 1.9, maxR: 1.95 },
        { radius: 0.19, speed: 1.45, alpha: 0.55, width: 0.9, maxR: 1.55 }
      );

      // Impulso escalonado a las líneas para explosión orgánica y retorno suave
      const originAngle = Math.random() * TAU;
      for (let i = 0; i < rays.length; i++) {
        const ray = rays[i];
        const angDiff = Math.abs(Math.sin((ray.angle - originAngle) * 0.5));
        ray.delay = angDiff * 0.065 + Math.random() * 0.025;
        const power = (ray.isHero ? 5.6 : 3.9) + Math.random() * 3.1;
        ray.pendingImpulse = Math.min(9.5, ray.pendingImpulse + power);
      }

      // Chispas explosivas hacia afuera
      const count = reducedMotion ? 16 : 56;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * TAU;
        const speed = 1.0 + Math.random() * 2.9;
        burstSparks.push({
          x: Math.cos(angle) * (0.22 + Math.random() * 0.1),
          y: Math.sin(angle) * (0.22 + Math.random() * 0.1),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 0.85 + Math.random() * 2.1,
          life: 0,
          maxLife: 0.65 + Math.random() * 1.15,
          whiteMix: 0.35 + Math.random() * 0.65
        });
      }

      // Pulso visual accesible en el botón invisible
      trigger.classList.remove("is-pulsing");
      void trigger.offsetWidth;
      trigger.classList.add("is-pulsing");
    }

    // Sincronizar tamaño del canvas y centro exacto del reactor
    function measure() {
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;

      const rect = trigger.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        cx = rect.left + rect.width * 0.5;
        cy = rect.top + rect.height * 0.5;
        baseR = Math.min(rect.width, rect.height) * 0.54;
      } else {
        cx = vw * 0.5;
        cy = vh * 0.45;
        baseR = Math.min(vw * 0.38, vh * 0.22);
      }
    }

    // Ritmo fisiológico de corazón (double-beat "lub-dub")
    function heartbeat(t) {
      const cycle = (t % 2.15) / 2.15;
      const b1 = Math.exp(-Math.pow((cycle - 0.11) / 0.048, 2));
      const b2 = Math.exp(-Math.pow((cycle - 0.26) / 0.062, 2)) * 0.62;
      const breath = Math.sin(cycle * TAU) * 0.07;
      return b1 + b2 + breath;
    }

    function drawFrame(now) {
      if (inicio.hidden) {
        rafId = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (!reducedMotion) elapsed += dt;

      // Actualizar métricas si hubo cambio de layout
      const rect = trigger.getBoundingClientRect();
      if (rect.width > 0) {
        cx = rect.left + rect.width * 0.5;
        cy = rect.top + rect.height * 0.5;
        baseR = Math.min(rect.width, rect.height) * 0.54;
      }

      const isLight = document.body.classList.contains("claro");
      const beat = reducedMotion ? 0.25 : heartbeat(elapsed);

      // Resorte del núcleo blanco
      const coreAcc = -38 * corePulse - 6.8 * corePulseVel;
      corePulseVel += coreAcc * dt;
      corePulse += corePulseVel * dt;
      if (Math.abs(corePulse) < 0.0005 && Math.abs(corePulseVel) < 0.0005) {
        corePulse = 0;
        corePulseVel = 0;
      }
      explodeWave = Math.max(0, explodeWave - dt * 1.45);

      const R = baseR * (1 + beat * 0.052 + corePulse * 0.14);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      if (!isLight) {
        ctx.globalCompositeOperation = "lighter";
      }

      // 1. Halo atmosférico profundo azul espacial detrás del reactor
      const auraR = R * (2.25 + beat * 0.18 + corePulse * 0.35);
      const aura = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, auraR);
      if (isLight) {
        aura.addColorStop(0, `rgba(14, 132, 232, ${0.26 + beat * 0.08})`);
        aura.addColorStop(0.32, `rgba(38, 162, 255, ${0.14 + beat * 0.04})`);
        aura.addColorStop(0.65, "rgba(100, 190, 255, 0.05)");
        aura.addColorStop(1, "rgba(180, 220, 255, 0)");
      } else {
        aura.addColorStop(0, `rgba(135, 222, 255, ${0.24 + beat * 0.09 + explodeWave * 0.16})`);
        aura.addColorStop(0.24, `rgba(32, 138, 255, ${0.18 + beat * 0.07 + explodeWave * 0.12})`);
        aura.addColorStop(0.55, `rgba(10, 62, 168, ${0.09 + beat * 0.03})`);
        aura.addColorStop(1, "rgba(0, 16, 48, 0)");
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, auraR, 0, TAU);
      ctx.fill();

      // 2. Anillos orbitales de precisión ultrafinos (rotación silenciosa)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(elapsed * 0.09);
      ctx.strokeStyle = isLight ? "rgba(0, 108, 185, 0.14)" : `rgba(145, 215, 255, ${0.11 + beat * 0.05})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.275, 0, TAU);
      ctx.stroke();

      // Arcos parciales de precisión
      ctx.rotate(-elapsed * 0.21);
      ctx.lineWidth = 1.0;
      ctx.strokeStyle = isLight ? "rgba(0, 118, 200, 0.2)" : `rgba(175, 232, 255, ${0.18 + explodeWave * 0.28})`;
      for (let s = 0; s < 3; s++) {
        const a0 = s * (TAU / 3) + 0.15;
        ctx.beginPath();
        ctx.arc(0, 0, R * (0.295 + corePulse * 0.06), a0, a0 + 0.82);
        ctx.stroke();
      }

      // Micro-marcas de ingeniería
      ctx.rotate(elapsed * 0.05);
      for (let i = 0; i < ticks.length; i++) {
        const tk = ticks[i];
        const cos = Math.cos(tk.angle);
        const sin = Math.sin(tk.angle);
        const r0 = R * 0.258;
        const r1 = R * (tk.major ? 0.286 : 0.272);
        const a = tk.major ? 0.38 : 0.16;
        ctx.strokeStyle = isLight ? `rgba(0, 95, 165, ${a * 0.65})` : `rgba(170, 228, 255, ${a + beat * 0.1})`;
        ctx.lineWidth = tk.major ? 1.0 : 0.6;
        ctx.beginPath();
        ctx.moveTo(cos * r0, sin * r0);
        ctx.lineTo(cos * r1, sin * r1);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Anillo de LÍNEAS finas que salen disparadas hacia afuera (explosión controlada)
      const slowDrift = elapsed * 0.032;
      for (let i = 0; i < rays.length; i++) {
        const ray = rays[i];

        // Aplicar impulso escalonado pendiente
        if (ray.pendingImpulse > 0) {
          ray.delay -= dt;
          if (ray.delay <= 0) {
            ray.vel += ray.pendingImpulse;
            ray.flash = Math.min(1, ray.flash + 0.95);
            ray.pendingImpulse = 0;
          }
        }

        // Física de resorte amortiguado: explota hacia afuera y vuelve con elegancia
        const springK = 26 + (i % 7) * 1.4;
        const damping = 5.4;
        const acc = -springK * ray.disp - damping * ray.vel;
        ray.vel += acc * dt;
        ray.disp += ray.vel * dt;
        ray.flash = Math.max(0, ray.flash - dt * 1.85);

        if (Math.abs(ray.disp) < 0.0004 && Math.abs(ray.vel) < 0.0004) {
          ray.disp = 0;
          ray.vel = 0;
        }

        const angle = ray.angle + slowDrift;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);

        const shimmer = Math.sin(elapsed * ray.speed + ray.phase) * 0.055;
        const harmonicBurst = Math.pow(Math.max(0, Math.sin(elapsed * 0.72 + ray.angle * 3)), 6) * 0.14;
        const stretchOut = Math.max(-0.08, ray.disp);

        const innerR = R * (ray.innerFactor + Math.max(0, stretchOut) * 0.18 + beat * 0.025);
        const len = R * (ray.lengthFactor + shimmer + harmonicBurst + beat * (ray.isHero ? 0.16 : 0.09) + Math.max(0, stretchOut) * 0.72);
        const outerR = innerR + Math.max(R * 0.06, len);

        const x0 = cx + cos * innerR;
        const y0 = cy + sin * innerR;
        const x1 = cx + cos * outerR;
        const y1 = cy + sin * outerR;

        const alpha = Math.min(1, ray.alphaBase + beat * 0.18 + ray.flash * 0.52);

        const grad = ctx.createLinearGradient(x0, y0, x1, y1);
        if (isLight) {
          grad.addColorStop(0, `rgba(0, 82, 168, ${alpha * 0.85})`);
          grad.addColorStop(0.45, `rgba(18, 128, 224, ${alpha * 0.5})`);
          grad.addColorStop(1, "rgba(64, 165, 255, 0)");
        } else {
          const coreWhite = Math.min(1, 0.72 + ray.flash * 0.28);
          grad.addColorStop(0, `rgba(245, 252, 255, ${alpha * coreWhite})`);
          grad.addColorStop(0.24, `rgba(128, 218, 255, ${alpha * 0.88})`);
          grad.addColorStop(0.62, `rgba(38, 138, 255, ${alpha * 0.42})`);
          grad.addColorStop(1, "rgba(10, 80, 220, 0)");
        }

        ctx.strokeStyle = grad;
        ctx.lineWidth = ray.width * (1 + ray.flash * 0.45);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        // Diminuta chispa en la punta de las líneas principales
        if ((ray.isHero || ray.flash > 0.2) && !isLight) {
          const tipAlpha = Math.min(0.95, alpha * (0.45 + ray.flash * 0.55));
          ctx.fillStyle = `rgba(220, 246, 255, ${tipAlpha})`;
          ctx.beginPath();
          ctx.arc(x1, y1, ray.isHero ? 1.15 + ray.flash * 0.9 : 0.85, 0, TAU);
          ctx.fill();
        }
      }

      // 4. Ondas expansivas ultrafinas al tocar
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.radius += sw.speed * dt;
        const progress = sw.radius / sw.maxR;
        const alpha = sw.alpha * Math.pow(Math.max(0, 1 - progress), 1.75);
        if (progress >= 1 || alpha < 0.008) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = isLight
          ? `rgba(16, 126, 228, ${alpha * 0.55})`
          : `rgba(190, 238, 255, ${alpha})`;
        ctx.lineWidth = sw.width * (1 - progress * 0.55);
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * sw.radius, 0, TAU);
        ctx.stroke();
      }

      // 5. Partículas flotantes de luz azul (chispas ambientales)
      for (let i = 0; i < ambientSparks.length; i++) {
        const sp = ambientSparks[i];
        sp.life += dt;
        sp.dist += sp.speedDist * dt * (1 + explodeWave * 1.45);
        sp.angle += sp.swirl * dt;

        if (sp.life >= sp.maxLife || sp.dist > 1.95) {
          ambientSparks[i] = spawnAmbientSpark(false);
          continue;
        }

        const norm = sp.life / sp.maxLife;
        const fadeIn = Math.min(1, norm * 5.2);
        const fadeOut = Math.pow(Math.max(0, 1 - norm), 1.45);
        const twinkle = 0.55 + 0.45 * Math.sin(elapsed * sp.twinkleSpeed + sp.twinklePhase);
        const alpha = fadeIn * fadeOut * twinkle * (0.68 + explodeWave * 0.3);

        const sx = cx + Math.cos(sp.angle) * baseR * sp.dist;
        const sy = cy + Math.sin(sp.angle) * baseR * sp.dist;

        if (!isLight) {
          const glowR = sp.size * 3.4;
          const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowR);
          sg.addColorStop(0, `rgba(${sp.whiteMix > 0.6 ? "235,248,255" : "110,210,255"}, ${alpha})`);
          sg.addColorStop(0.35, `rgba(42, 152, 255, ${alpha * 0.48})`);
          sg.addColorStop(1, "rgba(0, 80, 220, 0)");
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sx, sy, glowR, 0, TAU);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(12, 118, 224, ${alpha * 0.48})`;
          ctx.beginPath();
          ctx.arc(sx, sy, sp.size, 0, TAU);
          ctx.fill();
        }
      }

      // 6. Chispas de la explosión al tocar
      for (let i = burstSparks.length - 1; i >= 0; i--) {
        const bp = burstSparks[i];
        bp.life += dt;
        const progress = bp.life / bp.maxLife;
        if (progress >= 1) {
          burstSparks.splice(i, 1);
          continue;
        }
        const drag = Math.exp(-dt * 2.4);
        bp.vx *= drag;
        bp.vy *= drag;
        const pxPrev = bp.x;
        const pyPrev = bp.y;
        bp.x += bp.vx * dt;
        bp.y += bp.vy * dt;

        const alpha = Math.pow(1 - progress, 1.55) * 0.95;
        const sx = cx + bp.x * baseR;
        const sy = cy + bp.y * baseR;
        const tx = cx + (pxPrev - bp.vx * 0.025) * baseR;
        const ty = cy + (pyPrev - bp.vy * 0.025) * baseR;

        // Micro estela de luz
        ctx.strokeStyle = isLight
          ? `rgba(16, 128, 232, ${alpha * 0.65})`
          : `rgba(165, 230, 255, ${alpha * 0.85})`;
        ctx.lineWidth = bp.size * 0.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(sx, sy);
        ctx.stroke();

        // Punta brillante
        ctx.fillStyle = isLight
          ? `rgba(0, 92, 190, ${alpha})`
          : `rgba(245, 252, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, bp.size * 0.72, 0, TAU);
        ctx.fill();
      }

      // 7. CENTRO BLANCO BRILLANTE QUE PALPITA COMO CORAZÓN
      const coreOuterR = R * (0.35 + beat * 0.075 + corePulse * 0.12);
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreOuterR);
      if (isLight) {
        coreGrad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
        coreGrad.addColorStop(0.24, "rgba(205, 240, 255, 0.92)");
        coreGrad.addColorStop(0.48, "rgba(56, 168, 255, 0.48)");
        coreGrad.addColorStop(0.76, "rgba(18, 118, 224, 0.14)");
        coreGrad.addColorStop(1, "rgba(18, 118, 224, 0)");
      } else {
        coreGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
        coreGrad.addColorStop(0.22, "rgba(255, 255, 255, 0.98)");
        coreGrad.addColorStop(0.36, "rgba(186, 232, 255, 0.72)");
        coreGrad.addColorStop(0.58, "rgba(44, 152, 255, 0.3)");
        coreGrad.addColorStop(0.84, "rgba(12, 82, 210, 0.08)");
        coreGrad.addColorStop(1, "rgba(0, 32, 120, 0)");
      }
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreOuterR, 0, TAU);
      ctx.fill();

      // Núcleo incandescente puro
      const hotR = R * (0.148 + beat * 0.036 + corePulse * 0.055);
      const hotGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, hotR);
      hotGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
      hotGrad.addColorStop(0.55, "rgba(248, 253, 255, 0.96)");
      hotGrad.addColorStop(0.86, isLight ? "rgba(145, 218, 255, 0.52)" : "rgba(170, 232, 255, 0.45)");
      hotGrad.addColorStop(1, "rgba(120, 208, 255, 0)");
      ctx.fillStyle = hotGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, hotR, 0, TAU);
      ctx.fill();

      // Anillo de resplandor vítreo sutil dentro del núcleo
      ctx.strokeStyle = isLight ? "rgba(255,255,255,0.85)" : `rgba(255, 255, 255, ${0.42 + beat * 0.3 + explodeWave * 0.28})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, R * (0.205 + beat * 0.02 + corePulse * 0.05), 0, TAU);
      ctx.stroke();

      ctx.restore();
      rafId = requestAnimationFrame(drawFrame);
    }

    function ensureRunning() {
      measure();
      if (!inicio.hidden && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(drawFrame);
      }
    }

    // Eventos de toque e interacción (inmediato, sin lag de 300ms)
    trigger.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      triggerExplosion();
    });

    // Teclado accesible (Enter / Espacio)
    trigger.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerExplosion();
      }
    });

    window.addEventListener("resize", measure, { passive: true });
    window.addEventListener("orientationchange", () => setTimeout(measure, 120), { passive: true });

    // Observar cuándo se muestra u oculta #inicio para ahorrar batería
    const obs = new MutationObserver(ensureRunning);
    obs.observe(inicio, { attributes: true, attributeFilter: ["hidden"] });

    // Exponer disparo suave para reentrada desde menú si se desea
    window.jarvixReactor = { pulse: triggerExplosion, refresh: ensureRunning };

    ensureRunning();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initReactor);
  } else {
    initReactor();
  }
})();
