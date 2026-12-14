const API_BASE_URL = "http://localhost:5000/api/posts";
const API_ROOT = "http://localhost:5000/api";

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MAX_FILES = 5;
const MAX_TOTAL_SIZE = 8 * 1024 * 1024;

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

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            resolve({
                url: reader.result,
                type: file.type.startsWith("image/") ? "image" : "video",
                filename: file.name
            });
        };

        reader.onerror = () => {
            reject(new Error(`Could not read ${file.name}`));
        };

        reader.readAsDataURL(file);
    });
}

async function convertFiles(files = []) {
    if (files.length > MAX_FILES) {
        throw new Error("A post can contain a maximum of 5 media files");
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
        "video/mp4",
        "video/webm",
        "video/quicktime"
    ];

    let totalSize = 0;

    for (const file of files) {
        if (!allowedTypes.includes(file.type)) {
            throw new Error(`Unsupported file type: ${file.name}`);
        }

        if (file.size > MAX_FILE_SIZE) {
            throw new Error(`${file.name} exceeds the 2 MB limit`);
        }

        totalSize += file.size;
    }

    if (totalSize > MAX_TOTAL_SIZE) {
        throw new Error("Total new media size cannot exceed 8 MB");
    }

    return Promise.all(files.map(fileToBase64));
}

export async function getCommunities() {
    const token = sessionStorage.getItem("token");
    const headers = {};

    if (token && token !== "demo-token") {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_ROOT}/communities`, {
        headers
    });

    return handleResponse(response);
}

export async function getPosts(page = 1, limit = 50, sort = "new") {
    const token = sessionStorage.getItem("token");
    const headers = {};

    if (token && token !== "demo-token") {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(
        `${API_BASE_URL}?page=${page}&limit=${limit}&sort=${sort}`,
        { headers }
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

    const media = await convertFiles(files);

    const response = await fetch(API_BASE_URL, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
            title: title.trim(),
            content: content.trim(),
            communityId,
            media
        })
    });

    return handleResponse(response);
}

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

    const media = await convertFiles(files);

    const response = await fetch(`${API_BASE_URL}/${postId}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({
            title: title.trim(),
            content: content.trim(),
            removedMedia,
            media
        })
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
