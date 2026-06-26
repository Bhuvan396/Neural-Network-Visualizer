"""
Custom Binary Max-Heap implementation.
Used to sort model suitability scores in the ranking engine.
"""
from typing import List, Dict, Any

class MaxHeap:
    def __init__(self):
        self.heap: List[Dict[str, Any]] = []

    def _is_greater(self, item1: Dict[str, Any], item2: Dict[str, Any]) -> bool:
        """
        Comparison helper with tie-breaking logic.
        item1 is greater than item2 if:
        1. Its overall_score is higher.
        2. Its overall_score is equal but its architecture name is alphabetically smaller.
        """
        s1 = item1["overall_score"]
        s2 = item2["overall_score"]
        if abs(s1 - s2) > 1e-9:
            return s1 > s2
        return item1["architecture"] < item2["architecture"]

    def insert(self, item: Dict[str, Any]) -> None:
        self.heap.append(item)
        self._up_heap(len(self.heap) - 1)

    def extract_max(self) -> Dict[str, Any]:
        if not self.heap:
            raise IndexError("Extract from empty heap")
        if len(self.heap) == 1:
            return self.heap.pop()
        
        max_item = self.heap[0]
        self.heap[0] = self.heap.pop()
        self._down_heap(0)
        return max_item

    def _up_heap(self, idx: int) -> None:
        while idx > 0:
            parent = (idx - 1) // 2
            if self._is_greater(self.heap[idx], self.heap[parent]):
                self.heap[idx], self.heap[parent] = self.heap[parent], self.heap[idx]
                idx = parent
            else:
                break

    def _down_heap(self, idx: int) -> None:
        size = len(self.heap)
        while True:
            left = 2 * idx + 1
            right = 2 * idx + 2
            largest = idx

            if left < size and self._is_greater(self.heap[left], self.heap[largest]):
                largest = left
            if right < size and self._is_greater(self.heap[right], self.heap[largest]):
                largest = right

            if largest != idx:
                self.heap[idx], self.heap[largest] = self.heap[largest], self.heap[idx]
                idx = largest
            else:
                break

    def is_empty(self) -> bool:
        return len(self.heap) == 0

    def size(self) -> int:
        return len(self.heap)


def heap_sort_architectures(items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Sorts a list of architecture dictionaries using a Max-Heap.
    """
    heap = MaxHeap()
    for item in items:
        heap.insert(item)
        
    sorted_items = []
    while not heap.is_empty():
        sorted_items.append(heap.extract_max())
        
    return sorted_items
