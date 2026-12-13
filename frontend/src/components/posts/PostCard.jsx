
import { Link } from "react-router-dom";
import VoteButtons from "./VoteButtons";
import EditPostForm from "./EditPostForm";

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
    onDelete
}) {
    const currentUserId = getCurrentUserId();

    const isOwner =
        currentUserId &&
        post.authorId &&
        String(currentUserId) === String(post.authorId);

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
                    <p>{post.content}</p>

                    {post.media?.length > 0 && (
                        <div className="post-media">
                            {post.media.map((file, index) => {
                                const mediaUrl = file.url?.startsWith("data:")
                                    ? file.url
                                    : `http://localhost:5000${file.url}`;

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

            {isOwner && editingPostId !== post.id && (
                <div className="post-management">
                    <button
                        type="button"
                        onClick={() => onEdit(post)}
                    >
                        Edit
                    </button>

                    <button
                        type="button"
                        onClick={() => onDelete(post.id)}
                    >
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
