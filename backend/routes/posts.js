const express = require("express");
const mongoose = require("mongoose");

const Post = require("../models/Post");
const Community = require("../models/Community");
const Vote = require("../models/Vote");
const Comment = require("../models/Comment");
const Membership = require("../models/Membership");
const authMiddleware = require("../middleware/authMiddleware");

const fs = require("fs");
const path = require("path");

const router = express.Router();

// Community access checks
const optionalAuth = (req, res, next) =>
    req.headers.authorization ? authMiddleware(req, res, next) : next();

function approvedFilter(userId) {
    return {
        user: userId,
        pending: { $ne: true },
        $or: [{ role: "moderator" }, { approved: true }]
    };
}

async function visibleCommunityIds(userId) {
    const approved = userId
        ? await Membership.distinct("community", approvedFilter(userId)) : [];

    return Community.distinct("_id", {
        $or: [
            { type: { $ne: "Private" } },
            { _id: { $in: approved } }
        ]
    });
}

async function canAccessCommunity(communityId, userId, contribute = false, session = null) {
    const community = await Community.findById(communityId).session(session);

    if (!community) return false;
    if (community.type === "Public" || (!contribute && community.type === "Restricted")) return true;
    if (!userId) return false;

    return Boolean(await Membership.exists({
        ...approvedFilter(userId),
        community: community._id
    }).session(session));
}

const MAX_MEDIA_COUNT = 5;
const MAX_SINGLE_MEDIA_SIZE = 2 * 1024 * 1024;
const MAX_TOTAL_MEDIA_SIZE = 8 * 1024 * 1024;

const ALLOWED_MEDIA_TYPES = {
    "image/jpeg": "image",
    "image/png": "image",
    "image/gif": "image",
    "image/webp": "image",
    "video/mp4": "video",
    "video/webm": "video",
    "video/quicktime": "video"
};

// Convert and validate Base64 media received from the frontend.
function validateMedia(media) {
    if (!Array.isArray(media)) {
        throw new Error("Media must be an array");
    }

    if (media.length > MAX_MEDIA_COUNT) {
        throw new Error("A post can contain a maximum of 5 media files");
    }

    let totalSize = 0;

    const validatedMedia = media.map(file => {
        if (
            !file ||
            typeof file.url !== "string" ||
            typeof file.filename !== "string"
        ) {
            throw new Error("Invalid media data");
        }

        const match = file.url.match(
            /^data:(image\/jpeg|image\/png|image\/gif|image\/webp|video\/mp4|video\/webm|video\/quicktime);base64,([A-Za-z0-9+/]+={0,2})$/
        );

        if (!match) {
            throw new Error("Invalid Base64 media format or unsupported file type");
        }

        const mimeType = match[1];
        const base64Data = match[2];

        const buffer = Buffer.from(base64Data, "base64");

        // Reject malformed or non-canonical Base64.
        if (buffer.toString("base64") !== base64Data) {
            throw new Error("Invalid Base64 data");
        }

        const fileSize = buffer.length;

        if (fileSize === 0) {
            throw new Error("Empty media files are not allowed");
        }

        if (fileSize > MAX_SINGLE_MEDIA_SIZE) {
            throw new Error("Each media file cannot exceed 2 MB");
        }

        totalSize += fileSize;

        if (totalSize > MAX_TOTAL_MEDIA_SIZE) {
            throw new Error("Total media size cannot exceed 8 MB");
        }

        return {
            url: file.url,
            type: ALLOWED_MEDIA_TYPES[mimeType],
            filename: path.basename(file.filename).slice(0, 255)
        };
    });

    return validatedMedia;
}


// 1. CREATE POST WITH BASE64 MEDIA
router.post("/", authMiddleware, async (req, res) => {
    try {
        const { title, content, communityId, media = [] } = req.body || {};
        const authorId = req.user.id;

        if (
            typeof title !== "string" ||
            typeof content !== "string" ||
            !title.trim() ||
            !content.trim() ||
            !communityId
        ) {
            return res.status(400).json({
                message: "Title, content and communityId are required"
            });
        }

        if (
            !mongoose.isValidObjectId(authorId) ||
            !mongoose.isValidObjectId(communityId)
        ) {
            return res.status(400).json({
                message: "Invalid user or community ID"
            });
        }

        const community = await Community.findById(communityId);

        if (!community) {
            return res.status(404).json({
                message: "Community not found"
            });
        }

        if (!(await canAccessCommunity(communityId, authorId, true))) {
            return res.status(403).json({
                message: "Moderator approval is required to create posts"
            });
        }

        const validatedMedia = validateMedia(media);

        const post = await Post.create({
            title: title.trim(),
            content: content.trim(),
            author: authorId,
            community: communityId,
            media: validatedMedia
        });

        const populatedPost = await Post.findById(post._id)
            .populate("author", "username")
            .populate("community", "name");

        return res.status(201).json({
            message: "Post created successfully",
            post: populatedPost
        });

    } catch (error) {
        return res.status(400).json({
            message: error.message
        });
    }
});


// 2. GET ALL POSTS
router.get("/", optionalAuth, async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);

        const limit = Math.min(
            50,
            Math.max(1, parseInt(req.query.limit) || 10)
        );

        const sort = req.query.sort === "top"
            ? { votes: -1, createdAt: -1 }
            : { createdAt: -1 };

        const visibleIds = await visibleCommunityIds(req.user?.id);
        const filter = { community: { $in: visibleIds } };
        const communityId = req.query.communityId || req.query.community;

        if (communityId) {
            if (!mongoose.isValidObjectId(communityId)) {
                return res.status(400).json({
                    message: "Invalid community ID"
                });
            }

            if (!visibleIds.some(id => String(id) === String(communityId))) {
                return res.status(403).json({
                    message: "Community is private or unavailable"
                });
            }

            filter.community = communityId;
        }

        const totalPosts = await Post.countDocuments(filter);

        const posts = await Post.find(filter)
            .populate("author", "username")
            .populate("community", "name")
            .sort(sort)
            .skip((page - 1) * limit)
            .limit(limit);

        const counts = await Comment.aggregate([
            {
                $match: {
                    post: { $in: posts.map(p => p._id) },
                    isDeleted: false
                }
            },
            {
                $group: {
                    _id: "$post",
                    count: { $sum: 1 }
                }
            }
        ]);

        const countByPost = new Map(
            counts.map(c => [String(c._id), c.count])
        );

        const postsWithCounts = posts.map(p => ({
            ...p.toObject(),
            commentCount: countByPost.get(String(p._id)) || 0
        }));

        return res.status(200).json({
            posts: postsWithCounts,
            currentPage: page,
            totalPages: Math.ceil(totalPosts / limit),
            totalPosts
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
});


// 3. GET ONE POST
router.get("/:id", optionalAuth, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid post ID"
            });
        }

        const post = await Post.findById(req.params.id)
            .populate("author", "username")
            .populate("community", "name");

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        if (!(await canAccessCommunity(post.community?._id, req.user?.id))) {
            return res.status(403).json({
                message: "This community is private"
            });
        }

        return res.status(200).json(post);

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });
    }
});


// 4. EDIT OWN POST WITH BASE64 MEDIA
router.put("/:id", authMiddleware, async (req, res) => {
    try {
        const {
            title,
            content,
            removedMedia = [],
            media = []
        } = req.body || {};

        const authorId = req.user.id;
        const postId = req.params.id;

        if (
            !mongoose.isValidObjectId(postId) ||
            !mongoose.isValidObjectId(authorId)
        ) {
            return res.status(400).json({
                message: "Invalid post or user ID"
            });
        }

        if (
            typeof title !== "string" ||
            typeof content !== "string" ||
            !title.trim() ||
            !content.trim()
        ) {
            return res.status(400).json({
                message: "Title and content cannot be empty"
            });
        }

        if (!Array.isArray(removedMedia)) {
            return res.status(400).json({
                message: "removedMedia must be an array"
            });
        }

        const post = await Post.findOne({
            _id: postId,
            author: authorId
        });

        if (!post) {
            return res.status(404).json({
                message: "Post not found or you are not the owner"
            });
        }

        if (!(await canAccessCommunity(post.community, authorId, true))) {
            return res.status(403).json({
                message: "Moderator approval is required to edit posts"
            });
        }

        const remainingMedia = post.media.filter(
            file => !removedMedia.includes(file.filename)
        );

        const newMedia = validateMedia(media);

        if (remainingMedia.length + newMedia.length > MAX_MEDIA_COUNT) {
            return res.status(400).json({
                message: "A post can contain a maximum of 5 media files"
            });
        }

        const updatedMedia = [...remainingMedia, ...newMedia];

        const totalSize = updatedMedia.reduce((total, file) => {
            const match = file.url.match(
                /^data:[^;]+;base64,(.+)$/
            );

            if (match) {
                return total + Buffer.from(match[1], "base64").length;
            }

            // Legacy media URLs are not Base64.
            return total;
        }, 0);

        if (totalSize > MAX_TOTAL_MEDIA_SIZE) {
            return res.status(400).json({
                message: "Total media size cannot exceed 8 MB"
            });
        }

        post.title = title.trim();
        post.content = content.trim();
        post.media = updatedMedia;

        await post.save();

        const updatedPost = await Post.findById(postId)
            .populate("author", "username")
            .populate("community", "name");

        return res.status(200).json({
            message: "Post updated successfully",
            post: updatedPost
        });

    } catch (error) {
        return res.status(400).json({
            message: error.message
        });
    }
});


// 5. DELETE POST (OWNER OR MODERATOR)
router.delete("/:id", authMiddleware, async (req, res) => {
    const session = await mongoose.startSession();

    let deletedPost = null;
    let postNotFound = false;
    let forbidden = false;

    try {
        const userId = req.user.id;
        const postId = req.params.id;

        if (
            !mongoose.isValidObjectId(postId) ||
            !mongoose.isValidObjectId(userId)
        ) {
            return res.status(400).json({
                message: "Invalid post or user ID"
            });
        }

        await session.withTransaction(async () => {
            const post = await Post.findById(postId).session(session);

            if (!post) {
                postNotFound = true;
                return;
            }

            const community = await Community.findById(
                post.community
            ).session(session);

            if (!community) {
                postNotFound = true;
                return;
            }

            if (!(await canAccessCommunity(post.community, userId, false, session))) {
                forbidden = true;
                return;
            }

            const isOwner = post.author.toString() === userId;

            const isCreator =
                community.creator.toString() === userId;

            const membership = await Membership.findOne({
                user: userId,
                community: post.community,
                role: "moderator"
            }).session(session);

            const isModerator = Boolean(membership);

            if (!isOwner && !isCreator && !isModerator) {
                forbidden = true;
                return;
            }

            deletedPost = post;

            await Post.deleteOne(
                { _id: postId },
                { session }
            );

            await Vote.deleteMany(
                { post: postId },
                { session }
            );

            await Comment.deleteMany(
                { post: postId },
                { session }
            );
        });

        if (postNotFound) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        if (forbidden) {
            return res.status(403).json({
                message: "You are not allowed to delete this post"
            });
        }

        // Remove old local media files from posts created before Base64 storage.
        for (const media of deletedPost.media || []) {
            if (
                !media.filename ||
                !media.url.startsWith("/uploads/")
            ) {
                continue;
            }

            const filePath = path.join(
                __dirname,
                "../uploads",
                path.basename(media.filename)
            );

            try {
                await fs.promises.unlink(filePath);
            } catch (error) {
                if (error.code !== "ENOENT") {
                    console.error(
                        "Media deletion failed:",
                        error.message
                    );
                }
            }
        }

        return res.status(200).json({
            message: "Post, votes, comments and media deleted successfully"
        });

    } catch (error) {
        console.error("Delete post error:", error);

        return res.status(500).json({
            message: "Server error"
        });

    } finally {
        await session.endSession();
    }
});


// 6. UPVOTE / DOWNVOTE / CHANGE VOTE
router.post("/:id/vote", authMiddleware, async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { voteType } = req.body || {};
        const userId = req.user.id;
        const postId = req.params.id;

        if (
            !mongoose.isValidObjectId(postId) ||
            !mongoose.isValidObjectId(userId)
        ) {
            return res.status(400).json({
                message: "Invalid post or user ID"
            });
        }

        if (![1, -1].includes(voteType)) {
            return res.status(400).json({
                message: "voteType must be 1 or -1"
            });
        }

        let postNotFound = false;
        let forbidden = false;
        let message = "";

        await session.withTransaction(async () => {
            const post = await Post.findById(postId).session(session);

            if (!post) {
                postNotFound = true;
                return;
            }

            if (!(await canAccessCommunity(post.community, userId, false, session))) {
                forbidden = true;
                return;
            }

            const existingVote = await Vote.findOne({
                user: userId,
                post: postId
            }).session(session);

            let delta = 0;

            if (existingVote) {
                if (existingVote.voteType === voteType) {
                    message = "You already made this vote";
                    return;
                }

                delta = voteType - existingVote.voteType;

                existingVote.voteType = voteType;
                await existingVote.save({ session });

                message = "Vote changed successfully";

            } else {
                await Vote.create([{
                    user: userId,
                    post: postId,
                    voteType
                }], { session });

                delta = voteType;
                message = "Vote added successfully";
            }

            await Post.updateOne(
                { _id: postId },
                { $inc: { votes: delta } },
                { session }
            );
        });

        if (postNotFound) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        if (forbidden) {
            return res.status(403).json({
                message: "This community is private"
            });
        }

        const updatedPost = await Post.findById(postId);

        return res.status(200).json({
            message,
            votes: updatedPost.votes
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });

    } finally {
        await session.endSession();
    }
});


// 7. REMOVE VOTE
router.delete("/:id/vote", authMiddleware, async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const userId = req.user.id;
        const postId = req.params.id;

        if (
            !mongoose.isValidObjectId(postId) ||
            !mongoose.isValidObjectId(userId)
        ) {
            return res.status(400).json({
                message: "Invalid post or user ID"
            });
        }

        let postNotFound = false;
        let forbidden = false;
        let voteNotFound = false;

        await session.withTransaction(async () => {
            const post = await Post.findById(postId).session(session);

            if (!post) {
                postNotFound = true;
                return;
            }

            if (!(await canAccessCommunity(post.community, userId, false, session))) {
                forbidden = true;
                return;
            }

            const vote = await Vote.findOne({
                user: userId,
                post: postId
            }).session(session);

            if (!vote) {
                voteNotFound = true;
                return;
            }

            await Vote.deleteOne(
                { _id: vote._id },
                { session }
            );

            await Post.updateOne(
                { _id: postId },
                { $inc: { votes: -vote.voteType } },
                { session }
            );
        });

        if (postNotFound) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        if (forbidden) {
            return res.status(403).json({
                message: "This community is private"
            });
        }

        if (voteNotFound) {
            return res.status(404).json({
                message: "Vote not found"
            });
        }

        const updatedPost = await Post.findById(postId);

        return res.status(200).json({
            message: "Vote removed successfully",
            votes: updatedPost.votes
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message
        });

    } finally {
        await session.endSession();
    }
});


module.exports = router;
