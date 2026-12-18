import { useState, useRef, useEffect } from "react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000/chat/stream";

export default function App() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! Ask me a question about your uploaded medical reference documents. I'll answer strictly from your local knowledge base and cite my sources.",
      sources: [],
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function handleSubmit(e) {
    e.preventDefault();
    const question = input.trim();
    if (!question || loading) return;

    setError("");
    // Add the user's message AND an empty assistant bubble we will stream into
    setMessages((prev) => [
      ...prev,
      { role: "user", text: question, sources: [] },
      { role: "assistant", text: "", sources: [] },
    ]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, k: 5 }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || `Server error (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || ""; // Keep any incomplete line for the next chunk

        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line);

          if (event.type === "error") {
            throw new Error(event.data);
          }

          setMessages((prev) => {
            const updated = [...prev];
            const last = { ...updated[updated.length - 1] };

            if (event.type === "sources") {
              last.sources = event.data;
            } else if (event.type === "token") {
              last.text += event.data;
            }

            updated[updated.length - 1] = last;
            return updated;
          });
        }
      }
    } catch (err) {
      setError(
        err.message || "Could not reach the backend. Is FastAPI running on port 8000?"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-container">
      <header className="chat-header">
        <h1>Local Medical RAG Assistant</h1>
        <p>Powered by Ollama • ChromaDB • Hugging Face • FastAPI</p>
      </header>

      <main className="chat-window">
        {messages.map((msg, index) => (
          <div key={index} className={`message-row ${msg.role}`}>
            <div className="message-bubble">
              <div className="message-role">
                {msg.role === "user" ? "You" : "Assistant"}
              </div>
              <div className="message-text">{msg.text}</div>

              {msg.sources && msg.sources.length > 0 && (
                <details className="sources-box">
                  <summary>View {msg.sources.length} Source Citations</summary>
                  <ul className="sources-list">
                    {msg.sources.map((src, i) => (
                      <li key={i} className="source-item">
                        <strong>
                          {src.source}
                          {src.page ? ` (Page ${src.page})` : ""}
                        </strong>
                        <p>{src.snippet}</p>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="message-row assistant">
            <div className="message-bubble loading">
              Searching medical docs &amp; generating answer...
            </div>
          </div>
        )}

        {error && <div className="error-banner">Error: {error}</div>}
        <div ref={bottomRef} />
      </main>

      <form className="chat-input-area" onSubmit={handleSubmit}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about symptoms, precautions, or conditions..."
          disabled={loading}
        />
        <button type="submit" disabled={loading || !input.trim()}>
          {loading ? "Thinking..." : "Send"}
        </button>
      </form>
    </div>
  );
}