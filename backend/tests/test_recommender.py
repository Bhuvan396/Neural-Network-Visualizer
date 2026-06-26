import pytest
from app.architecture_recommender.recommender import get_recommendations

def test_tabular_recommendation():
    # Mock Tabular Profile
    profile = {
        "general_stats": {
            "num_rows": 1000,
            "num_cols": 10,
            "num_features": 9,
            "target_column": "label",
            "column_types": {f"col_{i}": "Numerical" for i in range(9)} | {"label": "Categorical"}
        },
        "quality_report": {
            "missing_severity": "Low",
            "missing_percentage": 0.0,
            "sparsity_level": "Low",
            "sparsity_percentage": 5.0,
            "imbalance_severity": "Balanced"
        }
    }
    
    recs = get_recommendations("Tabular", profile)
    assert recs["top_recommendation"] == "MLP"
    assert recs["rankings"][0]["architecture"] == "MLP"
    
    # Check explanations
    explanations = recs["explanations"]
    assert "MLP" in explanations
    assert len(explanations["MLP"]["strengths"]) > 0
    assert len(explanations["MLP"]["suitability_reason"]) > 0
    
    # Lower architectures should have rejections
    perceptron_explanation = explanations["Perceptron"]
    assert len(perceptron_explanation["rejection_reason"]) > 0

def test_time_series_recommendation():
    # Mock Time Series Profile
    profile = {
        "general_stats": {
            "num_rows": 500,
            "num_cols": 3,
            "num_features": 2,
            "target_column": "value",
            "column_types": {"date": "Datetime", "feature": "Numerical", "value": "Numerical"}
        },
        "quality_report": {
            "missing_severity": "Low",
            "missing_percentage": 0.0,
            "sparsity_level": "Low",
            "sparsity_percentage": 0.0,
            "imbalance_severity": "N/A"
        }
    }
    
    recs = get_recommendations("Time Series", profile)
    assert recs["top_recommendation"] == "LSTM"
    assert recs["rankings"][0]["architecture"] == "LSTM"
    
    # CNN or Perceptron should be rejected
    explanations = recs["explanations"]
    assert "sequential" in explanations["CNN"]["rejection_reason"].lower() or "temporal" in explanations["CNN"]["rejection_reason"].lower()

def test_text_recommendation():
    # Mock Text Profile
    profile = {
        "general_stats": {
            "num_records": 1000,
            "avg_char_length": 150.0,
            "avg_word_count": 25.0
        },
        "vocab_stats": {
            "total_words": 25000,
            "vocab_size": 2500,
            "lexical_diversity": 0.1
        },
        "quality_report": {
            "missing_severity": "Low",
            "missing_percentage": 0.0,
            "sparsity_level": "Low",
            "sparsity_percentage": 0.0,
            "imbalance_severity": "N/A"
        }
    }
    
    recs = get_recommendations("Text", profile)
    assert recs["top_recommendation"] == "Transformer"
    assert recs["rankings"][0]["architecture"] == "Transformer"

def test_image_recommendation():
    # Mock Image Profile
    profile = {
        "general_stats": {
            "num_images": 500,
            "num_classes": 3,
            "avg_width": 224.0,
            "avg_height": 224.0
        },
        "quality_report": {
            "missing_severity": "Low",
            "missing_percentage": 0.0,
            "sparsity_level": "Low",
            "sparsity_percentage": 0.0,
            "imbalance_severity": "Balanced"
        }
    }
    
    recs = get_recommendations("Image", profile)
    assert recs["top_recommendation"] == "CNN"
    assert recs["rankings"][0]["architecture"] == "CNN"
    
    explanations = recs["explanations"]
    assert "spatial" in explanations["CNN"]["suitability_reason"].lower()

def test_recs_determinism():
    # Run twice on same input and assert identical output
    profile = {
        "general_stats": {
            "num_rows": 120,
            "num_cols": 4,
            "num_features": 3,
            "column_types": {"f1": "Numerical", "f2": "Numerical", "f3": "Numerical", "target": "Categorical"}
        },
        "quality_report": {
            "missing_severity": "Medium",
            "missing_percentage": 8.0,
            "sparsity_level": "Low",
            "sparsity_percentage": 10.0,
            "imbalance_severity": "Slightly Imbalanced"
        }
    }
    
    res1 = get_recommendations("Tabular", profile)
    res2 = get_recommendations("Tabular", profile)
    
    # Assert identical rankings
    assert res1["top_recommendation"] == res2["top_recommendation"]
    assert [x["architecture"] for x in res1["rankings"]] == [x["architecture"] for x in res2["rankings"]]
    assert [x["overall_score"] for x in res1["rankings"]] == [x["overall_score"] for x in res2["rankings"]]
