const Review = require("../models/Review");
const Session = require("../models/Session");
const mongoose = require("mongoose");


const submitReview = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const { rating, comment } = req.body;

        if (!mongoose.Types.ObjectId.isValid(sessionId)) {
            return res.status(400).json({
                message: "Invalid Session ID"
            });
        }

        const session = await Session.findById(sessionId);

        if (!session) {
            return res.status(404).json({
                message: "Session not found"
            });
        }

        if (session.status !== "completed") {
            return res.status(400).json({
                message: "You can only review completed sessions"
            });
        }

        const userId = req.user.toString();

        if (
            session.teacher.toString() !== userId &&
            session.learner.toString() !== userId
        ) {
            return res.status(403).json({
                message: "You are not authorized to review this session"
            });
        }

        const reviewee =
            session.teacher.toString() === userId
                ? session.learner
                : session.teacher;

        if (
            rating === undefined ||
            !Number.isInteger(Number(rating)) ||
            Number(rating) < 1 ||
            Number(rating) > 5
        ) {
            return res.status(400).json({
                message: "Rating must be an integer between 1 and 5"
            });
        }

        if (
            comment !== undefined &&
            (
                typeof comment !== "string" ||
                comment.trim().length > 500
            )
        ) {
            return res.status(400).json({
                message: "Review comment must be text and cannot exceed 500 characters",
            });
        }

        const existingReview = await Review.findOne({
            session: sessionId,
            reviewer: userId
        });

        if (existingReview) {
            return res.status(400).json({
                message: "You have already reviewed this session"
            });
        }

        const review = await Review.create({
            session: sessionId,
            reviewer: userId,
            reviewee,
            rating: Number(rating),
            comment: typeof comment === "string" ? comment.trim() : "",
        });

        return res.status(201).json({
            message: "Review submitted successfully",
            review
        });

    } catch (error) {
        console.error("Submit review error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "You have already reviewed this session",
            });
        }

        return res.status(500).json({
            message: "Failed to submit review",
        });
    }
};

const getUserReviews = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Invalid User ID"
            });
        }

        const reviews = await Review.find({
            reviewee: userId
        })
            .populate("reviewer", "name")
            .populate("session", "scheduledAt duration")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            count: reviews.length,
            reviews
        });

    } catch (error) {
        console.error("Get user reviews error:", error);

        return res.status(500).json({
            message: "Failed to fetch reviews",
        });
    }
};

const getMyReviews = async (req, res) => {
    try {
        const reviews = await Review.find({
            reviewer: req.user
        }).select("session");

        return res.status(200).json({
            count: reviews.length,
            reviews
        });

    } catch (error) {
        console.error("Get my reviews error:", error);

        return res.status(500).json({
            message: "Failed to fetch reviews",
        });
    }
};


const getUserAverageRating = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Invalid User ID"
            });
        }

        const result = await Review.aggregate([
            {
                $match: {
                    reviewee: new mongoose.Types.ObjectId(userId)
                }
            },
            {
                $group: {
                    _id: "$reviewee",
                    averageRating: { $avg: "$rating" },
                    totalReviews: { $sum: 1 }
                }
            }
        ]);

        if (result.length === 0) {
            return res.status(200).json({
                averageRating: 0,
                totalReviews: 0
            });
        }

        return res.status(200).json({
            averageRating: Number(result[0].averageRating.toFixed(2)),
            totalReviews: result[0].totalReviews
        });

    } catch (error) {
        console.error("Get average rating error:", error);

        return res.status(500).json({
            message: "Failed to fetch reviews",
        });
    }
};


module.exports = { submitReview, getUserReviews, getUserAverageRating, getMyReviews };
