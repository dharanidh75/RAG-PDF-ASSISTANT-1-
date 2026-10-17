import { useState, useEffect } from "react";
import { uploadPDF, getSystemStatus } from "./api/rag";
import Chat from "./components/Chat";
import "./App.css";

export default function App() {
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [enableContextual, setEnableContextual] = useState(true);
  const [docStats, setDocStats] = useState(null);

  useEffect(() => {
    getSystemStatus().then((res) => {
      if (res && res.ready && res.active_document) {
        setDocStats({
          filename: res.active_document,
          total_chunks: res.total_chunks,
          pages: res.pages,
          contextual: res.contextual_retrieval,
        });
      }
    });
  }, []);

  async function handleUpload(selectedFile) {
    const fileToUpload = selectedFile || file;
    if (!fileToUpload) return;

    setUploading(true);
    setStatus({ type: "info", text: "Processing document with Hybrid Indexing & Contextual Retrieval..." });

    try {
      const res = await uploadPDF(fileToUpload, enableContextual);
      setStatus({
        type: "success",
        text: `Indexed ${fileToUpload.name} (${res.total_chunks || 0} chunks). Ready for search.`,
      });
      setDocStats({
        filename: fileToUpload.name,
        total_chunks: res.total_chunks,
        pages: res.pages,
        contextual: enableContextual,
      });
    } catch (err) {
      setStatus({ type: "error", text: err.message || "Upload and indexing failed." });
    } finally {
      setUploading(false);
    }
  }

  function onDragOver(e) {
    e.preventDefault();
    setIsDragging(true);
  }

  function onDragLeave() {
    setIsDragging(false);
  }

  function onDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === "application/pdf" || droppedFile.name.endsWith(".pdf")) {
        setFile(droppedFile);
        handleUpload(droppedFile);
      } else {
        setStatus({ type: "error", text: "Only PDF documents are supported." });
      }
    }
  }

  return (
    <>
      {/* Ambient Optical Light Mesh - Essential for authentic glassmorphism blur & refraction */}
      <div className="ambient-glow-1" aria-hidden="true"></div>
      <div className="ambient-glow-2" aria-hidden="true"></div>
      <div className="ambient-glow-3" aria-hidden="true"></div>

      <div className="app-container">
        {/* Header */}
        <header className="app-header">
          <div className="brand-wrapper">
            <div className="brand-logo-frame">
              {/* Lucide Layers SVG */}
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                <polyline points="2 17 12 22 22 17"></polyline>
                <polyline points="2 12 12 17 22 12"></polyline>
              </svg>
            </div>
            <div>
              <div className="brand-title">
                AURA RAG
                <span className="status-badge" style={{ padding: "0.15rem 0.55rem", fontSize: "0.68rem" }}>v2.0</span>
              </div>
              <div className="brand-subtitle">Hybrid Search • Anthropic Contextual Retrieval</div>
            </div>
          </div>

          <div className="header-badges">
            <div className="status-badge">
              <span className={`status-indicator-dot ${docStats ? "" : "inactive"}`}></span>
              <span>{docStats ? docStats.filename : "Awaiting Document"}</span>
            </div>
            <div className="status-badge">
              <span>Groq LLaMA 3.1</span>
            </div>
          </div>
        </header>

        {/* Main Grid */}
        <main className="main-grid">
          {/* Left Ingestion Sidebar */}
          <aside className="sidebar-panel">
            <div className="glass-card">
              <div className="panel-header">
                <h2 className="panel-title">
                  {/* Lucide FileText SVG */}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <line x1="16" y1="13" x2="8" y2="13"></line>
                    <line x1="16" y1="17" x2="8" y2="17"></line>
                    <polyline points="10 9 9 9 8 9"></polyline>
                  </svg>
                  Document Ingestion
                </h2>
                <p className="panel-desc">
                  Drop a PDF to parse with structure-aware chunking, BM25 indexing, and Chroma vector embeddings.
                </p>
              </div>

              {/* Glass Dropzone */}
              <div
                className={`glass-dropzone ${isDragging ? "active" : ""}`}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
              >
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setFile(e.target.files[0]);
                    }
                  }}
                />
                <div className="dropzone-icon-box">
                  {/* Lucide UploadCloud SVG */}
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="16 16 12 12 8 16"></polyline>
                    <line x1="12" y1="12" x2="12" y2="21"></line>
                    <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"></path>
                    <polyline points="16 16 12 12 8 16"></polyline>
                  </svg>
                </div>
                <div className="dropzone-text">
                  {file ? file.name : "Select or drag PDF file"}
                </div>
                <div className="dropzone-hint">PDF supported • Auto-indexed</div>
              </div>

              {/* Anthropic Contextual Toggle */}
              <div className="option-row">
                <span>Anthropic Contextual Situating</span>
                <input
                  type="checkbox"
                  className="option-toggle"
                  checked={enableContextual}
                  onChange={(e) => setEnableContextual(e.target.checked)}
                  aria-label="Toggle Anthropic Contextual Situating"
                />
              </div>

              {/* Ingestion Button */}
              <button
                className="btn-glass-primary"
                onClick={() => handleUpload()}
                disabled={!file || uploading}
              >
                {uploading ? (
                  <>
                    <span className="typing-pulse-box" style={{ padding: 0 }}>
                      <span className="pulse-dot" style={{ width: 4, height: 4, background: "#000" }}></span>
                      <span className="pulse-dot" style={{ width: 4, height: 4, background: "#000" }}></span>
                      <span className="pulse-dot" style={{ width: 4, height: 4, background: "#000" }}></span>
                    </span>
                    Indexing Document…
                  </>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                    </svg>
                    Index Document
                  </>
                )}
              </button>

              {/* Status Message */}
              {status && (
                <div className={`status-pill ${status.type}`}>
                  <span>{status.text}</span>
                </div>
              )}
            </div>
          </aside>

          {/* Right Section: Chat Interface */}
          <section>
            <Chat activeDoc={docStats?.filename} />
          </section>
        </main>
      </div>
    </>
  );
}
