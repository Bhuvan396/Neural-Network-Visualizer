import React from 'react';
import { Presentation, ShieldCheck, Database, Award, Info, GitBranch } from 'lucide-react';

export default function ProjectDefenseCenter() {
  const daaConcepts = [
    {
      concept: "Breadth First Search (BFS)",
      purpose: "Layer-wise graph traversal",
      complexity: "O(V + E) Time | O(V) Space",
      why_used: "Determine shortest path correlations and nearest-neighbor features step-by-step.",
      impact: "Locates direct feature dependencies next to the target prediction node."
    },
    {
      concept: "Depth First Search (DFS)",
      purpose: "Deep pathway exploration",
      complexity: "O(V + E) Time | O(V) Space",
      why_used: "Discover recursive correlation chains and vertical cascading dependencies.",
      impact: "Identifies multi-hop correlation pipelines where features propagate influence transitively."
    },
    {
      concept: "Topological Sort (Kahn's)",
      purpose: "Directed Acyclic Sequencing",
      complexity: "O(V + E) Time | O(V) Space",
      why_used: "Order layer-wise activation sequences based on topological dependencies.",
      impact: "Guarantees a clean forward feed sequence, flagging cyclic feedback warnings."
    },
    {
      concept: "Priority Queue / Max-Heap",
      purpose: "Greedy priority ranking",
      complexity: "O(N log N) Heap Sort",
      why_used: "Aggregates suitability scores and extracts the maximum candidate matching score.",
      impact: "Enforces deterministic, non-random rankings for architecture recommendations."
    },
    {
      concept: "Dynamic Programming (DP)",
      purpose: "Subproblem memoization",
      complexity: "O(1) lookup | O(S) Space",
      why_used: "Store backward propagation derivatives by sample ID within the training epoch.",
      impact: "Avoids recalculating gradients for identical samples, lowering computational runtime."
    },
    {
      concept: "Divide and Conquer",
      purpose: "Mini-batch splitting",
      complexity: "O(N) partition | O(B) Space",
      why_used: "Divides training corpus into batches, aggregates gradient steps, and updates weights.",
      impact: "Stabilizes gradient update curves and optimizes vectorization cache hits."
    },
    {
      concept: "Decision Tree Traversal",
      purpose: "Rule modification filter",
      complexity: "O(H) traversal",
      why_used: "Traverses tree nodes to adjust baseline suitability scores dynamically.",
      impact: "Applies qualitative structural constraints (e.g., Rejecting CNN for non-image data)."
    },
    {
      concept: "Graph Theory Centrality",
      purpose: "Vertex centrality analysis",
      complexity: "O(V * (V+E)) Closeness",
      why_used: "Calculates closeness centrality scores to rank critical nodes.",
      impact: "Isolates feature nodes with the strongest overall correlation connectivity."
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1rem' }}>
      
      <div className="section-header">
        <Presentation size={22} style={{ color: 'var(--accent-purple)' }} />
        <h2>Project Defense Center</h2>
      </div>

      <div style={{ 
        padding: '0.85rem 1rem', 
        background: 'rgba(37, 99, 235, 0.03)', 
        border: '1px solid rgba(37, 99, 235, 0.1)', 
        borderRadius: '10px', 
        fontSize: '0.82rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        color: 'var(--text-secondary)'
      }}>
        <Info size={16} style={{ color: 'var(--accent-purple)', flexShrink: 0 }} />
        <span>
          Use this panel during presentations to explain how DAA concepts and algorithms govern the recommendation, learning, and diagnostics pipelines.
        </span>
      </div>

      {/* System Architecture Flow */}
      <div className="glass-card" style={{ background: '#ffffff' }}>
        <h3 className="card-title">
          <Database size={18} />
          End-to-End System Workflow & Data Flow
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'center', padding: '1.5rem 0', fontWeight: '600', fontSize: '0.82rem' }}>
          <span style={{ padding: '8px 12px', background: 'rgba(0,0,0,0.03)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>Dataset Upload (.csv, .zip, .txt)</span>
          <span style={{ color: 'var(--accent-purple)' }}>→</span>
          <span style={{ padding: '8px 12px', background: 'rgba(0,0,0,0.03)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>Statistical Profiling & Covariance</span>
          <span style={{ color: 'var(--accent-purple)' }}>→</span>
          <span style={{ padding: '8px 12px', background: 'rgba(0,0,0,0.03)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>Knowledge Graph G(V,E) Construction</span>
          <span style={{ color: 'var(--accent-purple)' }}>→</span>
          <span style={{ padding: '8px 12px', background: 'rgba(0,0,0,0.03)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>DAA Graph Traversal (BFS/DFS/Kahn's)</span>
          <span style={{ color: 'var(--accent-purple)' }}>→</span>
          <span style={{ padding: '8px 12px', background: 'rgba(0,0,0,0.03)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>Decision Tree & Max-Heap Sorting</span>
          <span style={{ color: 'var(--accent-purple)' }}>→</span>
          <span style={{ padding: '8px 12px', background: 'rgba(0,0,0,0.03)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>Real Training Simulator & Telemetry</span>
          <span style={{ color: 'var(--accent-purple)' }}>→</span>
          <span style={{ padding: '8px 12px', background: 'rgba(37,99,235,0.08)', color: 'var(--accent-purple)', borderRadius: '8px', border: '1px solid var(--accent-purple)' }}>Downloadable Diagnostics Report</span>
        </div>
      </div>

      {/* DAA Summary Panel */}
      <div className="glass-card" style={{ background: '#ffffff' }}>
        <h3 className="card-title">
          <GitBranch size={18} />
          DAA Algorithm Summary Panel
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem', marginTop: '1rem' }}>
          {daaConcepts.map((item) => (
            <div key={item.concept} style={{ border: '1px solid var(--border-color)', borderRadius: '12px', padding: '14px', background: 'rgba(0,0,0,0.005)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <strong style={{ fontSize: '0.9rem', color: 'var(--accent-purple)' }}>{item.concept}</strong>
                <span style={{ fontSize: '0.72rem', background: 'rgba(0,0,0,0.03)', padding: '2px 6px', borderRadius: '4px', fontFamily: 'var(--font-mono)' }}>
                  {item.complexity}
                </span>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div><strong>Purpose:</strong> {item.purpose}</div>
                <div><strong>Why Chosen:</strong> {item.why_used}</div>
                <div style={{ borderTop: '1px dashed var(--border-color)', paddingTop: '4px', marginTop: '4px', color: 'var(--text-primary)' }}>
                  <strong>System Impact:</strong> {item.impact}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Presentation Checkpoints */}
      <div className="glass-card" style={{ background: '#ffffff' }}>
        <h3 className="card-title">
          <Award size={18} style={{ color: 'var(--success)' }} />
          Core Implementation Strengths for Presentation
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span style={{ color: 'var(--success)', fontWeight: 'bold' }}>✓</span>
            <span><strong>No Mocking:</strong> All computed parameters are fully dataset-driven using matrix math.</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span style={{ color: 'var(--success)', fontWeight: 'bold' }}>✓</span>
            <span><strong>Dynamic Graphing:</strong> Vertices and adjacency layouts automatically reconstruct to fit any tabular, text, or image metadata upload.</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span style={{ color: 'var(--success)', fontWeight: 'bold' }}>✓</span>
            <span><strong>Explainable Logic:</strong> Every recommendation score is traced back to a specific decision path rule.</span>
          </div>
        </div>
      </div>

    </div>
  );
}
