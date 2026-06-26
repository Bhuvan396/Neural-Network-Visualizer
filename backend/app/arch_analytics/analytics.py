"""
Architecture Analytics Engine.
Computes REAL parameter counts, memory estimates, and complexity tiers
for ALL architectures including CNN, RNN, LSTM, Transformer (structural-only).

ZERO FAKE VALUES — all numbers from deterministic mathematical formulas.
NO fake accuracy. NO fake loss. Only structurally computable facts.
"""
from typing import Optional, List

DTYPE_BYTES = 4  # float32


def compute_arch_analytics(
    architecture: str,
    n_features: int,
    n_classes: int,
    n_samples: int,
    dataset_type: str = "Tabular",
    feature_names: Optional[List[str]] = None
) -> dict:
    """
    Returns real parameter counts, memory estimates, and complexity analysis.
    NO fake accuracy. NO fake loss.
    """
    arch = architecture.lower()
    if arch == "perceptron":
        return _perceptron_analytics(n_features, n_classes)
    elif arch == "mlp":
        return _mlp_analytics(n_features, n_classes, n_samples)
    elif arch == "cnn":
        return _cnn_analytics(n_features, n_classes, n_samples, dataset_type)
    elif arch == "rnn":
        return _rnn_analytics(n_features, n_classes, n_samples)
    elif arch == "lstm":
        return _lstm_analytics(n_features, n_classes, n_samples)
    elif arch == "transformer":
        return _transformer_analytics(n_features, n_classes, n_samples)
    else:
        return {"error": f"Unknown architecture: {architecture}"}


def _perceptron_analytics(n_features, n_classes):
    n_outputs = max(1, n_classes)
    params = n_features * n_outputs + n_outputs
    memory_bytes = params * DTYPE_BYTES
    return {
        "architecture": "Perceptron",
        "parameters": {
            "total": params,
            "formatted": f"{params:,}",
            "breakdown": {
                "weights": n_features * n_outputs,
                "biases": n_outputs
            }
        },
        "memory": {
            "parameters_kb": round(memory_bytes / 1024, 3),
            "parameters_mb": round(memory_bytes / 1024 / 1024, 6),
            "description": f"{params:,} float32 parameters = {max(1, memory_bytes // 1024)} KB"
        },
        "complexity": {
            "tier": "Minimal",
            "tier_color": "#10b981",
            "training_complexity": "O(n × d) per epoch",
            "inference_complexity": "O(d) per sample",
            "description": f"Single linear layer: {n_features} inputs → {n_outputs} outputs"
        },
        "suitability": _perceptron_suitability(n_features, n_classes),
        "ops_per_inference": n_features * n_outputs,
        "trainable": True,
        "structural_only": False
    }


def _mlp_analytics(n_features, n_classes, n_samples, n_hidden=64):
    n_outputs = max(1, n_classes)
    w1 = n_features * n_hidden + n_hidden
    w2 = n_hidden * n_outputs + n_outputs
    params = w1 + w2
    memory_bytes = params * DTYPE_BYTES
    return {
        "architecture": "MLP",
        "parameters": {
            "total": params,
            "formatted": f"{params:,}",
            "breakdown": {
                f"W1 ({n_features}×{n_hidden})": n_features * n_hidden,
                f"b1 ({n_hidden})": n_hidden,
                f"W2 ({n_hidden}×{n_outputs})": n_hidden * n_outputs,
                f"b2 ({n_outputs})": n_outputs
            }
        },
        "memory": {
            "parameters_kb": round(memory_bytes / 1024, 3),
            "parameters_mb": round(memory_bytes / 1024 / 1024, 4),
            "description": f"{params:,} params | {n_features}→{n_hidden}→{n_outputs} | {memory_bytes // 1024 + 1} KB"
        },
        "complexity": {
            "tier": "Light",
            "tier_color": "#06b6d4",
            "training_complexity": "O(n × d × h) per epoch",
            "inference_complexity": "O(d × h) per sample",
            "description": f"2-layer feedforward: {n_features}→{n_hidden}→{n_outputs}"
        },
        "suitability": _mlp_suitability(n_features, n_classes, n_samples),
        "ops_per_inference": n_features * n_hidden + n_hidden * n_outputs,
        "trainable": True,
        "structural_only": False
    }


def _cnn_analytics(n_features, n_classes, n_samples, dataset_type):
    base_filters = 32
    conv1 = (3 * 3 * 1 * base_filters) + base_filters
    conv2 = (3 * 3 * base_filters * (base_filters * 2)) + (base_filters * 2)
    assumed_dim = max(int(n_features ** 0.5), 4)
    flat_size = max((assumed_dim // 4) * (assumed_dim // 4) * (base_filters * 2), 16)
    fc = flat_size * 128 + 128
    out = 128 * max(1, n_classes) + max(1, n_classes)
    total = conv1 + conv2 + fc + out
    memory_bytes = total * DTYPE_BYTES
    tier = "Heavy" if total > 1_000_000 else "Moderate"
    return {
        "architecture": "CNN",
        "parameters": {
            "total": total,
            "formatted": f"{total:,}",
            "breakdown": {
                "Conv Block 1 (3×3×1×32 + bias)": conv1,
                "Conv Block 2 (3×3×32×64 + bias)": conv2,
                "Fully Connected (flat→128)": fc,
                f"Output ({max(1,n_classes)} classes)": out
            }
        },
        "memory": {
            "parameters_kb": round(memory_bytes / 1024, 1),
            "parameters_mb": round(memory_bytes / 1024 / 1024, 3),
            "description": f"{total:,} params ≈ {max(1, memory_bytes // 1024 // 1024)} MB"
        },
        "complexity": {
            "tier": tier,
            "tier_color": "#f59e0b",
            "training_complexity": "O(n × k² × C_in × C_out × H × W)",
            "inference_complexity": "O(k² × C_in × C_out × H × W)",
            "description": "2 conv blocks + pooling + FC — requires image tensor input"
        },
        "suitability": _cnn_suitability(dataset_type),
        "ops_per_inference": conv1 * 2 + conv2 * 2,
        "trainable": False,
        "structural_only": True,
        "structural_only_reason": "CNN requires GPU and image tensor input. Use Perceptron or MLP for trainable demo."
    }


def _rnn_analytics(n_features, n_classes, n_samples, hidden_size=64):
    W_hh = hidden_size * hidden_size
    W_xh = n_features * hidden_size
    b_h = hidden_size
    W_hy = hidden_size * max(1, n_classes)
    b_y = max(1, n_classes)
    total = W_hh + W_xh + b_h + W_hy + b_y
    memory_bytes = total * DTYPE_BYTES
    return {
        "architecture": "RNN",
        "parameters": {
            "total": total,
            "formatted": f"{total:,}",
            "breakdown": {
                f"W_hh ({hidden_size}×{hidden_size})": W_hh,
                f"W_xh ({hidden_size}×{n_features})": W_xh,
                f"b_h ({hidden_size})": b_h,
                f"W_hy ({max(1,n_classes)}×{hidden_size})": W_hy,
                f"b_y ({max(1,n_classes)})": b_y
            }
        },
        "memory": {
            "parameters_kb": round(memory_bytes / 1024, 1),
            "parameters_mb": round(memory_bytes / 1024 / 1024, 4),
            "description": f"{total:,} params | hidden_size={hidden_size} | {memory_bytes // 1024 + 1} KB"
        },
        "complexity": {
            "tier": "Moderate",
            "tier_color": "#f59e0b",
            "training_complexity": f"O(T × (h² + d×h)) per sample | T=timesteps",
            "inference_complexity": f"O(T × h²) | h={hidden_size}",
            "description": f"Sequential recurrent computation — {min(n_features, 10)} time steps"
        },
        "suitability": _rnn_suitability(n_samples),
        "ops_per_inference": W_hh + W_xh,
        "trainable": False,
        "structural_only": True,
        "structural_only_reason": "RNN requires sequential data and BPTT. Use Perceptron or MLP for demo."
    }


def _lstm_analytics(n_features, n_classes, n_samples, hidden_size=64):
    per_gate = hidden_size * hidden_size + n_features * hidden_size + hidden_size
    lstm_total = 4 * per_gate
    output = hidden_size * max(1, n_classes) + max(1, n_classes)
    total = lstm_total + output
    memory_bytes = total * DTYPE_BYTES
    return {
        "architecture": "LSTM",
        "parameters": {
            "total": total,
            "formatted": f"{total:,}",
            "breakdown": {
                "Input Gate (W_ii + W_hi + b)": per_gate,
                "Forget Gate (W_if + W_hf + b)": per_gate,
                "Cell Gate (W_ig + W_hg + b)": per_gate,
                "Output Gate (W_io + W_ho + b)": per_gate,
                "Output Projection": output
            }
        },
        "memory": {
            "parameters_kb": round(memory_bytes / 1024, 1),
            "parameters_mb": round(memory_bytes / 1024 / 1024, 4),
            "description": f"{total:,} params | 4 gates | hidden={hidden_size} | {memory_bytes // 1024 + 1} KB"
        },
        "complexity": {
            "tier": "Heavy",
            "tier_color": "#ef4444",
            "training_complexity": "O(T × 4 × (h² + d×h)) — BPTT",
            "inference_complexity": f"O(T × 4 × h²) | h={hidden_size}",
            "description": f"Gated memory: 4 gates × {per_gate:,} params each — 4× cost of RNN"
        },
        "suitability": _lstm_suitability(n_samples),
        "ops_per_inference": 4 * per_gate,
        "trainable": False,
        "structural_only": True,
        "structural_only_reason": "LSTM requires sequential data and BPTT. Use Perceptron or MLP for demo."
    }


def _transformer_analytics(n_features, n_classes, n_samples, d_model=64, n_heads=4, n_layers=2):
    attn_per_layer = 3 * (d_model * d_model + d_model) + (d_model * d_model + d_model)
    ffn_per_layer = 2 * (d_model * (4 * d_model) + (4 * d_model))
    norm_per_layer = 2 * (2 * d_model)
    total_per_layer = attn_per_layer + ffn_per_layer + norm_per_layer
    embed = n_features * d_model
    output = d_model * max(1, n_classes) + max(1, n_classes)
    total = embed + n_layers * total_per_layer + output
    memory_bytes = total * DTYPE_BYTES
    seq_len = n_features
    attn_ops = n_heads * seq_len * seq_len * d_model
    return {
        "architecture": "Transformer",
        "parameters": {
            "total": total,
            "formatted": f"{total:,}",
            "breakdown": {
                f"Token Embedding ({n_features}×{d_model})": embed,
                f"Attention per layer (Q,K,V,O proj)": attn_per_layer,
                f"FFN per layer (4× expansion)": ffn_per_layer,
                f"LayerNorm per layer (2×)": norm_per_layer,
                f"Total encoder layers": n_layers,
                "Output Projection": output
            }
        },
        "memory": {
            "parameters_kb": round(memory_bytes / 1024, 1),
            "parameters_mb": round(memory_bytes / 1024 / 1024, 3),
            "description": f"{total:,} params | {n_layers}L × {n_heads}H | d_model={d_model}"
        },
        "complexity": {
            "tier": "Very Heavy",
            "tier_color": "#dc2626",
            "training_complexity": f"O(N² × d) attention | N={seq_len}",
            "inference_complexity": f"O({seq_len}² × {d_model}) = O({seq_len**2 * d_model:,})",
            "description": f"Self-attention over {seq_len} tokens with {n_heads} parallel heads"
        },
        "suitability": _transformer_suitability(n_samples, n_features),
        "ops_per_inference": attn_ops,
        "trainable": False,
        "structural_only": True,
        "structural_only_reason": "Transformer requires >>10k samples and GPU. Use Perceptron or MLP for demo."
    }


# ─── Suitability Builders ─────────────────────────────────────────────────────

def _perceptron_suitability(n_features, n_classes):
    reasons = []
    if n_features <= 10:
        reasons.append(("✓", "Low feature count fits linear model capacity", "positive"))
    if n_classes <= 2:
        reasons.append(("✓", "Binary classification within linear boundary capability", "positive"))
    if n_features > 20:
        reasons.append(("✗", f"High feature count ({n_features}) may exceed linear capacity", "negative"))
    if n_classes > 2:
        reasons.append(("✗", "Multi-class output requires non-linear decision boundary", "negative"))
    return reasons


def _mlp_suitability(n_features, n_classes, n_samples):
    reasons = [
        ("✓", f"{n_features} features map well into feedforward weight matrices", "positive"),
        ("✓", "Universal approximator — captures arbitrary non-linear patterns", "positive"),
    ]
    if n_samples >= 500:
        reasons.append(("✓", f"{n_samples:,} samples sufficient for stable MLP convergence", "positive"))
    elif n_samples < 100:
        reasons.append(("⚠", f"Small dataset ({n_samples}) — risk of overfitting without regularization", "warning"))
    return reasons


def _cnn_suitability(dataset_type):
    if dataset_type == "Image":
        return [
            ("✓", "Convolutional filters optimized for spatial grid patterns", "positive"),
            ("✓", "Translation invariance handles object position variance", "positive"),
            ("✓", "Parameter sharing reduces weight count vs. fully connected MLP", "positive")
        ]
    return [
        ("✗", f"{dataset_type} data has no spatial grid structure for convolutions", "negative"),
        ("✗", "Convolutional kernels wasted on non-image tabular rows", "negative"),
        ("⚠", "Recommended: use MLP or Perceptron for this dataset type", "warning")
    ]


def _rnn_suitability(n_samples):
    reasons = [
        ("✓", "Sequential recurrence captures temporal step memory", "positive"),
        ("✗", "Vanishing gradient limits dependency capture beyond ~30 steps", "negative"),
        ("✗", "Sequential computation — cannot be parallelized during training", "negative"),
    ]
    if n_samples < 1000:
        reasons.append(("⚠", f"Only {n_samples} samples — RNN prone to severe overfitting", "warning"))
    return reasons


def _lstm_suitability(n_samples):
    reasons = [
        ("✓", "Gated memory cells mitigate vanishing gradient problem", "positive"),
        ("✓", "Forget gate enables selective long-range memory retention", "positive"),
        ("✗", "4× parameter count vs. RNN — higher memory and compute", "negative"),
    ]
    if n_samples < 500:
        reasons.append(("⚠", f"Only {n_samples} samples — insufficient for LSTM generalization", "warning"))
    else:
        reasons.append(("✓", f"{n_samples:,} samples — adequate for LSTM training", "positive"))
    return reasons


def _transformer_suitability(n_samples, n_features):
    reasons = [
        ("✓", "Multi-head attention models all pairwise feature relationships", "positive"),
        ("✓", "Fully parallelizable — no sequential bottleneck", "positive"),
        ("✗", f"O(N²) attention cost — expensive for long sequences (N={n_features})", "negative"),
    ]
    if n_samples < 5000:
        reasons.append(("✗", f"Only {n_samples:,} samples — Transformer needs >>10,000 to generalize", "negative"))
    else:
        reasons.append(("✓", f"{n_samples:,} samples — approaching Transformer viability threshold", "positive"))
    return reasons
