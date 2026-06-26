import React from 'react';
import { Network } from 'lucide-react';

export default function ForwardPropPanel({ activations, architecture }) {
  if (!activations) {
    return (
      <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        No forward pass activation data. Run training to observe activations.
      </div>
    );
  }

  const { input = [], hidden = [], output = [] } = activations;

  const renderLayer = (name, values, colorVar) => {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
          {name} ({values.length})
        </span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '0.75rem', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: '8px', minWidth: '80px', alignItems: 'center' }}>
          {values.map((val, idx) => {
            // Map value [0, 1] to opacity color
            const intensity = Math.min(1, Math.max(0, val));
            const color = `rgba(${colorVar === 'cyan' ? '6, 182, 212' : colorVar === 'purple' ? '139, 92, 246' : '249, 115, 22'}, ${0.1 + intensity * 0.9})`;
            const textGlow = intensity > 0.5 ? `0 0 8px ${color}` : 'none';

            return (
              <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    backgroundColor: '#111827',
                    border: `2px solid ${color}`,
                    boxShadow: textGlow,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.65rem',
                    fontWeight: 700,
                    color: 'white',
                    transition: 'all 0.3s'
                  }}
                >
                  {val.toFixed(2)}
                </div>
                <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>
                  {name[0]}{idx + 1}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card-title">
        <Network size={20} />
        <span>Forward Pass — Activation Heatmap</span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'flex-start', gap: '1rem', flexGrow: 1, padding: '0.5rem' }}>
        {renderLayer('Input', input, 'cyan')}
        {hidden.length > 0 && renderLayer('Hidden', hidden, 'purple')}
        {renderLayer('Output', output, 'orange')}
      </div>
    </div>
  );
}
