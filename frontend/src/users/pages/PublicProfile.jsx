import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { FaRedditAlien } from "react-icons/fa";
import { API_URL } from "../../apiConfig";
import "./PublicProfile.css";

function PublicProfile() {
    const { id } = useParams();
    const [user, setUser] = useState(null);
    const [message, setMessage] = useState("");

    useEffect(() => {
        async function fetchUser() {
            const token = sessionStorage.getItem("token");

            if (!token) {
                window.location.href = "/login";
                return;
            }

            try {
                const response = await fetch(
                    `${API_URL}/api/auth/users/${id}`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    setMessage(data.message);
                    return;
                }

                setUser(data);

            } catch {
                setMessage("Failed to load profile");
            }
        }

        fetchUser();
    }, [id]);

    if (message) return <p>{message}</p>;
    if (!user) return <p>Loading...</p>;

    return (
        <div className="public-profile">
            <div
                className="public-banner"
                style={{ backgroundColor: user.bannerColor }}
            />

            <div className="public-avatar">
                {user.profileImage ? (
                    <img src={user.profileImage} alt="Avatar" />
                ) : user.avatar ? (
                    user.avatar
                ) : (
                    <FaRedditAlien />
                )}
            </div>

            <div className="public-info">
                <h2>{user.displayName || user.username}</h2>
                <p>u/{user.username}</p>
                <p>{user.bio || "No bio yet"}</p>
            </div>
        </div>
    );
}

export default PublicProfile;