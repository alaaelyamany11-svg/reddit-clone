import { useEffect, useState } from "react";
import Comment from "./Comment";
import CommentForm from "./CommentForm";
import { getComments } from "./commentService";

function CommentSection({ postId }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    async function loadComments() {
      try {
        const data = await getComments(postId);
        setComments(data.comments);
        setError("");
      } catch (err) {
        setError(err.message);
      } finally { //either the comments loaded successfully or there was an error, we are done loading
        setLoading(false);
      }
    }
    loadComments();
  }, [postId, refreshKey]);

  // Changing refreshKey makes the useEffect above load the comments again
  function reload() {
    setRefreshKey(refreshKey + 1);
  }

  if (loading) return <p>Loading comments...</p>;

  return (
    <div className="comment-section">
      <CommentForm postId={postId} onSuccess={reload} />
      {error && <p className="comment-error">{error}</p>}
      {!error && comments.length === 0 && <p>No comments yet. Be the first!</p>}
      {comments.map((comment) => (
        <Comment key={comment._id} comment={comment} postId={postId} onReload={reload} />
      ))}
    </div>
  );
}

export default CommentSection;
