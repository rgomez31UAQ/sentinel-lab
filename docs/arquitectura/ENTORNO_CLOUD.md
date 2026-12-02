# Diseño del entorno cloud

**Objetivo:** demostrar conectividad híbrida con exposición controlada, sin trasladar al
cloud ningún sistema deliberadamente vulnerable.

**Fecha de consulta de precios y cuotas:** 02/12/2026

---

## 1. Comparativa de proveedores

| Proveedor | Oferta gratuita / económica | Recursos | Restricciones relevantes | Veredicto |
|---|---|---|---|---|
| **Oracle Cloud (OCI) Always Free** | Gratis permanente | Ampere A1: 1,500 horas-OCPU y 9,000 GB-hora/mes (= **2 OCPU + 12 GB** en total); 2 × AMD Micro (1/8 OCPU, 1 GB); 200 GB de bloque; 10 TB de salida/mes | Solo en la región *home*; A1 no disponible en Chuncheon; **reclamación de instancias ociosas** (p95 de CPU, red y memoria < 20% durante 7 días); al vencer el trial, si la A1 excede la cuota, se detiene y se borra a los 30 días | **Recomendado**: costo cero, recursos suficientes para un demo |
| Hetzner Cloud | Pago, bajo costo | CX23 2 vCPU/4 GB/40 GB ≈ €5.49–5.99/mes; CX33 4/8/80 ≈ €8.49–8.99; CPX22 2/4/80 ≈ €16.99; IPv4 +€0.50/mes | Precios sin IVA; disponibilidad variable (algunos planes agotados); centros en EU/US/SG | **Alternativa** si OCI no asigna capacidad |
| Otras opciones gratuitas | Varían | — | Cambian con frecuencia y suelen requerir tarjeta | No evaluadas en esta fase |

**Advertencia sobre cifras desactualizadas:** muchas guías siguen citando 4 OCPU / 24 GB
para Always Free. La documentación vigente de Oracle (consultada 02/12/2026) establece
1,500 horas-OCPU y 9,000 GB-hora al mes, equivalentes a 2 OCPU y 12 GB. Se diseña con la
cifra conservadora. Unas 3,000/18,000 horas aplican a cuentas con *upgrade* a Pay As You Go.

---

## 2. Qué se aloja en el cloud (y qué no)

| Se aloja | Justificación |
|---|---|
| Reverse proxy con TLS | Servicio apropiado para exposición controlada |
| Aplicación de demostración propia (estática o API mínima) | Demuestra publicación segura, sin vulnerabilidades intencionales |
| Endpoint WireGuard | Demuestra el enlace site-to-site |
| Página de documentación del proyecto | Valor académico y de portafolio |

| **No** se aloja | Motivo |
|---|---|
| Metasploitable, Juice Shop sin hardening, DVWA | Sería exponer un objetivo vulnerable a Internet |
| Wazuh con datos del laboratorio | Los datos de ataque no salen del entorno controlado |
| Base de datos con datos reales | No hay datos reales en el proyecto |
| Credenciales, llaves o tokens en repositorios públicos | Regla del proyecto |
| Cualquier VM del laboratorio con IP pública | Rompe el aislamiento |

---

## 3. Arquitectura cloud propuesta

```
Internet
   │ 443/tcp (TLS)
   ▼
┌──────────────────── OCI VCN (10.100.0.0/24) ────────────────────┐
│  Security List:                                                 │
│    ingress 443/tcp  desde 0.0.0.0/0                             │
│    ingress 51820/udp desde IP del laboratorio (si aplica)       │
│    ingress 22/tcp   solo desde IP del laboratorio (bastión)     │
│    egress  todo (o restringido a 80/443/53/123)                 │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ cloud-demo — Ubuntu 24.04 LTS (arm64)                    │   │
│  │  - Nginx/Caddy (TLS)                                     │   │
│  │  - app de demostración (contenedor)                      │   │
│  │  - WireGuard (10.99.0.2/24)                              │   │
│  │  - fail2ban + unattended-upgrades + ufw                  │   │
│  │  - usuario sin privilegios, SSH por llave, sin root      │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 4. Dimensionamiento

| Recurso | Asignación | Consumo estimado |
|---|---|---|
| vCPU | 1 OCPU (Ampere A1) | < 20% en reposo |
| RAM | 6 GB | ~1.2 GB |
| Disco de arranque | 50 GB | ~12 GB |
| Bloque adicional | 50 GB (opcional, logs) | — |
| Salida | 10 TB/mes incluidos | < 50 GB |

**Nota:** el 20% de CPU es el umbral de reclamación por inactividad. Un demo con visitas
reales o un *health check* con carga ligera evita el criterio de CPU, pero el de memoria
(<20% de 6 GB = 1.2 GB) es difícil de superar en reposo. **Por eso se documenta el riesgo de
reclamación y el procedimiento de reconstrucción** en lugar de asumir permanencia.

---

## 5. Seguridad del entorno cloud

| Control | Implementación |
|---|---|
| Acceso SSH | Solo por llave; `PasswordAuthentication no`; `PermitRootLogin no` |
| Firewall de host | `ufw` con 22/443/51820 |
| Firewall de red | Security List restrictiva; 22 solo desde IP del laboratorio |
| TLS | Let's Encrypt con renovación automática |
| Actualizaciones | `unattended-upgrades` |
| Protección de fuerza bruta | `fail2ban` en SSH |
| Registro | `journald` + reenvío opcional al SOC por el túnel |
| Mínimo privilegio | Servicios en contenedor, usuario no root |
| Sin secretos en disco | Variables de entorno fuera del repositorio |

---

## 6. VPN site-to-site (WireGuard)

| Parámetro | Valor |
|---|---|
| Red del túnel | 10.99.0.0/24 |
| pfSense (local) | 10.99.0.1/24, escucha 51820/udp |
| VM cloud | 10.99.0.2/24 |
| Cifrado | ChaCha20-Poly1305 |
| Claves | Generadas localmente; **nunca** se versionan |
| Keepalive | 25 s desde el extremo detrás de NAT |

### Flujos permitidos

| Origen | Destino | Puerto | Motivo |
|---|---|---|---|
| MGMT | cloud-demo | 22 | Administración |
| CORP | cloud-demo | 443 | Consumo del demo |
| cloud-demo | SOC | 1514 | Telemetría (opcional) |
| cloud-demo | Internet | 80/443/53/123 | Actualizaciones |

### Flujos denegados

- cloud-demo → CORPORATE, ATTACK-LAB, TARGET-LAB, IOT, GUEST, BACKUP.
- cloud-demo → administración del hipervisor.
- Cualquier iniciación desde Internet hacia el laboratorio (no hay NAT inverso).

---

## 7. Costos

| Concepto | Costo | Fuente / fecha |
|---|---|---|
| Cómputo OCI Always Free | $0 MXN | docs.oracle.com Always Free Resources (02/12/2026) |
| Almacenamiento 200 GB incluido | $0 MXN | ídem |
| Salida 10 TB/mes incluida | $0 MXN | ídem |
| Dominio propio (opcional) | Por cotizar | No se consultó precio verificable |
| Certificado TLS | $0 (Let's Encrypt) | — |
| Alternativa Hetzner CX23 | ≈ €5.99/mes (~$130 MXN, TC referencial) | hetzner.com (02/12/2026) |

**Nota:** la conversión EUR→MXN se indica solo como orden de magnitud; el tipo de cambio
debe fijarse al momento de cotizar.

---

## 8. Procedimiento de alta (planificado, no ejecutado)

1. Crear cuenta y seleccionar región *home*.
2. Crear VCN `sentinel-vcn` (10.100.0.0/24) con subred pública.
3. Crear Security List con solo 443/tcp y 51820/udp (y 22/tcp limitado).
4. Crear instancia A1 Flex (1 OCPU / 6 GB) con Ubuntu 24.04.
5. Generar par de llaves SSH; cargar la pública.
6. Endurecer SSH, habilitar ufw, fail2ban, unattended-upgrades.
7. Instalar Nginx/Caddy y desplegar el demo.
8. Configurar WireGuard y verificar el túnel.
9. Documentar IP, huella de llave, fecha y evidencias.
10. Registrar en `evidence/cloud/` capturas de Security List, `ufw status` y `wg show`.

**Aún no ejecutado:** requiere autorización y una cuenta, que no existe en esta fase.

---

## 9. Riesgos específicos del cloud

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| Reclamación por inactividad | Media | Pérdida de la VM | Actividad periódica; procedimiento de reconstrucción documentado |
| Falta de capacidad A1 en la región | Media | No se crea la instancia | Intentar en otra AD; usar 2 × 1 OCPU; o Hetzner |
| Exposición accidental de un servicio vulnerable | Baja | **Crítico** | Regla de proyecto: nada vulnerable en cloud; revisión de Security List |
| Fuga de llave privada al repositorio | Baja | **Crítico** | `.gitignore`, revisión previa a cada commit |
| Costo inesperado por upgrade | Baja | Económico | No hacer upgrade; monitorear el consumo |
| Dependencia de un proveedor | Media | Académico | El laboratorio local es autosuficiente; el cloud es demostrativo |

---

## 10. Fuentes

- https://docs.oracle.com/en-us/iaas/Content/FreeTier/resourceref.htm (02/12/2026)
- https://www.oracle.com/a/ocom/docs/corporate/pricing/oracle-paas-and-iaas-global-price-list.pdf (02/12/2026)
- https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment (02/12/2026)
- https://www.hetzner.com/cloud (02/12/2026)
