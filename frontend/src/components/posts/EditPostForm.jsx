
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000";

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
    onCancel
}) {
    const [existingMedia, setExistingMedia] = useState(post?.media || []);
    const [newFiles, setNewFiles] = useState([]);
    const [newPreviews, setNewPreviews] = useState([]);
    const [error, setError] = useState("");

    useEffect(() => {
        setExistingMedia(post?.media || []);
        setNewFiles([]);
        setError("");
    }, [post]);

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

        const remainingSlots =
            MAX_FILES - existingMedia.length - newFiles.length;

        if (selectedFiles.length > remainingSlots) {
            setError(
                `You can add only ${remainingSlots} more file(s). Maximum is 5.`
            );
            e.target.value = "";
            return;
        }

        const validFiles = [];

        for (const file of selectedFiles) {
            if (!ALLOWED_TYPES.includes(file.type)) {
                setError(`${file.name} is not a supported image or video.`);
                continue;
            }

            if (file.size > MAX_FILE_SIZE) {
                setError(`${file.name} is larger than 2 MB.`);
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
            e.target.value = "";
            return;
        }

        setNewFiles(prev => [...prev, ...validFiles]);

        if (validFiles.length > 0) {
            setError("");
        }

        e.target.value = "";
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
        if (!editTitle.trim() || !editContent.trim()) {
            setError("Title and content cannot be empty.");
            return;
        }

        if (existingMedia.length + newFiles.length > MAX_FILES) {
            setError("A post can contain a maximum of 5 media files.");
            return;
        }

        if (totalMediaSize > MAX_TOTAL_SIZE) {
            setError("Total media size cannot exceed 8 MB.");
            return;
        }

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
            />

            <textarea
                value={editContent}
                onChange={e => setEditContent(e.target.value)}
                placeholder="Write your post..."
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
                accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,video/quicktime"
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

            <button type="button" onClick={handleSave}>
                Save
            </button>

            <button type="button" onClick={onCancel}>
                Cancel
            </button>
        </div>
    );
}

export default EditPostForm;
