# SENTINEL LAB

**Infraestructura empresarial híbrida de redes y ciberseguridad**
Universidad Autónoma de Querétaro — Facultad de Informática
Ingeniería en Tecnologías de la Información y Ciberseguridad

**Sitio publicado:** <https://rgomez31uaq.github.io/sentinel-lab/>
Topología interactiva, flujos de paquetes, búsqueda global y las 51 pruebas de verificación.

---

## Estado del proyecto

| Fase | Descripción | Estado |
|---|---|---|
| Fase 0 | Análisis del documento de referencia, investigación de repositorios y herramientas | **Completada** |
| Fase 1 | Arquitectura preliminar, VLAN, direccionamiento, políticas y dimensionamiento | **Completada (borrador para revisión)** |
| Fase 1.5 | **Topología completa en Cisco Packet Tracer**: diseño, configuraciones y 51 pruebas | **Diseño y configuraciones listos** — el `.pkt` se ensambla con la guía |
| Fase 2 | Implementación de hipervisor y segmentación (anexo de laboratorio real) | Pendiente de aprobación |
| Fase 3 | Servicios, SOC, laboratorio ofensivo y validación (anexo de laboratorio real) | Pendiente de aprobación |

> **Entorno de entrega: Cisco Packet Tracer.** La topología completa —9 VLAN, servicios,
> perímetro, NAT/publicación y enlace site-to-site con una sede remota— se implementa en el
> simulador. Ver [`network/packet-tracer/`](network/packet-tracer/README.md). El diseño
> pfSense + Proxmox queda como anexo de laboratorio real (ADR-013).
>
> Este repositorio contiene **diseño e investigación**, no una instalación terminada.
> No se ha modificado el sistema operativo del equipo de trabajo, no se han instalado
> servicios y no se ha ejecutado código de terceros. Todo lo marcado como *planificado*
> sigue siendo planificado hasta que exista evidencia en `evidence/`.

---

## Objetivo

Diseñar, implementar y validar una infraestructura empresarial híbrida que integre:

- Red segmentada por VLAN con política de mínimo privilegio.
- Servicios empresariales sobre servidores Linux virtualizados.
- Un laboratorio ofensivo aislado y un entorno de objetivos deliberadamente vulnerables.
- Un Centro de Operaciones de Seguridad (SOC) con SIEM, IDS y automatización de respuesta.
- Conectividad local–nube mediante VPN site-to-site.

El resultado debe permitir demostrar, con evidencia reproducible, el ciclo completo:

```
Ataque autorizado → Detección → Registro → Correlación → Alerta
      → Investigación → Respuesta → Evidencia
```

---

## Estructura del repositorio

```text
SENTINEL-LAB/
├── README.md
├── docs/
│   ├── investigacion/     Análisis del PDF de referencia, informe de descubrimiento, riesgos
│   ├── arquitectura/      Arquitectura, VLAN/IP, firewall, SOC, nube
│   ├── diagramas/         Fuentes Mermaid (.mmd) y exportables (.dot/.svg/.png)
│   ├── requerimientos/    Requerimientos funcionales y no funcionales
│   ├── metodologia/       Metodología y plan de implementación de 10 semanas
│   ├── pruebas/           Matriz de pruebas y criterios de aceptación
│   └── referencias/       Fuentes consultadas
├── research/
│   ├── repositorios/      Repositorios clonados + análisis técnico
│   ├── comparativas/      Comparativas de hipervisores, simuladores, nubes y SIEM
│   └── licencias/         Registro de licencias y obligaciones
├── network/
│   ├── packet-tracer/     Topología completa en PT: diseño, guía, configs y pruebas
│   ├── vlan/              Tabla de VLAN (CSV/Markdown)
│   ├── addressing/        Plan de direccionamiento (CSV/Markdown)
│   └── firewall/          Matriz de reglas
├── infrastructure/
│   ├── proxmox/           Diseño del hipervisor, puentes y almacenamiento
│   ├── pfsense/           Diseño de interfaces, DHCP y reglas
│   ├── ubuntu/            Servicios empresariales
│   ├── cloud/             Diseño del entorno cloud
│   └── vpn/               WireGuard site-to-site
├── security/
│   ├── kali/              Perfil del entorno ofensivo
│   ├── vulnerable-targets/ Objetivos vulnerables y su aislamiento
│   ├── wazuh/             Diseño del SIEM
│   ├── suricata/          Diseño del IDS
│   └── shuffle/           Diseño del SOAR
├── web/                   Versión web navegable del diseño (topología, flujos y pruebas)
├── scripts/               Automatización propia (no de terceros)
├── configs/               Plantillas de configuración saneadas
├── evidence/              Evidencias de ejecución (vacío hasta implementar)
├── inventory/             Inventario de hardware y software
├── budget/                Presupuesto en MXN con fuentes
└── academic-report/       Estructura del informe final
```

---

## Documentos clave

| Documento | Contenido |
|---|---|
| [`docs/investigacion/INFORME_DESCUBRIMIENTO.md`](docs/investigacion/INFORME_DESCUBRIMIENTO.md) | **Entregable principal de la Fase 0**: hallazgos, recomendaciones y decisiones pendientes |
| [`docs/investigacion/ANALISIS_PDF_REFERENCIA.md`](docs/investigacion/ANALISIS_PDF_REFERENCIA.md) | Análisis metodológico del proyecto Puerto Progreso |
| [`research/repositorios/ANALISIS_REPOSITORIOS.md`](research/repositorios/ANALISIS_REPOSITORIOS.md) | Comparación técnica de los repositorios de referencia |
| [`research/comparativas/COMPARATIVA_TECNOLOGIAS.md`](research/comparativas/COMPARATIVA_TECNOLOGIAS.md) | Hipervisores, simuladores de red, nubes y stack SOC |
| [`docs/arquitectura/ARQUITECTURA_PRELIMINAR.md`](docs/arquitectura/ARQUITECTURA_PRELIMINAR.md) | Diseño de los tres entornos y sus flujos |
| [`docs/arquitectura/DISENO_VLAN_Y_DIRECCIONAMIENTO.md`](docs/arquitectura/DISENO_VLAN_Y_DIRECCIONAMIENTO.md) | Las 9 VLAN, gateways, DHCP y justificación |
| [`docs/arquitectura/POLITICAS_FIREWALL.md`](docs/arquitectura/POLITICAS_FIREWALL.md) | Matriz de flujos permitidos y denegados |
| [`docs/metodologia/PLAN_IMPLEMENTACION.md`](docs/metodologia/PLAN_IMPLEMENTACION.md) | Cronograma de 10 semanas con criterios de aceptación |
| [`inventory/INVENTARIO_HARDWARE.md`](inventory/INVENTARIO_HARDWARE.md) | Hardware real medido, perfiles y dimensionamiento |
| [`budget/PRESUPUESTO_MXN.md`](budget/PRESUPUESTO_MXN.md) | Presupuesto con precio, fecha y fuente |
| [`docs/pruebas/MATRIZ_PRUEBAS.md`](docs/pruebas/MATRIZ_PRUEBAS.md) | Casos de prueba y evidencias esperadas |
| [`docs/pruebas/ESCENARIOS.md`](docs/pruebas/ESCENARIOS.md) | Los 10 escenarios con comandos, evidencias e interpretación |
| [`docs/metodologia/DECISIONES.md`](docs/metodologia/DECISIONES.md) | 14 decisiones de arquitectura (ADR) con consecuencias y alternativas |
| [`network/packet-tracer/README.md`](network/packet-tracer/README.md) | **Entorno de entrega**: topología PT, guía de construcción, configuraciones y verificación |
| [`web/`](web/README.md) | Versión web del laboratorio: topología interactiva, 7 flujos de paquetes, escenarios y las 51 pruebas con progreso |

### Diseño detallado (listo para ejecutar)

| Documento | Contenido |
|---|---|
| [`infrastructure/proxmox/diseno_hipervisor.md`](infrastructure/proxmox/diseno_hipervisor.md) | 10 bridges, `/etc/network/interfaces`, inventario de VMs, instalación y reversión |
| [`infrastructure/pfsense/diseno_configuracion.md`](infrastructure/pfsense/diseno_configuracion.md) | Interfaces, DHCP, DNS, NAT, aliases, orden de reglas y respaldo |
| [`infrastructure/vpn/wireguard.md`](infrastructure/vpn/wireguard.md) | Túnel site-to-site, llaves y matriz de flujos |
| [`infrastructure/ubuntu/servicios.md`](infrastructure/ubuntu/servicios.md) | Servidores, endurecimiento, respaldos verificables, NTP |
| [`infrastructure/cloud/alta_y_hardening.md`](infrastructure/cloud/alta_y_hardening.md) | Alta en OCI, Security List mínima y endurecimiento |
| [`security/wazuh/diseno_reglas.md`](security/wazuh/diseno_reglas.md) | Reglas 100xxx, correlación, retención y tuning |
| [`security/suricata/diseno_ids.md`](security/suricata/diseno_ids.md) | IDS en pfSense, reglas locales y el detalle crítico del checksum |
| [`security/shuffle/diseno_playbook.md`](security/shuffle/diseno_playbook.md) | Playbook con allowlist, TTL y circuit breaker |
| [`security/kali/perfil_ofensivo.md`](security/kali/perfil_ofensivo.md) | Perfil del entorno ofensivo y verificación de aislamiento |
| [`security/vulnerable-targets/objetivos.md`](security/vulnerable-targets/objetivos.md) | Catálogo de objetivos y contención |
| [`configs/`](configs/README.md) | Plantillas saneadas (pfSense, Suricata, Wazuh, WireGuard, Shuffle) |
| [`scripts/preflight.sh`](scripts/preflight.sh) | Verificación de solo lectura antes de instalar |

### Topología en Packet Tracer (entorno de entrega)

| Documento | Contenido |
|---|---|
| [`network/packet-tracer/DISENO_PT.md`](network/packet-tracer/DISENO_PT.md) | Correspondencia con el diseño real, topología, cableado puerto a puerto, direccionamiento y límites |
| [`network/packet-tracer/GUIA_CONSTRUCCION.md`](network/packet-tracer/GUIA_CONSTRUCCION.md) | 15 pasos para armar el `.pkt` (≈ 4 h 45 min), con checkpoint y diagnóstico |
| [`network/packet-tracer/VERIFICACION_PT.md`](network/packet-tracer/VERIFICACION_PT.md) | 51 pruebas con comando, resultado esperado y evidencia |
| [`network/packet-tracer/ESCENARIOS_PT.md`](network/packet-tracer/ESCENARIOS_PT.md) | Los 10 escenarios en PT, con fidelidad declarada (2 completos, 5 parciales, 3 no demostrables) |
| [`network/packet-tracer/configs/`](network/packet-tracer/configs/) | 11 configuraciones listas para pegar + tabla de servidores |
| [`web/index.html`](web/index.html) | Recorrido navegable del mismo diseño: topología, flujos, configuración y verificación |

---

## Reglas de trabajo del proyecto

1. No se modifica el sistema operativo principal sin autorización explícita.
2. No se instalan paquetes ni se ejecutan scripts de terceros sin inspección previa.
3. Ningún objetivo vulnerable se expone a Internet.
4. Las pruebas ofensivas se ejecutan solo contra sistemas propios del laboratorio.
5. No se versionan credenciales, tokens, llaves privadas ni contraseñas reales.
6. Todo cambio se registra y se respalda (snapshot) antes de aplicarse.
7. Las descargas se verifican con hash o firma cuando el proveedor los publica.
8. Se respetan las licencias de cada proyecto y se atribuye la autoría.

---

## Advertencia de alcance legal

Las técnicas documentadas aquí son material académico para un laboratorio aislado y
autorizado. Aplicarlas contra sistemas de terceros sin autorización escrita es ilegal
en México (Ley Federal de Protección de Datos Personales en Posesión de los Particulares,
Código Penal Federal arts. 211 bis y siguientes) y en cualquier jurisdicción.

---

## Autoría y atribución

Los repositorios de referencia incluidos en `research/repositorios/` pertenecen a sus
autores originales y conservan su licencia. SENTINEL LAB no redistribuye sus
configuraciones como propias: las analiza y produce versiones adaptadas y atribuidas.
Ver [`research/licencias/REGISTRO_LICENCIAS.md`](research/licencias/REGISTRO_LICENCIAS.md).
