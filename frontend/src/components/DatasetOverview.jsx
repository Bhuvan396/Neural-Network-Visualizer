import React from 'react';
import { Layers, HelpCircle, HardDrive } from 'lucide-react';

export default function DatasetOverview({ data }) {
  const { filename, detected_type, type_confidences, profile, file_size_kb } = data;
  const { general_stats } = profile;

  // Determine badge color for confidence bar
  const getProgressColor = (type) => {
    switch (type) {
      case 'Tabular': return 'linear-gradient(90deg, #8b5cf6, #3b82f6)';
      case 'Time Series': return 'linear-gradient(90deg, #06b6d4, #3b82f6)';
      case 'Text': return 'linear-gradient(90deg, #ec4899, #8b5cf6)';
      case 'Image': return 'linear-gradient(90deg, #10b981, #06b6d4)';
      default: return 'var(--accent-purple)';
    }
  };

  return (
    <div className="dashboard-grid-top">
      {/* KPI Cards Grid */}
      <div className="glass-card">
        <h3 className="card-title">
          <Layers size={18} />
          Dataset Overview: {filename}
        </h3>
        
        <div className="overview-kpis">
          {detected_type === 'Image' ? (
            <>
              <div className="kpi-card">
                <div className="kpi-label">Images Count</div>
                <div className="kpi-value">{general_stats.num_images}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Classes</div>
                <div className="kpi-value">{general_stats.num_classes}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Avg Resolution</div>
                <div className="kpi-value" style={{ fontSize: '1.25rem', paddingTop: '5px' }}>
                  {general_stats.avg_width} x {general_stats.avg_height}
                </div>
              </div>
            </>
          ) : detected_type === 'Text' ? (
            <>
              <div className="kpi-card">
                <div className="kpi-label">Text Lines</div>
                <div className="kpi-value">{general_stats.num_records}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Avg Character Len</div>
                <div className="kpi-value">{general_stats.avg_char_length}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Avg Word Count</div>
                <div className="kpi-value">{general_stats.avg_word_count}</div>
              </div>
            </>
          ) : (
            <>
              <div className="kpi-card">
                <div className="kpi-label">Row Count</div>
                <div className="kpi-value">{general_stats.num_rows}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Column Count</div>
                <div className="kpi-value">{general_stats.num_cols}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Features</div>
                <div className="kpi-value">{general_stats.num_features}</div>
              </div>
            </>
          )}

          <div className="kpi-card">
            <div className="kpi-label">File Size</div>
            <div className="kpi-value" style={{ fontSize: '1.4rem', paddingTop: '3px' }}>
              {file_size_kb > 1024 ? `${(file_size_kb / 1024).toFixed(2)} MB` : `${file_size_kb} KB`}
            </div>
          </div>
          
          <div className="kpi-card">
            <div className="kpi-label">Detected Type</div>
            <div className="kpi-type-badge">{detected_type}</div>
          </div>
        </div>

        {detected_type !== 'Image' && detected_type !== 'Text' && general_stats.target_column && (
          <div style={{ marginTop: '1.25rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>Target Label Column: </span>
            <code style={{ fontFamily: 'var(--font-mono)', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px' }}>
              {general_stats.target_column}
            </code>
          </div>
        )}
      </div>

      {/* Dataset Type Confidence Scores */}
      <div className="glass-card">
        <h3 className="card-title">
          <HelpCircle size={18} />
          Dataset Type Confidence
        </h3>
        
        <div className="confidence-list">
          {type_confidences.map((item) => (
            <div className="confidence-item" key={item.type}>
              <div className="confidence-header">
                <span className="confidence-label">{item.type}</span>
                <span className="confidence-val">{item.confidence}%</span>
              </div>
              <div className="progress-bar-bg">
                <div 
                  className="progress-bar-fill"
                  style={{ 
                    width: `${item.confidence}%`,
                    background: getProgressColor(item.type)
                  }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
