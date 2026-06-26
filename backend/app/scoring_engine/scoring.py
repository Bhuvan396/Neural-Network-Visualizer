def compute_compatibility_scores(detected_type: str, profile: dict) -> dict[str, dict[str, float]]:
    """
    Computes suitability scores (0-100) for the 6 candidate architectures
    across the 8 Compatibility Factors.
    
    Candidates: 'Perceptron', 'MLP', 'CNN', 'RNN', 'LSTM', 'Transformer'
    Factors:
      - type_compat: Dataset Type Compatibility
      - size_compat: Dataset Size Compatibility
      - dim_compat: Feature Dimensionality Compatibility
      - seq_compat: Sequential Dependency Compatibility
      - spatial_compat: Spatial Dependency Compatibility
      - class_compat: Class Structure Compatibility
      - complexity_compat: Data Complexity Compatibility
      - quality_compat: Data Quality Compatibility
    """
    candidates = ['Perceptron', 'MLP', 'CNN', 'RNN', 'LSTM', 'Transformer']
    scores = {c: {} for c in candidates}
    
    general_stats = profile.get("general_stats", {})
    quality = profile.get("quality_report", {})
    
    # 1. Gather metrics
    n_samples = 0
    if detected_type == "Image":
        n_samples = general_stats.get("num_images", 0)
        n_features = 10000  # Images are inherently high-dimensional
        n_classes = general_stats.get("num_classes", 0)
    elif detected_type == "Text":
        n_samples = general_stats.get("num_records", 0)
        n_features = profile.get("vocab_stats", {}).get("vocab_size", 100)
        n_classes = 0
    else:
        n_samples = general_stats.get("num_rows", 0)
        n_features = general_stats.get("num_features", 0)
        n_classes = profile.get("class_distribution", {}).get("number_of_classes", 0) if profile.get("class_distribution") else 0
        
    missing_pct = quality.get("missing_percentage", 0.0)
    sparsity_pct = quality.get("sparsity_percentage", 0.0)
    imbalance_sev = quality.get("imbalance_severity", "N/A")

    # ----------------------------------------------------
    # Factor 1: Dataset Type Compatibility
    # ----------------------------------------------------
    if detected_type == "Image":
        scores['CNN']['type_compat'] = 98.0
        scores['MLP']['type_compat'] = 40.0
        scores['Transformer']['type_compat'] = 30.0
        scores['LSTM']['type_compat'] = 15.0
        scores['RNN']['type_compat'] = 15.0
        scores['Perceptron']['type_compat'] = 10.0
    elif detected_type == "Time Series":
        scores['LSTM']['type_compat'] = 98.0
        scores['RNN']['type_compat'] = 85.0
        scores['Transformer']['type_compat'] = 75.0
        scores['MLP']['type_compat'] = 50.0
        scores['CNN']['type_compat'] = 20.0
        scores['Perceptron']['type_compat'] = 15.0
    elif detected_type == "Text":
        scores['Transformer']['type_compat'] = 98.0
        scores['LSTM']['type_compat'] = 85.0
        scores['RNN']['type_compat'] = 70.0
        scores['MLP']['type_compat'] = 40.0
        scores['CNN']['type_compat'] = 25.0
        scores['Perceptron']['type_compat'] = 10.0
    else: # Tabular
        scores['MLP']['type_compat'] = 98.0
        scores['Perceptron']['type_compat'] = 65.0
        scores['CNN']['type_compat'] = 20.0
        scores['Transformer']['type_compat'] = 20.0
        scores['LSTM']['type_compat'] = 15.0
        scores['RNN']['type_compat'] = 15.0

    # ----------------------------------------------------
    # Factor 2: Dataset Size Compatibility
    # ----------------------------------------------------
    # Small (< 250), Medium (250 - 5000), Large (>= 5000)
    if n_samples < 250:
        scores['Perceptron']['size_compat'] = 95.0
        scores['MLP']['size_compat'] = 85.0
        scores['CNN']['size_compat'] = 70.0
        scores['RNN']['size_compat'] = 60.0
        scores['LSTM']['size_compat'] = 60.0
        scores['Transformer']['size_compat'] = 25.0 # penalty for high parameter counts
    elif n_samples >= 5000:
        scores['Perceptron']['size_compat'] = 30.0 # too simple to learn from large data
        scores['MLP']['size_compat'] = 95.0
        scores['CNN']['size_compat'] = 98.0
        scores['RNN']['size_compat'] = 95.0
        scores['LSTM']['size_compat'] = 98.0
        scores['Transformer']['size_compat'] = 98.0 # scales extremely well
    else: # Medium
        scores['Perceptron']['size_compat'] = 60.0
        scores['MLP']['size_compat'] = 95.0
        scores['CNN']['size_compat'] = 90.0
        scores['RNN']['size_compat'] = 85.0
        scores['LSTM']['size_compat'] = 90.0
        scores['Transformer']['size_compat'] = 70.0

    # ----------------------------------------------------
    # Factor 3: Feature Dimensionality Compatibility
    # ----------------------------------------------------
    # Low (< 15), Moderate (15 - 100), High (>= 100)
    if n_features < 15:
        scores['Perceptron']['dim_compat'] = 90.0
        scores['MLP']['dim_compat'] = 95.0
        scores['CNN']['dim_compat'] = 75.0
        scores['RNN']['dim_compat'] = 75.0
        scores['LSTM']['dim_compat'] = 75.0
        scores['Transformer']['dim_compat'] = 50.0 # over-engineered for low dimensions
    elif n_features >= 100:
        scores['Perceptron']['dim_compat'] = 15.0 # linear bounds suffer in high dim
        scores['MLP']['dim_compat'] = 75.0
        scores['CNN']['dim_compat'] = 95.0 # conv filters handle high dim spatial space
        scores['RNN']['dim_compat'] = 80.0
        scores['LSTM']['dim_compat'] = 85.0
        scores['Transformer']['dim_compat'] = 98.0 # multi-head attention excels in high dim
    else: # Moderate
        scores['Perceptron']['dim_compat'] = 60.0
        scores['MLP']['dim_compat'] = 95.0
        scores['CNN']['dim_compat'] = 90.0
        scores['RNN']['dim_compat'] = 85.0
        scores['LSTM']['dim_compat'] = 90.0
        scores['Transformer']['dim_compat'] = 85.0

    # ----------------------------------------------------
    # Factor 4: Sequential Dependency Compatibility
    # ----------------------------------------------------
    if detected_type in ["Time Series", "Text"]:
        scores['LSTM']['seq_compat'] = 98.0
        scores['Transformer']['seq_compat'] = 95.0
        scores['RNN']['seq_compat'] = 90.0
        scores['MLP']['seq_compat'] = 30.0
        scores['CNN']['seq_compat'] = 25.0
        scores['Perceptron']['seq_compat'] = 10.0
    else:
        # Non-sequential datasets: non-seq models get high scores (seq is not required)
        # Sequential models are penalized because they expect recurrent inputs
        scores['MLP']['seq_compat'] = 98.0
        scores['Perceptron']['seq_compat'] = 95.0
        scores['CNN']['seq_compat'] = 98.0
        scores['Transformer']['seq_compat'] = 25.0
        scores['LSTM']['seq_compat'] = 20.0
        scores['RNN']['seq_compat'] = 20.0

    # ----------------------------------------------------
    # Factor 5: Spatial Dependency Compatibility
    # ----------------------------------------------------
    if detected_type == "Image":
        scores['CNN']['spatial_compat'] = 98.0
        scores['MLP']['spatial_compat'] = 35.0 # spatial structure lost when flattened
        scores['Transformer']['spatial_compat'] = 30.0
        scores['LSTM']['spatial_compat'] = 20.0
        scores['RNN']['spatial_compat'] = 20.0
        scores['Perceptron']['spatial_compat'] = 10.0
    else:
        # Non-spatial datasets: non-spatial models get high scores (no constraint violated)
        scores['MLP']['spatial_compat'] = 98.0
        scores['Perceptron']['spatial_compat'] = 95.0
        scores['RNN']['spatial_compat'] = 95.0
        scores['LSTM']['spatial_compat'] = 95.0
        scores['Transformer']['spatial_compat'] = 95.0
        scores['CNN']['spatial_compat'] = 25.0 # CNN is wasted on non-grid tabular data

    # ----------------------------------------------------
    # Factor 6: Class Structure Compatibility
    # ----------------------------------------------------
    if n_classes > 5:
        scores['Perceptron']['class_compat'] = 15.0 # cannot handle complex multi-class boundaries
        scores['MLP']['class_compat'] = 95.0
        scores['CNN']['class_compat'] = 95.0
        scores['RNN']['class_compat'] = 90.0
        scores['LSTM']['class_compat'] = 95.0
        scores['Transformer']['class_compat'] = 95.0
    else:
        scores['Perceptron']['class_compat'] = 75.0 # binary or regression is doable
        scores['MLP']['class_compat'] = 98.0
        scores['CNN']['class_compat'] = 95.0
        scores['RNN']['class_compat'] = 90.0
        scores['LSTM']['class_compat'] = 95.0
        scores['Transformer']['class_compat'] = 95.0

    # ----------------------------------------------------
    # Factor 7: Data Complexity Compatibility
    # ----------------------------------------------------
    # Complexity is high for Image, Text, or high-feature Tabular datasets
    is_complex = (detected_type in ["Image", "Text"]) or (detected_type == "Tabular" and n_features > 40)
    
    if is_complex:
        scores['Perceptron']['complexity_compat'] = 10.0 # completely fails on highly non-linear complex patterns
        scores['MLP']['complexity_compat'] = 75.0
        scores['CNN']['complexity_compat'] = 95.0
        scores['RNN']['complexity_compat'] = 90.0
        scores['LSTM']['complexity_compat'] = 95.0
        scores['Transformer']['complexity_compat'] = 98.0
    else:
        scores['Perceptron']['complexity_compat'] = 85.0
        scores['MLP']['complexity_compat'] = 95.0
        scores['CNN']['complexity_compat'] = 50.0 # over-engineered
        scores['RNN']['complexity_compat'] = 45.0
        scores['LSTM']['complexity_compat'] = 40.0
        scores['Transformer']['complexity_compat'] = 30.0 # massive over-engineering

    # ----------------------------------------------------
    # Factor 8: Data Quality Compatibility
    # ----------------------------------------------------
    # Evaluated based on null cells, sparsity, and target imbalance
    base_qual_scores = {
        'Perceptron': 85.0,
        'MLP': 90.0,
        'CNN': 90.0,
        'RNN': 85.0,
        'LSTM': 90.0,
        'Transformer': 90.0
    }
    
    # Apply penalties
    if missing_pct > 10.0:
        base_qual_scores['Perceptron'] -= 30.0
        base_qual_scores['MLP'] -= 20.0
        # Sequence models handle missing values with padding/masking better
        base_qual_scores['LSTM'] -= 5.0
        base_qual_scores['Transformer'] -= 5.0
        
    if sparsity_pct > 40.0:
        base_qual_scores['CNN'] -= 25.0 # conv filters are highly redundant on sparse grids
        base_qual_scores['Perceptron'] -= 10.0
        base_qual_scores['MLP'] -= 10.0
        base_qual_scores['Transformer'] += 5.0 # attention excels at sparse token spaces
        
    if imbalance_sev == "Severely Imbalanced":
        base_qual_scores['Perceptron'] -= 30.0 # completely biased to majority class
        base_qual_scores['MLP'] -= 10.0
        base_qual_scores['CNN'] -= 5.0
        base_qual_scores['LSTM'] -= 5.0
        
    for c in candidates:
        scores[c]['quality_compat'] = max(0.0, base_qual_scores[c])
        
    # ----------------------------------------------------
    # Graph-Based Suitability Adjustments
    # ----------------------------------------------------
    dataset_graph = profile.get("dataset_graph")
    if dataset_graph:
        intel = dataset_graph.get("intelligence", {})
        stats = dataset_graph.get("stats", {})
        complexity = intel.get("graph_complexity", "Low")
        density = stats.get("density", 0.0)
        dep_strength = intel.get("dependency_strength", 0.0)
        clustering = intel.get("clustering_coefficient", 0.0)
        
        # Adjust Perceptron (prefers low complexity, low density)
        if complexity == "High" or density > 0.4:
            scores['Perceptron']['complexity_compat'] = max(0.0, scores['Perceptron']['complexity_compat'] - 20.0)
            scores['Perceptron']['dim_compat'] = max(0.0, scores['Perceptron']['dim_compat'] - 15.0)
        
        # Adjust MLP (prefers moderate complexity)
        if complexity == "Moderate":
            scores['MLP']['complexity_compat'] = min(100.0, scores['MLP']['complexity_compat'] + 5.0)
            
        # Adjust CNN (prefers high clustering and grid-like dense relationships)
        if clustering > 0.2 and detected_type == "Image":
            scores['CNN']['complexity_compat'] = min(100.0, scores['CNN']['complexity_compat'] + 5.0)
            scores['CNN']['spatial_compat'] = min(100.0, scores['CNN']['spatial_compat'] + 5.0)
            
        # Adjust sequential models based on temporal connectivity
        if detected_type == "Time Series" and density > 0.2:
            scores['LSTM']['seq_compat'] = min(100.0, scores['LSTM']['seq_compat'] + 5.0)
            scores['Transformer']['seq_compat'] = min(100.0, scores['Transformer']['seq_compat'] + 5.0)
            
    return scores
