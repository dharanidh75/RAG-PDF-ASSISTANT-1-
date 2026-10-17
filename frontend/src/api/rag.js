const API_BASE = "http://localhost:8000";

/**
 * Upload and process a PDF with hybrid indexing and contextual retrieval
 */
export async function uploadPDF(file, enableContextual = true) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("enable_contextual", enableContextual);

  const res = await fetch(`${API_BASE}/upload`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || "Upload and indexing failed");
  }
  return res.json();
}

/**
 * Ask a question against the indexed documents
 */
export async function askQuestion(question) {
  const res = await fetch(`${API_BASE}/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.detail || "Failed to retrieve answer");
  }
  return res.json();
}

/**
 * Fetch current system & document status
 */
export async function getSystemStatus() {
  try {
    const res = await fetch(`${API_BASE}/status`);
    if (res.ok) return await res.json();
  } catch (err) {
    // Backend may still be spinning up
  }
  return { ready: false, active_document: null };
}
