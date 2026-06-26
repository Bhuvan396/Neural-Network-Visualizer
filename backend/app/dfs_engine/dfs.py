def run_dfs(adj: dict, start_id: str) -> dict:
    """
    Custom DFS from scratch — iterative using explicit stack (no recursion limit issues).
    Returns traversal order and step-by-step stack state.
    """
    visited = set()
    stack = [start_id]
    order = []
    steps = []
    step_num = 0

    while stack:
        current = stack.pop()

        if current in visited:
            continue

        visited.add(current)
        order.append(current)

        # Push neighbors in reverse-sorted order so smallest is processed first
        neighbors = sorted(adj.get(current, []), reverse=True)
        newly_pushed = []
        for neighbor in neighbors:
            if neighbor not in visited:
                stack.append(neighbor)
                newly_pushed.append(neighbor)

        steps.append({
            "step": step_num,
            "current_node": current,
            "stack_state": list(reversed(stack)),   # top of stack first
            "newly_pushed": newly_pushed,
            "visited": list(order)
        })
        step_num += 1

    return {"order": order, "steps": steps}
