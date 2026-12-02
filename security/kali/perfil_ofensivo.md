# Perfil del entorno ofensivo

**Host:** `kali-attack` — 10.20.40.20/24 (VLAN 40)
**Rol:** estación de pruebas autorizadas dentro del laboratorio.

---

## 1. Reglas de uso (no negociables)

1. Todo ataque se dirige a `10.20.40.0/24`, `10.20.50.0/24` y `10.20.60.0/24` — nunca fuera de `10.20.0.0/16`.
2. Antes de cada escenario: `ip route` y confirmación del objetivo.
3. Prohibido usar herramientas de anonimización para alcanzar sistemas externos.
4. Las pruebas se ejecutan solo en las ventanas definidas en el plan.
5. Toda evidencia se guarda con hora y comando.

---

## 2. Software por prioridad

| Prioridad | Herramienta | Escenarios |
|---|---|---|
| **Alta** | Nmap | 1, 3, 5, 9 |
| **Alta** | Burp Suite Community | 2 |
| **Alta** | Nikto, WhatWeb | 2 |
| **Alta** | Hydra | 3, 6 |
| **Alta** | Metasploit Framework | 4 |
| Media | SearchSploit | 4 |
| Media | SQLMap | 2 |
| Media | Gobuster / ffuf | 2 |
| Baja | ZAP | 2 (alternativa) |
| Baja | OpenVAS | 9 (opcional, pesado) |

**Instalación por demanda:** no se instala el catálogo completo de Kali de una vez. Cada
herramienta se agrega cuando el escenario la requiere, se registra y se verifica.

---

## 3. Configuración de red del host

| Parámetro | Valor |
|---|---|
| IP | 10.20.40.20/24 estática |
| Gateway | 10.20.40.1 |
| DNS | 10.20.40.1 (solo para repositorios) |
| Proxy | Ninguno |
| SSH | Deshabilitado salvo para transferir evidencia |

---

## 4. Preparación de la evidencia

```bash
# Estructura por escenario
mkdir -p ~/evidencia/E01_recon/{capturas,salidas}

# Nmap con tres formatos (uno legible, uno parseable, uno greppable)
sudo nmap -sV -oA ~/evidencia/E01_recon/salidas/nmap_targets 10.20.50.0/24

# Captura de tráfico del escenario (opcional, para evidencia de red)
sudo tshark -i eth0 -f "host 10.20.50.30" -w ~/evidencia/E01_recon/captura.pcapng -a duration:120
```

**Regla:** el pcap es evidencia, no se versiona (`.gitignore`); se guarda fuera del repositorio
y se referencia en la nota.

---

## 5. Higiene del entorno ofensivo

| Riesgo | Control |
|---|---|
| Kali comprometido se convierte en pivote | VLAN 40 sin acceso a MGMT, SOC, CORPORATE, BACKUP |
| Herramientas con CVEs propias | Actualización antes de cada fase; no se usan exploits sin revisar |
| Historial con datos sensibles | Historial limpio; sin credenciales reales |
| Persistencia accidental | Snapshots previos; la VM se revierte al estado base al cerrar la fase |
| Descargas de exploits | Solo de Exploit-DB; se revisa el código antes de ejecutar |

---

## 6. Verificación del aislamiento (antes de atacar)

```bash
# Deben fallar (aislamiento)
ping -c 2 -W 2 10.20.10.10     # MGMT
ping -c 2 -W 2 10.20.60.10     # SOC
curl -m 3 -k https://10.20.60.10 -o /dev/null && echo "FALLO DE AISLAMIENTO"

# Debe funcionar (objetivo)
curl -m 5 http://10.20.50.20:3000 -o /dev/null -w "%{http_code}\n"
```

Si alguna prueba de aislamiento falla, **no se ejecuta el escenario**: se corrige la regla y
se documenta el incidente de configuración.
