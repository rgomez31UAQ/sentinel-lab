# Análisis del documento de referencia

**Archivo:** `docfinal.pdf`
**Título:** *Diseño de red — Puerto Progreso, Yucatán*
**Materia:** Administración y Seguridad en Redes
**Institución:** Universidad Autónoma de Querétaro, Facultad de Informática
**Autores:** Martínez García Sebastián (325692), Juárez Cruz María Monserrat (325696), Carreón Galindo Carlos Enrique (325700)
**Profesor:** Luis Eduardo Carbajal Jiménez
**Fecha del documento:** 28/05/2026
**Extensión:** 64 páginas

> Análisis elaborado el 02/12/2026 mediante extracción de texto del PDF (PyMuPDF).
> Se cita el contenido observable del documento; no se atribuyen al documento elementos
> que no contiene.

---

## 1. Estructura real del documento

El PDF no usa una numeración de capítulos explícita. Su secuencia de secciones es:

| # | Sección | Aporte metodológico |
|---|---|---|
| 1 | Portada | Identificación formal del entregable |
| 2 | Introducción | Contexto operativo del sitio |
| 3 | Alcance del Proyecto | Lista cerrada de áreas y capacidades incluidas |
| 4 | Análisis de requerimientos | Requerimientos funcionales por tipo de tráfico |
| 5 | Diseño de red | Modelo jerárquico + justificación de medios físicos |
| 6 | Justificación de las Normas Utilizadas | TIA/EIA-568, TIA/EIA-569, IEEE 802.1Q, IEEE 802.3 |
| 7 | Dimensionamiento | Conteo de nodos por área y capacidad de crecimiento |
| 8 | Direccionamiento IP | Tabla VLAN ↔ red ↔ gateway ↔ hosts |
| 9 | Configuración de red (SSH, ACL) | Controles de administración y filtrado |
| 10 | Seguridad de red | Segmentación, políticas base, buenas prácticas |
| 11 | Etiquetado | Convenciones por tipo de elemento |
| 12 | Inventario de infraestructura | Equipos activos, servidores, finales, CCTV, IoT |
| 13 | Cableado, canalización y racks | Protección física |
| 14 | Conectividad marítima y redundancia WAN | Caso especial de enlace |
| 15 | Cotización | Partidas por área + resumen con utilidad e IVA |
| 16 | Conclusiones | Cierre técnico |
| 17 | Referencias | Normas y fichas de fabricante |

**Observación:** el documento entrega diseño y cotización, no resultados de implementación.
No contiene métricas de desempeño, pruebas de penetración ni evidencias de operación.
Es un documento de *diseño*, y SENTINEL LAB debe ir más allá: diseño **+ implementación + validación**.

---

## 2. Metodología identificada (y qué conservamos)

El documento sigue, sin nombrarlo, un ciclo clásico de ingeniería de redes:

```
Contexto → Alcance → Requerimientos → Diseño lógico → Diseño físico
→ Direccionamiento → Políticas de seguridad → Dimensionamiento
→ Inventario → Cotización → Conclusiones
```

### Elementos que SENTINEL LAB conserva

| Elemento del PDF | Adaptación a SENTINEL LAB |
|---|---|
| Análisis de requerimientos por tipo de tráfico | Requerimientos por tipo de *flujo de seguridad* (telemetría, administración, ataque, víctima) |
| Modelo jerárquico núcleo–distribución–acceso | Se conserva en la capa física/cloud; en virtual se traduce en *core virtual* (pfSense) + bridge por VLAN |
| Tabla VLAN con gateway, red y hosts estimados | Se conserva y se amplía con rango DHCP, equipos, reglas y justificación |
| Justificación de normas (802.1Q, 802.3, TIA-568) | Se conserva y se agregan normas de seguridad (ISO/IEC 27001, NIST SP 800-53/800-115, MITRE ATT&CK) |
| Dimensionamiento con proyección de crecimiento | Se sustituye por dimensionamiento de CPU/RAM/disco por VM, que es el recurso escaso real |
| Políticas base de seguridad | Se conserva y se convierte en matriz de flujos ejecutable en firewall |
| Inventario de infraestructura | Se conserva, separando hardware físico real de infraestructura virtual |
| Cotización con precio, cantidad y subtotal | Se conserva, con la restricción adicional de citar fuente y fecha |
| Conclusiones | Se conserva, pero distinguiendo resultados planificados de resultados obtenidos |

### Elementos que NO se trasladan

| Elemento | Motivo |
|---|---|
| Cableado estructurado, fibra monomodo, ODF, canalización | No aplica: la infraestructura es virtual; el "cableado" es un bridge virtual |
| Equipamiento Cisco propietario (2911, 3560, 2960) | Costo injustificable y no aporta al objetivo de ciberseguridad |
| Telefonía IP (Cisco CME, 7960) | Fuera del alcance del proyecto |
| CCTV, RFID, MCU, sensores industriales | Fuera del alcance; el IoT se reduce a un segmento de laboratorio |
| Starlink / conectividad marítima | Se sustituye por VPN site-to-site a nube |
| Etiquetado físico de racks y puertos | Se adapta a convención de nombres de VM, bridges y reglas |
| Supuesto de 180–220 dispositivos | La escala real es de decenas de VMs; el reto es densidad de servicios, no de puertos |

---

## 3. Hallazgos técnicos del documento

### 3.1 Direccionamiento

- Bloque `192.168.0.0/16`, subredes `/24` por VLAN.
- 11 VLAN funcionales (10 a 110), gateway `.1` en cada subred.
- Política de asignación interna: `.1` gateway, `.2`–`.20` infraestructura y servidores, resto DHCP.
- Enrutamiento inter-VLAN mediante **Router-on-a-Stick** con subinterfaces 802.1Q en un Cisco 2911.
- Reserva de VLAN 120–200 para crecimiento.

**Evaluación:** correcto y bien documentado. La decisión de `/24` por VLAN es adecuada para
administración manual. Para SENTINEL LAB se conserva el patrón (`.1` gateway, `.2`–`.19`
infraestructura, DHCP desde `.20`) porque facilita la lectura de una captura de tráfico y
la escritura de reglas.

**Limitación heredada:** `192.168.0.0/16` se solapa con el direccionamiento doméstico
típico y con el de muchos laboratorios. Por eso SENTINEL LAB usa `10.20.0.0/16`, que es
además el bloque solicitado.

### 3.2 Segmentación

- Segmenta por **área funcional** (oficinas, aduana, contenedores, granel, hidrocarburos…).
- Aísla invitados y CCTV; aísla OT (hidrocarburos).
- Aplica ACL por VLAN de origen, con criterio de "solo lo necesario".

**Evaluación:** el criterio es correcto, pero las ACL descritas en el texto son
narrativas: se explica *qué* se bloquea sin mostrar la sintaxis ni la matriz completa de
flujos. SENTINEL LAB corrige esto con una **matriz de flujos explícita** y reglas
numeradas, que es lo que permite verificar el aislamiento.

### 3.3 Seguridad

Controles declarados: SSHv2 obligatorio, contraseñas `secret` cifradas, bloqueo de puertos
no usados, respaldo de configuraciones, monitoreo de enlaces, separación de VLAN críticas.

**Evaluación:** son buenas prácticas de *hardening*, no capacidades de *detección*.
El documento no contempla IDS, SIEM, correlación ni respuesta a incidentes. Esa es
precisamente la brecha que SENTINEL LAB llena y su principal diferenciador académico.

**Observación puntual:** el documento indica generar "llaves RSA de 1024 bits" para SSH.
Esto es insuficiente por estándar actual; SENTINEL LAB especifica RSA-3072 mínimo
(o Ed25519), coherente con NIST SP 800-57.

### 3.4 Cotización

- 9 partidas por área + servicios profesionales (P-01 a P-04).
- Subtotal directo: **$4,084,015.00 MXN**
- Utilidad e imprevistos 12%: **$490,081.80 MXN**
- Subtotal base gravable: **$4,574,096.80 MXN**
- IVA 16%: **$731,855.49 MXN**
- **Total: $5,305,952.29 MXN**

**Evaluación:** la estructura (costo directo → margen → impuesto) es la correcta y se
conserva. Los precios son "valores de referencia de mercado para 2026" sin fuente
individual por partida ni fecha de consulta, lo que impide auditarlos. SENTINEL LAB
exige fuente, fecha y moneda por renglón (ver `budget/PRESUPUESTO_MXN.md`).

### 3.5 Referencias

Siete fichas de fabricante, tres normas TIA y una IEEE, más Starlink. Formato consistente
pero sin URL ni fecha de consulta en la mayoría. SENTINEL LAB usa formato con URL y fecha.

---

## 4. Brechas del documento que SENTINEL LAB debe cerrar

| Brecha | Cómo se cierra |
|---|---|
| No hay implementación, solo diseño | Fases 2–3 con implementación real y evidencias |
| No hay detección ni monitoreo | Wazuh + Suricata + SOAR |
| No hay pruebas ofensivas | 10 escenarios con alcance autorizado |
| No hay criterios de aceptación verificables | Matriz de pruebas con resultado esperado observable |
| No hay análisis de riesgos | Matriz de riesgos con probabilidad, impacto y mitigación |
| No hay dimensionamiento de cómputo | Perfiles mínimo/recomendado/completo con CPU/RAM/disco |
| Precios sin fuente | Presupuesto con fuente, fecha y moneda |
| No distingue planificado de obtenido | Convención explícita de estados en toda la documentación |

---

## 5. Conclusión del análisis

El documento de Puerto Progreso es un buen **modelo de forma**: ordena el proyecto en
requerimientos, diseño, normas, direccionamiento, seguridad, inventario y costo, y cierra
con conclusiones. Su debilidad es de **fondo verificable**: no hay implementación, no hay
pruebas y los precios no son auditables.

SENTINEL LAB adopta su esqueleto metodológico y lo lleva al terreno de la ciberseguridad:
la segmentación se vuelve política aplicada y comprobada, la seguridad se vuelve detección
medida contra ataques reales ejecutados en el propio laboratorio, y el presupuesto se
vuelve una tabla con fuente y fecha.

---

## Referencias del documento analizado

- Cisco Systems. *Cisco 2900 Series ISR*, *Catalyst 2960*, *Catalyst 3560*, *1941 Series*, *2800 Series*, *Unified IP Phone 7900 Series* (fichas técnicas).
- IEEE. (2022). *IEEE 802.1Q-2022: Bridges and Bridged Networks*.
- TIA. (2017). *ANSI/TIA-606-C*; (2024). *ANSI/TIA-568.2-E*; *TIA-569*.
- SpaceX. *Starlink Business* / *Starlink Business Maritime*.
