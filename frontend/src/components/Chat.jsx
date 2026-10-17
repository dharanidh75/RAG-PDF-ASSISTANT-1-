import { useState } from "react";
import { askQuestion } from "../api/rag";

export default function Chat({ activeDoc }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [expandedCitation, setExpandedCitation] = useState(null);

  const samplePrompts = [
    "Summarize the core takeaways in 3 bullet points",
    "What are the main technical limitations mentioned?",
    "Extract any numbers, metrics, or key data points",
    "Explain the methodology described in this document",
  ];

  async function handleSend(textToSend) {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    const userMessage = {
      role: "user",
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const res = await askQuestion(query);
      const assistantMessage = {
        role: "assistant",
        content: res.answer,
        sources: res.sources || [],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: err.message || "Failed to generate answer. Ensure a PDF is uploaded first.",
          isError: true,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function copyToClipboard(text, index) {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  }

  function toggleCitation(msgIndex, sourceIndex) {
    const key = `${msgIndex}-${sourceIndex}`;
    setExpandedCitation(expandedCitation === key ? null : key);
  }

  return (
    <div className="chat-container">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-title">
          {/* Lucide Terminal SVG */}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="4 17 10 11 4 5"></polyline>
            <line x1="12" y1="19" x2="20" y2="19"></line>
          </svg>
          <span>Intelligence Console</span>
          {activeDoc && (
            <span className="status-badge" style={{ marginLeft: "0.5rem" }}>
              <span className="status-indicator-dot"></span>
              {activeDoc}
            </span>
          )}
        </div>
        {messages.length > 0 && (
          <button
            className="btn-glass-secondary"
            onClick={() => { setMessages([]); setExpandedCitation(null); }}
            title="Clear conversation"
          >
            {/* Lucide Trash2 SVG */}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
            Clear
          </button>
        )}
      </div>

      {/* Messages Viewport */}
      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="empty-console">
            <div className="empty-icon-shield">
              {/* Lucide MessageSquare SVG */}
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
              </svg>
            </div>
            <h3 className="empty-title">Ready for Grounded Retrieval</h3>
            <p className="empty-desc">
              Ask questions backed by BM25 keyword matching, Chroma dense vectors, and Anthropic contextual situating.
            </p>
            <div className="prompt-suggestions">
              {samplePrompts.map((prompt, i) => (
                <button
                  key={i}
                  className="suggestion-chip"
                  onClick={() => handleSend(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={`message-entry ${m.role}`}>
              <div className="message-meta-tag">
                <span>{m.role === "user" ? "USER" : "ASSISTANT"}</span>
                <span>•</span>
                <span>{m.timestamp}</span>
              </div>

              <div className={`message-bubble ${m.role}`}>
                <div style={{ whiteSpace: "pre-wrap" }}>{m.content}</div>

                {/* Grounded Source Attribution Accordion */}
                {m.sources && m.sources.length > 0 && (
                  <div className="citations-wrapper">
                    <div className="citations-label">
                      {/* Lucide BookOpen SVG */}
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
                        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
                      </svg>
                      Verified Sources ({m.sources.length})
                    </div>

                    {m.sources.map((src, srcIdx) => {
                      const key = `${i}-${srcIdx}`;
                      const isExpanded = expandedCitation === key;
                      return (
                        <div key={srcIdx} className="citation-card">
                          <button
                            type="button"
                            className={`citation-header-btn ${isExpanded ? "open" : ""}`}
                            onClick={() => toggleCitation(i, srcIdx)}
                          >
                            <span>
                              Page {src.page != null ? src.page + 1 : "N/A"}
                              {src.sources && src.sources.length > 0 && ` • ${src.sources.join(" + ")}`}
                            </span>
                            <span>{isExpanded ? "Collapse ▲" : "Inspect ▼"}</span>
                          </button>

                          {isExpanded && (
                            <div className="citation-body">
                              {src.context && (
                                <div className="citation-context-badge">
                                  Context: {src.context}
                                </div>
                              )}
                              <div>{src.content}</div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Copy Button */}
                {m.role === "assistant" && !m.isError && (
                  <div style={{ marginTop: "0.75rem", display: "flex", justifyContent: "flex-end" }}>
                    <button
                      className="btn-glass-secondary"
                      onClick={() => copyToClipboard(m.content, i)}
                      style={{ fontSize: "0.7rem", padding: "0.25rem 0.6rem" }}
                    >
                      {copiedIndex === i ? (
                        <>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12"></polyline>
                          </svg>
                          Copied
                        </>
                      ) : (
                        <>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                          </svg>
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="message-entry assistant">
            <div className="message-meta-tag">
              <span>ASSISTANT</span>
              <span>•</span>
              <span>HYBRID RETRIEVAL IN PROGRESS</span>
            </div>
            <div className="message-bubble assistant">
              <div className="typing-pulse-box">
                <div className="pulse-dot"></div>
                <div className="pulse-dot"></div>
                <div className="pulse-dot"></div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating Dock Input */}
      <div className="chat-dock">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder={activeDoc ? "Ask a question about the document…" : "Upload a PDF first, or type a question…"}
          disabled={loading}
        />
        <button
          className="send-action-btn"
          onClick={() => handleSend()}
          disabled={!input.trim() || loading}
          title="Send message"
        >
          {/* Lucide Send SVG */}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13"></line>
            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
          </svg>
        </button>
      </div>
    </div>
  );
}
