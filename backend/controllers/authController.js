const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const crypto = require("crypto");
const { sendVerificationEmail } = require("../utils/emailService");

const generateEmailVerificationToken = () => {
    const token = crypto.randomBytes(32).toString("hex");

    const hashedToken = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    return {
        token,
        hashedToken,
    };
};

const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                message: "Invalid input",
            });
        }

        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();

        if (!normalizedName || !normalizedEmail || !password) {
            return res.status(400).json({
                message: "Please provide all required fields",
            });
        }

        if (normalizedName.length > 50) {
            return res.status(400).json({
                message: "Name cannot exceed 50 characters",
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Please provide a valid email address",
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (existingUser) {
            return res.status(409).json({
                message: "User already exists",
            });
        }

        if (
            password.length < 8 ||
            password.length > 128 ||
            !/[A-Z]/.test(password) ||
            !/[a-z]/.test(password) ||
            !/[0-9]/.test(password) ||
            !/[^A-Za-z0-9]/.test(password)
        ) {
            return res.status(400).json({
                message:
                    "Password must be 8-128 characters and include uppercase, lowercase, number, and special character",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const {
            token: verificationToken,
            hashedToken: hashedVerificationToken,
        } = generateEmailVerificationToken();

        const user = await User.create({
            name: normalizedName,
            email: normalizedEmail,
            password: hashedPassword,
            emailVerified: true,
            emailVerificationToken: hashedVerificationToken,
            emailVerificationExpires: Date.now() + 24 * 60 * 60 * 1000,
        });
        /*
        const frontendURL = (
            process.env.FRONTEND_URL || "http://localhost:5173"
        ).replace(/\/$/, "");

        const verificationLink =
            `${frontendURL}/verify-email/${verificationToken}`;

        await sendVerificationEmail(normalizedEmail, verificationLink);*/

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.status(201).json({
            message: "Registration successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
            },
        });
    } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
        message: "Registration failed. Please try again later.",
    });
}
};

const verifyEmail = async (req, res) => {
    try {
        const { token } = req.body;

        if (typeof token !== "string" || !token) {
            return res.status(400).json({
                message: "Verification token is required",
            });
        }

        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const user = await User.findOne({
            emailVerificationToken: hashedToken,
            emailVerificationExpires: { $gt: new Date() },
        }).select(
            "+emailVerificationToken +emailVerificationExpires"
        );

        if (!user) {
            return res.status(400).json({
                message: "Invalid or expired verification link",
            });
        }

        user.emailVerified = true;
        user.emailVerificationToken = undefined;
        user.emailVerificationExpires = undefined;

        await user.save();

        return res.status(200).json({
            message: "Email verified successfully",
        });
    } catch (error) {
        console.error("Email verification error:", error);

        return res.status(500).json({
            message: "Email verification failed. Please try again.",
        });
    }
};

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                message: "Invalid input",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!email || !password) {
            return res.status(400).json({
                message: "Please provide email and password",
            });
        }

        const user = await User.findOne({
            email: normalizedEmail,
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password",
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password",
            });
        }
        /*
        if (!user.emailVerified) {
            return res.status(403).json({
                message: "Please verify your email before logging in.",
            });
        }*/

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.status(200).json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
            },
        });
    } catch (error) {
        return res.status(500).json({
            message: "Login failed. Please try again later.",
        });
    }
};

const getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user).select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        return res.status(200).json({
            message: "Profile fetched successfully",
            user,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch profile. Please try again later.",
        });
    }
};

const getPublicProfile = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.userId)) {
            return res.status(400).json({
                message: "Invalid user ID",
            });
        }
        const user = await User.findById(req.params.userId)
            .select("name bio location skillsToTeach skillsToLearn")
            .populate("skillsToTeach", "name category")
            .populate("skillsToLearn", "name category");

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        return res.status(200).json({
            message: "Public profile fetched successfully",
            user,
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch profile. Please try again later.",
        });
    }
};

const updateProfile = async (req, res) => {
    try {
        const { name, bio, location } = req.body;

        if (
            (name !== undefined && typeof name !== "string") ||
            (bio !== undefined && typeof bio !== "string") ||
            (location !== undefined && typeof location !== "string")
        ) {
            return res.status(400).json({
                message: "Invalid profile data",
            });
        }

        if (
            (name !== undefined && (name.trim().length === 0 || name.trim().length > 50)) ||
            (bio !== undefined && bio.length > 500) ||
            (location !== undefined && location.length > 100)
        ) {
            return res.status(400).json({
                message: "Profile fields exceed the allowed limits",
            });
        }

        const user = await User.findById(req.user);

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        if (name !== undefined) user.name = name.trim();
        if (bio !== undefined) user.bio = bio.trim();
        if (location !== undefined) user.location = location.trim();

        await user.save();

        return res.status(200).json({
            message: "Profile updated successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                bio: user.bio,
                location: user.location,
            },
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to update profile. Please try again later.",
        });
    }
}

const logoutUser = async (req, res) => {
    try {
        return res.status(200).json({
            message: "Logout successful. Please remove your token."
        });
    } catch (error) {
        return res.status(500).json({
            message: "Logout failed. Please try again later.",
        });
    }
};

module.exports = { registerUser, loginUser, getUserProfile, updateProfile, logoutUser, getPublicProfile, verifyEmail };