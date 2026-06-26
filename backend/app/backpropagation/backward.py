import numpy as np

def sigmoid(z):
    return 1.0 / (1.0 + np.exp(-np.clip(z, -500, 500)))

def backward_pass_perceptron(
    inputs: list,
    weights: list,
    bias: float,
    y_pred: float,
    y_true: int,
    lr: float
) -> dict:
    """
    Perceptron backprop (gradient descent on sigmoid cross-entropy).
    Returns updated weights, bias, and gradient info.
    """
    x = np.array(inputs, dtype=float)
    w = np.array(weights, dtype=float)

    # Output error (dL/dz for binary cross-entropy + sigmoid)
    delta = y_pred - y_true
    dw = delta * x
    db = delta

    # Update
    w_new = w - lr * dw
    b_new = bias - lr * db

    return {
        "delta": round(float(delta), 6),
        "weight_gradients": [round(float(g), 6) for g in dw.tolist()],
        "bias_gradient": round(float(db), 6),
        "updated_weights": w_new.tolist(),
        "updated_bias": float(b_new),
        "layer_deltas": {
            "output": [round(float(delta), 6)]
        }
    }


def backward_pass_mlp(
    inputs: list,
    W1: list, b1: list, W2: list, b2: list,
    a1: list,           # hidden layer activations from forward pass
    a2: list,           # output layer activations (softmax) from forward pass
    y_true: int,        # class index
    lr: float
) -> dict:
    """
    MLP backprop using chain rule.
    Softmax + cross-entropy output, ReLU hidden.
    Returns weight gradients and updated params.
    """
    x   = np.array(inputs, dtype=float)
    W1_ = np.array(W1, dtype=float)
    b1_ = np.array(b1, dtype=float)
    W2_ = np.array(W2, dtype=float)
    b2_ = np.array(b2, dtype=float)
    a1_ = np.array(a1, dtype=float)
    a2_ = np.array(a2, dtype=float)

    # Output layer delta (softmax + cross-entropy combined)
    delta2 = a2_.copy()
    delta2[y_true] -= 1.0          # dL/dz2

    # Hidden layer delta (ReLU derivative)
    dz1 = (W2_.T @ delta2) * (a1_ > 0).astype(float)

    # Gradients
    dW2 = np.outer(delta2, a1_)
    db2 = delta2
    dW1 = np.outer(dz1, x)
    db1 = dz1

    # Update
    W1_new = W1_ - lr * dW1
    b1_new = b1_ - lr * db1
    W2_new = W2_ - lr * dW2
    b2_new = b2_ - lr * db2

    def _round_matrix(m):
        return [[float(v) for v in row] for row in m.tolist()]

    return {
        "layer_deltas": {
            "output": [round(float(v), 6) for v in delta2.tolist()],
            "hidden": [round(float(v), 6) for v in dz1.tolist()]
        },
        "weight_gradients": {
            "W1": [[round(float(v), 6) for v in row] for row in dW1.tolist()],
            "W2": [[round(float(v), 6) for v in row] for row in dW2.tolist()]
        },
        "updated_W1": _round_matrix(W1_new),
        "updated_b1": [float(v) for v in b1_new.tolist()],
        "updated_W2": _round_matrix(W2_new),
        "updated_b2": [float(v) for v in b2_new.tolist()]
    }
