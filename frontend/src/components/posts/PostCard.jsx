import { Link } from "react-router-dom";
import VoteButtons from "./VoteButtons";
import EditPostForm from "./EditPostForm";


const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

function getCurrentUserId() {
    try {
        const token = sessionStorage.getItem("token");

        if (!token || token === "demo-token") return null;

        const encodedPayload = token.split(".")[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const paddedPayload = encodedPayload.padEnd(
            Math.ceil(encodedPayload.length / 4) * 4,
            "="
        );

        const decoded = JSON.parse(atob(paddedPayload));

        return decoded.id || decoded._id || null;
    } catch {
        return null;
    }
}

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
    onDelete,
    canModerate = false // true when the current user is a moderator/creator of this post's community
}) {
    const currentUserId = getCurrentUserId();

    const isOwner =
        currentUserId &&
        post.authorId &&
        String(currentUserId) === String(post.authorId);

    // Only the owner can edit. The owner or a community moderator can delete.
    const canDelete = Boolean(isOwner || canModerate);
    const commentCount = post.comments ?? 0;

    function handleDeleteClick() {
        // Deleting a post also deletes its votes and comments, so ask first.
        const confirmed = window.confirm(
            "Delete this post? Its comments and votes will be deleted too."
        );

        if (confirmed) onDelete(post.id);
    }

    return (
        <div className="post-card">
            <p>{post.community} · Posted by {post.author}</p>

            {editingPostId === post.id ? (
                <EditPostForm
                    post={post}
                    editTitle={editTitle}
                    setEditTitle={setEditTitle}
                    editContent={editContent}
                    setEditContent={setEditContent}
                    onSave={(mediaChanges) =>
                        onSaveEdit(post.id, mediaChanges)
                    }
                    onCancel={onCancelEdit}
                />
            ) : (
                <>
                    <h3>{post.title}</h3>

                    {/* Media-only posts have no text, so don't render an empty paragraph. */}
                    {post.content && <p>{post.content}</p>}

                    {post.media?.length > 0 && (
                        <div className="post-media">
                            {post.media.map((file, index) => {
                                const mediaUrl = file.url?.startsWith("data:")
                                    ? file.url
                                    : `${API_URL}${file.url}`;

                                return (
                                    <div
                                        key={file.filename || index}
                                        className="post-media-item"
                                    >
                                        {file.type === "image" ? (
                                            <img
                                                src={mediaUrl}
                                                alt={`Post image ${index + 1}`}
                                            />
                                        ) : (
                                            <video
                                                src={mediaUrl}
                                                controls
                                            />
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </>
            )}

            {(isOwner || canDelete) && editingPostId !== post.id && (
                <div className="post-management">
                    {isOwner && (
                        <button
                            type="button"
                            onClick={() => onEdit(post)}
                        >
                            Edit
                        </button>
                    )}

                    {canDelete && (
                        <button
                            type="button"
                            onClick={handleDeleteClick}
                        >
                            Delete
                        </button>
                    )}
                </div>
            )}

            <div className="post-actions">
                <VoteButtons
                    postVote={postVote}
                    onVote={onVote}
                />

                <Link to={`/post/${post.id}`} state={{ post }}>
                    💬 {commentCount} {commentCount === 1 ? "Comment" : "Comments"}
                </Link>
            </div>
        </div>
    );
}

export default PostCard;