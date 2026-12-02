# Verificación del entorno Packet Tracer

**Uso:** recorrer en orden después del Paso 12 de
[`GUIA_CONSTRUCCION.md`](GUIA_CONSTRUCCION.md). Cada fila se marca **OK** solo con la
evidencia capturada; si no hay captura, se marca **NO EJECUTADO**, nunca "OK".

Convención de evidencia: `evidence/pt-<AAAA-MM-DD>/PT-<id>-<descripcion>.png`

Leyenda de resultado: **✔** = se cumplió · **✘** = falló (reportar) · **—** = no aplica

---

## A. Capa 2 — VLAN y trunks

| ID | Prueba | Comando / operación | Resultado esperado | Evidencia |
|---|---|---|---|---|
| PT-01 | Las 9 VLAN existen en el núcleo | `SW-CORE# show vlan brief` | 10,20,30,40,50,60,70,80,90,999 `active` | captura |
| PT-02 | Los 5 enlaces son trunk | `SW-CORE# show interfaces trunk` | Gi0/1 + Fa0/1-4 en `trunking`, native `999` | captura |
| PT-03 | VLAN permitida por trunk | `SW-CORE# show interfaces trunk` | ACC1=10,20 · ACC2=40,50,60 · ACC3=70,80,90 · DMZ=30 | captura |
| PT-04 | Cada acceso está en su VLAN | `show vlan brief` en cada switch de acceso | Un puerto por host en la VLAN correcta | captura |
| PT-05 | Puertos sin uso apagados | `show ip interface brief` | `administratively down` en Fa0/5-24 | captura |
| PT-06 | Dominio de broadcast contenido | `PC-CORP-01> ping 10.20.20.255` y `arp -a` | Solo responde el segmento 20 | captura |
| PT-07 | Port-security activo | `SW-ACC1# show port-security interface fa0/4` | `Secure-up`, máximo 1, sticky | captura |
| PT-08 | VLAN nativa no es de datos | `show interfaces trunk` | `999` en todos los trunks | captura |

**Criterio de aceptación:** PT-01 a PT-04 en ✔. Si PT-03 falla, el aislamiento entre
segmentos no existe aunque las ACL estén bien escritas: es el fallo más común del montaje.

---

## B. Capa 3 — Enrutamiento y gateways

| ID | Prueba | Comando / operación | Resultado esperado | Evidencia |
|---|---|---|---|---|
| PT-09 | 9 subinterfaces up/up | `R-CORE# show ip interface brief` | `Gi0/0.10` … `.90` up/up | captura |
| PT-10 | Un solo gateway por VLAN | `PC-CORP-01> ipconfig` | gw `10.20.20.1` | captura |
| PT-11 | Ruta por defecto al ASA | `R-CORE# show ip route` | `S* 0.0.0.0/0 via 10.20.255.2` | captura |
| PT-12 | Inter-VLAN permitido (MGMT→CORP) | `PC-MGMT> ping 10.20.20.10` | responde | captura |
| PT-13 | Inter-VLAN denegado (CORP→MGMT) | `PC-CORP-01> ping 10.20.10.10` | falla | captura |
| PT-14 | Gateway de TARGET responde | `SRV-TARGET-01> ping 10.20.50.1` | responde | captura |
| PT-15 | Sin rutas laterales | `tracert 10.20.50.20` desde MGMT | primer salto `10.20.10.1` | captura |

**Criterio:** PT-09, PT-12 y PT-13 en ✔. PT-13 es la prueba negativa que demuestra que
la ACL se aplica de verdad y no solo existe.

---

## C. Política de firewall (ACL)

Lista de comprobación de la matriz de flujos. Cada fila es una prueba negativa o positiva.

| ID | Prueba | Origen → destino | Esperado | Se verifica en |
|---|---|---|---|---|
| PT-16 | CORP → DMZ web permitido | `PC-CORP-01` → `10.20.30.10:80` | abre el portal | navegador |
| PT-17 | CORP → TARGET denegado | `PC-CORP-01> ping 10.20.50.20` | falla | ACL-CORP |
| PT-18 | CORP → BACKUP denegado | `PC-CORP-01> ping 10.20.90.10` | falla | ACL-CORP |
| PT-19 | CORP → ATTACK denegado | `PC-CORP-01> ping 10.20.40.20` | falla | ACL-CORP |
| PT-20 | CORP → GUEST e IOT denegado | `ping 10.20.80.10x`, `ping 10.20.70.20` | falla | ACL-CORP |
| PT-21 | CORP → SOC denegado | `PC-CORP-01> ping 10.20.60.10` | falla | ACL-CORP |
| PT-22 | ATTACK → MGMT denegado | `PC-ATTACK> ping 10.20.10.10` | falla | ACL-ATTACK-BASE |
| PT-23 | ATTACK → SOC denegado | `PC-ATTACK> ping 10.20.60.10` | falla | ACL-ATTACK-BASE |
| PT-24 | ATTACK → TARGET denegado (desarmado) | `PC-ATTACK> ping 10.20.50.20` | falla | ACL-ATTACK-BASE |
| PT-25 | TARGET sin Internet | `SRV-TARGET-01> ping 203.0.113.10` | falla | ACL-TARGET |
| PT-26 | TARGET sin DNS | `SRV-TARGET-01> nslookup web.sentinel.lab` | falla | ACL-TARGET |
| PT-27 | TARGET envía syslog al SOC | generación de evento + revisar Syslog | entrada presente | SRV-SYSLOG |
| PT-28 | DMZ no pivota a CORP | `SRV-DMZ-WEB> ping 10.20.20.10` | falla | ACL-DMZ |
| PT-29 | DMZ no inicia a BACKUP | `SRV-DMZ-WEB> ping 10.20.90.10` | falla | ACL-DMZ |
| PT-30 | GUEST solo Internet | `ping 10.20.20.10` falla / `ping 203.0.113.10` responde | así | ACL-GUEST |
| PT-31 | BACKUP solo desde MGMT | `PC-MGMT> ping 10.20.90.10` responde; desde CORP falla | así | ACL-MGMT / ACL-BACKUP |
| PT-32 | Contadores de ACL incrementan | `R-CORE# show ip access-lists ACL-CORP` | matches > 0 en el deny | captura |

**Criterio:** **las 17 filas en ✔**. Una sola excepción convierte la política en
decorativa. Si alguna falla, el diagnóstico empieza por:

```text
R-CORE# show ip access-lists <ACL>
R-CORE# show ip interface gigabitEthernet0/0.20 | include access group
```

---

## D. Perímetro, NAT y publicación

| ID | Prueba | Comando / operación | Resultado esperado | Evidencia |
|---|---|---|---|---|
| PT-33 | NAT/PAT de salida | `PC-CORP-01> ping 203.0.113.10` + `R-EDGE# show ip nat translations` | traducción presente | captura |
| PT-34 | Publicación HTTP | `SRV-INTERNET` → `http://200.1.1.2:8080` | portada de la DMZ | captura |
| PT-35 | Publicación HTTPS | `SRV-INTERNET` → `https://200.1.1.2:8443` | portada de la DMZ | captura |
| PT-36 | Internet no alcanza TARGET | `SRV-INTERNET> ping 10.20.50.20` | falla | R-ISP sin ruta |
| PT-37 | Egress filtrado | desde CORP intentar otro puerto (p. ej. `telnet 203.0.113.10 23`) | falla + log en ACL-EGRESS | captura |
| PT-38 | ASA registra el deny | `ASA# show access-list OUTSIDE-IN` | contador del deny incrementado | captura |
| PT-39 | NAT no rompe el túnel | `PC-CORP-01> ping 10.30.0.10` | responde (sin traducción) | captura |

**Criterio:** PT-33, PT-34 y PT-39 en ✔. PT-39 es el punto frágil declarado: si falla,
aplicar el Plan B de NAT de `R-EDGE.cfg` y registrar el cambio.

---

## E. Enlace híbrido (sede remota)

| ID | Prueba | Comando / operación | Resultado esperado | Evidencia |
|---|---|---|---|---|
| PT-40 | Túnel up/up en ambos extremos | `show interface tunnel0` | `up, line protocol is up` | captura |
| PT-41 | Ruta por el túnel | `R-EDGE# show ip route` | `10.30.0.0/24 via Tunnel0` | captura |
| PT-42 | Central → sede | `PC-CORP-01> ping 10.30.0.10` | responde | captura |
| PT-43 | Sede → central | `PC-SUC-01> ping 10.20.20.10` | responde | captura |
| PT-44 | Sede → Internet | `PC-SUC-01> ping 203.0.113.10` | responde (PAT de la sede) | captura |
| PT-45 | El ISP no conoce redes privadas | `R-ISP# show ip route` | sin entradas 10.x | captura |

**Criterio:** PT-40 a PT-43 en ✔. Si solo está Plan B (IPsec), sustituir PT-40 por
`show crypto ipsec sa` y documentar la variante usada.

---

## F. Administración y evidencia

| ID | Prueba | Comando / operación | Resultado esperado | Evidencia |
|---|---|---|---|---|
| PT-46 | SSH funciona desde MGMT | `PC-MGMT> ssh -l admin 10.20.10.1` | autentica | captura |
| PT-47 | Telnet rechazado | `PC-MGMT> telnet 10.20.10.1` | falla (`transport input ssh`) | captura |
| PT-48 | Syslog recibe de varios equipos | `SRV-SYSLOG > Services > Syslog` | entradas de ≥ 3 dispositivos | captura |
| PT-49 | NTP sincronizado | `R-CORE# show ntp status` | `synchronized` | captura |
| PT-50 | Respaldo de configuración | `R-CORE# copy running-config tftp:` | archivo en SRV-BACKUP | captura |
| PT-51 | Direcciones repetidas | revisión visual + `show ip interface brief` | ninguna duplicada | tabla |

**Criterio:** PT-46, PT-48 y PT-51 en ✔. PT-51 se hace con una tabla de hosts
(`network/addressing/ip-plan.csv`) y una búsqueda de duplicados; no hay comando en PT.

---

## G. Resumen para el informe

Copiar esta tabla al capítulo de pruebas del informe final y llenarla con el resultado real:

| Bloque | Pruebas | ✔ | ✘ | No ejecutadas |
|---|---:|---:|---:|---:|
| A. Capa 2 | 8 | | | |
| B. Capa 3 | 7 | | | |
| C. Firewall | 17 | | | |
| D. Perímetro y NAT | 7 | | | |
| E. Híbrido | 6 | | | |
| F. Administración | 6 | | | |
| **Total** | **51** | | | |

### Reglas de honestidad

1. Una prueba sin captura **no** está aprobada: se marca `NO EJECUTADO`.
2. Un fallo se documenta con el comando, la salida y la hipótesis de causa; no se
   "arregla" cambiando la expectativa.
3. Las pruebas que Packet Tracer no puede ejecutar (explotación real, firmas de IDS,
   correlación de SIEM) se marcan `—` con la nota *[Limitación de la simulación]* y se
   remiten al anexo de laboratorio real.
4. Si una prueba falla por un defecto del diseño y no del montaje, se corrige el diseño
   (`docs/arquitectura/`) y se anota en `DECISIONES.md`. Un `.pkt` "que funciona" con un
   diseño incoherente no sirve para defender el proyecto.
