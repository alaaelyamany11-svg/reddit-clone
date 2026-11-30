import { useState } from "react";
import { addComment } from "./commentService";

function CommentForm({ postId, parentId = null, onSuccess, onCancel }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit() {
    try {
      await addComment(postId, text, parentId);
      setError("");
      setText("");
      onSuccess();
    } catch (err) {
      setError(err.message); // e.g. "Comment cannot be empty"
    }
  }

  return (
    <div className="comment-form">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={parentId ? "Write a reply..." : "Join the conversation"}
      />
      {error && <p className="comment-error">{error}</p>}
      <div className="comment-form-actions">
        {onCancel && <button onClick={onCancel}>Cancel</button>}
        <button onClick={handleSubmit} disabled={!text.trim()}>
          {parentId ? "Reply" : "Comment"}
        </button>
      </div>
    </div>
  );
}

export default CommentForm;