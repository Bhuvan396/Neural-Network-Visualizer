def partition_dataset(X: list, y: list, batch_size: int) -> dict:
    """
    Divide-and-conquer: splits dataset into equal mini-batches.
    Returns batch stats and per-batch sample indices.
    """
    n = len(X)
    if batch_size <= 0:
        batch_size = n

    batches = []
    batch_id = 0
    i = 0
    while i < n:
        end = min(i + batch_size, n)
        batches.append({
            "batch_id": batch_id,
            "start_idx": i,
            "end_idx": end - 1,
            "size": end - i,
            "indices": list(range(i, end)),
            "class_distribution": _count_classes(y[i:end])
        })
        i = end
        batch_id += 1

    return {
        "total_samples": n,
        "batch_size": batch_size,
        "total_batches": len(batches),
        "batches": batches
    }


def _count_classes(labels: list) -> dict:
    counts = {}
    for lbl in labels:
        key = str(lbl)
        counts[key] = counts.get(key, 0) + 1
    return counts
