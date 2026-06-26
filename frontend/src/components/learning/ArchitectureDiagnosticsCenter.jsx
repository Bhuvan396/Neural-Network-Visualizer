import React, { useState, useEffect } from 'react';
import { Eye, Layers, ShieldCheck, AlertCircle } from 'lucide-react';

const API_BASE = 'http://localhost:8000';

export default function ArchitectureDiagnosticsCenter({ analysisData }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/api/complexity/compare`)
      .then(res => res.json())
      .then(resData => {
        if (resData.success) {
          setData(resData.complexity);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Error loading complexity analytics:", err);
        setLoading(false);
      });
  }, [analysisData]);

  if (loading) {
    return (
      <div className="glass-card" style={{ textAlign: 'center', padding: '3rem' }}>
        <div className="spinner" style={{ margin: '0 auto 1rem auto' }}></div>
        <p style={{ color: 'var(--text-secondary)' }}>Compiling side-by-side architecture diagnostics...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
        <AlertCircle size={32} style={{ color: 'var(--danger)', marginBottom: '1rem' }} />
        <h3>Failed to Load Diagnostics</h3>
        <p style={{ color: 'var(--text-secondary)' }}>Verify connection to the backend server.</p>
      </div>
    );
  }

  const models = Object.keys(data).map(key => data[key]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1rem' }}>
      
      <div className="section-header">
        <Layers size={22} style={{ color: 'var(--accent-purple)' }} />
        <h2>Architecture Diagnostics Center</h2>
      </div>

      <div className="glass-card" style={{ background: '#ffffff', overflowX: 'auto', padding: '1.5rem' }}>
        <h3 className="card-title">
          <Eye size={18} />
          Side-by-Side Architectural Matrix (Formula-Based)
        </h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
          Compare performance bounds, parameter scaling, and suitability criteria derived strictly from structural parameters.
        </p>

        <div className="table-wrapper" style={{ maxHeight: 'none', border: '1px solid var(--border-color)', borderRadius: '12px' }}>
          <table style={{ width: '100%', minWidth: '950px' }}>
            <thead>
              <tr style={{ background: 'rgba(37,99,235,0.03)' }}>
                <th style={{ padding: '12px 16px', fontWeight: '700' }}>Architecture</th>
                <th style={{ padding: '12px 16px', fontWeight: '700' }}>Parameter Count</th>
                <th style={{ padding: '12px 16px', fontWeight: '700' }}>Memory Size</th>
                <th style={{ padding: '12px 16px', fontWeight: '700' }}>Training Complexity</th>
                <th style={{ padding: '12px 16px', fontWeight: '700' }}>Inference Complexity</th>
                <th style={{ padding: '12px 16px', fontWeight: '700' }}>Graph Complexity</th>
                <th style={{ padding: '12px 16px', fontWeight: '700' }}>Scalability</th>
              </tr>
            </thead>
            <tbody>
              {models.map((m) => (
                <tr key={m.name}>
                  <td style={{ padding: '14px 16px', fontWeight: '700', color: 'var(--accent-purple)', borderBottom: '1px solid var(--border-color)' }}>
                    {m.name}
                  </td>
                  <td style={{ padding: '14px 16px', fontFamily: 'var(--font-mono)', fontWeight: '600', borderBottom: '1px solid var(--border-color)' }}>
                    {m.parameter_count.toLocaleString()}
                  </td>
                  <td style={{ padding: '14px 16px', fontFamily: 'var(--font-mono)', fontWeight: '600', borderBottom: '1px solid var(--border-color)' }}>
                    {m.memory_estimate}
                  </td>
                  <td style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-color)' }}>
                    <code style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-purple)', background: 'rgba(37,99,235,0.05)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: '700' }}>
                      {m.training_complexity.formula}
                    </code>
                    <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {m.training_complexity.class}
                    </span>
                  </td>
                  <td style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-color)' }}>
                    <code style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)', background: 'rgba(14,165,233,0.05)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: '700' }}>
                      {m.inference_complexity.formula}
                    </code>
                  </td>
                  <td style={{ padding: '14px 16px', fontWeight: '500', borderBottom: '1px solid var(--border-color)' }}>
                    {m.graph_complexity}
                  </td>
                  <td style={{ padding: '14px 16px', fontWeight: '500', borderBottom: '1px solid var(--border-color)' }}>
                    <span style={{ 
                      padding: '2px 8px', 
                      borderRadius: '99px', 
                      fontSize: '0.72rem', 
                      fontWeight: '700',
                      background: m.scalability.startsWith('Excellent') ? 'rgba(16,185,129,0.1)' : m.scalability.startsWith('Good') ? 'rgba(59,130,246,0.1)' : 'rgba(239,68,68,0.1)',
                      color: m.scalability.startsWith('Excellent') ? 'var(--success)' : m.scalability.startsWith('Good') ? 'var(--accent-purple)' : 'var(--danger)'
                    }}>
                      {m.scalability}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dataset Compatibility Cards */}
      <div className="glass-card" style={{ background: '#ffffff' }}>
        <h3 className="card-title">
          <ShieldCheck size={18} style={{ color: 'var(--success)' }} />
          Architectural Compatibility & Recommendations
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
          {models.map((m) => (
            <div key={m.name} style={{ border: '1px solid var(--border-color)', borderRadius: '12px', padding: '12px 16px', background: 'rgba(0,0,0,0.005)' }}>
              <strong style={{ display: 'block', fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '6px' }}>{m.name}</strong>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0, lineHeight: '1.4' }}>
                {m.suitability}
              </p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
