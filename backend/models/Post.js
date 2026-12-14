const mongoose = require("mongoose");

const postSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 300
    },
    content: {
        type: String,
        trim: true,
        default: ""
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    community: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Community",
        required: true
    },
    votes: {
        type: Number,
        default: 0
    },
    media: [{
        url: { type: String, required: true },
        type: { type: String, enum: ["image", "video"], required: true },
        filename: String
    }]
}, { timestamps: true });

// Lazem yeb2a fee content aw media (title lewa7do mesh kefaya)
postSchema.pre("validate", async function () {
    if (!this.content && (!this.media || this.media.length === 0)) {
        this.invalidate("content", "Post must have content or media");
    }
});

// _id fel akher ka tie-breaker 3ashan el pagination mayghalatsh law 2 posts leehom nafs el createdAt/votes
postSchema.index({ community: 1, createdAt: -1, _id: -1 });          // community: New
postSchema.index({ community: 1, votes: -1, createdAt: -1, _id: -1 }); // community: Top
postSchema.index({ createdAt: -1, _id: -1 });                         // feed: New
postSchema.index({ votes: -1, createdAt: -1, _id: -1 });              // feed: Top
postSchema.index({ author: 1, createdAt: -1 });                       // user profile posts

module.exports = mongoose.model("Post", postSchema);