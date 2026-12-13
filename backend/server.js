
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");

require("dotenv").config();

const authRoutes = require("./routes/auth");
const postsRoutes = require("./routes/posts");
const communitiesRoutes = require("./routes/communityRoutes");
const commentRoutes = require("./routes/commentRoutes");
const aiRoutes = require("./routes/aiRoutes");

const app = express();

// Create uploads directory for legacy media files.
const uploadsPath = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
}

// Allowed frontend origins.
const allowedOrigins = [
    "http://localhost:5173",
    process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
    origin: allowedOrigins
}));

// JSON body limit for Base64 images and videos.
// Base64 increases the original file size by approximately 33%.
app.use(express.json({
    limit: "12mb"
}));

// Keep support for older posts using local uploaded files.
app.use("/uploads", express.static(uploadsPath));

// API routes.
app.use("/api/auth", authRoutes);
app.use("/api/posts", postsRoutes);
app.use("/api/communities", communitiesRoutes);
app.use("/api", commentRoutes);
app.use("/api/ai", aiRoutes);

// Root route.
app.get("/", (req, res) => {
    res.send("Reddit Clone API is running");
});

// Handle invalid JSON and oversized requests.
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            message: "Invalid JSON request"
        });
    }

    if (err.type === "entity.too.large") {
        return res.status(413).json({
            message: "Request is too large. Maximum request size is 12 MB."
        });
    }

    next(err);
});

const PORT = process.env.PORT || 5000;

// Connect to MongoDB before starting the server.
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB connected successfully");
        console.log("Connected database:", mongoose.connection.name);

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.log("Database connection failed:", error.message);
    });
