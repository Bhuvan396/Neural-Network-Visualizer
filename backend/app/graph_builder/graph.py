import numpy as np
from app.graph_models.models import Node, Edge, Graph

# ─── Layout helpers ──────────────────────────────────────────────────────────

def _layout_nodes(nodes: list, width: float = 900, height: float = 500) -> None:
    """Assign x,y positions by layer using equal-spacing."""
    from collections import defaultdict
    layer_nodes = defaultdict(list)
    for n in nodes:
        layer_nodes[n.layer].append(n)

    layers = sorted(layer_nodes.keys())
    n_layers = len(layers)
    x_step = width / max(n_layers + 1, 2)

    for i, layer in enumerate(layers):
        members = layer_nodes[layer]
        n_members = len(members)
        y_step = height / max(n_members + 1, 2)
        for j, node in enumerate(members):
            node.x = round((i + 1) * x_step, 1)
            node.y = round((j + 1) * y_step, 1)

def _connect(graph: Graph, src_id: str, tgt_id: str, dep_type: str = "feedforward", weight: float = 0.0):
    eid = f"e_{src_id}_{tgt_id}"
    edge = Edge(id=eid, source=src_id, target=tgt_id, dep_type=dep_type, weight=weight)
    graph.edges.append(edge)
    # Register in adjacency list
    graph.adj.setdefault(src_id, [])
    if tgt_id not in graph.adj[src_id]:
        graph.adj[src_id].append(tgt_id)
    # Track on nodes
    ndict = graph.node_dict()
    if src_id in ndict:
        ndict[src_id].outgoing.append(eid)
    if tgt_id in ndict:
        ndict[tgt_id].incoming.append(eid)


# ─── Architecture Builders ────────────────────────────────────────────────────

def build_perceptron_graph(n_inputs: int = 3, feature_names: list[str] = None, class_names: list[str] = None) -> Graph:
    """
    Perceptron: n_inputs input nodes → 1 output neuron (direct edges).
    Bias node included on the input layer.
    """
    g = Graph(architecture="Perceptron")

    if feature_names:
        for i, name in enumerate(feature_names):
            g.nodes.append(Node(id=f"x{i}", label=name, layer=0, node_type="input"))
        n_inputs = len(feature_names)
    else:
        for i in range(n_inputs):
            g.nodes.append(Node(id=f"x{i}", label=f"x{i+1}", layer=0, node_type="input"))
    # Bias
    g.nodes.append(Node(id="b0", label="Bias", layer=0, node_type="input"))

    # Output neuron(s)
    if class_names:
        for k, name in enumerate(class_names):
            g.nodes.append(Node(id=f"out_{k}", label=name, layer=1, node_type="output"))
    else:
        g.nodes.append(Node(id="out", label="ŷ", layer=1, node_type="output"))

    # Full connections from inputs + bias to outputs
    rng = np.random.default_rng(42)
    output_ids = [n.id for n in g.nodes if n.node_type == "output"]
    for n in g.nodes:
        if n.node_type == "input":
            for out_id in output_ids:
                w = round(float(rng.uniform(-1, 1)), 4)
                _connect(g, n.id, out_id, dep_type="feedforward", weight=w)

    _layout_nodes(g.nodes)
    return g


def build_mlp_graph(n_inputs: int = 4, n_hidden: int = 5, n_outputs: int = 3, feature_names: list[str] = None, class_names: list[str] = None) -> Graph:
    """
    MLP: Input layer → Hidden layer (ReLU) → Output layer (Softmax).
    Real weights drawn from Xavier initialization.
    """
    g = Graph(architecture="MLP")
    rng = np.random.default_rng(42)

    def xavier(fan_in, fan_out):
        lim = np.sqrt(6 / (fan_in + fan_out))
        return round(float(rng.uniform(-lim, lim)), 4)

    # Input layer
    if feature_names:
        for i, name in enumerate(feature_names):
            g.nodes.append(Node(id=f"x{i}", label=name, layer=0, node_type="input"))
        n_inputs = len(feature_names)
    else:
        for i in range(n_inputs):
            g.nodes.append(Node(id=f"x{i}", label=f"x{i+1}", layer=0, node_type="input"))

    g.nodes.append(Node(id="b0", label="Bias", layer=0, node_type="input"))

    # Hidden layer
    for j in range(n_hidden):
        g.nodes.append(Node(id=f"h{j}", label=f"H{j+1}", layer=1, node_type="hidden"))
    g.nodes.append(Node(id="b1", label="Bias", layer=1, node_type="hidden"))

    # Output layer
    if class_names:
        for k, name in enumerate(class_names):
            g.nodes.append(Node(id=f"o{k}", label=name, layer=2, node_type="output"))
        n_outputs = len(class_names)
    else:
        for k in range(n_outputs):
            g.nodes.append(Node(id=f"o{k}", label=f"O{k+1}", layer=2, node_type="output"))

    # Connect input → hidden
    input_ids = [f"x{i}" for i in range(n_inputs)] + ["b0"]
    hidden_ids = [f"h{j}" for j in range(n_hidden)]
    for inp in input_ids:
        for hid in hidden_ids:
            w = xavier(n_inputs + 1, n_hidden)
            _connect(g, inp, hid, weight=w)
    # Bias → hidden
    for hid in hidden_ids:
        _connect(g, "b1", hid, weight=0.0)

    # Connect hidden → output (bias too)
    output_ids = [f"o{k}" for k in range(n_outputs)]
    for hid in hidden_ids:
        for out in output_ids:
            w = xavier(n_hidden + 1, n_outputs)
            _connect(g, hid, out, weight=w)
    for out in output_ids:
        _connect(g, "b1", out, weight=0.0)

    _layout_nodes(g.nodes)
    return g



def build_cnn_graph() -> Graph:
    """
    CNN: block-level structural graph.
    Input → Conv1 → Pool1 → Conv2 → Pool2 → Flatten → FC → Output
    """
    g = Graph(architecture="CNN")
    blocks = [
        ("input",   "Input\n(H×W×C)",      0,  "input"),
        ("conv1",   "Conv Layer 1\n(ReLU)", 1,  "block"),
        ("pool1",   "MaxPool 1",            2,  "block"),
        ("conv2",   "Conv Layer 2\n(ReLU)", 3,  "block"),
        ("pool2",   "MaxPool 2",            4,  "block"),
        ("flatten", "Flatten",              5,  "block"),
        ("fc",      "FC Layer\n(ReLU)",     6,  "block"),
        ("output",  "Output\n(Softmax)",    7,  "output"),
    ]
    for bid, label, layer, ntype in blocks:
        g.nodes.append(Node(id=bid, label=label, layer=layer, node_type=ntype))

    for i in range(len(blocks) - 1):
        _connect(g, blocks[i][0], blocks[i+1][0], dep_type="feedforward")

    _layout_nodes(g.nodes, width=1100, height=300)
    return g


def build_rnn_graph(n_timesteps: int = 4) -> Graph:
    """
    RNN: unrolled across T timesteps.
    x_t → h_t → y_t, with h_{t-1} → h_t recurrent edge.
    """
    g = Graph(architecture="RNN")

    for t in range(n_timesteps):
        g.nodes.append(Node(id=f"x{t}", label=f"x{t+1}", layer=t*3,     node_type="input"))
        g.nodes.append(Node(id=f"h{t}", label=f"h{t+1}", layer=t*3+1,   node_type="hidden"))
        g.nodes.append(Node(id=f"y{t}", label=f"y{t+1}", layer=t*3+2,   node_type="output"))

        _connect(g, f"x{t}", f"h{t}", dep_type="feedforward")
        _connect(g, f"h{t}", f"y{t}", dep_type="feedforward")
        if t > 0:
            _connect(g, f"h{t-1}", f"h{t}", dep_type="recurrent")

    _layout_nodes(g.nodes, width=1100, height=300)
    return g


def build_lstm_graph(n_timesteps: int = 3) -> Graph:
    """
    LSTM: unrolled per timestep with gate blocks.
    x_t + h_{t-1} → [InputGate, ForgetGate, OutputGate] → CellState → h_t → y_t
    """
    g = Graph(architecture="LSTM")
    x_offset = 8   # layers per timestep

    for t in range(n_timesteps):
        base = t * x_offset
        x_id     = f"x{t}"
        ig_id    = f"ig{t}"
        fg_id    = f"fg{t}"
        og_id    = f"og{t}"
        cs_id    = f"cs{t}"
        h_id     = f"h{t}"
        y_id     = f"y{t}"

        g.nodes.append(Node(id=x_id,  label=f"x{t+1}",        layer=base,   node_type="input"))
        g.nodes.append(Node(id=ig_id, label="Input\nGate",     layer=base+2, node_type="block"))
        g.nodes.append(Node(id=fg_id, label="Forget\nGate",    layer=base+2, node_type="block"))
        g.nodes.append(Node(id=og_id, label="Output\nGate",    layer=base+2, node_type="block"))
        g.nodes.append(Node(id=cs_id, label="Cell\nState",     layer=base+4, node_type="block"))
        g.nodes.append(Node(id=h_id,  label=f"h{t+1}",         layer=base+5, node_type="hidden"))
        g.nodes.append(Node(id=y_id,  label=f"y{t+1}",         layer=base+6, node_type="output"))

        for gate in [ig_id, fg_id, og_id]:
            _connect(g, x_id, gate, dep_type="feedforward")
        for gate in [ig_id, fg_id, og_id]:
            _connect(g, gate, cs_id, dep_type="gate")
        _connect(g, cs_id, h_id, dep_type="feedforward")
        _connect(g, h_id, y_id, dep_type="feedforward")

        if t > 0:
            _connect(g, f"h{t-1}", ig_id, dep_type="recurrent")
            _connect(g, f"h{t-1}", fg_id, dep_type="recurrent")
            _connect(g, f"h{t-1}", og_id, dep_type="recurrent")

    _layout_nodes(g.nodes, width=1400, height=500)
    return g


def build_transformer_graph() -> Graph:
    """
    Transformer encoder block structural graph.
    Embedding → MultiHeadAttn → AddNorm → FFN → AddNorm → Output
    """
    g = Graph(architecture="Transformer")
    blocks = [
        ("emb",      "Token\nEmbedding",      0, "input"),
        ("pos",      "Positional\nEncoding",   1, "block"),
        ("mha",      "Multi-Head\nAttention",  2, "block"),
        ("add1",     "Add &\nNorm",            3, "block"),
        ("ffn",      "Feed-Forward\nNetwork",  4, "block"),
        ("add2",     "Add &\nNorm",            5, "block"),
        ("out",      "Output\nProjection",     6, "output"),
    ]
    for bid, label, layer, ntype in blocks:
        g.nodes.append(Node(id=bid, label=label, layer=layer, node_type=ntype))

    # Main path
    main_chain = ["emb", "pos", "mha", "add1", "ffn", "add2", "out"]
    for i in range(len(main_chain) - 1):
        _connect(g, main_chain[i], main_chain[i+1], dep_type="feedforward")

    # Skip connections (residual)
    _connect(g, "pos", "add1", dep_type="attention")   # residual bypass attention
    _connect(g, "add1", "add2", dep_type="attention")  # residual bypass FFN

    _layout_nodes(g.nodes, width=1000, height=300)
    return g


# ─── Registry ─────────────────────────────────────────────────────────────────

ARCH_BUILDERS = {
    "perceptron":   build_perceptron_graph,
    "mlp":          build_mlp_graph,
    "cnn":          build_cnn_graph,
    "rnn":          build_rnn_graph,
    "lstm":         build_lstm_graph,
    "transformer":  build_transformer_graph,
}


def build_graph(architecture: str) -> Graph:
    key = architecture.lower()
    if key not in ARCH_BUILDERS:
        raise ValueError(f"Unknown architecture '{architecture}'. Choose from: {list(ARCH_BUILDERS.keys())}")
    return ARCH_BUILDERS[key]()


def build_graph_with_features(
    architecture: str,
    feature_names: list[str],
    class_names: list[str] = None,
    n_hidden: int = 8
) -> Graph:
    key = architecture.lower()
    if key == "perceptron":
        return build_perceptron_graph(feature_names=feature_names, class_names=class_names)
    elif key == "mlp":
        return build_mlp_graph(feature_names=feature_names, class_names=class_names, n_hidden=n_hidden)
    elif key == "cnn":
        g = build_cnn_graph()
        # Update labels of input nodes to mention feature count
        for n in g.nodes:
            if n.node_type == "input":
                n.label = f"Input\n({len(feature_names)} features)"
        return g
    elif key == "rnn":
        g = Graph(architecture="RNN")
        n_timesteps = min(len(feature_names), 8) if feature_names else 4
        for t in range(n_timesteps):
            x_label = feature_names[t] if (feature_names and t < len(feature_names)) else f"x{t+1}"
            g.nodes.append(Node(id=f"x{t}", label=x_label, layer=t*3, node_type="input"))
            g.nodes.append(Node(id=f"h{t}", label=f"h{t+1}", layer=t*3+1, node_type="hidden"))
            
            y_label = class_names[0] if (class_names and t == n_timesteps - 1) else f"y{t+1}"
            g.nodes.append(Node(id=f"y{t}", label=y_label, layer=t*3+2, node_type="output"))

            _connect(g, f"x{t}", f"h{t}", dep_type="feedforward")
            _connect(g, f"h{t}", f"y{t}", dep_type="feedforward")
            if t > 0:
                _connect(g, f"h{t-1}", f"h{t}", dep_type="recurrent")
        _layout_nodes(g.nodes, width=1100, height=300)
        return g
    elif key == "lstm":
        g = Graph(architecture="LSTM")
        n_timesteps = min(len(feature_names), 5) if feature_names else 3
        x_offset = 8
        for t in range(n_timesteps):
            base = t * x_offset
            x_id = f"x{t}"
            ig_id = f"ig{t}"
            fg_id = f"fg{t}"
            og_id = f"og{t}"
            cs_id = f"cs{t}"
            h_id = f"h{t}"
            y_id = f"y{t}"

            x_label = feature_names[t] if (feature_names and t < len(feature_names)) else f"x{t+1}"
            g.nodes.append(Node(id=x_id, label=x_label, layer=base, node_type="input"))
            g.nodes.append(Node(id=ig_id, label="Input\nGate", layer=base+2, node_type="block"))
            g.nodes.append(Node(id=fg_id, label="Forget\nGate", layer=base+2, node_type="block"))
            g.nodes.append(Node(id=og_id, label="Output\nGate", layer=base+2, node_type="block"))
            g.nodes.append(Node(id=cs_id, label="Cell\nState", layer=base+4, node_type="block"))
            g.nodes.append(Node(id=h_id, label=f"h{t+1}", layer=base+5, node_type="hidden"))
            
            y_label = class_names[0] if (class_names and t == n_timesteps - 1) else f"y{t+1}"
            g.nodes.append(Node(id=y_id, label=y_label, layer=base+6, node_type="output"))

            for gate in [ig_id, fg_id, og_id]:
                _connect(g, x_id, gate, dep_type="feedforward")
            for gate in [ig_id, fg_id, og_id]:
                _connect(g, gate, cs_id, dep_type="gate")
            _connect(g, cs_id, h_id, dep_type="feedforward")
            _connect(g, h_id, y_id, dep_type="feedforward")

            if t > 0:
                _connect(g, f"h{t-1}", ig_id, dep_type="recurrent")
                _connect(g, f"h{t-1}", fg_id, dep_type="recurrent")
                _connect(g, f"h{t-1}", og_id, dep_type="recurrent")

        _layout_nodes(g.nodes, width=1400, height=500)
        return g
    elif key == "transformer":
        g = build_transformer_graph()
        for n in g.nodes:
            if n.node_type == "input":
                n.label = f"Token Embedding\n({len(feature_names)} features)"
        return g
    else:
        raise ValueError(f"Unknown architecture '{architecture}'. Choose from: {list(ARCH_BUILDERS.keys())}")

