import { useState } from "react";
import { FiSearch } from "react-icons/fi";
import { FaRedditAlien } from "react-icons/fa";
import { mockUsers } from "../mockData";
import "./SearchUsers.css";

function SearchUsers() {
    const [username, setUsername] = useState("");
    const [users, setUsers] = useState([]);
    const [message, setMessage] = useState("");

    function searchUsers(e) {
        e.preventDefault();

        const searchValue = username.trim().toLowerCase();

        if (!searchValue) {
            return;
        }

        const results = mockUsers.filter((user) =>
            user.username.toLowerCase().includes(searchValue)
        );

        setUsers(results);

        if (results.length === 0) {
            setMessage("No users found");
        } else {
            setMessage("");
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
                        onChange={(e) =>
                            setUsername(e.target.value)
                        }
                        required
                    />

                </div>

                <button
                    type="submit"
                    disabled={!username.trim()}
                >
                    Search
                </button>

            </form>

            <div className="search-tabs">
                <span>People</span>
            </div>

            <p className="search-message">
                {message}
            </p>

            <div className="search-results">

                {users.map((user) => (
                    <div
                        className="search-user-card"
                        key={user._id}
                    >

                        <div className="search-avatar">
                            <FaRedditAlien size={28} />
                        </div>

                        <div className="search-user-info">

                            <h3>u/{user.username}</h3>

                            <p>
                                {user.bio || "No bio available"}
                            </p>

                        </div>

                    </div>
                ))}

            </div>

        </div>
    );
}

export default SearchUsers;