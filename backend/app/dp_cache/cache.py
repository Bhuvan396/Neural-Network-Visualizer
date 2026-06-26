class DPGradientCache:
    """
    Gradient cache that stores computed gradients keyed by (layer_id, sample_index).
    Deduplicates within a single epoch: if the same sample_idx is seen twice in the
    same epoch (e.g. overlapping batches), the cached gradient is reused instead of
    recomputing backward pass. The store is cleared between epochs so stale gradients
    from previous epochs do not corrupt current-epoch updates.

    Lifetime counters (total_hits / total_misses) accumulate across all epochs for
    display purposes.
    """

    def __init__(self):
        self._store: dict = {}
        # Per-epoch counters (reset each epoch)
        self.hits: int = 0
        self.misses: int = 0
        # Lifetime counters (never reset)
        self.total_hits: int = 0
        self.total_misses: int = 0
        self._history: list = []

    def get(self, layer_id: str, sample_idx: int):
        """Retrieve a cached gradient if it exists (within this epoch)."""
        key = (layer_id, sample_idx)
        if key in self._store:
            self.hits += 1
            self.total_hits += 1
            self._history.append({
                "event": "hit",
                "key": f"{layer_id}[{sample_idx}]",
                "value_preview": str(self._store[key])[:30]
            })
            return self._store[key]
        self.misses += 1
        self.total_misses += 1
        self._history.append({
            "event": "miss",
            "key": f"{layer_id}[{sample_idx}]",
            "value_preview": None
        })
        return None

    def put(self, layer_id: str, sample_idx: int, gradient):
        """Store a computed gradient for reuse within this epoch."""
        key = (layer_id, sample_idx)
        self._store[key] = gradient

    def clear(self):
        """Explicitly clear the cache store."""
        self._store.clear()

    def stats(self) -> dict:
        epoch_total = self.hits + self.misses
        lifetime_total = self.total_hits + self.total_misses
        return {
            "hits": self.hits,
            "misses": self.misses,
            "total_lookups": epoch_total,
            "hit_rate": round(self.hits / epoch_total, 4) if epoch_total > 0 else 0.0,
            "lifetime_hits": self.total_hits,
            "lifetime_misses": self.total_misses,
            "lifetime_hit_rate": round(self.total_hits / lifetime_total, 4) if lifetime_total > 0 else 0.0,
            "cache_size": len(self._store),
            "recent_events": self._history[-10:]   # last 10 events
        }

    def reset_counters(self):
        """
        Called at the start of each epoch.
        Clears the per-epoch store AND per-epoch counters so that:
        - Hits can only occur when the same sample appears TWICE within one epoch.
        - Stale gradients from previous epochs never corrupt current-epoch updates.
        """
        self._store.clear()       # prevent stale gradient reuse across epochs
        self.hits = 0
        self.misses = 0
        self._history = []
