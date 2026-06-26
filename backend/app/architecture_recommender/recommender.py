from app.scoring_engine.scoring import compute_compatibility_scores
from app.decision_tree_engine.rules import apply_decision_rules
from app.ranking_engine.ranking import rank_architectures
from app.explainability_engine.explainer import generate_explanations

def get_recommendations(detected_type: str, profile: dict) -> dict:
    """
    Orchestrates the entire suitability assessment, rule modification,
    ranking, and explainability reporting.
    """
    # 1. Compute baseline scores
    baseline_scores = compute_compatibility_scores(detected_type, profile)
    
    # 2. Modify scores via decision tree rules
    modified_scores, applied_rules = apply_decision_rules(detected_type, profile, baseline_scores)
    
    # 3. Aggregates and ranks candidates deterministically
    rankings = rank_architectures(modified_scores)
    
    # 4. Generate structured explanations
    explanations = generate_explanations(rankings, detected_type, profile)
    
    top_recommendation = rankings[0]["architecture"] if rankings else None
    
    return {
        "top_recommendation": top_recommendation,
        "rankings": rankings,
        "explanations": explanations,
        "applied_rules": applied_rules
    }
