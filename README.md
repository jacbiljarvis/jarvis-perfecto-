# J.A.R.V.I.S. — Sistema Personal Holográfico (390×844)

App web móvil / PWA futurista estilo **Iron Man**, nivel película: fondo negro puro `#000000`, neón azul eléctrico `#00D4FF`, dorado metálico `#FFD700`, cristal holográfico con bordes neón, partículas animadas con red neural, reactor ARC **MK VII** flotando en 3D y barra inferior flotante de doble borde neón **«Pregunta a JARVIS...»**.

- **Preview en vivo (GitHub Pages):** https://jacbiljarvis.github.io/jarvis-perfecto-/
- **Repositorio:** https://github.com/jacbiljarvis/jarvis-perfecto-

---

## Capturas actuales (390×844)

| Pantalla 3 — Módulos | Pantalla 2 — Calendario | Pantalla 1 — Mi Panel |
| :---: | :---: | :---: |
| ![Pantalla 3 - Módulos](docs/screenshots/pantalla-3-modulos.png) | ![Pantalla 2 - Calendario](docs/screenshots/pantalla-2-calendario.png) | ![Pantalla 1 - Mi Panel](docs/screenshots/pantalla-1-mi-panel.png) |

| Pantalla 2 — Evento agregado (+30 XP) | Pantalla 1 — Encabezado y Avatar 3D |
| :---: | :---: |
| ![Pantalla 2 - Evento agregado](docs/screenshots/pantalla-2-calendario-evento.png) | ![Pantalla 1 - Encabezado](docs/screenshots/pantalla-1-mi-panel-header.png) |

---

## Qué ya está hecho

- **Sistema visual Iron Man (`style.css`)**: Fondo `#000000`, neón azul `#00D4FF` y dorado `#FFD700`, cristal holográfico (`backdrop-filter`), tipografías `Orbitron`, `Cinzel`, `Rajdhani` e `Inter`, responsive móvil `390×844`.
- **Motor 3D y partículas (`reactor.js`)**: Canvas de partículas flotantes azul/oro con red neural, ondas de pulso interactivas y reactor **ARC MK VII** con inclinación 3D sutil.
- **Pantalla 3 — Módulos (`#modulos`)**: Saludo `Jacbil, Buenas noches.`, Reactor MK VII arriba a la derecha, stats `Energía 87%`, `Sistema Óptimo`, `Seguro Activo`, y cuadrícula **2×2 con solo 4 módulos** en cristal con borde dorado: **Chat**, **Calendario**, **Energía** y **Ajustes** (sin Voz rápida ni Imagen).
- **Pantalla 2 — Calendario (`#calendario`)**: `DICIEMBRE 2026`, día `29` brillando con anillo dorado + halo azul + etiqueta `HOY`, sección `Martes 29 de diciembre · Sin eventos · No tienes nada programado`, formulario `Nuevo evento` (Título, Fecha, Hora, Descripción opcional) y botón azul neón `Agregar` con persistencia en `localStorage`.
- **Pantalla 1 — Mi Panel (`#panel`)**: Header `J.A.R.V.I.S. / JUST A RATHER VERY INTELLIGENT SYSTEM`, avatar central gigante con letra **J dorada en 3D** rodeada de anillos flotantes azul y oro, nombre `Jacbil`, stats `128 Memorias`, `12 Proyectos`, `Nivel 7 Premium`, barra de XP (`70% · 2,450 / 3,500 XP` inicial que sube dinámicamente con eventos/chat/memorias), y los 4 botones de cristal con borde neón: **Cambiar mi foto**, **Modo Oscuro** (switch funcional), **Llave de Gemini** y **Mi Memoria**.
- **Barra inferior flotante (`Pregunta a JARVIS...`)**: Píldora gigante con doble borde neón azul y oro, micrófono luminoso a la izquierda (Web Speech API) y botón circular de enviar brillante a la derecha.
- **Chat y Energía integrados (`app.js`)**: Respuestas locales inteligentes + integración con Gemini API (si se configura API Key), diagnóstico de energía y lista de tareas.
- **PWA (`manifest.json`, `service-worker.js`)**: Actualizado con branding `J.A.R.V.I.S.`, fondo `#000000` y nueva versión de caché `jarvis-hud-v1`.

---

## Qué falta (próximos pasos antes del paso 6)

- [ ] **Pulir ajuste vertical en Pantalla 1 (Mi Panel)** para que el encabezado, el avatar `J` 3D, stats, barra de XP y los 4 botones entren completos en `390×844` sin necesidad de hacer scroll.
- [ ] **Pulir padding inferior en Pantalla 2 (Calendario)** para que el formulario completo sea aún más cómodo de visualizar sin superponerse con la barra flotante al hacer scroll inicial.
- [ ] **Refinar el `J` 3D en `Cinzel`** (quitar el ligero desplazamiento en `text-shadow` / mejorar reflejo metálico del dorado) y verificar el texto de `JACBIL` en la parte superior.
- [ ] **Verificar visualmente las pantallas de Chat, Energía y Tema Claro (`Modo Oscuro` desactivado)** en `390×844`.
- [ ] **Mejorar detalles cinematográficos finales** (micro-destellos, estado de escucha del micrófono y verificación final de consola sin errores).
