import { useState } from "react";
import { FaRedditAlien } from "react-icons/fa";
import { FiEdit2, FiSave } from "react-icons/fi";
import "./Profile.css";

function Profile() {
    const [user, setUser] = useState(() =>
        JSON.parse(sessionStorage.getItem("demoUser"))
    );

    const [username, setUsername] = useState(user?.username || "");
    const [bio, setBio] = useState(user?.bio || "");
    const [editing, setEditing] = useState(false);
    const [message, setMessage] = useState("");

    function updateProfile(e) {
        e.preventDefault();

        if (!editing) return;

        if (!username.trim()) {
            setMessage("Username cannot be empty");
            return;
        }

        const updatedUser = {
            ...user,
            username: username.trim(),
            bio: bio
        };

        sessionStorage.setItem(
            "demoUser",
            JSON.stringify(updatedUser)
        );

        setUser(updatedUser);
        setUsername(updatedUser.username);
        setEditing(false);
        setMessage("Profile updated successfully!");
    }

    if (!user || sessionStorage.getItem("token") !== "demo-token") {
        return (
            <div className="profile-page">
                <p>
                    Please <a href="/login">Log In</a> first.
                </p>
            </div>
        );
    }

    return (
        <div className="profile-page">

            <div className="profile-card">

                <div className="profile-banner"></div>

                <div className="profile-avatar">
                    <FaRedditAlien size={55} />
                </div>

                <div className="profile-info">

                    <h1>{user.username}</h1>

                    <p>u/{user.username}</p>

                    <hr />

                    <form onSubmit={updateProfile}>

                        <label>Username</label>

                        <input
                            value={username}
                            onChange={(e) =>
                                setUsername(e.target.value)
                            }
                            readOnly={!editing}
                            required
                        />

                        <label>Email</label>

                        <input
                            value={user.email}
                            readOnly
                        />

                        <label>About</label>

                        <textarea
                            value={bio}
                            onChange={(e) =>
                                setBio(e.target.value)
                            }
                            placeholder="Tell us about yourself"
                            readOnly={!editing}
                            rows={4}
                        />

                        {editing ? (
                            <button
                                key="save"
                                type="submit"
                                className="profile-button"
                            >
                                <FiSave />
                                Save Changes
                            </button>
                        ) : (
                            <button
                                key="edit"
                                type="button"
                                className="profile-button"
                                onClick={(e) => {
                                    e.preventDefault();
                                    setEditing(true);
                                    setMessage("");
                                }}
                            >
                                <FiEdit2 />
                                Edit Profile
                            </button>
                        )}

                        <p className="profile-message">
                            {message}
                        </p>

                    </form>

                </div>

            </div>

        </div>
    );
}

export default Profile;