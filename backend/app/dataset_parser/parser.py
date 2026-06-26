import pandas as pd

def validate_csv_dataset(df: pd.DataFrame) -> bool:
    """
    Validates if the DataFrame is suitable for profiling.
    Checks that it's not empty and contains at least 1 column and 1 row.
    """
    if df is None or df.empty:
        raise ValueError("The dataset is empty.")
    if len(df.columns) < 1:
        raise ValueError("The dataset must have at least one column.")
    if len(df) < 1:
        raise ValueError("The dataset must have at least one row.")
    return True

def detect_target_column(df: pd.DataFrame) -> str | None:
    """
    Tries to detect a target column (label/class/y) based on common naming conventions.
    Returns the column name if found, otherwise the last column by default, 
    or None if there's only one column.
    """
    if len(df.columns) <= 1:
        return None
        
    common_targets = {
        'target', 'label', 'class', 'y', 'output', 'species', 
        'diagnosis', 'result', 'category', 'clicked', 'survived', 
        'outcome', 'target_class', 'label_class', 'price', 'revenue'
    }
    
    # Try case-insensitive exact matches
    cols_lower = [col.lower() for col in df.columns]
    for target in common_targets:
        if target in cols_lower:
            idx = cols_lower.index(target)
            return df.columns[idx]
            
    # Try substring matches
    for col in df.columns:
        col_lower = col.lower()
        if any(t in col_lower for t in ['target', 'label', 'class_name', 'y_val']):
            return col
            
    # Fallback to the last column
    return df.columns[-1]
