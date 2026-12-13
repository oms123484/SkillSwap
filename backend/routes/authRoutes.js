const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");

const {
    registerUser,
    loginUser,
    getUserProfile,
    updateProfile,
    logoutUser,
    getPublicProfile,
    verifyEmail,
} = require("../controllers/authController");

router.post("/register",registerUser);

router.post("/verify-email", verifyEmail);

router.post("/login",loginUser);

router.get("/profile",protect,getUserProfile);

router.put("/profile",protect,updateProfile);

router.post("/logout", protect, logoutUser);

router.get("/public/:userId", protect, getPublicProfile);

module.exports = router;