# Diseño de VLAN y direccionamiento IP

**Bloque asignado:** `10.20.0.0/16`
**Máscara por VLAN:** `/24` (254 hosts utilizables)
**Dominio interno:** `sentinel.lab`
**Fecha:** 02/12/2026 · **Estado:** propuesta sujeta a revisión técnica

---

## 1. Tabla maestra de VLAN

| VLAN | Nombre | Red | Gateway | Máscara | DHCP | Hosts estimados |
|---:|---|---|---|---|---|---|
| 10 | MANAGEMENT | 10.20.10.0/24 | 10.20.10.1 | /24 | No (estático) | 8 |
| 20 | CORPORATE | 10.20.20.0/24 | 10.20.20.1 | /24 | Sí | 25 |
| 30 | DMZ | 10.20.30.0/24 | 10.20.30.1 | /24 | No | 6 |
| 40 | ATTACK-LAB | 10.20.40.0/24 | 10.20.40.1 | /24 | Sí | 5 |
| 50 | TARGET-LAB | 10.20.50.0/24 | 10.20.50.1 | /24 | No | 8 |
| 60 | SOC-MONITORING | 10.20.60.0/24 | 10.20.60.1 | /24 | No | 10 |
| 70 | IOT | 10.20.70.0/24 | 10.20.70.1 | /24 | Sí | 10 |
| 80 | GUEST | 10.20.80.0/24 | 10.20.80.1 | /24 | Sí | 20 |
| 90 | BACKUP | 10.20.90.0/24 | 10.20.90.1 | /24 | No | 4 |

**Reservas adicionales:** VLAN 100–199 libres para crecimiento; VLAN 999 (no usada) como
VLAN nativa "basura" en los trunks, de modo que el tráfico sin etiqueta nunca caiga en una
VLAN de datos.

---

## 2. Convención de direccionamiento dentro de cada /24

| Rango | Uso | Notas |
|---|---|---|
| `.1` | Gateway (pfSense) | Exclusivo de la subinterfaz |
| `.2` – `.19` | Infraestructura y servidores (estático) | Documentado en la tabla de hosts |
| `.20` – `.199` | DHCP / asignación dinámica | Solo en VLAN con DHCP activo |
| `.200` – `.253` | Reserva para pruebas y crecimiento | No asignar sin registrar |
| `.254` | Reservado (futuro VRRP) | Documentado pero no usado |

Esta convención se conserva del documento de referencia porque hace que una captura de
tráfico sea legible sin consultar la tabla.

---

## 3. Ficha por VLAN

### VLAN 10 — MANAGEMENT

| Campo | Valor |
|---|---|
| Función | Administración de hipervisor, switch, pfSense y SOC; consola de operación |
| Gateway | 10.20.10.1/24 |
| DHCP | Deshabilitado (todo estático) |
| Equipos | `mgmt-pc` (.10), IPMI/hipervisor (.5), administración de switch (.6), administración de pfSense (.7) |
| Servicios | SSH (22), HTTPS de gestión (443), WireGuard (51820/udp) |
| Reglas | Solo MGMT inicia conexiones; nadie inicia hacia MGMT salvo respuesta establecida |
| Restricciones | Sin acceso a Internet salvo actualizaciones; sin acceso a ATTACK-LAB ni TARGET-LAB |
| Justificación | Es el plano de control: si se compromete, se compromete todo. Se separa de CORPORATE para que un equipo de usuario infectado no alcance la gestión |

### VLAN 20 — CORPORATE

| Campo | Valor |
|---|---|
| Función | Simulación de red de usuarios de la empresa |
| Gateway | 10.20.20.1/24 |
| DHCP | Rangos: `10.20.20.100` – `10.20.20.199` |
| Equipos | 2–3 estaciones cliente Ubuntu/Windows, servidor de archivos interno |
| Servicios | DNS interno, HTTP/HTTPS a DMZ, NTP, SMB interno |
| Reglas | Puede ir a DMZ (80/443) y a Internet (80/443/53); no a MGMT, ATTACK, TARGET, BACKUP |
| Restricciones | Denegado a IOT y a GUEST |
| Justificación | Representa el "usuario normal": el segmento desde el que se simula un equipo comprometido que intenta movimiento lateral |

### VLAN 30 — DMZ

| Campo | Valor |
|---|---|
| Función | Servicios expuestos de forma controlada |
| Gateway | 10.20.30.1/24 |
| DHCP | No |
| Equipos | Reverse proxy Nginx (.10), app de demostración (.11), servidor de documentos (.12) |
| Servicios | 80/443 publicados; 22 solo desde MGMT |
| Reglas | Internet → DMZ solo 80/443 vía NAT; DMZ → CORPORATE denegado; DMZ → Internet solo actualizaciones; DMZ → SOC solo telemetría |
| Restricciones | No puede iniciar conexiones hacia CORPORATE, MGMT, BACKUP, ATTACK ni TARGET |
| Justificación | Si un servicio expuesto se compromete, no debe ser plataforma de pivoteo hacia la red interna |

### VLAN 40 — ATTACK-LAB

| Campo | Valor |
|---|---|
| Función | Estación ofensiva (Kali) y herramientas de auditoría |
| Gateway | 10.20.40.1/24 |
| DHCP | Sí: `10.20.40.100` – `10.20.40.150` (normalmente se usa IP estática .20) |
| Equipos | `kali-attack` (.20), `kali-aux` (.21) opcional |
| Servicios | Ninguno entrante |
| Reglas | Puede alcanzar TARGET-LAB en los puertos del escenario; Internet solo a repositorios autorizados; **denegado** a CORPORATE, MGMT, BACKUP, SOC |
| Restricciones | Sin acceso al dashboard del SOC; sin acceso a la nube; sin acceso a IOT |
| Justificación | El atacante debe poder atacar solo el objetivo. Si compromete su propia máquina, no obtiene la red interna |

### VLAN 50 — TARGET-LAB

| Campo | Valor |
|---|---|
| Función | Objetivos deliberadamente vulnerables |
| Gateway | 10.20.50.1/24 |
| DHCP | No (IP estática para que la evidencia sea reproducible) |
| Equipos | `target-juice` (.20), `target-ms2` (.30), `target-ubuntu` (.40) |
| Servicios | HTTP 3000 (Juice Shop), servicios de Metasploitable 2 |
| Reglas | **Sin salida a Internet** (bloqueo explícito, incluso DNS); salida solo a SOC en 1514/1515; respuesta a ATTACK-LAB dentro del escenario |
| Restricciones | Aislada de Internet por diseño; no inicia conexiones a ninguna otra VLAN |
| Justificación | Un objetivo vulnerable con salida a Internet es una botnet potencial. El aislamiento es requisito académico y ético, no una optimización |

### VLAN 60 — SOC-MONITORING

| Campo | Valor |
|---|---|
| Función | SIEM, SOAR y almacenamiento de telemetría |
| Gateway | 10.20.60.1/24 |
| DHCP | No |
| Equipos | `soc-wazuh` (.10), `soc-shuffle` (.20), `soc-storage` (.30) opcional |
| Servicios | 1514/1515 (agentes), 514/udp (syslog), 443 (dashboard), 3001 (webhook Shuffle) |
| Reglas | Acepta telemetría de todas las VLAN; inicia conexiones solo hacia MGMT para administración; denegado hacia ATTACK y TARGET salvo respuesta |
| Restricciones | No puede atacar ni administrar otros segmentos; sin acceso a Internet salvo actualizaciones |
| Justificación | Es el activo más valioso: concentra la evidencia. Se aísla para que un compromiso de un segmento monitoreado no alcance al SOC |

### VLAN 70 — IOT

| Campo | Valor |
|---|---|
| Función | Dispositivos IoT simulados, cámara IP, sensor |
| Gateway | 10.20.70.1/24 |
| DHCP | Sí: `10.20.70.100` – `10.20.70.150` |
| Equipos | 2–4 dispositivos simulados (contenedor o VM ligera) |
| Servicios | Solo salida a Internet en 80/443/53 y acceso al broker interno si se implementa |
| Reglas | Denegado a CORPORATE, MGMT, SOC, BACKUP, ATTACK |
| Restricciones | Sin acceso a recursos internos; solo Internet |
| Justificación | El IoT es el segmento con menor capacidad de defenderse: se le trata como no confiable por definición |

### VLAN 80 — GUEST

| Campo | Valor |
|---|---|
| Función | Invitados (SSID separado o red cableada de visitantes) |
| Gateway | 10.20.80.1/24 |
| DHCP | Sí: `10.20.80.100` – `10.20.80.199` |
| Equipos | Dispositivos de invitados (máximo 2 en el laboratorio) |
| Servicios | Internet 80/443/53 únicamente |
| Reglas | Bloqueo a RFC1918 completo; solo salida a Internet |
| Restricciones | Aislamiento de cliente (client isolation) en el AP si existe |
| Justificación | Defensa en tres capas (VLAN + regla L3 + regla perimetral), patrón adoptado del repositorio R7 |

### VLAN 90 — BACKUP

| Campo | Valor |
|---|---|
| Función | Repositorio de respaldos y snapshots exportados |
| Gateway | 10.20.90.1/24 |
| DHCP | No |
| Equipos | `backup-nas` (.10), servidor de respaldo (.11) |
| Servicios | 22/tcp y 873/tcp (rsync) **solo desde MGMT** |
| Reglas | Todo denegado excepto MGMT → BACKUP en 22/873 |
| Restricciones | Sin Internet; sin acceso desde CORPORATE, DMZ, ATTACK, TARGET, IOT, GUEST |
| Justificación | El respaldo es el objetivo final del ransomware. Si es alcanzable desde la red de usuarios, no es un respaldo |

---

## 4. Tabla de hosts estáticos

| Host | VLAN | IP | SO | Rol |
|---|---|---|---|---|
| `pfsense` | todas | .1 en cada VLAN | pfSense CE | Gateway, firewall, DHCP, DNS, VPN |
| `hv-node01` | 10 | 10.20.10.5/24 | Proxmox/KVM | Hipervisor |
| `sw-core` | 10 | 10.20.10.6/24 | Switch | Administración del switch |
| `mgmt-pc` | 10 | 10.20.10.10/24 | Kali/Ubuntu | Consola de administración |
| `corp-client01` | 20 | 10.20.20.20/24 | Ubuntu Desktop | Cliente corporativo |
| `corp-files` | 20 | 10.20.20.10/24 | Ubuntu Server | Archivos internos |
| `dmz-proxy` | 30 | 10.20.30.10/24 | Ubuntu/Nginx | Reverse proxy |
| `dmz-app` | 30 | 10.20.30.11/24 | Ubuntu/Docker | Aplicación de demo |
| `kali-attack` | 40 | 10.20.40.20/24 | Kali Linux | Estación ofensiva |
| `target-juice` | 50 | 10.20.50.20/24 | Ubuntu/Docker | OWASP Juice Shop |
| `target-ms2` | 50 | 10.20.50.30/24 | Metasploitable 2 | Objetivo de red |
| `target-ubuntu` | 50 | 10.20.50.40/24 | Ubuntu Server | Objetivo endurecido para comparación |
| `soc-wazuh` | 60 | 10.20.60.10/24 | Ubuntu Server | Wazuh all-in-one |
| `soc-shuffle` | 60 | 10.20.60.20/24 | Ubuntu/Docker | Shuffle SOAR |
| `iot-cam01` | 70 | 10.20.70.20/24 | Simulado | Cámara IP |
| `iot-sensor01` | 70 | 10.20.70.21/24 | Simulado | Sensor |
| `guest-dev01` | 80 | DHCP | — | Dispositivo de invitado |
| `backup-nas` | 90 | 10.20.90.10/24 | Ubuntu/NAS | Respaldo |
| `cloud-demo` | — | 10.99.0.2/24 (túnel) | Ubuntu 24.04 | VM en OCI |

---

## 5. DNS interno (`sentinel.lab`)

| Registro | Tipo | Valor |
|---|---|---|
| `pfsense.sentinel.lab` | A | 10.20.10.7 |
| `wazuh.sentinel.lab` | A | 10.20.60.10 |
| `shuffle.sentinel.lab` | A | 10.20.60.20 |
| `juice.sentinel.lab` | A | 10.20.50.20 |
| `ms2.sentinel.lab` | A | 10.20.50.30 |
| `proxy.sentinel.lab` | A | 10.20.30.10 |
| `cloud.sentinel.lab` | A | 10.99.0.2 |

**Decisión:** los nombres internos resuelven solo desde VLAN autorizadas y nunca desde
GUEST ni desde TARGET-LAB (que no debe tener resolución DNS en absoluto).

---

## 6. Dimensionamiento de hosts

| VLAN | Hosts estimados | Capacidad /24 | Ocupación |
|---|---:|---:|---:|
| 10 MANAGEMENT | 8 | 254 | 3% |
| 20 CORPORATE | 25 | 254 | 10% |
| 30 DMZ | 6 | 254 | 2% |
| 40 ATTACK-LAB | 5 | 254 | 2% |
| 50 TARGET-LAB | 8 | 254 | 3% |
| 60 SOC | 10 | 254 | 4% |
| 70 IOT | 10 | 254 | 4% |
| 80 GUEST | 20 | 254 | 8% |
| 90 BACKUP | 4 | 254 | 2% |
| **Total** | **96** | **2,286** | **4%** |

La ocupación es baja por diseño: se prioriza claridad y margen de crecimiento sobre
eficiencia de direcciones, igual criterio que el documento de referencia.

---

## 7. Justificación de las decisiones

| Decisión | Motivo |
|---|---|
| `/24` por VLAN | Legibilidad, margen y compatibilidad con DHCP simple |
| `10.20.0.0/16` | Evita solapamiento con redes domésticas (`192.168.x.x`) y con el bloque del proyecto de referencia |
| VLAN 10 separada de CORPORATE | El plano de administración no debe compartir dominio de broadcast con usuarios |
| TARGET-LAB sin DHCP ni Internet | Reproducibilidad de la evidencia y contención de riesgo |
| TARGET-LAB estática | Un objetivo con IP cambiante invalida la evidencia de una captura |
| BACKUP en VLAN propia | Protección contra ransomware y contra errores del propio administrador |
| VLAN nativa 999 en trunks | Evita que tramas sin etiqueta caigan en VLAN de datos |
| Sin VLAN de voz | Fuera de alcance; no hay telefonía en el laboratorio |

---

## 8. Verificación del direccionamiento

```bash
# En pfSense: comprobar interfaces y gateways
ifconfig -a | grep -E "inet |vlan"
netstat -rn

# En un host de cada VLAN: gateway y DNS
ip route show default
resolvectl status

# Comprobar que no hay rutas laterales (el único gateway es pfSense)
traceroute -n 10.20.50.20
```

**Criterio de aceptación:** todo host tiene como único gateway `10.20.X.1` y el primer salto
de cualquier comunicación inter-VLAN es pfSense.

---

## 9. Entregables derivados

- `network/vlan/vlan-table.csv` — tabla exportable
- `network/addressing/ip-plan.csv` — plan de direccionamiento exportable
- `docs/diagramas/vlan.mmd` — diagrama de VLAN
