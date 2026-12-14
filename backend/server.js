// dotenv first, so every module loaded after it can read process.env
require("dotenv").config();

const dns = require("dns");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");

// Some networks fail to resolve Atlas SRV records, so we force Google DNS.
// Set USE_GOOGLE_DNS=false on hosts that block outbound DNS (e.g. some PaaS providers).
if (process.env.USE_GOOGLE_DNS !== "false") {
    dns.setServers(["8.8.8.8", "8.8.4.4"]);
}

const authRoutes = require("./routes/auth");
const postsRoutes = require("./routes/posts");
const communitiesRoutes = require("./routes/communityRoutes");
const commentRoutes = require("./routes/commentRoutes");
const aiRoutes = require("./routes/aiRoutes");

const app = express();

// ---------- Uploads folder (legacy local media) ----------
const uploadsPath = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
}

// ---------- CORS ----------
// FRONTEND_URL can hold one URL or several separated by commas.
// Trailing slashes are removed because the browser Origin header never has one.
const allowedOrigins = [
    "http://localhost:5173",
    ...(process.env.FRONTEND_URL || "").split(",")
]
    .map(origin => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

app.use(cors({
    origin: allowedOrigins
}));

// ---------- Body parsers ----------
// Only the posts routes carry Base64 media: 8 MB of files is about 10.7 MB as Base64,
// plus JSON overhead, so 12 MB is enough. Everything else only sends small JSON.
// The posts parser runs first and marks the body as parsed, so the small one skips it.
app.use("/api/posts", express.json({ limit: "12mb" }));
app.use(express.json({ limit: "100kb" }));

app.use("/uploads", express.static(uploadsPath));

// ---------- Routes ----------
app.use("/api/auth", authRoutes);
app.use("/api/posts", postsRoutes);
app.use("/api/communities", communitiesRoutes);
app.use("/api", commentRoutes);
app.use("/api/ai", aiRoutes);

app.get("/", (req, res) => {
    res.send("Reddit Clone API is running");
});

// Unknown API routes get JSON instead of Express's default HTML page.
app.use("/api", (req, res) => {
    res.status(404).json({ message: "Route not found" });
});

// ---------- Error handler ----------
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);

    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            message: "Invalid JSON request"
        });
    }

    if (err.type === "entity.too.large") {
        return res.status(413).json({
            message: "Request is too large"
        });
    }

    // Anything else: log the details on the server, never leak them to the client.
    console.error("Unhandled error:", err);
    return res.status(500).json({ message: "Server error" });
});

// ---------- Start ----------
const PORT = process.env.PORT || 5000;

async function start() {
    if (!process.env.MONGO_URI) {
        console.error("MONGO_URI is not set");
        process.exit(1);
    }

    try {
        // Fail fast instead of hanging for 30s when Atlas is unreachable.
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 10000
        });

        console.log("MongoDB connected successfully");
        console.log("Connected database:", mongoose.connection.name);

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Database connection failed:", error.message);
        process.exit(1);
    }
}

start();