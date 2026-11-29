import { useEffect, useState } from "react";
import Comment from "./Comment";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

// Loads all comments of one post from the backend and shows them.
function CommentSection({ postId }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadComments() {
      try {
        setLoading(true);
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
  }, [postId]);

  if (loading) return <p>Loading comments...</p>;
  if (error) return <p className="comment-error">{error}</p>;
  if (comments.length === 0) return <p>No comments yet. Be the first!</p>;

  return (
    <div className="comment-section">
      {comments.map((comment) => (
        <Comment key={comment._id} comment={comment} />
      ))}
    </div>
  );
}

export default CommentSection;