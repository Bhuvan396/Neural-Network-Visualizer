import React, { useState } from 'react';
import { ShieldCheck, Search, FileText, Cpu, Clock, HelpCircle } from 'lucide-react';

export default function MetricAuditPanel({ metricAudit, datasetName = "custom" }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedKey, setSelectedKey] = useState(null);

  // Default metric templates for display before dynamic data is loaded
  // Computation times marked as "Estimated" — real values come from backend metric_audit
  const defaultRegistry = {
    dataset_rows: { name: "Dataset Row Count", source_module: "app/dataset_loader/loader.py", source_dataset: datasetName, computation_formula: "len(df) - count of loaded CSV records", computation_time: "Estimated", traceability_path: "loader.load_csv_dataset", confidence_level: "High" },
    dataset_cols: { name: "Dataset Column Count", source_module: "app/dataset_loader/loader.py", source_dataset: datasetName, computation_formula: "len(df.columns) - count of columns", computation_time: "Estimated", traceability_path: "loader.load_csv_dataset", confidence_level: "High" },
    graph_node_count: { name: "Node Count (|V|)", source_module: "app/dataset_knowledge_graph/engine.py", source_dataset: datasetName, computation_formula: "|V| = count of unique feature/label nodes in knowledge representation", computation_time: "Estimated", traceability_path: "engine.build_dataset_knowledge_graph", confidence_level: "High" },
    graph_edge_count: { name: "Edge Count (|E|)", source_module: "app/dataset_knowledge_graph/engine.py", source_dataset: datasetName, computation_formula: "|E| = count of feature dependency links matching threshold criteria", computation_time: "Estimated", traceability_path: "engine.build_dataset_knowledge_graph", confidence_level: "High" },
    graph_density: { name: "Graph Density", source_module: "app/dataset_knowledge_graph/engine.py", source_dataset: datasetName, computation_formula: "D = |E| / (|V| * (|V| - 1)) - graph density", computation_time: "Estimated", traceability_path: "engine.build_dataset_knowledge_graph", confidence_level: "High" },
    graph_diameter: { name: "Graph Diameter", source_module: "app/dataset_knowledge_graph/engine.py", source_dataset: datasetName, computation_formula: "max(shortest_path(u, v)) - longest shortest path distance", computation_time: "Estimated", traceability_path: "engine._compute_diameter", confidence_level: "High" },
    graph_connected_components: { name: "Connected Components Count", source_module: "app/dataset_knowledge_graph/engine.py", source_dataset: datasetName, computation_formula: "BFS components search components partitioning count", computation_time: "Estimated", traceability_path: "engine._count_connected_components", confidence_level: "High" },
    compatibility_score: { name: "Model Suitability Match Score", source_module: "app/ranking_engine/ranking.py", source_dataset: datasetName, computation_formula: "sum(weight_f * score_f) - weighted average of suitability metrics", computation_time: "Estimated", traceability_path: "ranking.rank_architectures", confidence_level: "Medium" },
    cache_hit_rate: { name: "DP Gradient Cache Hit Rate", source_module: "app/dp_cache/cache.py", source_dataset: datasetName, computation_formula: "hits / (hits + misses) - memoized subcomputations ratio", computation_time: "Estimated", traceability_path: "cache.stats", confidence_level: "High" },
    training_loss: { name: "Epoch Loss", source_module: "app/learning_simulator/simulator.py", source_dataset: datasetName, computation_formula: "BCE or Cross-Entropy loss average over dataset indices", computation_time: "Not yet measured", traceability_path: "simulator.train_perceptron / train_mlp", confidence_level: "High" },
    training_accuracy: { name: "Epoch Accuracy", source_module: "app/learning_simulator/simulator.py", source_dataset: datasetName, computation_formula: "correct_predictions / total_records", computation_time: "Not yet measured", traceability_path: "simulator.train_perceptron / train_mlp", confidence_level: "High" },
    feature_importance: { name: "Feature Importance Ratio", source_module: "app/learning_simulator/simulator.py", source_dataset: datasetName, computation_formula: "Normalized L1 sum of first layer weights W1[j][i]", computation_time: "Not yet measured", traceability_path: "simulator.train_perceptron / train_mlp", confidence_level: "Medium" }
  };

  const activeAudit = { ...defaultRegistry, ...(metricAudit || {}) };
  const keys = Object.keys(activeAudit);
  const filteredKeys = keys.filter(k => 
    activeAudit[k].name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    activeAudit[k].source_module.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getConfidenceColor = (lvl) => {
    if (lvl === 'High') return 'var(--success)';
    if (lvl === 'Medium') return 'var(--warning)';
    return 'var(--danger)';
  };

  const selectedAudit = selectedKey ? activeAudit[selectedKey] : activeAudit[keys[0]];

  return (
    <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', border: '1px solid rgba(6, 182, 212, 0.25)', height: '100%', margin: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ShieldCheck size={20} style={{ color: 'var(--accent-cyan)' }} />
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Metric Audit Layer Log</h3>
        </div>
        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Section 9 Compliance</span>
      </div>

      <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
        Audit lineages, exact mathematical formulas, CPU computation times, and confidence ratings for all displayed metrics:
      </p>

      {/* Two column layout: List of metrics + Detail panel */}
      <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: '1rem', minHeight: '260px' }}>
        {/* Left List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', borderRight: '1px solid var(--border-color)', paddingRight: '0.6rem', maxHeight: '280px', overflowY: 'auto' }}>
          <div style={{ position: 'relative', marginBottom: '0.25rem' }}>
            <Search size={12} style={{ position: 'absolute', left: '8px', top: '9px', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '4px 6px 4px 22px',
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                fontSize: '0.7rem',
                color: 'white',
                outline: 'none'
              }}
            />
          </div>
          
          {filteredKeys.map(k => (
            <button
              key={k}
              onClick={() => setSelectedKey(k)}
              style={{
                textAlign: 'left',
                width: '100%',
                background: (selectedKey === k || (!selectedKey && keys[0] === k)) ? 'rgba(6, 182, 212, 0.08)' : 'transparent',
                color: (selectedKey === k || (!selectedKey && keys[0] === k)) ? '#22d3ee' : 'var(--text-secondary)',
                border: 'none',
                padding: '6px 8px',
                borderRadius: '6px',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                transition: 'all 0.2s ease'
              }}
            >
              {activeAudit[k].name}
            </button>
          ))}
        </div>

        {/* Right Detail Card */}
        {selectedAudit ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', background: 'rgba(0,0,0,0.2)', padding: '12px 14px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.03)' }}>
            <div>
              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Metric Name</span>
              <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#fff' }}>{selectedAudit.name}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
              <div>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', display: 'block' }}>Source Module</span>
                <span style={{ fontSize: '0.72rem', color: '#e2e8f0', fontFamily: 'JetBrains Mono,monospace', wordBreak: 'break-all' }}>{selectedAudit.source_module}</span>
              </div>
              <div>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', display: 'block' }}>Source Dataset</span>
                <span style={{ fontSize: '0.72rem', color: '#e2e8f0', fontFamily: 'JetBrains Mono,monospace' }}>{selectedAudit.source_dataset || datasetName}</span>
              </div>
            </div>

            <div>
              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', display: 'block' }}>Traceability Path</span>
              <span style={{ fontSize: '0.72rem', color: 'var(--accent-cyan)', fontFamily: 'JetBrains Mono,monospace' }}>{selectedAudit.traceability_path}</span>
            </div>

            <div>
              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>Computation Formula</span>
              <div style={{ fontSize: '0.72rem', color: '#a78bfa', background: 'rgba(0,0,0,0.3)', padding: '6px 8px', borderRadius: '6px', fontFamily: 'JetBrains Mono,monospace', border: '1px solid rgba(255,255,255,0.05)', lineHeight: 1.4 }}>
                {selectedAudit.computation_formula}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.6rem', marginTop: '0.2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Clock size={14} style={{ color: 'var(--text-muted)' }} />
                <div>
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block' }}>CPU Computation Time</span>
                  <span style={{ 
                    fontSize: '0.74rem', 
                    fontWeight: 700, 
                    fontFamily: 'JetBrains Mono,monospace',
                    color: (!selectedAudit.computation_time ||
                            selectedAudit.computation_time === 'Estimated' || 
                            selectedAudit.computation_time.startsWith('Not yet'))
                      ? '#fbbf24' : '#fff'
                  }}>
                    {selectedAudit.computation_time || 'Not yet measured'}
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: getConfidenceColor(selectedAudit.confidence_level),
                  boxShadow: `0 0 6px ${getConfidenceColor(selectedAudit.confidence_level)}`
                }} />
                <div>
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block' }}>Confidence Rating</span>
                  <span style={{ fontSize: '0.74rem', color: getConfidenceColor(selectedAudit.confidence_level), fontWeight: 700 }}>{selectedAudit.confidence_level}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexGrow: 1, color: 'var(--text-muted)', fontSize: '0.8rem' }}>
            Select a metric to view trace details
          </div>
        )}
      </div>
    </div>
  );
}
