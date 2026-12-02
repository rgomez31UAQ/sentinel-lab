# Análisis de las referencias web (interfaz y assets)

**Fecha de verificación:** 02/12/2026
**Método:** inspección de la página publicada, descarga de sus assets, API de GitHub y clonado
con `--depth 1`.
**Objetivo:** determinar si el código fuente de las páginas de referencia es público, qué
archivos se pueden obtener y cuáles se pueden reutilizar legalmente en SENTINEL LAB.

> **Conclusión corta:** las dos apps de aprendizaje de Dilum Sanjaya **no tienen código fuente
> público**; sólo se obtiene el build minificado de Vite y sin licencia, por lo que **no se
> reutiliza**. El cheatsheet de Packet Tracer sí es público y declara MIT, pero no incluye
> archivo `LICENSE`. SENTINEL LAB no incorpora código de ninguno de los tres.

---

## 1. `dilum.dev/es` — portafolio

| Campo | Detalle |
|---|---|
| Función | Portada que agrupa *primers* interactivos, laboratorio de IA, demos de CodePen y artículos |
| Stack observado | Build de Vite (assets con hash, `vite.config.js` en el bundle), sin backend visible |
| Repositorio | **No enlazado** desde la página |
| Licencia | No declarada |

Las apps se sirven en subdominios propios (`designed-to-scale.vercel.app`,
`protocol-explorer-alpha.vercel.app`), no dentro del portafolio: cada una es un proyecto
independiente.

## 2. `designed-to-scale.vercel.app` — System Design

**Función.** Curso visual de arquitectura: 40 lecciones en 9 bloques (Foundations 3, Scaling 5,
Data & Storage 11, Communication 4, Reliability 4, Architecture 4, Security 3, Shipping 2,
Whole Systems 4). Cada lección es un diagrama que avanza por pasos (la primera, *How a Request
Travels*, tiene 10) con panel de tiempos (DNS, conexión, petición, descarga, total), replay,
pausa, búsqueda `Ctrl K`, progreso `0 / 40` y selector de idioma.

**Archivos que se pueden obtener del sitio publicado:**

| Archivo | Tamaño | Contenido |
|---|---:|---|
| `index.html` | 7 280 B | Shell de la SPA, favicon SVG en línea, manifest |
| `assets/index-*.css` | 51 252 B | Tema, ~40 `@keyframes`, textura SVG de ruido en `data:` URI |
| `assets/index-*.js` | 792 190 B | Build minificado (contenido de las 40 lecciones) |
| `assets/jetbrains-mono-*.woff2` | 5 subsets | Tipografía JetBrains Mono |
| `assets/index-*.js.map` | — | **No publicado** (HTTP 403) |

No hay imágenes raster propias ni SVG externos: la iconografía es CSS/SVG en línea. Las
animaciones son transiciones y `@keyframes` de CSS, más lógica en el bundle.

**Código fuente:** no público. Se revisaron los 116 repositorios del usuario `dilums` vía API:
ninguno tiene como homepage estas apps. `api.github.com/repos/dilums/designed-to-scale`
devuelve 404. El bundle no incluye banner de licencia ni URL de repositorio.

**Licencia:** ninguna declarada → derechos reservados por defecto. **No reutilizable.**

## 3. `protocol-explorer-alpha.vercel.app` — Protocol Explorer

**Función.** Referencia visual de 39 protocolos (filtros: todos 39, core 11, aplicación 19,
seguridad 9) con 5–8 pasos por protocolo, indicador de capa OSI, diagrama de secuencia
reproducible, tabla de paquetes acumulativa e inspector. Incluye búsqueda `Ctrl K`, progreso
`0 / 39`, vista sólo-diagrama y 21 idiomas.

**Archivos obtenidos:**

| Archivo | Tamaño | Contenido |
|---|---:|---|
| `index.html` | 7 154 B | Shell de la SPA, favicon SVG en línea |
| `assets/index-*.css` | 71 902 B | Tema, `@keyframes` (`lane-flow`, `dot-pop`, `step-in`), filtros SVG |
| `assets/index-*.js` | 506 463 B | Build minificado (39 protocolos y sus pasos) |
| `assets/noto-sans-mono-*.woff2` | 1 subset | Tipografía Noto Sans Mono |
| `assets/index-*.js.map` | — | **No publicado** (HTTP 403) |

**Código fuente:** no público. Misma comprobación que la app anterior: sin repo enlazado, sin
coincidencia por homepage y 404 en el nombre esperado. El bundle no declara licencia.

**Licencia:** ninguna → **no reutilizable**.

## 4. `h4ck3nd/cheatsheet_cisco_packet_tracert` — Cisco Command Studio

**Función.** Herramienta para Packet Tracer: cheatsheet de comandos (routing, VLAN, ACL) y
constructor visual de topologías que genera scripts. Permite arrastrar PCs, switches y routers,
conectarlos, editar IP/VLAN/puertos y copiar la configuración resultante.

**Repositorio:** https://github.com/h4ck3nd/cheatsheet_cisco_packet_tracert
**Commit clonado:** `c5a02717c0627b0ccbd0927d93cd0cd0a91002c8` (2026-04-22, «Add files via upload»)
**Tamaño del clon:** 556 KB (incluye `.git`)

| Archivo | Tamaño | Contenido |
|---|---:|---|
| `index.html` | 129 072 B | **Todo**: HTML, CSS y JS en un solo archivo |
| `favicon.ico` | 192 254 B | Icono |
| `README.md` | 5 297 B | Descripción y licencia declarada |

**Dependencias externas:** Font Awesome 6.0.0-beta3 (cdnjs), LeaderLine 1.0.7 (jsDelivr) y
`preconnect` a Google Fonts. Sin build, sin `localStorage` (el estado vive en memoria).

**Funciones identificadas:** `renderCanvas`, `addConnection`, `makeDraggable`, `redrawLines`,
`showPropsPanel`, `renderCheatsheet`, `selectDevice` y los manejadores `move`/`up` del arrastre.

**Licencia:** el README dice MIT, pero **el repositorio no contiene archivo `LICENSE`**
(HTTP 404). Si se reutiliza, hay que conservar el aviso de copyright y el texto MIT; conviene
pedir al autor que agregue el archivo. El clon se conserva como referencia y **no se copia
código suyo** en `web/`.

## 5. Falso positivo: `thedatafoundation/protocol-explorer-app`

No es el explorador de protocolos de Internet. Es una aplicación de **Story Protocol** para
activos de propiedad intelectual: Next.js (App Router) + TypeScript, wallets con Wagmi,
licencias IPA, transacciones y organizaciones. Su `homepage` es
`https://protocol-explorer-app.vercel.app` y sus propiedades personalizadas apuntan a
`storyprotocol.xyz`. Creado en 2023, 71 estrellas, 38 forks, **sin licencia**. Se descarta.

## 6. Qué se puede reutilizar

| Recurso | ¿Reutilizable? | Condición |
|---|---|---|
| Código del cheatsheet | **Sí, con cautela** | MIT declarada en README; falta `LICENSE`. Conservar atribución y texto MIT |
| Bundle de `designed-to-scale` | **No** | Sin licencia; además es código compilado, no fuente editable |
| Bundle de `protocol-explorer-alpha` | **No** | Sin licencia; código compilado |
| Fuentes JetBrains Mono / Noto Sans Mono | Sí | SIL Open Font License, obtenidas del proyecto oficial, no extraídas del bundle |
| Logos, favicons y capturas | **No** | Activos de marca de sus autores |
| Patrones de interacción (pasos, progreso, inspector) | Sí | Son ideas generales; la implementación de SENTINEL LAB es propia |

**Decisión:** `web/` ya implementa esos patrones con código propio, sin CDN ni dependencias.
No se descargan bundles al repositorio: se analizaron en un directorio temporal y se descartaron.
Lo único incorporado es el clon del cheatsheet MIT, con fines de referencia y trazabilidad.

## 7. Inventario de lo incorporado

```text
research/repositorios/cheatsheet_cisco_packet_tracert/
├── .git/            (histórico, --depth 1)
├── README.md        5 297 B
├── favicon.ico      192 254 B
└── index.html       129 072 B
```

Nada de este repositorio se importa desde `web/index.html`: la web del proyecto no carga
LeaderLine, Font Awesome ni Google Fonts.

## 8. Referencias

- Dilum Sanjaya. *Portfolio* [en línea]. https://dilum.dev/es (consultado el 02/12/2026).
- Dilum Sanjaya. *System Design* [en línea]. https://designed-to-scale.vercel.app/ (consultado el 02/12/2026).
- Dilum Sanjaya. *Protocol Explorer* [en línea]. https://protocol-explorer-alpha.vercel.app/ (consultado el 02/12/2026).
- h4ck3nd (D1se0). *cheatsheet_cisco_packet_tracert* [repositorio]. GitHub, MIT declarada. https://github.com/h4ck3nd/cheatsheet_cisco_packet_tracert (consultado el 02/12/2026).
- thedatafoundation. *protocol-explorer-app* [repositorio]. GitHub, sin licencia. https://github.com/thedatafoundation/protocol-explorer-app (consultado el 02/12/2026; descartado).
