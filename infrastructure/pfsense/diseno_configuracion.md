# Diseño de configuración de pfSense

**Versión:** 1.0
**Rol:** único router, firewall, DHCP, DNS y terminador VPN del laboratorio.

---

## 1. Asignación de interfaces

| Interfaz en pfSense | Bridge del hipervisor | VLAN | Nombre | IP |
|---|---|---|---|---|
| `WAN` | `vmbr0` | — | WAN | DHCP del ISP |
| `LAN` | `vmbr10` | 10 | MGMT | 10.20.10.1/24 |
| `OPT1` | `vmbr20` | 20 | CORPORATE | 10.20.20.1/24 |
| `OPT2` | `vmbr30` | 30 | DMZ | 10.20.30.1/24 |
| `OPT3` | `vmbr40` | 40 | ATTACK | 10.20.40.1/24 |
| `OPT4` | `vmbr50` | 50 | TARGET | 10.20.50.1/24 |
| `OPT5` | `vmbr60` | 60 | SOC | 10.20.60.1/24 |
| `OPT6` | `vmbr70` | 70 | IOT | 10.20.70.1/24 |
| `OPT7` | `vmbr80` | 80 | GUEST | 10.20.80.1/24 |
| `OPT8` | `vmbr90` | 90 | BACKUP | 10.20.90.1/24 |

**Nota:** pfSense no usa subinterfaces VLAN cuando recibe un bridge por VLAN; cada bridge ya
está separado. Las subinterfaces `.10`–`.90` existen en el hipervisor para transportar las
VLAN por el trunk físico, no dentro de pfSense.

---

## 2. Servicios por interfaz

| Interfaz | DHCP | DNS Resolver | IPv6 | Notas |
|---|---|---|---|---|
| WAN | No | No | Deshabilitado | Bloquear todo entrante |
| MGMT | No | Sí | No | Administración |
| CORPORATE | Sí | Sí | No | Pool `.100`–`.199` |
| DMZ | No | No | No | Estático |
| ATTACK | Sí | Sí | No | Pool `.100`–`.150` |
| TARGET | No | **No** | No | Estático y sin resolución externa |
| SOC | No | Sí | No | Estático |
| IOT | Sí | Sí | No | Pool `.100`–`.150` |
| GUEST | Sí | Sí | No | Pool `.100`–`.199` |
| BACKUP | No | No | No | Estático |

**Decisión:** TARGET no tiene DNS porque no debe resolver nada: ni interno ni externo.

---

## 3. Rangos DHCP

| Interfaz | Rango | Gateway | DNS | Reservas estáticas |
|---|---|---|---|---|
| CORPORATE | .100–.199 | .1 | 10.20.20.1 | `.10` files, `.20` client01 |
| ATTACK | .100–.150 | .1 | 10.20.20.1 | `.20` kali |
| IOT | .100–.150 | .1 | 10.20.70.1 | `.20`, `.21` |
| GUEST | .100–.199 | .1 | 10.20.80.1 | — |

---

## 4. DNS Resolver (Unbound)

| Parámetro | Valor |
|---|---|
| Modo | Resolver recursivo para VLAN autorizadas |
| Dominio | `sentinel.lab` |
| Host overrides | Ver `network/addressing/dns-records.csv` |
| Acceso | Solo desde MGMT, CORPORATE, SOC, ATTACK, IOT, GUEST |
| Bloqueo | TARGET y BACKUP sin acceso al resolver |
| DNSSEC | Habilitado |

---

## 5. NAT

| Tipo | Regla | Motivo |
|---|---|---|
| Outbound (modo híbrido) | CORPORATE, DMZ, SOC, ATTACK, IOT, GUEST → WAN address | Salida controlada a Internet |
| Outbound | TARGET → **sin regla** | No debe salir |
| Outbound | BACKUP → **sin regla** | No debe salir |
| Port forward | WAN:443 → DMZ `.10`:443 | Solo en fase cloud (demo) |
| Port forward | Cualquier otro | **Prohibido** |

**Verificación:** `Diagnostics → States → NAT` no debe mostrar traducciones desde TARGET.

---

## 6. Aliases

| Alias | Tipo | Contenido |
|---|---|---|
| `RFC1918` | Network group | 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16 |
| `LAB_NETS` | Network group | las 9 subredes del proyecto |
| `SOC_HOSTS` | Host(s) | 10.20.60.10, 10.20.60.20 |
| `TARGET_HOSTS` | Host(s) | 10.20.50.20, .30, .40 |
| `MGMT_NET` | Network | 10.20.10.0/24 |
| `soar_blocklist` | Host(s) | vacío; lo llena Shuffle con TTL |
| `PROTECTED` | Host(s) | gateways, SOC, MGMT, hipervisor — **nunca bloqueables** |

---

## 7. Orden de reglas por interfaz

El orden importa más que las reglas mismas. Para cada interfaz:

1. Reglas de **telemetría saliente** (si aplica).
2. Reglas de **servicio permitido**.
3. Reglas de **bloqueo específico** con log.
4. **Bloqueo final** `* * * * *` con log.

**Nunca** una regla `pass any` antes de los bloqueos: es el error detectado en el repositorio
`soc-lab-free`.

---

## 8. Registro

| Elemento | Valor |
|---|---|
| Syslog remoto | `10.20.60.10:514` (UDP) |
| Formato | RFC 5424 |
| Contenido | Firewall, DHCP, VPN, auth |
| Log local | Circular, 500 MB |
| Reglas con log | Todas las de bloqueo + ATTACK→TARGET + MGMT→SOC |

---

## 9. Endurecimiento de pfSense

| Control | Configuración |
|---|---|
| Acceso web | Solo por HTTPS en MGMT; puerto no estándar documentado |
| SSH | Solo desde MGMT, con llave |
| Usuarios | Admin renombrado; usuario de solo lectura para auditoría |
| Credenciales | Contraseña única de laboratorio, gestionada fuera del repositorio |
| Actualizaciones | Revisión mensual; snapshot previo |
| Servicios innecesarios | Deshabilitados (UPnP, NAT reflection, IPv6 si no se usa) |
| Anti-lockout | Mantener habilitado; documentar la regla |

---

## 10. Respaldo y restauración

```bash
# Respaldo (Diagnostics → Backup & Restore → Download configuration)
# Guardar como: configs/pfsense/config-AAAAMMDD.xml (SANEADO, sin llaves)
```

**Antes de cada cambio:** descargar configuración, anotar en el registro de cambios y crear
snapshot de la VM.

**Restauración:** importar el XML y verificar que las 10 interfaces conservan IP y que las
reglas mantienen el orden.

**Regla de saneamiento:** el XML contiene hashes de contraseñas y llaves de VPN. **Nunca** se
versiona sin limpiar; en el repositorio se guarda solo la estructura y un documento con la
lista de reglas.

---

## 11. Pruebas de aceptación de pfSense

| # | Prueba | Comando | Esperado |
|---|---|---|---|
| 1 | Interfaz arriba | `ifconfig -a` | 10 interfaces con IP correcta |
| 2 | DHCP | `dhclient` en CORPORATE | IP `.100`–`.199` |
| 3 | DNS interno | `dig wazuh.sentinel.lab` | 10.20.60.10 |
| 4 | TARGET sin DNS | `dig google.com @10.20.50.1` | Sin respuesta |
| 5 | NAT | `curl -I https://example.com` en CORPORATE | 200/301 |
| 6 | Sin NAT en TARGET | `curl -m 5 https://example.com` | Timeout |
| 7 | Regla de bloqueo con log | `ping 10.20.20.10` desde GUEST | Falla y aparece en el log |
| 8 | Syslog remoto | Dashboard Wazuh, filtro `pfsense` | Eventos presentes |

---

## 12. Configuraciones que NO se versionan

- `config.xml` completo con hashes y llaves.
- Certificados y llaves privadas de la CA.
- Preshared keys de WireGuard.
- Contraseñas de usuarios.

En su lugar: `configs/pfsense/reglas-resumen.md` (lista ordenada) y
`configs/pfsense/aliases.csv` (nombres y contenidos), sin secretos.
