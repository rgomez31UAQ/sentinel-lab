# Matriz de pruebas

**Estado:** plantilla. Los resultados se llenan durante la implementación.
**Regla:** una prueba sin evidencia es una prueba no realizada.

**Columnas de resultado real:** `P` = pasa · `F` = falla · `N/E` = no ejecutada · `B` = bloqueada

---

## 1. Pruebas de infraestructura

| ID | Prueba | Comando / método | Resultado esperado | Real | Evidencia |
|---|---|---|---|---|---|
| T-01 | Hipervisor operativo | `virsh list --all` / `pct list` | VMs listadas y arrancables | N/E | Captura |
| T-02 | Bridges por VLAN | `ip -br link show type bridge` | Un bridge por VLAN | N/E | Captura |
| T-03 | pfSense responde en cada VLAN | `ping 10.20.X.1` desde cada VLAN | 0% pérdida | N/E | Captura |
| T-04 | DHCP entrega en VLAN con pool | `dhclient -v` en cliente | IP en rango .100–.199 | N/E | Captura |
| T-05 | DHCP **no** entrega en VLAN estática | `dhclient` en TARGET | Sin oferta | N/E | Captura |
| T-06 | DNS interno resuelve | `dig wazuh.sentinel.lab` | Respuesta 10.20.60.10 | N/E | Salida |
| T-07 | DNS no resuelve desde TARGET | `dig google.com @10.20.50.1` | Sin respuesta | N/E | Salida |

---

## 2. Pruebas de aislamiento (negativas)

| ID | Origen | Destino | Método | Esperado | Real | Evidencia |
|---|---|---|---|---|---|---|
| T-10 | GUEST | CORPORATE | `ping 10.20.20.10` | 100% pérdida | N/E | Captura |
| T-11 | GUEST | MGMT | `nmap -p22 10.20.10.10` | filtrado | N/E | Salida nmap |
| T-12 | TARGET | Internet | `curl -m 5 https://example.com` | timeout | N/E | Captura |
| T-13 | TARGET | WAN (DNS) | `dig @1.1.1.1` | timeout | N/E | Salida |
| T-14 | ATTACK | MGMT | `nmap -p22 10.20.10.10` | filtrado | N/E | Salida |
| T-15 | ATTACK | SOC (dashboard) | `curl -k https://10.20.60.10` | rechazado | N/E | Captura |
| T-16 | DMZ | CORPORATE | `nc -vz 10.20.20.10 22` | rechazado | N/E | Salida |
| T-17 | BACKUP | CORPORATE | `ssh 10.20.20.20` | rechazado | N/E | Salida |
| T-18 | CORPORATE | BACKUP | `ssh 10.20.90.10` | rechazado | N/E | Salida |
| T-19 | IOT | CORPORATE | `ping 10.20.20.10` | 100% pérdida | N/E | Captura |

---

## 3. Pruebas de conectividad permitida

| ID | Origen | Destino | Método | Esperado | Real | Evidencia |
|---|---|---|---|---|---|---|
| T-20 | CORPORATE | DMZ 443 | `curl -k https://10.20.30.10` | 200/301 | N/E | Salida |
| T-21 | MGMT | SOC 443 | `curl -k https://10.20.60.10` | 200 | N/E | Salida |
| T-22 | TARGET | SOC 1514 | `nc -vz 10.20.60.10 1514` | abierto | N/E | Salida |
| T-23 | ATTACK | TARGET 3000 | `curl http://10.20.50.20:3000` | 200 | N/E | Salida |
| T-24 | CORP | Internet | `curl -I https://example.com` | 200/301 | N/E | Salida |
| T-25 | MGMT | BACKUP 873 | `rsync --dry-run` | conexión OK | N/E | Salida |
| T-26 | Local | Cloud (túnel) | `ping 10.99.0.2` | 0% pérdida | N/E | Salida |
| T-27 | Cloud | CORPORATE | `ping 10.20.20.10` | 100% pérdida | N/E | Salida |

---

## 4. Pruebas del SOC

| ID | Prueba | Método | Esperado | Real | Evidencia |
|---|---|---|---|---|---|
| T-30 | Agentes activos | Dashboard → Agents | Todos "Active" | N/E | Captura |
| T-31 | Suricata envía a Wazuh | `grep suricata` en alerts | Decoder `suricata` presente | N/E | Consulta |
| T-32 | Escaneo detectado | `nmap -sS` desde ATTACK | Alerta de firma de escaneo | N/E | ID de alerta |
| T-33 | Fuerza bruta detectada | `hydra` contra target-ubuntu | ≥10 alertas 5760/5710 | N/E | Consulta |
| T-34 | Correlación de fuerza bruta | Regla 100501 | 1 alerta crítica | N/E | ID de alerta |
| T-35 | FIM detecta cambio | `echo >> /etc/hosts` en target | Alerta 550 | N/E | ID de alerta |
| T-36 | Alerta llega a Shuffle | Nivel ≥10 | Ejecución visible | N/E | Captura |
| T-37 | Allowlist respetada | Intento de bloquear 10.20.60.10 | Rechazado | N/E | Log del playbook |
| T-38 | Circuit breaker | Ráfaga de alertas | Automatización detenida + alerta | N/E | Log |
| T-39 | TTL revierte bloqueo | Esperar 60 min o forzar | Alias sin la IP | N/E | Captura antes/después |
| T-40 | Automonitoreo del SOC | Detener analysisd | Alerta 100601 | N/E | ID de alerta |
| T-41 | Retención y espacio | Consulta de índices | < 80% de disco | N/E | Captura |

---

## 5. Pruebas de seguridad del repositorio

| ID | Prueba | Método | Esperado | Real |
|---|---|---|---|---|
| T-50 | Sin secretos | Búsqueda de patrones (`password`, `PRIVATE KEY`, `api_key`) | 0 hallazgos reales | N/E |
| T-51 | Sin llaves privadas | `find . -name "*.key" -o -name "id_*"` | 0 archivos | N/E |
| T-52 | `.gitignore` cubre evidencias pesadas | Revisión | Excluye pcaps, ISOs, VMs | N/E |
| T-53 | Licencias documentadas | Revisión de `REGISTRO_LICENCIAS.md` | 100% de software registrado | N/E |

---

## 6. Resumen de cobertura de pruebas

| Área | Casos | Ejecutados | Pasados | Fallados |
|---|---:|---:|---:|---:|
| Infraestructura | 7 | 0 | 0 | 0 |
| Aislamiento | 10 | 0 | 0 | 0 |
| Conectividad permitida | 8 | 0 | 0 | 0 |
| SOC | 12 | 0 | 0 | 0 |
| Repositorio | 4 | 0 | 0 | 0 |
| **Total** | **41** | **0** | **0** | **0** |

> La tabla se actualiza al cierre de la Semana 9. Un caso en `N/E` **no** cuenta como aprobado.

---

## 7. Formato de evidencia

Cada evidencia se guarda en `evidence/<fecha>/<prueba>/` con:

| Archivo | Contenido |
|---|---|
| `captura.png` | Salida visual (dashboard, consola, Wireshark) |
| `salida.txt` | Salida de terminal en texto, con comando visible |
| `nota.md` | Qué se probó, resultado, interpretación, quién y cuándo |

**Convención de nombre:** `T-32_20260115_nmap_scan.png`

---

## 8. Pruebas que no se pueden ejecutar en esta fase

| Prueba | Motivo | Cómo se declara |
|---|---|---|
| Trunking 802.1Q físico | Sin cable/switch | Limitación del entorno |
| Ataques a Active Directory | Sin Windows Server | Fuera de alcance |
| Carga y rendimiento | Laboratorio, no producción | No aplica |
| Alta disponibilidad | Sin clustering | Fuera de alcance |
