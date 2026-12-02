# Configuración de los servidores simulados (interfaz gráfica de Packet Tracer)

Packet Tracer **no** configura los servidores por CLI: se hace en las pestañas
*Config* y *Services* del dispositivo. Esta es la tabla exacta de valores.
Cada servidor se conecta como se indica en
[`DISENO_PT.md`](../DISENO_PT.md) §2 y lleva `description` en su interfaz cuando aplique.

> Los nombres de servicio varían ligeramente entre versiones de PT. Si un campo no
> aparece, se deja el valor por defecto. La columna **Verificación** dice cómo
> comprobar que quedó bien desde otro equipo.

---

## §1 SRV-CORP-SVC — `10.20.20.10` (VLAN 20)

Servidor de servicios internos: DHCP, DNS y portal interno.

**Pestaña Config**

| Campo | Valor |
|---|---|
| Gateway | `10.20.20.1` |
| DNS Server | `10.20.20.10` |
| IP Configuration | Static |
| IP Address | `10.20.20.10` |
| Subnet Mask | `255.255.255.0` |

**Pestaña Services → DHCP**

| Ámbito | Pool Name | Default Gateway | DNS Server | Start IP | Subnet Mask | Máx. usuarios |
|---|---|---|---|---|---|---|
| VLAN 20 | `POOL-CORP` | `10.20.20.1` | `10.20.20.10` | `10.20.20.100` | `255.255.255.0` | 100 |
| VLAN 40 | `POOL-ATTACK` | `10.20.40.1` | `10.20.20.10` | `10.20.40.100` | `255.255.255.0` | 51 |
| VLAN 70 | `POOL-IOT` | `10.20.70.1` | `10.20.20.10` | `10.20.70.100` | `255.255.255.0` | 51 |
| VLAN 80 | `POOL-GUEST` | `10.20.80.1` | `10.20.20.10` | `10.20.80.100` | `255.255.255.0` | 100 |

> Los tres últimos ámbitos se alcanzan con `ip helper-address 10.20.20.10` en
> R-CORE (ver `R-CORE.cfg`). VLAN 20 no necesita relay: el servidor está en
> el mismo dominio de broadcast.

**Pestaña Services → DNS**

| Nombre | Tipo | Dirección |
|---|---|---|
| `r-core.sentinel.lab` | A Record | `10.20.10.1` |
| `sw-core.sentinel.lab` | A Record | `10.20.10.6` |
| `sw-acc1.sentinel.lab` | A Record | `10.20.10.7` |
| `sw-acc2.sentinel.lab` | A Record | `10.20.10.8` |
| `sw-acc3.sentinel.lab` | A Record | `10.20.10.9` |
| `sw-dmz.sentinel.lab` | A Record | `10.20.10.11` |
| `dhcp.sentinel.lab` | A Record | `10.20.20.10` |
| `web.sentinel.lab` | A Record | `10.20.30.10` |
| `app.sentinel.lab` | A Record | `10.20.30.11` |
| `syslog.sentinel.lab` | A Record | `10.20.60.10` |
| `aaa.sentinel.lab` | A Record | `10.20.60.11` |
| `backup.sentinel.lab` | A Record | `10.20.90.10` |
| `www.sentinel-demo.com` | A Record | `203.0.113.10` |

**Registro AAAA** — no se configura: el laboratorio es IPv4. Se declara como limitación.

**Pestaña Services → HTTP**

- Servicio: **ON**
- Archivo: `index.html` propio (portada del proyecto, sin datos personales).

**Verificación**

| Prueba | Desde | Comando | Resultado esperado |
|---|---|---|---|
| DNS responde | PC-MGMT | `nslookup web.sentinel.lab` | `10.20.30.10` |
| DHCP entrega | PC-CORP-01 | `ipconfig /renew` | IP `10.20.20.10x`, gw `.1` |
| HTTP interno | PC-CORP-01 | navegador `http://web.sentinel.lab` | Portada del proyecto |

---

## §2 SRV-DMZ-WEB — `10.20.30.10` (VLAN 30) y SRV-DMZ-APP — `10.20.30.11`

**SRV-DMZ-WEB**

| Campo | Valor |
|---|---|
| Gateway | `10.20.30.1` |
| DNS | `10.20.20.10` |
| IP Address | `10.20.30.10` |
| Máscara | `255.255.255.0` |
| HTTP | ON — `index.html` (portal publicado) |
| HTTPS | ON — `index.html` (mismo contenido) |

**SRV-DMZ-APP**

| Campo | Valor |
|---|---|
| Gateway | `10.20.30.1` |
| DNS | `10.20.20.10` |
| IP Address | `10.20.30.11` |
| Máscara | `255.255.255.0` |
| HTTP | ON — puerto **8080** (`index.html` de la aplicacion de demostracion) |

**Verificación**

| Prueba | Desde | Comando | Resultado esperado |
|---|---|---|---|
| Publicacion HTTP | SRV-INTERNET | navegador `http://200.1.1.2:8080` | Portada de la DMZ (NAT en R-EDGE) |
| Publicacion HTTPS | SRV-INTERNET | navegador `https://200.1.1.2:8443` | Portada de la DMZ |
| Sin pivoteo | SRV-DMZ-WEB | desde su consola `ping 10.20.20.10` | Falla (ACL-DMZ) |
| Publicacion no desde TARGET | SRV-TARGET-01 | `curl http://200.1.1.2:8080` | Falla (sin salida) |

---

## §3 SRV-SYSLOG — `10.20.60.10` (VLAN 60)

Colector central. Sustituye a Wazuh (ADR-013).

| Campo | Valor |
|---|---|
| Gateway | `10.20.60.1` |
| DNS | `10.20.20.10` |
| IP Address | `10.20.60.10` |
| Máscara | `255.255.255.0` |
| Services → Syslog | **ON** |
| Services → NTP | **ON** (`10.20.60.10`) |
| Services → TFTP | **ON** (para respaldos de configuración) |

**Verificación**

| Prueba | Desde | Comando | Resultado esperado |
|---|---|---|---|
| Syslog recibe | PC-ATTACK | `ping 10.20.50.20` (con la ACL de escenario) | El servidor muestra las entradas de R-CORE |
| NTP sincroniza | R-CORE | `show ntp status` | `synchronized` |
| Evidencia | — | Pestaña *Services → Syslog* | Lista con hora y dirección de origen |

---

## §4 SRV-AAA — `10.20.60.11` (VLAN 60, opcional)

| Campo | Valor |
|---|---|
| Gateway | `10.20.60.1` |
| DNS | `10.20.20.10` |
| IP Address | `10.20.60.11` |
| Máscara | `255.255.255.0` |
| Services → AAA | **ON** |
| Usuario | `netadmin` / `Sentinel2026!` (solo del laboratorio) |

Configuración en R-CORE (opcional, si se usa AAA):

```text
aaa new-model
radius server SRV-AAA
 address ipv4 10.20.60.11 auth-port 1645 acct-port 1646
 key Sentinel2026!
aaa authentication login default group radius local
aaa authorization exec default group radius local
```

> Si PT no acepta este bloque, se deja la autenticacion local (`login local`), que ya
> esta en las configuraciones. El AAA es una mejora, no un requisito de la rubrica.

---

## §5 SRV-BACKUP — `10.20.90.10` (VLAN 90)

| Campo | Valor |
|---|---|
| Gateway | `10.20.90.1` |
| DNS | `10.20.20.10` |
| IP Address | `10.20.90.10` |
| Máscara | `255.255.255.0` |
| Services → FTP | **ON** — usuario `backup` / `Backup2026!` |
| Services → TFTP | **ON** |

Respaldo real de configuración desde los equipos:

```text
R-CORE# copy running-config tftp:
Address or name of remote host []? 10.20.90.10
Destination filename [r-core-confg]? R-CORE-2026-12-02.cfg
```

**Verificación:** el archivo aparece en la pestaña *Services → TFTP* del servidor.
Solo MGMT puede hacerlo (ACL-MGMT y ACL-BACKUP del R-CORE lo demuestran).

---

## §6 SRV-INTERNET — `203.0.113.10` (fuera de la empresa)

| Campo | Valor |
|---|---|
| Gateway | `203.0.113.1` |
| DNS | `8.8.8.8` |
| IP Address | `203.0.113.10` |
| Máscara | `255.255.255.0` |
| Services → HTTP | **ON** — `index.html` "Internet simulado" |
| Services → DNS | **ON** — registro `www.sentinel-demo.com` → `203.0.113.10` |

> Este servidor **no** pertenece a la empresa: es el extremo de Internet que permite
> demostrar la publicacion de la DMZ y la salida. No debe tener rutas hacia `10.20.0.0/16`.

**Verificación**

| Prueba | Desde | Comando | Resultado esperado |
|---|---|---|---|
| Internet funciona | PC-CORP-01 | `ping 203.0.113.10` | Respuesta (via PAT) |
| Publicacion | SRV-INTERNET | navegador `http://200.1.1.2:8080` | Portada de la DMZ |
| Sin acceso privado | SRV-INTERNET | `ping 10.20.20.10` | Falla (no hay ruta) |

---

## §7 Objetivos vulnerables (VLAN 50)

No son "servidores del proyecto": son objetivos de practica con servicios legítimos mal
configurados. **No** se les instala nada fuera de lo que trae PT.

| Equipo | IP | Servicios activos (GUI) | Debilidad deliberada | Prueba que lo usa |
|---|---|---|---|---|
| SRV-TARGET-01 | `10.20.50.20` | HTTP **ON** (:80 y :8080) | Version y banner por defecto | Escenario 2 (solo alcanzabilidad) |
| SRV-TARGET-02 | `10.20.50.30` | FTP **ON** (:21, usuario anonimo), Telnet **ON** (:23) | Protocolos en claro | Escenario 3 (auditoria de autenticacion) |
| SRV-TARGET-03 | `10.20.50.40` | SSH **ON** (:22), HTTP **ON** | Credenciales debiles `admin/admin` | Escenario 4 (configuracion insegura) |

**Ninguno tiene salida a Internet ni DNS** (ACL-TARGET). Eso es requisito de contencion
(ADR-007), no una optimizacion.

---

## §8 Errores frecuentes al configurar los servidores

| Sintoma | Causa habitual | Correccion |
|---|---|---|
| PC no obtiene IP | El ambito DHCP tiene gateway vacio | Escribir el gateway `10.20.X.1` |
| PC obtiene IP pero no resuelve nombres | DNS del ambito vacio o mal escrito | `10.20.20.10` |
| Navegador no abre el portal | Servicio HTTP apagado en el servidor | Activar *Services → HTTP* |
| DHCP no funciona en VLAN 40/70/80 | Falta `ip helper-address` en R-CORE | Revisar `R-CORE.cfg` |
| `nslookup` falla solo en VLAN 80 | GUEST tiene permitido DNS pero no el resto | Normal: es el diseno |
| Syslog vacio | Los equipos no tienen `logging host` | Revisar configuracion de cada equipo |
| El servidor "reinicia" su configuracion | Se guardo sin *Save* en PT | Guardar el `.pkt` al cerrar |
