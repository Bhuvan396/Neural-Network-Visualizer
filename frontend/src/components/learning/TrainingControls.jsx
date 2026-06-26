import React, { useState, useEffect } from 'react';
import { Sliders, RefreshCw, Play, Settings } from 'lucide-react';

export default function TrainingControls({ onTrain, onReset, isTraining, analysisData }) {
  const [architecture, setArchitecture] = useState('mlp');
  const [dataset, setDataset] = useState(analysisData ? 'custom' : 'xor');
  const [epochs, setEpochs] = useState(50);
  const [lr, setLr] = useState(0.1);
  const [batchSize, setBatchSize] = useState(4);
  const [nHidden, setNHidden] = useState(8);

  // Set default dataset if analysisData changes
  useEffect(() => {
    if (analysisData) {
      setDataset('custom');
    }
  }, [analysisData]);

  // Perceptron handles only binary classification, force binary dataset if perceptron is chosen
  useEffect(() => {
    if (architecture === 'perceptron') {
      if (dataset === 'iris3') {
        setDataset('iris2');
      }
    }
  }, [architecture, dataset]);


  const handleSubmit = (e) => {
    e.preventDefault();
    onTrain({
      architecture,
      dataset,
      epochs,
      lr,
      batch_size: batchSize,
      n_hidden: nHidden
    });
  };

  const isTrainable = architecture === 'perceptron' || architecture === 'mlp';

  return (
    <form onSubmit={handleSubmit} className="glass-card training-section" style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', width: '100%' }}>
      <div className="card-title" style={{ width: '100%', marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Settings size={20} />
          <span>Hyperparameter & Control Panel</span>
        </div>
        {!isTrainable && (
          <span className="struct-only-banner" style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', color: '#fbbf24', fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>
            Structural-Only Mode
          </span>
        )}
      </div>

      {/* Selectors Column */}
      <div style={{ flex: '1 1 250px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {/* Architecture */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Select Architecture:</label>
          <select
            value={architecture}
            onChange={(e) => setArchitecture(e.target.value)}
            disabled={isTraining}
            className="feature-dropdown"
            style={{ width: '100%', minWidth: 'unset' }}
          >
            <option value="perceptron">Perceptron (Trainable)</option>
            <option value="mlp">Multi-Layer Perceptron (Trainable)</option>
            <option value="cnn">CNN (Structural-Only)</option>
            <option value="rnn">RNN (Structural-Only)</option>
            <option value="lstm">LSTM (Structural-Only)</option>
            <option value="transformer">Transformer (Structural-Only)</option>
          </select>
        </div>

        {/* Dataset */}
        {isTrainable && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Dataset:</label>
            <select
              value={dataset}
              onChange={(e) => setDataset(e.target.value)}
              disabled={isTraining}
              className="feature-dropdown"
              style={{ width: '100%', minWidth: 'unset' }}
            >
              {analysisData && (
                <option value="custom">
                  Uploaded Dataset ({analysisData.general_stats?.rows || 0} samples)
                </option>
              )}
              <option value="xor">XOR logic (4 samples, 2 classes)</option>
              <option value="iris2">Iris binary (100 samples, 2 classes)</option>
              {architecture === 'mlp' && (
                <option value="iris3">Iris full (150 samples, 3 classes)</option>
              )}
            </select>
          </div>
        )}
      </div>

      {/* Trainable Hyperparameters Column */}
      {isTrainable ? (
        <div style={{ flex: '2 1 400px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1.25rem' }}>
          {/* Epochs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <label>Epochs:</label>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'white', fontWeight: 600 }}>{epochs}</span>
            </div>
            <input
              type="range"
              min="10"
              max="200"
              step="10"
              value={epochs}
              onChange={(e) => setEpochs(parseInt(e.target.value))}
              disabled={isTraining}
              className="epoch-slider"
              style={{ width: '100%' }}
            />
          </div>

          {/* Learning Rate */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <label>Learning Rate (lr):</label>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'white', fontWeight: 600 }}>{lr.toFixed(3)}</span>
            </div>
            <input
              type="range"
              min="0.001"
              max="0.5"
              step="0.001"
              value={lr}
              onChange={(e) => setLr(parseFloat(e.target.value))}
              disabled={isTraining}
              className="epoch-slider"
              style={{ width: '100%' }}
            />
          </div>

          {/* Batch Size */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <label>Batch Size:</label>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'white', fontWeight: 600 }}>{batchSize}</span>
            </div>
            <input
              type="range"
              min="1"
              max="32"
              step="1"
              value={batchSize}
              onChange={(e) => setBatchSize(parseInt(e.target.value))}
              disabled={isTraining}
              className="epoch-slider"
              style={{ width: '100%' }}
            />
          </div>

          {/* Hidden Units (only MLP) */}
          {architecture === 'mlp' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                <label>Hidden Layer Neurons:</label>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'white', fontWeight: 600 }}>{nHidden}</span>
              </div>
              <input
                type="range"
                min="4"
                max="32"
                step="1"
                value={nHidden}
                onChange={(e) => setNHidden(parseInt(e.target.value))}
                disabled={isTraining}
                className="epoch-slider"
                style={{ width: '100%' }}
              />
            </div>
          )}
        </div>
      ) : (
        <div style={{ flex: '2 1 400px', display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.01)', border: '1px dashed var(--border-color)', borderRadius: '10px', padding: '1rem' }}>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
            CNN, RNN, LSTM and Transformer are large-scale topologies. Actual learning is not computed to maintain system performance constraints. The system operates in **Structural Visualization Mode** containing nodes, execution sequence layers, and dependency graphs.
          </p>
        </div>
      )}

      {/* Buttons */}
      <div style={{ width: '100%', display: 'flex', gap: '1rem', justifyContent: 'flex-end', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
        <button
          type="button"
          onClick={onReset}
          disabled={isTraining}
          className="reset-btn"
          style={{ padding: '0.6rem 1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <RefreshCw size={14} />
          Reset Panel
        </button>

        <button
          type="submit"
          disabled={isTraining}
          className="upload-button"
          style={{ padding: '0.6rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Play size={14} />
          {isTraining ? 'Training...' : isTrainable ? 'Execute Learning Loop' : 'Apply Structural Layout'}
        </button>
      </div>
    </form>
  );
}
