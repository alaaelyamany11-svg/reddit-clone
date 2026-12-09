import { useState } from "react";
import "./SummarizeButton.css";
import { API_URL } from "../../apiConfig";
import { getToken } from "../../currentUser";

// A button that asks the backend for an AI summary of a post, then shows it.
function SummarizeButton({ title, content }) {
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSummarize() {
    setLoading(true);
    setError("");
    try {
      const token = getToken();
      if (!token) {
        throw new Error("Please log in to use Summarize");
      }

      const res = await fetch(`${API_URL}/api/ai/summarize`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, content }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Could not summarize this post");
      }
      setSummary(data.summary);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ai-summary">
      {!summary && (
        <button
          className="ai-summary-button"
          onClick={handleSummarize}
          disabled={loading}
        >
          {loading ? "Summarizing..." : "✨ Summarize"}
        </button>
      )}

      {error && <p className="ai-summary-error">{error}</p>}

      {summary && (
        <div className="ai-summary-box">
          <span className="ai-summary-label">AI Summary</span>
          <p>{summary}</p>
        </div>
      )}
    </div>
  );
}

export default SummarizeButton;