import React from 'react';
import { RefreshCw, CheckCircle, AlertCircle, Database } from 'lucide-react';

export default function BackpropPanel({ cacheStats }) {
  if (!cacheStats) {
    return (
      <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        No backprop cache data. Run model learning to observe gradient cache.
      </div>
    );
  }

  const { hits, misses, hit_rate, cache_size, recent_events = [] } = cacheStats;

  return (
    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card-title">
        <Database size={20} />
        <span>Backpropagation — Gradient Caching (DP)</span>
      </div>

      {/* DP Cache statistics */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
          <div className="kpi-card" style={{ padding: '0.65rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Cache Hits</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--success)', marginTop: '0.2rem' }}>
              <CheckCircle size={12} />
              <strong style={{ fontSize: '1.1rem', fontFamily: 'var(--font-mono)' }}>{hits}</strong>
            </div>
          </div>
          <div className="kpi-card" style={{ padding: '0.65rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Cache Misses</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#ef4444', marginTop: '0.2rem' }}>
              <AlertCircle size={12} />
              <strong style={{ fontSize: '1.1rem', fontFamily: 'var(--font-mono)' }}>{misses}</strong>
            </div>
          </div>
          <div className="kpi-card" style={{ padding: '0.65rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Cache Size</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--accent-cyan)', marginTop: '0.2rem' }}>
              <Database size={12} />
              <strong style={{ fontSize: '1.1rem', fontFamily: 'var(--font-mono)' }}>{cache_size}</strong>
            </div>
          </div>
        </div>

        {/* Hit Rate Progress */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Cache Hit Rate:</span>
            <strong style={{ color: 'var(--accent-purple)', fontFamily: 'var(--font-mono)' }}>{(hit_rate * 100).toFixed(1)}%</strong>
          </div>
          <div className="progress-bar-bg">
            <div
              className="progress-bar-fill"
              style={{
                width: `${hit_rate * 100}%`,
                background: 'linear-gradient(90deg, var(--accent-purple) 0%, var(--accent-cyan) 100%)'
              }}
            />
          </div>
        </div>
      </div>

      {/* Recent cache transactions */}
      <div>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>
          Recent Cache Events (Epoch Timeline)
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

      {/* Educational description */}
      <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
        <p style={{ margin: 0, lineHeight: 1.4 }}>
          <strong>DP Caching Principle:</strong> In overlapping backprop steps, gradients for hidden layers are stored using dynamic programming. If a sample is revisited during identical weight states,cached values are returned, avoiding redundant matrix transformations.
        </p>
      </div>
    </div>
  );
}
