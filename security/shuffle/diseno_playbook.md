# Diseño del playbook de respuesta (Shuffle SOAR)

**Versión:** 1.0
**Objetivo:** automatizar la contención de una IP atacante **sin** poder bloquear la
infraestructura propia.

---

## 1. Principio rector

> Una automatización que puede bloquear direcciones es, en sí misma, un riesgo.
> Las salvaguardas no son opcionales: son el diseño.

Se adoptan tres controles del repositorio `homelab-mdr`:

| Control | Implementación | Efecto |
|---|---|---|
| **Allowlist de infraestructura** | Lista `PROTECTED` en pfSense + verificación en el playbook | Nunca se bloquea gateway, SOC, MGMT ni hipervisor |
| **TTL de bloqueo** | 60 min, revertido por un segundo flujo programado | Un bloqueo no es permanente por error |
| **Circuit breaker** | > 20 bloqueos en 10 min → detener y alertar | Una tormenta de alertas no bloquea medio laboratorio |

---

## 2. Flujo del playbook

```
[1] Webhook desde Wazuh (nivel >= 10)
        │
[2] Extraer campos: src_ip, rule.id, rule.description, agent.name, timestamp
        │
[3] ¿src_ip vacío o no es IP? ──sí──► ticket "datos insuficientes" → fin
        │ no
[4] ¿src_ip en PROTECTED? ──sí──► ticket "infraestructura protegida" → fin
        │ no
[5] ¿circuit breaker activo? ──sí──► ticket "revisión manual requerida" → fin
        │ no
[6] Añadir IP a alias soar_blocklist en pfSense (TTL 60 min)
        │
[7] Leer de vuelta el alias
        │
[8] ¿La IP está en el alias? ──no──► ticket "bloqueo FALLIDO (etapa X)" → fin
        │ sí
[9] Crear ticket con IOCs, técnica ATT&CK y estado "bloqueo aplicado y verificado"
        │
[10] Programar reversión a los 60 min → verificar que la IP salió del alias
```

**Regla de honestidad:** el ticket declara el resultado real. Si la verificación falla, dice
"bloqueo fallido", nunca "aplicado".

---

## 3. Contrato de datos de entrada (webhook de Wazuh)

| Campo | Origen | Obligatorio |
|---|---|---|
| `src_ip` | `data.srcip` | Sí |
| `rule_id` | `rule.id` | Sí |
| `rule_level` | `rule.level` | Sí |
| `description` | `rule.description` | Sí |
| `agent_name` | `agent.name` | No |
| `timestamp` | `@timestamp` | Sí |
| `mitre_id` | `rule.mitre.id` | No |

Integración en `ossec.conf` del manager:

```xml
<integration>
  <name>shuffle</name>
  <hook_url>http://10.20.60.20:3001/api/v1/hooks/webhook_XXXXXXXX</hook_url>
  <level>10</level>
  <alert_format>json</alert_format>
</integration>
```

El `hook_url` se genera en Shuffle y **no se versiona**: va en `configs/shuffle/.env.example`
con placeholder.

---

## 4. Matriz de decisiones

| Condición | Acción | Ticket |
|---|---|---|
| IP en PROTECTED | No bloquear | "infraestructura protegida" |
| IP fuera de `10.20.0.0/16` | Revisar antes de bloquear; no bloquear automáticamente | "origen externo, revisión manual" |
| Circuit breaker activo | No bloquear | "revisión manual" |
| Bloqueo exitoso | Bloquear 60 min | "aplicado y verificado" |
| Fallo de API | No reintentar más de 2 veces | "bloqueo fallido, etapa N" |
| Alerta duplicada (misma IP, 15 min) | No crear ticket nuevo | Agregar al ticket existente |

---

## 5. Pruebas obligatorias antes de habilitar

| # | Prueba | Entrada | Esperado |
|---|---|---|---|
| 1 | Protección del gateway | `src_ip = 10.20.60.1` | Rechazado, ticket "protegida" |
| 2 | Protección del SOC | `src_ip = 10.20.60.10` | Rechazado |
| 3 | Protección de MGMT | `src_ip = 10.20.10.10` | Rechazado |
| 4 | Bloqueo normal | `src_ip = 10.20.40.20` | IP en alias + ticket verificado |
| 5 | Reversión | Esperar TTL | IP fuera del alias |
| 6 | Circuit breaker | 25 alertas en 10 min | Automatización detenida + alerta |
| 7 | Fallo de API | API key inválida | Ticket "fallido", sin traceback |
| 8 | Sin `src_ip` | Alerta sin IP | Ticket "datos insuficientes" |

**Orden:** ejecutar 1–3 **antes** que 4. Si se prueba al revés y la allowlist falla, se
pierde acceso al SOC.

---

## 6. Implementación recomendada en Shuffle

| Nodo | Función |
|---|---|
| Webhook | Recepción |
| Regex/JSON extract | `src_ip` |
| Condition (allowlist) | Lista estática de IP protegidas |
| Condition (circuit breaker) | Contador en variable de entorno |
| HTTP request | `PATCH` al alias de pfSense |
| HTTP request | `GET` de verificación |
| Condition (verificado) | Decide el mensaje del ticket |
| Create file / HTTP | Ticket en Markdown o sistema externo |

**Sobre el API de pfSense:** requiere el paquete `pfSense-pkg-RESTAPI` o similar, que amplía
la superficie de ataque. Mitigación: API accesible **solo desde** `10.20.60.20`, con llave
propia y sin exposición a otras VLAN.

---

## 7. Alternativa sin API de pfSense

Si no se instala el paquete REST, el bloqueo puede hacerse mediante:

- `ssh` a pfSense con una llave restringida a un comando (`command="..."` en `authorized_keys`).
- Un script en el SOC que genere un archivo de alias y lo aplique por SSH.

Es menos elegante, pero reduce la superficie: no se abre un API HTTP.

**Decisión recomendada:** empezar por SSH restringido; migrar a API solo si se documenta el
endurecimiento.

---

## 8. Riesgos

| Riesgo | Mitigación |
|---|---|
| Bloquear el propio SOC | Allowlist + prueba 1–3 antes de habilitar |
| Bloqueo permanente por error | TTL y reversión verificada |
| Tormenta de alertas | Circuit breaker |
| Credenciales en el playbook exportado | Variables de entorno; exportar sin secretos |
| Falso positivo que bloquea a un usuario legítimo | TTL corto + revisión del ticket |
| Dependencia del API de pfSense | Alternativa por SSH; documentar ambas |

---

## 9. Criterio de aceptación

El escenario 8 se considera aprobado cuando:

1. Las pruebas 1–3 son rechazadas y registradas.
2. La prueba 4 bloquea y el ticket dice "aplicado y verificado".
3. La prueba 5 revierte el bloqueo.
4. La prueba 6 detiene la automatización.
5. La prueba 7 reporta el fallo sin excepción no controlada.
