"""
Complexity Analysis Engine.
Computes deterministic parameter counts, memory footprints, and complexity metrics for all
6 supported neural architectures: Perceptron, MLP, CNN, RNN, LSTM, and Transformer.
"""
from typing import Dict, Any, List

def compute_complexity_analysis(n_features: int, n_classes: int, n_samples: int) -> dict:
    """
    Returns mathematical formulas and structural values for all models.
    """
    n_outputs = max(1, n_classes)
    n_hidden = 64
    d_model = 64
    n_heads = 4
    n_layers = 2
    
    # 1. Perceptron
    perceptron_params = n_features * n_outputs + n_outputs
    perceptron_mem = perceptron_params * 4 / 1024  # KB
    
    # 2. MLP (2-layer)
    mlp_params = (n_features * n_hidden + n_hidden) + (n_hidden * n_outputs + n_outputs)
    mlp_mem = mlp_params * 4 / 1024  # KB
    
    # 3. CNN
    # 2 Conv Blocks: (3x3x1x32 + 32) + (3x3x32x64 + 64)
    # FC Layer: flat -> 128 -> outputs
    # flat = (W//4) * (H//4) * 64
    assumed_dim = max(int(n_features ** 0.5), 4)
    flat_size = max((assumed_dim // 4) * (assumed_dim // 4) * 64, 16)
    cnn_params = (3*3*1*32 + 32) + (3*3*32*64 + 64) + (flat_size * 128 + 128) + (128 * n_outputs + n_outputs)
    cnn_mem = cnn_params * 4 / 1024 / 1024  # MB
    
    # 4. RNN
    # hidden_size = 64
    rnn_params = (64*64) + (n_features*64) + 64 + (64*n_outputs) + n_outputs
    rnn_mem = rnn_params * 4 / 1024  # KB
    
    # 5. LSTM
    # 4 gates
    lstm_gate_params = 4 * (64*64 + n_features*64 + 64)
    lstm_params = lstm_gate_params + (64 * n_outputs) + n_outputs
    lstm_mem = lstm_params * 4 / 1024  # KB
    
    # 6. Transformer
    embed = n_features * d_model
    attn = 2 * (3 * (d_model * d_model + d_model) + (d_model * d_model + d_model))
    ffn = 2 * (2 * (d_model * (4 * d_model) + (4 * d_model)))
    norm = 2 * (2 * (2 * d_model))
    trans_params = embed + attn + ffn + norm + (d_model * n_outputs) + n_outputs
    trans_mem = trans_params * 4 / 1024 / 1024  # MB

    return {
        "perceptron": {
            "name": "Perceptron",
            "parameter_count": perceptron_params,
            "memory_estimate": f"{perceptron_mem:.2f} KB",
            "training_complexity": {
                "formula": "O(N * D * C)",
                "variables": "N = samples, D = features, C = outputs",
                "class": "Linear",
                "interpretation": "Scale is strictly linear with respect to both dataset size and dimensionality.",
                "practical_impact": "Extremely fast training; runs in milliseconds even on resource-constrained CPUs."
            },
            "inference_complexity": {
                "formula": "O(D * C)",
                "variables": "D = features, C = outputs",
                "class": "Linear",
                "interpretation": "Requires a single vector dot product mapping inputs directly to output class logits.",
                "practical_impact": "Real-time microsecond inference latency suitable for edge device deployment."
            },
            "computational_cost": "Minimal",
            "scalability": "Excellent (Linear growth)",
            "graph_complexity": "Very Low (No hidden layer nodes)",
            "suitability": "Ideal for simple, linearly separable datasets."
        },
        "mlp": {
            "name": "MLP (Multi-Layer Perceptron)",
            "parameter_count": mlp_params,
            "memory_estimate": f"{mlp_mem:.2f} KB",
            "training_complexity": {
                "formula": "O(N * (D * H + H * C))",
                "variables": "N = samples, D = features, H = hidden units, C = outputs",
                "class": "Polynomial",
                "interpretation": "Complexity is linear with size but dependent on size of hidden activations H.",
                "practical_impact": "Higher computation than perceptron, but easily handles non-linear decision boundaries."
            },
            "inference_complexity": {
                "formula": "O(D * H + H * C)",
                "variables": "D = features, H = hidden units, C = outputs",
                "class": "Linear-Polynomial",
                "interpretation": "Performs two sequential matrix multiplications with activation functions in between.",
                "practical_impact": "Sub-millisecond inference speeds suitable for standard web endpoints."
            },
            "computational_cost": "Low-Moderate",
            "scalability": "Good",
            "graph_complexity": "Moderate (1 hidden layer + full weights bipartite mapping)",
            "suitability": "Highly suitable for general non-linear tabular datasets."
        },
        "cnn": {
            "name": "CNN (Convolutional Neural Network)",
            "parameter_count": int(cnn_params),
            "memory_estimate": f"{cnn_mem:.2f} MB",
            "training_complexity": {
                "formula": "O(N * sum_l(K_l^2 * C_{in} * C_{out} * H_l * W_l))",
                "variables": "K = kernel size, C = channels, H/W = feature map dimensions",
                "class": "Polynomial-Heavy",
                "interpretation": "Highly dependent on spatial resolution and channel depth across conv layers.",
                "practical_impact": "Requires GPU acceleration to parallelize sliding kernel window dot-products."
            },
            "inference_complexity": {
                "formula": "O(sum_l(K_l^2 * C_{in} * C_{out} * H_l * W_l))",
                "variables": "K = kernel, C = channels, H/W = image resolution",
                "class": "Polynomial",
                "interpretation": "Involves applying sliding convolutions over input spatial dimensions sequentially.",
                "practical_impact": "Can be slow on CPUs; mobile/embedded deployments require quantization or pruning."
            },
            "computational_cost": "High",
            "scalability": "Moderate",
            "graph_complexity": "High (Localized weight connections and spatial pooling operations)",
            "suitability": "Excellent for Image/Spatial data; poor for 1D non-spatial tabular rows."
        },
        "rnn": {
            "name": "RNN (Recurrent Neural Network)",
            "parameter_count": rnn_params,
            "memory_estimate": f"{rnn_mem:.2f} KB",
            "training_complexity": {
                "formula": "O(N * T * (H^2 + D * H))",
                "variables": "N = samples, T = sequence steps, H = hidden size, D = features",
                "class": "Polynomial (Sequential)",
                "interpretation": "Must backpropagate through time (BPTT), processing sequence steps sequentially.",
                "practical_impact": "Cannot parallelize over sequence time dimension, leading to slow training runtimes."
            },
            "inference_complexity": {
                "formula": "O(T * H^2)",
                "variables": "T = sequence length, H = hidden state dimension",
                "class": "Linear-Time",
                "interpretation": "Computes next hidden state from previous state and current token iteratively.",
                "practical_impact": "Inference latency grows linearly with input sequence length."
            },
            "computational_cost": "Moderate",
            "scalability": "Poor (Temporal sequencing bottleneck)",
            "graph_complexity": "Moderate-High (Cyclic loops in temporal dimension)",
            "suitability": "Good for sequential datasets with short temporal dependencies."
        },
        "lstm": {
            "name": "LSTM (Long Short-Term Memory)",
            "parameter_count": lstm_params,
            "memory_estimate": f"{lstm_mem:.2f} KB",
            "training_complexity": {
                "formula": "O(N * T * 4 * (H^2 + D * H))",
                "variables": "N = samples, T = sequence steps, H = hidden, D = features",
                "class": "Polynomial-Heavy (Sequential)",
                "interpretation": "Requires 4x the calculations of standard RNN due to input, forget, cell, and output gates.",
                "practical_impact": "Significantly slower to train than RNN, but mitigates vanishing gradients."
            },
            "inference_complexity": {
                "formula": "O(T * 4 * H^2)",
                "variables": "T = sequence length, H = hidden state",
                "class": "Linear-Time-Heavy",
                "interpretation": "Runs 4 gate activation functions per temporal sequence step.",
                "practical_impact": "Requires custom cell structures to run efficiently on mobile/edge hardware."
            },
            "computational_cost": "Heavy",
            "scalability": "Poor",
            "graph_complexity": "High (Complex internal gated state transitions)",
            "suitability": "Highly suitable for long-term time series or sequential textual predictions."
        },
        "transformer": {
            "name": "Transformer",
            "parameter_count": int(trans_params),
            "memory_estimate": f"{trans_mem:.2f} MB",
            "training_complexity": {
                "formula": "O(N * (T^2 * D + T * D^2))",
                "variables": "N = samples, T = token sequence length, D = model dimension",
                "class": "Quadratic Space/Time",
                "interpretation": "Complexity grows quadratically with sequence length due to self-attention pairing.",
                "practical_impact": "Requires massive GPU cluster configurations for large sequence lengths (e.g. LLMs)."
            },
            "inference_complexity": {
                "formula": "O(T^2 * D)",
                "variables": "T = sequence length, D = model embedding dimension",
                "class": "Quadratic",
                "interpretation": "Computes pairwise dot-product compatibility matrix across all tokens simultaneously.",
                "practical_impact": "Inference bottleneck on context lengths; requires KV-cache to maintain real-time performance."
            },
            "computational_cost": "Extreme",
            "scalability": "Excellent on features, Poor on sequence length",
            "graph_complexity": "Very High (Fully connected multi-head attention dependency graphs)",
            "suitability": "State-of-the-art for heavy language, image patch, or complex multi-modal sequences."
        }
    }
