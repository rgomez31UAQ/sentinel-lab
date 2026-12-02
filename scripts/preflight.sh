#!/usr/bin/env bash
# =============================================================
# preflight.sh — Verificacion PREVIA a la Fase 2
# -------------------------------------------------------------
# SOLO LECTURA. No instala, no modifica, no detiene servicios.
# Revisa que el equipo cumpla los requisitos minimos antes de
# instalar el stack de virtualizacion.
#
# Uso:  ./scripts/preflight.sh
# Salida: informe en consola + código 0 si todo está listo,
#         1 si hay bloqueos, 2 si hay advertencias.
# =============================================================

set -uo pipefail

OK=0; WARN=0; FAIL=0
line() { printf '%s\n' "------------------------------------------------------------"; }
chk_ok()   { printf '  [ OK ]   %s\n' "$1"; OK=$((OK+1)); }
chk_warn() { printf '  [AVISO]  %s\n' "$1"; WARN=$((WARN+1)); }
chk_fail() { printf '  [FALLO]  %s\n' "$1"; FAIL=$((FAIL+1)); }

line
echo " SENTINEL LAB — Preflight de Fase 2 (solo lectura)"
echo " Fecha: $(date '+%Y-%m-%d %H:%M:%S')  Host: $(hostname)"
line

# ---------- 1. CPU y virtualización ----------
echo "1. CPU y virtualizacion"
if grep -qE 'vmx|svm' /proc/cpuinfo; then
  chk_ok "Extensiones de virtualizacion presentes ($(grep -om1 -E 'vmx|svm' /proc/cpuinfo | head -1))"
else
  chk_fail "Sin extensiones de virtualizacion (VT-x/AMD-V) en CPU"
fi

if [ -e /dev/kvm ]; then
  chk_ok "/dev/kvm disponible"
else
  chk_fail "/dev/kvm no existe: la virtualizacion nativa no funcionara"
fi

if [ -r /dev/kvm ]; then
  chk_ok "Usuario actual puede leer /dev/kvm"
else
  chk_warn "Sin acceso a /dev/kvm: agregar el usuario al grupo 'kvm'"
fi

printf '  [INFO]   Unidades de CPU visibles: %s (hilos logicos)\n' "$(nproc --all)"
printf '  [INFO]   Nucleos fisicos por socket: %s  Sockets: %s\n' \
  "$(awk -F: '/cpu cores/{gsub(/ /,"",$2); print $2; exit}' /proc/cpuinfo)" \
  "$(grep '^physical id' /proc/cpuinfo | sort -u | wc -l)"

# ---------- 2. Memoria ----------
echo
echo "2. Memoria"
MEM_KB=$(awk '/MemTotal/{print $2}' /proc/meminfo)
MEM_GB=$((MEM_KB/1024/1024))
AVAIL_KB=$(awk '/MemAvailable/{print $2}' /proc/meminfo)
AVAIL_GB=$((AVAIL_KB/1024/1024))
printf '  [INFO]   RAM total: %s GiB  disponible: %s GiB\n' "$MEM_GB" "$AVAIL_GB"

if [ "$MEM_GB" -ge 30 ]; then
  chk_ok "RAM suficiente para el perfil completo"
elif [ "$MEM_GB" -ge 20 ]; then
  chk_warn "RAM para perfil recomendado SOLO por fases (no todo encendido)"
elif [ "$MEM_GB" -ge 14 ]; then
  chk_warn "RAM para perfil minimo viable"
else
  chk_fail "RAM insuficiente incluso para el perfil minimo (14 GiB)"
fi

SWAP_GB=$(awk '/SwapTotal/{print int($2/1024/1024)}' /proc/meminfo)
if [ "$SWAP_GB" -ge 4 ]; then
  chk_ok "Swap presente: ${SWAP_GB} GiB"
else
  chk_warn "Swap bajo (${SWAP_GB} GiB): riesgo al encender varias VMs"
fi

# ---------- 3. Disco ----------
echo
echo "3. Almacenamiento"
FREE_GB=$(df -BG --output=avail / | tail -1 | tr -dc '0-9')
printf '  [INFO]   Libre en /: %s GB\n' "$FREE_GB"
if [ "$FREE_GB" -ge 300 ]; then
  chk_ok "Espacio suficiente para el perfil recomendado (~280 GB)"
elif [ "$FREE_GB" -ge 170 ]; then
  chk_warn "Espacio para perfil minimo (~162 GB); vigilar snapshots"
else
  chk_fail "Espacio insuficiente para el laboratorio"
fi

# ---------- 4. Red ----------
echo
echo "4. Red"
ETH_UP=$(ip -o link show 2>/dev/null | awk -F': ' '$0 ~ /state UP/ && $2 ~ /^(eth|en)/ {print $2}' | head -1)
if [ -n "$ETH_UP" ]; then
  chk_ok "Interfaz Ethernet activa: $ETH_UP"
else
  chk_warn "Sin Ethernet activo: no habra trunk 802.1Q fisico (limitacion documentada)"
fi

if ip -o link show 2>/dev/null | grep -qE 'state UP.*(wlan|wlp)'; then
  chk_warn "Conexion principal por Wi-Fi: no soporta VLAN etiquetadas"
fi

if ip -4 addr show scope global 2>/dev/null | grep -q 'inet '; then
  chk_ok "Al menos una direccion IPv4 global asignada"
else
  chk_warn "Sin IPv4 global: revisar conectividad para descargas"
fi

# ---------- 5. Stack de virtualizacion ----------
echo
echo "5. Stack de virtualizacion"
for bin in qemu-system-x86_64 virsh virt-install; do
  if command -v "$bin" >/dev/null 2>&1; then
    chk_ok "$bin instalado"
  else
    chk_warn "$bin no instalado (se instala en Fase 2, con autorizacion)"
  fi
done

if systemctl is-active --quiet libvirtd 2>/dev/null; then
  chk_ok "libvirtd activo"
else
  chk_warn "libvirtd no activo"
fi

if command -v virsh >/dev/null 2>&1; then
  if virsh net-list --all 2>/dev/null | grep -q 'default.*active'; then
    chk_warn "Red libvirt 'default' activa: crea NAT lateral; deshabilitar en Fase 2"
  else
    chk_ok "Red libvirt 'default' no activa"
  fi
fi

# ---------- 6. Herramientas del proyecto ----------
echo
echo "6. Herramientas base"
for bin in git python3 curl jq docker tshark nmap; do
  if command -v "$bin" >/dev/null 2>&1; then
    chk_ok "$bin disponible"
  else
    chk_warn "$bin no disponible"
  fi
done

# ---------- 7. Repositorio ----------
echo
echo "7. Repositorio"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
if [ -d "$ROOT/.git" ]; then
  chk_ok "Repositorio Git inicializado"
else
  chk_warn "Sin .git: el control de versiones no esta activo"
fi

if [ -f "$ROOT/.gitignore" ]; then
  chk_ok ".gitignore presente"
else
  chk_warn ".gitignore ausente: riesgo de versionar secretos"
fi

if [ -d "$ROOT/evidence" ]; then
  chk_ok "Directorio evidence/ presente"
fi

# ---------- 8. Secretos obvios (solo lectura) ----------
echo
echo "8. Revision rapida de secretos en el arbol de trabajo"
HITS=$(grep -rIl --exclude-dir=.git --exclude-dir=research \
       -E 'BEGIN (RSA|OPENSSH|EC) PRIVATE KEY' "$ROOT" 2>/dev/null | wc -l)
if [ "$HITS" -eq 0 ]; then
  chk_ok "Sin llaves privadas en texto plano dentro del proyecto"
else
  chk_fail "$HITS archivo(s) con llaves privadas: revisar antes de cualquier commit"
fi

# ---------- Resumen ----------
echo
line
printf ' RESUMEN:  OK=%s  AVISOS=%s  FALLOS=%s\n' "$OK" "$WARN" "$FAIL"
line

if [ "$FAIL" -gt 0 ]; then
  echo " RESULTADO: NO proceder. Resolver los FALLOS primero."
  exit 1
elif [ "$WARN" -gt 0 ]; then
  echo " RESULTADO: se puede proceder con precauciones (revisar avisos)."
  exit 2
else
  echo " RESULTADO: equipo listo para la Fase 2."
  exit 0
fi
