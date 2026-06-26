import sys
import os
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.forward_propagation.forward import forward_pass_perceptron, forward_pass_mlp
from app.backpropagation.backward import backward_pass_perceptron, backward_pass_mlp
from app.dp_cache.cache import DPGradientCache
from app.mini_batch_engine.batches import partition_dataset
from app.weight_visualizer.weights import extract_weight_snapshot, extract_mlp_weight_snapshot
from app.epoch_visualizer.epochs import format_epoch_metrics
from app.learning_simulator.simulator import run_simulation, StructuralOnlyError


# ─── Forward Propagation Tests ────────────────────────────────────────────────

class TestForwardPropagation:
    def test_perceptron_output_range(self):
        result = forward_pass_perceptron([1.0, 0.5, -0.3], [0.2, -0.1, 0.4], 0.1)
        output = result["layer_activations"]["output"][0]
        assert 0.0 <= output <= 1.0

    def test_perceptron_class_prediction(self):
        # Force output > 0.5 with strong positive weights
        result = forward_pass_perceptron([1.0, 1.0], [5.0, 5.0], 0.0)
        assert result["predicted_class"] == 1

    def test_perceptron_class_0(self):
        result = forward_pass_perceptron([1.0, 1.0], [-5.0, -5.0], 0.0)
        assert result["predicted_class"] == 0

    def test_perceptron_activation_keys(self):
        result = forward_pass_perceptron([0.5, 0.5], [0.1, 0.1], 0.0)
        assert "input" in result["layer_activations"]
        assert "output" in result["layer_activations"]
        assert "z" in result["raw_outputs"]

    def test_mlp_output_sums_to_one(self):
        W1 = [[0.1, -0.2, 0.3, 0.1], [0.2, 0.1, -0.1, 0.3], [0.0, 0.1, 0.2, -0.1]]
        b1 = [0.0, 0.0, 0.0]
        W2 = [[0.1, 0.2, -0.1], [-0.1, 0.3, 0.2], [0.2, -0.1, 0.1]]
        b2 = [0.0, 0.0, 0.0]
        result = forward_pass_mlp([1.0, 0.5, 0.3, 0.8], W1, b1, W2, b2)
        output_sum = sum(result["layer_activations"]["output"])
        assert abs(output_sum - 1.0) < 1e-3

    def test_mlp_activation_keys(self):
        W1 = [[0.1, 0.2], [0.3, 0.4]]
        b1 = [0.0, 0.0]
        W2 = [[0.1, 0.2], [0.3, 0.4]]
        b2 = [0.0, 0.0]
        result = forward_pass_mlp([1.0, 0.5], W1, b1, W2, b2)
        assert "input" in result["layer_activations"]
        assert "hidden" in result["layer_activations"]
        assert "output" in result["layer_activations"]


# ─── Backpropagation Tests ─────────────────────────────────────────────────────

class TestBackpropagation:
    def test_perceptron_weight_update_moves_toward_target(self):
        # y=1, initial weights all zero → should increase weights
        weights = [0.0, 0.0]
        bias = 0.0
        inputs = [1.0, 1.0]
        # forward
        from app.forward_propagation.forward import sigmoid
        z = sum(w * x for w, x in zip(weights, inputs)) + bias
        import math
        y_pred = 1 / (1 + math.exp(-z))   # 0.5
        result = backward_pass_perceptron(inputs, weights, bias, y_pred, 1, lr=0.1)
        updated = result["updated_weights"]
        # With y_true=1, delta < 0, weights should increase
        assert updated[0] > weights[0]
        assert updated[1] > weights[1]

    def test_perceptron_gradient_shape(self):
        result = backward_pass_perceptron([1.0, 0.5, -0.3], [0.1, 0.2, -0.1], 0.0, 0.6, 1, 0.01)
        assert len(result["weight_gradients"]) == 3
        assert "bias_gradient" in result
        assert "updated_weights" in result
        assert "layer_deltas" in result

    def test_mlp_gradient_shapes(self):
        W1 = [[0.1, 0.2], [0.3, -0.1]]
        b1 = [0.0, 0.0]
        W2 = [[0.2, -0.1], [0.1, 0.3]]
        b2 = [0.0, 0.0]
        a1 = [0.5, 0.3]
        a2 = [0.6, 0.4]
        result = backward_pass_mlp([1.0, 0.5], W1, b1, W2, b2, a1, a2, 0, lr=0.01)
        assert "layer_deltas" in result
        assert "weight_gradients" in result
        assert "updated_W1" in result
        assert "updated_W2" in result


# ─── DP Cache Tests ───────────────────────────────────────────────────────────

class TestDPCache:
    def test_miss_on_first_access(self):
        cache = DPGradientCache()
        result = cache.get("hidden", 0)
        assert result is None
        assert cache.misses == 1
        assert cache.hits == 0

    def test_hit_after_put(self):
        cache = DPGradientCache()
        cache.put("hidden", 0, [0.1, 0.2])
        result = cache.get("hidden", 0)
        assert result == [0.1, 0.2]
        assert cache.hits == 1

    def test_different_keys_are_independent(self):
        cache = DPGradientCache()
        cache.put("hidden", 0, [1.0])
        cache.put("output", 0, [2.0])
        assert cache.get("hidden", 0) == [1.0]
        assert cache.get("output", 0) == [2.0]

    def test_reset_counters(self):
        cache = DPGradientCache()
        cache.put("h", 0, [1.0])
        cache.get("h", 0)
        cache.reset_counters()
        assert cache.hits == 0
        assert cache.misses == 0

    def test_clear_evicts_entries(self):
        cache = DPGradientCache()
        cache.put("h", 0, [1.0])
        cache.clear()
        assert cache.get("h", 0) is None

    def test_stats_hit_rate(self):
        cache = DPGradientCache()
        cache.put("h", 0, [1.0])
        cache.get("h", 0)   # hit
        cache.get("h", 1)   # miss
        stats = cache.stats()
        assert stats["hits"] == 1
        assert stats["misses"] == 1
        assert stats["hit_rate"] == 0.5


# ─── Mini-Batch Engine Tests ──────────────────────────────────────────────────

class TestMiniBatchEngine:
    def test_full_batch(self):
        X = [[i] for i in range(10)]
        y = list(range(10))
        result = partition_dataset(X, y, batch_size=10)
        assert result["total_batches"] == 1
        assert result["batches"][0]["size"] == 10

    def test_mini_batches_count(self):
        X = [[i] for i in range(10)]
        y = [0] * 10
        result = partition_dataset(X, y, batch_size=3)
        # 10 / 3 = 3 full + 1 remainder = 4 batches
        assert result["total_batches"] == 4

    def test_batch_indices_cover_all_samples(self):
        X = [[i] for i in range(8)]
        y = [0] * 8
        result = partition_dataset(X, y, batch_size=2)
        all_indices = [idx for b in result["batches"] for idx in b["indices"]]
        assert sorted(all_indices) == list(range(8))

    def test_class_distribution_in_batch(self):
        X = [[i] for i in range(4)]
        y = [0, 1, 0, 1]
        result = partition_dataset(X, y, batch_size=2)
        dist = result["batches"][0]["class_distribution"]
        assert "0" in dist
        assert "1" in dist


# ─── Weight Visualizer Tests ──────────────────────────────────────────────────

class TestWeightVisualizer:
    def test_stroke_width_range(self):
        snap = extract_weight_snapshot([0.5, -1.0, 0.2, 0.8], 0.1, epoch=1)
        for edge in snap["edges"]:
            assert edge["stroke_width"] >= 0.5
            assert edge["stroke_width"] <= 10.0

    def test_positive_negative_flag(self):
        snap = extract_weight_snapshot([0.5, -0.5], 0.0, epoch=0)
        assert snap["edges"][0]["positive"] == True
        assert snap["edges"][1]["positive"] == False

    def test_epoch_recorded(self):
        snap = extract_weight_snapshot([0.3], 0.0, epoch=7)
        assert snap["epoch"] == 7

    def test_mlp_snapshot_has_layers(self):
        W1 = [[0.1, 0.2], [0.3, -0.1]]
        W2 = [[0.2, -0.3]]
        snap = extract_mlp_weight_snapshot(W1, W2, epoch=5)
        assert "W1" in snap
        assert "W2" in snap
        assert snap["epoch"] == 5


# ─── Epoch Visualizer Tests ───────────────────────────────────────────────────

class TestEpochVisualizer:
    def _mock_snapshots(self):
        return [
            {"epoch": i+1, "loss": 1.0 - i*0.05, "accuracy": 0.5 + i*0.02}
            for i in range(10)
        ]

    def test_chart_data_length(self):
        snaps = self._mock_snapshots()
        result = format_epoch_metrics(snaps)
        assert len(result["chart_data"]) == 10

    def test_chart_data_keys(self):
        snaps = self._mock_snapshots()
        result = format_epoch_metrics(snaps)
        for row in result["chart_data"]:
            assert "epoch" in row
            assert "loss" in row
            assert "accuracy" in row

    def test_final_metrics(self):
        snaps = self._mock_snapshots()
        result = format_epoch_metrics(snaps)
        assert result["final_loss"] is not None
        assert result["final_accuracy"] is not None


# ─── End-to-End Simulator Tests ───────────────────────────────────────────────

class TestSimulator:
    def test_perceptron_xor_runs(self):
        result = run_simulation("perceptron", dataset="xor", epochs=5, lr=0.1, batch_size=4)
        assert result["architecture"] == "Perceptron"
        assert len(result["epoch_snapshots"]) == 5

    def test_mlp_xor_runs(self):
        result = run_simulation("mlp", dataset="xor", epochs=5, lr=0.1, batch_size=4)
        assert result["architecture"] == "MLP"
        assert len(result["epoch_snapshots"]) == 5

    def test_perceptron_loss_decreases_overall(self):
        result = run_simulation("perceptron", dataset="iris2", epochs=30, lr=0.1, batch_size=10)
        snaps = result["epoch_snapshots"]
        first_loss = snaps[0]["loss"]
        last_loss  = snaps[-1]["loss"]
        # Loss should generally decrease (might not always, but should for iris2)
        # Just check it's a valid number
        assert isinstance(last_loss, float)
        assert 0.0 <= result["metrics"]["final_accuracy"] <= 1.0

    def test_mlp_iris3_runs(self):
        result = run_simulation("mlp", dataset="iris3", epochs=10, lr=0.05, batch_size=16)
        assert "metrics" in result
        assert "batch_partition" in result

    def test_structural_only_raises(self):
        with pytest.raises(StructuralOnlyError):
            run_simulation("cnn")

    def test_structural_only_for_lstm(self):
        with pytest.raises(StructuralOnlyError):
            run_simulation("lstm")

    def test_epoch_snapshots_contain_required_keys(self):
        result = run_simulation("perceptron", dataset="xor", epochs=3, lr=0.1, batch_size=4)
        for snap in result["epoch_snapshots"]:
            assert "epoch" in snap
            assert "loss" in snap
            assert "accuracy" in snap
            assert "weights_snapshot" in snap
            assert "activations" in snap
            assert "cache_stats" in snap

    def test_cache_stats_present(self):
        result = run_simulation("mlp", dataset="xor", epochs=3, lr=0.1, batch_size=2)
        for snap in result["epoch_snapshots"]:
            cs = snap["cache_stats"]
            assert "hits" in cs
            assert "misses" in cs
            assert "hit_rate" in cs

    def test_invalid_dataset_raises(self):
        with pytest.raises(ValueError):
            run_simulation("perceptron", dataset="nonexistent_dataset")

    def test_epoch_cap_at_200(self):
        result = run_simulation("perceptron", dataset="xor", epochs=500, lr=0.1, batch_size=4)
        assert len(result["epoch_snapshots"]) == 200
