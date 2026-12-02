#!/usr/bin/env bash
# =============================================================
# render_diagramas.sh
# Genera los SVG/PNG de SENTINEL LAB a partir de fuentes DOT.
#
# Uso:  ./render_diagramas.sh
# Requiere: graphviz (dot)
#
# Nota: las fuentes canónicas editables son los .mmd (Mermaid).
#       Los .dot son equivalentes funcionales usados para exportar
#       SVG/PNG sin depender de Node ni de un navegador.
# =============================================================

set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../docs/diagramas" && pwd)"
cd "$DIR"

command -v dot >/dev/null || { echo "ERROR: graphviz no esta instalado"; exit 1; }

# ---------- fisico ----------
cat > fisico.dot <<'EOF'
digraph fisico {
  rankdir=TB; node [shape=box, style="rounded,filled", fillcolor="#eef3fb", fontname="Helvetica", fontsize=10];
  edge [fontname="Helvetica", fontsize=8];
  ISP [label="Router ISP / NAT domestico"];
  PF  [label="pfSense CE\nfirewall + Suricata", fillcolor="#fde8e8"];
  SW  [label="Switch administrable\nVLAN 10-90 (trunk 802.1Q)"];
  HV  [label="Hipervisor\nKVM/libvirt o Proxmox VE", fillcolor="#e8f5e9"];
  ISP -> PF [label="WAN (DHCP)"];
  PF -> SW [label="trunk 802.1Q"];
  SW -> HV [label="trunk"];
  B10 [label="vmbr10 MGMT"]; B20 [label="vmbr20 CORPORATE"]; B30 [label="vmbr30 DMZ"];
  B40 [label="vmbr40 ATTACK-LAB"]; B50 [label="vmbr50 TARGET-LAB"]; B60 [label="vmbr60 SOC"];
  B70 [label="vmbr70 IOT"]; B80 [label="vmbr80 GUEST"]; B90 [label="vmbr90 BACKUP"];
  HV -> {B10 B20 B30 B40 B50 B60 B70 B80 B90};
  CLOUD [label="VM cloud OCI\ndemo + VPN", fillcolor="#fff8e1"];
  HV -> CLOUD [style=dashed, label="WireGuard"];
}
EOF

# ---------- logico ----------
cat > logico.dot <<'EOF'
digraph logico {
  rankdir=LR; node [shape=box, style="rounded,filled", fillcolor="#eef3fb", fontname="Helvetica", fontsize=9];
  edge [fontname="Helvetica", fontsize=8];
  subgraph cluster_local {
    label="Entorno local - VLAN y hosts"; style=dashed; color="#9e9e9e";
    PF [label="pfSense\n10.20.X.1", fillcolor="#fde8e8"];
    HV [label="hipervisor .5\nswitch .6\nmgmt-pc .10"];
    CC [label="corp-files .10\ncorp-client01 .20"];
    PX [label="dmz-proxy .10\ndmz-app .11"];
    KA [label="kali-attack .20", fillcolor="#ffe0b2"];
    TJ [label="target-juice .20\ntarget-ms2 .30\ntarget-ubuntu .40", fillcolor="#ffcdd2"];
    WZ [label="soc-wazuh .10", fillcolor="#c8e6c9"];
    SH [label="soc-shuffle .20", fillcolor="#c8e6c9"];
    IC [label="iot-cam01 .20"];
    GD [label="guest-dev01"];
    BN [label="backup-nas .10"];
  }
  PF -> {HV CC PX KA TJ WZ IC GD BN} [style=dotted, arrowhead=none];
  KA -> TJ [label="solo escenario"];
  TJ -> WZ [label="1514/1515"];
  WZ -> SH [label="nivel >= 10"];
  CC -> PX [label="80/443"];
  IC -> GD [style=invis];
  INET [label="Internet", shape=ellipse, fillcolor="#ffffff"];
  GD -> INET [label="80/443/53"];
  IC -> INET [label="80/443/53"];
  TJ -> INET [label="BLOQUEADO", color=red, fontcolor=red, style=dashed];
}
EOF

# ---------- vlan ----------
cat > vlan.dot <<'EOF'
digraph vlan {
  rankdir=LR; node [shape=box, style="rounded,filled", fillcolor="#e3f2fd", fontname="Helvetica", fontsize=9];
  R [label="10.20.0.0/16", fillcolor="#ffe082"];
  V10 [label="VLAN 10 MGMT\n10.20.10.0/24"]; V20 [label="VLAN 20 CORPORATE\n10.20.20.0/24"];
  V30 [label="VLAN 30 DMZ\n10.20.30.0/24"]; V40 [label="VLAN 40 ATTACK-LAB\n10.20.40.0/24"];
  V50 [label="VLAN 50 TARGET-LAB\n10.20.50.0/24"]; V60 [label="VLAN 60 SOC\n10.20.60.0/24"];
  V70 [label="VLAN 70 IOT\n10.20.70.0/24"]; V80 [label="VLAN 80 GUEST\n10.20.80.0/24"];
  V90 [label="VLAN 90 BACKUP\n10.20.90.0/24"];
  R -> {V10 V20 V30 V40 V50 V60 V70 V80 V90};
  node [shape=note, fillcolor="#f5f5f5", fontsize=8];
  V10 -> n10 [label=".1 gateway"]; V20 -> n20 [label="DHCP .100-.199"];
  V30 -> n30 [label=".1 gateway"]; V40 -> n40 [label="DHCP .100-.150"];
  V50 -> n50 [label="estatico"]; V60 -> n60 [label=".1 gateway"];
  V70 -> n70 [label="DHCP .100-.150"]; V80 -> n80 [label="DHCP .100-.199"];
  V90 -> n90 [label=".1 gateway"];
}
EOF

# ---------- hibrido ----------
cat > hibrido.dot <<'EOF'
digraph hibrido {
  rankdir=LR; node [shape=box, style="rounded,filled", fillcolor="#eef3fb", fontname="Helvetica", fontsize=9];
  subgraph cluster_local { label="Sitio local"; style=dashed; color="#9e9e9e";
    M [label="MGMT\n10.20.10.0/24"]; C [label="CORPORATE\n10.20.20.0/24"]; S [label="SOC\n10.20.60.0/24"];
    PF [label="pfSense\nWireGuard 10.99.0.1", fillcolor="#fde8e8"];
    M -> PF; C -> PF; S -> PF;
  }
  subgraph cluster_oci { label="OCI Always Free"; style=dashed; color="#9e9e9e";
    WG [label="WireGuard\n10.99.0.2", fillcolor="#fff8e1"];
    NG [label="Nginx/Caddy\nTLS 443"]; APP [label="App demo"]; FW [label="ufw + fail2ban"];
    WG -> NG -> APP; WG -> FW;
  }
  PF -> WG [label="UDP 51820\ntunel 10.99.0.0/24", penwidth=2];
  NET [label="Internet", shape=ellipse, fillcolor="#ffffff"];
  NET -> NG [label="443/tcp"];
  M -> WG [label="22 restringido", style=dashed];
  WG -> C [label="PROHIBIDO", color=red, fontcolor=red, style=dashed];
  WG -> S [label="PROHIBIDO", color=red, fontcolor=red, style=dashed];
}
EOF

# ---------- soc ----------
cat > soc.dot <<'EOF'
digraph soc {
  rankdir=LR; node [shape=box, style="rounded,filled", fontname="Helvetica", fontsize=9];
  K [label="Kali\nATTACK-LAB", fillcolor="#ffe0b2"];
  P [label="pfSense + Suricata", fillcolor="#fde8e8"];
  T [label="Objetivo\nTARGET-LAB", fillcolor="#ffcdd2"];
  W [label="Wazuh\nmanager + indexer", fillcolor="#c8e6c9"];
  S [label="Shuffle SOAR", fillcolor="#c8e6c9"];
  A [label="Analista / ticket", shape=note, fillcolor="#fff8e1"];
  K -> P [label="1 ataque"];
  P -> P [label="2 inspeccion"];
  P -> W [label="3 EVE JSON (514)"];
  T -> W [label="4 logs agente (1514)"];
  W -> W [label="5 correlacion"];
  W -> S [label="6 webhook (3001)"];
  S -> S [label="7 allowlist / breaker"];
  S -> P [label="8 bloqueo TTL", style=dashed];
  S -> A [label="9 ticket"];
  A -> W [label="10 investigacion", style=dashed];
}
EOF

# ---------- respuesta a incidentes ----------
cat > respuesta_incidentes.dot <<'EOF'
digraph ir {
  rankdir=TB; node [shape=box, style="rounded,filled", fillcolor="#eef3fb", fontname="Helvetica", fontsize=9];
  D [label="Deteccion"]; T [label="Triaje", shape=diamond, fillcolor="#fff8e1"];
  FP [label="Falso positivo\ncerrar + ajustar regla"]; SEV [label="Ajustar severidad\npor contexto"];
  SCOPE [label="Determinar alcance"]; CONT [label="Compromiso?", shape=diamond, fillcolor="#fff8e1"];
  MON [label="Monitorear y cerrar"]; CONTAIN [label="Contener\nbloquear / aislar"];
  EV [label="Preservar evidencia"]; ERAD [label="Erradicar\nparche / reinstalar"];
  REC [label="Recuperar servicio"]; LESS [label="Lecciones\nnuevas reglas"]; CLOSE [label="Cierre documentado", fillcolor="#c8e6c9"];
  D -> T; T -> FP; T -> SEV; SEV -> SCOPE; SCOPE -> CONT;
  CONT -> MON; CONT -> CONTAIN; CONTAIN -> EV -> ERAD -> REC -> LESS -> CLOSE;
  FP -> CLOSE; MON -> CLOSE;
}
EOF

# ---------- render ----------
for f in fisico logico vlan hibrido soc respuesta_incidentes; do
  dot -Tsvg "$f.dot" -o "$f.svg"
  dot -Tpng -Gdpi=150 "$f.dot" -o "$f.png"
  echo "OK  $f.svg  $f.png"
done

echo "Diagramas generados en $DIR"
