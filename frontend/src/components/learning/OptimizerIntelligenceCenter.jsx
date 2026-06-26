import React, { useState, useEffect } from 'react';
import { Zap, ShieldAlert, BookOpen, Activity, AlertCircle, CheckCircle } from 'lucide-react';

const API_BASE = 'http://localhost:8000';

export default function OptimizerIntelligenceCenter({ analysisData }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/api/optimizer/recommend`)
      .then(res => res.json())
      .then(resData => {
        if (resData.success) {
          setData(resData.recommendation);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Error loading optimizer recommendations:", err);
        setLoading(false);
      });
  }, [analysisData]);

  if (loading) {
    return (
      <div className="glass-card" style={{ textAlign: 'center', padding: '3rem' }}>
        <div className="spinner" style={{ margin: '0 auto 1rem auto' }}></div>
        <p style={{ color: 'var(--text-secondary)' }}>Calculating optimizer suitability scores...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
        <AlertCircle size={32} style={{ color: 'var(--danger)', marginBottom: '1rem' }} />
        <h3>Failed to Load Optimizer Recommendations</h3>
        <p style={{ color: 'var(--text-secondary)' }}>Please verify the backend server is running.</p>
      </div>
    );
  }

  const { recommended_optimizer, recommended_key, rankings, metrics, explanations, reasons } = data;

  const getScoreColor = (score) => {
    if (score >= 80) return 'var(--success)';
    if (score >= 50) return 'var(--warning)';
    return 'var(--danger)';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1rem' }}>
      
      <div className="section-header">
        <Zap size={22} style={{ color: 'var(--accent-purple)' }} />
        <h2>Optimizer Intelligence Center</h2>
      </div>

      {/* KPI metrics row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
        <div className="kpi-card" style={{ background: '#ffffff', boxShadow: 'var(--shadow-card)' }}>
          <span className="kpi-label">Dataset Size</span>
          <span className="kpi-value" style={{ color: 'var(--accent-purple)' }}>{metrics.dataset_size}</span>
        </div>
        <div className="kpi-card" style={{ background: '#ffffff', boxShadow: 'var(--shadow-card)' }}>
          <span className="kpi-label">Feature Count</span>
          <span className="kpi-value" style={{ color: 'var(--accent-purple)' }}>{metrics.feature_count}</span>
        </div>
        <div className="kpi-card" style={{ background: '#ffffff', boxShadow: 'var(--shadow-card)' }}>
          <span className="kpi-label">Gradient Variance</span>
          <span className="kpi-value" style={{ color: 'var(--warning)' }}>{metrics.gradient_variance}</span>
        </div>
        <div className="kpi-card" style={{ background: '#ffffff', boxShadow: 'var(--shadow-card)' }}>
          <span className="kpi-label">Memory Constraint</span>
          <span className="kpi-value" style={{ color: 'var(--danger)' }}>{metrics.memory_constraint}</span>
        </div>
      </div>

      <div className="dashboard-grid-top">
        {/* Recommendation Rankings */}
        <div className="glass-card" style={{ background: '#ffffff' }}>
          <h3 className="card-title">
            <Zap size={18} />
            Optimizer Suitability Scores (Entropy-Regularized)
          </h3>
          <div className="table-wrapper" style={{ maxHeight: 'none' }}>
            <table>
              <thead>
                <tr>
                  <th>Optimizer</th>
                  <th>Suitability</th>
                  <th>Computational Cost</th>
                </tr>
              </thead>
              <tbody>
                {rankings.map((r) => (
                  <tr key={r.key} style={{ background: r.key === recommended_key ? 'rgba(37,99,235,0.04)' : 'transparent' }}>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: '600', color: r.key === recommended_key ? 'var(--accent-purple)' : 'var(--text-primary)' }}>
                          {r.optimizer}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {r.key === 'gd' ? 'Full-Batch Update' : r.key === 'sgd' ? 'Single Sample Update' : 'Batch Chunk Update'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: getScoreColor(r.score) }}>
                          {r.score}%
                        </span>
                        <div style={{ width: '60px', height: '4px', background: 'rgba(0,0,0,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                          <div style={{ width: `${r.score}%`, height: '100%', background: getScoreColor(r.score) }}></div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.8rem', fontWeight: '600' }}>
                        {r.key === 'gd' ? 'High' : r.key === 'sgd' ? 'Minimal' : 'Moderate'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Optimizer Spotlight */}
        <div className="glass-card" style={{ background: '#ffffff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3 className="card-title" style={{ color: 'var(--success)' }}>
              <CheckCircle size={18} />
              Recommended Optimizer
            </h3>
            <div style={{ textAlign: 'center', padding: '1rem 0' }}>
              <div style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                width: '70px', 
                height: '70px', 
                borderRadius: '50%',
                background: 'rgba(37, 99, 235, 0.08)',
                border: '2px dashed var(--accent-purple)',
                marginBottom: '0.5rem'
              }}>
                <Zap size={30} style={{ color: 'var(--accent-purple)' }} />
              </div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: '800', margin: '0 0 4px 0' }}>{recommended_optimizer}</h2>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Top Choice Recommendation
              </span>
            </div>
            <div style={{ 
              padding: '0.85rem', 
              background: 'rgba(37, 99, 235, 0.03)', 
              border: '1px solid rgba(37, 99, 235, 0.1)', 
              borderRadius: '10px', 
              fontSize: '0.82rem', 
              lineHeight: '1.4' 
            }}>
              <strong style={{ color: 'var(--accent-purple)', display: 'block', marginBottom: '4px' }}>Recommendation Evidence:</strong>
              {reasons[recommended_key]?.why_selected.map((s, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '6px', alignItems: 'flex-start', marginBottom: '2px' }}>
                  <span style={{ color: 'var(--success)' }}>✓</span>
                  <span>{s}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Optimizer Explanations Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        {['mini_batch', 'sgd', 'gd'].map((key) => {
          const exp = explanations[key];
          const name = key === 'mini_batch' ? 'Mini-Batch GD' : key === 'sgd' ? 'Stochastic GD (SGD)' : 'Gradient Descent (GD)';
          const isRec = key === recommended_key;
          return (
            <div key={key} className="glass-card" style={{ background: '#ffffff', border: isRec ? '2px solid rgba(37,99,235,0.3)' : '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h4 style={{ margin: 0, fontWeight: '700', fontSize: '1.05rem', color: isRec ? 'var(--accent-purple)' : 'var(--text-primary)' }}>
                  {name}
                </h4>
                {isRec && <span style={{ background: 'rgba(16, 185, 129, 0.12)', color: 'var(--success)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '99px', padding: '2px 8px', fontSize: '0.68rem', fontWeight: '700', textTransform: 'uppercase' }}>Recommended</span>}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.8rem' }}>
                <div style={{ background: 'rgba(0,0,0,0.02)', padding: '8px 12px', borderRadius: '8px' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Complexity Class</span>
                  <code style={{ fontFamily: 'var(--font-mono)', fontWeight: '600' }}>{exp.complexity}</code>
                </div>
                <div style={{ background: 'rgba(0,0,0,0.02)', padding: '8px 12px', borderRadius: '8px' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Memory Footprint</span>
                  <code style={{ fontFamily: 'var(--font-mono)', fontWeight: '600' }}>{exp.memory_usage}</code>
                </div>
                <div style={{ background: 'rgba(0,0,0,0.02)', padding: '8px 12px', borderRadius: '8px' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Expected Behavior</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{exp.expected_behavior}</span>
                </div>
                
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem' }}>
                  <strong style={{ color: 'var(--success)', display: 'block', marginBottom: '2px' }}>Advantages:</strong>
                  <ul style={{ paddingLeft: '1rem', margin: 0, color: 'var(--text-secondary)' }}>
                    {exp.advantages.map((adv, idx) => <li key={idx}>{adv}</li>)}
                  </ul>
                </div>

                <div>
                  <strong style={{ color: 'var(--danger)', display: 'block', marginBottom: '2px' }}>Limitations:</strong>
                  <ul style={{ paddingLeft: '1rem', margin: 0, color: 'var(--text-secondary)' }}>
                    {exp.limitations.map((lim, idx) => <li key={idx}>{lim}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
