
function CreatePostForm({ title, setTitle, content, setContent, onSubmit }) {
    return (
        <form className="create-post-form" onSubmit={onSubmit}>
            <h3>Create a Post</h3>

            <input
                type="text"
                placeholder="Post title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
            />

            <textarea
                placeholder="What do you want to share?"
                value={content}
                onChange={(e) => setContent(e.target.value)}
            />

            <button type="submit">
                Create Post
            </button>
        </form>
    );
}

export default CreatePostForm;
