def run_topological_sort(adj: dict, all_node_ids: list) -> dict:
    """
    Kahn's Algorithm for topological sort — implemented from scratch.
    Computes in-degree for each node, processes zero-in-degree nodes first.
    Returns execution order and step-by-step ready-queue state.
    """
    # Compute in-degrees
    in_degree = {node: 0 for node in all_node_ids}
    for node in all_node_ids:
        for neighbor in adj.get(node, []):
            if neighbor in in_degree:
                in_degree[neighbor] += 1

    # Initialize ready queue with all zero-in-degree nodes (sorted for determinism)
    ready = sorted([n for n, deg in in_degree.items() if deg == 0])
    order = []
    steps = []
    step_num = 0

    while ready:
        # Take the first ready node (greedy: process in sorted order)
        current = ready.pop(0)
        order.append(current)

        # Reduce in-degree of neighbors
        newly_ready = []
        for neighbor in sorted(adj.get(current, [])):
            if neighbor in in_degree:
                in_degree[neighbor] -= 1
                if in_degree[neighbor] == 0:
                    ready.append(neighbor)
                    newly_ready.append(neighbor)
                    ready.sort()  # keep sorted for determinism

        steps.append({
            "step": step_num,
            "processed_node": current,
            "ready_queue": list(ready),
            "newly_ready": newly_ready,
            "execution_order": list(order)
        })
        step_num += 1

    # Check for cycles
    has_cycle = len(order) != len(all_node_ids)
    return {
        "order": order,
        "steps": steps,
        "has_cycle": has_cycle
    }
