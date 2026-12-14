const express = require("express");
const mongoose = require("mongoose");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const Post = require("../models/Post");
const Community = require("../models/Community");
const Vote = require("../models/Vote");
const Comment = require("../models/Comment");
const Membership = require("../models/Membership");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// ---------- Helpers ----------
const POPULATE = [
    { path: "author", select: "username" },
    { path: "community", select: "name" }
];

const validIds = (...ids) => ids.every(id => mongoose.isValidObjectId(id));
const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

// 400 for client mistakes, generic 500 for everything else (no internal leaks).
function handleError(res, error, label) {
    const clientError = error.status === 400 || error.name === "ValidationError";
    if (!clientError) console.error(label, error);
    return res.status(clientError ? 400 : 500).json({
        message: clientError ? error.message : "Server error"
    });
}

const optionalAuth = (req, res, next) =>
    req.headers.authorization ? authMiddleware(req, res, next) : next();

// Approved members and moderators only.
const approvedFilter = (userId) => ({
    user: userId,
    pending: { $ne: true },
    $or: [{ role: "moderator" }, { approved: true }]
});

// Communities the user is allowed to see:
// Public and Restricted for everyone, Private only for approved members and the creator.
async function visibleCommunityIds(userId) {
    const approved = userId
        ? await Membership.distinct("community", approvedFilter(userId)) : [];

    return Community.distinct("_id", {
        $or: [
            { type: { $ne: "Private" } },
            { _id: { $in: approved } },
            // The creator is the moderator, so they always see their own community,
            // even if they have no Membership document.
            ...(userId ? [{ creator: userId }] : [])
        ]
    });
}

// Access rules:
//   Public     -> anyone can view; contributing requires joining (any non-pending membership)
//   Restricted -> anyone can view; contributing requires an approved membership / moderator / creator
//   Private    -> viewing and contributing both require an approved membership / moderator / creator
async function canAccessCommunity(communityId, userId, contribute = false, session = null) {
    const community = await Community.findById(communityId).session(session);

    if (!community) return false;

    // Viewing Public and Restricted communities is open to everyone.
    if (!contribute && community.type !== "Private") return true;

    if (!userId) return false;

    // The creator always has access, even without a Membership document.
    if (community.creator && String(community.creator) === String(userId)) return true;

    // Public: joining is enough, no moderator approval is needed.
    // Restricted / Private: the membership must be approved (or the user a moderator).
    const filter = community.type === "Public"
        ? { user: userId, community: community._id, pending: { $ne: true } }
        : { ...approvedFilter(userId), community: community._id };

    return Boolean(await Membership.exists(filter).session(session));
}

// Map(postId -> 1 | -1) for the posts this user voted on.
async function getUserVotes(userId, postIds) {
    if (!userId || postIds.length === 0) return new Map();

    const votes = await Vote.find({ user: userId, post: { $in: postIds } })
        .select("post voteType").lean();

    return new Map(votes.map(v => [String(v.post), v.voteType]));
}

// ---------- Media validation (Base64) ----------
const MAX_MEDIA_COUNT = 5;
const MAX_SINGLE_MEDIA_SIZE = 2 * 1024 * 1024;
const MAX_TOTAL_MEDIA_SIZE = 8 * 1024 * 1024;

const ALLOWED_MEDIA_TYPES = {
    "image/jpeg": "image", "image/png": "image", "image/gif": "image", "image/webp": "image",
    "video/mp4": "video", "video/webm": "video", "video/quicktime": "video"
};

const BASE64_REGEX = new RegExp(
    `^data:(${Object.keys(ALLOWED_MEDIA_TYPES).join("|")});base64,([A-Za-z0-9+/]+={0,2})$`
);

function validateMedia(media) {
    if (!Array.isArray(media)) throw badRequest("Media must be an array");
    if (media.length > MAX_MEDIA_COUNT) throw badRequest("A post can contain a maximum of 5 media files");

    let totalSize = 0;

    return media.map(file => {
        if (!file || typeof file.url !== "string" || typeof file.filename !== "string") {
            throw badRequest("Invalid media data");
        }

        const match = file.url.match(BASE64_REGEX);
        if (!match) throw badRequest("Invalid Base64 media format or unsupported file type");

        const buffer = Buffer.from(match[2], "base64");

        // Reject malformed or non-canonical Base64.
        if (buffer.toString("base64") !== match[2]) throw badRequest("Invalid Base64 data");
        if (buffer.length === 0) throw badRequest("Empty media files are not allowed");
        if (buffer.length > MAX_SINGLE_MEDIA_SIZE) throw badRequest("Each media file cannot exceed 2 MB");

        totalSize += buffer.length;
        if (totalSize > MAX_TOTAL_MEDIA_SIZE) throw badRequest("Total media size cannot exceed 8 MB");

        return {
            url: file.url,
            type: ALLOWED_MEDIA_TYPES[match[1]],
            // UUID prefix keeps filenames unique, so removing one file never removes another.
            filename: `${crypto.randomUUID()}-${path.basename(file.filename)}`.slice(0, 255)
        };
    });
}

// ---------- Posts ----------

// 1. CREATE POST
// A post needs a title plus text, media, or both.
router.post("/", authMiddleware, async (req, res) => {
    try {
        const { title, content = "", communityId, media = [] } = req.body || {};
        const authorId = req.user.id;

        if (typeof title !== "string" || typeof content !== "string" ||
            !title.trim() || !communityId) {
            return res.status(400).json({ message: "Title and communityId are required" });
        }

        if (!validIds(authorId, communityId)) {
            return res.status(400).json({ message: "Invalid user or community ID" });
        }

        if (!(await Community.exists({ _id: communityId }))) {
            return res.status(404).json({ message: "Community not found" });
        }

        if (!(await canAccessCommunity(communityId, authorId, true))) {
            return res.status(403).json({ message: "You must join this community (and be approved, if required) to create posts" });
        }

        // Access is checked first so users without access can't make the server decode 8 MB of Base64.
        const cleanMedia = validateMedia(media);

        if (!content.trim() && cleanMedia.length === 0) {
            return res.status(400).json({ message: "Post must have content or media" });
        }

        const post = await Post.create({
            title: title.trim(),
            content: content.trim(),
            author: authorId,
            community: communityId,
            media: cleanMedia
        });

        return res.status(201).json({
            message: "Post created successfully",
            post: await Post.findById(post._id).populate(POPULATE)
        });

    } catch (error) {
        return handleError(res, error, "Create post error:");
    }
});


// 2. GET ALL POSTS
router.get("/", optionalAuth, async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));

        // _id is the tie-breaker so pagination never repeats or skips posts.
        const sort = req.query.sort === "top"
            ? { votes: -1, createdAt: -1, _id: -1 }
            : { createdAt: -1, _id: -1 };

        const visibleIds = await visibleCommunityIds(req.user?.id);
        const filter = { community: { $in: visibleIds } };
        const communityId = req.query.communityId || req.query.community;

        if (communityId) {
            if (!validIds(communityId)) {
                return res.status(400).json({ message: "Invalid community ID" });
            }
            if (!visibleIds.some(id => String(id) === String(communityId))) {
                return res.status(403).json({ message: "Community is private or unavailable" });
            }
            filter.community = communityId;
        }

        const totalPosts = await Post.countDocuments(filter);

        const posts = await Post.find(filter)
            .populate(POPULATE)
            .sort(sort)
            .skip((page - 1) * limit)
            .limit(limit);

        const postIds = posts.map(p => p._id);

        const [counts, userVotes] = await Promise.all([
            Comment.aggregate([
                { $match: { post: { $in: postIds }, isDeleted: false } },
                { $group: { _id: "$post", count: { $sum: 1 } } }
            ]),
            getUserVotes(req.user?.id, postIds)
        ]);

        const countByPost = new Map(counts.map(c => [String(c._id), c.count]));

        return res.status(200).json({
            posts: posts.map(p => ({
                ...p.toObject(),
                commentCount: countByPost.get(String(p._id)) || 0,
                userVote: userVotes.get(String(p._id)) || 0
            })),
            currentPage: page,
            totalPages: Math.ceil(totalPosts / limit),
            totalPosts
        });

    } catch (error) {
        return handleError(res, error, "Get posts error:");
    }
});


// 3. GET ONE POST
router.get("/:id", optionalAuth, async (req, res) => {
    try {
        if (!validIds(req.params.id)) {
            return res.status(400).json({ message: "Invalid post ID" });
        }

        const post = await Post.findById(req.params.id).populate(POPULATE);

        if (!post) return res.status(404).json({ message: "Post not found" });

        if (!(await canAccessCommunity(post.community?._id, req.user?.id))) {
            return res.status(403).json({ message: "This community is private" });
        }

        const userVotes = await getUserVotes(req.user?.id, [post._id]);

        return res.status(200).json({
            ...post.toObject(),
            userVote: userVotes.get(String(post._id)) || 0
        });

    } catch (error) {
        return handleError(res, error, "Get post error:");
    }
});


// 4. EDIT OWN POST
// Title is required. Content may be empty as long as the post still has media.
// If `content` is not sent at all, the existing content is kept.
router.put("/:id", authMiddleware, async (req, res) => {
    try {
        const { title, content, removedMedia = [], media = [] } = req.body || {};
        const authorId = req.user.id;
        const postId = req.params.id;

        if (!validIds(postId, authorId)) {
            return res.status(400).json({ message: "Invalid post or user ID" });
        }

        if (typeof title !== "string" || !title.trim()) {
            return res.status(400).json({ message: "Title cannot be empty" });
        }

        if (content !== undefined && typeof content !== "string") {
            return res.status(400).json({ message: "Content must be a string" });
        }

        if (!Array.isArray(removedMedia)) {
            return res.status(400).json({ message: "removedMedia must be an array" });
        }

        const post = await Post.findOne({ _id: postId, author: authorId });

        if (!post) {
            return res.status(404).json({ message: "Post not found or you are not the owner" });
        }

        if (!(await canAccessCommunity(post.community, authorId, true))) {
            return res.status(403).json({ message: "You must be a member of this community (approved, if required) to edit posts" });
        }

        const remainingMedia = post.media.filter(f => !removedMedia.includes(f.filename));
        const newMedia = validateMedia(media);

        if (remainingMedia.length + newMedia.length > MAX_MEDIA_COUNT) {
            return res.status(400).json({ message: "A post can contain a maximum of 5 media files" });
        }

        const updatedMedia = [...remainingMedia, ...newMedia];
        const updatedContent = content === undefined ? post.content : content.trim();

        if (!updatedContent && updatedMedia.length === 0) {
            return res.status(400).json({ message: "Post must have content or media" });
        }

        // Legacy media URLs (not Base64) don't count toward the size limit.
        const totalSize = updatedMedia.reduce((total, file) => {
            const match = file.url.match(/^data:[^;]+;base64,(.+)$/);
            return match ? total + Buffer.from(match[1], "base64").length : total;
        }, 0);

        if (totalSize > MAX_TOTAL_MEDIA_SIZE) {
            return res.status(400).json({ message: "Total media size cannot exceed 8 MB" });
        }

        post.title = title.trim();
        post.content = updatedContent;
        post.media = updatedMedia;
        await post.save();

        return res.status(200).json({
            message: "Post updated successfully",
            post: await Post.findById(postId).populate(POPULATE)
        });

    } catch (error) {
        return handleError(res, error, "Edit post error:");
    }
});


// 5. DELETE POST (OWNER OR MODERATOR)
router.delete("/:id", authMiddleware, async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const userId = req.user.id;
        const postId = req.params.id;

        if (!validIds(postId, userId)) {
            return res.status(400).json({ message: "Invalid post or user ID" });
        }

        let result; // { status, message } on failure, { post } on success

        await session.withTransaction(async () => {
            result = null; // withTransaction may retry this callback

            // Only the fields we need (media is used to clean legacy local files).
            const post = await Post.findById(postId)
                .select("author community media.url media.filename")
                .session(session).lean();

            const community = post && await Community.findById(post.community).session(session);

            if (!post || !community) {
                result = { status: 404, message: "Post not found" };
                return;
            }

            const isOwner = post.author.toString() === userId;
            const isCreator = community.creator.toString() === userId;
            const isModerator = !isOwner && !isCreator && Boolean(await Membership.exists({
                user: userId, community: post.community, role: "moderator"
            }).session(session));

            const canSee = await canAccessCommunity(post.community, userId, false, session);

            if (!canSee || !(isOwner || isCreator || isModerator)) {
                result = { status: 403, message: "You are not allowed to delete this post" };
                return;
            }

            await Post.deleteOne({ _id: postId }, { session });
            await Vote.deleteMany({ post: postId }, { session });
            await Comment.deleteMany({ post: postId }, { session });

            result = { post };
        });

        if (result.status) {
            return res.status(result.status).json({ message: result.message });
        }

        // Remove old local media files from posts created before Base64 storage.
        for (const media of result.post.media || []) {
            if (!media.filename || !media.url.startsWith("/uploads/")) continue;

            try {
                await fs.promises.unlink(
                    path.join(__dirname, "../uploads", path.basename(media.filename))
                );
            } catch (error) {
                if (error.code !== "ENOENT") console.error("Media deletion failed:", error.message);
            }
        }

        return res.status(200).json({
            message: "Post, votes, comments and media deleted successfully"
        });

    } catch (error) {
        return handleError(res, error, "Delete post error:");

    } finally {
        await session.endSession();
    }
});


// ---------- Voting ----------
// Shared by POST and DELETE /:id/vote. The vote change and the $inc on the post
// score happen in ONE transaction, so the score can never drift from the votes.
// `apply` returns { message, userVote } or { status, message } on failure.
async function runVote(req, res, apply) {
    const session = await mongoose.startSession();

    try {
        const userId = req.user.id;
        const postId = req.params.id;

        if (!validIds(postId, userId)) {
            return res.status(400).json({ message: "Invalid post or user ID" });
        }

        let result;

        await session.withTransaction(async () => {
            result = null; // withTransaction may retry this callback

            // Only the community is needed, never load the media.
            const post = await Post.findById(postId).select("community").session(session).lean();

            if (!post) {
                result = { status: 404, message: "Post not found" };
                return;
            }

            if (!(await canAccessCommunity(post.community, userId, false, session))) {
                result = { status: 403, message: "This community is private" };
                return;
            }

            result = await apply({ session, userId, postId });
        });

        if (result.status) {
            return res.status(result.status).json({ message: result.message });
        }

        const { votes } = await Post.findById(postId).select("votes").lean();

        return res.status(200).json({
            message: result.message,
            votes,
            userVote: result.userVote
        });

    } catch (error) {
        return handleError(res, error, "Vote error:");

    } finally {
        await session.endSession();
    }
}

// 6. UPVOTE / DOWNVOTE / CHANGE VOTE
router.post("/:id/vote", authMiddleware, (req, res) => {
    const { voteType } = req.body || {};

    if (![1, -1].includes(voteType)) {
        return res.status(400).json({ message: "voteType must be 1 or -1" });
    }

    return runVote(req, res, async ({ session, userId, postId }) => {
        const existing = await Vote.findOne({ user: userId, post: postId }).session(session);

        // Store the previous vote before updating it.
        const previousVoteType = existing?.voteType || 0;

        if (previousVoteType === voteType) {
            return { message: "You already made this vote", userVote: voteType };
        }

        if (existing) {
            existing.voteType = voteType;
            await existing.save({ session });
        } else {
            await Vote.create([{ user: userId, post: postId, voteType }], { session });
        }

        await Post.updateOne(
            { _id: postId },
            { $inc: { votes: voteType - previousVoteType } },
            { session }
        );

        return {
            message: existing ? "Vote changed successfully" : "Vote added successfully",
            userVote: voteType
        };
    });
});

// 7. REMOVE VOTE
router.delete("/:id/vote", authMiddleware, (req, res) =>
    runVote(req, res, async ({ session, userId, postId }) => {
        const vote = await Vote.findOneAndDelete({ user: userId, post: postId }, { session });

        if (!vote) return { status: 404, message: "Vote not found" };

        await Post.updateOne(
            { _id: postId },
            { $inc: { votes: -vote.voteType } },
            { session }
        );

        return { message: "Vote removed successfully", userVote: 0 };
    })
);


module.exports = router;