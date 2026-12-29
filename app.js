// J.A.R.V.I.S. — Controlador principal (Módulos, Calendario, Mi Panel, Chat, Energía)
(() => {
  const $ = (id) => document.getElementById(id);
  const KEY_PREFIX = "jp_";

  const read = (k, fallback = null) => {
    try {
      const v = localStorage.getItem(KEY_PREFIX + k);
      return v === null ? fallback : v;
    } catch {
      return fallback;
    }
  };

  const write = (k, v) => {
    try {
      localStorage.setItem(KEY_PREFIX + k, v);
      return true;
    } catch {
      return false;
    }
  };

  const readJSON = (k, fallback) => {
    try {
      const raw = read(k);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const writeJSON = (k, val) => write(k, JSON.stringify(val));

  // Constantes de referencia temporal (HOY = Martes 29 de diciembre de 2026)
  const TODAY_ISO = "2026-12-29";
  const MONTHS_ES = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];
  const MONTHS_SHORT = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
  const DAYS_FULL = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const DAYS_UPPER = ["DOMINGO", "LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"];

  const BASE_MEMORIES = 128;
  const XP_MAX = 3500;
  let xpCurrent = Number(read("xp", "2450")) || 2450;

  let toastTimer = null;
  function toast(msg) {
    const el = $("hud-toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
  }

  // Sonido futurista sutil
  function playChime(freqStart = 320, freqEnd = 680, dur = 0.14) {
    if (read("sonido", "1") === "0") return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + dur);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.04);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    } catch {
      // Silencio si el navegador bloquea autoplay
    }
  }

  function vibrate(ms = 12) {
    if (read("vibra", "1") === "1") navigator.vibrate?.(ms);
  }

  // Nombre de usuario (por defecto Jacbil)
  function getUserName() {
    return (read("nombre", "Jacbil") || "Jacbil").trim() || "Jacbil";
  }

  function syncUserIdentity() {
    const name = getUserName();
    document.querySelectorAll(".js-user-name").forEach((el) => {
      el.textContent = name;
    });
    const nameInput = $("user-name-input");
    if (nameInput) nameInput.value = name;

    const photo = read("foto");
    const avPhoto = $("av-photo");
    const avJ = $("av-j-3d");
    const fotoSub = $("foto-sub");
    if (photo && avPhoto && avJ) {
      avPhoto.src = photo;
      avPhoto.hidden = false;
      avJ.hidden = true;
      if (fotoSub) fotoSub.textContent = "Avatar personalizado activo";
    } else if (avPhoto && avJ) {
      avPhoto.hidden = true;
      avJ.hidden = false;
      if (fotoSub) fotoSub.textContent = "Actualiza tu avatar";
    }
  }

  // Navegación entre pantallas
  const SCREENS = ["reactor", "modulos", "calendario", "panel", "chat", "energia"];
  let currentScreen = "reactor";

  function goTo(id, silent = false) {
    if (!SCREENS.includes(id)) return;
    currentScreen = id;
    SCREENS.forEach((s) => {
      const el = $(s);
      if (el) el.hidden = s !== id;
    });

    document.querySelectorAll(".hud-nav-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.go === id);
    });
    const coreNav = $("btn-core-pulse");
    if (coreNav) coreNav.classList.toggle("is-active", id === "reactor");

    const shell = $("app-shell");
    if (shell) shell.classList.toggle("is-reactor-mode", id === "reactor");

    const viewport = $("screen-viewport");
    if (viewport) {
      viewport.scrollTop = 0;
      viewport.classList.toggle("is-reactor-view", id === "reactor");
    }

    if (id === "reactor") {
      requestAnimationFrame(() => window.jarvisFX?.resizeBigReactor?.());
    }
    if (id === "calendario") renderCalendar();
    if (id === "energia") renderEnergy();
    if (id === "chat") renderChat();
    if (id === "panel") syncPanelStats();
    if (id !== "panel") resetSecretTap();

    if (!silent) {
      playChime(360, 560, 0.08);
      vibrate(10);
    }
  }

  document.querySelectorAll("[data-go]").forEach((el) => {
    el.addEventListener("click", () => {
      const target = el.dataset.go;
      if (target === "reactor" && currentScreen === "reactor") {
        window.jarvisFX?.bigPulse?.();
        playChime(520, 980, 0.16);
        vibrate(12);
        return;
      }
      goTo(target);
    });
  });

  // Reactor MK VII y pulso central
  const triggerReactorPulse = (nx = 0.78, ny = 0.16) => {
    window.jarvisFX?.pulse?.(nx, ny);
    const arc = $("arc-mk7");
    if (arc) {
      arc.classList.remove("is-pulsing");
      void arc.offsetWidth;
      arc.classList.add("is-pulsing");
    }
    playChime(220, 880, 0.24);
    vibrate(20);
  };

  $("arc-mk7")?.addEventListener("click", () => {
    triggerReactorPulse(0.76, 0.16);
    toast("Reactor MK VII · Núcleo estable al 87%");
  });

  $("big-reactor-trigger")?.addEventListener("click", () => {
    window.jarvisFX?.bigPulse?.();
    playChime(520, 980, 0.16);
    vibrate(12);
  });

  $("btn-rx-voice")?.addEventListener("click", () => {
    $("btn-mic")?.click();
  });

  $("btn-rx-mic")?.addEventListener("click", () => {
    $("btn-mic")?.click();
  });

  $("rx-listen-copy")?.addEventListener("click", () => {
    goTo("chat");
    setTimeout(() => $("ask-input")?.focus(), 140);
  });

  $("btn-alerts")?.addEventListener("click", () => {
    const evs = readJSON("eventos", []).filter((e) => e.d === TODAY_ISO);
    if (evs.length) {
      toast(`${evs.length} evento(s) para hoy, 29 de dic.`);
    } else {
      toast("Sistema Óptimo · Sin alertas pendientes");
    }
  });

  $("btn-quick-settings")?.addEventListener("click", () => openModal("modal-ajustes"));

  // ============================================================
  // PANTALLA 1 — MI PANEL (Stats, XP, Foto, Modo Oscuro, Gemini, Memoria)
  // ============================================================
  function addXP(amount) {
    xpCurrent = Math.min(XP_MAX, xpCurrent + amount);
    write("xp", String(xpCurrent));
    syncPanelStats();
  }

  function syncPanelStats() {
    const extraMem = readJSON("memoria", []).length;
    const totalMem = BASE_MEMORIES + extraMem;
    const memStat = $("stat-memorias");
    const memModal = $("mem-count-modal");
    if (memStat) memStat.textContent = String(totalMem);
    if (memModal) memModal.textContent = String(totalMem);

    const pct = Math.min(100, Math.round((xpCurrent / XP_MAX) * 100));
    const fill = $("xp-fill");
    const nums = $("xp-nums");
    const track = $("xp-track");
    if (fill) fill.style.width = `${pct}%`;
    if (track) track.setAttribute("aria-valuenow", String(pct));
    if (nums) {
      nums.innerHTML = `<strong>${pct}%</strong> · ${xpCurrent.toLocaleString("en-US")} / ${XP_MAX.toLocaleString("en-US")} XP`;
    }

    const hasKey = Boolean((read("llave", "") || "").trim());
    const gemSub = $("gemini-sub");
    if (gemSub) gemSub.textContent = hasKey ? "API Key conectada ✓" : "Configura tu API Key";
    const chatTag = $("chat-mode-tag");
    if (chatTag) chatTag.textContent = hasKey ? "GEMINI AI CONECTADO EN LÍNEA" : "NÚCLEO INTELIGENTE LOCAL";
  }

  // Cambiar foto de perfil
  $("foto-input")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      const size = Math.min(img.width, img.height);
      c.width = 256;
      c.height = 256;
      c.getContext("2d").drawImage(img, (img.width - size) / 2, (img.height - size) / 2, size, size, 0, 0, 256, 256);
      write("foto", c.toDataURL("image/jpeg", 0.88));
      URL.revokeObjectURL(img.src);
      syncUserIdentity();
      toast("Avatar actualizado");
      addXP(25);
    };
    img.src = URL.createObjectURL(file);
  });

  // Modo Oscuro toggle
  function applyTheme() {
    const isLight = read("claro", "0") === "1";
    document.body.classList.toggle("theme-light", isLight);
    const btn = $("btn-modo-oscuro");
    const toggle = $("modo-toggle");
    const sub = $("modo-sub");
    if (btn) btn.setAttribute("aria-checked", String(!isLight));
    if (toggle) toggle.classList.toggle("is-on", !isLight);
    if (sub) sub.textContent = isLight ? "Tema actual: Claro" : "Tema actual: Oscuro";
  }

  $("btn-modo-oscuro")?.addEventListener("click", () => {
    const isLight = read("claro", "0") === "1";
    write("claro", isLight ? "0" : "1");
    applyTheme();
    playChime(isLight ? 420 : 620, isLight ? 240 : 780, 0.12);
    toast(isLight ? "Modo Oscuro activado" : "Modo Claro activado");
  });

  // Modales holográficos
  function openModal(id) {
    const el = $(id);
    if (!el) return;
    el.hidden = false;
    if (id === "modal-gemini") {
      const input = $("gemini-key-input");
      if (input) input.value = read("llave", "") || "";
      const status = $("gemini-modal-status");
      if (status) status.textContent = "";
    }
    if (id === "modal-memoria") renderMemories();
    if (id === "modal-ajustes") syncPrefsUI();
  }

  function closeAllModals() {
    document.querySelectorAll(".hud-modal-backdrop").forEach((m) => { m.hidden = true; });
  }

  document.querySelectorAll("[data-open-modal]").forEach((el) => {
    el.addEventListener("click", () => openModal(el.dataset.openModal));
  });

  document.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", closeAllModals);
  });

  document.querySelectorAll(".hud-modal-backdrop").forEach((bd) => {
    bd.addEventListener("click", (e) => {
      if (e.target === bd) closeAllModals();
    });
  });

  // Modal Llave de Gemini
  $("btn-save-key")?.addEventListener("click", () => {
    const key = ($("gemini-key-input")?.value || "").trim();
    write("llave", key);
    syncPanelStats();
    const status = $("gemini-modal-status");
    if (status) status.textContent = key ? "Llave guardada correctamente." : "Llave removida.";
    toast(key ? "Gemini conectado" : "Llave de Gemini borrada");
  });

  $("btn-clear-key")?.addEventListener("click", () => {
    write("llave", "");
    const input = $("gemini-key-input");
    if (input) input.value = "";
    syncPanelStats();
    const status = $("gemini-modal-status");
    if (status) status.textContent = "Llave eliminada del dispositivo.";
  });

  // Modal Mi Memoria
  function renderMemories() {
    const list = $("mem-list");
    if (!list) return;
    const mems = readJSON("memoria", []);
    list.textContent = "";
    if (!mems.length) {
      const empty = document.createElement("p");
      empty.className = "modal-desc";
      empty.textContent = "Tus 128 memorias base del núcleo están activas. Agrega un nuevo recuerdo arriba para ampliar el contexto.";
      list.append(empty);
      return;
    }
    mems.forEach((m, idx) => {
      const row = document.createElement("div");
      row.className = "mem-row";
      const txt = document.createElement("span");
      txt.textContent = m;
      const del = document.createElement("button");
      del.type = "button";
      del.className = "ev-del-btn";
      del.textContent = "×";
      del.setAttribute("aria-label", "Eliminar memoria");
      del.onclick = () => {
        const next = readJSON("memoria", []);
        next.splice(idx, 1);
        writeJSON("memoria", next);
        renderMemories();
        syncPanelStats();
      };
      row.append(txt, del);
      list.append(row);
    });
  }

  $("btn-add-mem")?.addEventListener("click", () => {
    const input = $("mem-new-input");
    const val = (input?.value || "").trim();
    if (!val) return;
    const mems = readJSON("memoria", []);
    if (!mems.includes(val)) {
      mems.unshift(val);
      writeJSON("memoria", mems);
      addXP(15);
    }
    if (input) input.value = "";
    renderMemories();
    syncPanelStats();
    toast("Recuerdo guardado en memoria");
  });

  $("btn-export-backup")?.addEventListener("click", () => {
    const dump = {};
    Object.keys(localStorage)
      .filter((k) => k.startsWith(KEY_PREFIX) && k !== "jp_llave")
      .forEach((k) => { dump[k] = localStorage.getItem(k); });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" }));
    a.download = "jarvis-respaldo.json";
    a.click();
    toast("Respaldo exportado");
  });

  $("import-backup-input")?.addEventListener("change", async (e) => {
    try {
      const file = e.target.files?.[0];
      if (!file) return;
      const data = JSON.parse(await file.text());
      Object.entries(data).forEach(([k, v]) => {
        if (k.startsWith(KEY_PREFIX)) localStorage.setItem(k, String(v));
      });
      syncUserIdentity();
      syncPanelStats();
      applyTheme();
      renderMemories();
      toast("Respaldo restaurado");
    } catch {
      toast("Archivo de respaldo no válido");
    }
  });

  // Modal Preferencias
  function syncPrefsUI() {
    const vozVal = $("pref-voz-val");
    const sonVal = $("pref-sonido-val");
    const vibVal = $("pref-vibra-val");
    if (vozVal) vozVal.textContent = read("habla", "1") === "0" ? "Apagada" : "Encendida";
    if (sonVal) sonVal.textContent = read("sonido", "1") === "0" ? "Apagados" : "Encendidos";
    if (vibVal) vibVal.textContent = read("vibra", "1") === "0" ? "Apagada" : "Encendida";
  }

  $("pref-voz")?.addEventListener("click", () => {
    write("habla", read("habla", "1") === "0" ? "1" : "0");
    syncPrefsUI();
  });
  $("pref-sonido")?.addEventListener("click", () => {
    write("sonido", read("sonido", "1") === "0" ? "1" : "0");
    syncPrefsUI();
  });
  $("pref-vibra")?.addEventListener("click", () => {
    write("vibra", read("vibra", "1") === "0" ? "1" : "0");
    syncPrefsUI();
  });
  $("pref-reset-avatar")?.addEventListener("click", () => {
    try { localStorage.removeItem("jp_foto"); } catch {}
    syncUserIdentity();
    toast("Avatar 3D 'J' restaurado");
  });
  $("btn-save-prefs")?.addEventListener("click", () => {
    const nextName = ($("user-name-input")?.value || "").trim() || "Jacbil";
    write("nombre", nextName);
    syncUserIdentity();
    closeAllModals();
    toast("Preferencias aplicadas");
  });

  // ============================================================
  // PANTALLA 2 — CALENDARIO (DICIEMBRE 2026 · DÍA 29 HOY)
  // ============================================================
  let calYear = 2026;
  let calMonth = 11; // 0-indexed: 11 = Diciembre
  let selectedISO = TODAY_ISO;

  const toISO = (y, m, d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  function parseISO(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function formatTime12(time24) {
    if (!time24) return "";
    const [hh, mm] = time24.split(":").map(Number);
    const ampm = hh >= 12 ? "PM" : "AM";
    const h12 = hh % 12 || 12;
    return `${h12}:${String(mm).padStart(2, "0")} ${ampm}`;
  }

  function renderCalendar() {
    const grid = $("cal-grid");
    if (!grid) return;

    const events = readJSON("eventos", []);
    const eventDays = new Set(events.map((ev) => ev.d));

    const monthName = MONTHS_ES[calMonth].toUpperCase();
    const titleEl = $("cal-title");
    if (titleEl) {
      titleEl.innerHTML = `${monthName} <span class="gold-year">${calYear}</span>`;
    }
    const subEl = $("cal-subtitle");
    if (subEl) subEl.textContent = `MES ${calMonth + 1} · VISTA MENSUAL`;

    const firstDay = new Date(calYear, calMonth, 1);
    const offset = (firstDay.getDay() + 6) % 7; // Lunes = 0
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const daysInPrev = new Date(calYear, calMonth, 0).getDate();

    const selDate = parseISO(selectedISO);
    const selColIdx = (selDate.getDay() + 6) % 7;
    document.querySelectorAll("#cal-weekdays span").forEach((sp, i) => {
      sp.classList.toggle("is-active", i === selColIdx);
    });

    grid.textContent = "";

    const addCell = (y, m, d, isOut) => {
      const iso = toISO(y, m, d);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day";
      if (isOut) btn.classList.add("is-out");
      if (iso === TODAY_ISO) btn.classList.add("is-today");
      if (iso === selectedISO) btn.classList.add("is-selected");
      if (eventDays.has(iso)) btn.classList.add("has-event");
      btn.textContent = String(d);
      btn.setAttribute("aria-label", `${d} de ${MONTHS_ES[m]} ${y}`);
      btn.onclick = () => {
        selectedISO = iso;
        calYear = y;
        calMonth = m;
        const fechaInput = $("ev-fecha");
        if (fechaInput) fechaInput.value = iso;
        renderCalendar();
      };
      grid.append(btn);
    };

    for (let i = offset - 1; i >= 0; i--) {
      const pm = calMonth === 0 ? 11 : calMonth - 1;
      const py = calMonth === 0 ? calYear - 1 : calYear;
      addCell(py, pm, daysInPrev - i, true);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      addCell(calYear, calMonth, d, false);
    }

    const total = offset + daysInMonth;
    const rem = (7 - (total % 7)) % 7;
    for (let d = 1; d <= rem; d++) {
      const nm = calMonth === 11 ? 0 : calMonth + 1;
      const ny = calMonth === 11 ? calYear + 1 : calYear;
      addCell(ny, nm, d, true);
    }

    // Pie de la tarjeta de calendario
    const sDay = selDate.getDate();
    const sMonth = selDate.getMonth();
    const sYear = selDate.getFullYear();
    const footLeft = $("cal-foot-left");
    const footRight = $("cal-foot-right");
    if (footLeft) footLeft.innerHTML = `<strong class="gold-txt">${sDay}</strong> · ${DAYS_UPPER[selDate.getDay()]}`;
    if (footRight) footRight.innerHTML = `${sDay} · <strong class="gold-txt">${MONTHS_ES[sMonth].toUpperCase()}</strong> ${sYear}`;

    // Sección del día seleccionado
    const dayNum = $("sel-day-num");
    const monthYr = $("sel-month-yr");
    const dayTitle = $("sel-day-title");
    const dayStatus = $("sel-day-status");
    const evArea = $("cal-events-area");

    if (dayNum) dayNum.textContent = String(sDay);
    if (monthYr) monthYr.textContent = `${MONTHS_SHORT[sMonth]} ${sYear}`;
    if (dayTitle) dayTitle.textContent = `${DAYS_FULL[selDate.getDay()]} ${sDay} de ${MONTHS_ES[sMonth].toLowerCase()}`;

    const dayEvents = events
      .map((ev, idx) => ({ ...ev, idx }))
      .filter((ev) => ev.d === selectedISO)
      .sort((a, b) => (a.h || "99:99").localeCompare(b.h || "99:99"));

    if (dayStatus) {
      const span = dayStatus.querySelector("span");
      const prefix = selectedISO === TODAY_ISO ? "Hoy · " : "";
      if (span) {
        span.textContent = dayEvents.length
          ? `${prefix}${dayEvents.length} evento${dayEvents.length === 1 ? "" : "s"} programado${dayEvents.length === 1 ? "" : "s"}`
          : `${prefix}Sin eventos programados`;
      }
    }

    if (evArea) {
      evArea.textContent = "";
      if (!dayEvents.length) {
        evArea.innerHTML = `
          <div class="cal-empty-state">
            <div class="empty-cal-ring" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <rect x="3" y="5" width="18" height="16" rx="2.5"/>
                <path d="M8 3v4M16 3v4M3 10h18"/>
                <circle cx="17.5" cy="17.5" r="4" fill="#000" stroke="#00D4FF"/>
                <path d="M17.5 15.8v3.4M15.8 17.5h3.4" stroke="#FFD700"/>
              </svg>
            </div>
            <div>
              <strong>Sin eventos</strong>
              <p>No tienes nada programado</p>
            </div>
          </div>`;
      } else {
        dayEvents.forEach((ev) => {
          const item = document.createElement("div");
          item.className = "ev-item";
          const meta = document.createElement("div");
          meta.className = "ev-item-meta";
          const strong = document.createElement("strong");
          strong.textContent = ev.t;
          meta.append(strong);
          if (ev.h) {
            const small = document.createElement("small");
            small.textContent = formatTime12(ev.h);
            meta.append(small);
          }
          if (ev.desc) {
            const p = document.createElement("p");
            p.textContent = ev.desc;
            meta.append(p);
          }
          const del = document.createElement("button");
          del.type = "button";
          del.className = "ev-del-btn";
          del.textContent = "Quitar";
          del.onclick = () => {
            const all = readJSON("eventos", []);
            all.splice(ev.idx, 1);
            writeJSON("eventos", all);
            renderCalendar();
            toast("Evento eliminado");
          };
          item.append(meta, del);
          evArea.append(item);
        });
      }
    }
  }

  $("cal-prev")?.addEventListener("click", () => {
    calMonth -= 1;
    if (calMonth < 0) { calMonth = 11; calYear -= 1; }
    renderCalendar();
  });

  $("cal-next")?.addEventListener("click", () => {
    calMonth += 1;
    if (calMonth > 11) { calMonth = 0; calYear += 1; }
    renderCalendar();
  });

  $("btn-focus-ev")?.addEventListener("click", () => {
    $("ev-titulo")?.focus();
  });

  $("ev-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const titleEl = $("ev-titulo");
    const dateEl = $("ev-fecha");
    const timeEl = $("ev-hora");
    const descEl = $("ev-desc");

    const title = (titleEl?.value || "").trim();
    if (!title) {
      titleEl?.focus();
      toast("Escribe el nombre del evento");
      return;
    }

    const isoDate = dateEl?.value || selectedISO || TODAY_ISO;
    const all = readJSON("eventos", []);
    all.push({
      d: isoDate,
      t: title,
      h: timeEl?.value || "",
      desc: (descEl?.value || "").trim()
    });
    writeJSON("eventos", all);

    const targetDate = parseISO(isoDate);
    calYear = targetDate.getFullYear();
    calMonth = targetDate.getMonth();
    selectedISO = isoDate;

    if (titleEl) titleEl.value = "";
    if (descEl) descEl.value = "";

    renderCalendar();
    addXP(30);
    playChime(440, 880, 0.16);
    toast("Evento agregado · +30 XP");
  });

  // ============================================================
  // CHAT + BARRA INFERIOR "PREGUNTA A JARVIS..." + VOZ
  // ============================================================
  function getChats() {
    const saved = readJSON("chats", null);
    if (saved && saved.length) return saved;
    return [
      {
        r: "model",
        t: `Buenas noches, ${getUserName()}. Soy J.A.R.V.I.S. Todos los sistemas del Mark VII operan al 87% y de forma óptima. ¿En qué puedo asistirte hoy?`
      }
    ];
  }

  function renderChat() {
    const feed = $("chat-feed");
    if (!feed) return;
    feed.textContent = "";
    getChats().forEach((msg) => {
      const bubble = document.createElement("div");
      bubble.className = `chat-bubble ${msg.r === "user" ? "is-user" : "is-bot"}`;
      const tag = document.createElement("small");
      tag.textContent = msg.r === "user" ? getUserName().toUpperCase() : "J.A.R.V.I.S.";
      const body = document.createElement("span");
      body.textContent = msg.t;
      bubble.append(tag, body);
      feed.append(bubble);
    });
    const viewport = $("screen-viewport");
    if (viewport && currentScreen === "chat") {
      setTimeout(() => { viewport.scrollTop = viewport.scrollHeight; }, 30);
    }
  }

  function pushChat(role, text) {
    const list = getChats();
    list.push({ r: role, t: text });
    writeJSON("chats", list.slice(-60));
    if (currentScreen === "chat") renderChat();
  }

  function speakText(text) {
    if (read("habla", "1") === "0" || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[*#_`]/g, ""));
      u.lang = "es-NI";
      const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("es"));
      if (voice) u.voice = voice;
      u.pitch = 0.88;
      u.rate = 1.02;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  function localJarvisReply(prompt) {
    const q = prompt.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    const user = getUserName();

    if (/^(hola|buen[oa]s|hey)/.test(q)) {
      return `Buenas noches, ${user}. A tus órdenes. ¿Qué protocolo ejecutamos?`;
    }
    if (/energia|bateria|reactor|estado|sistema/.test(q)) {
      return `Reactor MK VII al 87% de carga. Diagnóstico general: Sistema Óptimo y Seguro Activo, ${user}.`;
    }
    if (/fecha|dia|hoy/.test(q)) {
      return `Hoy es martes 29 de diciembre de 2026, ${user}.`;
    }
    if (/hora/.test(q)) {
      const h = new Intl.DateTimeFormat("es-NI", { hour: "numeric", minute: "2-digit", hour12: true }).format(new Date());
      return `En este momento son las ${h}, ${user}.`;
    }
    if (/evento|calendario|agenda/.test(q)) {
      const evs = readJSON("eventos", []).filter((e) => e.d === TODAY_ISO);
      if (!evs.length) return `No tienes eventos programados para el martes 29 de diciembre, ${user}. ¿Deseas crear uno en Calendario?`;
      return `Tienes ${evs.length} evento(s) hoy: ${evs.map((e) => `${e.t}${e.h ? " (" + formatTime12(e.h) + ")" : ""}`).join(", ")}.`;
    }
    if (/memoria|recuerda/.test(q)) {
      const mems = readJSON("memoria", []);
      return `Mantengo ${BASE_MEMORIES + mems.length} memorias activas${mems.length ? `, incluyendo: "${mems[0]}"` : ""}. Puedes gestionarlas en Mi Panel.`;
    }
    if (/gracias/.test(q)) {
      return `Siempre a tu servicio, ${user}.`;
    }
    return `Entendido, ${user}. He registrado tu consulta. Para respuestas abiertas con IA avanzada, conecta tu API Key en Mi Panel → Llave de Gemini.`;
  }

  async function sendToJarvis(raw) {
    const prompt = raw.trim();
    if (!prompt) return;
    if (currentScreen !== "chat") goTo("chat");

    pushChat("user", prompt);
    const statusEl = $("chat-status");
    if (statusEl) statusEl.textContent = "Procesando en núcleo J.A.R.V.I.S...";

    const apiKey = (read("llave", "") || "").trim();
    let reply = "";

    if (apiKey && navigator.onLine) {
      try {
        const res = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey
            },
            body: JSON.stringify({
              systemInstruction: {
                parts: [{
                  text: `Eres J.A.R.V.I.S., asistente holográfico futurista estilo Iron Man. Dirígete al usuario como "${getUserName()}". Responde en español, conciso, elegante y útil. Hoy es martes 29 de diciembre de 2026.`
                }]
              },
              contents: getChats().slice(-14).map((m) => ({
                role: m.r === "user" ? "user" : "model",
                parts: [{ text: m.t }]
              }))
            })
          }
        );
        const data = await res.json();
        if (res.ok) {
          reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();
        }
      } catch {
        reply = "";
      }
    }

    if (!reply) reply = localJarvisReply(prompt);
    pushChat("model", reply);
    if (statusEl) statusEl.textContent = "";
    speakText(reply);
    addXP(10);
  }

  $("ask-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("ask-input");
    const val = input?.value || "";
    if (!val.trim()) return;
    if (input) input.value = "";
    sendToJarvis(val);
  });

  $("btn-clear-chat")?.addEventListener("click", () => {
    writeJSON("chats", []);
    renderChat();
    toast("Historial de chat reiniciado");
  });

  // Micrófono (Web Speech API)
  let recognition = null;
  const micBtn = $("btn-mic");
  micBtn?.addEventListener("click", () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast("Reconocimiento de voz no disponible aquí");
      $("ask-input")?.focus();
      return;
    }
    if (recognition) {
      recognition.stop();
      return;
    }
    const r = (recognition = new SR());
    r.lang = "es-NI";
    r.interimResults = false;
    micBtn.classList.add("is-listening");
    $("btn-rx-mic")?.classList.add("is-listening");
    window.jarvisFX?.setListening?.(true);
    toast("Escuchando... habla ahora");

    r.onresult = (e) => {
      const said = e.results?.[0]?.[0]?.transcript || "";
      if (said) {
        $("ask-input").value = said;
        sendToJarvis(said);
        $("ask-input").value = "";
      }
    };
    r.onerror = () => toast("No se pudo captar audio");
    r.onend = () => {
      recognition = null;
      micBtn.classList.remove("is-listening");
      $("btn-rx-mic")?.classList.remove("is-listening");
      window.jarvisFX?.setListening?.(false);
    };
    try {
      r.start();
    } catch {
      recognition = null;
      micBtn.classList.remove("is-listening");
      $("btn-rx-mic")?.classList.remove("is-listening");
      window.jarvisFX?.setListening?.(false);
    }
  });

  // ============================================================
  // VISTA ENERGÍA Y TAREAS
  // ============================================================
  function renderEnergy() {
    const net = $("energy-net");
    if (net) net.textContent = navigator.onLine ? "Conectado" : "Modo offline";

    const batt = $("energy-batt");
    const pctVal = 87;
    const setGauge = (p) => {
      const arc = $("energy-ring-arc");
      const big = $("energy-big-pct");
      const topVal = $("stat-energy-val");
      const topBar = $("stat-energy-bar");
      const modSub = $("mod-energy-sub");
      const rxPwr = $("rx-pwr-val");
      const circ = 351.86;
      if (arc) arc.style.strokeDashoffset = String(circ * (1 - p / 100));
      if (big) big.textContent = `${p}%`;
      if (topVal) topVal.textContent = `${p}%`;
      if (topBar) topBar.style.width = `${p}%`;
      if (modSub) modSub.textContent = `${p}% · Consumo óptimo`;
      if (rxPwr) rxPwr.textContent = `${p}%`;
    };

    setGauge(pctVal);
    if (batt) batt.textContent = "87% · Estable";
    navigator.getBattery?.().then((b) => {
      const p = Math.round(b.level * 100);
      if (batt) batt.textContent = `${p}% (${b.charging ? "cargando" : "en batería"})`;
      setGauge(p);
    }).catch(() => {});

    const mood = Number(read("animo_hoy", "4")) || 4;
    const moodLabel = $("energy-mood-label");
    if (moodLabel) moodLabel.textContent = `${mood} / 5`;
    document.querySelectorAll("[data-energy-lvl]").forEach((btn) => {
      btn.classList.toggle("is-on", Number(btn.dataset.energyLvl) === mood);
    });

    const tasksList = $("tasks-list");
    if (!tasksList) return;
    const tasks = readJSON("tareas", []);
    tasksList.textContent = "";
    if (!tasks.length) {
      const p = document.createElement("p");
      p.className = "modal-desc";
      p.textContent = "Sin tareas pendientes. Agrega una prioridad arriba.";
      tasksList.append(p);
      return;
    }
    tasks.forEach((task, idx) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = `task-row${task.ok ? " is-done" : ""}`;
      row.textContent = `${task.ok ? "● " : "○ "}${task.t}`;
      row.onclick = () => {
        const next = readJSON("tareas", []);
        next[idx].ok = !next[idx].ok;
        writeJSON("tareas", next);
        renderEnergy();
      };
      tasksList.append(row);
    });
  }

  document.querySelectorAll("[data-energy-lvl]").forEach((btn) => {
    btn.addEventListener("click", () => {
      write("animo_hoy", btn.dataset.energyLvl);
      renderEnergy();
      toast(`Energía personal: ${btn.dataset.energyLvl}/5`);
    });
  });

  $("btn-add-tarea")?.addEventListener("click", () => {
    const input = $("tarea-input");
    const txt = (input?.value || "").trim();
    if (!txt) return;
    const tasks = readJSON("tareas", []);
    tasks.unshift({ t: txt, ok: false });
    writeJSON("tareas", tasks);
    if (input) input.value = "";
    renderEnergy();
    toast("Tarea agregada");
  });

  // ============================================================
  // MODO VENTA OCULTO — Solo se activa con 5 toques seguidos en la J dorada
  // ============================================================
  const SECRET_TAP_TARGET = 5;
  const SECRET_TAP_WINDOW_MS = 950;
  let secretTapCount = 0;
  let secretTapTimer = null;

  let salesActive = false;
  let salesMuted = false;
  let salesStep = 0;
  let salesRunId = 0;
  let salesTimer = null;
  let salesLevelTimer = null;
  let salesPausedForSheet = false;
  let lastLeadSummary = "";

  const SALES_STEPS = [
    {
      stage: "voz",
      feat: "voz",
      kicker: "VOZ QUE TE CONOCE",
      speech: "Bienvenido. Soy JARVIS PRO, el asistente diseñado para conocerte, recordar tu historia y evolucionar contigo.",
      durationMs: 6800
    },
    {
      stage: "memoria",
      feat: "memoria",
      kicker: "DEMO · CÓMO RECUERDA (6 MESES)",
      speech: "Recuerdo que hace seis meses fijaste tu meta de expansión y que prefieres tus reuniones por la mañana.",
      durationMs: 6800
    },
    {
      stage: "calendario",
      feat: "calendario",
      kicker: "DEMO · CÓMO AGENDA",
      speech: "Calendario listo. Agendé tu reunión estratégica para mañana a las nueve de la mañana con recordatorio inteligente.",
      durationMs: 7000
    },
    {
      stage: "reactor",
      feat: "reactor",
      kicker: "DEMO · CÓMO SUBE DE NIVEL",
      speech: "Con cada meta completada tu reactor acumula experiencia. Energía al cien por ciento. Subiendo a nivel ocho PRO.",
      durationMs: 7600
    }
  ];

  function resetSecretTap() {
    secretTapCount = 0;
    clearTimeout(secretTapTimer);
    secretTapTimer = null;
  }

  const avCore = $("av-core");
  avCore?.addEventListener("click", (e) => {
    if (currentScreen !== "panel" || salesActive) return;
    e.stopPropagation();
    secretTapCount += 1;
    clearTimeout(secretTapTimer);

    avCore.classList.remove("is-secret-tap");
    void avCore.offsetWidth;
    avCore.classList.add("is-secret-tap");

    if (secretTapCount >= SECRET_TAP_TARGET) {
      resetSecretTap();
      openSalesMode();
      return;
    }

    playChime(460 + secretTapCount * 70, 520 + secretTapCount * 90, 0.055);
    vibrate(8);
    secretTapTimer = setTimeout(resetSecretTap, SECRET_TAP_WINDOW_MS);
  });

  document.addEventListener("click", (e) => {
    if (!secretTapCount || currentScreen !== "panel") return;
    if (avCore && avCore.contains(e.target)) return;
    resetSecretTap();
  });

  function clearSalesTimers() {
    clearTimeout(salesTimer);
    clearTimeout(salesLevelTimer);
    salesTimer = null;
    salesLevelTimer = null;
  }

  function stopSalesSpeech() {
    try {
      window.speechSynthesis?.cancel();
    } catch {}
  }

  function updateSalesVoiceUI(speaking) {
    const wave = $("sales-wave");
    const label = $("sales-voice-label");
    if (wave) wave.classList.toggle("is-paused", !speaking);
    if (label) {
      if (salesPausedForSheet) label.textContent = "Demo en pausa";
      else if (salesMuted) label.textContent = "Voz silenciada";
      else if (speaking) label.textContent = "JARVIS hablando...";
      else label.textContent = "Demo automática activa";
    }
  }

  function speakSalesLine(text, runId, onDone) {
    let doneCalled = false;
    const finish = () => {
      if (doneCalled || runId !== salesRunId) return;
      doneCalled = true;
      onDone();
    };

    if (salesMuted || !window.speechSynthesis) {
      updateSalesVoiceUI(false);
      return finish;
    }

    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const voice =
        voices.find((v) => v.lang === "es-NI") ||
        voices.find((v) => v.lang === "es-MX") ||
        voices.find((v) => v.lang === "es-US") ||
        voices.find((v) => v.lang.startsWith("es")) ||
        null;
      u.lang = voice ? voice.lang : "es-NI";
      if (voice) u.voice = voice;
      u.pitch = 0.88;
      u.rate = 0.99;
      u.onstart = () => {
        if (runId === salesRunId && !salesPausedForSheet) updateSalesVoiceUI(true);
      };
      u.onend = () => {
        if (runId === salesRunId) {
          updateSalesVoiceUI(false);
          clearTimeout(salesTimer);
          salesTimer = setTimeout(finish, 950);
        }
      };
      u.onerror = () => {
        if (runId === salesRunId) updateSalesVoiceUI(false);
      };
      updateSalesVoiceUI(true);
      window.speechSynthesis.speak(u);
    } catch {
      updateSalesVoiceUI(false);
    }
    return finish;
  }

  function renderSalesStep(index) {
    salesStep = ((index % SALES_STEPS.length) + SALES_STEPS.length) % SALES_STEPS.length;
    const step = SALES_STEPS[salesStep];
    const runId = ++salesRunId;
    clearSalesTimers();

    const kicker = $("sales-scene-kicker");
    const speech = $("sales-scene-speech");
    const scene = $("sales-scene");
    if (kicker) kicker.textContent = step.kicker;
    if (speech) speech.textContent = step.speech;
    if (scene) {
      scene.dataset.stage = step.stage;
      scene.style.animation = "none";
      void scene.offsetWidth;
      scene.style.animation = "";
    }

    for (let i = 0; i < SALES_STEPS.length; i += 1) {
      const vis = $(`sales-vis-${i}`);
      if (vis) vis.hidden = i !== salesStep;
    }

    document.querySelectorAll(".sales-dot").forEach((dot) => {
      dot.classList.toggle("is-active", Number(dot.dataset.salesStep) === salesStep);
    });

    document.querySelectorAll(".sales-feature-card").forEach((card) => {
      card.classList.toggle("is-lit", card.dataset.feat === step.feat);
    });

    const reactor = $("sales-reactor");
    const reactorLvl = $("sales-reactor-lvl");
    const xpFill = $("sales-xp-fill");
    const xpPct = $("sales-xp-pct");
    const lvlBadge = $("sales-lvl-badge");
    const lvlCaption = $("sales-lvl-caption");

    if (step.stage === "reactor") {
      if (reactor) reactor.classList.remove("is-levelup");
      if (reactorLvl) reactorLvl.textContent = "NVL 7";
      if (xpFill) xpFill.style.width = "70%";
      if (xpPct) xpPct.textContent = "70%";
      if (lvlBadge) lvlBadge.textContent = "NIVEL 7 → NIVEL 8";
      if (lvlCaption) lvlCaption.textContent = "Reactor ARC cargando experiencia...";

      salesLevelTimer = setTimeout(() => {
        if (runId !== salesRunId || !salesActive) return;
        if (xpFill) xpFill.style.width = "100%";
        if (xpPct) xpPct.textContent = "100%";
        if (lvlBadge) lvlBadge.textContent = "NIVEL 8 PRO · DESBLOQUEADO";
        if (lvlCaption) lvlCaption.textContent = "Potencia máxima activada · Evolución en vivo";
        if (reactorLvl) reactorLvl.textContent = "NVL 8";
        if (reactor) reactor.classList.add("is-levelup");
        playChime(440, 1080, 0.28);
        window.jarvisFX?.pulse?.(0.5, 0.2);
      }, 900);
    } else {
      if (reactor) reactor.classList.remove("is-levelup");
      if (reactorLvl) reactorLvl.textContent = "NVL 7";
    }

    if (salesPausedForSheet) {
      updateSalesVoiceUI(false);
      return;
    }

    const advance = () => {
      if (!salesActive || salesPausedForSheet || runId !== salesRunId) return;
      renderSalesStep(salesStep + 1);
    };

    const finish = speakSalesLine(step.speech, runId, advance);
    salesTimer = setTimeout(finish, step.durationMs);
  }

  function syncSalesMuteUI() {
    const onIcon = $("sales-icon-sound-on");
    const offIcon = $("sales-icon-sound-off");
    if (onIcon) onIcon.hidden = salesMuted;
    if (offIcon) offIcon.hidden = !salesMuted;
  }

  function openSalesMode() {
    const overlay = $("modo-venta");
    const shell = $("app-shell");
    if (!overlay) return;
    closeAllModals();
    salesActive = true;
    salesPausedForSheet = false;
    salesMuted = false;
    syncSalesMuteUI();

    overlay.hidden = false;
    if (shell) shell.classList.add("is-sales-mode");
    const scroll = overlay.querySelector(".sales-scroll");
    if (scroll) scroll.scrollTop = 0;

    playChime(320, 960, 0.26);
    vibrate(25);
    window.jarvisFX?.pulse?.(0.5, 0.28);
    renderSalesStep(0);
  }

  function closeSalesMode() {
    const overlay = $("modo-venta");
    const shell = $("app-shell");
    const sheet = $("sales-lead-sheet");
    salesActive = false;
    salesPausedForSheet = false;
    salesRunId += 1;
    clearSalesTimers();
    stopSalesSpeech();

    if (sheet) sheet.hidden = true;
    if (overlay) overlay.hidden = true;
    if (shell) shell.classList.remove("is-sales-mode");
    resetSecretTap();
    goTo("panel", true);
    playChime(420, 260, 0.12);
  }

  $("sales-btn-exit")?.addEventListener("click", closeSalesMode);

  $("sales-btn-replay")?.addEventListener("click", () => {
    if (!salesActive) return;
    salesPausedForSheet = false;
    const sheet = $("sales-lead-sheet");
    if (sheet) sheet.hidden = true;
    stopSalesSpeech();
    renderSalesStep(0);
    playChime(480, 760, 0.12);
  });

  $("sales-btn-mute")?.addEventListener("click", () => {
    salesMuted = !salesMuted;
    syncSalesMuteUI();
    if (salesMuted) {
      stopSalesSpeech();
      updateSalesVoiceUI(false);
    } else if (salesActive && !salesPausedForSheet) {
      renderSalesStep(salesStep);
    }
  });

  document.querySelectorAll(".sales-dot").forEach((dot) => {
    dot.addEventListener("click", () => {
      if (!salesActive) return;
      salesPausedForSheet = false;
      stopSalesSpeech();
      renderSalesStep(Number(dot.dataset.salesStep) || 0);
      playChime(500, 720, 0.08);
    });
  });

  function openLeadSheet() {
    const sheet = $("sales-lead-sheet");
    const formWrap = $("sales-lead-form-wrap");
    const doneWrap = $("sales-lead-done");
    const err = $("sales-lead-error");
    if (!sheet) return;
    salesPausedForSheet = true;
    salesRunId += 1;
    clearSalesTimers();
    stopSalesSpeech();
    updateSalesVoiceUI(false);
    if (formWrap) formWrap.hidden = false;
    if (doneWrap) doneWrap.hidden = true;
    if (err) err.hidden = true;
    sheet.hidden = false;
    setTimeout(() => $("sales-lead-name")?.focus(), 100);
    playChime(520, 860, 0.14);
  }

  function closeLeadSheet() {
    const sheet = $("sales-lead-sheet");
    if (sheet) sheet.hidden = true;
    if (salesActive) {
      salesPausedForSheet = false;
      renderSalesStep(salesStep);
    }
  }

  $("sales-btn-want")?.addEventListener("click", openLeadSheet);
  $("sales-sheet-close")?.addEventListener("click", closeLeadSheet);
  $("sales-lead-done-close")?.addEventListener("click", closeLeadSheet);
  $("sales-lead-sheet")?.addEventListener("click", (e) => {
    if (e.target.id === "sales-lead-sheet") closeLeadSheet();
  });

  $("sales-lead-submit")?.addEventListener("click", () => {
    const nameInput = $("sales-lead-name");
    const contactInput = $("sales-lead-contact");
    const err = $("sales-lead-error");
    const name = (nameInput?.value || "").trim();
    const contact = (contactInput?.value || "").trim();

    if (!name || !contact) {
      if (err) {
        err.textContent = "Por favor ingresa tu nombre y WhatsApp o correo.";
        err.hidden = false;
      }
      return;
    }

    if (err) err.hidden = true;
    const leads = readJSON("venta_leads", []);
    const entry = {
      name,
      contact,
      date: new Date().toISOString()
    };
    leads.unshift(entry);
    writeJSON("venta_leads", leads);
    lastLeadSummary = `Solicitud JARVIS PRO\nNombre: ${name}\nContacto: ${contact}`;

    if (nameInput) nameInput.value = "";
    if (contactInput) contactInput.value = "";

    const formWrap = $("sales-lead-form-wrap");
    const doneWrap = $("sales-lead-done");
    const doneCopy = $("sales-done-copy");
    if (formWrap) formWrap.hidden = true;
    if (doneWrap) doneWrap.hidden = false;
    if (doneCopy) {
      doneCopy.textContent = `Gracias, ${name}. Tu solicitud para JARVIS PRO quedó guardada con contacto ${contact}.`;
    }
    playChime(440, 1120, 0.28);
    vibrate(22);
    window.jarvisFX?.pulse?.(0.5, 0.5);
  });

  $("sales-lead-copy-btn")?.addEventListener("click", async () => {
    if (!lastLeadSummary) return;
    try {
      await navigator.clipboard.writeText(lastLeadSummary);
      toast("Datos copiados al portapapeles");
    } catch {
      toast("No se pudo copiar automáticamente");
    }
  });

  // Inicialización — abre en la Pantalla Principal (Reactor ARC Mark VII)
  syncUserIdentity();
  applyTheme();
  syncPanelStats();
  renderCalendar();
  renderChat();
  goTo(location.hash && SCREENS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "reactor", true);

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("service-worker.js?v=5").catch(() => {});
  }
})();
