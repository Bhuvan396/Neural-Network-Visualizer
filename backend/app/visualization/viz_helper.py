def format_correlation_for_heatmap(matrix: list[dict]) -> list[dict]:
    """
    Flattens a correlation matrix from:
      [{"feature": "col1", "correlations": {"col1": 1.0, "col2": 0.5}}]
    to:
      [{"x": "col1", "y": "col1", "value": 1.0}, {"x": "col1", "y": "col2", "value": 0.5}, ...]
    which is much easier to render in heatmaps on the frontend.
    """
    flat_data = []
    for item in matrix:
        feature_x = item["feature"]
        for feature_y, val in item["correlations"].items():
            flat_data.append({
                "x": feature_x,
                "y": feature_y,
                "value": None if val is None else round(val, 3)
            })
    return flat_data

def format_type_confidence_for_chart(confidences: dict[str, float]) -> list[dict]:
    """
    Formats confidence scores:
      {"Tabular": 96.0, "Image": 2.0, ...}
    into list:
      [{"type": "Tabular", "confidence": 96.0}, ...]
    """
    return [
        {"type": key, "confidence": val}
        for key, val in confidences.items()
    ]
