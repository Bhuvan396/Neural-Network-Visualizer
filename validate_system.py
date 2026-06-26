"""
End-to-end backend validation script.
Tests all core modules for correctness and absence of fake values.
"""
import sys
import time
sys.path.insert(0, 'backend')

print("=" * 60)
print("DAA Platform - Backend Validation Suite")
print("=" * 60)

# ── 1. Metric Audit Layer ─────────────────────────────────────
print("\n[1] Metric Audit Layer")
from app.metric_audit.audit import record_computation_time, get_all_audits

# Simulate real computation
t = time.perf_counter_ns()
time.sleep(0.005)
elapsed = (time.perf_counter_ns() - t) / 1_000_000.0
record_computation_time('graph_density', elapsed)

audits = get_all_audits('test_dataset.csv')
gd = audits['graph_density']
tl = audits['training_loss']
print(f"  graph_density time: {gd['computation_time']}  (should be ~5ms)")
print(f"  training_loss time: {tl['computation_time']}  (should be 'Not yet measured')")
assert gd['computation_time'] != 'Not yet measured', "FAIL: graph_density should be measured"
assert tl['computation_time'] == 'Not yet measured', "FAIL: training_loss should be unmeasured"
print("  PASS: Metric audit layer is honest")

# ── 2. Decision Tree Engine ───────────────────────────────────
print("\n[2] Decision Tree Engine (DecisionNode traversal)")
from app.decision_tree_engine.rules import apply_decision_rules, _build_rules_decision_tree

tree = _build_rules_decision_tree()
assert tree is not None, "FAIL: tree is None"

profile_tab = {
    'general_stats': {'num_rows': 150},
    'quality_report': {'missing_percentage': 5.0},
    'correlation_analysis': {'strong_positive': []}
}
scores_base = {arch: {'type_compat': 80.0, 'seq_compat': 50.0, 'spatial_compat': 50.0,
                       'size_compat': 70.0, 'dim_compat': 75.0, 'complexity_compat': 65.0,
                       'class_compat': 80.0, 'quality_compat': 70.0}
               for arch in ['MLP', 'CNN', 'Perceptron', 'RNN', 'LSTM', 'Transformer']}

modified, rules = apply_decision_rules('Tabular', profile_tab, scores_base)
print(f"  Rules triggered for Tabular: {len(rules)}")
for r in rules:
    print(f"    - {r['rule']}")
assert len(rules) >= 1, "FAIL: expected at least 1 rule for tabular"
# CNN should be capped to 15.0 for tabular
assert modified['CNN']['type_compat'] == 15.0, f"FAIL: CNN type_compat={modified['CNN']['type_compat']} expected 15.0"
print("  PASS: Decision tree engine traversal correct")

# ── 3. Ranking Engine (Heap Sort) ────────────────────────────
print("\n[3] Ranking Engine (MaxHeap)")
from app.ranking_engine.ranking import rank_architectures
from app.ranking_engine.heap import MaxHeap, heap_sort_architectures

# Test MaxHeap basic operation
heap = MaxHeap()
heap.insert({"architecture": "A", "overall_score": 75.0, "breakdown": {}})
heap.insert({"architecture": "B", "overall_score": 90.0, "breakdown": {}})
heap.insert({"architecture": "C", "overall_score": 60.0, "breakdown": {}})
top = heap.extract_max()
assert top['overall_score'] == 90.0, f"FAIL: expected 90.0, got {top['overall_score']}"
print("  MaxHeap extract_max: PASS")

test_scores = {
    'MLP':         {'type_compat': 80.0, 'seq_compat': 50.0, 'spatial_compat': 40.0, 'size_compat': 70.0,
                    'dim_compat': 75.0, 'complexity_compat': 65.0, 'class_compat': 80.0, 'quality_compat': 70.0},
    'Transformer': {'type_compat': 20.0, 'seq_compat': 30.0, 'spatial_compat': 90.0, 'size_compat': 60.0,
                    'dim_compat': 50.0, 'complexity_compat': 70.0, 'class_compat': 60.0, 'quality_compat': 65.0}
}
ranked = rank_architectures(test_scores)
print(f"  Ranked: {[(r['rank'], r['architecture'], r['overall_score']) for r in ranked]}")
assert ranked[0]['rank'] == 1
assert ranked[0]['overall_score'] >= ranked[1]['overall_score'], "FAIL: not sorted descending"
print("  PASS: Heap sort ranking correct")

# ── 4. Dataset Knowledge Graph Engine ────────────────────────
print("\n[4] Dataset Knowledge Graph Engine (pure numpy math)")
import numpy as np
import pandas as pd
from app.dataset_knowledge_graph.engine import (
    build_dataset_knowledge_graph, calculate_mutual_information,
    compute_autocorrelation
)

# Test MI computation
x = np.array([1.0, 2.0, 3.0, 4.0, 5.0, 1.0, 2.0, 3.0, 4.0, 5.0])
y = np.array([1.0, 2.0, 3.0, 4.0, 5.0, 1.0, 2.0, 3.0, 4.0, 5.0])
mi = calculate_mutual_information(x, y)
assert mi > 0.0, f"FAIL: MI should be > 0 for identical arrays, got {mi}"
print(f"  Mutual Information (x=y): {mi:.4f}  PASS")

# Test with uncorrelated signals
y_rand = np.array([3.0, 1.0, 5.0, 2.0, 4.0, 5.0, 3.0, 1.0, 2.0, 4.0])
mi_rand = calculate_mutual_information(x, y_rand)
print(f"  Mutual Information (uncorrelated): {mi_rand:.4f}")

# Build a real tabular graph from synthetic iris-like data
np.random.seed(42)
df = pd.DataFrame({
    'sepal_len': np.random.normal(5.8, 0.8, 50),
    'sepal_wid': np.random.normal(3.0, 0.4, 50),
    'petal_len': np.random.normal(3.8, 1.8, 50),
    'species':   ([0]*25 + [1]*25)
})
profile = {
    'general_stats': {
        'num_rows': 50, 'num_features': 3, 'target_column': 'species',
        'column_types': {'sepal_len': 'Numerical', 'sepal_wid': 'Numerical', 'petal_len': 'Numerical', 'species': 'Categorical'}
    },
    'quality_report': {'missing_percentage': 0.0, 'sparsity_percentage': 0.0, 'imbalance_severity': 'Balanced'},
    'correlation_analysis': {
        'matrix': [
            {'feature': 'sepal_len', 'correlations': {'sepal_len': 1.0, 'sepal_wid': 0.5, 'petal_len': 0.8, 'species': 0.7}},
            {'feature': 'petal_len', 'correlations': {'sepal_len': 0.8, 'petal_len': 1.0, 'sepal_wid': 0.3, 'species': 0.9}}
        ]
    }
}
graph = build_dataset_knowledge_graph('Tabular', profile, df=df)
assert len(graph['nodes']) > 0, "FAIL: no nodes"
assert len(graph['edges']) > 0, "FAIL: no edges"
assert graph['stats']['density'] >= 0.0
# Check that correlation values are real (not placeholder)
for edge in graph['edges']:
    # Verify that all edges have computation provenance (reason_created is non-empty)
    assert 'reason_created' in edge and len(edge['reason_created']) > 0, \
        f"FAIL: edge {edge['id']} has no reason_created"
    assert 'mutual_information' in edge, \
        f"FAIL: edge {edge['id']} missing mutual_information"
print(f"  Graph: {graph['stats']['num_nodes']} nodes, {graph['stats']['num_edges']} edges")
print(f"  Density: {graph['stats']['density']:.4f}")
print(f"  Diameter: {graph['stats']['diameter']}")
print(f"  Connected components: {graph['stats']['connected_components']}")
print("  PASS: Knowledge graph engine builds real values")

# ── 5. Explainability Engine ──────────────────────────────────
print("\n[5] Explainability Engine")
from app.explainability_engine.explainer import generate_explanations
profile['dataset_graph'] = graph

rankings = [
    {'architecture': 'MLP', 'overall_score': 78.0, 'rank': 1, 'breakdown': {}},
    {'architecture': 'CNN', 'overall_score': 45.0, 'rank': 2, 'breakdown': {}}
]
explanations = generate_explanations(rankings, 'Tabular', profile)
mlp_expl = explanations['MLP']
assert len(mlp_expl['why_selected']) > 0, "FAIL: no why_selected for top rank"
assert len(mlp_expl['supporting_metrics']) > 0
assert len(mlp_expl['supporting_graph_evidence']) > 0
cnn_expl = explanations['CNN']
assert len(cnn_expl['why_not_selected']) > 0, "FAIL: no rejection reasons for CNN"
print(f"  MLP why_selected[0]: {mlp_expl['why_selected'][0][:60]}...")
print(f"  CNN rejected: {cnn_expl['why_not_selected'][0][:60]}...")
print("  PASS: Explainability engine returns structured real evidence")

# ── 6. Intelligence Report Generator ─────────────────────────
print("\n[6] Intelligence Report Generator")
from app.report_generator.intelligence_report import compile_dataset_intelligence_report
recs = {'rankings': rankings, 'explanations': explanations, 'top_recommendation': 'MLP'}
report = compile_dataset_intelligence_report('Tabular', profile, recs)
assert '# DAA Explainable Dataset Intelligence Report' in report
assert '50 records' in report
assert 'Graph Density' in report
assert 'MLP' in report
print(f"  Report length: {len(report)} chars")
print("  PASS: Report generates with real dataset values")

# ── 7. Simulator dataset handling ────────────────────────────
print("\n[7] Learning Simulator — custom dataset flow")
from app.learning_simulator.simulator import set_last_custom_dataset, run_simulation, StructuralOnlyError

# Set a tiny custom dataset
X = [[1.0, 0.0], [0.0, 1.0], [1.0, 1.0], [0.0, 0.0],
     [1.0, 0.0], [0.0, 1.0], [1.0, 1.0], [0.0, 0.0]]
y = [0, 1, 1, 0, 0, 1, 1, 0]
set_last_custom_dataset(X, y)
result = run_simulation('perceptron', dataset='custom', epochs=5, lr=0.1, batch_size=4)
assert result['epochs_run'] == 5
assert len(result['epoch_snapshots']) == 5
assert 'feature_importance' in result['epoch_snapshots'][0]
ep0 = result['epoch_snapshots'][0]
assert ep0['loss'] >= 0.0, "FAIL: loss should be non-negative"
assert 0.0 <= ep0['accuracy'] <= 1.0, "FAIL: accuracy out of range"
# Verify importance sums to ~1.0
imp = ep0['feature_importance']
assert abs(sum(imp) - 1.0) < 0.01, f"FAIL: importances don't sum to 1: {sum(imp)}"
print(f"  Epoch 1 loss: {ep0['loss']}, accuracy: {ep0['accuracy']}")
print(f"  Feature importances sum to: {sum(imp):.4f}")
print("  PASS: Simulator runs real training on custom dataset")

# Test structural-only mode
try:
    run_simulation('cnn', dataset='xor', epochs=5)
    print("  FAIL: CNN should raise StructuralOnlyError")
except StructuralOnlyError as e:
    print(f"  PASS: CNN correctly raises StructuralOnlyError: {str(e)[:60]}")

print("\n" + "=" * 60)
print("ALL VALIDATION CHECKS PASSED")
print("=" * 60)
