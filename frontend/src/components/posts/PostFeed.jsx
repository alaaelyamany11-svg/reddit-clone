
import PostCard from "./PostCard";

function PostFeed({
    posts,
    getPostVote,
    handleVote,
    editingPostId,
    editTitle,
    setEditTitle,
    editContent,
    setEditContent,
    handleEditPost,
    handleSaveEdit,
    handleCancelEdit,
    handleDeletePost
}) {
    return (
        <div className="posts-container">
            {posts.map((post) => (
                <PostCard
                    key={post.id}
                    post={post}
                    postVote={getPostVote(post.id)}
                    onVote={(voteType) =>
                        handleVote(post.id, voteType)
                    }
                    editingPostId={editingPostId}
                    editTitle={editTitle}
                    setEditTitle={setEditTitle}
                    editContent={editContent}
                    setEditContent={setEditContent}
                    onEdit={handleEditPost}
                    onSaveEdit={handleSaveEdit}
                    onCancelEdit={handleCancelEdit}
                    onDelete={handleDeletePost}
                />
            ))}
        </div>
    );
}

export default PostFeed;
