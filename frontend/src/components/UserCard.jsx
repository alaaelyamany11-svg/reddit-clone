import { FaRedditAlien } from "react-icons/fa";
import { useNavigate } from "react-router-dom";

function UserCard({ user }) {
    const navigate = useNavigate();

    return (
        <div
            className="search-user-card"
            onClick={() => navigate(`/user/${user._id}`)}
            style={{ cursor: "pointer" }}
        >

            <div className="search-avatar">
                {user.profileImage ? (
                    <img
                        src={user.profileImage}
                        alt={user.username}
                        style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            borderRadius: "50%"
                        }}
                    />
                ) : user.avatar ? (
                    <span style={{ fontSize: "28px" }}>
                        {user.avatar}
                    </span>
                ) : (
                    <FaRedditAlien size={28} />
                )}
            </div>

            <div className="search-user-info">

                <h3>
                    {user.displayName || `u/${user.username}`}
                </h3>

                {user.displayName && (
                    <p>u/{user.username}</p>
                )}

                <p>{user.bio || "No bio available"}</p>

            </div>

        </div>
    );
}

export default UserCard;