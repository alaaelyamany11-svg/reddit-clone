import PostCard from "./PostCard";

function PostFeed({
    posts = [],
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
    handleDeletePost,
    // Optional: (post) => boolean. Return true when the current user is a moderator/creator
    // of that post's community, so the Delete button shows on other people's posts.
    canModeratePost = () => false
}) {
    if (posts.length === 0) {
        return (
            <div className="posts-container">
                <p className="no-posts">No posts yet.</p>
            </div>
        );
    }

    return (
        <div className="posts-container">
            {posts.map((post) => (
                <PostCard
                    key={post.id}
                    post={post}
                    postVote={getPostVote(post.id)}
                    onVote={(voteType) => handleVote(post.id, voteType)}
                    editingPostId={editingPostId}
                    editTitle={editTitle}
                    setEditTitle={setEditTitle}
                    editContent={editContent}
                    setEditContent={setEditContent}
                    onEdit={handleEditPost}
                    onSaveEdit={handleSaveEdit}
                    onCancelEdit={handleCancelEdit}
                    onDelete={handleDeletePost}
                    canModerate={canModeratePost(post)}
                />
            ))}
        </div>
    );
}

export default PostFeed;