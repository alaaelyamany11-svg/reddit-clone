
import { FaRedditAlien } from "react-icons/fa";

function ProfileAvatar({ profileImage, avatar }) {
    return (
        <div className="profile-avatar">
            {profileImage ? (
                <img
                    src={profileImage}
                    alt="Profile"
                    className="profile-image"
                />
            ) : avatar ? (
                <span className="profile-emoji">
                    {avatar}
                </span>
            ) : (
                <FaRedditAlien size={55} />
            )}
        </div>
    );
}

export default ProfileAvatar;
