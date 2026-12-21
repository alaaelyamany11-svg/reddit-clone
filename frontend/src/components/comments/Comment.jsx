import { useState } from "react";
import CommentForm from "./CommentForm";
import "./Comment.css";
<<<<<<< HEAD
=======
import { getCurrentUserId } from "../../users/currentUser";
>>>>>>> 633d41dbc966022d1d6e2b7c6b67359567495bb1
import { editComment, deleteComment } from "./commentService";

function Comment({ comment, postId, onReload }) {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(comment.body);

  const time = new Date(comment.createdAt).toLocaleString();
  const isMine = comment.isMine;
  const isDeleted = comment.isDeleted;
  const wasEdited = !isDeleted && comment.updatedAt !== comment.createdAt;
  const canChange = isMine && !isDeleted;

  async function handleDelete() {
    if (!window.confirm("Delete this comment?")) return; // cancel if user does not confirm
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

  function cancelEdit() {
    setIsEditing(false);
    setEditText(comment.body);
  }

  function replySent() {
    setShowReplyForm(false);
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
          <textarea value={editText} onChange={(e) => setEditText(e.target.value)} />
          <div className="comment-form-actions">
            <button onClick={cancelEdit}>Cancel</button>
            <button onClick={handleEdit} disabled={!editText.trim()}>Save</button>
          </div>
        </div>
      ) : (
        <p className="comment-body">{comment.body}</p>
      )}

      <div className="comment-actions">
        {!isDeleted && <button className="comment-action" onClick={() => setShowReplyForm(true)}>Reply</button>}
        {canChange && !isEditing && <button className="comment-action" onClick={() => setIsEditing(true)}>Edit</button>}
        {canChange && <button className="comment-action" onClick={handleDelete}>Delete</button>}
      </div>

      {showReplyForm && (
        <CommentForm postId={postId} parentId={comment._id} onSuccess={replySent} onCancel={() => setShowReplyForm(false)} />
      )}

      {comment.replies.length > 0 && (
        <div className="comment-replies">
          {comment.replies.map((reply) => (
            <Comment key={reply._id} comment={reply} postId={postId} onReload={onReload} />
          ))}
        </div>
      )}
    </div>
  );
}

export default Comment;