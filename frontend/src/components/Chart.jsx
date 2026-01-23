import { useState } from "react";
import { askQuestion } from "../api/rag";

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function sendQuestion() {
    if (!input.trim()) return;

    // Add user message
    setMessages((m) => [...m, { role: "user", content: input }]);
    setInput("");
    setLoading(true);

    try {
      const res = await askQuestion(input);
      setMessages((m) => [
        ...m,
        { role: "assistant", content: res.answer },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "Error getting answer." },
      ]);
    }

    setLoading(false);
  }

  return (
    <div style={{ maxWidth: 700, margin: "auto" }}>
      <div style={{ minHeight: 300 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ marginBottom: 10 }}>
            <strong>{m.role === "user" ? "You" : "RAG"}:</strong>
            <div>{m.content}</div>
          </div>
        ))}
        {loading && <p>Thinking…</p>}
      </div>

      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && sendQuestion()}
        placeholder="Ask a question about the PDF…"
        style={{ width: "100%", padding: 8 }}
      />
      <button onClick={sendQuestion} style={{ marginTop: 8 }}>
        Ask
      </button>
    </div>
  );
}
