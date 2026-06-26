"""
Learning Simulator — Orchestrates real training for Perceptron and MLP.
Uses only numpy. No ML frameworks.

Supported architectures: perceptron, mlp
Other architectures: structural graph only (raises StructuralOnlyError)
"""

import numpy as np
from app.forward_propagation.forward import forward_pass_perceptron, forward_pass_mlp, sigmoid
from app.backpropagation.backward import backward_pass_perceptron, backward_pass_mlp
from app.dp_cache.cache import DPGradientCache
from app.mini_batch_engine.batches import partition_dataset
from app.weight_visualizer.weights import extract_weight_snapshot, extract_mlp_weight_snapshot
from app.epoch_visualizer.epochs import format_epoch_metrics

STRUCTURAL_ONLY_ARCHS = {"cnn", "rnn", "lstm", "transformer"}

LAST_CUSTOM_DATASET = None

def set_last_custom_dataset(X, y):
    global LAST_CUSTOM_DATASET
    LAST_CUSTOM_DATASET = (X, y)


class StructuralOnlyError(Exception):
    pass


# ─── Built-in Datasets ────────────────────────────────────────────────────────


def get_xor_dataset():
    """XOR dataset — 4 samples, 2 features, binary labels."""
    X = [[0, 0], [0, 1], [1, 0], [1, 1]]
    y = [0, 1, 1, 0]
    return X, y

def get_iris_subset():
    """
    Simplified 2-class Iris subset (Setosa vs Versicolor), 4 features.
    50 samples per class = 100 total.
    """
    rng = np.random.default_rng(0)
    # Setosa: approx (5.0, 3.4, 1.5, 0.2) ± noise
    setosa = rng.normal(loc=[5.0, 3.4, 1.5, 0.2], scale=0.4, size=(50, 4))
    # Versicolor: approx (5.9, 2.8, 4.2, 1.3) ± noise
    versicolor = rng.normal(loc=[5.9, 2.8, 4.2, 1.3], scale=0.4, size=(50, 4))
    X = np.vstack([setosa, versicolor]).tolist()
    y = [0] * 50 + [1] * 50
    return X, y

def get_iris_multiclass():
    """3-class Iris approximation, 4 features, 150 samples."""
    rng = np.random.default_rng(1)
    setosa     = rng.normal(loc=[5.0, 3.4, 1.5, 0.2], scale=0.3, size=(50, 4))
    versicolor = rng.normal(loc=[5.9, 2.8, 4.2, 1.3], scale=0.3, size=(50, 4))
    virginica  = rng.normal(loc=[6.6, 3.0, 5.6, 2.0], scale=0.3, size=(50, 4))
    X = np.vstack([setosa, versicolor, virginica]).tolist()
    y = [0] * 50 + [1] * 50 + [2] * 50
    return X, y

DATASETS = {
    "xor":   get_xor_dataset,
    "iris2": get_iris_subset,
    "iris3": get_iris_multiclass,
}


# ─── Feature Importance Details Helper ────────────────────────────────────────

def _generate_importance_details(
    epoch: int,
    importances: list,
    prev_importances: list,
    feature_names: list,
    ds_graph: dict
) -> list:
    """Computes detailed evolution logs and explanations for each feature at this epoch."""
    # Resolve target correlations and mutual information from dataset graph
    target_corrs = {}
    target_mis = {}
    if ds_graph:
        for edge in ds_graph.get("edges", []):
            if edge.get("dep_type") == "target_dependency" or edge.get("target").startswith("target_"):
                # Clean prefix to match names
                feat_name = edge["source"].replace("tab_", "").replace("txt_", "")
                target_corrs[feat_name] = edge.get("correlation_value", 0.5)
                target_mis[feat_name] = edge.get("mutual_information", 0.5)
                
    details = []
    n_feats = len(feature_names)
    for i, name in enumerate(feature_names):
        curr_val = importances[i] if i < len(importances) else (1.0 / n_feats)
        prev_val = prev_importances[i] if (prev_importances is not None and i < len(prev_importances)) else curr_val
        
        diff = curr_val - prev_val
        change_pct = (diff / prev_val * 100.0) if prev_val > 0.0 else 0.0
        
        if diff > 0.005:
            trend = "Up"
        elif diff < -0.005:
            trend = "Down"
        else:
            trend = "Stable"
            
        r_val = target_corrs.get(name, "N/A")
        mi_val = target_mis.get(name, "N/A")
        
        # Explain reasoning based on dataset graph statistics
        if trend == "Up":
            reason = f"Importance increased as backpropagation modified feature weight connections. "
            if r_val != "N/A" and mi_val != "N/A":
                reason += f"Feature '{name}' has a correlation of {r_val} and Mutual Information of {mi_val} with target, directing positive gradient corrections."
            else:
                reason += f"Feature connection weights grew due to high activation contribution."
        elif trend == "Down":
            reason = f"Importance decreased as weights normalized, shifting downstream capacity to other interactive dimensions."
        else:
            reason = f"Importance remained stable, maintaining a steady connection strength to downstream activations."
            
        details.append({
            "epoch": epoch,
            "feature": name,
            "importance": round(curr_val, 4),
            "change_pct": round(change_pct, 2),
            "trend": trend,
            "reason": reason,
            "supporting_dependencies": f"Mutual Info: {mi_val}",
            "supporting_correlations": f"Pearson R: {r_val}"
        })
        
    return details


# ─── Perceptron Training ──────────────────────────────────────────────────────

def train_perceptron(
    X, 
    y, 
    epochs: int, 
    lr: float, 
    batch_size: int,
    feature_names: list = None,
    ds_graph: dict = None
) -> dict:
    n_features = len(X[0])
    rng = np.random.default_rng(42)
    weights = rng.uniform(-0.5, 0.5, n_features).tolist()
    bias = 0.0

    if not feature_names:
        feature_names = [f"x{i+1}" for i in range(n_features)]

    cache = DPGradientCache()
    batch_info = partition_dataset(X, y, batch_size)
    snapshots = []
    
    prev_importances = None
    prev_weights = list(weights)

    for epoch in range(epochs):
        cache.reset_counters()
        total_loss = 0.0
        correct = 0

        # Shuffle sample order each epoch (real SGD behavior)
        indices = list(range(len(X)))
        rng.shuffle(indices)

        # Process in mini-batches of size batch_size
        for batch_start in range(0, len(indices), batch_size):
            batch_indices = indices[batch_start:batch_start + batch_size]
            for sample_idx in batch_indices:
                xi = X[sample_idx]
                yi = y[sample_idx]

                # Forward
                fwd = forward_pass_perceptron(xi, weights, bias)
                y_pred = fwd["layer_activations"]["output"][0]

                # Loss (binary cross-entropy)
                eps = 1e-15
                y_pred_clip = max(min(y_pred, 1 - eps), eps)
                loss = -(yi * np.log(y_pred_clip) + (1 - yi) * np.log(1 - y_pred_clip))
                total_loss += loss
                correct += (1 if (y_pred >= 0.5) == bool(yi) else 0)

                # DP cache: reuse gradient if same sample seen twice in this epoch
                cached = cache.get("output", sample_idx)
                if cached is None:
                    bwd = backward_pass_perceptron(xi, weights, bias, y_pred, yi, lr)
                    cache.put("output", sample_idx, bwd["weight_gradients"])
                    weights = bwd["updated_weights"]
                    bias = bwd["updated_bias"]

        avg_loss = total_loss / len(X)
        accuracy = correct / len(X)

        weight_snapshot = extract_weight_snapshot(weights, bias, epoch)
        
        # Track actual changes & connection strength
        actual_changes = [round(w - prev_w, 6) for w, prev_w in zip(weights, prev_weights)]
        actual_influence = [round(abs(w), 4) for w in weights]
        connection_strengths = ["Strong" if abs(w) >= 0.6 else "Moderate" if abs(w) >= 0.25 else "Weak" for w in weights]
        
        weight_snapshot["actual_changes"] = actual_changes
        weight_snapshot["actual_influence"] = actual_influence
        weight_snapshot["connection_strengths"] = connection_strengths
        
        prev_weights = list(weights)

        # Sample forward for visualization (first sample)
        sample_fwd = forward_pass_perceptron(X[0], weights, bias)

        # Compute feature importance from weights
        importances = [abs(w) for w in weights]
        sum_imp = sum(importances)
        if sum_imp > 0:
            importances = [round(imp / sum_imp, 4) for imp in importances]
        else:
            importances = [round(1.0 / n_features, 4)] * n_features

        # Generate epoch feature details
        importance_details = _generate_importance_details(
            epoch=epoch + 1,
            importances=importances,
            prev_importances=prev_importances,
            feature_names=feature_names,
            ds_graph=ds_graph
        )
        prev_importances = list(importances)

        snapshots.append({
            "epoch": epoch + 1,
            "loss": round(float(avg_loss), 6),
            "accuracy": round(float(accuracy), 4),
            "weights_snapshot": weight_snapshot,
            "activations": sample_fwd["layer_activations"],
            "cache_stats": cache.stats(),
            "batch_stats": batch_info,
            "feature_importance": importances,
            "feature_importance_details": importance_details
        })

    epoch_metrics = format_epoch_metrics(snapshots)
    return {
        "architecture": "Perceptron",
        "dataset_stats": {"n_samples": len(X), "n_features": n_features},
        "final_weights": weights,
        "final_bias": bias,
        "epochs_run": epochs,
        "epoch_snapshots": snapshots,
        "metrics": epoch_metrics,
        "batch_partition": batch_info
    }


# ─── MLP Training ─────────────────────────────────────────────────────────────

def train_mlp(
    X, 
    y, 
    epochs: int, 
    lr: float, 
    batch_size: int, 
    n_hidden: int = 8,
    feature_names: list = None,
    ds_graph: dict = None
) -> dict:
    n_features = len(X[0])
    n_classes  = len(set(y))
    rng = np.random.default_rng(42)

    if not feature_names:
        feature_names = [f"x{i+1}" for i in range(n_features)]

    def xavier(fan_in, fan_out):
        lim = np.sqrt(6 / (fan_in + fan_out))
        return rng.uniform(-lim, lim, (fan_out, fan_in)).tolist()

    W1 = xavier(n_features, n_hidden)
    b1 = [0.0] * n_hidden
    W2 = xavier(n_hidden, n_classes)
    b2 = [0.0] * n_classes

    cache = DPGradientCache()
    batch_info = partition_dataset(X, y, batch_size)
    snapshots = []
    
    prev_importances = None
    prev_W1 = np.array(W1)

    def cross_entropy(probs, true_class):
        return -np.log(max(probs[true_class], 1e-15))

    for epoch in range(epochs):
        cache.reset_counters()
        total_loss = 0.0
        correct = 0

        # Shuffle sample order each epoch
        indices = list(range(len(X)))
        rng.shuffle(indices)

        # Process in mini-batches of size batch_size
        for batch_start in range(0, len(indices), batch_size):
            batch_indices = indices[batch_start:batch_start + batch_size]
            for sample_idx in batch_indices:
                xi = X[sample_idx]
                yi = y[sample_idx]

                # Forward
                fwd = forward_pass_mlp(xi, W1, b1, W2, b2)
                a1 = fwd["layer_activations"]["hidden"]
                a2 = fwd["layer_activations"]["output"]
                pred = fwd["predicted_class"]

                total_loss += cross_entropy(a2, yi)
                correct += (1 if pred == yi else 0)

                # DP cache: reuse gradient if same sample seen twice in this epoch
                cached_h = cache.get("hidden", sample_idx)
                if cached_h is None:
                    bwd = backward_pass_mlp(xi, W1, b1, W2, b2, a1, a2, yi, lr)
                    cache.put("hidden", sample_idx, bwd["layer_deltas"]["hidden"])
                    W1 = bwd["updated_W1"]
                    b1 = bwd["updated_b1"]
                    W2 = bwd["updated_W2"]
                    b2 = bwd["updated_b2"]

        avg_loss = total_loss / len(X)
        accuracy = correct / len(X)

        weight_snapshot = extract_mlp_weight_snapshot(W1, W2, epoch)
        
        # Track actual weight changes & influence
        W1_np = np.array(W1)
        W1_changes = W1_np - prev_W1
        
        # W1 matrix actual changes and connection strengths
        actual_changes = []
        actual_influence = []
        connection_strengths = []
        
        for i in range(n_features):
            # Sum of absolute changes connected to feature input i
            ch = float(np.sum(np.abs(W1_changes[:, i])))
            # Average absolute weight value connected to feature input i
            wt_val = float(np.mean(np.abs(W1_np[:, i])))
            actual_changes.append(round(ch, 6))
            actual_influence.append(round(wt_val, 4))
            connection_strengths.append("Strong" if wt_val >= 0.3 else "Moderate" if wt_val >= 0.1 else "Weak")
            
        weight_snapshot["actual_changes"] = actual_changes
        weight_snapshot["actual_influence"] = actual_influence
        weight_snapshot["connection_strengths"] = connection_strengths
        
        prev_W1 = np.copy(W1_np)

        # Sample forward for visualization (first sample)
        sample_fwd = forward_pass_mlp(X[0], W1, b1, W2, b2)

        # Compute feature importance from W1 matrix
        importances = []
        for i in range(n_features):
            imp_i = sum(abs(W1[j][i]) for j in range(n_hidden))
            importances.append(imp_i)
        sum_imp = sum(importances)
        if sum_imp > 0:
            importances = [round(imp / sum_imp, 4) for imp in importances]
        else:
            importances = [round(1.0 / n_features, 4)] * n_features

        # Generate epoch feature details
        importance_details = _generate_importance_details(
            epoch=epoch + 1,
            importances=importances,
            prev_importances=prev_importances,
            feature_names=feature_names,
            ds_graph=ds_graph
        )
        prev_importances = list(importances)

        snapshots.append({
            "epoch": epoch + 1,
            "loss": round(float(avg_loss), 6),
            "accuracy": round(float(accuracy), 4),
            "weights_snapshot": weight_snapshot,
            "activations": sample_fwd["layer_activations"],
            "cache_stats": cache.stats(),
            "batch_stats": batch_info,
            "feature_importance": importances,
            "feature_importance_details": importance_details
        })

    epoch_metrics = format_epoch_metrics(snapshots)
    return {
        "architecture": "MLP",
        "dataset_stats": {"n_samples": len(X), "n_features": n_features, "n_classes": n_classes},
        "final_W1": W1,
        "final_b1": b1,
        "final_W2": W2,
        "final_b2": b2,
        "epochs_run": epochs,
        "epoch_snapshots": snapshots,
        "metrics": epoch_metrics,
        "batch_partition": batch_info
    }


def get_dataset_feature_names(dataset_name: str) -> list[str]:
    ds = dataset_name.lower()
    if ds == "xor":
        return ["x1", "x2"]
    elif ds in ["iris2", "iris3"]:
        return ["Sepal Length", "Sepal Width", "Petal Length", "Petal Width"]
    return []


def get_dataset_class_names(dataset_name: str) -> list[str]:
    ds = dataset_name.lower()
    if ds == "xor":
        return ["Class 0", "Class 1"]
    elif ds in ["iris2"]:
        return ["Setosa", "Versicolor"]
    elif ds in ["iris3"]:
        return ["Setosa", "Versicolor", "Virginica"]
    return ["Output"]


# ─── Orchestrator ─────────────────────────────────────────────────────────────

def run_simulation(
    architecture: str,
    dataset: str = "xor",
    epochs: int = 50,
    lr: float = 0.1,
    batch_size: int = 4,
    n_hidden: int = 8
) -> dict:
    arch = architecture.lower()

    if arch in STRUCTURAL_ONLY_ARCHS:
        raise StructuralOnlyError(
            f"Architecture '{architecture}' is structural-only. "
            "Real training is only available for Perceptron and MLP."
        )

    ds_key = dataset.lower()
    if ds_key == "custom":
        global LAST_CUSTOM_DATASET
        if LAST_CUSTOM_DATASET is None:
            raise ValueError("No custom dataset uploaded yet. Please upload and analyze a dataset first.")
        X, y = LAST_CUSTOM_DATASET
    elif ds_key not in DATASETS:
        raise ValueError(f"Unknown dataset '{dataset}'. Choose from: {list(DATASETS.keys()) + ['custom']}")
    else:
        X, y = DATASETS[ds_key]()

    # Validate epochs and lr
    epochs = max(1, min(epochs, 200))
    lr = max(1e-4, min(lr, 1.0))
    batch_size = max(1, batch_size)

    # ── Sanitize X and y ────────────────────────────────────────────────────────
    clean_X, clean_y = [], []
    for xi, yi in zip(X, y):
        try:
            clean_X.append([float(v) for v in xi])
            clean_y.append(int(yi))
        except (ValueError, TypeError):
            continue
    if len(clean_X) < 4:
        raise ValueError(
            "Custom dataset has too few usable numeric rows after sanitization. "
            "Please upload a CSV with numeric feature columns."
        )
    X, y = clean_X, clean_y

    from app.dataset_knowledge_graph.engine import get_last_dataset_graph
    ds_graph = get_last_dataset_graph()

    if ds_key == "custom":
        if ds_graph:
            feature_names = [n["label"] for n in ds_graph["nodes"] if n["node_type"] == "input"]
            class_names = [n["label"] for n in ds_graph["nodes"] if n["node_type"] == "output"]
        else:
            feature_names = [f"x{i+1}" for i in range(len(X[0]))]
            class_names = ["Output"]
    else:
        feature_names = get_dataset_feature_names(ds_key)
        class_names = get_dataset_class_names(ds_key)

    if arch == "perceptron":
        if ds_key == "iris3":
            # Perceptron only handles binary — fallback to iris2
            X, y = DATASETS["iris2"]()
            feature_names = get_dataset_feature_names("iris2")
            class_names = get_dataset_class_names("iris2")
        elif ds_key == "custom":
            # Custom datasets may have >2 classes; binarize by keeping classes 0 and 1
            n_classes_custom = len(set(y))
            if n_classes_custom > 2:
                pairs = [(xi, yi) for xi, yi in zip(X, y) if yi in (0, 1)]
                if len(pairs) < 4:
                    # Not enough binary samples — fall back to XOR
                    X, y = DATASETS["xor"]()
                    feature_names = get_dataset_feature_names("xor")
                    class_names = get_dataset_class_names("xor")
                else:
                    X = [p[0] for p in pairs]
                    y = [p[1] for p in pairs]
                    class_names = class_names[:2] if len(class_names) >= 2 else ["Class 0", "Class 1"]
        result = train_perceptron(X, y, epochs, lr, batch_size, feature_names, ds_graph)
    elif arch == "mlp":
        result = train_mlp(X, y, epochs, lr, batch_size, n_hidden, feature_names, ds_graph)
    else:
        raise ValueError(f"Unsupported trainable architecture '{arch}'.")

    # Inject feature and class metadata into training output
    result["feature_names"] = feature_names
    result["class_names"] = class_names
    return result
