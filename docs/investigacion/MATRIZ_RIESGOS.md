# Matriz de riesgos

**Metodología:** probabilidad × impacto en escala 1–5.
**Nivel:** `Crítico` ≥ 20 · `Alto` 12–19 · `Medio` 6–11 · `Bajo` ≤ 5.

---

## 1. Riesgos técnicos

| ID | Riesgo | P | I | Nivel | Mitigación | Responsable |
|---|---|---:|---:|---|---|---|
| R-01 | Instalar Proxmox sobre el disco del SO actual y perder datos | 2 | 5 | Alto (10→15 con respaldo ausente) | Respaldo completo y verificación; instalación en disco/equipo dedicado; autorización escrita | Infraestructura |
| R-02 | RAM insuficiente al encender todas las VMs | 5 | 4 | **Crítico (20)** | Perfiles de ejecución por fases; límites por VM; apagar objetivos inactivos | Infraestructura |
| R-03 | Suricata ciego al tráfico intra-VLAN | 3 | 4 | Alto (12) | ATTACK y TARGET en VLAN distintas; agentes de host como segunda capa | Redes |
| R-04 | Exponer un objetivo vulnerable a Internet | 1 | 5 | Medio (5) | Regla de proyecto; bloqueo explícito de WAN en TARGET; revisión de reglas antes de encender | Seguridad |
| R-05 | Regla `pass any` anula los bloqueos | 3 | 4 | Alto (12) | Revisión de orden; prueba negativa obligatoria en cada cambio | Redes |
| R-06 | Wazuh no recibe eventos por un decoder mal configurado | 4 | 3 | Alto (12) | Validar con 1 agente antes de escalar; comparar `alerts.json` con el dashboard | SOC |
| R-07 | Correlación con demasiados falsos positivos | 4 | 3 | Alto (12) | Calibrar umbrales con datos reales; allowlist de cuentas de servicio | SOC |
| R-08 | SOAR bloquea infraestructura propia | 2 | 4 | Medio (8) | Allowlist, TTL, circuit breaker; probar primero el caso protegido | SOC |
| R-09 | Pérdida del túnel VPN o cambio de IP pública | 3 | 2 | Medio (6) | Cliente con keepalive; documentar reconstrucción; IP elástica si el proveedor lo permite | Cloud |
| R-10 | Corrupción de discos de VM por apagón | 2 | 4 | Medio (8) | UPS; snapshots; apagado ordenado | Infraestructura |

---

## 2. Riesgos de proyecto

| ID | Riesgo | P | I | Nivel | Mitigación |
|---|---|---:|---:|---|---|
| R-20 | Falta de cable Ethernet / switch administrable | 4 | 3 | Alto (12) | Mantener VLAN virtual; declarar la limitación; cotizar el switch |
| R-21 | OCI no asigna capacidad Ampere | 3 | 2 | Medio (6) | Intentar 2×1 OCPU; usar Hetzner; diferir la nube sin bloquear el resto |
| R-22 | Reclamación de instancia por inactividad | 3 | 2 | Medio (6) | Actividad periódica; procedimiento de reconstrucción documentado |
| R-23 | Cronograma afectado por exámenes | 4 | 3 | Alto (12) | Proteger semanas 1–2 y 9–10; priorizar escenarios 1, 2, 5, 6, 8 |
| R-24 | Pérdida de trabajo local | 2 | 5 | Alto (10) | Repositorio remoto; snapshot semanal; commits frecuentes |
| R-25 | Alcance excesivo (querer todo) | 4 | 3 | Alto (12) | Priorización explícita: núcleo primero; extensiones documentadas como futuras |

---

## 3. Riesgos legales y de licenciamiento

| ID | Riesgo | P | I | Nivel | Mitigación |
|---|---|---:|---:|---|---|
| R-30 | Reutilizar contenido sin licencia (repo R3) | 3 | 3 | Medio (9) | Solo metodología; redacción propia; registro de licencias |
| R-31 | Publicar secretos o llaves en Git | 2 | 5 | Alto (10) | `.gitignore`; revisión previa a cada commit; `.env.example` en lugar de `.env` |
| R-32 | Usar Packet Tracer fuera de su licencia | 2 | 3 | Medio (6) | Uso solo en contexto del curso; diagramas propios en Mermaid |
| R-33 | Redistribuir imágenes propietarias (IOS, Windows, MS2) | 2 | 4 | Medio (8) | No se incluyen binarios; solo enlaces y procedimientos |
| R-34 | Incumplir AGPL al publicar un servicio | 1 | 3 | Bajo (3) | Uso local; si se publica, liberar modificaciones |
| R-35 | Realizar pruebas contra sistemas ajenos por error | 1 | 5 | Medio (5) | Alcance documentado; verificación de IP antes de cada ataque; solo `10.20.x.x` |

---

## 4. Riesgos de seguridad del propio laboratorio

| ID | Riesgo | P | I | Nivel | Mitigación |
|---|---|---:|---:|---|---|
| R-40 | El laboratorio se convierte en plataforma de ataque real | 2 | 5 | **Crítico (10→20 sin control)** | TARGET sin Internet; ATTACK sin acceso a producción; revisión de reglas; sin VPN con salida libre |
| R-41 | Malware accidental desde un objetivo | 1 | 4 | Bajo (4) | Objetivos conocidos y descargados de fuente oficial; sin muestras reales |
| R-42 | Credenciales del laboratorio reutilizadas en servicios reales | 2 | 4 | Medio (8) | Contraseñas solo de laboratorio; gestor de secretos local |
| R-43 | Compromiso del SOC por confianza excesiva en segmentos monitoreados | 2 | 4 | Medio (8) | SOC solo acepta telemetría; administración desde MGMT |

---

## 5. Riesgos académicos

| ID | Riesgo | P | I | Nivel | Mitigación |
|---|---|---:|---:|---|---|
| R-50 | Presentar resultados planificados como obtenidos | 2 | 5 | Alto (10) | Convención de estados; evidencias obligatorias; sección explícita de limitaciones |
| R-51 | Documentación insuficiente para reproducir | 3 | 4 | Alto (12) | Revisión por un tercero antes de la entrega |
| R-52 | Falta de correspondencia con las competencias de la carrera | 2 | 4 | Medio (8) | Mapeo módulo ↔ competencia en el informe |
| R-53 | Defensa débil ante preguntas del jurado | 3 | 3 | Medio (9) | Ensayo de defensa; cada decisión tiene justificación escrita |

---

## 6. Riesgos residuales aceptados

Estos riesgos se aceptan conscientemente y se documentan como limitaciones:

| Riesgo | Por qué se acepta |
|---|---|
| Sin trunk 802.1Q físico (hasta adquirir switch) | El diseño virtual demuestra la lógica; se declara la limitación |
| Sin alta disponibilidad | Un solo equipo; el objetivo es aprendizaje, no producción |
| Suricata sin inspección TLS | Requiere proxy con certificados; fuera de alcance |
| Wazuh all-in-one | La RAM no permite la arquitectura distribuida |
| Sin threat intelligence | Extensión futura |
| Sin Active Directory | Requiere Windows Server y RAM adicional |

---

## 7. Revisión

| Frecuencia | Qué se revisa |
|---|---|
| Semanal | Riesgos técnicos activos y cambios de estado |
| En cada hito | Riesgos de cronograma y de alcance |
| Antes de la entrega | Riesgos académicos y legales |
