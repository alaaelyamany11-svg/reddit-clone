const mongoose = require("mongoose");

const voteSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    voteType: { type: Number, enum: [1, -1], required: true }
}, { timestamps: true });

// Yedmen vote wa7ed bas lekol user 3ala kol post, hata law 2 requests gum f nafs el lahza
voteSchema.index({ user: 1, post: 1 }, { unique: true });
// Lel 7azf el sari3 lel votes lama el post yetmasa7
voteSchema.index({ post: 1 });

module.exports = mongoose.model("Vote", voteSchema);