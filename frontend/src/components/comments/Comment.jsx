import { useState } from "react";
import CommentForm from "./CommentForm";
import "./Comment.css";
import { getCurrentUserId } from "../../users/currentUser";
import { editComment, deleteComment } from "./commentService";

function Comment({ comment, postId, onReload }) {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(comment.body);
  const time = new Date(comment.createdAt).toLocaleString();

  const isMine = Boolean(comment.authorId) && comment.authorId === getCurrentUserId();
  const isDeleted = comment.isDeleted;
  const wasEdited = !isDeleted && comment.updatedAt !== comment.createdAt;

  async function handleDelete() {
    if (!window.confirm("Delete this comment?")) return;
    try {
      await deleteComment(comment._id);
      onReload();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleEdit() {
    try {
      await editComment(comment._id, editText);
      setIsEditing(false);
      onReload();
    } catch (err) {
      alert(err.message);
    }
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