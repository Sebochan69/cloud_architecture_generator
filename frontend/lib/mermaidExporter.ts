import type { ArchitectureGraph, ArchitectureNode } from "@/types/architecture";

function safeId(value: string) {
  const sanitized = value
    .trim()
    .replace(/[^A-Za-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");

  const withFallback = sanitized || "node";
  return /^[A-Za-z_]/.test(withFallback) ? withFallback : `node_${withFallback}`;
}

function safeLabel(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, " ")
    .replace(/[<>]/g, "")
    .trim();
}

function layerLabel(layer: string) {
  return `${layer
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase())} Layer`;
}

function nodeLine(node: ArchitectureNode, nodeIds: Map<string, string>) {
  const id = nodeIds.get(node.id) ?? safeId(node.id);
  return `  ${id}["${safeLabel(node.label)}"]`;
}

export function exportToMermaid(graph: ArchitectureGraph): string {
  const lines = ["flowchart LR"];
  const nodeIds = new Map(graph.nodes.map((node) => [node.id, safeId(node.id)]));
  const nodesByLayer = new Map<string, ArchitectureNode[]>();

  for (const node of graph.nodes) {
    const layer = node.layer || "architecture";
    const layerNodes = nodesByLayer.get(layer) ?? [];
    layerNodes.push(node);
    nodesByLayer.set(layer, layerNodes);
  }

  for (const [layer, layerNodes] of nodesByLayer.entries()) {
    const subgraphId = `${safeId(layer)}_layer`;
    lines.push(`  subgraph ${subgraphId}["${safeLabel(layerLabel(layer))}"]`);
    for (const node of layerNodes) {
      lines.push(`    ${nodeIds.get(node.id)}["${safeLabel(node.label)}"]`);
    }
    lines.push("  end");
  }

  if (nodesByLayer.size === 0) {
    for (const node of graph.nodes) {
      lines.push(nodeLine(node, nodeIds));
    }
  }

  for (const edge of graph.edges) {
    const source = nodeIds.get(edge.source) ?? safeId(edge.source);
    const target = nodeIds.get(edge.target) ?? safeId(edge.target);
    const edgeLabel = safeLabel(`${edge.payload_metadata.format} / ${edge.label}`);
    lines.push(`  ${source} -->|"${edgeLabel}"| ${target}`);
  }

  return lines.join("\n");
}
