function VoteButtons({ postVote, onVote }) {
    return (
        <div className="post-voting">
            <button
                type="button"
                className={
                    postVote?.userVote === 1
                        ? "vote-button active"
                        : "vote-button"
                }
                aria-label="Upvote"
                aria-pressed={postVote?.userVote === 1}
                onClick={() => onVote(1)}
            >
                ▲
            </button>

            <span>{postVote?.votes ?? 0}</span>

            <button
                type="button"
                className={
                    postVote?.userVote === -1
                        ? "vote-button active"
                        : "vote-button"
                }
                aria-label="Downvote"
                aria-pressed={postVote?.userVote === -1}
                onClick={() => onVote(-1)}
            >
                ▼
            </button>
        </div>
    );
}

export default VoteButtons;