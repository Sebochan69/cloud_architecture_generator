// Reusable directed graph helpers for architecture workflow highlighting.

export interface TraversalNode {
  id: string;
}

export interface TraversalEdge {
  id?: string;
  source: string;
  target: string;
}

export interface HighlightedGraph {
  selectedNodeId: string;
  upstreamNodeIds: Set<string>;
  downstreamNodeIds: Set<string>;
  connectedEdgeIds: Set<string>;
  highlightedNodeIds: Set<string>;
}

function edgeKey(edge: TraversalEdge, index: number) {
  return edge.id ?? `${edge.source}-${edge.target}-${index}`;
}

function walk(
  startNodeId: string,
  edges: TraversalEdge[],
  direction: "upstream" | "downstream",
) {
  const visited = new Set<string>();
  const queue = [startNodeId];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) {
      continue;
    }

    const nextNodeIds = edges
      .filter((edge) => (direction === "upstream" ? edge.target === current : edge.source === current))
      .map((edge) => (direction === "upstream" ? edge.source : edge.target));

    for (const nextNodeId of nextNodeIds) {
      if (!visited.has(nextNodeId) && nextNodeId !== startNodeId) {
        visited.add(nextNodeId);
        queue.push(nextNodeId);
      }
    }
  }

  return visited;
}

export function getUpstreamNodes<TNode extends TraversalNode, TEdge extends TraversalEdge>(
  nodeId: string,
  nodes: TNode[],
  edges: TEdge[],
) {
  const upstreamIds = walk(nodeId, edges, "upstream");
  return nodes.filter((node) => upstreamIds.has(node.id));
}

export function getDownstreamNodes<TNode extends TraversalNode, TEdge extends TraversalEdge>(
  nodeId: string,
  nodes: TNode[],
  edges: TEdge[],
) {
  const downstreamIds = walk(nodeId, edges, "downstream");
  return nodes.filter((node) => downstreamIds.has(node.id));
}

export function getConnectedEdges<TEdge extends TraversalEdge>(nodeId: string, edges: TEdge[]) {
  return edges.filter((edge) => edge.source === nodeId || edge.target === nodeId);
}

export function getHighlightedGraph<TNode extends TraversalNode, TEdge extends TraversalEdge>(
  nodeId: string,
  nodes: TNode[],
  edges: TEdge[],
): HighlightedGraph {
  const upstreamNodeIds = new Set(getUpstreamNodes(nodeId, nodes, edges).map((node) => node.id));
  const downstreamNodeIds = new Set(getDownstreamNodes(nodeId, nodes, edges).map((node) => node.id));
  const highlightedNodeIds = new Set([nodeId, ...upstreamNodeIds, ...downstreamNodeIds]);
  const connectedEdgeIds = new Set(
    edges
      .map((edge, index) => ({ edge, id: edgeKey(edge, index) }))
      .filter(({ edge }) => highlightedNodeIds.has(edge.source) && highlightedNodeIds.has(edge.target))
      .map(({ id }) => id),
  );

  return {
    selectedNodeId: nodeId,
    upstreamNodeIds,
    downstreamNodeIds,
    connectedEdgeIds,
    highlightedNodeIds,
  };
}
