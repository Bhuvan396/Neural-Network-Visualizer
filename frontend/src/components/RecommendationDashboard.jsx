import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Award, CheckCircle, AlertOctagon, HelpCircle, BarChart3, AlertTriangle, XCircle, Download } from 'lucide-react';

const API_BASE = 'http://localhost:8000';

export default function RecommendationDashboard({ data }) {
  const { recommendations } = data;
  if (!recommendations) return null;

  const { top_recommendation, rankings, explanations, applied_rules } = recommendations;
  const [selectedBreakdownTab, setSelectedBreakdownTab] = useState(top_recommendation);

  const getRankBadgeStyle = (rank) => {
    switch (rank) {
      case 1:
        return {
          background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(59, 130, 246, 0.2))',
          borderColor: 'rgba(139, 92, 246, 0.5)',
          color: '#c4b5fd',
          boxShadow: 'var(--shadow-glow-purple)'
        };
      case 2:
        return {
          background: 'rgba(59, 130, 246, 0.1)',
          borderColor: 'rgba(59, 130, 246, 0.3)',
          color: '#93c5fd'
        };
      case 3:
        return {
          background: 'rgba(6, 182, 212, 0.1)',
          borderColor: 'rgba(6, 182, 212, 0.3)',
          color: '#67e8f9'
        };
      default:
        return {
          background: 'rgba(255, 255, 255, 0.02)',
          borderColor: 'rgba(255, 255, 255, 0.05)',
          color: 'var(--text-secondary)'
        };
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return '#34d399'; // Green
    if (score >= 50) return '#fbbf24'; // Yellow
    return '#f87171'; // Red
  };

  const selectedArchData = rankings.find(r => r.architecture === selectedBreakdownTab);
  const factorLabels = {
    type_compat: 'Dataset Type Match',
    size_compat: 'Data Volume Match',
    dim_compat: 'Features Dim Match',
    seq_compat: 'Sequence Context Match',
    spatial_compat: 'Spatial Grid Match',
    class_compat: 'Class Boundaries Match',
    complexity_compat: 'Complexity Match',
    quality_compat: 'Quality & Integrity Match'
  };

  const chartData = selectedArchData 
    ? Object.keys(selectedArchData.breakdown).map(key => ({
        factor: factorLabels[key] || key,
        score: selectedArchData.breakdown[key]
      }))
    : [];

  const handleDownloadReport = () => {
    window.open(`${API_BASE}/api/report/dataset-intelligence`, '_blank');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1rem' }}>
      
      <div className="section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Award size={22} />
          <h2>Architecture Recommendation Dashboard</h2>
        </div>
        <button 
          onClick={handleDownloadReport}
          className="upload-button"
          style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '0.8rem' }}
        >
          <Download size={14} />
          Download Intelligence Report
        </button>
      </div>

      <div className="dashboard-grid-top">
        {/* Section 1: Rankings Table */}
        <div className="glass-card">
          <h3 className="card-title">
            <Award size={18} />
            Architecture Suitability Rankings (Heap Sorted)
          </h3>
          
          <div className="table-wrapper" style={{ maxHeight: 'none' }}>
            <table>
              <thead>
                <tr>
                  <th style={{ width: '80px' }}>Rank</th>
                  <th>Candidate Architecture</th>
                  <th>Suitability Score</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rankings.map((item) => (
                  <tr 
                    key={item.architecture} 
                    style={{ 
                      background: item.rank === 1 ? 'rgba(139, 92, 246, 0.04)' : 'transparent',
                      cursor: 'pointer'
                    }}
                    onClick={() => setSelectedBreakdownTab(item.architecture)}
                  >
                    <td>
                      <span 
                        style={{
                          display: 'inline-flex',
                          width: '28px',
                          height: '28px',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: '50%',
                          fontSize: '0.85rem',
                          fontWeight: '700',
                          border: '1px solid',
                          ...getRankBadgeStyle(item.rank)
                        }}
                      >
                        {item.rank}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: '600', color: item.rank === 1 ? '#c4b5fd' : 'var(--text-primary)' }}>
                          {item.architecture}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                          {item.architecture === 'CNN' ? 'Convolutional' : 
                           item.architecture === 'LSTM' ? 'Long Short-Term Memory' : 
                           item.architecture === 'Transformer' ? 'Attention-Based' : 
                           item.architecture === 'MLP' ? 'Multilayer Feedforward' : 
                           item.architecture === 'Perceptron' ? 'Linear Single Layer' : 'Recurrent Neural Net'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', fontSize: '1rem', color: getScoreColor(item.overall_score) }}>
                          {item.overall_score.toFixed(1)}%
                        </span>
                        <div style={{ width: '60px', height: '4px', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                          <div style={{ width: `${item.overall_score}%`, height: '100%', background: getScoreColor(item.overall_score) }}></div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span 
                        style={{ 
                          fontSize: '0.75rem', 
                          fontWeight: '700', 
                          textTransform: 'uppercase',
                          color: item.overall_score >= 80 ? '#34d399' : item.overall_score >= 50 ? '#fbbf24' : '#f87171'
                        }}
                      >
                        {item.overall_score >= 80 ? 'Highly Suitable' : item.overall_score >= 50 ? 'Moderate Match' : 'Weak Fit'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 2: Primary Recommendation card */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3 className="card-title">
              <CheckCircle size={18} style={{ color: 'var(--success)' }} />
              Primary Recommendation
            </h3>

            <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
              <div 
                style={{ 
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '75px',
                  height: '75px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.15) 0%, rgba(59, 130, 246, 0.15) 100%)',
                  border: '2px solid rgba(139, 92, 246, 0.4)',
                  boxShadow: 'var(--shadow-glow-purple)',
                  marginBottom: '0.5rem'
                }}
              >
                <span style={{ fontSize: '2.2rem', fontWeight: '800', color: '#c4b5fd' }}>1</span>
              </div>
              <h2 style={{ fontSize: '1.6rem', fontWeight: '800', color: '#fff', margin: '0 0 4px 0' }}>{top_recommendation}</h2>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Overall Match Score: {rankings[0].overall_score}%
              </span>
            </div>

            {/* Segmented Selected Details */}
            <div style={{ padding: '0.75rem', background: 'rgba(139,92,246,0.04)', border: '1px solid rgba(139,92,246,0.15)', borderRadius: '10px', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.4', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <strong style={{ color: '#c4b5fd', fontSize: '0.82rem' }}>Why Selected:</strong>
              {explanations[top_recommendation].why_selected?.map((reason, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '6px', alignItems: 'flex-start' }}>
                  <span style={{ color: 'var(--success)' }}>✓</span>
                  <span>{reason}</span>
                </div>
              )) || <div>{explanations[top_recommendation].suitability_reason}</div>}
            </div>
          </div>
        </div>
      </div>

      {/* Section 3 & 4 Grid: Justification & Rejection */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* Recommendation Justification & Evidences */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
          <h3 className="card-title" style={{ color: '#c4b5fd' }}>
            <CheckCircle size={18} />
            Justification & Evidences: {top_recommendation}
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.8rem' }}>
            <div>
              <strong style={{ color: 'var(--accent-cyan)', display: 'block', marginBottom: '2px' }}>Supporting Metrics:</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                {explanations[top_recommendation].supporting_metrics?.map((m, i) => (
                  <span key={i} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '4px', padding: '2px 6px', fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{m}</span>
                ))}
              </div>
            </div>

            <div>
              <strong style={{ color: 'var(--accent-purple)', display: 'block', marginBottom: '2px' }}>Graph Evidence:</strong>
              <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--text-secondary)' }}>
                {explanations[top_recommendation].supporting_graph_evidence?.map((g, i) => <li key={i}>{g}</li>)}
              </ul>
            </div>

            <div>
              <strong style={{ color: '#fb923c', display: 'block', marginBottom: '2px' }}>Dataset Evidence:</strong>
              <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--text-secondary)' }}>
                {explanations[top_recommendation].supporting_dataset_evidence?.map((d, i) => <li key={i}>{d}</li>)}
              </ul>
            </div>

            <div>
              <strong style={{ color: 'var(--success)', display: 'block', marginBottom: '2px' }}>DAA Traversal Evidence:</strong>
              <ul style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--text-secondary)' }}>
                {explanations[top_recommendation].supporting_daa_evidence?.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            </div>
          </div>
        </div>

        {/* Rejected Architecture Analysis */}
        <div className="glass-card">
          <h3 className="card-title" style={{ color: '#fbbf24' }}>
            <AlertOctagon size={18} />
            Rejected & Lower-Ranked Analysis
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', maxHeight: '330px', overflowY: 'auto', paddingRight: '4px' }}>
            {rankings.slice(1).map((item) => {
              const arch = item.architecture;
              const expl = explanations[arch];
              return (
                <div 
                  key={arch} 
                  style={{ 
                    padding: '0.75rem 1rem', 
                    borderRadius: '10px', 
                    background: 'rgba(255,255,255,0.01)', 
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.35rem'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: '700', fontSize: '0.88rem', color: 'var(--text-primary)' }}>{arch}</span>
                    <span style={{ fontSize: '0.78rem', fontWeight: '600', color: getScoreColor(item.overall_score) }}>
                      Match: {item.overall_score.toFixed(1)}%
                    </span>
                  </div>
                  
                  {/* Why Rejected bullet points */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.78rem', color: '#fbbf24', background: 'rgba(245,158,11,0.04)', padding: '6px 10px', borderRadius: '6px', border: '1px solid rgba(245,158,11,0.1)' }}>
                    <strong style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#f59e0b', fontSize: '0.8rem' }}>
                      <XCircle size={13} /> Rejected Because:
                    </strong>
                    {expl.why_not_selected?.map((rej, idx) => (
                      <div key={idx} style={{ paddingLeft: '4px', lineHeight: 1.3 }}>&bull; {rej}</div>
                    )) || <div>{expl.rejection_reason}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section 5: Detailed Scoring Breakdown */}
      <div className="glass-card">
        <h3 className="card-title">
          <BarChart3 size={18} />
          Detailed Suitability Breakdown
        </h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
          Select an architecture below to view its score profile across the 8 mathematical compatibility matrices:
        </p>

        {/* Tabs navigation */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', overflowX: 'auto', paddingBottom: '4px' }}>
          {rankings.map(r => (
            <button
              key={r.architecture}
              onClick={() => setSelectedBreakdownTab(r.architecture)}
              style={{
                background: selectedBreakdownTab === r.architecture 
                  ? 'linear-gradient(135deg, var(--accent-purple) 0%, var(--accent-blue) 100%)' 
                  : 'rgba(255,255,255,0.02)',
                color: selectedBreakdownTab === r.architecture ? '#fff' : 'var(--text-secondary)',
                border: '1px solid',
                borderColor: selectedBreakdownTab === r.architecture ? 'var(--accent-purple)' : 'var(--border-color)',
                padding: '0.5rem 1rem',
                borderRadius: '8px',
                fontFamily: 'var(--font-sans)',
                fontWeight: '600',
                fontSize: '0.85rem',
                cursor: 'pointer',
                transition: 'var(--transition-smooth)'
              }}
            >
              {r.architecture} ({r.overall_score.toFixed(0)}%)
            </button>
          ))}
        </div>

        {/* Factor analysis bar chart */}
        <div className="feature-grid">
          {/* Table of factor scores */}
          <div className="table-wrapper" style={{ maxHeight: '270px' }}>
            <table>
              <thead>
                <tr>
                  <th>Compatibility Vector</th>
                  <th>Matching score</th>
                </tr>
              </thead>
              <tbody>
                {chartData.map((item, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: '500' }}>{item.factor}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: '600', color: getScoreColor(item.score) }}>
                      {item.score}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Recharts chart */}
          <div style={{ height: '270px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 15, bottom: 5 }}
              >
                <XAxis type="number" domain={[0, 100]} stroke="#6b7280" style={{ fontSize: '0.7rem' }} />
                <YAxis dataKey="factor" type="category" stroke="#6b7280" style={{ fontSize: '0.68rem' }} width={120} />
                <Tooltip contentStyle={{ background: '#1f2937', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }} />
                <Bar 
                  dataKey="score" 
                  fill={
                    selectedBreakdownTab === 'CNN' ? '#10b981' : 
                    selectedBreakdownTab === 'Transformer' ? '#ec4899' : 
                    selectedBreakdownTab === 'LSTM' || selectedBreakdownTab === 'RNN' ? '#06b6d4' : '#8b5cf6'
                  } 
                  radius={[0, 4, 4, 0]} 
                  barSize={10} 
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Section 6: Heap Trace Logs */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '1.5rem' }}>
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Award size={18} style={{ color: 'var(--accent-purple)' }} />
            Priority Queue & Heap Operations Log
          </h3>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0 }}>
            Mathematical execution trace of the **Binary Max-Heap Sort** sorting the suitability list:
          </p>
          <div style={{ 
            maxHeight: '260px', 
            overflowY: 'auto', 
            background: 'rgba(0,0,0,0.3)', 
            padding: '10px 12px', 
            borderRadius: '8px', 
            border: '1px solid var(--border-color)',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.72rem',
            lineHeight: 1.4,
            display: 'flex',
            flexDirection: 'column',
            gap: '0.35rem'
          }}>
            {(() => {
              // Re-run binary max heap sort in JS to get exact trace logs
              const trace = [];
              const heap = [];
              
              const isGreater = (item1, item2) => {
                trace.push({
                  type: 'compare',
                  msg: `COMPARE: ${item1.architecture} (${item1.overall_score}%) with ${item2.architecture} (${item2.overall_score}%)`
                });
                if (Math.abs(item1.overall_score - item2.overall_score) > 1e-9) {
                  return item1.overall_score > item2.overall_score;
                }
                return item1.architecture < item2.architecture;
              };
              
              const upHeap = (idx) => {
                while (idx > 0) {
                  const parent = Math.floor((idx - 1) / 2);
                  if (isGreater(heap[idx], heap[parent])) {
                    trace.push({
                      type: 'swap',
                      msg: `SWAP: ${heap[idx].architecture} with parent ${heap[parent].architecture}`
                    });
                    const temp = heap[idx];
                    heap[idx] = heap[parent];
                    heap[parent] = temp;
                    idx = parent;
                  } else {
                    break;
                  }
                }
              };
              
              const downHeap = (idx) => {
                const size = heap.length;
                while (true) {
                  const left = 2 * idx + 1;
                  const right = 2 * idx + 2;
                  let largest = idx;
                  
                  if (left < size && isGreater(heap[left], heap[largest])) {
                    largest = left;
                  }
                  if (right < size && isGreater(heap[right], heap[largest])) {
                    largest = right;
                  }
                  
                  if (largest !== idx) {
                    trace.push({
                      type: 'swap',
                      msg: `SWAP: ${heap[idx].architecture} with child ${heap[largest].architecture}`
                    });
                    const temp = heap[idx];
                    heap[idx] = heap[largest];
                    heap[largest] = temp;
                    idx = largest;
                  } else {
                    break;
                  }
                }
              };
              
              const insert = (item) => {
                trace.push({
                  type: 'insert',
                  msg: `INSERT: ${item.architecture} (${item.overall_score}%)`
                });
                heap.push(item);
                upHeap(heap.length - 1);
              };
              
              const extractMax = () => {
                if (heap.length === 0) return null;
                if (heap.length === 1) {
                  const item = heap.pop();
                  trace.push({
                    type: 'extract',
                    msg: `EXTRACT-MAX: ${item.architecture} (${item.overall_score}%)`
                  });
                  return item;
                }
                
                const maxItem = heap[0];
                const replacement = heap.pop();
                heap[0] = replacement;
                trace.push({
                  type: 'extract',
                  msg: `EXTRACT-MAX: ${maxItem.architecture} (${maxItem.overall_score}%), root replaced with ${replacement.architecture}`
                });
                downHeap(0);
                return maxItem;
              };
              
              const rawItems = JSON.parse(JSON.stringify(rankings));
              rawItems.forEach(item => insert(item));
              
              while (heap.length > 0) {
                extractMax();
              }

              return trace.map((t, index) => {
                let color = '#94a3b8';
                if (t.type === 'insert') color = 'var(--accent-cyan)';
                if (t.type === 'extract') color = 'var(--accent-purple)';
                if (t.type === 'swap') color = '#fb923c';
                
                return (
                  <div key={index} style={{ color }}>
                    <span style={{ color: 'var(--text-muted)' }}>[{index + 1}]</span> {t.msg}
                  </div>
                );
              });
            })()}
          </div>
        </div>

        {/* DAA Algorithmic Justifications */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <HelpCircle size={18} style={{ color: 'var(--accent-cyan)' }} />
            DAA Engine - Heap Sort & Greedy Decision Architecture
          </h3>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
            The recommendation advisor uses three core DAA modules:
          </p>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.76rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <li>
              <strong>1. Greedy Filter Rules:</strong> A decision tree acts as a greedy bounding algorithm, capping scores of architectures that fail absolute compatibilities (e.g. capping CNNs to 15.0% for Tabular data to prevent bad architectural mappings).
            </li>
            <li>
              <strong>2. Priority Queue (Max-Heap):</strong> Computations are pushed onto a binary heap structure where insertion is $O(\log K)$ and extract-max is $O(\log K)$. This guarantees deterministic ranking without arbitrary sorting instability.
            </li>
            <li>
              <strong>3. Topological Constraint Satisfaction:</strong> Kahn's algorithm ensures that the architecture dependencies conform to topological sorting rules before scoring, preventing circular mappings.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
