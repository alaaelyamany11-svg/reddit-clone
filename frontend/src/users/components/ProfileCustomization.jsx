
import { FaRedditAlien } from "react-icons/fa";

const emojis = ["😎", "🤖", "🐱", "🐼", "🦊", "👽", "🐸", "🦋"];

const colors = [
    "#b83900",
    "#2563eb",
    "#7c3aed",
    "#16835e",
    "#be185d",
    "#374151"
];

function ProfileCustomization({
    setForm,
    uploadImage,
    change,
    loading
}) {
    return (
        <div className="profile-customization">

            <h3>Customize Profile</h3>

            <label>Upload Photo</label>

            <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={uploadImage}
                disabled={loading}
            />

            <label>Choose Avatar</label>

            <div className="emoji-options">
                {["", ...emojis].map(emoji => (
                    <button
                        type="button"
                        key={emoji}
                        disabled={loading}
                        aria-label={emoji || "Default avatar"}
                        className="emoji-option"
                        onClick={() =>
                            setForm(prev => ({
                                ...prev,
                                avatar: emoji,
                                profileImage: ""
                            }))
                        }
                    >
                        {emoji || <FaRedditAlien />}
                    </button>
                ))}
            </div>

            <label>Banner Color</label>

            <div className="banner-colors">
                {colors.map(color => (
                    <button
                        type="button"
                        key={color}
                        disabled={loading}
                        className="color-option"
                        aria-label={`Banner color ${color}`}
                        style={{ backgroundColor: color }}
                        onClick={() => change("bannerColor", color)}
                    />
                ))}
            </div>

        </div>
    );
}

export default ProfileCustomization;
