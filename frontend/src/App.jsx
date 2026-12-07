import {
    BrowserRouter,
    Routes,
    Route,
    Link,
    useNavigate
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
import { useState } from "react";
import PostPage from "./pages/PostPage";

import CreateCommunity, {
    initialCommunities, CommunitySearch, CommunityPage
} from "./communities/communities";

import "./App.css";

function Navbar() {
   const token = sessionStorage.getItem("token");
const isLoggedIn = !!token && token !== "demo-token";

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

                {isLoggedIn ? (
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

function Sidebar({ communities, onCreate }) {
    const [showCreate, setShowCreate] = useState(false);
    const navigate = useNavigate();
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

            <Link to="/communities">
                <FiSearch size={22} />
                Explore
            </Link>

            <hr />

            <p className="sidebar-title">
                COMMUNITIES
            </p>

            <div className="sidebar-item" onClick={() => setShowCreate(true)}
                style={{ cursor: "pointer" }}>
                <FiPlus size={22} />
                Create a community
            </div>

            {communities.filter(c => c.joined).map(c => (
                <Link key={c.name} to={`/r/${c.name}`}>
                    <FaReddit size={22} color="#ff4500" />
                    r/{c.name}
                </Link>
            ))}

            {showCreate && <CreateCommunity
                communities={communities}
                onClose={() => setShowCreate(false)}
                onCreate={c => {
                    onCreate(c);
                    navigate(`/r/${c.name}`);
                }}
            />}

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


function Home({ posts, setPosts, postVotes, setPostVotes,
    communityName = "programming", createOnly = false }) {
    // Edit states
    const [editingPostId, setEditingPostId] = useState(null);
    const [editTitle, setEditTitle] = useState("");
    const [editContent, setEditContent] = useState("");

    // Create post states
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");

    // Sorting state
    const [sortBy, setSortBy] = useState("new");
    const [selectedCommunity, setSelectedCommunity] = useState("all");

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const postsPerPage = 2;

    // Get votes of a specific post
    const getPostVote = (postId) => {
        return postVotes.find((post) => post.id === postId);
    };
const filteredPosts = selectedCommunity === "all"
    ? posts
    : posts.filter(
        (post) => post.community === selectedCommunity
    );
    // Sort posts
    const sortedPosts = [...filteredPosts].sort((a, b) => {
        if (sortBy === "top") {
            const votesA = getPostVote(a.id)?.votes ?? a.votes;
            const votesB = getPostVote(b.id)?.votes ?? b.votes;

            return votesB - votesA;
        }

        return 0;
    });

    // Pagination calculations
    const totalPages = Math.max(
        1,
        Math.ceil(sortedPosts.length / postsPerPage)
    );

    const startIndex = (currentPage - 1) * postsPerPage;

    const currentPosts = sortedPosts.slice(
        startIndex,
        startIndex + postsPerPage
    );

    // Voting function
    const handleVote = (postId, voteType) => {
        setPostVotes((currentVotes) =>
            currentVotes.map((post) => {
                if (post.id === postId) {
                    let newVote = post.votes;
                    let newUserVote = voteType;

                    if (post.userVote === voteType) {
                        newVote -= voteType;
                        newUserVote = 0;
                    } else {
                        newVote += voteType - post.userVote;
                    }

                    return {
                        ...post,
                        votes: newVote,
                        userVote: newUserVote
                    };
                }

                return post;
            })
        );
    };

    // Create post function
    const handleCreatePost = (e) => {
        e.preventDefault();

        if (title.trim() === "" || content.trim() === "") {
            return;
        }

        const newPost = {
            id: Date.now(),
            community: `r/${communityName}`,
            author: "You",
            title: title,
            content: content,
            votes: 0,
            comments: 0
        };

        setPosts((currentPosts) => [newPost, ...currentPosts]);

        setPostVotes((currentVotes) => [
            ...currentVotes,
            {
                id: newPost.id,
                votes: 0,
                userVote: 0
            }
        ]);

        setTitle("");
        setContent("");
        setCurrentPage(1);
    };

    // Edit post function
    const handleEditPost = (post) => {
        setEditingPostId(post.id);
        setEditTitle(post.title);
        setEditContent(post.content);
    };

    // Save edited post
    const handleSaveEdit = (postId) => {
        if (editTitle.trim() === "" || editContent.trim() === "") {
            return;
        }

        setPosts((currentPosts) =>
            currentPosts.map((post) =>
                post.id === postId
                    ? {
                        ...post,
                        title: editTitle,
                        content: editContent
                    }
                    : post
            )
        );

        setEditingPostId(null);
        setEditTitle("");
        setEditContent("");
    };

    // Delete post function
    const handleDeletePost = (postId) => {
        setPosts((currentPosts) =>
            currentPosts.filter((post) => post.id !== postId)
        );

        setPostVotes((currentVotes) =>
            currentVotes.filter((post) => post.id !== postId)
        );

        setCurrentPage(1);
    };

    return (
        <div className="reddit-home">

            {!createOnly && <>
            <h2>Home Feed</h2>
<div className="community-filters">

    <button
        onClick={() => {
            setSelectedCommunity("all");
            setCurrentPage(1);
        }}
    >
        All Posts
    </button>

    <button
        onClick={() => {
            setSelectedCommunity("r/programming");
            setCurrentPage(1);
        }}
    >
        r/programming
    </button>

    <button
        onClick={() => {
            setSelectedCommunity("r/technology");
            setCurrentPage(1);
        }}
    >
        r/technology
    </button>

    <button
        onClick={() => {
            setSelectedCommunity("r/gaming");
            setCurrentPage(1);
        }}
    >
        r/gaming
    </button>

</div>
            {/* Sorting */}
            <div className="feed-sorting">

                <button
                    className={sortBy === "new" ? "sort-button active" : "sort-button"}
                    onClick={() => {
                        setSortBy("new");
                        setCurrentPage(1);
                    }}
                >
                    New
                </button>

                <button
                    className={sortBy === "top" ? "sort-button active" : "sort-button"}
                    onClick={() => {
                        setSortBy("top");
                        setCurrentPage(1);
                    }}
                >
                    Top
                </button>

            </div>

            </>}

            {/* Create Post */}
            <form className="create-post-form" onSubmit={handleCreatePost}>

                <h3>Create a Post</h3>

                <input
                    type="text"
                    placeholder="Post title..."
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                />

                <textarea
                    placeholder="What do you want to share?"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                />

                <button type="submit">
                    Create Post
                </button>

            </form>

            {!createOnly && <>
            {/* Posts Feed */}
            <div className="posts-container">

                {currentPosts.map((post) => (

                    <div className="post-card" key={post.id}>

                        <p>
                            {post.community} · Posted by {post.author}
                        </p>

                        {/* Edit Form or Post Content */}
                        {editingPostId === post.id ? (

                            <div className="edit-post-form">

                                <input
                                    value={editTitle}
                                    onChange={(e) => setEditTitle(e.target.value)}
                                />

                                <textarea
                                    value={editContent}
                                    onChange={(e) => setEditContent(e.target.value)}
                                />

                                <button
                                    type="button"
                                    onClick={() => handleSaveEdit(post.id)}
                                >
                                    Save
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditingPostId(null);
                                        setEditTitle("");
                                        setEditContent("");
                                    }}
                                >
                                    Cancel
                                </button>

                            </div>

                        ) : (

                            <>
                                <h3>{post.title}</h3>
                                <p>{post.content}</p>
                            </>

                        )}

                        {/* Edit and Delete */}
                        {post.author === "You" && editingPostId !== post.id && (

                            <div className="post-management">

                                <button
                                    type="button"
                                    onClick={() => handleEditPost(post)}
                                >
                                    Edit
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleDeletePost(post.id)}
                                >
                                    Delete
                                </button>

                            </div>

                        )}

                        {/* Voting */}
                        <div className="post-actions">

                            <button
                                type="button"
                                className={getPostVote(post.id)?.userVote === 1
                                    ? "vote-button active"
                                    : "vote-button"}
                                onClick={() => handleVote(post.id, 1)}
                            >
                                ▲
                            </button>

                            <span>
                                {getPostVote(post.id)?.votes}
                            </span>

                            <button
                                type="button"
                                className={getPostVote(post.id)?.userVote === -1
                                    ? "vote-button active"
                                    : "vote-button"}
                                onClick={() => handleVote(post.id, -1)}
                            >
                                ▼
                            </button>

                            <Link to={`/post/${post.id}`} state={{ post }}>
                               💬 {post.comments} Comments
                            </Link>

                        </div>

                    </div>

                ))}

            </div>

            {/* Pagination */}
            <div className="pagination">

                <button
                    onClick={() => setCurrentPage(currentPage - 1)}
                    disabled={currentPage === 1}
                >
                    Previous
                </button>

                <span>
                    Page {currentPage} of {totalPages}
                </span>

                <button
                    onClick={() => setCurrentPage(currentPage + 1)}
                    disabled={currentPage >= totalPages}
                >
                    Next
                </button>

            </div>
            </>}

        </div>
    );
}


function App() {
    // Member 2: shared state for community and home feeds
    const [communities, setCommunities] = useState(initialCommunities);

    // Posts state
    const [posts, setPosts] = useState([
        {
            id: 1,
            community: "r/programming",
            author: "Sara",
            title: "What are you learning today?",
            content: "I'm currently learning React and building my first project!",
            votes: 120,
            comments: 25
        },
        {
            id: 2,
            community: "r/technology",
            author: "Omar",
            title: "The future of Artificial Intelligence",
            content: "AI is changing the way we work and learn.",
            votes: 85,
            comments: 14
        },
        {
            id: 3,
            community: "r/gaming",
            author: "Ali",
            title: "What is your favorite game?",
            content: "Share your favorite games and recommendations!",
            votes: 200,
            comments: 40
        }
    ]);

    // Voting state
    const [postVotes, setPostVotes] = useState(
        posts.map((post) => ({
            id: post.id,
            votes: post.votes,
            userVote: 0
        }))
    );

    function createCommunity(c) {
        setCommunities(prev => [...prev, c]);
    }

    function toggleJoin(name) {
        setCommunities(prev => prev.map(c =>
            c.name === name && !c.moderator && c.type !== "Private"
                ? { ...c, joined: !c.joined, members: c.members + (c.joined ? -1 : 1) }
                : c
        ));
    }

    function removePost(id) {
        const post = posts.find(p => p.id === id);
        if (!communities.some(c => c.moderator && `r/${c.name}` === post?.community)) return;
        setPosts(prev => prev.filter(p => p.id !== id));
        setPostVotes(prev => prev.filter(p => p.id !== id));
    }

    const homeProps = { posts, setPosts, postVotes, setPostVotes };

    return (
        <BrowserRouter>

            <Navbar />

            <div className="reddit-layout">

                <Sidebar communities={communities} onCreate={createCommunity} />

                <main className="reddit-content">

                    <Routes>

                        <Route
                            path="/"
                            element={<Home {...homeProps} />}
                        />

                        <Route
                            path="/login"
                            element={
                                <>
                                    <Home {...homeProps} />
                                    <Login />
                                </>
                            }
                        />

                        <Route
                            path="/register"
                            element={
                                <>
                                    <Home {...homeProps} />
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
                        <Route
                            path="/post/:postId"
                            element={<PostPage />}
                        />

                        {/* Member 2: Community routes */}
                        <Route path="/communities" element={
                            <CommunitySearch communities={communities} onJoin={toggleJoin} />
                        } />
                        <Route path="/r/:name" element={
                            <CommunityPage communities={communities} onJoin={toggleJoin}
                                posts={posts} onRemovePost={removePost}
                                renderCreatePost={name => (
                                    <Home {...homeProps} key={name} communityName={name} createOnly />
                                )}
                            />
                        } />

                    </Routes>

                </main>

            </div>

        </BrowserRouter>
    );
}

export default App;
