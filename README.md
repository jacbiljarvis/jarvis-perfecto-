# J.A.R.V.I.S. — Sistema Personal Holográfico (390×844)

App web móvil / PWA futurista estilo **Iron Man**, nivel película: fondo negro puro `#000000`, neón azul eléctrico `#00D4FF`, dorado metálico `#FFD700`, cristal holográfico con bordes neón, partículas animadas con red neural, reactor ARC **MK VII** flotando en 3D y barra inferior flotante de doble borde neón **«Pregunta a JARVIS...»**.

- **Preview en vivo (GitHub Pages):** https://jacbiljarvis.github.io/jarvis-perfecto-/
- **Repositorio:** https://github.com/jacbiljarvis/jarvis-perfecto-

---

## Capturas del diseño base (390×844)

| Pantalla 3 — Módulos | Pantalla 2 — Calendario | Pantalla 1 — Mi Panel |
| :---: | :---: | :---: |
| ![Pantalla 3 - Módulos](docs/screenshots/pantalla-3-modulos.png) | ![Pantalla 2 - Calendario](docs/screenshots/pantalla-2-calendario.png) | ![Pantalla 1 - Mi Panel](docs/screenshots/pantalla-1-mi-panel.png) |

| Pantalla 2 — Evento agregado (+30 XP) | Pantalla 1 — Encabezado y Avatar 3D |
| :---: | :---: |
| ![Pantalla 2 - Evento agregado](docs/screenshots/pantalla-2-calendario-evento.png) | ![Pantalla 1 - Encabezado](docs/screenshots/pantalla-1-mi-panel-header.png) |

---

## Frontend y funciones

- **Viewport móvil**: interfaz responsive con fondo negro, azul neón y oro, conservando el reactor 3D, partículas, avatar y PWA preexistentes.
- **Siete pestañas**: Inicio, JARVIS, Recordatorios, Contactos, Chats, Mensajes y Enviar.
- **Worker + D1**: recordatorios y contactos CRUD; listado de chats y mensajes; el formulario Enviar registra el mensaje saliente en D1.
- **JARVIS**: las preguntas pasan a `/api/assistant` cuando se configura el Worker. Memorias persistentes con retención de 180 días si la tabla opcional `memories` fue creada.
- **Panel Maestro**: se abre con cinco toques en la J del avatar de Mi Panel y PIN de 4–6 dígitos; conserva gráficos y mapa del diseño existente.
- **Conexión**: la URL predeterminada es `https://jarvix-worker.jtsolucionesni.workers.dev`. La `ADMIN_KEY` solo se guarda en el almacenamiento local del navegador, nunca en el código ni en el ZIP.

## Configuración

1. En Cloudflare, configura `ADMIN_KEY` como secret del Worker (`wrangler secret put ADMIN_KEY`) y comprueba el binding D1 `DB` para `jarvix-db`.
2. Ejecuta `schema.sql` en D1 para crear las tablas base y la tabla `memories` de retención semestral.
3. Abre la app y pulsa **Configurar conexión segura**; pega la `ADMIN_KEY` y usa **Guardar y probar**.
4. No publiques ni compartas esa clave. Para volver a quitarla de este navegador, usa **Desconectar**.

`wrangler.toml` conserva el marcador `REEMPLAZA_CON_TU_DATABASE_ID`: antes de desplegar con Wrangler, coloca el ID real de D1. No hace falta redeplegar si el Worker indicado ya está publicado y configurado.

**Límite de envío:** el Worker actual no integra proveedor de WhatsApp/SMS. La pestaña Enviar registra el mensaje en `messages` con dirección `out`; no afirma que el destinatario lo haya recibido.

## Archivos de entrega

- `worker.js`: Worker Cloudflare con rutas CRM, asistente, memoria y estadísticas.
- `jarvis-perfecto-frontend.zip`: copia empaquetada del repositorio con esta interfaz y documentación.
- `README.md`: configuración, alcance y límites de la integración.
