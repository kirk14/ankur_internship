def update_ability_score(current_theta: float, score: int) -> float:
    """
    Updates the user's $\theta$ (ability score) based on the grading result.
    Bounded between 0.1 and 1.0.
    """
    adjustment = 0.05
    if score >= 7:
        new_theta = current_theta + adjustment
    else:
        new_theta = current_theta - adjustment
        
    return max(0.1, min(1.0, new_theta))