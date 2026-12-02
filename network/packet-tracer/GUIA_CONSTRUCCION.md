# Guía de construcción en Cisco Packet Tracer

**Objetivo:** ensamblar la topología completa, conectada y funcional, en **15 pasos**
aproximadamente 4–6 horas de trabajo manual.
**Archivo final:** `network/packet-tracer/SENTINEL-LAB.pkt`
**Requisito previo:** leer [`DISENO_PT.md`](DISENO_PT.md) §2 y §3 (topología y direccionamiento).

> **Aviso honesto sobre el archivo `.pkt`.** Packet Tracer es una aplicación de
> escritorio propietaria y el `.pkt` es un formato binario cifrado que **no se puede
> generar por texto**. Esta guía produce el archivo: se sigue el orden y se pega cada
> bloque de `configs/`. No hay atajo por línea de comandos y no existe version
> oficial para Kali; por eso el `.pkt` es un entregable que **se construye**, no que
> se descarga.

---

## Paso 0 — Preparación (10 min)

1. Abrir Packet Tracer 8.2 o superior.
2. `File > New`.
3. Guardar de inmediato como `SENTINEL-LAB.pkt` en esta carpeta.
4. `Options > Preferences > Show device name labels` **activado**: sin esto no se
   puede auditar el diseño.
5. En la barra superior, `Connection type: Automatic`.
6. Activar `Options > Preferences > Miscellaneous > Enable Port Labels`? No es necesario:
   basta con etiquetar las interfaces al configurarlas.
7. Dejar abierta esta guía y la carpeta `configs/`.

**Checkpoint:** el archivo existe y está vacío. A partir de aquí **guardar cada 15 min**.

---

## Paso 1 — Núcleo: R-CORE y SW-CORE (30 min)

1. Arrastrar un **Router 2911**, renombrarlo `R-CORE` (clic en el nombre, F2).
2. Arrastrar un **Switch 3560-24PS**, renombrarlo `SW-CORE`.
3. Cablear: `R-CORE Gi0/0` → `SW-CORE Gi0/1` (Automático).
4. Abrir `R-CORE` → pestaña **CLI** → escribir `enable` y pegar el bloque de
   [`configs/R-CORE.cfg`](configs/R-CORE.cfg) (la parte de interfaces y ACL, hasta
   antes de `line con`). Pegar de una vez funciona en PT 8.x:
   `configure terminal` y después pegar todo el bloque.
5. Abrir `SW-CORE` → **CLI** → pegar [`configs/SW-CORE.cfg`](configs/SW-CORE.cfg).
6. Generar la llave SSH en R-CORE (es interactivo, no se puede pegar):

```text
R-CORE(config)# crypto key generate rsa modulus 1024
```

7. `R-CORE# write memory` y `SW-CORE# write memory`.

**Checkpoint — pegar y verificar:**

```text
R-CORE# show ip interface brief
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     unassigned      YES NVRAM  up                    up
GigabitEthernet0/0.10   10.20.10.1      YES NVRAM  up                    up
GigabitEthernet0/0.20   10.20.20.1      YES NVRAM  up                    up
... (las 9 subinterfaces, todas up/up)
GigabitEthernet0/1      10.20.255.1     YES NVRAM  up                    up          <- aun sin ASA: down
```

```text
SW-CORE# show interfaces trunk
Port      Mode         Encapsulation  Status        Native vlan
Gi0/1     on           802.1q         trunking      999
Fa0/1     on           802.1q         trunking      999
```

> Si `Gi0/0.10` aparece **down/down**, el trunk no esta pasando la VLAN 10. Revisar
> `show interfaces trunk` en SW-CORE: el puerto debe decir `trunking` y la VLAN 10 debe
> estar en `Vlans allowed and active`.

---

## Paso 2 — Switches de acceso (25 min)

1. Cuatro **Switch 2960-24TT**: `SW-ACC1`, `SW-ACC2`, `SW-ACC3`, `SW-DMZ`.
2. Cablear desde SW-CORE: `Fa0/1→SW-ACC1 Gi0/1`, `Fa0/2→SW-ACC2 Gi0/1`,
   `Fa0/3→SW-ACC3 Gi0/1`, `Fa0/4→SW-DMZ Gi0/1`.
3. Pegar en cada uno su archivo: [`SW-ACC1.cfg`](configs/SW-ACC1.cfg),
   [`SW-ACC2.cfg`](configs/SW-ACC2.cfg), [`SW-ACC3.cfg`](configs/SW-ACC3.cfg),
   [`SW-DMZ.cfg`](configs/SW-DMZ.cfg).
4. `write memory` en los cuatro.

**Checkpoint:**

```text
SW-ACC1# show vlan brief
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
10   MANAGEMENT                       active    Fa0/1
20   CORPORATE                        active    Fa0/2, Fa0/3, Fa0/4
```
Y en SW-CORE `show interfaces trunk` debe listar los cuatro puertos `trunking` con
`Vlans allowed on trunk` correctas (10,20 / 40,50,60 / 70,80,90 / 30).

> Si un trunk muestra `Vlans allowed and active` vacio, falta crear la VLAN en ese
> switch: el comando `vlan 30` debe ejecutarse **antes** del `switchport trunk allowed`.

---

## Paso 3 — Hosts de MANAGEMENT, CORPORATE y DMZ (20 min)

| Dispositivo | Modelo PT | Conexión | IP |
|---|---|---|---|
| `PC-MGMT` | PC-PT | SW-ACC1 Fa0/1 | `10.20.10.10/24`, gw `10.20.10.1` |
| `SRV-CORP-SVC` | Server-PT | SW-ACC1 Fa0/2 | `10.20.20.10/24`, gw `10.20.20.1` |
| `PC-CORP-01` | PC-PT | SW-ACC1 Fa0/3 | DHCP (ver §1 de `configs/servidores.md`) |
| `PC-CORP-02` | PC-PT | SW-ACC1 Fa0/4 | DHCP + port-security |
| `SRV-DMZ-WEB` | Server-PT | SW-DMZ Fa0/1 | `10.20.30.10/24` |
| `SRV-DMZ-APP` | Server-PT | SW-DMZ Fa0/2 | `10.20.30.11/24` |

**PC-MGMT:** `Desktop > IP Configuration > Static`, IP `10.20.10.10`, máscara
`255.255.255.0`, gateway `10.20.10.1`, DNS `10.20.20.10`.

**SRV-CORP-SVC:** configurar IP en la pestaña *Config* y los servicios en
*Services* con la tabla de [`configs/servidores.md`](configs/servidores.md) §1
(DHCP con 4 ámbitos, DNS con 13 registros, HTTP encendido).

**Checkpoint:** desde `PC-CORP-01`, `ipconfig /renew` debe entregar
`10.20.20.100`–`199`, gateway `10.20.20.1`. Si entrega `169.254.x.x`, el ámbito DHCP
no está encendido o el switch no está en la VLAN 20.

---

## Paso 4 — Laboratorio ofensivo y objetivos (20 min)

| Dispositivo | Modelo PT | Conexión | IP |
|---|---|---|---|
| `PC-ATTACK` | PC-PT | SW-ACC2 Fa0/1 | `10.20.40.20/24`, gw `10.20.40.1` |
| `SRV-TARGET-01` | Server-PT | SW-ACC2 Fa0/2 | `10.20.50.20/24` |
| `SRV-TARGET-02` | Server-PT | SW-ACC2 Fa0/3 | `10.20.50.30/24` |
| `SRV-TARGET-03` | Server-PT | SW-ACC2 Fa0/4 | `10.20.50.40/24` |
| `SRV-SYSLOG` | Server-PT | SW-ACC2 Fa0/5 | `10.20.60.10/24` |
| `SRV-AAA` | Server-PT | SW-ACC2 Fa0/6 | `10.20.60.11/24` |

`SRV-CORP-SVC` entrega DHCP a `PC-ATTACK` por `ip helper-address`; por eso la
dirección debe caer en `10.20.40.100–150`. Si no, revisar el helper y la ACL
`ACL-ATTACK-BASE` (que permite `udp any host 10.20.20.10 eq 67`).

`SRV-SYSLOG`: *Services → Syslog ON*, *NTP ON*, *TFTP ON*.
`SRV-AAA`: *Services → AAA ON* con usuario `netadmin`.

**Checkpoint:**

```text
PC-ATTACK> ping 10.20.40.1        -> responde (gateway)
PC-ATTACK> ping 10.20.50.20       -> NO responde (ACL-ATTACK-BASE, laboratorio desarmado)
PC-ATTACK> ping 10.20.10.10        -> NO responde (aislamiento)
```

> Este ultimo resultado es **correcto y esperado**: el laboratorio esta "desarmado".
> En el Paso 12 se arma y entonces si responde. Si responde ahora, la ACL no se aplico.

---

## Paso 5 — IoT, invitados y respaldo (20 min)

| Dispositivo | Modelo PT | Conexión | IP |
|---|---|---|---|
| `IoT-CAM` | Camera | SW-ACC3 Fa0/2 | DHCP `10.20.70.100+` |
| `IoT-SENSOR` | Siren/Lamp | SW-ACC3 Fa0/3 | DHCP |
| `AP-GUEST` | AccessPoint-PT | SW-ACC3 Fa0/4 | sin IP (puente) |
| `Laptop-GUEST` | Laptop-PT | inalámbrico | DHCP `10.20.80.100+` |
| `LAPTOP-GUEST-CABLE` | Laptop-PT | SW-ACC3 Fa0/5 | DHCP (respaldo del AP) |
| `SRV-BACKUP` | Server-PT | SW-ACC3 Fa0/1 | `10.20.90.10/24` |

**En `AP-GUEST`:** `Config > Port 1` debe estar en `VLAN 80`? Packet Tracer no
permite mapear SSID a VLAN en el modelo `AccessPoint-PT`. La solución correcta:

1. El puerto del `AP-GUEST` va al switch en un access port de VLAN 80 (ya hecho).
2. `Config > Wireless` (o `GUI > Wireless`): SSID `SENTINEL-GUEST`, **sin seguridad**
   (es un laboratorio aislado; se documenta como limitación: WPA2 es opcional si se
   agrega en `Config > Wireless Security`).
3. El `AP-GUEST` **no** enruta: los invitados quedan en VLAN 80 por el puerto de acceso.

Si el AP no entrega DHCP, usar `LAPTOP-GUEST-CABLE`, que está cableado en VLAN 80.
**El DHCP de invitados lo entrega `SRV-CORP-SVC`** por `ip helper-address` en R-CORE.

**Checkpoint:** `Laptop-GUEST > ipconfig` debe dar `10.20.80.10x`, gw `10.20.80.1`, y
`ping 10.20.20.10` debe **fallar** (aislamiento de invitados).

---

## Paso 6 — ASA-PERIMETRO (25 min)

1. **Security > ASA 5506-X**, renombrar `ASA-PERIMETRO`.
2. Cablear `R-CORE Gi0/1` → `ASA Gi1/1` (inside) y `ASA Gi1/2` → `R-EDGE Gi0/1` (outside).
3. `CLI` → `enable` (sin contraseña la primera vez) → `configure terminal` → pegar
   [`configs/ASA-PERIMETRO.cfg`](configs/ASA-PERIMETRO.cfg).
4. Generar llave RSA:

```text
ASA-PERIMETRO(config)# crypto key generate rsa modulus 1024
```

5. `write memory`.

**Checkpoint:**

```text
ASA-PERIMETRO# show interface ip brief
Interface          IP-Address      OK? Method Status                Protocol
GigabitEthernet1/1 10.20.255.2     YES manual up                    up
GigabitEthernet1/2 198.51.100.2     YES manual up                    up
```

```text
ASA-PERIMETRO# show access-list
access-list OUTSIDE-IN; 7 elements
...
```

> Si el ASA pide `ciscoasa>` y rechaza los comandos, la version de PT usa
> `enable` sin contraseña y luego `configure terminal`. Si el ASA no arranca,
> `File > Preferences > Enable device configuration`? No existe: esperar 30 segundos
> a que el dispositivo simulado termine de bootear.

---

## Paso 7 — R-EDGE, R-ISP y el "Internet" (30 min)

1. Dos **Router 2911**: `R-EDGE` y `R-ISP`.
2. Cablear: `R-EDGE Gi0/0` → `R-ISP Gi0/0`; `R-ISP Gi0/1` → `SRV-INTERNET Fa0`;
   `R-ISP Gi0/2` → `R-SUCURSAL Gi0/0` (este ultimo en el Paso 9).
3. Pegar [`configs/R-EDGE.cfg`](configs/R-EDGE.cfg) y [`configs/R-ISP.cfg`](configs/R-ISP.cfg).
4. `SRV-INTERNET`: IP `203.0.113.10/24`, gw `203.0.113.1`, DNS `8.8.8.8`;
   *Services → HTTP ON*; *Services → DNS ON* con `www.sentinel-demo.com → 203.0.113.10`.

**Checkpoint:**

```text
R-EDGE# show ip nat translations
Pro  Inside global       Inside local        Outside local       Outside global
tcp  200.1.1.2:8080      10.20.30.10:80      ---                 ---
icmp 200.1.1.2:1          10.20.20.20:1        203.0.113.10:1       203.0.113.10:1
```

Es decir: al hacer `ping 203.0.113.10` desde `PC-CORP-01`, debe aparecer una
traduccion PAT en la tabla. Si la tabla esta vacia, `Gi0/0` no tiene `ip nat outside`
o falta la ACL `NAT-SOURCES`.

> **Riesgo conocido:** la exclusion de NAT hacia la sede remota usa una **ACL extendida**
> en `ip nat inside source list`. En algunas versiones de PT esa exclusion no se
> respeta. Si el trafico a `10.30.0.0/24` sale con origen `200.1.1.2`, aplicar el
> **Plan B** (route-map) del anexo de `R-EDGE.cfg`. Es el unico punto del montaje que
> puede requerir ajuste manual.

---

## Paso 8 — Publicacion de la DMZ (10 min)

Con `R-EDGE` y `ASA` arriba, desde `SRV-INTERNET` abrir el navegador:

```text
http://200.1.1.2:8080     -> portada de SRV-DMZ-WEB
https://200.1.1.2:8443     -> portada de SRV-DMZ-WEB
```

**Checkpoint:** la pagina abre. Si no abre:

| Sintoma | Causa probable | Correccion |
|---|---|---|
| `Request Timeout` | Falta `ip nat inside source static tcp` | Revisar `show ip nat translations` |
| Abre pero pagina de error | HTTP apagado en SRV-DMZ-WEB | *Services → HTTP ON* |
| Abre desde CORP pero no desde Internet | Falta regla en `ACL-WAN-IN` de R-EDGE | Agregar `permit tcp any host 200.1.1.2 eq 8080` |
| Abre pero el ASA registra deny | Falta `permit tcp any host 10.20.30.10 eq www` | Revisar `OUTSIDE-IN` del ASA |

---

## Paso 9 — Sede remota y enlace hibrido (30 min)

1. **Router 2911** `R-SUCURSAL`, **Switch 2960-24TT** `SW-SUCURSAL`, **PC-PT** `PC-SUC-01`.
2. Cablear `R-SUCURSAL Gi0/0` → `R-ISP Gi0/2`; `Gi0/1` → `SW-SUCURSAL Gi0/1`;
   `SW-SUCURSAL Fa0/1` → `PC-SUC-01`.
3. Pegar [`configs/R-SUCURSAL.cfg`](configs/R-SUCURSAL.cfg) y
   [`configs/SW-SUCURSAL.cfg`](configs/SW-SUCURSAL.cfg).
4. `PC-SUC-01`: IP `10.30.0.10/24`, gw `10.30.0.1`, DNS `10.20.20.10`.

**Checkpoint — el tunel debe estar "up":**

```text
R-EDGE# show interface tunnel0
Tunnel0 is up, line protocol is up
  Internet address is 10.99.0.1/30
  Tunnel source 200.1.1.2, destination 200.1.1.10

R-SUCURSAL# show interface tunnel0
Tunnel0 is up, line protocol is up
  Internet address is 10.99.0.2/30
```

**Prueba del enlace hibrido:**

```text
PC-CORP-01> ping 10.30.0.10        -> responde (via tunel)
PC-SUC-01>  ping 10.20.20.10       -> responde (via tunel)
PC-SUC-01>  ping 200.1.1.1          -> responde (Internet, PAT de la sede)
```

> Si el tunel queda `up/up` pero no hay ping, faltan las rutas estaticas:
> `ip route 10.20.0.0 255.255.0.0 10.99.0.1` en R-SUCURSAL y
> `ip route 10.30.0.0 255.255.255.0 Tunnel0` en R-EDGE. Verificar con
> `show ip route` en ambos.

---

## Paso 10 — Logging centralizado (10 min)

1. Confirmar `SRV-SYSLOG` con Syslog ON y `10.20.60.10`.
2. En R-CORE, SW-CORE, ASA, R-EDGE ya existe `logging host 10.20.60.10`.
3. En los switches de acceso, agregar si falta:

```text
logging host 10.20.60.10
```

4. En `PC-ATTACK`, generar un intento que la ACL registre:

```text
PC-ATTACK> ping 10.20.10.10
```

**Checkpoint:** la pestaña *Services → Syslog* de `SRV-SYSLOG` muestra entradas con
la hora y la IP de origen (`10.20.40.20`). Es la **evidencia principal** de que la
politica esta activa: sin esto, el diseno no se puede demostrar.

> Packet Tracer registra solo los *deny* con `log` de las ACL y los eventos propios del
> equipo. No hay correlacion ni firmas: eso queda en el anexo de laboratorio real
> (Wazuh/Suricata). Es una limitacion declarada, no un fallo del montaje.

---

## Paso 11 — Armar y desarmar el escenario (15 min)

1. Guardar el archivo como `SENTINEL-LAB.pkt` (estado "desarmado").
2. Guardar una copia: `SENTINEL-LAB-ESCENARIO.pkt`.
3. En la copia, cambiar la ACL del puerto de la VLAN 40:

```text
R-CORE(config)# interface GigabitEthernet0/0.40
R-CORE(config-if)# no ip access-group ACL-ATTACK-BASE in
R-CORE(config-if)# ip access-group ACL-ATTACK-SCENARIO in
```

4. Verificar que ahora el ataque **si** alcanza los objetivos:

```text
PC-ATTACK> ping 10.20.50.20      -> responde
PC-ATTACK> ping 10.20.10.10       -> NO responde (sigue aislado)
PC-ATTACK> ping 203.0.113.10       -> NO responde (sin salida a Internet)
```

5. Al terminar el escenario, **revertir**:

```text
R-CORE(config)# interface GigabitEthernet0/0.40
R-CORE(config-if)# no ip access-group ACL-ATTACK-SCENARIO in
R-CORE(config-if)# ip access-group ACL-ATTACK-BASE in
```

**Este paso es la demostracion de control de cambio**: el laboratorio no queda
"armado" de forma permanente. Sin la reversion, el diseno incumple ADR-002.

---

## Paso 12 — Verificacion final (30 min)

Seguir [`VERIFICACION_PT.md`](VERIFICACION_PT.md) completa y guardar las capturas en
`evidence/pt-<fecha>/`. Como minimo, las 12 capturas obligatorias:

| # | Captura | Comando u operacion |
|---:|---|---|
| 1 | Subinterfaces | `R-CORE# show ip interface brief` |
| 2 | Trunks | `SW-CORE# show interfaces trunk` |
| 3 | VLANs | `SW-ACC1# show vlan brief` |
| 4 | ACL aplicadas | `R-CORE# show ip access-lists` |
| 5 | NAT | `R-EDGE# show ip nat translations` |
| 6 | Publicacion DMZ | navegador `http://200.1.1.2:8080` |
| 7 | Aislamiento | `PC-ATTACK> ping 10.20.10.10` (falla) |
| 8 | TARGET sin Internet | `SRV-TARGET-01` → `ping 203.0.113.10` (falla) |
| 9 | Tunel | `R-EDGE# show interface tunnel0` |
| 10 | Hibrido | `PC-SUC-01> ping 10.20.20.10` |
| 11 | Syslog con deny | `SRV-SYSLOG > Services > Syslog` |
| 12 | Port-security | `SW-ACC1# show port-security interface fa0/4` |

---

## Paso 13 — Exportar y respaldar (10 min)

1. `File > Save` sobre `SENTINEL-LAB.pkt`.
2. Respaldar configuraciones reales (opcional, con `SRV-BACKUP` + TFTP):

```text
R-CORE# copy running-config tftp:
```

3. Guardar las capturas en `evidence/pt-<fecha>/` con el nombre de la tabla anterior.
4. Anotar en `evidence/pt-<fecha>/REGISTRO.md`: fecha, version de PT, quien construyo,
   que capturas se tomaron y **que no se pudo demostrar**.

---

## Anexo — Tiempos y orden recomendado

| Paso | Contenido | Tiempo | Depende de |
|---:|---|---:|---|
| 0 | Preparacion y guardado | 10 min | — |
| 1 | R-CORE + SW-CORE | 30 min | 0 |
| 2 | Switches de acceso | 25 min | 1 |
| 3 | MGMT, CORP, DMZ | 20 min | 2 |
| 4 | ATTACK, TARGET, SOC | 20 min | 2 |
| 5 | IoT, GUEST, BACKUP | 20 min | 2 |
| 6 | ASA | 25 min | 1 |
| 7 | R-EDGE, R-ISP, Internet | 30 min | 6 |
| 8 | Publicacion DMZ | 10 min | 7 |
| 9 | Sede remota y tunel | 30 min | 7 |
| 10 | Logging centralizado | 10 min | 3–9 |
| 11 | Armar/desarmar escenario | 15 min | 9 |
| 12 | Verificacion final | 30 min | todos |
| 13 | Exportar y respaldar | 10 min | 12 |
| **Total** | | **≈ 4 h 45 min** | |

### Orden alternativo si el tiempo es corto

Si solo hay 2 horas, construir los pasos **0, 1, 2, 3, 6, 7, 8, 11 y 12**: quedan
demostrados el enrutamiento inter-VLAN, el aislamiento, el NAT, la publicacion y el
registro. La sede remota y los objetivos se documentan con las capturas de diseno y se
declaran como **[Disenado, no simulado]** — nunca como validados.
