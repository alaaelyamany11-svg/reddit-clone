import "./Comment.css";

// Shows one comment, then its replies (each reply is also a <Comment>).
function Comment({ comment }) {
  const time = new Date(comment.createdAt).toLocaleString();

  return (
    <div className="comment">
      <div className="comment-header">
        <span className="comment-author">u/{comment.author}</span>
        <span className="comment-time"> · {time}</span>
      </div>
      <p className="comment-body">{comment.body}</p>

      {comment.replies && comment.replies.length > 0 && (
        <div className="comment-replies">
          {comment.replies.map((reply) => (
            <Comment key={reply._id} comment={reply} />
          ))}
        </div>
      )}
    </div>
  );
}

export default Comment;