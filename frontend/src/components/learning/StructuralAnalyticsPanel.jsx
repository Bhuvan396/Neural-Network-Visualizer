import React, { useState, useEffect } from 'react';
import { Cpu, MemoryStick, Award, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';

export default function StructuralAnalyticsPanel({ architecture, dataset, nSamples = 150 }) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`http://localhost:8000/api/graph/${architecture}/analytics?dataset=${dataset}&n_samples=${nSamples}`);
        const data = await res.json();
        if (data.success) {
          setAnalytics(data.analytics);
        } else {
          setError(data.detail || 'Failed to fetch architecture analytics');
        }
      } catch (err) {
        setError('Failed to connect to backend analytics engine');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [architecture, dataset, nSamples]);

  if (loading) {
    return (
      <div className="glass-card loading-state" style={{ padding: '1.5rem' }}>
        <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Cpu size={18} /> Structural Analytics</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Computing model complexity metrics...</p>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="glass-card error-state" style={{ padding: '1.5rem' }}>
        <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Cpu size={18} /> Structural Analytics</h3>
        <p style={{ color: '#ef4444', fontSize: '0.85rem' }}>{error || 'No analytics data available'}</p>
      </div>
    );
  }

  return (
    <div className="glass-card structural-analytics-panel" style={{ height: '100%', margin: 0, padding: '1.5rem' }}>
      <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', marginTop: 0 }}>
        <Cpu size={18} style={{ color: 'var(--accent-purple)' }} />
        Model Structural Complexity & Suitability
      </h3>

      {/* Complexity and Memory */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
        <div className="glass-card" style={{ margin: 0, padding: '0.85rem', border: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.01)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
            <MemoryStick size={15} style={{ color: '#10b981' }} />
            <span style={{ fontSize: '0.8rem', fontWeight: '600' }}>Memory Footprint</span>
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>{analytics.memory.parameters_kb} KB</div>
          <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0 0' }}>{analytics.memory.description}</p>
        </div>

        <div className="glass-card" style={{ margin: 0, padding: '0.85rem', border: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.01)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
            <Award size={15} style={{ color: analytics.complexity.tier_color }} />
            <span style={{ fontSize: '0.8rem', fontWeight: '600' }}>Complexity Tier</span>
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: analytics.complexity.tier_color }}>{analytics.complexity.tier}</div>
          <p style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0 0' }}>Inference: {analytics.complexity.inference_complexity}</p>
        </div>
      </div>

      {/* Parameter Breakdown */}
      <div className="glass-card" style={{ margin: '0 0 1.25rem 0', padding: '0.85rem', border: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.01)' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.5rem' }}>Parameter Breakdown</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          {Object.entries(analytics.parameters.breakdown).map(([name, val]) => {
            const pct = Math.round((val / analytics.parameters.total) * 100);
            return (
              <div key={name}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', marginBottom: '0.15rem' }}>
                  <span>{name}</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{val.toLocaleString()} ({pct}%)</span>
                </div>
                <div style={{ height: '3px', width: '100%', background: 'rgba(255,255,255,0.05)', borderRadius: '1.5px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: 'var(--accent-purple)', borderRadius: '1.5px' }}></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Suitability Pros & Cons */}
      <div className="glass-card" style={{ margin: 0, padding: '0.85rem', border: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.01)' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.5rem' }}>Dataset-Driven Suitability Check</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {analytics.suitability.map(([icon, text, type], idx) => (
            <div key={idx} style={{ display: 'flex', gap: '0.4rem', alignItems: 'flex-start', fontSize: '0.75rem' }}>
              {type === 'positive' && <CheckCircle size={14} style={{ color: '#10b981', flexShrink: 0, marginTop: '1px' }} />}
              {type === 'negative' && <XCircle size={14} style={{ color: '#ef4444', flexShrink: 0, marginTop: '1px' }} />}
              {type === 'warning' && <AlertTriangle size={14} style={{ color: '#f59e0b', flexShrink: 0, marginTop: '1px' }} />}
              <span style={{ color: type === 'negative' ? 'var(--text-secondary)' : 'white' }}>{text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
