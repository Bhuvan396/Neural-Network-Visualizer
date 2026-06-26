import React, { useState, useEffect } from 'react';
import { Network, ArrowRight, ArrowDown, Info, HelpCircle } from 'lucide-react';

export default function ArchitectureMappingExplorer({ architecture, dataset, nHidden }) {
  const [mapping, setMapping] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState('');
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const fetchMapping = async () => {
      setLoading(true);
      try {
        const res = await fetch(`http://localhost:8000/api/graph/${architecture}/mapping?dataset=${dataset}&n_hidden=${nHidden}`);
        const data = await res.json();
        if (data.success && data.mapping) {
          setMapping(data.mapping);
          if (data.mapping.feature_names?.length > 0) {
            setSelectedFeature(data.mapping.feature_names[0]);
          }
        }
      } catch (err) {
        console.error('Failed to load mapping explorer', err);
      } finally {
        setLoading(false);
      }
    };
    fetchMapping();
  }, [architecture, dataset, nHidden]);

  if (loading || !mapping) {
    return (
      <div className="glass-card" style={{ padding: '1.5rem', opacity: 0.7 }}>
        <h4><Network size={18} /> Architecture Mapping Explorer</h4>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Loading representation trace mapping...</p>
      </div>
    );
  }

  const { feature_names, explorer_paths, architecture: activeArch } = mapping;
  const currentPath = explorer_paths?.find(p => p.feature === selectedFeature) || null;

  return (
    <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', border: '1px solid rgba(139, 92, 246, 0.25)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', marginBottom: '0.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Network size={20} style={{ color: 'var(--accent-purple)' }} />
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Architecture Mapping Explorer</h3>
        </div>
        <span style={{ fontSize: '0.72rem', background: 'rgba(139, 92, 246, 0.12)', color: '#c4b5fd', padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase', fontWeight: 600 }}>
          {activeArch}
        </span>
      </div>

      <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
        Understand how input variables propagate through the weights matrices and contribute to output predictions. Select a feature below:
      </p>

      {/* Feature Selector Pills */}
      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', maxExpandedHeight: '120px', overflowY: 'auto', paddingBottom: '4px' }}>
        {feature_names.map((name) => (
          <button
            key={name}
            onClick={() => { setSelectedFeature(name); setActiveStep(0); }}
            style={{
              background: selectedFeature === name ? 'linear-gradient(135deg, rgba(139, 92, 246, 0.25) 0%, rgba(59, 130, 246, 0.25) 100%)' : 'rgba(255, 255, 255, 0.02)',
              color: selectedFeature === name ? '#c4b5fd' : 'var(--text-secondary)',
              border: selectedFeature === name ? '1px solid rgba(139, 92, 246, 0.5)' : '1px solid var(--border-color)',
              padding: '4px 10px',
              borderRadius: '6px',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            {name}
          </button>
        ))}
      </div>

      {/* Tracing Visualizer */}
      {currentPath ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.5rem' }}>
          {currentPath.steps.map((step, idx) => (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div 
                onClick={() => setActiveStep(idx)}
                style={{
                  width: '100%',
                  background: activeStep === idx ? 'rgba(139, 92, 246, 0.06)' : 'rgba(0, 0, 0, 0.15)',
                  border: activeStep === idx ? '1px solid rgba(139, 92, 246, 0.45)' : '1px solid var(--border-color)',
                  borderRadius: '10px',
                  padding: '10px 14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  transition: 'all 0.2s ease'
                }}
              >
                <div style={{
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  background: activeStep === idx ? 'var(--accent-purple)' : 'rgba(255,255,255,0.06)',
                  color: activeStep === idx ? 'white' : 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.78rem',
                  fontWeight: 'bold',
                  flexShrink: 0
                }}>
                  {idx + 1}
                </div>
                <div style={{ flexGrow: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: activeStep === idx ? '#fff' : 'var(--text-primary)' }}>
                      {step.title}
                    </span>
                    {activeStep === idx && <span style={{ fontSize: '0.67rem', color: '#c4b5fd', fontWeight: 600 }}>Active Trace</span>}
                  </div>
                  <p style={{ fontSize: '0.74rem', color: activeStep === idx ? 'var(--text-secondary)' : 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
                    {step.description}
                  </p>
                </div>
              </div>
              
              {idx < currentPath.steps.length - 1 && (
                <ArrowDown size={16} style={{ color: activeStep === idx ? 'var(--accent-purple)' : 'rgba(255,255,255,0.15)', margin: '4px 0', transition: 'color 0.2s' }} />
              )}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
          No tracing path generated for selected feature.
        </div>
      )}
    </div>
  );
}
