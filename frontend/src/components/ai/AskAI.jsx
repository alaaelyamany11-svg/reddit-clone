import { useState } from "react";
import "./SummarizeButton.css";
import { API_URL } from "../../apiConfig";
import { getToken } from "../../users/currentUser";

function AskAI({ postId }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleAsk(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setAnswer("");
    try {
      const token = getToken();
      if (!token) throw new Error("Please log in to ask the AI");

      const res = await fetch(`${API_URL}/api/ai/posts/${postId}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Could not get an answer");

      setAnswer(data.answer);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="ai-ask" onSubmit={handleAsk}>
      <div className="ai-ask-row">
        <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask AI about this post (e.g. translate it into Arabic)" maxLength={300} />
        <button className="ai-summary-button" disabled={loading || !question.trim()}>{loading ? "Thinking..." : "💬 Ask"}</button>
      </div>
      {error && <p className="ai-summary-error">{error}</p>}
      {answer && (
        <div className="ai-summary-box">
          <span className="ai-summary-label">AI Answer</span>
          <p dir="auto">{answer}</p>
        </div>
      )}
    </form>
  );
}

export default AskAI;
