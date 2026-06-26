import React, { useState, useEffect } from 'react';
import { Layers } from 'lucide-react';

export default function ArchitectureMappingPanel({ architecture, dataset, nHidden }) {
  const [mapping, setMapping] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchMapping = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`http://localhost:8000/api/graph/${architecture}/mapping?dataset=${dataset}&n_hidden=${nHidden}`);
        const data = await res.json();
        if (data.success) {
          setMapping(data.mapping);
        } else {
          setError(data.detail || 'Failed to fetch architecture mapping');
        }
      } catch (err) {
        setError('Failed to connect to backend mapping engine');
      } finally {
        setLoading(false);
      }
    };

    fetchMapping();
  }, [architecture, dataset, nHidden]);

  if (loading) {
    return (
      <div className="glass-card loading-state" style={{ padding: '1.5rem' }}>
        <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Layers size={18} /> Architecture Mapping Engine</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Computing feature routing map...</p>
      </div>
    );
  }

  if (error || !mapping) {
    return (
      <div className="glass-card error-state" style={{ padding: '1.5rem' }}>
        <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Layers size={18} /> Architecture Mapping Engine</h3>
        <p style={{ color: '#ef4444', fontSize: '0.85rem' }}>{error || 'No mapping data available'}</p>
      </div>
    );
  }

  return (
    <div className="glass-card architecture-mapping-panel" style={{ height: '100%', margin: 0, padding: '1.5rem' }}>
      <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', marginTop: 0 }}>
        <Layers size={18} style={{ color: 'var(--accent-purple)' }} />
        Feature-to-Layer Mapping Engine
      </h3>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <div className="stat-card" style={{ flex: 1, minWidth: '100px', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', padding: '0.75rem', borderRadius: '8px' }}>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Input Dim</span>
          <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#06b6d4' }}>{mapping.parameter_summary.input_dim}</div>
        </div>
        <div className="stat-card" style={{ flex: 1, minWidth: '100px', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', padding: '0.75rem', borderRadius: '8px' }}>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Model Capacity</span>
          <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'var(--accent-purple)' }}>{mapping.parameter_summary.formatted} params</div>
        </div>
        <div className="stat-card" style={{ flex: 1, minWidth: '100px', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', padding: '0.75rem', borderRadius: '8px' }}>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Output Dim</span>
          <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#f97316' }}>{mapping.parameter_summary.output_dim}</div>
        </div>
      </div>

      <div className="flow-container" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {mapping.layers.map((layer, idx) => (
          <div key={idx} style={{ display: 'flex', alignItems: 'stretch', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '32px' }}>
              <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'rgba(139, 92, 246, 0.2)', border: '1px solid var(--accent-purple)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 'bold' }}>
                L{layer.layer_index}
              </div>
              {idx < mapping.layers.length - 1 && (
                <div style={{ width: '2px', flex: 1, background: 'linear-gradient(to bottom, var(--accent-purple), transparent)', margin: '0.25rem 0' }}></div>
              )}
            </div>

            <div className="glass-card" style={{ flex: 1, padding: '0.85rem 1rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', margin: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                <span style={{ fontWeight: '600', fontSize: '0.85rem' }}>{layer.layer_name}</span>
                <span className={`badge-state pill-small`} style={{ fontSize: '0.7rem', background: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4', padding: '0.1rem 0.4rem', borderRadius: '4px' }}>
                  {layer.activation}
                </span>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0 0 0.5rem 0' }}>{layer.description}</p>
              
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                {layer.nodes.map((node, nIdx) => (
                  <span 
                    key={nIdx} 
                    style={{ 
                      fontSize: '0.7rem', 
                      background: node.feature ? 'rgba(6, 182, 212, 0.15)' : 'rgba(255,255,255,0.05)', 
                      color: node.feature ? '#22d3ee' : '#e2e8f0',
                      border: node.feature ? '1px solid rgba(6, 182, 212, 0.3)' : '1px solid rgba(255,255,255,0.1)',
                      padding: '0.15rem 0.4rem', 
                      borderRadius: '4px' 
                    }}
                  >
                    {node.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
