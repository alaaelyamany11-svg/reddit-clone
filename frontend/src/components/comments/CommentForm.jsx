import { useState } from "react";
import { CURRENT_USER_ID } from "../../currentUser";

function CommentForm({ postId, parentId = null, onSuccess, onCancel }) {   // CHANGED
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit() {
    const res = await fetch(`http://localhost:5000/api/posts/${postId}/comments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": "64b7f0c2a1b2c3d4e5f60001", // fake login for now
      },
      body: JSON.stringify({ body: text, parentId }),                    // CHANGED
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.message);
      return;
    }

    setError("");
    setText("");
    onSuccess();
  }

  return (
    <div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={parentId ? "Write a reply..." : "Add a comment"}     // CHANGED
      />
      {error && <p className="comment-error">{error}</p>}
      {onCancel && <button onClick={onCancel}>Cancel</button>}           {/* NEW */}
      <button onClick={handleSubmit} disabled={!text.trim()}>
        {parentId ? "Reply" : "Comment"}                                  {/* CHANGED */}
      </button>
    </div>
  );
}

export default CommentForm;