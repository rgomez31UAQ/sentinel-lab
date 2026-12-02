# SENTINEL LAB — versión web

Recorrido interactivo del laboratorio: topología SVG clicable, siete flujos de paquetes paso a
paso, los diez escenarios con su fidelidad declarada, los once archivos de configuración y las
51 pruebas de verificación con progreso local.

No es un sustituto de Packet Tracer ni del informe: es la **capa de explicación** del mismo
diseño. Los datos salen de `network/packet-tracer/`; esta carpeta no redefine direccionamiento,
política ni puertos.

---

## Cómo ejecutarla

**En línea:** <https://rgomez31uaq.github.io/sentinel-lab/>

La página lee los `.cfg` y `VERIFICACION_PT.md` con `fetch`, así que necesita un servidor
estático. Desde la raíz del repositorio:

```bash
python3 -m http.server 8080
# abrir http://localhost:8080/web/
```

También sirve `npx serve` o la extensión Live Server. Abrir `index.html` con doble clic
(`file://`) muestra la topología y los flujos, pero el visor de configuración y la verificación
no pueden leer archivos locales por la política del navegador.

## Qué incluye

| Sección | Contenido | Fuente |
|---|---|---|
| Topología | 13 nodos, 12 enlaces de infraestructura + túnel lógico, inspector por dispositivo | `DISENO_PT.md` §2–3 |
| Direccionamiento | 9 VLAN, gateways `.1`, hosts, publicación 8080/8443 | `DISENO_PT.md` §2.1, §3.3 |
| Flujos | 7 recorridos con regla aplicada, paquete generado y veredicto; el paquete se anima sobre una vista compacta de la topología | `configs/*.cfg`, `DISENO_PT.md` §4 |
| Escenarios | 10 escenarios: 2 completos, 5 parciales, 3 no demostrables | `ESCENARIOS_PT.md` |
| Configuración | 11 `.cfg` + `servidores.md`, con resaltado, copia y descarga | `configs/` |
| Verificación | 51 pruebas PT-01…PT-51, marcas en `localStorage` | `VERIFICACION_PT.md` |
| Búsqueda global | `Ctrl K`: dispositivos, VLAN, flujos y sus 33 pasos, escenarios, archivos y pruebas | índice construido en el navegador |

## Estructura

```text
web/
├── index.html
├── README.md
└── assets/
    ├── styles.css   # tema oscuro, sin fuentes ni iconos externos
    ├── data.js      # topología, VLAN, flujos y escenarios
    └── app.js       # SVG, inspector, flujos, configs y parser de pruebas
```

Sin build, sin dependencias, sin CDN: se puede abrir desde cualquier equipo del laboratorio,
incluso sin Internet, mientras se sirva por HTTP.

## Decisiones de diseño

1. **Una sola fuente de verdad.** Los valores viven en `.cfg`/`.md`; la web los lee en tiempo de
   ejecución. Lo único duplicado es la topología (coordenadas y textos), que no existe en otro
   formato legible por máquina.
2. **Fidelidad explícita.** Los escenarios muestran su límite. Un escenario parcial nunca se
   presenta como detección lograda; es la misma regla de la rúbrica del informe.
3. **Progreso local.** Las marcas de verificación no se guardan en el repositorio: la evidencia
   válida es la captura en `evidence/pt-<fecha>/`. El botón *Reiniciar marcas* borra el estado.
4. **Accesibilidad.** Navegación por teclado en el diagrama (`Tab` + `Enter`), búsqueda global
   con `Ctrl K` (flechas + `Enter`, `Esc` para cerrar), atajos `←` `→` `R` en los flujos,
   contraste alto y `prefers-reduced-motion` respetado: con movimiento reducido el paquete
   aparece en el destino y no se anima.
5. **Animación con rutas explícitas.** Cada paso declara su ruta en `data.js → routes`
   (flujo, índice de paso y nodos), incluidas las respuestas. El punto recorre los bordes
   reales de cada enlace en las dos vistas (principal y compacta), no una línea entre centros.
   Los pasos sin enlace (descarte en R-CORE, registro syslog) muestran un pulso en el
   dispositivo que decide.

## Referencias de diseño (no de código)

La interacción se inspiró en tres trabajos públicos, analizados antes de escribir nada:

- **designed-to-scale.vercel.app** (Dilum Sanjaya) — lecciones con pasos numerados, progreso y
  un diagrama que cambia con cada paso. Build de Vite; **sin repositorio público**: se revisaron
  los 116 repos del autor y el nombre esperado devuelve 404. Sin licencia, no reutilizable.
- **protocol-explorer-alpha.vercel.app** (Dilum Sanjaya) — inspector de paquetes por protocolo,
  tabla de paquetes acumulativa y ficha técnica. Mismo caso: build de Vite, sin repo ni licencia.
- **h4ck3nd/cheatsheet_cisco_packet_tracert** — `index.html` único (HTML + CSS + JS) con
  LeaderLine, MIT **declarada en el README aunque sin archivo `LICENSE`**. Se tomó la idea de
  visor/constructor para Packet Tracer, **no su código**.

El detalle de assets, licencias y el falso positivo de `thedatafoundation/protocol-explorer-app`
(que es una app de Story Protocol, no este explorador) está en
[`research/repositorios/ANALISIS_REFERENCIAS_WEB.md`](../research/repositorios/ANALISIS_REFERENCIAS_WEB.md).

No se copió código, texto, paleta ni activos de esos proyectos. Las ideas de interacción
(paso a paso, inspector, progreso) son genéricas; la implementación y el contenido son propios
del proyecto y responden a su topología.
