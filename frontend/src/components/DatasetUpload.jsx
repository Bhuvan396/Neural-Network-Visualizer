import React, { useState, useRef } from 'react';
import { Upload, FileText, AlertCircle } from 'lucide-react';

export default function DatasetUpload({ onAnalysisComplete }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processFile(files[0]);
    }
  };

  const handleFileChange = (e) => {
    const files = e.target.files;
    if (files.length > 0) {
      processFile(files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current.click();
  };

  const processFile = async (file) => {
    setError(null);
    const name = file.name.toLowerCase();
    
    // Check file extension
    if (!name.endsWith('.csv') && !name.endsWith('.tsv') && !name.endsWith('.txt') && !name.endsWith('.zip')) {
      setError("Unsupported file format. Please upload a CSV, TXT, or ZIP file.");
      return;
    }

    // Size limit 50MB
    if (file.size > 50 * 1024 * 1024) {
      setError("File exceeds 50MB limit. Please upload a smaller dataset.");
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('http://127.0.0.1:8000/api/analyze', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || "Failed to analyze dataset.");
      }

      const data = await response.json();
      onAnalysisComplete(data);
    } catch (err) {
      setError(err.message || "An unexpected error occurred during analysis.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '4rem auto 0 auto' }}>
      {error && (
        <div className="error-banner">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      <div 
        className={`upload-zone ${isDragOver ? 'drag-over' : ''} glass-card`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={triggerFileInput}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          className="file-input"
          accept=".csv,.tsv,.txt,.zip"
        />

        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
            <p className="upload-text">Profiling Dataset...</p>
            <p className="upload-subtext">Calculating statistics, correlations, and checking quality.</p>
          </div>
        ) : (
          <>
            <div className="upload-icon">
              <Upload size={32} />
            </div>
            <p className="upload-text">Drag and drop your dataset here</p>
            <p className="upload-subtext">Supports CSV (Tabular/Time Series), TXT (Text), or ZIP (Images)</p>
            <button className="upload-button" type="button">Browse Files</button>
          </>
        )}
      </div>
    </div>
  );
}
