# Presupuesto

**Moneda:** MXN (salvo indicación)
**Fecha de consulta:** 02/12/2026
**Regla:** cada precio tiene fuente y fecha. Los renglones sin precio verificable se marcan
**POR COTIZAR** y no se incluyen en los totales.

> **Advertencia:** los precios son de tiendas en línea mexicanas y cambian con frecuencia.
> No incluyen envío salvo que se indique. Deben reconfirmarse al momento de comprar.
> La conversión EUR→MXN se usa solo como orden de magnitud.

---

## 1. Escenario A — Costo cero (solo software libre)

| Concepto | Costo | Observación |
|---|---|---|
| Hipervisor KVM/libvirt o Proxmox VE | $0 | Proxmox es AGPLv3; suscripción opcional |
| pfSense CE | $0 | Apache 2.0 |
| Wazuh, Suricata, Shuffle | $0 | GPLv2 / GPL-2.0 / AGPL-3.0 |
| Kali, Ubuntu Server, Juice Shop, Metasploitable 2 | $0 | — |
| Packet Tracer | $0 | Uso restringido a contexto académico |
| Cloud (OCI Always Free) | $0 | 2 OCPU + 12 GB, 200 GB, 10 TB de salida |
| Certificado TLS | $0 | Let's Encrypt |
| **Total** | **$0 MXN** | Requiere el hardware ya disponible |

**Limitación del escenario A:** sin cable Ethernet ni switch no se demuestra trunk 802.1Q
físico; la segmentación queda en el hipervisor.

---

## 2. Escenario B — Bajo costo (hardware mínimo para VLAN física)

| # | Concepto | Especificación | Cant. | Precio unitario | Subtotal | Fuente (consultada 02/12/2026) |
|---|---|---|---:|---:|---:|---|
| B-01 | Cable Ethernet Cat 6 | Patch cord RJ45, 2 m | 2 | POR COTIZAR | — | — |
| B-02 | Switch administrable 8 puertos Gigabit | Grandstream GWN7711, 8×1G, gestionado | 1 | $439.00 | $439.00 | intercompras.com (02/12/2026) |
| B-03 | Adaptador USB 3.0 → Gigabit | Steren 506-434 | 1 | $299.00 | $299.00 | steren.com.mx (02/12/2026) |
| B-04 | UPS 1500 VA / 1000 W | CyberPower CP1500PFCLCDA | 1 | $6,549.00 | $6,549.00 | cyberpuerta.mx (02/12/2026) |
| | | | | **Subtotal** | **$7,287.00** | Sin IVA desglosado (precios de tienda ya lo incluyen) |

**Nota sobre B-02:** el precio publicado ($439 MXN) corresponde a un switch de 8 puertos
gestionado; conviene confirmar que soporta VLAN 802.1Q por puerto antes de comprar. Si no
lo soporta, la alternativa verificada es el **Grandstream GWN7811** ($2,699.00 MXN,
cyberpuerta.mx, 02/12/2026), que además tiene 2 puertos SFP+.

---

## 3. Escenario C — Recomendado (VLAN física + almacenamiento + respaldo)

| # | Concepto | Especificación | Cant. | Precio unitario | Subtotal | Fuente (02/12/2026) |
|---|---|---|---:|---:|---:|---|
| C-01 | Switch administrable con SFP+ | Grandstream GWN7811 (8×1G + 2×SFP+, 56 Gbit/s) | 1 | $2,699.00 | $2,699.00 | cyberpuerta.mx |
| C-02 | Switch PoE (opcional, IoT/cámara) | Grandstream GWN7801P (8×PoE + 2 SFP, 150 W) | 1 | $2,766.00 | $2,766.00 | reditek.mx |
| C-03 | Adaptador USB 3.0 → Gigabit | TP-Link UE300 | 1 | $319.00 | $319.00 | ofix.mx |
| C-04 | UPS 1500 VA | CyberPower CP1500PFCLCDA | 1 | $6,549.00 | $6,549.00 | cyberpuerta.mx |
| C-05 | SSD NVMe 1 TB (VMs y evidencias) | Adata Legend 860 NVMe 1 TB PCIe 4.0 | 1 | $3,059.00 | $3,059.00 | cyberpuerta.mx |
| C-06 | RAM DDR4 16 GB SO-DIMM 3200 (si el equipo lo permite) | Patriot Viper Steel 16 GB CL18 | 1 | $2,799.00 | $2,799.00 | cyberpuerta.mx |
| C-07 | Cable Ethernet Cat 6 | Patch cord 2 m | 3 | POR COTIZAR | — | — |
| | | | | **Subtotal** | **$18,191.00** | — |

**Sobre C-06:** solo aplica si el equipo tiene ranura disponible y soporta 32 GB. Debe
verificarse con el fabricante antes de comprar; no se asume.

**Sobre C-05:** el equipo ya tiene 681 GB libres; el SSD adicional es para aislar las VMs
del sistema anfitrión y facilitar respaldos, no una necesidad inmediata.

---

## 4. Escenario D — Equipo dedicado para Proxmox (opcional, mayor costo)

| # | Concepto | Especificación | Cant. | Precio | Fuente |
|---|---|---|---:|---|---|
| D-01 | Mini PC / equipo dedicado | 8 núcleos, 32 GB RAM, 1 TB NVMe | 1 | POR COTIZAR | No se consultó un modelo verificable |
| D-02 | UPS | Ya considerado en C-04 | — | — | — |
| | | | | **POR COTIZAR** | — |

**Justificación:** permite instalar Proxmox VE sin tocar el equipo de trabajo y mantener el
laboratorio encendido mientras se estudia. Es el escenario más cómodo y el más caro; queda
fuera del presupuesto base por no contar con precio verificado.

---

## 5. Servicios recurrentes

| Concepto | Costo | Fuente / nota |
|---|---|---|
| OCI Always Free | $0/mes | docs.oracle.com (02/12/2026) |
| Hetzner CX23 (alternativa) | ≈ €5.49–5.99/mes (~$130 MXN, TC referencial) | hetzner.com (02/12/2026) |
| Dominio propio (.com/.mx) | POR COTIZAR | No se consultó precio verificable |
| Certificado TLS | $0 (Let's Encrypt) | — |
| Proxmox suscripción Community (opcional) | €120/año por socket | proxmox.com (02/12/2026) |
| Proxmox Standard (opcional) | €550/año por socket | proxmox.com (02/12/2026) |

**Decisión:** no se contrata suscripción. Se usa el repositorio *no-subscription*, aceptando
que Proxmox no lo recomienda para producción. Se documenta como decisión consciente de un
laboratorio académico.

---

## 6. Software de pago (no requerido)

| Software | Costo | ¿Se usa? |
|---|---|---|
| VMware Workstation Pro | $0 para uso personal/comercial desde 2025 | No; se prefiere KVM/Proxmox |
| Burp Suite Professional | De pago | No; se usa Community |
| Cisco Modeling Labs | De pago | No |
| EVE-NG Base | 150 EUR | No; Community quedó EOL |
| Windows Server | Licencia comercial / 180 días de evaluación | No en esta fase |

---

## 7. Resumen comparativo

| Escenario | Total MXN | Qué habilita |
|---|---:|---|
| A — Costo cero | $0 | Laboratorio virtual completo, sin VLAN física |
| B — Bajo costo | $7,287.00 | VLAN física, WAN dedicada, protección eléctrica |
| C — Recomendado | $18,191.00 | VLAN física + SFP+ + SSD + RAM + PoE |
| D — Equipo dedicado | POR COTIZAR | Proxmox aislado del equipo de trabajo |

**Recomendación:** iniciar con **A** (semana 3–5) y adquirir **B** cuando se vaya a
demostrar 802.1Q físico (semana 4). **C** solo si se requiere PoE o mayor rendimiento de
almacenamiento. **D** es la mejor inversión a mediano plazo, pero requiere cotización.

---

## 8. Costos no monetarios

| Recurso | Consumo estimado |
|---|---|
| Tiempo | 120–150 h en 10 semanas |
| Energía | ~65 W promedio del equipo × horas de laboratorio |
| Almacenamiento | ~280 GB para el perfil recomendado |
| Ancho de banda | Descargas de ISOs (~15 GB) + 10 TB incluidos en cloud |

---

## 9. Registro de cotizaciones

| Fecha | Proveedor | Producto | Precio | Moneda | IVA |
|---|---|---|---|---:|---|
| 02/12/2026 | intercompras.com | Grandstream GWN7711 | 439.00 | MXN | Incluido |
| 02/12/2026 | cyberpuerta.mx | Grandstream GWN7811 | 2,699.00 | MXN | No desglosado |
| 02/12/2026 | reditek.mx | Grandstream GWN7801P | 2,766.00 | MXN | Incluido |
| 02/12/2026 | cyberpuerta.mx | Ubiquiti USW-Ultra-210W | 6,659.00 | MXN | No desglosado |
| 02/12/2026 | cyberpuerta.mx | Planet IGS-10020HPT | 11,229.00 | MXN | No desglosado |
| 02/12/2026 | cyberpuerta.mx | CyberPower CP1500PFCLCDA | 6,549.00 | MXN | No desglosado |
| 02/12/2026 | zegucom.com.mx | CyberPower CP1500PFCLCDa | 6,193.74 | MXN | No desglosado |
| 02/12/2026 | steren.com.mx | Adaptador USB 3.0 Gigabit 506-434 | 299.00 | MXN | Incluido |
| 02/12/2026 | ofix.mx | TP-Link UE300 | 319.00 | MXN | No desglosado |
| 02/12/2026 | cyberpuerta.mx | Adata Legend 860 NVMe 1 TB | 3,059.00 | MXN | No desglosado |
| 02/12/2026 | cyberpuerta.mx | Patriot Viper Steel 16 GB SO-DIMM | 2,799.00 | MXN | No desglosado |
| 02/12/2026 | proxmox.com | Suscripción Community | 120.00 | EUR/año | Neto |
| 02/12/2026 | hetzner.com | CX23 | 5.99 | EUR/mes | Neto |

**Pendientes de cotización:** cable Cat 6, dominio, mini PC dedicado, RAM compatible
verificada con el fabricante del equipo.

---

## 10. Fuentes

- https://www.intercompras.com — switch Grandstream GWN7711 (02/12/2026)
- https://www.cyberpuerta.mx — GWN7811, CP1500PFCLCDA, Adata Legend 860, Patriot Viper Steel (02/12/2026)
- https://www.reditek.mx — GWN7801P (02/12/2026)
- https://www.zegucom.com.mx — CyberPower CP1500PFCLCDa (02/12/2026)
- https://www.steren.com.mx — adaptador USB 3.0 (02/12/2026)
- https://www.ofix.mx — TP-Link UE300 (02/12/2026)
- https://www.proxmox.com/en/products/proxmox-virtual-environment/pricing (02/12/2026)
- https://docs.oracle.com/en-us/iaas/Content/FreeTier/resourceref.htm (02/12/2026)
- https://www.hetzner.com/cloud (02/12/2026)
