import React from 'react';
import { Sliders } from 'lucide-react';

export default function WeightEvolutionPanel({ weightsSnapshot, architecture }) {
  if (!weightsSnapshot) {
    return (
      <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        No weight evolution data. Run training to observe weights.
      </div>
    );
  }

  const isPerceptron = architecture.toLowerCase() === 'perceptron';

  const getCellBgColor = (weight, maxAbs) => {
    if (maxAbs === 0) return 'rgba(255, 255, 255, 0.05)';
    const norm = Math.abs(weight) / maxAbs;
    if (weight >= 0) {
      // Positive: red heatmap
      return `rgba(239, 68, 68, ${0.1 + norm * 0.9})`;
    } else {
      // Negative: blue heatmap
      return `rgba(59, 130, 246, ${0.1 + norm * 0.9})`;
    }
  };

  return (
    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', width: '100%' }}>
      <div className="card-title">
        <Sliders size={20} />
        <span>Weight Evolution Matrix Heatmap</span>
      </div>

      {isPerceptron ? (
        // Perceptron single row weights
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Input weights to Output Neuron (Max Absolute Weight: {weightsSnapshot.max_abs_weight?.toFixed(4)})
          </span>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', background: 'rgba(255, 255, 255, 0.01)', padding: '0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            {weightsSnapshot.edges?.map((edge, idx) => (
              <div
                key={idx}
                style={{
                  flex: '1 1 80px',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  backgroundColor: getCellBgColor(edge.weight, weightsSnapshot.max_abs_weight),
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  textAlign: 'center',
                  color: 'white',
                  transition: 'background-color 0.2s'
                }}
              >
                <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>w{idx + 1}</div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, fontFamily: 'var(--font-mono)', marginTop: '0.15rem' }}>
                  {edge.weight?.toFixed(4)}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        // MLP matrices
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Matrix 1: Input to Hidden */}
          {weightsSnapshot.W1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                Weight Matrix 1: Input Layer → Hidden Layer (Max Absolute: {weightsSnapshot.W1.max_abs_weight?.toFixed(4)})
              </span>
              <div 
                className="weight-grid" 
                style={{ 
                  overflowX: 'auto', 
                  background: 'rgba(255,255,255,0.01)', 
                  padding: '0.75rem', 
                  borderRadius: '8px', 
                  border: '1px solid var(--border-color)' 
                }}
              >
                <table style={{ borderCollapse: 'separate', borderSpacing: '4px', width: 'auto' }}>
                  <thead>
                    <tr>
                      <th style={{ background: 'transparent', fontSize: '0.7rem', color: 'var(--text-muted)' }}>To H \ From In</th>
                      {Array.from({ length: weightsSnapshot.W1.edges.reduce((max, e) => Math.max(max, e.from_neuron), 0) + 1 }).map((_, colIdx) => (
                        <th key={colIdx} style={{ background: 'transparent', fontSize: '0.7rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                          In {colIdx + 1}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: weightsSnapshot.W1.edges.reduce((max, e) => Math.max(max, e.to_neuron), 0) + 1 }).map((_, rowIdx) => (
                      <tr key={rowIdx}>
                        <td style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                          Hid {rowIdx + 1}
                        </td>
                        {Array.from({ length: weightsSnapshot.W1.edges.reduce((max, e) => Math.max(max, e.from_neuron), 0) + 1 }).map((_, colIdx) => {
                          const edge = weightsSnapshot.W1.edges.find(e => e.to_neuron === rowIdx && e.from_neuron === colIdx);
                          const weight = edge ? edge.weight : 0;
                          return (
                            <td
                              key={colIdx}
                              style={{
                                padding: '0.4rem 0.6rem',
                                borderRadius: '4px',
                                backgroundColor: getCellBgColor(weight, weightsSnapshot.W1.max_abs_weight),
                                color: 'white',
                                fontFamily: 'var(--font-mono)',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                textAlign: 'center',
                                minWidth: '70px',
                                transition: 'background-color 0.2s'
                              }}
                            >
                              {weight.toFixed(4)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Matrix 2: Hidden to Output */}
          {weightsSnapshot.W2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                Weight Matrix 2: Hidden Layer → Output Layer (Max Absolute: {weightsSnapshot.W2.max_abs_weight?.toFixed(4)})
              </span>
              <div 
                className="weight-grid" 
                style={{ 
                  overflowX: 'auto', 
                  background: 'rgba(255,255,255,0.01)', 
                  padding: '0.75rem', 
                  borderRadius: '8px', 
                  border: '1px solid var(--border-color)' 
                }}
              >
                <table style={{ borderCollapse: 'separate', borderSpacing: '4px', width: 'auto' }}>
                  <thead>
                    <tr>
                      <th style={{ background: 'transparent', fontSize: '0.7rem', color: 'var(--text-muted)' }}>To Out \ From H</th>
                      {Array.from({ length: weightsSnapshot.W2.edges.reduce((max, e) => Math.max(max, e.from_neuron), 0) + 1 }).map((_, colIdx) => (
                        <th key={colIdx} style={{ background: 'transparent', fontSize: '0.7rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                          Hid {colIdx + 1}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: weightsSnapshot.W2.edges.reduce((max, e) => Math.max(max, e.to_neuron), 0) + 1 }).map((_, rowIdx) => (
                      <tr key={rowIdx}>
                        <td style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                          Out {rowIdx + 1}
                        </td>
                        {Array.from({ length: weightsSnapshot.W2.edges.reduce((max, e) => Math.max(max, e.from_neuron), 0) + 1 }).map((_, colIdx) => {
                          const edge = weightsSnapshot.W2.edges.find(e => e.to_neuron === rowIdx && e.from_neuron === colIdx);
                          const weight = edge ? edge.weight : 0;
                          return (
                            <td
                              key={colIdx}
                              style={{
                                padding: '0.4rem 0.6rem',
                                borderRadius: '4px',
                                backgroundColor: getCellBgColor(weight, weightsSnapshot.W2.max_abs_weight),
                                color: 'white',
                                fontFamily: 'var(--font-mono)',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                textAlign: 'center',
                                minWidth: '70px',
                                transition: 'background-color 0.2s'
                              }}
                            >
                              {weight.toFixed(4)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Color legend */}
      <div style={{ display: 'flex', gap: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          <div style={{ width: '12px', height: '12px', borderRadius: '2px', backgroundColor: 'rgba(239, 68, 68, 0.7)' }} />
          <span>Positive Weight</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          <div style={{ width: '12px', height: '12px', borderRadius: '2px', backgroundColor: 'rgba(59, 130, 246, 0.7)' }} />
          <span>Negative Weight</span>
        </div>
      </div>
    </div>
  );
}
