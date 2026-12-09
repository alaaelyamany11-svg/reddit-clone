
const API_BASE_URL = "http://localhost:5000/api/posts";
const API_ROOT = "http://localhost:5000/api";

function getToken() {
    const token = sessionStorage.getItem("token");

    if (!token || token === "demo-token") {
        throw new Error("Please log in first");
    }

    return token;
}

function getAuthHeaders() {
    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`
    };
}

async function handleResponse(response) {
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

export async function getCommunities() {
    const response = await fetch(`${API_ROOT}/communities`);
    return handleResponse(response);
}

export async function getPosts(page = 1, limit = 50, sort = "new") {
    const response = await fetch(
        `${API_BASE_URL}?page=${page}&limit=${limit}&sort=${sort}`
    );

    return handleResponse(response);
}

export async function createPost(title, content, communityId, files = []) {
    if (!title.trim() || !content.trim()) {
        throw new Error("Title and content cannot be empty");
    }

    if (!communityId) {
        throw new Error("Please select a community");
    }

    const formData = new FormData();

    formData.append("title", title.trim());
    formData.append("content", content.trim());
    formData.append("communityId", communityId);

    files.forEach(file => {
        formData.append("media", file);
    });

    const response = await fetch(API_BASE_URL, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${getToken()}`
        },
        body: formData
    });

    return handleResponse(response);
}

// Update post with new media and removed old media
export async function updatePost(
    postId,
    title,
    content,
    files = [],
    removedMedia = []
) {
    if (!title.trim() || !content.trim()) {
        throw new Error("Title and content cannot be empty");
    }

    const formData = new FormData();

    formData.append("title", title.trim());
    formData.append("content", content.trim());
    formData.append("removedMedia", JSON.stringify(removedMedia));

    files.forEach(file => {
        formData.append("media", file);
    });

    const response = await fetch(`${API_BASE_URL}/${postId}`, {
        method: "PUT",
        headers: {
            Authorization: `Bearer ${getToken()}`
        },
        body: formData
    });

    return handleResponse(response);
}

export async function deletePost(postId) {
    const response = await fetch(`${API_BASE_URL}/${postId}`, {
        method: "DELETE",
        headers: getAuthHeaders()
    });

    return handleResponse(response);
}
