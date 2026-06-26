import numpy as np
import pandas as pd
from collections import Counter
import re

def safe_convert(val):
    """
    Converts numpy and pandas types to standard Python types for JSON serialization.
    """
    if isinstance(val, (list, tuple)):
        return [safe_convert(x) for x in val]
    if isinstance(val, np.ndarray):
        return [safe_convert(x) for x in val]
    if isinstance(val, dict):
        return {str(k): safe_convert(v) for k, v in val.items()}
    if pd.isna(val):
        return None
    if isinstance(val, (np.integer, np.int64, np.int32)):
        return int(val)
    if isinstance(val, (np.floating, np.float64, np.float32)):
        return float(val)
    return val


def classify_columns(df: pd.DataFrame) -> dict[str, str]:
    """
    Classifies each column in the DataFrame into one of:
    'Numerical', 'Categorical', 'Boolean', 'Datetime', 'Text'.
    """
    classifications = {}
    for col in df.columns:
        series = df[col].dropna()
        if series.empty:
            classifications[col] = "Categorical"  # Fallback
            continue
            
        # 1. Check Boolean
        unique_vals = set(series.unique())
        # Filter typical representation of booleans
        bool_subsets = [
            {True, False}, {0, 1}, {'0', '1'},
            {'true', 'false'}, {'yes', 'no'},
            {'y', 'n'}, {'t', 'f'}
        ]
        is_bool = False
        for subset in bool_subsets:
            if unique_vals.issubset(subset):
                is_bool = True
                break
        if is_bool or series.dtype == bool:
            classifications[col] = "Boolean"
            continue
            
        # 2. Check Datetime
        # Check if the name suggests datetime or if it parses easily
        col_lower = col.lower()
        is_date_name = any(t in col_lower for t in ['date', 'time', 'timestamp', 'year', 'month', 'day', 'epoch'])
        if series.dtype == object or (is_date_name and series.dtype in [np.int64, np.float64]):
            try:
                parsed = pd.to_datetime(series.head(20), errors='coerce')
                if parsed.notna().sum() / len(series.head(20)) >= 0.7:
                    classifications[col] = "Datetime"
                    continue
            except Exception:
                pass

        # 3. Check Numerical
        if pd.api.types.is_numeric_dtype(df[col]):
            classifications[col] = "Numerical"
            continue
            
        # 4. Check Text vs Categorical
        # If object type, check average string length and cardinality
        if series.dtype == object:
            # Check length of values
            lengths = series.astype(str).str.len()
            avg_len = lengths.mean()
            unique_pct = len(unique_vals) / len(series)
            
            if avg_len > 30 and unique_pct > 0.4:
                classifications[col] = "Text"
            else:
                classifications[col] = "Categorical"
            continue
            
        # Default fallback
        classifications[col] = "Categorical"
        
    return classifications

def profile_tabular_dataset(df: pd.DataFrame, target_col: str | None = None) -> dict:
    """
    Profiles a tabular or time-series DataFrame.
    """
    num_rows = len(df)
    num_cols = len(df.columns)
    
    # 1. Column classifications
    col_types = classify_columns(df)
    
    # Target column validation
    if target_col and target_col not in df.columns:
         target_col = None
         
    num_features = num_cols - (1 if target_col else 0)
    
    # 2. Missing value analysis
    missing_analysis = []
    total_missing = 0
    for col in df.columns:
        m_count = int(df[col].isna().sum())
        m_pct = float((m_count / num_rows) * 100) if num_rows > 0 else 0.0
        total_missing += m_count
        missing_analysis.append({
            "column": col,
            "type": col_types[col],
            "missing_count": m_count,
            "missing_percentage": round(m_pct, 2)
        })
        
    avg_missing_pct = (total_missing / (num_rows * num_cols)) * 100 if (num_rows * num_cols) > 0 else 0.0
    
    # 3. Numerical distribution analysis
    distributions = {}
    numerical_cols = [col for col, t in col_types.items() if t == "Numerical"]
    
    for col in numerical_cols:
        series = df[col].dropna()
        if series.empty:
            continue
            
        desc = series.describe()
        
        # Calculate a histogram
        counts, bin_edges = np.histogram(series, bins=10)
        hist_data = []
        for i in range(len(counts)):
            hist_data.append({
                "bin_label": f"{bin_edges[i]:.2f} - {bin_edges[i+1]:.2f}",
                "count": int(counts[i])
            })
            
        distributions[col] = {
            "mean": safe_convert(desc.get("mean")),
            "median": safe_convert(series.median()),
            "std": safe_convert(desc.get("std")),
            "min": safe_convert(desc.get("min")),
            "max": safe_convert(desc.get("max")),
            "histogram": hist_data
        }
        
    # 4. Categorical frequencies analysis
    categorical_cols = [col for col, t in col_types.items() if t in ["Categorical", "Boolean"]]
    categorical_distributions = {}
    for col in categorical_cols:
        series = df[col].dropna()
        if series.empty:
            continue
        counts = series.value_counts().head(20) # cap at top 20
        freqs = []
        for val, count in counts.items():
            freqs.append({
                "value": str(val),
                "count": int(count),
                "percentage": round(float((count / len(series)) * 100), 2)
            })
        categorical_distributions[col] = freqs

    # 5. Correlation Analysis
    correlation_matrix = []
    strong_positive = []
    strong_negative = []
    
    if len(numerical_cols) >= 2:
        # Limit correlation matrix size to prevent performance bottleneck on huge datasets
        num_cols_for_corr = numerical_cols[:50] if len(numerical_cols) > 50 else numerical_cols
        corr_df = df[num_cols_for_corr].corr()
        for idx, row in corr_df.iterrows():
            cols_data = {}
            for col in num_cols_for_corr:
                val = row[col]
                cols_data[col] = None if pd.isna(val) else float(val)
                # Strong correlation pairs
                if idx != col and not pd.isna(val):
                    pair = sorted([idx, col])
                    pair_key = f"{pair[0]} & {pair[1]}"
                    correlation_record = {
                        "feature1": pair[0],
                        "feature2": pair[1],
                        "value": float(val)
                    }
                    if val >= 0.5:
                        if correlation_record not in strong_positive:
                            strong_positive.append(correlation_record)
                    elif val <= -0.5:
                        if correlation_record not in strong_negative:
                            strong_negative.append(correlation_record)
                            
            correlation_matrix.append({
                "feature": idx,
                "correlations": cols_data
            })
            
    # Sort strong correlations by magnitude
    strong_positive = sorted(strong_positive, key=lambda x: x["value"], reverse=True)
    strong_negative = sorted(strong_negative, key=lambda x: x["value"])

    # 6. Class Distribution (Target Analysis)
    class_distribution = None
    imbalance_severity = "N/A"
    
    if target_col:
        target_series = df[target_col].dropna()
        if not target_series.empty:
            counts = target_series.value_counts()
            frequencies = []
            for val, count in counts.items():
                frequencies.append({
                    "class": str(val),
                    "count": int(count),
                    "percentage": round(float((count / len(target_series)) * 100), 2)
                })
            
            # Imbalance logic
            num_classes = len(counts)
            if num_classes > 1:
                min_count = counts.min()
                max_count = counts.max()
                ratio = min_count / max_count
                if ratio >= 0.7:
                    imbalance_severity = "Balanced"
                elif ratio >= 0.3:
                    imbalance_severity = "Slightly Imbalanced"
                else:
                    imbalance_severity = "Severely Imbalanced"
            else:
                imbalance_severity = "Balanced (Single Class)"
                
            class_distribution = {
                "target_column": target_col,
                "number_of_classes": num_classes,
                "frequencies": frequencies,
                "imbalance_severity": imbalance_severity
            }

    # 7. Dataset Quality Indicators
    # Missing Data Severity
    if avg_missing_pct < 2.0:
        missing_severity = "Low"
    elif avg_missing_pct <= 10.0:
        missing_severity = "Medium"
    else:
        missing_severity = "High"
        
    # Sparsity
    # Sparsity = (Zero cells + Null cells) / Total cells
    zero_count = 0
    for col in numerical_cols:
        zero_count += int((df[col] == 0).sum())
        
    sparsity_ratio = (total_missing + zero_count) / (num_rows * num_cols) if (num_rows * num_cols) > 0 else 0.0
    sparsity_pct = sparsity_ratio * 100
    if sparsity_pct < 20.0:
        sparsity_level = "Low"
    elif sparsity_pct <= 60.0:
        sparsity_level = "Medium"
    else:
        sparsity_level = "High"

    quality_report = {
        "missing_severity": missing_severity,
        "missing_percentage": round(avg_missing_pct, 2),
        "sparsity_level": sparsity_level,
        "sparsity_percentage": round(sparsity_pct, 2),
        "imbalance_severity": imbalance_severity
    }

    profile = {
        "general_stats": {
            "num_rows": num_rows,
            "num_cols": num_cols,
            "num_features": num_features,
            "target_column": target_col,
            "column_types": col_types,
            "total_missing": total_missing
        },
        "missing_analysis": missing_analysis,
        "numerical_distributions": distributions,
        "categorical_distributions": categorical_distributions,
        "correlation_analysis": {
            "matrix": correlation_matrix,
            "strong_positive": strong_positive,
            "strong_negative": strong_negative
        },
        "class_distribution": class_distribution,
        "quality_report": quality_report
    }
    
    return safe_convert(profile)

def profile_image_dataset(image_files: list[dict], classes: list[str]) -> dict:
    """
    Profiles an image ZIP dataset metadata.
    """
    num_images = len(image_files)
    num_classes = len(classes)
    
    if num_images == 0:
        return {
            "general_stats": {
                "num_images": 0,
                "num_classes": 0,
            },
            "quality_report": {
                "missing_severity": "Low",
                "sparsity_level": "Low",
                "imbalance_severity": "N/A"
            }
        }
        
    widths = [img["width"] for img in image_files]
    heights = [img["height"] for img in image_files]
    channels = [img["channels"] for img in image_files]
    modes = [img["mode"] for img in image_files]
    
    avg_w = float(np.mean(widths))
    avg_h = float(np.mean(heights))
    
    # Class frequencies based on subfolders
    class_counts = Counter([img["class"] for img in image_files if img["class"]])
    frequencies = []
    for cls, count in class_counts.items():
        frequencies.append({
            "class": cls,
            "count": count,
            "percentage": round((count / num_images) * 100, 2)
        })
    frequencies = sorted(frequencies, key=lambda x: x["count"], reverse=True)
    
    # Resolution stats
    resolutions = [f"{w}x{h}" for w, h in zip(widths, heights)]
    res_counts = Counter(resolutions)
    res_distribution = [{"resolution": res, "count": count, "percentage": round((count / num_images) * 100, 2)}
                        for res, count in res_counts.items()]
    res_distribution = sorted(res_distribution, key=lambda x: x["count"], reverse=True)
    
    # Mode/Channel distribution
    mode_counts = Counter(modes)
    mode_distribution = [{"mode": m, "count": count} for m, count in mode_counts.items()]
    
    # Imbalance Severity
    imbalance_severity = "N/A"
    if num_classes > 1 and len(class_counts) == num_classes:
        counts_list = list(class_counts.values())
        min_c = min(counts_list)
        max_c = max(counts_list)
        ratio = min_c / max_c
        if ratio >= 0.7:
            imbalance_severity = "Balanced"
        elif ratio >= 0.3:
            imbalance_severity = "Slightly Imbalanced"
        else:
            imbalance_severity = "Severely Imbalanced"
            
    quality_report = {
        "missing_severity": "Low",
        "missing_percentage": 0.0,
        "sparsity_level": "Low",
        "sparsity_percentage": 0.0,
        "imbalance_severity": imbalance_severity
    }
    
    profile = {
        "general_stats": {
            "num_images": num_images,
            "num_classes": num_classes,
            "classes": classes,
            "avg_width": round(avg_w, 2),
            "avg_height": round(avg_h, 2),
            "min_width": min(widths),
            "max_width": max(widths),
            "min_height": min(heights),
            "max_height": max(heights),
        },
        "resolution_distribution": res_distribution[:15], # cap top 15
        "mode_distribution": mode_distribution,
        "class_distribution": {
            "target_column": "Subfolder / Directory Name",
            "number_of_classes": num_classes,
            "frequencies": frequencies,
            "imbalance_severity": imbalance_severity
        } if num_classes > 0 else None,
        "quality_report": quality_report
    }
    return safe_convert(profile)

def profile_text_dataset(lines: list[str]) -> dict:
    """
    Profiles a text dataset metadata.
    """
    num_records = len(lines)
    
    if num_records == 0:
        return {
            "general_stats": {
                "num_records": 0,
            },
            "quality_report": {
                "missing_severity": "Low",
                "sparsity_level": "Low",
                "imbalance_severity": "N/A"
            }
        }
        
    char_lengths = [len(line) for line in lines]
    word_counts = [len(re.findall(r'\w+', line.lower())) for line in lines]
    
    avg_char = float(np.mean(char_lengths))
    avg_word = float(np.mean(word_counts))
    
    # Vocabulary statistics
    all_words = []
    for line in lines:
        all_words.extend(re.findall(r'\w+', line.lower()))
        
    total_words = len(all_words)
    vocab = set(all_words)
    vocab_size = len(vocab)
    lexical_diversity = float(vocab_size / total_words) if total_words > 0 else 0.0
    
    # Top 20 common words
    common_words_counts = Counter(all_words).most_common(20)
    top_words = [{"word": word, "count": count} for word, count in common_words_counts]
    
    quality_report = {
        "missing_severity": "Low",
        "missing_percentage": 0.0,
        "sparsity_level": "Low",
        "sparsity_percentage": 0.0,
        "imbalance_severity": "N/A"
    }
    
    profile = {
        "general_stats": {
            "num_records": num_records,
            "avg_char_length": round(avg_char, 2),
            "avg_word_count": round(avg_word, 2),
            "max_char_length": max(char_lengths),
            "min_char_length": min(char_lengths),
        },
        "vocab_stats": {
            "total_words": total_words,
            "vocab_size": vocab_size,
            "lexical_diversity": round(lexical_diversity, 4),
            "top_words": top_words
        },
        "quality_report": quality_report
    }
    
    return safe_convert(profile)
