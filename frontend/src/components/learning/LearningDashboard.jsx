import React, { useState, useEffect } from 'react';
import TrainingControls from './TrainingControls';
import GraphCanvas from './GraphCanvas';
import AlgorithmPanel from './AlgorithmPanel';
import ForwardPropPanel from './ForwardPropPanel';
import BackpropPanel from './BackpropPanel';
import EpochChart from './EpochChart';
import WeightEvolutionPanel from './WeightEvolutionPanel';
import DPCachePanel from './DPCachePanel';
import MiniBatchPanel from './MiniBatchPanel';

// New explainability and structural analytics components
import ArchitectureMappingPanel from './ArchitectureMappingPanel';
import StructuralAnalyticsPanel from './StructuralAnalyticsPanel';
import FeatureImportancePanel from './FeatureImportancePanel';

// Section 5 and Section 9 new components
import ArchitectureMappingExplorer from './ArchitectureMappingExplorer';
import MetricAuditPanel from './MetricAuditPanel';

import { Play, Pause, SkipForward, AlertTriangle } from 'lucide-react';

export default function LearningDashboard({ analysisData }) {
  const [architecture, setArchitecture] = useState('mlp');
  const [dataset, setDataset] = useState(analysisData ? 'custom' : 'xor');
  const [nHidden, setNHidden] = useState(8);
  const [graphData, setGraphData] = useState(null);
  const [graphMode, setGraphMode] = useState('dataset'); // 'dataset' (primary) or 'architecture' (secondary)
  
  // Highlight traversal states
  const [highlightedNodes, setHighlightedNodes] = useState([]);
  const [highlightedEdges, setHighlightedEdges] = useState([]);

  // Training state
  const [isTraining, setIsTraining] = useState(false);
  const [trainingResult, setTrainingResult] = useState(null);
  const [currentEpochIdx, setCurrentEpochIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playIntervalId, setPlayIntervalId] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [structuralOnlyMsg, setStructuralOnlyMsg] = useState('');

  // Fetch initial graph data on mounting or switching architecture/dataset/graphMode
  useEffect(() => {
    fetchGraphData(architecture, dataset, graphMode);
    // Reset training states
    setTrainingResult(null);
    setCurrentEpochIdx(0);
    setIsPlaying(false);
    if (playIntervalId) {
      clearInterval(playIntervalId);
      setPlayIntervalId(null);
    }
  }, [architecture, dataset, graphMode]);


  // Clean interval on unmount
  useEffect(() => {
    return () => {
      if (playIntervalId) clearInterval(playIntervalId);
    };
  }, [playIntervalId]);

  const fetchGraphData = async (arch, currentDataset = dataset, mode = graphMode) => {
    setLoading(true);
    setError(null);
    setStructuralOnlyMsg('');
    try {
      if (mode === 'dataset') {
        const res = await fetch(`http://localhost:8000/api/graph/dataset/current`);
        const data = await res.json();
        if (data.success && data.graph) {
          setGraphData(data.graph);
        } else {
          // Fallback to architecture graph if dataset is not uploaded/cached yet
          setGraphMode('architecture');
          const archRes = await fetch(`http://localhost:8000/api/graph/${arch}?dataset=${currentDataset}&n_hidden=${nHidden}`);
          const archData = await archRes.json();
          if (archData.success) {
            setGraphData(archData.graph);
          } else {
            setError(archData.detail || 'Failed to fetch graph data');
          }
        }
      } else {
        const res = await fetch(`http://localhost:8000/api/graph/${arch}?dataset=${currentDataset}&n_hidden=${nHidden}`);
        const data = await res.json();
        if (data.success) {
          setGraphData(data.graph);
        } else {
          setError(data.detail || 'Failed to fetch graph data');
        }
      }
    } catch (err) {
      setError('Connection to backend failed');
    } finally {
      setLoading(false);
    }
  };

  const handleTrain = async (params) => {
    setArchitecture(params.architecture);
    setDataset(params.dataset);
    setNHidden(params.n_hidden);
    setIsTraining(true);
    setError(null);
    setStructuralOnlyMsg('');
    setTrainingResult(null);
    
    try {
      const res = await fetch('http://localhost:8000/api/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      });
      const data = await res.json();
      
      if (data.success) {
        if (data.structural_only) {
          setStructuralOnlyMsg(data.message);
          await fetchGraphData(params.architecture, params.dataset, graphMode);
        } else {
          setTrainingResult(data);
          setCurrentEpochIdx(0);
        }
      } else {
        setError(data.detail || 'Training failed');
      }
    } catch (err) {
      setError('Connection to training server failed');
    } finally {
      setIsTraining(false);
    }
  };

  const handleReset = () => {
    setTrainingResult(null);
    setCurrentEpochIdx(0);
    setIsPlaying(false);
    if (playIntervalId) {
      clearInterval(playIntervalId);
      setPlayIntervalId(null);
    }
    fetchGraphData(architecture, dataset, graphMode);
  };

  // Traversal highlighting from AlgorithmPanel
  const handleTraversalStepChange = ({ nodes, edges }) => {
    setHighlightedNodes(nodes);
    setHighlightedEdges(edges);
  };

  // Autoplay epoch snapshots
  const handlePlayToggle = () => {
    if (isPlaying) {
      if (playIntervalId) {
        clearInterval(playIntervalId);
        setPlayIntervalId(null);
      }
      setIsPlaying(false);
    } else {
      if (!trainingResult || trainingResult.epoch_snapshots.length === 0) return;
      setIsPlaying(true);
      const interval = setInterval(() => {
        setCurrentEpochIdx((prev) => {
          const nextIdx = prev + 1;
          if (nextIdx >= trainingResult.epoch_snapshots.length) {
            clearInterval(interval);
            setIsPlaying(false);
            return prev;
          }
          return nextIdx;
        });
      }, 600);
      setPlayIntervalId(interval);
    }
  };

  const handleStepForward = () => {
    if (!trainingResult) return;
    if (currentEpochIdx < trainingResult.epoch_snapshots.length - 1) {
      setCurrentEpochIdx(prev => prev + 1);
    }
  };

  const handleStepBackward = () => {
    if (currentEpochIdx > 0) {
      setCurrentEpochIdx(prev => prev - 1);
    }
  };

  // Extract variables for current selected epoch snapshot
  const currentSnapshot = trainingResult?.epoch_snapshots[currentEpochIdx] || null;
  const isTrainable = architecture === 'perceptron' || architecture === 'mlp';

  // Inject training weight changes into active graph layout display
  const getRenderGraphData = () => {
    if (!graphData) return null;
    if (!currentSnapshot || !currentSnapshot.weights_snapshot || graphMode === 'dataset') return graphData;

    const snapshot = currentSnapshot.weights_snapshot;
    const copiedGraph = JSON.parse(JSON.stringify(graphData));

    if (architecture === 'perceptron') {
      copiedGraph.edges.forEach((edge, idx) => {
        const edgeW = snapshot.edges.find(e => e.edge_index === idx);
        if (edgeW) {
          edge.weight = edgeW.weight;
        }
      });
    } else if (architecture === 'mlp') {
      copiedGraph.edges.forEach((edge) => {
        const w1Match = snapshot.W1?.edges?.find(e => `${snapshot.W1.layer}_${e.to_neuron}_${e.from_neuron}` === edge.id);
        const w2Match = snapshot.W2?.edges?.find(e => `${snapshot.W2.layer}_${e.to_neuron}_${e.from_neuron}` === edge.id);
        if (w1Match) edge.weight = w1Match.weight;
        if (w2Match) edge.weight = w2Match.weight;
      });
    }

    return copiedGraph;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Hyperparameter selector */}
      <TrainingControls
        onTrain={handleTrain}
        onReset={handleReset}
        isTraining={isTraining}
        analysisData={analysisData}
      />

      {/* Graph Canvas Mode Toggle Selector (Section 1 - Primary Dataset Graph) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', padding: '0.65rem 1.25rem', borderRadius: '10px', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Visualization Interface Mode</span>
          <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700 }}>Active Analysis Network Canvas</h4>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => setGraphMode('dataset')}
            className={`tab-button ${graphMode === 'dataset' ? 'active' : ''}`}
            style={{
              padding: '0.4rem 1rem',
              borderRadius: '6px',
              border: 'none',
              background: graphMode === 'dataset' ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.04)',
              color: graphMode === 'dataset' ? 'black' : 'white',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.78rem',
              boxShadow: graphMode === 'dataset' ? '0 0 12px rgba(6, 182, 212, 0.4)' : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            🕸️ Dataset Graph (Primary)
          </button>
          <button
            onClick={() => setGraphMode('architecture')}
            className={`tab-button ${graphMode === 'architecture' ? 'active' : ''}`}
            style={{
              padding: '0.4rem 1rem',
              borderRadius: '6px',
              border: 'none',
              background: graphMode === 'architecture' ? 'var(--accent-purple)' : 'rgba(255,255,255,0.04)',
              color: 'white',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.78rem',
              boxShadow: graphMode === 'architecture' ? '0 0 12px rgba(139, 92, 246, 0.4)' : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            🔲 Architecture Graph (Secondary)
          </button>
        </div>
      </div>

      {/* Explainability & Analytics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        <ArchitectureMappingPanel
          architecture={architecture}
          dataset={dataset}
          nHidden={nHidden}
        />
        <StructuralAnalyticsPanel
          architecture={architecture}
          dataset={dataset}
          nSamples={trainingResult ? trainingResult.dataset_stats?.n_samples : (analysisData ? analysisData.general_stats?.rows : 150)}
        />
      </div>

      {/* New Interactive Tracers & Audits row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        <ArchitectureMappingExplorer
          architecture={architecture}
          dataset={dataset}
          nHidden={nHidden}
        />
        <MetricAuditPanel
          metricAudit={trainingResult?.metric_audit || analysisData?.metric_audit}
          datasetName={dataset}
        />
      </div>

      {error && (
        <div className="error-banner">
          <AlertTriangle />
          <span>{error}</span>
        </div>
      )}

      {structuralOnlyMsg && (
        <div className="alert-item pill-medium" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', color: '#fbbf24', padding: '0.85rem', borderRadius: '10px' }}>
          <AlertTriangle />
          <span>{structuralOnlyMsg}</span>
        </div>
      )}

      {/* Epoch scrubber control if training result loaded */}
      {trainingResult && !structuralOnlyMsg && (
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', border: '1px solid var(--accent-purple)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Epoch Scrubbing Timeline</span>
              <h4 style={{ margin: 0 }}>Visualizing Epoch: {currentEpochIdx + 1} / {trainingResult.epoch_snapshots.length}</h4>
            </div>

            {/* Play controls */}
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button
                onClick={handleStepBackward}
                disabled={currentEpochIdx <= 0 || isPlaying}
                style={{ padding: '0.4rem 0.8rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'transparent', color: 'white', cursor: 'pointer' }}
              >
                Prev Epoch
              </button>
              <button
                onClick={handlePlayToggle}
                className="upload-button"
                style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', padding: '0.4rem 1rem' }}
              >
                {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                {isPlaying ? 'Pause' : 'Play Epochs'}
              </button>
              <button
                onClick={handleStepForward}
                disabled={currentEpochIdx >= trainingResult.epoch_snapshots.length - 1 || isPlaying}
                style={{ padding: '0.4rem 0.8rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'transparent', color: 'white', cursor: 'pointer' }}
              >
                Next Epoch
              </button>
            </div>
          </div>

          {/* Scrubbing slider */}
          <input
            type="range"
            min="0"
            max={trainingResult.epoch_snapshots.length - 1}
            value={currentEpochIdx}
            onChange={(e) => {
              if (isPlaying) {
                if (playIntervalId) clearInterval(playIntervalId);
                setIsPlaying(false);
              }
              setCurrentEpochIdx(parseInt(e.target.value));
            }}
            className="epoch-slider"
            style={{ width: '100%', cursor: 'pointer' }}
          />
        </div>
      )}

      {/* Main dashboard grid */}
      <div className="dashboard-grid-top">
        {/* Graph rendering canvas */}
        <GraphCanvas
          graphData={getRenderGraphData()}
          highlightedNodes={highlightedNodes}
          highlightedEdges={highlightedEdges}
          weightMode={!!currentSnapshot && graphMode === 'architecture'}
        />

        {/* Custom DAA traversals */}
        <AlgorithmPanel
          architecture={architecture}
          graphData={graphData}
          graphType={graphMode}
          onStepChange={handleTraversalStepChange}
        />
      </div>

      {/* Activations row */}
      {isTrainable && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
          <ForwardPropPanel
            activations={currentSnapshot?.activations}
            architecture={architecture}
          />
          <BackpropPanel
            cacheStats={currentSnapshot?.cache_stats}
          />
        </div>
      )}

      {/* Trailing charts and matrices */}
      {trainingResult && !structuralOnlyMsg && (
        <>
          <EpochChart metrics={trainingResult.metrics} />

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
            <FeatureImportancePanel
              featureImportance={currentSnapshot?.feature_importance}
              featureNames={trainingResult?.feature_names || []}
            />
            <WeightEvolutionPanel
              weightsSnapshot={currentSnapshot?.weights_snapshot}
              architecture={architecture}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
            <DPCachePanel cacheStats={currentSnapshot?.cache_stats} />
            <MiniBatchPanel batchPartition={currentSnapshot?.batch_stats} />
          </div>
        </>
      )}
    </div>
  );
}
