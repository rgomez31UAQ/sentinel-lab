# Políticas de firewall y matriz de flujos

**Dispositivo:** pfSense CE
**Principio:** denegar por defecto; permitir solo flujos documentados.
**Evaluación:** las reglas se evalúan de arriba hacia abajo, *first match wins*.

---

## 1. Matriz de comunicación entre VLANs

Leyenda: **P** = permitido · **D** = denegado · **L** = permitido y registrado (log) · **—** = no aplica / misma VLAN

| Origen ↓ / Destino → | MGMT | CORP | DMZ | ATTACK | TARGET | SOC | IOT | GUEST | BACKUP | WAN |
|---|---|---|---|---|---|---|---|---|---|---|
| **MGMT** (10) | — | L | L | D | D | L | D | D | L | L |
| **CORP** (20) | D | — | L | D | D | D | D | D | D | L |
| **DMZ** (30) | D | D | — | D | D | L* | D | D | D | L** |
| **ATTACK** (40) | D | D | D | — | L*** | D | D | D | D | L**** |
| **TARGET** (50) | D | D | D | L | — | L* | D | D | D | **D** |
| **SOC** (60) | L | D | D | D | D | — | D | D | D | L** |
| **IOT** (70) | D | D | D | D | D | D | — | D | D | L* |
| **GUEST** (80) | D | D | D | D | D | D | D | — | D | L* |
| **BACKUP** (90) | D | D | D | D | D | D | D | D | — | D |

\* Solo puertos específicos (ver §2).
\** Solo actualizaciones (80/443 a repositorios) y NTP.
\*** Solo los puertos del escenario activo, definidos en la matriz de pruebas.
\**** Solo a repositorios y servidores de actualización autorizados; nunca a la nube del proyecto.

### Corolarios de la matriz

1. **No existe camino a BACKUP** salvo desde MGMT.
2. **TARGET-LAB no tiene salida a WAN**, ni siquiera DNS.
3. **ATTACK-LAB no alcanza el SOC, MGMT ni CORPORATE**: aunque la máquina atacante se
   comprometa, no obtiene la red interna.
4. **GUEST e IOT** solo salen a Internet.
5. **DMZ no inicia hacia CORPORATE**: no hay pivoteo desde un servicio expuesto.

---

## 2. Reglas detalladas por interfaz

### 2.1 WAN

| # | Acción | Proto | Origen | Destino | Puerto | Descripción |
|---:|---|---|---|---|---|---|
| 1 | Block | any | any | any | any | Bloqueo por defecto (implícito, se deja explícito y con log) |
| 2 | Pass | TCP | any | `WAN address` | 51820 | WireGuard (si el túnel se termina en pfSense) |
| 3 | Pass | TCP | any | DMZ `.10` | 443 | Publicación del reverse proxy (solo en fase cloud) |

> **No** se publica nada de TARGET-LAB. No se abre RDP, SSH ni VNC desde WAN.

### 2.2 MGMT (VLAN 10)

| # | Acción | Proto | Origen | Destino | Puerto | Descripción |
|---:|---|---|---|---|---|---|
| 1 | Pass | TCP | MGMT net | `LAN address` | 443 | Administración de pfSense |
| 2 | Pass | TCP | MGMT net | SOC `.10` | 443 | Dashboard Wazuh |
| 3 | Pass | TCP | MGMT net | SOC `.20` | 3001 | Administración de Shuffle |
| 4 | Pass | TCP | MGMT net | BACKUP `.10` | 22, 873 | Respaldo |
| 5 | Pass | TCP | MGMT net | CORP net | 22 | Acceso administrativo a clientes |
| 6 | Pass | TCP | MGMT net | any | 80, 443, 53 | Actualizaciones e Internet |
| 7 | Block | any | MGMT net | ATTACK net, TARGET net | any | Sin acceso a los laboratorios desde administración |
| 8 | Block | any | any | MGMT net | any | Nadie inicia hacia MGMT |
| 9 | Block | any | any | any | any | Denegar y registrar |

> La regla 8 se implementa como "block all" al final de la interfaz MGMT, no como regla
> desde otras interfaces: en pfSense las reglas se aplican por interfaz de *entrada*.

### 2.3 CORPORATE (VLAN 20)

| # | Acción | Proto | Origen | Destino | Puerto | Descripción |
|---:|---|---|---|---|---|---|
| 1 | Pass | TCP | CORP net | DMZ net | 80, 443 | Servicios publicados |
| 2 | Pass | UDP/TCP | CORP net | `LAN address` | 53 | DNS interno |
| 3 | Pass | UDP | CORP net | `LAN address` | 123 | NTP |
| 4 | Pass | TCP | CORP net | any | 80, 443 | Internet |
| 5 | Block | any | CORP net | RFC1918 (excepto DMZ y DNS/NTP) | any | Aislamiento interno |
| 6 | Block | any | any | any | any | Denegar y registrar |

### 2.4 DMZ (VLAN 30)

| # | Acción | Proto | Origen | Destino | Puerto | Descripción |
|---:|---|---|---|---|---|---|
| 1 | Pass | TCP | DMZ net | SOC `.10` | 1514, 1515 | Agente Wazuh |
| 2 | Pass | TCP | DMZ net | any | 80, 443 | Actualizaciones |
| 3 | Pass | UDP | DMZ net | any | 123 | NTP |
| 4 | Block | any | DMZ net | CORP net, MGMT net, BACKUP net | any | Sin pivoteo |
| 5 | Block | any | DMZ net | ATTACK net, TARGET net | any | Sin acceso a laboratorios |
| 6 | Block | any | any | any | any | Denegar y registrar |

### 2.5 ATTACK-LAB (VLAN 40)

| # | Acción | Proto | Origen | Destino | Puerto | Descripción |
|---:|---|---|---|---|---|---|
| 1 | Pass | TCP | ATTACK net | TARGET `.20` | 3000, 80, 443 | Juice Shop |
| 2 | Pass | TCP/UDP | ATTACK net | TARGET `.30` | 21,22,23,80,139,445,3306,5432,8180 | Metasploitable 2 (por escenario) |
| 3 | Pass | ICMP | ATTACK net | TARGET net | — | Diagnóstico |
| 4 | Pass | TCP | ATTACK net | any | 80, 443 | Actualización de herramientas |
| 5 | Block | any | ATTACK net | MGMT, CORP, DMZ, SOC, BACKUP, IOT, GUEST | any | Aislamiento total |
| 6 | Block | any | any | any | any | Denegar y registrar |

> Las reglas 1 y 2 se habilitan **solo durante el escenario** (ventana de prueba). Fuera de
> ella, se dejan deshabilitadas. Así se demuestra control de cambio, no una apertura permanente.

### 2.6 TARGET-LAB (VLAN 50)

| # | Acción | Proto | Origen | Destino | Puerto | Descripción |
|---:|---|---|---|---|---|---|
| 1 | Pass | TCP | TARGET net | SOC `.10` | 1514, 1515 | Agente Wazuh (saliente) |
| 2 | Pass | UDP | TARGET net | SOC `.10` | 514 | Syslog (saliente) |
| 3 | Block | any | TARGET net | any | any | **Sin Internet, sin DNS, sin otras VLAN** |
| 4 | Block | any | any | any | any | Denegar y registrar |

> Aquí el orden importa: las reglas 1 y 2 son *pass* antes del bloqueo total. Cualquier
> apertura futura debe insertarse **antes** de la regla 3 y justificarse.

### 2.7 SOC-MONITORING (VLAN 60)

| # | Acción | Proto | Origen | Destino | Puerto | Descripción |
|---:|---|---|---|---|---|---|
| 1 | Pass | TCP | any | SOC `.10` | 1514, 1515 | Recepción de agentes |
| 2 | Pass | UDP | any | SOC `.10` | 514 | Syslog |
| 3 | Pass | TCP | MGMT net | SOC net | 443, 3001 | Administración del SOC |
| 4 | Pass | TCP | SOC net | MGMT net | 22 | Solo hacia el jump host |
| 5 | Pass | TCP | SOC net | any | 80, 443 | Actualizaciones |
| 6 | Block | any | SOC net | ATTACK, TARGET, CORP, DMZ, IOT, GUEST | any | El SOC no inicia hacia segmentos |
| 7 | Block | any | any | any | any | Denegar y registrar |

### 2.8 IOT (VLAN 70) y GUEST (VLAN 80)

| # | Acción | Proto | Origen | Destino | Puerto | Descripción |
|---:|---|---|---|---|---|---|
| 1 | Pass | UDP/TCP | VLAN net | `LAN address` | 53 | DNS (resolver interno) |
| 2 | Pass | TCP | VLAN net | any | 80, 443 | Internet |
| 3 | Block | any | VLAN net | RFC1918 completo | any | Aislamiento de todo lo privado |
| 4 | Block | any | any | any | any | Denegar y registrar |

### 2.9 BACKUP (VLAN 90)

| # | Acción | Proto | Origen | Destino | Puerto | Descripción |
|---:|---|---|---|---|---|---|
| 1 | Pass | TCP | MGMT net | BACKUP net | 22, 873 | Administración y rsync |
| 2 | Block | any | BACKUP net | any | any | El respaldo no inicia conexiones |
| 3 | Block | any | any | any | any | Denegar y registrar |

---

## 3. Alias recomendados

| Alias | Contenido | Uso |
|---|---|---|
| `RFC1918` | 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16 | Bloqueo genérico de redes privadas |
| `LAB_NETS` | Las 9 VLAN del proyecto | Reglas de aislamiento |
| `SOC_HOSTS` | 10.20.60.10, 10.20.60.20 | Destinos de telemetría |
| `TARGET_HOSTS` | 10.20.50.20, .30, .40 | Objetivos por escenario |
| `MGMT_NET` | 10.20.10.0/24 | Origen administrativo |

**Ventaja de los alias:** agregar una VLAN nueva requiere editar un alias, no 9 reglas.

---

## 4. Registro y auditoría

| Elemento | Configuración |
|---|---|
| Log en todas las reglas de bloqueo | Sí, obligatorio |
| Log en reglas de permiso sensibles | Sí (ATTACK→TARGET, MGMT→SOC) |
| Destino de logs | Syslog remoto a `soc-wazuh` (514/udp) |
| Retención | 90 días en el SIEM (ajustable por espacio) |
| Revisión | Semanal, documentada en el registro de cambios |

---

## 5. Pruebas de la política

| Prueba | Comando | Resultado esperado |
|---|---|---|
| GUEST no alcanza CORPORATE | `ping 10.20.20.10` desde GUEST | 100% pérdida |
| TARGET sin Internet | `curl https://example.com` desde TARGET | Timeout / rechazo |
| TARGET sin DNS | `dig google.com @10.20.50.1` | Sin respuesta |
| ATTACK no alcanza MGMT | `nmap -p22 10.20.10.10` desde ATTACK | Filtrado |
| DMZ no pivota a CORP | `nc -vz 10.20.20.10 22` desde DMZ | Rechazado |
| BACKUP solo desde MGMT | `ssh 10.20.90.10` desde CORP | Rechazado |
| SOC recibe telemetría | `nc -vz 10.20.60.10 1514` desde TARGET | Abierto |
| Internet sí funciona en CORP | `curl -I https://example.com` | 200/301 |

Cada prueba se registra en `docs/pruebas/MATRIZ_PRUEBAS.md` con fecha, evidencia y resultado real.

---

## 6. Riesgos de la política

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Regla `pass any` al final de una interfaz | Anula los bloqueos previos | Revisión de orden antes de aplicar; prueba negativa obligatoria |
| Olvidar el log en bloqueos | Sin evidencia de intento | Checklist de aplicación |
| Abrir ATTACK→TARGET de forma permanente | Laboratorio siempre "armado" | Reglas deshabilitadas fuera de escenario |
| Regla de TARGET insertada después del bloqueo | El agente no reporta | Orden documentado y verificado |
| Cambios sin respaldo | Pérdida de configuración | Exportar config antes de cada cambio |
