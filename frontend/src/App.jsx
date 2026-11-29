import {
    BrowserRouter,
    Routes,
    Route,
    Link
} from "react-router-dom";

import { FaReddit } from "react-icons/fa";

import {
    FiSearch,
    FiHome,
    FiTrendingUp,
    FiUser,
    FiLogOut,
    FiPlus
} from "react-icons/fi";

import Register from "./pages/Register";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import SearchUsers from "./pages/SearchUsers";

import "./App.css";

function Navbar() {
    const token =
        sessionStorage.getItem("token") === "demo-token";

    function logout() {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("demoUser");
        window.location.href = "/";
    }

    return (
        <header className="reddit-navbar">

            <Link to="/" className="reddit-logo">
                <FaReddit size={38} />
                <span>reddit</span>
            </Link>

            <Link to="/search" className="reddit-search">
                <FiSearch size={22} />
                <span>Search Reddit</span>
            </Link>

            <div className="navbar-actions">

                {token ? (
                    <>
                        <Link
                            to="/profile"
                            className="nav-button"
                        >
                            <FiUser size={20} />
                            Profile
                        </Link>

                        <button
                            className="nav-button"
                            onClick={logout}
                        >
                            <FiLogOut size={20} />
                            Log Out
                        </button>
                    </>
                ) : (
                    <>
                        <Link
                            to="/register"
                            className="signup-button"
                        >
                            Sign Up
                        </Link>

                        <Link
                            to="/login"
                            className="login-button"
                        >
                            Log In
                        </Link>
                    </>
                )}

            </div>

        </header>
    );
}

function Sidebar() {
    return (
        <aside className="reddit-sidebar">

            <Link to="/">
                <FiHome size={22} />
                Home
            </Link>

            <div className="sidebar-item">
                <FiTrendingUp size={22} />
                Popular
            </div>

            <Link to="/search">
                <FiSearch size={22} />
                Explore
            </Link>

            <hr />

            <p className="sidebar-title">
                COMMUNITIES
            </p>

            <div className="sidebar-item">
                <FiPlus size={22} />
                Create a community
            </div>

            <hr />

            <p className="sidebar-title">
                RESOURCES
            </p>

            <div className="sidebar-item">
                <FaReddit size={22} />
                About Reddit
            </div>

        </aside>
    );
}

function Home() {
    return (
        <div className="reddit-home">

            <h2>Welcome to Reddit</h2>

            <p>
                Discover communities and join the conversation.
            </p>

        </div>
    );
}

function App() {
    return (
        <BrowserRouter>

            <Navbar />

            <div className="reddit-layout">

                <Sidebar />

                <main className="reddit-content">

                    <Routes>

                        <Route
                            path="/"
                            element={<Home />}
                        />

                        <Route
                            path="/login"
                            element={
                                <>
                                    <Home />
                                    <Login />
                                </>
                            }
                        />

                        <Route
                            path="/register"
                            element={
                                <>
                                    <Home />
                                    <Register />
                                </>
                            }
                        />

                        <Route
                            path="/profile"
                            element={<Profile />}
                        />

                        <Route
                            path="/search"
                            element={<SearchUsers />}
                        />

                    </Routes>

                </main>

            </div>

        </BrowserRouter>
    );
}

export default App;