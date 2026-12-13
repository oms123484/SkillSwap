const express = require("express");
const router = express.Router();

const { submitReview, getUserReviews,getUserAverageRating,getMyReviews } = require("../controllers/reviewController");
const protect = require("../middleware/authMiddleware");

router.post("/:sessionId", protect, submitReview);
router.get("/user/:userId", protect,getUserReviews);
router.get("/user/:userId/average", protect, getUserAverageRating);
router.get("/my-reviews", protect, getMyReviews);

module.exports = router;
