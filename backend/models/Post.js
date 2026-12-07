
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
        required: true,
        trim: true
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
    }

}, { timestamps: true });

module.exports = mongoose.model("Post", postSchema);
