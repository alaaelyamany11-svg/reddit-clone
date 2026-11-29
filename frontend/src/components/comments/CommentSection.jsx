import { useEffect, useState } from "react";
import Comment from "./Comment";
import CommentForm from "./CommentForm";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Loads all comments of one post from the backend and shows them.
function CommentSection({ postId }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);            

  useEffect(() => {
    async function loadComments() {
      try {
        // (removed setLoading(true) here so the list doesn't flicker)
        const res = await fetch(`${API_URL}/api/posts/${postId}/comments`);
        if (!res.ok) {
          throw new Error("Could not load comments");
        }
        const data = await res.json();
        setComments(data.comments);
        setError("");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadComments();
  }, [postId, refreshKey]);                                     

  function reload() {                                           
    setRefreshKey(refreshKey + 1);                              
  }                                                             

  if (loading) return <p>Loading comments...</p>;
  if (error) return <p className="comment-error">{error}</p>;

  return (
    <div className="comment-section">
      <CommentForm postId={postId} onSuccess={reload} />       {/* CHANGED */}

      {comments.length === 0 && <p>No comments yet. Be the first!</p>}  {/* MOVED */}

      {comments.map((comment) => (<Comment
          key={comment._id}
          comment={comment}
          postId={postId}
          onReload={reload}
        />
      ))}
    </div>
  );
}

export default CommentSection;