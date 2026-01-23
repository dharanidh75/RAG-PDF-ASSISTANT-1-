import { useState } from "react";
import { uploadPDF } from "./api/rag";
import Chat from "./components/Chart";

export default function App() {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("");

  async function handleUpload() {
    if (!file) return;

    setStatus("Processing PDF...");
    try {
      const res = await uploadPDF(file);
      setStatus(res.message);
    } catch {
      setStatus("Upload failed");
    }
  }

  return (
    <div style={{ padding: 40 }}>
      <h1>📄 RAG PDF Assistant</h1>

      <input
        type="file"
        accept="application/pdf"
        onChange={(e) => setFile(e.target.files[0])}
      />
      <button onClick={handleUpload}>Upload PDF</button>

      <p>{status}</p>

      <hr />

      <Chat />
    </div>
  );
}
