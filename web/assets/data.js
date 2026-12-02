/* SENTINEL LAB — modelo de datos de la vista web.
   Fuente: network/packet-tracer/DISENO_PT.md y configs/*.cfg
   No editar valores sin actualizar el .cfg correspondiente. */

window.LAB = {
  meta: {
    title: 'SENTINEL LAB',
    subtitle: 'Laboratorio de segmentación, perímetro y evidencia',
    version: 'Packet Tracer 8.2 · bloque 10.20.0.0/16',
    metrics: [
      { value: '9', label: 'VLAN en producción' },
      { value: '11', label: 'dispositivos de red' },
      { value: '51', label: 'pruebas de verificación' },
      { value: '10', label: 'escenarios, 2 completos' }
    ]
  },

  /* Coordenadas en el viewBox 0 0 900 690 del diagrama. */
  nodes: {
    'srv-internet': {
      x: 715, y: 36, w: 165, h: 52, kind: 'server',
      name: 'SRV-INTERNET', sub: '203.0.113.10',
      role: 'Internet simulado',
      config: null,
      detail: 'Servidor HTTP y DNS público dentro del rango de documentación RFC 5737. Publica www.sentinel-demo.com y responde a las pruebas de NAT y de publicación.',
      rows: [
        ['IP', '203.0.113.10/24'],
        ['Gateway', '203.0.113.1 (R-ISP)'],
        ['Servicios', 'HTTP :80 · DNS'],
        ['Ruta a 10.20.0.0/16', 'no existe']
      ]
    },
    'r-isp': {
      x: 265, y: 36, w: 130, h: 52, kind: 'router',
      name: 'R-ISP', sub: '2911 · 200.1.1.1',
      role: 'Proveedor simulado',
      config: 'R-ISP.cfg',
      detail: 'Representa al operador. Sólo conoce las redes públicas del ejercicio: no tiene ruta hacia 10.20.0.0/16, por eso Internet no puede alcanzar TARGET-LAB ni la LAN interna.',
      rows: [
        ['Gi0/0', '200.1.1.1/30 → R-EDGE'],
        ['Gi0/1', '203.0.113.1/24 → SRV-INTERNET'],
        ['Gi0/2', '200.1.1.9/30 → R-SUCURSAL'],
        ['Loopback0', '8.8.8.8/32']
      ]
    },
    'r-sucursal': {
      x: 715, y: 140, w: 165, h: 56, kind: 'router',
      name: 'R-SUCURSAL', sub: '2911 · 200.1.1.10',
      role: 'Sede remota (sustituto de nube)',
      config: 'R-SUCURSAL.cfg',
      detail: 'Extremo del túnel GRE. La LAN 10.30.0.0/24 hace las veces de la VM en OCI: el objetivo es demostrar conectividad híbrida de extremo a extremo sin depender de un proveedor real.',
      rows: [
        ['Gi0/0', '200.1.1.10/30 → R-ISP'],
        ['Gi0/1', '10.30.0.1/24 → SW-SUCURSAL'],
        ['Tunnel0', '10.99.0.2/30'],
        ['Ruta', '10.20.0.0/16 por Tunnel0']
      ]
    },
    'sw-sucursal': {
      x: 715, y: 238, w: 165, h: 46, kind: 'switch',
      name: 'SW-SUCURSAL', sub: '2960 · LAN remota',
      role: 'Acceso de la sede remota',
      config: 'SW-SUCURSAL.cfg',
      detail: 'Switch de acceso de la sede remota. Una sola VLAN de datos, sin trunk 802.1Q: la segmentación vive en la sede central.',
      rows: [
        ['Fa0/1', 'PC-SUC-01'],
        ['Gi0/1', 'uplink a R-SUCURSAL'],
        ['VLAN', '10.30.0.0/24']
      ]
    },
    'pc-suc': {
      x: 715, y: 326, w: 165, h: 46, kind: 'host',
      name: 'PC-SUC-01', sub: '10.30.0.10',
      role: 'Estación remota',
      config: null,
      detail: 'Prueba de extremo a extremo del túnel: ping y acceso a servicios internos permitidos sólo para MGMT y CORPORATE.',
      rows: [
        ['IP', '10.30.0.10/24'],
        ['Gateway', '10.30.0.1'],
        ['DNS', '10.20.20.10'],
        ['Prueba', 'ping 10.20.20.10']
      ]
    },
    'r-edge': {
      x: 265, y: 140, w: 130, h: 56, kind: 'router',
      name: 'R-EDGE', sub: '2911 · NAT + túnel',
      role: 'Borde: NAT/PAT, publicación y GRE',
      config: 'R-EDGE.cfg',
      detail: 'Único punto de traducción de direcciones. Aquí vive la NAT (ADR-014): overload para la salida, estático 8080/8443 para la DMZ y exención para el tráfico que viaja por el túnel.',
      rows: [
        ['Gi0/0', '200.1.1.2/30 · NAT outside'],
        ['Gi0/1', '198.51.100.1/30 · inside'],
        ['Tunnel0', '10.99.0.1/30'],
        ['NAT', 'overload + 8080/8443'],
        ['ACL', 'ACL-WAN-IN · ACL-EGRESS · NAT-SOURCES']
      ]
    },
    'asa': {
      x: 250, y: 250, w: 160, h: 56, kind: 'firewall',
      name: 'ASA-PERIMETRO', sub: '5506-X · stateful',
      role: 'Firewall de perímetro',
      config: 'ASA-PERIMETRO.cfg',
      detail: 'Filtra y mantiene estado, no traduce. Las ACL son OUTSIDE-IN e INSIDE-OUT; la inspección permite el retorno sin abrir reglas efímeras a mano.',
      rows: [
        ['inside', '10.20.255.2/30'],
        ['outside', '198.51.100.2/30'],
        ['ACL', 'OUTSIDE-IN · INSIDE-OUT'],
        ['Gestión', 'SSH/ASDM desde 10.20.10.0/24'],
        ['NAT', 'no (decisión ADR-014)']
      ]
    },
    'r-core': {
      x: 250, y: 362, w: 160, h: 56, kind: 'router',
      name: 'R-CORE', sub: '2911 · router-on-a-stick',
      role: 'Núcleo L3: 9 gateways y ACL por VLAN',
      config: 'R-CORE.cfg',
      detail: 'Único punto de enrutamiento interno. Nueve subinterfaces 802.1Q con gateway .1, una ACL extendida por VLAN aplicada a la entrada y helper DHCP en las VLAN 40, 70 y 80.',
      rows: [
        ['Gi0/0', 'trunk 802.1Q → SW-CORE'],
        ['Gi0/1', '10.20.255.1/30 → ASA'],
        ['Subinterfaces', 'Gi0/0.10 … Gi0/0.90'],
        ['ACL', 'ACL-MGMT · CORP · DMZ · ATTACK · TARGET · SOC · IOT · GUEST · BACKUP'],
        ['Ruta por defecto', '0.0.0.0/0 → 10.20.255.2']
      ]
    },
    'sw-core': {
      x: 265, y: 470, w: 130, h: 46, kind: 'switch',
      name: 'SW-CORE', sub: '3560 · sólo L2',
      role: 'Distribución L2',
      config: 'SW-CORE.cfg',
      detail: 'Concentra los cinco trunks. La VLAN nativa es 999 (blackhole) y cada trunk declara explícitamente qué VLAN transporta: si una VLAN no está permitida, no cruza.',
      rows: [
        ['Gestión', '10.20.10.6 (VLAN 10)'],
        ['Gi0/1', 'trunk → R-CORE'],
        ['Fa0/1-4', 'trunks → ACC1, ACC2, ACC3, DMZ'],
        ['VLAN nativa', '999'],
        ['VLAN 999', 'sin hosts, blackhole']
      ]
    },
    'acc1': {
      x: 40, y: 566, w: 140, h: 64, kind: 'switch',
      name: 'SW-ACC1', sub: 'VLAN 10 · 20',
      role: 'Acceso: gestión y corporativo',
      config: 'SW-ACC1.cfg',
      detail: 'Da servicio a la VLAN de gestión y a la corporativa. El puerto Fa0/4 tiene port-security con MAC sticky: un equipo distinto apaga el puerto, no la VLAN.',
      rows: [
        ['Gestión', '10.20.10.7'],
        ['Fa0/1', 'PC-MGMT 10.20.10.10'],
        ['Fa0/2', 'SRV-CORP-SVC 10.20.20.10'],
        ['Fa0/3-4', 'PC-CORP-01/02'],
        ['Port-security', 'Fa0/4 · máximo 1 · sticky'],
        ['Uplink', 'Gi0/1 trunk → SW-CORE']
      ]
    },
    'acc2': {
      x: 195, y: 566, w: 140, h: 64, kind: 'switch',
      name: 'SW-ACC2', sub: 'VLAN 40 · 50 · 60',
      role: 'Acceso: laboratorio y SOC',
      config: 'SW-ACC2.cfg',
      detail: 'Separa físicamente el laboratorio de ataques, los objetivos y el SOC en el mismo switch, con VLAN distintas. La separación real la impone la ACL del núcleo, no el cableado.',
      rows: [
        ['Gestión', '10.20.10.8'],
        ['VLAN 40', 'PC-ATTACK 10.20.40.20'],
        ['VLAN 50', 'SRV-TARGET-01/02/03'],
        ['VLAN 60', 'SRV-SYSLOG .10 · SRV-AAA .11'],
        ['Uplink', 'Gi0/1 trunk (40,50,60)']
      ]
    },
    'acc3': {
      x: 350, y: 566, w: 140, h: 64, kind: 'switch',
      name: 'SW-ACC3', sub: 'VLAN 70 · 80 · 90',
      role: 'Acceso: IoT, invitados y respaldo',
      config: 'SW-ACC3.cfg',
      detail: 'Los tres segmentos de menor confianza y el de respaldo. IoT e invitados sólo alcanzan Internet; el respaldo sólo se administra desde MGMT.',
      rows: [
        ['Gestión', '10.20.10.9'],
        ['VLAN 70', 'IoT-CAM .20 · IoT-SENSOR .21'],
        ['VLAN 80', 'AP-GUEST · Laptop-GUEST'],
        ['VLAN 90', 'SRV-BACKUP 10.20.90.10'],
        ['Uplink', 'Gi0/1 trunk (70,80,90)']
      ]
    },
    'dmz': {
      x: 505, y: 566, w: 140, h: 64, kind: 'switch',
      name: 'SW-DMZ', sub: 'VLAN 30',
      role: 'Acceso: DMZ publicada',
      config: 'SW-DMZ.cfg',
      detail: 'Único segmento alcanzable desde Internet, sólo por los puertos publicados. Si un servidor de la DMZ se compromete, la ACL-DMZ le impide iniciar tráfico hacia CORPORATE.',
      rows: [
        ['Gestión', '10.20.10.11'],
        ['Fa0/1', 'SRV-DMZ-WEB 10.20.30.10'],
        ['Fa0/2', 'SRV-DMZ-APP 10.20.30.11'],
        ['Publicación', '200.1.1.2:8080 → .10:80'],
        ['Uplink', 'Gi0/1 trunk (VLAN 30)']
      ]
    }
  },

  edges: [
    { id: 'isp-internet', a: 'r-isp', b: 'srv-internet', label: '203.0.113.0/24' },
    { id: 'isp-edge', a: 'r-isp', b: 'r-edge', label: '200.1.1.0/30' },
    { id: 'isp-suc', a: 'r-isp', b: 'r-sucursal', label: '200.1.1.8/30' },
    { id: 'edge-asa', a: 'r-edge', b: 'asa', label: '198.51.100.0/30' },
    { id: 'asa-core', a: 'asa', b: 'r-core', label: '10.20.255.0/30' },
    { id: 'core-swcore', a: 'r-core', b: 'sw-core', label: 'trunk 802.1Q' },
    { id: 'swcore-acc1', a: 'sw-core', b: 'acc1', label: '' },
    { id: 'swcore-acc2', a: 'sw-core', b: 'acc2', label: '' },
    { id: 'swcore-acc3', a: 'sw-core', b: 'acc3', label: '' },
    { id: 'swcore-dmz', a: 'sw-core', b: 'dmz', label: '' },
    { id: 'suc-sw', a: 'r-sucursal', b: 'sw-sucursal', label: '' },
    { id: 'sw-pc', a: 'sw-sucursal', b: 'pc-suc', label: '' },
    { id: 'gre', a: 'r-edge', b: 'r-sucursal', label: 'GRE 10.99.0.0/30', logical: true }
  ],

  vlans: [
    { id: 10, name: 'MANAGEMENT', net: '10.20.10.0/24', gw: '10.20.10.1', sw: 'SW-ACC1', hosts: ['PC-MGMT .10'] },
    { id: 20, name: 'CORPORATE', net: '10.20.20.0/24', gw: '10.20.20.1', sw: 'SW-ACC1', hosts: ['SRV-CORP-SVC .10', 'PC-CORP-01 .101', 'PC-CORP-02 .102'] },
    { id: 30, name: 'DMZ', net: '10.20.30.0/24', gw: '10.20.30.1', sw: 'SW-DMZ', hosts: ['SRV-DMZ-WEB .10', 'SRV-DMZ-APP .11'] },
    { id: 40, name: 'ATTACK-LAB', net: '10.20.40.0/24', gw: '10.20.40.1', sw: 'SW-ACC2', hosts: ['PC-ATTACK .20'] },
    { id: 50, name: 'TARGET-LAB', net: '10.20.50.0/24', gw: '10.20.50.1', sw: 'SW-ACC2', hosts: ['SRV-TARGET-01 .20', 'SRV-TARGET-02 .30', 'SRV-TARGET-03 .40'] },
    { id: 60, name: 'SOC', net: '10.20.60.0/24', gw: '10.20.60.1', sw: 'SW-ACC2', hosts: ['SRV-SYSLOG .10', 'SRV-AAA .11'] },
    { id: 70, name: 'IOT', net: '10.20.70.0/24', gw: '10.20.70.1', sw: 'SW-ACC3', hosts: ['IoT-CAM .20', 'IoT-SENSOR .21'] },
    { id: 80, name: 'GUEST', net: '10.20.80.0/24', gw: '10.20.80.1', sw: 'SW-ACC3', hosts: ['AP-GUEST', 'Laptop-GUEST'] },
    { id: 90, name: 'BACKUP', net: '10.20.90.0/24', gw: '10.20.90.1', sw: 'SW-ACC3', hosts: ['SRV-BACKUP .10'] }
  ],

  publications: [
    { service: 'Portal web DMZ · HTTP', pub: '200.1.1.2:8080', priv: '10.20.30.10:80' },
    { service: 'Portal web DMZ · HTTPS', pub: '200.1.1.2:8443', priv: '10.20.30.10:443' }
  ],

  configs: [
    { file: 'R-CORE.cfg', label: 'R-CORE', note: 'Núcleo L3 · 9 subinterfaces y ACL' },
    { file: 'SW-CORE.cfg', label: 'SW-CORE', note: 'Distribución L2 · trunks y VLAN 999' },
    { file: 'SW-ACC1.cfg', label: 'SW-ACC1', note: 'Gestión y corporativo' },
    { file: 'SW-ACC2.cfg', label: 'SW-ACC2', note: 'Laboratorio, objetivos y SOC' },
    { file: 'SW-ACC3.cfg', label: 'SW-ACC3', note: 'IoT, invitados y respaldo' },
    { file: 'SW-DMZ.cfg', label: 'SW-DMZ', note: 'Segmento publicado' },
    { file: 'ASA-PERIMETRO.cfg', label: 'ASA-PERIMETRO', note: 'Firewall de perímetro' },
    { file: 'R-EDGE.cfg', label: 'R-EDGE', note: 'NAT, publicación y túnel GRE' },
    { file: 'R-ISP.cfg', label: 'R-ISP', note: 'Internet simulado' },
    { file: 'R-SUCURSAL.cfg', label: 'R-SUCURSAL', note: 'Sede remota y túnel' },
    { file: 'SW-SUCURSAL.cfg', label: 'SW-SUCURSAL', note: 'Acceso de la sede remota' },
    { file: 'servidores.md', label: 'servidores.md', note: 'DHCP, DNS, servicios y errores frecuentes' }
  ],

  /* Cada paso: nodos y enlaces a resaltar, paquete generado y regla aplicada. */
  flows: [
    {
      id: 'dhcp',
      title: 'Arranque DHCP en VLAN 20',
      goal: 'Un PC corporativo obtiene dirección sin servidor DHCP en su VLAN.',
      steps: [
        { title: 'Sin dirección', device: 'PC-CORP-01', nodes: ['acc1'], edges: [], verdict: 'info',
          text: 'El equipo arranca sin IP y emite un DHCP DISCOVER en broadcast. El switch de acceso lo mantiene dentro de la VLAN 20: un broadcast nunca cruza de VLAN.',
          packet: ['0.0.0.0', '255.255.255.255', 'DHCP', 'DISCOVER · UDP 68 → 67'] },
        { title: 'El helper lo convierte en unicast', device: 'R-CORE', nodes: ['r-core', 'acc1'], edges: ['swcore-acc1'], verdict: 'permit',
          text: 'R-CORE recibe el broadcast en Gi0/0.20. La orden ip helper-address 10.20.20.10 lo reenvía como unicast al servidor DHCP de CORPORATE: es la forma de tener un solo servidor para varias VLAN.',
          packet: ['10.20.20.1', '10.20.20.10', 'DHCP', 'DISCOVER relayado · giaddr 10.20.20.1'],
          rule: 'interface Gi0/0.20 → ip helper-address 10.20.20.10' },
        { title: 'Oferta del servidor', device: 'SRV-CORP-SVC', nodes: ['acc1', 'r-core'], edges: ['swcore-acc1'], verdict: 'permit',
          text: 'El servidor responde con una OFFER del ámbito POOL-CORP: dirección libre, gateway .1 y DNS 10.20.20.10.',
          packet: ['10.20.20.10', '10.20.20.1', 'DHCP', 'OFFER 10.20.20.101/24'],
          rule: 'Ámbito POOL-CORP · gw 10.20.20.1 · DNS 10.20.20.10' },
        { title: 'Dirección confirmada', device: 'PC-CORP-01', nodes: ['acc1'], edges: [], verdict: 'permit',
          text: 'El cliente responde REQUEST y el servidor confirma con ACK. El PC queda con 10.20.20.101/24 y gateway 10.20.20.1. La prueba PT-10 comprueba justamente ese gateway.',
          packet: ['10.20.20.101', '10.20.20.10', 'DHCP', 'ACK · lease 8 días'] }
      ]
    },
    {
      id: 'publicacion',
      title: 'Publicación del portal de la DMZ',
      goal: 'Internet llega al portal sin conocer ninguna dirección privada.',
      steps: [
        { title: 'Petición desde Internet', device: 'SRV-INTERNET', nodes: ['srv-internet', 'r-isp'], edges: ['isp-internet'], verdict: 'permit',
          text: 'El servidor externo abre http://200.1.1.2:8080. El DNS público resuelve www.sentinel-demo.com a 200.1.1.2; no hay ninguna dirección 10.20.x.x en juego.',
          packet: ['203.0.113.10', '200.1.1.2', 'TCP', 'SYN → 8080'] },
        { title: 'El ISP entrega al borde', device: 'R-ISP', nodes: ['r-isp', 'r-edge'], edges: ['isp-edge'], verdict: 'permit',
          text: 'R-ISP sólo conoce la red 200.1.1.0/30 del enlace. Entrega el paquete a R-EDGE, que es el único dispositivo con la traducción configurada.',
          packet: ['203.0.113.10', '200.1.1.2', 'TCP', 'SYN → 8080'],
          rule: 'R-ISP: ip route 0.0.0.0 0.0.0.0 200.1.1.2' },
        { title: 'NAT estático', device: 'R-EDGE', nodes: ['r-edge'], edges: [], verdict: 'nat',
          text: 'R-EDGE traduce el destino 200.1.1.2:8080 a 10.20.30.10:80. La ACL-WAN-IN sólo deja entrar 8080 y 8443: cualquier otro puerto se descarta antes de la traducción.',
          packet: ['203.0.113.10', '10.20.30.10', 'TCP', 'SYN → 80'],
          rule: 'ip nat inside source static tcp 10.20.30.10 80 200.1.1.2 8080' },
        { title: 'Inspección del firewall', device: 'ASA-PERIMETRO', nodes: ['r-edge', 'asa'], edges: ['edge-asa'], verdict: 'permit',
          text: 'La ACL OUTSIDE-IN permite el destino publicado. El ASA crea el estado de la conexión, de modo que la respuesta vuelve sin una regla adicional.',
          packet: ['203.0.113.10', '10.20.30.10', 'TCP', 'SYN permitido · conn creada'],
          rule: 'access-list OUTSIDE-IN permit tcp any host 10.20.30.10 eq 80' },
        { title: 'Camino al servidor', device: 'R-CORE', nodes: ['asa', 'r-core', 'dmz'], edges: ['asa-core', 'core-swcore', 'swcore-dmz'], verdict: 'permit',
          text: 'R-CORE enruta hacia 10.20.30.0/24 por el trunk. La ACL-DMZ permite el retorno hacia el ASA, pero no deja que el servidor inicie hacia CORPORATE.',
          packet: ['203.0.113.10', '10.20.30.10', 'TCP', 'SYN → 80'],
          rule: 'Gi0/0.30 → ip access-group ACL-DMZ in' },
        { title: 'Portal servido y traducción visible', device: 'SRV-DMZ-WEB', nodes: ['dmz'], edges: ['swcore-dmz'], verdict: 'permit',
          text: 'El servidor responde 200 OK. En R-EDGE, show ip nat translations muestra la traducción estática y su contador: esa es la evidencia de PT-34 y PT-35.',
          packet: ['10.20.30.10', '203.0.113.10', 'HTTP', '200 OK · texto/html'] }
      ]
    },
    {
      id: 'salida',
      title: 'Salida a Internet con PAT',
      goal: 'Todo el tráfico interno sale con una sola dirección pública.',
      steps: [
        { title: 'Origen en CORPORATE', device: 'PC-CORP-01', nodes: ['acc1', 'sw-core'], edges: ['swcore-acc1'], verdict: 'permit',
          text: 'El PC envía a 203.0.113.10 con gateway 10.20.20.1. El switch de acceso entrega la trama al trunk y SW-CORE la lleva al router del núcleo.',
          packet: ['10.20.20.101', '203.0.113.10', 'TCP', 'SYN → 80'] },
        { title: 'Política de la VLAN', device: 'R-CORE', nodes: ['r-core'], edges: [], verdict: 'permit',
          text: 'La ACL-CORP permite la salida a Internet y deniega TARGET, ATTACK, SOC, IOT, GUEST y BACKUP. La ruta por defecto apunta al ASA por 10.20.255.2.',
          packet: ['10.20.20.101', '203.0.113.10', 'TCP', 'SYN → 80'],
          rule: 'Gi0/0.20 → ip access-group ACL-CORP in' },
        { title: 'Perímetro sin NAT', device: 'ASA-PERIMETRO', nodes: ['r-core', 'asa'], edges: ['asa-core'], verdict: 'permit',
          text: 'La ACL INSIDE-OUT permite el flujo. El ASA sólo filtra e inspecciona: la traducción no ocurre aquí, y eso es deliberado (ADR-014).',
          packet: ['10.20.20.101', '203.0.113.10', 'TCP', 'SYN permitido'] },
        { title: 'PAT en el borde', device: 'R-EDGE', nodes: ['asa', 'r-edge'], edges: ['edge-asa'], verdict: 'nat',
          text: 'ACL-EGRESS limita la salida a los puertos previstos. NAT overload traduce el origen 10.20.20.101 a 200.1.1.2 y asigna un puerto efímero.',
          packet: ['200.1.1.2:49152', '203.0.113.10', 'TCP', 'SYN → 80 (traducido)'],
          rule: 'ip nat inside source list NAT-SOURCES interface Gi0/0 overload' },
        { title: 'Internet responde', device: 'SRV-INTERNET', nodes: ['r-isp', 'srv-internet'], edges: ['isp-edge', 'isp-internet'], verdict: 'permit',
          text: 'El retorno llega a 200.1.1.2 y R-EDGE lo destraduce por la tabla NAT. Sin esa entrada, el paquete se descarta: PAT no adivina.',
          packet: ['203.0.113.10', '200.1.1.2', 'TCP', 'SYN, ACK → 49152'] }
      ]
    },
    {
      id: 'tunel',
      title: 'Sede remota por túnel GRE',
      goal: 'La LAN remota es alcanzable sin pasar por NAT.',
      steps: [
        { title: 'Destino remoto', device: 'PC-CORP-01', nodes: ['acc1', 'sw-core', 'r-core'], edges: ['swcore-acc1', 'core-swcore'], verdict: 'permit',
          text: 'El PC hace ping a 10.30.0.10. La ACL-CORP incluye un permit explícito hacia 10.30.0.0/24 antes del bloqueo de rangos privados; sin esa línea, el túnel existiría pero sería inútil.',
          packet: ['10.20.20.101', '10.30.0.10', 'ICMP', 'Echo request'] },
        { title: 'El ASA sólo enruta', device: 'ASA-PERIMETRO', nodes: ['r-core', 'asa', 'r-edge'], edges: ['asa-core', 'edge-asa'], verdict: 'permit',
          text: 'El tráfico cruza el perímetro como cualquier otro flujo interno. El ASA no ve el túnel: ve paquetes hacia 10.30.0.0/24.',
          packet: ['10.20.20.101', '10.30.0.10', 'ICMP', 'Echo request'] },
        { title: 'Exención de NAT', device: 'R-EDGE', nodes: ['r-edge'], edges: [], verdict: 'nat',
          text: 'La ACL NAT-SOURCES excluye 10.30.0.0/24. Si el paquete se tradujera, el retorno buscaría una dirección pública que no existe. Éste es el punto frágil del montaje y la prueba PT-42.',
          packet: ['10.20.20.101', '10.30.0.10', 'ICMP', 'sin traducción'],
          rule: 'NAT-SOURCES: deny ip 10.20.0.0 0.255.255.255 10.30.0.0 0.0.0.255' },
        { title: 'Encapsulado GRE', device: 'R-EDGE', nodes: ['r-edge', 'r-isp'], edges: ['isp-edge'], verdict: 'permit',
          text: 'El paquete entra en Tunnel0 y se encapsula en GRE con origen 200.1.1.2 y destino 200.1.1.10. La interfaz lógica tiene su propia red /30 y su propio estado.',
          packet: ['200.1.1.2', '200.1.1.10', 'GRE', 'outer IP · protocolo 47'],
          rule: 'interface Tunnel0 · ip address 10.99.0.1 255.255.255.252 · tunnel destination 200.1.1.10' },
        { title: 'La sede desencapsula', device: 'R-SUCURSAL', nodes: ['r-isp', 'r-sucursal', 'sw-sucursal'], edges: ['isp-suc', 'suc-sw'], verdict: 'permit',
          text: 'R-SUCURSAL recibe el GRE, lo desencapsula y entrega el ICMP original a la LAN 10.30.0.0/24. El retorno sigue el mismo camino.',
          packet: ['10.20.20.101', '10.30.0.10', 'ICMP', 'Echo request (interno)'] },
        { title: 'Prueba de extremo a extremo', device: 'PC-SUC-01', nodes: ['pc-suc'], edges: ['sw-pc'], verdict: 'permit',
          text: 'El ping responde. show interface tunnel0 debe estar up/up y la tabla NAT no debe tener ninguna entrada para 10.30.0.10.',
          packet: ['10.30.0.10', '10.20.20.101', 'ICMP', 'Echo reply'] }
      ]
    },
    {
      id: 'ataque',
      title: 'Ataque contenido en VLAN 40',
      goal: 'El tráfico del laboratorio no sale de su segmento.',
      steps: [
        { title: 'Reconocimiento', device: 'PC-ATTACK', nodes: ['acc2', 'sw-core'], edges: ['swcore-acc2'], verdict: 'permit',
          text: 'PC-ATTACK (10.20.40.20) intenta alcanzar la VLAN de gestión. El switch lo entrega al gateway porque el destino está fuera de su subred.',
          packet: ['10.20.40.20', '10.20.10.10', 'ICMP', 'Echo request'] },
        { title: 'La ACL de origen decide', device: 'R-CORE', nodes: ['r-core'], edges: [], verdict: 'deny',
          text: 'La ACL-ATTACK-BASE se evalúa en la subinterfaz Gi0/0.40, antes del ASA y de R-EDGE. Deniega MGMT, SOC, BACKUP, los rangos privados e Internet; sólo permite TARGET-LAB y DNS.',
          packet: ['10.20.40.20', '10.20.10.10', 'ICMP', 'denegado en R-CORE'],
          rule: 'deny ip 10.20.40.0 0.0.0.255 10.20.10.0 0.0.0.255 log' },
        { title: 'El paquete no llega al perímetro', device: 'ASA-PERIMETRO', nodes: ['asa'], edges: [], verdict: 'deny',
          text: 'El descarte ocurre en el núcleo. El ASA y R-EDGE no ven este tráfico: es firewall distribuido, no un embudo hacia el borde.',
          packet: ['—', '—', '—', 'sin tránsito'] },
        { title: 'Evidencia en el SOC', device: 'SRV-SYSLOG', nodes: ['r-core', 'acc2'], edges: ['core-swcore', 'swcore-acc2'], verdict: 'log',
          text: 'La palabra log envía el evento a 10.20.60.10. El contador del deny en show ip access-lists ACL-ATTACK-BASE es la prueba objetiva (PT-32).',
          packet: ['10.20.40.1', '10.20.60.10', 'Syslog', 'deny ICMP · UDP 514'] }
      ]
    },
    {
      id: 'invitado',
      title: 'Invitado sin pivote',
      goal: 'La red de invitados sólo alcanza Internet.',
      steps: [
        { title: 'Intento hacia la red interna', device: 'Laptop-GUEST', nodes: ['acc3', 'sw-core'], edges: ['swcore-acc3'], verdict: 'permit',
          text: 'Un invitado intenta llegar a un servidor corporativo. La VLAN 80 tiene gateway propio y una ACL específica: no comparte política con IoT ni con CORPORATE.',
          packet: ['10.20.80.101', '10.20.20.10', 'TCP', 'SYN → 445'] },
        { title: 'ACL-GUEST', device: 'R-CORE', nodes: ['r-core'], edges: [], verdict: 'deny',
          text: 'La ACL-GUEST deniega todo 10.20.0.0/16 y permite el resto, es decir, Internet. La política se lee en una sola pantalla.',
          packet: ['10.20.80.101', '10.20.20.10', 'TCP', 'denegado'],
          rule: 'Gi0/0.80 → ip access-group ACL-GUEST in' },
        { title: 'Internet sí está permitido', device: 'R-EDGE', nodes: ['r-core', 'asa', 'r-edge', 'r-isp'], edges: ['asa-core', 'edge-asa', 'isp-edge'], verdict: 'nat',
          text: 'Hacia 203.0.113.10 el paquete sí cruza y sale traducido por PAT. La segmentación no es aislamiento total: es política.',
          packet: ['200.1.1.2:51000', '203.0.113.10', 'TCP', 'SYN → 80'] },
        { title: 'Resultado verificable', device: 'Laptop-GUEST', nodes: ['acc3'], edges: [], verdict: 'permit',
          text: 'PT-30 espera exactamente esto: ping a 10.20.20.10 falla, ping a 203.0.113.10 responde. Dos comandos, una conclusión.',
          packet: ['10.20.80.101', '—', 'ICMP', 'interno: sin respuesta'] }
      ]
    },
    {
      id: 'dmz',
      title: 'DMZ comprometida, sin pivote',
      goal: 'Un servidor publicado no se convierte en trampolín.',
      steps: [
        { title: 'Movimiento lateral', device: 'SRV-DMZ-WEB', nodes: ['dmz', 'sw-core'], edges: ['swcore-dmz'], verdict: 'permit',
          text: 'El servidor web comprometido intenta SMB contra un equipo corporativo. El tráfico entra al núcleo por el trunk de la VLAN 30.',
          packet: ['10.20.30.10', '10.20.20.10', 'TCP', 'SYN → 445'] },
        { title: 'ACL-DMZ', device: 'R-CORE', nodes: ['r-core'], edges: [], verdict: 'deny',
          text: 'ACL-DMZ permite sólo el retorno hacia el ASA y las respuestas a conexiones iniciadas desde fuera. Hacia CORPORATE, TARGET y BACKUP deniega.',
          packet: ['10.20.30.10', '10.20.20.10', 'TCP', 'denegado en R-CORE'],
          rule: 'deny ip 10.20.30.0 0.0.0.255 10.20.20.0 0.0.0.255 log' },
        { title: 'Sin ruta de pivote', device: 'ASA-PERIMETRO', nodes: ['asa'], edges: [], verdict: 'deny',
          text: 'Tampoco existe un camino alternativo: el ASA no permite iniciar desde la DMZ hacia inside, y R-EDGE no tiene ruta de retorno a la VLAN 30 por fuera del trunk.',
          packet: ['—', '—', '—', 'sin tránsito'] },
        { title: 'Queda el registro', device: 'SRV-SYSLOG', nodes: ['r-core', 'acc2'], edges: ['core-swcore', 'swcore-acc2'], verdict: 'log',
          text: 'El intento queda en syslog con hora y contador. En el laboratorio real, ese mismo evento alimentaría a Wazuh; aquí se declara como limitación, no se simula una detección que no existe.',
          packet: ['10.20.30.1', '10.20.60.10', 'Syslog', 'deny TCP 445 · UDP 514'] }
      ]
    }
  ],

  scenarios: [
    { n: 1, title: 'Reconocimiento y enumeración de servicios', fidelity: 'parcial',
      demo: 'Alcanzabilidad real desde VLAN 40 a los servicios publicados de VLAN 50 y bloqueo del resto.',
      limit: 'Sin fingerprinting: PT no ejecuta nmap ni devuelve banners reales.' },
    { n: 2, title: 'Evaluación de vulnerabilidades web', fidelity: 'no',
      demo: 'Nada dentro del simulador.',
      limit: 'Requiere Juice Shop o DVWA en el laboratorio real.' },
    { n: 3, title: 'Auditoría de autenticación y SSH', fidelity: 'parcial',
      demo: 'SSH v2, enable secret y rechazo de acceso desde VLAN 40.',
      limit: 'Sin fuerza bruta ni análisis de configuración del daemon.' },
    { n: 4, title: 'Configuraciones inseguras', fidelity: 'parcial',
      demo: 'Telnet y FTP activos en TARGET-02, port-security en ACC1.',
      limit: 'No se explota el servicio: se documenta la exposición.' },
    { n: 5, title: 'Detección de actividad sospechosa', fidelity: 'parcial',
      demo: 'ACL con log y modo Simulation mostrando el descarte.',
      limit: 'Sin firmas de IDS; no hay Suricata en Packet Tracer.' },
    { n: 6, title: 'Correlación de eventos en SIEM', fidelity: 'no',
      demo: 'Sólo agregación de syslog en un servidor.',
      limit: 'Sin reglas de correlación ni alertas; se declara en el informe.' },
    { n: 7, title: 'Generación y gestión de incidentes', fidelity: 'parcial',
      demo: 'Runbook, control de cambio y evidencia con hora.',
      limit: 'El flujo es manual: no hay ticketera integrada.' },
    { n: 8, title: 'Automatización de respuesta (SOAR)', fidelity: 'no',
      demo: 'Nada: Shuffle no existe en el simulador.',
      limit: 'Se cubre en el anexo de laboratorio real.' },
    { n: 9, title: 'Aislamiento entre VLAN', fidelity: 'completo',
      demo: 'Las 9 VLAN, con pruebas positivas y negativas y contadores de ACL.',
      limit: '—' },
    { n: 10, title: 'Conectividad VPN local–nube', fidelity: 'completo',
      demo: 'Túnel GRE up/up, ping de extremo a extremo y exención de NAT.',
      limit: 'GRE, no WireGuard; IPsec site-to-site queda como plan B.' }
  ],

  /* Rutas de la animación del paquete: flujo → índice de paso (0-based) → nodos.
     Explicitan el sentido del tráfico, incluidas las respuestas. */
  routes: {
    dhcp: {
      1: ['acc1', 'sw-core'],
      2: ['sw-core', 'acc1']
    },
    publicacion: {
      0: ['srv-internet', 'r-isp'],
      1: ['r-isp', 'r-edge'],
      3: ['r-edge', 'asa'],
      4: ['asa', 'r-core', 'sw-core', 'dmz'],
      5: ['dmz', 'sw-core']
    },
    salida: {
      0: ['acc1', 'sw-core'],
      2: ['r-core', 'asa'],
      3: ['asa', 'r-edge'],
      4: ['r-edge', 'r-isp', 'srv-internet']
    },
    tunel: {
      0: ['acc1', 'sw-core', 'r-core'],
      1: ['r-core', 'asa', 'r-edge'],
      3: ['r-edge', 'r-isp'],
      4: ['r-isp', 'r-sucursal', 'sw-sucursal'],
      5: ['sw-sucursal', 'pc-suc']
    },
    ataque: {
      0: ['acc2', 'sw-core'],
      3: ['r-core', 'sw-core', 'acc2']
    },
    invitado: {
      0: ['acc3', 'sw-core'],
      2: ['r-core', 'asa', 'r-edge', 'r-isp']
    },
    dmz: {
      0: ['dmz', 'sw-core'],
      3: ['r-core', 'sw-core', 'acc2']
    }
  }
};
