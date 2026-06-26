import React from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { AreaChart, TrendingDown } from 'lucide-react';

export default function EpochChart({ metrics, trainingTime, operationsCount, epochsRun }) {
  if (!metrics || !metrics.chart_data || metrics.chart_data.length === 0) {
    return (
      <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        No training metrics available. Run model learning first.
      </div>
    );
  }

  const { chart_data, final_loss, final_accuracy, converged, convergence_epoch } = metrics;
  const len = chart_data.length;
  const lastSnapshot = chart_data[len - 1];
  const prevSnapshot = len > 1 ? chart_data[len - 2] : null;

  let lossChange = 0;
  let accChange = 0;
  if (prevSnapshot) {
    lossChange = ((lastSnapshot.loss - prevSnapshot.loss) / (prevSnapshot.loss || 1)) * 100;
    accChange = ((lastSnapshot.accuracy - prevSnapshot.accuracy) / (prevSnapshot.accuracy || 1)) * 100;
  }

  let progression = 'Initializing';
  let progressionColor = 'var(--text-secondary)';
  if (len > 3) {
    const recentLosses = chart_data.slice(-3).map(d => d.loss);
    const diff1 = recentLosses[1] - recentLosses[0];
    const diff2 = recentLosses[2] - recentLosses[1];
    if (diff1 < -0.0001 && diff2 < -0.0001) {
      progression = 'Improving (Consistent Loss Decrease)';
      progressionColor = 'var(--success)';
    } else if (Math.abs(diff1) < 0.0001 && Math.abs(diff2) < 0.0001) {
      progression = 'Plateaued (Stable Convergence)';
      progressionColor = 'var(--accent-cyan)';
    } else {
      progression = 'Fluctuating / Degrading';
      progressionColor = '#f59e0b';
    }
  }

  return (
    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <TrendingDown size={20} />
          <span>Epoch Evolution & Learning Curve</span>
        </div>
        {converged && (
          <span style={{ fontSize: '0.75rem', fontWeight: 600, background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', color: 'var(--success)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
            Model Converged (Epoch {convergence_epoch || len})
          </span>
        )}
      </div>

      {/* KPI stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
        <div className="kpi-card" style={{ padding: '0.85rem' }}>
          <span className="kpi-label" style={{ fontSize: '0.7rem' }}>Final Loss</span>
          <span className="kpi-value" style={{ fontSize: '1.3rem', color: '#ef4444' }}>
            {final_loss?.toFixed(6)}
            {prevSnapshot && (
              <span style={{ fontSize: '0.7rem', marginLeft: '0.4rem', color: lossChange <= 0 ? 'var(--success)' : '#ef4444' }}>
                {lossChange <= 0 ? '' : '+'}{lossChange.toFixed(2)}%
              </span>
            )}
          </span>
        </div>
        <div className="kpi-card" style={{ padding: '0.85rem' }}>
          <span className="kpi-label" style={{ fontSize: '0.7rem' }}>Final Accuracy</span>
          <span className="kpi-value" style={{ fontSize: '1.3rem', color: 'var(--success)' }}>
            {(final_accuracy * 100)?.toFixed(2)}%
            {prevSnapshot && (
              <span style={{ fontSize: '0.7rem', marginLeft: '0.4rem', color: accChange >= 0 ? 'var(--success)' : '#ef4444' }}>
                {accChange >= 0 ? '+' : ''}{accChange.toFixed(2)}%
              </span>
            )}
          </span>
        </div>
        <div className="kpi-card" style={{ padding: '0.85rem' }}>
          <span className="kpi-label" style={{ fontSize: '0.7rem' }}>Compute Meta</span>
          <span className="kpi-value" style={{ fontSize: '0.9rem', color: 'var(--accent-purple)', display: 'block', marginTop: '0.15rem' }}>
            Time: {trainingTime ? (trainingTime / 1000).toFixed(3) + 's' : 'N/A'}<br/>
            Ops: {operationsCount ? operationsCount.toLocaleString() : 'N/A'}
          </span>
        </div>
        <div className="kpi-card" style={{ padding: '0.85rem' }}>
          <span className="kpi-label" style={{ fontSize: '0.7rem' }}>Progression Alert</span>
          <span className="kpi-value" style={{ fontSize: '0.78rem', color: progressionColor, fontWeight: 700, display: 'block', marginTop: '0.2rem' }}>
            {progression}
          </span>
        </div>
      </div>

      {/* Chart */}
      <div style={{ width: '100%', minHeight: '300px', height: '300px', background: 'rgba(255,255,255,0.01)', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chart_data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
            <XAxis 
              dataKey="epoch" 
              stroke="var(--text-secondary)" 
              style={{ fontSize: '0.75rem' }} 
            />
            {/* Left Y Axis for Loss */}
            <YAxis 
              yAxisId="left" 
              stroke="#ef4444" 
              style={{ fontSize: '0.75rem' }} 
            />
            {/* Right Y Axis for Accuracy */}
            <YAxis 
              yAxisId="right" 
              orientation="right" 
              stroke="var(--success)" 
              style={{ fontSize: '0.75rem' }} 
              domain={[0, 1]}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(17, 24, 39, 0.95)',
                borderColor: 'var(--border-color)',
                borderRadius: '8px',
                color: 'white',
                fontSize: '0.8rem'
              }}
            />
            <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '0.8rem' }} />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="loss"
              stroke="#ef4444"
              name="Loss"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
              isAnimationActive={true}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="accuracy"
              stroke="#10b981"
              name="Accuracy"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
              isAnimationActive={true}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* DAA Explanation Panel */}
      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem', marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        <h4 style={{ margin: 0, fontSize: '0.85rem', color: 'var(--accent-purple)', fontWeight: 600 }}>
          DAA Optimization Perspective: Iterative Convergence & Gradient Descent Complexity
        </h4>
        <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
          From a DAA standpoint, neural network training is modeled as an **iterative heuristic optimization process** solving a non-linear loss minimization problem. 
          Gradient Descent computes the directional derivatives of the loss surface, performing a greedy step of $O(N \cdot D)$ per epoch (where $N$ is samples and $D$ is dimension). 
          By caching intermediate gradients in the backpropagation phase (Dynamic Programming), we avoid the naive recalculation of recursive chain-rule path weights, reducing computational complexity from exponential to polynomial $O(|V| + |E|)$ where $|V|$ and $|E|$ represent layers and synaptic weights.
        </p>
      </div>
    </div>
  );
}
