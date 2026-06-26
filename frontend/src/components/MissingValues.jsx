import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { BarChart2 } from 'lucide-react';

export default function MissingValues({ data }) {
  const { detected_type, profile } = data;
  const { missing_analysis } = profile;

  // Only render for tabular or time-series datasets
  if (detected_type === 'Image' || detected_type === 'Text') {
    return null;
  }

  // Filter columns with missing values or just show top 10 if there are many
  const chartData = missing_analysis.map(col => ({
    name: col.column,
    percentage: col.missing_percentage,
    count: col.missing_count
  })).sort((a, b) => b.percentage - a.percentage);

  // Custom Tooltip for Recharts
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div style={{ background: '#1f2937', border: '1px solid rgba(255,255,255,0.1)', padding: '0.5rem 0.75rem', borderRadius: '6px' }}>
          <p style={{ fontWeight: '600', fontSize: '0.85rem', marginBottom: '0.25rem', color: '#fff' }}>{data.name}</p>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Missing Percentage: <span style={{ color: 'var(--accent-purple)', fontWeight: '600' }}>{data.percentage}%</span></p>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Missing Count: <span style={{ color: '#fff' }}>{data.count}</span></p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
      <h3 className="card-title">
        <BarChart2 size={18} />
        Missing Value Analysis
      </h3>

      <div className="missing-grid">
        {/* Missing Stats Table */}
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Column</th>
                <th>Type</th>
                <th>Missing Count</th>
                <th>Percentage</th>
              </tr>
            </thead>
            <tbody>
              {missing_analysis.map((col) => (
                <tr key={col.column}>
                  <td style={{ fontWeight: '500' }}>{col.column}</td>
                  <td>
                    <span style={{ fontSize: '0.75rem', padding: '0.15rem 0.4rem', borderRadius: '4px', background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}>
                      {col.type}
                    </span>
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{col.missing_count}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>
                    <span style={{ color: col.missing_percentage > 15 ? 'var(--danger)' : col.missing_percentage > 0 ? 'var(--warning)' : 'var(--success)' }}>
                      {col.missing_percentage}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Missing Percentage Bar Chart */}
        <div style={{ height: '290px', width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={chartData.slice(0, 10)} // display top 10 columns
              margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
            >
              <XAxis type="number" domain={[0, 100]} stroke="#6b7280" style={{ fontSize: '0.75rem' }} tickFormatter={(val) => `${val}%`} />
              <YAxis dataKey="name" type="category" stroke="#6b7280" style={{ fontSize: '0.75rem' }} width={80} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
              <Bar dataKey="percentage" fill="url(#missingGradient)" radius={[0, 4, 4, 0]} barSize={12}>
                {/* Gradient Definition */}
                <defs>
                  <linearGradient id="missingGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.8} />
                    <stop offset="100%" stopColor="#ec4899" stopOpacity={0.9} />
                  </linearGradient>
                </defs>
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
