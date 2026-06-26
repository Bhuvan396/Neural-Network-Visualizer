"""
Optimizer Recommendation Engine.
Calculates suitability scores for Gradient Descent (GD), Stochastic Gradient Descent (SGD),
and Mini-Batch Gradient Descent (Mini-Batch GD) based on actual dataset and training characteristics.
"""
from typing import Dict, Any, List

def recommend_optimizer(profile: dict, dataset_name: str = "custom") -> dict:
    """
    Computes recommendation rankings and granular explanations for gradient-based optimizers.
    """
    g_stats = profile.get("general_stats", {})
    
    # 1. Resolve inputs
    # Tabular vs Text vs Image
    num_rows = g_stats.get("num_rows", 100)
    num_features = g_stats.get("num_features", 4)
    detected_type = profile.get("dataset_graph", {}).get("detected_type", "Tabular")
    
    if detected_type == "Image":
        num_rows = g_stats.get("num_images", 100)
        num_features = 10000
    elif detected_type == "Text":
        num_rows = g_stats.get("num_records", 100)
        num_features = profile.get("vocab_stats", {}).get("vocab_size", 100)
        
    graph_complexity = profile.get("dataset_graph", {}).get("stats", {}).get("density", 0.1)
    
    # 2. Derive constraints and characteristics
    # Size
    size_category = "Small" if num_rows < 500 else "Medium" if num_rows < 5000 else "Large"
    # Memory Constraints
    memory_constraint = "Low" if num_rows * num_features < 50000 else "Medium" if num_rows * num_features < 1000000 else "High"
    # Gradient Variance (estimate based on data sparsity/imbalance)
    imbalance_sev = profile.get("quality_report", {}).get("imbalance_severity", "Balanced")
    sparsity = profile.get("quality_report", {}).get("sparsity_percentage", 0.0) / 100.0
    
    gradient_variance = "High" if imbalance_sev in ["Severe", "Moderate"] or sparsity > 0.5 else "Moderate" if size_category == "Large" else "Low"
    # Computational Cost
    comp_cost = "Low" if size_category == "Small" and num_features < 20 else "Medium" if size_category == "Medium" else "High"
    
    # 3. Score calculation
    scores = {"gd": 50, "sgd": 50, "mini_batch": 50}
    
    # Size rules
    if size_category == "Small":
        scores["gd"] += 35      # Fits in memory, exact updates
        scores["sgd"] += 10     # Overkill/noisy for tiny data
        scores["mini_batch"] += 15
    elif size_category == "Medium":
        scores["gd"] += 10      # Slow updates
        scores["sgd"] += 20
        scores["mini_batch"] += 35 # Best compromise
    else:  # Large
        scores["gd"] -= 30      # Out of memory risk, extremely slow
        scores["sgd"] += 25     # Fast, but noisy
        scores["mini_batch"] += 45 # Standard for large scale
        
    # Feature rules
    if num_features > 100:
        scores["gd"] -= 15      # High dimension full-batch is slow
        scores["mini_batch"] += 10
        
    # Gradient Variance rules
    if gradient_variance == "High":
        # SGD noise helps escape saddle points/local minima
        scores["sgd"] += 15
        scores["mini_batch"] += 10
        scores["gd"] -= 10
        
    # Cap scores at 100 and floor at 10
    for opt in scores:
        scores[opt] = max(10, min(100, scores[opt]))
        
    # Sort recommendations
    rankings = sorted(
        [
            {"optimizer": "Mini-Batch Gradient Descent", "score": scores["mini_batch"], "key": "mini_batch"},
            {"optimizer": "Stochastic Gradient Descent (SGD)", "score": scores["sgd"], "key": "sgd"},
            {"optimizer": "Gradient Descent (GD)", "score": scores["gd"], "key": "gd"}
        ],
        key=lambda x: x["score"],
        reverse=True
    )
    
    top_opt = rankings[0]["optimizer"]
    top_key = rankings[0]["key"]
    
    # 4. Generate Explainability details
    explanations = {
        "gd": {
            "advantages": [
                "Deterministic convergence path with zero gradient noise",
                "Guaranteed to find local/global minima for convex loss surfaces",
                "Highly efficient implementation with vectorized matrix multiplications"
            ],
            "limitations": [
                "Extremely high memory consumption since it processes all samples at once",
                "Prone to getting trapped in shallow local minima or saddle points",
                "Computationally expensive updates per step on large datasets"
            ],
            "expected_behavior": "Smooth, monotonic decay of training loss. Takes fewer, more precise steps but each step takes longer.",
            "complexity": "O(N * D) per iteration where N is sample count and D is feature dimension.",
            "memory_usage": "O(N * D) memory storage to keep the entire activation matrix in cache."
        },
        "sgd": {
            "advantages": [
                "Extremely low memory footprint as it processes only 1 sample at a time",
                "Stochastic noise helps escape local minima and saddle points",
                "Performs updates instantly, making it viable for online streaming data"
            ],
            "limitations": [
                "High gradient variance causes noisy training loops that fluctuate near convergence",
                "Vectorization hardware acceleration (GPUs/CPUs) is poorly utilized at batch size 1",
                "Requires careful, decaying learning rate schedules to settle down"
            ],
            "expected_behavior": "Highly erratic training curves with frequent spikes. Fast per-epoch runtime but takes many epochs to reach optimal states.",
            "complexity": "O(D) per update step, running N updates per epoch.",
            "memory_usage": "O(D) auxiliary space. Minimal memory footprint."
        },
        "mini_batch": {
            "advantages": [
                "Balances vectorization benefits (hardware speed) with stochastic regularizing noise",
                "Significantly more stable gradient path than pure SGD",
                "Highly tunable via batch size parameter B to balance speed and stability"
            ],
            "limitations": [
                "Adds batch size as an extra hyperparameter that requires tuning",
                "Requires shuffling overhead each epoch to maintain random distribution"
            ],
            "expected_behavior": "Relatively smooth loss decay with moderate local fluctuations. Best overall convergence speed and hardware optimization.",
            "complexity": "O(B * D) per step, running N/B steps per epoch where B is batch size.",
            "memory_usage": "O(B * D) memory storage for batch activations, completely configurable."
        }
    }
    
    # Build reasons why selected / why rejected
    reasons = {}
    for key in ["gd", "sgd", "mini_batch"]:
        sel_list = []
        rej_list = []
        
        # Check reasons
        if key == "mini_batch":
            if size_category in ["Large", "Medium"]:
                sel_list.append(f"Selected because the dataset size is {size_category} ({num_rows} samples), making batch partitioning optimal.")
            else:
                rej_list.append("Less optimal than GD because tiny datasets do not require batch splits.")
            sel_list.append("Provides a stable gradient update while allowing parallel tensor processing.")
        elif key == "gd":
            if size_category == "Small":
                sel_list.append(f"Highly recommended because the dataset is Small ({num_rows} samples) and fits entirely in memory.")
            else:
                rej_list.append(f"Rejected because full-batch processing of {num_rows} samples has a high risk of out-of-memory and slow training runtime.")
            sel_list.append("Guarantees a deterministic convergence gradient path with zero stochastic fluctuations.")
        elif key == "sgd":
            if gradient_variance == "High":
                sel_list.append("Recommended to help training escape local minima due to high gradient variance.")
            if size_category == "Large" and memory_constraint == "High":
                sel_list.append("Useful if server memory constraints are extremely high.")
            else:
                rej_list.append("Not chosen as top optimizer because batch size 1 updates fail to utilize matrix parallelization hardware.")
                
        reasons[key] = {
            "why_selected": sel_list if sel_list else ["Suitable for simple optimization tasks."],
            "why_rejected": rej_list if rej_list else ["None (highly suitable configuration)."]
        }
        
    return {
        "recommended_optimizer": top_opt,
        "recommended_key": top_key,
        "rankings": rankings,
        "metrics": {
            "dataset_size": num_rows,
            "feature_count": num_features,
            "size_category": size_category,
            "memory_constraint": memory_constraint,
            "gradient_variance": gradient_variance,
            "computational_cost": comp_cost,
            "graph_complexity": "High" if graph_complexity > 0.4 else "Moderate" if graph_complexity > 0.15 else "Low"
        },
        "explanations": explanations,
        "reasons": reasons
    }
