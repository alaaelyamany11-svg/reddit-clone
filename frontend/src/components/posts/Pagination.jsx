function Pagination({ currentPage, totalPages, setCurrentPage }) {
    // The API returns totalPages = 0 when there are no posts; show "Page 1 of 1" instead of "of 0".
    const pages = Math.max(totalPages || 1, 1);

    return (
        <div className="pagination">
            <button
                type="button"
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={currentPage <= 1}
            >
                Previous
            </button>

            <span>
                Page {currentPage} of {pages}
            </span>

            <button
                type="button"
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage >= pages}
            >
                Next
            </button>
        </div>
    );
}

export default Pagination;