import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import CommentSection from "../components/comments/CommentSection";
import SummarizeButton from "../components/ai/SummarizeButton";
import { API_URL } from "../apiConfig";

function PostPage() {
  const { postId } = useParams();
  const location = useLocation();
  const [post, setPost] = useState(location.state?.post || null);

  useEffect(() => {
    if (post) return;

    async function loadPost() {
      try {
        const res = await fetch(`${API_URL}/api/posts/${postId}`);
        if (!res.ok) return;
        const data = await res.json();
        setPost({
          title: data.title,
          content: data.content,
          community: `r/${data.community?.name || "unknown"}`,
          author: data.author?.username || "Unknown",
        });
      } catch {
        
      }
    }

    loadPost();
  }, [postId, post]);

  return (
    <div className="reddit-home">
      <Link to="/" className="back-link">← Back to feed</Link>

      {post ? (
        <div className="post-card">
          <p>{post.community} · Posted by {post.author}</p>
          <h3>{post.title}</h3>
          <p style={{ whiteSpace: "pre-wrap" }}>{post.content}</p>
          <SummarizeButton title={post.title} content={post.content} />
        </div>
      ) : (
        <p>Loading post...</p>
      )}

      <CommentSection postId={postId} />
    </div>
  );
}

export default PostPage;
