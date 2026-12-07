
const express = require("express");
const mongoose = require("mongoose");

const Post = require("../models/Post");
const Community = require("../models/Community");
const authMiddleware = require("../middleware/authMiddleware");
const router = express.Router();
const Vote = require("../models/Vote");



// 1. CREATE POST
router.post("/", authMiddleware, async (req, res) => {
    try {
        const { title, content, communityId } = req.body;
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

        const post = await Post.create({
            title: title.trim(),
            content: content.trim(),
            author: authorId,
            community: communityId
        });

        res.status(201).json({
            message: "Post created successfully",
            post
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// 2. GET ALL POSTS (Feed + Sorting + Pagination)
router.get("/", async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(
            50,
            Math.max(1, parseInt(req.query.limit) || 10)
        );

        const sort = req.query.sort === "top"
            ? { votes: -1, createdAt: -1 }
            : { createdAt: -1 };

        const filter = {};

       const communityId = req.query.communityId || req.query.community;

if (communityId) {
    if (!mongoose.isValidObjectId(communityId)) {
        return res.status(400).json({
            message: "Invalid community ID"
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

        res.status(200).json({
            posts,
            currentPage: page,
            totalPages: Math.ceil(totalPosts / limit),
            totalPosts
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// 3. GET ONE POST
router.get("/:id", async (req, res) => {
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

        res.status(200).json(post);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// 4. EDIT OWN POST
router.put("/:id", authMiddleware, async (req, res) => {
    try {
        const { title, content } = req.body;
        const authorId = req.user.id;

        if (
            !mongoose.isValidObjectId(req.params.id) ||
            !mongoose.isValidObjectId(authorId)
        ) {
            return res.status(400).json({
                message: "Invalid post or user ID"
            });
        }

        if (
            (title !== undefined &&
                (typeof title !== "string" || !title.trim())) ||
            (content !== undefined &&
                (typeof content !== "string" || !content.trim()))
        ) {
            return res.status(400).json({
                message: "Title and content cannot be empty"
            });
        }

        const post = await Post.findOne({
            _id: req.params.id,
            author: authorId
        });

        if (!post) {
            return res.status(404).json({
                message: "Post not found or you are not the owner"
            });
        }

        if (title !== undefined) post.title = title.trim();
        if (content !== undefined) post.content = content.trim();

        await post.save();

        res.status(200).json({
            message: "Post updated successfully",
            post
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});


// 5. DELETE OWN POST
router.delete("/:id", authMiddleware, async (req, res) => {
    const session = await mongoose.startSession();

    try {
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

        let postNotFound = false;

        await session.withTransaction(async () => {
            const post = await Post.findOneAndDelete({
                _id: postId,
                author: authorId
            }, { session });

            if (!post) {
                postNotFound = true;
                return;
            }

            await Vote.deleteMany(
                { post: postId },
                { session }
            );
        });

        if (postNotFound) {
            return res.status(404).json({
                message: "Post not found or you are not the owner"
            });
        }

        res.status(200).json({
            message: "Post and associated votes deleted successfully"
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    } finally {
        await session.endSession();
    }
});

// 6. UPVOTE / DOWNVOTE / CHANGE VOTE
router.post("/:id/vote", authMiddleware, async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { voteType } = req.body;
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
        let message = "";

        await session.withTransaction(async () => {
            const post = await Post.findById(postId).session(session);

            if (!post) {
                postNotFound = true;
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

        const updatedPost = await Post.findById(postId);

        res.status(200).json({
            message,
            votes: updatedPost.votes
        });

    } catch (error) {
        res.status(500).json({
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
        let voteNotFound = false;

        await session.withTransaction(async () => {
            const post = await Post.findById(postId).session(session);

            if (!post) {
                postNotFound = true;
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

        if (voteNotFound) {
            return res.status(404).json({
                message: "Vote not found"
            });
        }

        const updatedPost = await Post.findById(postId);

        res.status(200).json({
            message: "Vote removed successfully",
            votes: updatedPost.votes
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    } finally {
        await session.endSession();
    }
});

module.exports = router;
