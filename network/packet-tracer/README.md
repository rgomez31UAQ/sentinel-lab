# Packet Tracer — entorno de entrega del proyecto

Aquí vive la **topología completa, conectada y funcional** del proyecto: las 9 VLAN, los
servicios, el perímetro, la salida a Internet simulada y el enlace site-to-site a una sede
remota que representa la nube.

**Estado:** [Diseñado] — diseño, configuraciones y pruebas están escritos y listos para
pegar. El archivo `SENTINEL-LAB.pkt` **se construye** siguiendo la guía: Packet Tracer es una
aplicación propietaria de escritorio y su formato `.pkt` es binario cifrado; no se puede
generar por texto ni desde otro sistema operativo.

---

## Qué contiene esta carpeta

| Archivo | Para qué sirve |
|---|---|
| [`DISENO_PT.md`](DISENO_PT.md) | Topología física, correspondencia con el diseño real, inventario de dispositivos, mapa de puertos, cableado, direccionamiento, publicación NAT y límites declarados |
| [`GUIA_CONSTRUCCION.md`](GUIA_CONSTRUCCION.md) | Los 15 pasos para armar el `.pkt` (≈ 4 h 45 min), con checkpoint y diagnóstico en cada paso |
| [`VERIFICACION_PT.md`](VERIFICACION_PT.md) | 51 pruebas (PT-01 … PT-51) con comando, resultado esperado y evidencia exigida |
| [`ESCENARIOS_PT.md`](ESCENARIOS_PT.md) | Los 10 escenarios trasladados al simulador, con su nivel real de fidelidad |
| [`configs/`](configs/) | Configuraciones listas para pegar, un archivo por dispositivo |
| [`configs/servidores.md`](configs/servidores.md) | Valores exactos de las pestañas *Config* y *Services* de cada servidor |

## Configuraciones

| Archivo | Dispositivo | Modelo PT | Papel |
|---|---|---|---|
| [`configs/R-CORE.cfg`](configs/R-CORE.cfg) | R-CORE | 2911 | Único punto L3: 9 subinterfaces + ACL por VLAN |
| [`configs/SW-CORE.cfg`](configs/SW-CORE.cfg) | SW-CORE | 3560-24PS | Distribución L2, trunks con VLAN nativa 999 |
| [`configs/SW-ACC1.cfg`](configs/SW-ACC1.cfg) | SW-ACC1 | 2960-24TT | VLAN 10 y 20 + port-security |
| [`configs/SW-ACC2.cfg`](configs/SW-ACC2.cfg) | SW-ACC2 | 2960-24TT | VLAN 40, 50 y 60 |
| [`configs/SW-ACC3.cfg`](configs/SW-ACC3.cfg) | SW-ACC3 | 2960-24TT | VLAN 70, 80 y 90 |
| [`configs/SW-DMZ.cfg`](configs/SW-DMZ.cfg) | SW-DMZ | 2960-24TT | VLAN 30 |
| [`configs/ASA-PERIMETRO.cfg`](configs/ASA-PERIMETRO.cfg) | ASA-PERIMETRO | ASA 5506-X | Firewall de perímetro con estado |
| [`configs/R-EDGE.cfg`](configs/R-EDGE.cfg) | R-EDGE | 2911 | NAT/PAT, publicación de DMZ, filtro de salida, túnel |
| [`configs/R-ISP.cfg`](configs/R-ISP.cfg) | R-ISP | 2911 | Internet simulado (sin rutas privadas) |
| [`configs/R-SUCURSAL.cfg`](configs/R-SUCURSAL.cfg) | R-SUCURSAL | 2911 | Sede remota (sustituto de la VM en OCI) |
| [`configs/SW-SUCURSAL.cfg`](configs/SW-SUCURSAL.cfg) | SW-SUCURSAL | 2960-24TT | LAN de la sede `10.30.0.0/24` |

## Cómo se usa, en tres frases

1. Leer `DISENO_PT.md` §2 y §3 (qué va conectado a qué y con qué IP).
2. Seguir `GUIA_CONSTRUCCION.md` pegando cada archivo de `configs/` en su dispositivo.
3. Ejecutar `VERIFICACION_PT.md` y guardar las capturas en `evidence/pt-<fecha>/`.

## Lo que Packet Tracer **no** puede demostrar

Wazuh, Suricata y Shuffle no existen dentro del simulador, y tampoco se ejecutan exploits.
La detección se demuestra con **ACL registradas + syslog centralizado**; la correlación, la
automatización y la explotación real quedan en el anexo de laboratorio
(`infrastructure/`, `security/`, `docs/pruebas/ESCENARIOS.md`). Cada escenario declara su
fidelidad en `ESCENARIOS_PT.md`: **2 completos, 5 parciales, 3 no demostrables**.

## Versión web del mismo diseño

[`../../web/`](../../web/) ofrece un recorrido navegable de esta topología: diagrama clicable,
siete flujos de paquetes paso a paso, escenarios con su fidelidad y las 51 pruebas con progreso.
Es una capa de explicación, no un sustituto del `.pkt` ni del informe; lee los `.cfg` y
`VERIFICACION_PT.md` de esta carpeta como única fuente de verdad.

## Aviso de licencia

Packet Tracer es propietario y su licencia lo restringe al contexto de Cisco Networking
Academy o a un uso aprobado por escrito. Se usa aquí dentro del contexto académico del
curso; los diagramas propios del proyecto siguen generándose en Mermaid/Graphviz
(`docs/diagramas/`) y el `.pkt` no se redistribuye fuera del aula.
Ver [`research/licencias/REGISTRO_LICENCIAS.md`](../../research/licencias/REGISTRO_LICENCIAS.md).
