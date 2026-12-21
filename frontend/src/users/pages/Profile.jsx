import { useState, useEffect } from "react";
import { FiEdit2, FiSave } from "react-icons/fi";
import ProfileAvatar from "../components/ProfileAvatar";
import ProfileCustomization from "../components/ProfileCustomization";
import { API_URL } from "../../apiConfig";
import "./Profile.css";

function Profile() {
    const [user, setUser] = useState(null);
    const [form, setForm] = useState({});
    const [editing, setEditing] = useState(false);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);

    const token = sessionStorage.getItem("token");

    useEffect(() => {
        async function getProfile() {
            if (!token) {
                setFetching(false);
                return;
            }

            try {
                const response = await fetch(
                    `${API_URL}/api/auth/profile`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (response.status === 401) {
                    sessionStorage.removeItem("token");
                    window.location.href = "/login";
                    return;
                }

                if (!response.ok) {
                    setMessage(data.message);
                    return;
                }

                setUser(data);
                setForm(data);

            } catch {
                setMessage("Unable to connect to the server");
            } finally {
                setFetching(false);
            }
        }

        getProfile();
    }, [token]);

    function change(field, value) {
        setForm(prev => ({
            ...prev,
            [field]: value
        }));
    }

    function uploadImage(e) {
        const file = e.target.files[0];

        if (!file) return;

        if (
            !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
            file.size > 1024 * 1024
        ) {
            setMessage("Choose a JPG, PNG or WebP image under 1 MB");
            return;
        }

        const reader = new FileReader();

        setLoading(true);

        reader.onload = () => {
            setForm(prev => ({
                ...prev,
                profileImage: reader.result,
                avatar: ""
            }));

            setLoading(false);
            setMessage("");
        };

        reader.onerror = () => {
            setLoading(false);
            setMessage("Unable to read image");
        };

        reader.readAsDataURL(file);
    }
        async function updateProfile(e) {
        e.preventDefault();

        if (!editing || loading) return;

        if (!form.username?.trim()) {
            setMessage("Username cannot be empty");
            return;
        }

        setLoading(true);
        setMessage("");

        try {
            const response = await fetch(
                `${API_URL}/api/auth/profile`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        username: form.username.trim(),
                        bio: form.bio || "",
                        displayName: form.displayName || "",
                        avatar: form.avatar || "",
                        profileImage: form.profileImage || "",
                        bannerColor: form.bannerColor || "#b83900",
                        gender: form.gender || "",
                        website: form.website || ""
                    })
                }
            );

            const data = await response.json();

            if (response.status === 401) {
                sessionStorage.removeItem("token");
                window.location.href = "/login";
                return;
            }

            if (!response.ok) {
                setMessage(data.message);
                return;
            }

            setUser(data.user);
            setForm(data.user);
            setEditing(false);
            setMessage("Profile updated successfully!");

        } catch {
            setMessage("Unable to save profile");
        } finally {
            setLoading(false);
        }
    }

    if (fetching) {
        return (
            <div className="profile-page">
                <p>Loading profile...</p>
            </div>
        );
    }

    if (!token || token === "demo-token") {
        return (
            <div className="profile-page">
                <p>Please <a href="/login">Log In</a> first.</p>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="profile-page">
                <p>{message || "Unable to load profile"}</p>
            </div>
        );
    }
        return (
        <div className="profile-page">
            <div className="profile-card">

                <div
                    className="profile-banner"
                    style={{
                        backgroundColor: form.bannerColor || "#b83900"
                    }}
                />

                <ProfileAvatar
                    profileImage={form.profileImage}
                    avatar={form.avatar}
                />

                <div className="profile-info">

                    <h1>{user.displayName || user.username}</h1>

                    <p>u/{user.username}</p>

                    <hr />

                    <form onSubmit={updateProfile}>

                        {editing && (
                            <ProfileCustomization
                                setForm={setForm}
                                uploadImage={uploadImage}
                                change={change}
                                loading={loading}
                            />
                        )}

                        <h3>Profile Information</h3>

                        {[
                            ["displayName", "Display Name"],
                            ["username", "Username"],
                            ["email", "Email"],
                            ["website", "Website / Social Link"]
                        ].map(([field, label]) => (
                            <div className="profile-field" key={field}>

                                <label htmlFor={field}>
                                    {label}
                                </label>

                                <input
                                    id={field}
                                    value={form[field] || ""}
                                    onChange={e =>
                                        change(field, e.target.value)
                                    }
                                    readOnly={
                                        !editing ||
                                        loading ||
                                        field === "email"
                                    }
                                    required={field === "username"}
                                    type={
                                        field === "website"
                                            ? "url"
                                            : "text"
                                    }
                                />

                            </div>
                        ))}

                        <label htmlFor="gender">
                            Gender (Optional)
                        </label>

                        <select
                            id="gender"
                            value={form.gender || ""}
                            onChange={e =>
                                change("gender", e.target.value)
                            }
                            disabled={!editing || loading}
                        >
                            <option value="" disabled hidden>
                                Select gender
                            </option>
                            <option>Female</option>
                            <option>Male</option>
                            <option>Prefer not to say</option>
                        </select>

                        <label htmlFor="bio">About</label>

                        <textarea
                            id="bio"
                            value={form.bio || ""}
                            onChange={e =>
                                change("bio", e.target.value)
                            }
                            readOnly={!editing || loading}
                            rows={4}
                        />

                        {editing ? (
                            <div className="profile-actions" key="actions">

                                <button
                                    type="submit"
                                    className="profile-button"
                                    disabled={loading}
                                >
                                    <FiSave />
                                    {loading ? "Please wait..." : "Save Changes"}
                                </button>

                                <button
                                    type="button"
                                    className="profile-cancel"
                                    disabled={loading}
                                    onClick={() => {
                                        setForm(user);
                                        setEditing(false);
                                        setMessage("");
                                    }}
                                >
                                    Cancel
                                </button>

                            </div>
                        ) : (
                            <button
                                key="edit"
                                type="button"
                                className="profile-button"
                                onClick={() => {
                                    setEditing(true);
                                    setMessage("");
                                }}
                            >
                                <FiEdit2 /> Edit Profile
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
