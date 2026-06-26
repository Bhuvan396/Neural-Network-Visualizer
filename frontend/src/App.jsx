import React, { useState, useEffect } from 'react';
import { 
  Database, Network, Award, Map, Activity, 
  TrendingUp, Zap, Calculator, Layers, Cpu, Grid, 
  HelpCircle, Presentation, Download, RefreshCw, Play, Pause,
  CheckCircle, Home, ArrowRight, BarChart3, Brain, Sparkles,
  Upload, GitBranch, FlaskConical
} from 'lucide-react';

// Import custom components
import DatasetUpload from './components/DatasetUpload';
import DatasetOverview from './components/DatasetOverview';
import QualityReport from './components/QualityReport';
import MissingValues from './components/MissingValues';
import FeatureAnalysis from './components/FeatureAnalysis';
import CorrelationHeatmap from './components/CorrelationHeatmap';
import RecommendationDashboard from './components/RecommendationDashboard';
import DatasetKnowledgeGraphDashboard from './components/DatasetKnowledgeGraphDashboard';

// Learning components
import TrainingControls from './components/learning/TrainingControls';
import GraphCanvas from './components/learning/GraphCanvas';
import AlgorithmPanel from './components/learning/AlgorithmPanel';
import ForwardPropPanel from './components/learning/ForwardPropPanel';
import BackpropPanel from './components/learning/BackpropPanel';
import EpochChart from './components/learning/EpochChart';
import WeightEvolutionPanel from './components/learning/WeightEvolutionPanel';
import DPCachePanel from './components/learning/DPCachePanel';
import MiniBatchPanel from './components/learning/MiniBatchPanel';
import FeatureImportancePanel from './components/learning/FeatureImportancePanel';
import ArchitectureMappingPanel from './components/learning/ArchitectureMappingPanel';
import StructuralAnalyticsPanel from './components/learning/StructuralAnalyticsPanel';
import ArchitectureMappingExplorer from './components/learning/ArchitectureMappingExplorer';
import MetricAuditPanel from './components/learning/MetricAuditPanel';

// New dashboard sections
import OptimizerIntelligenceCenter from './components/learning/OptimizerIntelligenceCenter';
import ComplexityAnalysisCenter from './components/learning/ComplexityAnalysisCenter';
import ArchitectureDiagnosticsCenter from './components/learning/ArchitectureDiagnosticsCenter';
import ProjectDefenseCenter from './components/learning/ProjectDefenseCenter';
import ExplainabilityCenter from './components/learning/ExplainabilityCenter';
import FinalReportCenter from './components/learning/FinalReportCenter';

import './App.css';

// ═══════════════════════════════════════════════════════════════════════════
// HOME PAGE COMPONENT
// ═══════════════════════════════════════════════════════════════════════════
function HomePage({ analysisData, onNavigate }) {
  const dashboardSections = [
    {
      id: 'dataset_upload',
      title: 'Upload Dataset',
      desc: 'Upload CSV, TXT, or ZIP files for automated profiling and analysis.',
      icon: <Upload size={18} />,
      accent: '#6366f1',
      bg: 'rgba(99,102,241,0.08)',
      tag: 'Start Here',
      tagColor: '#6366f1',
      tagBg: 'rgba(99,102,241,0.08)',
      alwaysEnabled: true,
    },
    {
      id: 'dataset_intelligence',
      title: 'Dataset Intelligence',
      desc: 'Feature statistics, quality report, missing values, and correlation heatmaps.',
      icon: <BarChart3 size={18} />,
      accent: '#3b82f6',
      bg: 'rgba(59,130,246,0.08)',
      tag: 'Analysis',
      tagColor: '#3b82f6',
      tagBg: 'rgba(59,130,246,0.08)',
    },
    {
      id: 'dataset_graph',
      title: 'Knowledge Graph',
      desc: 'Interactive graph with BFS, DFS, and Topological Sort traversals.',
      icon: <Network size={18} />,
      accent: '#06b6d4',
      bg: 'rgba(6,182,212,0.08)',
      tag: 'DAA Core',
      tagColor: '#06b6d4',
      tagBg: 'rgba(6,182,212,0.08)',
    },
    {
      id: 'recommendation_center',
      title: 'Architecture Recommendations',
      desc: 'Ranked neural architecture suggestions using heap-based scoring.',
      icon: <Award size={18} />,
      accent: '#f59e0b',
      bg: 'rgba(245,158,11,0.08)',
      tag: 'AI Advisor',
      tagColor: '#f59e0b',
      tagBg: 'rgba(245,158,11,0.08)',
    },
    {
      id: 'mapping_explorer',
      title: 'Architecture Mapping',
      desc: 'Explore how features map to neural network inputs and layers.',
      icon: <Map size={18} />,
      accent: '#8b5cf6',
      bg: 'rgba(139,92,246,0.08)',
      tag: 'Visualization',
      tagColor: '#8b5cf6',
      tagBg: 'rgba(139,92,246,0.08)',
    },
    {
      id: 'learning_studio',
      title: 'Learning Evolution Studio',
      desc: 'Train Perceptron or MLP live and watch weight evolution epoch by epoch.',
      icon: <Activity size={18} />,
      accent: '#10b981',
      bg: 'rgba(16,185,129,0.08)',
      tag: 'Training',
      tagColor: '#10b981',
      tagBg: 'rgba(16,185,129,0.08)',
    },
    {
      id: 'feature_importance',
      title: 'Feature Importance',
      desc: 'Track how feature weights evolve during training across epochs.',
      icon: <TrendingUp size={18} />,
      accent: '#ec4899',
      bg: 'rgba(236,72,153,0.08)',
      tag: 'Insights',
      tagColor: '#ec4899',
      tagBg: 'rgba(236,72,153,0.08)',
    },
    {
      id: 'optimizer_center',
      title: 'Optimizer Intelligence',
      desc: 'Compare GD, SGD, and Mini-Batch suitability for your dataset.',
      icon: <Zap size={18} />,
      accent: '#f97316',
      bg: 'rgba(249,115,22,0.08)',
      tag: 'Optimizer',
      tagColor: '#f97316',
      tagBg: 'rgba(249,115,22,0.08)',
      alwaysEnabled: true,
    },
    {
      id: 'complexity_center',
      title: 'Complexity Analysis',
      desc: 'O-notation training and inference complexity for each architecture.',
      icon: <Calculator size={18} />,
      accent: '#14b8a6',
      bg: 'rgba(20,184,166,0.08)',
      tag: 'Complexity',
      tagColor: '#14b8a6',
      tagBg: 'rgba(20,184,166,0.08)',
      alwaysEnabled: true,
    },
    {
      id: 'diagnostics_center',
      title: 'Architecture Diagnostics',
      desc: 'Structural parameter analysis and bottleneck detection.',
      icon: <Layers size={18} />,
      accent: '#6366f1',
      bg: 'rgba(99,102,241,0.08)',
      tag: 'Diagnostics',
      tagColor: '#6366f1',
      tagBg: 'rgba(99,102,241,0.08)',
      alwaysEnabled: true,
    },
    {
      id: 'dp_monitor',
      title: 'DP Optimization Monitor',
      desc: 'Dynamic Programming cache hit/miss analysis during training.',
      icon: <Cpu size={18} />,
      accent: '#0ea5e9',
      bg: 'rgba(14,165,233,0.08)',
      tag: 'DP Cache',
      tagColor: '#0ea5e9',
      tagBg: 'rgba(14,165,233,0.08)',
    },
    {
      id: 'minibatch_center',
      title: 'Mini-Batch Analysis',
      desc: 'Batch partitioning strategy and convergence statistics.',
      icon: <Grid size={18} />,
      accent: '#8b5cf6',
      bg: 'rgba(139,92,246,0.08)',
      tag: 'Batching',
      tagColor: '#8b5cf6',
      tagBg: 'rgba(139,92,246,0.08)',
    },
    {
      id: 'explainability_center',
      title: 'Explainability Center',
      desc: 'Understand every decision and metric with algorithmic explanations.',
      icon: <HelpCircle size={18} />,
      accent: '#06b6d4',
      bg: 'rgba(6,182,212,0.08)',
      tag: 'XAI',
      tagColor: '#06b6d4',
      tagBg: 'rgba(6,182,212,0.08)',
      alwaysEnabled: true,
    },
    {
      id: 'project_defense',
      title: 'Project Defense',
      desc: 'Auto-generated presentation slides for academic project defense.',
      icon: <Presentation size={18} />,
      accent: '#f43f5e',
      bg: 'rgba(244,63,94,0.08)',
      tag: 'Defense',
      tagColor: '#f43f5e',
      tagBg: 'rgba(244,63,94,0.08)',
      alwaysEnabled: true,
    },
    {
      id: 'final_report',
      title: 'Final Report',
      desc: 'Comprehensive downloadable report with all metrics and analysis.',
      icon: <Download size={18} />,
      accent: '#10b981',
      bg: 'rgba(16,185,129,0.08)',
      tag: 'Export',
      tagColor: '#10b981',
      tagBg: 'rgba(16,185,129,0.08)',
      alwaysEnabled: true,
    },
  ];

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-mesh" />
        
        <div className="hero-badge">
          <Sparkles size={13} />
          DAA-Powered Intelligence Platform
        </div>

        <h1 className="hero-title">
          Explainable Dataset Intelligence & Neural Architecture Analysis
        </h1>
        
        <p className="hero-subtitle">
          Upload any dataset and get instant profiling, knowledge graph traversals, 
          architecture recommendations, live training visualization, and full explainability — 
          all powered by core DAA algorithms.
        </p>

        <div className="hero-actions">
          <button 
            className="hero-cta hero-cta-primary"
            onClick={() => onNavigate('dataset_upload')}
          >
            <Upload size={16} />
            Upload Dataset
          </button>
          <button 
            className="hero-cta hero-cta-secondary"
            onClick={() => onNavigate('explainability_center')}
          >
            <FlaskConical size={16} />
            Explore Platform
          </button>
        </div>

        <div className="hero-stats">
          <div className="hero-stat">
            <div className="hero-stat-value">15</div>
            <div className="hero-stat-label">Dashboard Modules</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-value">6</div>
            <div className="hero-stat-label">DAA Algorithms</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-value">5</div>
            <div className="hero-stat-label">Neural Architectures</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-value">100%</div>
            <div className="hero-stat-label">Explainable</div>
          </div>
        </div>
      </section>

      {/* Dashboard Cards */}
      <section className="dashboard-cards-section">
        <h2 className="dashboard-cards-title">Dashboard Modules</h2>
        <p className="dashboard-cards-subtitle">
          {analysisData 
            ? `Analyzing: ${analysisData.filename} — All modules unlocked`
            : 'Upload a dataset to unlock all analysis modules'}
        </p>

        <div className="dashboard-cards-grid">
          {dashboardSections.map(section => {
            const isDisabled = !section.alwaysEnabled && !analysisData;
            return (
              <div
                key={section.id}
                className={`dashboard-card ${isDisabled ? 'disabled' : ''}`}
                style={{ '--card-accent': section.accent }}
                onClick={() => !isDisabled && onNavigate(section.id)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div 
                    className="dashboard-card-icon"
                    style={{ background: section.bg, color: section.accent }}
                  >
                    {section.icon}
                  </div>
                  <div>
                    <div className="dashboard-card-title">{section.title}</div>
                    <div className="dashboard-card-tag" style={{ color: section.tagColor, background: section.tagBg }}>
                      {section.tag}
                    </div>
                  </div>
                </div>
                <div className="dashboard-card-desc">{section.desc}</div>
                {!isDisabled && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.72rem', fontWeight: 600, color: section.accent, marginTop: 'auto' }}>
                    Open Module <ArrowRight size={12} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════════════════
export default function App() {
  const [analysisData, setAnalysisData] = useState(null);
  const [activeTab, setActiveTab] = useState('home');

  // Shared training states
  const [architecture, setArchitecture] = useState('mlp');
  const [dataset, setDataset] = useState('xor');
  const [nHidden, setNHidden] = useState(8);
  const [graphData, setGraphData] = useState(null);
  const [graphMode, setGraphMode] = useState('dataset');
  const [highlightedNodes, setHighlightedNodes] = useState([]);
  const [highlightedEdges, setHighlightedEdges] = useState([]);

  // Training execution states
  const [isTraining, setIsTraining] = useState(false);
  const [trainingResult, setTrainingResult] = useState(null);
  const [currentEpochIdx, setCurrentEpochIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playIntervalId, setPlayIntervalId] = useState(null);
  const [error, setError] = useState(null);
  const [structuralOnlyMsg, setStructuralOnlyMsg] = useState('');

  // Fetch graph whenever architecture, dataset, or mode switches
  useEffect(() => {
    if (analysisData) {
      fetchGraphData(architecture, dataset, graphMode);
      setTrainingResult(null);
      setCurrentEpochIdx(0);
      setIsPlaying(false);
      if (playIntervalId) {
        clearInterval(playIntervalId);
        setPlayIntervalId(null);
      }
    }
  }, [architecture, dataset, graphMode, analysisData]);

  // Clean interval on unmount
  useEffect(() => {
    return () => {
      if (playIntervalId) clearInterval(playIntervalId);
    };
  }, [playIntervalId]);

  const fetchGraphData = async (arch, currentDataset = dataset, mode = graphMode) => {
    try {
      if (mode === 'dataset') {
        const res = await fetch(`http://localhost:8000/api/graph/dataset/current`);
        const data = await res.json();
        if (data.success && data.graph) {
          setGraphData(data.graph);
        } else {
          setGraphMode('architecture');
        }
      } else {
        const res = await fetch(`http://localhost:8000/api/graph/${arch}?dataset=${currentDataset}&n_hidden=${nHidden}`);
        const data = await res.json();
        if (data.success) {
          setGraphData(data.graph);
        }
      }
    } catch (err) {
      console.error("Failed to fetch graph data", err);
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

  const handleResetTraining = () => {
    setTrainingResult(null);
    setCurrentEpochIdx(0);
    setIsPlaying(false);
    if (playIntervalId) {
      clearInterval(playIntervalId);
      setPlayIntervalId(null);
    }
    fetchGraphData(architecture, dataset, graphMode);
  };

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

  const getRenderGraphData = () => {
    if (!graphData) return null;
    const currentSnapshot = trainingResult?.epoch_snapshots[currentEpochIdx] || null;
    if (!currentSnapshot || !currentSnapshot.weights_snapshot || graphMode === 'dataset') return graphData;

    const snapshot = currentSnapshot.weights_snapshot;
    const copiedGraph = JSON.parse(JSON.stringify(graphData));

    if (architecture === 'perceptron') {
      copiedGraph.edges.forEach((edge, idx) => {
        const edgeW = snapshot.edges?.find(e => e.edge_index === idx);
        if (edgeW) edge.weight = edgeW.weight;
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

  const handleAnalysisComplete = (data) => {
    setAnalysisData(data);
    setDataset('custom');
    setActiveTab('dataset_intelligence');
  };

  const handleResetAll = () => {
    setAnalysisData(null);
    setTrainingResult(null);
    setGraphData(null);
    setActiveTab('home');
  };

  const currentSnapshot = trainingResult?.epoch_snapshots[currentEpochIdx] || null;

  // Navigation links for top bar
  const navLinks = [
    { id: 'home', label: 'Home', icon: <Home size={14} /> },
    { id: 'dataset_upload', label: 'Upload', icon: <Upload size={14} /> },
    { id: 'dataset_intelligence', label: 'Intelligence', icon: <Database size={14} />, requiresData: true },
    { id: 'dataset_graph', label: 'Graph', icon: <Network size={14} />, requiresData: true },
    { id: 'recommendation_center', label: 'Recommend', icon: <Award size={14} />, requiresData: true },
    { id: 'mapping_explorer', label: 'Mapping', icon: <Map size={14} />, requiresData: true },
    { id: 'learning_studio', label: 'Training', icon: <Activity size={14} />, requiresData: true },
    { id: 'feature_importance', label: 'Features', icon: <TrendingUp size={14} />, requiresData: true },
    { id: 'optimizer_center', label: 'Optimizer', icon: <Zap size={14} /> },
    { id: 'complexity_center', label: 'Complexity', icon: <Calculator size={14} /> },
    { id: 'diagnostics_center', label: 'Diagnostics', icon: <Layers size={14} /> },
    { id: 'dp_monitor', label: 'DP Cache', icon: <Cpu size={14} />, requiresData: true },
    { id: 'minibatch_center', label: 'Batching', icon: <Grid size={14} />, requiresData: true },
    { id: 'explainability_center', label: 'XAI', icon: <HelpCircle size={14} /> },
    { id: 'project_defense', label: 'Defense', icon: <Presentation size={14} /> },
    { id: 'final_report', label: 'Report', icon: <Download size={14} /> },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* ─── Top Navigation Bar ──────────────────────────────────────────── */}
      <nav className="top-nav">
        <div className="nav-brand" onClick={() => setActiveTab('home')}>
          <div className="nav-brand-icon">
            <Brain size={18} />
          </div>
          <div>
            <div className="nav-brand-text">Research Lab</div>
            <div className="nav-brand-sub">DAA Platform</div>
          </div>
        </div>

        <div className="nav-divider" />

        <div className="nav-links">
          {navLinks.map(link => {
            const isDisabled = link.requiresData && !analysisData;
            return (
              <button
                key={link.id}
                disabled={isDisabled}
                onClick={() => setActiveTab(link.id)}
                className={`nav-link ${activeTab === link.id ? 'active' : ''}`}
              >
                {link.icon}
                <span>{link.label}</span>
              </button>
            );
          })}
        </div>

        <div className="nav-actions">
          {analysisData && (
            <div className="nav-status-pill">
              <div className="nav-status-dot" />
              {analysisData.filename}
            </div>
          )}
          {analysisData && (
            <button className="reset-btn" onClick={handleResetAll}>
              <RefreshCw size={12} />
              Reset
            </button>
          )}
        </div>
      </nav>

      {/* ─── Page Content ────────────────────────────────────────────────── */}
      <div className="page-container">
        {/* Home Page */}
        {activeTab === 'home' && (
          <HomePage analysisData={analysisData} onNavigate={setActiveTab} />
        )}

        {/* Dataset Upload */}
        {activeTab === 'dataset_upload' && (
          <div className="page-content">
            {analysisData ? (
              <div className="glass-card" style={{ background: '#ffffff', textAlign: 'center', padding: '3rem' }}>
                <CheckCircle size={48} style={{ color: 'var(--success)', marginBottom: '1rem' }} />
                <h3>Dataset Successfully Loaded</h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                  Currently analyzing: <strong>{analysisData.filename}</strong> ({analysisData.detected_type})
                </p>
                <button onClick={() => setActiveTab('dataset_intelligence')} className="upload-button">
                  Open Dataset Intelligence Center
                </button>
              </div>
            ) : (
              <DatasetUpload onAnalysisComplete={handleAnalysisComplete} />
            )}
          </div>
        )}

        {/* Dataset-dependent tabs */}
        {analysisData && (
          <>
            {activeTab === 'dataset_intelligence' && (
              <div className="page-content" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <DatasetOverview data={analysisData} />
                <QualityReport data={analysisData} />
                <MissingValues data={analysisData} />
                <FeatureAnalysis data={analysisData} />
                <CorrelationHeatmap data={analysisData} />
              </div>
            )}

            {activeTab === 'dataset_graph' && (
              <div className="page-content">
                <DatasetKnowledgeGraphDashboard data={analysisData} />
              </div>
            )}

            {activeTab === 'recommendation_center' && (
              <div className="page-content">
                <RecommendationDashboard data={analysisData} />
              </div>
            )}

            {activeTab === 'mapping_explorer' && (
              <div className="page-content" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <ArchitectureMappingPanel architecture={architecture} dataset={dataset} nHidden={nHidden} />
                <ArchitectureMappingExplorer architecture={architecture} dataset={dataset} nHidden={nHidden} />
              </div>
            )}

            {activeTab === 'learning_studio' && (
              <div className="page-content" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <TrainingControls onTrain={handleTrain} onReset={handleResetTraining} isTraining={isTraining} analysisData={analysisData} />
                
                {error && <div className="error-banner"><span>{error}</span></div>}
                {structuralOnlyMsg && <div className="alert-item pill-medium" style={{ padding: '0.85rem' }}><span>{structuralOnlyMsg}</span></div>}
                
                {trainingResult && (
                  <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', border: '1px solid var(--accent-purple)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Epoch Timeline Scrubber</span>
                        <h4 style={{ margin: 0 }}>Epoch: {currentEpochIdx + 1} / {trainingResult.epoch_snapshots.length}</h4>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <button onClick={handlePlayToggle} className="upload-button" style={{ padding: '4px 12px' }}>
                          {isPlaying ? <Pause size={14} /> : <Play size={14} />} {isPlaying ? 'Pause' : 'Autoplay'}
                        </button>
                      </div>
                    </div>
                    <input type="range" min="0" max={trainingResult.epoch_snapshots.length - 1} value={currentEpochIdx} onChange={(e) => setCurrentEpochIdx(parseInt(e.target.value))} className="epoch-slider" />
                  </div>
                )}

                <div className="dashboard-grid-top">
                  <GraphCanvas 
                    graphData={getRenderGraphData()} 
                    weightMode={!!currentSnapshot} 
                    highlightedNodes={highlightedNodes}
                    highlightedEdges={highlightedEdges}
                  />
                  <AlgorithmPanel 
                    architecture={architecture} 
                    graphData={graphData} 
                    graphType={graphMode} 
                    onStepChange={({ highlightedNodes, highlightedEdges }) => {
                      setHighlightedNodes(highlightedNodes || []);
                      setHighlightedEdges(highlightedEdges || []);
                    }}
                  />
                </div>

                {trainingResult && (
                  <EpochChart 
                    metrics={trainingResult.metrics} 
                    trainingTime={trainingResult.training_time_ms}
                    operationsCount={trainingResult.operations_count}
                    epochsRun={trainingResult.epochs_run}
                  />
                )}

                {trainingResult && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '1.5rem' }}>
                    <ForwardPropPanel activations={currentSnapshot?.activations} architecture={architecture} />
                    <BackpropPanel cacheStats={currentSnapshot?.cache_stats} />
                  </div>
                )}

                {trainingResult && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '1.5rem' }}>
                    <WeightEvolutionPanel weightsSnapshot={currentSnapshot?.weights_snapshot} architecture={architecture} />
                    <StructuralAnalyticsPanel architecture={architecture} dataset={dataset} nSamples={100} />
                  </div>
                )}
              </div>
            )}

            {activeTab === 'feature_importance' && trainingResult && (
              <div className="page-content">
                <FeatureImportancePanel 
                  featureImportance={currentSnapshot?.feature_importance} 
                  featureNames={trainingResult?.feature_names || []} 
                  featureImportanceDetails={currentSnapshot?.feature_importance_details}
                  previousImportance={currentEpochIdx > 0 ? trainingResult?.epoch_snapshots[currentEpochIdx - 1]?.feature_importance : null}
                  epochIndex={currentEpochIdx}
                  allEpochImportances={trainingResult?.epoch_snapshots?.map(snap => snap.feature_importance)}
                />
              </div>
            )}

            {activeTab === 'dp_monitor' && currentSnapshot && (
              <div className="page-content">
                <DPCachePanel cacheStats={currentSnapshot.cache_stats} />
              </div>
            )}

            {activeTab === 'minibatch_center' && currentSnapshot && (
              <div className="page-content">
                <MiniBatchPanel 
                  batchPartition={currentSnapshot.batch_stats} 
                  epochLoss={currentSnapshot.loss} 
                  epochAccuracy={currentSnapshot.accuracy} 
                />
              </div>
            )}
          </>
        )}

        {/* Tabs accessible without upload */}
        {activeTab === 'optimizer_center' && (
          <div className="page-content">
            <OptimizerIntelligenceCenter analysisData={analysisData} />
          </div>
        )}

        {activeTab === 'complexity_center' && (
          <div className="page-content">
            <ComplexityAnalysisCenter analysisData={analysisData} />
          </div>
        )}

        {activeTab === 'diagnostics_center' && (
          <div className="page-content">
            <ArchitectureDiagnosticsCenter analysisData={analysisData} />
          </div>
        )}

        {activeTab === 'explainability_center' && (
          <div className="page-content" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <ExplainabilityCenter analysisData={analysisData} trainingResult={trainingResult} />
            {analysisData && <MetricAuditPanel metricAudit={analysisData.metric_audit} datasetName={analysisData.filename} />}
          </div>
        )}

        {activeTab === 'project_defense' && (
          <div className="page-content">
            <ProjectDefenseCenter />
          </div>
        )}

        {activeTab === 'final_report' && (
          <div className="page-content">
            <FinalReportCenter analysisData={analysisData} />
          </div>
        )}
      </div>
    </div>
  );
}
