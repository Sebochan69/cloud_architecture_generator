import type { Edge, Node } from "@xyflow/react";
import type {
  ArchitectureEdge,
  ArchitectureGraph,
  ArchitectureNode,
} from "@/types/architecture";

export interface ArchitectureNodeData extends Record<string, unknown> {
  architectureNode: ArchitectureNode;
  label: string;
}

export interface ArchitectureEdgeData extends Record<string, unknown> {
  architectureEdge: ArchitectureEdge;
}

const layerColors: Record<string, { border: string; background: string }> = {
  source: { border: "#0f766e", background: "#ecfdf5" },
  ingestion: { border: "#2563eb", background: "#eff6ff" },
  orchestration: { border: "#7c3aed", background: "#f5f3ff" },
  processing: { border: "#b45309", background: "#fffbeb" },
  indexing: { border: "#0e7490", background: "#ecfeff" },
  retrieval: { border: "#4338ca", background: "#eef2ff" },
  persistence: { border: "#be123c", background: "#fff1f2" },
  presentation: { border: "#15803d", background: "#f0fdf4" },
  serving: { border: "#0369a1", background: "#f0f9ff" },
  operations: { border: "#475569", background: "#f8fafc" },
};

function positionFor(index: number, layerIndex: number) {
  return {
    x: layerIndex * 280 + 40,
    y: index * 150 + 40,
  };
}

function styleForLayer(layer: string) {
  const key = layer.toLowerCase();
  const colors = layerColors[key] ?? { border: "#64748b", background: "#ffffff" };

  return {
    border: `2px solid ${colors.border}`,
    background: colors.background,
    color: "#172033",
    width: 210,
    minHeight: 78,
    padding: 12,
    boxShadow: "0 8px 18px rgba(15, 23, 42, 0.08)",
  };
}

export function mapGraphToFlow(graph: ArchitectureGraph): {
  nodes: Node<ArchitectureNodeData>[];
  edges: Edge<ArchitectureEdgeData>[];
} {
  const layers = Array.from(new Set(graph.nodes.map((node) => node.layer)));
  const layerCounts = new Map<string, number>();

  const nodes = graph.nodes.map((architectureNode) => {
    const layer = architectureNode.layer;
    const layerIndex = Math.max(layers.indexOf(layer), 0);
    const indexWithinLayer = layerCounts.get(layer) ?? 0;
    layerCounts.set(layer, indexWithinLayer + 1);

    return {
      id: architectureNode.id,
      type: "default",
      position: positionFor(indexWithinLayer, layerIndex),
      data: {
        label: `${architectureNode.label}\n${architectureNode.azure_service}`,
        architectureNode,
      },
      style: styleForLayer(layer),
    } satisfies Node<ArchitectureNodeData>;
  });

  const edges = graph.edges.map((architectureEdge, index) => ({
    id: `${architectureEdge.source}-${architectureEdge.target}-${index}`,
    source: architectureEdge.source,
    target: architectureEdge.target,
    label: architectureEdge.label,
    animated: architectureEdge.flow_type.toLowerCase().includes("event"),
    data: { architectureEdge },
    style: {
      stroke: architectureEdge.flow_type.toLowerCase().includes("event") ? "#b45309" : "#2764c9",
    },
    labelStyle: {
      fill: "#172033",
      fontWeight: 600,
    },
  })) satisfies Edge<ArchitectureEdgeData>[];

  return { nodes, edges };
}
