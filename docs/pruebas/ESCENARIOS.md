# Escenarios prácticos

**Regla de ejecución:** todos los escenarios se ejecutan únicamente dentro del laboratorio,
sobre máquinas propias o deliberadamente vulnerables, con las reglas de ATTACK→TARGET
habilitadas solo durante la ventana de prueba.

**Convención:** `kali-attack` = 10.20.40.20 · `target-juice` = 10.20.50.20 ·
`target-ms2` = 10.20.50.30 · `target-ubuntu` = 10.20.50.40 · `soc-wazuh` = 10.20.60.10

> **Versión simulada:** estos mismos 10 escenarios, trasladados a Cisco Packet Tracer con
> su nivel de fidelidad declarado, están en
> [`network/packet-tracer/ESCENARIOS_PT.md`](../../network/packet-tracer/ESCENARIOS_PT.md).
> Este documento es la versión del laboratorio real (Kali, Wazuh, Suricata).

---

## Escenario 1 — Reconocimiento y enumeración de servicios

| Campo | Detalle |
|---|---|
| Objetivo | Identificar hosts y servicios expuestos en TARGET-LAB y comprobar que la actividad es visible para el SOC |
| Topología | ATTACK-LAB (VLAN 40) → pfSense → TARGET-LAB (VLAN 50) |
| Máquinas | `kali-attack`, `target-ms2`, `target-juice` |
| Herramientas | `nmap`, `whatweb`, `curl` |
| ATT&CK | T1046 — Network Service Discovery; T1592 — Gather Victim Host Information |

### Procedimiento
1. Verificar que solo `target-ms2` y `target-juice` están encendidos.
2. Descubrir hosts en la VLAN 50.
3. Escanear puertos y versiones.
4. Identificar tecnologías web.
5. Consultar el SOC: alertas de Suricata y eventos del agente.

### Comandos
```bash
# 1. Descubrimiento (sin escaneo de puertos)
sudo nmap -sn 10.20.50.0/24

# 2. Puertos y versiones sobre los objetivos confirmados
sudo nmap -sV -sC -p- --min-rate 1000 10.20.50.30 -oA evidencia_nmap_ms2

# 3. Escaneo web con scripts http
sudo nmap -p80,3000,8180 --script http-title,http-headers 10.20.50.20,10.20.50.30

# 4. Huella de tecnología
whatweb -a 3 http://10.20.50.20:3000
```

### Resultado esperado
- Hosts descubiertos: `.30` y `.20` (y `.1`, el gateway, que responde).
- `target-ms2` expone múltiples servicios legacy (FTP, Telnet, SMB, MySQL, Tomcat…).
- `target-juice` expone el puerto 3000 con una aplicación Node/Express.
- Suricata genera alertas de tipo *scan* (SID de ET Open para Nmap/SYN scan).
- Wazuh recibe los eventos del firewall para las conexiones permitidas.

### Evidencias
`evidencia_nmap_ms2.nmap`, `.xml`, `.gnmap`; captura de consola; captura de alertas de
Suricata en Wazuh con hora e ID; captura del dashboard filtrado por `data.srcip:10.20.40.20`.

### Interpretación
El escaneo es la primera fase de cualquier intrusión y genera un volumen anómalo de
conexiones en poco tiempo. Su detección depende de umbrales: demasiado bajos producen ruido,
demasiado altos dejan pasar el reconocimiento. Este escenario sirve para **calibrar** la firma.

### Mitigación
- Reducir la superficie expuesta en el objetivo (solo los puertos del escenario).
- Rate limiting en el firewall para conexiones nuevas por origen.
- Alertar sobre escaneos desde segmentos que no deberían escanear (ATTACK sí; CORPORATE no).
- En producción: segmentación + IDS + inventario de servicios esperados.

---

## Escenario 2 — Evaluación de vulnerabilidades de una aplicación web

| Campo | Detalle |
|---|---|
| Objetivo | Aplicar un flujo VAPT sobre OWASP Juice Shop y registrar hallazgos con severidad y remediación |
| Topología | ATTACK → TARGET-LAB :3000 |
| Máquinas | `kali-attack`, `target-juice` |
| Herramientas | Burp Suite Community, `nikto`, `whatweb`, navegador, `curl` |
| ATT&CK | T1190 — Exploit Public-Facing Application |

### Procedimiento
1. Registrar la línea base: página principal, versión, cabeceras.
2. Mapear la aplicación con Burp (proxy) y navegar las funciones principales.
3. Escanear con Nikto para hallazgos de configuración.
4. Probar manualmente: control de acceso, IDOR, inyección en búsqueda, exposición de datos.
5. Clasificar cada hallazgo (OWASP Top 10, CWE, severidad).
6. Redactar remediación.

### Comandos
```bash
# Línea base
curl -sI http://10.20.50.20:3000 | tee evidencia_headers.txt
whatweb -a 3 http://10.20.50.20:3000

# Escaneo de configuración web (solo contra el objetivo del laboratorio)
nikto -h http://10.20.50.20:3000 -output evidencia_nikto.txt

# Prueba controlada de inyección en búsqueda (sin extraer datos)
curl -s "http://10.20.50.20:3000/rest/products/search?q='" | head -c 500

# Endpoint administrativo con sesión de cliente (control de acceso)
curl -s -b cookies.txt http://10.20.50.20:3000/rest/admin/application-configuration -o resp.json
```

### Resultado esperado
- Juice Shop declara su versión y stack (Node/Express, Angular).
- Nikto reporta cabeceras faltantes y rutas conocidas.
- La comilla en `q` devuelve un error SQL visible (indicio, no prueba de explotación).
- `GET /rest/admin/application-configuration` con sesión de cliente devuelve 200 (control de acceso roto).
- Burp permite documentar la diferencia entre petición legítima y manipulada.

### Evidencias
Capturas de Burp (petición y respuesta), salida de Nikto, `resp.json` (saneado), ficha de
hallazgo por vulnerabilidad con CWE y remediación, alertas del SOC si las hay.

### Interpretación
Un error de base de datos **no** demuestra explotación; demuestra manejo inseguro de entrada.
El hallazgo se clasifica por impacto demostrado, no por sospecha. Este criterio se toma del
repositorio R3, que explícitamente advierte no asumir explotación por un mensaje de error.

### Mitigación
Consultas parametrizadas; autorización del lado del servidor por rol y por objeto; no
devolver campos sensibles (hash de contraseña); suprimir errores de BD en producción;
cabeceras de seguridad (CSP, HSTS, X-Content-Type-Options).

---

## Escenario 3 — Auditoría de autenticación y configuración SSH

| Campo | Detalle |
|---|---|
| Objetivo | Evaluar la resistencia de SSH a fuerza bruta y verificar el endurecimiento del servicio |
| Topología | ATTACK → `target-ubuntu` (22/tcp) |
| Máquinas | `kali-attack`, `target-ubuntu` |
| Herramientas | `hydra`, `ssh-audit`, `nmap --script ssh-*` |
| ATT&CK | T1110.001 — Password Guessing; T1021.004 — Remote Services: SSH |

### Procedimiento
1. Auditar la configuración criptográfica del servicio.
2. Enumerar métodos de autenticación permitidos.
3. Ejecutar fuerza bruta controlada con un diccionario pequeño y un usuario de prueba.
4. Verificar la reacción del SOC y del propio host.

### Comandos
```bash
# 1. Auditoría de algoritmos y versión
ssh-audit 10.20.50.40

# 2. Métodos de autenticación
nmap -p22 --script ssh-auth-methods --script-args="ssh.user=labuser" 10.20.50.40

# 3. Fuerza bruta controlada (diccionario mínimo, 4 hilos, pausa)
printf 'labuser\nadmin\nroot\n' > users.txt
printf '123456\npassword\nlabpass\n' > pass.txt
hydra -L users.txt -P pass.txt ssh://10.20.50.40 -t 4 -w 5 -V

# 4. Revisión en el objetivo
sudo grep -E "PermitRootLogin|PasswordAuthentication|MaxAuthTries" /etc/ssh/sshd_config
```

### Resultado esperado
- `ssh-audit` reporta algoritmos obsoletos si no se endureció (p. ej. `ssh-rsa`, CBC).
- Los métodos incluyen `password` si no se restringió a llave pública.
- Hydra produce fallos rápidos y secuenciales.
- Wazuh genera múltiples alertas de autenticación fallida (reglas 5710/5760/5503).
- Con ≥10 fallos y un éxito posterior, se dispara la correlación 100501.

### Evidencias
Salida de `ssh-audit`, de nmap y de Hydra; captura de alertas en Wazuh con el conteo;
consulta `data.srcip:10.20.40.20 AND rule.groups:authentication_failed`; línea de tiempo.

### Interpretación
La fuerza bruta es ruidosa y detectable; su valor académico es medir el **umbral** y la
**correlación**. Un fallo aislado es ruido; diez fallos y un éxito son un incidente.

### Mitigación
`PasswordAuthentication no`; `PermitRootLogin no`; `MaxAuthTries 3`; fail2ban; llaves
Ed25519; acceso SSH solo desde MGMT; alerta temprana por patrón.

---

## Escenario 4 — Configuraciones inseguras y escalamiento controlado

| Campo | Detalle |
|---|---|
| Objetivo | Identificar permisos inseguros en un host Linux y demostrar un escalamiento controlado, midiendo la detección |
| Topología | ATTACK → `target-ubuntu` (con usuario de baja privilegio ya obtenido en el Escenario 3) |
| Máquinas | `kali-attack`, `target-ubuntu` |
| Herramientas | `linpeas.sh` (inspeccionado antes), `find`, `sudo -l`, Metasploit (opcional) |
| ATT&CK | T1548 — Abuse Elevation Control Mechanism; T1068 — Exploitation for Privilege Escalation |

### Procedimiento
1. Enumerar privilegios del usuario comprometido.
2. Buscar SUID, tareas cron y capacidades mal configuradas.
3. Identificar un binario con permiso excesivo **intencionalmente configurado** en el laboratorio.
4. Explotarlo de forma controlada y registrar la elevación.
5. Verificar FIM y alertas de cambio.

### Comandos
```bash
# 1. Privilegios y contexto
id; sudo -l; uname -a

# 2. Enumeración local
find / -perm -4000 -type f 2>/dev/null | sort
find / -writable -type d 2>/dev/null | head -20
crontab -l; ls -l /etc/cron.*

# 3. Capacidades
getcap -r / 2>/dev/null

# 4. Activación controlada del fallo (configurado a propósito en el laboratorio)
#    Se documenta el mecanismo exacto en security/vulnerable-targets/
```

### Resultado esperado
- `sudo -l` muestra una entrada que permite ejecutar un binario sin contraseña (fallo intencional).
- La enumeración encuentra el vector documentado.
- El escalamiento se logra y se obtiene `uid=0`.
- Wazuh detecta: ejecución de `sudo`, cambio de UID (regla 5301/5300), posible cambio en archivos monitorizados.

### Evidencias
Salida de `id` antes/después, `sudo -l`, captura de la sesión root, ID de la alerta de Wazuh,
nota explicando que el fallo fue **introducido a propósito** y no existe por defecto.

### Interpretación
El escalamiento combina dos fallos: acceso inicial (Escenario 3) y configuración insegura
local. Aislado, ninguno es crítico; juntos son un incidente. La detección en host es la
única capaz de verlo, porque no hay tráfico de red.

### Mitigación
Revisión de `sudoers` con mínimo privilegio; eliminar SUID innecesarios; monitoreo de
integridad sobre `/etc`; alerta por ejecución de `sudo` en hosts que no lo requieren;
gestión de parches.

---

## Escenario 5 — Detección de actividad sospechosa con Suricata

| Campo | Detalle |
|---|---|
| Objetivo | Demostrar que Suricata detecta patrones de ataque y exporta EVE JSON al SIEM |
| Topología | ATTACK → pfSense (Suricata en LAN) → TARGET |
| Máquinas | `kali-attack`, `target-ms2`, pfSense |
| Herramientas | `nmap`, `nikto`, `curl`, `hping3` |
| ATT&CK | T1046, T1595 — Active Scanning |

### Procedimiento
1. Confirmar que Suricata está en modo IDS con EVE JSON y reglas ET Open cargadas.
2. Generar tráfico de escaneo y de explotación web.
3. Consultar `eve.json` en el sensor.
4. Verificar la llegada al SIEM y el decoder.

### Comandos
```bash
# En el sensor (pfSense): verificar estado
suricatasc -c "iface-stat em1"    # o la interfaz LAN correspondiente
tail -f /var/log/suricata/suricata_*/eve.json | jq 'select(.event_type=="alert")'

# Desde Kali: generar eventos
sudo nmap -sS -p1-1000 10.20.50.30
nikto -h http://10.20.50.30
curl -s "http://10.20.50.30/dvwa/login.php" >/dev/null

# En el SIEM: confirmar ingesta
# Dashboard → Security events → filter: rule.groups: suricata
```

### Resultado esperado
- `eve.json` muestra eventos `alert` con `signature`, `severity`, `src_ip`, `dest_ip`.
- Wazuh los indexa con el decoder de Suricata y los enriquece con MITRE.
- Se distinguen al menos dos firmas: escaneo y ataque web genérico.

### Evidencias
Extracto de `eve.json` (5–10 líneas), captura del dashboard filtrado por `rule.groups:suricata`,
tabla firma → técnica ATT&CK, y captura de `stats` de Suricata (paquetes vistos).

### Interpretación
La detección de red es complementaria a la de host: ve el intento aunque el objetivo no
registre nada. Su límite es el cifrado y el tráfico intra-VLAN.

### Mitigación (del lado defensivo)
Mantener reglas actualizadas; ajustar supresiones para ruido conocido; alertar con prioridad
según criticidad del destino; no confiar solo en el IDS.

---

## Escenario 6 — Correlación de eventos mediante Wazuh

| Campo | Detalle |
|---|---|
| Objetivo | Convertir eventos aislados en una alerta de mayor severidad mediante correlación |
| Topología | Todos los segmentos → SOC |
| Máquinas | `kali-attack`, `target-ubuntu`, `soc-wazuh` |
| Herramientas | Wazuh (reglas locales), consultas en el dashboard |
| ATT&CK | T1110 — Brute Force (cadena completa) |

### Procedimiento
1. Ejecutar el Escenario 3 (fuerza bruta).
2. Comprobar que existen alertas individuales.
3. Aplicar la regla de correlación 100501 (≥10 fallos + éxito desde la misma IP).
4. Verificar la alerta resultante y su nivel.

### Regla de ejemplo (Wazuh)
```xml
<group name="sentinel,correlation,">
  <rule id="100501" level="12" frequency="10" timeframe="120">
    <if_matched_sid>5760</if_matched_sid>
    <same_source_ip />
    <description>Posible fuerza bruta SSH exitosa desde $(srcip)</description>
    <mitre><id>T1110</id></mitre>
    <group>authentication_failures,</group>
  </rule>
</group>
```

### Resultado esperado
- Antes de la regla: 10–20 alertas de nivel 5.
- Después: 1 alerta de nivel 12 con la IP de origen.
- El dashboard muestra el conteo y la técnica.

### Evidencias
Captura antes/después, consulta con `rule.id:100501`, y nota de calibración del umbral.

### Interpretación
La correlación reduce fatiga de alertas y eleva la señal. El umbral (10 en 120 s) es una
decisión de ingeniería que debe justificarse y ajustarse con datos propios.

### Mitigación
Además de las del Escenario 3: revisar que la correlación no genere falsos positivos con
usuarios legítimos que olvidan su contraseña (usar allowlist de cuentas de servicio).

---

## Escenario 7 — Generación y gestión de incidentes

| Campo | Detalle |
|---|---|
| Objetivo | Documentar un incidente completo con línea de tiempo, IOCs, alcance y cierre |
| Topología | — |
| Máquinas | `soc-wazuh`, estación del analista |
| Herramientas | Dashboard Wazuh, editor Markdown, plantilla de incidente |
| ATT&CK | Todas las del incidente |

### Procedimiento
1. Detectar la alerta (Escenario 6).
2. Abrir el caso `INC-YYYYMMDD-NN.md`.
3. Determinar si es verdadero o falso positivo y **justificarlo**.
4. Ajustar la severidad según contexto (activo afectado, origen interno/externo).
5. Extraer IOCs (IP, usuario, servicio, proceso).
6. Verificar si hubo éxito (login exitoso posterior).
7. Definir acciones inmediatas, de corto y largo plazo.
8. Cerrar con lecciones y reglas faltantes.

### Resultado esperado
Un documento con: resumen, severidad ajustada, MITRE, IOCs, línea de tiempo, alcance,
acción tomada, estado y lecciones.

### Evidencias
El propio archivo de incidente + capturas referenciadas + consultas usadas.

### Interpretación
Un incidente no es "una alerta", es una **decisión argumentada**. La severidad técnica
(nivel de regla) no equivale a severidad de negocio: un fallo de SSH contra `root` desde una
IP interna es más grave que el mismo fallo desde Internet contra una cuenta inexistente.

### Mitigación
Playbooks por tipo de incidente; plantilla estandarizada; revisión posterior (post-mortem);
actualización de reglas a partir de lo aprendido.

---

## Escenario 8 — Automatización de respuesta con Shuffle

| Campo | Detalle |
|---|---|
| Objetivo | Automatizar el bloqueo de una IP atacante con salvaguardas y reversión |
| Topología | Wazuh → Shuffle → pfSense |
| Máquinas | `soc-wazuh`, `soc-shuffle`, pfSense, `kali-attack` |
| Herramientas | Shuffle, API de pfSense, webhook de Wazuh |
| ATT&CK | T1110 (respuesta); objetivo defensivo |

### Procedimiento
1. Verificar la allowlist (gateways, SOC, MGMT, hipervisor).
2. Configurar el webhook en `ossec.conf` para nivel ≥ 10.
3. Diseñar el playbook: extraer IP → allowlist → circuit breaker → bloqueo con TTL → ticket.
4. Probar primero **el caso protegido** (intentar bloquear la IP del SOC).
5. Probar el caso normal y verificar el bloqueo leyendo el alias de vuelta.
6. Esperar el TTL y verificar la reversión.

### Resultado esperado
- El intento de bloquear `10.20.60.10` se rechaza y se registra como "protegido".
- Un ataque real desde `10.20.40.20` produce la entrada en `soar_blocklist` y el bloqueo efectivo.
- El ticket declara "bloqueo aplicado y verificado".
- Tras 60 min, la IP desaparece del alias.

### Evidencias
Captura del alias en pfSense antes/después, log del playbook, ticket generado, prueba de
que el tráfico desde la IP bloqueada ya no llega al objetivo.

### Interpretación
Automatizar respuesta sin salvaguardas es crear un nuevo riesgo: una alerta falsa podría
bloquear el propio gateway. Las tres salvaguardas (allowlist, TTL, circuit breaker) son
parte del diseño, no un extra.

### Mitigación
Dry-run por defecto; revisión humana para bloqueos de larga duración; registro de cada
acción; alerta cuando el circuit breaker se dispara.

---

## Escenario 9 — Pruebas de aislamiento entre VLAN

| Campo | Detalle |
|---|---|
| Objetivo | Verificar que la política de mínimo privilegio se cumple y que las excepciones son solo las documentadas |
| Topología | Todas las VLAN |
| Máquinas | Un cliente por VLAN |
| Herramientas | `ping`, `nmap`, `nc`, `curl`, `traceroute` |
| ATT&CK | T1016 — System Network Configuration Discovery (perspectiva defensiva) |

### Procedimiento
1. Desde cada VLAN, probar los destinos prohibidos de la matriz.
2. Probar los permitidos.
3. Verificar que todo intento denegado aparece en el log del firewall.
4. Confirmar que el único gateway es pfSense.

### Comandos
```bash
# Aislamiento (esperado: fallo)
ping -c 3 -W 2 10.20.20.10        # desde GUEST hacia CORPORATE
nmap -Pn -p22,443 10.20.10.10     # desde ATTACK hacia MGMT
curl -m 5 https://example.com     # desde TARGET hacia Internet

# Permitidos (esperado: éxito)
curl -sk https://10.20.30.10 -o /dev/null -w "%{http_code}\n"   # CORP → DMZ
nc -vz 10.20.60.10 1514                                          # TARGET → SOC
```

### Resultado esperado
Los 10 casos negativos (T-10 a T-19) fallan y los 8 positivos (T-20 a T-27) funcionan.
Cada bloqueo genera una línea en el log del firewall con la VLAN de origen.

### Evidencias
Tabla de resultados con salida por comando, captura del log del firewall con la marca de
tiempo, y `traceroute` mostrando a pfSense como primer salto.

### Interpretación
El aislamiento no se demuestra configurando, se demuestra **fallando**: una prueba negativa
exitosa es la que confirma que la regla existe y se aplica.

### Mitigación
Revisión periódica de reglas; alerta si aparece tráfico permitido no documentado; prueba
negativa automatizada antes de cada entrega.

---

## Escenario 10 — Validación de conectividad VPN local–cloud

| Campo | Detalle |
|---|---|
| Objetivo | Verificar el túnel site-to-site y que respeta los flujos permitidos |
| Topología | pfSense (local) ↔ WireGuard ↔ VM cloud |
| Máquinas | pfSense, `cloud-demo`, `kali-attack`, cliente CORPORATE |
| Herramientas | `wg`, `ping`, `curl`, `nmap`, `tcpdump` |
| ATT&CK | T1133 — External Remote Services (perspectiva de riesgo) |

### Procedimiento
1. Levantar el túnel y verificar handshake.
2. Probar los flujos permitidos.
3. Probar los prohibidos.
4. Confirmar que no hay exposición de servicios internos a Internet.

### Comandos
```bash
# Estado del túnel
sudo wg show
ping -c 3 10.99.0.2

# Permitido: administración desde MGMT
ssh -i ~/.ssh/sentinel_cloud ubuntu@10.99.0.2 'hostname; uptime'

# Permitido: consumo del demo
curl -sk https://10.99.0.2 -o /dev/null -w "%{http_code}\n"

# Prohibido: cloud hacia CORPORATE
ssh ubuntu@10.99.0.2 'ping -c 3 -W 2 10.20.20.10'   # debe fallar

# Prohibido: cloud hacia laboratorios
ssh ubuntu@10.99.0.2 'nc -vz -w 3 10.20.50.30 22'   # debe fallar

# Verificar que no hay puertos internos publicados
nmap -Pn -p- --min-rate 2000 <IP_PUBLICA_CLOUD>
```

### Resultado esperado
- Handshake reciente, `latest handshake` < 2 min.
- Ping y SSH por el túnel funcionan.
- Los intentos cloud → CORPORATE y cloud → TARGET fallan por regla.
- El escaneo de la IP pública muestra solo 443 (y 22 si se decidió abrirlo restringido).

### Evidencias
`wg show`, capturas de las pruebas positivas y negativas, salida de `nmap` sobre la IP
pública, captura de la Security List de OCI y de `ufw status`.

### Interpretación
El valor del túnel no es "conectar", es **conectar solo lo necesario**. Una VPN que da
acceso total a la red interna convierte el cloud en la puerta de entrada.

### Mitigación
Reglas de firewall en ambos extremos; claves rotadas; 22 restringido por IP de origen;
`fail2ban`; monitoreo de intentos de conexión; separar el demo de cualquier servicio interno.

---

## Resumen de escenarios

| # | Escenario | Detección esperada | Dificultad | Semana |
|---|---|---|---|---|
| 1 | Reconocimiento y enumeración | Suricata | Baja | 6 |
| 2 | VAPT web | Wazuh (host) / logs web | Media | 6 |
| 3 | Auditoría SSH | Wazuh (auth) | Baja | 6 |
| 4 | Escalamiento controlado | Wazuh (FIM/sudo) | Media | 6 |
| 5 | Detección con Suricata | Suricata → Wazuh | Media | 7 |
| 6 | Correlación Wazuh | Regla 100501 | Alta | 7 |
| 7 | Gestión de incidentes | Proceso | Media | 8 |
| 8 | Automatización Shuffle | Wazuh → SOAR → pfSense | Alta | 8 |
| 9 | Aislamiento de VLAN | Logs de firewall | Baja | 9 |
| 10 | VPN local–cloud | Logs + `wg` | Media | 9 |
