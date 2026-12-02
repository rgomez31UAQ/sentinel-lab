# Alta y endurecimiento de la VM cloud

**Proveedor:** Oracle Cloud Infrastructure — Always Free
**Instancia:** 1 × `VM.Standard.A1.Flex` (1 OCPU / 6 GB) — Ubuntu Server 24.04 LTS arm64
**Regla maestra:** nada vulnerable se publica en Internet.

---

## 1. Límites reales del Always Free (verificados 02/12/2026)

| Recurso | Límite |
|---|---|
| Ampere A1 | 1,500 h-OCPU y 9,000 GB-h/mes = **2 OCPU + 12 GB en total** |
| AMD Micro | 2 instancias de 1/8 OCPU y 1 GB |
| Bloque | 200 GB combinados (boot + volúmenes) |
| Salida | 10 TB/mes |
| Región | Solo la *home region* |
| Reclamación | Instancias ociosas si p95 de CPU, red y memoria < 20% durante 7 días |

**Advertencia:** si al terminar el trial la instancia supera 2 OCPU/12 GB, Oracle la detiene y
la elimina después de 30 días. Dimensionar por debajo desde el inicio.

---

## 2. Alta (procedimiento planificado)

1. Cuenta y selección de *home region* cercana.
2. VCN `sentinel-vcn` — `10.100.0.0/24`, subred pública.
3. Internet Gateway + Route Table.
4. **Security List (mínima):**

| Dirección | Proto | Puerto | Origen/Destino | Motivo |
|---|---|---|---|---|
| Ingress | TCP | 443 | 0.0.0.0/0 | HTTPS público |
| Ingress | UDP | 51820 | IP del laboratorio | WireGuard |
| Ingress | TCP | 22 | IP del laboratorio | Administración |
| Egress | TCP | 80, 443 | 0.0.0.0/0 | Actualizaciones |
| Egress | UDP | 53, 123 | 0.0.0.0/0 | DNS y NTP |
| Egress | UDP | 51820 | IP del laboratorio | Túnel |

5. Instancia A1 Flex, 1 OCPU / 6 GB, 50 GB de boot.
6. Llave SSH generada localmente; **la privada nunca sale del equipo**.

---

## 3. Endurecimiento del sistema

```bash
# 1. Actualizar
sudo apt update && sudo apt -y upgrade

# 2. Usuario no root y sudo
sudo adduser sentinel
sudo usermod -aG sudo sentinel

# 3. SSH por llave únicamente
sudo tee /etc/ssh/sshd_config.d/99-sentinel.conf >/dev/null <<'EOF'
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
X11Forwarding no
AllowUsers sentinel
EOF
sudo sshd -t && sudo systemctl reload ssh

# 4. Firewall
sudo apt -y install ufw
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 443/tcp
sudo ufw allow from <IP_LABORATORIO> to any port 22 proto tcp
sudo ufw allow from <IP_LABORATORIO> to any port 51820 proto udp
sudo ufw --force enable

# 5. Protección de fuerza bruta
sudo apt -y install fail2ban
sudo systemctl enable --now fail2ban

# 6. Actualizaciones automáticas de seguridad
sudo apt -y install unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades

# 7. NTP
sudo apt -y install chrony && sudo systemctl enable --now chrony
```

**Verificación inmediata:** abrir una segunda sesión SSH **antes** de cerrar la primera. Si se
bloquea el acceso propio, se pierde la instancia.

---

## 4. Servicio de demostración

| Elemento | Decisión |
|---|---|
| Servidor web | Caddy o Nginx con TLS automático |
| Contenido | Página del proyecto + estado del servicio |
| Contenedor | Sí, con usuario no root y sistema de archivos de solo lectura |
| Puertos internos | 8080, publicado solo por el proxy |
| Logs | `journald` con límite; reenvío opcional al SOC por el túnel |

**Prohibido en cloud:** Juice Shop, DVWA, Metasploitable, Wazuh con datos del laboratorio,
cualquier servicio con credenciales por defecto.

---

## 5. Verificación

```bash
# Superficie expuesta (desde fuera)
nmap -Pn -p- --min-rate 2000 <IP_PUBLICA>
# Esperado: solo 443 abierto (22 y 51820 filtrados por Security List/IP de origen)

# Firewall local
sudo ufw status verbose

# SSH endurecido
sudo sshd -T | grep -E "permitrootlogin|passwordauthentication|maxauthtries"

# Túnel
sudo wg show

# Servicios
sudo ss -tulpn
```

---

## 6. Riesgo de reclamación por inactividad

| Escenario | Mitigación |
|---|---|
| Instancia detenida por Oracle | Documentar reconstrucción completa; el laboratorio local no depende de ella |
| Pérdida de datos del demo | El contenido está en Git; se redespliega |
| Cambio de IP pública | Actualizar endpoint de WireGuard |

**Procedimiento de reconstrucción:** este documento + `configs/cloud/` deben bastar para
recrear la VM en menos de una hora. Se prueba en la Semana 9 apagando la instancia y
recreándola.

---

## 7. Costos

| Concepto | Costo |
|---|---|
| Instancia Always Free | $0 |
| Bloque 50 GB | $0 (dentro de 200 GB) |
| Salida | $0 (dentro de 10 TB) |
| Certificado TLS | $0 |
| **Total** | **$0 MXN/mes** |

Si se excede la cuota o se hace *upgrade* a PAYG, se documenta el costo antes de continuar.
