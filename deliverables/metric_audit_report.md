# DAA Platform — Metric Audit Report (Section 9 Compliance)

This report documents the implementation of the **Metric Audit Layer** designed to satisfy the **Zero Fake Logic Policy**. Every metric displayed on the dashboard can be audited, showing the exact source file, mathematical formula, traceability path, runtime CPU computation time, and confidence rating.

---

## 1. Metric Audit Registry Mapping

The system registers and audits 12 key metrics. Below is the complete lineage map:

| Metric Key | Display Name | Source Module | Traceability Path | Math Computation Formula | Confidence |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `dataset_rows` | Dataset Row Count | `app/dataset_loader/loader.py` | `loader.load_csv_dataset` | `len(df)` — number of loaded records | High |
| `dataset_cols` | Dataset Column Count | `app/dataset_loader/loader.py` | `loader.load_csv_dataset` | `len(df.columns)` — column count | High |
| `graph_node_count`| Node Count ($|V|$) | `app/dataset_knowledge_graph/engine.py` | `engine.build_dataset_knowledge_graph` | $|V| = \text{Unique features/labels count}$ | High |
| `graph_edge_count`| Edge Count ($|E|$) | `app/dataset_knowledge_graph/engine.py` | `engine.build_dataset_knowledge_graph` | $|E| = \text{Dependency links matching threshold}$ | High |
| `graph_density` | Graph Density | `app/dataset_knowledge_graph/engine.py` | `engine.build_dataset_knowledge_graph` | $D = \frac{|E|}{|V|(|V|-1)}$ | High |
| `graph_diameter`| Graph Diameter | `app/dataset_knowledge_graph/engine.py` | `engine._compute_diameter` | $\max(\text{shortest\_path}(u, v))$ | High |
| `graph_connected_components` | Connected Components Count | `app/dataset_knowledge_graph/engine.py` | `engine._count_connected_components` | BFS component partitioning | High |
| `compatibility_score` | Suitability Score | `app/ranking_engine/ranking.py` | `ranking.rank_architectures` | $\sum (\text{weight}_f \cdot \text{score}_f)$ | Medium |
| `cache_hit_rate`| Gradient Cache Hit Rate | `app/dp_cache/cache.py` | `cache.stats` | $\frac{\text{hits}}{\text{hits} + \text{misses}}$ | High |
| `training_loss` | Epoch Loss | `app/learning_simulator/simulator.py` | `simulator.train_perceptron` / `train_mlp` | Cross-Entropy / Binary Cross Entropy loss | High |
| `training_accuracy` | Epoch Accuracy | `app/learning_simulator/simulator.py` | `simulator.train_perceptron` / `train_mlp` | $\frac{\text{correct}}{\text{total}}$ | High |
| `feature_importance` | Feature Importance Ratio | `app/learning_simulator/simulator.py` | `simulator.train_perceptron` / `train_mlp` | Normalized L1-norm of first layer weights | Medium |

---

## 2. Traceability & Measurement Mechanism

### 2.1. CPU Computation Time Measuring
All execution times are measured using Python's high-precision CPU counter:
```python
import time
t_start = time.perf_counter_ns()
# ... computation ...
elapsed_ms = (time.perf_counter_ns() - t_start) / 1_000_000.0
```
This is stored dynamically in the audit registry (`_EXECUTION_TIMES`) using `record_computation_time(metric_key, elapsed_ms)`.

### 2.2. Confidence Rating Criteria
* **High**: Metric is calculated directly and deterministically from raw data or exact mathematical definitions (e.g., number of rows, graph density, traversal paths).
* **Medium**: Metric relies on heuristics, approximations, or weighted model scoring criteria (e.g., compatibility score, feature importance approximation).
* **Low**: Metric contains high variance or lack of complete tracking information (not used for core system metrics).

---

## 3. Frontend Audit UI Integration
The frontend renders this data in the **Metric Audit Layer Log Panel** (`MetricAuditPanel.jsx`). 
* When a user hovers or clicks on any metric in the training, recommendation, or graph dashboards, the panel dynamically reveals the source code location, mathematical definition, traceability path, and the measured computation time.
* If a model has not run yet (e.g., training loss before running the simulator), the CPU computation time is shown as `Not yet measured`, preventing artificial or mock metrics.
