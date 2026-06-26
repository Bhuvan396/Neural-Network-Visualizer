"""
Decision Tree Rules Engine.
Refactored to model rules using an explicit Decision Tree node structure traversed recursively.
"""
from typing import Dict, List, Any, Tuple

class DecisionNode:
    def __init__(
        self,
        feature: str = None,
        operator: str = None,
        value: Any = None,
        true_branch: "DecisionNode" = None,
        false_branch: "DecisionNode" = None,
        rules: List[Dict[str, Any]] = None
    ):
        self.feature = feature
        self.operator = operator
        self.value = value
        self.true_branch = true_branch
        self.false_branch = false_branch
        self.rules = rules or []

    def evaluate(self, context: dict) -> List[Dict[str, Any]]:
        """
        Recursively traverses the decision tree based on dataset metrics.
        Accumulates and returns triggered rules.
        """
        triggered = list(self.rules)

        if self.feature is not None:
            val = context.get(self.feature)
            # Perform operator check
            matched = False
            if self.operator == "==":
                matched = (val == self.value)
            elif self.operator == "<":
                matched = (val is not None and val < self.value)
            elif self.operator == ">":
                matched = (val is not None and val > self.value)
            elif self.operator == ">=":
                matched = (val is not None and val >= self.value)

            if matched and self.true_branch:
                triggered.extend(self.true_branch.evaluate(context))
            elif not matched and self.false_branch:
                triggered.extend(self.false_branch.evaluate(context))

        return triggered


# ─── Construct the System Decision Tree ───────────────────────────────────────

def _build_rules_decision_tree() -> DecisionNode:
    """
    Constructs the binary decision tree structure for model adjustments.
    """
    # Missingness Subtree
    missing_node = DecisionNode(
        feature="missing_pct",
        operator=">",
        value=25.0,
        true_branch=DecisionNode(rules=[{
            "rule": "Critical Data Incompleteness",
            "type": "missingness",
            "adjustments": {
                "Perceptron": {"quality_compat": -30.0},
                "MLP": {"quality_compat": -30.0},
                "CNN": {"quality_compat": -30.0}
            },
            "reason": "Missingness rate is extremely high. Non-sequential models are severely impaired without manual imputation."
        }])
    )

    # Redundancy Subtree
    redundancy_node = DecisionNode(
        feature="strong_corr_count",
        operator=">=",
        value=3,
        true_branch=DecisionNode(
            rules=[{
                "rule": "Collinearity Check",
                "type": "collinearity",
                "adjustments": {
                    "Perceptron": {"quality_compat": -15.0},
                    "MLP": {"quality_compat": -10.0}
                },
                "reason": "High linear correlations suggest feature redundancy, causing multicollinearity instability in feedforward networks."
            }],
            true_branch=missing_node
        ),
        false_branch=missing_node
    )

    # Size Subtree (Large size vs Small size)
    size_large_node = DecisionNode(
        feature="n_samples",
        operator=">",
        value=10000,
        true_branch=DecisionNode(
            rules=[{
                "rule": "Abundant Data Constraint (Simple models penalized)",
                "type": "size_large",
                "adjustments": {
                    "Perceptron": {"size_compat": -20.0}
                },
                "reason": "Large sample volume detected. Simple linear perceptrons represent an underfitting risk; multi-layer deep models are preferred."
            }],
            true_branch=redundancy_node
        ),
        false_branch=redundancy_node
    )

    size_node = DecisionNode(
        feature="n_samples",
        operator="<",
        value=50,
        true_branch=DecisionNode(
            rules=[{
                "rule": "Severe Size Constraint (Data Hungry models penalized)",
                "type": "size_small",
                "adjustments": {
                    "Transformer": {"size_compat": -40.0},
                    "LSTM": {"size_compat": -20.0},
                    "CNN": {"size_compat": -15.0}
                },
                "reason": "Low sample counts. High-parameter networks are prone to severe overfitting."
            }],
            true_branch=redundancy_node
        ),
        false_branch=size_large_node
    )

    # Modality Roots
    tabular_branch = DecisionNode(
        rules=[{
            "rule": "Relational Tabular Isolation",
            "type": "modality",
            "adjustments": {
                "CNN": {"type_compat": 15.0, "cap": True},
                "RNN": {"type_compat": 15.0, "cap": True},
                "LSTM": {"type_compat": 15.0, "cap": True},
                "Transformer": {"type_compat": 15.0, "cap": True}
            },
            "reason": "Tabular features lack temporal or spatial alignment; sequential and convolutional architectures are over-engineered and inappropriate."
        }],
        true_branch=size_node
    )

    text_branch = DecisionNode(
        rules=[{
            "rule": "Contextual Text Isolation",
            "type": "modality",
            "adjustments": {
                "Perceptron": {"type_compat": 10.0, "cap": True},
                "CNN": {"type_compat": 10.0, "cap": True}
            },
            "reason": "Text features exhibit complex contextual sequence dependencies which CNNs and single-layer perceptrons cannot represent."
        }],
        true_branch=size_node
    )

    timeseries_branch = DecisionNode(
        rules=[{
            "rule": "Temporal Modality Isolation",
            "type": "modality",
            "adjustments": {
                "CNN": {"type_compat": 10.0, "cap": True},
                "Perceptron": {"type_compat": 10.0, "cap": True}
            },
            "reason": "CNNs (excluding 1D variants) and Perceptrons ignore sequence order, which is critical for time-series predictions."
        }],
        true_branch=size_node
    )

    image_branch = DecisionNode(
        rules=[{
            "rule": "Image Modality Isolation",
            "type": "modality",
            "adjustments": {
                "RNN": {"type_compat": 5.0, "cap": True},
                "LSTM": {"type_compat": 5.0, "cap": True},
                "Perceptron": {"type_compat": 5.0, "cap": True}
            },
            "reason": "Recurrent and single-layer linear networks cannot handle spatial grid structures without losing representation."
        }],
        true_branch=size_node
    )

    # Master Modality Router
    root_router = DecisionNode(
        feature="detected_type",
        operator="==",
        value="Image",
        true_branch=image_branch,
        false_branch=DecisionNode(
            feature="detected_type",
            operator="==",
            value="Time Series",
            true_branch=timeseries_branch,
            false_branch=DecisionNode(
                feature="detected_type",
                operator="==",
                value="Text",
                true_branch=text_branch,
                false_branch=tabular_branch
            )
        )
    )

    return root_router


def apply_decision_rules(
    detected_type: str,
    profile: dict,
    scores: dict[str, dict[str, float]]
) -> Tuple[dict[str, dict[str, float]], list[dict]]:
    """
    Evaluates baseline compatibility scores using recursive decision tree logic.
    Applies score adjustments and returns updated scores + triggered rules logs.
    """
    modified_scores = {c: {f: val for f, val in f_dict.items()} for c, f_dict in scores.items()}
    
    general_stats = profile.get("general_stats", {})
    quality = profile.get("quality_report", {})
    
    # 1. Resolve stats context
    n_samples = 0
    if detected_type == "Image":
        n_samples = general_stats.get("num_images", 0)
    elif detected_type == "Text":
        n_samples = general_stats.get("num_records", 0)
    else:
        n_samples = general_stats.get("num_rows", 0)
        
    strong_pos = profile.get("correlation_analysis", {}).get("strong_positive", [])
    missing_pct = quality.get("missing_percentage", 0.0)

    context = {
        "detected_type": detected_type,
        "n_samples": n_samples,
        "strong_corr_count": len(strong_pos),
        "missing_pct": missing_pct
    }

    # 2. Evaluate decision tree
    rules_tree = _build_rules_decision_tree()
    triggered_rules = rules_tree.evaluate(context)

    # 3. Apply triggered modifications
    applied_logs = []
    for r in triggered_rules:
        adjustments = r["adjustments"]
        effect_strings = []
        for candidate, adjust_dict in adjustments.items():
            if candidate not in modified_scores:
                continue
            for factor, val in adjust_dict.items():
                if adjust_dict.get("cap"):
                    # Hard cap score value
                    modified_scores[candidate][factor] = val
                    effect_strings.append(f"Capped {candidate} {factor} to {val}%")
                else:
                    # Apply delta modification
                    old_val = modified_scores[candidate][factor]
                    new_val = max(0.0, min(100.0, old_val + val))
                    modified_scores[candidate][factor] = new_val
                    effect_strings.append(f"Adjusted {candidate} {factor} by {val}%")

        applied_logs.append({
            "rule": r["rule"],
            "effect": ", ".join(effect_strings) + ".",
            "reason": r["reason"]
        })

    return modified_scores, applied_logs
