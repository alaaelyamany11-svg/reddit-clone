import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import CommentSection from "../components/comments/CommentSection";
import SummarizeButton from "../components/ai/SummarizeButton";
import { API_URL } from "../apiConfig";

// Shows one post with its comments underneath (like Reddit's post page).
function PostPage() {
  const { postId } = useParams();
  const [post, setPost] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setPost(null);
    setError("");

    async function loadPost() {
      try {
        const token = sessionStorage.getItem("token");
        const headers = {};

        if (token && token !== "demo-token") {
          headers.Authorization = `Bearer ${token}`;
        }

        const res = await fetch(`${API_URL}/api/posts/${postId}`, { headers });

        if (!res.ok) {
          if (active) setError(res.status === 403
            ? "You do not have access to this private post."
            : "Unable to load post.");
          return;
        }

        const data = await res.json();

        if (active) setPost({
          id: postId,
          title: data.title,
          content: data.content,
          community: `r/${data.community?.name || "unknown"}`,
          author: data.author?.username || "Unknown",
        });
      } catch {
        if (active) setError("Unable to load post.");
      }
    }

    loadPost();
    return () => { active = false; };
  }, [postId]);

  return (
    <div className="reddit-home">
      <Link to="/" className="back-link">← Back to feed</Link>

      {error ? (
        <p>{error}</p>
      ) : post && post.id === postId ? (
        <>
          <div className="post-card">
            <p>{post.community} · Posted by {post.author}</p>
            <h3>{post.title}</h3>
            <p style={{ whiteSpace: "pre-wrap" }}>{post.content}</p>
            <SummarizeButton title={post.title} content={post.content} />
          </div>

          <CommentSection postId={postId} />
        </>
      ) : (
        <p>Loading post...</p>
      )}
    </div>
  );
}

export default PostPage;
