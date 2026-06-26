import React, { useState } from 'react';
import { Activity, Plus, Minus } from 'lucide-react';

export default function CorrelationHeatmap({ data }) {
  const { detected_type, profile, heatmap_data } = data;
  const [hoveredCell, setHoveredCell] = useState(null);

  if (detected_type === 'Image' || detected_type === 'Text') {
    return null;
  }

  const { correlation_analysis, general_stats } = profile;
  const { column_types } = general_stats;
  
  // Extract only numerical columns
  const numericalCols = Object.keys(column_types).filter(
    col => column_types[col] === 'Numerical'
  );

  if (numericalCols.length < 2) {
    return (
      <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="card-title">
          <Activity size={18} />
          Correlation Analysis
        </h3>
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Correlation analysis requires at least 2 numerical features. Current dataset has {numericalCols.length}.
        </div>
      </div>
    );
  }

  const strongPos = correlation_analysis.strong_positive || [];
  const strongNeg = correlation_analysis.strong_negative || [];

  // Get color based on correlation coefficient
  const getCellColor = (val) => {
    if (val === null || val === undefined) return 'rgba(255, 255, 255, 0.02)';
    const absVal = Math.abs(val);
    if (val >= 0) {
      // Purple / Blue gradient
      return `rgba(139, 92, 246, ${absVal * 0.95 + 0.05})`;
    } else {
      // Orange / Amber gradient
      return `rgba(245, 158, 11, ${absVal * 0.95 + 0.05})`;
    }
  };

  const getTextColor = (val) => {
    if (val === null || val === undefined) return 'transparent';
    return Math.abs(val) > 0.4 ? '#ffffff' : 'rgba(255, 255, 255, 0.6)';
  };

  // Limit columns to prevent UI explosion (e.g. max 12)
  const displayCols = numericalCols.slice(0, 12);
  const totalCols = displayCols.length;

  return (
    <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
      <h3 className="card-title">
        <Activity size={18} />
        Correlation Heatmap (Pearson)
      </h3>

      <div className="heatmap-wrapper">
        <div className="heatmap-scroll-container">
          {/* Header Row */}
          <div 
            style={{ 
              display: 'grid', 
              gridTemplateColumns: `100px repeat(${totalCols}, 54px)`,
              gap: '4px',
              marginBottom: '4px'
            }}
          >
            <div></div> {/* Empty top-left cell */}
            {displayCols.map((col) => (
              <div 
                key={col} 
                className="heatmap-axis-label"
                style={{ 
                  textAlign: 'center',
                  fontSize: '0.75rem',
                  fontWeight: '600',
                  justifyContent: 'center',
                  wordBreak: 'break-all',
                  height: '35px',
                  lineHeight: '1.1'
                }}
                title={col}
              >
                {col.length > 8 ? `${col.slice(0, 7)}.` : col}
              </div>
            ))}
          </div>

          {/* Grid Rows */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {displayCols.map((rowCol) => (
              <div 
                key={rowCol} 
                style={{ 
                  display: 'grid', 
                  gridTemplateColumns: `100px repeat(${totalCols}, 54px)`,
                  gap: '4px'
                }}
              >
                {/* Row Header Label */}
                <div 
                  className="heatmap-axis-label heatmap-y-label"
                  style={{ fontWeight: '600', fontSize: '0.75rem' }}
                  title={rowCol}
                >
                  {rowCol.length > 10 ? `${rowCol.slice(0, 9)}.` : rowCol}
                </div>

                {/* Heatmap Cells */}
                {displayCols.map((colCol) => {
                  const corrRecord = heatmap_data.find(
                    item => (item.x === rowCol && item.y === colCol)
                  );
                  const val = corrRecord ? corrRecord.value : (rowCol === colCol ? 1.0 : 0.0);

                  return (
                    <div 
                      key={`${rowCol}-${colCol}`}
                      className="heatmap-cell"
                      style={{ 
                        background: getCellColor(val),
                        color: getTextColor(val),
                        fontSize: '0.7rem',
                        fontFamily: 'var(--font-mono)'
                      }}
                      onMouseEnter={() => setHoveredCell({ x: rowCol, y: colCol, val })}
                      onMouseLeave={() => setHoveredCell(null)}
                    >
                      {val !== null ? val.toFixed(2) : '-'}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Hover Info Tooltip Panel */}
      <div 
        style={{ 
          height: '40px', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          background: 'rgba(255,255,255,0.02)', 
          borderRadius: '8px', 
          marginTop: '1rem',
          fontSize: '0.85rem',
          color: hoveredCell ? 'var(--text-primary)' : 'var(--text-muted)',
          fontFamily: hoveredCell ? 'var(--font-mono)' : 'inherit'
        }}
      >
        {hoveredCell ? (
          <span>
            {hoveredCell.x} ↔ {hoveredCell.y} = <strong style={{ color: hoveredCell.val >= 0 ? '#a78bfa' : '#fbbf24' }}>{hoveredCell.val.toFixed(4)}</strong>
          </span>
        ) : (
          "Hover over a grid cell to see exact correlation value"
        )}
      </div>

      {/* Strong Correlations Details */}
      <div className="corr-list-grid">
        {/* Positive Correlations */}
        <div>
          <h4 style={{ fontSize: '0.9rem', color: '#a78bfa', fontWeight: '600', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <Plus size={15} /> Strong Positive Correlations (r ≥ 0.5)
          </h4>
          {strongPos.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No strong positive correlations found.</div>
          ) : (
            <div style={{ maxHeight: '180px', overflowY: 'auto', paddingRight: '4px' }}>
              {strongPos.slice(0, 10).map((p, idx) => (
                <div className="corr-pair corr-pair-pos" key={idx}>
                  <span className="corr-pair-name">{p.feature1} & {p.feature2}</span>
                  <span className="corr-pair-val" style={{ color: '#c4b5fd' }}>+{p.value.toFixed(3)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Negative Correlations */}
        <div>
          <h4 style={{ fontSize: '0.9rem', color: '#fbbf24', fontWeight: '600', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <Minus size={15} /> Strong Negative Correlations (r ≤ -0.5)
          </h4>
          {strongNeg.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No strong negative correlations found.</div>
          ) : (
            <div style={{ maxHeight: '180px', overflowY: 'auto', paddingRight: '4px' }}>
              {strongNeg.slice(0, 10).map((p, idx) => (
                <div className="corr-pair corr-pair-neg" key={idx}>
                  <span className="corr-pair-name">{p.feature1} & {p.feature2}</span>
                  <span className="corr-pair-val" style={{ color: '#fde047' }}>{p.value.toFixed(3)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
