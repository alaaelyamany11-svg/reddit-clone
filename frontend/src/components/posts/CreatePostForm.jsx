
import { useEffect, useState } from "react";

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
    onSubmit
}) {
    const [previews, setPreviews] = useState([]);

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

        if (files.length + selectedFiles.length > 5) {
            alert("You can upload a maximum of 5 files.");
            event.target.value = "";
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/gif",
            "image/webp",
            "video/mp4",
            "video/webm",
            "video/quicktime"
        ];

        const validFiles = [];

        for (const file of selectedFiles) {
            if (!allowedTypes.includes(file.type)) {
                alert(`${file.name} is not a supported image or video.`);
                continue;
            }

            if (file.size > 2 * 1024 * 1024) {
                alert(`${file.name} is larger than 2 MB.`);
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

        if (currentSize + selectedSize > 8 * 1024 * 1024) {
            alert("Total media size cannot exceed 8 MB.");
            event.target.value = "";
            return;
        }

        setFiles(previous => [...previous, ...validFiles]);
        event.target.value = "";
    }

    function removeFile(index) {
        setFiles(previous => previous.filter((_, i) => i !== index));
    }

    return (
        <form className="create-post-form" onSubmit={onSubmit}>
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
                required
            />

            <textarea
                placeholder="What do you want to share?"
                value={content}
                onChange={e => setContent(e.target.value)}
                required
            />

            <div className="media-upload">
                <label htmlFor="post-media">
                    Add images or videos
                </label>

                <input
                    id="post-media"
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,video/quicktime"
                    multiple
                    onChange={handleFileChange}
                    disabled={files.length >= 5}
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

            <button type="submit">
                Create Post
            </button>
        </form>
    );
}

export default CreatePostForm;
