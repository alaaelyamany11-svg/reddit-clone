import { Link, useLocation, useParams } from "react-router-dom";
import CommentSection from "../components/comments/CommentSection";
import SummarizeButton from "../components/ai/SummarizeButton";

// Shows one post with its comments underneath (like Reddit's post page).
function PostPage() {
  const { postId } = useParams();      // the "1" in /post/1
  const location = useLocation();
  const post = location.state?.post;   // the post sent by the Link

  return (
    <div className="reddit-home">
      <Link to="/" className="back-link">← Back to feed</Link>

      {post ? (
        <div className="post-card">
          <p>{post.community} · Posted by {post.author}</p>
          <h3>{post.title}</h3>
          <p>{post.content}</p>
          <SummarizeButton title={post.title} content={post.content} />
        </div>
      ) : (
        <p>Post #{postId}</p>
      )}

      <CommentSection postId={postId} />
    </div>
  );
}

export default PostPage;