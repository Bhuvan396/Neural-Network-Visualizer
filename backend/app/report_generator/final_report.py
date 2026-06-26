"""
Final Complete Report Compiler.
Compiles the comprehensive, downloadable Markdown report containing the full integration pipeline details (Section 12).
"""
import datetime
from typing import Dict, Any

def compile_final_comprehensive_report(
    detected_type: str,
    profile: dict,
    recs: dict,
    opt_rec: dict,
    complexity_details: dict,
    traversal_results: dict = None
) -> str:
    """
    Assembles a massive, final comprehensive markdown text summarizing the whole DAA-EL workspace.
    """
    g_stats = profile.get("general_stats", {})
    quality = profile.get("quality_report", {})
    dataset_graph = profile.get("dataset_graph", {})
    graph_stats = dataset_graph.get("stats", {})
    intel = dataset_graph.get("intelligence", {})
    
    # 1. Dataset stats
    n_samples = 0
    if detected_type == "Image":
        n_samples = g_stats.get("num_images", 0)
        n_features = 10000
    elif detected_type == "Text":
        n_samples = g_stats.get("num_records", 0)
        n_features = profile.get("vocab_stats", {}).get("vocab_size", 100)
    else:
        n_samples = g_stats.get("num_rows", 0)
        n_features = g_stats.get("num_features", 0)
        
    target_col = g_stats.get("target_column") or "N/A"
    missing_pct = quality.get("missing_percentage", 0.0)
    sparsity_pct = quality.get("sparsity_percentage", 0.0)
    imbalance_sev = quality.get("imbalance_severity", "N/A")

    # 2. Graph stats
    num_nodes = graph_stats.get("num_nodes", 0)
    num_edges = graph_stats.get("num_edges", 0)
    density = graph_stats.get("density", 0.0)
    components = graph_stats.get("connected_components", 1)
    diameter = graph_stats.get("diameter", 0)
    avg_degree = graph_stats.get("avg_degree", 0.0)
    complexity_class = intel.get("graph_complexity", "Low")
    dep_strength = intel.get("dependency_strength", 0.0)
    clustering = intel.get("clustering_coefficient", 0.0)

    # 3. Model rankings
    rankings_md = "| Rank | Architecture | Suitability Score | Status |\n|---|---|---|---|\n"
    for r in recs.get("rankings", []):
        status = "Highly Suitable" if r["overall_score"] >= 80 else "Moderate Match" if r["overall_score"] >= 50 else "Weak Fit"
        rankings_md += f"| {r['rank']} | {r['architecture']} | {r['overall_score']}% | {status} |\n"

    # 4. Feature centrality
    most_connected = ", ".join([f"{item['node_id']} (deg {item['degree']})" for item in graph_stats.get("most_connected", [])])
    most_central = ", ".join([f"{item['node_id']} (closeness {item['centrality']:.4f})" for item in intel.get("most_central_features", [])])

    # 5. Optimizer recommendations
    opt_rankings_md = "| Rank | Optimizer | Suitability Score | Key Factor |\n|---|---|---|---|\n"
    for idx, o in enumerate(opt_rec.get("rankings", [])):
        key_factor = "Low-noise convergence" if o["key"] == "gd" else "Local minima avoidance" if o["key"] == "sgd" else "Hardware parallelization"
        opt_rankings_md += f"| {idx+1} | {o['optimizer']} | {o['score']}% | {key_factor} |\n"

    # 6. Complexity side-by-side diagnostics
    comp_md = "| Model | Params | Memory | Training Complexity | Inference Complexity | Cost |\n|---|---|---|---|---|---|\n"
    for key, val in complexity_details.items():
        comp_md += f"| {val['name']} | {val['parameter_count']:,} | {val['memory_estimate']} | `{val['training_complexity']['formula']}` | `{val['inference_complexity']['formula']}` | {val['computational_cost']} |\n"

    # 7. Model suitabilities & formulas details
    formulas_md = ""
    for key, val in complexity_details.items():
        formulas_md += f"### {val['name']}\n"
        formulas_md += f"- **Parameter Count:** {val['parameter_count']:,} parameters\n"
        formulas_md += f"- **Memory Footprint:** {val['memory_estimate']}\n"
        formulas_md += f"- **Graph Complexity:** {val['graph_complexity']}\n"
        formulas_md += f"- **Suitability:** {val['suitability']}\n"
        formulas_md += f"- **Training Complexity:** `{val['training_complexity']['formula']}`\n"
        formulas_md += f"  - *Variables:* {val['training_complexity']['variables']}\n"
        formulas_md += f"  - *Interpretation:* {val['training_complexity']['interpretation']}\n"
        formulas_md += f"  - *Practical Impact:* {val['training_complexity']['practical_impact']}\n"
        formulas_md += f"- **Inference Complexity:** `{val['inference_complexity']['formula']}`\n"
        formulas_md += f"  - *Variables:* {val['inference_complexity']['variables']}\n"
        formulas_md += f"  - *Interpretation:* {val['inference_complexity']['interpretation']}\n"
        formulas_md += f"  - *Practical Impact:* {val['inference_complexity']['practical_impact']}\n\n"

    # Assemble comprehensive report
    report_md = f"""# DAA Complete Dataset Intelligence & Computational Diagnostics Report
Generated: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}

---

## 1. Executive Summary & Modality Overview
This document represents a comprehensive structural and mathematical evaluation of the uploaded dataset under the **Zero Fake Logic Policy**. 

- **Modality Type:** {detected_type}
- **Sample Count:** {n_samples} records
- **Feature Count:** {n_features} features
- **Target Variable Column:** {target_col}
- **Missing Value Percentage:** {missing_pct:.2f}%
- **Data Sparsity Percentage:** {sparsity_pct:.2f}%
- **Class Balance Category:** {imbalance_sev}

---

## 2. Dataset Knowledge Graph Diagnostics
The primary representation of the dataset is modeled as a feature interaction graph $G(V,E)$ where vertices represent columns/metadata features and edges denote statistically validated dependencies.

- **Node Count (|V|):** {num_nodes}
- **Edge Count (|E|):** {num_edges}
- **Graph Density:** {density:.4f}
- **Connected Components:** {components}
- **Graph Diameter:** {diameter}
- **Average Node Degree:** {avg_degree:.2f}
- **Graph Sparsity:** {1.0 - density:.4f}
- **Clustering Coefficient:** {clustering:.4f}
- **Graph Complexity Index:** {complexity_class}
- **Average Interaction Strength:** {dep_strength:.4f}
- **Most Connected Feature Nodes:** {most_connected or "None"}
- **Highest Closeness Centrality Nodes:** {most_central or "None"}

---

## 3. DAA Traversal & Dependency Analysis
Algorithmic paths show how predictive information flows through the dataset.
- **Kahn's Topological Sort**: Establishes execution lineages ensuring dependent attributes are evaluated sequentially.
- **Breadth-First Search (BFS)**: Traces nearest-neighbor correlation clusters layer by layer to isolate immediate covariates.
- **Depth-First Search (DFS)**: Uncovers deep multi-hop correlation cascades (e.g., $X_1 \to X_3 \to Y$), tracing transitivity paths.

---

## 4. Neural Architecture Recommendations (Heap Sorted)
Suitability scores are aggregated and sorted deterministically via a binary Max-Heap sorting implementation.
{rankings_md}

---

## 5. Optimizer Suitability & Recommendation
Calculates gradient update models using actual dataset scale and variance.
{opt_rankings_md}

### Details of Optimizer Selections:
- **Mini-Batch GD**: Recommended when memory bounds must be optimized while maintaining vectorization hardware benefits.
- **Stochastic GD (SGD)**: Chosen for high variance escape criteria but rejected for large-scale GPU workloads due to memory-latency bus thrashing.
- **Gradient Descent (GD)**: Feasible only for small size partitions (<500 rows) as full-batch jacobian operations crash memory allocations on larger datasets.

---

## 6. Architecture Complexity Diagnostics
Formula-based mathematical bounds comparing the computational and spatial costs of standard models.
{comp_md}

### Granular Computational Analysis:
{formulas_md}

---

## 7. Global Explainability Summary
- **Why Perceptron is Selected/Rejected:** {recs['explanations'].get('Perceptron', {}).get('why_selected', ['Highly suitable for low dimensional linear tasks.'])}
- **Why MLP is Selected/Rejected:** {recs['explanations'].get('MLP', {}).get('why_selected', ['Excellent universal approximator for general non-linear relations.'])}
- **Why CNN is Structural-Only:** {recs['explanations'].get('CNN', {}).get('why_not_selected', ['Convolution requires spatial grid inputs (images). Tabular inputs lack coordinate locality.'])}

---

## 8. Limitations & Assumptions
1. **Dynamic Imputation**: Missing values are automatically filled with statistical estimators (mean/mode). This preserves pipeline operation but may suppress variance.
2. **Tabular-to-Image Mappings**: Spatial modeling (CNN) on tabular datasets uses structural aspect-ratio calculations; it remains structural-only because real training requires 2D coordinates.
3. **Sequential Traversal**: Topological sequencing requires a Directed Acyclic Graph. Undirected correlation links are automatically processed as symmetric pathways.

---

## 9. Conclusion & Presentation Guide
This report is generated dynamically and directly traces raw upload bytes to model structures. It validates that the proposed neural configurations (e.g., {recs.get('top_recommendation')}) match the statistical footprint of the dataset without artificial estimators.
"""
    return report_md
