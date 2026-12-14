import { useEffect, useState } from "react";

const MAX_FILES = 5;
const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MAX_TOTAL_SIZE = 8 * 1024 * 1024;

const ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "video/mp4",
    "video/webm",
    "video/quicktime"
];

function CreatePostForm({
    title,
    setTitle,
    content,
    setContent,
    communities = [],
    selectedCommunityId,
    setSelectedCommunityId,
    files = [],
    setFiles,
    onSubmit,
    submitting = false // optional: pass true while the request is in flight to block double posts
}) {
    const [previews, setPreviews] = useState([]);
    const [error, setError] = useState("");

    // Create and clean up preview URLs
    useEffect(() => {
        const urls = files.map(file => ({
            file,
            url: URL.createObjectURL(file)
        }));

        setPreviews(urls);

        return () => {
            urls.forEach(item => URL.revokeObjectURL(item.url));
        };
    }, [files]);

    function handleFileChange(event) {
        const selectedFiles = Array.from(event.target.files || []);

        // Safe to reset now: selectedFiles already holds the File objects.
        event.target.value = "";

        if (selectedFiles.length === 0) return;

        if (files.length + selectedFiles.length > MAX_FILES) {
            setError(`You can upload a maximum of ${MAX_FILES} files.`);
            return;
        }

        const problems = [];
        const validFiles = [];

        for (const file of selectedFiles) {
            if (!ALLOWED_TYPES.includes(file.type)) {
                problems.push(`${file.name} is not a supported image or video.`);
                continue;
            }

            if (file.size > MAX_FILE_SIZE) {
                problems.push(`${file.name} is larger than 2 MB.`);
                continue;
            }

            validFiles.push(file);
        }

        const currentSize = files.reduce(
            (total, file) => total + file.size,
            0
        );

        const selectedSize = validFiles.reduce(
            (total, file) => total + file.size,
            0
        );

        if (currentSize + selectedSize > MAX_TOTAL_SIZE) {
            setError("Total media size cannot exceed 8 MB.");
            return;
        }

        if (validFiles.length > 0) {
            setFiles(previous => [...previous, ...validFiles]);
        }

        // Show every problem together; empty string clears an old error.
        setError(problems.join(" "));
    }

    function removeFile(index) {
        setFiles(previous => previous.filter((_, i) => i !== index));
        setError("");
    }

    // A post needs a title plus text, media, or both.
    function handleSubmit(event) {
        if (!title.trim()) {
            event.preventDefault();
            setError("Title is required.");
            return;
        }

        if (!content.trim() && files.length === 0) {
            event.preventDefault();
            setError("Write something or add an image or video.");
            return;
        }

        setError("");
        onSubmit(event);
    }

    return (
        <form className="create-post-form" onSubmit={handleSubmit}>
            <h3>Create a Post</h3>

            <select
                value={selectedCommunityId}
                onChange={e => setSelectedCommunityId(e.target.value)}
                required
            >
                <option value="">Choose a community</option>

                {communities.map(community => (
                    <option key={community._id} value={community._id}>
                        r/{community.name}
                    </option>
                ))}
            </select>

            <input
                type="text"
                placeholder="Post title..."
                value={title}
                onChange={e => setTitle(e.target.value)}
                maxLength={300}
                required
            />

            <textarea
                placeholder="What do you want to share? (optional when you add media)"
                value={content}
                onChange={e => setContent(e.target.value)}
            />

            <div className="media-upload">
                <label htmlFor="post-media">
                    Add images or videos
                </label>

                <input
                    id="post-media"
                    type="file"
                    accept={ALLOWED_TYPES.join(",")}
                    multiple
                    onChange={handleFileChange}
                    disabled={files.length >= MAX_FILES}
                />
            </div>

            {previews.length > 0 && (
                <div className="media-preview">
                    {previews.map((item, index) => (
                        <div className="media-preview-item" key={`${item.file.name}-${index}`}>
                            {item.file.type.startsWith("image/") ? (
                                <img src={item.url} alt={item.file.name} />
                            ) : (
                                <video src={item.url} controls />
                            )}

                            <button
                                type="button"
                                onClick={() => removeFile(index)}
                            >
                                Remove
                            </button>

                            <small>{item.file.name}</small>
                        </div>
                    ))}
                </div>
            )}

            {error && <p className="create-post-error">{error}</p>}

            <button type="submit" disabled={submitting}>
                {submitting ? "Posting..." : "Create Post"}
            </button>
        </form>
    );
}

export default CreatePostForm;