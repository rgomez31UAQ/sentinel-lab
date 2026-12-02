# Estructura del informe final

**Título propuesto:** *SENTINEL LAB: diseño, implementación y validación de una
infraestructura empresarial híbrida de redes y ciberseguridad con Centro de Operaciones
de Seguridad*
**Formato:** español técnico, citas en APA 7, tablas y figuras numeradas.
**Extensión objetivo:** 60–90 páginas sin anexos.

---

## 1. Convención de estados (obligatoria en todo el informe)

Cada resultado se etiqueta explícitamente:

| Etiqueta | Significado |
|---|---|
| **[Diseñado]** | Está especificado, no implementado |
| **[Implementado]** | Existe y funciona; hay evidencia en anexos |
| **[Validado]** | Existe, funciona y pasó una prueba con evidencia |
| **[Pendiente]** | No se hizo; se explica por qué |
| **[Limitación]** | No es posible en el entorno actual |

> Esta convención evita el error más común de un proyecto de ingeniería: presentar el
> diseño como si fuera resultado.

---

## 2. Estructura capitular

| # | Capítulo | Contenido | Fuente en el repositorio |
|---|---|---|---|
| 1 | Portada | Datos institucionales, título, autores, fecha | — |
| 2 | Introducción | Contexto, motivación, pertinencia | `README.md` |
| 3 | Planteamiento del problema | Brecha entre diseño y operación; ausencia de SOC en la formación práctica | `docs/requerimientos/REQUERIMIENTOS.md` §1 |
| 4 | Justificación | Valor académico, técnico y de portafolio | — |
| 5 | Objetivo general | Infraestructura híbrida con SOC demostrable | `README.md` |
| 6 | Objetivos específicos | Uno por módulo | `docs/metodologia/PLAN_IMPLEMENTACION.md` |
| 7 | Alcance y limitaciones | Incluido / excluido / limitaciones del hardware | `REQUERIMIENTOS.md` §7, `INVENTARIO_HARDWARE.md` |
| 8 | Marco teórico | VLAN, 802.1Q, firewall stateful, IDS/IPS, SIEM, SOAR, MITRE ATT&CK, defensa en profundidad | `docs/referencias/` |
| 9 | Análisis de requerimientos | RF, RNF, RS, restricciones | `REQUERIMIENTOS.md` |
| 10 | Diseño de infraestructura | Los tres entornos | `ARQUITECTURA_PRELIMINAR.md` |
| 11 | Arquitectura física | Hipervisor, switch, cableado, alimentación | `ARQUITECTURA_PRELIMINAR.md` §3.3 |
| 12 | Arquitectura lógica | Bridges, VLAN, flujos | `ARQUITECTURA_PRELIMINAR.md` §3.2 |
| 13 | Topología de red | Diagramas | `docs/diagramas/` |
| 14 | Estándares y normas | IEEE 802.1Q, 802.3, ISO/IEC 27001, NIST SP 800-53/800-115, MITRE ATT&CK | `docs/referencias/` |
| 15 | Dimensionamiento | Perfiles mínimo/recomendado/completo; RAM/CPU/disco | `INVENTARIO_HARDWARE.md` §2–3 |
| 16 | Direccionamiento IP | Tabla maestra y hosts estáticos | `DISENO_VLAN_Y_DIRECCIONAMIENTO.md` |
| 17 | Segmentación VLAN | Ficha por VLAN y justificación | Ídem §3 |
| 18 | Políticas de seguridad | Matriz de flujos y reglas | `POLITICAS_FIREWALL.md` |
| 19 | Infraestructura local | Hipervisor, VMs, servicios | `infrastructure/` |
| 20 | Infraestructura cloud | OCI, hardening, límites | `ENTORNO_CLOUD.md` |
| 21 | Servidores y servicios | DNS, NTP, web, archivos, respaldo | `infrastructure/ubuntu/` |
| 22 | Laboratorio ofensivo | Kali, herramientas, alcance ético | `security/kali/` |
| 23 | Centro de Operaciones de Seguridad | Wazuh, Suricata, Shuffle | `DISENO_SOC.md` |
| 24 | Detección y respuesta a incidentes | Reglas, correlación, playbooks, salvaguardas | `DISENO_SOC.md` §4–7 |
| 25 | Implementación | Bitácora por semana | `docs/metodologia/PLAN_IMPLEMENTACION.md` |
| 26 | Pruebas y validación | 41 casos y 10 escenarios | `MATRIZ_PRUEBAS.md`, `ESCENARIOS.md` |
| 27 | Resultados | Qué se obtuvo, con métricas y evidencias | `evidence/` |
| 28 | Presupuesto | Escenarios A–D con fuente y fecha | `PRESUPUESTO_MXN.md` |
| 29 | Riesgos y limitaciones | Matriz y riesgos residuales | `MATRIZ_RIESGOS.md` |
| 30 | Conclusiones | Cumplimiento de objetivos, aportes, trabajo futuro | — |
| 31 | Referencias | APA 7 con URL y fecha de consulta | `docs/referencias/` |
| 32 | Anexos | Evidencias, configuraciones, salidas de comandos, código | `evidence/`, `configs/` |

---

## 3. Figuras y tablas mínimas

### Figuras
1. Diagrama físico del laboratorio.
2. Diagrama lógico (bridges y VLAN).
3. Diagrama de VLAN y direccionamiento.
4. Topología de conectividad local–cloud con VPN.
5. Flujo del SOC (detección → respuesta).
6. Flujo de respuesta a incidentes.
7. Captura del dashboard de Wazuh con alertas.
8. Captura de la alerta de Suricata integrada.
9. Captura del playbook de Shuffle con salvaguardas.
10. Diagrama de la cadena de ataque y su cobertura de detección.

### Tablas
1. Requerimientos funcionales, no funcionales y de seguridad.
2. Tabla maestra de VLAN.
3. Plan de direccionamiento y hosts estáticos.
4. Matriz de flujos entre VLAN.
5. Reglas de firewall por interfaz.
6. Dimensionamiento de VMs por perfil.
7. Comparativa de tecnologías (hipervisor, nube, SIEM).
8. Inventario de hardware real.
9. Inventario de software y licencias.
10. Matriz de pruebas con resultados.
11. Matriz de riesgos.
12. Presupuesto por escenario con fuente.
13. Mapeo módulo ↔ competencia de la carrera.

---

## 4. Mapeo con las competencias de la carrera

| Competencia | Dónde se demuestra | Evidencia |
|---|---|---|
| Administración de redes | VLAN, routing, DHCP, DNS | `DISENO_VLAN_Y_DIRECCIONAMIENTO.md`, T-01–T-27 |
| Diseño de infraestructura empresarial | Tres entornos | Diagramas 1–4 |
| Segmentación y direccionamiento IP | 9 VLAN, plan de IP | Tablas 2–3 |
| Virtualización | Hipervisor y VMs | `INVENTARIO_HARDWARE.md` §2 |
| Administración de servidores Linux | Ubuntu, servicios | `infrastructure/ubuntu/` |
| Seguridad perimetral | pfSense, reglas | `POLITICAS_FIREWALL.md` |
| Ciberseguridad ofensiva | 4 escenarios | `ESCENARIOS.md` §1–4 |
| Ciberseguridad defensiva | IDS + SIEM | `DISENO_SOC.md` |
| Auditoría de vulnerabilidades | Escenario 2 y 4 | Fichas de hallazgo |
| Monitoreo de infraestructura | Dashboards | Figuras 7–9 |
| Detección de amenazas | Suricata + Wazuh | T-30–T-35 |
| Respuesta a incidentes | Escenarios 7–8 | Tickets de incidente |
| Automatización | Shuffle, Ansible | Playbooks |
| Documentación técnica | Todo el repositorio | — |

---

## 5. Reglas de redacción

1. Toda afirmación técnica lleva cita o evidencia.
2. Los resultados se etiquetan con la convención de §1.
3. Las cifras de presupuesto llevan fuente y fecha.
4. Las capturas llevan pie con fecha, host y comando.
5. No se incluyen credenciales, IP públicas ni datos personales.
6. Las limitaciones se redactan sin eufemismos.
7. Las referencias usan APA 7 con URL y fecha de consulta.

---

## 6. Preparación de la defensa

| Pregunta probable del jurado | Respuesta preparada |
|---|---|
| ¿Por qué pfSense y no OPNsense? | Ecosistema de documentación, Suricata integrado, comunidad; OPNsense es alternativa válida (comparativa §C) |
| ¿Por qué no todo en la nube? | Los datos de ataque no deben salir; el objetivo es control local; el cloud demuestra hibridación |
| ¿Cómo demuestran que el aislamiento funciona? | Pruebas negativas T-10 a T-19 con evidencia |
| ¿Qué pasa si el atacante compromete Kali? | ATTACK no alcanza MGMT, SOC ni CORPORATE (matriz de flujos) |
| ¿Cómo evitan que el SOAR bloquee el gateway? | Allowlist, TTL y circuit breaker; se prueba primero el caso protegido |
| ¿Qué no pudieron hacer? | Sección de limitaciones: sin trunk físico, sin AD, sin TLS inspection, sin HA |
| ¿Cómo saben que detectan? | Cobertura medida sobre una cadena, no conteo de reglas |
