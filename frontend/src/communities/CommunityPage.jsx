
import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { FaReddit } from "react-icons/fa";
import {
    FiPlus,
    FiShield,
    FiMessageCircle
} from "react-icons/fi";

import { JoinButton } from "./communities";

import {
    getComments,
    removeCommentByModerator
} from "../components/comments/commentService";


function ModeratorComments({ postId }) {
    const [comments, setComments] = useState([]);

    async function load() {
        try {
            const result = await getComments(postId);
            setComments(result.comments || []);
        } catch {
            alert("Unable to load comments.");
        }
    }

    useEffect(() => {
        load();
    }, [postId]);

    function render(list) {
        return list.map(c => (
            <div className="cm-comment" key={c._id}>
                <small>u/{c.author}</small>
                <p>{c.body}</p>

                {!c.isDeleted && (
                    <button
                        onClick={async () => {
                            if (!confirm("Remove comment?")) return;

                            try {
                                await removeCommentByModerator(
                                    c._id,
                                    postId
                                );
                                await load();
                            } catch {
                                alert("Unable to remove comment.");
                            }
                        }}
                    >
                        Remove comment
                    </button>
                )}

                {render(c.replies || [])}
            </div>
        ));
    }

    return <>{render(comments)}</>;
}


export default function CommunityPage({
    communities,
    onJoin,
    posts,
    onRemovePost,
    renderCreatePost,
    currentUserId
}) {
    const { name } = useParams();
    const [showForm, setShowForm] = useState(false);

    const community = communities.find(c => c.name === name);

    if (!community) {
        return <h2>Community not found.</h2>;
    }

    if (community.type === "Private" && !community.joined) {
        return <h2>This community is private.</h2>;
    }

    const filtered = posts.filter(
        p => p.community === `r/${name}`
    );

    const canPost =
        community.moderator ||
        !community.type ||
        community.type === "Public";

    return (
        <section className="cm-page">
            <div className="cm-row">
                <span className="cm-avatar large">r/</span>

                <h1>r/{community.name}</h1>

                <JoinButton
                    c={community}
                    onJoin={onJoin}
                />
            </div>

            <div className="cm-info">
                <div>
                    <strong>Community Description</strong>
                    <p>{community.description}</p>
                </div>

                <div>
                    <strong>
                        {(community.members || 0).toLocaleString()}
                    </strong>
                    <p>
                        {community.members === 1 ? "Member" : "Members"}
                    </p>
                </div>

                <div>
                    <strong>{community.type || "Public"}</strong>
                    <p>{community.topic || "Community"}</p>
                </div>

                {community.moderator && (
                    <div>
                        <FiShield color="#81c995" />
                        <p>Moderator</p>
                    </div>
                )}
            </div>

            <div className="cm-row">
                <h3>Posts</h3>

                {canPost && (
                    <button onClick={() => setShowForm(!showForm)}>
                        <FiPlus />
                        {showForm ? "Cancel" : "Create Post"}
                    </button>
                )}
            </div>

            {showForm &&
                canPost &&
                renderCreatePost?.(name)}

            {!filtered.length && (
                <div className="cm-empty">
                    <FaReddit size={75} color="#ff4500" />
                    <h3>No posts yet</h3>
                    <p>Be the first to start a conversation.</p>
                </div>
            )}

            {filtered.map(post => {
                const isOwner =
                    currentUserId &&
                    String(post.authorId) === String(currentUserId);

                return (
                    <article className="cm-post" key={post.id}>
                        <small>Posted by u/{post.author}</small>

                        <h3>{post.title}</h3>
                        <p>{post.content}</p>

                        <Link
                            to={`/post/${post.id}`}
                            state={{ post }}
                        >
                            <FiMessageCircle />
                            Comments
                        </Link>

                        {(isOwner || community.moderator) && (
                            <button
                                onClick={async () => {
                                    if (confirm("Delete this post?")) {
                                        await onRemovePost(post.id);
                                    }
                                }}
                            >
                                Delete post
                            </button>
                        )}

                        {community.moderator && (
                            <ModeratorComments postId={post.id} />
                        )}
                    </article>
                );
            })}
        </section>
    );
}
