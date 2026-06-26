import pandas as pd
import numpy as np

def detect_dataset_type(df: pd.DataFrame | None, file_extension: str, is_zip: bool = False) -> dict[str, float]:
    """
    Analyzes the dataset characteristics and returns confidence scores for each type:
    Tabular, Image, Time Series, Text.
    Scores sum up to 100.0%.
    """
    scores = {
        "Tabular": 1.0,
        "Image": 1.0,
        "Time Series": 1.0,
        "Text": 1.0
    }
    
    # 1. ZIP File containing images
    if is_zip:
        scores["Image"] = 96.0
        scores["Tabular"] = 2.0
        scores["Time Series"] = 1.0
        scores["Text"] = 1.0
        return scores
        
    # 2. Plain TXT File
    if file_extension.lower() == '.txt':
        scores["Text"] = 96.0
        scores["Tabular"] = 2.0
        scores["Time Series"] = 1.0
        scores["Image"] = 1.0
        return scores

    if df is None or df.empty:
        # Fallback
        scores["Tabular"] = 97.0
        return scores

    # 3. CSV / DataFrame analysis
    tabular_weight = 80.0
    timeseries_weight = 10.0
    text_weight = 9.0
    image_weight = 1.0
    
    total_cols = len(df.columns)
    
    # Check for datetime columns and sequential ordering
    has_datetime_col = False
    is_monotonic = False
    
    # Check for text-heavy columns
    text_heavy_cols = 0
    
    for col in df.columns:
        # Detect Datetime candidates
        col_lower = col.lower()
        is_date_name = any(t in col_lower for t in ['date', 'time', 'timestamp', 'year', 'month', 'day', 'epoch'])
        
        # Try to sample and test if it is datetime
        sample = df[col].dropna().head(20)
        is_parseable_date = False
        if not sample.empty:
            try:
                # Try parsing as datetime, ignore simple integers unless they represent years
                if sample.dtype == object or (is_date_name and sample.dtype in [np.int64, np.float64]):
                    parsed = pd.to_datetime(sample, errors='coerce')
                    # If at least 70% of non-null are parseable
                    if parsed.notna().sum() / len(sample) >= 0.7:
                        is_parseable_date = True
            except Exception:
                pass
                
        if is_date_name or is_parseable_date:
            has_datetime_col = True
            # Check if this column is sorted/monotonic
            try:
                parsed_full = pd.to_datetime(df[col], errors='coerce')
                non_null_parsed = parsed_full.dropna()
                if not non_null_parsed.empty:
                    if non_null_parsed.is_monotonic_increasing or non_null_parsed.is_monotonic_decreasing:
                        is_monotonic = True
            except Exception:
                pass

        # Detect Text candidates
        if df[col].dtype == object:
            # Check average string length
            non_null_vals = df[col].dropna()
            if not non_null_vals.empty:
                # Convert to string and calculate lengths
                lengths = non_null_vals.astype(str).str.len()
                avg_len = lengths.mean()
                unique_pct = len(non_null_vals.unique()) / len(non_null_vals)
                
                # If average string length is high and has high unique percentage, it's probably text
                if avg_len > 40 and unique_pct > 0.5:
                    text_heavy_cols += 1
                elif avg_len > 25 and unique_pct > 0.3:
                    text_heavy_cols += 0.5

    # Heuristic adjustment
    if has_datetime_col:
        timeseries_weight += 30.0
        tabular_weight -= 20.0
        if is_monotonic:
            timeseries_weight += 45.0
            tabular_weight -= 35.0
            
    if text_heavy_cols > 0:
        # Scaling weight with number of text columns relative to total columns
        ratio = text_heavy_cols / total_cols
        text_weight += ratio * 75.0
        tabular_weight -= ratio * 65.0
        timeseries_weight -= ratio * 10.0

    # Ensure weights don't go below 1
    tabular_weight = max(1.0, tabular_weight)
    timeseries_weight = max(1.0, timeseries_weight)
    text_weight = max(1.0, text_weight)
    image_weight = max(1.0, image_weight)
    
    # Normalize
    total = tabular_weight + timeseries_weight + text_weight + image_weight
    scores["Tabular"] = round((tabular_weight / total) * 100, 2)
    scores["Time Series"] = round((timeseries_weight / total) * 100, 2)
    scores["Text"] = round((text_weight / total) * 100, 2)
    scores["Image"] = round((image_weight / total) * 100, 2)
    
    return scores
