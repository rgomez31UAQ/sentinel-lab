# Diseño de la topología integrada en Cisco Packet Tracer

**Entorno de entrega:** Cisco Packet Tracer 8.2 o superior
**Alcance:** las 9 VLAN del proyecto, servicios, perímetro, salida a Internet simulada y enlace
site-to-site a una segunda sede (equivalente híbrido local–nube).
**Estado:** [Diseñado] — las configuraciones están escritas y verificadas contra la sintaxis IOS/ASA;
el archivo `.pkt` se ensambla siguiendo [`GUIA_CONSTRUCCION.md`](GUIA_CONSTRUCCION.md).

> **Por qué existe este documento.** El proyecto se entrega en Packet Tracer: la topología
> completa, conectada y funcional. El diseño de la infraestructura real (pfSense + Proxmox)
> sigue documentado en `infrastructure/` y `docs/arquitectura/`, pero **Packet Tracer es el
> artefacto demostrable**. Este documento fija exactamente qué dispositivo simulado sustituye a
> cada componente real, para que ambos diseños no se contradigan.

---

## 1. Correspondencia entre el diseño real y el diseño simulado

| Componente del diseño real | Sustituto en Packet Tracer | Motivo del cambio | Qué se conserva |
|---|---|---|---|
| pfSense CE (gateway, firewall, DHCP, DNS, VPN) | **R-CORE 2911** (router-on-a-stick) + **ASA 5506-X** (perímetro) | Packet Tracer no incluye pfSense ni equipos de terceros | Un único punto L3 que enruta las 9 VLAN y aplica las ACL (ADR-001) |
| Hipervisor Proxmox / KVM | Switches y servidores simulados | PT no virtualiza | La segregación L2/L3 es idéntica |
| Wazuh (SIEM) | **SRV-SYSLOG** (servicio Syslog) | PT no ejecuta agentes ni correlación | Toda denegación viaja a un colector central (evidencia de intento) |
| Suricata (IDS) | **ACL con `log`** + modo *Simulation* de PT | PT no tiene motor de firmas | El tráfico del escenario atraviesa el router y queda registrado |
| Shuffle (SOAR) | Runbook manual documentado | PT no expone API | El procedimiento de respuesta es el mismo |
| Kali / Metasploitable / Juice Shop | **PC-ATTACK** y **SRV-TARGET-01/02/03** | PT no ejecuta sistemas operativos reales | Aislamiento, política y rutas de ataque idénticas |
| WireGuard site-to-site | **Túnel GRE (+ IPsec opcional)** entre R-EDGE y R-SUCURSAL | PT no tiene WireGuard | Enlace cifrado entre sedes sobre Internet |
| OCI / Hetzner (nube) | **R-SUCURSAL** con LAN `10.30.0.0/24` | PT simula la nube como sede remota | Conectividad híbrida demostrable de extremo a extremo |
| Internet | **R-ISP** + **SRV-INTERNET** (`203.0.113.0/24`) + Loopback `8.8.8.8` | Necesario para NAT, publicación y VPN | Salida a Internet, NAT/PAT y publicación de DMZ |

**Regla de coherencia:** las VLAN, los identificadores, las redes `/24`, las IP `.1` de gateway
y la matriz de flujos son **los mismos** que en `docs/arquitectura/`. Cambia el dispositivo, no
la política.

---

## 2. Topología física

```text
                              ┌──────────────────────────┐
                              │  R-ISP (2911)            │
                              │  Lo0 8.8.8.8/32          │
                              │  Gi0/1 203.0.113.1/24 ───┼── SRV-INTERNET 203.0.113.10
                              │  Gi0/2 200.1.1.9/30 ─────┼──┐
                              │  Gi0/0 200.1.1.1/30 ─────┼─┐│
                              └──────────────────────────┘ ││
                                                           ││
                    200.1.1.0/30                           ││   200.1.1.8/30
        ┌──────────────────────────────────┐               ││
        │  R-EDGE (2911)  200.1.1.2/30     │◄──────────────┘│
        │  NAT/PAT · publicación · túnel   │                │
        │  Gi0/1 198.51.100.1/30           │        ┌───────┴───────────────┐
        └──────────────┬───────────────────┘        │  R-SUCURSAL (2911)    │
                       │ 198.51.100.0/30            │  200.1.1.10/30        │
        ┌──────────────┴───────────────────┐        │  Gi0/1 10.30.0.1/24   │
        │  ASA-PERIMETRO (5506-X)          │        └───────────┬───────────┘
        │  outside 198.51.100.2/30         │                    │
        │  inside  10.20.255.2/30          │              SW-SUCURSAL (2960)
        └──────────────┬───────────────────┘                    │
                       │ 10.20.255.0/30                   PC-SUC-01 10.30.0.10
        ┌──────────────┴───────────────────┐
        │  R-CORE (2911)                   │
        │  Gi0/0 trunk 802.1Q → SW-CORE    │
        │  Gi0/1 10.20.255.1/30            │
        │  Gateways 10.20.{10..90}.1       │
        └──────────────┬───────────────────┘
                       │ trunk 802.1Q (VLAN 10,20,30,40,50,60,70,80,90,999)
        ┌──────────────┴───────────────────┐
        │  SW-CORE (3560-24PS) — solo L2   │  mgmt 10.20.10.6
        └──┬───────────┬───────────┬───────┴────────┐
           │ Fa0/1     │ Fa0/2     │ Fa0/3          │ Fa0/4
    ┌──────┴─────┐ ┌───┴──────┐ ┌──┴────────┐ ┌────┴──────┐
    │ SW-ACC1    │ │ SW-ACC2  │ │ SW-ACC3   │ │ SW-DMZ    │
    │ 10 · 20    │ │40·50·60  │ │70·80·90   │ │ 30        │
    └────────────┘ └──────────┘ └───────────┘ └───────────┘
```

### 2.1 Ubicación lógica de cada host

| VLAN | Red | Gateway (R-CORE) | Switch | Puertos |
|---:|---|---|---|---|
| 10 MANAGEMENT | 10.20.10.0/24 | 10.20.10.1 | SW-ACC1 | Fa0/1 PC-MGMT `.10` |
| 20 CORPORATE | 10.20.20.0/24 | 10.20.20.1 | SW-ACC1 | Fa0/2 SRV-CORP-SVC `.10`, Fa0/3 PC-CORP-01, Fa0/4 PC-CORP-02 |
| 30 DMZ | 10.20.30.0/24 | 10.20.30.1 | SW-DMZ | Fa0/1 SRV-DMZ-WEB `.10`, Fa0/2 SRV-DMZ-APP `.11` |
| 40 ATTACK-LAB | 10.20.40.0/24 | 10.20.40.1 | SW-ACC2 | Fa0/1 PC-ATTACK `.20` |
| 50 TARGET-LAB | 10.20.50.0/24 | 10.20.50.1 | SW-ACC2 | Fa0/2 SRV-TARGET-01 `.20`, Fa0/3 SRV-TARGET-02 `.30`, Fa0/4 SRV-TARGET-03 `.40` |
| 60 SOC | 10.20.60.0/24 | 10.20.60.1 | SW-ACC2 | Fa0/5 SRV-SYSLOG `.10`, Fa0/6 SRV-AAA `.11` |
| 70 IOT | 10.20.70.0/24 | 10.20.70.1 | SW-ACC3 | Fa0/2 IoT-CAM `.20`, Fa0/3 IoT-SENSOR `.21` |
| 80 GUEST | 10.20.80.0/24 | 10.20.80.1 | SW-ACC3 | Fa0/4 AP-GUEST (access), Laptop-GUEST inalámbrico |
| 90 BACKUP | 10.20.90.0/24 | 10.20.90.1 | SW-ACC3 | Fa0/1 SRV-BACKUP `.10` |
| — TRANSIT | 10.20.255.0/30 | — | directo | R-CORE `.1` ↔ ASA `.2` |
| 999 BLACKHOLE | — | — | todos los trunks | VLAN nativa sin hosts |

**Cableado (tabla operativa completa)**

| # | Origen | Puerto | Destino | Puerto | Tipo |
|---:|---|---|---|---|---|
| 1 | R-CORE | Gi0/0 | SW-CORE | Gi0/1 | straight-through (trunk) |
| 2 | SW-CORE | Fa0/1 | SW-ACC1 | Gi0/1 | straight-through (trunk) |
| 3 | SW-CORE | Fa0/2 | SW-ACC2 | Gi0/1 | straight-through (trunk) |
| 4 | SW-CORE | Fa0/3 | SW-ACC3 | Gi0/1 | straight-through (trunk) |
| 5 | SW-CORE | Fa0/4 | SW-DMZ | Gi0/1 | straight-through (trunk) |
| 6 | R-CORE | Gi0/1 | ASA-PERIMETRO | Gi1/1 | straight-through |
| 7 | ASA-PERIMETRO | Gi1/2 | R-EDGE | Gi0/1 | straight-through |
| 8 | R-EDGE | Gi0/0 | R-ISP | Gi0/0 | straight-through (crossover equivalente) |
| 9 | R-ISP | Gi0/1 | SRV-INTERNET | Fa0 | straight-through |
| 10 | R-ISP | Gi0/2 | R-SUCURSAL | Gi0/0 | straight-through |
| 11 | R-SUCURSAL | Gi0/1 | SW-SUCURSAL | Gi0/1 | straight-through |
| 12 | SW-SUCURSAL | Fa0/1 | PC-SUC-01 | Fa0 | straight-through |

> En Packet Tracer 8.x el cable "Automático" elige bien en todos los casos. Si se usa cable
> manual, **router–router y router–ASA requieren cruzado**; switch–host y switch–switch, directo.

---

## 3. Direccionamiento del entorno simulado

### 3.1 Redes internas (idénticas al diseño real)

Ver [`docs/arquitectura/DISENO_VLAN_Y_DIRECCIONAMIENTO.md`](../../docs/arquitectura/DISENO_VLAN_Y_DIRECCIONAMIENTO.md).
Se conserva `10.20.0.0/16` con `/24` por VLAN y gateway `.1`.

### 3.2 Redes nuevas (solo simulación)

| Red | Uso | Extremos | Notas |
|---|---|---|---|
| `10.20.255.0/30` | Tránsito R-CORE ↔ ASA | `.1` R-CORE, `.2` ASA | Evita usar una VLAN de datos como enlace |
| `198.51.100.0/30` | Tránsito ASA ↔ R-EDGE | `.1` R-EDGE, `.2` ASA | Rango TEST-NET-2 (RFC 5737), documentación |
| `200.1.1.0/30` | Enlace R-EDGE ↔ R-ISP | `.1` R-ISP, `.2` R-EDGE | IP pública del sitio central |
| `200.1.1.8/30` | Enlace R-SUCURSAL ↔ R-ISP | `.9` R-ISP, `.10` R-SUCURSAL | IP pública de la sede remota |
| `203.0.113.0/24` | "Internet" simulado | `.1` R-ISP, `.10` SRV-INTERNET | Rango TEST-NET-3 (RFC 5737) |
| `10.30.0.0/24` | LAN de la sede remota | `.1` R-SUCURSAL, `.10` PC-SUC-01 | Sustituye a la VM en OCI |
| `10.99.0.0/30` | Túnel GRE | `.1` R-EDGE, `.2` R-SUCURSAL | Direccionamiento del túnel |

> **Por qué rangos RFC 5737 para lo público:** `192.0.2.0/24`, `198.51.100.0/24` y
> `203.0.113.0/24` están reservados para documentación. Nunca pertenecen a un tercero real,
> así que publicar un servicio en ellos en un simulador no invade espacio de direcciones ajeno.

### 3.3 Publicación de servicios (NAT estático en R-EDGE)

| Servicio | IP pública:puerto | IP privada:puerto |
|---|---|---|
| Portal web de la DMZ (HTTP) | `200.1.1.2:8080` | `10.20.30.10:80` |
| Portal web de la DMZ (HTTPS) | `200.1.1.2:8443` | `10.20.30.10:443` |

Nada de TARGET-LAB se publica. El NAT/PAT de salida es dinámico (`overload`) sobre `Gi0/0`.

> **Decisión:** el NAT vive en **R-EDGE**, no en el ASA. Motivo: en IOS es una sola línea
> verificable (`show ip nat translations`) y permite demostrar *NAT exemption* para el tráfico
> del túnel con una ACL estándar, operación que en PT es más frágil dentro del ASA.
> El ASA queda como firewall puro (ACL + inspección de estado), que es su papel real.

---

## 4. Política aplicada y dónde vive cada control

| Control | Dispositivo | Mecanismo | Evidencia |
|---|---|---|---|
| Aislamiento inter-VLAN | R-CORE | ACL extendida `ACL-<VLAN>` en cada subinterfaz (`in`) | `show ip access-lists`, contadores |
| Aislamiento en el plano L2 | SW-CORE / accesos | Trunks con VLAN nativa 999 y `allowed vlan` explícita | `show interfaces trunk` |
| Filtrado de perímetro | ASA-PERIMETRO | `OUTSIDE-IN` / `INSIDE-OUT` | `show access-list`, `show conn` |
| Filtrado de salida (egress) | R-EDGE | `ACL-EGRESS` en `Gi0/1` | `show ip access-lists ACL-EGRESS` |
| NAT y publicación | R-EDGE | `ip nat inside source` (PAT + estático) | `show ip nat translations` |
| Registro centralizado | Todos → SRV-SYSLOG | `logging host 10.20.60.10` | Syslog del servidor |
| Control de acceso administrativo | R-CORE, SW-CORE, ASA | SSH v2 + `enable secret` | `show users`, `show ssh` |
| Enlace híbrido | R-EDGE ↔ R-SUCURSAL | GRE (+IPsec opcional) | `show interface tunnel0`, `ping` |

### 4.1 Orden de evaluación (importante)

1. **R-CORE**: la ACL de la VLAN de origen decide si el paquete puede ir a otra VLAN o a Internet.
2. **ASA**: solo ve tráfico que cruza el perímetro; su ACL `OUTSIDE-IN` filtra lo entrante.
3. **R-EDGE**: `ACL-EGRESS` limita qué sale a Internet; el NAT decide si se traduce.

Un paquete de CORPORATE a TARGET-LAB se descarta en el paso 1 y **no llega** al ASA. Eso es
correcto: el firewall distribuido en el núcleo evita enviar tráfico innecesario al perímetro.

### 4.2 Matriz de flujos simulada

Es la misma de [`docs/arquitectura/POLITICAS_FIREWALL.md`](../../docs/arquitectura/POLITICAS_FIREWALL.md),
con dos salvedades:

1. **No existe SOC con correlación**: la telemetría se reduce a syslog (514/udp) desde las
   VLAN 20, 30, 40 y 50 hacia `10.20.60.10`.
2. **Se agrega la sede remota** `10.30.0.0/24` (sustituto de la nube): solo MGMT y CORPORATE
   pueden alcanzarla (`permit ip … 10.30.0.0 0.0.0.255` antes del bloqueo de RFC1918). El
   resto de las VLAN la tiene denegada por la misma regla que bloquea lo privado, y el
   tráfico hacia ella **no se traduce** en NAT (viaja dentro del túnel).

---

## 5. Servicios simulados

| Servidor | IP | Servicios activos | Configuración |
|---|---|---|---|
| SRV-CORP-SVC | 10.20.20.10 | DHCP (4 ámbitos), DNS (`sentinel.lab`), HTTP | [`configs/servidores.md`](configs/servidores.md) §1 |
| SRV-DMZ-WEB | 10.20.30.10 | HTTP (:80), HTTPS (:443) | §2 |
| SRV-DMZ-APP | 10.20.30.11 | HTTP (:8080) | §2 |
| SRV-SYSLOG | 10.20.60.10 | Syslog, NTP, TFTP | §3 |
| SRV-AAA | 10.20.60.11 | AAA/RADIUS (opcional) | §4 |
| SRV-BACKUP | 10.20.90.10 | FTP, TFTP | §5 |
| SRV-INTERNET | 203.0.113.10 | HTTP (`www.sentinel-demo.com`), DNS público | §6 |
| SRV-TARGET-01 | 10.20.50.20 | HTTP (:80) y (:8080) | §7 |
| SRV-TARGET-02 | 10.20.50.30 | FTP (:21), Telnet (:23) | §7 |
| SRV-TARGET-03 | 10.20.50.40 | SSH (:22), HTTP (:80) | §7 |

> Los "objetivos" en PT son servidores con servicios legítimos mal configurados (Telnet activo,
> FTP anónimo, credenciales débiles). No son vulnerabilidades explotables: PT no ejecuta
> exploits. Lo que se demuestra es **quién puede alcanzarlos**, no cómo comprometerlos.

---

## 6. Convenciones de nombres

| Prefijo | Significado | Ejemplo |
|---|---|---|
| `R-` | Router | `R-CORE`, `R-EDGE`, `R-ISP`, `R-SUCURSAL` |
| `SW-` | Switch | `SW-CORE`, `SW-ACC1`, `SW-DMZ` |
| `ASA-` | Firewall | `ASA-PERIMETRO` |
| `SRV-` | Servidor | `SRV-SYSLOG` |
| `PC-` | Estación | `PC-CORP-01` |
| `IoT-` | Dispositivo IoT | `IoT-CAM` |
| `AP-` | Punto de acceso | `AP-GUEST` |

**Descripciones obligatorias:** toda interfaz configurada lleva `description` con el destino
(`TRUNK -> SW-CORE`, `VLAN40-ATTACK`). Sin descripción, el archivo no se acepta como entregable:
es lo que permite auditar el diseño seis meses después.

---

## 7. Limitaciones declaradas de la simulación

| Limitación | Efecto | Cómo se declara en el informe |
|---|---|---|
| PT no ejecuta pfSense, Wazuh, Suricata ni Shuffle | No hay correlación real ni firmas | [Limitación] — se cubre en el anexo de laboratorio real |
| PT no ejecuta exploits ni escáneres | Los escenarios 1, 2, 4 y 5 son parciales | [Limitación] con la parte demostrable ejecutada |
| El "Internet" es un router y un servidor | No hay DNS recursivo ni rutas BGP | [Limitación] — DNS resuelve solo registros locales |
| Las ACL no son stateful en el router | Se usan reglas `established` para el retorno | Decisión documentada (PT-05) |
| El ASA de PT no soporta todo ASA OS | Sin módulo IPS, sin clustering | Se usa como firewall de perímetro, su papel mínimo |
| Aproximación de rendimiento | Los enlaces son ideales | No se reportan métricas de throughput |

Ninguna de estas limitaciones invalida el objetivo académico: **segmentación, política,
enrutamiento, NAT y evidencia de intentos** son reales dentro del simulador.

---

## 8. Trazabilidad

| Documento del proyecto | Cómo se refleja en PT |
|---|---|
| 9 VLAN y direccionamiento | Subinterfaces `Gi0/0.10` … `Gi0/0.90` |
| Matriz de flujos | `ACL-MGMT`, `ACL-CORP`, `ACL-DMZ`, `ACL-ATTACK-*`, `ACL-TARGET`, `ACL-SOC`, `ACL-IOT`, `ACL-GUEST`, `ACL-BACKUP` |
| Escenario de ataque en VLAN separadas (ADR-002) | PC-ATTACK en VLAN 40, objetivos en VLAN 50 |
| TARGET sin Internet ni DNS (ADR-007) | `ACL-TARGET` termina en `deny ip any any log` |
| SOC como activo valioso | VLAN 60 solo acepta telemetría; no inicia hacia otros segmentos |
| Nube / híbrido | R-SUCURSAL + túnel GRE |
| Plan de implementación, semana 2 | Este paquete completo |
