import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Award, ArrowUp, ArrowDown, Minus, Info } from 'lucide-react';

export default function FeatureImportancePanel({ 
  featureImportance, 
  featureNames, 
  featureImportanceDetails, 
  previousImportance, 
  epochIndex,
  allEpochImportances 
}) {
  if (!featureImportance || !featureNames || featureImportance.length === 0) {
    return (
      <div className="glass-card placeholder-state" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', margin: 0 }}>
        <Award size={24} style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }} />
        <h4 style={{ margin: 0 }}>Feature Importance Tracking</h4>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
          Run training to track the dynamic evolution of feature importance.
        </p>
      </div>
    );
  }

  // Combine names and importance values with epoch-over-epoch tracking
  const data = featureNames.map((name, idx) => {
    const curVal = featureImportance[idx] !== undefined ? featureImportance[idx] * 100 : 0;
    const prevVal = (previousImportance && previousImportance[idx] !== undefined) ? previousImportance[idx] * 100 : null;
    const change = prevVal !== null ? curVal - prevVal : 0;
    const trend = change > 0.05 ? 'up' : change < -0.05 ? 'down' : 'flat';
    return {
      idx,
      name,
      importance: parseFloat(curVal.toFixed(2)),
      prevImportance: prevVal !== null ? parseFloat(prevVal.toFixed(2)) : null,
      change: parseFloat(change.toFixed(2)),
      trend
    };
  }).sort((a, b) => b.importance - a.importance);

  const colors = ['#06b6d4', '#8b5cf6', '#f59e0b', '#ec4899', '#10b981'];
  
  const topFeature = data[0];
  const bottomFeature = data[data.length - 1];

  return (
    <div className="glass-card feature-importance-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', margin: 0, padding: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
          <Award size={18} style={{ color: 'var(--accent-purple)' }} />
          Dynamic Feature Importance Evolution (Epoch {epochIndex + 1})
        </h3>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        {/* Left Column: Recharts Bar Chart */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Relative Attribution Chart</span>
          <div style={{ minHeight: '220px', height: '220px', width: '100%', background: 'rgba(255,255,255,0.01)', padding: '5px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={data} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                <XAxis type="number" domain={[0, 100]} stroke="#64748b" tickFormatter={(v) => `${v}%`} fontSize={10} />
                <YAxis dataKey="name" type="category" stroke="#64748b" width={70} fontSize={10} />
                <Tooltip
                  formatter={(value) => [`${value}%`, 'Attribution']}
                  contentStyle={{ background: 'rgba(15, 23, 42, 0.9)', border: '1px solid var(--border-color)', borderRadius: '6px', color: '#fff' }}
                />
                <Bar dataKey="importance" radius={[0, 4, 4, 0]} barSize={12} isAnimationActive={true}>
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Column: Epoch-over-Epoch Ranking Table */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Epoch-over-Epoch Change Logs</span>
          <div style={{ overflowX: 'auto', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'rgba(255,255,255,0.01)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.05)' }}>
                  <th style={{ padding: '6px 8px', textAlign: 'center', color: 'var(--text-secondary)' }}>Rank</th>
                  <th style={{ padding: '6px 8px', textAlign: 'left', color: 'var(--text-secondary)' }}>Feature</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right', color: 'var(--text-secondary)' }}>Importance</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right', color: 'var(--text-secondary)' }}>Prev</th>
                  <th style={{ padding: '6px 8px', textAlign: 'center', color: 'var(--text-secondary)' }}>Trend</th>
                </tr>
              </thead>
              <tbody>
                {data.map((item, idx) => {
                  return (
                    <tr key={item.name} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                      <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 'bold' }}>{idx + 1}</td>
                      <td style={{ padding: '6px 8px', fontWeight: 600 }}>{item.name}</td>
                      <td style={{ padding: '6px 8px', textAlign: 'right', color: 'var(--accent-cyan)' }}>{item.importance}%</td>
                      <td style={{ padding: '6px 8px', textAlign: 'right', color: 'var(--text-muted)' }}>
                        {item.prevImportance !== null ? `${item.prevImportance}%` : '-'}
                      </td>
                      <td style={{ padding: '6px 8px', textAlign: 'center' }}>
                        {item.trend === 'up' && <ArrowUp size={12} style={{ color: 'var(--success)' }} />}
                        {item.trend === 'down' && <ArrowDown size={12} style={{ color: '#ef4444' }} />}
                        {item.trend === 'flat' && <Minus size={12} style={{ color: 'var(--text-muted)' }} />}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Top & Bottom Features Highlight Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div style={{ padding: '0.85rem', background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.15)', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Dominant Feature (Top Influence)</div>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--success)', marginTop: '0.2rem' }}>{topFeature.name} ({topFeature.importance}%)</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
            This feature drives the model's activations most strongly.
          </div>
        </div>
        <div style={{ padding: '0.85rem', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.15)', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>Suppressed Feature (Least Influence)</div>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#ef4444', marginTop: '0.2rem' }}>{bottomFeature.name} ({bottomFeature.importance}%)</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
            This feature has the weakest weight projection.
          </div>
        </div>
      </div>

      {/* Explainability Section */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'rgba(0,0,0,0.05)', padding: '0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: 700 }}>
          <Info size={14} style={{ color: 'var(--accent-purple)' }} />
          <span>Attribution Explainability Report</span>
        </div>
        <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
          Features experience weight updates via gradient steps. If a feature is highly correlated with the target signal, backpropagation scales up its connected synapse weights, resulting in a rise in relative attribution. Conversely, noisy or redundant features undergo weight suppression. 
          {featureImportanceDetails && (
            <span style={{ display: 'block', marginTop: '0.4rem', color: 'var(--text-secondary)' }}>
              <strong>Feature Details:</strong> {Object.entries(featureImportanceDetails).map(([name, details]) => `${name}: ${details}`).join(' | ')}
            </span>
          )}
        </p>
      </div>

      {/* DAA Attribution Theory */}
      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
        <strong>DAA Explanation — L1 Norm Feature Attribution:</strong> In DAA terms, feature importance corresponds to the projection magnitude of the input variables. The input-to-hidden weight matrix acts as a bipartite graph where edge capacities represent feature influence. L1 normalization represents a bounded allocation constraint on total feature attribution, forcing the optimization algorithm to select the sparsest set of inputs that maximize prediction accuracy.
      </div>
    </div>
  );
}
