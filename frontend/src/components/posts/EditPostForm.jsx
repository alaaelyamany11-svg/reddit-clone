
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000";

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
    const [error, setError] = useState("");

    useEffect(() => {
        setExistingMedia(post?.media || []);
        setNewFiles([]);
        setError("");
    }, [post]);

    const handleFileChange = (e) => {
        const selectedFiles = Array.from(e.target.files || []);
        const remainingSlots = 5 - existingMedia.length - newFiles.length;

        if (selectedFiles.length > remainingSlots) {
            setError(`You can add only ${remainingSlots} more file(s). Maximum is 5.`);
            e.target.value = "";
            return;
        }

        const tooLarge = selectedFiles.some(
            file => file.size > 50 * 1024 * 1024
        );

        if (tooLarge) {
            setError("Each file must be 50 MB or smaller.");
            e.target.value = "";
            return;
        }

        setError("");
        setNewFiles(prev => [...prev, ...selectedFiles]);
        e.target.value = "";
    };

    const removeExistingMedia = (filename) => {
        setExistingMedia(prev =>
            prev.filter(file => file.filename !== filename)
        );
    };

    const removeNewFile = (index) => {
        setNewFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleSave = () => {
        if (!editTitle.trim() || !editContent.trim()) {
            setError("Title and content cannot be empty.");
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
                {existingMedia.map((file, index) => (
                    <div className="edit-media-item" key={file.filename || index}>
                        {file.type === "image" ? (
                            <img
                                src={`${API_URL}${file.url}`}
                                alt={`Current media ${index + 1}`}
                            />
                        ) : (
                            <video
                                src={`${API_URL}${file.url}`}
                                controls
                            />
                        )}

                        <button
                            type="button"
                            onClick={() => removeExistingMedia(file.filename)}
                        >
                            Remove
                        </button>
                    </div>
                ))}

                {existingMedia.length === 0 && <p>No current media.</p>}
            </div>

            <h4>Add new images or videos</h4>

            <input
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={handleFileChange}
                disabled={existingMedia.length + newFiles.length >= 5}
            />

            <div className="edit-media-list">
                {newFiles.map((file, index) => (
                    <div className="edit-media-item" key={`${file.name}-${index}`}>
                        {file.type.startsWith("image/") ? (
                            <img
                                src={URL.createObjectURL(file)}
                                alt={file.name}
                            />
                        ) : (
                            <video
                                src={URL.createObjectURL(file)}
                                controls
                            />
                        )}

                        <p>{file.name}</p>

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
                {existingMedia.length + newFiles.length} / 5 media files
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
