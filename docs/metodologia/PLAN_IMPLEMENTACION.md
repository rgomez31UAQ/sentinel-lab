# Plan de implementación — 10 semanas

**Duración:** 10 semanas
**Dedicación estimada:** 12–15 h/semana
**Dependencia global:** cada semana requiere el cierre de la anterior.

> **Regla de oro:** no se avanza a la instalación sin arquitectura, dimensionamiento y
> requisitos validados. Este documento asume que la Fase 0 (investigación y diseño) ya
> está entregada y aprobada.

---

## Semana 1 — Investigación, requerimientos y arquitectura

| Campo | Detalle |
|---|---|
| Objetivo | Consolidar el marco del proyecto y la arquitectura preliminar |
| Actividades | Analizar el PDF de referencia; clonar y analizar 7 repositorios; inventariar hardware; comparar tecnologías; redactar requerimientos; definir las 3 arquitecturas |
| Dependencias | Ninguna |
| Recursos | `docfinal.pdf`, GitHub, equipo medido |
| Entregables | `INFORME_DESCUBRIMIENTO.md`, `ANALISIS_REPOSITORIOS.md`, `REQUERIMIENTOS.md`, `INVENTARIO_HARDWARE.md` |
| Criterio de aceptación | El informe responde qué se reutiliza, qué se descarta y por qué; toda licencia identificada |

---

## Semana 2 — Topología, VLAN, direccionamiento e inventario

| Campo | Detalle |
|---|---|
| Objetivo | Cerrar el diseño lógico y físico antes de tocar nada |
| Actividades | Validar las 9 VLAN; fijar el plan de IP; escribir la matriz de flujos; diseñar la topología en Packet Tracer; generar diagramas; cotizar hardware |
| Dependencias | Semana 1 |
| Recursos | Packet Tracer, Mermaid, Graphviz |
| Entregables | `DISENO_VLAN_Y_DIRECCIONAMIENTO.md`, `POLITICAS_FIREWALL.md`, `vlan-table.csv`, `ip-plan.csv`, diagramas SVG, `PRESUPUESTO_MXN.md` |
| Criterio de aceptación | La matriz de flujos no tiene contradicciones; toda VLAN tiene gateway, rango y regla; el presupuesto cita fuente y fecha |

---

## Semana 3 — Virtualización y máquinas virtuales

| Campo | Detalle |
|---|---|
| Objetivo | Tener el hipervisor operativo con las VMs base |
| Actividades | **Con autorización:** instalar `qemu-kvm`, `libvirt`, `virtinst` (o Proxmox en hardware dedicado); crear bridges; crear VMs pfSense, Ubuntu-servicios, Kali; verificar conectividad |
| Dependencias | Semana 2; respaldo del equipo; cable Ethernet |
| Recursos | 22 GB RAM, 681 GB disco, ISO oficiales verificadas por hash |
| Entregables | `infrastructure/proxmox/diseno_hipervisor.md`, inventario de VMs, capturas de `virsh list --all` |
| Criterio de aceptación | Las 3 VMs arrancan; cada bridge tiene su subred; pfSense responde en `.1` de cada VLAN |
| Riesgo | Instalar sobre el disco equivocado → **respaldo previo obligatorio** |

---

## Semana 4 — Firewall, segmentación y reglas

| Campo | Detalle |
|---|---|
| Objetivo | Aplicar y **probar negativamente** la política |
| Actividades | Configurar interfaces y subinterfaces; DHCP y DNS; NAT; las 9 políticas; habilitar logs; ejecutar pruebas negativas |
| Dependencias | Semana 3 |
| Recursos | pfSense, clientes de prueba |
| Entregables | Export de configuración saneado, `configs/pfsense/`, tabla de pruebas negativas con resultados |
| Criterio de aceptación | Fallan los 8 flujos prohibidos y funcionan los 8 permitidos de `POLITICAS_FIREWALL.md` §5 |
| Riesgo | Regla `pass any` que anule bloqueos → revisión de orden |

---

## Semana 5 — Servicios empresariales y conectividad cloud

| Campo | Detalle |
|---|---|
| Objetivo | Servicios internos operando y túnel con el cloud establecido |
| Actividades | Nginx, archivos, NTP, respaldo; alta de VM en OCI; hardening; WireGuard; pruebas de flujo por el túnel |
| Dependencias | Semana 4 |
| Recursos | OCI Always Free, Ubuntu 24.04 |
| Entregables | `infrastructure/ubuntu/`, `infrastructure/cloud/`, `infrastructure/vpn/`, capturas de `wg show` |
| Criterio de aceptación | El túnel levanta; el demo responde por 443; la VM cloud no alcanza CORPORATE ni los laboratorios |
| Riesgo | Reclamación por inactividad, falta de capacidad A1 |

---

## Semana 6 — Laboratorio ofensivo y objetivos vulnerables

| Campo | Detalle |
|---|---|
| Objetivo | Ejecutar los escenarios 1–4 con evidencias |
| Actividades | Desplegar Juice Shop y Metasploitable 2; instalar herramientas ofensivas por fases; ejecutar recon, auditoría web, auditoría SSH y escalamiento controlado; capturar evidencias |
| Dependencias | Semana 5 |
| Recursos | Kali, Juice Shop, Metasploitable 2 |
| Entregables | `security/kali/`, `security/vulnerable-targets/`, `docs/pruebas/ESCENARIOS.md` (§1–4), capturas |
| Criterio de aceptación | Cada escenario tiene comando, salida y evidencia; ningún ataque sale del laboratorio |
| Riesgo | Exponer un objetivo por error → verificación de reglas antes de encender |

---

## Semana 7 — Wazuh y Suricata

| Campo | Detalle |
|---|---|
| Objetivo | SOC operativo con detección de red y de host |
| Actividades | Desplegar Wazuh all-in-one; enrolar agentes; configurar Suricata en pfSense; integrar EVE JSON; ajustar decoders; validar alertas de los escenarios 1–5 |
| Dependencias | Semanas 4 y 6 |
| Recursos | 7 GB RAM para Wazuh, 2 GB para Suricata |
| Entregables | `security/wazuh/`, `security/suricata/`, reglas locales, capturas de alertas |
| Criterio de aceptación | Criterios 1–5 de `DISENO_SOC.md` §10 |
| Riesgo | RAM insuficiente → aplicar perfil de ejecución por fases |

---

## Semana 8 — Shuffle y respuesta a incidentes

| Campo | Detalle |
|---|---|
| Objetivo | Cerrar el ciclo detección → respuesta con salvaguardas |
| Actividades | Desplegar Shuffle; webhook desde Wazuh; playbook con allowlist, TTL y circuit breaker; pruebas de bloqueo y reversión; documentar el ticket de incidente |
| Dependencias | Semana 7 |
| Recursos | 3 GB RAM |
| Entregables | `security/shuffle/`, playbook exportado sin credenciales, `evidence/incidentes/` |
| Criterio de aceptación | Criterios 6–8 de `DISENO_SOC.md` §10; el bloqueo se revierte solo |
| Riesgo | Bloquear infraestructura propia → **probar primero la allowlist** |

---

## Semana 9 — Pruebas integrales, auditoría y evidencias

| Campo | Detalle |
|---|---|
| Objetivo | Validar el conjunto y medir cobertura |
| Actividades | Ejecutar los 10 escenarios en secuencia; pruebas de aislamiento; medición de cobertura de una cadena; revisión de falsos positivos; auditoría de configuración |
| Dependencias | Semana 8 |
| Recursos | Todo el laboratorio |
| Entregables | `evidence/` completo, `MATRIZ_PRUEBAS.md` con resultados reales, informe de auditoría |
| Criterio de aceptación | Los 10 escenarios tienen evidencia; las pruebas de aislamiento pasan; se documenta al menos un falso positivo |
| Riesgo | Tiempo insuficiente → priorizar escenarios 1, 2, 5, 6, 8 |

---

## Semana 10 — Documentación, presupuesto y presentación

| Campo | Detalle |
|---|---|
| Objetivo | Cerrar el informe académico y la defensa |
| Actividades | Redactar el informe final; consolidar presupuesto; preparar presentación; limpiar el repositorio (sin secretos); verificar reproducibilidad |
| Dependencias | Semana 9 |
| Recursos | — |
| Entregables | `academic-report/informe_final.md` (o PDF), presentación, repositorio limpio |
| Criterio de aceptación | Un tercero puede reconstruir el laboratorio; no hay secretos; cada afirmación tiene evidencia o se declara como planificada |

---

## Cronograma visual

```mermaid
gantt
    title SENTINEL LAB — 10 semanas
    dateFormat  YYYY-MM-DD
    axisFormat  S%W
    section Diseño
    Investigación y requerimientos      :w1, 7d
    Topología VLAN e inventario         :w2, after w1, 7d
    section Infraestructura
    Virtualización y VMs                :w3, after w2, 7d
    Firewall y segmentación             :w4, after w3, 7d
    Servicios y cloud                   :w5, after w4, 7d
    section Seguridad
    Laboratorio ofensivo                :w6, after w5, 7d
    Wazuh y Suricata                    :w7, after w6, 7d
    Shuffle y respuesta                 :w8, after w7, 7d
    section Cierre
    Pruebas integrales                  :w9, after w8, 7d
    Documentación y presentación        :w10, after w9, 7d
```

---

## Hitos y puertas de decisión

| Hito | Semana | ¿Qué se decide? |
|---|---|---|
| H1 — Arquitectura aprobada | 2 | Se autoriza instalar |
| H2 — Segmentación validada | 4 | Se autoriza desplegar servicios |
| H3 — Ataque y detección demostrados | 7 | Se autoriza automatizar |
| H4 — Respuesta validada | 8 | Se autoriza la fase de auditoría |
| H5 — Entrega | 10 | — |

**Si un hito no se cumple, no se avanza.** El proyecto documenta el bloqueo en lugar de simular avance.

---

## Riesgos de cronograma

| Riesgo | Probabilidad | Impacto | Acción |
|---|---|---|---|
| Falta de cable/switch | Alta | Alto | Mantener VLAN virtual y declararlo |
| RAM insuficiente en simultáneo | Alta | Medio | Perfiles por fases |
| OCI sin capacidad | Media | Medio | Hetzner o diferir la nube |
| Curva de aprendizaje de Wazuh | Media | Alto | Empezar con reglas de ejemplo y un solo agente |
| Tiempo por exámenes | Alta | Medio | Semanas 1–2 y 9–10 son las críticas; protegerlas |
| Pérdida de trabajo | Baja | **Crítico** | Git remoto + snapshot semanal |
