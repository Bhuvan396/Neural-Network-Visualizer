from app.ranking_engine.heap import heap_sort_architectures

def rank_architectures(scores: dict[str, dict[str, float]]) -> list[dict]:
    """
    Aggregates compatibility factors into a single overall suitability score (0-100)
    for each architecture, then ranks them deterministically.
    
    Weights:
      - type_compat: 0.20
      - seq_compat: 0.15
      - spatial_compat: 0.15
      - size_compat: 0.12
      - dim_compat: 0.12
      - complexity_compat: 0.11
      - class_compat: 0.08
      - quality_compat: 0.07
    """
    weights = {
        'type_compat': 0.20,
        'seq_compat': 0.15,
        'spatial_compat': 0.15,
        'size_compat': 0.12,
        'dim_compat': 0.12,
        'complexity_compat': 0.11,
        'class_compat': 0.08,
        'quality_compat': 0.07
    }
    
    rankings = []
    for arch, factors in scores.items():
        overall_score = 0.0
        for factor, weight in weights.items():
            overall_score += factors.get(factor, 0.0) * weight
            
        rankings.append({
            "architecture": arch,
            "overall_score": round(overall_score, 2),
            "breakdown": factors
        })
        
    # Use our custom max-heap binary DAA sorting algorithm
    sorted_rankings = heap_sort_architectures(rankings)
    
    # Assign rank numbers (1 to 6)
    for idx, item in enumerate(sorted_rankings):
        item["rank"] = idx + 1
        
    return sorted_rankings

