import { useEffect, useState } from "react";


const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MAX_TOTAL_SIZE = 8 * 1024 * 1024;
const MAX_FILES = 5;

const ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "video/mp4",
    "video/webm",
    "video/quicktime"
];

// Get the actual size of existing Base64 media.
function getMediaSize(file) {
    if (!file?.url) return 0;

    const match = file.url.match(
        /^data:[^;]+;base64,(.+)$/
    );

    if (!match) {
        // Legacy local media URL.
        return 0;
    }

    const base64 = match[1];
    const padding = (base64.match(/=*$/) || [""])[0].length;

    return Math.floor(base64.length * 3 / 4) - padding;
}

function EditPostForm({
    post,
    editTitle,
    setEditTitle,
    editContent,
    setEditContent,
    onSave,
    onCancel,
    saving = false // optional: pass true while the request is in flight to block double saves
}) {
    const [existingMedia, setExistingMedia] = useState(post?.media || []);
    const [newFiles, setNewFiles] = useState([]);
    const [newPreviews, setNewPreviews] = useState([]);
    const [error, setError] = useState("");

    // Reset only when a different post is opened for editing. Depending on the whole `post`
    // object would wipe unsaved changes whenever the parent re-creates it (refetch, re-map, etc.).
    const postKey = post?.id ?? post?._id;

    useEffect(() => {
        setExistingMedia(post?.media || []);
        setNewFiles([]);
        setError("");
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [postKey]);

    // Create and clean up preview URLs.
    useEffect(() => {
        const previews = newFiles.map(file => ({
            file,
            url: URL.createObjectURL(file)
        }));

        setNewPreviews(previews);

        return () => {
            previews.forEach(item => {
                URL.revokeObjectURL(item.url);
            });
        };
    }, [newFiles]);

    // Calculate existing media size + new files size.
    const existingSize = existingMedia.reduce(
        (total, file) => total + getMediaSize(file),
        0
    );

    const newFilesSize = newFiles.reduce(
        (total, file) => total + file.size,
        0
    );

    const totalMediaSize = existingSize + newFilesSize;

    const handleFileChange = (e) => {
        const selectedFiles = Array.from(e.target.files || []);

        // Safe to reset now: selectedFiles already holds the File objects.
        e.target.value = "";

        if (selectedFiles.length === 0) return;

        const remainingSlots =
            MAX_FILES - existingMedia.length - newFiles.length;

        if (selectedFiles.length > remainingSlots) {
            setError(
                `You can add only ${Math.max(0, remainingSlots)} more file(s). Maximum is ${MAX_FILES}.`
            );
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

        const selectedSize = validFiles.reduce(
            (total, file) => total + file.size,
            0
        );

        if (totalMediaSize + selectedSize > MAX_TOTAL_SIZE) {
            setError("Total media size (existing + new) cannot exceed 8 MB.");
            return;
        }

        if (validFiles.length > 0) {
            setNewFiles(prev => [...prev, ...validFiles]);
        }

        // Show every problem together; empty string clears an old error.
        setError(problems.join(" "));
    };

    const removeExistingMedia = (filename) => {
        setExistingMedia(prev =>
            prev.filter(file => file.filename !== filename)
        );
        setError("");
    };

    const removeNewFile = (index) => {
        setNewFiles(prev => prev.filter((_, i) => i !== index));
        setError("");
    };

    const handleSave = () => {
        if (!editTitle.trim()) {
            setError("Title cannot be empty.");
            return;
        }

        const mediaCount = existingMedia.length + newFiles.length;

        // Text is optional as long as the post keeps at least one media file.
        if (!editContent.trim() && mediaCount === 0) {
            setError("A post needs text or at least one image or video.");
            return;
        }

        if (mediaCount > MAX_FILES) {
            setError("A post can contain a maximum of 5 media files.");
            return;
        }

        if (totalMediaSize > MAX_TOTAL_SIZE) {
            setError("Total media size cannot exceed 8 MB.");
            return;
        }

        setError("");

        onSave({
            files: newFiles,
            removedMedia: (post?.media || [])
                .filter(file =>
                    !existingMedia.some(
                        current => current.filename === file.filename
                    )
                )
                .map(file => file.filename)
        });
    };

    return (
        <div className="edit-post-form">
            <input
                type="text"
                value={editTitle}
                onChange={e => setEditTitle(e.target.value)}
                placeholder="Post title"
                maxLength={300}
            />

            <textarea
                value={editContent}
                onChange={e => setEditContent(e.target.value)}
                placeholder="Write your post... (optional if the post has media)"
            />

            <h4>Current media</h4>

            <div className="edit-media-list">
                {existingMedia.map((file, index) => {
                    const mediaUrl = file.url?.startsWith("data:")
                        ? file.url
                        : `${API_URL}${file.url}`;

                    return (
                        <div
                            className="edit-media-item"
                            key={file.filename || index}
                        >
                            {file.type === "image" ? (
                                <img
                                    src={mediaUrl}
                                    alt={`Current media ${index + 1}`}
                                />
                            ) : (
                                <video
                                    src={mediaUrl}
                                    controls
                                />
                            )}

                            <button
                                type="button"
                                onClick={() =>
                                    removeExistingMedia(file.filename)
                                }
                            >
                                Remove
                            </button>
                        </div>
                    );
                })}

                {existingMedia.length === 0 && (
                    <p>No current media.</p>
                )}
            </div>

            <h4>Add new images or videos</h4>

            <input
                type="file"
                accept={ALLOWED_TYPES.join(",")}
                multiple
                onChange={handleFileChange}
                disabled={
                    existingMedia.length + newFiles.length >= MAX_FILES
                }
            />

            <div className="edit-media-list">
                {newPreviews.map((item, index) => (
                    <div
                        className="edit-media-item"
                        key={`${item.file.name}-${index}`}
                    >
                        {item.file.type.startsWith("image/") ? (
                            <img
                                src={item.url}
                                alt={item.file.name}
                            />
                        ) : (
                            <video
                                src={item.url}
                                controls
                            />
                        )}

                        <p>{item.file.name}</p>

                        <button
                            type="button"
                            onClick={() => removeNewFile(index)}
                        >
                            Remove
                        </button>
                    </div>
                ))}
            </div>

            <p>
                {existingMedia.length + newFiles.length} / {MAX_FILES} media files
            </p>

            <p>
                Total size: {(totalMediaSize / (1024 * 1024)).toFixed(2)} MB / 8 MB
            </p>

            {error && <p className="edit-error">{error}</p>}

            <button type="button" onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : "Save"}
            </button>

            <button type="button" onClick={onCancel} disabled={saving}>
                Cancel
            </button>
        </div>
    );
}

export default EditPostForm;