import numpy as np

def sigmoid(z):
    return 1.0 / (1.0 + np.exp(-np.clip(z, -500, 500)))

def relu(z):
    return np.maximum(0, z)

def softmax(z):
    exp_z = np.exp(z - np.max(z))
    return exp_z / exp_z.sum()

def forward_pass_perceptron(inputs: list, weights: list, bias: float) -> dict:
    """
    Single Perceptron forward pass.
    inputs: list of float feature values
    weights: list of floats, same length as inputs
    bias: float
    Returns: activations per layer and final output.
    """
    x = np.array(inputs, dtype=float)
    w = np.array(weights, dtype=float)
    z = float(np.dot(w, x) + bias)
    output = float(sigmoid(z))

    return {
        "layer_activations": {
            "input":  [round(v, 4) for v in x.tolist()],
            "output": [round(output, 4)]
        },
        "raw_outputs": {"z": round(z, 4), "sigmoid": round(output, 4)},
        "predicted_class": 1 if output >= 0.5 else 0
    }


def forward_pass_mlp(inputs: list, W1: list, b1: list, W2: list, b2: list) -> dict:
    """
    MLP forward pass with 1 hidden layer (ReLU) + output layer (Softmax).
    W1: (n_hidden x n_input) weight matrix
    b1: (n_hidden,) bias vector
    W2: (n_output x n_hidden) weight matrix
    b2: (n_output,) bias vector
    Returns: activations per layer.
    """
    x = np.array(inputs, dtype=float)
    W1_ = np.array(W1, dtype=float)
    b1_ = np.array(b1, dtype=float)
    W2_ = np.array(W2, dtype=float)
    b2_ = np.array(b2, dtype=float)

    # Hidden layer
    z1 = W1_ @ x + b1_
    a1 = relu(z1)

    # Output layer
    z2 = W2_ @ a1 + b2_
    a2 = softmax(z2)

    return {
        "layer_activations": {
            "input":  [round(v, 4) for v in x.tolist()],
            "hidden": [round(v, 4) for v in a1.tolist()],
            "output": [round(v, 4) for v in a2.tolist()]
        },
        "raw_outputs": {
            "z1": [round(v, 4) for v in z1.tolist()],
            "z2": [round(v, 4) for v in z2.tolist()]
        },
        "predicted_class": int(np.argmax(a2))
    }
