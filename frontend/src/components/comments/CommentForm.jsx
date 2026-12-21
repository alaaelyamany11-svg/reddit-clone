import { useState } from "react";
import { addComment } from "./commentService";

function CommentForm({ postId, parentId = null, onSuccess, onCancel }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const isReply = parentId !== null;

  async function handleSubmit() {
    setSending(true);
    try {
      await addComment(postId, text, parentId);
      setError("");
      setText("");
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="comment-form">
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={isReply ? "Write a reply..." : "Join the conversation"} />
      {error && <p className="comment-error">{error}</p>}
      <div className="comment-form-actions">
        {onCancel && <button onClick={onCancel}>Cancel</button>} {/* reply form has a cancel button, top-level comment form does not */}
        <button onClick={handleSubmit} disabled={sending || !text.trim()}>{isReply ? "Reply" : "Comment"}</button> 
      </div>
    </div>
  );
}

export default CommentForm;
