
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
                onClick={() => onVote(-1)}
            >
                ▼
            </button>
        </div>
    );
}

export default VoteButtons;
