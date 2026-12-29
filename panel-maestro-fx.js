// J.A.R.V.I.S. — Panel Maestro Holographic FX Engine v2
// Reactor ARC 3D rotativo + Mapa Global en vivo con arcos oro/azul + Partículas + Gráficos neón
(() => {
  const $ = (id) => document.getElementById(id);

  let rafId = null;
  let running = false;
  let lastTime = 0;
  let elapsed = 0;
  let pulseBoost = 0;
  let activeRange = "7d";
  let selectedDayIdx = 5;

  let telemetry = {
    total: 5,
    pro: 3,
    free: 2,
    blocked: 1,
    activeJarvis: 4,
    avgEnergy: 76,
    totalMemItems: 351,
    totalMemKB: 48.2,
    healthPct: 80,
    memPct: 68,
    energyPct: 76
  };

  // ============================================================
  // 1) AMBIENT PARTICLES & NEURAL DEPTH CANVAS
  // ============================================================
  let particles = [];
  let shockwaves = [];

  function initParticles(w, h) {
    particles = [];
    const count = Math.min(48, Math.max(26, Math.round((w * h) / 7200)));
    for (let i = 0; i < count; i += 1) {
      const isGold = Math.random() < 0.34;
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.24,
        vy: -0.06 - Math.random() * 0.22,
        r: isGold ? 1.0 + Math.random() * 1.9 : 0.9 + Math.random() * 1.7,
        alpha: 0.22 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        gold: isGold
      });
    }
  }

  function resizeCanvasHiDPI(canvas) {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function drawAmbient(canvas, dt) {
    const info = resizeCanvasHiDPI(canvas);
    if (!info) return;
    const { ctx, w, h } = info;
    if (!particles.length) initParticles(w, h);

    ctx.clearRect(0, 0, w, h);

    // Subtle volumetric light sweeps
    const sweepY = ((elapsed * 18) % (h + 180)) - 90;
    const sweep = ctx.createLinearGradient(0, sweepY - 50, 0, sweepY + 50);
    sweep.addColorStop(0, "rgba(0, 212, 255, 0)");
    sweep.addColorStop(0.5, `rgba(0, 212, 255, ${(0.032 + pulseBoost * 0.04).toFixed(3)})`);
    sweep.addColorStop(1, "rgba(0, 212, 255, 0)");
    ctx.fillStyle = sweep;
    ctx.fillRect(0, sweepY - 50, w, 100);

    // Shockwave pulses
    for (let i = shockwaves.length - 1; i >= 0; i -= 1) {
      const sw = shockwaves[i];
      sw.r += dt * 260;
      sw.alpha -= dt * 0.85;
      if (sw.alpha <= 0) {
        shockwaves.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.strokeStyle = sw.gold
        ? `rgba(255, 215, 0, ${sw.alpha.toFixed(3)})`
        : `rgba(0, 212, 255, ${sw.alpha.toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.shadowBlur = 14;
      ctx.shadowColor = sw.gold ? "#FFD700" : "#00D4FF";
      ctx.stroke();
      ctx.restore();
    }

    // Neural connections between nearby particles
    const maxDist = 72;
    for (let i = 0; i < particles.length; i += 1) {
      const a = particles[i];
      for (let j = i + 1; j < particles.length; j += 1) {
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < maxDist) {
          const op = (1 - dist / maxDist) * (0.11 + pulseBoost * 0.09);
          ctx.strokeStyle = (a.gold && b.gold)
            ? `rgba(255, 215, 0, ${op.toFixed(3)})`
            : `rgba(0, 212, 255, ${op.toFixed(3)})`;
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // Particles
    const speedScale = 1 + pulseBoost * 1.9;
    particles.forEach((p) => {
      p.x += p.vx * speedScale;
      p.y += p.vy * speedScale;
      if (p.y < -10) {
        p.y = h + 10;
        p.x = Math.random() * w;
      }
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;

      const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 2.6 + p.phase);
      const a = Math.min(1, p.alpha * twinkle + pulseBoost * 0.25);

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.gold
        ? `rgba(255, 224, 96, ${a.toFixed(3)})`
        : `rgba(88, 228, 255, ${a.toFixed(3)})`;
      ctx.shadowBlur = 9;
      ctx.shadowColor = p.gold ? "#FFD700" : "#00D4FF";
      ctx.fill();
    });
    ctx.shadowBlur = 0;
  }

  // ============================================================
  // 2) 3D ROTATING ARC REACTOR (Header + Mini Dock Orb)
  // ============================================================
  function drawArcReactor3D(canvas, mini = false) {
    const info = resizeCanvasHiDPI(canvas);
    if (!info) return;
    const { ctx, w, h } = info;
    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w, h) * (mini ? 0.44 : 0.44);
    const t = elapsed;
    const boost = 1 + pulseBoost * 0.45;

    ctx.clearRect(0, 0, w, h);

    // Outer volumetric halo
    const outerGlow = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.18);
    outerGlow.addColorStop(0, `rgba(120, 238, 255, ${(0.34 * boost).toFixed(3)})`);
    outerGlow.addColorStop(0.45, `rgba(0, 180, 255, ${(0.18 * boost).toFixed(3)})`);
    outerGlow.addColorStop(0.75, "rgba(255, 215, 0, 0.09)");
    outerGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2);
    ctx.fill();

    // Helper for 3D-tilted ellipse ring
    const drawTiltedRing = (radius, tiltX, rotZ, stroke, lineWidth, dash, alpha = 1, glowColor = null) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotZ);
      ctx.scale(1, Math.cos(tiltX));
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      if (dash) ctx.setLineDash(dash);
      if (glowColor) {
        ctx.shadowBlur = mini ? 7 : 11;
        ctx.shadowColor = glowColor;
      }
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    // Subtle gyroscope 3D rings for depth
    drawTiltedRing(R * 0.99, 0.62 + Math.sin(t * 0.9) * 0.08, t * 0.55, "#00D4FF", mini ? 1.0 : 1.3, [8, 12], 0.55, "#00D4FF");
    drawTiltedRing(R * 0.95, 0.72 + Math.cos(t * 0.7) * 0.09, -t * 0.42 + 1.1, "#FFD700", mini ? 0.9 : 1.2, [6, 14], 0.48, "#FFD700");

    // Outer metallic ring + precision ticks
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 0.25);
    ctx.strokeStyle = "rgba(0, 212, 255, 0.72)";
    ctx.lineWidth = mini ? 1.2 : 1.6;
    ctx.shadowBlur = mini ? 6 : 10;
    ctx.shadowColor = "#00D4FF";
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.9, 0, Math.PI * 2);
    ctx.stroke();

    const ticks = mini ? 24 : 36;
    for (let i = 0; i < ticks; i += 1) {
      const ang = (i / ticks) * Math.PI * 2;
      const major = i % 3 === 0;
      const r1 = R * (major ? 0.8 : 0.84);
      const r2 = R * 0.91;
      ctx.strokeStyle = major ? "rgba(255, 224, 96, 0.9)" : "rgba(0, 212, 255, 0.45)";
      ctx.lineWidth = major ? (mini ? 1.0 : 1.3) : 0.7;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
      ctx.stroke();
    }
    ctx.restore();

    // Counter-rotating golden turbine segments
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-t * 0.65);
    const segs = 10;
    for (let i = 0; i < segs; i += 1) {
      const a0 = (i / segs) * Math.PI * 2 + 0.08;
      const a1 = a0 + (Math.PI * 2) / segs - 0.16;
      ctx.strokeStyle = i % 2 === 0 ? "#FFD700" : "#FFE87A";
      ctx.lineWidth = mini ? 1.8 : 2.6;
      ctx.shadowBlur = mini ? 6 : 10;
      ctx.shadowColor = "#FFD700";
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.7, a0, a1);
      ctx.stroke();
    }
    ctx.restore();

    // Rotating electric blue segmented coils
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 1.15);
    const coils = 6;
    for (let i = 0; i < coils; i += 1) {
      const a0 = (i / coils) * Math.PI * 2 + 0.14;
      const a1 = a0 + (Math.PI * 2) / coils - 0.28;
      ctx.strokeStyle = "#48EEFF";
      ctx.lineWidth = mini ? 2.2 : 3.2;
      ctx.shadowBlur = mini ? 8 : 13;
      ctx.shadowColor = "#00D4FF";
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.54, a0, a1);
      ctx.stroke();
    }
    ctx.restore();

    // Spinning triangular energy lattice (Mark VII signature)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-t * 0.85);
    ctx.strokeStyle = "rgba(186, 246, 255, 0.85)";
    ctx.lineWidth = mini ? 1.0 : 1.3;
    ctx.shadowBlur = 9;
    ctx.shadowColor = "#00D4FF";
    ctx.beginPath();
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * R * 0.42;
      const py = Math.sin(a) * R * 0.42;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Pulsing white-hot core plasma
    const corePulse = 0.88 + 0.12 * Math.sin(t * 4.5);
    const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.36 * boost);
    coreGrad.addColorStop(0, "#FFFFFF");
    coreGrad.addColorStop(0.32, `rgba(175, 248, 255, ${(0.95 * corePulse).toFixed(3)})`);
    coreGrad.addColorStop(0.68, `rgba(0, 212, 255, ${(0.58 * corePulse).toFixed(3)})`);
    coreGrad.addColorStop(1, "rgba(0, 212, 255, 0)");
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.38 * boost, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting spark nodes
    for (let i = 0; i < 3; i += 1) {
      const ang = t * (1.8 + i * 0.5) + i * 2.1;
      const ox = cx + Math.cos(ang) * R * 0.78;
      const oy = cy + Math.sin(ang) * R * 0.78 * (0.68 + 0.2 * Math.sin(t + i));
      ctx.beginPath();
      ctx.arc(ox, oy, mini ? 1.2 : 1.7, 0, Math.PI * 2);
      ctx.fillStyle = i === 1 ? "#FFE87A" : "#A6F6FF";
      ctx.shadowBlur = 8;
      ctx.shadowColor = i === 1 ? "#FFD700" : "#00D4FF";
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  // ============================================================
  // 3) GLOBAL HOLOGRAPHIC MAP (Dot-matrix continents + live flying gold/blue arcs)
  // ============================================================
  // Compact stylized world continent polygons in [lon, lat]
  const CONTINENTS = [
    // North America
    [[-166,66],[-156,70],[-138,70],[-124,69],[-104,68],[-84,65],[-75,60],[-62,56],[-56,48],[-66,44],[-70,41],[-76,35],[-81,25],[-84,29],[-91,29],[-97,26],[-96,19],[-88,21],[-86,16],[-83,10],[-79,9],[-82,8],[-88,13],[-94,16],[-105,20],[-110,24],[-114,31],[-118,33],[-124,41],[-125,49],[-136,56],[-146,60],[-158,57],[-164,61]],
    // Greenland
    [[-52,60],[-42,60],[-34,67],[-22,74],[-26,81],[-44,82],[-60,79],[-62,73],[-56,66]],
    // South America
    [[-79,9],[-72,11],[-62,10],[-51,2],[-44,-2],[-35,-6],[-36,-12],[-41,-22],[-48,-28],[-54,-35],[-62,-40],[-67,-49],[-70,-55],[-74,-52],[-73,-42],[-71,-30],[-71,-18],[-78,-10],[-81,-4],[-78,2]],
    // Europe
    [[-9,37],[-9,43],[-2,43],[2,47],[4,52],[9,55],[10,59],[5,61],[11,66],[20,70],[32,69],[42,66],[48,62],[52,55],[46,47],[38,44],[29,42],[24,38],[18,40],[13,44],[9,44],[5,43],[0,39],[-5,36]],
    // UK / Ireland
    [[-6,50],[-5,55],[-3,58],[1,57],[1,51]],
    // Africa
    [[-17,15],[-12,24],[-7,33],[2,36],[11,36],[15,32],[25,31],[33,31],[38,21],[43,12],[51,11],[48,4],[41,-4],[40,-14],[35,-24],[31,-30],[23,-34],[18,-34],[15,-26],[12,-16],[10,-4],[5,4],[-4,5],[-11,6],[-16,11]],
    // Madagascar
    [[44,-24],[47,-14],[50,-14],[48,-23]],
    // Asia
    [[28,41],[38,42],[46,47],[52,56],[48,64],[58,70],[74,73],[96,74],[118,73],[140,70],[162,67],[174,64],[164,57],[156,51],[146,53],[138,44],[130,38],[122,39],[121,31],[120,23],[110,20],[108,14],[104,9],[102,2],[99,8],[96,16],[88,22],[82,16],[77,8],[72,18],[67,25],[58,24],[52,27],[48,29],[44,20],[40,14],[36,22],[34,30],[36,36],[28,37]],
    // Japan
    [[130,32],[134,35],[139,37],[142,43],[144,44],[141,38],[136,33]],
    // SE Asia Islands (Sumatra / Java / Borneo / Philippines)
    [[96,4],[104,-5],[106,-7],[114,-8],[113,-6],[103,1]],
    [[109,1],[116,5],[118,1],[115,-3],[110,-3]],
    [[120,18],[125,13],[125,7],[121,10]],
    // Australia
    [[114,-22],[122,-18],[131,-12],[137,-12],[143,-12],[149,-20],[153,-28],[150,-36],[142,-38],[134,-33],[124,-34],[115,-34],[114,-27]],
    // New Zealand
    [[167,-45],[172,-42],[176,-37],[174,-41],[170,-46]]
  ];

  // Key global hubs
  const HUBS = [
    { name: "Managua", lat: 12.14, lon: -86.25, region: "AMÉRICA", gold: true },
    { name: "New York", lat: 40.71, lon: -74.01, region: "AMÉRICA", gold: false },
    { name: "Los Ángeles", lat: 34.05, lon: -118.24, region: "AMÉRICA", gold: false },
    { name: "São Paulo", lat: -23.55, lon: -46.63, region: "AMÉRICA", gold: true },
    { name: "Madrid", lat: 40.42, lon: -3.70, region: "EUROPA", gold: true },
    { name: "London", lat: 51.51, lon: -0.13, region: "EUROPA", gold: false },
    { name: "Berlin", lat: 52.52, lon: 13.40, region: "EUROPA", gold: false },
    { name: "Cairo", lat: 30.04, lon: 31.24, region: "OTROS", gold: false },
    { name: "Dubai", lat: 25.20, lon: 55.27, region: "ASIA", gold: true },
    { name: "Mumbai", lat: 19.08, lon: 72.88, region: "ASIA", gold: false },
    { name: "Singapore", lat: 1.35, lon: 103.82, region: "ASIA", gold: false },
    { name: "Tokyo", lat: 35.68, lon: 139.65, region: "ASIA", gold: true },
    { name: "Sydney", lat: -33.87, lon: 151.21, region: "OTROS", gold: false }
  ];

  // Active flight paths between continents
  const ROUTES = [
    { from: 0, to: 4, gold: true, speed: 0.24, offset: 0.0 },
    { from: 0, to: 1, gold: false, speed: 0.30, offset: 0.35 },
    { from: 0, to: 3, gold: true, speed: 0.26, offset: 0.62 },
    { from: 1, to: 5, gold: false, speed: 0.28, offset: 0.14 },
    { from: 4, to: 8, gold: true, speed: 0.23, offset: 0.48 },
    { from: 5, to: 6, gold: false, speed: 0.34, offset: 0.78 },
    { from: 4, to: 7, gold: false, speed: 0.27, offset: 0.22 },
    { from: 8, to: 11, gold: true, speed: 0.22, offset: 0.56 },
    { from: 9, to: 10, gold: false, speed: 0.29, offset: 0.85 },
    { from: 10, to: 12, gold: true, speed: 0.25, offset: 0.41 },
    { from: 2, to: 1, gold: false, speed: 0.32, offset: 0.10 },
    { from: 3, to: 4, gold: true, speed: 0.21, offset: 0.68 }
  ];

  function pointInPoly(lon, lat, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0];
      const yi = poly[i][1];
      const xj = poly[j][0];
      const yj = poly[j][1];
      const intersect = ((yi > lat) !== (yj > lat))
        && (lon < ((xj - xi) * (lat - yi)) / ((yj - yi) || 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  let mapDotsCache = null;
  function getMapDots() {
    if (mapDotsCache) return mapDotsCache;
    const dots = [];
    for (let lat = -54; lat <= 78; lat += 4.3) {
      for (let lon = -168; lon <= 176; lon += 4.3) {
        if (CONTINENTS.some((poly) => pointInPoly(lon, lat, poly))) {
          dots.push({ lon, lat, seed: Math.abs(Math.sin(lon * 12.9898 + lat * 78.233)) });
        }
      }
    }
    mapDotsCache = dots;
    return dots;
  }

  function project(lon, lat, w, h) {
    const padX = 8;
    const padY = 10;
    const x = padX + ((lon + 172) / 352) * (w - padX * 2);
    const y = padY + ((80 - lat) / 138) * (h - padY * 2);
    return { x, y };
  }

  let lastCoordIdx = -1;
  function drawGlobalMap(canvas) {
    const info = resizeCanvasHiDPI(canvas);
    if (!info) return;
    const { ctx, w, h } = info;
    const t = elapsed;

    ctx.clearRect(0, 0, w, h);

    // Subtle deep holographic grid
    ctx.strokeStyle = "rgba(0, 180, 255, 0.08)";
    ctx.lineWidth = 0.6;
    for (let i = 1; i < 6; i += 1) {
      const y = (h / 6) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let i = 1; i < 8; i += 1) {
      const x = (w / 8) * i;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // Soft continent glow pools under major regions
    const regionGlows = [
      { lon: -88, lat: 24, r: w * 0.16, c: "rgba(0, 180, 255, 0.14)" },
      { lon: 12, lat: 48, r: w * 0.15, c: "rgba(0, 212, 255, 0.18)" },
      { lon: 108, lat: 30, r: w * 0.18, c: "rgba(255, 215, 0, 0.12)" },
      { lon: -52, lat: -18, r: w * 0.12, c: "rgba(255, 215, 0, 0.09)" }
    ];
    regionGlows.forEach((g) => {
      const pt = project(g.lon, g.lat, w, h);
      const rg = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, g.r);
      rg.addColorStop(0, g.c);
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, g.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Dotted glowing continents
    const dots = getMapDots();
    dots.forEach((d) => {
      const pt = project(d.lon, d.lat, w, h);
      const shimmer = 0.72 + 0.28 * Math.sin(t * 2.1 + d.seed * 12);
      const isHighlight = d.seed > 0.87;
      ctx.fillStyle = isHighlight
        ? `rgba(255, 224, 110, ${(0.58 * shimmer).toFixed(3)})`
        : `rgba(38, 196, 255, ${(0.62 * shimmer).toFixed(3)})`;
      ctx.fillRect(pt.x - 1, pt.y - 1, isHighlight ? 2.2 : 1.7, isHighlight ? 2.2 : 1.7);
    });

    // Vertical holographic scanner line
    const scanX = ((t * 36) % (w + 60)) - 30;
    const scanGrad = ctx.createLinearGradient(scanX - 24, 0, scanX + 24, 0);
    scanGrad.addColorStop(0, "rgba(0, 212, 255, 0)");
    scanGrad.addColorStop(0.5, "rgba(0, 212, 255, 0.14)");
    scanGrad.addColorStop(1, "rgba(0, 212, 255, 0)");
    ctx.fillStyle = scanGrad;
    ctx.fillRect(scanX - 24, 0, 48, h);

    // Flying gold & electric-blue light arcs between continents
    ROUTES.forEach((route) => {
      const a = HUBS[route.from];
      const b = HUBS[route.to];
      const p0 = project(a.lon, a.lat, w, h);
      const p2 = project(b.lon, b.lat, w, h);
      const mx = (p0.x + p2.x) / 2;
      const dist = Math.hypot(p2.x - p0.x, p2.y - p0.y);
      const lift = Math.min(h * 0.44, Math.max(18, dist * 0.36));
      const p1 = { x: mx, y: Math.min(p0.y, p2.y) - lift * 0.72 + Math.abs(p0.y - p2.y) * 0.15 };

      // Faint base arc
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
      ctx.strokeStyle = route.gold ? "rgba(255, 215, 0, 0.28)" : "rgba(0, 212, 255, 0.28)";
      ctx.lineWidth = 1.05;
      ctx.stroke();

      // Animated comet trail
      const u = (t * route.speed + route.offset) % 1;
      const tailLen = 0.22;
      const steps = 16;
      for (let s = 0; s < steps; s += 1) {
        const f0 = Math.max(0, u - tailLen * (1 - s / steps));
        const f1 = Math.max(0, u - tailLen * (1 - (s + 1) / steps));
        if (f1 <= f0) continue;
        const evalQ = (q) => {
          const iq = 1 - q;
          return {
            x: iq * iq * p0.x + 2 * iq * q * p1.x + q * q * p2.x,
            y: iq * iq * p0.y + 2 * iq * q * p1.y + q * q * p2.y
          };
        };
        const s0 = evalQ(f0);
        const s1 = evalQ(f1);
        const alpha = Math.pow((s + 1) / steps, 1.8) * 0.95;
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.strokeStyle = route.gold
          ? `rgba(255, 224, 96, ${alpha.toFixed(3)})`
          : `rgba(88, 232, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.1 + (s / steps) * 1.4;
        ctx.stroke();
      }

      // Bright flying light head
      const iu = 1 - u;
      const hx = iu * iu * p0.x + 2 * iu * u * p1.x + u * u * p2.x;
      const hy = iu * iu * p0.y + 2 * iu * u * p1.y + u * u * p2.y;
      ctx.beginPath();
      ctx.arc(hx, hy, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = route.gold ? "#FFF5BF" : "#FFFFFF";
      ctx.shadowBlur = 11;
      ctx.shadowColor = route.gold ? "#FFD700" : "#00D4FF";
      ctx.fill();
      ctx.restore();
    });

    // Pulsing city hub beacons
    HUBS.forEach((hub, idx) => {
      const pt = project(hub.lon, hub.lat, w, h);
      const ripple = (t * 0.9 + idx * 0.37) % 1;
      const rr = 2.5 + ripple * (hub.gold ? 11 : 8);
      const ra = (1 - ripple) * 0.65;

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, rr, 0, Math.PI * 2);
      ctx.strokeStyle = hub.gold
        ? `rgba(255, 215, 0, ${ra.toFixed(3)})`
        : `rgba(0, 212, 255, ${ra.toFixed(3)})`;
      ctx.lineWidth = 1.0;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, hub.gold ? 2.5 : 2.0, 0, Math.PI * 2);
      ctx.fillStyle = hub.gold ? "#FFE87A" : "#7EE8FF";
      ctx.shadowBlur = 10;
      ctx.shadowColor = hub.gold ? "#FFD700" : "#00D4FF";
      ctx.fill();
    });
    ctx.shadowBlur = 0;

    // Update live coordinates label every ~3.5s
    const cIdx = Math.floor(t / 3.5) % HUBS.length;
    if (cIdx !== lastCoordIdx) {
      lastCoordIdx = cIdx;
      const coordEl = $("pm-globe-coords");
      if (coordEl) {
        const hItem = HUBS[cIdx];
        const latStr = `${Math.abs(hItem.lat).toFixed(4)} ${hItem.lat >= 0 ? "N" : "S"}`;
        const lonStr = `${Math.abs(hItem.lon).toFixed(4)} ${hItem.lon >= 0 ? "E" : "W"}`;
        coordEl.textContent = `LAT ${latStr} · LON ${lonStr}`;
      }
    }
  }

  // ============================================================
  // 4) NEON GLOW ACTIVITY AREA CHART + SYSTEM HEALTH GAUGES
  // ============================================================
  function buildActivitySeries(total) {
    const safeTotal = Math.max(1, total);
    if (activeRange === "30d") {
      const weights = [0.42, 0.50, 0.58, 0.72, 0.84, 1.0, 0.90];
      const labels = ["S1", "S2", "S3", "S4", "S5", "S6", "HOY"];
      return labels.map((label, i) => ({
        label,
        value: Math.max(1, Math.round(safeTotal * weights[i]))
      }));
    }
    const weights = [0.46, 0.56, 0.68, 0.74, 0.88, 1.0, 0.92];
    const labels = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
    return labels.map((label, i) => ({
      label,
      value: Math.max(1, Math.round(safeTotal * weights[i]))
    }));
  }

  function renderActivityChart() {
    const host = $("pm-activity-chart");
    if (!host) return;
    const series = buildActivitySeries(telemetry.total);
    const maxVal = Math.max(...series.map((d) => d.value), 5);
    const ceilVal = Math.ceil(maxVal * 1.25);
    const W = 220;
    const H = 114;
    const padL = 22;
    const padR = 10;
    const padT = 22;
    const padB = 18;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const pts = series.map((d, i) => ({
      ...d,
      x: padL + (i / (series.length - 1)) * plotW,
      y: padT + plotH - (d.value / ceilVal) * plotH
    }));

    // Smooth cubic bezier path
    const makePath = (arr) => {
      if (!arr.length) return "";
      let d = `M ${arr[0].x.toFixed(1)} ${arr[0].y.toFixed(1)}`;
      for (let i = 1; i < arr.length; i += 1) {
        const p0 = arr[i - 1];
        const p1 = arr[i];
        const cx = ((p0.x + p1.x) / 2).toFixed(1);
        d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
      }
      return d;
    };

    const linePath = makePath(pts);
    const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

    const sel = pts[Math.min(selectedDayIdx, pts.length - 1)] || pts[pts.length - 1];
    const tipText = `${sel.value} usuario${sel.value === 1 ? "" : "s"}`;
    const tipW = Math.max(58, tipText.length * 5.2 + 12);
    const tipX = Math.max(padL, Math.min(W - padR - tipW, sel.x - tipW / 2));
    const tipY = Math.max(2, sel.y - 22);

    const gridSteps = [0, 0.33, 0.66, 1];
    const grids = gridSteps.map((g) => {
      const y = (padT + plotH - g * plotH).toFixed(1);
      const val = Math.round(g * ceilVal);
      return `
        <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(0, 212, 255, 0.13)" stroke-width="0.6" stroke-dasharray="2 3"/>
        <text x="${padL - 4}" y="${Number(y) + 2.5}" text-anchor="end" fill="rgba(165, 206, 232, 0.6)" font-size="6.8" font-family="Rajdhani, sans-serif">${val}</text>
      `;
    }).join("");

    const nodes = pts.map((p, i) => {
      const isSel = i === selectedDayIdx;
      const isGold = i >= pts.length - 2;
      const color = isGold ? "#FFE46B" : "#5CEEFF";
      return `
        <g class="pm-chart-node" data-day-idx="${i}" style="cursor:pointer;">
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="10" fill="transparent"/>
          ${isSel ? `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5.5" fill="none" stroke="${color}" stroke-width="0.9" opacity="0.7"/>` : ""}
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isSel ? "3.2" : "2.1"}" fill="#FFFFFF" stroke="${color}" stroke-width="1.3" filter="url(#pmNeonGlow)"/>
          <text x="${p.x.toFixed(1)}" y="${H - 4}" text-anchor="middle" fill="${isSel ? "#FFE87A" : "rgba(182, 216, 240, 0.72)"}" font-size="7" font-weight="${isSel ? "700" : "500"}" font-family="Rajdhani, sans-serif">${p.label}</text>
        </g>
      `;
    }).join("");

    host.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="pm-chart-svg" role="img" aria-label="Gráfico de actividad de usuarios">
        <defs>
          <linearGradient id="pmLineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#00D4FF"/>
            <stop offset="68%" stop-color="#60F0FF"/>
            <stop offset="100%" stop-color="#FFD700"/>
          </linearGradient>
          <linearGradient id="pmAreaGrad" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stop-color="rgba(0, 212, 255, 0.34)"/>
            <stop offset="65%" stop-color="rgba(0, 180, 255, 0.16)"/>
            <stop offset="100%" stop-color="rgba(255, 215, 0, 0.24)"/>
          </linearGradient>
          <filter id="pmNeonGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.2" result="blur"/>
            <feMerge>
              <feMergeNode in="blur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        ${grids}
        <path d="${areaPath}" fill="url(#pmAreaGrad)"/>
        <path d="${linePath}" fill="none" stroke="url(#pmLineGrad)" stroke-width="2.1" stroke-linecap="round" filter="url(#pmNeonGlow)"/>
        <line x1="${sel.x.toFixed(1)}" y1="${sel.y.toFixed(1)}" x2="${sel.x.toFixed(1)}" y2="${(padT + plotH).toFixed(1)}" stroke="rgba(255, 224, 96, 0.65)" stroke-width="0.9" stroke-dasharray="2 2"/>
        <g filter="url(#pmNeonGlow)">
          <rect x="${tipX.toFixed(1)}" y="${tipY.toFixed(1)}" width="${tipW}" height="14" rx="7" fill="rgba(5, 18, 36, 0.94)" stroke="rgba(255, 215, 0, 0.85)" stroke-width="0.9"/>
          <text x="${(tipX + tipW / 2).toFixed(1)}" y="${(tipY + 9.4).toFixed(1)}" text-anchor="middle" fill="#FFE87A" font-size="6.8" font-weight="700" font-family="Orbitron, sans-serif">${tipText}</text>
        </g>
        ${nodes}
      </svg>
    `;

    host.querySelectorAll("[data-day-idx]").forEach((node) => {
      node.addEventListener("click", () => {
        selectedDayIdx = Number(node.getAttribute("data-day-idx")) || 0;
        renderActivityChart();
      });
    });
  }

  function setGaugeArc(id, pct, r) {
    const circle = $(id);
    if (!circle) return;
    const c = 2 * Math.PI * r;
    const clamped = Math.max(4, Math.min(100, pct));
    circle.setAttribute("stroke-dasharray", `${c.toFixed(2)}`);
    circle.setAttribute("stroke-dashoffset", `${(c * (1 - clamped / 100)).toFixed(2)}`);
  }

  function renderGauges() {
    const healthEl = $("pm-health-pct");
    const healthLbl = $("pm-health-lbl");
    const memEl = $("pm-mem-pct");
    const energyEl = $("pm-energy-pct");

    setGaugeArc("pm-gauge-health-arc", telemetry.healthPct, 36);
    setGaugeArc("pm-gauge-health-gold", Math.min(100, telemetry.healthPct * 0.72), 29);
    setGaugeArc("pm-gauge-mem-arc", telemetry.memPct, 17);
    setGaugeArc("pm-gauge-energy-arc", telemetry.energyPct, 17);

    if (healthEl) healthEl.textContent = `${telemetry.healthPct}%`;
    if (healthLbl) {
      healthLbl.textContent = telemetry.healthPct >= 80
        ? "ÓPTIMO"
        : (telemetry.healthPct >= 50 ? "ESTABLE" : "ALERTA");
    }
    if (memEl) memEl.textContent = `${telemetry.memPct}%`;
    if (energyEl) energyEl.textContent = `${telemetry.energyPct}%`;
  }

  // ============================================================
  // 5) MAIN LOOP
  // ============================================================
  function frame(now) {
    if (!running) return;
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    elapsed += dt;
    pulseBoost = Math.max(0, pulseBoost - dt * 1.4);

    const bgCanvas = $("pm-bg-canvas");
    const rxCanvas = $("pm-reactor-canvas");
    const dockCanvas = $("pm-dock-reactor-canvas");
    const globeCanvas = $("pm-globe-canvas");

    if (bgCanvas) drawAmbient(bgCanvas, dt);
    if (rxCanvas) drawArcReactor3D(rxCanvas, false);
    if (dockCanvas) drawArcReactor3D(dockCanvas, true);
    if (globeCanvas) drawGlobalMap(globeCanvas);

    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    lastTime = 0;
    const bgCanvas = $("pm-bg-canvas");
    if (bgCanvas) {
      const rect = bgCanvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) initParticles(rect.width, rect.height);
    }
    renderActivityChart();
    renderGauges();
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    shockwaves = [];
  }

  function pulse() {
    pulseBoost = 1;
    const bgCanvas = $("pm-bg-canvas");
    if (bgCanvas) {
      const r = bgCanvas.getBoundingClientRect();
      shockwaves.push({ x: r.width / 2, y: r.height - 40, r: 14, alpha: 0.9, gold: false });
      shockwaves.push({ x: r.width / 2, y: r.height - 40, r: 4, alpha: 0.85, gold: true });
      shockwaves.push({ x: 42, y: 42, r: 10, alpha: 0.72, gold: true });
    }
  }

  function updateTelemetry(next) {
    telemetry = { ...telemetry, ...next };
    const pillEl = $("pm-globe-pill");
    if (pillEl) {
      pillEl.textContent = `${telemetry.total} usuario${telemetry.total === 1 ? "" : "s"}`;
    }
    renderActivityChart();
    renderGauges();
  }

  function setRange(range) {
    activeRange = range === "30d" ? "30d" : "7d";
    selectedDayIdx = activeRange === "30d" ? 5 : 5;
    renderActivityChart();
  }

  // Range toggle wiring
  function bindRangeToggle() {
    const rangeBtn = $("pm-range-btn");
    if (!rangeBtn || rangeBtn.dataset.bound) return;
    rangeBtn.dataset.bound = "1";
    rangeBtn.addEventListener("click", () => {
      const next = activeRange === "7d" ? "30d" : "7d";
      setRange(next);
      rangeBtn.textContent = next === "7d" ? "7 días ▾" : "30 días ▾";
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindRangeToggle);
  } else {
    bindRangeToggle();
  }

  window.jarvisMasterFX = { start, stop, pulse, updateTelemetry, setRange };
})();
