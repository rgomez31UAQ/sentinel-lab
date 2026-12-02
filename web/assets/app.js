/* SENTINEL LAB — interacción de la vista web. Sin frameworks, sin red externa. */
(() => {
  'use strict';

  const LAB = window.LAB;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const CONFIG_BASE = '../network/packet-tracer/configs/';

  const COLORS = { router: '#55c8ee', firewall: '#f0b45a', switch: '#3ce08c', server: '#b79cff', host: '#8aa0ac' };
  const VERDICT_LABEL = { permit: 'permitido', deny: 'denegado', nat: 'traducido', log: 'registrado', info: 'sin regla' };

  /* ------------------------------------------------------------------ */
  /* Utilidades                                                          */
  /* ------------------------------------------------------------------ */

  function el(tag, attrs = {}, text) {
    const n = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => { if (v !== undefined && v !== null) n.setAttribute(k, v); });
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function svgEl(tag, attrs = {}) {
    const n = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => { if (v !== undefined && v !== null) n.setAttribute(k, v); });
    return n;
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ------------------------------------------------------------------ */
  /* Cabecera y métricas                                                 */
  /* ------------------------------------------------------------------ */

  function renderMetrics() {
    const dl = $('#metrics');
    LAB.meta.metrics.forEach(m => {
      const box = el('div');
      box.append(el('dt', {}, m.value), el('dd', {}, m.label));
      dl.append(box);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Topología SVG                                                       */
  /* ------------------------------------------------------------------ */

  const topoViews = new Map();

  function anchors(a, b) {
    const ca = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
    const cb = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    const dx = cb.x - ca.x, dy = cb.y - ca.y;
    const shrink = (n, cx, cy, tx, ty) => {
      const hw = n.w / 2, hh = n.h / 2;
      const sx = tx === 0 ? Infinity : hw / Math.abs(tx);
      const sy = ty === 0 ? Infinity : hh / Math.abs(ty);
      const s = Math.min(sx, sy);
      return { x: cx + tx * s, y: cy + ty * s };
    };
    const pa = shrink(a, ca.x, ca.y, dx, dy);
    const pb = shrink(b, cb.x, cb.y, -dx, -dy);
    return { pa, pb, ca, cb };
  }

  /* Disposición compacta para la sección de flujos (misma topología, 930×250). */
  const COMPACT_LAYOUT = {
    'r-core': [20, 90], 'asa': [175, 90], 'r-edge': [330, 90],
    'r-isp': [485, 90], 'srv-internet': [640, 90],
    'r-sucursal': [640, 15], 'sw-sucursal': [795, 15], 'pc-suc': [795, 90],
    'sw-core': [20, 175], 'acc1': [140, 250], 'acc2': [280, 250],
    'acc3': [420, 250], 'dmz': [560, 250]
  };

  function drawTopologyInto(svg, positions, edges, options = {}) {
    const { interactive = false, compact = false, withLabels = true } = options;
    svg.textContent = '';
    svg.classList.toggle('is-compact', compact);

    const gEdges = svgEl('g', { 'aria-hidden': 'true' });
    const gNodes = svgEl('g');
    const packetLayer = svgEl('g', { class: 'packet-layer', 'aria-hidden': 'true' });
    svg.append(gEdges, gNodes, packetLayer);

    const nodeGroups = new Map();
    const edgeGroups = new Map();

    edges.forEach(edge => {
      const A = positions[edge.a], B = positions[edge.b];
      if (!A || !B) return;
      const { pa, pb, ca, cb } = anchors(A, B);
      const g = svgEl('g', { class: 'edge-group', 'data-edge': edge.id });
      const line = svgEl('line', {
        x1: pa.x.toFixed(1), y1: pa.y.toFixed(1), x2: pb.x.toFixed(1), y2: pb.y.toFixed(1),
        class: 'edge' + (edge.logical ? ' is-logical' : '')
      });

      if (withLabels && !compact && edge.label) {
        const mx = (ca.x + cb.x) / 2, my = (ca.y + cb.y) / 2;
        const horizontal = Math.abs(cb.x - ca.x) > Math.abs(cb.y - ca.y);
        const t = svgEl('text', {
          x: horizontal ? mx.toFixed(1) : (mx + 8).toFixed(1),
          y: horizontal ? (my - 8).toFixed(1) : (my + 4).toFixed(1),
          'text-anchor': horizontal ? 'middle' : 'start',
          class: 'edge-label'
        });
        t.textContent = edge.label;
        g.append(line, t);
      } else {
        g.append(line);
      }
      gEdges.append(g);
      edgeGroups.set(edge.id, g);
    });

    Object.entries(positions).forEach(([id, n]) => {
      const g = svgEl('g', { class: 'node', 'data-node': id });
      if (interactive) {
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', `${n.name}, ${n.role}. Ver detalle.`);
      } else {
        const title = svgEl('title');
        title.textContent = `${n.name} — ${n.role}`;
        g.append(title);
      }

      g.append(svgEl('rect', { x: n.x, y: n.y, width: n.w, height: n.h, rx: 7 }));
      g.append(svgEl('rect', { x: n.x, y: n.y + 7, width: 3, height: n.h - 14, rx: 1.5, fill: COLORS[n.kind] || '#8aa0ac' }));
      const name = svgEl('text', { x: n.x + 12, y: compact ? n.y + 24 : n.y + 22, class: 'n-name' });
      name.textContent = n.name;
      g.append(name);
      if (!compact) {
        const sub = svgEl('text', { x: n.x + 12, y: n.y + 38, class: 'n-sub' });
        sub.textContent = n.sub;
        g.append(sub);
      }

      if (interactive) {
        const open = () => inspectDevice(id);
        g.addEventListener('click', open);
        g.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
        });
      }
      gNodes.append(g);
      nodeGroups.set(id, g);
    });

    topoViews.set(svg, { nodeGroups, edgeGroups, packetLayer, positions, edges });
  }

  function drawTopology() {
    drawTopologyInto($('#topology'), LAB.nodes, LAB.edges, { interactive: true });

    const flowSvg = $('#flow-topology');
    if (!flowSvg) return;
    const positions = {};
    Object.entries(COMPACT_LAYOUT).forEach(([id, [x, y]]) => {
      if (!LAB.nodes[id]) return;
      positions[id] = { ...LAB.nodes[id], x, y, w: 112, h: 38, sub: '' };
    });
    drawTopologyInto(flowSvg, positions, LAB.edges, { compact: true });
  }

  function clearTopologyState() {
    cancelPacketAnimation();
    topoViews.forEach(view => {
      view.nodeGroups.forEach(g => g.classList.remove('is-active', 'is-denied', 'is-dim'));
      view.edgeGroups.forEach(g => {
        g.classList.remove('is-dim');
        const line = g.querySelector('.edge');
        if (line) line.classList.remove('is-active', 'is-denied');
      });
    });
  }

  function highlightTopology(step, isDenied) {
    clearTopologyState();
    const activeNodes = new Set(step.nodes || []);
    const activeEdges = new Set(step.edges || []);
    topoViews.forEach(view => {
      view.nodeGroups.forEach((g, id) => {
        if (activeNodes.has(id)) g.classList.add(isDenied ? 'is-denied' : 'is-active');
        else g.classList.add('is-dim');
      });
      view.edgeGroups.forEach((g, id) => {
        if (activeEdges.has(id)) {
          g.classList.remove('is-dim');
          const line = g.querySelector('.edge');
          if (line) line.classList.add(isDenied ? 'is-denied' : 'is-active');
        } else {
          g.classList.add('is-dim');
        }
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Animación del paquete                                               */
  /* ------------------------------------------------------------------ */

  let packetRAF = null;
  let packetEls = [];
  let packetToken = 0;

  function cancelPacketAnimation() {
    packetToken++;
    if (packetRAF) cancelAnimationFrame(packetRAF);
    packetRAF = null;
    packetEls.forEach(node => node.remove());
    packetEls = [];
  }

  function nodeCenter(node) {
    return { x: node.x + node.w / 2, y: node.y + node.h / 2 };
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function packetColor(verdict) {
    if (verdict === 'deny') return '#ff6f6f';
    if (verdict === 'nat') return '#55c8ee';
    if (verdict === 'log') return '#b79cff';
    return '#3ce08c';
  }

  function routePoints(ids, view) {
    const points = [];
    const add = point => {
      if (!points.length || distance(points[points.length - 1], point) > 0.8) points.push(point);
    };
    for (let i = 0; i < ids.length - 1; i++) {
      const A = view.positions[ids[i]];
      const B = view.positions[ids[i + 1]];
      if (!A || !B) continue;
      const { pa, pb } = anchors(A, B);
      add(nodeCenter(A));
      add(pa);
      add(pb);
      add(nodeCenter(B));
    }
    return points;
  }

  function buildRoute(step, view, route) {
    if (Array.isArray(route)) return routePoints(route, view);

    const edges = (step.edges || [])
      .map(id => view.edges.find(edge => edge.id === id))
      .filter(Boolean);
    if (!edges.length) return [];

    const active = step.nodes || [];
    const sequence = [];
    let previous = null;

    edges.forEach((edge, index) => {
      const a = view.positions[edge.a];
      const b = view.positions[edge.b];
      if (!a || !b) return;
      const pa = nodeCenter(a);
      const pb = nodeCenter(b);
      let reversed = false;

      if (index === 0) {
        const ai = active.indexOf(edge.a);
        const bi = active.indexOf(edge.b);
        if (ai < 0 && bi >= 0) reversed = true;
        else if (ai >= 0 && bi >= 0) reversed = bi < ai;
      } else if (previous) {
        reversed = distance(previous, pb) < distance(previous, pa);
      }

      const from = reversed ? edge.b : edge.a;
      const to = reversed ? edge.a : edge.b;
      if (!sequence.length || sequence[sequence.length - 1] !== from) sequence.push(from);
      sequence.push(to);
      previous = nodeCenter(view.positions[to]);
    });

    return routePoints(sequence, view);
  }

  function pointAtLength(plan, length) {
    let remaining = length;
    for (const segment of plan.segments) {
      if (remaining <= segment.length) {
        const t = segment.length ? remaining / segment.length : 0;
        return {
          x: segment.from.x + (segment.to.x - segment.from.x) * t,
          y: segment.from.y + (segment.to.y - segment.from.y) * t
        };
      }
      remaining -= segment.length;
    }
    const last = plan.segments[plan.segments.length - 1];
    return last ? last.to : plan.pts[plan.pts.length - 1];
  }

  function animatePacket(step, flowId, stepIndex) {
    cancelPacketAnimation();
    if (!topoViews.size) return;

    const color = packetColor(step.verdict);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const token = packetToken;

    const route = LAB.routes && LAB.routes[flowId] ? LAB.routes[flowId][stepIndex] : null;
    const plans = [];
    topoViews.forEach(view => {
      const pts = buildRoute(step, view, route);
      let pulse = false;
      let points = pts;

      if (points.length < 2) {
        pulse = true;
        const id = (Array.isArray(route) && route[0]) || (step.nodes || [])[0];
        const node = id ? view.positions[id] : null;
        if (!node) return;
        points = [nodeCenter(node)];
      }

      const g = svgEl('g', { class: 'packet', 'aria-hidden': 'true', opacity: '0' });
      const halo = svgEl('circle', { r: '12', fill: color, class: 'packet-halo' });
      const dot = svgEl('circle', { r: '5.5', fill: color, class: 'packet-dot' });
      g.append(halo, dot);
      view.packetLayer.append(g);
      packetEls.push(g);

      const plan = { g, halo, dot, pts: points, pulse };
      if (!pulse) {
        plan.segments = [];
        plan.total = 0;
        for (let i = 0; i < points.length - 1; i++) {
          const from = points[i];
          const to = points[i + 1];
          const length = distance(from, to);
          plan.segments.push({ from, to, length });
          plan.total += length;
        }
        plan.duration = Math.min(2200, Math.max(700, plan.total * 1.7));
      }
      plans.push(plan);
    });

    if (!plans.length) return;

    if (reduceMotion) {
      plans.forEach(plan => {
        const end = plan.pts[plan.pts.length - 1];
        plan.g.setAttribute('transform', `translate(${end.x.toFixed(1)} ${end.y.toFixed(1)})`);
        plan.g.setAttribute('opacity', '0.9');
      });
      setTimeout(() => { if (token === packetToken) cancelPacketAnimation(); }, 1400);
      return;
    }

    const started = performance.now();
    const longest = Math.max(...plans.map(plan => plan.duration || 850));

    const frame = now => {
      const elapsed = now - started;
      let running = false;

      plans.forEach(plan => {
        if (plan.pulse) {
          const t = Math.min(1, elapsed / 850);
          plan.g.setAttribute('transform', `translate(${plan.pts[0].x.toFixed(1)} ${plan.pts[0].y.toFixed(1)})`);
          plan.g.setAttribute('opacity', (1 - t * 0.55).toFixed(3));
          plan.halo.setAttribute('r', (10 + 26 * t).toFixed(1));
          plan.halo.setAttribute('opacity', (0.42 * (1 - t)).toFixed(3));
          plan.dot.setAttribute('r', (6 - 1.5 * t).toFixed(2));
          if (t < 1) running = true;
          return;
        }

        const t = Math.min(1, elapsed / plan.duration);
        const eased = t * t * (3 - 2 * t);
        const point = pointAtLength(plan, plan.total * eased);
        plan.g.setAttribute('transform', `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`);
        const fade = Math.min(1, t * 9, (1 - t) * 9);
        plan.g.setAttribute('opacity', Math.max(0, fade).toFixed(3));
        plan.halo.setAttribute('r', (11 + Math.sin(t * Math.PI * 6) * 2).toFixed(1));
        if (t < 1) running = true;
      });

      if (running && elapsed < longest + 400) {
        packetRAF = requestAnimationFrame(frame);
      } else {
        packetRAF = null;
        setTimeout(() => {
          if (token !== packetToken) return;
          plans.forEach(plan => plan.g.remove());
          packetEls = [];
        }, 300);
      }
    };

    packetRAF = requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ */
  /* Inspector de dispositivo                                            */
  /* ------------------------------------------------------------------ */

  function inspectDevice(id) {
    const n = LAB.nodes[id];
    if (!n) return;
    clearTopologyState();
    const mainView = topoViews.get($('#topology'));
    if (mainView) {
      mainView.nodeGroups.forEach((g, key) => {
        if (key === id) g.classList.add('is-active');
        else g.classList.add('is-dim');
      });
    }

    $('#inspector-empty').hidden = true;
    const body = $('#inspector-body');
    body.hidden = false;
    body.textContent = '';

    const head = el('div', { class: 'inspector-head' });
    head.append(el('p', { class: 'kicker' }, 'Dispositivo'));
    const close = el('button', { class: 'ghost', type: 'button', 'aria-label': 'Cerrar detalle' }, 'Cerrar');
    close.addEventListener('click', resetInspector);
    head.append(close);
    body.append(head);
    body.append(el('h3', {}, n.name));
    body.append(el('p', { class: 'inspector-role' }, n.role));
    body.append(el('p', { class: 'inspector-detail' }, n.detail));

    if (n.rows && n.rows.length) {
      const dl = el('dl', { class: 'kv-list' });
      n.rows.forEach(([k, v]) => {
        const row = el('div');
        row.append(el('dt', {}, k), el('dd', {}, v));
        dl.append(row);
      });
      body.append(dl);
    }

    if (n.config) {
      const btn = el('button', { class: 'btn', type: 'button' }, `Ver ${n.config}`);
      btn.addEventListener('click', () => {
        showConfig(n.config);
        $('#configuracion').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      body.append(btn);
    }
  }

  function resetInspector() {
    clearTopologyState();
    $('#inspector-body').hidden = true;
    $('#inspector-empty').hidden = false;
    renderFlow();
  }

  /* ------------------------------------------------------------------ */
  /* Tabla de VLAN y publicación                                         */
  /* ------------------------------------------------------------------ */

  function renderVlans() {
    const tbody = $('#vlan-rows');
    LAB.vlans.forEach(v => {
      const tr = el('tr', { 'data-vlan': String(v.id) });
      const vlan = el('td');
      vlan.append(el('span', { class: 'vlan-tag' }, String(v.id)));
      tr.append(vlan, el('td', {}, v.name));
      const net = el('td');
      net.append(el('b', {}, v.net));
      tr.append(net, el('td', {}, v.gw), el('td', {}, v.sw), el('td', {}, v.hosts.join(' · ')));
      tbody.append(tr);
    });

    const pub = $('#pub-list');
    LAB.publications.forEach(p => {
      const li = el('li');
      li.append(el('span', {}, p.pub), el('span', { class: 'arrow' }, '→'), el('span', { class: 'priv' }, p.priv));
      pub.append(li);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Flujos                                                              */
  /* ------------------------------------------------------------------ */

  const flowState = { fi: 0, si: 0 };

  function renderFlowList() {
    const list = $('#flow-list');
    LAB.flows.forEach((f, i) => {
      const b = el('button', { type: 'button', role: 'tab', 'aria-selected': String(i === flowState.fi) });
      b.append(el('span', { class: 'idx' }, String(i + 1).padStart(2, '0')), el('span', {}, f.title));
      b.addEventListener('click', () => { flowState.fi = i; flowState.si = 0; renderFlow(); });
      list.append(b);
    });
  }

  function currentFlow() { return LAB.flows[flowState.fi]; }
  function currentStep() { return currentFlow().steps[flowState.si]; }

  function renderFlow() {
    const f = currentFlow();
    const step = currentStep();
    const total = f.steps.length;

    $$('#flow-list button').forEach((b, i) => {
      b.classList.toggle('is-active', i === flowState.fi);
      b.setAttribute('aria-selected', String(i === flowState.fi));
    });

    $('#flow-counter').textContent = `Flujo ${flowState.fi + 1} / ${LAB.flows.length}`;
    $('#flow-title').textContent = f.title;
    $('#flow-goal').textContent = f.goal;
    $('#flow-step-label').textContent = `${flowState.si + 1} / ${total}`;
    $('#flow-prev').disabled = flowState.si === 0;
    $('#flow-next').disabled = flowState.si === total - 1;

    // ruta acumulada
    const path = $('#flow-path');
    path.textContent = '';
    const seen = [];
    for (let i = 0; i <= flowState.si; i++) {
      (f.steps[i].nodes || []).forEach(id => {
        const name = LAB.nodes[id] ? LAB.nodes[id].name : id;
        if (seen[seen.length - 1] !== name) seen.push(name);
      });
    }
    seen.forEach((name, i) => {
      const li = el('li', {}, name);
      if (i === seen.length - 1) li.className = 'is-current';
      else li.className = 'is-done';
      path.append(li);
    });

    const box = $('#flow-step');
    box.className = `flow-step ${step.verdict}`;
    box.textContent = '';

    const top = el('div', { class: 'flow-step-top' });
    top.append(el('h4', {}, step.title), el('span', { class: `verdict ${step.verdict}` }, VERDICT_LABEL[step.verdict] || step.verdict));
    box.append(top);

    const p = el('p', {}, step.text);
    box.append(p);

    const dev = el('p', { class: 'device-line' });
    dev.append(document.createTextNode('Decide: '), el('b', {}, step.device));
    box.append(dev);

    if (step.rule) box.append(el('p', { class: 'rule' }, step.rule));

    // paquetes acumulados hasta el paso actual
    const rows = $('#packet-rows');
    rows.textContent = '';
    for (let i = 0; i <= flowState.si; i++) {
      const [src, dst, proto, info] = f.steps[i].packet;
      const tr = el('tr');
      tr.append(el('td', {}, String(i + 1)), el('td', {}, src), el('td', {}, dst));
      const protoCell = el('td');
      protoCell.append(el('span', { class: 'proto' }, proto));
      tr.append(protoCell, el('td', {}, info));
      rows.append(tr);
    }

    const denied = step.verdict === 'deny';
    highlightTopology(step, denied);
    animatePacket(step, f.id, flowState.si);
  }

  function stepFlow(delta) {
    const f = currentFlow();
    const next = Math.min(Math.max(flowState.si + delta, 0), f.steps.length - 1);
    if (next !== flowState.si) { flowState.si = next; renderFlow(); }
  }

  /* ------------------------------------------------------------------ */
  /* Escenarios                                                          */
  /* ------------------------------------------------------------------ */

  function renderScenarios() {
    const grid = $('#scenario-grid');
    LAB.scenarios.forEach(s => {
      const card = el('article', { class: 'scenario-card', 'data-fidelity': s.fidelity, 'data-n': String(s.n) });
      const top = el('div', { class: 'scenario-top' });
      top.append(el('span', { class: 'scenario-n' }, `Escenario ${s.n}`), el('span', { class: `fidelity ${s.fidelity}` }, s.fidelity));
      const h = el('h3', {}, s.title);
      const demo = el('p');
      demo.append(el('b', {}, 'Qué se demuestra'), document.createTextNode(s.demo));
      const limit = el('p', { class: 'limit' });
      limit.append(el('b', {}, 'Límite'), document.createTextNode(s.limit));
      card.append(top, h, demo, limit);
      grid.append(card);
    });

    $$('#scenario-filters .chip').forEach(btn => {
      btn.addEventListener('click', () => {
        $$('#scenario-filters .chip').forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const f = btn.dataset.f;
        $$('.scenario-card').forEach(card => {
          card.hidden = f !== 'all' && card.dataset.fidelity !== f;
        });
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Configuraciones                                                     */
  /* ------------------------------------------------------------------ */

  const configCache = new Map();
  let currentConfig = 'R-CORE.cfg';

  function renderConfigList() {
    const list = $('#config-list');
    LAB.configs.forEach(c => {
      const b = el('button', { type: 'button', role: 'tab' });
      b.append(document.createTextNode(c.label), el('small', {}, c.note));
      b.dataset.file = c.file;
      b.addEventListener('click', () => showConfig(c.file));
      list.append(b);
    });
  }

  function paintConfig(text) {
    return text.split('\n').map(line => {
      if (/^\s*!/.test(line)) return `<span class="c-comment">${esc(line)}</span>`;
      let out = '';
      let rest = line;
      const m = rest.match(/^(\s*)([A-Za-z][\w-]*)/);
      if (m) {
        out += esc(m[1]) + `<span class="c-cmd">${esc(m[2])}</span>`;
        rest = rest.slice(m[0].length);
      }
      let html = esc(rest);
      html = html.replace(/\b(\d{1,3}(?:\.\d{1,3}){3}(?:\/\d{1,2})?)\b/g, '<span class="c-ip">$1</span>');
      html = html.replace(/\b(permit|deny)\b/g, '<span class="c-$1">$1</span>');
      return out + html;
    }).join('\n');
  }

  async function showConfig(file, opts = {}) {
    currentConfig = file;
    const meta = LAB.configs.find(c => c.file === file) || { label: file, note: '' };
    $('#config-title').textContent = meta.label;
    $('#config-note').textContent = meta.note;
    const link = $('#config-download');
    link.href = CONFIG_BASE + file;
    link.setAttribute('download', file);

    $$('#config-list button').forEach(b => b.classList.toggle('is-active', b.dataset.file === file));

    const codeEl = $('#config-code').querySelector('code');
    const status = $('#config-status');

    if (configCache.has(file)) {
      renderConfigText(configCache.get(file));
      return;
    }

    codeEl.textContent = 'Cargando…';
    status.textContent = CONFIG_BASE + file;

    try {
      const res = await fetch(CONFIG_BASE + file, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      configCache.set(file, text);
      renderConfigText(text);
    } catch (err) {
      codeEl.textContent = 'No se pudo leer el archivo.';
      status.textContent = 'Abre la web con un servidor local (ver web/README.md): ' +
        'python3 -m http.server 8080 --directory SENTINEL-LAB';
      console.warn('config fetch failed', err);
    }

    function renderConfigText(text) {
      codeEl.innerHTML = paintConfig(text);
      const lines = text.split('\n').length;
      status.textContent = `${CONFIG_BASE}${file} · ${lines} líneas · ${(new Blob([text]).size / 1024).toFixed(1)} KB`;
    }
  }

  async function copyConfig() {
    const text = configCache.get(currentConfig);
    const status = $('#config-status');
    if (!text) { status.textContent = 'Nada que copiar todavía.'; return; }
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = `Copiado: ${currentConfig} (${text.split('\n').length} líneas)`;
    } catch {
      status.textContent = 'El navegador bloqueó el portapapeles; usa Descargar.';
    }
  }

  /* ------------------------------------------------------------------ */
  /* Verificación (parsea VERIFICACION_PT.md)                            */
  /* ------------------------------------------------------------------ */

  const CHECK_KEY = 'sentinel.pt.checks.v1';
  let checks = {};
  try { checks = JSON.parse(localStorage.getItem(CHECK_KEY) || '{}') || {}; } catch { checks = {}; }

  function parseVerification(md) {
    const lines = md.split('\n');
    const blocks = [];
    let block = null;
    let table = null;

    const flushTable = () => {
      if (!table) return;
      if (table.rows.length && block) block.rows.push(...table.rows);
      table = null;
    };
    const flushBlock = () => {
      flushTable();
      if (block && block.rows.length) blocks.push(block);
      block = null;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const heading = line.match(/^##\s+(.+)$/);
      if (heading) {
        flushBlock();
        block = { title: heading[1].trim(), rows: [] };
        continue;
      }
      if (!line.startsWith('|')) { flushTable(); continue; }

      const cells = line.split('|').slice(1, -1).map(c => c.trim());
      const next = lines[i + 1] || '';
      const isHeader = cells.length > 2 && /^\|[\s:|-]+\|$/.test(next.trim());
      if (isHeader) {
        flushTable();
        table = { header: cells, rows: [] };
        i++;
        continue;
      }
      if (!table) continue;
      if (cells.every(c => /^:?-{2,}:?$/.test(c) || c === '')) continue;
      if (!/^PT-\d+$/.test(cells[0])) continue;
      table.rows.push(cells);
    }
    flushBlock();
    return blocks;
  }

  function renderVerification(blocks) {
    const container = $('#verification-blocks');
    container.textContent = '';
    const seen = new Set();
    let total = 0;

    blocks.forEach(block => {
      const details = el('details', { class: 'verif-block' });
      const summary = el('summary');
      summary.append(el('span', {}, block.title));
      const count = el('span', { class: 'count' }, '');
      summary.append(count);
      details.append(summary);

      const body = el('div', { class: 'verif-body' });
      let localTotal = 0;

      block.rows.forEach(cells => {
        const id = cells[0];
        if (seen.has(id)) return;
        seen.add(id);
        localTotal++;
        total++;

        const item = el('div', { class: 'verif-item' });
        const input = el('input', { type: 'checkbox', id: `chk-${id}`, 'aria-label': `Marcar ${id} como verificada` });
        input.checked = !!checks[id];
        input.addEventListener('change', () => {
          checks[id] = input.checked;
          try { localStorage.setItem(CHECK_KEY, JSON.stringify(checks)); } catch { /* modo privado */ }
          updateCheckProgress();
        });

        const idCell = el('div', { class: 'verif-id' }, id);
        const main = el('div', { class: 'verif-main' });
        const headerCells = block.header || [];
        main.append(el('h4', {}, cells[1] || ''));
        const fields = el('div', { class: 'verif-fields' });
        for (let c = 2; c < cells.length; c++) {
          const value = cells[c];
          if (!value || value === 'captura') continue;
          const row = el('span');
          row.append(el('em', {}, headerCells[c] || '—'));
          const v = el('div');
          v.innerHTML = paintInline(value);
          row.append(v);
          fields.append(row);
        }
        main.append(fields);
        item.append(input, idCell, main);
        body.append(item);
      });

      if (!localTotal) return;
      count.textContent = `${localTotal} pruebas`;
      details.append(body);
      if (!container.children.length) details.open = true;
      container.append(details);
    });

    const totalEl = $('#check-count');
    totalEl.dataset.total = String(total);
    updateCheckProgress();
    buildSearchIndex();
  }

  function paintInline(text) {
    let html = esc(text);
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    return html;
  }

  function updateCheckProgress() {
    const total = Number($('#check-count').dataset.total || 51);
    let done = 0;
    $$('.verif-item input').forEach(i => { if (i.checked) done++; });
    $('#check-count').textContent = `${done} / ${total} verificadas`;
    $('#check-bar').style.width = total ? `${(done / total) * 100}%` : '0%';
    const note = $('#check-note');
    if (done === total && total > 0) note.textContent = 'Listo para el capítulo de resultados';
    else note.textContent = `${total - done} pendientes de evidencia`;
  }

  async function loadVerification() {
    const container = $('#verification-blocks');
    const url = '../network/packet-tracer/VERIFICACION_PT.md';
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blocks = parseVerification(await res.text());
      if (!blocks.length) throw new Error('sin tablas PT-xx');
      renderVerification(blocks);
    } catch (err) {
      container.textContent = '';
      const box = el('div', { class: 'error-box' });
      box.innerHTML = 'No se pudo leer <code>VERIFICACION_PT.md</code>. Sirve la carpeta del proyecto por HTTP: ' +
        '<br><code>python3 -m http.server 8080</code> y abre <code>http://localhost:8080/web/</code>.';
      container.append(box);
      console.warn('verification fetch failed', err);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Búsqueda global (Ctrl K)                                            */
  /* ------------------------------------------------------------------ */

  const PAGES = [
    { id: 'inicio', label: 'Inicio', sub: 'Resumen del laboratorio' },
    { id: 'topologia', label: 'Topología', sub: 'Diagrama, dispositivos y plan de direccionamiento' },
    { id: 'flujos', label: 'Flujos', sub: 'Siete recorridos de paquetes paso a paso' },
    { id: 'escenarios', label: 'Escenarios', sub: 'Fidelidad de las pruebas de seguridad' },
    { id: 'configuracion', label: 'Configuración', sub: 'Once archivos de configuración y la tabla de servidores' },
    { id: 'verificacion', label: 'Verificación', sub: 'Las 51 pruebas y su progreso' }
  ];

  const GROUP_ORDER = ['Ir a', 'Dispositivos', 'VLAN', 'Flujos', 'Pasos', 'Escenarios', 'Configuraciones', 'Verificación'];
  const palette = $('#palette');
  const paletteInput = $('#palette-input');
  const paletteResults = $('#palette-results');
  let searchIndex = [];
  let paletteItems = [];
  let paletteActive = -1;

  function normalize(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function goTo(id) {
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function flash(node) {
    if (!node) return;
    node.classList.remove('is-flash');
    void node.offsetWidth;
    node.classList.add('is-flash');
    setTimeout(() => node.classList.remove('is-flash'), 1600);
  }

  function buildSearchIndex() {
    const items = [];
    const add = (group, type, label, sub, run) => {
      const labelNorm = normalize(label);
      const key = normalize(`${label} ${sub}`);
      items.push({
        group, type, label, sub, run, labelNorm, key,
        compact: labelNorm.replace(/[^a-z0-9]/g, ''),
        keyCompact: key.replace(/[^a-z0-9]/g, '')
      });
    };

    PAGES.forEach(p => add('Ir a', 'sección', p.label, p.sub, () => goTo(p.id)));

    Object.entries(LAB.nodes).forEach(([id, n]) => add('Dispositivos', 'equipo', n.name, n.role, () => {
      inspectDevice(id);
      goTo('topologia');
    }));

    LAB.vlans.forEach(v => add('VLAN', 'VLAN', `VLAN ${v.id} · ${v.name}`, `${v.net} · ${v.sw}`, () => {
      const row = document.querySelector(`[data-vlan="${v.id}"]`);
      if (row) { row.scrollIntoView({ behavior: 'smooth', block: 'center' }); flash(row); }
    }));

    LAB.flows.forEach((f, i) => {
      add('Flujos', 'flujo', f.title, f.goal, () => {
        flowState.fi = i;
        flowState.si = 0;
        renderFlow();
        goTo('flujos');
      });
      f.steps.forEach((step, j) => add('Pasos', 'paso', step.title, `${f.title} · paso ${j + 1}`, () => {
        flowState.fi = i;
        flowState.si = j;
        renderFlow();
        goTo('flujos');
      }));
    });

    LAB.scenarios.forEach(s => add('Escenarios', 'escenario', s.title, `Escenario ${s.n} · ${s.fidelity} · ${s.demo}`, () => {
      $$('#scenario-filters .chip').forEach(b => b.classList.toggle('is-active', b.dataset.f === 'all'));
      $$('.scenario-card').forEach(c => { c.hidden = false; });
      const card = document.querySelector(`[data-n="${s.n}"]`);
      if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); flash(card); }
    }));

    LAB.configs.forEach(c => add('Configuraciones', 'archivo', c.label, `${c.note} · ${c.file}`, () => {
      showConfig(c.file);
      goTo('configuracion');
    }));

    $$('.verif-item').forEach(item => {
      const id = $('.verif-id', item)?.textContent.trim();
      const title = $('.verif-main h4', item)?.textContent.trim();
      const details = item.closest('details');
      const block = details ? $('summary span', details)?.textContent.trim() : '';
      if (!id || !title) return;
      add('Verificación', 'prueba', title, `${id}${block ? ` · ${block}` : ''}`, () => {
        if (details) details.open = true;
        item.scrollIntoView({ behavior: 'smooth', block: 'center' });
        flash(item);
      });
    });

    searchIndex = items;
  }

  function scoreItem(item, q) {
    if (item.labelNorm === q) return 0;
    if (item.labelNorm.startsWith(q)) return 1;
    if (item.labelNorm.split(/[\s·.,:/-]+/).some(w => w.startsWith(q))) return 2;
    if (item.key.includes(q)) return 3;
    const qCompact = q.replace(/[^a-z0-9]/g, '');
    if (qCompact.length >= 3 && (item.compact.includes(qCompact) || item.keyCompact.includes(qCompact))) return 4;
    return -1;
  }

  function renderPalette(raw) {
    const q = normalize(raw.trim());
    paletteResults.textContent = '';
    paletteItems = [];
    paletteActive = -1;

    let results;
    if (!q) {
      results = searchIndex.filter(i => i.group === 'Ir a');
    } else {
      results = searchIndex
        .map(item => ({ item, score: scoreItem(item, q) }))
        .filter(x => x.score >= 0)
        .sort((a, b) => a.score - b.score)
        .slice(0, 40)
        .map(x => x.item);
    }

    const grouped = new Map();
    results.forEach(item => {
      if (!grouped.has(item.group)) grouped.set(item.group, []);
      grouped.get(item.group).push(item);
    });

    [...grouped.keys()]
      .sort((a, b) => GROUP_ORDER.indexOf(a) - GROUP_ORDER.indexOf(b))
      .forEach(group => {
        paletteResults.append(el('div', { class: 'palette-group' }, group));
        grouped.get(group).forEach(item => {
          const index = paletteItems.length;
          paletteItems.push(item);
          const btn = el('button', {
            class: 'palette-item', type: 'button', role: 'option',
            'aria-selected': 'false', 'data-index': String(index)
          });
          btn.append(
            el('span', { class: 'pi-label' }, item.label),
            el('span', { class: 'pi-sub' }, item.sub),
            el('span', { class: 'pi-type' }, item.type)
          );
          btn.addEventListener('mouseenter', () => setPaletteActive(index));
          paletteResults.append(btn);
        });
      });

    if (!paletteItems.length) {
      const empty = el('div', { class: 'palette-empty' });
      empty.innerHTML = `Sin resultados para <b>${esc(raw.trim())}</b>. Prueba con <b>R-CORE</b>, <b>VLAN 40</b>, <b>GRE</b> o <b>PT-34</b>.`;
      paletteResults.append(empty);
    } else if (!q) {
      const hint = el('div', { class: 'palette-empty' });
      const stepCount = LAB.flows.reduce((acc, f) => acc + f.steps.length, 0);
      hint.textContent = `${Object.keys(LAB.nodes).length} dispositivos · ${LAB.vlans.length} VLAN · ${LAB.flows.length} flujos (${stepCount} pasos) · ${LAB.scenarios.length} escenarios · ${$$('.verif-item').length || 51} pruebas. Escribe para filtrar.`;
      paletteResults.append(hint);
    }

    if (paletteItems.length) setPaletteActive(0);
  }

  function setPaletteActive(index) {
    if (!paletteItems.length) return;
    paletteActive = (index + paletteItems.length) % paletteItems.length;
    $$('.palette-item', paletteResults).forEach((btn, i) => {
      const on = i === paletteActive;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
    const active = $('.palette-item.is-active', paletteResults);
    if (active) active.scrollIntoView({ block: 'nearest' });
  }

  function runPaletteItem(index) {
    const item = paletteItems[index];
    if (!item) return;
    closePalette();
    setTimeout(() => item.run(), 40);
  }

  function openPalette() {
    if (!palette) return;
    if (palette.open) { paletteInput.focus(); paletteInput.select(); return; }
    if (typeof palette.showModal === 'function') palette.showModal();
    else palette.setAttribute('open', '');
    paletteInput.value = '';
    renderPalette('');
    requestAnimationFrame(() => paletteInput.focus());
  }

  function closePalette() {
    if (!palette) return;
    if (typeof palette.close === 'function' && palette.open) palette.close();
    else palette.removeAttribute('open');
  }

  function togglePalette() {
    if (palette && palette.open) closePalette();
    else openPalette();
  }

  /* ------------------------------------------------------------------ */
  /* Eventos y arranque                                                  */
  /* ------------------------------------------------------------------ */

  function bindEvents() {
    $('#search-trigger').addEventListener('click', openPalette);
    paletteInput.addEventListener('input', () => renderPalette(paletteInput.value));
    paletteInput.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setPaletteActive(paletteActive + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setPaletteActive(paletteActive - 1); }
      else if (e.key === 'Home') { e.preventDefault(); setPaletteActive(0); }
      else if (e.key === 'End') { e.preventDefault(); setPaletteActive(paletteItems.length - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); runPaletteItem(paletteActive); }
      else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
    });
    paletteResults.addEventListener('click', e => {
      const btn = e.target.closest('.palette-item');
      if (btn) runPaletteItem(Number(btn.dataset.index));
    });
    if (palette) {
      palette.addEventListener('click', e => { if (e.target === palette) closePalette(); });
      palette.addEventListener('close', () => { paletteInput.value = ''; });
    }

    $('#topo-reset').addEventListener('click', resetInspector);
    $('#flow-prev').addEventListener('click', () => stepFlow(-1));
    $('#flow-next').addEventListener('click', () => stepFlow(1));
    $('#config-copy').addEventListener('click', copyConfig);
    $('#check-reset').addEventListener('click', () => {
      checks = {};
      try { localStorage.removeItem(CHECK_KEY); } catch { /* ignorar */ }
      $$('.verif-item input').forEach(i => { i.checked = false; });
      updateCheckProgress();
    });

    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePalette();
        return;
      }
      if (palette && palette.open) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag) || e.target.isContentEditable) return;
      if (e.target.closest('pre')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); stepFlow(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepFlow(-1); }
      else if (e.key === 'r' || e.key === 'R') {
        if (document.activeElement.closest('#flujos') || document.activeElement === document.body) {
          flowState.si = 0; renderFlow();
        }
      }
    });
  }

  function init() {
    renderMetrics();
    drawTopology();
    renderVlans();
    renderFlowList();
    renderFlow();
    renderScenarios();
    renderConfigList();
    showConfig('R-CORE.cfg');
    buildSearchIndex();
    bindEvents();
    loadVerification();

    const flowSection = $('#flujos');
    if (flowSection && 'IntersectionObserver' in window) {
      let played = false;
      const observer = new IntersectionObserver(entries => {
        if (played || !entries.some(entry => entry.isIntersecting)) return;
        played = true;
        animatePacket(currentStep(), currentFlow().id, flowState.si);
        observer.disconnect();
      }, { threshold: 0.25 });
      observer.observe(flowSection);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
