import math

def extract_weight_snapshot(
    weights: list,
    bias: float = None,
    epoch: int = 0,
    max_thickness: float = 10.0,
    min_thickness: float = 0.5
) -> dict:
    """
    For Perceptron: convert flat weight list to edge visualization data.
    Normalizes |weight| to stroke-width range [min_thickness, max_thickness].
    """
    abs_weights = [abs(w) for w in weights]
    max_abs = max(abs_weights) if abs_weights else 1.0

    edges = []
    for i, (w, aw) in enumerate(zip(weights, abs_weights)):
        norm = aw / max_abs if max_abs > 0 else 0.0
        thickness = min_thickness + norm * (max_thickness - min_thickness)
        edges.append({
            "edge_index": i,
            "weight": round(w, 6),
            "abs_weight": round(aw, 6),
            "normalized": round(norm, 4),
            "stroke_width": round(thickness, 2),
            "color_intensity": round(norm, 4),
            "positive": w >= 0
        })

    return {
        "epoch": epoch,
        "edges": edges,
        "bias": round(float(bias), 6) if bias is not None else None,
        "max_abs_weight": round(max_abs, 6)
    }


def extract_mlp_weight_snapshot(W1: list, W2: list, epoch: int = 0) -> dict:
    """
    For MLP: convert W1 and W2 matrices to edge visualization data.
    Each matrix entry corresponds to an edge in the graph.
    """
    def _process_matrix(W, layer_name):
        flat = [w for row in W for w in row]
        abs_flat = [abs(w) for w in flat]
        max_abs = max(abs_flat) if abs_flat else 1.0
        edges = []
        idx = 0
        for i, row in enumerate(W):
            for j, w in enumerate(row):
                aw = abs(w)
                norm = aw / max_abs if max_abs > 0 else 0.0
                edges.append({
                    "edge_id": f"{layer_name}_{i}_{j}",
                    "from_neuron": j,
                    "to_neuron": i,
                    "weight": round(w, 6),
                    "stroke_width": round(0.5 + norm * 9.5, 2),
                    "normalized": round(norm, 4),
                    "positive": w >= 0
                })
                idx += 1
        return {"layer": layer_name, "edges": edges, "max_abs_weight": round(max_abs, 6)}

    return {
        "epoch": epoch,
        "W1": _process_matrix(W1, "input_to_hidden"),
        "W2": _process_matrix(W2, "hidden_to_output")
    }
