# Configuraciones y plantillas

Plantillas **saneadas**: sin contraseñas, llaves ni tokens reales.

| Archivo | Uso |
|---|---|
| `pfsense/aliases.csv` | Aliases de pfSense con contenido y propósito |
| `suricata/local.rules` | Reglas locales del IDS (rango 1000100–1000199) |
| `wazuh/ossec-agent.conf.example` | Agente Wazuh con FIM y recolección de logs |
| `wireguard/wg0.conf.example` | Cliente WireGuard con `AllowedIPs` mínimo |
| `shuffle/.env.example` | Variables del SOAR (allowlist, TTL, circuit breaker) |

**Regla:** el archivo real (`.env`, `config.xml`, `wg0.conf`) nunca se versiona.
