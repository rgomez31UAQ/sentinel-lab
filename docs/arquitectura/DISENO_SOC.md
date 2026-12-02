# Diseño del Centro de Operaciones de Seguridad (SOC)

**Objetivo:** detectar, correlacionar, investigar y responder a los ataques ejecutados en el
laboratorio, dejando evidencia verificable de cada etapa.

---

## 1. Componentes

| Componente | Producto | Función | RAM |
|---|---|---|---|
| SIEM — manager | Wazuh manager | Recibe eventos, aplica reglas, genera alertas | 2 GB |
| SIEM — índice | Wazuh indexer (OpenSearch) | Almacena y busca eventos | 3 GB |
| SIEM — interfaz | Wazuh dashboard | Visualización e investigación | 2 GB |
| IDS | Suricata (en pfSense) | Inspección de red, EVE JSON | 1–2 GB |
| SOAR | Shuffle (Docker) | Automatización y orquestación | 3 GB |
| Fuente de logs | pfSense syslog | Tráfico permitido/denegado | — |
| Sensores de host | Agentes Wazuh | FIM, auth, procesos, integridad | — |

**Decisión:** Wazuh all-in-one. Con 22 GB de RAM no es viable la arquitectura distribuida
(3 VMs separadas), que es la recomendada en producción.

---

## 2. Arquitectura lógica del SOC

```
   ATTACK-LAB ──┐
                ├── tráfico enrutado por pfSense ──► Suricata ──► EVE JSON
   TARGET-LAB ──┘                                                   │
        │                                                           │
        │ agente Wazuh (1514/tcp)                                    │
        ▼                                                           ▼
   ┌──────────────────────────── SOC (VLAN 60) ──────────────────────────┐
   │  Wazuh manager ──► decoders ──► rules ──► alerts                     │
   │        │                                     │                       │
   │        ▼                                     ▼                       │
   │  Wazuh indexer ◄──── dashboard          integratord                  │
   │        │                                     │                       │
   │        └──────── consulta forense            ▼ (webhook 3001)        │
   │                                        Shuffle SOAR                  │
   │                                              │                       │
   │                        ┌─────────────────────┼──────────────────┐    │
   │                        ▼                     ▼                  ▼    │
   │                  Enriquecer              Bloquear          Crear caso│
   │                  (allowlist)          (con salvaguardas)   (ticket)  │
   └──────────────────────────────────────────────────────────────────────┘
```

---

## 3. Fuentes de telemetría y su valor

| Fuente | Qué responde | Limitación |
|---|---|---|
| Suricata (red) | ¿Hubo escaneo, exploit o C2 en el cable? | Ciego al tráfico intra-VLAN y a TLS |
| Agente Wazuh (host) | ¿Qué pasó en el sistema? | Requiere agente instalado; no ve la red |
| pfSense (firewall) | ¿Qué se permitió/denegó entre segmentos? | Solo el tráfico enrutado |
| FIM (syscheck) | ¿Cambió un archivo crítico? | No dice quién, solo qué y cuándo |
| Logs de autenticación | ¿Hubo fuerza bruta? ¿Hubo éxito? | Ruido alto; requiere umbral |

**Principio:** ninguna fuente es suficiente. La detección es la intersección de dos o más.

---

## 4. Reglas y correlación

### 4.1 Convención de numeración

| Rango | Uso |
|---|---|
| 100000–100099 | Reservado para reglas de infraestructura del laboratorio |
| 100100–100199 | Detección de reconocimiento (escaneo, enumeración) |
| 100200–100299 | Detección de acceso (fuerza bruta, login anómalo) |
| 100300–100399 | Detección de escalamiento y persistencia |
| 100400–100499 | Detección de impacto (ransomware, borrado de logs) |
| 100500–100599 | Correlación multi-evento |
| 100600–100699 | Salud del propio SOC |

Inspirado en la convención del repositorio R5 (`homelab-mdr`), adoptada como estándar propio.

### 4.2 Ejemplos de correlación

| Escenario | Regla | Lógica |
|---|---|---|
| Fuerza bruta exitosa | 100501 | ≥10 fallos SSH de la misma IP en 120 s **y** un login exitoso posterior de esa IP → alerta crítica |
| Escaneo seguido de explotación | 100502 | SYN scan de un origen **y** alerta de Suricata desde el mismo origen en 300 s |
| Movimiento lateral interno | 100503 | Login SSH entre VLANs no autorizado en la matriz de flujos |
| Agente silenciado | 100504 | Sin heartbeat del agente por 10 min **pero** el firewall ve tráfico del host → sospechoso de manipulación |
| SIEM caído | 100601 | El motor de análisis no evalúa eventos → alerta de automonitoreo |

**Nota técnica:** Wazuh soporta `if_matched_sid`/`frequency` y `same_source_ip`, suficiente
para 100501 y 100502. La correlación cross-host (100503) requiere SOAR o un script propio,
como documenta R5.

---

## 5. Niveles de severidad y respuesta

| Nivel Wazuh | Significado | Acción |
|---|---|---|
| 0–3 | Informativo | Solo registro |
| 4–6 | Bajo | Revisión semanal |
| 7–9 | Medio | Revisión diaria |
| 10–11 | Alto | Investigación en 24 h |
| 12–14 | Crítico | Investigación inmediata + notificación |
| 15 | Emergencia | Respuesta automática + escalamiento |

**Decisión:** el SOAR solo actúa sobre nivel ≥ 10, y siempre con salvaguardas (§7).

---

## 6. Dashboards mínimos

| Dashboard | Contenido | Para qué |
|---|---|---|
| Resumen ejecutivo | Alertas por nivel, top fuentes, top destinos | Estado general |
| Autenticación | Fallos por usuario/IP, éxitos anómalos | Fuerza bruta |
| Red (Suricata) | Alertas por firma y por origen | Reconocimiento y exploits |
| Integridad (FIM) | Cambios en rutas críticas | Persistencia |
| Cumplimiento | Mapeo a controles (PCI-DSS, NIST 800-53) | Valor académico: demuestra trazabilidad |
| Salud del SOC | Estado de agentes, ingesta, espacio | Automonitoreo |

---

## 7. Respuesta automatizada (Shuffle) con salvaguardas

**Requisito no negociable:** una automatización que puede bloquear direcciones es, en sí
misma, un riesgo. Se adoptan los tres controles documentados en R5:

1. **Allowlist de infraestructura:** las IP de gateways, SOC, hipervisor y MGMT **nunca** pueden bloquearse.
2. **TTL de bloqueo:** todo bloqueo expira (propuesta: 60 min) y se revierte automáticamente.
3. **Circuit breaker:** si se superan N bloqueos en una ventana, la automatización se detiene y alerta en lugar de seguir bloqueando.

### Flujo del playbook propuesto

```
Webhook Wazuh (nivel ≥ 10)
   → extraer src_ip del JSON
   → ¿está en allowlist?  ── sí → cerrar con "protegido"
        │ no
   → ¿circuit breaker activo? ── sí → crear ticket "revisión manual"
        │ no
   → consultar reputación (opcional, sin API key obligatoria)
   → añadir IP a alias `soar_blocklist` en pfSense (TTL 60 min)
   → verificar que el alias se aplicó (leer de vuelta)
   → crear ticket con: ID de alerta, técnica ATT&CK, IOCs, acción tomada, hora
   → declarar estado real: "bloqueo aplicado" o "bloqueo fallido"
```

**Regla de honestidad:** si la verificación de lectura falla, el ticket dice "no aplicado".
Un ticket que declara una contención inexistente es peor que no contener.

---

## 8. Gestión de casos (sin TheHive)

Para no consumir 2–4 GB de RAM, el caso se materializa como archivo Markdown en
`evidence/incidentes/INC-YYYYMMDD-NN.md` con:

| Campo | Contenido |
|---|---|
| ID | INC-20260101-01 |
| Detección | Regla, hora, fuente |
| Severidad | Nivel y justificación del ajuste humano |
| MITRE ATT&CK | Táctica y técnica |
| IOCs | IP, usuario, hash, archivo |
| Línea de tiempo | Eventos ordenados |
| Alcance | ¿Se comprometió algo? ¿Se movió lateralmente? |
| Acción | Manual o automática, con resultado verificado |
| Estado | Abierto / contenido / cerrado / falso positivo |
| Lecciones | Qué regla falta, qué ruido sobra |

Extensión futura: migrar a TheHive 5 si se amplía la RAM.

---

## 9. Retención y capacidad

| Dato | Retención propuesta | Justificación |
|---|---|---|
| Alertas Wazuh | 90 días | Cubre el semestre |
| Eventos crudos (`archives`) | 15 días | Alto volumen; se activa solo en investigación |
| EVE JSON de Suricata | 30 días con rotación | Volumen alto |
| Logs de pfSense | 30 días | Auditoría de política |
| Evidencias (capturas, pcaps) | Permanente en Git (tamaño controlado) | Requisito académico |

**Estimación de espacio:** con el laboratorio activo por sesiones, 120 GB son suficientes
para el semestre. Si se habilita `logall_json`, el consumo se multiplica: activarlo solo
durante pruebas.

---

## 10. Criterios de aceptación del SOC

| # | Criterio | Evidencia |
|---|---|---|
| 1 | Los 3 objetivos y los 2 servidores reportan al manager | Captura de "Agents" con estado Active |
| 2 | Suricata genera alertas visibles en Wazuh | Captura de alerta con decoder `suricata` |
| 3 | Un escaneo desde ATTACK produce alerta | ID de alerta + firma + hora |
| 4 | La fuerza bruta SSH produce ≥ 10 alertas y 1 correlada | Consulta con `rule.id` |
| 5 | El dashboard muestra los 6 paneles definidos | Captura por panel |
| 6 | Shuffle recibe una alerta de nivel ≥ 10 | Ejecución visible en Shuffle |
| 7 | El bloqueo automático se aplica y se revierte por TTL | Alias en pfSense antes/después |
| 8 | El ticket declara el estado real de la contención | Archivo de incidente |
| 9 | El SOC detecta su propio motor detenido | Alerta de salud |
| 10 | Se documenta al menos un falso positivo y su ajuste | Registro de tuning |

---

## 11. Limitaciones conocidas del diseño

| Limitación | Consecuencia | Mitigación |
|---|---|---|
| Suricata ciego a tráfico intra-VLAN | Escaneos laterales no vistos por red | Diseño con VLAN separadas + agentes de host |
| TLS no inspeccionado | No se ve contenido cifrado | Fuera de alcance; se declara |
| Wazuh todo en uno | Sin alta disponibilidad | Snapshots; reconstrucción documentada |
| Sin threat intelligence | Detección basada en reglas, no en reputación | Extensión futura (MISP) |
| Sin TheHive | Casos en Markdown | Suficiente para el alcance |
