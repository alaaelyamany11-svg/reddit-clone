import { useState } from "react";
import CommentForm from "./CommentForm";
import "./Comment.css";
import { CURRENT_USER_ID } from "../../currentUser";

function Comment({ comment, postId, onReload }) {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(comment.body);
  const time = new Date(comment.createdAt).toLocaleString();

  const isMine = comment.author === CURRENT_USER_ID;
  const isDeleted = comment.isDeleted;
  const wasEdited = !isDeleted && comment.updatedAt !== comment.createdAt;

  async function handleDelete() {
    if (!window.confirm("Delete this comment?")) return;

    const res = await fetch(`http://localhost:5000/api/comments/${comment._id}`, {
      method: "DELETE",
      headers: { "x-user-id": CURRENT_USER_ID },
    });

    if (!res.ok) {
      const data = await res.json();
      alert(data.message);
      return;
    }

    onReload();
  }

  async function handleEdit() {
    const res = await fetch(`http://localhost:5000/api/comments/${comment._id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": CURRENT_USER_ID,
      },
      body: JSON.stringify({ body: editText }),
    });

    const data = await res.json();
    if (!res.ok) {
      alert(data.message);
      return;
    }

    setIsEditing(false);
    onReload();
  }

  return (
    <div className="comment">
      <div className="comment-header">
        <span className="comment-author">u/{comment.author}</span>
        <span className="comment-time"> · {time}</span>
        {wasEdited && <span className="comment-time"> · edited</span>}
      </div>

      {isEditing ? (
        <div className="comment-form">
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
          />
          <div className="comment-form-actions">
            <button
              onClick={() => {
                setIsEditing(false);
                setEditText(comment.body);
              }}
            >
              Cancel
            </button>
            <button onClick={handleEdit} disabled={!editText.trim()}>
              Save
            </button>
          </div>
        </div>
      ) : (
        <p className="comment-body">{comment.body}</p>
      )}

      <div className="comment-actions">
        {!isDeleted && (
          <button className="comment-action" onClick={() => setShowReplyForm(true)}>
            Reply
          </button>
        )}
        {isMine && !isDeleted && !isEditing && (
          <button className="comment-action" onClick={() => setIsEditing(true)}>
            Edit
          </button>
        )}
        {isMine && !isDeleted && (
          <button className="comment-action" onClick={handleDelete}>
            Delete
          </button>
        )}
      </div>

      {showReplyForm && (
        <CommentForm
          postId={postId}
          parentId={comment._id}
          onSuccess={() => {
            setShowReplyForm(false);
            onReload();
          }}
          onCancel={() => setShowReplyForm(false)}
        />
      )}

      {comment.replies && comment.replies.length > 0 && (
        <div className="comment-replies">
          {comment.replies.map((reply) => (
            <Comment
              key={reply._id}
              comment={reply}
              postId={postId}
              onReload={onReload}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default Comment;