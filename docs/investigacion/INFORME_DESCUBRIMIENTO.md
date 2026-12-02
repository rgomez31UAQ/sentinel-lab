# Informe de descubrimiento — SENTINEL LAB

**Fase:** 0 (investigación y diseño)
**Fecha:** 02/12/2026
**Estado:** completo. **No se ha instalado ni configurado infraestructura.**
**Decisión solicitada:** aprobación para pasar a la fase de diseño detallado e implementación.

---

## 0. Resumen en diez líneas

1. El PDF de Puerto Progreso aporta una metodología sólida de diseño, pero no tiene implementación, pruebas ni detección.
2. Se clonaron y analizaron 7 repositorios; 3 son obligatorios y 4 adicionales.
3. El más útil es `homelab-cybersecurity`; el más valioso conceptualmente es `homelab-mdr`.
4. Un repositorio obligatorio (`Vulnerability-Assessment...`) **no tiene licencia**: solo se usará su metodología.
5. El hardware real es un Ryzen 5 5600H con 22 GB de RAM, 681 GB libres y `/dev/kvm`.
6. **Limitación mayor:** no hay Ethernet activo; sin cable y switch no hay trunk 802.1Q físico.
7. El stack elegido es Proxmox/KVM + pfSense + Wazuh + Suricata + Shuffle, todo con costo de software cero.
8. La nube recomendada es OCI Always Free, con la corrección importante de 2 OCPU/12 GB (no 4/24).
9. La arquitectura separa ATTACK y TARGET en VLAN distintas para que el IDS vea el ataque.
10. El presupuesto va de $0 a $18,191 MXN según escenario; cada precio tiene fuente y fecha.

---

## 1. Qué se hizo

| Actividad | Resultado | Evidencia |
|---|---|---|
| Análisis del PDF de referencia (64 páginas) | Estructura, metodología, VLAN, direccionamiento, cotización y brechas identificadas | `docs/investigacion/ANALISIS_PDF_REFERENCIA.md` |
| Clonado e inspección de 7 repositorios | Estructura, licencias, configuraciones, scripts y riesgos | `research/repositorios/` |
| Catálogo formal de repositorios | 11 fichas con licencia y actividad verificadas | `CATALOGO_REPOSITORIOS.md` |
| Comparativa de tecnologías | 7 categorías con veredicto | `research/comparativas/COMPARATIVA_TECNOLOGIAS.md` |
| Registro de licencias | 30+ componentes con obligaciones | `research/licencias/REGISTRO_LICENCIAS.md` |
| Inventario de hardware | Medición real: CPU, RAM, discos, red, KVM | `inventory/INVENTARIO_HARDWARE.md` |
| Inventario de software | Qué está instalado y qué falta | `inventory/INVENTARIO_SOFTWARE.md` |
| Arquitectura de los 3 entornos | Diseño completo con flujos | `docs/arquitectura/` |
| 9 VLAN + direccionamiento | Tablas, fichas y justificación | `DISENO_VLAN_Y_DIRECCIONAMIENTO.md` |
| Política de firewall | Matriz 9×10 + reglas por interfaz | `POLITICAS_FIREWALL.md` |
| Diseño del SOC | Componentes, reglas, dashboards, salvaguardas | `DISENO_SOC.md` |
| 6 diagramas | Mermaid + SVG + PNG | `docs/diagramas/` |
| 10 escenarios de prueba | Procedimiento, comandos, evidencia | `docs/pruebas/ESCENARIOS.md` |
| 41 casos de prueba | Matriz con criterios | `docs/pruebas/MATRIZ_PRUEBAS.md` |
| Plan de 10 semanas | Actividades, hitos, riesgos | `docs/metodologia/PLAN_IMPLEMENTACION.md` |
| Presupuesto | 4 escenarios con fuente y fecha | `budget/PRESUPUESTO_MXN.md` |
| Matriz de riesgos | 25 riesgos con mitigación | `docs/investigacion/MATRIZ_RIESGOS.md` |

---

## 2. Qué se encontró

### 2.1 Sobre el documento de referencia

Es un buen modelo de **forma** (requerimientos → diseño → normas → direccionamiento → seguridad → inventario → costo → conclusiones) y un mal modelo de **verificación**: no hay
implementación, no hay pruebas, no hay detección y los precios no tienen fuente individual.

Tres decisiones suyas se conservan porque son correctas: subredes `/24` por VLAN, convención
`.1` gateway / `.2`–`.20` infraestructura, y estructura de cotización costo directo → margen → IVA.

Una decisión se corrige: recomienda llaves RSA de 1024 bits; hoy es insuficiente (mínimo 3072 o Ed25519).

### 2.2 Sobre los repositorios

**El hallazgo más valioso** proviene de `homelab-cybersecurity`: documenta que el tráfico entre
VMs de la misma VLAN no atraviesa pfSense y por tanto Suricata no lo ve ("same-VLAN gap").
Esto es un fallo de diseño que **habríamos reproducido** si colocábamos Kali y el objetivo en
el mismo segmento. Nuestra arquitectura lo corrige poniendo ATTACK-LAB y TARGET-LAB en VLAN
distintas.

**El segundo hallazgo** viene de `homelab-mdr`: automatizar respuesta sin salvaguardas es
crear un riesgo nuevo. Su diseño incluye allowlist de infraestructura, TTL de bloqueo y
circuit breaker. Se adoptan como **requisito**, no como opción.

**El tercer hallazgo** es una advertencia: `soc-lab-free` termina sus reglas de firewall con
`pass any`, lo que anula los bloqueos anteriores. Es exactamente el error que nuestra matriz
de flujos evita al definir el orden y la prueba negativa.

### 2.3 Sobre las licencias

| Situación | Repositorio | Consecuencia |
|---|---|---|
| Sin licencia | `Vulnerability-Assessment-and-Penetration-Testing` | No se copia ningún archivo; solo se usa la metodología, redactada de nuevo |
| Sin licencia clara | Metasploitable 2 y 3 | Objetivo desechable; no se redistribuye |
| Uso restringido | Cisco Packet Tracer | Solo en contexto académico. Es el **entorno de entrega** (ADR-013); los diagramas propios siguen en Mermaid y el `.pkt` no se redistribuye |
| EOL | EVE-NG Community (junio 2026) | Descartado |
| No open source | Terraform (BUSL 1.1) | Descartado; se prefiere Ansible/OpenTofu |

### 2.4 Sobre el hardware (medido, no estimado)

| Dato | Valor |
|---|---|
| CPU | AMD Ryzen 5 5600H, 6C/12T, AMD-V |
| RAM | 22 GiB (≈18 GiB disponibles) |
| Disco | 929.6 GB con 681 GB libres + segundo NVMe de 476.9 GB |
| Red | `eth0` **sin carrier**; solo `wlan0` activo |
| KVM | Presente, pero **sin QEMU/libvirt instalados** |
| SO | Kali Rolling 2026.3, 3,667 paquetes |

**Consecuencia directa:** el perfil completo no cabe de forma permanente; se requieren
perfiles por fases. Y sin cable Ethernet no se puede demostrar 802.1Q físico.

---

## 3. Qué repositorios son más útiles

| Puesto | Repositorio | Para qué exactamente |
|---|---|---|
| 1 | `homelab-cybersecurity` | Patrón de bridges por VLAN, integración Suricata→Wazuh, flujo de triaje SOC |
| 2 | `homelab-mdr` | Colector con systemd, filtro en el borde, reglas ATT&CK, salvaguardas del SOAR, medición de cobertura |
| 3 | `Lab4PurpleSec` | Arquitectura WAN/DMZ/LAN, reverse proxy multiobjetivo, Ansible por rol |
| 4 | `enterprise-network-cisco-packet-tracer` | Diseño L2/L3, ACL de invitados, disciplina de verificación |
| 5 | `enterprise-network-segmentation` | Defensa de invitados en 3 capas, alias RFC1918, registro de cambios ITIL |
| 6 | `soc-lab-free` | Integración OpenVAS→Wazuh, puertos de telemetría, comparativa de costos |
| 7 | `Vulnerability-Assessment...` | Metodología de auditoría (sin reutilizar archivos) |

---

## 4. Tecnologías recomendadas

| Capa | Elección | Por qué |
|---|---|---|
| Hipervisor | Proxmox VE (objetivo) / KVM-libvirt (paso intermedio) | Libre, sin costo, snapshots; KVM ya está disponible |
| Firewall | pfSense CE | Suricata integrado, ecosistema de documentación |
| IDS | Suricata | Detección de red con EVE JSON nativo |
| SIEM | Wazuh | GPLv2, agente + FIM + decoders de Suricata |
| SOAR | Shuffle | AGPL, autohospedado, integración por webhook |
| Ofensiva | Kali + Nmap, Burp CE, Nikto, WhatWeb, Hydra, Metasploit | Todo libre |
| Objetivos | Juice Shop (MIT) + Metasploitable 2 | Ligero y suficiente |
| VPN | WireGuard | Simple y eficiente |
| Cloud | OCI Always Free | Costo cero real (2 OCPU/12 GB) |
| Diagramas | Mermaid + Graphviz | Versionables en texto, exportables |

**Descartado con razón:** EVE-NG (EOL), Terraform (BUSL), Zeek (duplica Suricata), TheHive/Cortex
(2–4 GB extra), MISP (sin caso de uso), AD (fuera de alcance).

---

## 5. Qué componentes se pueden reutilizar

| Componente | Origen | Tipo de reutilización |
|---|---|---|
| Bridges VLAN en el hipervisor | R1 | Patrón reescrito |
| Reglas por interfaz con justificación | R1, R4, R6, R7 | Reescritas y verificadas |
| Colector Suricata→Wazuh con systemd | R5 | Patrón (mejor que el `nc` de R1) |
| Numeración de reglas 100xxx | R5 | Convención adoptada |
| Allowlist + TTL + circuit breaker | R5 | **Requisito de diseño** |
| Reverse proxy de objetivos | R4 | Concepto adoptado |
| Alias RFC1918 y GUEST en 3 capas | R7 | Concepto adoptado |
| Ficha de hallazgo VAPT | R3 | Metodología, redacción propia |
| Puertos 1514/1515/514/9392 | R6 | Valores verificados |
| Registro ITIL de cambios | R7 | Formato adoptado |

**No se reutiliza:** ningún archivo de R3 (sin licencia), las reglas con `pass any` de R6,
el `SELinux permissive` de R1, ni los scripts no parametrizados.

---

## 6. Qué software debemos instalar (por fases, con autorización)

| Fase | Software | Modifica el sistema |
|---|---|---|
| 2 | `qemu-kvm`, `libvirt-daemon-system`, `virtinst`, `virt-manager` | **Sí** |
| 4 | pfSense CE, Suricata | No (VMs) |
| 5 | Ubuntu Server, Nginx/Caddy, `wireguard-tools`, `rsync` | No (VMs) |
| 6 | Metasploit, Burp CE, Nikto, WhatWeb, Hydra, `exploitdb` | No (Kali) |
| 7 | Wazuh (manager/indexer/dashboard), agentes | No (VMs) |
| 8 | Shuffle (Docker) | No (VM) |
| 11 | Ansible, `ansible-lint` | **Sí** |

**Nada se instala en la fase actual.** La lista está en `inventory/INVENTARIO_SOFTWARE.md`.

---

## 7. Qué hardware necesitamos

| Elemento | ¿Indispensable? | Costo verificado |
|---|---|---|
| Cable Ethernet Cat 6 | **Sí** (sin él no hay VLAN física) | Por cotizar |
| Switch administrable 802.1Q | Sí, para demostrar trunking | $439 – $2,699 MXN |
| Adaptador USB→Gigabit | Recomendado (WAN dedicada) | $299 – $319 MXN |
| UPS 1000–1500 VA | Recomendado | $6,549 MXN |
| SSD NVMe 1 TB | Recomendado | $3,059 MXN |
| RAM 16 GB SO-DIMM | Opcional (verificar compatibilidad) | $2,799 MXN |
| Equipo dedicado para Proxmox | Mejor opción a mediano plazo | Por cotizar |

**Escenarios de presupuesto:** A $0 · B $7,287 · C $18,191 · D por cotizar.
Detalle con fuente y fecha en `budget/PRESUPUESTO_MXN.md`.

---

## 8. Qué arquitectura propongo

### Entorno 1 — Local
Hipervisor con 9 bridges (una VLAN cada uno). pfSense es el **único** router, con una
interfaz por VLAN. Switch administrable transporta el trunk. Suricata inspecciona en pfSense.

### Entorno 2 — Cloud
Una VM en OCI Always Free (Ubuntu 24.04 arm64) con reverse proxy TLS, app de demostración y
WireGuard. **Nada vulnerable se expone a Internet.** Solo 443 y 51820 abiertos.

### Entorno 3 — SOC
Wazuh all-in-one + Shuffle en VLAN 60. El SOC recibe telemetría de todos los segmentos pero
solo se administra desde MGMT.

### Decisión clave de seguridad
ATTACK-LAB y TARGET-LAB en VLAN distintas, de modo que el ataque cruce pfSense y Suricata lo
vea. Si compartieran bridge, el IDS sería ciego (el fallo que documenta R1).

### Flujo demostrable
```
Kali → pfSense/Suricata → objetivo → Wazuh (correlación) → alerta
     → Shuffle (allowlist/TTL/breaker) → bloqueo verificado → ticket con evidencia
```

Diagramas en `docs/diagramas/` (físico, lógico, VLAN, híbrido, SOC, respuesta a incidentes),
en Mermaid editable y en SVG/PNG.

---

## 9. Qué decisiones siguen pendientes (necesito tu respuesta)

| # | Decisión | Opciones | Mi recomendación |
|---|---|---|---|
| D-01 | **¿Dónde instalar el hipervisor?** | (a) KVM sobre Kali · (b) Proxmox en disco/equipo dedicado · (c) Proxmox en el segundo NVMe | (a) ahora, (b) cuando haya equipo |
| D-02 | **¿Se autoriza instalar QEMU/libvirt en Kali?** | Sí / No / solo VMware | Sí, es reversible y usa KVM ya disponible |
| D-03 | **¿Se adquiere switch y cable?** | Escenario A / B / C | B ($7,287) si se quiere demostrar 802.1Q físico |
| D-04 | **¿Se usa el segundo NVMe (476 GB)?** | Sí / No | No sin confirmar que no contiene datos ajenos |
| D-05 | **¿Se crea cuenta OCI?** | OCI / Hetzner / diferir | OCI; Hetzner como respaldo |
| D-06 | **¿Se incluye Windows/AD?** | Sí / No | No en esta fase (RAM insuficiente) |
| D-07 | **¿Se usa TheHive o casos en Markdown?** | TheHive / Markdown | Markdown (ahorra 2–4 GB) |
| D-08 | **¿Se instala OpenVAS?** | Sí / No | No en fase 1; añadirlo en semana 9 si sobra tiempo |
| D-09 | **¿Se publica el repositorio en GitHub?** | Público / privado / local | Privado hasta limpiar evidencias |
| D-10 | **¿Se compra dominio?** | Sí / No | No; usar IP + TLS de Let's Encrypt con dominio gratuito o autofirmado documentado |
| D-11 | **¿Se acepta la limitación de VLAN virtual?** | Aceptar / comprar hardware | Comprar B si el jurado exige 802.1Q físico |
| D-12 | **¿Alcance de la nube?** | Solo demo / demo + telemetría | Solo demo + VPN (menos superficie) |

---

## 10. Riesgos principales

| Riesgo | Nivel | Mitigación |
|---|---|---|
| RAM insuficiente al encender todo | **Crítico** | Perfiles por fases |
| Instalar sobre el disco equivocado | Alto | Respaldo + disco dedicado + autorización escrita |
| Suricata ciego al tráfico intra-VLAN | Alto | VLAN separadas (ya en el diseño) |
| Regla `pass any` anula bloqueos | Alto | Orden + prueba negativa obligatoria |
| SOAR bloquea infraestructura propia | Medio | Allowlist, TTL, circuit breaker |
| Falta de cable/switch | Alto | Escenario B o declarar limitación |
| Exponer un objetivo a Internet | Crítico si ocurre | Regla de proyecto + revisión de reglas |
| Pérdida de trabajo | Alto | Git remoto + snapshots |

Matriz completa con 25 riesgos en `docs/investigacion/MATRIZ_RIESGOS.md`.

---

## 11. Cumplimiento de los entregables obligatorios

| Entregable | Archivo | Estado |
|---|---|---|
| Informe de investigación | `docs/investigacion/INFORME_DESCUBRIMIENTO.md` | Completo |
| Catálogo de repositorios | `research/repositorios/CATALOGO_REPOSITORIOS.md` | Completo |
| Comparativa de tecnologías | `research/comparativas/COMPARATIVA_TECNOLOGIAS.md` | Completo |
| Inventario de software | `inventory/INVENTARIO_SOFTWARE.md` | Completo |
| Inventario de hardware | `inventory/INVENTARIO_HARDWARE.md` | Completo (medido) |
| Arquitectura física | `ARQUITECTURA_PRELIMINAR.md` §3.3 + diagrama | Completo |
| Arquitectura lógica | `ARQUITECTURA_PRELIMINAR.md` §3.2 + diagramas | Completo |
| Diagramas de red | `docs/diagramas/` (6, SVG+PNG) | Completo |
| Tabla de VLAN | `DISENO_VLAN_Y_DIRECCIONAMIENTO.md` + CSV | Completo |
| Tabla de direccionamiento IP | Ídem + `ip-plan.csv` | Completo |
| Políticas de firewall | `POLITICAS_FIREWALL.md` + CSV | Completo |
| Diseño de infraestructura cloud | `ENTORNO_CLOUD.md` | Completo |
| Diseño SOC | `DISENO_SOC.md` | Completo |
| Plan de implementación | `PLAN_IMPLEMENTACION.md` | Completo |
| Cronograma | Gantt Mermaid en el plan | Completo |
| Presupuesto | `PRESUPUESTO_MXN.md` | Completo con fuentes |
| Estructura de documentación académica | `academic-report/ESTRUCTURA_INFORME_FINAL.md` | Completo |
| Matriz de pruebas | `docs/pruebas/MATRIZ_PRUEBAS.md` | Completo (41 casos) |
| Matriz de riesgos | `docs/investigacion/MATRIZ_RIESGOS.md` | Completo |
| Lista de instalaciones pendientes | `INVENTARIO_SOFTWARE.md` §2 | Completo |
| 10 escenarios | `docs/pruebas/ESCENARIOS.md` | Completo |

---

## 12. Qué NO se hizo (y por qué)

| No hecho | Motivo |
|---|---|
| Instalar hipervisor o VMs | Requiere autorización (regla 1 y 2 del proyecto) |
| Crear cuenta cloud | Requiere decisión del usuario y datos de cuenta |
| Ejecutar scripts de terceros | Prohibido sin inspección; además no son ejecutables tal cual |
| Medir rendimiento | No hay infraestructura desplegada |
| Cotizar cable, dominio y mini PC | No se encontró precio verificable; se marcan POR COTIZAR en lugar de inventarlos |
| Probar los escenarios | Requieren el laboratorio desplegado |

---

## 13. Recomendación y siguiente paso

**Recomiendo aprobar D-01(a), D-02, D-03 (escenario B) y D-05 (OCI)**, y mantener
D-04, D-06, D-08 en "no" por ahora. Con eso la Fase 2 puede comenzar en la semana 3 del plan
sin riesgo para el equipo de trabajo.

Orden inmediato propuesto al aprobar:

1. Respaldo completo y verificación del equipo (antes de cualquier instalación).
2. Instalar `qemu-kvm`, `libvirt`, `virtinst` y validar con una VM de prueba desechable.
3. Crear los 9 bridges y la VM de pfSense.
4. Ejecutar las pruebas negativas de la matriz antes de añadir servicios.

Si prefieres no tocar el sistema actual, la alternativa es conseguir el equipo dedicado
(escenario D) y empezar directamente con Proxmox VE.

---

## 14. Fuentes principales

- `docfinal.pdf` (análisis completo en `docs/investigacion/ANALISIS_PDF_REFERENCIA.md`).
- API de GitHub y clonado de 7 repositorios (02/12/2026).
- Documentación oficial de Oracle, Proxmox, Hetzner, Cisco y EVE-NG (02/12/2026).
- Medición directa del hardware del equipo (02/12/2026).
- Precios de tiendas mexicanas con fecha de consulta (02/12/2026).

Referencias completas en `docs/referencias/REFERENCIAS.md`.
