# Arquitectura preliminar — SENTINEL LAB

**Versión:** 0.1 (borrador para revisión)
**Fecha:** 02/12/2026
**Estado:** Diseño. Nada de lo aquí descrito está implementado.

---

## 1. Principios de diseño

1. **Denegar por defecto.** Ningún segmento habla con otro salvo que una regla explícita lo permita y esté documentada.
2. **Aislamiento de lo vulnerable.** ATTACK-LAB y TARGET-LAB no alcanzan redes de producción ni Internet.
3. **Un solo punto de control L3.** Todo el tráfico entre segmentos pasa por pfSense; no hay rutas laterales.
4. **Telemetría centralizada.** Todo lo que se monitorea envía a un único SOC, y el SOC no confía en los segmentos monitoreados.
5. **Reproducibilidad.** Cada componente se declara con versión, configuración y evidencia.
6. **Costo cero en software.** Solo se paga hardware y, opcionalmente, dominio y nube.
7. **Trazabilidad.** Todo cambio: registro, respaldo y reversión posible.

---

## 2. Vista general de los tres entornos

```
┌──────────────────────────── ENTORNO 1: LOCAL ────────────────────────────┐
│                                                                          │
│  [ISP / router doméstico]                                                │
│            │ WAN (NAT)                                                   │
│     ┌──────┴───────┐                                                     │
│     │   pfSense    │  ← un solo punto de control L3                     │
│     │  + Suricata  │                                                     │
│     └──────┬───────┘                                                     │
│            │ trunk 802.1Q                                                │
│     ┌──────┴───────┐                                                     │
│     │ Switch admin │  VLAN 10/20/30/40/50/60/70/80/90                   │
│     └──────┬───────┘                                                     │
│            │                                                             │
│     ┌──────┴───────────────────────────────────────────────┐             │
│     │            Hipervisor (KVM/libvirt → Proxmox)        │             │
│     │  MGMT │ CORP │ DMZ │ ATTACK │ TARGET │ SOC │ IOT ...│             │
│     └──────────────────────────────────────────────────────┘             │
└──────────────────────────────────────────────────────────────────────────┘
             │                                        │
             │ WireGuard site-to-site                 │ telemetría saliente
             ▼                                        ▼
┌──────────── ENTORNO 2: CLOUD ────────────┐   ┌──── ENTORNO 3: SOC ────┐
│  VM pública (OCI Always Free)            │   │  Wazuh manager         │
│   - Reverse proxy + app demo             │   │  Wazuh indexer         │
│   - WireGuard endpoint                   │   │  Wazuh dashboard       │
│   - Hardening + fail2ban + TLS           │   │  Suricata (EVE JSON)   │
│  Sin objetivos vulnerables               │   │  Shuffle SOAR          │
└──────────────────────────────────────────┘   └────────────────────────┘
```

---

## 3. Entorno 1 — Infraestructura local

### 3.1 Componentes

| Componente | Implementación | Rol |
|---|---|---|
| Hipervisor | KVM/libvirt sobre Kali (fase 1) → Proxmox VE (fase 2) | Ejecuta las VMs |
| Firewall/router | pfSense CE (VM) | VLAN, DHCP, DNS, NAT, reglas, VPN |
| Switch | Administrable 802.1Q | Transporta VLANs al hipervisor |
| IDS | Suricata como paquete de pfSense | Inspección en la interfaz LAN |
| Servidores | Ubuntu Server LTS | DNS interno, NTP, respaldo, servicios web internos |
| Laboratorio ofensivo | Kali Linux | Estación de pruebas |
| Objetivos | Juice Shop (Docker), Metasploitable 2 | Blancos deliberadamente vulnerables |
| SOC | Wazuh + Shuffle (VMs) | Monitoreo y respuesta |

### 3.2 Topología virtual del hipervisor

El hipervisor no enruta: solo conmuta. Cada VLAN es un bridge independiente y pfSense es
el único dispositivo con una interfaz en cada bridge.

| Bridge | VLAN | Red | Interfaz en pfSense |
|---|---|---|---|
| `vmbr10` | 10 | 10.20.10.0/24 | `vmx1` (MGMT) |
| `vmbr20` | 20 | 10.20.20.0/24 | `vmx2` (CORPORATE) |
| `vmbr30` | 30 | 10.20.30.0/24 | `vmx3` (DMZ) |
| `vmbr40` | 40 | 10.20.40.0/24 | `vmx4` (ATTACK-LAB) |
| `vmbr50` | 50 | 10.20.50.0/24 | `vmx5` (TARGET-LAB) |
| `vmbr60` | 60 | 10.20.60.0/24 | `vmx6` (SOC-MONITORING) |
| `vmbr70` | 70 | 10.20.70.0/24 | `vmx7` (IOT) |
| `vmbr80` | 80 | 10.20.80.0/24 | `vmx8` (GUEST) |
| `vmbr90` | 90 | 10.20.90.0/24 | `vmx9` (BACKUP) |
| `vmbr0` | — | WAN (DHCP del ISP) | `vmx0` (WAN) |

**Decisión clave:** ATTACK-LAB y TARGET-LAB están en bridges distintos para que su tráfico
atraviese pfSense y Suricata lo inspeccione. Si ambos compartieran bridge, el IDS sería
ciego (hallazgo documentado en el repositorio R1, §2.5 del análisis).

**Costo:** fuerza el tráfico de ataque por el firewall, lo que reduce el throughput a unos
cientos de Mbps virtuales. Es aceptable: los escenarios son de detección, no de rendimiento.

### 3.3 Capa física

```
ISP router ──(WAN)── pfSense ──(trunk)── Switch administrable ──(trunk)── NIC del hipervisor
                                              │
                                     Puerto espejo (opcional)
                                     para captura con Wireshark
```

Sin switch administrable, la alternativa es declarar las VLAN como bridges internos y
renunciar a la demostración física de 802.1Q (ver limitación en el inventario de hardware).

---

## 4. Entorno 2 — Infraestructura cloud

### 4.1 Qué se aloja y qué no

| Se aloja | No se aloja |
|---|---|
| Reverse proxy + aplicación de demostración | Metasploitable, Juice Shop sin hardening |
| Endpoint WireGuard | Wazuh con datos del laboratorio |
| Página de proyecto / documentación estática | Cualquier objetivo vulnerable |
| Servicio de verificación de disponibilidad | Credenciales del laboratorio |

### 4.2 Diseño

| Elemento | Valor propuesto |
|---|---|
| Proveedor | Oracle Cloud Infrastructure — Always Free |
| Instancia | 1 × VM.Standard.A1.Flex (2 OCPU / 12 GB si se usa completa, o 2 × 1 OCPU) |
| Sistema | Ubuntu Server 24.04 LTS (arm64) |
| Almacenamiento | 200 GB combinados (boot + bloque) |
| Red | VCN con subred pública mínima; Security List restrictiva |
| Servicios | Nginx/Caddy (TLS), WireGuard, fail2ban, unattended-upgrades |
| Puertos expuestos | 443/tcp y 51820/udp únicamente |
| Salida | 10 TB/mes incluidos |

**Advertencia verificada:** la cuota real de Always Free es de **1,500 horas-OCPU y 9,000
GB-hora al mes**, equivalente a **2 OCPU y 12 GB** en conjunto (no 4/24 como repiten guías
antiguas). Oracle puede reclamar instancias ociosas si durante 7 días el percentil 95 de
CPU, red y memoria queda por debajo del 20%. El servicio de demo debe generar actividad
real o se documentará el riesgo de recuperación (ver matriz de riesgos).

### 4.3 Por qué no se usa la nube para el SOC

- El SIEM requiere almacenamiento creciente; 200 GB se agotan con logs de Suricata.
- Los datos de ataque son del laboratorio y no deben salir del entorno controlado.
- El objetivo académico es demostrar control local; la nube demuestra **conectividad híbrida**, no capacidad de cómputo.

---

## 5. Entorno 3 — Centro de Operaciones de Seguridad

### 5.1 Componentes y ubicación

| Componente | VM | VLAN | RAM |
|---|---|---|---|
| Wazuh manager | `soc-wazuh` | 60 | 2 GB |
| Wazuh indexer | `soc-wazuh` | 60 | 3 GB |
| Wazuh dashboard | `soc-wazuh` | 60 | 2 GB |
| Shuffle (Docker) | `soc-shuffle` | 60 | 3 GB |
| Suricata | pfSense | — | (comparte con pfSense) |

### 5.2 Flujo de telemetría

| Fuente | Método | Puerto | Destino |
|---|---|---|---|
| Agentes Linux | Wazuh agent (TCP) | 1514 | `soc-wazuh` |
| Registro de agentes | Enrollment | 1515 | `soc-wazuh` |
| Suricata (EVE JSON) | Colector propio por syslog/archivo | 514 | `soc-wazuh` |
| pfSense (filtro) | Syslog remoto | 514 | `soc-wazuh` |
| Shuffle | Webhook desde Wazuh (`integratord`) | 3001 | `soc-shuffle` |
| Dashboard | HTTPS | 443 | `soc-wazuh` |

### 5.3 Principio de confianza

El SOC **no** se administra desde CORPORATE: se administra desde MGMT. Los segmentos
monitoreados pueden **enviar** telemetría al SOC, pero no iniciar sesión en él. Esto evita
que un atacante con control de ATTACK-LAB pivote al SIEM.

---

## 6. Conectividad híbrida (VPN)

| Extremo | Rol | Red del túnel |
|---|---|---|
| pfSense (local) | Servidor WireGuard | 10.99.0.1/24 |
| VM cloud | Cliente WireGuard | 10.99.0.2/24 |

**Flujos permitidos por el túnel:**
- Local → cloud: 443/tcp (administración del demo), 22/tcp desde MGMT.
- Cloud → local: solo 1514/tcp hacia el SOC si se decide monitorear la VM cloud, y 443 si se publica un servicio interno.

**Flujos denegados:** cloud → CORPORATE, cloud → ATTACK-LAB, cloud → TARGET-LAB, cualquier
acceso a la red de administración del hipervisor.

---

## 7. Flujo SOC (detección → respuesta)

```
1. Ataque autorizado desde Kali (ATTACK-LAB) contra objetivo (TARGET-LAB)
        │
2. Detección de red: Suricata en pfSense inspecciona el tráfico entre VLANs
   Detección de host: agente Wazuh en el objetivo
        │
3. Registro: EVE JSON + logs del agente + logs del firewall
        │
4. Correlación: reglas Wazuh combinan eventos (p. ej. N fallos SSH + éxito posterior)
        │
5. Alerta: nivel asignado por regla (0–15), con técnica MITRE ATT&CK
        │
6. Investigación: consulta en el dashboard, extracción de IOCs, verificación de alcance
        │
7. Respuesta: manual (bloqueo en pfSense) o automática (Shuffle con salvaguardas)
        │
8. Evidencia: captura, consulta, ID de alerta, ticket y línea de tiempo
```

Detalle en [`DISENO_SOC.md`](DISENO_SOC.md).

---

## 8. Decisiones de arquitectura y su justificación

| Decisión | Alternativa descartada | Motivo |
|---|---|---|
| pfSense como único router | Router-on-a-Stick con switch L3 | Un solo punto de política, más simple de auditar; el switch L3 real no está disponible |
| Suricata en pfSense | Suricata en VM aparte | Ahorra 1–2 GB de RAM y ve todo el tráfico enrutado |
| Wazuh all-in-one | Wazuh distribuido (3 VMs) | 22 GB de RAM no permiten 3 VMs de SIEM |
| ATTACK y TARGET en VLAN distintas | Misma VLAN | Obliga a pasar por el IDS; cierra el punto ciego documentado en R1 |
| WireGuard | OpenVPN | Más simple, mejor rendimiento, menos CPU |
| OCI Always Free | Hetzner (€5.5–17/mes) | Costo cero; Hetzner queda como respaldo si OCI no asigna capacidad |
| Juice Shop en Docker | Juice Shop en VM dedicada | Ahorra una VM completa |

---

## 9. Riesgos de arquitectura

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Punto único de fallo: pfSense | Todo el laboratorio cae | Snapshot antes de cambios; configuración exportada; reconstrucción documentada |
| Punto único de fallo: hipervisor | Todo cae | Respaldos de discos qcow2 y de configuraciones |
| Suricata ciego al tráfico intra-VLAN | Falso negativo | Diseño con VLAN separadas; agentes de host como segunda capa |
| Wazuh consume toda la RAM | Inestabilidad del anfitrión | Límites de memoria por VM; perfil por fases |
| Cloud reclamada por inactividad | Pérdida del entorno híbrido | Actividad periódica o upgrade a PAYG; reconstrucción documentada |
| VLAN solo virtual | No se demuestra 802.1Q físico | Declararlo como limitación o adquirir switch |

---

## 10. Lo que esta arquitectura NO resuelve (alcance excluido)

- Alta disponibilidad y clustering.
- Active Directory y ataques a AD (requiere Windows Server y RAM adicional).
- Threat intelligence (MISP) y gestión de casos (TheHive).
- Segmentación física con hardware empresarial real.
- Cumplimiento normativo formal (solo se mapean controles).
