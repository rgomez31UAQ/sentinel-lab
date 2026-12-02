# Diseño de reglas y despliegue de Wazuh

**Versión:** 1.0
**Instalación:** all-in-one (manager + indexer + dashboard) en `soc-wazuh` (10.20.60.10).

---

## 1. Dimensionamiento del servicio

| Componente | RAM reservada | Disco |
|---|---:|---:|
| `wazuh-manager` | 2 GB | 20 GB |
| `wazuh-indexer` | 3 GB | 80 GB |
| `wazuh-dashboard` | 1 GB | 10 GB |
| Sistema | 1 GB | 10 GB |
| **Total** | **7 GB** | **120 GB** |

Ajuste de JVM del indexer: `-Xms2g -Xmx2g` (no más de la mitad de la RAM asignada a la VM).

---

## 2. Fuentes de telemetría

| Fuente | Método | Puerto | Decoder |
|---|---|---|---|
| Agente Linux (targets, SOC) | `wazuh-agent` TCP | 1514 | nativo |
| Suricata (EVE JSON) | Colector propio → syslog/archivo | 514 / archivo | `suricata` (built-in) |
| pfSense | Syslog remoto | 514 | `pfSense` / `firewall` |
| Enrolamiento | `authd` | 1515 | — |

**Filtro en el borde (obligatorio):** al SIEM solo llegan `event_type=alert` de Suricata y
eventos de firewall relevantes. Enviar todo el tráfico DNS/HTTP agota el disco.

---

## 3. Estructura de reglas

```
/var/ossec/etc/rules/local_rules.xml
```

| Rango | Uso |
|---|---|
| 100000–100099 | Infraestructura del laboratorio |
| 100100–100199 | Reconocimiento |
| 100200–100299 | Acceso / autenticación |
| 100300–100399 | Escalamiento y persistencia |
| 100400–100499 | Impacto |
| 100500–100599 | Correlación |
| 100600–100699 | Salud del SOC |

**Regla:** nunca reutilizar IDs de reglas oficiales de Wazuh. Todo ID propio empieza en 100000.

---

## 4. Reglas mínimas de la primera entrega

### 4.1 Detección de escaneo (red)

```xml
<group name="sentinel,recon,suricata,">
  <rule id="100100" level="6">
    <decoded_as>json</decoded_as>
    <field name="event_type">alert</field>
    <field name="alert.category">Attempted Information Leak</field>
    <description>Suricata: posible reconocimiento de red</description>
    <mitre><id>T1046</id></mitre>
    <group>network_scan,</group>
  </rule>
</group>
```

> Ajustar `alert.category` a las firmas reales observadas en el laboratorio; se valida con
> el Escenario 5 antes de darla por buena.

### 4.2 Fuerza bruta SSH (host)

```xml
<group name="sentinel,authentication,">
  <rule id="100200" level="5" frequency="10" timeframe="120">
    <if_matched_sid>5760</if_matched_sid>
    <same_source_ip />
    <description>Múltiples fallos SSH desde la misma IP</description>
    <mitre><id>T1110.001</id></mitre>
    <group>authentication_failures,</group>
  </rule>
</group>
```

### 4.3 Correlación: fuerza bruta exitosa

```xml
<group name="sentinel,correlation,">
  <rule id="100501" level="12">
    <if_sid>100200</if_sid>
    <if_matched_sid>5715</if_matched_sid>
    <same_source_ip />
    <description>Posible fuerza bruta SSH exitosa desde $(srcip)</description>
    <mitre><id>T1110</id></mitre>
    <group>attack_success,</group>
  </rule>
</group>
```

**Nota técnica:** `if_matched_sid` en la misma regla requiere validación en la versión
instalada. Si no funciona como se espera, la alternativa es una regla con `frequency` sobre
la señal de éxito y una ventana temporal, o mover la correlación al SOAR (patrón de R5).
Verificar en la Semana 7, no asumir.

### 4.4 Cambio de integridad (FIM)

La regla 550 de Wazuh ya cubre el cambio de checksum. Se añade contexto:

```xml
<group name="sentinel,fim,">
  <rule id="100300" level="7">
    <if_sid>550</if_sid>
    <match>/etc/</match>
    <description>Cambio en archivo crítico de configuración</description>
    <mitre><id>T1565.001</id></mitre>
  </rule>
</group>
```

### 4.5 Salud del SOC

```xml
<group name="sentinel,health,">
  <rule id="100600" level="10" frequency="1" timeframe="600">
    <if_matched_sid>100601</if_matched_sid>
    <description>Agente sin heartbeat pero con tráfico de red: posible manipulacion</description>
    <group>agent_tamper,</group>
  </rule>
</group>
```

La regla 100601 (agente inactivo) debe crearse con la sintaxis exacta que reporte la versión
instalada; se ajusta con evidencia del Escenario 6.

---

## 5. Configuración del agente

Plantilla en `configs/wazuh/ossec-agent.conf.example`:

| Bloque | Configuración |
|---|---|
| `<client>` | Servidor 10.20.60.10:1514 TCP, enrolamiento activo |
| `<syscheck>` | `/etc`, `/bin`, `/sbin`, `/usr/bin`, `/usr/sbin`, `/boot` en tiempo real |
| `<ignore>` | `/etc/mtab`, `/etc/hosts.deny`, `/etc/adjtime`, `/var/log/*.gz` |
| `<localfile>` | `/var/log/auth.log`, `/var/log/syslog` |
| `<active-response>` | Deshabilitado en fase 1 |

**Exclusiones:** sin ellas, FIM genera miles de alertas de ruido y el SIEM deja de ser útil.

---

## 6. Supresiones y tuning

| Ruido | Tratamiento |
|---|---|
| `systemd` reescribiendo logs | Excluir `/run` y `/var/log/journal` |
| Actualizaciones que cambian binarios | Ventana de mantenimiento documentada; alerta suprimida |
| Paquetes de apt | Regla de baja severidad para `/var/lib/dpkg` |
| DNS interno repetitivo | No enviar consultas DNS al SIEM |

**Regla:** toda supresión se documenta con motivo y fecha; nunca se silencia una regla sin registro.

---

## 7. Retención

| Índice | Retención | Tamaño estimado |
|---|---|---|
| `wazuh-alerts-*` | 90 días | 15–25 GB |
| `wazuh-archives-*` | 15 días (solo durante investigación) | variable |
| `wazuh-statistics-*` | 30 días | < 1 GB |
| `wazuh-monitoring-*` | 30 días | < 1 GB |

**Control:** alerta al 80% de uso de disco del indexer.

---

## 8. Verificación

```bash
# Servicios
systemctl status wazuh-manager wazuh-indexer wazuh-dashboard --no-pager

# Agentes conectados
/var/ossec/bin/agent_control -l

# Prueba de reglas (sintaxis)
/var/ossec/bin/wazuh-logtest

# API
curl -k -u admin:<PASS> https://10.20.60.10:55000/agents?pretty
```

**Criterio de aceptación:** 3 agentes activos, una alerta de Suricata visible con decoder
`suricata`, y una alerta de FIM generada al modificar `/etc/hosts` en un objetivo.

---

## 9. Riesgos

| Riesgo | Mitigación |
|---|---|
| Indexer consume toda la RAM de la VM | Límite de JVM y `vm.max_map_count` verificado |
| Disco lleno por logs | Retención + alerta al 80% |
| Reglas con IDs en conflicto | Rango 100000+ y revisión antes de aplicar |
| Falsos positivos por FIM | Exclusiones documentadas |
| `logall_json` activado siempre | Solo durante investigación |
