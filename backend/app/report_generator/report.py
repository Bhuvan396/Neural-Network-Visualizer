def generate_dataset_report(profile: dict, dataset_type: str, type_confidences: dict) -> dict:
    """
    Generates a structured quality summary report and warnings based on profile statistics.
    """
    alerts = []
    summary_text = ""
    
    # 1. Generate text and warnings based on dataset type
    if dataset_type == "Tabular" or dataset_type == "Time Series":
        g_stats = profile["general_stats"]
        num_rows = g_stats["num_rows"]
        num_cols = g_stats["num_cols"]
        missing_analysis = profile["missing_analysis"]
        quality = profile["quality_report"]
        
        summary_text = (
            f"The dataset is recognized as a '{dataset_type}' dataset containing "
            f"{num_rows} records and {num_cols} columns. "
        )
        
        # Missing values warnings
        for col_info in missing_analysis:
            pct = col_info["missing_percentage"]
            if pct > 15.0:
                alerts.append({
                    "severity": "High" if pct > 30.0 else "Medium",
                    "category": "Missing Data",
                    "column": col_info["column"],
                    "message": f"Column '{col_info['column']}' has a high rate of missing values ({pct}%)."
                })
        
        # Target column warnings
        if g_stats["target_column"]:
            summary_text += f"The column '{g_stats['target_column']}' is identified as the potential target (label). "
            target_info = profile.get("class_distribution")
            if target_info:
                severity = target_info["imbalance_severity"]
                if severity == "Severely Imbalanced":
                    alerts.append({
                        "severity": "High",
                        "category": "Imbalance",
                        "column": g_stats["target_column"],
                        "message": f"The target column '{g_stats['target_column']}' is severely imbalanced. Model training might be biased."
                    })
                elif severity == "Slightly Imbalanced":
                    alerts.append({
                        "severity": "Medium",
                        "category": "Imbalance",
                        "column": g_stats["target_column"],
                        "message": f"The target column '{g_stats['target_column']}' is slightly imbalanced."
                    })
        else:
            alerts.append({
                "severity": "Low",
                "category": "Target Variable",
                "column": None,
                "message": "No obvious target label detected. This might be an unsupervised dataset."
            })
            
        # Sparsity warning
        if quality["sparsity_percentage"] > 40.0:
            alerts.append({
                "severity": "Medium",
                "category": "Sparsity",
                "column": None,
                "message": f"The dataset has high sparsity ({quality['sparsity_percentage']}% of cells are either zero or null)."
            })
            
        # Redundant features (High correlations)
        corr_info = profile.get("correlation_analysis", {})
        strong_pos = corr_info.get("strong_positive", [])
        for p in strong_pos:
            if p["value"] >= 0.9:
                alerts.append({
                    "severity": "Medium",
                    "category": "Redundancy",
                    "column": f"{p['feature1']} & {p['feature2']}",
                    "message": f"Features '{p['feature1']}' and '{p['feature2']}' are extremely highly correlated ({round(p['value'], 2)})."
                })

    elif dataset_type == "Image":
        g_stats = profile["general_stats"]
        num_images = g_stats["num_images"]
        num_classes = g_stats["num_classes"]
        
        summary_text = (
            f"The dataset is recognized as an 'Image' archive containing "
            f"{num_images} images distributed across {num_classes} folders/classes."
        )
        
        # Check image count warnings
        if num_images < 50:
            alerts.append({
                "severity": "High",
                "category": "Dataset Size",
                "column": None,
                "message": "The image dataset is very small (less than 50 images). This may lead to overfitting in future models."
            })
            
        # Class distribution check
        class_dist = profile.get("class_distribution")
        if class_dist and class_dist["imbalance_severity"] == "Severely Imbalanced":
            alerts.append({
                "severity": "High",
                "category": "Imbalance",
                "column": None,
                "message": "The classes in the image directories are severely imbalanced."
            })
            
        # Unique resolution checks
        res_dist = profile.get("resolution_distribution", [])
        if len(res_dist) > 1:
            alerts.append({
                "severity": "Low",
                "category": "Resolution",
                "column": None,
                "message": f"Images have mixed resolutions ({len(res_dist)} distinct formats). Future preprocessing will require resizing."
            })

    elif dataset_type == "Text":
        g_stats = profile["general_stats"]
        num_records = g_stats["num_records"]
        
        summary_text = (
            f"The dataset is recognized as a 'Text' corpus with "
            f"{num_records} lines of text."
        )
        
        # Record count warning
        if num_records < 30:
            alerts.append({
                "severity": "Medium",
                "category": "Dataset Size",
                "column": None,
                "message": "The text dataset contains very few records (less than 30 lines)."
            })
            
        # Vocab diversity check
        vocab_stats = profile.get("vocab_stats", {})
        lex_diversity = vocab_stats.get("lexical_diversity", 1.0)
        if lex_diversity < 0.1:
            alerts.append({
                "severity": "Low",
                "category": "Vocabulary",
                "column": None,
                "message": f"The vocabulary is highly repetitive (lexical diversity: {lex_diversity:.4f})."
            })
            
    return {
        "executive_summary": summary_text,
        "dataset_type": dataset_type,
        "type_confidences": type_confidences,
        "alerts": alerts
    }
