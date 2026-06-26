import time
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import Response
from pydantic import BaseModel, Field
from typing import Optional, List

from app.graph_builder.graph import build_graph, build_graph_with_features
from app.bfs_engine.bfs import run_bfs
from app.dfs_engine.dfs import run_dfs
from app.topological_sort_engine.topo import run_topological_sort
from app.dependency_analyzer.paths import find_all_paths
from app.learning_simulator.simulator import run_simulation, StructuralOnlyError, get_dataset_feature_names, get_dataset_class_names
from app.metric_audit.audit import get_all_audits, record_computation_time

router = APIRouter(prefix="/api", tags=["step3-4-graph-learning"])


def resolve_features_and_classes(dataset_name: str = "xor"):
    from app.dataset_knowledge_graph.engine import get_last_dataset_graph
    ds_graph = get_last_dataset_graph()
    if ds_graph and dataset_name == "custom":
        feature_names = [n["label"] for n in ds_graph["nodes"] if n["node_type"] == "input"]
        class_names = [n["label"] for n in ds_graph["nodes"] if n["node_type"] == "output"]
        return feature_names, class_names
    
    feature_names = get_dataset_feature_names(dataset_name)
    class_names = get_dataset_class_names(dataset_name)
    if not feature_names:
        feature_names = ["x1", "x2", "x3", "x4"]
        class_names = ["Output"]
    return feature_names, class_names


# ─── Request Models ───────────────────────────────────────────────────────────

class TraverseRequest(BaseModel):
    architecture: str
    algorithm: str   # 'bfs' | 'dfs' | 'topo'
    start_node: Optional[str] = None
    graph_type: Optional[str] = "architecture"  # 'architecture' | 'dataset'

class PathsRequest(BaseModel):
    architecture: str
    source: str
    destination: str
    graph_type: Optional[str] = "architecture"  # 'architecture' | 'dataset'

class TrainRequest(BaseModel):
    architecture: str
    dataset: str = "xor"
    epochs: int = Field(default=50, ge=1, le=200)
    lr: float = Field(default=0.1, gt=0, le=1.0)
    batch_size: int = Field(default=4, ge=1)
    n_hidden: int = Field(default=8, ge=2, le=64)


# ─── Graph Endpoints ──────────────────────────────────────────────────────────

@router.get("/graph/stress-test")
def get_stress_test_graph(num_nodes: int = 1000, num_edges: int = 1500):
    """Generates a stress test dataset graph with up to 1000+ nodes using force layout."""
    try:
        from app.dataset_knowledge_graph.engine import build_stress_test_graph
        graph = build_stress_test_graph(num_nodes, num_edges)
        return {"success": True, "graph": graph}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Stress test error: {str(e)}")


@router.get("/graph/dataset/current")
def get_current_dataset_graph():
    """Returns the currently cached dataset knowledge graph."""
    from app.dataset_knowledge_graph.engine import get_last_dataset_graph
    ds_graph = get_last_dataset_graph()
    if not ds_graph:
        raise HTTPException(
            status_code=400,
            detail="No dataset has been analyzed yet. Please upload and analyze a dataset first."
        )
    return {"success": True, "graph": ds_graph}


@router.get("/graph/{architecture}")
def get_graph(architecture: str, dataset: Optional[str] = None, n_hidden: int = 8):
    """Build and return the G(V,E) graph for the requested architecture."""
    try:
        if dataset:
            feature_names, class_names = resolve_features_and_classes(dataset)
            graph = build_graph_with_features(architecture, feature_names, class_names, n_hidden)
        else:
            graph = build_graph(architecture)
        return {"success": True, "graph": graph.to_json()}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Graph build error: {str(e)}")


@router.get("/graph/{architecture}/mapping")
def get_architecture_mapping(architecture: str, dataset: str = "xor", n_hidden: int = 8):
    """Returns mapping details showing how features map to architecture layers."""
    try:
        from app.arch_mapper.mapper import build_arch_mapping
        feature_names, class_names = resolve_features_and_classes(dataset)
        mapping = build_arch_mapping(architecture, feature_names, class_names, n_hidden)
        return {"success": True, "mapping": mapping}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Mapping error: {str(e)}")


@router.get("/graph/{architecture}/analytics")
def get_architecture_analytics(architecture: str, dataset: str = "xor", n_samples: int = 150):
    """Computes parameters, memory, complexity, and suitability metrics."""
    try:
        from app.arch_analytics.analytics import compute_arch_analytics
        feature_names, class_names = resolve_features_and_classes(dataset)
        analytics = compute_arch_analytics(
            architecture=architecture,
            n_features=len(feature_names),
            n_classes=len(class_names),
            n_samples=n_samples,
            dataset_type="Image" if architecture.lower() == "cnn" else "Tabular",
            feature_names=feature_names
        )
        return {
            "success": True, 
            "analytics": analytics,
            "metric_audit": get_all_audits(dataset)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analytics error: {str(e)}")


@router.post("/graph/traverse")
def traverse_graph(req: TraverseRequest):
    """Run BFS, DFS, or Topological Sort on the given graph with detailed DAA returns."""
    try:
        if req.graph_type == "dataset":
            from app.dataset_knowledge_graph.engine import get_last_dataset_graph
            ds_graph = get_last_dataset_graph()
            if not ds_graph:
                raise HTTPException(
                    status_code=400, 
                    detail="No dataset analyzed yet. Please upload and analyze a dataset first."
                )
            adj = ds_graph["adj"]
            all_ids = [n["id"] for n in ds_graph["nodes"]]
            stats = ds_graph["stats"]
        else:
            graph = build_graph(req.architecture)
            adj = graph.adj
            all_ids = [n.id for n in graph.nodes]
            stats = graph.to_json()["stats"]

        algo = req.algorithm.lower()

        # Measure exact execution time in ms (Lineage tracing)
        t_start = time.perf_counter_ns()

        if algo == "bfs":
            start = req.start_node or all_ids[0]
            if start not in all_ids:
                raise HTTPException(status_code=400, detail=f"Node '{start}' not in graph.")
            res = run_bfs(adj, start)
            
            # BFS details
            order = res["order"]
            steps = res["steps"]
            max_depth = 0
            node_discovery_order = []
            seen = set()
            for step in steps:
                for n in step.get("newly_enqueued", []):
                    if n not in seen:
                        seen.add(n)
                        node_discovery_order.append(n)
                max_depth = max(max_depth, len(step.get("queue_state", [])))
                
            elapsed_ms = (time.perf_counter_ns() - t_start) / 1_000_000.0
            record_computation_time("traversal_time", elapsed_ms)
            
            result = {
                "traversal_order": order,
                "visited_nodes": order,
                "queue_evolution": [s["queue_state"] for s in steps],
                "traversal_time_ms": elapsed_ms,
                "traversal_depth": max_depth,
                "node_discovery_order": node_discovery_order,
                "steps": steps
            }
            
        elif algo == "dfs":
            start = req.start_node or all_ids[0]
            if start not in all_ids:
                raise HTTPException(status_code=400, detail=f"Node '{start}' not in graph.")
            res = run_dfs(adj, start)
            
            order = res["order"]
            steps = res["steps"]
            max_stack = 0
            for step in steps:
                max_stack = max(max_stack, len(step.get("stack_state", [])))
                
            elapsed_ms = (time.perf_counter_ns() - t_start) / 1_000_000.0
            record_computation_time("traversal_time", elapsed_ms)
            
            result = {
                "traversal_path": order,
                "visited_sequence": order,
                "dependency_exploration": [s["stack_state"] for s in steps],
                "recursion_depth": max_stack,
                "traversal_time_ms": elapsed_ms,
                "steps": steps
            }
            
        elif algo == "topo":
            res = run_topological_sort(adj, all_ids)
            
            order = res["order"]
            steps = res["steps"]
            reasoning = [f"Processed '{step['processed_node']}', enqueued newly ready nodes: {step['newly_ready']}" for step in steps]
            
            elapsed_ms = (time.perf_counter_ns() - t_start) / 1_000_000.0
            record_computation_time("traversal_time", elapsed_ms)
            
            result = {
                "ordering": order,
                "dependency_resolution": [s["ready_queue"] for s in steps],
                "execution_sequence": [s["execution_order"] for s in steps],
                "reasoning": "\n".join(reasoning),
                "traversal_time_ms": elapsed_ms,
                "has_cycle": res["has_cycle"],
                "steps": steps
            }
        else:
            raise HTTPException(status_code=400, detail=f"Unknown algorithm '{req.algorithm}'. Use: bfs, dfs, topo.")

        return {
            "success": True,
            "architecture": req.architecture,
            "algorithm": algo,
            "graph_stats": stats,
            "result": result,
            "metric_audit": get_all_audits(req.graph_type)
        }
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Traversal error: {str(e)}")


@router.post("/graph/paths")
def get_dependency_paths(req: PathsRequest):
    """Find all dependency paths from source to destination node."""
    try:
        if req.graph_type == "dataset":
            from app.dataset_knowledge_graph.engine import get_last_dataset_graph
            ds_graph = get_last_dataset_graph()
            if not ds_graph:
                raise HTTPException(
                    status_code=400, 
                    detail="No dataset analyzed yet. Please upload and analyze a dataset first."
                )
            adj = ds_graph["adj"]
            node_ids = {n["id"] for n in ds_graph["nodes"]}
        else:
            graph = build_graph(req.architecture)
            adj = graph.adj
            node_ids = {n.id for n in graph.nodes}

        if req.source not in node_ids:
            raise HTTPException(status_code=400, detail=f"Source node '{req.source}' not found.")
        if req.destination not in node_ids:
            raise HTTPException(status_code=400, detail=f"Destination node '{req.destination}' not found.")

        result = find_all_paths(adj, req.source, req.destination)
        return {"success": True, **result}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Path analysis error: {str(e)}")


# ─── Training Endpoint ────────────────────────────────────────────────────────

@router.post("/train")
def train_model(req: TrainRequest):
    """
    Run real Perceptron or MLP training.
    CNN/RNN/LSTM/Transformer return structural-only mode notice.
    """
    try:
        result = run_simulation(
            architecture=req.architecture,
            dataset=req.dataset,
            epochs=req.epochs,
            lr=req.lr,
            batch_size=req.batch_size,
            n_hidden=req.n_hidden
        )
        return {
            "success": True, 
            **result,
            "metric_audit": get_all_audits(req.dataset)
        }

    except StructuralOnlyError as e:
        # Not an error — structural-only mode
        return {
            "success": True,
            "structural_only": True,
            "architecture": req.architecture,
            "message": str(e)
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Training error: {str(e)}")


# ─── Global DAA Explanation & Reports ──────────────────────────────────────────

@router.get("/daa/info")
def get_daa_info():
    """Global DAA Explanation Layer information payload (Section 2)."""
    return {
        "success": True,
        "algorithms": {
            "bfs": {
                "name": "Breadth First Search (BFS)",
                "purpose": "Layer-wise graph exploration",
                "why_used": "Discover shortest dependency paths and nearest feature correlations step-by-step.",
                "input": "Adjacency list, starting node ID",
                "output": "Traversal path, queue evolution log, traversal time and depth",
                "time_complexity": "O(V + E) where V is nodes count and E is edges count",
                "space_complexity": "O(V) for storing visited nodes set and tracking queue frontier",
                "impact": "Maps closest interactive feature clusters to target predictions.",
                "limitations": "Does not account for edge weights; treats all feature correlations equally."
            },
            "dfs": {
                "name": "Depth First Search (DFS)",
                "purpose": "Deep path exploratory traversal",
                "why_used": "Uncover nested correlation cascades and vertical feature-influence chains.",
                "input": "Adjacency list, starting node ID",
                "output": "Exploration path, stack trace evolution, recursion depth",
                "time_complexity": "O(V + E) where V is nodes count and E is edges count",
                "space_complexity": "O(V) for stack storage of traversal path",
                "impact": "Identifies deep downstream pathways through which input parameters propagate.",
                "limitations": "Can get trapped in long cycles if undirected relations are not correctly handled."
            },
            "topo": {
                "name": "Topological Sort (Kahn's Algorithm)",
                "purpose": "Directed acyclic graph sequencing",
                "why_used": "Establish exact execution sequence mapping dependency resolution order.",
                "input": "Adjacency list, complete list of node IDs",
                "output": "Linear computation ordering, ready queue progression, dependency reasoning",
                "time_complexity": "O(V + E) where V is nodes count and E is edges count",
                "space_complexity": "O(V) for tracking node in-degrees and ready queue",
                "impact": "Validates model feedforward propagation layers order based on structural dataset dependencies.",
                "limitations": "Requires a Directed Acyclic Graph (DAG); fails if cyclic connections exist."
            },
            "heap": {
                "name": "Priority Queue / Heap Operations",
                "purpose": "Greedy priority ranking selection",
                "why_used": "Perform deterministic ranking of neural architectures by suitability score using max-heap.",
                "input": "Unsorted list of suitability score dicts",
                "output": "Deterministic sorted ranking list of model candidates",
                "time_complexity": "O(N log N) where N is the number of architectures",
                "space_complexity": "O(N) for binary heap tree representation",
                "impact": "Ensures that architecture recommendations are processed with strict mathematical priority.",
                "limitations": "Ties must be broken using auxiliary rules (e.g. alphabetical architecture sorting)."
            },
            "dp": {
                "name": "Dynamic Programming (Memoization Cache)",
                "purpose": "Subproblem solution caching and reuse",
                "why_used": "Cache sample backpropagation gradients to avoid redundant backward pass operations.",
                "input": "Sample index, computed node output deltas",
                "output": "Cached gradient mapping, hits/misses, computation reduction ratio",
                "time_complexity": "O(1) cache lookup and insertion time complexity",
                "space_complexity": "O(N) where N is dataset samples cached in epoch",
                "impact": "Saves training runtime by bypassing redundant derivative calculations.",
                "limitations": "Requires exact cache key matches; invalidated every epoch to avoid staleness."
            },
            "divide_and_conquer": {
                "name": "Divide and Conquer (Mini-batch Partition)",
                "purpose": "Batch subproblem dividing and aggregation",
                "why_used": "Partition dataset samples into mini-batches, compute gradients, and aggregate parameters.",
                "input": "Dataset matrices X and y, mini-batch size",
                "output": "Sub-batches divisions, aggregation gradient weights, loss updates",
                "time_complexity": "O(N) divided into batches of size B",
                "space_complexity": "O(B) auxiliary storage for batch gradient aggregation",
                "impact": "Stabilizes gradient update steps and allows parallel optimization.",
                "limitations": "Large batch sizes can over-smooth optimization paths, missing sharp local minima."
            }
        }
    }


@router.get("/report/dataset-intelligence")
def get_dataset_intelligence_report():
    """Generates the downloadable intelligence report markdown file."""
    from app.dataset_knowledge_graph.engine import get_last_dataset_graph, get_last_dataset_profile
    from app.report_generator.intelligence_report import compile_dataset_intelligence_report
    from app.architecture_recommender.recommender import get_recommendations
    
    ds_graph = get_last_dataset_graph()
    if not ds_graph:
        raise HTTPException(
            status_code=400, 
            detail="No dataset analyzed yet. Please upload and analyze a dataset first."
        )
        
    profile = get_last_dataset_profile() or ds_graph.get("profile", {})
    if not profile:
        profile = {
            "general_stats": {
                "num_rows": ds_graph["stats"].get("num_nodes", 10),
                "num_cols": ds_graph["stats"].get("num_nodes", 10),
                "target_column": next((n["label"] for n in ds_graph["nodes"] if n["node_type"] == "output"), "target"),
                "num_images": 100, "num_records": 100, "classes": ["Class 0", "Class 1"]
            },
            "quality_report": {
                "missing_percentage": 0.0,
                "sparsity_percentage": ds_graph["stats"].get("density", 0.0) * 100,
                "imbalance_severity": "Balanced"
            },
            "dataset_graph": ds_graph
        }
        
    detected_type = ds_graph.get("detected_type", "Tabular")
    recs = get_recommendations(detected_type, profile)
    report_md = compile_dataset_intelligence_report(detected_type, profile, recs)
    
    return Response(
        content=report_md,
        media_type="text/markdown",
        headers={"Content-Disposition": "attachment; filename=dataset_intelligence_report.md"}
    )


# ─── New Diagnostics & Telemetry Endpoints (Part 2) ──────────────────────────

@router.get("/optimizer/recommend")
def get_optimizer_recommendation():
    """Returns optimizer recommendations based on the active dataset's profile."""
    from app.dataset_knowledge_graph.engine import get_last_dataset_profile
    from app.optimizer_recommender.recommender import recommend_optimizer
    
    profile = get_last_dataset_profile()
    if not profile:
        # Fallback profile for initial dashboard state before upload
        profile = {
            "general_stats": {"num_rows": 150, "num_features": 4},
            "quality_report": {"missing_percentage": 0.0, "sparsity_percentage": 0.0, "imbalance_severity": "Balanced"},
            "dataset_graph": {"detected_type": "Tabular", "stats": {"density": 0.25}}
        }
    
    recs = recommend_optimizer(profile)
    return {"success": True, "recommendation": recs}


@router.get("/complexity/compare")
def get_complexity_comparison():
    """Returns computational and parameter complexity analysis for all 6 architectures."""
    from app.dataset_knowledge_graph.engine import get_last_dataset_profile
    from app.complexity_analysis.engine import compute_complexity_analysis
    
    profile = get_last_dataset_profile()
    if profile:
        g_stats = profile.get("general_stats", {})
        detected_type = profile.get("dataset_graph", {}).get("detected_type", "Tabular")
        
        if detected_type == "Image":
            n_samples = g_stats.get("num_images", 100)
            n_features = 10000
        elif detected_type == "Text":
            n_samples = g_stats.get("num_records", 100)
            n_features = profile.get("vocab_stats", {}).get("vocab_size", 100)
        else:
            n_samples = g_stats.get("num_rows", 150)
            n_features = g_stats.get("num_features", 4)
        n_classes = len(profile.get("general_stats", {}).get("classes", [0, 1]))
    else:
        # Fallback values
        n_features = 4
        n_classes = 3
        n_samples = 150
        
    complexity = compute_complexity_analysis(n_features, n_classes, n_samples)
    return {"success": True, "complexity": complexity}


@router.get("/stress-test/run")
def run_stress_tests():
    """Triggers the backend stress testing suite and returns execution metrics."""
    from app.stress_testing.suite import run_stress_test_suite
    try:
        report = run_stress_test_suite()
        return {"success": True, "report": report}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Stress testing failed: {str(e)}")


@router.get("/report/final")
def download_final_report():
    """Compiles and triggers download for the final comprehensive system integration report."""
    from app.dataset_knowledge_graph.engine import get_last_dataset_profile, get_last_dataset_graph
    from app.architecture_recommender.recommender import get_recommendations
    from app.optimizer_recommender.recommender import recommend_optimizer
    from app.complexity_analysis.engine import compute_complexity_analysis
    from app.report_generator.final_report import compile_final_comprehensive_report
    
    ds_graph = get_last_dataset_graph()
    profile = get_last_dataset_profile()
    
    if not ds_graph or not profile:
        raise HTTPException(
            status_code=400,
            detail="No dataset analyzed yet. Please upload a dataset to generate a final report."
        )
        
    detected_type = ds_graph.get("detected_type", "Tabular")
    recs = get_recommendations(detected_type, profile)
    opt_rec = recommend_optimizer(profile)
    
    g_stats = profile.get("general_stats", {})
    if detected_type == "Image":
        n_samples = g_stats.get("num_images", 100)
        n_features = 10000
    elif detected_type == "Text":
        n_samples = g_stats.get("num_records", 100)
        n_features = profile.get("vocab_stats", {}).get("vocab_size", 100)
    else:
        n_samples = g_stats.get("num_rows", 150)
        n_features = g_stats.get("num_features", 4)
    n_classes = len(profile.get("general_stats", {}).get("classes", [0, 1]))
    
    complexity_details = compute_complexity_analysis(n_features, n_classes, n_samples)
    
    report_md = compile_final_comprehensive_report(
        detected_type=detected_type,
        profile=profile,
        recs=recs,
        opt_rec=opt_rec,
        complexity_details=complexity_details
    )
    
    return Response(
        content=report_md,
        media_type="text/markdown",
        headers={"Content-Disposition": "attachment; filename=final_comprehensive_report.md"}
    )

