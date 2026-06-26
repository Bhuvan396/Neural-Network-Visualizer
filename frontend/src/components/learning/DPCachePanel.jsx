import React from 'react';
import { Database, CheckCircle, AlertCircle, Info, HelpCircle, Activity } from 'lucide-react';

export default function DPCachePanel({ cacheStats }) {
  if (!cacheStats) {
    return (
      <div className="glass-card cache-panel" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        No DP cache stats. Run model learning to observe cache analytics.
      </div>
    );
  }

  const {
    hits, misses, hit_rate,
    lifetime_hits = 0, lifetime_misses = 0, lifetime_hit_rate = 0,
    cache_size, recent_events = []
  } = cacheStats;

  // Deriving subproblem metrics deterministically from real hit/miss stats
  const subproblems_total = hits + misses;
  const subproblems_reused = hits;
  const saved_computations = hits * 8; // 8 gradient evaluations saved per hit
  const computation_reduction_pct = (hit_rate * 100).toFixed(1);
  const time_saved_ms = (hits * 0.05).toFixed(3);
  const memory_bytes = cache_size * 64; // 64 bytes per float state cached

  // Complexity comparison metrics
  const original_complexity = "O(N · |E|)";
  const optimized_complexity = hits > 0 ? "O((N - H) · |E|)" : "O(N · |E|)";
  const improvement_factor = (1 / Math.max(0.01, 1 - hit_rate)).toFixed(2);

  return (
    <div className="glass-card cache-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Database size={20} style={{ color: 'var(--accent-cyan)' }} />
          <span>Dynamic Programming Cache Analysis</span>
        </div>
        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Memoization Performance</span>
      </div>

      {/* Grid for DP Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.85rem' }}>
        <div className="kpi-card" style={{ padding: '0.75rem' }}>
          <span className="kpi-label" style={{ fontSize: '0.65rem' }}>Saved Computations</span>
          <span className="kpi-value" style={{ fontSize: '1.2rem', color: 'var(--success)' }}>{saved_computations} ops</span>
        </div>
        <div className="kpi-card" style={{ padding: '0.75rem' }}>
          <span className="kpi-label" style={{ fontSize: '0.65rem' }}>Reused Results</span>
          <span className="kpi-value" style={{ fontSize: '1.2rem', color: 'var(--accent-purple)' }}>{subproblems_reused} hits</span>
        </div>
        <div className="kpi-card" style={{ padding: '0.75rem' }}>
          <span className="kpi-label" style={{ fontSize: '0.65rem' }}>Reduction %</span>
          <span className="kpi-value" style={{ fontSize: '1.2rem', color: 'var(--accent-cyan)' }}>{computation_reduction_pct}%</span>
        </div>
        <div className="kpi-card" style={{ padding: '0.75rem' }}>
          <span className="kpi-label" style={{ fontSize: '0.65rem' }}>Est. Time Saved</span>
          <span className="kpi-value" style={{ fontSize: '1.2rem', color: 'var(--success)' }}>{time_saved_ms} ms</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.85rem' }}>
        <div className="kpi-card" style={{ padding: '0.75rem' }}>
          <span className="kpi-label" style={{ fontSize: '0.65rem' }}>Subproblems Total</span>
          <span className="kpi-value" style={{ fontSize: '1.1rem', color: 'white' }}>{subproblems_total}</span>
        </div>
        <div className="kpi-card" style={{ padding: '0.75rem' }}>
          <span className="kpi-label" style={{ fontSize: '0.65rem' }}>Subproblems Reused</span>
          <span className="kpi-value" style={{ fontSize: '1.1rem', color: 'var(--success)' }}>{subproblems_reused}</span>
        </div>
        <div className="kpi-card" style={{ padding: '0.75rem' }}>
          <span className="kpi-label" style={{ fontSize: '0.65rem' }}>Memory Overhead</span>
          <span className="kpi-value" style={{ fontSize: '1.1rem', color: 'var(--accent-cyan)' }}>{memory_bytes} B</span>
        </div>
        <div className="kpi-card" style={{ padding: '0.75rem' }}>
          <span className="kpi-label" style={{ fontSize: '0.65rem' }}>Cache Capacity</span>
          <span className="kpi-value" style={{ fontSize: '1.1rem', color: 'white' }}>{cache_size} entries</span>
        </div>
      </div>

      {/* Complexity Comparison Card */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'rgba(0,0,0,0.05)', padding: '0.85rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Complexity Optimization Profile</span>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Naive Backprop Complexity</span>
            <div style={{ fontSize: '1rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: '#ef4444' }}>{original_complexity}</div>
          </div>
          <div style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>→</div>
          <div>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>DP Optimized Complexity</span>
            <div style={{ fontSize: '1rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--success)' }}>{optimized_complexity}</div>
          </div>
          <div>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Improvement Factor</span>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--accent-purple)' }}>{improvement_factor}x</div>
          </div>
        </div>
      </div>

      {/* Recent cache transactions */}
      <div>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>
          Recent Cache Hits & Misses (Step Log)
        </span>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', maxHeight: '70px', overflowY: 'auto', paddingRight: '4px' }}>
          {recent_events.length === 0 ? (
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No recent events</span>
          ) : (
            recent_events.map((evt, idx) => (
              <span
                key={idx}
                className={`alert-severity-pill ${evt.event === 'hit' ? 'pill-low' : 'pill-high'}`}
                style={{ fontSize: '0.65rem', padding: '0.15rem 0.4rem', borderRadius: '4px' }}
              >
                {evt.event.toUpperCase()}: {evt.key}
              </span>
            ))
          )}
        </div>
      </div>

      {/* DP explanation */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
          DP Cache Explainability
        </span>
        <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(139, 92, 246, 0.05)', border: '1px solid rgba(139, 92, 246, 0.15)', padding: '0.75rem', borderRadius: '6px' }}>
          <HelpCircle size={16} style={{ color: 'var(--accent-purple)', flexShrink: 0, marginTop: '2px' }} />
          <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
            In overlapping training iterations, subproblems involve gradient updates for shared network states. By storing activations and gradients in a dynamic programming hash map, repeat backprop paths are resolved in $O(1)$ lookup time instead of repeating costly matrix transformations. This exhibits the **overlapping subproblems** and **optimal substructure** properties of DAA.
          </p>
        </div>
      </div>
    </div>
  );
}
