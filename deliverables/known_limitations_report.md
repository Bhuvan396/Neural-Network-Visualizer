# Known Limitations Report
Generated: 2026-06-07 19:29:54

---

## 1. Known Architectural Limitations
1. **CNN/RNN/LSTM/Transformer Training**: These models require specialized tensor execution contexts (GPUs/CUDA). The learning simulator runs structural graph visualization only for these heavy networks; real optimization is bounded to Perceptron and MLP.
2. **Topological Sort Cycles**: Kahn's algorithm requires a Directed Acyclic Graph. Undirected correlation links between symmetric features are treated as directed source-target paths during graph traversals; cycles are filtered out.
3. **Correlation Dimension Cap**: Datasets with features > 50 truncate correlation matrices to the first 50 features to prevent browser canvas rendering freezes.
