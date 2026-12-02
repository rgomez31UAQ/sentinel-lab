# VPN site-to-site con WireGuard

**Objetivo:** conectar el laboratorio local con la VM de demostración en OCI, permitiendo
solo los flujos necesarios.

---

## 1. Topología

| Extremo | Rol | IP del túnel | Puerto |
|---|---|---|---|
| pfSense (local) | Servidor WireGuard | 10.99.0.1/24 | 51820/udp |
| `cloud-demo` (OCI) | Cliente | 10.99.0.2/24 | efímero |

```
[Laboratorio 10.20.0.0/16] ── pfSense ══ túnel 10.99.0.0/24 ══ cloud-demo ── Internet 443
```

---

## 2. Generación de llaves (local, nunca en el repositorio)

```bash
umask 077
wg genkey | tee /root/wg-local.key | wg pubkey > /root/wg-local.pub
wg genkey | tee /root/wg-cloud.key | wg pubkey > /root/wg-cloud.pub
wg genpsk > /root/wg.psk

chmod 600 /root/wg-*.key /root/wg.psk
# Guardar copia cifrada fuera del repositorio (gestor de secretos o USB cifrado)
```

**Prohibido:** commitear `*.key`, `*.pub` con nombre identificable o `wg.psk`. Ya están en
`.gitignore`.

---

## 3. Configuración del servidor (pfSense)

pfSense tiene WireGuard como paquete (`System → Package Manager`). Alternativa por consola
si se usa el plugin `wireguard-tools` en una VM Linux que actúe de terminador.

### Interfaz

| Parámetro | Valor |
|---|---|
| Nombre | `wg0` |
| Escucha | 51820/udp |
| Dirección | 10.99.0.1/24 |
| Llave privada | `wg-local.key` |

### Peer (cloud)

| Parámetro | Valor |
|---|---|
| Llave pública | salida de `wg pubkey < wg-cloud.key` |
| Preshared key | `wg.psk` |
| Endpoint | IP pública de OCI:51820 |
| Allowed IPs | `10.99.0.2/32` |
| Keepalive | 25 s |

### Reglas de firewall asociadas

| Interfaz | Acción | Origen | Destino | Puerto |
|---|---|---|---|---|
| WAN | Pass | any | WAN address | 51820/udp |
| WireGuard (`wg0`) | Pass | 10.99.0.2 | 10.20.60.10 | 1514 (opcional, telemetría) |
| WireGuard | Pass | 10.99.0.2 | `LAN address` | 53 (si se requiere DNS) |
| WireGuard | Block | 10.99.0.2 | `LAB_NETS` | any (implícito, pero explícito y con log) |
| MGMT | Pass | 10.20.10.0/24 | 10.99.0.2 | 22 (administración del demo) |

---

## 4. Configuración del cliente (cloud-demo)

```ini
# /etc/wireguard/wg0.conf — PLANTILLA, no contiene llaves reales
[Interface]
Address = 10.99.0.2/24
PrivateKey = <CONTENIDO_DE_wg-cloud.key>
DNS = 1.1.1.1
MTU = 1420

[Peer]
PublicKey = <CONTENIDO_DE_wg-local.pub>
PresharedKey = <CONTENIDO_DE_wg.psk>
Endpoint = <IP_PUBLICA_LABORATORIO>:51820
AllowedIPs = 10.99.0.1/32, 10.20.10.0/24, 10.20.60.0/24
PersistentKeepalive = 25
```

**Decisión clave:** `AllowedIPs` del cliente es **explícito y mínimo**. No se usa
`0.0.0.0/0` (convertiría el túnel en una salida a Internet) ni el bloque completo
`10.20.0.0/16` (daría acceso a los laboratorios de ataque).

Si el laboratorio no tiene IP pública fija, el túnel se inicia desde el cloud con
`PersistentKeepalive`, pero el endpoint cambia: documentar el procedimiento de actualización.

---

## 5. Matriz de flujos a través del túnel

| Origen | Destino | Puerto | Acción |
|---|---|---|---|
| MGMT | cloud-demo | 22 | Permitir |
| CORPORATE | cloud-demo | 443 | Permitir |
| cloud-demo | SOC | 1514 | Permitir (opcional) |
| cloud-demo | 10.20.20.0/24 | any | **Denegar** |
| cloud-demo | 10.20.40.0/24 | any | **Denegar** |
| cloud-demo | 10.20.50.0/24 | any | **Denegar** |
| cloud-demo | 10.20.90.0/24 | any | **Denegar** |
| cloud-demo | Internet | 80/443/53/123 | Permitir |

---

## 6. Verificación

```bash
# En ambos extremos
sudo wg show
# Esperado: peer con "latest handshake" < 2 min y transferencia creciente

# Conectividad del túnel
ping -c 3 10.99.0.1     # desde cloud
ping -c 3 10.99.0.2     # desde MGMT

# Flujos permitidos
curl -sk https://10.99.0.2 -o /dev/null -w "%{http_code}\n"

# Flujos denegados (deben fallar)
ssh ubuntu@10.99.0.2 'nc -vz -w 3 10.20.50.30 22'
ssh ubuntu@10.99.0.2 'ping -c 2 -W 2 10.20.20.10'
```

---

## 7. Rotación y respuesta a incidentes

| Situación | Acción |
|---|---|
| Sospecha de compromiso del cloud | Regenerar llaves y PSK; actualizar ambos extremos; revisar logs |
| Pérdida del equipo | Revocar el peer en pfSense y regenerar |
| Cambio de IP pública | Actualizar `Endpoint` en el cliente |
| Auditoría semestral | Rotar llaves y documentar en el registro de cambios |

---

## 8. Riesgos

| Riesgo | Mitigación |
|---|---|
| `AllowedIPs` demasiado amplio | Lista explícita y revisada |
| Llave privada versionada | `.gitignore` + búsqueda previa a cada commit |
| Túnel usado como pivote hacia la LAN | Regla de bloqueo explícita con log |
| Puerto 51820 escaneado en Internet | Solo UDP, sin respuesta a sondas; fail2ban no aplica; monitorear |
| Dependencia de IP dinámica | Documentar actualización del endpoint |
