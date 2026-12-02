# Diseño del IDS/IPS (Suricata)

**Versión:** 1.0
**Ubicación:** paquete de pfSense, en modo IDS (detección, sin bloqueo).

---

## 1. Decisión de modo y ubicación

| Parámetro | Valor | Motivo |
|---|---|---|
| Modo | **IDS** (no IPS) | El laboratorio prioriza observar y aprender; bloquear en línea convierte el IDS en punto único de fallo |
| Interfaz | LAN de pfSense (tráfico enrutado) | Es donde ocurre el ataque ATTACK→TARGET |
| Salida | EVE JSON (`event_type=alert`) | Ingesta al SIEM |
| Reglas | ET Open | Gratuitas; ET Pro es de pago |

**Consecuencia documentada:** Suricata no ve el tráfico que no cruza pfSense (misma VLAN).
Por eso ATTACK y TARGET están en VLAN distintas.

---

## 2. Por qué no en la WAN

En la WAN solo se vería tráfico de Internet, que ya está bloqueado por defecto. El valor está
en el tráfico **este-oeste** entre segmentos internos, que es exactamente el del laboratorio.

---

## 3. Configuración base

| Parámetro | Valor | Nota |
|---|---|---|
| `HOME_NET` | `[10.20.0.0/16]` | Todo el laboratorio |
| `EXTERNAL_NET` | `!$HOME_NET` | — |
| `default-rule-path` | `/usr/local/etc/suricata/rules` | pfSense |
| Reglas habilitadas | `emerging-scan`, `emerging-exploit`, `emerging-web_server`, `emerging-web_client`, `emerging-malware` | Empezar acotado |
| `outputs` | `eve-log` con `alert`, `http`, `dns`, `tls` | Solo `alert` se envía al SIEM |
| Checksum validation | **Desactivada** | Necesario en entornos virtualizados: el hipervisor maneja checksums y Suricata descarta paquetes en silencio (hallazgo de R1) |
| `stream.midstream` | `true` | Captura conexiones ya establecidas |

**El detalle del checksum es crítico:** con validación activa, Suricata carga 26,000 reglas,
procesa tráfico y genera **cero alertas**. Es el fallo más difícil de diagnosticar del stack.

---

## 4. Reglas locales

Archivo: `configs/suricata/local.rules`

### 4.1 Detección de escaneo SYN (complemento a ET)

```
alert tcp $EXTERNAL_NET any -> $HOME_NET any (msg:"SENTINEL SYN scan detectado"; flags:S; threshold: type both, track by_src, count 30, seconds 10; sid:1000101; rev:1; classtype:attempted-recon; metadata:mitre_tactic Discovery, mitre_technique T1046;)
```

### 4.2 Acceso a ruta administrativa desde segmento no autorizado

```
alert tcp $HOME_NET any -> $HOME_NET any (msg:"SENTINEL acceso a panel admin desde VLAN no autorizada"; flow:to_server,established; content:"/admin"; http_uri; sid:1000102; rev:1; classtype:attempted-admin;)
```

> Regla de ejemplo. Se ajusta con evidencia real: si genera ruido, se acota por `$ATTACK_NET`
> como origen.

### 4.3 Tráfico hacia metadatos cloud (indicador de SSRF/exfiltración)

```
alert tcp $HOME_NET any -> 169.254.169.254 any (msg:"SENTINEL intento de acceso a metadata cloud"; sid:1000103; rev:1; classtype:attempted-recon;)
```

Útil y barato: no tiene uso legítimo dentro del laboratorio.

---

## 5. Supresiones iniciales

| Firma / patrón | Motivo |
|---|---|
| `ET INFO` genéricas | Ruido sin valor operativo |
| Actualizaciones del propio Kali | Tráfico esperado hacia repositorios |
| `ET POLICY` de DNS interno | Resolución interna normal |

Cada supresión se registra en `configs/suricata/umbrales.conf` con comentario y fecha.

---

## 6. Integración con Wazuh

```
Suricata (pfSense) → /var/log/suricata/suricata_<if>/eve.json
   → filtro: solo event_type=alert
   → colector con systemd (patrón de R5, NO el `tail|nc` de R1)
   → syslog/archivo en soc-wazuh
   → decoder `suricata` (built-in) → reglas 1001xx
```

**Ventajas del colector con systemd:** reconexión automática, arranque al boot, estado
observable con `systemctl status`.

---

## 7. Capacidad y rendimiento

| Métrica | Valor esperado en el laboratorio |
|---|---|
| Throughput | < 500 Mbps (tráfico virtual) |
| CPU | 1–2 vCPU suficientes |
| RAM | 1–2 GB |
| Alertas por escaneo | 20–200 según firma |
| Pérdida de paquetes | Debe ser 0 en `stats` |

**Verificación:** `suricatasc -c "iface-stat <if>"` debe mostrar `pkts` creciente y
`drop` en 0.

---

## 8. Pruebas de aceptación

| # | Prueba | Método | Esperado |
|---|---|---|---|
| 1 | Suricata arranca | `suricatasc -c uptime` | Valor creciente |
| 2 | Reglas cargadas | `suricatasc -c "ruleset-stats"` | > 10,000 reglas |
| 3 | Alerta por escaneo | `nmap -sS` desde ATTACK | Alerta de scan |
| 4 | EVE JSON válido | `jq . eve.json` | Sin errores de parseo |
| 5 | Llegada al SIEM | Dashboard filtro `rule.groups:suricata` | Eventos con firma |
| 6 | Sin drops | `iface-stat` | `drop = 0` |

---

## 9. Riesgos

| Riesgo | Mitigación |
|---|---|
| Checksum validation descarta paquetes en silencio | Desactivar y verificar con `stats` |
| Reglas no actualizadas | Actualización semanal documentada |
| Ruido excesivo | Empezar con 5 categorías, no con todas |
| Falsos negativos intra-VLAN | VLAN separadas + agentes de host |
| TLS no inspeccionado | Declarado como limitación |
