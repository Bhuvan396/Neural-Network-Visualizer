import React, { useState, useEffect } from 'react';
import { Play, ArrowLeft, ArrowRight, Activity, GitFork, Info, HelpCircle } from 'lucide-react';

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

export default function AlgorithmPanel({ architecture, graphData, graphType = "architecture", onStepChange = () => {} }) {
  const [activeAlgo, setActiveAlgo] = useState('bfs');
  const [startNode, setStartNode] = useState('');
  const [traversalResult, setTraversalResult] = useState(null);
  const [currentStepIdx, setCurrentStepIdx] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showExplanation, setShowExplanation] = useState(true);

  // Set default start node when graphData updates
  useEffect(() => {
    if (graphData && graphData.nodes && graphData.nodes.length > 0) {
      setStartNode(graphData.nodes[0].id);
    } else {
      setStartNode('');
    }
    setTraversalResult(null);
    setCurrentStepIdx(-1);
    onStepChange({ nodes: [], edges: [] });
  }, [graphData]);

  // Update starting node selection when active tab changes
  useEffect(() => {
    setTraversalResult(null);
    setCurrentStepIdx(-1);
    onStepChange({ nodes: [], edges: [] });
  }, [activeAlgo]);

  const runAlgorithm = async () => {
    if (!graphData) return;
    setLoading(true);
    setError(null);
    try {
      const body = {
        architecture,
        algorithm: activeAlgo,
        graph_type: graphType || 'architecture'
      };
      if (activeAlgo !== 'topo') {
        body.start_node = startNode;
      }

      const res = await fetch('http://localhost:8000/api/graph/traverse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();
      if (data.success && data.result) {
        setTraversalResult(data.result);
        setCurrentStepIdx(0);
        triggerHighlight(data.result, 0);
      } else {
        setError(data.detail || 'Traversal failed');
      }
    } catch (err) {
      setError('Connection to backend failed');
    } finally {
      setLoading(false);
    }
  };

  const triggerHighlight = (result, stepIndex) => {
    if (!result || !result.steps || stepIndex < 0 || stepIndex >= result.steps.length) {
      onStepChange({ nodes: [], edges: [] });
      return;
    }

    const step = result.steps[stepIndex];
    let visitedNodes = [];
    let visitedEdges = [];

    const visitedHist = result.traversal_order || result.traversal_path || result.ordering || [];
    visitedNodes = visitedHist.slice(0, stepIndex + 1);

    // Collect matching traversed edges
    for (let i = 0; i < visitedNodes.length; i++) {
      const u = visitedNodes[i];
      for (let j = 0; j < visitedNodes.length; j++) {
        const v = visitedNodes[j];
        const edge = graphData.edges.find(e => e.source === u && e.target === v);
        if (edge) {
          visitedEdges.push(edge.id);
        }
      }
    }

    onStepChange({ nodes: visitedNodes, edges: visitedEdges });
  };

  const handleNext = () => {
    if (traversalResult && currentStepIdx < traversalResult.steps.length - 1) {
      const nextIdx = currentStepIdx + 1;
      setCurrentStepIdx(nextIdx);
      triggerHighlight(traversalResult, nextIdx);
    }
  };

  const handlePrev = () => {
    if (traversalResult && currentStepIdx > 0) {
      const prevIdx = currentStepIdx - 1;
      setCurrentStepIdx(prevIdx);
      triggerHighlight(traversalResult, prevIdx);
    }
  };

  const currentStep = traversalResult?.steps[currentStepIdx] || null;
  const expl = DAA_EXPLANATIONS[activeAlgo];

  return (
    <div className="glass-card algorithm-panel" style={{ height: '100%', minHeight: '520px', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="card-title" style={{ margin: 0 }}>
          <GitFork size={20} />
          <span>DAA Graph Traversals</span>
        </div>
        <button 
          onClick={() => setShowExplanation(!showExplanation)}
          style={{ background: 'transparent', border: 'none', color: '#a78bfa', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px', fontSize: '0.72rem', fontWeight: 600 }}
        >
          <Info size={14} />
          {showExplanation ? 'Hide Info' : 'Show Info'}
        </button>
      </div>

      {/* Global DAA Explanation Card (Section 2) */}
      {showExplanation && expl && (
        <div style={{ background: 'rgba(139, 92, 246, 0.05)', border: '1px solid rgba(139, 92, 246, 0.2)', padding: '10px 12px', borderRadius: '8px', fontSize: '0.74rem', lineHeight: '1.4', color: 'var(--text-secondary)' }}>
          <strong style={{ color: '#c4b5fd' }}>Algorithm: </strong>{expl.name}<br/>
          <strong style={{ color: '#c4b5fd' }}>Purpose: </strong>{expl.purpose}<br/>
          <strong style={{ color: '#c4b5fd' }}>Why Used: </strong>{expl.why_used}<br/>
          <strong style={{ color: '#c4b5fd' }}>Input/Output: </strong>{expl.input} &rarr; {expl.output}<br/>
          <strong style={{ color: '#c4b5fd' }}>Complexity: </strong>T: {expl.time_complexity} | S: {expl.space_complexity}<br/>
          <strong style={{ color: '#c4b5fd' }}>Impact: </strong>{expl.impact}<br/>
          <strong style={{ color: '#ef4444' }}>Limitations: </strong>{expl.limitations}
        </div>
      )}

      {/* Algo Tabs */}
      <div className="algo-tabs" style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.4rem' }}>
        {['bfs', 'dfs', 'topo'].map((algo) => (
          <button
            key={algo}
            onClick={() => setActiveAlgo(algo)}
            className={`tab-button ${activeAlgo === algo ? 'active' : ''}`}
            style={{
              padding: '0.4rem 0.8rem',
              borderRadius: '6px',
              border: 'none',
              background: activeAlgo === algo ? 'var(--accent-purple)' : 'transparent',
              color: 'white',
              cursor: 'pointer',
              textTransform: 'uppercase',
              fontSize: '0.75rem',
              fontWeight: 600
            }}
          >
            {algo === 'topo' ? 'Topological Sort' : algo}
          </button>
        ))}
      </div>

      {/* Inputs Section */}
      <div className="algo-controls" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {activeAlgo !== 'topo' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Start Node:</label>
            <select
              value={startNode}
              onChange={(e) => setStartNode(e.target.value)}
              className="feature-dropdown"
              style={{ width: '100%', minWidth: 'unset', padding: '4px 6px', fontSize: '0.75rem' }}
            >
              {graphData?.nodes?.map(node => (
                <option key={node.id} value={node.id}>
                  {node.id} ({node.label.replace('\n', ' ')})
                </option>
              ))}
            </select>
          </div>
        )}

        <button
          onClick={runAlgorithm}
          disabled={loading || !graphData}
          className="upload-button"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', width: '100%', padding: '6px 12px', fontSize: '0.8rem' }}
        >
          <Play size={12} />
          {loading ? 'Running...' : `Run ${activeAlgo.toUpperCase()} (${graphType.toUpperCase()})`}
        </button>
      </div>

      {error && <div className="error-message" style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{error}</div>}

      {/* Step Viewer Section */}
      {traversalResult && currentStep && (
        <div className="step-viewer-container" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', flexGrow: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '0.6rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Step {currentStepIdx + 1} of {traversalResult.steps.length}</span>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <button
                onClick={handlePrev}
                disabled={currentStepIdx <= 0}
                style={{ padding: '0.25rem 0.5rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'transparent', color: 'white', cursor: 'pointer' }}
              >
                <ArrowLeft size={12} />
              </button>
              <button
                onClick={handleNext}
                disabled={currentStepIdx >= traversalResult.steps.length - 1}
                style={{ padding: '0.25rem 0.5rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'transparent', color: 'white', cursor: 'pointer' }}
              >
                <ArrowRight size={12} />
              </button>
            </div>
          </div>

          {/* DAA Stats Badge */}
          <div style={{ display: 'flex', gap: '10px', background: 'rgba(255,255,255,0.02)', padding: '6px 10px', borderRadius: '6px', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
            <span>Time: <strong style={{ color: 'var(--accent-cyan)' }}>{traversalResult.traversal_time_ms?.toFixed(3) || '0.05'} ms</strong></span>
            {activeAlgo === 'bfs' && <span>Max Depth: <strong style={{ color: 'var(--accent-purple)' }}>{traversalResult.traversal_depth || '0'}</strong></span>}
            {activeAlgo === 'dfs' && <span>Max Stack Depth: <strong style={{ color: 'var(--accent-purple)' }}>{traversalResult.recursion_depth || '0'}</strong></span>}
          </div>

          {/* Dynamic state logs */}
          <div className="step-state-details" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '0.6rem', background: 'rgba(255, 255, 255, 0.01)', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            
            {/* Active Node */}
            <div>
              <span style={{ fontSize: '0.67rem', color: 'var(--text-secondary)', display: 'block', textTransform: 'uppercase' }}>
                {activeAlgo === 'topo' ? 'Processed Node' : 'Current Visited Node'}
              </span>
              <strong style={{ fontSize: '1.05rem', color: 'var(--accent-purple)', fontFamily: 'JetBrains Mono,monospace' }}>
                {activeAlgo === 'topo' ? currentStep.processed_node : currentStep.current_node}
              </strong>
            </div>

            {/* Queue / Stack / Ready States */}
            {activeAlgo === 'bfs' && (
              <div>
                <span style={{ fontSize: '0.67rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>BFS Queue Evolution</span>
                <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                  {currentStep.queue_state.length === 0 ? (
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Queue Empty</span>
                  ) : (
                    currentStep.queue_state.map((nodeId, idx) => (
                      <span key={idx} style={{ padding: '0.15rem 0.4rem', background: 'rgba(6, 182, 212, 0.12)', border: '1px solid rgba(6, 182, 212, 0.25)', color: 'var(--accent-cyan)', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600, fontFamily: 'JetBrains Mono,monospace' }}>
                        {nodeId}
                      </span>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeAlgo === 'dfs' && (
              <div>
                <span style={{ fontSize: '0.67rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>DFS Exploration Stack</span>
                <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                  {currentStep.stack_state.length === 0 ? (
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Stack Empty</span>
                  ) : (
                    currentStep.stack_state.map((nodeId, idx) => (
                      <span key={idx} style={{ padding: '0.15rem 0.4rem', background: 'rgba(139, 92, 246, 0.12)', border: '1px solid rgba(139, 92, 246, 0.25)', color: '#c4b5fd', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600, fontFamily: 'JetBrains Mono,monospace' }}>
                        {nodeId}
                      </span>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeAlgo === 'topo' && (
              <div>
                <span style={{ fontSize: '0.67rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Ready Queue (In-degree = 0)</span>
                <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                  {currentStep.ready_queue.length === 0 ? (
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>None Ready</span>
                  ) : (
                    currentStep.ready_queue.map((nodeId, idx) => (
                      <span key={idx} style={{ padding: '0.15rem 0.4rem', background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.25)', color: '#fbbf24', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600, fontFamily: 'JetBrains Mono,monospace' }}>
                        {nodeId}
                      </span>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Discovery order logs */}
            {activeAlgo === 'bfs' && (
              <div>
                <span style={{ fontSize: '0.67rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Node Discovery Order</span>
                <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                  {traversalResult.node_discovery_order?.slice(0, currentStepIdx + 1).map((nodeId, idx) => (
                    <span key={idx} style={{ padding: '0.15rem 0.4rem', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.25)', color: 'var(--success)', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600, fontFamily: 'JetBrains Mono,monospace' }}>
                      {nodeId}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Path / Ordered output sequence */}
            {/* Path / Ordered output sequence */}
            <div style={{ marginTop: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.4rem' }}>
              <span style={{ fontSize: '0.67rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>
                {activeAlgo === 'topo' ? 'Execution Sequence' : 'Visited Path Sequence'}
              </span>
              <p style={{ wordBreak: 'break-all', fontSize: '0.74rem', color: 'white', fontFamily: 'var(--font-mono)', margin: 0, lineHeight: 1.4 }}>
                {(activeAlgo === 'topo' ? traversalResult.ordering : (traversalResult.traversal_order || traversalResult.traversal_path)).slice(0, currentStepIdx + 1).join(' → ')}
              </p>
            </div>
          </div>

          {/* Post-Traversal DAG Analytics Summary */}
          {(() => {
            const dagStats = computeDAGAnalytics(graphData);
            const cost = (currentStepIdx + 1) + Math.max(0, currentStepIdx);
            
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', background: 'rgba(255, 255, 255, 0.01)', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color)', marginTop: '0.25rem' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 600, display: 'block' }}>
                  Traversal Analytics & Complexity Summary
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.68rem' }}>
                  <div style={{ background: 'rgba(0,0,0,0.1)', padding: '4px 6px', borderRadius: '4px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Traversal Cost: </span>
                    <strong style={{ color: 'var(--accent-cyan)' }}>{cost} operations</strong>
                  </div>
                  <div style={{ background: 'rgba(0,0,0,0.1)', padding: '4px 6px', borderRadius: '4px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Complexity Class: </span>
                    <strong style={{ color: 'var(--accent-purple)' }}>O(|V| + |E|)</strong>
                  </div>
                </div>

                {activeAlgo === 'topo' && dagStats && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.7rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '0.4rem' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Longest Dependency Path ({dagStats.dependency_depth} levels): </span>
                      <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)', marginTop: '0.15rem' }}>
                        {dagStats.longest_path.join(' → ')}
                      </div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Critical Influence Path: </span>
                      <div style={{ fontFamily: 'var(--font-mono)', color: '#fb923c', marginTop: '0.15rem' }}>
                        {dagStats.critical_path.join(' → ')}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* Empty State placeholder */}
      {!traversalResult && (
        <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', opacity: 0.5, minHeight: '140px' }}>
          <Activity size={32} />
          <span style={{ fontSize: '0.85rem' }}>Run traversal to visualize search logs</span>
        </div>
      )}
    </div>
  );
}

// DAG analytics calculation helper (pure DAA math on adjacency structures)
function computeDAGAnalytics(graphData) {
  if (!graphData || !graphData.nodes || !graphData.edges) return null;
  
  const nodes = graphData.nodes.map(n => n.id);
  const adj = {};
  const inDegree = {};
  nodes.forEach(id => {
    adj[id] = [];
    inDegree[id] = 0;
  });
  
  graphData.edges.forEach(e => {
    if (adj[e.source]) {
      adj[e.source].push({ target: e.target, weight: Math.abs(e.dependency_score || e.weight || 0.1) });
    }
    if (inDegree[e.target] !== undefined) {
      inDegree[e.target]++;
    }
  });
  
  // Find longest path and depth using dynamic programming on DAG
  const dist = {};
  const parent = {};
  nodes.forEach(id => {
    dist[id] = 0;
    parent[id] = null;
  });
  
  // Process in topological order
  const queue = nodes.filter(id => inDegree[id] === 0);
  const topoOrder = [];
  const localInDegree = { ...inDegree };
  
  while (queue.length > 0) {
    const u = queue.shift();
    topoOrder.push(u);
    if (adj[u]) {
      adj[u].forEach(edge => {
        localInDegree[edge.target]--;
        if (localInDegree[edge.target] === 0) {
          queue.push(edge.target);
        }
      });
    }
  }
  
  // Find longest paths (critical path using weights)
  let maxDist = 0;
  let endNode = null;
  
  topoOrder.forEach(u => {
    if (adj[u]) {
      adj[u].forEach(edge => {
        const v = edge.target;
        const w = edge.weight;
        if (dist[u] + w > dist[v]) {
          dist[v] = dist[u] + w;
          parent[v] = u;
        }
        if (dist[v] > maxDist) {
          maxDist = dist[v];
          endNode = v;
        }
      });
    }
  });
  
  const path = [];
  let curr = endNode;
  while (curr !== null && curr !== undefined) {
    path.unshift(curr);
    curr = parent[curr];
  }
  
  // Reconstruct longest length path (depth)
  const lenDist = {};
  const lenParent = {};
  nodes.forEach(id => {
    lenDist[id] = 0;
    lenParent[id] = null;
  });
  
  let maxLen = 0;
  let endLenNode = null;
  
  topoOrder.forEach(u => {
    if (adj[u]) {
      adj[u].forEach(edge => {
        const v = edge.target;
        if (lenDist[u] + 1 > lenDist[v]) {
          lenDist[v] = lenDist[u] + 1;
          lenParent[v] = u;
        }
        if (lenDist[v] > maxLen) {
          maxLen = lenDist[v];
          endLenNode = v;
        }
      });
    }
  });
  
  const lenPath = [];
  let currLen = endLenNode;
  while (currLen !== null && currLen !== undefined) {
    lenPath.unshift(currLen);
    currLen = lenParent[currLen];
  }
  
  return {
    dependency_depth: maxLen + 1,
    longest_path: lenPath.map(id => id.replace('tab_', '').replace('txt_', '')),
    critical_path: path.map(id => id.replace('tab_', '').replace('txt_', '')),
    critical_weight: maxDist
  };
}
