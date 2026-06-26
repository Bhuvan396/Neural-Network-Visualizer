import React from 'react';
import { ShieldCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function QualityReport({ data }) {
  const { report, profile } = data;
  const { quality_report } = profile;
  const { executive_summary, alerts } = report;

  const getSeverityBadgeClass = (severity) => {
    switch (severity) {
      case 'High': return 'badge-high';
      case 'Medium': return 'badge-medium';
      case 'Low': return 'badge-low';
      default: return 'badge-low';
    }
  };

  const getSeverityPillClass = (severity) => {
    switch (severity) {
      case 'High': return 'pill-high';
      case 'Medium': return 'pill-medium';
      case 'Low': return 'pill-low';
      default: return 'pill-low';
    }
  };

  return (
    <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
      <h3 className="card-title">
        <ShieldCheck size={18} />
        Dataset Quality & Summary Report
      </h3>

      <div style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: '1.6' }}>
        {executive_summary}
      </div>

      {/* Quality Badge Grid */}
      <div className="quality-badges">
        <div className={`q-badge-card ${getSeverityBadgeClass(quality_report.missing_severity)}`}>
          <div className="q-badge-title">Missing Severity</div>
          <div className="q-badge-value">
            {quality_report.missing_severity} ({quality_report.missing_percentage}%)
          </div>
        </div>

        <div className={`q-badge-card ${getSeverityBadgeClass(
          quality_report.imbalance_severity === 'Balanced' ? 'Low' : 
          quality_report.imbalance_severity === 'Slightly Imbalanced' ? 'Medium' : 
          quality_report.imbalance_severity === 'Severely Imbalanced' ? 'High' : 'Low'
        )}`}>
          <div className="q-badge-title">Target Imbalance</div>
          <div className="q-badge-value">
            {quality_report.imbalance_severity || 'N/A'}
          </div>
        </div>

        <div className={`q-badge-card ${getSeverityBadgeClass(quality_report.sparsity_level)}`}>
          <div className="q-badge-title">Sparsity Level</div>
          <div className="q-badge-value">
            {quality_report.sparsity_level} ({quality_report.sparsity_percentage}%)
          </div>
        </div>
      </div>

      {/* Alert Feed */}
      <h4 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
        <AlertTriangle size={15} style={{ color: alerts.length > 0 ? 'var(--warning)' : 'var(--success)' }} />
        Quality Feed ({alerts.length} Warnings)
      </h4>

      {alerts.length === 0 ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--success)', fontSize: '0.9rem', padding: '0.75rem', background: 'rgba(16, 185, 129, 0.05)', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.15)' }}>
          <CheckCircle2 size={16} />
          <span>No quality concerns detected. The dataset structure looks clean and complete!</span>
        </div>
      ) : (
        <div className="alerts-list">
          {alerts.map((alert, index) => (
            <div className="alert-item" key={index}>
              <span className={`alert-severity-pill ${getSeverityPillClass(alert.severity)}`}>
                {alert.severity}
              </span>
              <span className="alert-category">{alert.category}</span>
              {alert.column && (
                <code style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', background: 'rgba(255,255,255,0.05)', padding: '2px 4px', borderRadius: '3px' }}>
                  {alert.column}
                </code>
              )}
              <span className="alert-message">{alert.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
