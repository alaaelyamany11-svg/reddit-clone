import { useState } from "react";
import { FiSearch } from "react-icons/fi";
import UserCard from "../components/UserCard";
import { API_URL } from "../../apiConfig";
import "./SearchUsers.css";

function SearchUsers() {
    const [username, setUsername] = useState("");
    const [users, setUsers] = useState([]);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    async function searchUsers(e) {
        e.preventDefault();

        const searchValue = username.trim();
        const token = sessionStorage.getItem("token");

        if (!searchValue) return;

        if (!token || token === "demo-token") {
            setMessage("Please log in first");
            return;
        }

        setLoading(true);
        setMessage("");
        setUsers([]);

        try {
            const response = await fetch(
                `${API_URL}/api/auth/search?username=${encodeURIComponent(searchValue)}`,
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

            setUsers(data);

            if (data.length === 0) {
                setMessage("No users found");
            }

        } catch {
            setMessage("Unable to connect to the server");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="search-page">

            <h1>Search Reddit</h1>

            <form
                className="search-form"
                onSubmit={searchUsers}
            >
                <div className="search-input">

                    <FiSearch size={22} />

                    <input
                        type="text"
                        placeholder="Search by username"
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        required
                    />

                </div>

                <button
                    type="submit"
                    disabled={!username.trim() || loading}
                >
                    {loading ? "Searching..." : "Search"}
                </button>

            </form>

            <div className="search-tabs">
                <span>People</span>
            </div>

            <p className="search-message">
                {message}
            </p>

            <div className="search-results">

                {users.map(user => (
                    <UserCard
                        key={user._id}
                        user={user}
                    />
                ))}

            </div>

        </div>
    );
}

export default SearchUsers;