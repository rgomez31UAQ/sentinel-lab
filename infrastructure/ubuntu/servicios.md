# Servidores y servicios empresariales

**Base:** Ubuntu Server 24.04 LTS (amd64 en local, arm64 en cloud).

---

## 1. Inventario de servidores

| Host | VLAN | IP | RAM | Servicios |
|---|---|---|---:|---|
| `corp-files` | 20 | 10.20.20.10 | 1.5 GB | Samba/NFS interno, cuotas, NTP secundario |
| `dmz-proxy` | 30 | 10.20.30.10 | 1 GB | Nginx reverse proxy, TLS |
| `dmz-app` | 30 | 10.20.30.11 | 1 GB | Aplicación de demostración (contenedor) |
| `backup-nas` | 90 | 10.20.90.10 | 1 GB | rsync, snapshots, verificación de respaldo |
| `soc-wazuh` | 60 | 10.20.60.10 | 7 GB | Wazuh all-in-one |
| `soc-shuffle` | 60 | 10.20.60.20 | 3 GB | Shuffle (Docker) |

---

## 2. Endurecimiento común (todos los servidores)

| Control | Configuración |
|---|---|
| SSH | `PermitRootLogin no`, `PasswordAuthentication no`, `MaxAuthTries 3` |
| Usuarios | Uno administrativo con `sudo`; sin cuentas compartidas |
| Firewall local | `ufw` con política `deny incoming`, `allow outgoing` |
| Actualizaciones | `unattended-upgrades` para parches de seguridad |
| NTP | `chrony` apuntando a pfSense |
| Auditoría | `auditd` con reglas mínimas |
| Registro | `journald` con límite de tamaño |
| Servicios | Solo los necesarios; revisar `ss -tulpn` |
| Kernel | `sysctl` básico: `net.ipv4.conf.all.rp_filter=1`, `kernel.dmesg_restrict=1` |

### Plantilla de `sshd_config`

```
Port 22
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
LoginGraceTime 20
ClientAliveInterval 300
ClientAliveCountMax 2
AllowUsers <usuario_admin>
X11Forwarding no
```

---

## 3. `dmz-proxy` — Nginx reverse proxy

| Virtual host | Backend | Uso |
|---|---|---|
| `demo.sentinel.lab` | `dmz-app:8080` | Aplicación de demostración |
| `status.sentinel.lab` | local | Página de estado del servicio |

Cabeceras de seguridad:

```
add_header Strict-Transport-Security "max-age=31536000" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "DENY" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
server_tokens off;
```

**Regla:** en la DMZ **no** se publica Juice Shop ni ningún objetivo vulnerable. Esos viven en
TARGET-LAB y no son accesibles desde Internet.

---

## 4. `backup-nas` — respaldos

| Elemento | Política |
|---|---|
| Origen | Configuraciones de pfSense, reglas de Wazuh, playbooks, documentos |
| Destino | `/srv/backup/<host>/<fecha>/` |
| Método | `rsync -a --delete` desde MGMT (nunca desde el host respaldado) |
| Frecuencia | Semanal + antes de cada cambio mayor |
| Verificación | `sha256sum` comparado y prueba de restauración mensual |
| Retención | 4 semanales + 3 mensuales |
| Acceso | Solo desde MGMT (22, 873) |

**Principio:** el respaldo se **jala** desde un host administrativo; el servidor respaldado no
escribe en el NAS. Así, un host comprometido no puede destruir sus propios respaldos.

### Verificación de restauración (obligatoria)

```bash
# Prueba de integridad
sha256sum -c manifest.sha256

# Prueba de restauración en directorio temporal
rsync -a --dry-run /srv/backup/pfsense/2026-01-15/ /tmp/prueba_restauracion/
```

Un respaldo no verificado no es un respaldo.

---

## 5. NTP

| Servidor | Rol |
|---|---|
| pfSense | Fuente NTP del laboratorio |
| Resto de hosts | Cliente `chrony` |

**Motivo:** sin hora sincronizada, la correlación de eventos y la línea de tiempo forense no
sirven. Es un requisito de evidencia, no una comodidad.

---

## 6. Pruebas de aceptación

| # | Prueba | Comando | Esperado |
|---|---|---|---|
| 1 | SSH sin contraseña | `ssh usuario@host` | Solo con llave |
| 2 | Root SSH bloqueado | `ssh root@host` | Rechazado |
| 3 | Firewall activo | `ufw status` | `active`, reglas mínimas |
| 4 | NTP sincronizado | `chronyc tracking` | Offset < 100 ms |
| 5 | Proxy responde | `curl -kI https://10.20.30.10` | 200/301 |
| 6 | Respaldo íntegro | `sha256sum -c` | OK |
| 7 | Solo puertos necesarios | `ss -tulpn` | Lista documentada |

---

## 7. Riesgos

| Riesgo | Mitigación |
|---|---|
| Servicio innecesario expuesto | Revisión de `ss -tulpn` y `ufw status` |
| Respaldo en el mismo host | NAS en VLAN separada |
| Respaldo nunca probado | Prueba de restauración mensual |
| Reloj desincronizado | NTP obligatorio |
| Configuración manual irrepetible | Ansible en fase 11 |
