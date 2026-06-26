"""
Dataset Intelligence Report Generator.
Compiles a downloadable, comprehensive Markdown report (Section 3).
"""
import datetime
from typing import Dict, Any

def compile_dataset_intelligence_report(
    detected_type: str,
    profile: dict,
    recommendations: dict
) -> str:
    """
    Assembles a detailed Markdown report with statistics, DAA runs, feature rankings,
    and explainable neural recommendations.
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
    complexity = intel.get("graph_complexity", "Low")
    dep_strength = intel.get("dependency_strength", 0.0)
    clustering = intel.get("clustering_coefficient", 0.0)

    # 3. Model rankings
    rankings_md = "| Rank | Architecture | Suitability Score | Status |\n|---|---|---|---|\n"
    for r in recommendations.get("rankings", []):
        status = "Highly Suitable" if r["overall_score"] >= 80 else "Moderate Match" if r["overall_score"] >= 50 else "Weak Fit"
        rankings_md += f"| {r['rank']} | {r['architecture']} | {r['overall_score']}% | {status} |\n"

    # 4. Feature connectivity & centrality rankings
    most_connected = ", ".join([f"{item['node_id']} (deg {item['degree']})" for item in graph_stats.get("most_connected", [])])
    least_connected = ", ".join([f"{item['node_id']} (deg {item['degree']})" for item in graph_stats.get("least_connected", [])])
    most_central = ", ".join([f"{item['node_id']} (closeness {item['centrality']:.4f})" for item in intel.get("most_central_features", [])])

    # 5. Explanations evidence
    evidence_md = ""
    for arch, expl in recommendations.get("explanations", {}).items():
        evidence_md += f"### {arch}\n"
        evidence_md += f"**Why Selected / Suitability:**\n"
        for sel in expl.get("why_selected", []):
            evidence_md += f"- {sel}\n"
        if not expl.get("why_selected"):
            evidence_md += f"- Lower priority match than top recommendation.\n"
            
        evidence_md += f"\n**Why Rejected / Rejection Reasons:**\n"
        for rej in expl.get("why_not_selected", []):
            evidence_md += f"- {rej}\n"
        if not expl.get("why_not_selected"):
            evidence_md += f"- None (achieved optimal matching score).\n"
            
        evidence_md += f"\n**Supporting Evidence:**\n"
        evidence_md += f"- Metrics: " + ", ".join(expl.get("supporting_metrics", [])) + "\n"
        evidence_md += f"- Graph: " + ", ".join(expl.get("supporting_graph_evidence", [])) + "\n"
        evidence_md += f"- Dataset: " + ", ".join(expl.get("supporting_dataset_evidence", [])) + "\n"
        evidence_md += f"- DAA Traversal: " + ", ".join(expl.get("supporting_daa_evidence", [])) + "\n\n"

    # Assemble report
    report_md = f"""# DAA Explainable Dataset Intelligence Report
Generated: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}

---

## 1. Dataset Overview & Summary
- **Modality Type:** {detected_type}
- **Sample Count:** {n_samples} records
- **Feature Count:** {n_features} features
- **Target Variable Column:** {target_col}
- **Missing Value Percentage:** {missing_pct:.2f}%
- **Data Sparsity Percentage:** {sparsity_pct:.2f}%
- **Target Class Balance:** {imbalance_sev}

---

## 2. Dataset Knowledge Graph Statistics
- **Node Count (|V|):** {num_nodes}
- **Edge Count (|E|):** {num_edges}
- **Graph Density:** {density:.4f}
- **Connected Components:** {components}
- **Graph Diameter:** {diameter}
- **Average Node Degree:** {avg_degree:.2f}
- **Graph Sparsity:** {1.0 - density:.4f}
- **Clustering Coefficient:** {clustering:.4f}

---

## 3. Dataset Intelligence & Feature Rankings
- **Graph Structural Complexity:** {complexity}
- **Average Dependency Strength:** {dep_strength:.4f}
- **Most Connected Feature Nodes:** {most_connected or "None"}
- **Least Connected Feature Nodes:** {least_connected or "None"}
- **Highest Closeness Centrality Nodes:** {most_central or "None"}

---

## 4. DAA Traversal & Dependency Analysis
- **Connectivity Mapping:** The DAA connected components explorer partitioned the dataset graph into {components} subgraph(s).
- **Shortest Path Reachability:** Closeness centrality identifies {most_central or "N/A"} as the core hubs.
- **Dependency Paths:** Strong target dependency edges indicate direct information flow paths to prediction logits.

---

## 5. Neural Architecture Recommendation Rankings
{rankings_md}

---

## 6. Segmented Suitability & Explainability Evidence
{evidence_md}

---

## 7. Metric Audit Trail Lineage
- **Graph Statistics Lineage:** Source: `app/dataset_knowledge_graph/engine.py` (Traceability: `engine.build_dataset_knowledge_graph`). Formula: Pure graph theory math (closeness centrality, Kahn's topo). Confidence: High.
- **Recommendation Scoring Lineage:** Source: `app/ranking_engine/ranking.py` (Traceability: `ranking.rank_architectures`). Formula: Custom Max-Heap sorting algorithm. Confidence: Medium.
- **Data Quality Lineage:** Source: `app/dataset_profiler/profiler.py`. Formula: Missing value counters & Shannon entropy class distribution checks. Confidence: High.
"""
    return report_md
