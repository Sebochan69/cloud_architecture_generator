import type { ArchitectureGraph } from "@/types/architecture";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJsonForScript(graph: ArchitectureGraph) {
  return JSON.stringify(graph)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function exportToHtmlWalkthrough(graph: ArchitectureGraph): string {
  const title = escapeHtml(`${graph.project.name} Walkthrough`);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <style>
    :root { color: #172033; background: #f7fafc; font-family: Arial, Helvetica, sans-serif; }
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; }
    .shell { display: grid; grid-template-columns: minmax(0, 1fr) 380px; min-height: 100vh; }
    header { padding: 18px 24px; border-bottom: 1px solid #dbe3ea; background: #fff; }
    h1 { margin: 0; font-size: 22px; }
    .subtitle { margin: 6px 0 0; color: #64748b; font-size: 14px; line-height: 1.5; }
    .canvas-wrap { min-width: 0; display: flex; flex-direction: column; }
    .diagram { flex: 1; overflow: auto; background: #eef4f7; }
    svg { min-width: 100%; min-height: 720px; }
    .node rect { fill: #f8fafc; stroke: #2764c9; stroke-width: 2; rx: 8; filter: drop-shadow(0 8px 12px rgba(15, 23, 42, 0.08)); }
    .node text { fill: #172033; font-size: 13px; font-weight: 700; pointer-events: none; }
    .edge path { fill: none; stroke: #64748b; stroke-width: 2; marker-end: url(#arrow); }
    .edge text { fill: #334155; font-size: 12px; font-weight: 700; paint-order: stroke; stroke: #eef4f7; stroke-width: 4; }
    .node, .edge { cursor: pointer; transition: opacity 140ms ease; }
    .dim { opacity: 0.18; }
    .selected rect { stroke: #0f172a; stroke-width: 4; }
    .connected path { stroke: #0f172a; stroke-width: 4; }
    aside { border-left: 1px solid #dbe3ea; background: #fff; padding: 20px; overflow: auto; }
    h2 { margin: 0; font-size: 18px; }
    h3 { margin: 18px 0 8px; font-size: 12px; letter-spacing: .04em; text-transform: uppercase; color: #64748b; }
    .pill { display: inline-block; margin: 8px 8px 0 0; padding: 6px 8px; border-radius: 6px; background: #eef4f7; font-size: 12px; }
    .section { margin-top: 12px; padding: 12px; border: 1px solid #dbe3ea; border-radius: 8px; background: #f8fafc; }
    ul { margin: 8px 0 0; padding-left: 18px; }
    li { margin: 5px 0; line-height: 1.45; }
    .muted { color: #64748b; line-height: 1.55; }
    .payload { margin-top: 8px; padding: 10px; border-radius: 8px; border: 1px solid #dbe3ea; background: #fff; font-size: 13px; line-height: 1.5; }
    .empty { color: #64748b; font-size: 14px; line-height: 1.6; }
  </style>
</head>
<body>
  <div class="shell">
    <main class="canvas-wrap">
      <header>
        <h1>${escapeHtml(graph.project.name)}</h1>
        <p class="subtitle">${escapeHtml(graph.project.description)}</p>
      </header>
      <div class="diagram">
        <svg id="diagram" role="img" aria-label="Architecture walkthrough diagram"></svg>
      </div>
    </main>
    <aside id="details">
      <h2>Architecture Walkthrough</h2>
      <p class="empty">Hover or click a node to highlight the workflow path and inspect payload movement.</p>
    </aside>
  </div>

  <script>
    const graph = ${safeJsonForScript(graph)};
    const svg = document.getElementById("diagram");
    const details = document.getElementById("details");
    const width = 220;
    const height = 78;
    const layerGap = 300;
    const rowGap = 150;
    let pinnedNodeId = null;

    function esc(value) {
      return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
      }[char]));
    }

    function layers() {
      return [...new Set(graph.nodes.map((node) => node.layer || "architecture"))];
    }

    function layout() {
      const layerNames = layers();
      const counts = new Map();
      return new Map(graph.nodes.map((node) => {
        const layerIndex = Math.max(layerNames.indexOf(node.layer), 0);
        const row = counts.get(node.layer) || 0;
        counts.set(node.layer, row + 1);
        return [node.id, { x: 60 + layerIndex * layerGap, y: 80 + row * rowGap }];
      }));
    }

    const positions = layout();

    function walk(startNodeId, direction) {
      const visited = new Set();
      const queue = [startNodeId];
      while (queue.length) {
        const current = queue.shift();
        graph.edges
          .filter((edge) => direction === "upstream" ? edge.target === current : edge.source === current)
          .map((edge) => direction === "upstream" ? edge.source : edge.target)
          .forEach((nextId) => {
            if (!visited.has(nextId) && nextId !== startNodeId) {
              visited.add(nextId);
              queue.push(nextId);
            }
          });
      }
      return visited;
    }

    function highlighted(nodeId) {
      const upstream = walk(nodeId, "upstream");
      const downstream = walk(nodeId, "downstream");
      const nodes = new Set([nodeId, ...upstream, ...downstream]);
      const edges = new Set(graph.edges
        .map((edge, index) => ({ edge, id: "edge-" + index }))
        .filter(({ edge }) => nodes.has(edge.source) && nodes.has(edge.target))
        .map(({ id }) => id));
      return { nodes, edges };
    }

    function linePath(source, target) {
      const start = positions.get(source);
      const end = positions.get(target);
      const x1 = start.x + width;
      const y1 = start.y + height / 2;
      const x2 = end.x;
      const y2 = end.y + height / 2;
      const mid = (x1 + x2) / 2;
      return "M " + x1 + " " + y1 + " C " + mid + " " + y1 + ", " + mid + " " + y2 + ", " + x2 + " " + y2;
    }

    function render() {
      const maxX = Math.max(...Array.from(positions.values()).map((p) => p.x)) + 360;
      const maxY = Math.max(...Array.from(positions.values()).map((p) => p.y)) + 180;
      svg.setAttribute("viewBox", "0 0 " + maxX + " " + maxY);
      svg.innerHTML = '<defs><marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L0,6 L9,3 z" fill="#64748b"></path></marker></defs>';

      graph.edges.forEach((edge, index) => {
        const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
        const source = positions.get(edge.source);
        const target = positions.get(edge.target);
        const labelX = (source.x + target.x + width) / 2;
        const labelY = (source.y + target.y + height) / 2 - 10;
        group.setAttribute("class", "edge");
        group.setAttribute("id", "edge-" + index);
        group.innerHTML = '<path d="' + linePath(edge.source, edge.target) + '"></path><text x="' + labelX + '" y="' + labelY + '" text-anchor="middle">' + esc(edge.label) + '</text>';
        group.addEventListener("click", () => selectEdge(edge, index));
        svg.appendChild(group);
      });

      graph.nodes.forEach((node) => {
        const pos = positions.get(node.id);
        const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
        group.setAttribute("class", "node");
        group.setAttribute("id", "node-" + node.id);
        group.setAttribute("transform", "translate(" + pos.x + " " + pos.y + ")");
        group.innerHTML = '<rect width="' + width + '" height="' + height + '"></rect><text x="14" y="30">' + esc(node.label) + '</text><text x="14" y="52" style="font-weight:500;fill:#64748b">' + esc(node.azure_service) + '</text>';
        group.addEventListener("mouseenter", () => { if (!pinnedNodeId) selectNode(node.id, false); });
        group.addEventListener("mouseleave", () => { if (!pinnedNodeId) reset(); });
        group.addEventListener("click", () => { pinnedNodeId = node.id; selectNode(node.id, true); });
        svg.appendChild(group);
      });
    }

    function reset() {
      document.querySelectorAll(".node,.edge").forEach((element) => element.classList.remove("dim", "selected", "connected"));
      details.innerHTML = '<h2>Architecture Walkthrough</h2><p class="empty">Hover or click a node to highlight the workflow path and inspect payload movement.</p>';
    }

    function applyHighlight(nodeId) {
      const active = highlighted(nodeId);
      document.querySelectorAll(".node").forEach((element) => {
        const id = element.id.replace("node-", "");
        element.classList.toggle("dim", !active.nodes.has(id));
        element.classList.toggle("selected", id === nodeId);
      });
      document.querySelectorAll(".edge").forEach((element) => {
        element.classList.toggle("dim", !active.edges.has(element.id));
        element.classList.toggle("connected", active.edges.has(element.id));
      });
    }

    function list(items) {
      return items.length ? "<ul>" + items.map((item) => "<li>" + esc(item) + "</li>").join("") + "</ul>" : '<p class="muted">None specified.</p>';
    }

    function payload(edge, direction) {
      const next = direction === "incoming" ? edge.source : edge.target;
      return '<div class="payload"><strong>' + esc(edge.label) + '</strong><br />' +
        esc(edge.payload_metadata.format) + ' / ' + esc(edge.flow_type) +
        '<br /><span class="muted">' + (direction === "incoming" ? "From: " : "Next: ") + esc(next) + '</span>' +
        '<br />' + esc(edge.description) + '</div>';
    }

    function selectNode(nodeId) {
      const node = graph.nodes.find((item) => item.id === nodeId);
      const incoming = graph.edges.filter((edge) => edge.target === nodeId);
      const outgoing = graph.edges.filter((edge) => edge.source === nodeId);
      applyHighlight(nodeId);
      details.innerHTML =
        '<h2>' + esc(node.label) + '</h2>' +
        '<span class="pill">' + esc(node.azure_service) + '</span><span class="pill">' + esc(node.layer) + '</span><span class="pill">' + esc(node.category) + '</span>' +
        '<div class="section"><h3>Purpose</h3><p>' + esc(node.purpose) + '</p></div>' +
        '<h3>Inputs</h3>' + list(node.inputs) +
        '<h3>Outputs</h3>' + list(node.outputs) +
        '<h3>Security Notes</h3>' + list(node.security_notes) +
        '<div class="section"><h3>Reasoning</h3><p>' + esc(node.reasoning) + '</p></div>' +
        '<h3>Incoming Payloads</h3>' + (incoming.length ? incoming.map((edge) => payload(edge, "incoming")).join("") : '<p class="muted">No incoming payloads.</p>') +
        '<h3>Outgoing Payloads</h3>' + (outgoing.length ? outgoing.map((edge) => payload(edge, "outgoing")).join("") : '<p class="muted">No outgoing payloads.</p>');
    }

    function selectEdge(edge, index) {
      pinnedNodeId = edge.source;
      applyHighlight(edge.source);
      document.getElementById("edge-" + index).classList.add("connected");
      details.innerHTML =
        '<h2>' + esc(edge.label) + '</h2>' +
        '<div class="section"><p><strong>Source:</strong> ' + esc(edge.source) + '</p><p><strong>Target:</strong> ' + esc(edge.target) + '</p><p><strong>Flow type:</strong> ' + esc(edge.flow_type) + '</p><p>' + esc(edge.description) + '</p></div>' +
        '<h3>Payload</h3>' + payload(edge, "outgoing");
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        pinnedNodeId = null;
        reset();
      }
    });

    render();
  </script>
</body>
</html>`;
}
