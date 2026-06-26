import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { AreaChart, Eye } from 'lucide-react';

export default function FeatureAnalysis({ data }) {
  const { detected_type, profile } = data;
  const { general_stats } = profile;
  
  // Tabular/Time series selection states
  const [selectedFeature, setSelectedFeature] = useState('');

  // Auto-select first feature
  useEffect(() => {
    if ((detected_type === 'Tabular' || detected_type === 'Time Series') && general_stats.column_types) {
      const cols = Object.keys(general_stats.column_types);
      if (cols.length > 0) {
        setSelectedFeature(cols[0]);
      }
    }
  }, [detected_type, general_stats]);

  // Render for Image datasets
  if (detected_type === 'Image') {
    const { resolution_distribution, mode_distribution } = profile;
    return (
      <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="card-title">
          <Eye size={18} />
          Image Properties Analysis
        </h3>
        
        <div className="image-grid">
          {/* Modes and Channels */}
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.75rem', color: 'var(--text-secondary)' }}>Color Modes</h4>
            <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '10px', padding: '1rem', border: '1px solid var(--border-color)' }}>
              {mode_distribution.map((m) => (
                <div className="stat-item" key={m.mode}>
                  <span className="stat-name">Mode: {m.mode}</span>
                  <span className="stat-value">{m.count} images</span>
                </div>
              ))}
              <div className="stat-item">
                <span className="stat-name">Min Resolution Width</span>
                <span className="stat-value">{general_stats.min_width} px</span>
              </div>
              <div className="stat-item">
                <span className="stat-name">Max Resolution Width</span>
                <span className="stat-value">{general_stats.max_width} px</span>
              </div>
              <div className="stat-item">
                <span className="stat-name">Min Resolution Height</span>
                <span className="stat-value">{general_stats.min_height} px</span>
              </div>
              <div className="stat-item">
                <span className="stat-name">Max Resolution Height</span>
                <span className="stat-value">{general_stats.max_height} px</span>
              </div>
            </div>
          </div>

          {/* Resolutions Bar Chart */}
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.75rem', color: 'var(--text-secondary)' }}>Resolution Frequencies</h4>
            <div style={{ height: '260px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={resolution_distribution} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                  <XAxis dataKey="resolution" stroke="#6b7280" style={{ fontSize: '0.7rem' }} angle={-25} textAnchor="end" height={50} />
                  <YAxis stroke="#6b7280" style={{ fontSize: '0.75rem' }} />
                  <Tooltip contentStyle={{ background: '#1f2937', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }} />
                  <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render for Text datasets
  if (detected_type === 'Text') {
    const { vocab_stats } = profile;
    return (
      <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
        <h3 className="card-title">
          <Eye size={18} />
          Text & Vocabulary Statistics
        </h3>
        
        <div className="image-grid">
          {/* Vocab metrics */}
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.75rem', color: 'var(--text-secondary)' }}>Lexical Metrics</h4>
            <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '10px', padding: '1rem', border: '1px solid var(--border-color)' }}>
              <div className="stat-item">
                <span className="stat-name">Total Words parsed</span>
                <span className="stat-value">{vocab_stats.total_words}</span>
              </div>
              <div className="stat-item">
                <span className="stat-name">Vocabulary Size</span>
                <span className="stat-value">{vocab_stats.vocab_size}</span>
              </div>
              <div className="stat-item">
                <span className="stat-name">Lexical Diversity</span>
                <span className="stat-value">{(vocab_stats.lexical_diversity * 100).toFixed(2)}%</span>
              </div>
              <div className="stat-item">
                <span className="stat-name">Shortest Record</span>
                <span className="stat-value">{general_stats.min_char_length} chars</span>
              </div>
              <div className="stat-item">
                <span className="stat-name">Longest Record</span>
                <span className="stat-value">{general_stats.max_char_length} chars</span>
              </div>
            </div>
          </div>

          {/* Word counts bar chart */}
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.75rem', color: 'var(--text-secondary)' }}>Top Words Frequencies</h4>
            <div style={{ height: '260px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={vocab_stats.top_words.slice(0, 15)} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                  <XAxis dataKey="word" stroke="#6b7280" style={{ fontSize: '0.7rem' }} angle={-25} textAnchor="end" height={45} />
                  <YAxis stroke="#6b7280" style={{ fontSize: '0.75rem' }} />
                  <Tooltip contentStyle={{ background: '#1f2937', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }} />
                  <Bar dataKey="count" fill="#ec4899" radius={[4, 4, 0, 0]} barSize={15} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render for Tabular / Time Series
  const colTypes = general_stats.column_types || {};
  const currentType = colTypes[selectedFeature];

  const renderFeatureDistribution = () => {
    if (currentType === 'Numerical') {
      const dist = profile.numerical_distributions[selectedFeature];
      if (!dist) return <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>No distribution data.</div>;

      return (
        <div className="feature-grid">
          {/* Numeric stats */}
          <div>
            <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Descriptive Statistics</h4>
            <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '10px', padding: '0.75rem 1rem', border: '1px solid var(--border-color)' }}>
              <div className="stat-item">
                <span className="stat-name">Mean</span>
                <span className="stat-value">{dist.mean !== null ? dist.mean.toFixed(4) : 'N/A'}</span>
              </div>
              <div className="stat-item">
                <span className="stat-name">Median</span>
                <span className="stat-value">{dist.median !== null ? dist.median.toFixed(4) : 'N/A'}</span>
              </div>
              <div className="stat-item">
                <span className="stat-name">Std Deviation</span>
                <span className="stat-value">{dist.std !== null ? dist.std.toFixed(4) : 'N/A'}</span>
              </div>
              <div className="stat-item">
                <span className="stat-name">Minimum</span>
                <span className="stat-value">{dist.min !== null ? dist.min.toFixed(4) : 'N/A'}</span>
              </div>
              <div className="stat-item">
                <span className="stat-name">Maximum</span>
                <span className="stat-value">{dist.max !== null ? dist.max.toFixed(4) : 'N/A'}</span>
              </div>
            </div>
          </div>
          {/* Histogram Chart */}
          <div>
            <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Value Distribution (Histogram)</h4>
            <div style={{ height: '220px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dist.histogram} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="bin_label" stroke="#6b7280" style={{ fontSize: '0.65rem' }} />
                  <YAxis stroke="#6b7280" style={{ fontSize: '0.75rem' }} />
                  <Tooltip contentStyle={{ background: '#1f2937', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }} />
                  <Bar dataKey="count" fill="url(#featureGradientBlue)" radius={[4, 4, 0, 0]} />
                  <defs>
                    <linearGradient id="featureGradientBlue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent-blue)" stopOpacity={0.8} />
                      <stop offset="100%" stopColor="var(--accent-cyan)" stopOpacity={0.8} />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      );
    } else {
      // Categorical, Boolean, Datetime, or Text column
      const dist = profile.categorical_distributions[selectedFeature];
      if (!dist) {
        return (
          <div style={{ padding: '2rem', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: '10px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Detailed categorical metrics or values log not available for {selectedFeature} (Type: {currentType}).
          </div>
        );
      }

      return (
        <div className="feature-grid">
          {/* Unique count list */}
          <div className="table-wrapper" style={{ maxHeight: '220px' }}>
            <table>
              <thead>
                <tr>
                  <th>Value</th>
                  <th>Count</th>
                  <th>Frequency</th>
                </tr>
              </thead>
              <tbody>
                {dist.map((item, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: '500', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={item.value}>
                      {item.value}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>{item.count}</td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>{item.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Category Bar Chart */}
          <div>
            <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Frequency Chart</h4>
            <div style={{ height: '220px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dist} margin={{ top: 10, right: 10, left: -20, bottom: 10 }}>
                  <XAxis dataKey="value" stroke="#6b7280" style={{ fontSize: '0.65rem' }} />
                  <YAxis stroke="#6b7280" style={{ fontSize: '0.75rem' }} />
                  <Tooltip contentStyle={{ background: '#1f2937', borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }} />
                  <Bar dataKey="count" fill="url(#featureGradientPurple)" radius={[4, 4, 0, 0]} barSize={20} />
                  <defs>
                    <linearGradient id="featureGradientPurple" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent-purple)" stopOpacity={0.8} />
                      <stop offset="100%" stopColor="var(--accent-pink)" stopOpacity={0.8} />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      );
    }
  };

  return (
    <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
      <div className="feature-selector-wrapper">
        <h3 className="card-title" style={{ margin: 0 }}>
          <AreaChart size={18} />
          Feature Analysis:
        </h3>
        <select 
          className="feature-dropdown" 
          value={selectedFeature} 
          onChange={(e) => setSelectedFeature(e.target.value)}
        >
          {Object.keys(colTypes).map(col => (
            <option key={col} value={col}>
              {col} ({colTypes[col]})
            </option>
          ))}
        </select>
      </div>

      {selectedFeature ? renderFeatureDistribution() : (
        <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Select a feature to display metrics.</div>
      )}
    </div>
  );
}
