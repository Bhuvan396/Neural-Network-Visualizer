import sys
import os
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.graph_builder.graph import build_graph
from app.bfs_engine.bfs import run_bfs
from app.dfs_engine.dfs import run_dfs
from app.topological_sort_engine.topo import run_topological_sort
from app.dependency_analyzer.paths import find_all_paths


# ─── Graph Builder Tests ──────────────────────────────────────────────────────

class TestGraphBuilder:
    def test_perceptron_nodes_and_edges(self):
        g = build_graph("perceptron")
        assert len(g.nodes) > 0
        assert len(g.edges) > 0
        # 3 inputs + 1 bias + 1 output = 5 nodes
        assert len(g.nodes) == 5
        node_types = [n.node_type for n in g.nodes]
        assert "input" in node_types
        assert "output" in node_types

    def test_perceptron_adjacency(self):
        g = build_graph("perceptron")
        # Every input node should be connected to output
        out_node = next(n for n in g.nodes if n.node_type == "output")
        assert len(out_node.incoming) == 4  # 3 inputs + 1 bias

    def test_mlp_structure(self):
        g = build_graph("mlp")
        layers = set(n.layer for n in g.nodes)
        assert len(layers) == 3   # input, hidden, output
        hidden_nodes = [n for n in g.nodes if n.node_type == "hidden"]
        assert len(hidden_nodes) > 0

    def test_cnn_depth(self):
        g = build_graph("cnn")
        layers = [n.layer for n in g.nodes]
        assert max(layers) >= 6   # at least 7 blocks

    def test_rnn_recurrent_edges(self):
        g = build_graph("rnn")
        recurrent = [e for e in g.edges if e.dep_type == "recurrent"]
        assert len(recurrent) >= 1

    def test_lstm_gate_nodes(self):
        g = build_graph("lstm")
        gate_nodes = [n for n in g.nodes if "Gate" in n.label]
        assert len(gate_nodes) >= 3

    def test_transformer_residual_edges(self):
        g = build_graph("transformer")
        attention_edges = [e for e in g.edges if e.dep_type == "attention"]
        assert len(attention_edges) >= 1

    def test_graph_layout_has_positions(self):
        for arch in ["perceptron", "mlp", "cnn", "rnn", "lstm", "transformer"]:
            g = build_graph(arch)
            for node in g.nodes:
                assert node.x > 0, f"Node {node.id} in {arch} missing x position"
                assert node.y > 0, f"Node {node.id} in {arch} missing y position"

    def test_to_json_serializable(self):
        g = build_graph("mlp")
        j = g.to_json()
        assert "nodes" in j
        assert "edges" in j
        assert "stats" in j
        assert j["stats"]["num_nodes"] == len(g.nodes)
        assert j["stats"]["num_edges"] == len(g.edges)

    def test_invalid_arch_raises(self):
        with pytest.raises(ValueError):
            build_graph("unknown_arch")


# ─── BFS Tests ───────────────────────────────────────────────────────────────

class TestBFS:
    def _make_adj(self):
        # Simple DAG: A->B, A->C, B->D, C->D
        return {"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": []}

    def test_bfs_order_from_a(self):
        adj = self._make_adj()
        result = run_bfs(adj, "A")
        assert result["order"][0] == "A"
        # B and C come before D
        assert result["order"].index("D") > result["order"].index("B")
        assert result["order"].index("D") > result["order"].index("C")

    def test_bfs_visits_all_nodes(self):
        adj = self._make_adj()
        result = run_bfs(adj, "A")
        assert set(result["order"]) == {"A", "B", "C", "D"}

    def test_bfs_single_node(self):
        result = run_bfs({"X": []}, "X")
        assert result["order"] == ["X"]
        assert len(result["steps"]) == 1

    def test_bfs_step_log(self):
        adj = self._make_adj()
        result = run_bfs(adj, "A")
        assert len(result["steps"]) == len(result["order"])
        for step in result["steps"]:
            assert "step" in step
            assert "current_node" in step
            assert "queue_state" in step
            assert "visited" in step

    def test_bfs_perceptron_graph(self):
        g = build_graph("perceptron")
        # Find an input node to start from
        start = next(n.id for n in g.nodes if n.node_type == "input")
        result = run_bfs(g.adj, start)
        assert len(result["order"]) > 0


# ─── DFS Tests ───────────────────────────────────────────────────────────────

class TestDFS:
    def _make_adj(self):
        return {"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": []}

    def test_dfs_starts_at_source(self):
        result = run_dfs(self._make_adj(), "A")
        assert result["order"][0] == "A"

    def test_dfs_visits_all_nodes(self):
        result = run_dfs(self._make_adj(), "A")
        assert set(result["order"]) == {"A", "B", "C", "D"}

    def test_dfs_depth_first(self):
        # In sorted DFS: A→B→D, then C
        result = run_dfs(self._make_adj(), "A")
        order = result["order"]
        # B must come before C (smallest neighbor first)
        assert order.index("B") < order.index("C")

    def test_dfs_step_log(self):
        result = run_dfs(self._make_adj(), "A")
        for step in result["steps"]:
            assert "step" in step
            assert "current_node" in step
            assert "stack_state" in step
            assert "visited" in step

    def test_dfs_single_node(self):
        result = run_dfs({"Z": []}, "Z")
        assert result["order"] == ["Z"]


# ─── Topological Sort Tests ───────────────────────────────────────────────────

class TestTopoSort:
    def _make_dag(self):
        adj = {"A": ["C"], "B": ["C", "D"], "C": ["E"], "D": ["E"], "E": []}
        all_ids = ["A", "B", "C", "D", "E"]
        return adj, all_ids

    def test_topo_all_nodes_present(self):
        adj, ids = self._make_dag()
        result = run_topological_sort(adj, ids)
        assert set(result["order"]) == set(ids)

    def test_topo_ordering_constraint(self):
        adj, ids = self._make_dag()
        result = run_topological_sort(adj, ids)
        order = result["order"]
        # E must come after A, B, C, D
        for node in ["A", "B", "C", "D"]:
            assert order.index("E") > order.index(node)

    def test_topo_no_cycle_detected(self):
        adj, ids = self._make_dag()
        result = run_topological_sort(adj, ids)
        assert result["has_cycle"] == False

    def test_topo_step_log(self):
        adj, ids = self._make_dag()
        result = run_topological_sort(adj, ids)
        for step in result["steps"]:
            assert "step" in step
            assert "processed_node" in step
            assert "ready_queue" in step
            assert "execution_order" in step

    def test_topo_mlp_graph(self):
        g = build_graph("mlp")
        all_ids = [n.id for n in g.nodes]
        result = run_topological_sort(g.adj, all_ids)
        assert result["has_cycle"] == False
        assert len(result["order"]) == len(all_ids)


# ─── Dependency Analyzer Tests ────────────────────────────────────────────────

class TestDependencyAnalyzer:
    def test_single_path(self):
        adj = {"A": ["B"], "B": ["C"], "C": []}
        result = find_all_paths(adj, "A", "C")
        assert result["total_paths"] == 1
        assert result["paths"][0]["nodes"] == ["A", "B", "C"]

    def test_multiple_paths(self):
        adj = {"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": []}
        result = find_all_paths(adj, "A", "D")
        assert result["total_paths"] == 2

    def test_no_path_returns_empty(self):
        adj = {"A": ["B"], "B": [], "C": []}
        result = find_all_paths(adj, "A", "C")
        assert result["total_paths"] == 0
        assert result["paths"] == []

    def test_path_description_format(self):
        adj = {"A": ["B"], "B": ["C"], "C": []}
        result = find_all_paths(adj, "A", "C")
        assert "→" in result["paths"][0]["description"]

    def test_path_length(self):
        adj = {"A": ["B"], "B": ["C"], "C": []}
        result = find_all_paths(adj, "A", "C")
        assert result["paths"][0]["length"] == 3
