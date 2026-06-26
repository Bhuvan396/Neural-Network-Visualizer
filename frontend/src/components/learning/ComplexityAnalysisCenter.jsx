import React, { useState, useEffect } from 'react';
import { Calculator, Cpu, Info, AlertTriangle } from 'lucide-react';

const API_BASE = 'http://localhost:8000';

export default function ComplexityAnalysisCenter({ analysisData }) {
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
        <p style={{ color: 'var(--text-secondary)' }}>Calculating model parameters and O-notation complexities...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
        <AlertTriangle size={32} style={{ color: 'var(--danger)', marginBottom: '1rem' }} />
        <h3>Failed to Load Complexity Analytics</h3>
        <p style={{ color: 'var(--text-secondary)' }}>Please check your backend connection.</p>
      </div>
    );
  }

  const modelKeys = Object.keys(data);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1rem' }}>
      
      <div className="section-header">
        <Calculator size={22} style={{ color: 'var(--accent-purple)' }} />
        <h2>Complexity Analysis Center</h2>
      </div>

      <div style={{ 
        padding: '0.85rem 1rem', 
        background: 'rgba(37, 99, 235, 0.03)', 
        border: '1px solid rgba(37, 99, 235, 0.1)', 
        borderRadius: '10px', 
        fontSize: '0.82rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        color: 'var(--text-secondary)'
      }}>
        <Info size={16} style={{ color: 'var(--accent-purple)', flexShrink: 0 }} />
        <span>
          <strong>Zero Fake Logic Rule:</strong> The formulas and parameter counts below are computed mathematically using the dimensions of your uploaded dataset. Model accuracy/loss values are not displayed for architectures that are not actively trained.
        </span>
      </div>

      {/* Grid of 6 architectures */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem' }}>
        {modelKeys.map((key) => {
          const model = data[key];
          return (
            <div key={key} className="glass-card" style={{ background: '#ffffff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                  <h3 style={{ margin: 0, fontWeight: '700', fontSize: '1.1rem', color: 'var(--accent-purple)' }}>{model.name}</h3>
                  <span style={{ fontSize: '0.8rem', background: 'rgba(0,0,0,0.03)', padding: '2px 8px', borderRadius: '6px', fontWeight: '600' }}>
                    {model.parameter_count.toLocaleString()} parameters
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.82rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Memory footprint estimate:</span>
                    <strong style={{ fontFamily: 'var(--font-mono)' }}>{model.memory_estimate}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Graph Complexity Tier:</span>
                    <strong>{model.graph_complexity}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Scalability Assessment:</span>
                    <strong>{model.scalability}</strong>
                  </div>

                  {/* Training Complexity Box */}
                  <div style={{ background: 'rgba(0,0,0,0.015)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '10px' }}>
                    <span style={{ fontWeight: '700', color: 'var(--text-primary)', display: 'block', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>Training Complexity</span>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <code style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--accent-purple)', fontSize: '0.9rem' }}>
                        {model.training_complexity.formula}
                      </code>
                      <span style={{ background: 'rgba(37,99,235,0.08)', color: 'var(--accent-purple)', padding: '1px 6px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: '600' }}>
                        {model.training_complexity.class}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                      <strong>Variables:</strong> {model.training_complexity.variables}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {model.training_complexity.interpretation}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px', borderTop: '1px dashed var(--border-color)', paddingTop: '4px' }}>
                      <strong>Practical Impact:</strong> {model.training_complexity.practical_impact}
                    </div>
                  </div>

                  {/* Inference Complexity Box */}
                  <div style={{ background: 'rgba(0,0,0,0.015)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '10px' }}>
                    <span style={{ fontWeight: '700', color: 'var(--text-primary)', display: 'block', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>Inference Complexity</span>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <code style={{ fontFamily: 'var(--font-mono)', fontWeight: '700', color: 'var(--accent-cyan)', fontSize: '0.9rem' }}>
                        {model.inference_complexity.formula}
                      </code>
                      <span style={{ background: 'rgba(14,165,233,0.08)', color: 'var(--accent-cyan)', padding: '1px 6px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: '600' }}>
                        {model.inference_complexity.class}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {model.inference_complexity.interpretation}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px', borderTop: '1px dashed var(--border-color)', paddingTop: '4px' }}>
                      <strong>Practical Impact:</strong> {model.inference_complexity.practical_impact}
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ 
                marginTop: '1rem', 
                padding: '0.5rem 0.75rem', 
                background: 'rgba(0, 0, 0, 0.02)', 
                borderRadius: '8px', 
                fontSize: '0.8rem',
                display: 'flex',
                gap: '6px',
                alignItems: 'center'
              }}>
                <Cpu size={14} style={{ color: 'var(--accent-purple)' }} />
                <span>{model.suitability}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
