from dataclasses import dataclass, field
from typing import List, Dict, Optional

@dataclass
class Node:
    id: str
    label: str
    layer: int
    node_type: str          # 'input' | 'hidden' | 'output' | 'block'
    x: float = 0.0         # Layout x position (set by builder)
    y: float = 0.0         # Layout y position (set by builder)
    incoming: List[str] = field(default_factory=list)   # edge ids
    outgoing: List[str] = field(default_factory=list)   # edge ids

@dataclass
class Edge:
    id: str
    source: str             # node id
    target: str             # node id
    dep_type: str           # 'feedforward' | 'recurrent' | 'attention' | 'gate'
    weight: float = 0.0     # Initial weight (updated during training)

@dataclass
class Graph:
    architecture: str
    nodes: List[Node] = field(default_factory=list)
    edges: List[Edge] = field(default_factory=list)
    # Adjacency list: node_id -> list of neighbor node_ids
    adj: Dict[str, List[str]] = field(default_factory=dict)

    def node_dict(self) -> Dict[str, Node]:
        return {n.id: n for n in self.nodes}

    def edge_dict(self) -> Dict[str, Edge]:
        return {e.id: e for e in self.edges}

    def to_json(self) -> dict:
        """Serialize to JSON-safe dict for API response."""
        return {
            "architecture": self.architecture,
            "nodes": [
                {
                    "id": n.id,
                    "label": n.label,
                    "layer": n.layer,
                    "node_type": n.node_type,
                    "x": n.x,
                    "y": n.y,
                    "incoming": n.incoming,
                    "outgoing": n.outgoing
                }
                for n in self.nodes
            ],
            "edges": [
                {
                    "id": e.id,
                    "source": e.source,
                    "target": e.target,
                    "dep_type": e.dep_type,
                    "weight": e.weight
                }
                for e in self.edges
            ],
            "stats": self._stats()
        }

    def _stats(self) -> dict:
        num_nodes = len(self.nodes)
        num_edges = len(self.edges)
        layers = [n.layer for n in self.nodes]
        depth = (max(layers) - min(layers) + 1) if layers else 0
        width = max(
            sum(1 for n in self.nodes if n.layer == l)
            for l in set(layers)
        ) if layers else 0
        avg_degree = (2 * num_edges / num_nodes) if num_nodes else 0
        return {
            "num_nodes": num_nodes,
            "num_edges": num_edges,
            "depth": depth,
            "width": width,
            "avg_degree": round(avg_degree, 2)
        }
