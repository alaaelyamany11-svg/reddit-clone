
function FeedSorting({ sortBy, setSortBy, setCurrentPage }) {
    const handleSort = (value) => {
        setSortBy(value);
        setCurrentPage(1);
    };

    return (
        <div className="feed-sorting">
            <button
                className={
                    sortBy === "new"
                        ? "sort-button active"
                        : "sort-button"
                }
                onClick={() => handleSort("new")}
            >
                New
            </button>

            <button
                className={
                    sortBy === "top"
                        ? "sort-button active"
                        : "sort-button"
                }
                onClick={() => handleSort("top")}
            >
                Top
            </button>
        </div>
    );
}

export default FeedSorting;
