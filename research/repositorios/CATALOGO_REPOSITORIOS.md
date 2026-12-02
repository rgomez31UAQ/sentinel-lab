# Catálogo de repositorios

Registro formal de los repositorios investigados. El análisis profundo está en
[`ANALISIS_REPOSITORIOS.md`](ANALISIS_REPOSITORIOS.md); las referencias de interfaz web y sus
licencias, en [`ANALISIS_REFERENCIAS_WEB.md`](ANALISIS_REFERENCIAS_WEB.md).

**Fecha de verificación:** 02/12/2026 · **Método:** API de GitHub + clonado local.

---

## A. Repositorios obligatorios del proyecto

### A1. homelab-cybersecurity

| Campo | Detalle |
|---|---|
| Nombre | homelab-cybersecurity |
| URL | https://github.com/Fayez-Alba/homelab-cybersecurity |
| Autor | Fayez-Alba |
| Descripción | Laboratorio doméstico de ciberseguridad con segmentación VLAN, pfSense, Suricata, Wazuh y Shuffle sobre Proxmox VE |
| Tecnologías | Proxmox VE 9.1.1, pfSense 2.8.1, Suricata 7.0.11, Wazuh 4.14.2, Shuffle, Kali 2025.4, Ubuntu Server, Windows 11, TP-Link TL-SG108E, Omada EAP723 |
| Arquitectura | 4 VLAN (MGMT, LAB, GUEST, IoT), pfSense como router/firewall, Suricata en LAN, Wazuh con decoders de Suricata, Shuffle por webhook |
| Licencia | MIT |
| Última actividad | 2026-11-27 |
| Archivos relevantes | `configs/proxmox/interfaces.example`, `configs/pfsense/firewall-rules-summary.md`, `configs/wazuh/ossec.conf.example`, `configs/switch/vlan-assignments.md`, `scripts/suricata-fwd.sh`, `docs/soc-triage-exercise.md`, `docs/attack-simulations.md` |
| Utilidad para SENTINEL LAB | **Alta.** Es el modelo más cercano del Entorno 3 |
| Riesgos / limitaciones | Scripts no parametrizados; forwarder UDP sin reconexión; recomienda SELinux permissive; un solo host |
| Componentes reutilizables | Patrón bridges/VLAN, estructura de reglas, plantilla de agente Wazuh, flujo de triaje, ejercicios ATT&CK |

### A2. enterprise-network-cisco-packet-tracer

| Campo | Detalle |
|---|---|
| Nombre | enterprise-network-cisco-packet-tracer |
| URL | https://github.com/VishalGit2026/enterprise-network-cisco-packet-tracer |
| Autor | Vishal B (BIGLEARN Training Institute) |
| Descripción | Red empresarial multisitio en Packet Tracer con VLAN, OSPF, DHCP, ACL, SSH, EtherChannel, Port Security, DAI, Wi-Fi, IoT y NAT/PAT |
| Tecnologías | Cisco Packet Tracer, IOS (simulado), OSPF, 802.1Q, LACP, DHCP Snooping, DAI, NAT/PAT |
| Arquitectura | HQ (SW-CORE L3 + R-HQ) — sucursal (R-BR router-on-a-stick + SW-BR1/2 con EtherChannel) — ISP simulado con NAT/PAT — Internet simulada (`8.8.8.8` loopback) |
| Licencia | MIT |
| Última actividad | 2026-09-30 |
| Archivos relevantes | `Configurations/SW-CORE.txt`, `Configurations/R-BR.txt`, `Configurations/R-HQ.txt`, `Configurations/R-ISP.txt`, `Configurations/R-INTERNET.txt`, `Configurations/Verification-Commands.txt`, `Packet-Tracer/realistic enterprise network.pkt` |
| Utilidad para SENTINEL LAB | **Media-alta.** Diseño L2/L3 y disciplina de verificación |
| Riesgos / limitaciones | Solo simulación; sin seguridad defensiva; DHCP Snooping deshabilitado por limitación de Packet Tracer; imágenes IOS no distribuidas |
| Componentes reutilizables | Política de exclusión DHCP, ACL de invitados, matriz de verificación, enfoque "verificar por comportamiento" |

### A3. Vulnerability-Assessment-and-Penetration-Testing

| Campo | Detalle |
|---|---|
| Nombre | Vulnerability-Assessment-and-Penetration-Testing |
| URL | https://github.com/keerthick-vel/Vulnerability-Assessment-and-Penetration-Testing |
| Autor | keerthick-vel |
| Descripción | Laboratorio VAPT sobre OWASP Juice Shop y Metasploitable 2 con evidencias y clasificación de riesgos |
| Tecnologías | Kali Linux, Nmap 7.99, Burp Suite, WhatWeb, Juice Shop, Metasploitable 2, Netcat, curl |
| Arquitectura | Dos frentes (web y red) con flujo de 8 pasos: planeación → recon → mapeo → evaluación → validación → impacto → remediación → reporte |
| Licencia | **Ninguna declarada** (todos los derechos reservados por defecto) |
| Última actividad | 2026-08-20 |
| Archivos relevantes | `README.md`, `04-Vulnerability-Assessment/*/notes.txt`, `05-Network-Vulnerability-Assessment/02-Findings/risk-rating.txt`, `05-Network-Vulnerability-Assessment/03-Network-VAPT-Report.txt` |
| Utilidad para SENTINEL LAB | **Media.** Metodología de auditoría y formato de hallazgos |
| Riesgos / limitaciones | Sin licencia → no reutilizable; un solo commit; sin scripts; sin SOC; IP de laboratorio publicada |
| Componentes reutilizables | **Solo metodología** (no objeto de copyright): flujo de 8 pasos y estructura de ficha de hallazgo, redactados de nuevo |

---

## B. Repositorios adicionales seleccionados

### B1. Lab4PurpleSec

| Campo | Detalle |
|---|---|
| Nombre | Lab4PurpleSec |
| URL | https://github.com/0xMR007/Lab4PurpleSec |
| Autor | 0xMR007 |
| Descripción | Homelab Purple Team con WAN/DMZ/LAN, DMZ de aplicaciones vulnerables y Active Directory vulnerable (GOAD-MINILAB) |
| Tecnologías | pfSense, Nginx, Docker, Juice Shop, WebGoat, bWAPP, NodeGoat, VAmPI, Metasploitable 2/3, GOAD, Ansible, Suricata, Wazuh |
| Arquitectura | 3 zonas con pfSense; DMZ→LAN solo 1514/1515; reverse proxy con virtual hosts por aplicación; roles Ansible por servicio |
| Licencia | MIT |
| Última actividad | 2026-10-26 |
| Archivos relevantes | `ARCHITECTURE.md`, `automation/ansible/roles/*`, `automation/ansible/inventory-*.yml`, `docs/SETUP/pfsense_setup.md` |
| Utilidad para SENTINEL LAB | **Alta.** Patrón DMZ + reverse proxy + automatización |
| Riesgos / limitaciones | 150 MB; requiere muchos recursos; GOAD necesita Windows evaluable; WAN en bridge a `192.168.1.0/24` (conflicto potencial); expone objetivos |
| Componentes reutilizables | Tabla de reglas por zona, reverse proxy multiobjetivo, estructura Ansible, bloqueo de pivoteo |

### B2. homelab-mdr

| Campo | Detalle |
|---|---|
| Nombre | homelab-mdr |
| URL | https://github.com/AJahmadcyber/homelab-mdr |
| Autor | Ahmad Abuzarqa |
| Descripción | Laboratorio de detection engineering con 8 fases, 72 reglas propias, mapeo ATT&CK v16 y cobertura medida |
| Tecnologías | Wazuh, Suricata, pfSense, n8n, TheHive 5, Cortex, Sysmon, Sliver, Ligolo-ng, Docker Compose |
| Arquitectura | pfSense in-path como gateway; SIEM en una VM con todo contenedorizado; endpoint Windows; colector Suricata por SSH + systemd |
| Licencia | MIT |
| Última actividad | 2026-09-10 |
| Archivos relevantes | `detection/suricata-rules/custom.rules`, `detection/wazuh-rules/99xx-*.xml`, `detection/pipeline/suricata-collector.sh`, `detection/pipeline/suricata-collector.service`, `detection/coverage-engine/*`, `detection/siem-health/*`, `detection/sysmon/sysmonconfig.xml` |
| Utilidad para SENTINEL LAB | **Alta.** Modelo de detección, SOAR con salvaguardas y medición |
| Riesgos / limitaciones | Requiere Windows; n8n en lugar de Shuffle; API REST de pfSense amplía superficie; cobertura declarada no comparable |
| Componentes reutilizables | Colector con systemd, filtro en el borde, numeración de reglas, allowlist/TTL/circuit breaker, automonitoreo del SIEM |

### B3. soc-lab-free

| Campo | Detalle |
|---|---|
| Nombre | soc-lab-free |
| URL | https://github.com/sandeepmothukuri/soc-lab-free |
| Autor | sandeepmothukuri |
| Descripción | SOC de costo cero sustituyendo herramientas comerciales por OpenVAS, Wazuh, pfSense+Squid+pfBlockerNG, PMG y Lynis/Prowler |
| Tecnologías | OpenVAS/Greenbone, Wazuh, pfSense, Squid, pfBlockerNG, Prowler, Lynis |
| Arquitectura | LAN de gestión + OPT1 de objetivos con proxy forzado y reglas de reenvío a Wazuh |
| Licencia | MIT |
| Última actividad | 2026-09-12 |
| Archivos relevantes | `03-pfsense-network/rules/firewall-rules.md`, `06-integrations/scripts/openvas-to-wazuh.py`, `06-integrations/scripts/alert-correlator.py`, `01-openvas/configs/scan-config-*.xml`, `docs/tool-comparison.md` |
| Utilidad para SENTINEL LAB | **Media.** Integración escaneo→SIEM y comparativa de costos |
| Riesgos / limitaciones | Reglas con `Pass any` final que anula bloqueos; `curl \| bash`; expone objetivos; sin evidencias |
| Componentes reutilizables | Puertos de telemetría (1514/1515/514/9392), patrón OpenVAS→Wazuh, playbooks |

### B4. enterprise-network-segmentation

| Campo | Detalle |
|---|---|
| Nombre | enterprise-network-segmentation |
| URL | https://github.com/calvinanglo/enterprise-network-segmentation |
| Autor | calvinanglo |
| Descripción | Segmentación con Cisco IOSv + pfSense CE 2.7.x: 4 VLAN, OSPF, ACL de invitados en 3 capas, SNMPv3, syslog a Wazuh |
| Tecnologías | Cisco IOSv, GNS3/EVE-NG, pfSense CE, OSPF, SNMPv3 |
| Arquitectura | pfSense → R1-CORE → SW-DIST (L3/OSPF/STP root) → 2 switches de acceso |
| Licencia | MIT |
| Última actividad | 2026-04-14 |
| Archivos relevantes | `configs/R1-CORE.txt`, `configs/SW-DIST.txt`, `pfsense/firewall-rules.md`, `docs/itil-change-log.md`, `verification/test-results.md` |
| Utilidad para SENTINEL LAB | **Media.** Disciplina de cambios y defensa en profundidad |
| Riesgos / limitaciones | Solo 4 VLAN; sin SOC; imágenes Cisco no incluidas; sin capturas |
| Componentes reutilizables | Alias RFC1918, GUEST en 3 capas, VLAN nativa 99, registro ITIL, formato de verificación |

---

## C. Repositorios oficiales de herramientas (registro)

| Nombre | URL | Licencia | Última actividad | Rol en SENTINEL LAB |
|---|---|---|---|---|
| Wazuh | https://github.com/wazuh/wazuh | GPLv2 (API: NOASSERTION) | 2026-12-02 | SIEM/XDR — indispensable |
| Suricata | https://github.com/OISF/suricata | GPL-2.0 | 2026-12-02 | IDS — indispensable |
| Shuffle | https://github.com/Shuffle/Shuffle | AGPL-3.0 | 2026-11-30 | SOAR — indispensable |
| OWASP Juice Shop | https://github.com/juice-shop/juice-shop | MIT | 2026-11-30 | Objetivo web — indispensable |
| Metasploitable 3 | https://github.com/rapid7/metasploitable3 | Sin licencia declarada | 2025-02-13 | Objetivo de red — opcional |
| Greenbone OpenVAS Scanner | https://github.com/greenbone/openvas-scanner | GPL-2.0 | 2026-12-01 | Escaneo de vulnerabilidades — recomendado |

---

## D. Criterios de selección aplicados

Se priorizaron proyectos que cumplieran la mayoría de:

1. Código o configuraciones disponibles.
2. Documentación clara.
3. Diagramas de arquitectura.
4. Archivos de configuración reales.
5. Scripts reproducibles.
6. Evidencias de pruebas.
7. Licencia identificable.
8. Actividad y mantenimiento razonables.

**Resultado:** 6 de 7 repositorios de laboratorio tienen licencia MIT; 1 no declara licencia
(A3) y queda restringido a uso metodológico. Ninguno está archivado. Dos tienen actividad en
los últimos 3 meses (A1, B1) y dos en los últimos 6 (B2, B3).

---

## E. Descargas y procedencia

Los repositorios se clonaron en `research/repositorios/<nombre>/` con `--depth 1`.
Se conserva su `.git` para trazabilidad del origen y se respeta su licencia.

```bash
# Reproducir las descargas (ejecutado el 02/12/2026)
cd research/repositorios
git clone --depth 1 https://github.com/Fayez-Alba/homelab-cybersecurity.git
git clone --depth 1 https://github.com/VishalGit2026/enterprise-network-cisco-packet-tracer.git
git clone --depth 1 https://github.com/keerthick-vel/Vulnerability-Assessment-and-Penetration-Testing.git
git clone --depth 1 https://github.com/0xMR007/Lab4PurpleSec.git
git clone --depth 1 https://github.com/AJahmadcyber/homelab-mdr.git
git clone --depth 1 https://github.com/sandeepmothukuri/soc-lab-free.git
git clone --depth 1 https://github.com/calvinanglo/enterprise-network-segmentation.git
```

**Nota:** `Lab4PurpleSec` ocupa ~150 MB en disco. Si el repositorio de SENTINEL LAB se
publica, esta carpeta debe excluirse (`.gitignore`) para no inflar el histórico.

---

## F. Referencias de interfaz web

Las páginas que inspiraron la capa de explicación de `web/` se analizan en detalle en
[`ANALISIS_REFERENCIAS_WEB.md`](ANALISIS_REFERENCIAS_WEB.md): qué archivos publican, qué
licencia tienen y qué se puede reutilizar. Resumen: las dos apps de Dilum Sanjaya **no tienen
repositorio público** y sus bundles no declaran licencia, por lo que no se incorporan.

### F1. cheatsheet_cisco_packet_tracert

| Campo | Detalle |
|---|---|
| Nombre | cheatsheet_cisco_packet_tracert (Cisco Command Studio) |
| URL | https://github.com/h4ck3nd/cheatsheet_cisco_packet_tracert |
| Autor | h4ck3nd (D1se0) |
| Descripción | Cheatsheet interactivo de comandos Cisco + constructor visual de topologías que genera scripts para Packet Tracer |
| Tecnologías | HTML5, CSS3, JavaScript ES6+, LeaderLine 1.0.7, Font Awesome 6 |
| Arquitectura | Un único `index.html` con todo el HTML, CSS y JS; estado en memoria; sin build ni backend |
| Licencia | **MIT declarada en el README, sin archivo `LICENSE`** (404) |
| Última actividad | 2026-04-22 (commit `c5a0271`, clonado con `--depth 1`) |
| Archivos relevantes | `index.html` (129 072 B), `README.md`, `favicon.ico` |
| Utilidad para SENTINEL LAB | **Baja-media.** Referencia de interacción para Packet Tracer (visor + generador) |
| Riesgos / limitaciones | Depende de dos CDN; sin licencia física; comandos genéricos, no adaptados a nuestras 9 VLAN |
| Componentes reutilizables | Idea de visor de comandos y de generación de configuración; **no se copió código** |

```bash
# Descarga reproducible (02/12/2026)
cd research/repositorios
git clone --depth 1 https://github.com/h4ck3nd/cheatsheet_cisco_packet_tracert.git
```

### F2. Apps de Dilum Sanjaya

`designed-to-scale` y `protocol-explorer-alpha` se inspeccionaron en su versión publicada
(Vite: un HTML, un CSS, un JS minificado y fuentes woff2). No existe repositorio público:
se revisaron los 116 repositorios del usuario `dilums` y ninguno corresponde a esas apps. Sin
licencia declarada, **no son reutilizables** y no se descargan al proyecto.
