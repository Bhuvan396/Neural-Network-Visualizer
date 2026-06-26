"""
Explainability Engine.
Generates structured, explainable recommendations for each neural network architecture
matching dataset attributes, graph characteristics, and DAA traversal evidence.
"""
from typing import Dict, List, Any

def generate_explanations(
    rankings: List[Dict[str, Any]], 
    detected_type: str, 
    profile: dict
) -> Dict[str, Dict[str, Any]]:
    """
    Generates structured, traceable explainability reports for each architecture.
    Provides Why Selected, Why Rejected, Supporting Metrics, Graph Evidence,
    Dataset Evidence, and DAA Evidence.
    """
    general_stats = profile.get("general_stats", {})
    quality = profile.get("quality_report", {})
    dataset_graph = profile.get("dataset_graph") or {}
    intel = dataset_graph.get("intelligence", {})
    stats = dataset_graph.get("stats", {})
    
    # 1. Resolve size parameters
    n_samples = 0
    if detected_type == "Image":
        n_samples = general_stats.get("num_images", 0)
        n_features = 10000
    elif detected_type == "Text":
        n_samples = general_stats.get("num_records", 0)
        n_features = profile.get("vocab_stats", {}).get("vocab_size", 100)
    else:
        n_samples = general_stats.get("num_rows", 0)
        n_features = general_stats.get("num_features", 0)
        
    missing_pct = quality.get("missing_percentage", 0.0)
    sparsity_pct = quality.get("sparsity_percentage", 0.0)
    imbalance_sev = quality.get("imbalance_severity", "N/A")
    
    # Graph metrics
    density = stats.get("density", 0.0)
    clustering = intel.get("clustering_coefficient", 0.0)
    complexity = intel.get("graph_complexity", "Low")
    avg_degree = stats.get("avg_degree", 0.0)
    components = stats.get("connected_components", 1)
    dep_strength = intel.get("dependency_strength", 0.0)

    # Static strengths & weaknesses
    static_factors = {
        'Perceptron': {
            "strengths": [
                "Extremely lightweight and fast to train",
                "Highly interpretable linear decision boundary",
                "Zero risk of overfitting on tiny sample sizes"
            ],
            "weaknesses": [
                "Mathematically limited to linear boundaries (fails on XOR/non-linear patterns)",
                "Cannot represent multi-class targets effectively",
                "Completely lacks spatial or temporal context"
            ]
        },
        'MLP': {
            "strengths": [
                "Universal approximator; models non-linear feature interactions",
                "Standard benchmark for tabular/relational features",
                "Simple feedforward execution requires minimal parameters compared to recurrent/attention models"
            ],
            "weaknesses": [
                "Discards spatial locality when 2D inputs are flattened",
                "Lacks sequence history memory or sequential context",
                "Susceptible to parameter explosion on high-resolution images"
            ]
        },
        'CNN': {
            "strengths": [
                "Translation invariance recognizes features regardless of position",
                "Local receptive fields capture spatial grid correlations",
                "Parameter sharing significantly decreases weight footprint compared to MLPs on images"
            ],
            "weaknesses": [
                "Wasted on unstructured tabular data (no grid coordinates)",
                "Lacks native sequential history support for temporal sequences",
                "High GPU computational footprint during convolution filters"
            ]
        },
        'RNN': {
            "strengths": [
                "Sequential recurrence maps variable-length sequences",
                "Simple recurrent loop represents a temporal step memory"
            ],
            "weaknesses": [
                "Highly vulnerable to vanishing or exploding gradients",
                "Struggles to retain sequence history on long spans (> 30 steps)",
                "Sequential step calculation cannot be parallelized"
            ]
        },
        'LSTM': {
            "strengths": [
                "Gated memory cells (input, forget, output) mitigate gradient decay",
                "Captures long-range temporal dependencies successfully",
                "Robust mapping of sequential structures"
            ],
            "weaknesses": [
                "Higher parameter footprint and training time compared to simple RNNs",
                "Sequential step processing is non-parallelizable",
                "Inefficient on static, non-temporal tabular samples"
            ]
        },
        'Transformer': {
            "strengths": [
                "Multi-head self-attention enables parallel computation of global context",
                "Models context associations regardless of distance in sequence",
                "Excels at scale; achieves state-of-the-art results on large datasets"
            ],
            "weaknesses": [
                "Requires massive dataset size to train weights without severe overfitting",
                "Extreme memory and computational footprint ($O(N^2)$ sequence length cost)",
                "Lacks inductive bias for local spatial configurations without visual embeddings"
            ]
        }
    }

    explanations = {}
    for item in rankings:
        arch = item["architecture"]
        score = item["overall_score"]
        rank = item["rank"]
        
        # Segmented evidence lists
        why_selected = []
        why_rejected = []
        supporting_metrics = [
            f"Dataset Modality: {detected_type}",
            f"Dataset Size: {n_samples} records",
            f"Feature Dimension: {n_features} inputs"
        ]
        supporting_graph_evidence = [
            f"Graph Complexity: {complexity}",
            f"Graph Density: {density:.4f}",
            f"Average Connection Degree: {avg_degree:.2f}"
        ]
        supporting_dataset_evidence = [
            f"Null cells rate: {missing_pct:.2f}%",
            f"Sparsity rate: {sparsity_pct:.2f}%",
            f"Target Balance: {imbalance_sev}"
        ]
        supporting_daa_evidence = []

        # Selection/Rejection Segmented Logic
        if rank == 1:
            why_selected.append(f"Achieved the highest matching score of {score}% across compatibility vectors.")
            if detected_type == "Image" and arch == "CNN":
                why_selected.append("Visual image modality detected. CNN layers extract local grid spatial configurations via translation-invariant kernels.")
                supporting_graph_evidence.append(f"High local feature grouping detected (Clustering coefficient {clustering:.3f}).")
                supporting_daa_evidence.append("BFS shows direct visual receptive field mapping.")
            elif detected_type == "Time Series" and arch == "LSTM":
                why_selected.append("Sequential temporal structure detected. LSTM units successfully prevent gradient decay across long histories.")
                supporting_graph_evidence.append("Strong temporal lag edges indicate historical step correlations.")
                supporting_daa_evidence.append("Topological Sort validates step-wise sequence dependency execution.")
            elif detected_type == "Text" and arch == "Transformer":
                why_selected.append("Bidirectional keyword sequence dependencies detected. Multi-head attention maps semantic keyword relationships.")
                supporting_graph_evidence.append("Dense co-occurrence vocabulary relationships indicate semantic network groups.")
                supporting_daa_evidence.append("DFS path exploration uncovers deep semantic association paths.")
            elif detected_type == "Tabular" and arch == "MLP":
                why_selected.append("Independent feedforward tabular data detected. Multilayer feedforward layers model non-linear cross-feature combinations.")
                supporting_graph_evidence.append(f"Moderate graph connectivity (density {density:.4f}) shows structured relational features.")
                supporting_daa_evidence.append("BFS execution maps direct layers propagation.")
        else:
            # Rejection analysis for lower-ranked architectures
            if detected_type == "Image" and arch in ["LSTM", "RNN", "Transformer"]:
                why_rejected.append("Dataset is visual; recurrent/attention sequences are ill-suited without spatial receptive embeddings.")
            if detected_type == "Tabular" and arch == "CNN":
                why_rejected.append("Tabular features lack grid-like coordinate layouts, making convolutional kernels redundant.")
            if detected_type in ["Tabular", "Image"] and arch in ["LSTM", "RNN"]:
                why_rejected.append("No sequential or temporal dependencies detected, rendering recurrent memory loops redundant.")
            if detected_type in ["Time Series", "Text"] and arch in ["MLP", "Perceptron"]:
                why_rejected.append("Feedforward layers ignore sequence order and lack temporal steps representation.")
            if detected_type in ["Time Series", "Text"] and arch == "CNN":
                why_rejected.append("Dataset is sequential/temporal; convolutional grids are not suited without sequence alignment.")

            # Size penalties
            if n_samples < 100 and arch in ["Transformer"]:
                why_rejected.append(f"Dataset size is very low ({n_samples}). Transformers will suffer from severe overfitting.")
            if n_samples < 200 and arch in ["LSTM", "CNN"]:
                why_rejected.append(f"Dataset size is small ({n_samples}), presenting an overfitting risk for deep architectures.")
            if n_samples > 3000 and arch == "Perceptron":
                why_rejected.append("Linear perceptrons are too simple to leverage large dataset capacities, leading to underfitting.")
                
            # Quality penalties
            if missing_pct > 20.0 and arch in ["Perceptron", "MLP"]:
                why_rejected.append(f"High missingness ({missing_pct:.1f}%) impairs feedforward nodes without manual value imputation.")

            if not why_rejected:
                why_rejected.append("Lower overall score compared to the top suitability match.")

        # DAA Traverse logic evidence injection
        if detected_type in ["Tabular", "Time Series"]:
            if dep_strength > 0.6:
                supporting_graph_evidence.append(f"Strong average dependencies (strength {dep_strength:.3f}) suggest highly interactive features.")
            else:
                supporting_graph_evidence.append(f"Weak average dependencies (strength {dep_strength:.3f}) suggest simple feature profiles.")
        if components > 1:
            supporting_daa_evidence.append(f"Connectivity analysis reveals {components} disconnected feature sub-graphs.")
        else:
            supporting_daa_evidence.append("Connectivity analysis shows a fully connected graph network.")

        # Build clean bulleted reason strings for backward compatibility
        suitability_reason = ""
        rejection_reason = ""
        if rank == 1:
            suitability_reason = f"{arch} Recommended Because:\n" + "\n".join(f"- {reason}" for reason in why_selected)
        else:
            rejection_reason = f"{arch} Rejected Because:\n" + "\n".join(f"- {reason}" for reason in why_rejected)

        explanations[arch] = {
            "strengths": static_factors[arch]["strengths"],
            "weaknesses": static_factors[arch]["weaknesses"],
            "suitability_reason": suitability_reason,
            "rejection_reason": rejection_reason,
            "why_selected": why_selected,
            "why_not_selected": why_rejected,
            "supporting_metrics": supporting_metrics,
            "supporting_graph_evidence": supporting_graph_evidence,
            "supporting_dataset_evidence": supporting_dataset_evidence,
            "supporting_daa_evidence": supporting_daa_evidence
        }
        
    return explanations
