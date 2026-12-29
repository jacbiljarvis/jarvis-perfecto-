// =====================================================================
// JARVIX Worker — Asistente Personal + CRM Privado de Jacbil
// URL: https://jarvix-worker.jtsolucionesni.workers.dev
// DB:  Cloudflare D1 (binding: DB, database: jarvix-db)
// Auth: Header Authorization: Bearer ADMIN_KEY (configurado en Secrets)
// Webhook WhatsApp: /webhook (Verify Token: JARVIX-2026 — sin envío activo aún)
// =====================================================================

const DEFAULT_VERIFY_TOKEN = "JARVIX-2026";
const RETENTION_DAYS = 180; // 6 meses de memoria JARVIX

// ---------- CORS Helpers ----------
function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "*";
  return {
    "Access-Control-Allow-Origin": origin === "null" ? "*" : origin,
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Authorization,Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function json(data, status = 200, request = null) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...(request ? corsHeaders(request) : {}),
    },
  });
}

function badRequest(msg, request) {
  return json({ error: msg }, 400, request);
}

// ---------- Auth (Constant-time compare) ----------
function timingSafeEqual(a, b) {
  const sa = String(a || "");
  const sb = String(b || "");
  if (sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i += 1) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

function isAuthorized(request, env) {
  const adminKey = String(env.ADMIN_KEY || "").trim();
  if (!adminKey) return false;
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return false;
  const token = auth.slice(7).trim();
  return timingSafeEqual(token, adminKey);
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

// ---------- Safe D1 Helpers ----------
async function hasMemoriesTable(env) {
  try {
    const row = await env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='memories'"
    ).first();
    return Boolean(row);
  } catch {
    return false;
  }
}

async function pruneExpiredMemories(env) {
  if (!(await hasMemoriesTable(env))) return { deleted: 0, enabled: false };
  const res = await env.DB.prepare(
    "DELETE FROM memories WHERE expires_at <= datetime('now') OR created_at <= datetime('now', ?)"
  )
    .bind(`-${Number(env.MEMORY_RETENTION_DAYS || RETENTION_DAYS)} days`)
    .run();
  return { deleted: res?.meta?.changes || 0, enabled: true };
}

async function saveMemory(env, content, kind = "nota", contactId = null) {
  const text = String(content || "").trim();
  if (!text || !(await hasMemoriesTable(env))) return null;
  const days = Number(env.MEMORY_RETENTION_DAYS || RETENTION_DAYS);
  const res = await env.DB.prepare(
    "INSERT INTO memories (kind, content, contact_id, expires_at) VALUES (?, ?, ?, datetime('now', ?))"
  )
    .bind(kind, text.slice(0, 600), contactId || null, `+${days} days`)
    .run();
  return res?.meta?.last_row_id || null;
}

async function getRecentMemories(env, limit = 12) {
  if (!(await hasMemoriesTable(env))) return [];
  const res = await env.DB.prepare(
    "SELECT id, kind, content, contact_id, created_at, expires_at FROM memories WHERE expires_at > datetime('now') ORDER BY id DESC LIMIT ?"
  )
    .bind(limit)
    .all();
  return res?.results || [];
}

async function ensureChatForContact(env, contactId) {
  const existing = await env.DB.prepare(
    "SELECT id FROM chats WHERE contact_id = ?"
  )
    .bind(contactId)
    .first();
  if (existing?.id) return existing.id;

  const created = await env.DB.prepare(
    "INSERT INTO chats (contact_id, updated_at) VALUES (?, datetime('now'))"
  )
    .bind(contactId)
    .run();
  return created?.meta?.last_row_id;
}

// ---------- JARVIS Assistant Engine (3 funciones: Recordar, Sugerir respuesta, Agendar cliente) ----------
async function handleAssistant(request, env) {
  const body = await readJson(request);
  const prompt = String(body.prompt || "").trim();
  if (!prompt) return badRequest("Falta el campo prompt.", request);

  const lower = prompt
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  // Cargar contexto reciente de JARVIX (últimos 6 meses)
  await pruneExpiredMemories(env);
  const [recentMemories, pendingReminders, recentIncoming, contactsList] = await Promise.all([
    getRecentMemories(env, 10),
    env.DB.prepare(
      "SELECT id, title, due_at, done FROM reminders WHERE done = 0 ORDER BY id DESC LIMIT 6"
    ).all().then((r) => r.results || []).catch(() => []),
    env.DB.prepare(
      `SELECT m.body, m.direction, m.created_at, c.id AS contact_id, c.name AS contact_name, c.phone
       FROM messages m
       JOIN chats ch ON ch.id = m.chat_id
       JOIN contacts c ON c.id = ch.contact_id
       WHERE m.direction = 'in'
       ORDER BY m.id DESC LIMIT 5`
    ).all().then((r) => r.results || []).catch(() => []),
    env.DB.prepare(
      "SELECT id, name, phone, notes FROM contacts ORDER BY id DESC LIMIT 10"
    ).all().then((r) => r.results || []).catch(() => []),
  ]);

  let action = "memoria";
  let reply = "";
  let createdRecord = null;

  // 1) RECORDARME COSAS -> crea recordatorio en D1
  if (/(recuerd|recordar|recordatorio|no olvid|avisame|avisa)/.test(lower)) {
    const cleaned = prompt
      .replace(/^(jarvis[,:\s]*)?(recu[eé]rdame|recuerda|crea(?:r)?\s+(?:un\s+)?recordatorio(?:\s+de|\s+para)?|no\s+olvides|av[ií]same(?:\s+de|\s+para)?)\s*/i, "")
      .trim();
    const dueMatch = cleaned.match(/\b(hoy|ma[nñ]ana|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{4}-\d{2}-\d{2})(?:\s+(?:a\s+las\s+)?\d{1,2}(?::\d{2})?\s*(?:am|pm)?)?/i);
    const title = (cleaned || prompt).slice(0, 140);
    const dueAt = dueMatch ? dueMatch[0].trim() : "";

    const ins = await env.DB.prepare(
      "INSERT INTO reminders (title, due_at, done) VALUES (?, ?, 0)"
    )
      .bind(title, dueAt)
      .run();
    const id = ins?.meta?.last_row_id || null;
    await saveMemory(env, `Recordatorio: ${title}${dueAt ? ` (${dueAt})` : ""}`, "recordatorio");

    action = "recordatorio";
    createdRecord = { type: "reminder", id, title, due_at: dueAt };
    reply = `Listo, Jacbil. Guardé tu recordatorio: "${title}"${dueAt ? ` para ${dueAt}` : ""}. También lo archivé en tu memoria JARVIX por 6 meses.`;
    return json({ ok: true, action, reply, record: createdRecord, memory_days: 180 }, 200, request);
  }

  // 2) AGENDAR CLIENTES -> si trae nombre y teléfono crea contacto, y opcionalmente recordatorio
  if (/(agenda|agendar|nuevo\s+cliente|registra(?:r)?\s+cliente|guardar\s+contacto|cita\s+con)/.test(lower)) {
    const phoneMatch = prompt.match(/(\+?\d[\d\s\-]{6,16}\d)/);
    const phone = phoneMatch ? phoneMatch[1].replace(/[\s\-]+/g, "") : "";
    let nameCandidate = prompt
      .replace(/^(jarvis[,:\s]*)?(agenda(?:r)?(?:\s+a|\s+con|\s+cliente)?|registra(?:r)?\s+cliente|nuevo\s+cliente|guardar\s+contacto|cita\s+con)\s*/i, "")
      .replace(phoneMatch ? phoneMatch[0] : "", "")
      .replace(/\b(tel[eé]fono|cel|celular|whatsapp|numero|n[uú]mero|para|hoy|ma[nñ]ana)\b[:\s]*/gi, " ")
      .replace(/\s+/g, " ")
      .trim()
      .split(/[,\.\;]/)[0]
      .trim();

    if (phone && nameCandidate) {
      try {
        const ins = await env.DB.prepare(
          "INSERT INTO contacts (name, phone, notes) VALUES (?, ?, ?) ON CONFLICT(phone) DO UPDATE SET name=excluded.name, notes=CASE WHEN excluded.notes != '' THEN excluded.notes ELSE contacts.notes END"
        )
          .bind(nameCandidate.slice(0, 80), phone, prompt.slice(0, 240))
          .run();
        const contact = await env.DB.prepare("SELECT * FROM contacts WHERE phone = ?").bind(phone).first();
        await saveMemory(env, `Cliente agendado: ${contact?.name || nameCandidate} (${phone})`, "cliente", contact?.id || null);
        // Además crea un recordatorio de seguimiento
        const rem = await env.DB.prepare("INSERT INTO reminders (title, due_at, done) VALUES (?, ?, 0)")
          .bind(`Seguimiento cliente: ${contact?.name || nameCandidate}`, "")
          .run();
        action = "agendar";
        createdRecord = { type: "contact", contact, reminder_id: rem?.meta?.last_row_id || null };
        reply = `Listo, Jacbil. Agendé a ${contact?.name || nameCandidate} (${phone}) en tus contactos, creé un seguimiento en Recordatorios y lo guardé en JARVIX.`;
        return json({ ok: true, action, reply, record: createdRecord, memory_days: 180 }, 200, request);
      } catch (err) {
        return json({ ok: true, action: "error", reply: `No pude agendar el contacto: ${err.message}`, memory_days: 180 }, 200, request);
      }
    }

    // Sin teléfono completo: guarda como recordatorio de cita
    const title = prompt.slice(0, 140);
    const ins = await env.DB.prepare("INSERT INTO reminders (title, due_at, done) VALUES (?, ?, 0)")
      .bind(title, "")
      .run();
    await saveMemory(env, `Agenda pendiente: ${title}`, "agenda");
    action = "agendar";
    createdRecord = { type: "reminder", id: ins?.meta?.last_row_id || null, title };
    reply = `Anotado en tu agenda como recordatorio: "${title}". Si quieres crear la ficha en Contactos, dime nombre y teléfono (ej: "Agenda a Carlos Perez 88887777").`;
    return json({ ok: true, action, reply, record: createdRecord, memory_days: 180 }, 200, request);
  }

  // 3) SUGERIR RESPUESTAS A MENSAJES
  const wantsReply = /(sugiere|sugerir|responde|responder|contestar|contesto|mensaje|borrador|redacta)/.test(lower);
  if (wantsReply) {
    action = "sugerencia";
    const latest = recentIncoming[0];
    if (env.GEMINI_API_KEY) {
      try {
        const ctxMsg = latest
          ? `Último mensaje recibido de ${latest.contact_name} (${latest.phone}): "${latest.body}".`
          : "No hay mensajes entrantes aún; usa el texto del usuario.";
        const gemRes = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": env.GEMINI_API_KEY,
            },
            body: JSON.stringify({
              systemInstruction: {
                parts: [{
                  text: "Eres JARVIS, asistente personal de Jacbil. Redacta UNA sola respuesta profesional, cálida y breve en español listo para enviar al cliente. Sin saludos innecesarios ni explicaciones largas."
                }]
              },
              contents: [{ role: "user", parts: [{ text: `${ctxMsg}\nInstrucción de Jacbil: ${prompt}` }] }],
            }),
          }
        );
        if (gemRes.ok) {
          const data = await gemRes.json();
          const txt = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();
          if (txt) {
            await saveMemory(env, `Sugerencia para ${latest?.contact_name || "mensaje"}: ${txt}`, "sugerencia", latest?.contact_id || null);
            return json({ ok: true, action, reply: txt, target_contact: latest || null, memory_days: 180 }, 200, request);
          }
        }
      } catch {
        // Fallback local abajo
      }
    }

    if (latest) {
      reply = `Sugerencia para ${latest.contact_name}: "Hola ${latest.contact_name.split(" ")[0]}, con mucho gusto te ayudo. Recibí tu mensaje sobre '${latest.body.slice(0, 70)}'. ¿Te parece si coordinamos hoy mismo por aquí?"`;
    } else {
      reply = `Sugerencia lista para enviar: "Hola, gracias por escribir. Con gusto te atiendo hoy mismo, ¿me confirmas qué necesitas y a qué hora te conviene conversar?"`;
    }
    await saveMemory(env, `Sugerencia creada: ${reply}`, "sugerencia", latest?.contact_id || null);
    return json({ ok: true, action, reply, target_contact: latest || null, memory_days: 180 }, 200, request);
  }

  // Consulta general con memoria JARVIX (+ Gemini opcional)
  if (env.GEMINI_API_KEY) {
    try {
      const memCtx = recentMemories.map((m) => `- [${m.kind}] ${m.content}`).join("\n") || "Sin recuerdos aún.";
      const remCtx = pendingReminders.map((r) => `- ${r.title}${r.due_at ? ` (${r.due_at})` : ""}`).join("\n") || "Ninguno.";
      const gemRes = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY,
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{
                text: `Eres JARVIS, asistente personal y CRM privado de Jacbil. Responde en UN solo mensaje corto, elegante y claro en español. Tienes 3 funciones clave: 1) Recordar cosas, 2) Sugerir respuestas a mensajes, 3) Agendar clientes. Memoria JARVIX (6 meses):\n${memCtx}\nRecordatorios pendientes:\n${remCtx}\nContactos recientes: ${contactsList.length}.`
              }]
            },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
          }),
        }
      );
      if (gemRes.ok) {
        const data = await gemRes.json();
        const txt = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();
        if (txt) {
          await saveMemory(env, `Nota: ${prompt}`, "consulta");
          return json({ ok: true, action: "asistente", reply: txt, memory_days: 180 }, 200, request);
        }
      }
    } catch {
      // Fallback local
    }
  }

  // Fallback inteligente local con datos reales de D1
  if (/(resumen|hoy|pendiente|que tengo|como voy)/.test(lower)) {
    reply = `Resumen JARVIX, Jacbil: tienes ${pendingReminders.length} recordatorio(s) pendiente(s), ${contactsList.length} contacto(s) recientes y ${recentMemories.length} memoria(s) activa(s) (retención 6 meses).`;
  } else {
    await saveMemory(env, prompt, "nota");
    reply = `Entendido y guardado en JARVIX (6 meses): "${prompt}". Puedo ayudarte en tres cosas: recordarte algo, sugerir respuesta a un mensaje o agendar un cliente con nombre y teléfono.`;
  }

  return json({ ok: true, action, reply, memory_days: 180 }, 200, request);
}

// ---------- Main Fetch Handler ----------
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = request.method.toUpperCase();

    // 1) CORS Preflight (CRÍTICO para GitHub Pages -> Worker)
    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    // 2) Webhook WhatsApp (Verify Token: JARVIX-2026 — listo para el FINAL)
    if (path === "/webhook") {
      if (method === "GET") {
        const mode = url.searchParams.get("hub.mode");
        const token = url.searchParams.get("hub.verify_token");
        const challenge = url.searchParams.get("hub.challenge") || "";
        const expected = env.WEBHOOK_VERIFY_TOKEN || DEFAULT_VERIFY_TOKEN;
        if (mode === "subscribe" && token === expected) {
          return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain;charset=UTF-8" } });
        }
        return new Response("Forbidden", { status: 403 });
      }
      if (method === "POST") {
        // Guarda mensajes entrantes si llegan de Meta/WhatsApp; NO envía respuestas aún.
        try {
          const payload = await readJson(request);
          const entries = payload?.entry || [];
          for (const entry of entries) {
            const changes = entry?.changes || [];
            for (const ch of changes) {
              const msgs = ch?.value?.messages || [];
              const metaContacts = ch?.value?.contacts || [];
              for (const m of msgs) {
                const phone = String(m.from || "").trim();
                const text = String(m.text?.body || "").trim();
                if (!phone || !text) continue;
                const metaName = metaContacts.find((c) => c.wa_id === phone)?.profile?.name || `Cliente ${phone.slice(-4)}`;
                await env.DB.prepare(
                  "INSERT OR IGNORE INTO contacts (name, phone, notes) VALUES (?, ?, 'Desde WhatsApp')"
                ).bind(metaName, phone).run();
                const contact = await env.DB.prepare("SELECT id FROM contacts WHERE phone = ?").bind(phone).first();
                if (contact?.id) {
                  const chatId = await ensureChatForContact(env, contact.id);
                  await env.DB.prepare("INSERT INTO messages (chat_id, direction, body) VALUES (?, 'in', ?)").bind(chatId, text).run();
                  await env.DB.prepare("UPDATE chats SET updated_at = datetime('now') WHERE id = ?").bind(chatId).run();
                  await saveMemory(env, `WhatsApp de ${metaName}: ${text}`, "whatsapp", contact.id);
                }
              }
            }
          }
        } catch {
          // Always return 200 to webhook provider
        }
        return json({ ok: true, status: "received_no_reply" }, 200);
      }
      return new Response("Method Not Allowed", { status: 405 });
    }

    // 3) Salud pública mínima sin datos sensibles
    if (path === "/" || path === "/health") {
      return json({ service: "jarvix-worker", status: "online", retention_days: RETENTION_DAYS }, 200, request);
    }

    // 4) Todas las rutas /api/* requieren Authorization: Bearer ADMIN_KEY
    if (path.startsWith("/api/")) {
      if (!isAuthorized(request, env)) {
        return json({ error: "Clave incorrecta." }, 401, request);
      }

      try {
        // ---- GET /api/dashboard ----
        if (path === "/api/dashboard" && method === "GET") {
          await pruneExpiredMemories(env);
          const memEnabled = await hasMemoriesTable(env);
          const [cRow, chRow, mRow, rPend, rDone, memRow, nextReminders, recentChats] = await Promise.all([
            env.DB.prepare("SELECT COUNT(*) AS n FROM contacts").first(),
            env.DB.prepare("SELECT COUNT(*) AS n FROM chats").first(),
            env.DB.prepare("SELECT COUNT(*) AS n, SUM(CASE WHEN direction='in' THEN 1 ELSE 0 END) AS incoming, SUM(CASE WHEN direction='out' THEN 1 ELSE 0 END) AS outgoing FROM messages").first(),
            env.DB.prepare("SELECT COUNT(*) AS n FROM reminders WHERE done = 0").first(),
            env.DB.prepare("SELECT COUNT(*) AS n FROM reminders WHERE done = 1").first(),
            memEnabled ? env.DB.prepare("SELECT COUNT(*) AS n FROM memories WHERE expires_at > datetime('now')").first() : Promise.resolve({ n: 0 }),
            env.DB.prepare("SELECT id, title, due_at, done, created_at FROM reminders WHERE done = 0 ORDER BY id DESC LIMIT 5").all(),
            env.DB.prepare(
              `SELECT ch.id, ch.contact_id, ch.updated_at, c.name, c.phone,
                      (SELECT m.body FROM messages m WHERE m.chat_id = ch.id ORDER BY m.id DESC LIMIT 1) AS last_message
               FROM chats ch JOIN contacts c ON c.id = ch.contact_id
               ORDER BY ch.updated_at DESC LIMIT 5`
            ).all(),
          ]);

          return json({
            ok: true,
            contacts_count: cRow?.n || 0,
            chats_count: chRow?.n || 0,
            messages_count: mRow?.n || 0,
            messages_in: mRow?.incoming || 0,
            messages_out: mRow?.outgoing || 0,
            reminders_pending: rPend?.n || 0,
            reminders_done: rDone?.n || 0,
            memories_count: memRow?.n || 0,
            memories_enabled: memEnabled,
            memory_retention_days: RETENTION_DAYS,
            energy: 87,
            system_status: "Sistema Óptimo",
            next_reminders: nextReminders?.results || [],
            recent_chats: recentChats?.results || [],
          }, 200, request);
        }

        // ---- CONTACTS ----
        if (path === "/api/contacts" && method === "GET") {
          const q = (url.searchParams.get("q") || "").trim();
          const res = q
            ? await env.DB.prepare(
                "SELECT id, name, phone, notes, created_at FROM contacts WHERE name LIKE ? OR phone LIKE ? OR notes LIKE ? ORDER BY id DESC"
              ).bind(`%${q}%`, `%${q}%`, `%${q}%`).all()
            : await env.DB.prepare(
                "SELECT id, name, phone, notes, created_at FROM contacts ORDER BY id DESC"
              ).all();
          return json({ ok: true, contacts: res?.results || [] }, 200, request);
        }

        if (path === "/api/contacts" && method === "POST") {
          const body = await readJson(request);
          const name = String(body.name || "").trim();
          const phone = String(body.phone || "").trim();
          const notes = String(body.notes || "").trim();
          if (!name || !phone) return badRequest("Nombre y teléfono son obligatorios.", request);
          const ins = await env.DB.prepare(
            "INSERT INTO contacts (name, phone, notes) VALUES (?, ?, ?)"
          ).bind(name, phone, notes).run();
          const id = ins?.meta?.last_row_id;
          const contact = await env.DB.prepare("SELECT * FROM contacts WHERE id = ?").bind(id).first();
          await saveMemory(env, `Contacto creado: ${name} (${phone})`, "cliente", id);
          return json({ ok: true, contact }, 201, request);
        }

        const contactMatch = path.match(/^\/api\/contacts\/(\d+)$/);
        if (contactMatch) {
          const id = Number(contactMatch[1]);
          if (method === "PUT") {
            const body = await readJson(request);
            const name = String(body.name || "").trim();
            const phone = String(body.phone || "").trim();
            const notes = String(body.notes || "").trim();
            if (!name || !phone) return badRequest("Nombre y teléfono son obligatorios.", request);
            await env.DB.prepare(
              "UPDATE contacts SET name = ?, phone = ?, notes = ? WHERE id = ?"
            ).bind(name, phone, notes, id).run();
            const contact = await env.DB.prepare("SELECT * FROM contacts WHERE id = ?").bind(id).first();
            if (!contact) return json({ error: "Contacto no encontrado." }, 404, request);
            return json({ ok: true, contact }, 200, request);
          }
          if (method === "DELETE") {
            await env.DB.prepare("DELETE FROM contacts WHERE id = ?").bind(id).run();
            return json({ ok: true, deleted_id: id }, 200, request);
          }
        }

        // ---- CHATS ----
        if (path === "/api/chats" && method === "GET") {
          const res = await env.DB.prepare(
            `SELECT ch.id, ch.contact_id, ch.updated_at, c.name, c.phone, c.notes,
                    (SELECT m.body FROM messages m WHERE m.chat_id = ch.id ORDER BY m.id DESC LIMIT 1) AS last_message,
                    (SELECT m.direction FROM messages m WHERE m.chat_id = ch.id ORDER BY m.id DESC LIMIT 1) AS last_direction,
                    (SELECT COUNT(*) FROM messages m WHERE m.chat_id = ch.id) AS message_count
             FROM chats ch
             JOIN contacts c ON c.id = ch.contact_id
             ORDER BY ch.updated_at DESC`
          ).all();
          return json({ ok: true, chats: res?.results || [] }, 200, request);
        }

        // ---- MESSAGES ----
        if (path === "/api/messages" && method === "GET") {
          const contactId = Number(url.searchParams.get("contact_id") || 0);
          if (contactId) {
            const chat = await env.DB.prepare("SELECT id FROM chats WHERE contact_id = ?").bind(contactId).first();
            if (!chat?.id) return json({ ok: true, contact_id: contactId, messages: [] }, 200, request);
            const res = await env.DB.prepare(
              "SELECT id, chat_id, direction, body, created_at FROM messages WHERE chat_id = ? ORDER BY id ASC"
            ).bind(chat.id).all();
            return json({ ok: true, contact_id: contactId, chat_id: chat.id, messages: res?.results || [] }, 200, request);
          }
          const res = await env.DB.prepare(
            `SELECT m.id, m.chat_id, m.direction, m.body, m.created_at, c.id AS contact_id, c.name AS contact_name, c.phone
             FROM messages m
             JOIN chats ch ON ch.id = m.chat_id
             JOIN contacts c ON c.id = ch.contact_id
             ORDER BY m.id DESC LIMIT 100`
          ).all();
          return json({ ok: true, messages: res?.results || [] }, 200, request);
        }

        if (path === "/api/messages" && method === "POST") {
          const body = await readJson(request);
          const contactId = Number(body.contact_id || 0);
          const text = String(body.body || "").trim();
          const direction = body.direction === "in" ? "in" : "out";
          if (!contactId || !text) return badRequest("contact_id y body son obligatorios.", request);
          const contact = await env.DB.prepare("SELECT id, name FROM contacts WHERE id = ?").bind(contactId).first();
          if (!contact) return json({ error: "Contacto no encontrado." }, 404, request);
          const chatId = await ensureChatForContact(env, contactId);
          const ins = await env.DB.prepare(
            "INSERT INTO messages (chat_id, direction, body) VALUES (?, ?, ?)"
          ).bind(chatId, direction, text).run();
          await env.DB.prepare("UPDATE chats SET updated_at = datetime('now') WHERE id = ?").bind(chatId).run();
          await saveMemory(env, `Msg (${direction === "out" ? "enviado" : "recibido"}) ${contact.name}: ${text}`, "mensaje", contactId);
          const message = await env.DB.prepare("SELECT * FROM messages WHERE id = ?").bind(ins?.meta?.last_row_id).first();
          return json({ ok: true, message, chat_id: chatId }, 201, request);
        }

        // ---- REMINDERS ----
        if (path === "/api/reminders" && method === "GET") {
          const res = await env.DB.prepare(
            "SELECT id, title, due_at, done, created_at FROM reminders ORDER BY done ASC, id DESC"
          ).all();
          return json({ ok: true, reminders: res?.results || [] }, 200, request);
        }

        if (path === "/api/reminders" && method === "POST") {
          const body = await readJson(request);
          const title = String(body.title || "").trim();
          const dueAt = String(body.due_at || "").trim();
          const done = body.done ? 1 : 0;
          if (!title) return badRequest("El título es obligatorio.", request);
          const ins = await env.DB.prepare(
            "INSERT INTO reminders (title, due_at, done) VALUES (?, ?, ?)"
          ).bind(title, dueAt, done).run();
          const reminder = await env.DB.prepare("SELECT * FROM reminders WHERE id = ?").bind(ins?.meta?.last_row_id).first();
          await saveMemory(env, `Recordatorio: ${title}${dueAt ? ` (${dueAt})` : ""}`, "recordatorio");
          return json({ ok: true, reminder }, 201, request);
        }

        const remMatch = path.match(/^\/api\/reminders\/(\d+)$/);
        if (remMatch) {
          const id = Number(remMatch[1]);
          if (method === "PUT") {
            const existing = await env.DB.prepare("SELECT * FROM reminders WHERE id = ?").bind(id).first();
            if (!existing) return json({ error: "Recordatorio no encontrado." }, 404, request);
            const body = await readJson(request);
            const title = body.title !== undefined ? String(body.title).trim() : existing.title;
            const dueAt = body.due_at !== undefined ? String(body.due_at).trim() : existing.due_at;
            const done = body.done !== undefined ? (body.done ? 1 : 0) : existing.done;
            await env.DB.prepare(
              "UPDATE reminders SET title = ?, due_at = ?, done = ? WHERE id = ?"
            ).bind(title, dueAt, done, id).run();
            const reminder = await env.DB.prepare("SELECT * FROM reminders WHERE id = ?").bind(id).first();
            return json({ ok: true, reminder }, 200, request);
          }
          if (method === "DELETE") {
            await env.DB.prepare("DELETE FROM reminders WHERE id = ?").bind(id).run();
            return json({ ok: true, deleted_id: id }, 200, request);
          }
        }

        // ---- ASSISTANT ----
        if (path === "/api/assistant" && method === "POST") {
          return await handleAssistant(request, env);
        }

        // ---- MEMORIES (JARVIX 6 meses) ----
        if (path === "/api/memories" && method === "GET") {
          const memEnabled = await hasMemoriesTable(env);
          if (!memEnabled) return json({ ok: true, enabled: false, memories: [] }, 200, request);
          await pruneExpiredMemories(env);
          const list = await getRecentMemories(env, 100);
          return json({ ok: true, enabled: true, retention_days: RETENTION_DAYS, memories: list }, 200, request);
        }

        if (path === "/api/memories" && method === "POST") {
          const body = await readJson(request);
          const id = await saveMemory(env, body.content, body.kind || "nota", body.contact_id || null);
          if (!id) return badRequest("Tabla memories no existe o falta content.", request);
          return json({ ok: true, id }, 201, request);
        }

        const memDelMatch = path.match(/^\/api\/memories\/(\d+)$/);
        if (memDelMatch && method === "DELETE") {
          if (await hasMemoriesTable(env)) {
            await env.DB.prepare("DELETE FROM memories WHERE id = ?").bind(Number(memDelMatch[1])).run();
          }
          return json({ ok: true }, 200, request);
        }

        if (path === "/api/memories/prune" && method === "POST") {
          const result = await pruneExpiredMemories(env);
          return json({ ok: true, ...result }, 200, request);
        }

        if (path === "/api/memories/clear" && method === "POST") {
          if (await hasMemoriesTable(env)) {
            const res = await env.DB.prepare("DELETE FROM memories").run();
            return json({ ok: true, deleted: res?.meta?.changes || 0 }, 200, request);
          }
          return json({ ok: true, deleted: 0, enabled: false }, 200, request);
        }

        // ---- MASTER STATS (Panel Maestro oculto del dueño) ----
        if (path === "/api/master/stats" && method === "GET") {
          await pruneExpiredMemories(env);
          const memEnabled = await hasMemoriesTable(env);
          const [contacts, chats, messages, reminders, memCount, memBytes] = await Promise.all([
            env.DB.prepare("SELECT id, name, phone, notes, created_at FROM contacts ORDER BY id DESC").all(),
            env.DB.prepare("SELECT COUNT(*) AS n FROM chats").first(),
            env.DB.prepare("SELECT COUNT(*) AS n FROM messages").first(),
            env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN done=0 THEN 1 ELSE 0 END) AS pending FROM reminders").first(),
            memEnabled ? env.DB.prepare("SELECT COUNT(*) AS n FROM memories").first() : Promise.resolve({ n: 0 }),
            memEnabled ? env.DB.prepare("SELECT COALESCE(SUM(LENGTH(content)), 0) AS bytes FROM memories").first() : Promise.resolve({ bytes: 0 }),
          ]);
          const msgBytesRes = await env.DB.prepare("SELECT COALESCE(SUM(LENGTH(body)), 0) AS bytes FROM messages").first();
          const totalKB = Math.round((((memBytes?.bytes || 0) + (msgBytesRes?.bytes || 0)) / 1024) * 10) / 10;

          return json({
            ok: true,
            retention_days: RETENTION_DAYS,
            memories_enabled: memEnabled,
            contacts_count: (contacts?.results || []).length,
            contacts: contacts?.results || [],
            chats_count: chats?.n || 0,
            messages_count: messages?.n || 0,
            reminders_total: reminders?.total || 0,
            reminders_pending: reminders?.pending || 0,
            memories_count: memCount?.n || 0,
            total_memory_kb: totalKB,
            energy: 87,
            health_pct: 98,
          }, 200, request);
        }

        return json({ error: "Ruta API no encontrada." }, 404, request);
      } catch (err) {
        return json({ error: err?.message || "Error interno en Worker." }, 500, request);
      }
    }

    return json({ error: "Ruta no encontrada." }, 404, request);
  },
};
