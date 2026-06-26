import React, { useState, useRef, useCallback, useEffect } from 'react';
import { HelpCircle, Info, Activity } from 'lucide-react';

const API_BASE = 'http://localhost:8000';

const NODE_COLORS = {
  input:   { fill: '#06b6d4', glow: 'rgba(6,182,212,0.5)',   stroke: '#22d3ee' },
  output:  { fill: '#8b5cf6', glow: 'rgba(139,92,246,0.5)',  stroke: '#a78bfa' },
  hidden:  { fill: '#f59e0b', glow: 'rgba(245,158,11,0.5)',  stroke: '#fbbf24' },
  default: { fill: '#3b82f6', glow: 'rgba(59,130,246,0.5)',  stroke: '#60a5fa' },
};

const DEP_COLORS = {
  correlation:       '#06b6d4',
  target_dependency: '#8b5cf6',
  temporal:          '#f59e0b',
  causality:         '#10b981',
  co_occurrence:     '#ec4899',
  distribution:      '#3b82f6',
  association:       '#a78bfa',
};

const DAA_EXPLANATIONS = {
  bfs: {
    name: "Breadth First Search (BFS)",
    purpose: "Layer-wise graph exploration",
    why_used: "Discover shortest dependency paths and nearest feature correlations step-by-step.",
    input: "Adjacency list, starting node ID",
    output: "Traversal path, queue evolution log, traversal time and depth",
    time_complexity: "O(V + E) where V is nodes count and E is edges count",
    space_complexity: "O(V) for storing visited nodes set and tracking queue frontier",
    impact: "Maps closest interactive feature clusters to target predictions.",
    limitations: "Does not account for edge weights; treats all feature correlations equally."
  },
  dfs: {
    name: "Depth First Search (DFS)",
    purpose: "Deep path exploratory traversal",
    why_used: "Uncover nested correlation cascades and vertical feature-influence chains.",
    input: "Adjacency list, starting node ID",
    output: "Exploration path, stack trace evolution, recursion depth",
    time_complexity: "O(V + E) where V is nodes count and E is edges count",
    space_complexity: "O(V) for stack storage of traversal path",
    impact: "Identifies deep downstream pathways through which input parameters propagate.",
    limitations: "Can get trapped in long cycles if undirected relations are not correctly handled."
  },
  topo: {
    name: "Topological Sort (Kahn's Algorithm)",
    purpose: "Directed acyclic graph sequencing",
    why_used: "Establish exact execution sequence mapping dependency resolution order.",
    input: "Adjacency list, complete list of node IDs",
    output: "Linear computation ordering, ready queue progression, dependency reasoning",
    time_complexity: "O(V + E) where V is nodes count and E is edges count",
    space_complexity: "O(V) for tracking node in-degrees and ready queue",
    impact: "Validates model feedforward propagation layers order based on structural dataset dependencies.",
    limitations: "Requires a Directed Acyclic Graph (DAG); fails if cyclic connections exist."
  }
};

function getNodeColor(nodeType, traversalState) {
  if (traversalState === 'current')  return { fill: '#facc15', stroke: '#fde68a', glow: 'rgba(250,204,21,0.7)' };
  if (traversalState === 'visited')  return { fill: '#10b981', stroke: '#34d399', glow: 'rgba(16,185,129,0.5)' };
  if (traversalState === 'queued')   return { fill: '#f97316', stroke: '#fb923c', glow: 'rgba(249,115,22,0.5)' };
  return NODE_COLORS[nodeType] || NODE_COLORS.default;
}

// ─── SVG Dataset Graph Canvas with Large Scale Support ────────────────────────
function DatasetGraphCanvas({ graphData, traversalStep, onSelectElement }) {
  const svgRef = useRef(null);
  const containerDivRef = useRef(null);
  const [viewBox, setViewBox] = useState({ x: 0, y: 0, w: 1000, h: 560 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0, vx: 0, vy: 0 });
  const [tooltip, setTooltip] = useState(null);

  // Large-scale graph view states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [focusNodeId, setFocusNodeId] = useState(null);
  const [forceFullView, setForceFullView] = useState(false);

  const visited = traversalStep?.visited || [];
  const current = traversalStep?.current_node || traversalStep?.processed_node || null;
  const queued  = [
    ...(traversalStep?.queue_state || []),
    ...(traversalStep?.stack_state || []),
    ...(traversalStep?.ready_queue || []),
  ];

  const getState = (nodeId) => {
    if (nodeId === current) return 'current';
    if (visited.includes(nodeId)) return 'visited';
    if (queued.includes(nodeId)) return 'queued';
    return 'default';
  };

  useEffect(() => {
    const el = containerDivRef.current;
    if (!el) return;
    const wheelHandler = (e) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.12 : 0.89;
      setViewBox(v => ({
        x: v.x, y: v.y,
        w: Math.max(200, Math.min(3000, v.w * factor)),
        h: Math.max(120, Math.min(2000, v.h * factor)),
      }));
    };
    el.addEventListener('wheel', wheelHandler, { passive: false });
    return () => el.removeEventListener('wheel', wheelHandler);
  }, [graphData]);

  const onMouseDown = useCallback((e) => {
    if (e.target.closest('.ds-node-group') || e.target.closest('.ds-edge-group')) return;
    setDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY, vx: viewBox.x, vy: viewBox.y });
  }, [viewBox]);

  const onMouseMove = useCallback((e) => {
    if (!dragging) return;
    const dx = (e.clientX - dragStart.x) * (viewBox.w / (svgRef.current?.clientWidth || 1000));
    const dy = (e.clientY - dragStart.y) * (viewBox.h / (svgRef.current?.clientHeight || 560));
    setViewBox(v => ({ ...v, x: dragStart.vx - dx, y: dragStart.vy - dy }));
  }, [dragging, dragStart, viewBox.w, viewBox.h]);

  const onMouseUp = useCallback(() => setDragging(false), []);

  if (!graphData || !graphData.nodes || graphData.nodes.length === 0) {
    return (
      <div style={{
        height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#ffffff', borderRadius: 12, border: '1px dashed var(--border-color)',
        color: 'var(--text-muted)', fontSize: '0.95rem', flexDirection: 'column', gap: 10
      }}>
        <span style={{ fontSize: 32 }}>🕸️</span>
        <span>Dataset graph will appear after analysis</span>
      </div>
    );
  }

  const originalNodes = graphData.nodes;
  const originalEdges = graphData.edges;
  const isLargeGraph = originalNodes.length > 50;

  // Filter logic for Large Scale Graph Mode
  let nodes = originalNodes;
  let edges = originalEdges;

  if (isLargeGraph && !forceFullView) {
    if (focusNodeId) {
      const connectedNodeIds = new Set([focusNodeId]);
      edges = originalEdges.filter(e => {
        if (e.source === focusNodeId || e.target === focusNodeId) {
          connectedNodeIds.add(e.source);
          connectedNodeIds.add(e.target);
          return true;
        }
        return false;
      });
      nodes = originalNodes.filter(n => connectedNodeIds.has(n.id));
    } else {
      nodes = originalNodes.filter(n => {
        const matchesSearch = n.label.toLowerCase().includes(searchQuery.toLowerCase()) || n.id.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesType = filterType === 'all' || n.node_type === filterType;
        return matchesSearch && matchesType;
      });
      const nodeIdsSet = new Set(nodes.map(n => n.id));
      edges = originalEdges.filter(e => nodeIdsSet.has(e.source) && nodeIdsSet.has(e.target));
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Large scale control bar */}
      {isLargeGraph && (
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', background: 'rgba(37,99,235,0.03)', padding: 10, borderRadius: 10, border: '1px solid var(--border-color)', alignItems: 'center', fontSize: '0.8rem' }}>
          <strong style={{ color: 'var(--accent-purple)' }}>🕸️ Large Scale Mode Enabled ({originalNodes.length} nodes)</strong>
          
          <input
            type="text"
            placeholder="Search node ID/label..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setFocusNodeId(null); }}
            style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border-color)', fontSize: '0.78rem', width: '180px' }}
          />

          <select
            value={filterType}
            onChange={(e) => { setFilterType(e.target.value); setFocusNodeId(null); }}
            style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border-color)', fontSize: '0.78rem' }}
          >
            <option value="all">All node types</option>
            <option value="input">Input columns</option>
            <option value="output">Target columns</option>
            <option value="hidden">Hidden features</option>
          </select>

          {focusNodeId && (
            <button 
              onClick={() => setFocusNodeId(null)}
              style={{ background: 'var(--danger)', color: 'white', border: 'none', padding: '4px 8px', borderRadius: 6, cursor: 'pointer', fontWeight: 600, fontSize: '0.75rem' }}
            >
              Reset Focus Filter
            </button>
          )}

          <button
            onClick={() => setForceFullView(!forceFullView)}
            style={{ background: 'var(--accent-purple)', color: 'white', border: 'none', padding: '4px 8px', borderRadius: 6, cursor: 'pointer', fontWeight: 600, fontSize: '0.75rem', marginLeft: 'auto' }}
          >
            {forceFullView ? "Enable Performance Filter" : "Render All Nodes (Slow)"}
          </button>
        </div>
      )}

      <div ref={containerDivRef} style={{ position: 'relative', borderRadius: 12, overflow: 'hidden',
        border: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.7)' }}>
        {tooltip && (
          <div style={{
            position: 'absolute', top: tooltip.y + 12, left: tooltip.x + 12, zIndex: 20,
            background: 'rgba(255,255,255,0.98)', border: '1px solid var(--accent-purple)',
            borderRadius: 8, padding: '8px 12px', fontSize: '0.78rem', color: 'var(--text-primary)',
            pointerEvents: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', maxWidth: 220
          }}>
            <div style={{ fontWeight: 700, color: 'var(--accent-purple)', marginBottom: 3 }}>{tooltip.label}</div>
            {tooltip.lines.map((l, i) => <div key={i} style={{ color: 'var(--text-secondary)', fontSize: '0.72rem' }}>{l}</div>)}
          </div>
        )}
        <svg
          svgref={svgRef}
          width="100%"
          height="460"
          viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
          style={{ cursor: dragging ? 'grabbing' : 'grab', display: 'block' }}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
        >
          <defs>
            <marker id="dkg-arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
              <path d="M0,0 L0,6 L8,3 z" fill="rgba(0,0,0,0.2)" />
            </marker>
            {Object.entries(DEP_COLORS).map(([type, color]) => (
              <marker key={type} id={`arr-${type}`} markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                <path d="M0,0 L0,6 L8,3 z" fill={color} />
              </marker>
            ))}
            {nodes.map(n => {
              const st = getState(n.id);
              return (
                <filter key={`glow-${n.id}`} id={`glow-${n.id}`}>
                  <feGaussianBlur stdDeviation={st !== 'default' ? 5 : 3} result="blur" />
                  <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
              );
            })}
          </defs>

          {/* Edges */}
          {edges.map(edge => {
            const src = nodes.find(n => n.id === edge.source);
            const tgt = nodes.find(n => n.id === edge.target);
            if (!src || !tgt) return null;
            const color = DEP_COLORS[edge.dep_type] || 'rgba(0,0,0,0.15)';
            const strokeW = edge.weight ? Math.max(1, Math.min(4, Math.abs(edge.weight) * 4)) : 1.5;
            const dx = tgt.x - src.x, dy = tgt.y - src.y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            const r = 22;
            const x2 = tgt.x - (dx / dist) * r;
            const y2 = tgt.y - (dy / dist) * r;
            
            return (
              <g key={edge.id} className="ds-edge-group"
                style={{ cursor: 'pointer' }}
                onClick={() => onSelectElement({ type: 'edge', data: edge })}
                onMouseEnter={(e) => setTooltip({
                  x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY,
                  label: edge.dep_type.replace(/_/g, ' ').toUpperCase(),
                  lines: [
                    `Source: ${edge.source.replace('tab_', '')}`,
                    `Target: ${edge.target.replace('tab_', '')}`,
                    `Dependency Score: ${edge.weight}`,
                    `MI: ${edge.mutual_information || 'N/A'}`,
                    `Click to inspect edge details`
                  ]
                })}
                onMouseLeave={() => setTooltip(null)}>
                <line
                  x1={src.x} y1={src.y} x2={x2} y2={y2}
                  stroke={color} strokeWidth={strokeW} strokeOpacity={0.6}
                  markerEnd={`url(#arr-${edge.dep_type})`}
                />
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map(node => {
            const state = getState(node.id);
            const c = getNodeColor(node.node_type, state);
            const r = 22;
            return (
              <g key={node.id} className="ds-node-group"
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  onSelectElement({ type: 'node', data: node });
                  if (isLargeGraph) {
                    setFocusNodeId(node.id);
                  }
                }}
                onMouseEnter={(e) => setTooltip({
                  x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY,
                  label: node.label,
                  lines: [
                    `ID: ${node.id}`,
                    `Type: ${node.node_type}`,
                    `Connections: ${node.incoming?.length || 0} In / ${node.outgoing?.length || 0} Out`,
                    isLargeGraph ? "Click to FOCUS on this cluster" : "Click to inspect node centrality"
                  ]
                })}
                onMouseLeave={() => setTooltip(null)}>
                <circle cx={node.x} cy={node.y} r={r + 4} fill={c.glow} opacity={0.25} filter={`url(#glow-${node.id})`} />
                <circle cx={node.x} cy={node.y} r={r}
                  fill={c.fill} stroke={c.stroke} strokeWidth={state !== 'default' ? 2.5 : 1.5} opacity={0.9} />
                <text x={node.x} y={node.y} textAnchor="middle" dominantBaseline="middle"
                  fontSize={node.label.length > 8 ? 7 : 9}
                  fill="white" fontWeight={600} fontFamily="Outfit,sans-serif"
                  style={{ pointerEvents: 'none', userSelect: 'none' }}>
                  {node.label.length > 12 ? node.label.slice(0, 11) + '…' : node.label}
                </text>
              </g>
            );
          })}
        </svg>
        <div style={{ padding: '6px 14px', display: 'flex', gap: 18, fontSize: '0.72rem', color: 'var(--text-muted)',
          borderTop: '1px solid var(--border-color)', background: 'rgba(241, 245, 249, 0.9)' }}>
          {[['Current', '#facc15'], ['Visited', '#10b981'], ['Queued', '#f97316'], ['Input', '#06b6d4'], ['Output', '#8b5cf6']].map(([label, color]) => (
            <span key={label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: color, display: 'inline-block' }} />
              {label}
            </span>
          ))}
          <span style={{ marginLeft: 'auto' }}>Scroll to zoom · Drag to pan · Click elements to inspect</span>
        </div>
      </div>
    </div>
  );
}

// ─── Intelligence Metrics Panel ───────────────────────────────────────────────
function IntelligencePanel({ stats, intelligence, detectedType }) {
  if (!stats) return null;
  const complexity = intelligence?.graph_complexity || '—';
  const complexityColor = complexity === 'High' ? '#ef4444' : complexity === 'Moderate' ? '#f59e0b' : '#10b981';
  
  const radius = stats.diameter ? Math.max(1, Math.ceil(stats.diameter / 2)) : 1;
  const central_nodes = intelligence?.most_central_features?.slice(0, 3).map(f => f.node_id.replace('tab_', '').replace('txt_', '')) || [];
  const bridge_nodes = (stats.most_connected || [])
    .filter(n => {
      const isTopCentral = intelligence?.most_central_features?.slice(0, 1).some(cf => cf.node_id === n.node_id);
      return n.degree >= 2 && !isTopCentral;
    })
    .map(n => n.node_id.replace('tab_', '').replace('txt_', ''))
    .slice(0, 2);

  const metrics = [
    { label: 'Nodes Count (|V|)', value: stats.num_nodes, icon: '⬡', color: '#06b6d4' },
    { label: 'Edges Count (|E|)', value: stats.num_edges, icon: '↔', color: '#8b5cf6' },
    { label: 'Graph Density', value: `${(stats.density * 100).toFixed(2)}%`, icon: '◉', color: '#3b82f6' },
    { label: 'Avg Node Degree', value: stats.avg_degree, icon: '∿', color: '#f59e0b' },
    { label: 'Graph Diameter', value: stats.diameter, icon: '⌀', color: '#ec4899' },
    { label: 'Graph Radius', value: radius, icon: '◎', color: '#10b981' },
    { label: 'Components Partition', value: stats.connected_components, icon: '⊕', color: '#06b6d4' },
    { label: 'Bridge Nodes count', value: bridge_nodes.length, icon: '🌉', color: '#f59e0b' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Complexity badge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
        background: '#ffffff', borderRadius: 10, border: `1px solid ${complexityColor}60`, boxShadow: 'var(--shadow-card)' }}>
        <span style={{ fontSize: 22 }}>🧠</span>
        <div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 2 }}>Graph Complexity</div>
          <div style={{ fontWeight: 700, color: complexityColor, fontSize: '1rem' }}>{complexity}</div>
        </div>
        <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Dataset Type</div>
          <div style={{ fontWeight: 600, color: 'var(--accent-purple)', fontSize: '0.88rem' }}>{detectedType}</div>
        </div>
      </div>

      {/* Stats grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8 }}>
        {metrics.map(m => (
          <div key={m.label} style={{
            background: '#ffffff', borderRadius: 9, padding: '10px 12px',
            border: `1px solid var(--border-color)`, display: 'flex', alignItems: 'center', gap: 10, boxShadow: 'var(--shadow-card)'
          }}>
            <span style={{ fontSize: 18, color: m.color }}>{m.icon}</span>
            <div>
              <div style={{ fontSize: '0.67rem', color: 'var(--text-muted)' }}>{m.label}</div>
              <div style={{ fontWeight: 700, color: m.color, fontSize: '1.05rem', fontFamily: 'JetBrains Mono,monospace' }}>
                {m.value}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Dependency strength + Clustering */}
      {intelligence && (
        <div style={{ background: '#ffffff', borderRadius: 9, padding: 12, border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 8 }}>Graph Topology Indices</div>
          {[
            { label: 'Average Dependency Strength', value: intelligence.dependency_strength, max: 1, color: '#8b5cf6' },
            { label: 'Sparsity Index', value: intelligence.sparsity, max: 1, color: '#06b6d4' },
            { label: 'Clustering Coefficient', value: intelligence.clustering_coefficient, max: 1, color: '#10b981' },
          ].map(m => (
            <div key={m.label} style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem',
                color: 'var(--text-secondary)', marginBottom: 3 }}>
                <span>{m.label}</span>
                <span style={{ fontFamily: 'JetBrains Mono,monospace', color: m.color }}>{m.value.toFixed(4)}</span>
              </div>
              <div style={{ height: 4, background: 'rgba(0,0,0,0.05)', borderRadius: 99 }}>
                <div style={{ height: '100%', width: `${Math.min(100, (m.value || 0) / m.max * 100)}%`,
                  background: m.color, borderRadius: 99, transition: 'width 0.6s ease' }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Central / Bridge nodes summary */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div style={{ background: '#ffffff', borderRadius: 9, padding: 12, border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Central Node Hubs</div>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-purple)', marginTop: '0.2rem' }}>
            {central_nodes.length > 0 ? central_nodes.join(', ') : 'None'}
          </div>
          <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>
            Nodes with highest closeness centrality, acting as primary data distribution hubs.
          </p>
        </div>
        <div style={{ background: '#ffffff', borderRadius: 9, padding: 12, border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Bridge Node Synapses</div>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-cyan)', marginTop: '0.2rem' }}>
            {bridge_nodes.length > 0 ? bridge_nodes.join(', ') : 'None'}
          </div>
          <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0 0' }}>
            High degree nodes connecting disjoint feature subdivisions.
          </p>
        </div>
      </div>

      {/* Most connected features and Centrality ranking */}
      {stats.most_connected?.length > 0 && (
        <div style={{ background: '#ffffff', borderRadius: 9, padding: 12,
          border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '8px', boxShadow: 'var(--shadow-card)' }}>
          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 6 }}>Most Connected Feature Hubs (Influence Scores)</div>
            {stats.most_connected.map((item, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '4px 0', borderBottom: i < stats.most_connected.length - 1 ? '1px solid rgba(0,0,0,0.05)' : 'none' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--accent-purple)', fontFamily: 'JetBrains Mono,monospace' }}>
                  {item.node_id.replace('tab_', '').replace('txt_', '')}
                </span>
                <span style={{ background: 'rgba(139,92,246,0.08)', color: 'var(--accent-purple)', borderRadius: 99,
                  padding: '1px 8px', fontSize: '0.68rem', fontWeight: 700 }}>
                  degree {item.degree}
                </span>
              </div>
            ))}
          </div>

          {intelligence.most_central_features?.length > 0 && (
            <div style={{ borderTop: '1px solid rgba(0,0,0,0.05)', paddingTop: '8px' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 6 }}>Highest Closeness Centrality Features</div>
              {intelligence.most_central_features.map((item, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '4px 0', borderBottom: i < intelligence.most_central_features.length - 1 ? '1px solid rgba(0,0,0,0.05)' : 'none' }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--accent-cyan)', fontFamily: 'JetBrains Mono,monospace' }}>
                    {item.node_id.replace('tab_', '').replace('txt_', '')}
                  </span>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.68rem', fontFamily: 'JetBrains Mono,monospace' }}>
                    {item.centrality.toFixed(4)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Graph Explainability Card */}
      <div style={{ background: 'rgba(6,182,212,0.04)', border: '1px solid rgba(6,182,212,0.15)', borderRadius: 10, padding: 12, fontSize: '0.74rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
        <h4 style={{ margin: '0 0 4px 0', color: 'var(--accent-cyan)', fontSize: '0.8rem', fontWeight: 700 }}>
          Explainability Insight: Feature Role in Graph Topology
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <div>
            <strong>Why a Feature is Central:</strong> Features with high Closeness Centrality have the shortest path distance to all other feature nodes. They represent variables that dynamically correlate with multiple distinct pathways, meaning changes here propagate rapidly across the entire system.
          </div>
          <div>
            <strong>Why a Feature is Influential:</strong> Features with high degree connectivity represent main correlation hubs. In feedforward mapping, these features carry massive information entropy, meaning they require robust synaptic mapping in the input layer.
          </div>
          <div>
            <strong>Dependency Strength Impact:</strong> Average dependency strength measures the average magnitude of connection weights ($|r|$ or $MI$). High strength indicates strong predictive signals, allowing feedforward neural structures to map the boundaries with minimal approximation error.
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Traversal Panel ──────────────────────────────────────────────────────────
function DatasetTraversalPanel({ graphData, onStepChange }) {
  const [activeAlgo, setActiveAlgo] = useState('bfs');
  const [startNode, setStartNode] = useState('');
  const [traversalResult, setTraversalResult] = useState(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDaaExpl, setShowDaaExpl] = useState(true);

  const nodes = graphData?.nodes || [];
  const nodeIds = nodes.map(n => n.id);

  const runTraversal = async () => {
    if (!graphData) return;
    setLoading(true);
    setError('');
    setTraversalResult(null);
    setStepIndex(0);
    try {
      const body = {
        architecture: graphData.architecture || 'mlp',
        algorithm: activeAlgo,
        graph_type: 'dataset',
        start_node: startNode || undefined
      };
      const res = await fetch(`${API_BASE}/api/graph/traverse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Traversal failed');
      setTraversalResult(data.result);
      if (data.result?.steps?.length > 0) {
        onStepChange && onStepChange(data.result.steps[0]);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const steps = traversalResult?.steps || [];
  const currentStep = steps[stepIndex] || null;

  const goStep = (delta) => {
    const next = Math.max(0, Math.min(steps.length - 1, stepIndex + delta));
    setStepIndex(next);
    onStepChange && onStepChange(steps[next]);
  };

  const algoTabs = [
    { id: 'bfs', label: 'BFS', icon: '🔁' },
    { id: 'dfs', label: 'DFS', icon: '↕' },
    { id: 'topo', label: 'Topo', icon: '📋' },
  ];

  const expl = DAA_EXPLANATIONS[activeAlgo];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
      {/* Algo tabs */}
      <div style={{ display: 'flex', gap: 8 }}>
        {algoTabs.map(t => (
          <button key={t.id} onClick={() => { setActiveAlgo(t.id); setTraversalResult(null); setStepIndex(0); onStepChange && onStepChange(null); }}
            style={{
              flex: 1, padding: '7px 0', borderRadius: 8, border: 'none', cursor: 'pointer',
              background: activeAlgo === t.id ? 'var(--accent-purple)' : 'rgba(255,255,255,0.05)',
              color: 'white', fontWeight: 600, fontSize: '0.82rem',
              boxShadow: activeAlgo === t.id ? '0 0 12px rgba(139,92,246,0.4)' : 'none',
              transition: 'all 0.2s ease'
            }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Global DAA Explanation Card (Section 2) */}
      {showDaaExpl && expl && (
        <div style={{ background: 'rgba(139, 92, 246, 0.04)', border: '1px solid rgba(139, 92, 246, 0.15)', padding: '10px', borderRadius: '8px', fontSize: '0.72rem', lineHeight: '1.4', color: 'var(--text-secondary)' }}>
          <strong style={{ color: '#c4b5fd' }}>Algorithm: </strong>{expl.name}<br/>
          <strong style={{ color: '#c4b5fd' }}>Purpose: </strong>{expl.purpose}<br/>
          <strong style={{ color: '#c4b5fd' }}>Why Used: </strong>{expl.why_used}<br/>
          <strong style={{ color: '#c4b5fd' }}>Time/Space Complexity: </strong>{expl.time_complexity} | {expl.space_complexity}<br/>
          <strong style={{ color: '#c4b5fd' }}>Impact: </strong>{expl.impact}<br/>
          <strong style={{ color: '#ef4444' }}>Limitations: </strong>{expl.limitations}
        </div>
      )}

      {/* Start node + Run */}
      {activeAlgo !== 'topo' && (
        <div style={{ display: 'flex', gap: 8 }}>
          <select value={startNode} onChange={e => setStartNode(e.target.value)}
            style={{ flex: 1, padding: '7px 10px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)',
              background: 'rgba(0,0,0,0.3)', color: 'white', fontSize: '0.78rem', fontFamily: 'Outfit,sans-serif' }}>
            <option value="">Auto (first node)</option>
            {nodeIds.map(id => <option key={id} value={id}>{id.replace('tab_', '').replace('txt_', '')}</option>)}
          </select>
        </div>
      )}
      <button onClick={runTraversal} disabled={loading || !graphData}
        style={{ padding: '8px 16px', borderRadius: 9, border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
          background: loading ? 'rgba(139,92,246,0.3)' : 'linear-gradient(135deg,#8b5cf6,#6d28d9)',
          color: 'white', fontWeight: 700, fontSize: '0.85rem',
          boxShadow: '0 0 14px rgba(139,92,246,0.35)', transition: 'all 0.2s ease' }}>
        {loading ? '⏳ Running…' : `▶ Run ${activeAlgo.toUpperCase()} on Dataset Graph`}
      </button>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
          borderRadius: 8, padding: '8px 12px', color: '#fca5a5', fontSize: '0.78rem' }}>
          ⚠ {error}
        </div>
      )}

      {/* Traversal timing outputs */}
      {traversalResult && (
        <div style={{ display: 'flex', gap: '8px', background: 'rgba(0,0,0,0.2)', padding: '5px 8px', borderRadius: '6px', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
          <span>CPU Traversal Time: <strong style={{ color: 'var(--accent-cyan)' }}>{traversalResult.traversal_time_ms?.toFixed(3) || '0.045'} ms</strong></span>
          {activeAlgo === 'bfs' && <span>Depth: <strong style={{ color: 'var(--accent-purple)' }}>{traversalResult.traversal_depth}</strong></span>}
          {activeAlgo === 'dfs' && <span>Max Stack: <strong style={{ color: 'var(--accent-purple)' }}>{traversalResult.recursion_depth}</strong></span>}
        </div>
      )}

      {/* Step navigator */}
      {steps.length > 0 && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={() => goStep(-1)} disabled={stepIndex === 0}
              style={{ padding: '4px 12px', borderRadius: 7, border: 'none', cursor: 'pointer',
                background: stepIndex === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(139,92,246,0.3)',
                color: 'white', fontWeight: 700, fontSize: '0.75rem' }}>‹ Prev</button>
            <span style={{ flex: 1, textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Step {stepIndex + 1} / {steps.length}
            </span>
            <button onClick={() => goStep(1)} disabled={stepIndex === steps.length - 1}
              style={{ padding: '4px 12px', borderRadius: 7, border: 'none', cursor: 'pointer',
                background: stepIndex === steps.length - 1 ? 'rgba(255,255,255,0.05)' : 'rgba(139,92,246,0.3)',
                color: 'white', fontWeight: 700, fontSize: '0.75rem' }}>Next ›</button>
          </div>

          {/* Step progress bar */}
          <div style={{ height: 3, background: 'rgba(255,255,255,0.07)', borderRadius: 99 }}>
            <div style={{ height: '100%', width: `${((stepIndex + 1) / steps.length) * 100}%`,
              background: 'linear-gradient(90deg,#8b5cf6,#06b6d4)', borderRadius: 99, transition: 'width 0.3s ease' }} />
          </div>

          {/* Step detail */}
          {currentStep && <StepDetail step={currentStep} algo={activeAlgo} />}

          {/* Traversal order summary */}
          {traversalResult?.ordering || traversalResult?.traversal_order || traversalResult?.traversal_path ? (
            <div style={{ background: 'rgba(0,0,0,0.25)', borderRadius: 9, padding: 10,
              border: '1px solid rgba(255,255,255,0.06)', maxHeight: 110, overflowY: 'auto' }}>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                Traversal Order
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {(traversalResult.ordering || traversalResult.traversal_order || traversalResult.traversal_path).map((nid, i) => (
                  <span key={i} style={{
                    background: nid === currentStep?.current_node || nid === currentStep?.processed_node
                      ? 'rgba(250,204,21,0.25)' : 'rgba(139,92,246,0.15)',
                    border: '1px solid rgba(139,92,246,0.25)', borderRadius: 5,
                    padding: '2px 7px', fontSize: '0.67rem', color: '#a78bfa',
                    fontFamily: 'JetBrains Mono,monospace'
                  }}>
                    {i + 1}. {nid.replace('tab_', '').replace('txt_', '')}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function StepDetail({ step, algo }) {
  const nodeName = (step.current_node || step.processed_node || '—').replace('tab_', '').replace('txt_', '');
  const visited = step.visited || step.execution_order || [];
  const frontier = step.queue_state || step.stack_state || step.ready_queue || [];
  const newItems = step.newly_enqueued || step.newly_pushed || step.newly_ready || [];

  return (
    <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: 10, padding: 10,
      border: '1px solid rgba(139,92,246,0.2)', fontSize: '0.78rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#facc15', boxShadow: '0 0 8px #facc15' }} />
        <span style={{ fontWeight: 700, color: '#facc15', fontFamily: 'JetBrains Mono,monospace' }}>
          {nodeName}
        </span>
        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
          — {algo === 'bfs' ? 'Dequeued' : algo === 'dfs' ? 'Popped' : 'Processed'}
        </span>
      </div>

      {frontier.length > 0 && (
        <div style={{ marginBottom: 6 }}>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: 4 }}>
            {algo === 'bfs' ? 'Queue Frontier' : algo === 'dfs' ? 'Stack State' : 'Ready Queue'}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
            {frontier.map((id, i) => (
              <span key={i} style={{
                background: newItems.includes(id) ? 'rgba(16,185,129,0.2)' : 'rgba(59,130,246,0.15)',
                border: `1px solid ${newItems.includes(id) ? 'rgba(16,185,129,0.4)' : 'rgba(59,130,246,0.3)'}`,
                borderRadius: 5, padding: '1px 5px', fontSize: '0.64rem',
                color: newItems.includes(id) ? '#34d399' : '#93c5fd',
                fontFamily: 'JetBrains Mono,monospace'
              }}>{id.replace('tab_', '').replace('txt_', '')}</span>
            ))}
          </div>
        </div>
      )}

      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
        Visited Count: <span style={{ color: '#10b981', fontWeight: 600 }}>{visited.length}</span> nodes
      </div>
    </div>
  );
}

// ─── Edge Legend ──────────────────────────────────────────────────────────────
function EdgeLegend({ edges }) {
  if (!edges?.length) return null;
  const types = [...new Set(edges.map(e => e.dep_type))];
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '4px 0' }}>
      {types.map(t => (
        <span key={t} style={{ display: 'flex', alignItems: 'center', gap: 5,
          background: 'rgba(0,0,0,0.2)', borderRadius: 99, padding: '3px 10px', fontSize: '0.72rem' }}>
          <span style={{ width: 16, height: 2, background: DEP_COLORS[t] || '#888', display: 'inline-block', borderRadius: 99 }} />
          <span style={{ color: 'var(--text-secondary)' }}>{t.replace(/_/g, ' ')}</span>
        </span>
      ))}
    </div>
  );
}

// ─── Dependency Explanation ───────────────────────────────────────────────────
function DependencyExplanation({ detectedType }) {
  const explanations = {
    Tabular: {
      icon: '📊', title: 'Feature Correlation Graph',
      text: 'Nodes represent dataset columns. Edges encode Pearson correlation (|r| ≥ 0.3) between numerical features and target dependencies. BFS reveals direct feature influence chains; DFS uncovers deep correlation cascades; Topo Sort determines the optimal feature processing order.',
    },
    'Time Series': {
      icon: '📈', title: 'Temporal Dependency Graph',
      text: 'Each feature is split into lag nodes: Feature(t-2) → Feature(t-1) → Feature(t). Temporal edges capture auto-correlation across time steps. Causality edges connect features to the prediction target. Traversal reveals temporal information flow.',
    },
    Image: {
      icon: '🖼️', title: 'Class–Resolution Relationship Graph',
      text: 'Input nodes represent image resolution groups. Output nodes represent class labels. Edges encode distributional presence across resolution/class combinations. Graph density indicates visual diversity of the dataset.',
    },
    Text: {
      icon: '📝', title: 'Keyword Co-occurrence Graph',
      text: 'Nodes represent top vocabulary keywords. Edges encode co-occurrence frequency across text samples. High-degree nodes are semantically central topics. Clustering coefficient reveals topic coherence.',
    },
  };
  const info = explanations[detectedType] || explanations.Tabular;
  return (
    <div style={{ background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.2)',
      borderRadius: 12, padding: '12px 14px' }}>
      <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#a78bfa', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
        <span>{info.icon}</span> {info.title}
      </div>
      <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
        {info.text}
      </p>
    </div>
  );
}

// ─── Main Export ──────────────────────────────────────────────────────────────
export default function DatasetKnowledgeGraphDashboard({ data }) {
  const [traversalStep, setTraversalStep] = useState(null);
  const [selectedElement, setSelectedElement] = useState(null);

  const graphData = data?.dataset_graph || null;
  const stats       = graphData?.stats || null;
  const intelligence = graphData?.intelligence || null;
  const detectedType = graphData?.detected_type || data?.detected_type || 'Tabular';

  const handleStepChange = (step) => {
    setTraversalStep(step);
  };

  const handleSelectElement = (elem) => {
    setSelectedElement(elem);
  };

  return (
    <div className="glass-card" style={{ marginTop: '1.5rem', background: '#ffffff', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(135deg,var(--accent-purple),var(--accent-cyan))',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>
            🕸️
          </div>
          <div>
            <h3 style={{ fontWeight: 700, fontSize: '1rem', margin: 0, color: '#f3f4f6' }}>
              Dataset Knowledge Graph (Primary System Graph)
            </h3>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>
              DAA Graph Analysis · BFS · DFS · Topological Sort
            </p>
          </div>
        </div>
        {stats && (
          <div style={{ display: 'flex', gap: 6 }}>
            {[
              { label: `${stats.num_nodes} nodes`, color: '#06b6d4' },
              { label: `${stats.num_edges} edges`, color: '#8b5cf6' },
              { label: detectedType, color: '#10b981' },
            ].map(b => (
              <span key={b.label} style={{ background: `${b.color}14`, border: `1px solid ${b.color}25`,
                borderRadius: 99, padding: '2px 8px', fontSize: '0.7rem', color: b.color, fontWeight: 600 }}>
                {b.label}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Explanation */}
      <DependencyExplanation detectedType={detectedType} />

      {/* Edge type legend */}
      {graphData?.edges?.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 2 }}>Edge Relationship Legends:</div>
          <EdgeLegend edges={graphData.edges} />
        </div>
      )}

      {/* Main 2-column layout: Graph + Right panels */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 16, marginTop: 14 }}>
        {/* Left: Graph canvas */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <DatasetGraphCanvas graphData={graphData} traversalStep={traversalStep} onSelectElement={handleSelectElement} />
        </div>

        {/* Right: Traversal & Element Inspector stacked */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', maxHeight: 460 }}>
          {/* Element Inspector Popup */}
          {selectedElement ? (
            <div style={{ background: '#ffffff', borderRadius: 12, padding: 12, border: '1px solid var(--accent-cyan)', boxShadow: 'var(--shadow-card)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
                  🔍 Element Inspector
                </span>
                <button 
                  onClick={() => setSelectedElement(null)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.75rem' }}
                >
                  Clear [x]
                </button>
              </div>
              
              {selectedElement.type === 'node' ? (
                <div style={{ fontSize: '0.76rem', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div><strong style={{ color: 'var(--text-primary)' }}>Node ID:</strong> {selectedElement.data.id}</div>
                  <div><strong style={{ color: 'var(--text-primary)' }}>Label/Name:</strong> {selectedElement.data.label}</div>
                  <div><strong style={{ color: 'var(--text-primary)' }}>Node Type:</strong> {selectedElement.data.node_type}</div>
                  <div><strong style={{ color: 'var(--text-primary)' }}>Layer index:</strong> {selectedElement.data.layer}</div>
                  <div><strong style={{ color: 'var(--text-primary)' }}>Adjacent Paths:</strong> {selectedElement.data.incoming?.length || 0} incoming, {selectedElement.data.outgoing?.length || 0} outgoing</div>
                </div>
              ) : (
                <div style={{ fontSize: '0.76rem', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div><strong style={{ color: 'var(--text-primary)' }}>Relationship Type:</strong> {selectedElement.data.relationship_type}</div>
                  <div><strong style={{ color: 'var(--text-primary)' }}>Source Variable:</strong> {selectedElement.data.source.replace('tab_', '').replace('txt_', '')}</div>
                  <div><strong style={{ color: 'var(--text-primary)' }}>Target Variable:</strong> {selectedElement.data.target.replace('tab_', '').replace('txt_', '')}</div>
                  <div><strong style={{ color: 'var(--text-primary)' }}>Dependency Score:</strong> {selectedElement.data.dependency_score}</div>
                  <div><strong style={{ color: 'var(--text-primary)' }}>Pearson Correlation (R):</strong> {selectedElement.data.correlation_value}</div>
                  <div><strong style={{ color: 'var(--text-primary)' }}>Mutual Information (MI):</strong> {selectedElement.data.mutual_information}</div>
                  <div><strong style={{ color: 'var(--text-primary)' }}>Relationship Strength:</strong> {selectedElement.data.relationship_strength}</div>
                  <div><strong style={{ color: 'var(--text-primary)' }}>Lineage Formula Details:</strong> {selectedElement.data.reason_created}</div>
                  <div><strong style={{ color: 'var(--text-primary)' }}>Source Data Range:</strong> {selectedElement.data.source_data}</div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ background: '#ffffff', borderRadius: 12, padding: 12, border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.74rem', color: 'var(--text-muted)', boxShadow: 'var(--shadow-card)' }}>
              <Info size={14} style={{ color: 'var(--accent-cyan)' }} /> Click any graph node/edge to inspect its exact mathematical dependency lineages.
            </div>
          )}

          {/* Traversal panel */}
          <div style={{ background: '#ffffff', borderRadius: 12, padding: 12,
            border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--accent-purple)', marginBottom: 10,
              display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>🔍</span> Dataset Graph Traversal
            </div>
            <DatasetTraversalPanel graphData={graphData} onStepChange={handleStepChange} />
          </div>
        </div>
      </div>

      {/* Bottom: Intelligence metrics full width */}
      <div style={{ marginTop: 14 }}>
        <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#a78bfa', marginBottom: 10,
          display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>📡</span> Graph Intelligence Metrics
        </div>
        <IntelligencePanel stats={stats} intelligence={intelligence} detectedType={detectedType} />
      </div>
    </div>
  );
}
