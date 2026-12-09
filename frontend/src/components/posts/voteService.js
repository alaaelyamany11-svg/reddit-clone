
const API_BASE_URL = "http://localhost:5000/api/posts";

// Get JWT token
function getAuthHeaders() {
    const token = sessionStorage.getItem("token");

    if (!token || token === "demo-token") {
        throw new Error("Please log in first");
    }

    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
    };
}

// Handle API response
async function handleResponse(response) {
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

// Add, change, or remove a vote
export async function updateVote(postId, voteType, currentUserVote) {
    if (![1, -1].includes(voteType)) {
        throw new Error("Invalid vote type");
    }

    let response;

    // Clicking the same vote removes it
    if (currentUserVote === voteType) {
        response = await fetch(`${API_BASE_URL}/${postId}/vote`, {
            method: "DELETE",
            headers: getAuthHeaders()
        });
    } else {
        // Add a new vote or change the existing vote
        response = await fetch(`${API_BASE_URL}/${postId}/vote`, {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify({ voteType })
        });
    }

    const data = await handleResponse(response);

    return {
        votes: data.votes,
        userVote: currentUserVote === voteType ? 0 : voteType
    };
}
