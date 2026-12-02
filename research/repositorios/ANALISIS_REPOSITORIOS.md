# Análisis técnico de repositorios de referencia

**Fecha de análisis:** 02/12/2026
**Método:** clonado con `git clone --depth 1`, inspección directa de archivos, consulta a la
API de GitHub para licencia, actividad y archivado. No se ejecutó ningún script de terceros.

> **Advertencia:** la presencia de un repositorio no garantiza que sus configuraciones
> funcionen hoy. Cada ficha registra lo que se verificó y lo que no. Las versiones
> indicadas son las que el propio repositorio declara.

---

## 1. Resumen ejecutivo

| # | Repositorio | Licencia | Actividad | Utilidad | Riesgo |
|---|---|---|---|---|---|
| R1 | `Fayez-Alba/homelab-cybersecurity` | MIT | 2026-11-27 | **Alta** | Bajo |
| R2 | `VishalGit2026/enterprise-network-cisco-packet-tracer` | MIT | 2026-09-30 | **Media-alta** | Medio (solo simulación) |
| R3 | `keerthick-vel/Vulnerability-Assessment-and-Penetration-Testing` | **Sin licencia** | 2026-08-20 | Media | **Alto por licencia** |
| R4 | `0xMR007/Lab4PurpleSec` | MIT | 2026-10-26 | **Alta** | Medio |
| R5 | `AJahmadcyber/homelab-mdr` | MIT | 2026-09-10 | **Alta** | Bajo |
| R6 | `sandeepmothukuri/soc-lab-free` | MIT | 2026-09-12 | Media | Medio |
| R7 | `calvinanglo/enterprise-network-segmentation` | MIT | 2026-04-14 | Media | Bajo |

**Conclusión:** R1, R4 y R5 forman la base conceptual del SOC. R2 y R7 aportan el diseño
de red segmentada. R3 y R6 aportan metodología de auditoría. Solo R1 documenta un hallazgo
de cobertura de detección que es crítico para nuestro diseño (§2.5).

---

## 2. R1 — homelab-cybersecurity

| Campo | Valor |
|---|---|
| URL | https://github.com/Fayez-Alba/homelab-cybersecurity |
| Autor | Fayez-Alba |
| Licencia | MIT (verificada en `LICENSE`) |
| Creado / último push | 2026-06-16 / 2026-11-27 |
| Estrellas / forks | 0 / 0 |
| Tamaño | ~2.0 MB, 24 archivos |
| Lenguaje | Shell |

### Descripción
Laboratorio doméstico sobre un solo mini PC (Lenovo M910q, 32 GB RAM, 1 TB NVMe) con
segmentación VLAN, pfSense como firewall/enrutador, Suricata como IDS sobre la interfaz LAN
de pfSense, Wazuh como SIEM y Shuffle como SOAR.

### Arquitectura declarada
```
ISP (bridge mode) → USB NIC dedicada → pfSense 2.8.1
  VLAN 1  Management
  VLAN 20 Lab (ataque/defensa)
  VLAN 40 Guest (solo Internet)
  VLAN 50 IoT (restringida)
→ Switch TP-Link TL-SG108E (trunk 802.1Q) → Proxmox VE 9.1.1
   Kali Linux 2025.4 | Ubuntu Server | Windows 11 | Wazuh 4.14.2
→ AP TP-Link Omada EAP723 (3 SSID → 3 VLAN)
```

### Componentes reutilizables

| Archivo | Qué aporta | Cómo lo usamos |
|---|---|---|
| `configs/proxmox/interfaces.example` | Patrón de subinterfaces VLAN + un bridge por VLAN, NIC física como trunk | Base del diseño de `/etc/network/interfaces` en Fase 2 |
| `configs/pfsense/firewall-rules-summary.md` | Estructura de reglas por interfaz con "first match wins" y bloqueo a RFC1918 | Referencia de forma para nuestra matriz de flujos |
| `configs/wazuh/ossec.conf.example` | Bloque `syscheck` con directorios y exclusiones de ruido | Plantilla inicial de agente |
| `configs/switch/vlan-assignments.md` | Mapa de puertos con PVID y advertencia de guardado | Se traslada a la configuración del switch real |
| `scripts/suricata-fwd.sh` | Reenvío de EVE JSON de pfSense a Wazuh por UDP | **Se reescribe**, no se copia (ver riesgos) |
| `docs/soc-triage-exercise.md` | Ejemplo completo de triaje: severidad ajustada, IOCs, consultas Wazuh, respuesta | **Modelo directo del Escenario 7** |
| `docs/attack-simulations.md` | 4 ejercicios mapeados a MITRE ATT&CK con resultados | Base de los Escenarios 1, 3 y 5 |

### Hallazgo crítico que debemos incorporar al diseño
El repositorio documenta que **el tráfico entre VMs de la misma VLAN no atraviesa pfSense**
(va por el bridge de Proxmox), por lo que Suricata no lo ve. Lo registran como "same-VLAN
gap" y lo mitigan con agentes de endpoint y microsegmentación.

Esto es directamente aplicable a SENTINEL LAB: si Kali y el objetivo están en la misma
VLAN, el IDS será ciego al ataque y el escenario "detección de escaneo" fallará. **Nuestro
diseño debe colocar ATTACK-LAB y TARGET-LAB en VLAN distintas y forzar el tráfico por
pfSense, o aceptar y documentar la limitación.**

### Riesgos y limitaciones observados
- Scripts con valores `WAZUH_MANAGER_IP` y rutas `enxXXXXXXXXXXXX` sin sustituir: no son ejecutables tal cual.
- `suricata-fwd.sh` usa `tail -F` + `nc -u` en bucle: sin reconexión, sin rotación de log y sin control de pérdida de paquetes UDP. Aceptable como demo, **no** como diseño.
- El README recomienda `SELinux permissive` como solución; el propio autor advierte que es un atajo. No lo adoptamos.
- Versiones del README (pfSense 2.8.1, Wazuh 4.14.2, Suricata 7.0.11) son declarativas; no se verificó que existan builds actuales de esas versiones exactas.
- Un solo host: no hay alta disponibilidad ni separación de fallos.

### Veredicto
**Base conceptual del Entorno 3 (SOC).** Se reutiliza el *patrón* (subinterfaces → bridges,
Suricata en LAN, Wazuh con decoders de Suricata, Shuffle por webhook), no los archivos.

---

## 3. R2 — enterprise-network-cisco-packet-tracer

| Campo | Valor |
|---|---|
| URL | https://github.com/VishalGit2026/enterprise-network-cisco-packet-tracer |
| Autor | Vishal B (BIGLEARN Training Institute, Tiruchirappalli; guía: Syed Khaja S A) |
| Licencia | MIT |
| Creado / último push | 2026-09-17 / 2026-09-30 |
| Estrellas / forks | 0 / 0 |
| Tamaño | ~1.6 MB, 18 archivos |

### Descripción
Red empresarial multisitio (HQ + sucursal + ISP simulado) en Cisco Packet Tracer: VLAN,
enrutamiento inter-VLAN, Router-on-a-Stick en la sucursal, OSPF, DHCP, ACL de invitados,
SSHv2, EtherChannel LACP, Port Security, DHCP Snooping, DAI, Wi-Fi, IoT y NAT/PAT.

### Contenido verificado
- `Configurations/SW-CORE.txt`: SVIs 10–99 en `10.10.x.0/24`, OSPF proceso 10 área 0, ruta por defecto.
- `Configurations/R-BR.txt`: subinterfaces `dot1Q`, 5 pools DHCP, exclusiones `.1`–`.20`.
- `Configurations/R-HQ.txt`, `R-ISP.txt`, `R-INTERNET.txt`, `SW-BR1.txt`, `SW-BR2.txt`.
- `Configurations/Verification-Commands.txt` y matriz de verificación final en el README.
- `Packet-Tracer/realistic enterprise network.pkt` (topología abierta).
- PDF de documentación y capturas de verificación OSPF/NAT.

### Componentes reutilizables

| Elemento | Uso en SENTINEL LAB |
|---|---|
| Patrón de exclusión DHCP `.1`–`.20` | Coincide con el plan de direccionamiento; se adopta |
| `ACL-GUEST-IN` (bloqueo a todas las redes internas + permitir resto) | Modelo de la política de GUEST |
| Verificación por comportamiento (no por configuración) | Se adopta como criterio de aceptación: "configurado" ≠ "funcionando" |
| Troubleshooting de DHCP por DHCP Snooping | Caso de prueba negativo útil |
| Matriz de verificación final | Plantilla para `docs/pruebas/MATRIZ_PRUEBAS.md` |

### Riesgos y limitaciones
- **Es una simulación.** No valida rendimiento, ni firewall real, ni IDS, ni SOAR.
- Usa DHCP Snooping deshabilitado en SW-BR2 por incompatibilidad con Packet Tracer, documentado honestamente. No replicable en hardware sin prueba.
- Sin licencia de imágenes IOS: las configuraciones no son directamente portables a equipos reales.
- `8.8.8.8` es un loopback simulado, no Internet real.
- No incluye seguridad defensiva.

### Veredicto
**Referencia de diseño L2/L3 y de estilo de documentación.** Sirve para el Entorno 1 en su
capa de red y para el Escenario 9 (aislamiento entre VLAN), pero no se copia: nuestras
VLAN y políticas son distintas.

---

## 4. R3 — Vulnerability-Assessment-and-Penetration-Testing

| Campo | Valor |
|---|---|
| URL | https://github.com/keerthick-vel/Vulnerability-Assessment-and-Penetration-Testing |
| Autor | keerthick-vel |
| Licencia | **Ninguna declarada** (API: `license = None`) |
| Creado / último push | 2026-08-20 / 2026-08-20 (un solo día) |
| Estrellas / forks | 0 / 0 |
| Tamaño | ~4.2 MB, 39 archivos |

### Descripción
Laboratorio VAPT en dos frentes: aplicación web (OWASP Juice Shop) y red (Metasploitable 2),
con capturas por fase, notas por hallazgo y reporte de riesgos.

### Contenido verificado
- Estructura por fases: `01-Planning` → `02-Reconnaissance` → `03-Application-Mapping` → `04-Vulnerability-Assessment` → `05-Network-Vulnerability-Assessment`.
- 5 hallazgos web: Broken Access Control, IDOR (CWE-639), wallet controlado por cliente (CWE-840), exposición de hash de contraseña, SQLi con error SQLite (CWE-89).
- 6 hallazgos de red con severidad, CWE/CVE y recomendación: FTP anónimo, Telnet con credenciales por defecto, vsftpd 2.3.4 (CVE-2011-2523), HTTP TRACE, Java RMI, TLS débil en PostgreSQL.
- `05-Network-Vulnerability-Assessment/02-Findings/risk-rating.txt`: formato de clasificación con justificación.

### Componentes reutilizables

| Elemento | Uso |
|---|---|
| Flujo de 8 pasos (recon → enum → identificación → validación → impacto → riesgo → remediación → reporte) | **Esqueleto de los Escenarios 1, 2, 3 y 4** |
| Formato de ficha de hallazgo (endpoint, evidencia, impacto, severidad, OWASP, CWE, remediación) | Plantilla de evidencias |
| Enfoque "no asumir explotación por un error" | Se adopta: cada hallazgo se valida, no se infiere |
| Uso de WhatWeb + Nmap + Burp en secuencia | Se replica en el Escenario 2 |

### Riesgos y limitaciones
- **Sin licencia:** por defecto, todos los derechos reservados. **No se puede reutilizar su contenido**; solo se toma la *metodología* (que no es objeto de copyright) y se redacta de nuevo.
- IP real del laboratorio (`10.204.1.54`) publicada; no es un problema de seguridad para nosotros, pero muestra falta de saneamiento.
- Un solo commit: sin historial, sin evolución, sin correcciones.
- Sin scripts ejecutables: es un portafolio de evidencias, no una guía reproducible.
- No hay integración con SOC ni detección.

### Veredicto
**Referencia metodológica para el Módulo 7.** Cero reutilización de archivos por licencia.
Nuestros escenarios se redactan desde cero y se atribuye la inspiración en la sección de
referencias.

---

## 5. R4 — Lab4PurpleSec

| Campo | Valor |
|---|---|
| URL | https://github.com/0xMR007/Lab4PurpleSec |
| Autor | 0xMR007 |
| Licencia | MIT |
| Creado / último push | — / 2026-10-26 |
| Estrellas | 338 |
| Tamaño | ~95 MB (150 MB en disco), 298 archivos |
| Lenguaje | Shell, YAML (Ansible) |

### Descripción
Homelab Purple Team modular: WAN/DMZ/LAN con pfSense, DMZ de aplicaciones web vulnerables
(Nginx reverse proxy con Juice Shop, WebGoat, bWAPP, NodeGoat, VAmPI, Metasploitable 2 y 3),
y entorno Active Directory vulnerable (GOAD-MINILAB de Orange Cyberdefense). Automatización
completa con Ansible (roles por servicio).

### Arquitectura (de `ARCHITECTURE.md`)
| Subred | Función |
|---|---|
| 192.168.1.0/24 | WAN virtual (bridge al host) |
| 192.168.10.0/24 | LAN (SIEM, AD, clientes) |
| 192.168.20.0/24 | DMZ (web, MS2/MS3) |

Reglas: WAN → DMZ solo HTTP/HTTPS; LAN → DMZ y WAN todo; DMZ → WAN permitido; DMZ → LAN solo
1514/1515 (agentes Wazuh); resto denegado con log.

### Componentes reutilizables

| Elemento | Uso |
|---|---|
| Tabla de reglas por zona con justificación por flujo | Modelo de `POLITICAS_FIREWALL.md` |
| Nginx como reverse proxy con *virtual hosts* por aplicación (`juice.lab`, `webgoat.lab`, …) | Permite muchos objetivos vulnerables con una IP — útil para TARGET-LAB |
| Roles Ansible por servicio (`automation/ansible/roles/*`) | Referencia para nuestro `scripts/` y para el Módulo 11 |
| Estructura `host_vars`/`group_vars` con inventarios separados | Patrón para automatizar el despliegue de agentes |
| Separación DMZ/LAN con bloqueo de pivoteo | Se adopta: TARGET-LAB no inicia conexiones a CORPORATE |

### Riesgos y limitaciones
- **Tamaño:** 150 MB con imágenes; no apto para versionar en nuestro repositorio. Se mantiene clonado fuera del control de versiones o como submódulo.
- Depende de imágenes de Metasploitable 2/3 y de GOAD (Vagrant/VirtualBox), que exigen muchos recursos: incompatible con nuestro hardware en simultáneo.
- GOAD requiere Windows Server con licencia de evaluación y varios GB de RAM.
- Usa `192.168.1.0/24` como WAN en bridge al host: riesgo de conflicto con la red doméstica.
- Exposición WAN → DMZ con NAT: no replicable en nuestro diseño (prohibido exponer objetivos).

### Veredicto
**Mejor referencia de arquitectura de segmentación con DMZ de vulnerables.** Adoptamos el
patrón de reverse proxy y la tabla de reglas; descartamos GOAD y la exposición WAN.

---

## 6. R5 — homelab-mdr

| Campo | Valor |
|---|---|
| URL | https://github.com/AJahmadcyber/homelab-mdr |
| Autor | Ahmad Abuzarqa |
| Licencia | MIT |
| Creado / último push | — / 2026-09-10 |
| Estrellas | 42 |
| Tamaño | ~5 MB, 134 archivos |
| Lenguaje | Python, Shell, PowerShell, YAML |

### Descripción
Laboratorio de *detection engineering* con ciclo completo: telemetría → SIEM → reglas
propias → SOAR → casos → medición de cobertura. 72 reglas personalizadas, cobertura medida
(87.5% declarada), mapeo a MITRE ATT&CK v16, ocho fases implementadas.

### Componentes verificados y reutilizables

| Archivo | Contenido | Uso en SENTINEL LAB |
|---|---|---|
| `detection/suricata-rules/custom.rules` | Firmas propias de SYN scan y DNS tunneling | Modelo para nuestras reglas locales |
| `detection/wazuh-rules/9985…9991-*.xml` | Reglas por técnica con IDs en espacio propio (100xxx) | **Convención de numeración de reglas** |
| `detection/pipeline/suricata-collector.sh` + `.service` | Colector por SSH con `systemd Restart=always` | **Mejor que R1**: reemplaza el `tail -F`/`nc` |
| `detection/coverage-engine/` | Motor que ejecuta ataques y califica la cobertura contra el índice | Modelo del Módulo 11 (auditoría) |
| `detection/sysmon/sysmonconfig.xml` | Configuración Sysmon modular | Necesario si se agrega Windows al laboratorio |
| `detection/secwatch/` | Detección de agente silenciado (heartbeat + liveness) | Idea avanzada para el Escenario 6 |
| `detection/siem-health/` | Automonitoreo del SIEM (analysisd caído) | Se adopta: "monitorear al monitor" |

### Aportes conceptuales de alto valor
1. **Separación de responsabilidades:** Suricata lee el cable, un analizador razona sobre comportamiento, Wazuh correlaciona. No se fuerza todo al IDS.
2. **Filtrado en el borde:** solo se envían al SIEM eventos accionables (`event_type=alert`), manteniendo el almacenamiento acotado. Crítico para nuestro hardware.
3. **Controles de seguridad en la respuesta automatizada:** allowlist de infraestructura, TTL de bloqueo y *circuit breaker* antes de bloquear una IP. **Se adopta obligatoriamente** para el Escenario 8.
4. **Reporte honesto de contención no aplicada:** un ticket que declara un bloqueo inexistente es peor que uno que lo niega.
5. **Cobertura medida, no declarada:** se ejecuta el ataque y se califica lo que el SIEM produjo.

### Riesgos y limitaciones
- Requiere Windows 10 + Sysmon + PowerShell logging: consume RAM que no tenemos en simultáneo.
- `pfSense 2.7.2` y `Suricata 7.0.8` son versiones de referencia; verificar disponibilidad actual.
- Usa n8n como SOAR, no Shuffle: la lógica es trasladable, el código no.
- Declara 87.5% de cobertura sobre una sola cadena de ataque; no es una métrica comparable entre laboratorios.
- Depende de API REST de pfSense (paquete adicional), que agrega superficie de ataque.

### Veredicto
**Mejor referencia de ingeniería de detección y respuesta.** Es el modelo del Módulo 10
(SOAR con salvaguardas) y del Módulo 11 (medición de cobertura).

---

## 7. R6 — soc-lab-free

| Campo | Valor |
|---|---|
| URL | https://github.com/sandeepmothukuri/soc-lab-free |
| Autor | sandeepmothukuri |
| Licencia | MIT |
| Creado / último push | — / 2026-09-12 |
| Estrellas | 7 |
| Tamaño | ~0.6 MB, 36 archivos |
| Lenguaje | Shell, Python |

### Descripción
SOC de costo cero sustituyendo herramientas comerciales: OpenVAS por Nessus, Wazuh por
Splunk, pfSense (+Squid, pfBlockerNG) por Netskope, Proxmox Mail Gateway por Mimecast,
Lynis/Prowler por Guardstack.

### Componentes reutilizables

| Archivo | Uso |
|---|---|
| `03-pfsense-network/rules/firewall-rules.md` | Reglas concretas de OPT1 con puertos 1514/1515, 514, 9392 — **directamente aplicables** a nuestra VLAN SOC |
| `06-integrations/scripts/openvas-to-wazuh.py` | Puente OpenVAS → Wazuh: modelo para integrar escaneo de vulnerabilidades al SIEM |
| `06-integrations/scripts/alert-correlator.py` | Correlación simple por IP y ventana temporal |
| `01-openvas/configs/scan-config-*.xml` | Perfiles de escaneo (rápido/completo) |
| `docs/tool-comparison.md` | Comparativa herramienta comercial vs libre con costo |
| `06-integrations/playbooks/incident-response.md` | Playbook de respuesta |
| `.github/workflows/lab-validation.yml` | CI que valida el propio laboratorio |

### Riesgos y limitaciones
- Reglas de OPT1 con `Pass any` al final: anula el efecto del bloqueo previo si el orden se altera. **No se copia ese patrón.**
- Expone Metasploitable con *port forward* desde LAN (8080, 2222, 3389): nosotros no exponemos objetivos.
- Instala con `curl | bash` en varios scripts: **prohibido en nuestro proyecto** sin inspección.
- pfBlockerNG con listas externas: dependencia de terceros no verificada.
- Sin evidencias de ejecución (solo configuración).

### Veredicto
**Referencia de integración de escaneo de vulnerabilidades con SIEM** y de comparativa de
costos. Sus reglas se leen, se corrigen y se reescriben.

---

## 8. R7 — enterprise-network-segmentation

| Campo | Valor |
|---|---|
| URL | https://github.com/calvinanglo/enterprise-network-segmentation |
| Autor | calvinanglo |
| Licencia | MIT |
| Creado / último push | — / 2026-04-14 |
| Estrellas | 1 |
| Tamaño | ~0.3 MB, 13 archivos |

### Descripción
Primer proyecto de una serie de 5: segmentación con Cisco IOSv (GNS3/EVE-NG) + pfSense CE
2.7.x. Cuatro VLAN (STAFF, SERVERS, GUEST, MGMT), OSPF, ACL de invitados en tres capas,
SNMPv3, syslog a Wazuh.

### Componentes reutilizables

| Elemento | Uso |
|---|---|
| Defensa de invitados en **tres capas** (VLAN + ACL L3 + regla perimetral) | **Se adopta** para GUEST: si una capa falla, las otras dos contienen |
| *Alias* `RFC1918` en lugar de listar subredes | Simplifica el mantenimiento de reglas |
| `docs/itil-change-log.md` con impacto, riesgo y rollback por cambio | Modelo para nuestro control de cambios |
| `verification/test-results.md` con salida esperada | Formato de evidencias |
| Justificación de VLAN nativa 99 en trunks | Se adopta (evita tráfico sin etiqueta en VLAN de datos) |

### Riesgos y limitaciones
- Solo 4 VLAN y sin SOC: no cubre el alcance de SENTINEL LAB.
- `.pkt`/IOSv no incluidos: requiere imágenes Cisco bajo licencia que no podemos distribuir.
- Documentación breve; sin capturas en el repositorio (`docs/screenshots/.gitkeep`).
- Un solo autor, un solo commit: sin revisión por pares.

### Veredicto
**Referencia de disciplina documental y de defensa en profundidad.** Aporta poco código,
pero su enfoque de registro de cambios es el que debemos imitar.

---

## 9. Repositorios oficiales de las herramientas (no clonados)

Se registran para trazabilidad de versión y licencia. No se clonan porque se instalan
mediante paquete, imagen oficial o contenedor.

| Proyecto | URL | Licencia | Actividad (push) | Uso |
|---|---|---|---|---|
| Wazuh | https://github.com/wazuh/wazuh | GPLv2 (API: NOASSERTION) | 2026-12-02 | SIEM/XDR |
| Suricata | https://github.com/OISF/suricata | GPL-2.0 | 2026-12-02 | IDS/IPS |
| Shuffle | https://github.com/Shuffle/Shuffle | AGPL-3.0 | 2026-11-30 | SOAR |
| OWASP Juice Shop | https://github.com/juice-shop/juice-shop | MIT | 2026-11-30 | Objetivo web |
| Metasploitable 3 | https://github.com/rapid7/metasploitable3 | Sin licencia declarada (NOASSERTION) | 2025-02-13 | Objetivo de red |
| Greenbone OpenVAS Scanner | https://github.com/greenbone/openvas-scanner | GPL-2.0 | 2026-12-01 | Escaneo de vulnerabilidades |

**Nota sobre Wazuh:** la API devuelve `NOASSERTION` porque el proyecto usa GPLv2 con
múltiples titulares; el archivo `LICENSE` del repositorio oficial es GPLv2. Verificar en
el archivo antes de redistribuir.

**Nota sobre Metasploitable 3:** sin licencia declarada y con última actividad en 2025-02.
Se usa como objetivo desechable, nunca se redistribuye.

---

## 10. Matriz de reutilización consolidada

| Componente de SENTINEL LAB | Origen principal | Tipo de reutilización |
|---|---|---|
| Diseño de bridges VLAN en Proxmox | R1 | Patrón, reescrito |
| Tabla de VLAN y puertos de switch | R1 + R2 | Patrón y criterio |
| Reglas pfSense por zona | R1, R4, R6, R7 | Reescritas y verificadas |
| Defensa de GUEST en 3 capas | R7 | Concepto adoptado |
| Aislamiento DMZ sin pivoteo | R4 | Concepto adoptado |
| Reverse proxy de vulnerables | R4 | Concepto adoptado |
| Colector Suricata → Wazuh | R5 | Patrón (systemd, filtro en borde) |
| Numeración de reglas Wazuh 100xxx | R5 | Convención adoptada |
| Salvaguardas del SOAR (allowlist, TTL, circuit breaker) | R5 | **Requisito de diseño** |
| Formato de ficha de hallazgo VAPT | R3 | Metodología, redacción propia |
| OpenVAS → Wazuh | R6 | Patrón de integración |
| Registro de cambios ITIL | R7 | Formato adoptado |
| Flujo de triaje SOC | R1 | Modelo del Escenario 7 |
| Matriz de verificación | R2 | Formato de criterios de aceptación |

---

## 11. Lo que ningún repositorio resuelve (y debemos construir)

1. **Integración de los tres entornos** (local + cloud + SOC) con VPN site-to-site.
2. **Aislamiento bidireccional de ATTACK-LAB y TARGET-LAB** sin exponer Internet.
3. **Correlación entre el escaneo de vulnerabilidades y el SIEM** con deduplicación de hallazgos.
4. **Ejecución por fases en hardware limitado** (22 GB RAM): ningún repo documenta perfiles de ejecución parcial.
5. **Presupuesto con fuente y fecha** en MXN.
6. **Evidencias propias**: todo lo anterior es diseño ajeno; SENTINEL LAB debe producir su propia evidencia.

---

## 12. Fuentes consultadas

- API de GitHub (`/repos/{owner}/{repo}`) consultada el 02/12/2026 para licencia, estrellas, forks, `pushed_at` y `archived`.
- Clonado e inspección local de R1–R7 (`git log -1`, `find`, lectura de archivos).
- Repositorios oficiales listados en §9, consultados por API el 02/12/2026.
