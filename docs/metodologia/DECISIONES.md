# Registro de decisiones de arquitectura (ADR)

Formato breve: contexto → decisión → consecuencias → alternativas descartadas.
Cada decisión es reversible salvo las marcadas como **firme**.

---

## ADR-001 — Un solo punto de control L3: pfSense

**Contexto:** el laboratorio necesita enrutar entre 9 VLAN y aplicar políticas.
**Decisión:** pfSense es el único router; el hipervisor conmuta pero no enruta.
**Consecuencias:** una sola tabla de reglas que auditar; pfSense es punto único de fallo.
**Descartado:** router-on-a-stick con switch L3 (no hay hardware) y enrutamiento en el hipervisor (crearía rutas laterales invisibles al firewall).
**Estado:** firme.

> **Nota (entorno simulado, ver ADR-013):** en Packet Tracer el punto único L3 es
> `R-CORE` (2911 en router-on-a-stick) y el firewall perimetral es un ASA 5506-X. Se
> conserva el principio —un solo dispositivo enruta entre las 9 VLAN— aunque cambie el
> equipo, porque pfSense no existe en el simulador.

## ADR-002 — ATTACK-LAB y TARGET-LAB en VLAN distintas

**Contexto:** el repositorio `homelab-cybersecurity` documenta que Suricata no ve el tráfico entre VMs de la misma VLAN.
**Decisión:** separar atacante y objetivo en VLAN 40 y 50.
**Consecuencias:** el ataque cruza pfSense y es visible; se pierde throughput, irrelevante aquí.
**Descartado:** misma VLAN con "microsegmentación" (no demuestra detección de red).
**Estado:** firme.

## ADR-003 — KVM/libvirt primero, Proxmox después

**Contexto:** `/dev/kvm` existe; no hay QEMU/libvirt; instalar Proxmox borraría el sistema.
**Decisión:** Fase 1 sobre Kali con KVM; migración a Proxmox en hardware dedicado.
**Consecuencias:** se valida la arquitectura sin riesgo; la migración requiere reinstalar VMs o exportar discos.
**Descartado:** Proxmox bare metal en el equipo actual (destructivo sin respaldo verificado).
**Estado:** revisable si se consigue equipo dedicado.

## ADR-004 — Wazuh all-in-one

**Contexto:** 22 GB de RAM; la arquitectura distribuida recomienda 3 VMs.
**Decisión:** manager + indexer + dashboard en una VM de 7 GB.
**Consecuencias:** sin alta disponibilidad; si cae, se pierde la observabilidad.
**Descartado:** Wazuh distribuido (no cabe) y Elastic/OpenSearch por separado (más consumo).
**Estado:** firme para esta fase.

## ADR-005 — Suricata en modo IDS

**Contexto:** se puede operar como IPS en línea.
**Decisión:** solo detección.
**Consecuencias:** no bloquea; el bloqueo se hace en el SOAR con salvaguardas.
**Descartado:** IPS en línea (punto único de fallo y riesgo de cortar el laboratorio).
**Estado:** firme; se reevalúa con firmas de alta confianza.

## ADR-006 — Tres salvaguardas obligatorias en el SOAR

**Contexto:** una automatización que bloquea IP puede bloquear el gateway.
**Decisión:** allowlist, TTL de 60 min y circuit breaker.
**Consecuencias:** la respuesta es más lenta y menos "automática", pero segura y auditable.
**Descartado:** bloqueo directo por regla de Wazuh `active-response` sin validación.
**Estado:** firme.

## ADR-007 — TARGET-LAB sin Internet ni DNS

**Contexto:** los objetivos son deliberadamente vulnerables.
**Decisión:** bloqueo total de salida salvo telemetría al SOC.
**Consecuencias:** algunas herramientas del objetivo fallan por falta de red; es aceptable y demuestra contención.
**Descartado:** salida NAT con filtrado (una regla mal puesta convierte el laboratorio en botnet).
**Estado:** firme.

## ADR-008 — Casos de incidente en Markdown, no TheHive

**Contexto:** TheHive + Cortex consumen 3–6 GB.
**Decisión:** plantilla Markdown en `evidence/incidentes/`.
**Consecuencias:** sin correlación automática de casos ni enriquecimiento; suficiente para el alcance.
**Descartado:** TheHive en esta fase (RAM) — queda como extensión futura.
**Estado:** revisable si se amplía la RAM.

## ADR-009 — Cloud solo para demostración endurecida

**Contexto:** existe oferta gratuita suficiente.
**Decisión:** una VM con reverse proxy, demo y WireGuard; nada vulnerable.
**Consecuencias:** se demuestra hibridación sin riesgo de exposición; el SOC queda local.
**Descartado:** SIEM en cloud (datos de ataque fuera del control) y objetivos en cloud (prohibido).
**Estado:** firme.

## ADR-010 — Documentación con estados explícitos

**Contexto:** es fácil presentar diseño como resultado.
**Decisión:** etiquetar todo como [Diseñado], [Implementado], [Validado], [Pendiente] o [Limitación].
**Consecuencias:** el informe es más honesto y más fácil de defender.
**Descartado:** redactar en pasado lo que no se ejecutó.
**Estado:** firme.

## ADR-011 — Sin Terraform

**Contexto:** se pidió evaluar IaC.
**Decisión:** Ansible para configuración; OpenTofu solo si se requiere aprovisionamiento declarativo.
**Consecuencias:** Ansible es imperativo y más simple para un laboratorio; no hay estado remoto que gestionar.
**Descartado:** Terraform (BUSL 1.1, no open source).
**Estado:** firme.

## ADR-012 — Repositorios de terceros fuera del control de versiones

**Contexto:** `Lab4PurpleSec` ocupa ~150 MB.
**Decisión:** clonar en `research/repositorios/` y excluir del `.gitignore`; versionar solo los análisis.
**Consecuencias:** el repositorio propio queda ligero (1.4 MB) y sin código ajeno.
**Descartado:** submódulos (complejidad innecesaria) y copiar archivos (licencias).
**Estado:** firme.

## ADR-013 — Packet Tracer es el entorno de entrega del proyecto

**Contexto:** el proyecto debe presentarse como diseño de redes y topología final
completamente conectada en Cisco Packet Tracer, no solo como propuesta de infraestructura
física. La decisión anterior lo relegaba a "simulación del Módulo 2".
**Decisión:** Packet Tracer es el **entorno de entrega**. Las 9 VLAN, la política, el NAT, la
publicación de la DMZ y el enlace site-to-site se implementan y se validan dentro del
simulador. El diseño pfSense + Proxmox pasa a **anexo de laboratorio real**.
**Consecuencias:**
- La entrega es demostrable y reproducible en un solo archivo `.pkt`.
- El `.pkt` es binario y propietario: **se construye siguiendo la guía**, no se genera por texto.
- Wazuh, Suricata, Shuffle y la explotación real **no** se demuestran en PT; se declaran como
  limitación y se cubren en el anexo. Dos escenarios quedan completos, seis parciales y dos
  no demostrables (`network/packet-tracer/ESCENARIOS_PT.md`).
- El diseño real y el simulado deben conservar VLAN, redes y política idénticas; si divergen,
  el informe es incoherente.
**Descartado:** entregar solo documentación (no cumple el requisito) y presentar PT como si
validara detección real (sería falso).
**Estado:** firme.

## ADR-014 — NAT en el router de borde, no en el firewall

**Contexto:** el ASA de Packet Tracer no reproduce con fiabilidad la exclusión de NAT
(*NAT exemption*) que necesita el tráfico del túnel hacia la sede remota.
**Decisión:** el NAT/PAT y la publicación de la DMZ viven en `R-EDGE`; el ASA queda como
firewall con estado (ACL + inspección).
**Consecuencias:** configuración de NAT en una sola línea verificable
(`show ip nat translations`), exclusión del túnel con una ACL extendida, y tres capas de
control reales (ACL por VLAN en R-CORE, ACL del ASA, filtro de salida en R-EDGE).
**Descartado:** NAT en el ASA (frágil en PT) y NAT en R-CORE (mezclaría enrutamiento
interno con borde).
**Estado:** revisable si se migra a hardware real, donde el ASA sí soporta la exclusión.
