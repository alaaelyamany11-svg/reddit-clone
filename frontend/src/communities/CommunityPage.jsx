import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { FaReddit } from "react-icons/fa";
import { FiPlus, FiShield, FiMessageCircle } from "react-icons/fi";
import { JoinButton } from "./communities";
import {
  getComments, removeCommentByModerator
} from "../components/comments/commentService";

function ModeratorComments({ postId }) {
  const [comments, setComments] = useState([]);

  async function load() {
    try {
      setComments((await getComments(postId)).comments || []);
    } catch {
      alert("Unable to load comments.");
    }
  }

  useEffect(() => { load(); }, [postId]);

  function render(list) {
    return list.map(c => (
      <div className="cm-comment" key={c._id}>
        <small>u/{c.author}</small>
        <p>{c.body}</p>

        {!c.isDeleted && <button onClick={async () => {
          if (!confirm("Remove comment?")) return;

          try {
            await removeCommentByModerator(c._id, postId);
            await load();
          } catch {
            alert("Unable to remove comment.");
          }
        }}>Remove comment</button>}

        {render(c.replies || [])}
      </div>
    ));
  }

  return render(comments);
}

export default function CommunityPage({
  communities, onJoin, posts, onRemovePost, renderCreatePost
}) {
  const { name } = useParams();
  const [showForm, setShowForm] = useState(false);
  const c = communities.find(c => c.name === name);

  if (!c) return <h2>Community not found.</h2>;

  if (c.type === "Private" && !c.joined)
    return <h2>This community is private.</h2>;

  const filtered = posts.filter(p => p.community === `r/${name}`);
  const canPost = c.moderator || !c.type || c.type === "Public";

  return (
    <section className="cm-page">
      <div className="cm-row">
        <span className="cm-avatar large">r/</span>
        <h1>r/{c.name}</h1>
        <JoinButton c={c} onJoin={onJoin} />
      </div>

      <div className="cm-info">
        <div>
          <strong>Community Description</strong>
          <p>{c.description}</p>
        </div>

        <div>
          <strong>{c.members.toLocaleString()}</strong>
          <p>{c.members === 1 ? "Member" : "Members"}</p>
        </div>

        <div>
          <strong>{c.type || "Public"}</strong>
          <p>{c.topic || "Community"}</p>
        </div>

        {c.moderator && <div>
          <FiShield color="#81c995" />
          <p>Moderator</p>
        </div>}
      </div>

      <div className="cm-row">
        <h3>Posts</h3>

        {canPost && <button onClick={() => setShowForm(!showForm)}>
          <FiPlus /> {showForm ? "Cancel" : "Create Post"}
        </button>}
      </div>

      {showForm && canPost && renderCreatePost?.(name)}

      {!filtered.length && <div className="cm-empty">
        <FaReddit size={75} color="#ff4500" />
        <h3>No posts yet</h3>
        <p>Be the first to start a conversation.</p>
      </div>}

      {filtered.map(p => (
        <article className="cm-post" key={p.id}>
          <small>Posted by u/{p.author}</small>
          <h3>{p.title}</h3>
          <p>{p.content}</p>

          <Link to={`/post/${p.id}`} state={{ post: p }}>
            <FiMessageCircle /> Comments
          </Link>

          {c.moderator && <>
            <button onClick={() => {
              if (confirm("Remove post?")) onRemovePost(p.id);
            }}>Remove post</button>

            <ModeratorComments postId={p.id} />
          </>}
        </article>
      ))}
    </section>
  );
}