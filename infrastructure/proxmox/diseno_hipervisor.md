# Diseño del hipervisor

**Versión:** 1.0
**Depende de:** `docs/arquitectura/ARQUITECTURA_PRELIMINAR.md`
**Estado:** diseño. Nada instalado.

---

## 1. Decisión de plataforma

| Fase | Plataforma | Motivo |
|---|---|---|
| 1 (semanas 3–9) | KVM + libvirt sobre Kali | Usa `/dev/kvm` ya presente; no borra el sistema; reversible |
| 2 (posterior) | Proxmox VE en equipo/disco dedicado | Interfaz web, snapshots, backups integrados, plantillas |

**Prohibido:** ejecutar el instalador de Proxmox sobre el disco del sistema actual. Reescribe
el gestor de arranque y destruye la instalación existente.

---

## 2. Red virtual: los 10 bridges

| Bridge | Interfaz física/VLAN | Subred | DHCP | Uso |
|---|---|---|---|---|
| `vmbr0` | `eth0` (sin etiqueta) | DHCP del ISP | Externo | WAN de pfSense |
| `vmbr10` | `eth0.10` | 10.20.10.0/24 | No | MANAGEMENT |
| `vmbr20` | `eth0.20` | 10.20.20.0/24 | pfSense | CORPORATE |
| `vmbr30` | `eth0.30` | 10.20.30.0/24 | No | DMZ |
| `vmbr40` | `eth0.40` | 10.20.40.0/24 | pfSense | ATTACK-LAB |
| `vmbr50` | `eth0.50` | 10.20.50.0/24 | No | TARGET-LAB |
| `vmbr60` | `eth0.60` | 10.20.60.0/24 | No | SOC |
| `vmbr70` | `eth0.70` | 10.20.70.0/24 | pfSense | IOT |
| `vmbr80` | `eth0.80` | 10.20.80.0/24 | pfSense | GUEST |
| `vmbr90` | `eth0.90` | 10.20.90.0/24 | No | BACKUP |

**Regla:** el hipervisor **no** tiene IP en `vmbr20`–`vmbr90`. Solo tiene IP en `vmbr10`
(administración) y en `vmbr0` (salida a Internet para actualizaciones). Esto evita que el
hipervisor sea un router lateral y garantiza que todo el tráfico entre VLAN pase por pfSense.

### Caso sin switch administrable

Si no hay switch, se sustituyen las subinterfaces `.10`–`.90` por bridges internos sin
interfaz física:

```
vmbr40: bridge-ports none
```

Las VLAN siguen existiendo lógicamente (cada bridge es un dominio de broadcast separado) y
el aislamiento se mantiene, pero **no se demuestra 802.1Q en el cable**. Documentar como
limitación.

---

## 3. Estructura de `/etc/network/interfaces` (KVM/libvirt)

```ini
# ===== SENTINEL LAB — plantilla saneada =====
auto lo
iface lo inet loopback

# --- NIC física: trunk hacia el switch ---
auto eth0
iface eth0 inet manual

# --- VLANs (subinterfaces 802.1Q) ---
auto eth0.10
iface eth0.10 inet manual
auto eth0.20
iface eth0.20 inet manual
auto eth0.30
iface eth0.30 inet manual
auto eth0.40
iface eth0.40 inet manual
auto eth0.50
iface eth0.50 inet manual
auto eth0.60
iface eth0.60 inet manual
auto eth0.70
iface eth0.70 inet manual
auto eth0.80
iface eth0.80 inet manual
auto eth0.90
iface eth0.90 inet manual

# --- Bridge de administración (única IP del hipervisor) ---
auto vmbr10
iface vmbr10 inet static
    address 10.20.10.5/24
    gateway 10.20.10.1
    bridge-ports eth0.10
    bridge-stp off
    bridge-fd 0

# --- Bridges sin IP (solo conmutación) ---
auto vmbr20
iface vmbr20 inet manual
    bridge-ports eth0.20
    bridge-stp off
    bridge-fd 0

# ... repetir el patrón para vmbr30, vmbr40, vmbr50,
#     vmbr60, vmbr70, vmbr80 y vmbr90

# --- WAN (sin IP; la IP la toma pfSense) ---
auto vmbr0
iface vmbr0 inet manual
    bridge-ports eth0
    bridge-stp off
    bridge-fd 0
```

**Advertencia:** si se asigna IP al hipervisor en `vmbr0`, se rompe el paso de DHCP hacia
pfSense o se duplica la IP en la LAN doméstica.

---

## 4. Inventario de máquinas virtuales

| VM | vCPU | RAM | Disco | Bridges | Arranque |
|---|---:|---:|---:|---|---|
| `pfsense` | 2 | 3 GB | 32 GB | vmbr0, 10–90 | Automático |
| `soc-wazuh` | 3 | 7 GB | 120 GB | vmbr60 | Automático |
| `soc-shuffle` | 2 | 3 GB | 40 GB | vmbr60 | Automático |
| `kali-attack` | 2 | 3 GB | 40 GB | vmbr40 | Manual |
| `target-juice` | 1 | 1 GB | 16 GB | vmbr50 | Manual |
| `target-ms2` | 1 | 1 GB | 20 GB | vmbr50 | Manual |
| `target-ubuntu` | 1 | 1 GB | 20 GB | vmbr50 | Manual |
| `corp-files` | 1 | 1.5 GB | 30 GB | vmbr20 | Automático |
| `dmz-proxy` | 1 | 1 GB | 16 GB | vmbr30 | Automático |
| `backup-nas` | 1 | 1 GB | 60 GB | vmbr90 | Automático |

**Total con todo encendido:** 11 vCPU, 22.5 GB → **excede la RAM disponible**.
Por eso el arranque de objetivos y Kali es manual y por fases.

---

## 5. Almacenamiento

| Elemento | Decisión |
|---|---|
| Formato de disco | `qcow2` (permite snapshots y crecimiento) |
| Ubicación | `/var/lib/libvirt/images/` (ajustar si se usa el SSD dedicado) |
| Precarga | `preallocation=metadata` para evitar fragmentación |
| Caché | `cache=none` (mejor consistencia) |
| Snapshots | Antes de cada cambio mayor, con nombre `previo-<cambio>-<fecha>` |

**Prohibido:** usar el segundo NVMe (`nvme0n1`) sin confirmación de que no contiene datos ajenos.

---

## 6. Procedimiento de instalación (Fase 2, requiere autorización)

```bash
# 0. RESPALDO — obligatorio antes de cualquier cambio
#    (fuera de alcance de este documento; debe verificarse que el respaldo restaura)

# 1. Verificar preflight (solo lectura)
./scripts/preflight.sh

# 2. Instalar el stack de virtualización (MODIFICA EL SISTEMA)
sudo apt update
sudo apt install -y qemu-kvm libvirt-daemon-system libvirt-clients virtinst bridge-utils

# 3. Habilitar el servicio
sudo systemctl enable --now libvirtd
sudo systemctl status libvirtd --no-pager

# 4. Añadir el usuario al grupo
sudo usermod -aG libvirt,kvm "$USER"   # requiere cerrar sesión

# 5. Verificar
virsh list --all
virt-host-validate qemu
```

### Reversión

```bash
sudo systemctl disable --now libvirtd
sudo apt purge -y qemu-kvm libvirt-daemon-system libvirt-clients virtinst bridge-utils
sudo apt autoremove -y
# Restaurar /etc/network/interfaces desde el respaldo
```

---

## 7. Creación de una VM (patrón)

```bash
# VM de pfSense (ejemplo; la ISO debe verificarse por hash)
sudo virt-install \
  --name pfsense \
  --memory 3072 --vcpus 2 \
  --disk path=/var/lib/libvirt/images/pfsense.qcow2,size=32,format=qcow2,cache=none \
  --cdrom /ruta/pfSense-CE.iso \
  --network bridge=vmbr0,model=virtio \
  --network bridge=vmbr10,model=virtio \
  --network bridge=vmbr20,model=virtio \
  --network bridge=vmbr30,model=virtio \
  --network bridge=vmbr40,model=virtio \
  --network bridge=vmbr50,model=virtio \
  --network bridge=vmbr60,model=virtio \
  --network bridge=vmbr70,model=virtio \
  --network bridge=vmbr80,model=virtio \
  --network bridge=vmbr90,model=virtio \
  --graphics vnc,listen=127.0.0.1 \
  --os-variant freebsd14.0 \
  --boot cdrom,hd
```

**Nunca** `--network bridge=vmbr0` en una VM de laboratorio: solo pfSense toca la WAN.

---

## 8. Verificación del hipervisor

| # | Comprobación | Comando | Esperado |
|---|---|---|---|
| 1 | Servicio activo | `systemctl is-active libvirtd` | `active` |
| 2 | KVM disponible | `virt-host-validate qemu` | Sin errores en KVM |
| 3 | Bridges creados | `ip -br link show type bridge` | 10 bridges |
| 4 | VLANs en el trunk | `ip -d link show eth0.40` | `vlan protocol 802.1Q id 40` |
| 5 | Aislamiento | `ip addr show vmbr50` | Sin IP |
| 6 | VMs | `virsh list --all` | Lista completa |

---

## 9. Riesgos específicos

| Riesgo | Mitigación |
|---|---|
| `libvirtd` con NAT por defecto (`virbr0`) crea una red lateral | Deshabilitar la red default: `virsh net-destroy default && virsh net-autostart --disable default` |
| Firewall del hipervisor (`nftables`) bloquea tráfico de bridges | Política `forward accept` solo en bridges del laboratorio; documentar |
| Arranque automático de VMs pesadas | `virsh autostart --disable` en Wazuh/Shuffle para arranque por fases |
| Disco lleno por snapshots | Cuota y revisión semanal de `qemu-img info` |
