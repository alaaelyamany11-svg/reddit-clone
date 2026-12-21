import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import CommentSection from "../components/comments/CommentSection";
import SummarizeButton from "../components/ai/SummarizeButton";
import AskAI from "../components/ai/AskAI";
import { API_URL } from "../apiConfig";
import { getToken } from "../users/currentUser";

function PostPage() {
  const { postId } = useParams();
  const [post, setPost] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPost() {
      // Reset state before loading a new post
      setPost(null);
      setError("");

      const token = getToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      try {
        const res = await fetch(`${API_URL}/api/posts/${postId}`, { headers });
        if (res.status === 403) return setError("You do not have access to this private post.");
        if (!res.ok) return setError("Unable to load post.");

        const data = await res.json();
        setPost({
          title: data.title,
          content: data.content,
          community: `r/${data.community?.name || "unknown"}`,
          author: data.author?.username || "Unknown",
        });
      } catch {
        setError("Unable to load post.");
      }
    }
    loadPost();
  }, [postId]);

  if (error) {
    return (
      <div className="reddit-home">
        <Link to="/" className="back-link">← Back to feed</Link>
        <p>{error}</p>
      </div>
    );
  }

  if (!post) return <div className="reddit-home"><p>Loading post...</p></div>;

  return (
    <div className="reddit-home">
      <Link to="/" className="back-link">← Back to feed</Link>
      <div className="post-card">
        <p>{post.community} · Posted by {post.author}</p>
        <h3>{post.title}</h3>
        <p style={{ whiteSpace: "pre-wrap" }}>{post.content}</p>
        <SummarizeButton title={post.title} content={post.content} />
        <AskAI postId={postId} />
      </div>
      <CommentSection postId={postId} />
    </div>
  );
}

export default PostPage;
