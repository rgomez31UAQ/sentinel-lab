# Registro de licencias y obligaciones

**Fecha de verificación:** 02/12/2026

Toda licencia fue verificada contra el archivo `LICENSE` del repositorio clonado o contra
la API de GitHub. Cuando la API devuelve `NOASSERTION` se indica la licencia real del
proyecto y la advertencia correspondiente.

---

## 1. Repositorios de referencia

| Proyecto | Licencia | ¿Permite reutilizar? | Obligación |
|---|---|---|---|
| homelab-cybersecurity | MIT | Sí, con atribución | Conservar aviso de copyright y licencia |
| enterprise-network-cisco-packet-tracer | MIT | Sí, con atribución | Conservar aviso |
| Vulnerability-Assessment-and-Penetration-Testing | **Sin licencia** | **No** | Todos los derechos reservados; solo se usa la metodología, no archivos |
| Lab4PurpleSec | MIT | Sí, con atribución | Conservar aviso |
| homelab-mdr | MIT | Sí, con atribución | Conservar aviso |
| soc-lab-free | MIT | Sí, con atribución | Conservar aviso |
| enterprise-network-segmentation | MIT | Sí, con atribución | Conservar aviso |

**Regla del proyecto:** ningún archivo de un repositorio de terceros se copia dentro de
`configs/` o `scripts/` sin (a) licencia que lo permita, (b) nota de origen y (c) revisión
técnica. Las configuraciones de SENTINEL LAB son redacción propia basada en conceptos.

---

## 2. Software del stack

### Virtualización e infraestructura

| Software | Licencia | Modelo de costo | Nota |
|---|---|---|---|
| Proxmox VE | AGPLv3 | Gratuito; suscripción opcional desde €120/año por socket (Community) hasta €1,100/año (Premium) | La suscripción da repositorio enterprise y soporte, **no** funciones adicionales |
| KVM/QEMU | GPLv2 / LGPL | Gratuito | Incluido en el kernel Linux |
| VirtualBox | GPLv2 (base) | Gratuito; Extension Pack bajo PUEL | El Extension Pack no es libre |
| VMware Workstation Pro | Propietaria | Gratuito para uso personal y comercial desde marzo 2025 (requiere cuenta Broadcom) | Verificar términos al descargar |
| Docker Engine | Apache 2.0 | Gratuito | Docker Desktop tiene licencia distinta y de pago en empresas grandes |
| Docker Compose | Apache 2.0 | Gratuito | — |

### Redes y firewall

| Software | Licencia | Costo | Nota |
|---|---|---|---|
| pfSense CE | Apache 2.0 | Gratuito | La versión Plus es de pago |
| OPNsense | BSD-2-Clause | Gratuito | Alternativa a pfSense |
| WireGuard | GPLv2 | Gratuito | En kernel Linux ≥5.6 |
| OpenVPN | GPLv2 | Gratuito | Comunidad |
| Cisco Packet Tracer | Propietaria | Gratuito, **uso restringido** | La licencia limita su uso a Cisco Networking Academy o fines aprobados por escrito |
| GNS3 | GPLv3 | Gratuito | Requiere imágenes de IOS bajo licencia del fabricante |
| EVE-NG Freemium | Propietaria | Gratuito (7 nodos); Base 150 EUR | Community Edition quedó EOL en junio de 2026 |
| Wireshark | GPLv2 | Gratuito | — |
| draw.io / diagrams.net | Apache 2.0 | Gratuito | — |

### Sistemas operativos

| Software | Licencia | Nota |
|---|---|---|
| Kali Linux | Mixta (mayoría GPL, algunas herramientas con licencias propias) | Revisar licencia de cada herramienta |
| Ubuntu Server LTS | Múltiples licencias libres | — |
| Debian | DFSG libre | — |
| Windows Server (evaluación) | Propietaria, 180 días | No renovable; solo para pruebas |
| Metasploitable 2 | **Sin licencia clara** | Objetivo desechable; nunca redistribuir ni exponer |
| OWASP Juice Shop | MIT | — |

### Seguridad ofensiva

| Software | Licencia | Nota |
|---|---|---|
| Nmap | GPLv2 (NPSL para empresas) | La Nmap Public Source License restringe la redistribución en productos comerciales |
| Metasploit Framework | BSD-3-Clause (Framework); Metasploit Pro es comercial | — |
| Burp Suite Community | Propietaria, gratuita | Funciones limitadas |
| OWASP ZAP | Apache 2.0 | — |
| Nikto | GPLv2 | — |
| WhatWeb | GPLv2 | — |
| Greenbone/OpenVAS | GPLv2 (scanner) | El *feed* de Greenbone Community tiene sus propias condiciones de uso |
| SearchSploit / Exploit-DB | GPLv2 | — |

### Defensiva y SOC

| Software | Licencia | Nota |
|---|---|---|
| Wazuh | GPLv2 | API devuelve NOASSERTION; verificar `LICENSE` del repo |
| Suricata | GPL-2.0 | Reglas ET Open con licencia propia; ET Pro es de pago |
| Zeek | BSD-3-Clause | — |
| OpenSearch | Apache 2.0 | — |
| Shuffle | AGPL-3.0 | **AGPL:** si se ofrece como servicio en red, hay obligación de publicar modificaciones |
| TheHive | AGPL-3.0 | Misma obligación AGPL |
| Cortex | AGPL-3.0 | Misma obligación AGPL |
| MISP | AGPL-3.0 | Misma obligación AGPL |
| Grafana | AGPL-3.0 | Misma obligación AGPL |

### Documentación y automatización

| Software | Licencia | Nota |
|---|---|---|
| Git | GPLv2 | — |
| GitHub CLI | MIT | — |
| Bash | GPLv3 | — |
| Python | PSF License | — |
| Ansible | GPLv3 | — |
| Terraform | **BUSL 1.1** (desde 1.6) | **No es open source**; se convierte a MPL 2.0 cuatro años después de cada release |
| OpenTofu | MPL 2.0 | Fork libre de Terraform; alternativa recomendada |
| Markdown / Mermaid | — / MIT | — |
| PlantUML | GPLv3 | — |

---

## 3. Obligaciones que el proyecto asume

1. **Atribución:** todo concepto adoptado de un repositorio se cita en la sección de
   referencias y en el archivo donde se aplica.
2. **AGPL:** si en el futuro se publica un servicio en red basado en Shuffle, TheHive,
   Cortex, MISP o Grafana modificados, se publicará el código fuente modificado.
3. **Sin redistribución de imágenes propietarias:** no se incluyen imágenes de Cisco IOS,
   Windows, Metasploitable ni binarios de Packet Tracer.
4. **Sin secretos:** no se versionan claves, tokens ni contraseñas.
5. **Uso académico de Packet Tracer:** se usa solo dentro del contexto del curso y se
   documenta esa restricción; para el diseño propio se prefiere GNS3/draw.io.
6. **Reglas ET Open:** se conserva el aviso de Suricata/ET al distribuirlas.

---

## 4. Riesgos legales identificados

| Riesgo | Descripción | Mitigación |
|---|---|---|
| Uso de Packet Tracer fuera de NetAcad | La licencia limita el uso a Networking Academy | Usarlo solo en el contexto del curso; el diseño propio se documenta en Mermaid/draw.io |
| Reutilización de R3 sin licencia | No hay licencia que autorice copia | Solo se reutiliza metodología; redacción propia |
| Distribución de Metasploitable | Sin licencia clara | No se redistribuye; se descarga desde el origen |
| AGPL en servicios de red | Publicar un SaaS con Shuffle modificado obliga a liberar código | Uso local y académico; si se publica, se libera |
| Terraform BUSL | Uso en un producto competidor estaría restringido | Se prefiere OpenTofu/Ansible |
| Feed de Greenbone | Condiciones propias del *feed* comunitario | Revisar términos antes de automatizar escaneos |

---

## 5. Fuentes

- Archivos `LICENSE` de los repositorios clonados (02/12/2026).
- API de GitHub, campo `license` (02/12/2026).
- https://www.proxmox.com/en/products/proxmox-virtual-environment/pricing (02/12/2026)
- https://pve.proxmox.com/wiki/Package_Repositories (02/12/2026)
- https://www.cisco.com/c/dam/en_us/about/doing_business/legal/seula/cisco-packet-tracer-software.pdf (02/12/2026)
- https://www.eve-ng.net/index.php/documentation/eula (02/12/2026)
- https://www.vmware.com/docs/desktop-hypervisor-faqs (02/12/2026)
- https://opentofu.org/manifesto (02/12/2026)
