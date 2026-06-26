def format_epoch_metrics(snapshots: list) -> dict:
    """
    Formats per-epoch training snapshots into frontend-friendly chart arrays.
    """
    epochs     = [s["epoch"] for s in snapshots]
    losses     = [round(s["loss"], 6) for s in snapshots]
    accuracies = [round(s["accuracy"], 4) for s in snapshots]

    # Recharts-friendly array of objects
    chart_data = [
        {"epoch": e, "loss": l, "accuracy": a}
        for e, l, a in zip(epochs, losses, accuracies)
    ]

    return {
        "epochs": epochs,
        "losses": losses,
        "accuracies": accuracies,
        "chart_data": chart_data,
        "final_loss": losses[-1] if losses else None,
        "final_accuracy": accuracies[-1] if accuracies else None,
        "min_loss": min(losses) if losses else None,
        "max_accuracy": max(accuracies) if accuracies else None,
        "converged": _check_convergence(losses)
    }


def _check_convergence(losses: list, threshold: float = 1e-4, window: int = 5) -> bool:
    """Return True if loss change over last `window` epochs is below threshold."""
    if len(losses) < window + 1:
        return False
    recent = losses[-(window + 1):]
    delta = abs(recent[-1] - recent[0])
    return delta < threshold
