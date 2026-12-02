# Inventario de hardware

**Fecha de inspección:** 02/12/2026
**Método:** consulta directa al sistema operativo (`lscpu`, `free`, `lsblk`, `ip`, `ls -l /dev/kvm`).
Todo dato de este documento fue medido en el equipo; **no hay valores estimados** en la
sección 1. Los datos no verificables se marcan explícitamente como "no determinado".

---

## 1. Hardware real del equipo de trabajo

| Componente | Valor medido |
|---|---|
| Equipo | Portátil (identificado por plataforma AMD Ryzen 5 5600H) |
| CPU | AMD Ryzen 5 5600H with Radeon Graphics |
| Núcleos / hilos | 6 núcleos / 12 hilos (1 socket, 2 hilos por núcleo) |
| Virtualización | AMD-V (SVM) disponible |
| Memoria RAM | 22 GiB totales (≈16 GiB libres, ≈18 GiB disponibles al momento de la medición) |
| Swap | 23.4 GB (`/dev/nvme1n1p3`) |
| Disco 1 | NVMe 953.9 GB — 929.6 GB en `/`, 681 GB libres (22% usado) |
| Disco 2 | NVMe 476.9 GB — 4 particiones (475.9 GB en `nvme0n1p3`, 100M, 16M, 901M) |
| GPU | Radeon integrada (sin GPU dedicada reportada por el sistema) |
| Interfaz de red 1 | `eth0` — Ethernet, **DOWN / NO-CARRIER** (sin cable) |
| Interfaz de red 2 | `wlan0` — Wi-Fi, **UP** (única conexión activa) |
| Interfaz virtual | `docker0` (DOWN) |
| Aceleración | `/dev/kvm` presente (`crw-rw----+ root kvm`) |
| Sistema operativo | Kali GNU/Linux Rolling 2026.3 |
| Arquitectura | x86_64 |
| Entorno | Bare metal (`systemd-detect-virt` = none) |
| Paquetes instalados | 3,667 |

### Lectura de estos datos

| Hallazgo | Implicación |
|---|---|
| 12 hilos y 22 GB RAM | Suficiente para el stack completo **por fases**, no todo simultáneo |
| `/dev/kvm` disponible pero **sin QEMU/libvirt instalados** | La virtualización nativa es posible; hay que instalar el stack |
| **Wi-Fi como única conexión** y `eth0` sin carrier | **Limitación mayor**: no se puede hacer trunk 802.1Q por Wi-Fi; el diseño de VLAN requiere cable Ethernet y switch administrable |
| Segundo NVMe con 476 GB | Candidato a disco dedicado de VMs — **no se usará sin autorización** (contiene un sistema ajeno al proyecto) |
| 681 GB libres en `/` | Espacio suficiente para ~8–10 VMs con discos qcow2 de 20–40 GB |
| Sin GPU dedicada | No afecta: el laboratorio es de red y seguridad, no de cómputo intensivo |

### Restricción operativa derivada

> Sin enlace Ethernet no existe trunk 802.1Q real hacia un switch administrable. Mientras
> no se cuente con cable y switch, la segmentación VLAN solo puede reproducirse
> **virtualmente** (subinterfaces/bridges en el hipervisor) o **simularse** en Packet Tracer.
> Esta restricción debe declararse en el informe final como limitación del entorno.

---

## 2. Perfiles de dimensionamiento

Las asignaciones buscan que el conjunto quepa en 22 GB de RAM con margen para el sistema
anfitrión (≈2.5 GB).

### Perfil 1 — Mínimo viable (12–14 GB asignados)

Objetivo: demostrar segmentación y detección básica.

| VM | vCPU | RAM | Disco | Rol |
|---|---|---|---|---|
| pfSense | 2 | 1.5 GB | 16 GB | Firewall/router/VLAN/DHCP/DNS |
| Wazuh (all-in-one) | 2 | 5 GB | 80 GB | SIEM (manager+indexer+dashboard) |
| Ubuntu-servicios | 1 | 1.5 GB | 20 GB | Servicios internos + agente |
| Kali | 2 | 3 GB | 30 GB | Estación ofensiva |
| Target-ligero (Juice Shop en Docker sobre Ubuntu) | 1 | 1 GB | 16 GB | Objetivo web |
| **Total** | **8** | **12 GB** | **162 GB** | Deja 8–10 GB al anfitrión |

Sin Suricata en línea (se activa después), sin Shuffle, sin Metasploitable 2.

### Perfil 2 — Recomendado (17–18 GB asignados)

Objetivo: SOC completo con detección y automatización.

| VM | vCPU | RAM | Disco | Rol |
|---|---|---|---|---|
| pfSense + Suricata | 2 | 3 GB | 32 GB | Firewall + IDS |
| Wazuh | 3 | 7 GB | 120 GB | SIEM |
| Shuffle (Docker) | 2 | 3 GB | 40 GB | SOAR |
| Ubuntu-servicios (DNS/NTP/backup) | 1 | 1.5 GB | 30 GB | Servicios |
| Kali | 2 | 3 GB | 40 GB | Ofensiva |
| Metasploitable 2 | 1 | 1 GB | 20 GB | Objetivo de red (encendido bajo demanda) |
| **Total** | **11** | **18.5 GB** | **282 GB** | Ajustado; requiere apagar objetivos inactivos |

### Perfil 3 — Completo (requiere más de 32 GB)

Incluye TheHive, Cortex, OpenVAS, Windows Server/AD y un segundo nodo.
**No es viable con el hardware actual**; se documenta como ruta de crecimiento.

---

## 3. Perfiles de ejecución por fases

El hardware no soporta el perfil 2 de forma permanente; se ejecuta por fases:

| Fase | VMs encendidas | RAM | Duración típica |
|---|---|---|---|
| Diseño y segmentación | pfSense, Ubuntu-servicios, Kali | 6 GB | Semana 3–4 |
| Servicios y VPN | + cloud (externo) | 8 GB | Semana 5 |
| Laboratorio ofensivo | + Target-ligero, Metasploitable 2 | 10 GB | Semana 6 |
| SOC | + Wazuh | 17 GB | Semana 7 |
| SOC + SOAR | + Shuffle | 20 GB (ajustado) | Semana 8 |
| Validación | Todo menos AD/OpenVAS | 18–20 GB | Semana 9 |

**Regla:** nunca encender simultáneamente Metasploitable 2, Wazuh, Shuffle y Kali durante
más de una sesión de pruebas; usar snapshots y apagar objetivos fuera de uso.

---

## 4. Requerimiento de hardware adicional (mínimo)

| Elemento | Motivo | ¿Imprescindible? |
|---|---|---|
| Cable Ethernet Cat 6 | `eth0` sin carrier; sin él no hay trunk VLAN | **Sí** |
| Switch administrable con 802.1Q | Segmentación real y espejo de puertos | **Sí** para VLAN física; no para VLAN virtual |
| Adaptador USB 3.0 → Gigabit | Segunda NIC para WAN dedicada de pfSense | Recomendado |
| UPS 1000–1500 VA | Proteger VMs y evitar corrupción de discos | Recomendado |
| SSD adicional o equipo dedicado | Ejecutar Proxmox sin destruir Kali | Sí para Fase 2 con Proxmox |
| RAM adicional (si el equipo lo permite) | Llegar a 32 GB y correr el perfil completo | Opcional |

Ver costos en [`../budget/PRESUPUESTO_MXN.md`](../budget/PRESUPUESTO_MXN.md).

---

## 5. Advertencias

1. **No se instala Proxmox VE sobre el Kali actual** sin respaldo completo y autorización:
   el instalador reescribe el disco y el gestor de arranque.
2. El segundo NVMe (`nvme0n1`) contiene particiones ajenas al proyecto: **no se tocará**
   sin confirmación del propietario.
3. La instalación de `qemu-kvm`, `libvirt` y `virtinst` modifica el sistema: requiere el
   plan y la autorización descritos en `docs/metodologia/PLAN_IMPLEMENTACION.md`.
4. Los valores de RAM libre son una fotografía del momento; varían con el uso del equipo.

---

## 6. Reproducir la medición

```bash
lscpu | grep -Ei "model name|^CPU\(s\)|Thread|Core|Virtualization"
free -h
lsblk -o NAME,SIZE,TYPE,MOUNTPOINT
ip -brief link
ls -l /dev/kvm
systemd-detect-virt
cat /etc/os-release
command -v qemu-system-x86_64 virsh virt-install docker
```
