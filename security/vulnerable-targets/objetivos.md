# Objetivos vulnerables

**VLAN:** 50 (TARGET-LAB)
**Regla maestra:** sin salida a Internet, sin DNS, sin acceso a otras VLAN.

---

## 1. Catálogo de objetivos

| Host | IP | Imagen | RAM | Vulnerabilidades | Escenarios |
|---|---|---|---:|---|---|
| `target-juice` | 10.20.50.20 | OWASP Juice Shop (Docker sobre Ubuntu) | 1 GB | OWASP Top 10 por diseño | 1, 2, 5 |
| `target-ms2` | 10.20.50.30 | Metasploitable 2 | 1 GB | Servicios legacy (FTP, Telnet, SMB, Tomcat…) | 1, 5 |
| `target-ubuntu` | 10.20.50.40 | Ubuntu Server endurecido + fallo intencional | 1 GB | Fallo de permisos **introducido a propósito** | 3, 4, 6 |

### `target-ubuntu`: qué se introduce y por qué

Se configura un fallo controlado (por ejemplo, una entrada de `sudoers` que permite ejecutar
un binario concreto sin contraseña) **documentado en este archivo y visibly etiquetado** en
el sistema con un archivo `/etc/sentinel-lab-fallo-intencional`.

Motivo académico: demostrar escalamiento y detección **sin** depender de exploits públicos
impredecibles. El fallo se revierte con el snapshot al terminar la fase.

**Prohibido:** introducir fallos que permitan salir del laboratorio o afectar al hipervisor.

---

## 2. Origen legítimo de las imágenes

| Imagen | Fuente | Verificación |
|---|---|---|
| Juice Shop | imagen oficial `bkimminich/juice-shop` o `juice-shop` | Digest de la imagen registrado |
| Metasploitable 2 | Descarga oficial de Rapid7 | SHA-256 publicado |
| Ubuntu Server | Ubuntu Releases oficiales | SHA-256SUMS + firma GPG |

**Regla:** hash y fecha de descarga registrados en `inventory/`. Si no hay hash publicado, se
calcula y se documenta (no garantiza origen, pero da trazabilidad).

---

## 3. Contención

| Control | Implementación |
|---|---|
| Sin NAT | pfSense no tiene regla de salida para la VLAN 50 |
| Sin DNS | Sin resolver configurado; el firewall tampoco lo permite |
| Sin rutas laterales | El único gateway es 10.20.50.1 |
| Telemetría | Solo saliente a `10.20.60.10:1514/1515/514` |
| Arranque manual | `virsh start` solo durante el escenario |
| Snapshot obligatorio | Antes de cada escenario, para revertir el estado |
| Apagado al terminar | `virsh shutdown target-*` al cerrar la sesión |

---

## 4. Verificación de contención (obligatoria antes de encender)

```bash
# Desde el objetivo, ya encendido:
curl -m 5 -sS https://example.com >/dev/null && echo "FALLO: tiene Internet" || echo "OK: sin Internet"
dig +time=2 +tries=1 google.com 2>&1 | grep -q "connection timed out" && echo "OK: sin DNS"
nc -vz -w 3 10.20.20.10 22 2>&1 | grep -q refused && echo "OK: sin acceso a CORPORATE"
```

**Si alguna verificación falla:** apagar el objetivo y corregir las reglas antes de continuar.

---

## 5. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Objetivo con salida a Internet | **Crítico**: botnet potencial | Verificación §4 obligatoria |
| Escape de la VM al hipervisor | Crítico | Sin virtfs compartido; sin `--filesystem`; actualizar QEMU |
| Persistencia entre escenarios | Evidencia contaminada | Snapshot y reversión |
| Redistribución de la imagen | Legal | No se versionan binarios |
| Fallo intencional demasiado amplio | Fuga de impacto | Alcance documentado y etiquetado |
