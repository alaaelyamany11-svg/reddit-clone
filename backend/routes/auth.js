const GOOGLE_CLIENT_ID = require("../googleConfig");
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const googleClient = new OAuth2Client(
    GOOGLE_CLIENT_ID
);

router.post("/register", async (req, res) => {
    try {
        let { username, email, password } = req.body;

        if (
            typeof username !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        username = username.trim();
        email = email.trim();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                message: "Invalid email"
            });
        }

        if (
            password.length < 6 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Invalid password length"
            });
        }

        const existingUser = await User.findOne({
            $or: [{ email }, { username }]
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Username or email already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = new User({
            username,
            email,
            password: hashedPassword
        });

        await user.save();

        res.status(201).json({
            message: "Account created successfully"
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Username or email already exists"
            });
        }

        res.status(500).json({
            message: "Server error"
        });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Invalid login data"
            });
        }

        const identifier = email.trim();

        const user = await User.findOne({
            $or: [
                { email: identifier },
                { username: identifier }
            ]
        });

        if (
            !user ||
            !user.password ||
            !(await bcrypt.compare(password, user.password))
        ) {
            return res.status(401).json({
                message: "Invalid email, username or password"
            });
        }

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.status(200).json({
            message: "Login successful",
            token
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error"
        });
    }
});

router.post("/google", async (req, res) => {
    try {
        const { credential } = req.body;

        if (typeof credential !== "string" || !credential) {
            return res.status(400).json({
                message: "Google credential is required"
            });
        }

        if (!GOOGLE_CLIENT_ID) {
            return res.status(500).json({
                message: "Google authentication is not configured"
            });
        }

        let ticket;

        try {
            ticket = await googleClient.verifyIdToken({
                idToken: credential,
                audience: GOOGLE_CLIENT_ID
            });
        } catch {
            return res.status(401).json({
                message: "Invalid Google credential"
            });
        }

        const payload = ticket.getPayload();

        if (
            !payload ||
            !payload.sub ||
            !payload.email ||
            !payload.email_verified
        ) {
            return res.status(401).json({
                message: "Google email is not verified"
            });
        }

        const { sub, email, name } = payload;

        let user = await User.findOne({
            googleId: sub
        });

        if (!user) {
            const existingUser = await User.findOne({
                email: {
                    $regex: "^" + email.replace(
                        /[.*+?^${}()|[\]\\]/g, "\\$&"
                    ) + "$",
                    $options: "i"
                }
            });

            if (existingUser) {
                return res.status(409).json({
                    message: "Email already registered. Please use your original login method."
                });
            }

            const baseUsername =
                email.split("@")[0]
                    .replace(/[^a-zA-Z0-9_]/g, "_") || "user";

            let username = baseUsername;
            let count = 1;

            while (await User.exists({ username })) {
                username = `${baseUsername}_${count}`;
                count++;
            }

            user = await User.create({
                username,
                email,
                googleId: sub,
                displayName: name || ""
            });
        }

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.status(200).json({
            message: "Google login successful",
            token
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Account already exists. Please try again."
            });
        }

        res.status(500).json({
            message: "Google authentication failed"
        });
    }
});

router.get("/profile", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select("-password -googleId");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json(user);

    } catch (error) {
        res.status(500).json({
            message: "Server error"
        });
    }
});

router.put("/profile", authMiddleware, async (req, res) => {
    try {
        const {
            username,
            bio,
            displayName = "",
            avatar = "",
            profileImage = "",
            bannerColor = "#b83900",
            gender = "",
            website = ""
        } = req.body;

        const fields = {
            username,
            bio,
            displayName,
            avatar,
            profileImage,
            bannerColor,
            gender,
            website
        };

        if (
            Object.values(fields).some(value => typeof value !== "string") ||
            !username.trim()
        ) {
            return res.status(400).json({
                message: "Invalid profile data"
            });
        }

        if (!/^#[0-9a-fA-F]{6}$/.test(bannerColor)) {
            return res.status(400).json({
                message: "Invalid banner color"
            });
        }

        if (website && !/^https?:\/\/[^\s]+$/i.test(website)) {
            return res.status(400).json({
                message: "Invalid website URL"
            });
        }

        const emojis = [
            "", "😎", "🤖", "🐱", "🐼",
            "🦊", "👽", "🐸", "🦋"
        ];

        if (!emojis.includes(avatar)) {
            return res.status(400).json({
                message: "Invalid avatar"
            });
        }

        if (profileImage) {
            const validImage =
                /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/
                    .test(profileImage);

            if (!validImage) {
                return res.status(400).json({
                    message: "Invalid image format"
                });
            }

            const imageData = profileImage.split(",")[1];

            if (Buffer.from(imageData, "base64").length > 1024 * 1024) {
                return res.status(400).json({
                    message: "Image must be under 1 MB"
                });
            }
        }

        const user = await User.findByIdAndUpdate(
            req.user.id,
            {
                ...fields,
                username: username.trim(),
                avatar: profileImage ? "" : avatar
            },
            { new: true, runValidators: true }
        ).select("-password -googleId");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            message: "Profile updated successfully",
            user
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Username already exists"
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Invalid profile data"
            });
        }

        res.status(500).json({
            message: "Server error"
        });
    }
});

router.get("/search", authMiddleware, async (req, res) => {
    try {
        const { username } = req.query;

        if (typeof username !== "string" || !username.trim()) {
            return res.status(400).json({
                message: "Username is required"
            });
        }

        const search = username.trim()
            .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const users = await User.find({
            username: { $regex: search, $options: "i" }
        })
            .select("username displayName bio avatar profileImage")
            .limit(20);

        res.status(200).json(users);

    } catch (error) {
        res.status(500).json({
            message: "Server error"
        });
    }
});

router.get("/users/:id", authMiddleware, async (req, res) => {
    try {
        if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findById(req.params.id)
            .select("username displayName bio avatar profileImage bannerColor");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json(user);

    } catch (error) {
        res.status(500).json({
            message: "Server error"
        });
    }
});

module.exports = router;
