# Los 10 escenarios en Packet Tracer

Los escenarios de [`docs/pruebas/ESCENARIOS.md`](../../docs/pruebas/ESCENARIOS.md) fueron
escritos para el laboratorio real (Kali, Wazuh, Suricata). Este documento los **traslada
al simulador** conservando la numeración y diciendo, sin adornos, **qué se puede demostrar
y qué no**.

| # | Escenario | ¿Demostrable en PT? | Dónde se ejecuta |
|---:|---|---|---|
| 1 | Reconocimiento y enumeración de servicios | **Parcial** | VLAN 40 → VLAN 50 (alcanzabilidad, no fingerprinting) |
| 2 | Evaluación de vulnerabilidades web | **No** | Solo laboratorio real |
| 3 | Auditoría de autenticación y configuración SSH | **Parcial** | VLAN 40/10 → R-CORE, SRV-TARGET-03 |
| 4 | Configuraciones inseguras | **Parcial** | VLAN 40 → SRV-TARGET-02 (Telnet/FTP), port-security |
| 5 | Detección de actividad sospechosa con IDS | **Parcial** (sin firmas) | ACL con `log` → syslog |
| 6 | Correlación de eventos en SIEM | **No** (solo agregación) | Syslog + tabla manual |
| 7 | Generación y gestión de incidentes | **Parcial** | Runbook + control de cambio |
| 8 | Automatización de respuesta (SOAR) | **No** | Solo laboratorio real |
| 9 | Pruebas de aislamiento entre VLAN | **Completo** | Todas las VLAN |
| 10 | Validación de conectividad VPN local–nube | **Completo** | R-EDGE ↔ R-SUCURSAL |

> **Regla de la rúbrica:** un escenario "Parcial" se reporta como parcial. Escribir
> "se detectó la intrusión con Suricata" en un `.pkt` sería falso y es exactamente el
> tipo de afirmación que se cae en la defensa oral.

---

## Escenario 1 — Reconocimiento y enumeración de servicios

**Objetivo:** determinar qué servicios de TARGET-LAB son alcanzables desde ATTACK-LAB y
comprobar que el resto de la red es invisible.

**Topología:** `PC-ATTACK` (VLAN 40) → R-CORE → `SRV-TARGET-01/02/03` (VLAN 50).
Requiere el laboratorio **armado** (`ACL-ATTACK-SCENARIO`, Paso 11 de la guía).

**Procedimiento**
1. Armar el escenario.
2. Probar cada combinación host/puerto autorizada.
3. Probar destinos fuera del alcance (MGMT, SOC, BACKUP, Internet).
4. Anotar qué responde y qué no, con hora.

**Comandos** (consola de PC en PT)

```text
ping 10.20.50.20
ping 10.20.50.30
ping 10.20.50.40
tracert 10.20.50.20
```

Navegador: `http://10.20.50.20`, `http://10.20.50.20:8080`, `ftp://10.20.50.30`,
`telnet 10.20.50.30`.

**Resultado esperado**

| Destino | Puerto | Resultado |
|---|---|---|
| `10.20.50.20` | 80, 8080 | Accesible |
| `10.20.50.30` | 21, 23 | Accesible |
| `10.20.50.40` | 22, 80 | Accesible |
| `10.20.50.30` | 22 | Bloqueado (`ACL-ATTACK-SCENARIO`) |
| `10.20.10.10`, `10.20.60.10`, `10.20.90.10` | cualquiera | Bloqueado |
| `10.20.20.10` | 53 | Permitido (DNS de actualizaciones) |
| `203.0.113.10` | cualquiera | Bloqueado |

**Evidencias:** captura de los 8 resultados + `show ip access-lists ACL-ATTACK-SCENARIO`
con contadores + entradas de syslog con hora.

**Interpretación:** el atacante solo ve su objetivo. La ausencia de respuesta en el resto
no es "suerte": es la ACL de la VLAN de origen actuando antes de que el paquete llegue al
firewall perimetral.

**Mitigación (defensiva):** mantener la ventana de escenario corta y documentada; revisar
que la ACL vuelva a `ACL-ATTACK-BASE` al terminar.

**Lo que no se demuestra:** fingerprinting real (versiones, banners, SO). PT no ejecuta
`nmap`; los puertos se deducen de la configuración del servicio.

---

## Escenario 2 — Evaluación de vulnerabilidades de una aplicación web

**Objetivo:** identificar y explotar una vulnerabilidad en la aplicación de demostración.

**Estado en PT: No demostrable.** Packet Tracer no ejecuta Juice Shop, no interpreta
HTTP más allá de servir una página estática y no permite inyección SQL, XSS ni carga de
archivos.

**Qué sí se puede hacer en PT:** confirmar que el portal de la DMZ es alcanzable desde
CORPORATE y desde Internet (a través del NAT), y que **no** es alcanzable desde TARGET ni
desde GUEST. Eso valida la exposición, no la vulnerabilidad.

**Comandos**

```text
PC-CORP-01> http://web.sentinel.lab          -> abre
SRV-INTERNET> http://200.1.1.2:8080          -> abre (NAT)
SRV-TARGET-01> http://10.20.30.10            -> falla (ACL-TARGET)
Laptop-GUEST> http://10.20.30.10             -> falla (ACL-GUEST)
```

**Evidencias:** 4 capturas.

**Interpretación:** el servicio está publicado de forma controlada y solo por los canales
previstos. La evaluación de la aplicación se hace en el laboratorio real.

**Mitigación:** publicar solo 80/443, sin panel de administración expuesto, y mantener el
principio de que la DMZ no inicia conexiones hacia dentro.

---

## Escenario 3 — Auditoría de autenticación y configuración SSH

**Objetivo:** comprobar que la administración solo es posible desde MGMT y con SSH v2.

**Topología:** `PC-MGMT` (VLAN 10) y `PC-ATTACK` (VLAN 40) contra `R-CORE`,
`SW-CORE` y `SRV-TARGET-03`.

**Procedimiento**
1. Desde MGMT: SSH a R-CORE y a SW-CORE.
2. Desde ATTACK: intentar SSH y Telnet a los mismos equipos.
3. Revisar la configuración de líneas y el registro.
4. En SRV-TARGET-03, comprobar el servicio SSH con credenciales débiles (objetivo).

**Comandos**

```text
PC-MGMT>  ssh -l admin 10.20.10.1              -> autentica (SSHv2)
PC-MGMT>  telnet 10.20.10.1                     -> rechazado
PC-ATTACK> ssh -l admin 10.20.10.1              -> sin respuesta
PC-ATTACK> telnet 10.20.50.40                   -> conecta (objetivo del escenario)
```

```text
R-CORE# show users
R-CORE# show ssh
R-CORE# show running-config | section line vty
SW-CORE# show running-config | include transport input
```

**Resultado esperado:** SSH solo desde `10.20.10.0/24`; Telnet cerrado en la
infraestructura; sesiones visibles en `show users`; los intentos fallidos aparecen en
`SRV-SYSLOG`.

**Evidencias:** capturas de las 4 sesiones + `show users` + entradas de syslog.

**Interpretación:** la superficie de administración está separada del resto de la red y
solo habla SSH. La contraseña débil del objetivo demuestra por qué el servicio no debe
estar expuesto.

**Mitigación:** `transport input ssh`, SSHv2, `enable secret`, contraseñas de laboratorio
rotadas y AAA/RADIUS cuando el entorno lo permita.

---

## Escenario 4 — Configuraciones inseguras y escalamiento controlado

**Objetivo:** mostrar cómo una configuración laxa permite alcanzar recursos que no
deberían estar expuestos, y cómo el control de acceso de puerto lo limita.

**Topología:** `SW-ACC1 Fa0/4` (port-security) + `SRV-TARGET-02` (Telnet/FTP en claro).

**Procedimiento**
1. Conectar otro dispositivo en `Fa0/4` y observar la violación de port-security.
2. Acceder por Telnet al objetivo y ver que las credenciales viajan en claro.
3. Comparar con el acceso SSH.
4. Revertir el puerto.

**Comandos**

```text
SW-ACC1# show port-security interface fa0/4
SW-ACC1# show port-security address
SW-ACC1# show interfaces fa0/4 | include violation
PC-CORP-02> telnet 10.20.50.40        -> conecta (objetivo, no infraestructura)
```

**Resultado esperado:** con otro dispositivo en el puerto, el switch pasa a
`secure-shutdown` o restringe (`violation restrict`), y el evento queda registrado.

**Evidencias:** captura del estado del puerto antes/después + contadores de violación.

**Interpretación:** el control de acceso físico y de capa 2 es parte de la segmentación;
sin él, una roseta libre es una puerta.

**Mitigación:** port-security con `maximum 1` y `sticky`, puertos sin uso en VLAN 999 y
apagados, 802.1X como evolución (no disponible en PT).

---

## Escenario 5 — Detección de actividad sospechosa (sin IDS)

**Objetivo:** generar evidencia de un intento de acceso no autorizado y localizarla en el
colector central.

**Estado en PT: Parcial.** No hay Suricata ni firmas. La detección se sustituye por
**ACL con `log`** y el registro syslog: es detección basada en política, no en firmas.

**Procedimiento**
1. Armar el escenario o dejar la ACL base.
2. Desde ATTACK, intentar alcanzar MGMT, SOC, BACKUP e Internet.
3. Revisar `show ip access-lists` (contadores) y el syslog del servidor.
4. Correlacionar hora y origen.

**Comandos**

```text
R-CORE# show ip access-lists ACL-ATTACK-BASE
R-CORE# show logging
SRV-SYSLOG > Services > Syslog   (revisar hora, origen, mensaje)
```

**Resultado esperado:** incremento del contador `deny` y entradas con
`%SEC-6-IPACCESSLOGP` indicando origen `10.20.40.20` y destino denegado.

**Evidencias:** captura de la ACL con contadores > 0 y del syslog con ≥ 3 intentos.

**Interpretación:** toda denegación deja rastro. Es la base de un SOC: sin registro no hay
investigación posible.

**Mitigación:** `logging host` en todos los equipos, hora sincronizada por NTP (sin hora
común, la correlación es imposible) y retención de logs.

---

## Escenario 6 — Correlación de eventos

**Objetivo:** agrupar eventos de varios dispositivos en una línea de tiempo única.

**Estado en PT: No demostrable como correlación automática.** El servidor syslog de PT
recibe y muestra eventos, pero no aplica reglas, no agrupa y no alerta.

**Procedimiento adaptado**
1. Generar eventos desde tres orígenes distintos (ATTACK, DMZ, Internet).
2. Exportar/transcribir las entradas del servidor a una tabla.
3. Construir manualmente la línea de tiempo en `evidence/`.
4. Aplicar las reglas de correlación de
   [`security/wazuh/diseno_reglas.md`](../../security/wazuh/diseno_reglas.md).

**Plantilla de correlación**

| Hora | Origen | Dispositivo | Evento | Regla propuesta | Severidad |
|---|---|---|---|---|---|
| | 10.20.40.20 | R-CORE | deny → 10.20.10.10 | 100201 | Alta |
| | 10.20.30.10 | ASA | deny desde Internet | 100310 | Media |

**Evidencias:** tabla llenada + captura del syslog.

**Interpretación:** se demuestra el **diseño** de la correlación y la calidad de la
telemetría; la implementación con reglas vive en el SIEM del laboratorio real.

---

## Escenario 7 — Generación y gestión de incidentes

**Objetivo:** documentar un incidente completo (detección → análisis → contención →
cierre) con evidencia.

**Procedimiento**
1. Detectar un evento (Escenario 5).
2. Abrir el caso en Markdown con la plantilla de
   [`security/shuffle/diseno_playbook.md`](../../security/shuffle/diseno_playbook.md).
3. Aplicar contención: revertir la ACL de escenario o apagar el puerto.
4. Registrar el cambio y verificar el cierre.

**Comandos de contención**

```text
R-CORE(config)# interface GigabitEthernet0/0.40
R-CORE(config-if)# ip access-group ACL-ATTACK-BASE in
SW-ACC1(config)# interface fa0/4
SW-ACC1(config-if)# shutdown
```

**Evidencias:** caso en Markdown + captura antes/después + registro del cambio.

**Interpretación:** el ciclo se cierra y deja trazabilidad. El caso es tan importante como
la detección: un SOC que no documenta no aprende.

**Mitigación:** plantilla obligatoria, hora sincronizada y revisión semanal.

---

## Escenario 8 — Automatización de respuesta

**Objetivo:** ejecutar un playbook de respuesta automática.

**Estado en PT: No demostrable.** Packet Tracer no expone API, ni webhooks, ni ejecuta
scripts; Shuffle no puede existir dentro del simulador.

**Procedimiento adaptado (manual, con las mismas salvaguardas)**

1. Ejecutar el runbook a mano, cronometrando.
2. Verificar las tres salvaguardas de ADR-006: allowlist del objetivo, TTL de 60 minutos y
   circuit breaker (máximo 3 acciones por incidente).
3. Registrar cada acción con hora.

**Evidencias:** runbook firmado + tabla de tiempos + verificación de las salvaguardas.

**Interpretación:** se demuestra el **procedimiento** que la automatización ejecutará. La
automatización sin allowlist es un riesgo, no una mejora.

---

## Escenario 9 — Pruebas de aislamiento entre VLAN (completo)

**Objetivo:** demostrar la matriz de flujos completa con pruebas positivas y negativas.

**Procedimiento**
1. Desde un equipo de cada VLAN, probar los 9 destinos representativos.
2. Registrar resultado y contador de ACL.
3. Repetir con el escenario armado y desarmado.

**Matriz de ejecución (resumen)**

| Origen | Destino permitido | Destino denegado |
|---|---|---|
| MGMT | SOC:443, BACKUP:22 | ATTACK, TARGET |
| CORP | DMZ:80, DNS, Internet:443 | MGMT, ATTACK, TARGET, SOC, IOT, GUEST, BACKUP |
| DMZ | Internet | CORP, MGMT, BACKUP, ATTACK, TARGET |
| ATTACK | TARGET (armado), Internet:80 | MGMT, CORP, SOC, BACKUP, IOT, GUEST |
| TARGET | SOC:514 | todo lo demás |
| SOC | MGMT:22 | CORP, DMZ, ATTACK, TARGET, IOT, GUEST |
| IOT | Internet | todo lo interno |
| GUEST | Internet | todo lo interno |
| BACKUP | — (solo responde) | todo |

**Comandos**

```text
R-CORE# show ip access-lists
R-CORE# show ip interface gigabitEthernet0/0.20 | include access group
```

**Resultado esperado:** el 100 % de la matriz se cumple; los contadores de los `deny`
incrementan en cada prueba negativa.

**Evidencias:** las 51 pruebas de [`VERIFICACION_PT.md`](VERIFICACION_PT.md) bloques A–C.

**Interpretación:** esta es la prueba central del proyecto. Si el aislamiento falla, nada
más importa: la segmentación es la base de todo lo demás.

---

## Escenario 10 — Validación de conectividad híbrida (completo)

**Objetivo:** demostrar el enlace entre el sitio central y la sede remota, y que el tráfico
privado no sale sin túnel.

**Procedimiento**
1. Verificar el túnel en ambos extremos.
2. Probar central → sede y sede → central.
3. Probar sede → Internet (PAT de la sede).
4. Comprobar que el ISP no tiene rutas privadas.

**Comandos**

```text
R-EDGE# show interface tunnel0
R-EDGE# show ip route
R-SUCURSAL# show interface tunnel0
PC-CORP-01> ping 10.30.0.10
PC-SUC-01>  ping 10.20.20.10
PC-SUC-01>  ping 203.0.113.10
R-ISP# show ip route
```

**Resultado esperado**

| Prueba | Resultado |
|---|---|
| Túnel | `up, line protocol is up` en ambos extremos |
| Ruta en R-EDGE | `10.30.0.0/24 via Tunnel0` |
| Central → sede | responde |
| Sede → central | responde |
| Sede → Internet | responde por PAT de la sede |
| ISP | sin rutas `10.x` |

**Evidencias:** 6 capturas.

**Interpretación:** la conectividad híbrida funciona sin exponer la red interna al
proveedor. Sustituye a la VM en OCI del diseño real con la misma topología lógica.

**Mitigación:** el túnel es un punto de confianza; en producción se añade IPsec (Plan B de
los archivos de configuración), autenticación fuerte y filtrado en ambos extremos.

---

## Cierre: cómo se reporta en el informe

| Escenario | Fidelidad | Qué se reporta |
|---|---|---|
| 1 | Parcial | Alcanzabilidad y aislamiento, con la limitación declarada |
| 2 | No | Solo exposición controlada del servicio |
| 3 | Parcial | Autenticación y superficie de administración |
| 4 | Parcial | Port-security y protocolos en claro |
| 5 | Parcial | Detección por política + evidencia en syslog |
| 6 | No | Diseño de correlación y calidad de telemetría |
| 7 | Parcial | Ciclo de incidente documentado |
| 8 | No | Runbook con salvaguardas, medido |
| 9 | Completo | Matriz de aislamiento al 100 % |
| 10 | Completo | Enlace híbrido validado |

**Dos escenarios completos, seis parciales y dos no demostrables.** Esa es la verdad del
entorno simulado y así se escribe: con la columna de fidelidad a la vista, el trabajo es
defendible; sin ella, es una promesa que no se sostiene.
