def find_all_paths(adj: dict, source: str, destination: str) -> dict:
    """
    DFS-based all-paths finder between source and destination.
    Returns all valid dependency paths from source to destination.
    """
    all_paths = []
    current_path = [source]
    visited_in_path = {source}

    def dfs(current: str):
        if current == destination:
            all_paths.append(list(current_path))
            return
        for neighbor in sorted(adj.get(current, [])):
            if neighbor not in visited_in_path:
                visited_in_path.add(neighbor)
                current_path.append(neighbor)
                dfs(neighbor)
                current_path.pop()
                visited_in_path.remove(neighbor)

    dfs(source)

    # Format paths as readable strings
    formatted = []
    for path in all_paths:
        formatted.append({
            "nodes": path,
            "length": len(path),
            "description": " → ".join(path)
        })

    return {
        "source": source,
        "destination": destination,
        "total_paths": len(all_paths),
        "paths": formatted
    }
