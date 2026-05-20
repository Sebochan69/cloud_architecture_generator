import type { Node } from "@xyflow/react";

import type { ArchitectureGraph } from "@/types/architecture";

export interface DrawioNodePosition {
  id: string;
  position: {
    x: number;
    y: number;
  };
}

const NODE_WIDTH = 190;
const NODE_HEIGHT = 72;

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function safeCellId(value: string) {
  const sanitized = value
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");

  const withFallback = sanitized || "cell";
  return /^[A-Za-z_]/.test(withFallback) ? withFallback : `cell_${withFallback}`;
}

function fallbackPosition(index: number) {
  return {
    x: 80 + index * 260,
    y: 120 + (index % 2) * 130,
  };
}

function edgeLabel(label: string, payloadFormat: string) {
  return payloadFormat ? `${label} / ${payloadFormat}` : label;
}

export function exportToDrawioXml(
  graph: ArchitectureGraph,
  flowNodes: Array<Node | DrawioNodePosition> = [],
): string {
  const positionById = new Map(
    flowNodes.map((node) => [
      node.id,
      {
        x: Math.round(node.position.x),
        y: Math.round(node.position.y),
      },
    ]),
  );
  const cellIdByNodeId = new Map(graph.nodes.map((node) => [node.id, safeCellId(node.id)]));

  const cells = [
    '<mxCell id="0" />',
    '<mxCell id="1" parent="0" />',
    ...graph.nodes.map((node, index) => {
      const position = positionById.get(node.id) ?? fallbackPosition(index);
      const cellId = cellIdByNodeId.get(node.id) ?? safeCellId(node.id);
      const value = escapeXml(`${node.label}\n${node.azure_service}`);

      return [
        `<mxCell id="${cellId}" value="${value}" style="rounded=1;whiteSpace=wrap;html=1;fillColor=#f8fafc;strokeColor=#2764c9;fontColor=#172033;spacing=8;" vertex="1" parent="1">`,
        `<mxGeometry x="${position.x}" y="${position.y}" width="${NODE_WIDTH}" height="${NODE_HEIGHT}" as="geometry" />`,
        "</mxCell>",
      ].join("");
    }),
    ...graph.edges.map((edge, index) => {
      const source = cellIdByNodeId.get(edge.source) ?? safeCellId(edge.source);
      const target = cellIdByNodeId.get(edge.target) ?? safeCellId(edge.target);
      const value = escapeXml(edgeLabel(edge.label, edge.payload_metadata.format));
      const cellId = `edge_${index + 1}_${source}_${target}`;

      return [
        `<mxCell id="${cellId}" value="${value}" style="endArrow=block;html=1;rounded=0;strokeColor=#475569;fontColor=#172033;edgeStyle=orthogonalEdgeStyle;" edge="1" parent="1" source="${source}" target="${target}">`,
        '<mxGeometry relative="1" as="geometry" />',
        "</mxCell>",
      ].join("");
    }),
  ];

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<mxfile host="app.diagrams.net" type="device">',
    `<diagram id="${safeCellId(graph.template_id)}" name="${escapeXml(graph.project.name)}">`,
    '<mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1600" pageHeight="1000" math="0" shadow="0">',
    "<root>",
    ...cells,
    "</root>",
    "</mxGraphModel>",
    "</diagram>",
    "</mxfile>",
  ].join("\n");
}
