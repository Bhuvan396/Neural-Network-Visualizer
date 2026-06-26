# Performance Report
Generated: 2026-06-07 19:29:54

---

## 1. Computational Performance Profiles
This report documents the benchmark parameters of standard model configurations:

### Asymptotic Training & Inference Bounds:
1. **Perceptron**
   - Training: $O(N \cdot D \cdot C)$ | Inference: $O(D \cdot C)$
2. **MLP**
   - Training: $O(N \cdot (D \cdot H + H \cdot C))$ | Inference: $O(D \cdot H + H \cdot C)$
3. **CNN**
   - Training: $O(N \cdot \sum_l K_l^2 \cdot C_{in} \cdot C_{out} \cdot H_l \cdot W_l)$ | Inference: $O(\sum_l K^2 \cdot C_{in} \cdot C_{out} \cdot H \cdot W)$
4. **RNN**
   - Training: $O(N \cdot T \cdot (H^2 + D \cdot H))$ | Inference: $O(T \cdot H^2)$
5. **LSTM**
   - Training: $O(N \cdot T \cdot 4 \cdot (H^2 + D \cdot H))$ | Inference: $O(T \cdot 4 \cdot H^2)$
6. **Transformer**
   - Training: $O(N \cdot (T^2 \cdot D + T \cdot D^2))$ | Inference: $O(T^2 \cdot D)$
