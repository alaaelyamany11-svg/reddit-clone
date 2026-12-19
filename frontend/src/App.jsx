import CommunityMembers from "./communities/CommunityMembers";
import {
    BrowserRouter,
    Routes,
    Route,
    Link,
    useNavigate
} from "react-router-dom";

import {
    getPosts,
    createPost,
    updatePost,
    deletePost
} from "./components/posts/postService";

import { updateVote } from "./components/posts/voteService";

import Pagination from "./components/posts/Pagination";
import CreatePostForm from "./components/posts/CreatePostForm";
import FeedSorting from "./components/posts/FeedSorting";
import PostFeed from "./components/posts/PostFeed";

import {
    FiSearch,
    FiHome,
    FiUser,
    FiLogOut,
    FiPlus
} from "react-icons/fi";

import { FaReddit } from "react-icons/fa";

import Register from "./users/pages/Register";
import Login from "./users/pages/Login";
import Profile from "./users/pages/Profile";
import SearchUsers from "./users/pages/SearchUsers";
import PublicProfile from "./users/pages/PublicProfile";
import PostPage from "./pages/PostPage";

import { useState, useEffect } from "react";

import * as communityAPI from "./communities/communityService";

import CreateCommunity, {
    CommunitySearch,
    CommunityPage
} from "./communities/communities";

import "./App.css";


function getToken() {
    return sessionStorage.getItem("token");
}


function getCurrentUserId() {
    try {
        const token = getToken();

        if (!token || token === "demo-token") return null;

        const encodedPayload = token.split(".")[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const paddedPayload = encodedPayload.padEnd(
            Math.ceil(encodedPayload.length / 4) * 4,
            "="
        );

        const payload = JSON.parse(atob(paddedPayload));

        return payload.id || payload._id || null;
    } catch {
        return null;
    }
}


function formatPost(post) {
    return {
        id: post._id || post.id,
        community: `r/${post.community?.name || post.community || "unknown"}`,
        communityId: post.community?._id || post.communityId,
        author: post.author?.username || post.author || "Unknown",
        authorId: post.author?._id || post.authorId,
        title: post.title,
        content: post.content,
        votes: post.votes ?? 0,
        comments: post.commentCount ?? 0,
        media: post.media || [],
        createdAt: post.createdAt
    };
}


function Navbar() {
    const token = getToken();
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
                        <Link to="/profile" className="nav-button">
                            <FiUser size={20} />
                            Profile
                        </Link>

                        <button className="nav-button" onClick={logout}>
                            <FiLogOut size={20} />
                            Log Out
                        </button>
                    </>
                ) : (
                    <>
                        <Link to="/register" className="signup-button">
                            Sign Up
                        </Link>

                        <Link to="/login" className="login-button">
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

            <Link to="/communities">
                <FiSearch size={22} />
                Explore
            </Link>

            <hr />

            <p className="sidebar-title">COMMUNITIES</p>

            <div
                className="sidebar-item"
                onClick={() => setShowCreate(true)}
                style={{ cursor: "pointer" }}
            >
                <FiPlus size={22} />
                Create a community
            </div>

            {communities
                .filter(c => c.joined)
                .map(c => (
                    <Link
                        key={c._id || c.name}
                        to={`/r/${c.name}`}
                    >
                        <FaReddit size={22} color="#ff4500" />
                        r/{c.name}
                    </Link>
                ))}

            {showCreate && (
                <CreateCommunity
                    communities={communities}
                    onClose={() => setShowCreate(false)}
                    onCreate={async c => {
                        await onCreate(c);
                        setShowCreate(false);
                        navigate(`/r/${c.name}`);
                    }}
                />
            )}
        </aside>
    );
}


function Home({
    posts,
    setPosts,
    postVotes,
    setPostVotes,
    loadingPosts,
    postsError,
    reloadPosts,
    communities = [],
    communityName = "programming",
    createOnly = false
}) {
    const [editingPostId, setEditingPostId] = useState(null);
    const [editTitle, setEditTitle] = useState("");
    const [editContent, setEditContent] = useState("");

    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [files, setFiles] = useState([]);

    const [selectedCommunityId, setSelectedCommunityId] = useState("");
    const [formError, setFormError] = useState("");

    const [sortBy, setSortBy] = useState("new");
    const [selectedCommunity, setSelectedCommunity] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);

    const postsPerPage = 2;

    useEffect(() => {
        if (!createOnly || !communityName || !communities.length) return;

        const name = communityName
            .replace(/^r\//, "")
            .toLowerCase();

        const selected = communities.find(
            c => c.name?.toLowerCase() === name
        );

        if (selected) {
            setSelectedCommunityId(selected._id);
        }
    }, [createOnly, communityName, communities]);

    const getPostVote = id => postVotes.find(p => p.id === id);

    const filteredPosts = selectedCommunity === "all"
        ? posts
        : posts.filter(p => p.community === selectedCommunity);

    const sortedPosts = [...filteredPosts].sort((a, b) => {
        if (sortBy === "top") {
            return (
                (getPostVote(b.id)?.votes ?? b.votes) -
                (getPostVote(a.id)?.votes ?? a.votes)
            );
        }

        if (sortBy === "new") {
            return new Date(b.createdAt || 0) -
                new Date(a.createdAt || 0);
        }

        return 0;
    });

    const totalPages = Math.max(
        1,
        Math.ceil(sortedPosts.length / postsPerPage)
    );

    const startIndex = (currentPage - 1) * postsPerPage;

    const currentPosts = sortedPosts.slice(
        startIndex,
        startIndex + postsPerPage
    );


    async function handleVote(postId, voteType) {
        try {
            setFormError("");

            const currentVote = getPostVote(postId)?.userVote ?? 0;

            const result = await updateVote(
                postId,
                voteType,
                currentVote
            );

            setPostVotes(prev =>
                prev.map(item =>
                    item.id === postId
                        ? {
                            ...item,
                            votes: result.votes,
                            userVote: result.userVote
                        }
                        : item
                )
            );

            setPosts(prev =>
                prev.map(post =>
                    post.id === postId
                        ? { ...post, votes: result.votes }
                        : post
                )
            );
        } catch (error) {
            setFormError(error.message);
        }
    }


    async function handleCreatePost(event) {
        event.preventDefault();
        setFormError("");

        if (!title.trim()) {
            setFormError("Title cannot be empty.");
            return;
        }

        if (!content.trim() && files.length === 0) {
            setFormError("Write something or add an image or video.");
            return;
        }

        if (!selectedCommunityId) {
            setFormError("Please select a community.");
            return;
        }

        try {
            const result = await createPost(
                title,
                content,
                selectedCommunityId,
                files
            );

            const createdPost = formatPost(result.post || result);

            setPosts(prev => [createdPost, ...prev]);

            setPostVotes(prev => [
                {
                    id: createdPost.id,
                    votes: createdPost.votes,
                    userVote: 0
                },
                ...prev
            ]);

            setTitle("");
            setContent("");
            setFiles([]);
            setCurrentPage(1);
        } catch (error) {
            setFormError(error.message);
        }
    }


    function handleEditPost(post) {
        setEditingPostId(post.id);
        setEditTitle(post.title);
        setEditContent(post.content);
        setFormError("");
    }


    async function handleSaveEdit(postId, mediaChanges = {}) {
        if (!editTitle.trim()) {
            setFormError("Title cannot be empty.");
            return;
        }

        const files = mediaChanges.files || [];
        const removedMedia = mediaChanges.removedMedia || [];
        const post = posts.find(item => item.id === postId);
        const remainingMediaCount =
            (post?.media?.length || 0) - removedMedia.length + files.length;

        if (!editContent.trim() && remainingMediaCount <= 0) {
            setFormError("A post needs text or at least one image or video.");
            return;
        }

        try {
            setFormError("");

            const result = await updatePost(
                postId,
                editTitle,
                editContent,
                files,
                removedMedia
            );

            const updated = result.post || result;
            const formattedPost = formatPost(updated);

            setPosts(prev =>
                prev.map(post =>
                    post.id === postId ? formattedPost : post
                )
            );

            setEditingPostId(null);
            setEditTitle("");
            setEditContent("");
        } catch (error) {
            setFormError(error.message);
        }
    }


    async function handleDeletePost(postId) {
        try {
            setFormError("");

            await deletePost(postId);

            setPosts(prev =>
                prev.filter(post => post.id !== postId)
            );

            setPostVotes(prev =>
                prev.filter(item => item.id !== postId)
            );

            setCurrentPage(1);
        } catch (error) {
            setFormError(error.message);
        }
    }


    return (
        <div className="reddit-home">

            {!createOnly && (
                <>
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

                        {communities.map(c => (
                            <button
                                key={c._id || c.name}
                                onClick={() => {
                                    setSelectedCommunity(`r/${c.name}`);
                                    setCurrentPage(1);
                                }}
                            >
                                r/{c.name}
                            </button>
                        ))}
                    </div>

                    <FeedSorting
                        sortBy={sortBy}
                        setSortBy={setSortBy}
                        setCurrentPage={setCurrentPage}
                    />
                </>
            )}

            <CreatePostForm
                title={title}
                setTitle={setTitle}
                content={content}
                setContent={setContent}
                communities={communities}
                selectedCommunityId={selectedCommunityId}
                setSelectedCommunityId={setSelectedCommunityId}
                files={files}
                setFiles={setFiles}
                onSubmit={handleCreatePost}
            />

            {formError && (
                <p className="error-message">{formError}</p>
            )}

            {!createOnly && (
                <>
                    {loadingPosts && <p>Loading posts...</p>}

                    {postsError && (
                        <div className="error-message">
                            <p>{postsError}</p>
                            <button
                                type="button"
                                onClick={reloadPosts}
                            >
                                Try again
                            </button>
                        </div>
                    )}

                    <PostFeed
                        posts={currentPosts}
                        getPostVote={getPostVote}
                        handleVote={handleVote}
                        editingPostId={editingPostId}
                        editTitle={editTitle}
                        setEditTitle={setEditTitle}
                        editContent={editContent}
                        setEditContent={setEditContent}
                        handleEditPost={handleEditPost}
                        handleSaveEdit={handleSaveEdit}
                        handleCancelEdit={() => {
                            setEditingPostId(null);
                            setEditTitle("");
                            setEditContent("");
                        }}
                        handleDeletePost={handleDeletePost}
                    />

                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        setCurrentPage={setCurrentPage}
                    />
                </>
            )}
        </div>
    );
}


function App() {
    const [communities, setCommunities] = useState([]);
    const [posts, setPosts] = useState([]);
    const [postVotes, setPostVotes] = useState([]);

    const [loadingPosts, setLoadingPosts] = useState(true);
    const [postsError, setPostsError] = useState("");


    async function loadPosts() {
        try {
            setLoadingPosts(true);
            setPostsError("");

            const data = await getPosts(1, 50, "new");

            const formattedPosts = (data.posts || []).map(formatPost);

            setPosts(formattedPosts);

            setPostVotes(
                formattedPosts.map(post => ({
                    id: post.id,
                    votes: post.votes,
                    userVote: 0
                }))
            );
        } catch (error) {
            setPostsError(error.message);
        } finally {
            setLoadingPosts(false);
        }
    }


    // Member 2 - Load communities from MongoDB
    async function loadCommunities() {
        try {
            const data = await communityAPI.getCommunities();

            if (Array.isArray(data)) {
                setCommunities(data);
            }
        } catch (error) {
            setCommunities([]);
            alert("Failed to load communities: " + error.message);
        }
    }


    useEffect(() => {
        loadPosts();
        loadCommunities();
    }, []);


    // Member 2 - Create and save community
    async function createCommunity(community) {
        const saved = await communityAPI.createCommunity(community);

        setCommunities(prev => [...prev, saved]);

        return saved;
    }


    // Member 2 - Join / Leave community
    async function toggleJoin(name) {
        const c = communities.find(c => c.name === name);

        if (!c || c.moderator || (c.type === "Private" && !c.joined)) return;
        try {
            if (c.joined) {
                await communityAPI.leaveCommunity(c._id);
            } else {
                await communityAPI.joinCommunity(c._id);
            }

            await loadCommunities();
        } catch (error) {
            alert(error.message);
        }
    }


    // Member 2 + Member 3 - Owner or moderator can remove a post
    async function removePost(id) {
        const post = posts.find(p => p.id === id);

        if (!post) {
            alert("Post not found.");
            return false;
        }

        const currentUserId = getCurrentUserId();

        const isOwner =
            currentUserId &&
            String(post.authorId) === String(currentUserId);

        const moderatorCommunity = communities.find(c =>
            c.moderator && `r/${c.name}` === post.community
        );

        try {
            if (isOwner) {
                // Member 3: owner deletes their own post
                await deletePost(id);
            } else if (moderatorCommunity) {
                // Member 2: moderator removes a post
                await communityAPI.removePost(
                    moderatorCommunity._id,
                    id
                );
            } else {
                alert("You are not authorized to delete this post.");
                return false;
            }

            setPosts(prev =>
                prev.filter(post => post.id !== id)
            );

            setPostVotes(prev =>
                prev.filter(item => item.id !== id)
            );

            return true;
        } catch (error) {
            alert(error.message || "Unable to delete post.");
            return false;
        }
    }


    const homeProps = {
        posts,
        setPosts,
        postVotes,
        setPostVotes,
        loadingPosts,
        postsError,
        reloadPosts: loadPosts,
        communities
    };


    return (
        <BrowserRouter>
            <Navbar />

            <div className="reddit-layout">
                <Sidebar
                    communities={communities}
                    onCreate={createCommunity}
                />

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
                            path="/user/:id"
                            element={<PublicProfile />}
                        />

                        <Route
                            path="/post/:postId"
                            element={<PostPage />}
                        />

                        <Route
                            path="/communities"
                            element={
                                <CommunitySearch
                                    communities={communities}
                                    onJoin={toggleJoin}
                                />
                            }
                        />

                        <Route
                            path="/r/:name"
                            element={
                                <CommunityPage
                                    communities={communities}
                                    onJoin={toggleJoin}
                                    posts={posts}
                                    onRemovePost={removePost}
                                    currentUserId={getCurrentUserId()}
                                    renderCreatePost={name => (
                                        <Home
                                            {...homeProps}
                                            key={name}
                                            communityName={name}
                                            createOnly
                                        />
                                    )}
                                />
                            }
                        />

                        {/* Member 2 - Community Members Page */}
                        <Route
                            path="/r/:name/members"
                            element={
                                <CommunityMembers
                                    communities={communities}
                                />
                            }
                        />

                    </Routes>
                </main>
            </div>
        </BrowserRouter>
    );
}

export default App;
