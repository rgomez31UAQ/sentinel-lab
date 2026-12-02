/* SENTINEL LAB — núcleo del constructor de topologías.
   Sin DOM: se puede probar con Node. Genera IOS coherente con el direccionamiento
   del proyecto: 10.20.<VLAN>.0/24, gateway .1, tránsitos 10.99.<n>.0/30. */
(function (global) {
  'use strict';

  const NET_BASE = '10.20';
  const TRANSIT_BASE = '10.99';
  const MASK = '255.255.255.0';
  const TRANSIT_MASK = '255.255.255.252';
  const DNS = '10.20.20.10';
  const LIMITS = { pc: 1, switch: 24, router: 4 };
  const SIZE = { w: 136, h: 56, viewW: 900, viewH: 540 };
  const PREFIX = { pc: 'PC', switch: 'SW', router: 'R' };

  const VLAN_PRESETS = [
    { id: 10, name: 'MANAGEMENT' },
    { id: 20, name: 'CORPORATE' },
    { id: 30, name: 'DMZ' },
    { id: 40, name: 'ATTACK-LAB' },
    { id: 50, name: 'TARGET-LAB' },
    { id: 60, name: 'SOC' },
    { id: 70, name: 'IOT' },
    { id: 80, name: 'GUEST' },
    { id: 90, name: 'BACKUP' }
  ];

  const TYPE_LABEL = { pc: 'PC', switch: 'Switch', router: 'Router' };

  function vlanInfo(id) {
    return VLAN_PRESETS.find(v => v.id === id) || { id, name: `VLAN${id}` };
  }

  function validVlan(value) {
    const n = Number(value);
    return Number.isInteger(n) && n >= 2 && n <= 254 ? n : 10;
  }

  function netFor(vlan) { return `${NET_BASE}.${vlan}.0`; }
  function gwFor(vlan) { return `${NET_BASE}.${vlan}.1`; }

  function hostname(name, fallback) {
    const clean = String(name || '')
      .trim()
      .replace(/[^A-Za-z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);
    return clean || fallback;
  }

  function vlanName(id) {
    return vlanInfo(id).name.toUpperCase().replace(/[^A-Z0-9_-]/g, '-');
  }

  function defaultState() {
    return {
      version: 1,
      nextId: 7,
      devices: [
        { id: 'd1', type: 'router', name: 'R1', x: 110, y: 55 },
        { id: 'd2', type: 'switch', name: 'SW1', x: 110, y: 195 },
        { id: 'd3', type: 'pc', name: 'PC1', x: 30, y: 355, vlan: 10 },
        { id: 'd4', type: 'pc', name: 'PC2', x: 200, y: 355, vlan: 20 },
        { id: 'd5', type: 'switch', name: 'SW2', x: 400, y: 195 },
        { id: 'd6', type: 'pc', name: 'PC3', x: 400, y: 355, vlan: 30 }
      ],
      links: [
        { id: 'l1', a: 'd1', b: 'd2' },
        { id: 'l2', a: 'd2', b: 'd3' },
        { id: 'l3', a: 'd2', b: 'd4' },
        { id: 'l4', a: 'd2', b: 'd5' },
        { id: 'l5', a: 'd5', b: 'd6' }
      ]
    };
  }

  function normalizeState(raw) {
    if (!raw || !Array.isArray(raw.devices) || !Array.isArray(raw.links)) return defaultState();
    const devices = raw.devices
      .filter(d => d && ['pc', 'switch', 'router'].includes(d.type) && typeof d.id === 'string')
      .map(d => ({
        id: d.id,
        type: d.type,
        name: String(d.name || PREFIX[d.type]).slice(0, 24),
        x: Math.min(Math.max(Number(d.x) || 20, 0), SIZE.viewW - SIZE.w),
        y: Math.min(Math.max(Number(d.y) || 20, 0), SIZE.viewH - SIZE.h),
        vlan: d.type === 'pc' ? validVlan(d.vlan) : undefined
      }));
    const ids = new Set(devices.map(d => d.id));
    const links = raw.links
      .filter(l => l && ids.has(l.a) && ids.has(l.b) && l.a !== l.b)
      .map(l => ({ id: String(l.id || `l${Math.random().toString(36).slice(2, 8)}`), a: l.a, b: l.b }));
    let nextId = Number(raw.nextId);
    if (!Number.isInteger(nextId) || nextId < 1) {
      nextId = devices.length + links.length + 1;
    }
    return { version: 1, nextId, devices, links };
  }

  function clone(state) {
    return JSON.parse(JSON.stringify(state));
  }

  function deviceById(state, id) {
    return state.devices.find(d => d.id === id) || null;
  }

  function portFor(device, index) {
    if (device.type === 'switch') return `FastEthernet0/${index + 1}`;
    if (device.type === 'router') return `GigabitEthernet0/${index}`;
    return 'FastEthernet0';
  }

  function linkKind(a, b) {
    if (a.type === 'pc' || b.type === 'pc') return 'access';
    if (a.type === 'router' && b.type === 'router') return 'routed';
    return 'trunk';
  }

  function freeSpot(state) {
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 5; col++) {
        const x = 30 + col * 165;
        const y = 45 + row * 120;
        const taken = state.devices.some(d => Math.abs(d.x - x) < 120 && Math.abs(d.y - y) < 80);
        if (!taken) return { x, y };
      }
    }
    return { x: 30 + (state.devices.length % 5) * 120, y: 45 + (state.devices.length % 4) * 90 };
  }

  function uniqueName(state, type) {
    const used = new Set(state.devices.map(d => d.name));
    let n = state.devices.filter(d => d.type === type).length + 1;
    let name;
    do { name = `${PREFIX[type]}${n++}`; } while (used.has(name));
    return name;
  }

  function addDevice(state, type) {
    if (!PREFIX[type]) return null;
    const spot = freeSpot(state);
    const device = {
      id: `d${state.nextId++}`,
      type,
      name: uniqueName(state, type),
      x: spot.x,
      y: spot.y
    };
    if (type === 'pc') device.vlan = 10;
    state.devices.push(device);
    return device;
  }

  function removeDevice(state, id) {
    state.devices = state.devices.filter(d => d.id !== id);
    state.links = state.links.filter(l => l.a !== id && l.b !== id);
  }

  function canLink(state, aId, bId) {
    const a = deviceById(state, aId);
    const b = deviceById(state, bId);
    if (!a || !b) return { ok: false, reason: 'Dispositivo inexistente.' };
    if (a.id === b.id) return { ok: false, reason: 'No se puede conectar un dispositivo consigo mismo.' };
    if (state.links.some(l => (l.a === aId && l.b === bId) || (l.a === bId && l.b === aId))) {
      return { ok: false, reason: `Ya existe un enlace entre ${a.name} y ${b.name}.` };
    }

    const pair = [a.type, b.type].sort().join('-');
    const allowed = ['pc-switch', 'router-switch', 'router-router', 'switch-switch'];
    if (!allowed.includes(pair)) {
      return { ok: false, reason: `Enlace ${TYPE_LABEL[a.type]}–${TYPE_LABEL[b.type]} no permitido. Un PC sólo se conecta a un switch.` };
    }

    for (const device of [a, b]) {
      const used = state.links.filter(l => l.a === device.id || l.b === device.id).length;
      if (used >= LIMITS[device.type]) {
        return {
          ok: false,
          reason: device.type === 'pc'
            ? `${device.name} ya tiene su único enlace.`
            : `${device.name} alcanzó el límite de ${LIMITS[device.type]} puertos.`
        };
      }
    }
    return { ok: true };
  }

  function addLink(state, aId, bId) {
    const check = canLink(state, aId, bId);
    if (!check.ok) return check;
    state.links.push({ id: `l${state.nextId++}`, a: aId, b: bId });
    return { ok: true };
  }

  function removeLink(state, id) {
    state.links = state.links.filter(l => l.id !== id);
  }

  function compute(state) {
    const devices = state.devices;
    const byId = new Map(devices.map(d => [d.id, d]));
    const order = new Map(devices.map((d, i) => [d.id, i]));
    const warnings = [];

    const counters = new Map();
    const links = state.links
      .filter(l => byId.has(l.a) && byId.has(l.b))
      .map(l => {
        const aDevice = byId.get(l.a);
        const bDevice = byId.get(l.b);
        const ai = counters.get(aDevice.id) || 0;
        counters.set(aDevice.id, ai + 1);
        const bi = counters.get(bDevice.id) || 0;
        counters.set(bDevice.id, bi + 1);
        return {
          ...l, aDevice, bDevice,
          aPort: portFor(aDevice, ai), bPort: portFor(bDevice, bi),
          kind: linkKind(aDevice, bDevice)
        };
      });

    const ports = new Map(devices.map(d => [d.id, []]));
    links.forEach(link => {
      ports.get(link.a).push({
        linkId: link.id, port: link.aPort,
        other: link.bDevice, otherPort: link.bPort, kind: link.kind
      });
      ports.get(link.b).push({
        linkId: link.id, port: link.bPort,
        other: link.aDevice, otherPort: link.aPort, kind: link.kind
      });
    });

    /* Dominios L2: componentes de switches unidos por enlaces switch–switch. */
    const switches = devices.filter(d => d.type === 'switch');
    const parent = new Map(switches.map(d => [d.id, d.id]));
    const find = id => {
      let root = id;
      while (parent.get(root) !== root) root = parent.get(root);
      while (parent.get(id) !== root) { const next = parent.get(id); parent.set(id, root); id = next; }
      return root;
    };
    const union = (a, b) => {
      const ra = find(a), rb = find(b);
      if (ra !== rb) parent.set(rb, ra);
    };
    links.forEach(l => {
      if (l.aDevice.type === 'switch' && l.bDevice.type === 'switch') union(l.a, l.b);
    });

    const domains = new Map();
    switches.forEach(sw => {
      const root = find(sw.id);
      if (!domains.has(root)) domains.set(root, { root, switches: [], vlans: new Set(), routerIds: [] });
      domains.get(root).switches.push(sw);
    });

    const pcInfo = new Map();
    links.forEach(link => {
      const pc = link.aDevice.type === 'pc' ? link.aDevice : (link.bDevice.type === 'pc' ? link.bDevice : null);
      const sw = link.aDevice.type === 'switch' ? link.aDevice : (link.bDevice.type === 'switch' ? link.bDevice : null);
      if (!pc || !sw) return;
      const vlan = validVlan(pc.vlan);
      const root = find(sw.id);
      if (!domains.has(root)) return;
      domains.get(root).vlans.add(vlan);
      pcInfo.set(pc.id, { vlan, domainRoot: root, switchId: sw.id, switchName: sw.name, port: link.a === pc.id ? link.aPort : link.bPort });
    });

    links.forEach(link => {
      const router = link.aDevice.type === 'router' ? link.aDevice : (link.bDevice.type === 'router' ? link.bDevice : null);
      const sw = link.aDevice.type === 'switch' ? link.aDevice : (link.bDevice.type === 'switch' ? link.bDevice : null);
      if (!router || !sw) return;
      const domain = domains.get(find(sw.id));
      if (domain && !domain.routerIds.includes(router.id)) domain.routerIds.push(router.id);
    });

    domains.forEach(domain => {
      domain.routerIds.sort((a, b) => order.get(a) - order.get(b));
      if (domain.routerIds.length > 1) {
        const names = domain.routerIds.map(id => byId.get(id).name).join(', ');
        warnings.push(`Los routers ${names} comparten el mismo dominio de switches (${domain.switches.map(s => s.name).join(', ')}). Los gateways se generan sólo en ${byId.get(domain.routerIds[0]).name}.`);
      }
      if (!domain.vlans.size) {
        warnings.push(`El dominio de ${domain.switches.map(s => s.name).join(', ')} no tiene VLANs: conecta al menos un PC.`);
      }
    });

    const vlanDomains = new Map();
    domains.forEach(domain => {
      domain.vlans.forEach(vlan => {
        if (!vlanDomains.has(vlan)) vlanDomains.set(vlan, new Set());
        vlanDomains.get(vlan).add(domain.root);
      });
    });
    vlanDomains.forEach((roots, vlan) => {
      if (roots.size > 1) warnings.push(`La VLAN ${vlan} se usa en dominios de switches separados: el direccionamiento ${netFor(vlan)} se repetiría.`);
    });

    /* PCs sin conexión, nombres duplicados y dispositivos aislados. */
    const names = new Map();
    devices.forEach(d => {
      if (names.has(d.name)) warnings.push(`Nombre duplicado: ${d.name}. La configuración se generará, pero revisa los hostnames.`);
      names.set(d.name, true);
      if (d.type !== 'pc' && !ports.get(d.id).length) {
        warnings.push(`${TYPE_LABEL[d.type]} ${d.name} no tiene ningún enlace.`);
      }
    });

    devices.filter(d => d.type === 'pc').forEach(pc => {
      if (!pcInfo.has(pc.id)) {
        warnings.push(`El PC ${pc.name} no está conectado a un switch: no se le puede asignar VLAN ni IP.`);
      }
    });

    devices.filter(d => d.type === 'switch').forEach(sw => {
      const domain = domains.get(find(sw.id));
      if (domain && !domain.vlans.size && ports.get(sw.id).length) {
        warnings.push(`El switch ${sw.name} no transporta VLANs de datos todavía.`);
      }
    });

    const routerDevices = devices.filter(d => d.type === 'router');
    if (!routerDevices.length && devices.some(d => d.type === 'pc')) {
      warnings.push('No hay ningún router: las VLAN tienen direccionamiento pero no gateway.');
    }

    /* Direccionamiento de PCs: .10 en adelante por VLAN. */
    const vlanCounters = new Map();
    devices.filter(d => d.type === 'pc')
      .sort((a, b) => order.get(a.id) - order.get(b.id))
      .forEach(pc => {
        const info = pcInfo.get(pc.id);
        if (!info) return;
        const index = vlanCounters.get(info.vlan) || 0;
        vlanCounters.set(info.vlan, index + 1);
        info.ip = `${NET_BASE}.${info.vlan}.${10 + index}`;
        info.mask = MASK;
        info.gw = gwFor(info.vlan);
        info.vlanName = vlanInfo(info.vlan).name;
        if (10 + index > 250) warnings.push(`La VLAN ${info.vlan} supera 240 hosts: ajusta el direccionamiento.`);
        pcInfo.set(pc.id, info);
      });

    /* Tránsitos router–router. */
    const routerLinks = links.filter(l => l.kind === 'routed');
    routerLinks.forEach((link, index) => {
      const octet = index + 1;
      link.transit = {
        net: `${TRANSIT_BASE}.${octet}.0`,
        mask: TRANSIT_MASK,
        aIp: `${TRANSIT_BASE}.${octet}.1`,
        bIp: `${TRANSIT_BASE}.${octet}.2`
      };
    });

    const domainOf = new Map();
    domains.forEach(domain => domain.switches.forEach(sw => domainOf.set(sw.id, domain.root)));

    const primaryByDomain = new Map();
    domains.forEach(domain => {
      const primary = domain.routerIds[0] || null;
      primaryByDomain.set(domain.root, primary);
    });

    const routerInfo = new Map();
    routerDevices.forEach(router => {
      const interfaces = ports.get(router.id).map(entry => {
        if (entry.kind === 'trunk' && entry.other.type === 'switch') {
          const root = domainOf.get(entry.other.id);
          const domain = domains.get(root);
          const primary = primaryByDomain.get(root);
          const vlans = primary === router.id && domain ? [...domain.vlans].sort((a, b) => a - b) : [];
          return {
            kind: 'trunk', port: entry.port, other: entry.other,
            subinterfaces: vlans.map(vlan => ({
              vlan, net: netFor(vlan), gw: gwFor(vlan), mask: MASK, name: vlanInfo(vlan).name
            }))
          };
        }
        if (entry.kind === 'routed' && entry.other.type === 'router') {
          const transit = entry.link.transit;
          const isA = entry.link.a === router.id;
          return {
            kind: 'routed', port: entry.port, other: entry.other, transit,
            selfIp: isA ? transit.aIp : transit.bIp,
            peerIp: isA ? transit.bIp : transit.aIp
          };
        }
        return { kind: 'other', port: entry.port, other: entry.other };
      });
      routerInfo.set(router.id, { interfaces });
    });

    const staticRoutes = new Map();
    routerInfo.forEach((info, id) => {
      const routes = [];
      info.interfaces.filter(i => i.kind === 'routed').forEach(iface => {
        const peer = routerInfo.get(iface.other.id);
        if (!peer) return;
        peer.interfaces.filter(i => i.kind === 'trunk').forEach(trunk => {
          trunk.subinterfaces.forEach(sub => {
            const local = info.interfaces.some(i =>
              i.kind === 'trunk' && i.subinterfaces.some(s => s.net === sub.net)
            );
            if (local) return;
            if (routes.some(r => r.net === sub.net)) return;
            routes.push({ net: sub.net, mask: MASK, via: iface.peerIp });
          });
        });
      });
      staticRoutes.set(id, routes);
    });

    if (routerDevices.length > 2) {
      warnings.push('Con más de dos routers, las rutas estáticas generadas sólo cubren a los vecinos directos; revisa los saltos intermedios.');
    }

    return {
      devices, byId, order, links, ports, domains, domainOf, pcInfo,
      routerInfo, staticRoutes, warnings, primaryByDomain, find
    };
  }

  function switchConfig(sw, model) {
    const root = model.domainOf.get(sw.id);
    const domain = root ? model.domains.get(root) : null;
    const vlans = domain ? [...domain.vlans].sort((a, b) => a - b) : [];
    const lines = [`hostname ${hostname(sw.name, 'SW')}`, '!'];

    lines.push('vlan 999', ' name BLACKHOLE');
    vlans.forEach(vlan => {
      lines.push(`vlan ${vlan}`, ` name ${vlanName(vlan)}`);
    });
    lines.push('!');

    model.ports.get(sw.id).forEach(entry => {
      lines.push(`interface ${entry.port}`);
      if (entry.other.type === 'pc') {
        const info = model.pcInfo.get(entry.other.id);
        const vlan = info ? info.vlan : 10;
        lines.push(` description ${hostname(entry.other.name, 'PC')} - VLAN${vlan}`);
        lines.push(' switchport mode access');
        lines.push(` switchport access vlan ${vlan}`);
        lines.push(' spanning-tree portfast');
      } else {
        const allowed = [999, ...vlans].join(',');
        lines.push(` description TRUNK -> ${hostname(entry.other.name, 'UPLINK')}`);
        lines.push(' switchport mode trunk');
        lines.push(' switchport trunk native vlan 999');
        lines.push(` switchport trunk allowed vlan ${allowed}`);
      }
      lines.push('!');
    });

    lines.push('end');
    return lines.join('\n');
  }

  function routerConfig(router, model) {
    const info = model.routerInfo.get(router.id);
    const lines = [`hostname ${hostname(router.name, 'R')}`, '!', 'ip routing', '!'];
    const subinterfaces = [];

    info.interfaces.forEach(iface => {
      lines.push(`interface ${iface.port}`);
      if (iface.kind === 'trunk') {
        lines.push(` description TRUNK -> ${hostname(iface.other.name, 'SWITCH')}`);
        lines.push(' no ip address');
        lines.push(' no shutdown');
        lines.push('!');
        iface.subinterfaces.forEach(sub => {
          subinterfaces.push(sub);
          lines.push(`interface ${iface.port}.${sub.vlan}`);
          lines.push(` description VLAN${sub.vlan}-${vlanName(sub.vlan)}`);
          lines.push(` encapsulation dot1Q ${sub.vlan}`);
          lines.push(` ip address ${sub.gw} ${sub.mask}`);
          lines.push('!');
        });
      } else if (iface.kind === 'routed') {
        lines.push(` description TRANSIT -> ${hostname(iface.other.name, 'ROUTER')}`);
        lines.push(` ip address ${iface.selfIp} ${iface.transit.mask}`);
        lines.push(' no shutdown');
        lines.push('!');
      } else {
        lines.push(' no shutdown');
        lines.push('!');
      }
    });

    const routes = model.staticRoutes.get(router.id) || [];
    routes.forEach(route => lines.push(`ip route ${route.net} ${route.mask} ${route.via}`));
    if (routes.length) lines.push('!');
    lines.push('end');
    return lines.join('\n');
  }

  function pcConfig(pc, model) {
    const info = model.pcInfo.get(pc.id);
    const lines = [`! ${hostname(pc.name, 'PC')} — Packet Tracer: Desktop > IP Configuration`];
    if (!info) {
      lines.push('! Sin conexión a un switch: añade un enlace antes de configurar la IP.');
      return lines.join('\n');
    }
    lines.push(`! VLAN             ${info.vlan} (${info.vlanName})`);
    lines.push(`! Switch / puerto  ${info.switchName} / ${info.port}`);
    lines.push(`! IP address       ${info.ip}`);
    lines.push(`! Subnet mask      ${info.mask}`);
    lines.push(`! Default gateway  ${info.gw}`);
    lines.push(`! DNS server       ${DNS}`);
    lines.push('!');
    lines.push(`! Verificación: ipconfig / ping ${info.gw}`);
    return lines.join('\n');
  }

  function generate(state) {
    const model = compute(state);
    const configs = state.devices.map(device => {
      let text;
      if (device.type === 'switch') text = switchConfig(device, model);
      else if (device.type === 'router') text = routerConfig(device, model);
      else text = pcConfig(device, model);
      return { id: device.id, name: device.name, type: device.type, text };
    });
    return { configs, warnings: model.warnings, model };
  }

  global.BuilderCore = {
    SIZE, VLAN_PRESETS, TYPE_LABEL, LIMITS,
    defaultState, normalizeState, clone, deviceById,
    addDevice, removeDevice, addLink, removeLink, canLink,
    compute, generate, netFor, gwFor, vlanInfo, hostname
  };
})(window);
