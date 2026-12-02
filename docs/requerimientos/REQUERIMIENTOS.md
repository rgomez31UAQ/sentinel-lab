# Análisis de requerimientos

**Proyecto:** SENTINEL LAB
**Fecha:** 02/12/2026

---

## 1. Contexto y problema

La formación en Ingeniería en Tecnologías de la Información y Ciberseguridad exige
competencias que no se adquieren leyendo: segmentar una red, detectar un ataque, correlacionar
eventos y responder a un incidente requieren práctica sobre infraestructura propia.

El proyecto de referencia (Puerto Progreso) resuelve el **diseño** de una red empresarial,
pero no su operación ni su defensa: no hay IDS, ni SIEM, ni pruebas ofensivas, ni evidencias
de detección. SENTINEL LAB cubre esa brecha con un laboratorio híbrido que integra
segmentación, servicios, ataque controlado, detección y respuesta.

### Problema central

> No existe en el entorno académico un laboratorio reproducible que demuestre, con evidencia
> verificable, el ciclo completo ataque → detección → investigación → respuesta sobre una
> infraestructura empresarial segmentada e híbrida.

---

## 2. Requerimientos funcionales

| ID | Requerimiento | Prioridad | Módulo |
|---|---|---|---|
| RF-01 | Segmentar la red en al menos 7 VLAN con política de mínimo privilegio | Alta | 4 |
| RF-02 | Enrutar inter-VLAN con un único punto de control L3 | Alta | 4 |
| RF-03 | Proveer DHCP y DNS interno por segmento autorizado | Alta | 4, 6 |
| RF-04 | Aislar ATTACK-LAB y TARGET-LAB de las redes de producción | **Crítica** | 4 |
| RF-05 | Impedir que TARGET-LAB tenga salida a Internet | **Crítica** | 4 |
| RF-06 | Desplegar servidores Linux con servicios empresariales (web, archivos, NTP, respaldo) | Media | 6 |
| RF-07 | Establecer VPN site-to-site con un entorno cloud | Media | 5 |
| RF-08 | Publicar en cloud únicamente servicios endurecidos | Alta | 5 |
| RF-09 | Ejecutar pruebas de reconocimiento, auditoría web y de servicios | Alta | 7 |
| RF-10 | Detectar ataques de red con IDS y registrar EVE JSON | Alta | 8, 9 |
| RF-11 | Recibir telemetría de host y de red en un SIEM central | Alta | 8, 9 |
| RF-12 | Correlacionar eventos para generar alertas de mayor severidad | Media | 9 |
| RF-13 | Automatizar al menos una respuesta con salvaguardas | Media | 10 |
| RF-14 | Registrar evidencias de cada escenario (captura, alerta, ticket) | Alta | 11 |
| RF-15 | Versionar configuraciones y documentación en Git | Alta | 12 |
| RF-16 | Medir cobertura de detección de al menos una cadena de ataque | Baja | 11 |

---

## 3. Requerimientos no funcionales

| ID | Requerimiento | Criterio medible |
|---|---|---|
| RNF-01 | Reproducibilidad | Un tercero puede reconstruir el laboratorio siguiendo la documentación, sin conocimiento tácito |
| RNF-02 | Aislamiento | Ninguna prueba ofensiva alcanza redes externas; verificable con captura de tráfico |
| RNF-03 | Rendimiento | El laboratorio opera con ≤ 22 GB de RAM mediante perfiles por fases |
| RNF-04 | Disponibilidad | El SOC se recupera tras reinicio con procedimiento documentado |
| RNF-05 | Seguridad de la información | Cero credenciales, tokens o llaves en el repositorio |
| RNF-06 | Auditabilidad | Todo cambio tiene registro con fecha, motivo y reversión |
| RNF-07 | Licenciamiento | Todo software con licencia identificada y respetada |
| RNF-08 | Idioma | Documentación en español técnico consistente |
| RNF-09 | Portabilidad | El diseño no depende de un proveedor cloud específico |
| RNF-10 | Trazabilidad académica | Cada afirmación técnica tiene fuente verificable |

---

## 4. Requerimientos de seguridad

| ID | Requerimiento | Control asociado |
|---|---|---|
| RS-01 | Denegar por defecto entre segmentos | Política de firewall |
| RS-02 | Restringir administración a VLAN MGMT y SSH/HTTPS | Reglas + hardening |
| RS-03 | Proteger los respaldos de accesos no administrativos | VLAN 90 aislada |
| RS-04 | Detectar accesos no autorizados y fuerza bruta | Wazuh + correlación |
| RS-05 | Preservar evidencia de los incidentes | `evidence/` + tickets |
| RS-06 | No exponer objetivos vulnerables | Reglas + revisión de Security List |
| RS-07 | Separar invitados de todo recurso interno | VLAN 80 + regla RFC1918 |
| RS-08 | Detectar manipulación del propio SOC | Reglas de salud (1006xx) |

---

## 5. Restricciones

| Tipo | Restricción |
|---|---|
| Hardware | 1 equipo: Ryzen 5 5600H, 22 GB RAM, 681 GB libres, sin Ethernet activo |
| Económica | Presupuesto académico; software gratuito obligatorio |
| Temporal | 10 semanas de implementación |
| Legal | Pruebas solo sobre sistemas propios; licencias respetadas; Packet Tracer con uso restringido |
| Académica | Entregables en español con formato institucional |
| Operativa | No se modifica el SO anfitrión sin autorización |

---

## 6. Supuestos

1. Se dispondrá de cable Ethernet y, opcionalmente, de un switch administrable.
2. Se podrá crear una cuenta en OCI (o usar Hetzner como respaldo).
3. El equipo no se usará para otras cargas pesadas durante las pruebas.
4. Las versiones de software se fijarán al momento de instalar y se documentarán.

---

## 7. Alcance

### Incluido
- Segmentación VLAN (9 segmentos), direccionamiento, firewall.
- Hipervisor con VMs de servicios, ataque, objetivos y SOC.
- Cloud con servicio endurecido y VPN.
- IDS, SIEM, correlación y SOAR con salvaguardas.
- 10 escenarios de prueba documentados.
- Documentación académica, presupuesto y matrices.

### Excluido
- Cableado estructurado, fibra, racks, telefonía IP, CCTV, IoT industrial.
- Active Directory y ataques a AD.
- Alta disponibilidad y clustering.
- Threat intelligence (MISP) y gestión de casos (TheHive) en esta fase.
- Cumplimiento normativo formal (solo mapeo de controles).
- Exposición de cualquier sistema vulnerable a Internet.

---

## 8. Criterios de éxito del proyecto

| # | Criterio | Verificación |
|---|---|---|
| 1 | Las 9 VLAN existen y están aisladas según la matriz | Pruebas negativas de `MATRIZ_PRUEBAS.md` |
| 2 | Un ataque de escaneo genera alerta en el SIEM | Captura + ID de alerta |
| 3 | Una fuerza bruta genera alerta correlada | Consulta con `rule.id` |
| 4 | El SOAR bloquea y revierte por TTL | Alias en pfSense antes/después |
| 5 | El túnel VPN funciona y respeta los flujos | `wg show` + prueba de conectividad |
| 6 | Toda la documentación es reproducible | Revisión por un tercero |
| 7 | No hay secretos en el repositorio | Búsqueda automatizada previa a cada commit |

---

## 9. Interesados

| Interesado | Expectativa |
|---|---|
| Profesor de la materia | Rigor técnico, entregables en fecha, evidencia |
| Comité académico | Correspondencia con las competencias de la carrera |
| Estudiantes (equipo) | Laboratorio útil para practicar y para portafolio |
| Terceros que reproduzcan | Documentación suficiente y sin dependencias ocultas |
