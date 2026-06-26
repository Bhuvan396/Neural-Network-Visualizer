"""
Metric Audit Registry.
Tracks the lineage, computation formula, and confidence levels of all system metrics
to enforce the Metric Audit Layer (Section 9).
"""
import time
from typing import Dict, Any

METRIC_REGISTRY = {
    # Dataset size metrics
    "dataset_rows": {
        "name": "Dataset Row Count",
        "source_module": "app/dataset_loader/loader.py",
        "computation_formula": "len(df) - Count of records loaded from raw CSV",
        "traceability_path": "loader.load_csv_dataset",
        "confidence_level": "High"
    },
    "dataset_cols": {
        "name": "Dataset Column Count",
        "source_module": "app/dataset_loader/loader.py",
        "computation_formula": "len(df.columns) - Count of structural attributes",
        "traceability_path": "loader.load_csv_dataset",
        "confidence_level": "High"
    },
    "dataset_images": {
        "name": "Image Count",
        "source_module": "app/dataset_loader/loader.py",
        "computation_formula": "Count of valid image files in archive",
        "traceability_path": "loader.load_zip_dataset",
        "confidence_level": "High"
    },
    "dataset_records": {
        "name": "Text Record Count",
        "source_module": "app/dataset_loader/loader.py",
        "computation_formula": "Count of lines in text files",
        "traceability_path": "loader.load_text_dataset",
        "confidence_level": "High"
    },
    # Graph structural metrics
    "graph_node_count": {
        "name": "Node Count",
        "source_module": "app/dataset_knowledge_graph/engine.py",
        "computation_formula": "|V| = Count of unique feature/metadata entities",
        "traceability_path": "engine.build_dataset_knowledge_graph",
        "confidence_level": "High"
    },
    "graph_edge_count": {
        "name": "Edge Count",
        "source_module": "app/dataset_knowledge_graph/engine.py",
        "computation_formula": "|E| = Count of pairwise feature relations matching correlation/co-occurrence thresholds",
        "traceability_path": "engine.build_dataset_knowledge_graph",
        "confidence_level": "High"
    },
    "graph_density": {
        "name": "Graph Density",
        "source_module": "app/dataset_knowledge_graph/engine.py",
        "computation_formula": "D = |E| / (|V| * (|V| - 1)) - ratio of actual edges to possible edges",
        "traceability_path": "engine.build_dataset_knowledge_graph",
        "confidence_level": "High"
    },
    "graph_sparsity": {
        "name": "Graph Sparsity",
        "source_module": "app/dataset_knowledge_graph/engine.py",
        "computation_formula": "S = 1.0 - Graph Density",
        "traceability_path": "engine.build_dataset_knowledge_graph",
        "confidence_level": "High"
    },
    "graph_average_degree": {
        "name": "Average Node Degree",
        "source_module": "app/dataset_knowledge_graph/engine.py",
        "computation_formula": "deg_avg = 2 * |E| / |V|",
        "traceability_path": "engine.build_dataset_knowledge_graph",
        "confidence_level": "High"
    },
    "graph_diameter": {
        "name": "Graph Diameter",
        "source_module": "app/dataset_knowledge_graph/engine.py",
        "computation_formula": "max(shortest_path(u, v) for u, v in V) - longest shortest path between any node pair",
        "traceability_path": "engine._compute_diameter",
        "confidence_level": "High"
    },
    "graph_connected_components": {
        "name": "Connected Components Count",
        "source_module": "app/dataset_knowledge_graph/engine.py",
        "computation_formula": "BFS/DFS search components partitioning count",
        "traceability_path": "engine._count_connected_components",
        "confidence_level": "High"
    },
    "graph_clustering_coefficient": {
        "name": "Clustering Coefficient",
        "source_module": "app/dataset_knowledge_graph/engine.py",
        "computation_formula": "C = 3 * triangles / triplets - local connectivity grouping",
        "traceability_path": "engine.build_dataset_knowledge_graph",
        "confidence_level": "Medium"
    },
    "graph_dependency_strength": {
        "name": "Average Dependency Strength",
        "source_module": "app/dataset_knowledge_graph/engine.py",
        "computation_formula": "mean(abs(weight) for weight in edges)",
        "traceability_path": "engine.build_dataset_knowledge_graph",
        "confidence_level": "High"
    },
    # Recommendation metrics
    "compatibility_score": {
        "name": "Model Suitability Match Score",
        "source_module": "app/ranking_engine/ranking.py",
        "computation_formula": "sum(weight_f * score_f) - weighted average of compatibility dimensions",
        "traceability_path": "ranking.rank_architectures",
        "confidence_level": "Medium"
    },
    # Traversal metrics
    "traversal_time": {
        "name": "DAA Traversal Execution Time",
        "source_module": "app/dashboard/router.py",
        "computation_formula": "t_end - t_start (measured using time.perf_counter_ns)",
        "traceability_path": "router.traverse_graph",
        "confidence_level": "High"
    },
    # Dynamic Programming cache metrics
    "cache_hit_rate": {
        "name": "DP Gradient Cache Hit Rate",
        "source_module": "app/dp_cache/cache.py",
        "computation_formula": "hits / (hits + misses) - gradient calculations memoized and reused",
        "traceability_path": "cache.stats",
        "confidence_level": "High"
    },
    "cache_saved_computations": {
        "name": "DP Saved FLOPs / Computations",
        "source_module": "app/dp_cache/cache.py",
        "computation_formula": "hits * model_parameters_count",
        "traceability_path": "cache.stats",
        "confidence_level": "Medium"
    },
    # Divide & conquer batch metrics
    "mini_batch_aggregation": {
        "name": "Mini-batch Gradient Aggregation",
        "source_module": "app/mini_batch_engine/batches.py",
        "computation_formula": "Gradient average = sum(g_i) / batch_size",
        "traceability_path": "batches.partition_dataset",
        "confidence_level": "High"
    },
    # Learning validation metrics
    "training_loss": {
        "name": "Epoch Loss",
        "source_module": "app/learning_simulator/simulator.py",
        "computation_formula": "Tabular Cross-Entropy or Perceptron BCE loss averaged over epoch",
        "traceability_path": "simulator.train_perceptron / simulator.train_mlp",
        "confidence_level": "High"
    },
    "training_accuracy": {
        "name": "Epoch Accuracy",
        "source_module": "app/learning_simulator/simulator.py",
        "computation_formula": "correct_predictions / total_samples",
        "traceability_path": "simulator.train_perceptron / simulator.train_mlp",
        "confidence_level": "High"
    },
    "feature_importance": {
        "name": "Feature Importance Ratio",
        "source_module": "app/learning_simulator/simulator.py",
        "computation_formula": "Normalized sum of weights connected to feature inputs",
        "traceability_path": "simulator.train_perceptron / simulator.train_mlp",
        "confidence_level": "Medium"
    }
}

# Keep a runtime storage for dynamic execution times
_EXECUTION_TIMES: Dict[str, float] = {}

def record_computation_time(metric_key: str, elapsed_ms: float) -> None:
    """Stores the latest computation time for a metric."""
    _EXECUTION_TIMES[metric_key] = round(elapsed_ms, 3)

def get_metric_audit(metric_key: str, dataset_name: str = "custom") -> Dict[str, Any]:
    """
    Returns the complete trace audit for a metric, combining static registry
    with dynamic runtime details.
    """
    spec = METRIC_REGISTRY.get(metric_key)
    if not spec:
        return {
            "name": metric_key.replace("_", " ").title(),
            "source_module": "app/main.py",
            "source_dataset": dataset_name,
            "computation_formula": "Formula unavailable",
            "computation_time": "0.0 ms",
            "traceability_path": "app.main",
            "confidence_level": "Low"
        }
    
    comp_time = _EXECUTION_TIMES.get(metric_key, None)
        
    return {
        "name": spec["name"],
        "source_module": spec["source_module"],
        "source_dataset": dataset_name,
        "computation_formula": spec["computation_formula"],
        "computation_time": f"{comp_time:.3f} ms" if comp_time is not None else "Not yet measured",
        "traceability_path": spec["traceability_path"],
        "confidence_level": spec["confidence_level"]
    }

def get_all_audits(dataset_name: str = "custom") -> Dict[str, Dict[str, Any]]:
    """Returns dynamic audits for all registered metrics."""
    return {k: get_metric_audit(k, dataset_name) for k in METRIC_REGISTRY.keys()}
