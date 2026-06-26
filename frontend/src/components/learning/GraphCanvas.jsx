import React, { useState, useRef, useEffect } from 'react';

export default function GraphCanvas({
  graphData,
  highlightedNodes = [],
  highlightedEdges = [],
  animationStep = -1,
  weightMode = false,
  onNodeClick,
  onEdgeClick
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [selectedNode, setSelectedNode] = useState(null);
  const [selectedEdge, setSelectedEdge] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const svgRef = useRef(null);
  const containerRef = useRef(null);

  // Reset view when graphData architecture changes
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSelectedNode(null);
    setSelectedEdge(null);
  }, [graphData?.architecture]);

  // Attach non-passive wheel listener to enable e.preventDefault() for zoom.
  // Depends on graphData so it re-runs once the container div actually renders
  // (the div is only mounted when graphData has nodes).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      const zoomFactor = 1.1;
      setZoom(prev => {
        if (e.deltaY < 0) return Math.min(prev * zoomFactor, 3);
        return Math.max(prev / zoomFactor, 0.4);
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [graphData]);

  if (!graphData || !graphData.nodes || graphData.nodes.length === 0) {
    return (
      <div className="graph-canvas-placeholder">
        <p>No graph data loaded. Select an architecture above.</p>
      </div>
    );
  }

  // handleWheel is now handled imperatively via useEffect (non-passive listener)

  // Dragging handlers for panning
  const handleMouseDown = (e) => {
    if (e.target.tagName === 'svg' || e.target.id === 'bg-grid' || e.target.tagName === 'g') {
      setIsDragging(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const getNodeColor = (node) => {
    // Check traversal highlighting first
    if (highlightedNodes.includes(node.id)) {
      // If it's the current node in the traversal steps
      if (highlightedNodes[highlightedNodes.length - 1] === node.id) {
        return '#f59e0b'; // bright yellow/amber for current
      }
      return '#10b981'; // lime green for visited
    }

    // Default node colors by type
    switch (node.node_type) {
      case 'input': return 'var(--accent-cyan)';
      case 'hidden': return 'var(--accent-purple)';
      case 'output': return '#f97316'; // orange
      case 'block': return '#06b6d4'; // teal
      default: return '#9ca3af';
    }
  };

  const getEdgeColor = (edge) => {
    if (highlightedEdges.includes(edge.id)) {
      return '#10b981'; // traversed edge
    }
    if (weightMode) {
      return edge.weight >= 0 ? 'rgba(16, 185, 129, 0.6)' : 'rgba(239, 68, 68, 0.6)';
    }
    return 'rgba(255, 255, 255, 0.15)';
  };

  const handleNodeClickInternal = (e, node) => {
    e.stopPropagation();
    setSelectedNode(node);
    setSelectedEdge(null);
    setTooltipPos({ x: node.x, y: node.y - 20 });
    if (onNodeClick) onNodeClick(node);
  };

  const handleEdgeClickInternal = (e, edge) => {
    e.stopPropagation();
    setSelectedEdge(edge);
    setSelectedNode(null);
    // Position tooltip near center of edge
    const srcNode = graphData.nodes.find(n => n.id === edge.source);
    const tgtNode = graphData.nodes.find(n => n.id === edge.target);
    if (srcNode && tgtNode) {
      setTooltipPos({
        x: (srcNode.x + tgtNode.x) / 2,
        y: (srcNode.y + tgtNode.y) / 2 - 10
      });
    }
    if (onEdgeClick) onEdgeClick(edge);
  };

  const clearSelection = () => {
    setSelectedNode(null);
    setSelectedEdge(null);
  };

  return (
    <div 
      ref={containerRef}
      className="graph-canvas-container" 
      style={{ position: 'relative', width: '100%', height: '500px', backgroundColor: '#090d16', borderRadius: '12px', border: '1px solid var(--border-color)', overflow: 'hidden' }}
    >
      <div className="canvas-header" style={{ position: 'absolute', top: '10px', left: '15px', zIndex: 10, pointerEvents: 'none' }}>
        <h4 style={{ margin: 0, color: 'white' }}>{graphData.architecture} Architecture Graph</h4>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Drag to Pan, Scroll to Zoom. Click elements for details.</span>
      </div>

      <svg
        ref={svgRef}
        width="100%"
        height="100%"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={clearSelection}
        style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
      >
        {/* Definition for Arrowheads */}
        <defs>
          <marker
            id="arrow"
            viewBox="0 0 10 10"
            refX="18"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="rgba(255, 255, 255, 0.4)" />
          </marker>
          <marker
            id="arrow-active"
            viewBox="0 0 10 10"
            refX="18"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#10b981" />
          </marker>
        </defs>

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Grid Background */}
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
          </pattern>
          <rect id="bg-grid" width="3000" height="2000" x="-1000" y="-1000" fill="url(#grid)" />

          {/* Render Edges */}
          {graphData.edges.map((edge) => {
            const srcNode = graphData.nodes.find(n => n.id === edge.source);
            const tgtNode = graphData.nodes.find(n => n.id === edge.target);
            if (!srcNode || !tgtNode) return null;

            const isHighlighted = highlightedEdges.includes(edge.id);
            const strokeWidth = weightMode 
              ? Math.max(1, Math.min(10, Math.abs(edge.weight) * 5)) 
              : 1.5;

            // Recurrent loop self edge
            if (edge.source === edge.target) {
              return (
                <path
                  key={edge.id}
                  d={`M ${srcNode.x} ${srcNode.y} C ${srcNode.x - 30} ${srcNode.y - 40}, ${srcNode.x + 30} ${srcNode.y - 40}, ${srcNode.x} ${srcNode.y}`}
                  fill="none"
                  stroke={getEdgeColor(edge)}
                  strokeWidth={strokeWidth}
                  markerEnd={isHighlighted ? "url(#arrow-active)" : "url(#arrow)"}
                  cursor="pointer"
                  onClick={(e) => handleEdgeClickInternal(e, edge)}
                />
              );
            }

            return (
              <line
                key={edge.id}
                x1={srcNode.x}
                y1={srcNode.y}
                x2={tgtNode.x}
                y2={tgtNode.y}
                stroke={getEdgeColor(edge)}
                strokeWidth={strokeWidth}
                markerEnd={isHighlighted ? "url(#arrow-active)" : "url(#arrow)"}
                cursor="pointer"
                onClick={(e) => handleEdgeClickInternal(e, edge)}
                style={{ transition: 'stroke 0.2s' }}
              />
            );
          })}

          {/* Render Nodes */}
          {graphData.nodes.map((node) => {
            const isBlock = node.node_type === 'block';
            const radius = 16;
            const isHighlighted = highlightedNodes.includes(node.id);
            const isCurrent = highlightedNodes[highlightedNodes.length - 1] === node.id;

            if (isBlock) {
              // Draw a rectangular block node for block modules
              return (
                <g 
                  key={node.id} 
                  transform={`translate(${node.x - 65}, ${node.y - 25})`}
                  onClick={(e) => handleNodeClickInternal(e, node)}
                  cursor="pointer"
                >
                  <rect
                    width="130"
                    height="50"
                    rx="8"
                    fill="#111827"
                    stroke={getNodeColor(node)}
                    strokeWidth={isHighlighted ? 3 : 1.5}
                    style={{ 
                      transition: 'stroke 0.3s, filter 0.3s',
                      filter: isCurrent ? 'drop-shadow(0 0 8px #f59e0b)' : 'none'
                    }}
                  />
                  <text
                    x="65"
                    y="25"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="white"
                    fontSize="10px"
                    fontWeight="600"
                    style={{ whiteSpace: 'pre-line' }}
                  >
                    {node.label}
                  </text>
                </g>
              );
            }

            // Draw a standard circular node
            return (
              <g 
                key={node.id} 
                transform={`translate(${node.x}, ${node.y})`}
                onClick={(e) => handleNodeClickInternal(e, node)}
                cursor="pointer"
              >
                <circle
                  r={radius}
                  fill="#111827"
                  stroke={getNodeColor(node)}
                  strokeWidth={isHighlighted ? 3 : 2}
                  style={{ 
                    transition: 'stroke 0.3s, filter 0.3s',
                    filter: isCurrent ? 'drop-shadow(0 0 10px #f59e0b)' : 'none'
                  }}
                />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="white"
                  fontSize="11px"
                  fontWeight="600"
                >
                  {node.label}
                </text>
              </g>
            );
          })}

          {/* Interactive Popup Tooltip */}
          {(selectedNode || selectedEdge) && (
            <g transform={`translate(${tooltipPos.x}, ${tooltipPos.y})`} style={{ pointerEvents: 'none' }}>
              {selectedNode ? (
                <g>
                  <rect
                    x="-80"
                    y="-85"
                    width="160"
                    height="80"
                    rx="6"
                    fill="rgba(17, 24, 39, 0.95)"
                    stroke="var(--accent-purple)"
                    strokeWidth="1.5"
                  />
                  <text x="-70" y="-70" fill="white" fontSize="11px" fontWeight="700">Node: {selectedNode.id}</text>
                  <text x="-70" y="-53" fill="var(--text-secondary)" fontSize="10px">Label: {selectedNode.label}</text>
                  <text x="-70" y="-38" fill="var(--text-secondary)" fontSize="10px">Type: {selectedNode.node_type}</text>
                  <text x="-70" y="-23" fill="var(--text-secondary)" fontSize="10px">Layer: {selectedNode.layer}</text>
                </g>
              ) : (
                <g>
                  <rect
                    x="-90"
                    y="-70"
                    width="180"
                    height="60"
                    rx="6"
                    fill="rgba(17, 24, 39, 0.95)"
                    stroke="var(--accent-cyan)"
                    strokeWidth="1.5"
                  />
                  <text x="-80" y="-52" fill="white" fontSize="11px" fontWeight="700">Edge: {selectedEdge.id}</text>
                  <text x="-80" y="-35" fill="var(--text-secondary)" fontSize="10px">Type: {selectedEdge.dep_type}</text>
                  <text x="-80" y="-18" fill="var(--text-secondary)" fontSize="10px">Weight: {selectedEdge.weight?.toFixed(4) || 'N/A'}</text>
                </g>
              )}
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
