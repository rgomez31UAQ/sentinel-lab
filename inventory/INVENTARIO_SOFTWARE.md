# Inventario de software

**Fecha:** 02/12/2026
**Estado del equipo:** Kali GNU/Linux Rolling 2026.3, 3,667 paquetes instalados.

La columna **Estado** distingue lo verificado en este equipo (`Instalado`) de lo que debe
instalarse por fases (`Pendiente`). Ninguna instalación se ha ejecutado.

---

## 1. Software ya disponible en el equipo

Verificado con `command -v`:

| Herramienta | Versión | Ruta | Uso en el proyecto |
|---|---|---|---|
| Nmap | (ver `nmap -V`) | `/usr/bin/nmap` | Reconocimiento, auditoría |
| Wireshark | (ver `wireshark -v`) | `/usr/bin/wireshark` | Análisis de tráfico |
| tshark | — | `/usr/bin/tshark` | Captura en consola para evidencias |
| Docker Engine | — | `/usr/bin/docker` | Contenedores (Juice Shop, Shuffle) |
| Docker Compose | — | `/usr/bin/docker-compose` | Orquestación de servicios |
| Python 3 | — | `/usr/bin/python3` | Scripts propios, análisis de logs |
| Git | 2.53.0 | `/usr/bin/git` | Control de versiones |
| GitHub CLI | — | `/usr/bin/gh` | Automatización del repositorio |
| curl | — | `/usr/bin/curl` | Pruebas HTTP |
| jq | — | `/usr/bin/jq` | Procesamiento de JSON (EVE, alertas) |
| OpenSSH client | — | `/usr/bin/ssh` | Administración |
| netcat | — | `/usr/bin/nc` | Pruebas de puertos |
| OpenVPN | — | `/usr/sbin/openvpn` | Alternativa de VPN |
| Graphviz (`dot`) | 14.1.2 | `/usr/bin/dot` | Render de diagramas |
| Node.js | 24.22.2 | `/usr/bin/node` | Herramientas auxiliares |

**Kernel/aceleración:** `/dev/kvm` presente. **No** hay QEMU, libvirt ni `virt-install`.

---

## 2. Software pendiente de instalación (por fase)

### Fase 2 — Virtualización

| Paquete | Propósito | ¿Modifica el sistema? |
|---|---|---|
| `qemu-kvm` | Emulación con aceleración KVM | Sí |
| `libvirt-daemon-system`, `libvirt-clients` | Gestión de VMs | Sí (servicio) |
| `virtinst` | Creación de VMs por línea de comandos | Sí |
| `virt-manager` (opcional) | Interfaz gráfica | Sí |
| `bridge-utils`, `dnsmasq` (opcional) | Puentes y DHCP de laboratorio | Sí |

> **Requiere autorización explícita.** Alternativa sin tocar el equipo: instalar Proxmox VE
> en hardware dedicado.

### Fase 4 — Redes

| Herramienta | Propósito |
|---|---|
| pfSense CE (ISO) | Firewall/router (VM) |
| Suricata (paquete de pfSense) | IDS |
| `arp-scan`, `iperf3` | Diagnóstico de red |

### Fase 5 — Servicios y cloud

| Herramienta | Propósito |
|---|---|
| Ubuntu Server 24.04 LTS (ISO) | Servidores |
| Nginx o Caddy | Reverse proxy y TLS |
| WireGuard (`wireguard-tools`) | VPN site-to-site |
| `rsync` | Respaldos |

### Fase 6 — Ofensiva (instalar por demanda, no en bloque)

| Herramienta | Propósito | Prioridad |
|---|---|---|
| `metasploit-framework` | Explotación controlada | Alta |
| `burpsuite` | Análisis de aplicaciones web | Alta |
| `nikto` | Escaneo web | Alta |
| `whatweb` | Huella de tecnologías | Alta |
| `hydra` | Fuerza bruta controlada | Alta |
| `exploitdb` (`searchsploit`) | Búsqueda de exploits conocidos | Media |
| `sqlmap` | Inyección SQL | Media |
| `gobuster`, `ffuf` | Enumeración de rutas | Media |
| `zaproxy` | Alternativa a Burp | Baja |
| Greenbone/OpenVAS | Escaneo de vulnerabilidades | Baja (pesado) |

### Fase 7–8 — SOC

| Componente | Instalación | RAM |
|---|---|---|
| Wazuh (manager + indexer + dashboard) | Asistente oficial o contenedores | 7 GB |
| Agentes Wazuh | Paquete por SO | < 100 MB c/u |
| Shuffle | Docker Compose | 3 GB |
| OpenSearch | Incluido en Wazuh | — |

### Fase 11 — Automatización y documentación

| Herramienta | Propósito |
|---|---|
| Ansible | Configuración reproducible |
| `yamllint`, `ansible-lint` | Calidad de playbooks |
| Mermaid CLI (opcional) | Render de diagramas desde texto |
| Pandoc (opcional) | Conversión del informe a PDF |

---

## 3. Software descartado y por qué

| Software | Motivo |
|---|---|
| Terraform | Licencia BUSL 1.1, no open source |
| EVE-NG | Community EOL (junio 2026); Freemium limitado a 7 nodos |
| Zeek | Duplica Suricata con mayor consumo de RAM |
| TheHive + Cortex | 2–4 GB adicionales; los casos se gestionan en Markdown |
| MISP | Sin caso de uso inmediato; extensión futura |
| Windows Server / AD | Requiere RAM y licencia; fuera de alcance |
| VMware Workstation | No aporta sobre KVM/Proxmox |

---

## 4. Matriz de decisión por criticidad

| Nivel | Software |
|---|---|
| **Indispensable** | pfSense, Wazuh, Suricata, Shuffle, Kali, Ubuntu Server, Docker, Nmap, Wireshark, Git |
| **Recomendado** | Burp Community, Nikto, WhatWeb, Hydra, Metasploit, Ansible, Packet Tracer |
| **Opcional** | ZAP, SQLMap, Gobuster, OpenVAS, Grafana, TheHive |
| **Excesivo** | Zeek, MISP, Cortex, Windows Server + AD, EVE-NG |

---

## 5. Reglas de instalación

1. **Nada se instala sin autorización.** Cada fase presenta la lista y espera aprobación.
2. **Verificación de integridad:** las ISOs se validan con SHA-256 publicado por el proyecto.
3. **Sin `curl | bash`:** ningún instalador remoto se ejecuta sin descargarlo e inspeccionarlo.
4. **Registro:** cada instalación se anota con fecha, versión, origen y hash.
5. **Reversión:** antes de instalar, se documenta cómo desinstalar.

---

## 6. Registro de instalaciones (se llena al ejecutar)

| Fecha | Paquete | Versión | Origen | SHA-256 | Autorizado por |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

---

## 7. Comandos de verificación

```bash
# Inventario de lo instalado
for t in nmap docker git python3 jq tshark nc ssh; do printf "%-10s %s\n" "$t" "$(command -v $t || echo NO)"; done

# Estado de virtualización
ls -l /dev/kvm; command -v qemu-system-x86_64 virsh virt-install || true

# Paquetes instalados
dpkg -l | wc -l

# Versiones relevantes
nmap -V | head -1; git --version; docker --version; python3 --version
```
