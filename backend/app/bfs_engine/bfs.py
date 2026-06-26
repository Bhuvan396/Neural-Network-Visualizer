def run_bfs(adj: dict, start_id: str) -> dict:
    """
    Custom BFS from scratch — no library queue.
    Uses a list as a queue with a head pointer for O(1) dequeue.
    Returns traversal order and step-by-step queue state.
    """
    visited = set()
    queue = [start_id]
    head = 0
    visited.add(start_id)
    order = []
    steps = []

    step_num = 0
    while head < len(queue):
        current = queue[head]
        head += 1
        order.append(current)

        # Enqueue unvisited neighbors (sorted for determinism)
        neighbors = sorted(adj.get(current, []))
        newly_enqueued = []
        for neighbor in neighbors:
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append(neighbor)
                newly_enqueued.append(neighbor)

        steps.append({
            "step": step_num,
            "current_node": current,
            "queue_state": list(queue[head:]),   # remaining queue
            "newly_enqueued": newly_enqueued,
            "visited": list(order)
        })
        step_num += 1

    return {"order": order, "steps": steps}
