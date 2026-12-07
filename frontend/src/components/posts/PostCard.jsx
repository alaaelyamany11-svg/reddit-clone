
import { Link } from "react-router-dom";
import VoteButtons from "./VoteButtons";

function PostCard({
    post,
    postVote,
    onVote,
    editingPostId,
    editTitle,
    setEditTitle,
    editContent,
    setEditContent,
    onEdit,
    onSaveEdit,
    onCancelEdit,
    onDelete
}) {
    return (
        <div className="post-card">
            <p>
                {post.community} · Posted by {post.author}
            </p>

            {editingPostId === post.id ? (
                <div className="edit-post-form">
                    <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                    />

                    <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                    />

                    <button type="button" onClick={() => onSaveEdit(post.id)}>
                        Save
                    </button>

                    <button type="button" onClick={onCancelEdit}>
                        Cancel
                    </button>
                </div>
            ) : (
                <>
                    <h3>{post.title}</h3>
                    <p>{post.content}</p>
                </>
            )}

            {post.author === "You" && editingPostId !== post.id && (
                <div className="post-management">
                    <button type="button" onClick={() => onEdit(post)}>
                        Edit
                    </button>

                    <button type="button" onClick={() => onDelete(post.id)}>
                        Delete
                    </button>
                </div>
            )}

            <div className="post-actions">
                <VoteButtons
                    postVote={postVote}
                    onVote={onVote}
                />

                <Link to={`/post/${post.id}`} state={{ post }}>
                    💬 {post.comments} Comments
                </Link>
            </div>
        </div>
    );
}

export default PostCard;
