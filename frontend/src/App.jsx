
import {
  BrowserRouter, Routes, Route, Link, useNavigate
} from "react-router-dom";
import { useState } from "react";
import { FaReddit } from "react-icons/fa";
import {
  FiSearch, FiHome, FiTrendingUp, FiUser, FiLogOut, FiPlus
} from "react-icons/fi";

import Register from "./pages/Register";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import SearchUsers from "./pages/SearchUsers";
import PostPage from "./pages/PostPage";

import CreateCommunity, {
  initialCommunities, CommunitySearch, CommunityPage
} from "./communities/communities";

import "./App.css";

// Navbar
function Navbar() {
  const token = sessionStorage.getItem("token") === "demo-token";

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
        {token ? <>
          <Link to="/profile" className="nav-button">
            <FiUser size={20} /> Profile
          </Link>

          <button className="nav-button" onClick={logout}>
            <FiLogOut size={20} /> Log Out
          </button>
        </> : <>
          <Link to="/register" className="signup-button">Sign Up</Link>
          <Link to="/login" className="login-button">Log In</Link>
        </>}
      </div>
    </header>
  );
}

// Member 2 - Sidebar
function Sidebar({ communities, onCreate }) {
  const [showCreate, setShowCreate] = useState(false);
  const navigate = useNavigate();

  return (
    <aside className="reddit-sidebar">
      <Link to="/"><FiHome size={22} /> Home</Link>

      <div className="sidebar-item">
        <FiTrendingUp size={22} /> Popular
      </div>

      <Link to="/communities">
        <FiSearch size={22} /> Explore
      </Link>

      <hr />
      <p className="sidebar-title">COMMUNITIES</p>

      <div className="sidebar-item"
        style={{ cursor: "pointer" }}
        onClick={() => setShowCreate(true)}>
        <FiPlus size={22} /> Create a community
      </div>

      {communities.filter(c => c.joined).map(c => (
        <Link key={c.name} to={`/r/${c.name}`}>
          <FaReddit size={22} color="#ff4500" />
          r/{c.name}
        </Link>
      ))}

      {showCreate && (
        <CreateCommunity
          communities={communities}
          onClose={() => setShowCreate(false)}
          onCreate={c => {
            onCreate(c);
            navigate(`/r/${c.name}`);
          }}
        />
      )}

      <hr />
      <p className="sidebar-title">RESOURCES</p>

      <div className="sidebar-item">
        <FaReddit size={22} /> About Reddit
      </div>
    </aside>
  );
}

// Member 3 - Home Feed
function Home({
  posts, setPosts, postVotes, setPostVotes,
  communityName = null, createOnly = false
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editingPostId, setEditingPostId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [sortBy, setSortBy] = useState("new");
  const [selectedCommunity, setSelectedCommunity] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const postsPerPage = 2;
  const getPostVote = id => postVotes.find(p => p.id === id);

  const filteredPosts = selectedCommunity === "all"
    ? posts
    : posts.filter(p => p.community === selectedCommunity);

  const sortedPosts = [...filteredPosts].sort((a, b) =>
    sortBy === "top"
      ? (getPostVote(b.id)?.votes ?? b.votes) -
        (getPostVote(a.id)?.votes ?? a.votes)
      : 0
  );

  const totalPages = Math.max(1, Math.ceil(sortedPosts.length / postsPerPage));
  const page = Math.min(currentPage, totalPages);
  const currentPosts = sortedPosts.slice(
    (page - 1) * postsPerPage, page * postsPerPage
  );

  function handleVote(id, type) {
    setPostVotes(prev => prev.map(p => {
      if (p.id !== id) return p;
      const newVote = p.userVote === type ? 0 : type;

      return {
        ...p,
        votes: p.votes + newVote - p.userVote,
        userVote: newVote
      };
    }));
  }

  function handleCreatePost(e) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    const post = {
      id: Date.now(),
      community: `r/${communityName || "programming"}`,
      author: "You",
      title,
      content,
      votes: 0,
      comments: 0
    };

    setPosts(prev => [post, ...prev]);
    setPostVotes(prev => [
      ...prev, { id: post.id, votes: 0, userVote: 0 }
    ]);

    setTitle("");
    setContent("");
    setCurrentPage(1);
  }

  function handleEditPost(post) {
    setEditingPostId(post.id);
    setEditTitle(post.title);
    setEditContent(post.content);
  }

  function handleSaveEdit(id) {
    if (!editTitle.trim() || !editContent.trim()) return;

    setPosts(prev => prev.map(p =>
      p.id === id
        ? { ...p, title: editTitle, content: editContent }
        : p
    ));

    setEditingPostId(null);
    setEditTitle("");
    setEditContent("");
  }

  function handleDeletePost(id) {
    setPosts(prev => prev.filter(p => p.id !== id));
    setPostVotes(prev => prev.filter(p => p.id !== id));
    setCurrentPage(1);
  }

  // Shared Create Post form
  const createForm = (
    <form className="create-post-form" onSubmit={handleCreatePost}>
      <h3>Create a Post</h3>

      <input placeholder="Post title..." value={title}
        onChange={e => setTitle(e.target.value)} />

      <textarea placeholder="What do you want to share?"
        value={content}
        onChange={e => setContent(e.target.value)} />

      <button type="submit">Create Post</button>
    </form>
  );

  if (createOnly) return createForm;

  return (
    <div className="reddit-home">
      <h2>Home Feed</h2>

      <div className="community-filters">
        {["all", "r/programming", "r/technology", "r/gaming"].map(c => (
          <button key={c} onClick={() => {
            setSelectedCommunity(c);
            setCurrentPage(1);
          }}>
            {c === "all" ? "All Posts" : c}
          </button>
        ))}
      </div>

      <div className="feed-sorting">
        {["new", "top"].map(sort => (
          <button key={sort}
            className={`sort-button ${sortBy === sort ? "active" : ""}`}
            onClick={() => {
              setSortBy(sort);
              setCurrentPage(1);
            }}>
            {sort === "new" ? "New" : "Top"}
          </button>
        ))}
      </div>

      {createForm}

      <div className="posts-container">
        {currentPosts.map(post => (
          <div className="post-card" key={post.id}>
            <p>{post.community} · Posted by {post.author}</p>

            {editingPostId === post.id ? (
              <div className="edit-post-form">
                <input value={editTitle}
                  onChange={e => setEditTitle(e.target.value)} />

                <textarea value={editContent}
                  onChange={e => setEditContent(e.target.value)} />

                <button onClick={() => handleSaveEdit(post.id)}>
                  Save
                </button>

                <button onClick={() => setEditingPostId(null)}>
                  Cancel
                </button>
              </div>
            ) : <>
              <h3>{post.title}</h3>
              <p>{post.content}</p>
            </>}

            {post.author === "You" && editingPostId !== post.id && (
              <div className="post-management">
                <button onClick={() => handleEditPost(post)}>Edit</button>
                <button onClick={() => handleDeletePost(post.id)}>Delete</button>
              </div>
            )}

            <div className="post-actions">
              <button
                className={`vote-button ${getPostVote(post.id)?.userVote === 1 ? "active" : ""}`}
                onClick={() => handleVote(post.id, 1)}>▲</button>

              <span>{getPostVote(post.id)?.votes}</span>

              <button
                className={`vote-button ${getPostVote(post.id)?.userVote === -1 ? "active" : ""}`}
                onClick={() => handleVote(post.id, -1)}>▼</button>

              <Link to={`/post/${post.id}`} state={{ post }}>
                💬 {post.comments} Comments
              </Link>
            </div>
          </div>
        ))}
      </div>

      <div className="pagination">
        <button disabled={page === 1}
          onClick={() => setCurrentPage(page - 1)}>
          Previous
        </button>

        <span>Page {page} of {totalPages}</span>

        <button disabled={page >= totalPages}
          onClick={() => setCurrentPage(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}

// Main App
function App() {
  const [communities, setCommunities] = useState(initialCommunities);

  const [posts, setPosts] = useState([
    {
      id: 1, community: "r/programming", author: "Sara",
      title: "What are you learning today?",
      content: "I'm currently learning React and building my first project!",
      votes: 120, comments: 25
    },
    {
      id: 2, community: "r/technology", author: "Omar",
      title: "The future of Artificial Intelligence",
      content: "AI is changing the way we work and learn.",
      votes: 85, comments: 14
    },
    {
      id: 3, community: "r/gaming", author: "Ali",
      title: "What is your favorite game?",
      content: "Share your favorite games and recommendations!",
      votes: 200, comments: 40
    }
  ]);

  const [postVotes, setPostVotes] = useState(
    posts.map(p => ({ id: p.id, votes: p.votes, userVote: 0 }))
  );

  // Member 2 - Create Community
  function createCommunity(c) {
    setCommunities(prev => [...prev, c]);
  }

  // Member 2 - Join / Leave
  function toggleJoin(name) {
    setCommunities(prev => prev.map(c =>
      c.name === name && !c.moderator && c.type !== "Private"
        ? {
            ...c,
            joined: !c.joined,
            members: c.members + (c.joined ? -1 : 1)
          }
        : c
    ));
  }

  // Member 2 - Moderator Remove Post
  function removePost(id) {
    const post = posts.find(p => p.id === id);

    if (!communities.some(c =>
      c.moderator && `r/${c.name}` === post?.community
    )) return;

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
            <Route path="/" element={<Home {...homeProps} />} />

            <Route path="/login" element={
              <><Home {...homeProps} /><Login /></>
            } />

            <Route path="/register" element={
              <><Home {...homeProps} /><Register /></>
            } />

            <Route path="/profile" element={<Profile />} />
            <Route path="/search" element={<SearchUsers />} />
            <Route path="/post/:postId" element={<PostPage />} />

            <Route path="/communities" element={
              <CommunitySearch
                communities={communities}
                onJoin={toggleJoin}
              />
            } />

            <Route path="/r/:name" element={
              <CommunityPage
                communities={communities}
                onJoin={toggleJoin}
                posts={posts}
                onRemovePost={removePost}
                renderCreatePost={name => (
                  <Home {...homeProps}
                    key={name}
                    communityName={name}
                    createOnly
                  />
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
