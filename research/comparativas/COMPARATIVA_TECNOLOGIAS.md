# Comparativa de tecnologías

**Fecha de consulta:** 02/12/2026
Cada recomendación indica si es **indispensable**, **recomendada**, **opcional** o
**excesiva** para el hardware y el alcance de SENTINEL LAB.

---

## A. Diseño y simulación de redes

| Herramienta | Licencia | Requisitos | Compatibilidad Kali | Valor para el proyecto |
|---|---|---|---|---|
| Cisco Packet Tracer | Propietaria, gratuita con restricción de uso (NetAcad) | ~1 GB RAM, Windows/Linux/macOS | Existe `.deb`; no es soportado oficialmente en Kali | **Entorno de entrega (ADR-013)**. Demuestra las 9 VLAN, ACL, NAT, publicación y site-to-site sin consumir RAM de VMs; no ejecuta SO reales ni IDS/SIEM |
| GNS3 | GPLv3 | 4–8 GB RAM + imágenes IOS | Cliente nativo en Debian/Kali | **Opcional**. Aporta realismo (IOS real) pero exige imágenes con licencia y mucha RAM |
| EVE-NG Freemium | Propietaria; Base 150 EUR | Appliance (ISO/OVA), VT-x/AMD-V | **No instalable** en Kali; es un appliance | **No recomendada**. Community Edition quedó EOL en junio 2026; Freemium limita a 7 nodos |
| draw.io / diagrams.net | Apache 2.0 | Navegador o escritorio | Sí (web/app) | **Recomendada** para diagramas de entrega |
| Wireshark / tshark | GPLv2 | — | **Ya instalado** en este equipo | **Indispensable** para evidencias de tráfico |

**Decisión:** Packet Tracer es el **entorno de entrega** de la topología completa (9 VLAN,
perímetro, NAT y enlace híbrido); Mermaid/draw.io para la arquitectura y Wireshark para
evidencia del laboratorio real. No se adopta EVE-NG. Packet Tracer no sustituye al
laboratorio real: lo acompaña y se declara su fidelidad (ADR-013).

---

## B. Virtualización e infraestructura

| Plataforma | Licencia | Costo | Rendimiento | Veredicto |
|---|---|---|---|---|
| **Proxmox VE** | AGPLv3 | Gratis (suscripción opcional €120–1,100/año por socket) | Nativo (KVM) | **Recomendada como objetivo final** |
| KVM/QEMU + libvirt | GPL/LGPL | Gratis | Nativo | **Recomendada como paso intermedio** en el equipo actual |
| VirtualBox | GPLv2 (+ Extension Pack PUEL) | Gratis | Intermedio | **Opcional**; útil para imágenes OVA |
| VMware Workstation Pro | Propietaria | Gratis desde 2025 (cuenta Broadcom) | Bueno | **Opcional** |
| Docker + Compose | Apache 2.0 | Gratis | Muy bueno para servicios | **Indispensable** para Juice Shop, Shuffle y Wazuh |

### Análisis para nuestro hardware

Hardware medido (ver `inventory/INVENTARIO_HARDWARE.md`): AMD Ryzen 5 5600H (6C/12T),
22 GB RAM, 681 GB libres, `/dev/kvm` presente, **pero QEMU/libvirt no instalados** y
**sin enlace Ethernet activo**.

| Escenario | Viabilidad | Comentario |
|---|---|---|
| Proxmox VE bare metal en el equipo actual | **No recomendada ahora** | Borraría Kali y el arranque actual; requiere autorización y respaldo completo |
| Proxmox VE en disco/equipo dedicado | **Recomendada (fase 2)** | Aísla el laboratorio del equipo de trabajo y permite snapshots |
| KVM/libvirt sobre Kali | **Recomendada (fase 1)** | Usa `/dev/kvm`; instalar `qemu-kvm`, `libvirt-daemon-system`, `virtinst`, `virt-manager` |
| Todo con Docker | Insuficiente | No permite pfSense ni Kali con interfaz gráfica ni segmentación L2 real |

**Decisión:** Fase 1 con KVM/libvirt sobre Kali para validar la arquitectura; Fase 2 migrar
a Proxmox VE en hardware dedicado (o segundo disco) **con autorización explícita**.

---

## C. Firewall y redes

| Tecnología | Licencia | Rol | Veredicto |
|---|---|---|---|
| pfSense CE | Apache 2.0 | Router/firewall con VLAN, DHCP, DNS, NAT, paquetes Suricata | **Indispensable** |
| OPNsense | BSD-2 | Alternativa con mejor interfaz y WireGuard nativo | **Alternativa válida**; se elige pfSense por ecosistema de documentación y Suricata integrado |
| WireGuard | GPLv2 | VPN site-to-site local–nube | **Indispensable** (mejor rendimiento y simplicidad que OpenVPN) |
| OpenVPN | GPLv2 | Alternativa VPN | Opcional (ya instalado el cliente) |
| 802.1Q (VLAN) | Estándar IEEE | Segmentación L2 | **Indispensable** |
| DHCP (Kea/dnsmasq/pfSense) | Libre | Direccionamiento dinámico | **Indispensable** |
| DNS (Unbound en pfSense) | BSD | Resolución interna `sentinel.lab` | **Indispensable** |
| NAT/PAT | — | Salida controlada a Internet | **Indispensable** |
| ACL / reglas de firewall | — | Mínimo privilegio | **Indispensable** |
| Routing inter-VLAN | — | Gateways por VLAN | **Indispensable** |

**Nota crítica de hardware:** las VLAN 802.1Q requieren un enlace **Ethernet** hacia un
switch administrable. Con solo Wi-Fi no se puede hacer trunking. El equipo tiene `eth0`
sin carrier: se necesita cable y switch (ver presupuesto).

---

## D. Sistemas operativos y servidores

| Sistema | Rol | RAM sugerida | Veredicto |
|---|---|---|---|
| Kali Linux 2026.3 | Estación ofensiva | 4 GB | **Indispensable** |
| Ubuntu Server 24.04 LTS | Servicios, Wazuh, Shuffle, agentes | 4–8 GB | **Indispensable** |
| Debian 12/13 | Base de Proxmox y servicios ligeros | 1–2 GB | Recomendada |
| Windows Server (evaluación 180 días) | Active Directory opcional | 4 GB | **Excesiva** para el hardware; se documenta como extensión |
| Metasploitable 2 | Objetivo vulnerable de red | 512 MB–1 GB | **Recomendada** (ligera) |
| OWASP Juice Shop | Objetivo web (contenedor Node) | 512 MB | **Indispensable** |

---

## E. Ciberseguridad ofensiva

| Herramienta | En este Kali | Veredicto |
|---|---|---|
| Nmap | **Instalado** | Indispensable |
| Metasploit Framework | No instalado | Recomendada (Escenario 4) |
| Burp Suite Community | No instalado | Recomendada (Escenario 2) |
| OWASP ZAP | No instalado | Alternativa libre a Burp |
| Nikto | No instalado | Recomendada (Escenario 2) |
| WhatWeb | No instalado | Recomendada (reconocimiento) |
| Greenbone/OpenVAS | No instalado | **Opcional**: pesado (4 GB RAM + feeds) |
| SearchSploit | No instalado | Recomendada (ligera) |
| Hydra | No instalado | Recomendada (Escenario 3) |
| SQLMap | No instalado | Opcional |
| Gobuster/ffuf | No instalado | Opcional |

**Nota:** este Kali es una instalación mínima (3,667 paquetes). La instalación de
herramientas se hará por fases con autorización, no en bloque.

---

## F. Ciberseguridad defensiva y SOC

| Componente | RAM real necesaria | Veredicto | Justificación |
|---|---|---|---|
| **Wazuh** (manager + indexer + dashboard) | 6–8 GB | **Indispensable** | Núcleo del SOC; el indexer es el componente más pesado |
| **Suricata** | 1–2 GB (como paquete de pfSense) | **Indispensable** | Detección de red |
| Zeek | 1–2 GB | **Excesiva** | Duplica funciones de Suricata; alto consumo |
| OpenSearch | Incluido en Wazuh | Indispensable | Backend de índices |
| **Shuffle** (Docker) | 2–3 GB | **Indispensable** | Automatización de respuesta |
| TheHive | 2–4 GB | **Opcional** | Gestión de casos; se puede simular con tickets en Markdown |
| Cortex | 1–2 GB | **Opcional** | Enriquecimiento; depende de TheHive |
| MISP | 2–4 GB | **Excesiva** para esta fase | Threat intel; se documenta como extensión |
| Grafana | 0.5 GB | Opcional | Wazuh Dashboard ya cubre visualización |

### Presupuesto de RAM del stack defensivo

| Componente | Mínimo | Recomendado |
|---|---|---|
| Wazuh (all-in-one) | 6 GB | 8 GB |
| pfSense + Suricata | 2 GB | 3 GB |
| Shuffle | 2 GB | 3 GB |
| **Subtotal SOC** | **10 GB** | **14 GB** |

Con 22 GB totales, el SOC consume entre 45% y 64% de la RAM: por eso se requieren
**perfiles de ejecución por fases** (ver `inventory/INVENTARIO_HARDWARE.md`).

---

## G. Documentación y automatización

| Herramienta | Estado | Veredicto |
|---|---|---|
| Git | **Instalado** | Indispensable |
| GitHub CLI (`gh`) | **Instalado** | Recomendada |
| Bash | Instalado | Indispensable |
| Python 3 | **Instalado** | Indispensable |
| Ansible | No instalado | Recomendada (Módulo 11) |
| Terraform | No instalado | **No** (BUSL 1.1, no open source) |
| OpenTofu | No instalado | Alternativa libre si se requiere IaC |
| Markdown | — | Indispensable |
| Mermaid | — | **Recomendada** (diagramas versionables en texto) |
| PlantUML | No instalado | Alternativa; requiere Java |

---

## H. Matriz de decisión final

### Indispensables (núcleo del proyecto)
Proxmox VE o KVM, pfSense CE, VLAN 802.1Q, WireGuard, Wazuh, Suricata, Shuffle,
Kali, Ubuntu Server, Juice Shop, Metasploitable 2, Nmap, Wireshark, Git.

### Recomendadas (si el hardware y el tiempo lo permiten)
Packet Tracer, Ansible, Burp Suite Community, WhatWeb, Nikto, Hydra, SearchSploit,
TheHive, Grafana, OpenVAS.

### Excesivas para esta fase
Zeek, MISP, Cortex, Windows Server + AD, EVE-NG, Terraform.

---

## I. Compatibilidad con Kali Linux — resumen

| Categoría | Compatible nativo | Requiere ajuste | No compatible |
|---|---|---|---|
| Ofensiva | Nmap, Metasploit, Hydra, Nikto, WhatWeb, SQLMap, Gobuster | Burp (Java, `.sh`) | — |
| Defensiva | Wazuh agent, Suricata (cliente), Docker | Wazuh server (mejor en Ubuntu) | — |
| Virtualización | Docker, QEMU/KVM | VMware Workstation (módulos de kernel) | Proxmox VE (es un SO) |
| Redes | Wireshark, tshark, OpenVPN | Packet Tracer (`.deb` no soportado en Kali; se usa en el equipo del curso) | EVE-NG (appliance) |
| Automatización | Git, gh, Python, Bash | Ansible (instalable) | — |

---

## J. Fuentes

- https://www.proxmox.com/en/products/proxmox-virtual-environment/pricing (02/12/2026)
- https://www.eve-ng.net/index.php/download — EOL de Community (02/12/2026)
- https://www.cisco.com/c/dam/en_us/about/doing_business/legal/seula/cisco-packet-tracer-software.pdf (02/12/2026)
- https://www.vmware.com/docs/desktop-hypervisor-faqs (02/12/2026)
- https://opentofu.org/manifesto (02/12/2026)
- Verificación local de binarios instalados en el equipo (02/12/2026).
