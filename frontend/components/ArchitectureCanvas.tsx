"use client";

import { useEffect, useMemo } from "react";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  applyEdgeChanges,
  applyNodeChanges,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { getHighlightedGraph } from "@/lib/graphTraversal";
import { mapGraphToFlow, type ArchitectureEdgeData, type ArchitectureNodeData } from "@/lib/graphMapper";
import type { ArchitectureEdge, ArchitectureGraph, ArchitectureNode } from "@/types/architecture";

interface ArchitectureCanvasProps {
  graph: ArchitectureGraph | null;
  nodes: Node<ArchitectureNodeData>[];
  edges: Edge<ArchitectureEdgeData>[];
  highlightedNodeId: string | null;
  onNodesChange: (nodes: Node<ArchitectureNodeData>[]) => void;
  onEdgesChange: (edges: Edge<ArchitectureEdgeData>[]) => void;
  onNodeHover: (node: ArchitectureNode) => void;
  onNodeHoverEnd: () => void;
  onNodeClick: (node: ArchitectureNode) => void;
  onEdgeSelect: (edge: ArchitectureEdge) => void;
  onCanvasReset: () => void;
}

export function ArchitectureCanvas({
  graph,
  nodes,
  edges,
  highlightedNodeId,
  onNodesChange,
  onEdgesChange,
  onNodeHover,
  onNodeHoverEnd,
  onNodeClick,
  onEdgeSelect,
  onCanvasReset,
}: ArchitectureCanvasProps) {
  useEffect(() => {
    if (!graph) {
      onNodesChange([]);
      onEdgesChange([]);
      return;
    }

    const mapped = mapGraphToFlow(graph);
    onNodesChange(mapped.nodes);
    onEdgesChange(mapped.edges);
  }, [graph, onEdgesChange, onNodesChange]);

  function handleNodeChanges(changes: NodeChange<Node<ArchitectureNodeData>>[]) {
    onNodesChange(applyNodeChanges(changes, nodes));
  }

  function handleEdgeChanges(changes: EdgeChange<Edge<ArchitectureEdgeData>>[]) {
    onEdgesChange(applyEdgeChanges(changes, edges));
  }

  const highlightedElements = useMemo(() => {
    if (!highlightedNodeId) {
      return null;
    }

    return getHighlightedGraph(highlightedNodeId, nodes, edges);
  }, [edges, highlightedNodeId, nodes]);

  const displayNodes = useMemo(() => {
    if (!highlightedElements) {
      return nodes;
    }

    return nodes.map((node) => {
      const isSelected = node.id === highlightedElements.selectedNodeId;
      const isRelated = highlightedElements.highlightedNodeIds.has(node.id);

      return {
        ...node,
        style: {
          ...node.style,
          opacity: isRelated ? 1 : 0.22,
          border: isSelected ? "3px solid #0f172a" : node.style?.border,
          boxShadow: isSelected
            ? "0 0 0 5px rgba(39, 100, 201, 0.18), 0 16px 32px rgba(15, 23, 42, 0.18)"
            : isRelated
              ? "0 10px 24px rgba(15, 23, 42, 0.14)"
              : "none",
        },
      };
    });
  }, [highlightedElements, nodes]);

  const displayEdges = useMemo(() => {
    if (!highlightedElements) {
      return edges;
    }

    return edges.map((edge) => {
      const isConnected = highlightedElements.connectedEdgeIds.has(edge.id);

      return {
        ...edge,
        animated: isConnected || edge.animated,
        style: {
          ...edge.style,
          opacity: isConnected ? 1 : 0.16,
          stroke: isConnected ? "#0f172a" : edge.style?.stroke,
          strokeWidth: isConnected ? 4 : 1.5,
        },
        labelStyle: {
          ...edge.labelStyle,
          opacity: isConnected ? 1 : 0.2,
          fontWeight: isConnected ? 800 : edge.labelStyle?.fontWeight,
        },
      };
    });
  }, [edges, highlightedElements]);

  if (!graph) {
    return (
      <div className="flex h-full items-center justify-center bg-cloud text-sm text-slate-500">
        Select a template to load the architecture graph.
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-cloud">
      <ReactFlow
        nodes={displayNodes}
        edges={displayEdges}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        nodesDraggable
        nodesConnectable={false}
        elementsSelectable
        onNodesChange={handleNodeChanges}
        onEdgesChange={handleEdgeChanges}
        onPaneClick={onCanvasReset}
        onNodeClick={(_, node) => onNodeClick(node.data.architectureNode)}
        onNodeMouseEnter={(_, node) => onNodeHover(node.data.architectureNode)}
        onNodeMouseLeave={onNodeHoverEnd}
        onEdgeClick={(_, edge) => {
          if (edge.data?.architectureEdge) {
            onEdgeSelect(edge.data.architectureEdge);
          }
        }}
      >
        <Background color="#cbd5e1" gap={20} />
        <MiniMap pannable zoomable nodeStrokeWidth={3} />
        <Controls />
      </ReactFlow>
    </div>
  );
}
