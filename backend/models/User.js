
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: function () {
            return !this.googleId;
        }
    },
    googleId: {
        type: String,
        unique: true,
        sparse: true
    },
    bio: {
        type: String,
        default: ""
    },
    displayName: {
        type: String,
        default: ""
    },
    avatar: {
        type: String,
        default: ""
    },
    profileImage: {
        type: String,
        default: ""
    },
    bannerColor: {
        type: String,
        default: "#b83900"
    },
    gender: {
        type: String,
        enum: ["", "Female", "Male", "Other", "Prefer not to say"],
        default: ""
    },
    website: {
        type: String,
        default: ""
    }
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
